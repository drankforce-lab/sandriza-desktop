'use strict';

/*
 * FENÊTRE « PHOTOS » — NATIVE (2.3.0)
 * =============================================================================
 * La médiathèque : importer, isoler le vêtement, choisir un fond, attacher la
 * photo à un article. C'est un écran d'IMPORT, pas de consultation — ce qui
 * entre par ici finit dans le stockage et parfois sur une fiche produit.
 *
 * ⚠ CE QUE CETTE FENÊTRE NE FAIT PAS, ET C'EST VOULU. Elle ne compresse pas,
 * ne dépose rien dans le stockage, ne numérote pas, n'écrit aucune fiche. Elle
 * lit un fichier, l'envoie au site, et affiche le verdict. Toute la règle vit
 * dans photos.js (cœurs sans DOM) : une seconde compression écrite ici aurait
 * fini par produire un autre format que celui de la boutique.
 *
 * ⚠ LES IMAGES NE VOYAGENT QUE DANS UN SENS. Vers le site : le fichier importé,
 * et le fond déposé à la main. Vers la fenêtre : des ADRESSES seulement — des
 * vignettes en base64 feraient passer plusieurs mégaoctets par le pont à chaque
 * rafraîchissement. Une photo dont le dépôt a échoué n'a donc pas d'aperçu, et
 * la fenêtre le DIT plutôt que de montrer un cadre vide.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU, CSS_SUIVI, SEP_DEC } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('photos');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);
  font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;
  padding:.6rem 1.1rem;border-bottom:1px solid var(--v08);
  background:linear-gradient(180deg,#131c2b,#0e1522)}
.tete .sous{font-size:.73rem;color:var(--tx2);margin-left:auto}
.corps{flex:1 1 auto;min-height:0;padding:.8rem 1.05rem;overflow-y:auto;
  display:flex;flex-direction:column;gap:.7rem}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
.barreoutils{flex:0 0 auto;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
.barreoutils .droite{margin-left:auto;display:flex;gap:.5rem;align-items:center;
  font-size:.78rem;color:var(--tx2)}
input[type=search],select,button,textarea{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .55rem}
input[type=search]{min-width:200px}
select,button{cursor:pointer}
input:focus,select:focus,button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .42rem;font-size:.74rem}
button.actif{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.danger{border-color:rgba(239,68,68,.5);color:var(--tx-err2)}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.6rem .75rem}

/* Zone de depot : elle doit se voir SANS chercher — c est la porte principale. */
.depot{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;
  justify-content:center;gap:.3rem;border:2px dashed var(--v20);
  border-radius:12px;padding:1.15rem 1rem;text-align:center;color:var(--tx2);
  cursor:pointer;transition:border-color .13s,background .13s}
.depot:hover{border-color:var(--or)}
.depot.survol{border-color:var(--or);background:rgba(var(--or-rgb),.08)}
.depot .gros{font-size:.95rem;font-weight:600;color:var(--tx)}
.depot .pt{font-size:.76rem}

/* ── LE BANDEAU DE TUILES A ETE RETIRE LE 2026-09-14 ──────────────────────
   Trouve par l audit des bandeaux (sa demande : << partout ou tu a ses tuiles,
   je doit pouvoir les retirer au besoin >>). Ici il n y avait RIEN A RETIRER :
   les quatre regles .stats vivaient encore, avec leur fabrique << tuile(n, l) >>
   juste en dessous, et personne ne les appelait — aucun class="stats" dans la
   page. Du decor pour une piece absente.
   ⚠ C EST LE RELEVE QUI L A VU, pas l oeil : on ne remarque pas l absence d un
   bandeau qu on n a jamais vu. Un audit qui ne cherche que ce qui existe ne
   trouve jamais ce qui a ete a moitie retire. */

table{width:100%;border-collapse:collapse;font-size:.84rem}
thead th{text-align:left;padding:.24rem .4rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody tr{cursor:pointer}
tbody tr:hover td{background:var(--v04)}
tbody td{padding:.3rem .4rem;border-top:1px solid var(--v055);vertical-align:middle}
tbody .num{font-weight:700;font-family:ui-monospace,Consolas,monospace;font-size:.78rem}
tbody .dt{font-size:.72rem;color:var(--tx2)}
.vign{width:44px;height:44px;border-radius:7px;overflow:hidden;display:flex;
  align-items:center;justify-content:center;
  background:conic-gradient(#3a4354 25%,#2b3444 0 50%,#3a4354 0 75%,#2b3444 0) 0 0/12px 12px}
.vign img{max-width:100%;max-height:100%;object-fit:contain}
.vign .att{font-size:.6875rem;color:var(--tx-att);text-align:center;line-height:1.1}
/* ── Les trois modes et la zone qui remplit la hauteur (2026-09-26) ── */
.carte.pz{flex:1 1 auto;min-height:14rem;display:flex;flex-direction:column}
/* La page est taillee pour tenir : rien ne defile (2026-10-12 : les tailles fixes
   24 a 500, qui faisaient defiler la zone, sont retirees — la page se MESURE). */
.carte.pz .zone{flex:1 1 auto;min-height:0;overflow:hidden}
/* ⚠ UNE SEULE LIGNE (la regle de la refonte) : avec les trois modes, la barre
   passait a la ligne en anglais — « Lots » et « Tout vider » tombaient dessous.
   C est la recherche qui cede la place : elle retrecit, les boutons non. */
div.cmd{flex-wrap:nowrap}
div.cmd > *{flex:0 0 auto}
/* 2026-10-12 : sous Linux (polices plus larges, travail << contrastes >>), la barre depassait de 57 px a
   1400 px — la recherche descend jusqu a 3.5rem, et l ecart entre les pieces se resserre. */
.cmd #p-q{flex:1 1 12rem;min-width:3.5rem;width:auto}
div.cmd{gap:.35rem}
/* Fenetre detachee (1080 px) : rien ne tient sur une ligne, meme la recherche au plus court — la barre passe
   sur deux lignes plutot que sortir de 186 px a droite. Au-dessus de 1240 px, la ligne unique reste. */
@media (max-width:1240px){div.cmd{flex-wrap:wrap;row-gap:.4rem}}
.vues{display:inline-flex;gap:.25rem;margin-left:.2rem}
.vues .vue{font:inherit;font-size:.78rem;height:2.1rem;padding:0 .7rem;border-radius:9px;
  border:1px solid var(--v10);background:var(--f-0f1826);color:var(--tx-gris2);cursor:pointer}
.vues .vue.on{background:rgba(var(--or-rgb),.14);border-color:rgba(var(--or-rgb),.55);color:var(--tx-or2);font-weight:700}
table.grille.compacte tbody td{padding-top:.25rem;padding-bottom:.25rem}
table.grille.compacte .vign{width:28px;height:28px}
.vtete{padding:.1rem .1rem .5rem}
.vgrille{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
.vcarte{border:1px solid var(--v08);border-radius:12px;overflow:hidden;background:var(--f-carte);cursor:pointer;
  display:flex;flex-direction:column}
.vcarte:hover{border-color:rgba(var(--or-rgb),.45)}
.vcarte.on{border-color:var(--or);box-shadow:0 0 0 1px var(--or) inset}
.vcarte .vimg{height:var(--vimg-h,130px);display:flex;align-items:center;justify-content:center;
  background:repeating-conic-gradient(var(--v06) 0% 25%,transparent 0% 50%) 50%/16px 16px}
.vcarte .vimg img{max-width:100%;max-height:100%;object-fit:contain}
.vcarte .vimg .att{font-size:.72rem;color:var(--tx-att)}
.vcarte .vcorps{padding:.45rem .55rem .5rem;display:flex;flex-direction:column;gap:.3rem;min-width:0}
.vcarte .vhaut{display:flex;align-items:center;gap:.4rem}
.vcarte .vnom{font-weight:700;font-size:.82rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vcarte .vetat{display:flex;flex-wrap:wrap;gap:.25rem}
.vcarte .act{display:flex;flex-wrap:wrap;gap:.2rem}
.gain{font-size:.6875rem;color:var(--tx-ok);font-weight:700}
/* La pastille a point de la refonte (2026-09-26) : la forme de rf-pill, les memes sens. */
.pill{display:inline-flex;align-items:center;gap:.4rem;font-size:.72rem;font-weight:600;padding:.22rem .65rem;border-radius:99px;white-space:nowrap}
.pill::before{content:"";width:6px;height:6px;border-radius:99px;background:currentColor;flex:0 0 auto}
.pill.info{background:rgba(96,165,250,.14);color:var(--tx-bleu)}
.pill.bon{background:rgba(34,197,94,.14);color:var(--tx-ok)}
.pill.att{background:rgba(245,158,11,.16);color:var(--tx-att)}
.pill.err{background:rgba(239,68,68,.14);color:var(--tx-err)}
.pill.neutre{background:rgba(148,163,184,.16);color:var(--tx-gris2)}
.pagi{display:flex;align-items:center;justify-content:flex-end;gap:.5rem;
  padding-top:.4rem;font-size:.74rem;color:var(--tx2)}
.vide{padding:1.2rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}

/* ══════════════════════════════════════════════════════════════════════════
   L INSPECTEUR — a cote, plus par-dessus
   --------------------------------------------------------------------------
   ⚠⚠ UNE FENETRE MODALE CACHE CE QU ON COMPARE. On ouvre une photo pour la
   regarder AVEC les autres : verifier qu on isole la bonne, que le nom suit la
   serie, que le poids ressemble a ses voisines. Un voile noir sur toute la
   surface repond exactement le contraire — il isole la photo de son contexte,
   et il faut le fermer pour passer a la suivante.
   Le panneau se pose donc a DROITE, le tableau reste lisible, et l on passe
   d une ligne a l autre sans rien refermer.
   ⚠ LE TABLEAU SE DECALE, il ne passe pas dessous : un inspecteur qui recouvre
   la derniere colonne cache justement les boutons d action.
   ══════════════════════════════════════════════════════════════════════════ */
.voile{position:fixed;top:0;right:0;bottom:0;width:min(27rem,52vw);z-index:50;
  display:flex;background:var(--f-pied);border-left:1px solid var(--v12);
  box-shadow:-16px 0 40px rgba(0,0,0,.45)}
.boite{background:var(--f-pied);border:0;border-radius:0;width:100%;
  overflow:auto;padding:.85rem .95rem}
body.insp .corps{padding-right:calc(min(27rem,52vw) + .6rem)}
body.insp .suivi{right:calc(min(27rem,52vw) + 1rem)}
@media (max-width:820px){
  /* Sous 820 px il n y a plus de place pour deux colonnes : l inspecteur
     reprend toute la largeur, et l on retombe sur le comportement d avant. */
  .voile{width:100%}
  body.insp .corps{padding-right:1.05rem}
  body.insp .suivi{right:1rem}
}
.boite h3{margin:0 0 .5rem;font:700 .98rem/1.3 Georgia,serif;display:flex;
  align-items:center;gap:.5rem;flex-wrap:wrap}
.boite .apercu{background:conic-gradient(#3a4354 25%,#2b3444 0 50%,#3a4354 0 75%,#2b3444 0) 0 0/14px 14px;
  border-radius:10px;min-height:14rem;max-height:24rem;display:flex;align-items:center;
  justify-content:center;margin-bottom:.7rem;overflow:hidden}
/* Le damier de transparence est bleu nuit : en mode jour il doit s'eclaircir,
   sinon la vignette d'une image transparente s'ouvre sur un carre noir. */
html.jour .vign{background:conic-gradient(#e6e1d6 25%,#f4f2ec 0 50%,#e6e1d6 0 75%,#f4f2ec 0) 0 0/12px 12px}
html.jour .boite .apercu{background:conic-gradient(#e6e1d6 25%,#f4f2ec 0 50%,#e6e1d6 0 75%,#f4f2ec 0) 0 0/14px 14px}
.boite .apercu img{max-width:100%;max-height:24rem;object-fit:contain}
/* (2026-10-21) L aperçu gratuit venait de Photoroom, retiré : ses boutons ne s affichent plus. */
#rt-apercu,#sc-apercu{display:none!important}
.boite .grille{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:.5rem;
  padding:.55rem 0;border-top:1px solid var(--v08);
  border-bottom:1px solid var(--v08);margin-bottom:.6rem}
.boite .grille .l{font-size:.6875rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tx2)}
.boite .grille .v{font-size:.84rem;font-weight:600;overflow-wrap:anywhere}
.jetons{display:flex;flex-wrap:wrap;gap:.3rem;margin:.15rem 0 .6rem}
.jetons button{font-size:.75rem;padding:.16rem .5rem}
.jetons button.on{border-color:var(--or);background:rgba(var(--or-rgb),.16)}
.boite .pied-boite{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.75rem;justify-content:flex-end}
/* (2026-11-28) « Effacer les photos non liées » : la date d import se choisit dans une boite au milieu (une vraie
   fenetre fille quand le pont le permet — szBoite ; dessinee ici sinon). */
.voile.cj{left:0;width:auto;background:rgba(0,0,0,.45);border:0;box-shadow:none;align-items:center;justify-content:center;z-index:60}
.voile.cj .boite{width:min(27rem,94vw);height:auto;max-height:92vh;border:1px solid var(--v12);border-radius:12px}
.cj label{display:block;font-size:.78rem;color:var(--tx2);margin:.6rem 0 .25rem}
.cj input[type=date]{font:inherit;padding:.35rem .5rem;border-radius:8px;border:1px solid var(--v16);background:var(--f-carte);color:var(--tx)}
.cj .cj-n{margin:.55rem 0 .2rem;font-weight:600}
.cj .cj-jours{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.35rem;max-height:11rem;overflow:auto}
.cj .cj-jours button.on{outline:2px solid var(--accent,#c9a96e)}
.cj .cj-note{font-size:.8rem;color:var(--tx2);margin:.2rem 0 0}
/* ══ L INSPECTEUR REFAIT (2026-11-22) ═══════════════════════════════════════ */
.insp2{display:flex;flex-direction:column;gap:.65rem}
.insp2 .i-tete{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}
.insp2 .i-tete .num{font-weight:800;font-size:.95rem;letter-spacing:.02em}
.insp2 .i-nav{margin-left:auto;display:inline-flex;align-items:center;gap:.3rem}
.insp2 .i-nav button{width:1.9rem;height:1.9rem;padding:0;font-size:1rem;line-height:1}
.insp2 .i-pos{font-size:.74rem;color:var(--tx2);min-width:3rem;text-align:center;font-variant-numeric:tabular-nums}
.insp2 #p-fermer-insp{width:1.9rem;height:1.9rem;padding:0}
.insp2 .i-nom{display:flex;gap:.4rem;align-items:center}
.insp2 .i-nom input{flex:1 1 auto;min-width:0;font:inherit;font-size:.95rem;font-weight:600}
.insp2 .i-nom b{font-size:1rem;overflow-wrap:anywhere}
.insp2 .i-ap{position:relative;min-height:16rem;max-height:none;flex:1 1 auto;margin:0;border:1px solid var(--v08)}
.insp2 .i-ap img{max-height:min(46vh,30rem)}
.insp2 .i-ap-g{position:absolute;top:.5rem;right:.5rem;display:flex;gap:.35rem}
.insp2 .i-ap-g button{width:2.1rem;height:2.1rem;padding:0;border-radius:9px;font-size:1rem;background:var(--f-carte);border-color:var(--v16);color:var(--tx)}
.insp2 .i-infos{margin:0;display:grid;grid-template-columns:1fr 1fr;gap:.55rem 1rem;padding:.65rem .1rem;border-top:1px solid var(--v08);border-bottom:1px solid var(--v08)}
.insp2 .i-infos div{min-width:0}
.insp2 .i-infos dt{font-size:.68rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tx2);margin:0 0 .15rem}
.insp2 .i-infos dd{margin:0;font-size:.86rem;font-weight:600;overflow-wrap:anywhere}
.insp2 .i-gestes{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}
.insp2 .i-gestes button{height:2.4rem;font-weight:650}
.insp2 .i-gestes button:only-child{grid-column:1 / -1}
.insp2 .i-second{display:flex;gap:.5rem;justify-content:space-between;flex-wrap:wrap}
.insp2 .i-second button{border-color:transparent;background:transparent;font-size:.78rem}
.insp2 .i-second button.danger{margin-left:auto}
/* L inspecteur ouvert, la barre de commande a moins de place : elle passe sur deux lignes au lieu de rogner la recherche. */
body.insp div.cmd{flex-wrap:wrap;row-gap:.4rem}
body.insp .cmd #p-q{min-width:10rem}
.choix{max-height:17rem;overflow:auto;margin-top:.5rem;display:flex;
  flex-direction:column;gap:.28rem}
.choix .p{display:flex;align-items:center;gap:.55rem;padding:.3rem .4rem;
  border:1px solid var(--v09);border-radius:8px;cursor:pointer}
.choix .p:hover{border-color:var(--or);background:var(--v04)}
.choix .p img{width:34px;height:34px;object-fit:cover;border-radius:6px;flex:0 0 auto}
.choix .p .creux{width:34px;height:34px;border-radius:6px;flex:0 0 auto;
  background:var(--v06)}
.choix .p .nm{font-size:.84rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.choix .p .sk{font-size:.7rem;color:var(--tx2)}
.aide{font-size:.75rem;color:var(--tx2);line-height:1.45}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}${CSS_SUIVI}/* La barre de LOT : elle ne parait que s il y a un choix, et elle dit ce que
   les traitements engendrent — une image inventee n a pas la meme valeur qu une
   photo, et cela doit se lire avant de cliquer. */
.lot{position:sticky;bottom:0;display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;
  margin-top:.6rem;padding:.5rem .7rem;background:var(--f-carte);
  border:1px solid rgba(var(--or-rgb),.45);border-radius:11px}
.lot .cnt{font-weight:700;font-size:.8rem}
/* (2026-11-28, sa capture : en « Liste compacte », 17 lignes et « Page 1/3 », puis UNE case cochée -> la barre
   paraît, la zone rétrécit et la page repasse à 14 lignes, « Page 1/4 » — les lignes sautent.) LA BARRE GARDE SA
   PLACE : sans photo choisie, elle est dessinée quand même, invisible (visibility:hidden — la place reste, rien
   n est caché derrière), et elle tient sur UNE ligne quel que soit son texte (au singulier comme au pluriel) :
   sa hauteur ne change jamais, la pagination non plus. */
.lot{flex-wrap:nowrap;min-width:0}
.lot .cnt{white-space:nowrap;flex:0 0 auto}
.lot .mini{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 1 auto}
.lot.reserve{display:none}
/* (2026-12-02, sa capture : « dans photo beaucoup d'espace est perdu dans le bas ») LA BARRE NE RÉSERVE PLUS SA PLACE :
   elle FLOTTE au-dessus de la grille, en bas au centre, le temps qu'une photo est cochée. La zone garde toute la hauteur
   (plus de rangée perdue) et ne change jamais de taille quand on coche — les lignes ne sautent toujours pas. */
.lot{position:fixed;bottom:.9rem;left:50%;transform:translateX(-50%);z-index:30;margin:0;max-width:calc(100vw - 2rem);
  box-shadow:0 10px 30px rgba(0,0,0,.45)}
body.insp .lot{left:calc((100vw - min(27rem,52vw)) / 2)}
.lot .av{flex:1 0 100%;font-size:.7rem;color:var(--tx2)}
input.chx{width:auto;cursor:pointer;accent-color:var(--or)}
/* ── LE CENTRE DE COMMANDE ─────────────────────────────────────────────── */
.cmd{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap;
  padding:.5rem .6rem;background:var(--f-carte);border:1px solid var(--v07);
  border-radius:11px}
.cmd .droite{margin-left:auto;display:flex;gap:.4rem;align-items:center}
.cmd .sep{width:1px;height:1.3rem;background:var(--v12);margin:0 .2rem}
.cmd input[type=search]{min-width:12rem}
.etat{font-size:.75rem;color:var(--tx2);padding:0 .2rem}
.etat b{color:var(--tx);font-variant-numeric:tabular-nums}
.etat .sp{opacity:.4;margin:0 .35rem}
/* ── La refonte de l Inventaire (2026-09-25) : les comptes en tuiles ── */
.tuiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.6rem;flex:0 0 auto}
.tuile{background:var(--f-carte);border:1px solid var(--v07);min-width:0}
.tuile .sub{font-size:.72rem;color:var(--tx3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tuile .sub a{color:var(--tx-bleu)}
.val.att{color:var(--tx-att)}
/* ── LA GRILLE ─────────────────────────────────────────────────────────── */
table.grille tbody tr.on td{background:rgba(var(--or-rgb),.1)}
table.grille tbody td{vertical-align:middle}
table.grille td.nom .txt{display:inline-block;max-width:18rem;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap;cursor:text;border-bottom:1px dashed transparent}
table.grille td.nom .txt:hover{border-bottom-color:rgba(var(--or-rgb),.6)}
table.grille input.ren{width:100%;min-width:10rem;font:inherit;padding:.15rem .35rem}
table.grille td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
/* Les actions : toujours visibles, jamais a chercher. Elles s eclairent au
   survol de la ligne pour ne pas crier en permanence. */
.ctx{position:fixed;z-index:60;min-width:14rem;background:var(--f-carte);border:1px solid var(--v16);
  border-radius:10px;padding:.3rem;box-shadow:0 12px 32px rgba(0,0,0,.45)}
.ctx .tt{font-size:.7rem;color:var(--tx2);padding:.3rem .55rem .35rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:18rem}
.ctx button{display:block;width:100%;text-align:left;font:inherit;font-size:.82rem;background:none;border:0;
  color:var(--tx);padding:.42rem .6rem;border-radius:6px;cursor:pointer}
.ctx button:hover,.ctx button:focus{background:var(--v09);outline:none}
.ctx button.dgr{color:var(--tx-f6a6a6)}
html.jour .ctx button.dgr{color:#b91c1c}
/* (2026-10-25, audit) Les boutons destructeurs HORS du menu (« Supprimer le lot », « Supprimer »,
   « Annuler » du suivi) et les encarts .franc n avaient AUCUNE règle : boutons neutres, texte nu. */
button.dgr{color:var(--tx-err2);border-color:rgba(239,68,68,.5)}
html.jour button.dgr{color:#b91c1c;border-color:rgba(185,28,28,.45)}
.franc{padding:.55rem .7rem;border-radius:9px;border:1px solid rgba(var(--or-rgb),.35);background:rgba(var(--or-rgb),.08);
  font-size:.82rem;line-height:1.5;color:var(--tx)}
html.jour .franc{border-color:rgba(var(--or-jour-rgb),.35);background:rgba(var(--or-jour-rgb),.07)}
.ctx .trait{height:1px;background:var(--v08);margin:.25rem .2rem}
tr.arme td,tr[data-arme] td{background:rgba(248,113,113,.12)}
.act{display:flex;gap:.12rem;white-space:nowrap}
.act .ic{width:1.7rem;height:1.7rem;padding:0;font-size:.85rem;line-height:1;
  border-radius:6px;opacity:.55;transition:opacity .12s ease,background .12s ease}
tr:hover .act .ic{opacity:1}
.act .ic:hover{background:var(--v14);opacity:1}
.act .ic.sup:hover{background:rgba(248,113,113,.2);border-color:rgba(248,113,113,.5)}
.act .ic.sup.arme{opacity:1;background:rgba(248,113,113,.25);border-color:#f87171;color:var(--tx-blanc)}
/* ⚠ UN BOUTON QUI PORTE LA CLASSE .ic HERITE DU FILTRE DES ICONES du socle
   (gris + assombri en jour) — sur TOUT le bouton, fond compris : il sortait en
   carre gris fonce (vu le 2026-09-26). Ses glyphes sont du texte, pas des
   emojis : aucun filtre. */
.act .ic,html.jour .act .ic{filter:none}
/* ── LA VISIONNEUSE (2026-10-14, sa demande : « un double-clic devrait m ouvrir
   la photo en resolution plus grande, sans les options ») ─────────────────
   Toujours sombre, jour comme nuit : c est une table lumineuse, la photo seule.
   ⚠ AUCUNE BARRE DE DEFILEMENT : la photo se CONTIENT dans le cadre (contain),
   elle ne deborde jamais. */
.visio:focus{outline:none}
.visio{position:fixed;inset:0;z-index:140;background:rgba(8,9,12,.97);overflow:hidden;
  display:flex;align-items:center;justify-content:center;user-select:none}
.visio .vcadre{position:absolute;inset:3.2rem 4.6rem;display:flex;align-items:center;justify-content:center}
.visio .vcadre img{max-width:100%;max-height:100%;object-fit:contain;display:block;
  box-shadow:0 10px 40px rgba(0,0,0,.6)}
.visio .vcadre .vrien{color:#e2e8f0;font-size:.9rem;text-align:center;line-height:1.5}
.visio .vbandeau{position:absolute;left:0;right:0;top:0;height:3.2rem;display:flex;align-items:center;
  gap:.8rem;padding:0 1rem;color:#e2e8f0;font-size:.82rem}
.visio .vbandeau .vnom2{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#e2e8f0}
.visio .vbandeau .vnom2 b{color:#e2e8f0;font-weight:600;margin-right:.5rem}
.visio .vbandeau .vcompte{flex:0 0 auto;color:#e2e8f0;font-variant-numeric:tabular-nums}
html .visio button,html.jour .visio button{font:inherit;background:#2b2b2b;color:#e2e8f0;
  border:1px solid rgba(255,255,255,.18);border-radius:999px;cursor:pointer;filter:none}
html .visio button:hover,html.jour .visio button:hover{background:#3a3a3a}
html .visio button:disabled,html.jour .visio button:disabled{opacity:.25;cursor:default}
.visio .vferme{flex:0 0 auto;width:2.2rem;height:2.2rem;padding:0;font-size:1rem;line-height:1}
.visio .vfl{position:absolute;top:50%;transform:translateY(-50%);width:3.2rem;height:3.2rem;padding:0;
  font-size:1.6rem;line-height:1}
.visio .vfl.g{left:.8rem}
.visio .vfl.d{right:.8rem}
/* ── L ASSISTANT ───────────────────────────────────────────────────────── */
.asst{position:fixed;inset:0;background:rgba(6,10,18,.78);z-index:70;display:flex;
  align-items:center;justify-content:center;padding:1rem}
.asst .bo{background:var(--f-carte2);border:1px solid var(--v14);border-radius:13px;
  width:min(62rem,100%);max-height:92vh;display:flex;flex-direction:column;overflow:hidden}
.asst .tt{display:flex;align-items:center;gap:.6rem;padding:.7rem .9rem;
  border-bottom:1px solid var(--v08)}
.asst .tt h3{margin:0;font:700 1rem/1.2 Georgia,serif}
/* (2026-10-25, audit) .etapes et non .pas : la classe .pas du socle (barre d etapes des assistants)
   dessinait ici de grosses pastilles de 2,3 rem et une bande grise en jour. */
.asst .tt .etapes{margin-left:auto;display:flex;gap:.3rem;align-items:center;font-size:.72rem;color:var(--tx2)}
.asst .tt .etapes b{display:inline-flex;width:1.35rem;height:1.35rem;border-radius:50%;
  align-items:center;justify-content:center;background:var(--v08);font-size:.7rem}
.asst .tt .etapes b.on{background:var(--or);color:#1a1208}
.asst .co{flex:1 1 auto;min-height:0;overflow-y:auto;padding:.85rem .9rem}
/* Le choix de la mise en scene : des couples etiquette/valeur, alignes. */
.ch{display:flex;align-items:center;gap:.7rem;margin-bottom:.7rem}
.ch>label:first-child{min-width:7rem;color:var(--tx2);font-size:.78rem}
.ch select{flex:1;background:var(--f-champ);color:var(--tx);border:1px solid var(--v12);
  border-radius:.4rem;padding:.42rem .55rem;font:inherit}
.ch input[type=checkbox]{accent-color:var(--or);margin-right:.35rem}
.ch.col{display:block}
.ch.col>label:first-child{display:block;min-width:0;margin-bottom:.35rem}
.ch textarea{width:100%;box-sizing:border-box;background:var(--f-champ);color:var(--tx);
  border:1px solid var(--v12);border-radius:.4rem;padding:.42rem .55rem;font:inherit;
  resize:vertical;min-height:2.6rem;line-height:1.4}
.sugg{display:flex;flex-wrap:wrap;gap:.35rem;margin-top:.4rem}
.sugg button{font-size:.72rem;padding:.2rem .55rem;background:rgba(var(--or-rgb),.14);
  border:1px solid rgba(var(--or-rgb),.35);color:var(--tx-e8dcc4);border-radius:999px;cursor:pointer}
.sugg button:hover{background:rgba(var(--or-rgb),.24)}
.asst .pi{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;
  padding:.6rem .9rem;border-top:1px solid var(--v08);background:var(--f-champ)}
/* Le panneau de l'assistant est une surface, pas un accent. */
html.jour .asst .pi{background:#faf8f3}
.asst .pi .dr{margin-left:auto;display:flex;gap:.5rem}
/* La planche de vignettes : c est l ecran ou l on CHOISIT, il doit montrer. */
.pl{display:grid;grid-template-columns:repeat(auto-fill,minmax(9rem,1fr));gap:.5rem}
.pl .v{position:relative;border:2px solid var(--v10);border-radius:9px;
  overflow:hidden;cursor:pointer;background:var(--f-pied)}
.pl .v.on{border-color:var(--or);box-shadow:0 0 0 3px rgba(var(--or-rgb),.2)}
/* ⚠⚠ UNE ROTATION CSS NE CHANGE PAS LA BOITE. L image tournait bien, mais son
   encombrement restait celui d avant : elle debordait sur le titre de la case
   d a cote. La boite d apercu est donc CARREE (aspect-ratio:1) et l image y est
   centree en position absolue : dans un carre, une image qui tient avant la
   rotation tient encore apres, quel que soit le quart de tour. */
.pl .v .im{position:relative;aspect-ratio:1;overflow:hidden;background:var(--f-pied)}
.pl .v .im img{position:absolute;top:50%;left:50%;max-width:100%;max-height:100%;
  display:block;transform:translate(-50%,-50%)}
/* ⚠ LA VIGNETTE SE REDRESSE A L AFFICHAGE. Les pixels ne sont pas pivotes : on
   applique l etiquette EXIF en CSS, ce qui est gratuit et exact. L import, lui,
   pivote pour de vrai — ici on ne fait que REGARDER. */
.pl .v .im img.o2{transform:translate(-50%,-50%) scaleX(-1)}
.pl .v .im img.o3{transform:translate(-50%,-50%) rotate(180deg)}
.pl .v .im img.o4{transform:translate(-50%,-50%) scaleY(-1)}
.pl .v .im img.o5{transform:translate(-50%,-50%) rotate(90deg) scaleX(-1)}
.pl .v .im img.o6{transform:translate(-50%,-50%) rotate(90deg)}
.pl .v .im img.o7{transform:translate(-50%,-50%) rotate(270deg) scaleX(-1)}
.pl .v .im img.o8{transform:translate(-50%,-50%) rotate(270deg)}
.pl .v .att{display:flex;align-items:center;justify-content:center;height:100%;
  color:var(--tx2);font-size:.72rem}
.pl .v .lg{padding:.25rem .4rem;font-size:.6875rem;color:var(--tx-c3cede);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pl .v .dt2{padding:0 .4rem .3rem;font-size:.6875rem;color:var(--tx2)}
.pl .v .ck{position:absolute;top:.3rem;left:.3rem;width:1.1rem;height:1.1rem;
  border-radius:4px;background:rgba(11,18,32,.85);border:1px solid var(--v30);
  display:flex;align-items:center;justify-content:center;font-size:.75rem;color:var(--tx-or)}
.pl .v.on .ck{background:var(--or);color:#1a1208;border-color:var(--or)}
/* Le chargement, au centre, avant la planche. */
.chargement{display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:.6rem;min-height:16rem;text-align:center}
.chargement .gros{font-weight:700;font-size:1rem;line-height:1.3}
.chargement .cpt{font-variant-numeric:tabular-nums;font-size:1.3rem;color:var(--tx-or);font-weight:800}
.chargement .aide{max-width:26rem}
.chargement .tourne{width:2.2rem;height:2.2rem;border-radius:50%;
  border:3px solid rgba(var(--or-rgb),.25);border-top-color:var(--or);
  animation:vire 900ms linear infinite}
@keyframes vire{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.chargement .tourne{animation:none}}
.src{display:flex;flex-direction:column;gap:.4rem}
.src .l{display:flex;align-items:center;gap:.6rem;padding:.55rem .7rem;cursor:pointer;
  border:1px solid var(--v12);border-radius:9px}
.src .l:hover{background:var(--v04)}
.src .l.on{border-color:var(--or);background:rgba(var(--or-rgb),.1)}
.src .l b{font-size:.9rem}
.but{display:flex;flex-direction:column;gap:.4rem;margin-top:.5rem}
.but label{display:flex;gap:.55rem;align-items:flex-start;padding:.5rem .65rem;
  border:1px solid var(--v12);border-radius:9px;cursor:pointer;margin:0;color:var(--tx);font-size:.84rem}
.but label.on{border-color:var(--or);background:rgba(var(--or-rgb),.1)}
.but label input{width:auto;margin-top:.15rem}
.but label .d{display:block;font-size:.72rem;color:var(--tx2);margin-top:.1rem}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/** Page complète de la fenêtre native « Photos ». */
function pagePhotos() {
  return `${TETE()}
<title>${T("Photos — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.image}</span><h1>${T("Photos")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES()}
  var msg = document.getElementById('msg');
  var corps = document.getElementById('corps');

  var D = null;
  var Q = '';
  var TRI = 'recent';
  /* LE FILTRE ATTACHÉES / LIBRES (2026-10-18, sa demande) — « attachée » = une fiche l'emploie (voir Photos._fichesDe). */
  var ATT = 'tout';
  var CAB_VU = false;
  var PAGE = 0;
  var DETAIL = null;        // la ligne ouverte
  var ATTACHE = false;      // le selecteur d article est deploye
  var PRODUITS = null;      // sa derniere reponse
  var PRODUITS_TOTAL = 0;   // combien CORRESPONDENT (avant le plafond de 50)
  var PQ = '';
  /* ⚠⚠ L'INSPECTEUR ET LA LIGNE DU TABLEAU ARMAIENT LA MÊME VARIABLE, et pas
     avec la même chose : la ligne y mettait l'IDENTIFIANT de la photo, le
     panneau un simple oui/non. Comme les deux « var » portaient le même nom, il
     n'y avait qu'UNE variable — armer la suppression d'une ligne du tableau
     armait donc AUSSI, en silence, le bouton « Retirer de la médiathèque » du
     panneau ouvert à côté. Le clic suivant y supprimait la photo sans jamais
     avoir demandé confirmation POUR ELLE.
     ⚠ UN AVERTISSEMENT QUI N'A PAS ÉTÉ MONTRÉ NE PROTÈGE PERSONNE — et c'est
     exactement ce qui se passait. Deux gestes, deux variables. */
  var SUPPR_ARME_INSP = false;   // le panneau : oui/non
  var VIDER_ARME = false;
  var OCCUPE = false;       // un travail long est en cours : on desarme les gestes
  var VEILLE = null;        // le chien de garde de ce travail
  /* Le CHOIX vit hors du dessin : il survit a un changement de page et de tri.
     ⚠ Sans cela, cocher douze photos puis trier par poids les decocherait
     toutes, et l on s en apercevrait apres avoir lance le traitement. */
  var CHOIX = {};
  var LOT_NOM = '';         // le nom donne au prochain lot importe
  var TAILLE = 24;          // photos par page
  /* ══ TROIS MODES D AFFICHAGE ET LA PAGE AUTOMATIQUE (2026-09-26) ══════════
     Sa demande : « ajoute des modes d affichage style vignettes, liste
     compacte, liste, et fais une pagination pour eviter qu on doive scroller,
     ca suppose etre en auto ».
     • VUE : 'liste' (le tableau d origine), 'compacte' (le meme, serre),
       'vignettes' (une grille de cartes a grande image). Les GESTES sont les
       memes partout : case, renommer, traitements, pivoter, fiche, supprimer —
       ils passent par les memes attributs data-*.
     • AUTO : la taille de page est CALCULEE pour remplir la hauteur visible —
       lignes, ou colonnes x rangees de vignettes — puis redemandee au site.
       Recalculee au redimensionnement. ⚠ Plus de nombre fixe (2026-10-12) :
       24 a 500 par page faisaient defiler la zone. Aucune glissiere.
     ⚠ Retenus sur le POSTE : c est l ecran qui decide, et l ecran du comptoir
       n est pas celui du bureau.
     ⚠ PAR LE PRINCIPAL, PAS localStorage (2026-10-25, audit) : la page est en
       data:text/html, localStorage y leve SecurityError — la vue choisie n etait
       JAMAIS retenue. La reponse arrive apres le premier dessin : on redessine
       seulement si personne n a change de vue entre-temps. */
  var VUE = 'liste', AUTO = true, _vueChoisie = false;
  try {
    if (P && P.memoPosteLire) P.memoPosteLire('photosVue').then(function(_vu){
      if (_vueChoisie || _vu === VUE) return;
      if (_vu === 'liste' || _vu === 'compacte' || _vu === 'vignettes') { VUE = _vu; if (D) dessiner(); }
    });
  } catch (e) {}
  function retenir(){
    _vueChoisie = true;
    try { if (P && P.memoPosteEcrire) P.memoPosteEcrire('photosVue', VUE); } catch (e) {}
  }
  /* Combien d elements tiennent dans la zone, sans defiler. Rien n est fait
     tant que la zone n a pas de hauteur (fenetre cachee, banc sans rendu). */
  var _autoT = null;
  function mesurerAuto(){
    if (!AUTO || !D) return;
    var z = document.getElementById('p-zone');
    if (!z || !(z.clientHeight > 40) || !(z.clientWidth > 40)) return;
    var n, gap = 10;
    if (VUE === 'vignettes') {
      /* ⚠ LES COLONNES SE LISENT DANS LA GRILLE, LA LIGNE « TOUT CHOISIR » SE RETRANCHE (2026-10-18, sa capture à
         2000 × 1200 : 12 vignettes, une rangée de 7 et une de 5, la place d'une troisième rangée vide). On divisait la
         largeur par celle d'une carte — or une carte s'ÉTIRE (1fr) : le compte tombait juste à une largeur, faux à
         une autre. La grille, elle, dit combien de colonnes elle a posées ; et la page est un multiple exact du nombre
         de colonnes — la dernière rangée est toujours pleine. */
      var c = z.querySelector('.vcarte'), gr = z.querySelector('.vgrille'), te = z.querySelector('.vtete');
      var hC = c ? c.offsetHeight + gap : 250;
      var cols = 0;
      try { cols = gr ? String(getComputedStyle(gr).gridTemplateColumns || '').split(' ').filter(function(x){ return x && x !== 'none'; }).length : 0; } catch (e) { cols = 0; }
      if (!cols) cols = Math.max(1, Math.floor((z.clientWidth + gap) / 180));
      var dispo = z.clientHeight - (te ? te.offsetHeight : 0) + gap;
      var rangs = Math.max(1, Math.floor(dispo / hC));
      /* (2026-12-02, sa demande : « ajuste photo pour que 3 rangées tiennent dans une page ») */
      if (gr && c) {
        var im = c.querySelector('.vimg'), hIm = im ? im.offsetHeight : 130, reste = hC - hIm;
        /* (2026-12-02, « que ça se remplisse ») LES RANGÉES REMPLISSENT LA HAUTEUR : autant de rangées qu'il en tient à
           130 px (3 au moins), puis l'image grandit ou rapetisse (70 à 240 px) pour qu'elles occupent toute la zone. */
        var R = Math.max(3, Math.floor(dispo / (reste + 130)));
        var h = Math.max(70, Math.min(240, Math.floor(dispo / R) - reste));
        if (h !== hIm) { document.documentElement.style.setProperty('--vimg-h', h + 'px'); }
        hC = reste + h;
        rangs = Math.max(1, Math.floor(dispo / hC));
      }
      n = cols * rangs;
    } else {
      var tr = z.querySelector('tbody tr'), th = z.querySelector('thead');
      var hL = tr ? tr.offsetHeight : (VUE === 'compacte' ? 40 : 62);
      try {
        var tb = z.querySelector('table');
        var esp = tb ? parseFloat(String(getComputedStyle(tb).borderSpacing || '').split(' ')[1]) : 0;
        if (esp > 0) hL += esp;
      } catch (e) {}
      n = Math.max(1, Math.floor((z.clientHeight - ((th && th.offsetHeight) || 32)) / hL));
    }
    /* ⚠ LE SITE BORNE LA PAGE ENTRE 1 ET 500 (Photos._photosDonnees, plancher abaisse de 5 a 1 le
       2026-10-25, audit). On demande EXACTEMENT ce qui tient : forcer 5 dans une zone taillee pour 3
       coupait les deux dernieres, et la page suivante commencait apres elles — jamais visibles.
       (Un site encore au plancher de 5 rend 5 : le defaut d avant, pas pire.) */
    n = Math.min(500, Math.max(1, n));
    if (!isFinite(n) || n === TAILLE) return;
    /* On garde la premiere photo affichee en vue : la page change de taille,
       pas de contenu. */
    var premier = PAGE * TAILLE;
    TAILLE = n; PAGE = Math.floor(premier / n);
    charger();
  }
  window.addEventListener('resize', function(){
    clearTimeout(_autoT); _autoT = setTimeout(mesurerAuto, 200);
  });
  /* ⚠ LA FENÊTRE ANCRÉE OU DÉTACHÉE NE CHANGE PAS TOUJOURS DE TAILLE « À LA FENÊTRE » : le panneau de détail qui s'ouvre,
     la barre qui passe sur deux lignes changent la place de la grille sans événement resize. On observe donc le corps. */
  try {
    new ResizeObserver(function(){ clearTimeout(_autoT); _autoT = setTimeout(mesurerAuto, 120); }).observe(document.body);
  } catch (e) {}
  /* LE RATTRAPAGE DES ATTACHES (2026-10-18) : une fois par jour et par poste, les photos LIBRES qu'une fiche emploie
     déjà (copie recompressée, depuis avant le lien) sont retrouvées à l'empreinte visuelle et attachées — la Chemise
     Walla et ses PH-000072 / PH-000074, par exemple. Le résultat est dit. */
  var _rattrapeFait = false;
  function rattraperUneFois(){
    if (_rattrapeFait || !D || !D.peutModifier) return;
    _rattrapeFait = true;
    var jour = new Date().toISOString().slice(0, 10);
    // « Une fois par jour et par poste » : la mémoire du poste, pas localStorage
    // (absent en data:text/html — le rattrapage repartait à CHAQUE ouverture ; 2026-10-25, audit).
    var lire = (P && P.memoPosteLire) ? P.memoPosteLire('photosRattrapage') : Promise.resolve(null);
    lire.then(function(dernier){ if (dernier !== jour + '|2') lancer(); }, lancer);
    function lancer(){ appeler('photos:rattraper', []).then(function(r){
      try { if (P && P.memoPosteEcrire) P.memoPosteEcrire('photosRattrapage', jour + '|2'); } catch (e) {}
      if (r && r.ok && r.parProjet && !(r.attachees || []).length) { charger(); return; }
      if (!r || !r.ok || !(r.attachees || []).length) return;
      dire(r.attachees.length + ' ' + (r.attachees.length > 1 ? '${T("photos retrouvées dans des fiches et attachées :")}' : '${T("photo retrouvée dans une fiche et attachée :")}') + ' '
        + r.attachees.slice(0, 6).map(function(a){ return a.code + ' (' + a.produit + ')'; }).join(', ') + (r.attachees.length > 6 ? '…' : ''), 'bon');
      charger();
    }); }
  }
  var LOTS = null;          // l historique, quand il est ouvert
  /* ══════════════════════════════════════════════════════════════════════════
     L ASSISTANT DE TRAITEMENT EN LOT — trois etapes
       1. LA SOURCE : une cle branchee, ou les photos deja importees.
       2. LE CHOIX : ce que la source contient, avec vignettes, tri par date, et
          uniquement les formats que l on sait lire.
       3. LE TRAITEMENT : nommer le lot et choisir ce qu on veut en faire.
     ⚠ LIRE N EST PAS IMPORTER : rien n entre dans la photothèque avant l etape 3.
     ══════════════════════════════════════════════════════════════════════════ */
  var ASSIST = null;        // { etape, sources, lecteur, fichiers, choix, tri, nom, but }
  var VIGNETTES = {};       // chemin -> data URL, chargees a la demande
  var ORIENT = {};          // chemin -> orientation EXIF (1 a 8)
  var RENOMME = '';         // la photo dont le nom est en cours de modification
  var SUPPR_ARME = '';      // la photo dont la suppression est armee

  /* ⚠⚠ UN DRAPEAU QUI NE SE LEVE PAS BLOQUE LA FENETRE POUR TOUJOURS.
     Signale le 2026-08-09 : << Recherche de cles USB... >> restait a l ecran, et
     tout import suivant repondait << un import est deja en cours >> alors que
     rien ne tournait. La cause n est pas dans un appel precis : c est que
     OCCUPE etait pose a la main et rendu a la main, sur le seul chemin de
     succes. Une reponse perdue — quelle qu en soit la raison — laissait la
     fenetre morte jusqu a sa reouverture, sans un mot.

     Deux regles, ici, une fois pour toutes :
       ① ON POSE ET ON REND AU MEME ENDROIT (occuper / liberer) ;
       ② UN TRAVAIL QUI NE REPOND PAS FINIT PAR LE DIRE. Le chien de garde rend
          le drapeau et NOMME le silence. Mieux vaut une fenetre qui avoue
          n avoir pas eu de reponse qu une fenetre qui refuse tout sans raison. */
  var VEILLE_MS = 60000;
  function occuper(mot){
    OCCUPE = true;
    dire(mot);
    clearTimeout(VEILLE);
    VEILLE = setTimeout(function(){
      if (!OCCUPE) return;
      liberer();
      dire('${T("Aucune réponse de la fenêtre principale pour cette opération.")} '
        + '${T("Elle a peut-être abouti quand même — rechargez la liste pour voir.")}', 'err');
    }, VEILLE_MS);
  }
  function liberer(){
    OCCUPE = false;
    clearTimeout(VEILLE);
    VEILLE = null;
  }
  /* ⚠ ON NE REFUSE JAMAIS EN SILENCE. Un bouton qui ne fait rien passe pour
     casse ; un bouton qui dit pourquoi il attend passe pour occupe. */
  function occupeDeja(quoi){
    if (!OCCUPE) return false;
    dire(quoi + ' ${T("— opération en cours. Réessayez.")}', 'att');
    return true;
  }

  /* ⚠ UN PLAFOND PAR FICHIER, ET IL EST DIT. L image traverse le pont en clair :
     une photo de 40 Mo bloquerait le canal plusieurs dizaines de secondes pour
     finir en delai. Refuser en NOMMANT le fichier vaut mieux qu un ecran fige. */
  var MAX_OCTETS = 25 * 1024 * 1024;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Mise à jour en cours. Opération suspendue.")}',
    session:            '${T("Session requise. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès à la photothèque.")}',
    droit_produit:      '${T("Attacher une photo modifie une fiche produit — votre rôle ne le permet pas.")}',
    indisponible:       '${T("Module indisponible. Actualisez la fenêtre principale (Ctrl+R).")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("Délai dépassé.")}',
    operation_inconnue: '${T("Mise à jour de l’application requise.")}',
    module_photos:      '${T("Photothèque indisponible. Actualisez (Ctrl+R) ou reconnectez-vous.")}',
    introuvable:        '${T("Cette photo n’existe plus.")}',
    version_site:       '${T("Fenêtre principale à actualiser (Ctrl+R).")}',
    produit_introuvable:'${T("Cet article n’existe plus.")}',
    image_absente:      '${T("Aucune image lisible dans ce fichier.")}',
    non_isolee:         '${T("Isolez d’abord le vêtement : un fond se pose derrière un détourage.")}',
    isolation:          '${T("L’isolation a échoué.")}',
    fond:               '${T("Le fond n’a pas pu être appliqué.")}',
    attache:            '${T("Échec de l’opération. Réessayez.")}',
    import:             '${T("L’import a échoué.")}',
    nuage:              '${T("Échec de l’opération. Réessayez.")}',
    /* Le NIP des photos (2026-10-19) : retirer une photo d un article l exige, le serveur le verifie. */
    photos_nip_absent:  '${T("Aucun NIP des photos n’est défini : seul un administrateur général peut retirer une photo d’un article. Il se définit dans Configuration › NIP.")}',
    photos_nip_bloque:  '${T("Trop d’essais faux — les retraits de photos sont bloqués 15 minutes.")}',
    photos_nip_requis:  '${T("Retirer une photo d’un article exige le NIP des photos.")}',
    photos_nip_faux:    '${T("NIP incorrect.")}',
    usb_hors_app:       '${T("La détection de clé USB n’existe que dans l’application de bureau.")}',
    export_hors_app:    '${T("L’enregistrement de fichier n’existe que dans l’application de bureau.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    var t = MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.');
    if (r && r.detail) t += ' (' + esc(String(r.detail).slice(0, 140)) + ')';
    return t;
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }
  function vide(titre, detail){
    corps.innerHTML = '<div class="vide"><strong>' + esc(titre)
      + '</strong><div style="margin-top:.4rem">' + esc(detail || '') + '</div></div>';
  }
  function poids(n){
    if (!n) return '—';
    return szOctets(n);
  }

  /* ── LE DESSIN ─────────────────────────────────────────────────────────── */
  function dessiner(){
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    var ro = !D.peutModifier;
    var h = '';

    if (ro) {
      h += '<div class="carte" style="border-color:rgba(180,120,10,.4)">'
        + '<span class="pill att">${T("◉ Lecture seule")}</span> '
        + '<span class="aide">${T("Votre rôle permet de consulter la photothèque, pas de la modifier.")}</span></div>';
    }

    /* ══════════════════════════════════════════════════════════════════════
       LA BARRE DE COMMANDE
       ⚠ TOUT SUR UNE LIGNE, ET LES COMPTEURS AVEC. Quatre grandes tuiles
       occupaient un tiers de l ecran pour quatre nombres qu on lit en une
       seconde : c est de la place prise a ce qu on vient VRAIMENT faire, le
       tableau. Les compteurs deviennent une ligne d etat.
       ⚠ LA ZONE DE DEPOT NE PARAIT QUE QUAND ELLE SERT — quand il n y a rien.
       Un rectangle en pointille de 150 px au-dessus d une liste garnie est un
       panneau publicitaire pour une action qu on peut faire d un bouton. Le
       glisser-deposer, lui, marche partout dans la fenetre. */
    h += '<div class="cmd">'
      + '<button class="prim" id="p-choisir"' + (ro ? ' disabled' : '') + '>${T("＋ Importer")}</button>'
      /* ⚠ LE CHAMP << NOM DU LOT >> A QUITTE CETTE BARRE. Il n y servait a rien
         tant qu on n avait pas choisi de photos, et il encombrait la seule
         ligne qu on regarde tout le temps. Il vit maintenant a l etape ou il
         a un sens : quand le lot existe. */
      + (ro ? '' : '<button id="p-assistant"'
          + ' title="${T("Choisir une source, sélectionner les photos, puis les traiter")}">'
          + '${T("⚙ Traitement en lot")}</button>')
      /* « Fond uni du catalogue » (2026-10-06) RETIRÉ de la barre le 2026-10-14, sa demande (« retire ça, je ne
         sais pas ce que c est ») — il échouait de surcroît sur une fiche dont additionalImages n est pas une
         liste. Le gestionnaire plus bas reste inerte : il ne trouve plus le bouton (garde « if (fcat) »). */
      /* « Studio virtuel » (mise en scène Photoroom) RETIRÉ de la barre le 2026-10-14, sa demande. Le gestionnaire
         plus bas ne trouve plus le bouton (garde « if (stud) »). */
      + '<span class="sep"></span>'
      // (2026-10-25, audit) Phrases entières dans T() ; le tri n est pas « Nombre de photos par page ».
      + '<input aria-label="${T("Code, nom, article")}" type="search" id="p-q" placeholder="${T("Rechercher…")}" value="' + esc(Q) + '">'
      + '<select id="p-tri" aria-label="${T("Ordre de tri")}">'
      + opt('recent', '${T("Plus récentes")}') + opt('code', '${T("Par code")}') + opt('name', '${T("Par nom")}')
      + opt('linked', '${T("Liées d’abord")}') + opt('size', '${T("Plus lourdes")}')
      + '</select>'
      + '<select id="p-att" aria-label="${T("Attachées ou libres")}">'
      + '<option value="tout"' + (ATT === 'tout' ? ' selected' : '') + '>${T("Toutes")}</option>'
      + '<option value="attachees"' + (ATT === 'attachees' ? ' selected' : '') + '>${T("Attachées")}</option>'
      + '<option value="originales"' + (ATT === 'originales' ? ' selected' : '') + '>${T("Originales")}</option>'
      + '<option value="cabine"' + (ATT === 'cabine' ? ' selected' : '') + '>${T("Cabine")}</option>'
      + '<option value="libres"' + (ATT === 'libres' ? ' selected' : '') + '>${T("Libres")}</option>'
      + '</select>'
      + '<span class="vues" role="group" aria-label="${T("Mode d’affichage")}">'
      + [['vignettes', '${T("Vignettes")}'], ['compacte', '${T("Liste compacte")}'], ['liste', '${T("Liste")}']].map(function(v){
          return '<button type="button" class="vue' + (VUE === v[0] ? ' on' : '') + '" data-vue="' + v[0] + '"'
            + ' aria-pressed="' + (VUE === v[0]) + '">' + v[1] + '</button>';
        }).join('')
      + '</span>'
      + '<span class="droite">'
      + (DERNIER_SUIVI && !SUIVI
          ? '<button class="mini" id="p-suivi" title="${T("Revoir le compte rendu du dernier traitement")}">${T("Dernier suivi")}</button>'
          : '')
      + '<button class="mini" id="p-lots"' + (D.total ? '' : ' disabled')
      + ' title="' + (D.total ? '${T("Historique des lots importés")}'
                             : '${T("Aucune photo : il n’y a pas encore de lot")}') + '">${T("Lots")}</button>'
      /* ⚠ PLUS DE BOUTON « Traitements IA » ICI (2026-08-10) : c'est un JOURNAL,
         et les journaux ne s'ouvrent plus depuis d'autres fenêtres — ils vivront
         dans la fenêtre Journaux unifiée (palier 5). L'écran reste accessible par
         le menu Configuration en attendant. */
      + (D.total && !ro
          ? '<button class="mini" id="p-controler" title="${T("Vérifier la couleur et l’aplomb des photos cochées, sinon de toutes les photos des articles")}">${T("Contrôler les photos")}</button>'
          : '')
      + (D.total && !ro
          ? '<button class="mini" id="p-effacer-nl" title="${T("Retirer les photos importées un jour donné qui ne sont liées à aucun article")}">'
            + '${T("Effacer les photos non liées…")}' + '</button>'
          : '')
      + (D.total && !ro
          ? '<button class="mini danger" id="p-vider">' + '${T("Tout vider")}' + '</button>'
          : '')
      + '</span></div>';

    /* ══ LA REFONTE DE L INVENTAIRE, APPLIQUEE A LA PHOTOTHEQUE (2026-09-25) ══
       Les comptes de la ligne d etat deviennent quatre tuiles ; l isolee (sans
       article) s allume en ambre s il y en a. L espace R2 garde sa ligne a lui,
       son lien de mesure et sa note : c est une MESURE, pas une somme. */
    var tu = function(lib, val, sous, ton){
      return '<div class="tuile"><div class="lbl">' + lib + '</div><div class="val' + (val && ton ? ' ' + ton : '') + '">'
        + val + '</div><div class="sub">' + sous + '</div></div>';
    };
    h += szTuiles('<div class="tuiles">'
      + tu('${T("Photos")}', D.total,
          /* « 80 affichées » quand la page en montre 6 : le mot etait faux (2026-10-02).
             C est ce que la RECHERCHE retient, pas ce que l ecran affiche. */
          (D.trouvees < D.total
            ? D.trouvees + ' ' + szPl(D.trouvees, '${T("retenue par la recherche")}', '${T("retenues par la recherche")}')
            : '${T("dans la photothèque")}'), '')
      + tu('${T("Attachées")}', D.liees, '${T("liées à un article")}', '')
      + tu('${T("Isolées")}', D.isolees, '${T("sans article")}', 'att')
      + tu('${T("Espace rangé")}', poids(D.poidsTotal), '${T("somme des fiches")}', '')
      + '</div>');
    /* ⚠ LA LIGNE D ETAT EST RETIREE (2026-09-26, sa capture : « retire cela
       aussi » sur « mesurer l espace R2 »). Son « N affichees sur N » repetait la
       tuile Photos, et il ne restait qu elle autour du lien. La mesure de R2
       (mesurerEspace) a ete retiree du code le 2026-10-25 (audit). */

    if (!ro && !D.total) {
      h += '<div class="depot" id="p-depot">'
        + '<div class="gros">${T("Glissez-déposez vos photos ici")}</div>'
        + '<div class="pt">${T("ou cliquez pour choisir des fichiers")}'
        + (D.bureau ? ' ${T("· ou « Clé USB »")}' : '') + '</div></div>';
    }

    h += '<div class="carte pz">';
    var rows = D.lignes || [];
    if (!rows.length) {
      /* ⚠ TROIS ETATS, PAS DEUX. Dire << Aucune photo >> pendant la
         synchronisation ferait croire que la mediatheque a ete perdue. */
      h += '<div class="vide">' + (!D.charge
        ? '${T("Lecture de la photothèque…")}'
        : (D.total ? '${T("Aucune photo ne correspond à cette recherche.")}'
                   : '${T("Aucune photo. Déposez-en ci-dessus.")}')) + '</div>';
    } else {
      h += '<div class="zone' + (AUTO ? ' auto' : '') + '" id="p-zone">';
      if (VUE === 'vignettes') {
        h += '<div class="vtete"><label class="dt"><input type="checkbox" id="p-tout"> ${T("Tout choisir sur cette page")}</label></div>'
          + '<div class="vgrille">' + rows.map(carteVignette).join('') + '</div>';
      } else {
        h += '<table class="grille' + (VUE === 'compacte' ? ' compacte' : '') + '"><thead><tr>'
          + '<th style="width:26px"><input type="checkbox" id="p-tout" title="${T("Tout choisir sur cette page")}"></th>'
          + '<th style="width:46px"></th><th>${T("Code")}</th><th>${T("Nom")}</th>'
          + '<th>${T("Article lié")}</th><th class="num">${T("Poids")}</th><th>${T("État")}</th>'
          + '</tr></thead><tbody>'
          + rows.map(ligne).join('') + '</tbody></table>';
      }
      h += '</div>';
      if ((D.pages || 1) > 1) {
        h += '<div class="pagi">'
          + '<button class="mini" id="p-prec"' + (D.page <= 0 ? ' disabled' : '') + '>◀</button>'
          + '<span>${T("Page ")}' + (D.page + 1) + ' / ' + D.pages + '</span>'
          + '<button class="mini" id="p-suiv"' + (D.page >= D.pages - 1 ? ' disabled' : '') + '>▶</button>'
          + '</div>';
      }
    }
    h += '</div>';

    h += barreLot();
    if (DETAIL) h += boiteDetail();
    // ⚠ La classe se pose sur BODY et non sur le corps : c est elle qui decale
    // a la fois le tableau et le panneau de suivi, qui vit hors du corps.
    else if (ASSIST) h += assistHtml();
    else if (SCENE_OUVERT) h += sceneHtml();
    else if (RETRAIT_OUVERT) h += retraitHtml();
    else if (LOTS) h += lotsHtml();
    document.body.classList.toggle('insp', !!DETAIL && !ASSIST);
    if (APERCU_DETACHE && DETAIL) apercuDetacher(false);
    corps.innerHTML = h;
    brancher();
    // La page automatique : mesuree une fois la zone dessinee.
    if (AUTO) { clearTimeout(_autoT); _autoT = setTimeout(mesurerAuto, 30); }
  }

  function nbChoisies(){ return Object.keys(CHOIX).length; }

  /* ══ LE CHOIX AU CLAVIER ET A LA SOURIS, COMME DANS L EXPLORATEUR (2026-11-28, sa demande) ══════════════
     Maj+clic : toutes les photos ENTRE la derniere cliquee et celle-ci — dans l ORDRE FILTRE COMPLET (recherche,
     tri, filtre Attachees/Libres), pas seulement la page visible : la plage peut couvrir plusieurs pages, on lit
     alors les pages qu il faut (photos:donnees, 500 par appel). Comme l Explorateur, Maj+clic REMPLACE le choix
     par la plage ; Ctrl+Maj+clic l AJOUTE. Ctrl+clic : une photo bascule sans toucher aux autres. Clic sur la case :
     elle bascule, comme avant. Ctrl+A (le foyer dans la liste, pas dans un champ) : toutes les photos filtrees.
     Échap : plus rien de choisi. Trois vues, memes gestes (memes attributs data-id / data-chx).
     ⚠ LE POINT DE DEPART (ANCRE) est un rang dans l ordre filtre : il ne vaut que pour la recherche, le tri et le
       filtre ou il a ete pose — changer l un d eux l oublie (sinon la plage partirait d une autre photo). */
  var ANCRE = null;
  function cleFiltre(){ return Q + '|' + TRI + '|' + ATT; }
  function indexGlobal(id){
    var L = (D && D.lignes) || [];
    for (var j = 0; j < L.length; j++) if (L[j].id === id) return (D.page || 0) * (D.taille || TAILLE) + j;
    return -1;
  }
  function poserAncre(id){ var i = indexGlobal(id); ANCRE = i >= 0 ? { i: i, cle: cleFiltre() } : null; }
  function basculerChoix(id){
    if (CHOIX[id]) { delete CHOIX[id]; return; }
    var l = null;
    ((D && D.lignes) || []).forEach(function(x){ if (x.id === id) l = x; });
    CHOIX[id] = l ? { code: l.code, nom: l.nom } : { code: '', nom: id };
  }
  /* Les lignes de l ordre filtre, du rang de a au rang a (inclus). La page affichee suffit souvent. */
  function lignesFiltrees(de, a, fin){
    var L = (D && D.lignes) || [], base = (D.page || 0) * (D.taille || TAILLE);
    if (de >= base && a < base + L.length) { fin(L.slice(de - base, a - base + 1)); return; }
    var t = 500, p0 = Math.floor(de / t), p1 = Math.floor(a / t), acc = [];
    var suite = function(p){
      if (p > p1) { fin(acc.slice(de - p0 * t, a - p0 * t + 1)); return; }
      appeler('photos:donnees', [{ q: Q, tri: TRI, taille: t, page: p, attache: ATT }]).then(function(r){
        if (!r || !r.ok) { fin(null); return; }
        acc = acc.concat(r.lignes || []);
        suite(p + 1);
      });
    };
    suite(p0);
  }
  function choisirPlage(i, ajouter){
    if (i < 0) return;
    var a0 = (ANCRE && ANCRE.cle === cleFiltre()) ? ANCRE.i : i;
    lignesFiltrees(Math.min(a0, i), Math.max(a0, i), function(l){
      if (!l) { dire('${T("La plage choisie n’a pas pu être lue — réessayez.")}', 'err'); return; }
      if (!ajouter) CHOIX = {};
      l.forEach(function(x){ CHOIX[x.id] = { code: x.code, nom: x.nom }; });
      SUP_LOT_ARME = false;
      dessiner();
    });
  }
  function toutChoisirFiltre(){
    var n = (D && (D.trouvees || (D.lignes || []).length)) || 0;
    if (!n) return;
    lignesFiltrees(0, n - 1, function(l){
      if (!l) { dire('${T("La plage choisie n’a pas pu être lue — réessayez.")}', 'err'); return; }
      l.forEach(function(x){ CHOIX[x.id] = { code: x.code, nom: x.nom }; });
      SUP_LOT_ARME = false;
      dessiner();
    });
  }
  document.addEventListener('keydown', function(ev){
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey || String(ev.key || '').toLowerCase() !== 'a') return;
    if (!D || DETAIL || ASSIST || SCENE_OUVERT || RETRAIT_OUVERT || LOTS || VISIO || document.querySelector('.voile.cj, .szc-voile')) return;
    var ae = document.activeElement;
    var saisie = ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT' || ae.isContentEditable
      || (ae.tagName === 'INPUT' && String(ae.type || '').toLowerCase() !== 'checkbox'));
    if (saisie) return;   // dans un champ, Ctrl+A garde son sens : tout le texte du champ
    var z = document.getElementById('p-zone');
    if (ae && ae !== document.body && !(z && z.contains(ae))) return;
    ev.preventDefault();
    toutChoisirFiltre();
  });

  /* ══════════════════════════════════════════════════════════════════════════
     L ASSISTANT — dessin et conduite
     ══════════════════════════════════════════════════════════════════════════ */
  /* (2026-10-25, audit) La liste BUTS (trois traitements sans bouton depuis le 2026-10-17) est retirée. */

  /* ══════════════════════════════════════════════════════════════════════════
     L HISTORIQUE DES LOTS
     ⚠⚠ IL EXISTE PARCE QU ON N A PAS PU DEFAIRE. Le 2026-08-09, l ancien import
     automatique a verse 66 photos d une cle sans que personne n ait rien
     demande, et rien ne permettait de les retrouver ENSEMBLE pour les retirer.
     ⚠ ON COMPTE SUR LES PHOTOS, PAS SUR UN REGISTRE A PART : un registre
     deriverait au premier retrait fait a la main — il dirait << 66 >> alors
     qu il en reste douze.
     ══════════════════════════════════════════════════════════════════════════ */
  var LOT_ARME = '';
  var LOTS_VERSION = '';
  var SUP_LOT_ARME = false;

  /* ⚠⚠ LES LOTS SE COMPOSENT ICI, A PARTIR DE LA LISTE DES PHOTOS. L operation
     dediee rendait des objets qui arrivaient VIDES a ce bout du pont — mesure :
     la fenetre recevait des chaines de trois caracteres la ou elle attendait des
     fiches, d ou les << undefined >> et le << lot inconnu >> a la suppression.
     Le calcul cote site etait pourtant juste (banc d essai a l appui).
     Plutot que de poursuivre une serialisation qui se comporte mal sur une forme
     precise, on emprunte la MEME forme que le tableau des photos — un tableau
     d objets plats, eprouve depuis des mois. Une forme qui marche partout
     ailleurs vaut mieux qu une explication. */
  function lotsOuvrir(){
    dire('${T("Lecture des lots…")}');
    appeler('photos:toutes', []).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      var par = {};
      (r.photos || []).forEach(function(x){
        var id = x.lotId || '@avant';
        if (!par[id]) {
          par[id] = { id: id, nom: x.lotNom || '', source: x.lotSource || '',
                      ts: x.lotTs || 0, nombre: 0, poids: 0, liees: 0, traitees: 0 };
        }
        var l = par[id];
        l.nombre++;
        l.poids += (x.poids || 0);
        if (x.lie) l.liees++;
        if (x.traite) l.traitees++;
        if ((x.lotTs || 0) > l.ts) l.ts = x.lotTs;
      });
      if (par['@avant']) {
        par['@avant'].nom = '${T("Avant le suivi des lots")}';
        par['@avant'].source = '${T("origine inconnue")}';
      }
      LOTS = Object.keys(par).map(function(k){ return par[k]; })
        .sort(function(a, b){ return (b.ts || 0) - (a.ts || 0); });
      LOTS_VERSION = '';
      LOT_ARME = '';
      /* ⚠⚠ LA FENETRE ET LE SITE PEUVENT NE PAS ETRE DE LA MEME VERSION. La
         fenetre vit dans l application (mise a jour par installation) ; les
         coeurs vivent dans le site (mis a jour par le reseau, avec un cache).
         Quand le site est perime, le coeur rend des lots SANS leurs compteurs, et
         l ecran affichait << undefined >> partout — ce qui ressemble a un bogue
         alors que c est un decalage. On le NOMME, avec le geste qui repare. */
      /* ⚠⚠ QUAND LES COMPTEURS MANQUENT, ON DIT CE QU ON A RECU. Afficher
         << undefined >> laisse deviner ; nommer les champs REELLEMENT rendus par
         le coeur permet de trancher en un coup d oeil entre << module du site
         perime >> et << autre chose >>. Un diagnostic vaut mieux qu une
         supposition, et celui-ci tient sur une ligne. */
      if (LOTS.length && typeof LOTS[0].nombre !== 'number') {
        var champs = [];
        try { champs = Object.keys(LOTS[0]); } catch (e) { champs = []; }
        dire('${T("Les lots arrivent sans leurs compteurs (champs reçus :")} '
          + esc(champs.join(', ') || '${T("aucun")}') + '${T("). Rechargez avec")} '
          + '${T("« Affichage ▸ Recharger (vider le cache) » ; si cela persiste,")} '
          + '${T("transmettez-moi cette ligne.")}', 'err');
      } else dire('');   // (2026-10-25, audit) en else : il effaçait aussitôt le diagnostic ci-dessus
      dessiner();
    });
  }
  /* (2026-10-25, audit) LA MESURE DE L ESPACE R2 (photos:espace) EST RETIRÉE : aucun bouton ne la lançait
     depuis le 2026-09-26 — du code qui faisait croire à une fonction. */
  function lotsFermer(){ LOTS = null; LOT_ARME = ''; dessiner(); }

  function nb(v){ return (typeof v === 'number' && isFinite(v)) ? v : '—'; }

  function lotsHtml(){
    var h = '<div class="asst"><div class="bo">'
      + '<div class="tt"><h3>${T("Lots importés")}</h3>'
      + '<span class="etapes">' + LOTS.length + ' '
      + (LOTS.length > 1 ? '${T("lots")}' : '${T("lot")}') + '</span></div>'
      + '<div class="co">';
    /* ⚠⚠ LE DIAGNOSTIC EST DANS LE PANNEAU, PAS DANS LE BANDEAU DU BAS. Un
       message qu on ne voit pas ne diagnostique rien — et le bandeau s efface au
       bout de cinq secondes, souvent avant qu on ait fini de lire le tableau.
       Il nomme les champs REELLEMENT recus et la version du module qui a
       repondu : de quoi trancher entre << module perime >> et << autre chose >>
       sans avoir a supposer. */
    if (LOTS.length && typeof LOTS[0].nombre !== 'number') {
      var champs = [];
      try { champs = Object.keys(LOTS[0]); } catch (e) { champs = []; }
      h += '<div class="franc" style="margin-bottom:.6rem">'
        + '<b>${T("Les lots arrivent sans leurs compteurs.")}</b><br>'
        + '${T("Champs reçus :")} <code>' + esc(champs.join(', ') || '(aucun)') + '</code><br>'
        + '${T("Module du site :")} <code>' + esc(LOTS_VERSION || '${T("(non annoncée)")}') + '</code><br>'
        + '${T("Rechargez avec « Affichage ▸ Recharger (vider le cache) ». Si cela")} '
        + '${T("persiste, transmettez ces deux lignes.")}</div>';
    }
    if (!LOTS.length) h += '<div class="vide">${T("Aucune photo dans la photothèque.")}</div>';
    else {
      h += '<table><thead><tr><th>${T("Lot")}</th><th>${T("Entré")}</th><th class="num">${T("Photos")}</th>'
        + '<th class="num">${T("Traitées")}</th><th class="num">${T("Attachées")}</th><th class="num">${T("Poids")}</th>'
        + '<th></th></tr></thead><tbody>';
      LOTS.forEach(function(l){
        var arme = (LOT_ARME === l.id);
        var nLibres = Math.max(0, (l.nombre || 0) - (l.liees || 0));
        h += '<tr>'
          + '<td><b>' + esc(l.nom || '${T("Sans nom")}') + '</b>'
          + (l.source ? '<div class="dt">' + esc(l.source) + '</div>' : '') + '</td>'
          + '<td class="dt">' + (l.ts ? dateFr(l.ts) : '—') + '</td>'
          /* ⚠ UN NOMBRE MANQUANT S ECRIT << — >>, JAMAIS << undefined >>. Le mot
             << undefined >> ne veut rien dire pour qui lit l ecran : il donne
             l impression d un produit casse la ou il n y a qu une donnee
             absente. */
          + '<td class="num">' + nb(l.nombre) + '</td>'
          + '<td class="num">' + nb(l.traitees) + '</td>'
          + '<td class="num">' + nb(l.liees) + '</td>'
          + '<td class="num">' + poids(l.poids) + '</td>'
          + '<td style="white-space:nowrap">'
          + '<button class="mini" data-lotsel="' + esc(l.id) + '">${T("Tout cocher")}</button> '
          + (D.peutModifier
              ? '<button class="mini dgr" data-lotdel="' + esc(l.id) + '">'
                + '${T("Supprimer le lot")}' + '</button>'
              : '')
          + '</td></tr>';
      });
      h += '</tbody></table>';
    }
    h += '</div><div class="pi"><span class="aide">${T("Un lot est un import.")} '
      + '${T("Le retirer défait cet import d’un geste.")}</span>'
      + '<span class="dr"><button class="prim" id="l-fermer">${T("Fermer")}</button></span>'
      + '</div></div></div>';
    return h;
  }

  function lotsBrancher(){
    var f = document.getElementById('l-fermer');
    if (f) f.onclick = lotsFermer;
    Array.prototype.forEach.call(corps.querySelectorAll('[data-lotsel]'), function(b){
      b.onclick = function(){
        /* ⚠ COCHER UN LOT NE COCHE QUE CE QUI EST AFFICHE : les cases vivent sur
           les lignes, et une ligne d une autre page n existe pas encore. On le
           DIT plutot que de laisser croire a une selection complete. */
        var id = b.getAttribute('data-lotsel');
        var n = 0;
        (D.lignes || []).forEach(function(x){
          if ((x.lotId || '@avant') === id) { CHOIX[x.id] = { code: x.code, nom: x.nom }; n++; }
        });
        var lot = LOTS.filter(function(x){ return x.id === id; })[0];
        lotsFermer();
        dire(n
          ? (n + ' ' + szPl(n, '${T("photo cochée")}', '${T("photos cochées")}')
             + (lot && lot.nombre > n
                 ? (' ${T("— le lot en compte")} ' + lot.nombre + ' ${T("; sélection limitée à la page affichée.")}')
                 : '.'))
          : '${T("Sélection limitée à la page affichée.")}',
          n ? 'bon' : 'att');
      };
    });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-lotdel]'), function(b){
      b.onclick = function(){
        var id = b.getAttribute('data-lotdel');
        if (LOT_ARME !== id) {
          var lD = LOTS.filter(function(x){ return x.id === id; })[0] || {};
          var nL = Math.max(0, (lD.nombre || 0) - (lD.liees || 0));
          szConfirmer({ danger: true, titre: '${T("Supprimer le lot")}',
            texte: '${T("Le lot")}' + ' « ' + (lD.nom || '${T("Sans nom")}') + ' » ' + '${T("sera supprimé et ses photos non attachées seront retirées de la photothèque. Les photos attachées à un article sont conservées, afin qu’aucune fiche produit ne perde son image. Cette action est irréversible.")}',
            details: [['${T("Photos retirées")}', String(nL)], ['${T("Photos conservées (attachées)")}', String(lD.liees || 0)]],
            oui: '${T("Supprimer le lot")}' }).then(function(ok){ if (ok) { LOT_ARME = id; b.click(); } });
          return;
        }
        LOT_ARME = '';
        dire('${T("Suppression du lot…")}');
        appeler('lot:jeter', [id]).then(function(r){
          if (!r.ok) { dire(expliquer(r), 'err'); return; }
          dire(r.retirees + ' ' + szPl(r.retirees, '${T("photo retirée")}', '${T("photos retirées")}')
            + (r.gardees ? ' · ' + r.gardees + ' ' + szPl(r.gardees, '${T("gardée car attachée à un article")}', '${T("gardées car attachées à un article")}') : '')
            + (r.echecs ? ' · ' + r.echecs + ' ${T("en échec")}' : '') + '.',
            r.echecs ? 'att' : 'bon');
          LOTS = null;
          charger();
        });
      };
    });
  }

  /* (2026-10-25, audit) LE « FOND UNI DU CATALOGUE » EST RETIRÉ (photos:fondApercu / fondAppliquer) : son
     bouton #p-fondcat n existait plus — le fond se choisit dans le studio virtuel. */
  function assistOuvrir(){
    ASSIST = { etape: 1, sources: null, lecteur: '', fichiers: [], choix: {},
               tri: 'date', nom: '', but: 'aucun' };
    dessiner();
    dire('${T("Lecture des sources…")}');
    appeler('lot:sources', []).then(function(r){
      ASSIST.sources = (r && r.ok) ? (r.lecteurs || []) : [];
      ASSIST.erreurSource = (r && r.ok) ? '' : expliquer(r);
      dire('');
      dessiner();
    });
  }
  function assistFermer(){ ASSIST = null; VIGNETTES = {}; ORIENT = {}; dessiner(); }

  function dateFr(ms){
    if (!ms) return '—';
    var d = new Date(ms);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function assistHtml(){
    var A = ASSIST;
    var pas = function(n){ return '<b' + (A.etape === n ? ' class="on"' : '') + '>' + n + '</b>'; };
    var h = '<div class="asst"><div class="bo">'
      + '<div class="tt"><h3>${T("Traitement en lot")}</h3>'
      /* ⚠ TROIS MOTS EN MINUSCULE, ET C EST CE QUI LES A SAUVES DU RELEVE.
         Le releve des textes visibles exige une MAJUSCULE initiale pour
         distinguer un libelle d une cle technique — la regle vaut pour une
         propriete ou la cle et le libelle sont cote a cote sur la meme ligne.
         Elle ne vaut PAS entre deux chevrons : ce qui est ecrit la est lu,
         majuscule ou pas. Sa capture du 2026-09-13 : << 1 source 2 choix
         3 traitement >> sur un ecran entierement anglais. */
      + '<span class="etapes">' + pas(1) + '<span>${T("source")}</span>' + pas(2) + '<span>${T("choix")}</span>'
      + pas(3) + '<span>${T("traitement")}</span></span>'
      /* ⚠ VRAI PLEIN ECRAN DU SYSTEME, pas une classe CSS qui etire un panneau :
         on ouvre cet ecran pour VOIR les photos, et une planche de soixante-six
         vignettes gagne plus a la place qu a n importe quel reglage. */
      // sz-btnplein : le socle voit qu un bouton de plein écran existe déjà et n en pose pas un second (2026-10-25, audit).
      + '<button class="mini sz-btnplein" id="a-plein" title="${T("Plein écran")}">⛶</button>'
      + '</div><div class="co">';

    if (A.etape === 1) {
      h += '<p class="aide" style="margin:0 0 .5rem">${T("D’où viennent les photos&nbsp;?")}</p><div class="src">';
      /* ⚠ LES PHOTOS DEJA IMPORTEES SONT UNE SOURCE COMME UNE AUTRE : le meme
         traitement doit s appliquer a ce qui est deja dans la photothèque, sans
         avoir a le reimporter. */
      h += '<div class="l' + (A.lecteur === '@lib' ? ' on' : '') + '" data-src="@lib">'
        + '<b>${T("Photos déjà importées")}</b><span class="aide">'
        /* ⚠ LA SOURCE EST LA PAGE AFFICHÉE (2026-10-25, audit) : l étape 2 reprend D.lignes. Annoncer
           D.total (« 1 240 dans la photothèque ») promettait ce que la planche n offrait pas. */
        + '${T("{0} sur la page affichée (photothèque : {1})")}'.replace('{0}', (D.lignes || []).length).replace('{1}', D.total || 0)
        + '</span></div>';
      if (!A.sources) h += '<div class="vide charge">${T("Lecture des clés branchées…")}</div>';
      else if (!A.sources.length) {
        h += '<div class="vide">' + (A.erreurSource
          ? esc(A.erreurSource)
          : '${T("Aucune clé ou carte mémoire branchée avec des photos.")}') + '</div>';
      } else {
        A.sources.forEach(function(x){
          h += '<div class="l' + (A.lecteur === x.lecteur ? ' on' : '') + '" data-src="' + esc(x.lecteur) + '">'
            + '<b>${T("Clé")} ' + esc(x.lecteur) + '</b>'
            + '<span class="aide">' + x.photos.length + ' '
            + (x.photos.length > 1 ? '${T("photos lisibles")}' : '${T("photo lisible")}')
            + '</span></div>';
        });
      }
      h += '</div>';
      h += '';

    } else if (A.etape === 2 && A.chargement) {
      /* ⚠⚠ ON CHARGE AVANT DE MONTRER (demande du 2026-08-09). Afficher
         soixante-six cases vides qui se remplissent une a une pendant qu on
         essaie de choisir, c est offrir un ecran qui bouge sous les doigts. Un
         seul message au centre, un compte qui avance, et la planche parait
         d un coup — prete a servir. */
      h += '<div class="chargement">'
        + '<div class="tourne"></div>'
        + '<div class="gros">${T("Chargement des aperçus…")}</div>'
        + '<div class="cpt"><b id="a-fait">' + A.fait + '</b> / ' + A.fichiers.length + '</div>'
        + '<div class="aide">${T("Lecture seule, sans importation")} '
        + '${T("tant que vous n’avez pas choisi.")}</div>'
        + '</div>';

    } else if (A.etape === 2) {
      var n = Object.keys(A.choix).length;
      h += '<div class="barreoutils" style="margin-bottom:.5rem">'
        + '<select id="a-tri" aria-label="${T("Ordre de tri")}" style="width:auto">'
        + '<option value="date"' + (A.tri === 'date' ? ' selected' : '') + '>${T("Plus récentes d’abord")}</option>'
        + '<option value="date-vieux"' + (A.tri === 'date-vieux' ? ' selected' : '') + '>${T("Plus anciennes d’abord")}</option>'
        + '<option value="nom"' + (A.tri === 'nom' ? ' selected' : '') + '>${T("Par nom")}</option>'
        + '<option value="poids"' + (A.tri === 'poids' ? ' selected' : '') + '>${T("Plus lourdes d’abord")}</option>'
        + '</select>'
        + '<button class="mini" id="a-tous">${T("Tout choisir")}</button>'
        + '<button class="mini" id="a-rien">${T("Tout décocher")}</button>'
        + '<span class="droite">'
        + '<span id="a-apercus" class="aide"></span>'
        + '<b id="a-nb">' + n + '</b> ${T("sur")} ' + A.fichiers.length + ' '
        + (n > 1 ? '${T("choisies")}' : '${T("choisie")}') + '</span></div>';
      if (!A.fichiers.length) h += '<div class="vide">${T("Cette source ne contient aucune photo lisible.")}</div>';
      else {
        h += '<div class="pl">';
        assistTriees().forEach(function(f, i){
          var v = VIGNETTES[f.cle];
          /* ⚠⚠ LE RANG, PAS LE CHEMIN. La case portait son chemin de fichier en
             attribut, et l on retrouvait la case par un selecteur CSS. Or un
             chemin Windows contient des ANTISLASHS : le selecteur ne trouvait
             jamais rien, et aucune vignette ne se posait — le compteur avancait
             pendant que l ecran restait vide. Un identifiant d affichage ne doit
             rien devoir aux donnees. */
          h += '<div class="v' + (A.choix[f.cle] ? ' on' : '') + '" data-i="' + i + '">'
            + '<span class="ck">' + (A.choix[f.cle] ? '✓' : '') + '</span>'
            + '<div class="im">'
            + (v ? '<img class="o' + (ORIENT[f.cle] || 1) + '" src="' + esc(v) + '" alt="">'
                 : '<div class="att" data-charge="' + esc(f.cle) + '">…</div>')
            + '</div>'
            + '<div class="lg" title="' + esc(f.nom) + '">' + esc(f.nom) + '</div>'
            + '<div class="dt2">' + dateFr(f.modifie) + ' · ' + poids(f.octets) + '</div>'
            + '</div>';
        });
        h += '</div>';
      }

    } else {
      var m = Object.keys(A.choix).length;
      h += '<label for="a-nom">${T("Nom du lot")}</label>'
        + '<input id="a-nom" type="text" value="' + esc(A.nom) + '" maxlength="80"'
        + ' placeholder="${T("ex. Collection printemps")}">'
        + '<p class="aide">${T("Les photos importées seront nommées « Nom 01 », « Nom 02 »…")} '
        + '${T("Laissé vide, on garde le nom d’origine.")}</p>'
        // (2026-10-17) l import ne retouche plus : les photos sont rangées, les retouches se font dans le studio virtuel
        + '<div class="franc" style="margin-top:.6rem">${T("Importation sans traitement. Retouches : Studio virtuel.")}</div>'
        + '<p class="aide"><b>' + m + '</b> ' + (m > 1 ? '${T("photos")}' : '${T("photo")}')
        + ' ${T("à importer.")}</p>';
    }

    h += '</div><div class="pi">'
      + '<button id="a-annuler">${T("Annuler")}</button>'
      + '<span class="dr">'
      + (ASSIST.etape > 1 ? '<button id="a-prec">${T("← Retour")}</button>' : '')
      + '<button class="prim" id="a-suiv">'
      + (ASSIST.etape === 3 ? '${T("Importer")}' : '${T("Continuer →")}') + '</button>'
      + '</span></div></div></div>';
    return h;
  }

  function assistTriees(){
    var A = ASSIST;
    var l = A.fichiers.slice();
    if (A.tri === 'date') l.sort(function(a, b){ return (b.modifie || 0) - (a.modifie || 0); });
    else if (A.tri === 'date-vieux') l.sort(function(a, b){ return (a.modifie || 0) - (b.modifie || 0); });
    else if (A.tri === 'poids') l.sort(function(a, b){ return (b.octets || 0) - (a.octets || 0); });
    else l.sort(function(a, b){ return String(a.nom).localeCompare(String(b.nom), '${LIEU()}'); });
    return l;
  }

  function assistBrancher(){
    var A = ASSIST;
    Array.prototype.forEach.call(corps.querySelectorAll('[data-src]'), function(b){
      b.onclick = function(){ A.lecteur = b.getAttribute('data-src'); dessiner(); };
    });
    /* ⚠⚠ COCHER NE REDESSINE PLUS LA PLANCHE. Un redessin reconstruit tout le
       contenu : le defilement repartait EN HAUT a chaque photo cochee, et sur
       soixante-six vignettes il fallait redescendre a chaque fois. Un geste qui
       oblige a refaire le chemin qu on vient de parcourir n est pas un geste,
       c est une punition. On ne touche donc que la case cliquee et le compteur. */
    var vues = assistTriees();
    Array.prototype.forEach.call(corps.querySelectorAll('[data-i]'), function(b){
      b.onclick = function(){
        var f = vues[parseInt(b.getAttribute('data-i'), 10)];
        if (!f) return;
        var c = f.cle;
        if (A.choix[c]) { delete A.choix[c]; b.classList.remove('on'); }
        else { A.choix[c] = true; b.classList.add('on'); }
        var ck = b.querySelector('.ck');
        if (ck) ck.textContent = A.choix[c] ? '✓' : '';
        var nb = document.getElementById('a-nb');
        if (nb) nb.textContent = Object.keys(A.choix).length;
      };
    });
    var tri = document.getElementById('a-tri');
    if (tri) tri.onchange = function(){ A.tri = tri.value; dessiner(); };
    var majCases = function(){
      Array.prototype.forEach.call(corps.querySelectorAll('[data-i]'), function(b){
        var f = vues[parseInt(b.getAttribute('data-i'), 10)];
        if (!f) return;
        var on = !!A.choix[f.cle];
        b.classList.toggle('on', on);
        var ck = b.querySelector('.ck');
        if (ck) ck.textContent = on ? '✓' : '';
      });
      var nb = document.getElementById('a-nb');
      if (nb) nb.textContent = Object.keys(A.choix).length;
    };
    var tous = document.getElementById('a-tous');
    if (tous) tous.onclick = function(){
      A.fichiers.forEach(function(f){ A.choix[f.cle] = true; }); majCases();
    };
    var rien = document.getElementById('a-rien');
    if (rien) rien.onclick = function(){ A.choix = {}; majCases(); };
    var nom = document.getElementById('a-nom');
    if (nom) nom.oninput = function(){ A.nom = nom.value; };
    Array.prototype.forEach.call(corps.querySelectorAll('input[name="a-but"]'), function(r){
      r.onchange = function(){ A.but = r.value; dessiner(); };
    });
    var pe = document.getElementById('a-plein');
    if (pe) pe.onclick = function(){
      if (!P || !P.pleinEcran) { dire('${T("Le plein écran n’existe que dans l’application.")}', 'att'); return; }
      P.pleinEcran().then(function(etat){
        // ⚠ Le bouton dit l ETAT REEL rendu par la fenetre, pas celui qu on
        // suppose : un plein ecran refuse par le systeme laisserait sinon un
        // bouton qui ment.
        pe.textContent = etat ? '⤡' : '⛶';
        pe.title = etat ? '${T("Quitter le plein écran")}' : '${T("Plein écran")}';
      });
    };

    var an = document.getElementById('a-annuler');
    if (an) an.onclick = assistFermer;
    var pr = document.getElementById('a-prec');
    if (pr) pr.onclick = function(){ A.etape = Math.max(1, A.etape - 1); dessiner(); };
    var sv = document.getElementById('a-suiv');
    if (sv) sv.onclick = assistSuivant;

    /* ══════════════════════════════════════════════════════════════════════
       LES APERÇUS SE CHARGENT EN FOND, ET SANS REDESSINER
       ⚠⚠ LA VERSION PRECEDENTE REDESSINAIT TOUT A CHAQUE VIGNETTE RECUE.
       Sur soixante-six photos, c est soixante-six reconstructions de la planche
       pendant qu on essaie de la parcourir : le defilement repartait en haut
       sans arret, et il devenait impossible d atteindre les dernieres. Une
       interface qui se derobe pendant qu on s en sert est pire qu une interface
       lente.
       On INJECTE donc chaque vignette dans sa case, et rien d autre ne bouge.
       ⚠ ET L ON DIT QUE CA CHARGE : << Aperçus 12 / 66 >>. Sans ce compte, les
       cases vides passent pour des photos illisibles.
       ⚠ TROIS A LA FOIS : en demander soixante-six d un coup ferait autant
       d allers-retours simultanes par le pont, qui sert aussi au reste de
       l application ; une a la fois serait inutilement lent.
       ══════════════════════════════════════════════════════════════════════ */
    if (ASSIST && ASSIST.etape === 2 && ASSIST.chargement) chargerApercus();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     L EXECUTION — import puis chaine de traitement, photo par photo
     ⚠ ON IMPORTE PUIS ON TRAITE, DANS LA MEME BOUCLE. Tout importer d abord
     laisserait, en cas d arret, une phototheque pleine de photos brutes qu on
     croit traitees. Chaque photo va au bout de son chemin avant qu on passe a la
     suivante.
     ══════════════════════════════════════════════════════════════════════════ */
  function assistLancer(){
    var A = ASSIST;
    var cles = Object.keys(A.choix);
    if (!cles.length) { dire('${T("Choisissez au moins une photo.")}', 'att'); return; }
    if (occupeDeja('${T("Traitement en lot")}')) return;

    var fichiers = assistTriees().filter(function(f){ return A.choix[f.cle]; });
    var nomLot = A.nom.trim();
    var but = A.but;
    var libelle = but === 'aucun' ? '${T("Import")}' : ({ detourage: '${T("Retrait du fond")}', fantome: '${T("Retrait du mannequin")}',
                    humain: '${T("Mannequin humain")}' }[but] || '${T("Traitement")}');
    var titres = fichiers.map(function(f, i){
      return nomLot ? (nomLot + ' ' + (i + 1 < 10 ? '0' : '') + (i + 1)) : f.nom;
    });

    var source = (A.lecteur === '@lib') ? '${T("photothèque")}' : ('${T("clé")} ' + A.lecteur);
    ASSIST = null;
    VIGNETTES = {};
    occuper(libelle + ' · ' + fichiers.length + ' ' + szPl(fichiers.length, '${T("photo")}', '${T("photos")}') + '…');
    suiviOuvrir(titres, libelle + ' · ' + fichiers.length + ' ' + szPl(fichiers.length, '${T("photo")}', '${T("photos")}'));
    dessiner();

    /* ⚠⚠ LE LOT S OUVRE AVANT LA PREMIERE PHOTO ET SE CLOT APRES LA DERNIERE.
       C est ce qui fait qu un import est UN lot et non vingt — et donc ce qui
       permet de le DEFAIRE d un geste. Sans cette paire, chaque photo serait un
       lot d une photo, et l historique ne servirait a rien. */
    var lancerVraiment = function(){

    var faites = 0, sautees = 0, echecs = 0, abandon = 0;

    var suite = function(k){
      suiviCompte(k, fichiers.length);
      if (ANNULE && k < fichiers.length) {
        abandon = fichiers.length - k;
        for (var z = k; z < fichiers.length; z++) suiviLigne(z, 'echec', '${T("abandonnée")}');
        k = fichiers.length;
      }
      if (k >= fichiers.length) {
        appeler('lot:clore', []);
        liberer();
        var t = faites + ' ' + (faites > 1 ? '${T("traitées")}' : '${T("traitée")}');
        if (sautees) t += ' · ' + sautees + ' ${T("déjà à jour")}';
        if (echecs) t += ' · ' + echecs + ' ${T("en échec")}';
        if (abandon) t += ' · ' + abandon + ' ' + (abandon > 1 ? '${T("abandonnées")}' : '${T("abandonnée")}');
        suiviFin(t + '.', abandon ? (libelle + ' ${T("interrompu")}') : (libelle + ' ${T("terminé")}'));
        if (!echecs && !abandon) suiviAutoFermer(3000);
        dire(t + '.', echecs ? 'att' : 'bon');
        charger();
        return;
      }

      var f = fichiers[k];
      var nom = titres[k];
      suiviLigne(k, 'cours', '${T("en cours")}');

      var apresImport = function(id){
        // un import simple : rangée, rien d autre (les retouches se font dans le studio virtuel)
        if (but === 'aucun') { faites++; suiviEtapes(k, [{ nom: 'import', ok: true }]); suiviLigne(k, 'faite', '${T("importée")}'); suite(k + 1); return; }
        suiviEtapes(k, [{ nom: 'import', ok: true },
                        { nom: libelle.toLowerCase(), etat: 'encours' }]);
        occuper(libelle + ' ' + (k + 1) + ' / ' + fichiers.length + '…');
        appeler('lot:traiter', [id, but, {}]).then(function(r){
          var eps = [{ nom: 'import', ok: true }];
          (r && r.etapes || []).forEach(function(e){
            eps.push({ nom: e.etape + (e.saute ? ' (${T("sautée")})' : ''), ok: e.ok,
                       chiffre: e.saute ? '${T("déjà fait")}'
                              : (e.ms ? (Math.round(e.ms / 100) / 10) + ' s' : (e.raison || '')) });
          });
          suiviEtapes(k, eps);
          if (r && r.ok) {
            var toutSaute = (r.etapes || []).every(function(e){ return e.saute; });
            if (toutSaute) { sautees++; suiviLigne(k, 'double', '${T("déjà à jour")}'); }
            else { faites++; suiviLigne(k, 'faite', '${T("traitée")}'); }
          } else {
            /* ⚠⚠ UN ECHEC SANS RAISON N EST PAS UN COMPTE RENDU. La ligne disait
               << echec >> et rien d autre quand la chaine s arretait AVANT sa
               premiere etape (droit refuse, photo introuvable, pont muet, delai
               depasse) : il ne restait qu a deviner. On rend donc TOUJOURS le
               motif, et le detail quand il y en a un — celui de Fal.ai le cas
               echeant, qui dit s il s agit d un credit epuise ou d une cle
               invalide. */
            echecs++;
            suiviLigne(k, 'echec', '${T("échec")}' + (r && r.arretA ? ' · ' + r.arretA : ''));
            if (!(r && r.etapes && r.etapes.length)) {
              suiviEtapes(k, [{ nom: 'import', ok: true },
                { nom: (r && r.motif) ? String(r.motif) : '${T("échec")}', ok: false,
                  chiffre: (r && r.detail) ? String(r.detail).slice(0, 120) : '' }]);
            }
            dire(expliquer(r), 'err');
          }
          suite(k + 1);
        });
      };

      if (f.id) {
        // Déjà dans la photothèque : rien à importer.
        suiviEtapes(k, [{ nom: '${T("déjà importée")}', ok: true }]);
        apresImport(f.id);
        return;
      }
      suiviEtapes(k, [{ nom: 'import', etat: 'encours' }]);
      occuper('${T("Import")} ' + (k + 1) + ' / ' + fichiers.length + '…');
      appeler('lot:importer', [f.chemin, nom]).then(function(r){
        if (!r.ok) {
          echecs++;
          suiviLigne(k, 'echec', '${T("import refusé")}');
          suiviEtapes(k, [{ nom: 'import', ok: false, chiffre: (r.detail || r.motif || '') }]);
          suite(k + 1);
          return;
        }
        if (r.doublon) {
          /* ⚠ LE DOUBLON N EST PAS UN ECHEC : la photo est deja la, et on la
             TRAITE quand meme si son traitement manque. C est exactement le cas
             ou l on reimporte une carte pour rattraper ce qui n avait pas ete
             fait la premiere fois. */
          suiviEtapes(k, [{ nom: '${T("reconnue au contenu")}', ok: true, chiffre: r.code || '' }]);
          apresImport((r.photo && r.photo.id) || '');
          return;
        }
        apresImport((r.photo && r.photo.id) || '');
      });
    };
    suite(0);
    };
    /* Le lot est ouvert AVANT tout : la premiere photo doit deja le porter. */
    appeler('lot:ouvrir', [nomLot || (libelle + ' · ' + source), source]).then(lancerVraiment);
  }

  var APERCUS_EN_COURS = 0;

  /* ══════════════════════════════════════════════════════════════════════════
     LE PRE-CHARGEMENT DES APERCUS
     ⚠ TOUT EST LU AVANT QUE LA PLANCHE PARAISSE. Des cases qui se remplissent
     une a une pendant qu on choisit, c est un ecran qui bouge sous les doigts —
     et, avec le defilement, une planche qu on n arrive pas a parcourir.
     ⚠ QUATRE A LA FOIS : soixante-six d un coup feraient autant d allers-retours
     simultanes par le pont, qui sert aussi au reste de l application ; un a la
     fois serait inutilement lent.
     ⚠ ET LA LECTURE N IMPORTE RIEN : le message central le redit, parce que
     c est exactement le moment ou l on se demande ce qui est en train de se
     passer avec ses fichiers.
     ══════════════════════════════════════════════════════════════════════════ */
  function chargerApercus(){
    if (!ASSIST || ASSIST.etape !== 2 || !ASSIST.chargement) return;
    var A = ASSIST;
    var reste = A.fichiers.filter(function(f){
      return VIGNETTES[f.cle] === undefined && !f.enCours;
    });
    if (!reste.length && !APERCUS_EN_COURS) {
      A.chargement = false;
      dessiner();
      return;
    }
    var maj = document.getElementById('a-fait');
    if (maj) maj.textContent = A.fait;
    while (APERCUS_EN_COURS < 4 && reste.length) {
      var f = reste.shift();
      if (!f.chemin) {
        VIGNETTES[f.cle] = f.apercu || '';
        A.fait++;
        continue;
      }
      f.enCours = true;
      APERCUS_EN_COURS++;
      (function(fic){
        appeler('lot:vignette', [fic.chemin]).then(function(r){
          APERCUS_EN_COURS--;
          fic.enCours = false;
          VIGNETTES[fic.cle] = (r && r.ok) ? r.image : '';
          ORIENT[fic.cle] = (r && r.ok) ? (r.orientation || 1) : 1;
          if (ASSIST) ASSIST.fait++;
          chargerApercus();
        });
      })(f);
    }
    // ⚠ Le cas ou TOUT etait deja en memoire : sans ceci, la planche ne
    // paraitrait jamais faute d une reponse a attendre.
    if (!APERCUS_EN_COURS && !reste.length) { A.chargement = false; dessiner(); }
  }

  function assistSuivant(){
    var A = ASSIST;
    if (A.etape === 1) {
      if (!A.lecteur) { dire('${T("Choisissez une source.")}', 'att'); return; }
      if (A.lecteur === '@lib') {
        // Les photos deja importees : la source, ce sont les lignes affichees.
        A.fichiers = (D.lignes || []).map(function(x){
          return { cle: x.id, id: x.id, nom: x.nom, octets: x.poids || 0,
                   modifie: 0, chemin: '', apercu: x.apercu || '' };
        });
        A.fichiers.forEach(function(f){ if (f.apercu) VIGNETTES[f.cle] = f.apercu; });
      } else {
        var src = null;
        (A.sources || []).forEach(function(x){ if (x.lecteur === A.lecteur) src = x; });
        A.fichiers = (src ? src.photos : []).map(function(f){
          return { cle: f.chemin, id: '', nom: f.nom, octets: f.octets,
                   modifie: f.modifie, chemin: f.chemin };
        });
      }
      A.choix = {};
      A.etape = 2;
      A.chargement = true;
      A.fait = 0;
      dessiner();
      return;
    }
    if (A.etape === 2) {
      if (!Object.keys(A.choix).length) { dire('${T("Choisissez au moins une photo.")}', 'att'); return; }
      A.etape = 3;
      dessiner();
      return;
    }
    assistLancer();
  }



  /* ══════════════════════════════════════════════════════════════════════════
     LE TRAITEMENT EN LOT
     ⚠ LA FENETRE MENE LA SUITE, ELLE N ENVOIE PAS UN LOT EN BLOC. L operation
     photos:lot existe (c est la definition, et l ecran du site s en sert), mais
     l appeler d ici rendrait la main seulement a la fin : sur trente photos et
     deux echecs, on veut savoir LESQUELLES pendant que ca tourne. On boucle donc
     photo par photo et l on rend compte a chaque pas.
     ══════════════════════════════════════════════════════════════════════════ */
  /* (2026-10-25, audit) La liste TRAITEMENTS_LOT (sans bouton depuis le 2026-10-17) est retirée. Elle portait
     la leçon « un nom, une déclaration » (deux « var LOTS » n en font qu une) : le contrôle vit dans
     tools/verifier-fenetres.js. */

  /* ══════════════════════════════════════════════════════════════════════════
     LE CHOIX DE LA MISE EN SCENE
     ⚠ LES NOMS PARTENT EN ANGLAIS PARCE QUE LE SERVICE LES ATTEND AINSI ; c est
     l ecran qui traduit, jamais la valeur envoyee. Traduire la valeur la ferait
     refuser, et le refus parlerait d un champ que personne n aurait ecrit.
     ⚠ ET LE SOURIRE EST COCHE PAR DEFAUT : sans consigne, le service rend un
     visage neutre, presque ferme — quelqu un qui a l air de subir la seance. Un
     vetement porte par une personne qui n a pas l air contente se vend moins
     bien. Ce n est pas un avis : les deux essais sont cote a cote.
     ══════════════════════════════════════════════════════════════════════════ */
  var SCENE_IDS = null;
  var MODELES_SC = [['sophia','Sophia'],['emma','Emma'],['ava','Ava'],['zoe','${T("Zoé")}'],
    ['maya','Maya'],['lena','Lena'],['julia','Julia'],['fiona','Fiona'],
    ['avery','Avery'],['taylor','Taylor'],['kendall','Kendall'],['casey','Casey'],
    ['jordan','Jordan'],['sam','Sam'],['reece','Reece'],['jackson','Jackson']];
  var POSES_SC = [['34turn','${T("Trois-quarts (met la coupe en valeur)")}'],
    ['standing','${T("Debout, de face")}'],['adjustingclothing','${T("Ajuste son vêtement")}'],
    ['handinpocket','${T("Main dans la poche")}'],['crossedarms','${T("Bras croisés")}'],
    ['walkingforward','${T("En marche")}'],['powerstance','${T("Posture assurée")}'],
    ['overtheshoulder','${T("Regard par-dessus l’épaule")}'],['playfulspin','${T("Tour sur soi")}'],
    ['seated','${T("Assise")}'],['back','${T("De dos")}'],['random','${T("Au hasard")}']];
  var DECORS_SC = [['studio','${T("Studio")}'],['street','${T("Rue")}'],['beach','${T("Bord de mer")}'],
    ['sunset','${T("Coucher de soleil")}'],['forest','${T("Forêt")}'],['bedroom','${T("Chambre")}'],
    ['library','${T("Bibliothèque")}'],['mountain','${T("Montagne")}'],['pool','${T("Piscine")}'],
    ['factory','${T("Friche industrielle")}']];

  function sceneOuvrir(ids){ SCENE_IDS = ids; SCENE_OUVERT = true; dessiner(); }
  function sceneFermer(){ SCENE_OUVERT = false; SCENE_IDS = null; dessiner(); }
  var SCENE_OUVERT = false;

  /* ══════════════════════════════════════════════════════════════════════════
     LE PANNEAU DE RETRAIT — un pas AVANT de dépenser
     ⚠ Le retrait (fantome) n'a rien à régler, mais il COÛTE : un clic partait
     droit vers un crédit par photo. Ce panneau minimal ajoute une respiration —
     voir un aperçu gratuit d'abord, ou lancer — sans jamais rien configurer. Il
     est le pendant, pour le retrait, du panneau de mise en scène du geste humain.
     ══════════════════════════════════════════════════════════════════════════ */
  var RETRAIT_OUVERT = false, RETRAIT_IDS = null;
  function retraitOuvrir(ids){ RETRAIT_IDS = ids; RETRAIT_OUVERT = true; dessiner(); }
  function retraitFermer(){ RETRAIT_OUVERT = false; RETRAIT_IDS = null; dessiner(); }
  function retraitHtml(){
    var n = RETRAIT_IDS ? RETRAIT_IDS.length : 0;
    return '<div class="asst"><div class="bo">'
      + '<div class="tt"><h3>${T("Retrait du mannequin")}</h3>'
      + '<span class="etapes">' + n + ' ' + (n > 1 ? '${T("photos")}' : '${T("photo")}') + '</span></div>'
      + '<div class="co">'
      + ''
      + '<div class="aide" style="margin-top:.5rem;color:var(--tx-or2)">${T("Chaque photo coûte")} '
      + '${T("1 crédit Photoroom. L’aperçu est gratuit et filigrané : de quoi juger avant")} '
      + '${T("de payer.")}</div>'
      + '</div>'
      + '<div class="pied"><button id="rt-non">${T("Annuler")}</button>'
      + '<button id="rt-apercu" title="${T("Voir le rendu filigrané, gratuit")}"><span class="ic">👁</span> ${T("Voir un aperçu")}</button>'
      + '<button class="prim" id="rt-go">${T("Lancer le retrait sur")} ' + n + ' '
      + (n > 1 ? '${T("photos")}' : '${T("photo")}') + '</button>'
      + '</div></div></div>';
  }

  /* ⚠ UNE SEULE LECTURE DES REGLAGES, partagee par << Lancer >> et
     << Voir un apercu >>. Deux copies divergeraient : l apercu montrerait autre
     chose que ce que le lancement produirait. On envoie le sourire en BOOLEEN et
     les precisions en TEXTE LIBRE (extra) ; c est le serveur qui compose le
     prompt final (base + precisions), pour rester valable meme sur un lot. */
  function sceneLire(){
    var v = function(id){ var e = document.getElementById(id); return e ? e.value : ''; };
    var sourire = document.getElementById('sc-sourire');
    var ex = document.getElementById('sc-extra');
    return { modele: v('sc-mod'), pose: v('sc-pose'), decor: v('sc-dec'),
             sourire: !!(sourire && sourire.checked),
             extra: ex ? ex.value.trim().slice(0, 240) : '' };
  }

  /* ⚠ LE NOM SE POSE ICI, PAS PAR UN for= A L APPEL. L identifiant est un
     PARAMETRE, donc CALCULE, et le controle des etiquettes (section 1 de
     verifier-mise-en-page.js) ecarte deliberement les identifiants calcules :
     un for="sc-mod" pose a l appel lui apparaissait comme une etiquette qui ne
     pointe nulle part, et il refusait le push. Affaiblir ce controle pour trois
     champs aurait ete le mauvais echange — la fabrique recoit le nom, et
     l etiquette visible reste ce qu elle est. */
  function liste_(id, options, choisi, nom){
    return '<select id="' + id + '" aria-label="' + esc(nom || '') + '">' + options.map(function(o){
      return '<option value="' + esc(o[0]) + '"' + (o[0] === choisi ? ' selected' : '')
        + '>' + esc(o[1]) + '</option>';
    }).join('') + '</select>';
  }

  function sceneHtml(){
    var n = SCENE_IDS ? SCENE_IDS.length : 0;
    return '<div class="asst"><div class="bo">'
      + '<div class="tt"><h3>${T("Mise en scène")}</h3>'
      + '<span class="etapes">' + n + ' ' + (n > 1 ? '${T("photos")}' : '${T("photo")}') + '</span></div>'
      + '<div class="co">'
      /* ⚠ L ETIQUETTE ETAIT LA, ET ELLE NE SERVAIT A RIEN AU LECTEUR D ECRAN :
         sans lien, un <label> voisin est du texte, pas un nom. Le nom passe par
         la fabrique (dernier argument) — voir le commentaire de liste_. */
      + '<div class="ch"><label>${T("Mannequin")}</label>' + liste_('sc-mod', MODELES_SC, 'sophia', '${T("Mannequin")}') + '</div>'
      + '<div class="ch"><label>Pose</label>' + liste_('sc-pose', POSES_SC, '34turn', 'Pose') + '</div>'
      + '<div class="ch"><label>${T("Décor")}</label>' + liste_('sc-dec', DECORS_SC, 'studio', '${T("Décor")}') + '</div>'
      + '<div class="ch"><label><input type="checkbox" id="sc-sourire" checked> '
      + '${T("Sourire naturel, regard vers l’objectif")}</label></div>'
      + '<div class="ch col"><label>${T("Précisions (facultatif)")}</label>'
      + '<textarea id="sc-extra" aria-label="${T("Précisions (facultatif)")}" rows="3" maxlength="240" placeholder="${T("ex. talons assortis, bijoux dorés discrets, cheveux attachés, lumière chaude de fin de journée")}"></textarea>'
      + '<div class="sugg">'
      + '<button type="button" data-sugg="chaussures assorties au vêtement">${T("+ Chaussures")}</button>'
      + '<button type="button" data-sugg="bijoux fins et discrets">${T("+ Bijoux")}</button>'
      + '<button type="button" data-sugg="sac à main coordonné">${T("+ Sac à main")}</button>'
      + '<button type="button" data-sugg="coiffure soignée">${T("+ Coiffure")}</button>'
      + '<button type="button" data-sugg="lumière chaude de fin de journée">${T("+ Lumière chaude")}</button>'
      + '</div>'
      + ''
      + '</div>'
      + ''
      + '</div>'
      + '<div class="pied"><button id="sc-non">${T("Annuler")}</button>'
      + '<button id="sc-apercu" title="${T("Voir un aperçu filigrané et gratuit avec ces réglages")}"><span class="ic">👁</span> ${T("Voir un aperçu")}</button>'
      + '<button class="prim" id="sc-go">${T("Lancer sur")} ' + n + ' '
      + (n > 1 ? '${T("photos")}' : '${T("photo")}') + '</button>'
      + '</div></div></div>';
  }

  function barreLot(){
    var n = nbChoisies();
    if (!D.peutModifier) return '';
    /* La place de la barre est GARDÉE sans photo choisie (voir .lot.reserve) : même gabarit, invisible, inerte. */
    if (!n) return '<div class="lot reserve" aria-hidden="true"><span class="cnt">0 ${T("photos choisies")}</span>'
      + '<button class="mini" tabindex="-1" disabled>${T("Envoyer ces photos au studio virtuel")}</button>'
      + '<button class="mini dgr" tabindex="-1" disabled>${T("Supprimer")}</button>'
      + '<button class="mini" tabindex="-1" disabled>${T("Tout décocher")}</button></div>';
    return '<div class="lot"><span class="cnt">' + n + ' '
      + (n > 1 ? '${T("photos choisies")}' : '${T("photo choisie")}') + '</span>'
      // (2026-10-17) les traitements en lot sont passés au studio virtuel : il n en reste que le passage
      + '<button class="mini" data-g-studio="1" title="${T("Les retouches (fond, mannequin, mise en scène) se font dans le studio virtuel")}">' + (n > 1 ? '${T("Envoyer ces photos au studio virtuel")}' : '${T("Envoyer au studio virtuel")}') + '</button>'
      + '<button class="mini dgr" id="p-lot-sup">'
      + '${T("Supprimer")}' + '</button>'
      + '<button class="mini" id="p-rien">${T("Tout décocher")}</button>'
      // (2026-10-25, audit) La phrase « Les deux derniers traitements engendrent une image » est
      // retirée : la barre n offre plus aucun traitement depuis le 2026-10-17.
      + '</div>';
  }

  /* L AVERTISSEMENT DES FRAIS, GROUPE ET FRANC. Une decision qui coute de l argent
     merite un arret net, pas une pastille qu on survole : on dit combien de photos
     ont deja ete facturees, on les nomme, et l on demande de confirmer avant de
     repayer. onOui n est appele que si l utilisateur choisit de continuer.
     ⚠ CE N EST PAS UNE BOITE NATIVE (confirm()) : elle a ete refusee, et elle ne
     suivrait pas le theme sombre de la fenetre. Tout au clic (souris ET tactile). */
  function fraisConfirmer(deja, total, onOui){
    var vieux = document.getElementById('frais-voile');
    if (vieux && vieux.parentNode) vieux.parentNode.removeChild(vieux);
    var n = deja.length;
    var noms = deja.slice(0, 8).map(function(d){
      return (d.code ? d.code : '') + (d.nom ? ' · ' + d.nom : '');
    }).filter(Boolean);
    var reste = n - noms.length;
    var liste = noms.length
      ? '<ul style="margin:.55rem 0 0;padding-left:1.1rem;color:var(--tx-gris2);font-size:.8rem;line-height:1.6">'
        + noms.map(function(s){ return '<li>' + esc(s) + '</li>'; }).join('')
        + (reste > 0 ? '<li>' + (reste > 1 ? '${T("et {0} autres…")}' : '${T("et {0} autre…")}')
            .split('{0}').join(reste) + '</li>' : '')
        + '</ul>'
      : '';
    var v = document.createElement('div');
    v.id = 'frais-voile';
    v.style.cssText = 'position:fixed;inset:0;z-index:120;background:rgba(6,10,18,.72);'
      + 'display:flex;align-items:center;justify-content:center;padding:1.2rem';
    v.innerHTML = '<div style="max-width:30rem;background:var(--f-131c2b);'
      + 'border:1px solid var(--v12);border-radius:13px;padding:1.1rem 1.2rem;'
      + 'box-shadow:0 18px 50px rgba(0,0,0,.5)">'
      + '<h2 style="margin:0 0 .5rem;font:700 1rem/1.3 system-ui,sans-serif;color:var(--tx-or2)">'
      + '${T("Des photos ont déjà été facturées")}</h2>'
      + '<p style="margin:0;color:var(--tx);font-size:.86rem;line-height:1.6"><b>' + n
      + '</b> ' + (n > 1 ? '${T("photos")}' : '${T("photo")}') + ' ${T("sur")} ' + total + ' '
      + (n > 1 ? '${T("ont")}' : '${T("a")}') + ' ${T("déjà coûté un crédit Photoroom. Les relancer")} '
      + '${T("entraînera de nouveaux frais.")}</p>' + liste
      + '<div style="display:flex;gap:.6rem;justify-content:flex-end;margin-top:1rem">'
      + '<button id="frais-non" style="font:inherit;color:var(--tx);'
      + 'background:var(--v06);border:1px solid var(--v18);'
      + 'border-radius:8px;padding:.42rem .85rem;cursor:pointer">${T("Annuler")}</button>'
      + '<button id="frais-oui" style="font:inherit;color:#0e1522;background:#f0d6a0;'
      + 'border:1px solid #f0d6a0;border-radius:8px;padding:.42rem .85rem;cursor:pointer;'
      + 'font-weight:700">${T("Continuer et payer")}</button></div></div>';
    document.body.appendChild(v);
    var fermer = function(){ if (v.parentNode) v.parentNode.removeChild(v); };
    var non = document.getElementById('frais-non');
    var oui = document.getElementById('frais-oui');
    if (non) non.onclick = function(){ fermer(); dire('${T("Traitement annulé : rien n’a été refait ni facturé.")}', 'att'); };
    if (oui) oui.onclick = function(){ fermer(); onOui(); };
    if (oui) oui.focus();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     L APERCU FILIGRANE — VOIR AVANT DE PAYER
     ⚠ C EST GRATUIT ET SANS CONSEQUENCE : chaque apercu passe par la cle d essai
     Photoroom (sandbox), qui rend une image barree << Photoroom >> sans entamer
     le moindre credit reel. Rien n est enregistre : l image vit dans cette
     planche et disparait avec elle. On dessine la planche d abord, puis on la
     remplit photo par photo, pour qu un lot de dix ne fasse pas attendre le vide.
     ══════════════════════════════════════════════════════════════════════════ */
  var APR_CHECKER = 'repeating-conic-gradient(#2a3444 0 25%, #222c3a 0 50%) 0 0/16px 16px';
  function apercuFermer(){
    var v = document.getElementById('apr-voile');
    if (v && v.parentNode) v.parentNode.removeChild(v);
  }
  function apercuOuvrir(items, quoi){
    apercuFermer();
    var titre = (quoi === 'humain') ? '${T("Aperçu de la mise en scène")}'
                                    : '${T("Aperçu du retrait de mannequin")}';
    var cells = items.map(function(it, i){
      return '<figure id="apr-c' + i + '" style="margin:0;background:var(--f-page);'
        + 'border:1px solid var(--v09);border-radius:10px;overflow:hidden;'
        + 'display:flex;flex-direction:column">'
        + '<div class="apr-img" style="aspect-ratio:3/4;display:flex;align-items:center;'
        + 'justify-content:center;background:' + APR_CHECKER + ';color:var(--tx2);'
        + 'font-size:.78rem">…</div>'
        + '<figcaption style="padding:.35rem .5rem;font-size:.72rem;color:var(--tx-gris2);'
        + 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'
        + esc((it.code || '') + (it.nom ? ' · ' + it.nom : '')) + '</figcaption></figure>';
    }).join('');
    var v = document.createElement('div');
    v.id = 'apr-voile';
    v.style.cssText = 'position:fixed;inset:0;z-index:130;background:rgba(6,10,18,.82);'
      + 'display:flex;flex-direction:column;padding:1rem';
    v.innerHTML = '<div style="display:flex;align-items:center;gap:.6rem;margin-bottom:.6rem">'
      + '<h2 style="margin:0;font:700 1rem/1.2 system-ui,sans-serif;color:var(--tx-or2)">' + esc(titre) + '</h2>'
      + '<span style="font-size:.74rem;color:var(--tx2)">${T("gratuit · filigrané · aucun crédit réel")}</span>'
      + '<button id="apr-x" style="margin-left:auto;font:inherit;color:var(--tx);'
      + 'background:var(--v06);border:1px solid var(--v18);'
      + 'border-radius:8px;padding:.35rem .7rem;cursor:pointer">${T("Fermer")}</button></div>'
      // ⚠ auto-FIT + justify-content:center : une seule photo s'affiche GRANDE et
      // CENTRÉE (auto-fill la collait en haut à gauche, minuscule) ; un lot reste
      // une grille centrée de vignettes larges.
      + '<div style="flex:1 1 auto;min-height:0;overflow:auto;display:grid;'
      + 'grid-template-columns:repeat(auto-fit,minmax(260px,360px));gap:.7rem;'
      + 'justify-content:center;align-content:start">' + cells + '</div>'
      + '<div style="margin-top:.55rem;font-size:.74rem;color:var(--tx2)">${T("Pour la version")} '
      + '${T("définitive sans filigrane, lancez le traitement : il consomme alors un crédit")} '
      + 'Photoroom.</div>';
    document.body.appendChild(v);
    document.getElementById('apr-x').onclick = apercuFermer;
  }
  function apercuRemplir(i, r){
    var c = document.getElementById('apr-c' + i);
    if (!c) return;
    var box = c.querySelector('.apr-img');
    if (!box) return;
    if (r && r.ok && r.image){
      box.innerHTML = '';
      var img = document.createElement('img');
      img.src = r.image;
      img.style.cssText = 'max-width:100%;max-height:100%;object-fit:contain';
      box.appendChild(img);
    } else {
      box.textContent = (r && r.motif === 'non_configure') ? '${T("Clé Photoroom absente")}'
        : ((r && (r.detail || r.motif)) || '${T("échec")}');
      box.style.color = 'var(--tx-err2)';
    }
  }
  function apercuLot(quoi, scene, ids){
    ids = ids || Object.keys(CHOIX);
    if (!ids.length) return;
    if (occupeDeja('${T("Aperçu")}')) return;
    var items = ids.map(function(i){
      var c = CHOIX[i] || {};
      return { id: i, code: c.code || '', nom: c.nom || '' };
    });
    apercuOuvrir(items, quoi);
    occuper('${T("Aperçu de")} ' + ids.length + '…');
    var suite = function(k){
      if (k >= ids.length){ liberer(); dire('${T("Aperçu prêt.")}', 'bon'); return; }
      occuper('${T("Aperçu")} ' + (k + 1) + ' / ' + ids.length + '…');
      appeler('photos:apercu', [ids[k], quoi, scene || {}]).then(function(r){
        apercuRemplir(k, r);
        suite(k + 1);
      });
    };
    suite(0);
  }

  function lancerLot(quoi, scene){
    var ids = Object.keys(CHOIX);
    if (!ids.length) return;
    /* ⚠ LA ROTATION N EST PAS UN TRAITEMENT PAR MODELE : elle est locale,
       instantanee et gratuite. La faire passer par la meme porte donnerait des
       lignes de journal Fal.ai pour un geste qui n a rien coute. */
    if (quoi === 'pivot') { lancerPivot(ids); return; }
    /* ⚠⚠ LA MISE EN SCENE SE CHOISIT AVANT, PAS APRES. Un mannequin humain fixe
       une personne, une pose et un decor ; les subir puis recommencer, c est
       payer deux fois pour decouvrir qu on voulait autre chose. Les autres
       traitements, eux, n ont rien a choisir : leur demander un panneau serait
       un clic de plus pour rien. */
    if (quoi === 'humain' && !scene) { sceneOuvrir(ids); return; }
    /* ⚠ LE RETRAIT PASSE PAR SON PANNEAU, une seule fois. Le parametre scene sert
       ici de sentinelle « déjà confirmé » (comme pour l'humain) : le bouton
       « Lancer » du panneau rappelle lancerLot avec une valeur truthy, ce qui
       saute cette porte et va droit a la garde des frais. */
    if (quoi === 'fantome' && !scene) { retraitOuvrir(ids); return; }
    if (occupeDeja('${T("Traitement en lot")}')) return;
    /* ⚠ LA GARDE DES FRAIS PHOTOROOM, EN PRE-VOL ET GROUPEE. On demande au coeur
       quelles photos de ce lot ont deja coute un credit Photoroom, et l on
       avertit UNE seule fois avant de relancer, plutot que photo par photo. Le
       detourage ne passe pas par Photoroom : le coeur rend alors une liste vide
       et rien n interrompt.
       ⚠ LA FENETRE RESTE OCCUPEE PENDANT L INTERROGATION : sans cela, un second
       clic repartirait une deuxieme verification par-dessus la premiere. */
    occuper('${T("Vérification des crédits…")}');
    appeler('photos:fraisEtat', [ids, quoi]).then(function(g){
      liberer();
      var deja = (g && g.ok && g.dejaTraitees) ? g.dejaTraitees : [];
      if (!deja.length) { demarrerLot(quoi, scene, ids); return; }
      fraisConfirmer(deja, ids.length, function(){ demarrerLot(quoi, scene, ids); });
    });
  }

  /* Le lancement proprement dit, une fois la garde des frais franchie. Separe de
     lancerLot pour que la garde puisse s intercaler sans dupliquer le suivi. */
  function demarrerLot(quoi, scene, ids){
    if (occupeDeja('${T("Traitement en lot")}')) return;
    /* ⚠ LES NOMS VIENNENT DU CHOIX, PAS DE LA PAGE : une photo cochee page 1 et
       traitee depuis la page 4 doit garder son nom dans le suivi. */
    var titres = ids.map(function(i){
      var c = CHOIX[i];
      return (c && c.code) ? (c.code + ' · ' + c.nom) : ((c && c.nom) || i);
    });
    var nomLot = { detourage: '${T("Détourage")}', fantome: '${T("Retrait du mannequin")}',
                   humain: '${T("Mise sur un mannequin")}' }[quoi] || '${T("Traitement")}';
    occuper(nomLot + ' ${T("de")} ' + ids.length + ' '
      + (ids.length > 1 ? '${T("photos")}' : '${T("photo")}') + '…');
    suiviOuvrir(titres, nomLot + ' · ' + ids.length + ' ' + szPl(ids.length, '${T("photo")}', '${T("photos")}'));
    var faites = 0, echecs = 0, replis = 0, abandon = 0;
    var suite = function(k){
      suiviCompte(k, ids.length);
      /* ⚠ ON S ARRETE ENTRE DEUX PHOTOS. L appel deja parti au modele va au
         bout : il est deja facture, l interrompre ne rendrait pas l argent,
         seulement le resultat. */
      if (ANNULE && k < ids.length) {
        abandon = ids.length - k;
        for (var z = k; z < ids.length; z++) suiviLigne(z, 'echec', '${T("abandonnée")}');
        k = ids.length;
      }
      if (k >= ids.length) {
        liberer();
        var t = faites + ' ' + (faites > 1 ? '${T("traitées")}' : '${T("traitée")}');
        if (replis) t += ' · ' + replis + ' ${T("en repli local")}';
        if (echecs) t += ' · ' + echecs + ' ${T("en échec")}';
        if (abandon) t += ' · ' + abandon + ' ' + (abandon > 1 ? '${T("abandonnées")}' : '${T("abandonnée")}');
        suiviFin(t + '.', abandon ? (nomLot + ' ${T("interrompu")}') : (nomLot + ' ${T("terminé")}'));
        if (!echecs && !replis && !abandon) suiviAutoFermer(2500);
        dire(t + '.', echecs ? 'att' : 'bon');
        CHOIX = {};
        charger();
        return;
      }
      suiviLigne(k, 'cours', '${T("en cours")}');
      suiviEtapes(k, [{ nom: '${T("envoi au modèle")}', etat: 'encours' }]);
      occuper('${T("Traitement")} ' + (k + 1) + ' / ' + ids.length + '…');
      appeler('photos:traiter', [ids[k], quoi, scene || {}]).then(function(r){
        if (r && r.ok) {
          faites++;
          if (r.par === 'canevas') replis++;
          suiviLigne(k, r.par === 'canevas' ? 'double' : 'faite',
            r.par === 'canevas' ? '${T("repli local")}' : '${T("traitée")}');
          suiviEtapes(k, [
            { nom: (r.par === 'canevas' ? '${T("détourage local")}' : '${T("modèle")}'), ok: true,
              chiffre: r.ms ? (Math.round(r.ms / 100) / 10) + ' s' : '' },
            { nom: '${T("dépôt")}', ok: true },
          ]);
        } else {
          echecs++;
          suiviLigne(k, 'echec', '${T("refusée")}');
          suiviEtapes(k, [{ nom: '${T("modèle")}', ok: false,
                            chiffre: (r && (r.detail || r.motif)) || '' }]);
        }
        suite(k + 1);
      });
    };
    suite(0);
  }

  function lancerPivot(ids){
    if (occupeDeja('Rotation')) return;
    var titres = ids.map(function(i){
      var c = CHOIX[i];
      return (c && c.code) ? (c.code + ' · ' + c.nom) : ((c && c.nom) || i);
    });
    occuper('${T("Rotation de")} ' + ids.length + ' ' + szPl(ids.length, '${T("photo")}', '${T("photos")}') + '…');
    suiviOuvrir(titres, '${T("Rotation ·")} ' + ids.length + ' ' + szPl(ids.length, '${T("photo")}', '${T("photos")}'));
    var faits = 0, rates = 0, perdus = 0, abandon = 0;
    var pas = function(k){
      suiviCompte(k, ids.length);
      if (ANNULE && k < ids.length) {
        abandon = ids.length - k;
        for (var z = k; z < ids.length; z++) suiviLigne(z, 'echec', '${T("abandonnée")}');
        k = ids.length;
      }
      if (k >= ids.length) {
        liberer();
        var t = faits + ' ' + (faits > 1 ? '${T("pivotées")}' : '${T("pivotée")}');
        if (perdus) t += ' · ' + perdus + ' ' + szPl(perdus, '${T("traitement à refaire")}', '${T("traitements à refaire")}');
        if (rates) t += ' · ' + rates + ' ${T("en échec")}';
        if (abandon) t += ' · ' + abandon + ' ' + (abandon > 1 ? '${T("abandonnées")}' : '${T("abandonnée")}');
        suiviFin(t + '.', abandon ? '${T("Rotation interrompue")}' : '${T("Rotation terminée")}');
        if (!rates && !abandon) suiviAutoFermer(2500);
        dire(t + '.', rates ? 'att' : 'bon');
        charger();
        return;
      }
      suiviLigne(k, 'cours', '${T("en cours")}');
      appeler('photos:pivoter', [ids[k], 90]).then(function(r){
        if (r && r.ok) {
          faits++;
          perdus += (r.perdus || 0);
          suiviLigne(k, 'faite', '${T("pivotée")}');
          suiviEtapes(k, [{ nom: 'rotation', ok: true },
            (r.perdus ? { nom: '${T("traitements écartés")}', ok: true, chiffre: r.perdus + ' ${T("à refaire")}' }
                      : { nom: '${T("dépôt")}', ok: true })]);
        } else {
          rates++;
          suiviLigne(k, 'echec', '${T("refusée")}');
          suiviEtapes(k, [{ nom: 'rotation', ok: false, chiffre: (r && (r.detail || r.motif)) || '' }]);
        }
        pas(k + 1);
      });
    };
    pas(0);
  }

  function opt(v, l){
    return '<option value="' + v + '"' + (TRI === v ? ' selected' : '') + '>' + l + '</option>';
  }
  /* ⚠ LA FABRIQUE << tuile(n, l) >> A ETE RETIREE LE 2026-09-14 : elle fabriquait une tuile du
     bandeau .stats, et ce bandeau n existait plus (voir la note dans le CSS).
     Une fabrique que personne n appelle finit par etre recopiee ailleurs comme
     si elle servait. */

  function vignette(r){
    // .damier : le damier de transparence des thèmes Carbone/Lin ne vise QUE ces vignettes-ci (2026-10-25, audit).
    if (r.apercu) return '<div class="vign damier"><img src="' + esc(r.apercu) + '" alt=""></div>';
    /* Pas d aperçu = l image n a pas atteint le stockage. On le DIT : un cadre
       vide passerait pour une photo perdue. (« non » passait hors T() : 2026-10-25, audit.) */
    return '<div class="vign damier"><span class="att">${T("non rangée")}</span></div>';
  }
  /* ⚠ LE NOM DES TRAITEMENTS, TEL QU'ON L'A CLIQUÉ. La ligne annonçait
     « isolée » quel que soit le traitement subi : on retirait un mannequin et
     l'écran continuait de parler de détourage. Un verdict doit nommer ce qui a
     eu lieu, sinon il ne vaut rien comme verdict. */
  var NOM_TRAIT = { detourage: '${T("détourée")}', fantome: '${T("sans mannequin")}', humain: '${T("sur mannequin")}', accord: '${T("corrigée")}' };
  function traits(r){ return (r.faits || []).map(function(f){ return NOM_TRAIT[f] || f; }); }

  /* Une pastille commence par une majuscule, comme partout (« Actif », « En
     attente »). Les memes mots gardent leur minuscule au milieu d une phrase :
     on ne met la majuscule qu ICI, a l affichage de la pastille. */
  function cap(x){ x = String(x || ''); return x.charAt(0).toUpperCase() + x.slice(1); }
  function etat(r){
    if (r.enAttente) return '<span class="pill err">' + cap('${T("non rangée")}') + '</span>';
    var t = traits(r);
    var h = t.map(function(x){ return '<span class="pill info">' + esc(cap(x)) + '</span>'; }).join(' ');
    if (!h && r.isole) h = '<span class="pill info">' + cap('${T("détourée")}') + '</span>';
    if (r.genre === 'rendu3d') h = '<span class="pill info">${T("Rendu 3D")}</span>' + (h ? ' ' + h : '');
    if (r.genre === 'cabine') h = '<span class="pill info">${T("Cabine")}</span>' + (h ? ' ' + h : '');
    if (r.genre === 'grosplan') h = '<span class="pill info">${T("Gros plan fibre")}</span>' + (h ? ' ' + h : '');
    // l'ÉTIQUETTE du Studio (2026-10-19) : la fiche à laquelle la photo est destinée, et son rôle — tant qu'elle n'y est pas attachée
    if (r.prevuPour && !r.lieId) h = '<span class="pill info" title="' + esc('${T("Associée à l’enregistrement de la fiche.")}') + '">'
      + esc('${T("Pour : {p}")}'.replace('{p}', r.prevuPour)) + (r.role ? ' · ' + (r.role === 'dos' ? '${T("Dos")}' : (r.role === 'devant' ? '${T("Devant")}' : '${T("Autre")}')) : '') + '</span>' + (h ? ' ' + h : '');
    if (r.lieId && r.originale) h = '<span class="pill neutre" title="' + esc('${T("Photo d’origine de :")} ' + (r.fiches || [r.lieNom]).join(', ') + '. ${T("La fiche montre la version du Studio.")}') + '">${T("Originale")}</span>' + (h ? ' ' + h : '');
    else if (r.lieId) h = '<span class="pill bon" title="' + esc('${T("Utilisée dans :")} ' + (r.fiches || [r.lieNom]).join(', ')) + '">'
      + cap('${T("attachée")}') + '</span>' + (h ? ' ' + h : '');
    return h || '<span class="pill neutre">' + esc(cap(r.statut || '${T("importée")}')) + '</span>';
  }
  function gain(r){
    var t = poids(r.poids);
    if (r.poidsSrc && r.poids && r.poids < r.poidsSrc * 0.95) {
      t += ' <span class="gain">−' + Math.round((1 - r.poids / r.poidsSrc) * 100) + ' %</span>';
    }
    return t;
  }
  /* ══════════════════════════════════════════════════════════════════════════
     UNE LIGNE = TOUTES LES ACTIONS DE CETTE PHOTO
     ⚠⚠ AVANT, IL FALLAIT OUVRIR LE PANNEAU POUR TOUT. Renommer, supprimer,
     detourer : trois clics chacun, et un panneau a refermer entre deux. Sur
     trente photos, c est quatre-vingt-dix clics pour un travail qui en vaut
     trente. Les gestes courants sont donc SUR la ligne.
     ⚠ LE NOM SE MODIFIE SUR PLACE : un champ, entree pour valider, echap pour
     renoncer. Ouvrir une fenetre pour changer un mot est disproportionne.
     ⚠ LA SUPPRESSION SE CONFIRME DANS UNE BOITE A PART (2026-10-15) : sa regle,
     « les confirmations devraient toujours etre une fenetre a part ».
     ══════════════════════════════════════════════════════════════════════════ */
  /* La carte du mode Vignettes : les MEMES attributs que la ligne (data-id,
     data-chx, data-ren2 et les boutons d action), donc les memes gestes. */
  function carteVignette(r){
    var act = '';   // les gestes : clic droit (menuPhoto), comme sur la ligne
    return '<div class="vcarte' + (CHOIX[r.id] ? ' on' : '') + '" data-id="' + esc(r.id) + '">'
      + '<div class="vimg">' + (r.apercu ? '<img src="' + esc(r.apercu) + '" alt="" loading="lazy">'
          : '<span class="att">${T("non rangée")}</span>') + '</div>'
      + '<div class="vcorps">'
      + '<div class="vhaut"><input type="checkbox" class="chx" data-chx="' + esc(r.id) + '"'
      +   ' aria-label="' + esc('${T("Sélectionner")} ' + (r.nom || r.id)) + '"' + (CHOIX[r.id] ? ' checked' : '') + '>'
      + '<span class="rf-code">' + esc(r.code) + '</span></div>'
      + '<div class="vnom" data-ren2="' + esc(r.id) + '" title="' + esc(r.nom) + '">' + esc(r.nom) + '</div>'
      + '<div class="vetat">' + etat(r) + '</div>'
      + act + '</div></div>';
  }
  /* ⚠ PLUS DE RANGÉE DE BOUTONS SUR LA PHOTO (2026-09-29). Sa demande, sur sa
     capture des sept petits carrés : « ses options doivent être disponibles via
     un clic droit sur la photo uniquement via le menu contextuel ». Les gestes
     n'ont pas changé : ils vivent dans menuPhoto, et passent par les MEMES
     fonctions (geste*) qu avant. */
  function ligne(r){
    return '<tr data-id="' + esc(r.id) + '"' + (CHOIX[r.id] ? ' class="on"' + (SUPPR_ARME === r.id ? ' data-arme="1"' : '') : (SUPPR_ARME === r.id ? ' class="arme"' : '')) + '>'
      + '<td><input type="checkbox" class="chx" data-chx="' + esc(r.id) + '"'
      +   ' aria-label="' + esc('${T("Sélectionner")} ' + (r.nom || r.id)) + '"'
      + (CHOIX[r.id] ? ' checked' : '') + '></td>'
      + '<td>' + vignette(r) + '</td>'
      + '<td><span class="num">' + esc(r.code) + '</span></td>'
      + '<td class="nom">' + (RENOMME === r.id
          ? '<input class="ren" id="p-ren" aria-label="${T("Nouveau nom de la photo")}" type="text" value="' + esc(r.nom) + '" maxlength="120">'
          : '<span class="txt" data-ren2="' + esc(r.id) + '" title="${T("Cliquez pour renommer")}">' + esc(r.nom) + '</span>')
      + '</td>'
      + '<td>' + (r.lieId
          ? esc(r.lieNom) + (r.lieSku ? ' <span class="dt">· ' + esc(r.lieSku) + '</span>' : '')
          : '<span class="dt">—</span>') + '</td>'
      + '<td class="num">' + gain(r) + '</td>'
      + '<td>' + etat(r) + '</td></tr>';
  }

  /* ── LE PANNEAU DE DETAIL ──────────────────────────────────────────────── */
  function boiteDetail(){
    var r = DETAIL;
    var ro = !D.peutModifier;
    /* ⚠ LE CODE RESTE, LE NOM SE CHANGE. << PH-000001 >> est ce qu on retrouve
       sur une fiche produit, dans un journal et sur une etiquette imprimee : le
       laisser bouger casserait la seule chose qui relie tout cela. */
    /* ══ (2026-11-22, sa demande : « améliore l’aperçu des photos, c’est pas beau et pas pratique ; ce serait intéressant
       d’avoir l’option de détacher l’aperçu ») L INSPECTEUR REFAIT : une tête (code, état, photo précédente / suivante,
       fermer), le NOM modifiable sur toute la largeur, l APERÇU en grand avec ses deux gestes posés dessus (agrandir dans la
       visionneuse, DÉTACHER dans sa propre fenêtre — qui suit ensuite la photo choisie), les faits en liste, puis les
       gestes : les deux principaux en haut, les secondaires discrets dessous. Identifiants conservés. */
    var pos = -1, L = D.lignes || [];
    L.forEach(function(x, k){ if (x.id === r.id) pos = k; });
    var h = '<div class="voile" id="p-voile"><div class="boite insp2">'
      + '<div class="i-tete sz-plein-ici"><span class="num">' + esc(r.code) + '</span>' + etat(r)
      + '<span class="i-nav">'
      + '<button type="button" class="mini" id="p-insp-prec"' + (pos <= 0 ? ' disabled' : '') + ' title="${T("Photo précédente")}" aria-label="${T("Photo précédente")}">‹</button>'
      + '<span class="i-pos">' + (pos >= 0 ? (pos + 1) + ' / ' + L.length : '') + '</span>'
      + '<button type="button" class="mini" id="p-insp-suiv"' + (pos < 0 || pos >= L.length - 1 ? ' disabled' : '') + ' title="${T("Photo suivante")}" aria-label="${T("Photo suivante")}">›</button></span>'
      + '<button class="mini" id="p-fermer-insp" title="${T("Fermer le panneau")}" aria-label="${T("Fermer le panneau")}">✕</button></div>'
      + (ro ? '<div class="i-nom"><b>' + esc(r.nom) + '</b></div>'
            : '<div class="i-nom"><input id="p-nom" type="text" value="' + esc(r.nom) + '" maxlength="120" aria-label="${T("Renommer cette photo")}" title="${T("Renommer cette photo")}">'
              + '<button class="mini" id="p-nom-ok" title="${T("Renommer")}">${T("Renommer")}</button></div>')
      + '<div class="apercu i-ap">'
      + (r.apercu ? '<img src="' + esc(r.apercu) + '" alt="">'
                  : '<span class="aide" style="padding:1rem;text-align:center">${T("Cette photo n’a pas atteint le stockage.")}<br>'
                    + '${T("Elle reste ouverte dans la fenêtre principale ; réessayez l’import.")}</span>')
      + (r.apercu ? '<div class="i-ap-g">'
          + '<button type="button" id="p-agrandir" title="${T("Agrandir (visionneuse)")}" aria-label="${T("Agrandir (visionneuse)")}">⤢</button>'
          + '<button type="button" id="p-detacher" title="${T("Détacher l’aperçu dans sa propre fenêtre")}" aria-label="${T("Détacher l’aperçu dans sa propre fenêtre")}">⧉</button>'
          + '</div>' : '')
      + '</div>'
      + '<dl class="i-infos">'
      + '<div><dt>${T("Poids rangé")}</dt><dd>' + gain(r) + '</dd></div>'
      + (r.poidsSrc ? '<div><dt>${T("Avant compression")}</dt><dd>' + poids(r.poidsSrc) + '</dd></div>' : '')
      + '<div><dt>${T("Traitements")}</dt><dd>' + (traits(r).join(' · ') || (r.isole ? '${T("détourée")}' : '${T("aucun")}')) + '</dd></div>'
      + '<div><dt>${T("Article")}</dt><dd>' + (r.lieId ? esc(r.lieNom) + (r.lieSku ? ' <span class="dt">· ' + esc(r.lieSku) + '</span>' : '') : '<span class="dt">—</span>') + '</dd></div>'
      + '</dl>';

    // (2026-10-25, audit) Le choix du fond de l inspecteur (désactivé par « if (false && …) ») est retiré : il se fait au studio virtuel.

    if (ATTACHE) {
      h += '<div class="carte" style="margin-top:.4rem">'
        + '<input type="search" id="p-pq" aria-label="${T("Chercher un article (nom ou SKU)")}" placeholder="${T("Chercher un article (nom ou SKU)…")}" '
        + 'value="' + esc(PQ) + '" style="width:100%">'
        + '<div class="choix" id="p-choix">' + listeProduits() + '</div></div>';
    }

    h += '<div class="i-gestes">'
      + (ro ? '' : '<button class="prim" id="p-attacher">'
          + (ATTACHE ? '${T("Annuler l’attache")}' : '${T("Attacher à un article")}') + '</button>')
      + (ro ? '' : '<button id="p-vers-studio">${T("Envoyer au studio virtuel")}</button>')
      + '</div>'
      + '<div class="i-second">'
      + (D.bureau ? '<button class="mini" id="p-enreg">${T("⤓ Enregistrer le fichier")}</button>' : '')
      + (ro ? '' : '<button class="mini danger" id="p-suppr">${T("✕ Retirer de la médiathèque")}</button>')
      + '</div>';

    if (SUPPR_ARME_INSP) {
      h += '';
    }

    h += '</div></div>';
    return h;
  }

  function listeProduits(){
    if (!PRODUITS) return '<div class="aide" style="padding:.4rem">${T("Lecture du catalogue…")}</div>';
    if (!PRODUITS.length) return '<div class="aide" style="padding:.4rem">${T("Aucun article ne correspond.")}</div>';
    /* ⚠ ON DIT QUAND LA RECHERCHE EST COUPEE. Le coeur rend au plus 50 articles ;
       chercher un mot courant en trouvait cent vingt et l ecran en montrait
       cinquante, sans un mot. On croit alors que l article cherche n existe pas
       et l on va le creer une deuxieme fois. */
    var coupe = (PRODUITS_TOTAL && PRODUITS_TOTAL > PRODUITS.length)
      ? '<div class="aide" style="padding:.35rem">' + szCompte(PRODUITS.length, PRODUITS_TOTAL, '${T("article")}', '${T("articles")}')
        + ' ${T("— précisez la recherche pour voir les autres.")}</div>'
      : '';
    return coupe + PRODUITS.map(function(p){
      return '<div class="p" data-pid="' + esc(p.id) + '">'
        + (p.image ? '<img src="' + esc(p.image) + '" alt="">' : '<span class="creux"></span>')
        + '<div style="min-width:0"><div class="nm">' + esc(p.nom) + '</div>'
        + '<div class="sk">' + esc(p.sku || '${T("sans SKU")}') + (p.enVente ? '' : ' · ${T("hors vente")}') + '</div></div></div>';
    }).join('');
  }

  /* ── IMPORT ────────────────────────────────────────────────────────────── */
  /* ⚠ UNE PHOTO A LA FOIS, ET ON DIT LAQUELLE. En parallele, dix lectures de
     fichier et dix depots simultanes encombreraient le pont et l on ne saurait
     plus laquelle a echoue. La progression est ANNONCEE : un import muet de
     sept photos passe pour un ecran fige. */
  function lireFichier(f){
    return new Promise(function(res){
      var r = new FileReader();
      r.onload = function(){ res(String(r.result || '')); };
      r.onerror = function(){ res(''); };
      r.readAsDataURL(f);
    });
  }
  /* ══════════════════════════════════════════════════════════════════════════
     LE SUIVI D IMPORT
     ⚠ IL SURVIT A LA FIN DU TRAVAIL. Un suivi qui disparait au dernier fichier
     ne sert qu a celui qui regardait l ecran ; celui qui revient deux minutes
     plus tard n a aucun moyen de savoir laquelle des douze photos a ete refusee.
     Il se ferme a la main.
     ══════════════════════════════════════════════════════════════════════════ */
  var SUIVI = null;

  /* ══════════════════════════════════════════════════════════════════════════
     LE CONTROLE DE SUIVI — visible, chiffre, et ANNULABLE
     --------------------------------------------------------------------------
     ⚠ LA JAUGE AVANCE PAR TACHE TERMINEE, jamais toute seule. Une barre qui
     glisse pendant qu il ne se passe rien est un mensonge poli : on la regarde,
     on croit que ca avance, et l on decouvre l arret cinq minutes plus tard.

     ⚠⚠ CE QUE << ANNULER >> FAIT VRAIMENT, ET QUE L ECRAN DIT : la tache EN
     COURS va jusqu au bout — un appel deja parti au modele est deja facture, et
     l interrompre ne rendrait pas l argent, seulement le resultat. Ce sont les
     SUIVANTES qui sont abandonnees. Promettre un arret immediat serait plus
     agreable et faux.
     ══════════════════════════════════════════════════════════════════════════ */
  var ANNULE = false;
  // ⚠ LA MINUTERIE D'AUTO-FERMETURE EST SUIVIE, sinon celle d'un lot TERMINÉ
  // ferme le panneau d'un lot RELANCÉ juste après (vécu 2026-08-10 : un pivot
  // reclique aussitôt voyait son suivi se fermer tout seul en pleine rotation).
  var SUIVI_TIMER = null;

  function suiviOuvrir(noms, titre){
    if (SUIVI && SUIVI.parentNode) SUIVI.parentNode.removeChild(SUIVI);
    clearTimeout(SUIVI_TIMER); SUIVI_TIMER = null;
    SUIVI = null;
    DERNIER_SUIVI = '';
    ANNULE = false;
    var d = document.createElement('div');
    d.className = 'suivi';
    d.innerHTML = '<div class="st"><span id="sv-t">' + esc(titre || '${T("Import en cours")}')
      + '</span><span class="n" id="sv-n">0 / ' + noms.length + '</span></div>'
      + '<div class="lst" id="sv-l">'
      + noms.map(function(n, i){
          return '<div class="lg" id="sv-' + i + '"><span class="nm">' + esc(n)
            + '</span><span class="et attente">${T("en attente")}</span>'
            + '<span class="ep" id="sv-e-' + i + '"></span></div>';
        }).join('')
      + '</div><div class="pd" id="sv-p">'
      + '<div class="jauge"><i id="sv-j" style="width:0%"></i></div>'
      + '<span class="pc" id="sv-pc">0 %</span><span id="sv-r">${T("Préparation…")}</span>'
      + '<span class="bt">'
      + '<button class="mini dgr" id="sv-a">${T("Annuler")}</button>'
      + '<button class="mini" id="sv-x">${T("Fermer")}</button></span></div>';
    document.body.appendChild(d);
    SUIVI = d;
    var x = document.getElementById('sv-x');
    if (x) x.onclick = suiviFermer;
    var a = document.getElementById('sv-a');
    if (a) a.onclick = function(){
      ANNULE = true;
      a.disabled = true;
      if (SUIVI) SUIVI.className = 'suivi annule';
      var r = document.getElementById('sv-r');
      if (r) r.textContent = '${T("Annulation… la tâche en cours se termine, les suivantes sont abandonnées.")}';
      dire('${T("Annulation après la tâche en cours.")}', 'att');
    };
  }
  /* ⚠⚠ FERMER NE DOIT PAS VOULOIR DIRE PERDRE. Le compte rendu disparaissait
     pour de bon : on fermait le panneau, on voulait revoir LAQUELLE des trente
     photos avait echoue, et il n y avait plus rien. Un rapport qu on ne peut
     consulter qu une fois n est pas un rapport.
     On garde donc son contenu, et un bouton le rouvre — en LECTURE : le travail,
     lui, est fini. */
  var DERNIER_SUIVI = '';

  function suiviFermer(){
    clearTimeout(SUIVI_TIMER); SUIVI_TIMER = null;
    // ⚠ ON NE CAPTURE PLUS LE CONTENU ICI : « Dernier suivi » doit montrer le
    // compte rendu TERMINÉ (posé par suiviFin), jamais un instantané pris en plein
    // milieu (« 0 % · Préparation… · en cours ») si le panneau se ferme trop tôt.
    if (SUIVI && SUIVI.parentNode) SUIVI.parentNode.removeChild(SUIVI);
    SUIVI = null;
    dessiner();
  }
  // Auto-fermeture SUIVIE : une seule minuterie à la fois, annulable par le
  // prochain suiviOuvrir (sinon elle fermerait le panneau du lot suivant).
  function suiviAutoFermer(ms){
    clearTimeout(SUIVI_TIMER);
    SUIVI_TIMER = setTimeout(suiviFermer, ms);
  }

  function suiviRouvrir(){
    if (!DERNIER_SUIVI) return;
    if (SUIVI && SUIVI.parentNode) SUIVI.parentNode.removeChild(SUIVI);
    var d = document.createElement('div');
    d.className = 'suivi';
    d.innerHTML = DERNIER_SUIVI;
    document.body.appendChild(d);
    SUIVI = d;
    // ⚠ Le bouton d annulation d un travail TERMINE n a plus de sens : on le
    // retire plutot que de le laisser inerte.
    var a = document.getElementById('sv-a');
    if (a) a.remove();
    var x = document.getElementById('sv-x');
    if (x) x.onclick = suiviFermer;
  }
  function suiviLigne(i, etat, mot){
    if (!SUIVI) return;
    var l = document.getElementById('sv-' + i);
    if (!l) return;
    var e = l.querySelector('.et');
    if (e) { e.className = 'et ' + etat; e.textContent = mot; }
    if (etat === 'cours') l.scrollIntoView({ block: 'nearest' });
  }
  /* Les etapes d une ligne. L etat << encours >> marque celle qui tourne ; les autres
     portent leur verdict ET leur mesure. */
  /* Les noms d etapes sont des CLES (le coeur du site en rend aussi : compression, depot accentue — la cle
     se lit SANS accents) : on ne traduit qu a l affichage (2026-10-25, audit — ils restaient en francais dans l interface anglaise). */
  var NOMS_ETAPE = { 'import': '${T("import")}', 'lecture': '${T("lecture")}', 'compression': '${T("compression")}',
    'depot': '${T("dépôt")}', 'rotation': '${T("rotation")}', 'retrait': '${T("retrait")}', 'fiche': '${T("fiche")}' };
  function suiviEtapes(i, etapes){
    var z = document.getElementById('sv-e-' + i);
    if (!z) return;
    z.innerHTML = (etapes || []).map(function(e){
      var c = (e.etat === 'encours') ? 'encours' : (e.ok ? 'ok' : 'non');
      var m = (e.etat === 'encours') ? '…' : (e.ok ? '✓' : '✕');
      return '<i class="' + c + '">' + m + ' ' + esc(NOMS_ETAPE[String(e.nom || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')] || e.nom)
        + (e.chiffre ? ' ' + esc(e.chiffre) : '') + '</i>';
    }).join('');
  }
  function suiviCompte(fait, total){
    var n = document.getElementById('sv-n');
    if (n) n.textContent = fait + ' / ' + total;
    var pct = total ? Math.round(fait * 100 / total) : 0;
    var j = document.getElementById('sv-j');
    if (j) j.style.width = pct + '%';
    var p = document.getElementById('sv-pc');
    if (p) p.textContent = pct + ' %';
  }
  function suiviFin(mot, titre){
    var r = document.getElementById('sv-r');
    if (r) r.textContent = mot;
    var t = document.getElementById('sv-t');
    if (t) t.textContent = titre || '${T("Terminé")}';
    var a = document.getElementById('sv-a');
    if (a) a.remove();
    // ⚠ « DERNIER SUIVI » = LE COMPTE RENDU TERMINÉ, capturé ICI (pas à la
    // fermeture) : ainsi il montre toujours l'état final, même si le panneau se
    // ferme tout de suite après.
    try { if (SUIVI) DERNIER_SUIVI = SUIVI.innerHTML; } catch (e) {}
  }

  /* ══ LE RETRAIT PAR TRANCHES (2026-11-28, sa remarque : « la suppression de photo prend un temps fou » —
     78 photos, une toutes les quelques secondes) ══════════════════════════════════════════════════════════
     photos:supprimerLot retire jusqu a LOT_SUP photos en UN aller-retour (une ecriture au serveur, les memes
     controles photo par photo) et rend le sort de chacune : la ligne du suivi dit toujours, photo par photo,
     « retirée », « attachée — gardée » ou « refusée ».
     ⚠ UN SITE PLUS ANCIEN ne connait pas l operation (operation_inconnue) : on retombe alors sur l ancienne
       boucle, une photo a la fois — plus lente, mais juste.
     ⚠ ANNULER abandonne les tranches SUIVANTES ; celle en cours va au bout (un seul appel, deja parti).
     o.retiree(id) : rappel pour chaque photo retiree ; o.etapes : detailler fiche + images dans le suivi.
     fin({ faits, gardees, rates, abandon }). */
  var LOT_SUP = 20;
  function retirerParTranches(ids, o, fin){
    o = o || {};
    var n = ids.length, b = { faits: 0, gardees: 0, rates: 0, abandon: 0 }, uneParUne = false;
    var marquer = function(k, r){
      if (r && r.ok) {
        b.faits++;
        if (o.retiree) o.retiree(ids[k]);
        suiviLigne(k, 'faite', '${T("retirée")}');
        if (o.etapes) suiviEtapes(k, [{ nom: 'fiche', ok: true }, { nom: '${T("images du stockage")}', ok: true }]);
      } else if (r && (r.motif === 'photo_attachee' || r.motif === 'generation_en_cours')) {
        b.gardees++;
        suiviLigne(k, 'echec', r.motif === 'generation_en_cours' ? '${T("génération en cours — gardée")}' : '${T("attachée — gardée")}');
        suiviEtapes(k, [{ nom: '${T("utilisée par")}', ok: false, chiffre: (r.produits || []).join(', ') }]);
      } else {
        b.rates++;
        suiviLigne(k, 'echec', '${T("refusée")}');
        suiviEtapes(k, [{ nom: o.etapes ? 'fiche' : 'retrait', ok: false, chiffre: (r && (r.detail || r.motif)) || '' }]);
      }
    };
    var pas = function(k){
      suiviCompte(k, n);
      if (ANNULE && k < n) {
        b.abandon = n - k;
        for (var z = k; z < n; z++) suiviLigne(z, 'echec', '${T("abandonnée")}');
        k = n;
      }
      if (k >= n) { fin(b); return; }
      var tranche = ids.slice(k, k + LOT_SUP);
      tranche.forEach(function(id, j){ suiviLigne(k + j, 'cours', '${T("en cours")}'); });
      occuper('${T("Retrait")} ' + (k + 1) + (tranche.length > 1 ? '–' + (k + tranche.length) : '') + ' / ' + n + '…');
      if (uneParUne) { parUne(k, k + tranche.length); return; }
      appeler('photos:supprimerLot', [tranche]).then(function(r){
        if (r && r.motif === 'operation_inconnue') { uneParUne = true; parUne(k, k + tranche.length); return; }
        if (!r || !r.ok) { tranche.forEach(function(id, j){ marquer(k + j, r); }); pas(k + tranche.length); return; }
        var ret = r.retirees || [], ref = r.refusees || {};
        tranche.forEach(function(id, j){
          if (ret.indexOf(id) >= 0) marquer(k + j, { ok: true });
          else marquer(k + j, Object.assign({ ok: false }, ref[id] || { motif: 'refus' }));
        });
        pas(k + tranche.length);
      });
    };
    // l ancienne boucle (site d avant photos:supprimerLot)
    var parUne = function(k, jusque){
      if (k >= jusque) { pas(jusque); return; }
      appeler('photos:supprimer', [ids[k]]).then(function(r){ marquer(k, r); parUne(k + 1, jusque); });
    };
    pas(0);
  }
  function bilanRetrait(b){
    var t = b.faits + ' ' + (b.faits > 1 ? '${T("retirées")}' : '${T("retirée")}');
    if (b.gardees) t += ' · ' + b.gardees + ' ' + (b.gardees > 1 ? '${T("attachées, gardées")}' : '${T("attachée, gardée")}');
    if (b.rates) t += ' · ' + b.rates + ' ' + (b.rates > 1 ? '${T("refusées")}' : '${T("refusée")}');
    if (b.abandon) t += ' · ' + b.abandon + ' ' + (b.abandon > 1 ? '${T("abandonnées")}' : '${T("abandonnée")}');
    return t;
  }

  /* ══ « EFFACER LES PHOTOS NON LIÉES… » (2026-11-28, sa demande) ══════════════════════════════════════════
     Toutes les photos importees UN JOUR DONNE qui ne sont liees a AUCUN article partent, d un geste.
     ⚠ LA DATE D IMPORT est celle du LOT (lotTs, a defaut l heure de creation ts) — la meme que la colonne
       « Date » de l historique des lots : c est ce que photos:toutes rend dans lotTs.
     ⚠ JAMAIS UNE PHOTO ATTACHEE : le tri se fait sur « attachee » (au sens de la suppression : lien pose OU
       adresse citee par une fiche) ; un site plus ancien ne rend que « lie » (le lien pose) — et de toute
       facon le site, puis le serveur, refusent une photo attachee qu on ne confirme pas (rien ne l est ici).
     ⚠ Une photo en cours de traitement (« isolation… ») est laissee ; celle dont la fiche est en generation
       est gardee par le site (generation_en_cours).
     ⚠ Deux boites, comme toute suppression (regle du 2026-10-15) : la DATE d abord (une vraie fenetre fille
       quand le pont le permet), puis la CONFIRMATION (szConfirmer, danger) qui dit combien partent. */
  function jourDe(ms){
    if (!ms) return '';
    var d = new Date(ms);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function msDeJour(j){
    var p = String(j || '').split('-');
    return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2], 12).getTime() : 0;
  }
  /* (2026-12-29, sa demande : « repasse ces contrôles sur tous les articles en inventaire ») la couleur et l aplomb des photos cochées, sinon
     de toutes celles des articles. Rien n arrive dans les fiches sans une seconde confirmation. */
  function controlerPhotos(){
    if (!D || !D.peutModifier) { dire(MOTIFS.droit, 'err'); return; }
    if (occupeDeja('${T("Contrôler les photos")}')) return;
    var coches = Object.keys(CHOIX), noms = {};
    coches.forEach(function(i){ noms[i] = CHOIX[i]; });
    occuper('${T("Lecture des photos…")}');
    appeler('photos:toutes', []).then(function(t){
      liberer();
      if (!t.ok) { dire(expliquer(t), 'err'); return; }
      var L = (t.photos || []).filter(function(x){ return !x.enCours && (coches.length ? !!noms[x.id] : (x.attachee !== undefined ? x.attachee : x.lie)); });
      if (!L.length) { dire('${T("Aucune photo à contrôler.")}', 'att'); return; }
      szConfirmer({ titre: '${T("Contrôler les photos ?")}',
        texte: coches.length ? '${T("Les photos cochées seront vérifiées : reflets de peau, taches de couleur, pièces d’un ensemble de teintes différentes, vêtement penché. Ce qui peut l’être est corrigé.")}' : '${T("Toutes les photos des articles seront vérifiées : reflets de peau, taches de couleur, pièces d’un ensemble de teintes différentes, vêtement penché. Ce qui peut l’être est corrigé.")}',
        details: [['${T("Photos")}', String(L.length)]],
        note: '${T("Aucun crédit The New Black. Une photo portée par un mannequin coûte environ 0,01 $ de traitement ; les autres, rien. Chaque correction s’annule, et les fiches ne changent qu’après votre accord.")}',
        oui: '${T("Contrôler")}' }).then(function(oui){ if (oui) controlerLot(L); });
    });
  }
  function controlerLot(L){
    if (occupeDeja('${T("Contrôler les photos")}')) return;
    occuper('${T("Contrôle des photos…")}');
    suiviOuvrir(L.map(function(x){ return x.code ? x.code + ' · ' + x.nom : x.nom; }), '${T("Contrôle des photos")} · ' + L.length);
    var corrigees = [], tordues = [], rates = 0, decor = 0, bonnes = 0, arret = null;
    var suite = function(k){
      suiviCompte(k, L.length);
      if ((ANNULE || arret) && k < L.length) { for (var z = k; z < L.length; z++) suiviLigne(z, 'echec', '${T("abandonnée")}'); k = L.length; }
      if (k >= L.length) { liberer(); fin(); return; }
      suiviLigne(k, 'cours', '${T("en cours")}');
      occuper('${T("Contrôle")} ' + (k + 1) + ' / ' + L.length + '…');
      appeler('photos:traiter', [L[k].id, 'accord', {}]).then(function(r){
        if (!r || !r.ok) { rates++; suiviLigne(k, 'echec', '${T("refusée")}'); suiviEtapes(k, [{ nom: '${T("mesure")}', ok: false, chiffre: (r && (r.detail || r.motif)) || '' }]);
          if (r && ['droit', 'session', 'plafond', 'traitement_inconnu'].indexOf(r.motif) >= 0) arret = r; suite(k + 1); return; }
        var m = r.mesures || {}, e = [];
        if (m.reflets) e.push({ nom: '${T("reflets effacés")}', ok: true, chiffre: String(m.reflets).replace('.', '${SEP_DEC()}') + ' %' });
        if (m.pieces) e.push({ nom: '${T("pièces de la même teinte")}', ok: true });
        if (m.angle) e.push({ nom: '${T("redressée")}', ok: true, chiffre: String(Math.abs(m.angle)).replace('.', '${SEP_DEC()}') + '°' });
        if (m.aRedresser) { tordues.push(L[k]); e.push({ nom: '${T("pose du mannequin à vérifier")}', ok: false }); }
        if (!r.rien) corrigees.push(L[k]); else if (r.motif === 'decor') decor++; else bonnes++;
        suiviLigne(k, m.aRedresser ? 'double' : 'faite', m.aRedresser ? '${T("à redresser")}' : (r.rien ? (r.motif === 'decor' ? '${T("photo d’origine, laissée")}' : '${T("en ordre")}') : '${T("corrigée")}'));
        if (e.length) suiviEtapes(k, e);
        suite(k + 1);
      });
    };
    var fin = function(){
      var t = corrigees.length + ' ' + szPl(corrigees.length, '${T("corrigée")}', '${T("corrigées")}') + ' · ' + bonnes + ' ${T("en ordre")}'
        + (tordues.length ? ' · ' + tordues.length + ' ${T("à redresser")}' : '') + (decor ? ' · ' + decor + ' ${T("sur un décor, laissées telles quelles")}' : '') + (rates ? ' · ' + rates + ' ${T("en échec")}' : '');
      suiviFin(t + '.', arret || ANNULE ? '${T("Contrôle interrompu")}' : '${T("Contrôle terminé")}');
      if (arret) dire(expliquer(arret), 'err'); else dire(t + '.', rates || tordues.length ? 'att' : 'bon');
      /* celles à redresser restent cochées : « Sans mannequin » les refait, un crédit chacune, avec sa propre confirmation */
      CHOIX = {}; tordues.forEach(function(x){ CHOIX[x.id] = { code: x.code, nom: x.nom }; });
      charger();
      var F = corrigees.filter(function(x){ return x.attachee !== undefined ? x.attachee : x.lie; });
      if (!F.length) return;
      szConfirmer({ titre: '${T("Mettre les photos corrigées dans les fiches ?")}',
        texte: '${T("Elles remplacent les anciennes sur le site. Regardez-les d’abord si vous préférez : vous pourrez aussi les appliquer plus tard, une par une.")}',
        details: [['${T("Photos corrigées")}', String(F.length)]], oui: '${T("Mettre dans les fiches")}', non: '${T("Plus tard")}' }).then(function(oui){
          if (!oui) return;
          if (occupeDeja('${T("Contrôler les photos")}')) return;
          occuper('${T("Mise à jour des fiches…")}');
          var n = 0, sans = 0, ko = 0, tr = function(d){
            if (d >= F.length) { liberer(); dire(n + ' ${T("photo(s) mise(s) dans les fiches")}' + (sans ? ' · ' + sans + ' ${T("sans lien sûr avec une fiche : à appliquer à la main")}' : '') + (ko ? ' · ' + ko + ' ${T("en échec")}' : '') + '.', sans || ko ? 'att' : 'bon'); charger(); return; }
            appeler('photos:appliquerLot', [F.slice(d, d + 5).map(function(x){ return x.id; })]).then(function(r){
              if (!r || !r.ok) { liberer(); dire(expliquer(r || {}), 'err'); charger(); return; }
              n += r.faites || 0; sans += (r.nonLiees || 0) + (r.incertaines || 0); ko += (r.echecs || []).length; tr(d + 5);
            });
          };
          tr(0);
        });
    };
    suite(0);
  }
  var NL_PAR_JOUR = null;
  function effacerNonLiees(){
    if (!D || !D.peutModifier) { dire(MOTIFS.droit, 'err'); return; }
    if (occupeDeja('${T("Effacer les photos non liées")}')) return;
    occuper('${T("Lecture de ce qu’il y a à retirer…")}');
    appeler('photos:toutes', []).then(function(t){
      liberer();
      if (!t.ok) { dire(expliquer(t), 'err'); return; }
      var parJour = {};
      (t.photos || []).forEach(function(x){
        var attachee = (x.attachee !== undefined) ? !!x.attachee : !!x.lie;
        if (attachee || x.enCours) return;
        var j = jourDe(x.lotTs || 0);
        if (!j) return;
        (parJour[j] = parJour[j] || []).push({ id: x.id, code: x.code || '', nom: x.nom || '' });
      });
      NL_PAR_JOUR = parJour;
      var jours = Object.keys(parJour).sort().reverse().map(function(j){ return { jour: j, n: parJour[j].length }; });
      if (!jours.length) { dire('${T("Aucune photo non liée à effacer.")}', 'att'); return; }
      var args = { jours: jours, defaut: jourDe(Date.now()) };
      szBoite('effacerNonLiees', args, function(){ choixJourIci(args, confirmerNonLiees); })
        .then(function(res){ if (res && res.valeur && res.valeur.jour) confirmerNonLiees(res.valeur.jour); });
    });
  }
  /* La boite de la date. En fenetre fille, le choix est RENDU a la mere (szBoiteRendre), qui confirme. */
  function choixJourIci(a, suite){
    var jours = (a && a.jours) || [], n = {};
    jours.forEach(function(x){ n[x.jour] = x.n; });
    var v = document.createElement('div');
    v.className = 'voile cj';
    v.innerHTML = '<div class="boite cj" role="dialog" aria-modal="true" aria-labelledby="cj-t">'
      + '<h3 id="cj-t">${T("Effacer les photos non liées")}</h3>'
      + '<p class="cj-note">${T("Toutes les photos importées ce jour-là qui ne sont liées à aucun article seront retirées. Une photo attachée à un article n’est jamais touchée.")}</p>'
      + '<label for="cj-date">${T("Date d’import")}</label>'
      + '<input type="date" id="cj-date" value="' + esc((a && a.defaut) || '') + '">'
      + '<div class="cj-n" id="cj-n" aria-live="polite"></div>'
      + '<div class="cj-note" id="cj-lj">${T("Dates d’import qui ont des photos non liées :")}</div>'
      + '<div class="cj-jours" role="group" aria-labelledby="cj-lj">'
      + jours.map(function(x){
          return '<button type="button" class="mini" data-cj="' + esc(x.jour) + '">' + esc(dateFr(msDeJour(x.jour))) + ' · ' + x.n + '</button>';
        }).join('')
      + '</div>'
      + '<div class="pied-boite"><button type="button" class="mini" id="cj-non">${T("Annuler")}</button>'
      + '<button type="button" class="mini dgr" id="cj-oui">${T("Continuer…")}</button></div></div>';
    document.body.appendChild(v);
    var champ = v.querySelector('#cj-date'), oui = v.querySelector('#cj-oui');
    var maj = function(){
      var j = champ.value, c = n[j] || 0;
      v.querySelector('#cj-n').textContent = c
        ? c + ' ' + (c > 1 ? '${T("photos non liées importées ce jour-là")}' : '${T("photo non liée importée ce jour-là")}')
        : '${T("Aucune photo non liée importée ce jour-là.")}';
      oui.disabled = !c;
      Array.prototype.forEach.call(v.querySelectorAll('[data-cj]'), function(b){ b.classList.toggle('on', b.getAttribute('data-cj') === j); });
    };
    var fermer = function(){ document.removeEventListener('keydown', clavier, true); if (v.parentNode) v.parentNode.removeChild(v); };
    var clavier = function(ev){ if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fermer(); } };
    document.addEventListener('keydown', clavier, true);
    champ.oninput = maj; champ.onchange = maj;
    Array.prototype.forEach.call(v.querySelectorAll('[data-cj]'), function(b){
      b.onclick = function(){ champ.value = b.getAttribute('data-cj'); maj(); };
    });
    v.querySelector('#cj-non').onclick = fermer;
    oui.onclick = function(){
      var j = champ.value;
      if (!n[j]) return;
      if (window.__szBoite) szBoiteRendre({ jour: j });
      fermer();
      if (!window.__szBoite && suite) suite(j);
    };
    maj();
    try { champ.focus(); } catch (e) {}
  }
  function confirmerNonLiees(j){
    var l = (NL_PAR_JOUR && NL_PAR_JOUR[j]) || [];
    if (!l.length) { dire('${T("Aucune photo non liée importée ce jour-là.")}', 'att'); return; }
    var quand = dateFr(msDeJour(j));
    szConfirmer({ danger: true, titre: '${T("Effacer les photos non liées")}',
      texte: l.length + ' ' + (l.length > 1 ? '${T("photos importées ce jour-là, liées à aucun article, seront retirées de la photothèque avec leurs images. Les photos attachées à un article sont gardées. Cette action est irréversible.")}'
                                            : '${T("photo importée ce jour-là, liée à aucun article, sera retirée de la photothèque avec ses images. Les photos attachées à un article sont gardées. Cette action est irréversible.")}'),
      details: [['${T("Date d’import")}', quand], ['${T("Photos")}', String(l.length)]],
      liste: l.slice(0, 12).map(function(x){ return x.code + (x.nom && x.nom !== x.code ? ' · ' + x.nom : ''); })
        .concat(l.length > 12 ? ['… ' + (l.length - 12) + ' ${T("de plus")}'] : []),
      oui: '${T("Effacer")} ' + l.length + ' ' + szPl(l.length, '${T("photo")}', '${T("photos")}') }).then(function(ok){
        if (!ok) return;
        if (occupeDeja('${T("Effacer les photos non liées")}')) return;
        occuper('${T("Suppression de")} ' + l.length + ' ' + szPl(l.length, '${T("photo")}', '${T("photos")}') + '…');
        suiviOuvrir(l.map(function(x){ return x.code + ' · ' + x.nom; }),
          '${T("Non liées du")} ' + quand + ' · ' + l.length + ' ' + szPl(l.length, '${T("photo")}', '${T("photos")}'));
        retirerParTranches(l.map(function(x){ return x.id; }), { etapes: true, retiree: function(id){ delete CHOIX[id]; } }, function(b){
          liberer();
          var m = bilanRetrait(b);
          suiviFin(m + '.', b.abandon ? '${T("Suppression interrompue")}' : '${T("Suppression terminée")}');
          if (!b.rates && !b.abandon) suiviAutoFermer(2500);
          dire(m + '.', b.rates ? 'att' : 'bon');
          charger();
        });
      });
  }

  function importer(fichiers){
    if (!D || !D.peutModifier) { dire(MOTIFS.droit, 'err'); return; }
    var liste = [];
    for (var i = 0; i < fichiers.length; i++) {
      if (/^image\\//.test(fichiers[i].type || '')) liste.push(fichiers[i]);
    }
    if (!liste.length) { dire('${T("Aucune image dans ce dépôt (JPG, PNG ou WebP).")}', 'att'); return; }
    if (occupeDeja('Import')) return;
    var champLot = document.getElementById('p-lot-nom');
    if (champLot) LOT_NOM = champLot.value.trim();
    /* Le nom donne a chaque fichier : << Robe ete 01 >>, << Robe ete 02 >>…
       ⚠ LE SUFFIXE EST SUR DEUX CHIFFRES ET SUIT L ORDRE DU DEPOT : c est ce qui
       fait qu un tri alphabetique rend le meme ordre que celui qu on a choisi en
       glissant les fichiers. Sans zero devant, << 10 >> passerait avant << 2 >>. */
    var nommer = function(f, i){
      if (!LOT_NOM) return f.name;
      var n = String(i + 1);
      return LOT_NOM + ' ' + (n.length < 2 ? '0' + n : n);
    };
    occuper('${T("Préparation de l’import…")}');
    /* ⚠ MEME UN GLISSER-DEPOSER EST UN LOT. Sans cela, l historique ne montrerait
       que les imports passes par l assistant, et l on ne pourrait pas defaire un
       depot fait a la main — c est-a-dire le plus courant. */
    /* ⚠ ON ATTEND LE LOT avant le premier fichier (2026-10-25, audit), comme l assistant : sinon la
       premiere photo pouvait partir avant que le lot existe, et le lot ne se defaisait plus en entier. */
    var lotPret = appeler('lot:ouvrir', [LOT_NOM || ('${T("Import du")} ' + new Date().toLocaleDateString('${LIEU()}')), 'fichiers']);
    suiviOuvrir(liste.map(function(f, i){ return nommer(f, i); }),
      (LOT_NOM ? ('${T("Import ·")} ' + LOT_NOM) : '${T("Import")}') + ' · ' + liste.length + ' ' + szPl(liste.length, '${T("photo")}', '${T("photos")}'));
    var faites = 0, doubles = 0, refuses = 0, echoues = 0;
    var abandonnees = 0;
    var suite = function(k){
      suiviCompte(k, liste.length);
      /* ⚠ ON S ARRETE ENTRE DEUX FICHIERS, jamais au milieu d un : un fichier a
         moitie envoye laisserait une entree sans image. */
      if (ANNULE && k < liste.length) {
        abandonnees = liste.length - k;
        for (var z = k; z < liste.length; z++) suiviLigne(z, 'echec', '${T("abandonnée")}');
        k = liste.length;
      }
      if (k >= liste.length) {
        appeler('lot:clore', []);
        liberer();
        var t = faites + ' ' + (faites > 1 ? '${T("importées")}' : '${T("importée")}');
        if (doubles) t += ' · ' + doubles + ' '
          + (doubles > 1 ? '${T("déjà présentes")}' : '${T("déjà présente")}');
        if (refuses) t += ' · ' + refuses + ' '
          + (refuses > 1 ? '${T("trop lourdes")}' : '${T("trop lourde")}');
        if (echoues) t += ' · ' + echoues + ' ${T("en échec")}';
        if (abandonnees) t += ' · ' + abandonnees + ' '
        + (abandonnees > 1 ? '${T("abandonnées")}' : '${T("abandonnée")}');
        suiviFin(t + '.', abandonnees ? '${T("Import interrompu")}' : '${T("Import terminé")}');
        /* ⚠ IL SE FERME TOUT SEUL QUAND TOUT EST PASSE (demande du 2026-08-09) :
           il n y a rien a y lire, et un panneau qui reste apres coup encombre.
           ⚠ MAIS IL RESTE DES QU IL Y A QUELQUE CHOSE A VOIR — un echec, une
           trop lourde, un doublon. C est precisement le cas ou l on veut savoir
           LAQUELLE, et le faire disparaitre effacerait la seule reponse. */
        if (!echoues && !refuses && !doubles && !abandonnees) suiviAutoFermer(2500);
        dire(t + '.', (echoues || refuses) ? 'att' : 'bon');
        charger();
        return;
      }
      var f = liste[k];
      if (f.size > MAX_OCTETS) {
        refuses++;
        suiviLigne(k, 'echec', '${T("trop lourde")}');
        suite(k + 1); return;
      }
      suiviLigne(k, 'cours', '${T("en cours")}');
      suiviEtapes(k, [{ nom: 'lecture', etat: 'encours' }]);
      // Chaque fichier relance le chien de garde : c est le TRAVAIL qui doit
      // avancer, pas l ensemble qui doit tenir dans une minute.
      occuper('${T("Import")} ' + (k + 1) + ' / ' + liste.length + ' · ' + f.name + '…');
      lireFichier(f).then(function(data){
        if (!data) {
          echoues++;
          suiviLigne(k, 'echec', '${T("illisible")}');
          suiviEtapes(k, [{ nom: 'lecture', ok: false }]);
          suite(k + 1); return;
        }
        suiviEtapes(k, [{ nom: 'lecture', ok: true, chiffre: poids(f.size) },
                        { nom: 'compression', etat: 'encours' }]);
        appeler('photos:importer', [nommer(f, k), data, f.size]).then(function(r){
          /* ⚠ LES ETAPES VIENNENT DU COEUR, pas d une supposition d ici : c est
             lui qui compresse et qui depose, et lui seul sait ce que ca a donne. */
          if (r && r.etapes) {
            suiviEtapes(k, [{ nom: 'lecture', ok: true, chiffre: poids(f.size) }].concat(
              r.etapes.map(function(e){
                return { nom: e.nom, ok: e.ok,
                  chiffre: (e.nom === 'compression' && e.avant)
                    ? (poids(e.avant) + ' → ' + poids(e.apres))
                    : (e.detail || '') };
              })));
          }
          if (r && r.ok && r.doublon) {
            suiviEtapes(k, [{ nom: 'lecture', ok: true, chiffre: poids(f.size) },
                            { nom: '${T("reconnue au contenu")}', ok: true, chiffre: r.code || '' }]);
            /* ⚠ RECONNUE A SON CONTENU, PAS A SON NOM — et l on donne le CODE de
               celle qui existe deja : << deja presente >> tout court n aide
               personne a la retrouver. */
            doubles++;
            suiviLigne(k, 'double', '${T("déjà là ·")} ' + (r.code || ''));
          } else if (r && r.ok) {
            faites++;
            suiviLigne(k, r.rangee ? 'faite' : 'echec', r.rangee ? '${T("importée")}' : '${T("non rangée")}');
            if (!r.rangee) { echoues++; faites--; }
          } else {
            echoues++;
            suiviLigne(k, 'echec', '${T("refusée")}');
            dire(expliquer(r), 'err');
          }
          suite(k + 1);
        });
      });
    };
    Promise.resolve(lotPret).then(function(){ suite(0); }, function(){ suite(0); });
  }

  function choisirFichiers(){
    var e = document.createElement('input');
    e.type = 'file'; e.accept = 'image/*'; e.multiple = true;
    e.onchange = function(){ if (e.files && e.files.length) importer(e.files); };
    e.click();
  }

  /* ── LES GESTES ────────────────────────────────────────────────────────── */
  function rouvrir(photo){
    /* Le panneau reste ouvert sur la MEME photo apres un geste : la refermer
       obligerait a la rechercher pour poser un fond apres l avoir isolee. */
    if (photo) DETAIL = photo;
    charger();
  }

  function isoler(){
    if (occupeDeja('${T("Opération")}')) return;
    occuper('${T("Isolation du vêtement… (quelques secondes)")}');
    appeler('photos:isoler', [DETAIL.id]).then(function(r){
      liberer();
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      /* ⚠ ON DIT PAR QUOI. Le detourage local devine l arriere-plan a partir des
         pixels de bordure : sur une photo reelle il mange le vetement ou garde
         le mur. Laisser croire que le modele a travaille, c est mettre en ligne
         une photo qu on croit traitee correctement. */
      dire(r.deja ? '${T("Cette photo était déjà isolée.")}'
        : (r.par === 'canevas'
            ? ('${T("Vêtement isolé LOCALEMENT — le modèle n’a pas répondu")}'
               + (r.repli ? ' (' + esc(r.repli) + ')' : '') + '${T(". Le résultat est moins net.")}')
            : '${T("Vêtement isolé par le modèle. Choisissez un fond.")}'),
        r.par === 'canevas' ? 'att' : 'bon');
      rouvrir(r.photo);
    });
  }


  function chercherProduits(){
    appeler('photos:produits', [PQ]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); PRODUITS = []; PRODUITS_TOTAL = 0; }
      else { PRODUITS = r.produits || []; PRODUITS_TOTAL = r.hitsTotal || 0; }
      var z = document.getElementById('p-choix');
      if (z) z.innerHTML = listeProduits();
    });
  }

  function attacher(pid){
    if (occupeDeja('${T("Opération")}')) return;
    occuper('${T("Attache et téléversement…")}');
    appeler('photos:attacher', [DETAIL.id, pid]).then(function(r){
      liberer();
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      dire('Photo ' + r.code + ' ${T("attachée à")} ' + r.produit + '.', 'bon');
      ATTACHE = false; PRODUITS = null; PQ = '';
      rouvrir(r.photo);
    });
  }

  /* ── BRANCHEMENTS ──────────────────────────────────────────────────────── */
  function brancher(){
    if (ASSIST) { assistBrancher(); return; }
    if (SCENE_OUVERT) {
      var non = document.getElementById('sc-non');
      if (non) non.onclick = sceneFermer;
      var go = document.getElementById('sc-go');
      if (go) go.onclick = function(){
        var scene = sceneLire();
        /* ⚠⚠ LE PANNEAU SE FERME AVANT LE LANCEMENT. Il restait ouvert au-dessus
           du suivi pendant toute la generation : on ne voyait plus l avancement,
           et le meme bouton semblait relancable. Un panneau de reglages qui
           survit au geste qu il declenche n est plus un reglage, c est un
           obstacle.
           ⚠ ET LA SCENE VOYAGE EN PARAMETRE, PLUS EN VARIABLE PARTAGEE. Elle
           etait remise a zero par une minuterie de cent millisecondes : sur un
           lot de vingt photos, les dix-neuf suivantes l auraient perdue en cours
           de route et seraient parties avec les reglages par defaut — sans que
           rien ne le signale, et en facturant chacune. */
        SCENE_OUVERT = false;
        SCENE_IDS = null;
        dessiner();
        lancerLot('humain', scene);
      };
      var apr = document.getElementById('sc-apercu');
      if (apr) apr.onclick = function(){
        /* ⚠ LE PANNEAU RESTE OUVERT : un apercu sert justement a juger puis
           ajuster avant de lancer. La planche s ouvre par-dessus (z-index plus
           haut), et SCENE_IDS n est pas efface. */
        apercuLot('humain', sceneLire(), (SCENE_IDS || []).slice());
      };
      // Les suggestions de precisions : un clic ajoute le texte au champ libre,
      // sans doublon, en gardant ce que l usager a deja ecrit.
      Array.prototype.forEach.call(document.querySelectorAll('[data-sugg]'), function(b){
        b.onclick = function(){
          var ex = document.getElementById('sc-extra');
          if (!ex) return;
          var t = b.getAttribute('data-sugg') || '';
          var cur = ex.value.trim();
          if (cur.toLowerCase().indexOf(t.toLowerCase()) >= 0) { ex.focus(); return; }
          ex.value = cur ? (cur.replace(/[,\\s]+$/, '') + ', ' + t) : t;
          ex.focus();
        };
      });
      return;
    }
    if (RETRAIT_OUVERT) {
      var rnon = document.getElementById('rt-non');
      if (rnon) rnon.onclick = retraitFermer;
      var rap = document.getElementById('rt-apercu');
      if (rap) rap.onclick = function(){ apercuLot('fantome', null, (RETRAIT_IDS || []).slice()); };
      var rgo = document.getElementById('rt-go');
      if (rgo) rgo.onclick = function(){
        RETRAIT_OUVERT = false; RETRAIT_IDS = null;
        dessiner();
        /* La sentinelle truthy saute la porte du panneau ; CHOIX porte toujours la
           selection, donc lancerLot repart sur les memes photos et enchaine la
           garde des frais puis le traitement. */
        lancerLot('fantome', { _ok: 1 });
      };
      return;
    }
    if (LOTS) { lotsBrancher(); return; }
    var q = document.getElementById('p-q');
    if (q) q.oninput = function(){
      Q = q.value; PAGE = 0;
      clearTimeout(window._pq);
      window._pq = setTimeout(function(){ charger(true); }, 300);
    };
    var tri = document.getElementById('p-tri');
    if (tri) tri.onchange = function(){ TRI = tri.value; PAGE = 0; charger(); };
    var att = document.getElementById('p-att');
    if (att) att.onchange = function(){ ATT = att.value; PAGE = 0; charger(); };
    var bp = document.getElementById('p-prec');
    if (bp) bp.onclick = function(){ PAGE = Math.max(0, (D.page || 0) - 1); charger(); };
    var bs = document.getElementById('p-suiv');
    if (bs) bs.onclick = function(){ PAGE = (D.page || 0) + 1; charger(); };

    var ch = document.getElementById('p-choisir');
    if (ch) ch.onclick = choisirFichiers;
    var dp = document.getElementById('p-depot');
    if (dp) dp.onclick = choisirFichiers;

    /* ── LES ACTIONS DE LIGNE ─────────────────────────────────────────────
       ⚠ CHAQUE BOUTON ARRETE LA PROPAGATION : la ligne ouvre la fiche, et sans
       ce garde, cliquer sur la corbeille ouvrirait la fiche par-dessus la
       confirmation qu on vient d armer. */
    var stop = function(ev){ ev.stopPropagation(); };

    // Renommer sur place : le champ remplace le texte, entree valide, echap renonce.
    Array.prototype.forEach.call(corps.querySelectorAll('[data-ren2]'), function(b){
      b.onclick = function(ev){ stop(ev); gesteRenommer(b.getAttribute('data-ren2')); };
    });
    var champRen = document.getElementById('p-ren');
    if (champRen) {
      champRen.onclick = stop;
      champRen.onkeydown = function(ev){
        // preventDefault : sans la marque, l Échap du bas fermait TOUTE la fenêtre (2026-10-25, audit).
        if (ev.key === 'Escape') { ev.preventDefault(); RENOMME = ''; dessiner(); return; }
        if (ev.key !== 'Enter') return;
        var n = champRen.value.trim();
        if (!n) { dire('${T("Le nom ne peut pas être vide.")}', 'err'); return; }
        var id = RENOMME;
        RENOMME = '';
        dire('${T("Renommage…")}');
        appeler('photos:renommer', [id, n]).then(function(r){
          dire(r.ok ? '${T("Photo renommée.")}' : expliquer(r), r.ok ? 'bon' : 'err');
          charger();
        });
      };
      // ⚠ PERDRE LE FOYER RENONCE, ET N ENREGISTRE PAS. Enregistrer sur un clic
      // ailleurs surprendrait : on ne sait jamais si l on a valide ou fui.
      champRen.onblur = function(){ if (RENOMME) { RENOMME = ''; dessiner(); } };
    }



    /* ⚠ LA CASE NE DOIT PAS OUVRIR LA PHOTO : la ligne entiere est cliquable,
       et sans ce garde, cocher ouvrirait le panneau de detail par-dessus. */
    Array.prototype.forEach.call(corps.querySelectorAll('[data-chx]'), function(c){
      /* (2026-11-28) Maj+clic : la plage depuis la derniere case cliquee (Ctrl+Maj : ajoutee au choix) ; Ctrl+clic et
         clic simple : la case seule bascule, comme avant — et devient le point de depart d une plage. */
      c.onclick = function(ev){
        ev.stopPropagation();
        var id = c.getAttribute('data-chx');
        if (ev.shiftKey) { ev.preventDefault(); choisirPlage(indexGlobal(id), ev.ctrlKey || ev.metaKey); return; }
        poserAncre(id);
      };
      c.onchange = function(){
        var id = c.getAttribute('data-chx');
        if (!c.checked) { delete CHOIX[id]; dessiner(); return; }
        /* ⚠ ON RETIENT LE CODE ET LE NOM AU MOMENT DE COCHER. Une photo choisie
           sur la page 1 doit pouvoir etre NOMMEE dans le suivi alors qu on est
           rendu page 4 : sans cela, le panneau afficherait des identifiants
           bruts pour tout ce qui n est plus a l ecran. */
        var l = null;
        (D.lignes || []).forEach(function(x){ if (x.id === id) l = x; });
        CHOIX[id] = l ? { code: l.code, nom: l.nom } : { code: '', nom: id };
        dessiner();
      };
    });
    var tt = document.getElementById('p-tout');
    if (tt) tt.onchange = function(){
      (D.lignes || []).forEach(function(r){
        if (tt.checked) CHOIX[r.id] = { code: r.code, nom: r.nom };
        else delete CHOIX[r.id];
      });
      dessiner();
    };
    var rien = document.getElementById('p-rien');
    if (rien) rien.onclick = function(){ CHOIX = {}; SUP_LOT_ARME = false; dessiner(); };

    /* Supprimer les photos cochees.
       ⚠ ON REND COMPTE PHOTO PAR PHOTO : sur trente photos dont deux sont
       attachees a un article, un total muet ferait croire que tout est parti.
       Le panneau de suivi nomme chaque ligne.
       (2026-11-28, « la suppression de photo prend un temps fou ») Le travail part
       PAR TRANCHES de 20 (photos:supprimerLot : un aller-retour par tranche) —
       voir retirerParTranches. */
    var supLot = document.getElementById('p-lot-sup');
    if (supLot) supLot.onclick = function(){
      var ids = Object.keys(CHOIX);
      if (!ids.length) return;
      if (!SUP_LOT_ARME) {
        var tSup = szPl(ids.length, '${T("Supprimer la photo")}', '${T("Supprimer les photos")}');
        szConfirmer({ danger: true, titre: tSup,
          texte: szPl(ids.length, '${T("La photo cochée sera retirée de la photothèque.")}', '${T("Les photos cochées seront retirées de la photothèque.")}') + ' '
            + '${T("Les articles liés conservent leur image. Cette action est irréversible.")}',
          details: [['${T("Photos")}', String(ids.length)]],
          oui: tSup }).then(function(ok){ if (ok) { SUP_LOT_ARME = true; supLot.click(); } });
        return;
      }
      SUP_LOT_ARME = false;
      if (occupeDeja('Suppression')) return;
      var titres = ids.map(function(i){
        var c = CHOIX[i];
        return (c && c.code) ? (c.code + ' · ' + c.nom) : ((c && c.nom) || i);
      });
      occuper('${T("Suppression de")} ' + ids.length + ' ' + szPl(ids.length, '${T("photo")}', '${T("photos")}') + '…');
      suiviOuvrir(titres, '${T("Suppression ·")} ' + ids.length + ' ' + szPl(ids.length, '${T("photo")}', '${T("photos")}'));
      retirerParTranches(ids, { retiree: function(id){ delete CHOIX[id]; } }, function(b){
        liberer();
        var t = bilanRetrait(b);
        suiviFin(t + '.', b.abandon ? '${T("Suppression interrompue")}' : '${T("Suppression terminée")}');
        if (!b.rates && !b.abandon) suiviAutoFermer(2500);
        dire(t + '.', b.rates ? 'att' : 'bon');
        charger();
      });
    };
    Array.prototype.forEach.call(corps.querySelectorAll('[data-lot]'), function(b){
      b.onclick = function(){ lancerLot(b.getAttribute('data-lot')); };
    });
    Array.prototype.forEach.call(corps.querySelectorAll('[data-apercu]'), function(b){
      b.onclick = function(){ apercuLot(b.getAttribute('data-apercu'), null); };
    });

    var fx = document.getElementById('p-fermer-insp');
    if (fx) fx.onclick = fermerDetail;
    var ipr = document.getElementById('p-insp-prec'), isv = document.getElementById('p-insp-suiv');
    var inspAller = function(d){
      if (!DETAIL) return; var L = D.lignes || [], k = -1;
      L.forEach(function(x, j){ if (x.id === DETAIL.id) k = j; });
      var n = L[k + d]; if (!n) return;
      DETAIL = n; SUPPR_ARME = ''; SUPPR_ARME_INSP = false; ATTACHE = false; dessiner();
    };
    if (ipr) ipr.onclick = function(){ inspAller(-1); };
    if (isv) isv.onclick = function(){ inspAller(1); };
    var bag = document.getElementById('p-agrandir');
    if (bag) bag.onclick = function(){ if (DETAIL) visioOuvrir(DETAIL.id); };
    var bdt = document.getElementById('p-detacher');
    if (bdt) bdt.onclick = function(){ APERCU_DETACHE = true; apercuDetacher(true); };

    var nomOk = document.getElementById('p-nom-ok');
    if (nomOk) nomOk.onclick = function(){
      var c = document.getElementById('p-nom');
      if (!c || !c.value.trim()) { dire('${T("Le nom ne peut pas être vide.")}', 'err'); return; }
      dire('${T("Renommage…")}');
      appeler('photos:renommer', [DETAIL.id, c.value.trim()]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        dire('${T("Photo renommée.")}', 'bon');
        rouvrir(r.photo);
      });
    };

    document.querySelectorAll('[data-vue]').forEach(function(b){
      b.onclick = function(){
        VUE = b.getAttribute('data-vue'); retenir(); dessiner();
      };
    });
    var bs = document.getElementById('p-suivi');
    if (bs) bs.onclick = suiviRouvrir;
    var bl = document.getElementById('p-lots');
    if (bl) bl.onclick = lotsOuvrir;

    var asst = document.getElementById('p-assistant');
    if (asst) asst.onclick = assistOuvrir;


    var stud = document.getElementById('p-studio');
    if (stud) stud.onclick = function(){
      appeler('studio:ouvrir', []).then(function(r){
        if (!r || !r.ok) dire((r && r.motif === 'version_coquille')
          ? '${T("Mise à jour de l’application requise.")}'
          : '${T("Ouverture du Studio impossible.")}', 'err');
      });
    };

    var usb = document.getElementById('p-usb');
    if (usb) usb.onclick = function(){
      if (occupeDeja('${T("Détection de clé USB")}')) return;
      occuper('${T("Recherche de clés USB…")}');
      appeler('photos:usb', []).then(function(r){
        liberer();
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        if (!r.trouvees) { dire('${T("Aucune photo trouvée sur une clé USB.")}', 'att'); return; }
        var t = r.importees + ' '
          + (r.importees > 1 ? '${T("photos importées")}' : '${T("photo importée")}')
          + ' ${T("depuis la clé")} ' + (r.lecteur || 'USB');
        if (r.doublons) t += ' · ' + r.doublons + ' '
          + (r.doublons > 1 ? '${T("déjà présentes")}' : '${T("déjà présente")}');
        if (r.echecs) t += ' · ' + r.echecs + ' ${T("en échec")}';
        dire(t + '.', r.importees ? 'bon' : 'att');
        charger();
      });
    };

    var enl = document.getElementById('p-effacer-nl');
    if (enl) enl.onclick = effacerNonLiees;
    var ctl = document.getElementById('p-controler');
    if (ctl) ctl.onclick = controlerPhotos;

    var vd = document.getElementById('p-vider');
    if (vd) vd.onclick = function(){
      /* ⚠ LA CONFIRMATION EST UNE BOITE A PART (2026-10-15), et elle dit COMBIEN disparaissent. */
      if (!VIDER_ARME) {
        szConfirmer({ danger: true, titre: '${T("Vider la photothèque")}',
          texte: '${T("Toutes les photos de la photothèque seront retirées, ainsi que leurs images dans le stockage. Les articles auxquels une photo est attachée conservent leur image. Cette action est irréversible.")}',
          details: [['${T("Photos")}', String(D.total || 0)]],
          oui: '${T("Vider la photothèque")}' }).then(function(ok){ if (ok) { VIDER_ARME = true; vd.click(); } });
        return;
      }
      VIDER_ARME = false;
      if (occupeDeja('${T("Vidage de la photothèque")}')) return;
      /* ⚠⚠ LE VIDAGE MENE SA SUITE, LIGNE PAR LIGNE. Il n affichait qu un
         << Retrait des entrees... >> qui restait des minutes sans rien dire :
         ni combien, ni lesquelles, ni ou l on en etait — et rien pour arreter.
         Sur une phototheque de deux cents photos, c est un ecran mort.
         ⚠ Et chaque retrait efface AUSSI les images dans le stockage : la fiche
         seule partait, les objets restaient. << C est efface >> ne doit pas
         vouloir dire << ce le sera peut-etre demain >>. */
      occuper('${T("Lecture de ce qu’il y a à retirer…")}');
      appeler('photos:toutes', []).then(function(t){
        if (!t.ok) { liberer(); dire(expliquer(t), 'err'); return; }
        var l = t.photos || [];
        if (!l.length) { liberer(); dire('${T("La photothèque est déjà vide.")}', 'att'); return; }
        var titres = l.map(function(x){ return x.code + ' · ' + x.nom; });
        suiviOuvrir(titres, '${T("Vidage ·")} ' + l.length + ' ' + szPl(l.length, '${T("photo")}', '${T("photos")}'));
        // (2026-11-28) par tranches de 20, comme la suppression cochée (retirerParTranches)
        retirerParTranches(l.map(function(x){ return x.id; }), { etapes: true }, function(b){
          liberer();
          var m = bilanRetrait(b);
          suiviFin(m + '.', b.abandon ? '${T("Vidage interrompu")}' : '${T("Vidage terminé")}');
          if (!b.rates && !b.abandon) suiviAutoFermer(2500);
          dire(m + '${T(". Les fiches produits gardent leurs images.")}', b.rates ? 'att' : 'bon');
          CHOIX = {};
          charger();
        });
      });
      return;
      // (2026-10-25, audit) L ancien vidage en bloc (photos:vider), inatteignable après ce return, est retiré.
    };

    if (!DETAIL) return;

    var f = document.getElementById('p-fermer');
    if (f) f.onclick = fermerDetail;
    rangerUneFois();
    var iso = document.getElementById('p-isoler');
    if (iso) iso.onclick = isoler;
    var vst = document.getElementById('p-vers-studio');
    if (vst) vst.onclick = function(){ ouvrirStudio(DETAIL ? [DETAIL.id] : []); };
    Array.prototype.forEach.call(corps.querySelectorAll('[data-g-studio]'), function(b){ b.onclick = function(){ ouvrirStudio(Object.keys(CHOIX)); }; });

    var at = document.getElementById('p-attacher');
    if (at) at.onclick = function(){
      ATTACHE = !ATTACHE;
      if (ATTACHE) { PRODUITS = null; dessiner(); chercherProduits(); }
      else { PRODUITS = null; PQ = ''; dessiner(); }
    };
    var pq = document.getElementById('p-pq');
    if (pq) pq.oninput = function(){
      PQ = pq.value;
      clearTimeout(window._ppq);
      window._ppq = setTimeout(chercherProduits, 300);
    };


    var en = document.getElementById('p-enreg');
    if (en) en.onclick = function(){
      dire('${T("Enregistrement…")}');
      appeler('photos:enregistrer', [DETAIL.id]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        dire('${T("Enregistré dans le dossier des exports (")}' + r.fichier + ').', 'bon');
      });
    };

    var su = document.getElementById('p-suppr');
    if (su) su.onclick = function(){
      if (!SUPPR_ARME_INSP) {
        szConfirmer({ danger: true, titre: '${T("Retirer de la médiathèque")}',
          texte: '${T("La photo")}' + ' « ' + ((DETAIL.code ? DETAIL.code + ' · ' : '') + (DETAIL.nom || '')) + ' » ' + '${T("sera retirée de la médiathèque.")}',
          oui: '${T("Retirer la photo")}' }).then(function(ok){ if (ok) { SUPPR_ARME_INSP = true; su.click(); } });
        return;
      }
      SUPPR_ARME_INSP = false;
      dire('${T("Retrait…")}');
      var finInsp = function(r){
        dire(r.code + ' ${T("retirée de la médiathèque")}'
          + (r.lie ? ' ${T("— la fiche de l’article garde son image.")}' : '.'), 'bon');
        DETAIL = null; ATTACHE = false; PRODUITS = null;
        charger();
      };
      var idInsp = DETAIL.id;
      appeler('photos:supprimer', [idInsp]).then(function(r){
        if (r && (r.motif === 'photo_attachee' || r.motif === 'generation_en_cours')) { dire(''); supprimerAttachee(idInsp, r, finInsp); return; }
        if (!r.ok) { dire(expliquer(r), 'err'); return; }
        finInsp(r);
      });
    };
  }

  /* L APERÇU DÉTACHÉ (2026-11-22) : une fenêtre à part (fenetre:photoApercu) qui montre en grand la photo de
     l inspecteur et la SUIT tant qu elle est ouverte. Fermée par la personne, le principal répond « false » au
     prochain envoi : on cesse d envoyer. Une coquille sans le verbe ouvre la visionneuse à la place. */
  var APERCU_DETACHE = false, APERCU_DERNIER = '';
  function apercuDetacher(ouvrir){
    if (!DETAIL || !DETAIL.apercu) return;
    if (!P || typeof P.photoApercu !== 'function') { if (ouvrir) visioOuvrir(DETAIL.id); APERCU_DETACHE = false; return; }
    var cle = DETAIL.id + '|' + DETAIL.apercu + '|' + DETAIL.nom;
    if (!ouvrir && cle === APERCU_DERNIER) return;
    APERCU_DERNIER = cle;
    P.photoApercu({ url: DETAIL.apercu, nom: DETAIL.nom || '', code: DETAIL.code || '' }, !!ouvrir).then(function(ok){
      if (!ok && !ouvrir) { APERCU_DETACHE = false; APERCU_DERNIER = ''; }
    });
  }
  function fermerDetail(){
    DETAIL = null; ATTACHE = false; PRODUITS = null; PQ = '';
    SUPPR_ARME = ''; SUPPR_ARME_INSP = false;
    dessiner();
  }

  /* ══ LES GESTES D'UNE PHOTO — appelés par le menu du clic droit ═══════════ */
  function lignePar(id){ var l = null; (D.lignes || []).forEach(function(y){ if (y.id === id) l = y; }); return l; }
  function choisirSeule(id){ var l = lignePar(id); CHOIX = {}; CHOIX[id] = l ? { code: l.code, nom: l.nom } : { code: '', nom: id }; }
  function gesteRenommer(id){
    RENOMME = id; SUPPR_ARME = '';
    dessiner();
    var c = document.getElementById('p-ren');
    if (c) { c.focus(); c.select(); }
  }
  function gesteTraiter(id, quoi){ choisirSeule(id); lancerLot(quoi); }
  function gestePivoter(id){ choisirSeule(id); lancerPivot([id]); }
  function gesteOuvrir(id){ var t = lignePar(id); if (t) ouvrirInspecteur(t); }
  /* (2026-11-27, phase 2) L INSPECTEUR s ouvre dans une VRAIE FENETRE (szBoite). On lui passe la photo et
     la page de la liste (recherche, tri, taille, page, filtre) : la fenetre fille relit la meme page, et
     precedente / suivante y marchent. La liste se recharge a sa fermeture (renommee, attachee, retiree). */
  var INSP_ATTENDU = null, _inspT = null;
  function ouvrirInspecteur(r){
    if (!r) return;
    szBoite('inspecteur', { id: r.id, q: Q, tri: TRI, taille: TAILLE, page: PAGE, attache: ATT, ligne: r },
      function(){ ouvrirInspIci(r); }).then(function(x){ if (x) charger(); });
  }
  function ouvrirInspIci(r){
    DETAIL = r; SUPPR_ARME = ''; SUPPR_ARME_INSP = false; ATTACHE = false; dessiner();
  }
  /* ⚠ LA SUPPRESSION DEMANDE DANS UNE BOITE A PART (2026-10-15) : szConfirmer ;
     confirmee, on arme puis on rappelle le geste, qui agit comme avant. */
  /* ⚠ UNE PHOTO ATTACHÉE (2026-10-18, sa capture : « risque de les supprimer par erreur ») : le site refuse sans
     confirmation et dit QUELLES fiches l'emploient ; on repose la question en les nommant, puis on confirme. Pendant une
     génération 3D sur une de ces fiches, c'est non (ce sont ses photos sources). */
  function supprimerAttachee(id, r, fini){
    if (r && r.motif === 'generation_en_cours') {
      dire('${T("Cette photo sert à un aperçu 3D en cours de génération pour")} ' + (r.produits || []).join(', ') + ' — ${T("réessayez à la fin.")}', 'err');
      return;
    }
    // (2026-12-28, sa règle) une photo liée à une fiche ne se supprime pas
    dire('${T("Suppression impossible : photo liée à")} ' + esc((r && r.produits || []).join(', ')) + '.', 'err');
  }
  function gesteSupprimer(id){
    if (SUPPR_ARME !== id) {
      var lS = lignePar(id);
      szConfirmer({ danger: true, titre: '${T("Supprimer la photo")}',
        texte: '${T("La photo")}' + ' « ' + (lS ? ((lS.code ? lS.code + ' · ' : '') + (lS.nom || '')) : id) + ' » ' + '${T("sera retirée de la photothèque.")}',
        oui: '${T("Supprimer la photo")}' }).then(function(ok){ if (ok) { SUPPR_ARME = id; gesteSupprimer(id); } });
      return;
    }
    SUPPR_ARME = '';
    dire('${T("Suppression…")}');
    var finUne = function(){ delete CHOIX[id]; dire('${T("Photo retirée de la photothèque.")}', 'bon'); charger(); };
    appeler('photos:supprimer', [id]).then(function(r){
      if (r && (r.motif === 'photo_attachee' || r.motif === 'generation_en_cours')) { dire(''); supprimerAttachee(id, r, finUne); return; }
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      finUne();
    });
  }

  /* LES PHOTOS PARTENT AU STUDIO (2026-10-17, sa demande : « quand on choisit cette option avec une ou plusieurs
     photos, elles doivent être automatiquement sélectionnées dans le studio virtuel, et nous amener à l étape 2 »).
     Le même chemin que l explorateur : le PANIER (panier:poser), que le Studio relit tout seul ; puis on l ouvre. */
  function ouvrirStudio(ids){
    fermerMenuPhoto();
    ids = (ids || []).filter(Boolean);
    var ouvrir = function(){
      appeler('studio:ouvrir', []).then(function(r){
        if (!r || !r.ok) dire(r && r.motif === 'version_coquille' ? '${T("Mise à jour de l’application requise.")}' : '${T("Ouverture du Studio impossible.")}', 'err');
      });
    };
    if (!ids.length) { ouvrir(); return; }
    appeler('panier:poser', [ids]).then(function(r){
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      dire(ids.length + ' ' + (ids.length > 1 ? '${T("photos envoyées")}' : '${T("photo envoyée")}') + '${T(" au studio virtuel : choisissez « Vêtement sans mannequin » ou « Mannequin virtuel ».")}', 'bon');
      ouvrir();
    });
  }
  function fermerMenuPhoto(){ var m = document.getElementById('p-ctx'); if (m && m.parentNode) m.parentNode.removeChild(m); }
  function menuPhoto(ev, id){
    fermerMenuPhoto();
    var l = lignePar(id); if (!l) return;
    var ro = !D.peutModifier;
    var arme = (SUPPR_ARME === id);
    var h = '<div class="tt">' + esc(l.nom || l.code || '') + '</div>';
    if (!ro) {
      /* ⚠ PLUS DE RETOUCHE ICI (2026-10-17, sa demande : « retire les options de modification dans Photo : les
         opérations des photos doivent se faire uniquement dans le studio virtuel »). La photothèque range, nomme,
         attache et supprime ; le Studio retouche. */
      h += '<button data-g="ren">${T("Renommer")}</button>'
        + '<div class="trait"></div>'
        + '<button data-g="studio">${T("Envoyer au studio virtuel")}</button>'
        + '<div class="trait"></div>';
    }
    h += '<button data-g="ouvre">${T("Voir l’aperçu")}</button>';
    if (!ro) h += '<div class="trait"></div><button class="dgr" data-g="sup">'
      + '${T("Supprimer…")}' + '</button>';
    var m = document.createElement('div');
    m.className = 'ctx'; m.id = 'p-ctx'; m.setAttribute('role', 'menu'); m.innerHTML = h;
    document.body.appendChild(m);
    // Replié dans la fenêtre APRÈS l'avoir posé : sa hauteur dépend des droits.
    var rc = m.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(ev.clientX, window.innerWidth - rc.width - 8)) + 'px';
    m.style.top  = Math.max(8, Math.min(ev.clientY, window.innerHeight - rc.height - 8)) + 'px';
    Array.prototype.forEach.call(m.querySelectorAll('button'), function(b){
      b.onclick = function(e){
        e.stopPropagation();
        var g = b.getAttribute('data-g');
        fermerMenuPhoto();
        if (g === 'ren') gesteRenommer(id);
        else if (g === 'studio') ouvrirStudio([id]);
        else if (g === 'ouvre') gesteOuvrir(id);
        else if (g === 'sup') gesteSupprimer(id);
      };
    });
    var b0 = m.querySelector('button'); if (b0) b0.focus();
  }
  /* Trois façons de le refermer : un menu resté ouvert finit par recevoir un
     clic qu'on ne lui destinait pas — et une de ses entrées supprime. */
  document.addEventListener('mousedown', function(e){ var m = document.getElementById('p-ctx'); if (m && !m.contains(e.target)) fermerMenuPhoto(); });
  // Échap ferme le menu ET le marque pris : sinon il fermait aussi la fenêtre (2026-10-25, audit).
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && document.getElementById('p-ctx')) { e.preventDefault(); fermerMenuPhoto(); } });
  window.addEventListener('blur', fermerMenuPhoto);
  window.addEventListener('resize', fermerMenuPhoto);
  corps.addEventListener('scroll', fermerMenuPhoto, true);
  corps.oncontextmenu = function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('input') || t.closest('textarea')) return;   // le menu du champ reste celui du champ
    var tr = t.closest('tr[data-id]') || t.closest('.vcarte[data-id]');
    if (!tr) return;
    ev.preventDefault();
    menuPhoto(ev, tr.getAttribute('data-id'));
  };

  /* ══ LA VISIONNEUSE (2026-10-14, sa demande) ══════════════════════════════
     « un double-clic devrait m ouvrir la photo en resolution plus grande, sans
     les options, et je devrais aussi avoir la possibilite, avec le clavier ou
     la souris, de defiler les photos dans ce mode ».
     • LA PHOTO PLEINE TAILLE : « apercu » EST deja l image rangee entiere (une
       seule image par photo depuis photos:ranger) — la grille la reduit, ici on
       la montre au plus grand que le cadre permet.
     • L ORDRE EST CELUI DE LA LISTE FILTREE ET TRIEE, TOUTES PAGES CONFONDUES :
       on part de la page visible (tout de suite), puis on relit le filtre entier
       par paquets de 500 (le plafond de photos:donnees). Si la relecture echoue,
       on reste sur la page visible.
     • Fleches gauche/droite, haut/bas, Page prec./suiv., molette, fleches a
       l ecran ; Debut/Fin ; Echap ou la croix ferment.
     • Elle vit HORS de « corps » : un redessin de la grille ne la detruit pas. */
  var VISIO = null;   // { liste, i, el, molette, jeton }
  function visioOuvrir(id){
    if (!D) return;
    fermerMenuPhoto();
    var page = (D.lignes || []).slice();
    var i = 0;
    page.forEach(function(x, k){ if (x.id === id) i = k; });
    if (!page.length) return;
    visioFermer();
    var el = document.createElement('div');
    el.className = 'visio'; el.id = 'p-visio';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '${T("Aperçu")}');
    el.innerHTML = '<div class="vbandeau"><span class="vnom2" id="pv-nom"></span>'
      + '<span class="vcompte" id="pv-compte"></span>'
      + '<button type="button" class="vferme" id="pv-x" title="${T("Fermer")}" aria-label="${T("Fermer")}">✕</button></div>'
      + '<div class="vcadre" id="pv-cadre"></div>'
      + '<button type="button" class="vfl g" id="pv-prec" title="${T("Photo précédente")}" aria-label="${T("Photo précédente")}">‹</button>'
      + '<button type="button" class="vfl d" id="pv-suiv" title="${T("Photo suivante")}" aria-label="${T("Photo suivante")}">›</button>';
    document.body.appendChild(el);
    var jeton = {};
    VISIO = { liste: page, i: i, el: el, molette: 0, jeton: jeton,
              decalage: (D.page || 0) * (D.taille || TAILLE), total: D.trouvees || page.length };
    document.getElementById('pv-x').onclick = visioFermer;
    document.getElementById('pv-prec').onclick = function(){ visioAller(VISIO.i - 1); };
    document.getElementById('pv-suiv').onclick = function(){ visioAller(VISIO.i + 1); };
    el.addEventListener('wheel', function(ev){
      ev.preventDefault();
      if (!VISIO) return;
      // Un cran de molette = une photo ; le pave tactile, plus bavard, est freine.
      var mnt = Date.now();
      if (mnt - VISIO.molette < 160) return;
      var d = Math.abs(ev.deltaY) >= Math.abs(ev.deltaX) ? ev.deltaY : ev.deltaX;
      if (!d) return;
      VISIO.molette = mnt;
      visioAller(VISIO.i + (d > 0 ? 1 : -1));
    }, { passive: false });
    visioDessiner();
    el.tabIndex = -1; el.focus();
    visioToutLire(jeton);
  }
  /* Relit le filtre entier (meme recherche, meme tri), page apres page de 500. */
  function visioToutLire(jeton){
    if ((D.pages || 1) <= 1) return;
    // Le filtre « Attachées / Libres » (ATT) voyage aussi : sans lui, la visionneuse
    // passait à TOUTE la photothèque une seconde après l ouverture (2026-10-25, audit).
    var q = Q, tri = TRI, att = ATT, tout = [], p = 0;
    var suite = function(){
      appeler('photos:donnees', [{ q: q, tri: tri, taille: 500, page: p, attache: att }]).then(function(r){
        if (!VISIO || VISIO.jeton !== jeton) return;
        if (!r || !r.ok) return;   // on garde la page visible
        tout = tout.concat(r.lignes || []);
        p += 1;
        if (p < (r.pages || 1) && p < 40) { suite(); return; }
        var cour = VISIO.liste[VISIO.i];
        var j = -1;
        tout.forEach(function(x, k){ if (cour && x.id === cour.id) j = k; });
        if (j < 0) return;
        VISIO.liste = tout; VISIO.i = j; VISIO.decalage = 0; VISIO.total = tout.length;
        visioDessiner();
      }).catch(function(){});
    };
    suite();
  }
  function visioAller(i){
    if (!VISIO) return;
    i = Math.max(0, Math.min(VISIO.liste.length - 1, i));
    if (i === VISIO.i) return;
    VISIO.i = i;
    visioDessiner();
  }
  function visioDessiner(){
    if (!VISIO) return;
    var l = VISIO.liste, i = VISIO.i, r = l[i];
    if (!r) return;
    var cadre = document.getElementById('pv-cadre');
    if (cadre) cadre.innerHTML = r.apercu
      ? '<img src="' + esc(r.apercu) + '" alt="' + esc(r.nom || r.code) + '" draggable="false">'
      : '<div class="vrien">${T("Cette photo n’a pas atteint le stockage.")}</div>';
    var n = document.getElementById('pv-nom');
    if (n) n.innerHTML = '<b>' + esc(r.code) + '</b>' + esc(r.nom && r.nom !== r.code ? r.nom : '');
    var c = document.getElementById('pv-compte');
    // Tant que la page visible seule est connue, le rang se compte dans le filtre entier.
    if (c) c.textContent = (VISIO.decalage + i + 1) + ' / ' + Math.max(VISIO.total, l.length);
    var bp = document.getElementById('pv-prec'), bs = document.getElementById('pv-suiv');
    if (bp) bp.disabled = (i <= 0);
    if (bs) bs.disabled = (i >= l.length - 1);
    // Le prechargement : les voisines sont deja en memoire quand on y passe.
    [i + 1, i - 1, i + 2].forEach(function(k){
      var v = l[k];
      if (v && v.apercu) { var im = new Image(); im.src = v.apercu; }
    });
  }
  function visioFermer(){
    if (!VISIO) return;
    if (VISIO.el && VISIO.el.parentNode) VISIO.el.parentNode.removeChild(VISIO.el);
    VISIO = null;
  }
  /* ⚠ A LA CAPTURE, SUR WINDOW : c est le premier a entendre la touche. Il la
     MARQUE (preventDefault) sans l arreter — le veilleur d activite du socle
     doit encore l entendre. Le gestionnaire d Echap du bas lit la marque : sans
     elle, Echap fermerait aussi l inspecteur — ou la FENETRE entiere. */
  window.addEventListener('keydown', function(ev){
    if (!VISIO) return;
    var k = ev.key, pris = true;
    if (k === 'Escape') visioFermer();
    else if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown') visioAller(VISIO.i + 1);
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp') visioAller(VISIO.i - 1);
    else if (k === 'Home') visioAller(0);
    else if (k === 'End') visioAller(VISIO.liste.length - 1);
    else pris = false;
    if (pris) ev.preventDefault();
  }, true);

  /* ⚠ UN CLIC SUR UNE COMMANDE EST TRAITE PAR SA COMMANDE, jamais par ce
     gestionnaire general : sans cette garde, le clic qui vient d ARMER un bouton
     remonte jusqu ici et le desarme dans la meme foulee (le piege de 1.72.0). */
  corps.onclick = function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;
    var pp = t.closest('[data-pid]');
    if (pp) { attacher(pp.getAttribute('data-pid')); return; }
    if (t.closest('.boite')) {
      // Le double-clic sur l apercu de l inspecteur ouvre aussi la visionneuse.
      if (ev.detail >= 2 && DETAIL && t.closest('.apercu')) visioOuvrir(DETAIL.id);
      return;
    }
    /* ⚠ ON NE FERME PLUS EN CLIQUANT A COTE. Le panneau ne recouvre plus rien :
       cliquer ailleurs, c est vouloir travailler ailleurs — souvent sur une
       AUTRE photo, qui prend simplement la place dans l inspecteur. Fermer se
       fait par le bouton, qui est toujours la. */
    if (t.closest('button') || t.closest('input') || t.closest('select')) return;
    var tr = t.closest('tr[data-id]') || t.closest('.vcarte[data-id]');
    if (tr) {
      var id = tr.getAttribute('data-id');
      /* ⚠ LE DOUBLE-CLIC SE LIT SUR LE SECOND CLIC (ev.detail === 2), PAS PAR
         « dblclick » : le premier clic redessine la grille (l inspecteur
         s ouvre), et l element qui recevrait « dblclick » n existe plus. Le
         second clic, lui, ne refait PAS le simple clic : il n y a donc qu un
         seul dessin, et la visionneuse s ouvre par-dessus. */
      clearTimeout(_inspT);
      /* (2026-11-28) LES MODIFICATEURS CHOISISSENT, ILS N OUVRENT PAS : Maj+clic = la plage depuis la derniere ligne
         cliquee (Ctrl+Maj : ajoutee), Ctrl+clic = cette ligne bascule sans toucher aux autres. */
      if (ev.shiftKey) { choisirPlage(indexGlobal(id), ev.ctrlKey || ev.metaKey); return; }
      if (ev.ctrlKey || ev.metaKey) { basculerChoix(id); poserAncre(id); dessiner(); return; }
      poserAncre(id);
      if (ev.detail >= 2) { visioOuvrir(id); return; }
      var r = (D.lignes || []).filter(function(x){ return x.id === id; })[0];
      /* (2026-11-27) L inspecteur est une fenetre modale : ouverte au PREMIER clic, elle prendrait le
         second, et le double-clic n ouvrirait plus la visionneuse. On attend donc l instant d un
         double-clic avant de l ouvrir (seulement quand la vraie fenetre est disponible). */
      if (r) {
        if (window.szPont && typeof window.szPont.boite === 'function' && !window.__szBoite) {
          _inspT = setTimeout(function(){ ouvrirInspecteur(r); }, 280);
        } else ouvrirInspecteur(r);
      }
    }
  };

  /* ── GLISSER-DEPOSER ───────────────────────────────────────────────────────
     ⚠ SUR LE DOCUMENT ENTIER, ET preventDefault DANS LES DEUX. Sans cela, un
     fichier lache sur la fenetre fait NAVIGUER la page vers ce fichier : la
     fenetre native disparait, remplacee par l image. */
  document.addEventListener('dragover', function(ev){
    ev.preventDefault();
    var z = document.getElementById('p-depot');
    if (z) z.classList.add('survol');
  });
  document.addEventListener('dragleave', function(ev){
    if (ev.relatedTarget) return;
    var z = document.getElementById('p-depot');
    if (z) z.classList.remove('survol');
  });
  document.addEventListener('drop', function(ev){
    ev.preventDefault();
    var z = document.getElementById('p-depot');
    if (z) z.classList.remove('survol');
    if (ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files.length) {
      importer(ev.dataTransfer.files);
    }
  });

  /* ── CHARGEMENT ────────────────────────────────────────────────────────── */
  var enCours = false, RELANCE = false;
  /* ⚠ UNE SEULE FOIS PAR SÉANCE. Replier les anciennes photos sur le modèle à
     une image efface des objets dans R2 : c'est un geste d'entretien, pas un
     geste d'affichage, et le refaire à chaque rafraîchissement de la table
     serait aussi inutile que bruyant. */
  var RANGE = false;
  function rangerUneFois(){
    if (RANGE) return;
    RANGE = true;
    appeler('photos:ranger', []).then(function(r){
      if (r && r.ok && r.repliees) {
        dire(r.repliees + ' ' + szPl(r.repliees, '${T("photo rangée : une seule image conservée par photo.")}', '${T("photos rangées : une seule image conservée par photo.")}'), 'bon');
        charger();
      }
    }).catch(function(){});
  }

  function charger(garderSaisie){
    if (enCours) { RELANCE = true; return; }
    enCours = true;
    appeler('photos:donnees', [{ q: Q, tri: TRI, taille: TAILLE, page: PAGE, attache: ATT }]).then(function(r){
      enCours = false;
      rattraperUneFois();
      if (!CAB_VU) { CAB_VU = true; appeler('cabine:rafraichir'); }   // les photos de cabine a ranger ici, en arriere-plan
      if (RELANCE) { RELANCE = false; charger(garderSaisie); return; }
      if (!r || !r.ok) { vide('${T("Photothèque indisponible")}', expliquer(r)); return; }
      D = r;
      /* ⚠⚠ LE CHOIX SURVIT AU CHANGEMENT DE PAGE, ET C EST TOUT L INTERET.
         La version precedente le taillait sur les lignes de la PAGE COURANTE :
         cocher trente photos, tourner la page, et les trente
         disparaissaient du choix. Une selection qui ne franchit pas une page ne
         sert a rien des qu il y a plus d une page, donc precisement quand elle
         servirait.
         ⚠ ON NE VIDE QUE QUAND IL N Y A PLUS RIEN DU TOUT : c est le seul cas ou
         l on est SUR que les photos cochees n existent plus. Ailleurs, elles sont
         peut-etre simplement sur une autre page. (La barre annoncait
         << 1 photo choisie >> devant une phototheque vide — c etait cela, le
         defaut, et pas la persistance elle-meme.) */
      if (!r.total) CHOIX = {};
      /* La photo ouverte est RELUE dans la nouvelle liste : sans cela, le
         panneau afficherait encore l etat d avant le geste. */
      if (DETAIL) {
        var maj = (D.lignes || []).filter(function(x){ return x.id === DETAIL.id; })[0];
        if (maj) DETAIL = maj;
      }
      /* En fenetre fille : la page de la mere est relue, on y ouvre la photo demandee. */
      if (INSP_ATTENDU) {
        DETAIL = lignePar(INSP_ATTENDU.id) || INSP_ATTENDU.ligne || null;
        INSP_ATTENDU = null;
      }
      var s = document.getElementById('sous');
      if (s) s.textContent = D.total + ' ' + (D.total > 1 ? '${T("photos")}' : '${T("photo")}')
      + ' · ' + poids(D.poidsTotal);
      if (garderSaisie) redessinerSansPerdreLaSaisie();
      else dessiner();
      // En fenetre fille (szBoite) : on rouvre l inspecteur de la photo demandee, seul a l ecran.
      szBoiteSiDemandee({
        // (2026-11-28) la date des photos non liées a effacer : la boite seule, le choix rendu a la mere
        effacerNonLiees: function(a){ choixJourIci(a, null); },
        inspecteur: function(a){
          if (!a || !a.id) return;
          var t = lignePar(a.id);
          if (t) { ouvrirInspIci(t); return; }
          if (a.q !== undefined) { Q = a.q || ''; TRI = a.tri || TRI; TAILLE = a.taille || TAILLE; PAGE = a.page || 0; ATT = a.attache || ATT; }
          INSP_ATTENDU = a;
          charger();
        }
      });
    });
  }

  /* ⚠ NE JAMAIS REDESSINER LE CHAMP SOUS LES DOIGTS. */
  function redessinerSansPerdreLaSaisie(){
    var q = document.getElementById('p-q');
    var debut = q ? q.selectionStart : null;
    var fin = q ? q.selectionEnd : null;
    dessiner();
    var q2 = document.getElementById('p-q');
    if (q2) {
      q2.focus({ preventScroll: true });
      try { if (debut != null) q2.setSelectionRange(debut, fin); } catch (e) {}
    }
  }

  /* ⚠ ACTUALISATION POUSSEE — jamais pendant un import, pendant une saisie ni
     sous un panneau ouvert : on redessinerait sous les doigts. */
  window.szActualiser = function(){
    if (OCCUPE || DETAIL) return;
    var q = document.getElementById('p-q');
    if (q && document.activeElement === q && q.value) return;
    charger();
  };
  window.szRevenir = function(){ if (!OCCUPE && !DETAIL) charger(); };

  /* ── MODE ANCRE ── Le meme bouton que les autres ecrans. */
  window.szModeAncre = function(actif){
    var t = document.querySelector('.tete');
    if (!t) return;
    var b = document.getElementById('sz-detacher');
    if (!b) {
      b = document.createElement('button');
      b.id = 'sz-detacher';
      b.type = 'button';
      b.setAttribute('style', 'font:inherit;font-size:.74rem;padding:.14rem .5rem;margin-left:.6rem;'
        + 'border:1px solid var(--v16);border-radius:7px;background:var(--v05);'
        + 'color:var(--tx);cursor:pointer;flex:0 0 auto');
      t.appendChild(b);
    }
    if (actif) {
      b.textContent = '${T("⧉ Détacher")}';
      b.title = '${T("Ouvrir cet écran dans sa propre fenêtre")}';
      b.onclick = function(){ if (P && P.detacher) P.detacher(); };
    } else {
      b.textContent = '${T("⚓ Ancrer")}';
      b.title = '${T("Ramener cet écran dans la fenêtre principale")}';
      b.onclick = function(){ if (P && P.ancrer) P.ancrer(); };
    }
  };

  document.addEventListener('keydown', function(ev){
    if (ev.key === 'Escape') {
      if (ev.defaultPrevented) return;   // deja pris (la visionneuse s est fermee)
      ev.preventDefault();
      /* ⚠ ÉCHAP FERME D ABORD CE QUI EST PAR-DESSUS (2026-10-25, audit). Il fermait TOUTE la
         fenêtre dès qu aucun inspecteur n était ouvert — un assistant, l historique des lots,
         et même un import en cours, arrêté au milieu sans clore son lot. */
      var fv = document.getElementById('frais-voile');
      if (fv) { if (fv.parentNode) fv.parentNode.removeChild(fv); dire('${T("Traitement annulé : rien n’a été refait ni facturé.")}', 'att'); return; }
      if (document.getElementById('apr-voile')) { apercuFermer(); return; }
      if (DETAIL) { fermerDetail(); return; }
      if (OCCUPE) return;   // un travail tourne : on ne ferme rien sous lui
      if (ASSIST) { assistFermer(); return; }
      if (SCENE_OUVERT) { sceneFermer(); return; }
      if (RETRAIT_OUVERT) { retraitFermer(); return; }
      if (LOTS) { lotsFermer(); return; }
      // (2026-11-28) Échap vide d abord le choix (comme l Explorateur) ; la fenetre ne se ferme qu ensuite.
      if (nbChoisies()) { CHOIX = {}; SUP_LOT_ARME = false; dessiner(); return; }
      P.fermer();
    }
  });

  charger();
})();
</script>
</body></html>`;
}

/* ══ L APERÇU DÉTACHÉ (2026-11-22, sa demande : « l’option de détacher l’aperçu ») ═══════════════════════════════
   Une fenêtre qui ne montre QUE la photo de l inspecteur, en grand, sur le damier de transparence. Le principal
   (fenetre:photoApercu) lui pose la photo par window.szPoser({ url, nom, code }) à l ouverture puis à chaque
   changement dans la Photothèque. Deux gestes : Ajuster à la fenêtre, ou Taille réelle (clic sur la photo aussi). */
const CSS_AP = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);font:14px/1.4 system-ui,-apple-system,'Segoe UI',sans-serif;display:flex;flex-direction:column}
.ap-tete{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.55rem .9rem;border-bottom:1px solid var(--v08);background:var(--f-pied)}
.ap-tete .num{font-weight:800;letter-spacing:.02em}
.ap-tete .nm{color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1 1 auto}
.ap-tete button{font:inherit;font-size:.78rem;font-weight:600;color:var(--tx);background:var(--v05);border:1px solid var(--v16);border-radius:8px;padding:.3rem .7rem;cursor:pointer}
.ap-tete button.on{background:var(--f-pill);border-color:var(--or)}
.ap-cadre{flex:1 1 auto;min-height:0;overflow:hidden;display:flex;align-items:center;justify-content:center;
  background:conic-gradient(#3a4354 25%,#2b3444 0 50%,#3a4354 0 75%,#2b3444 0) 0 0/18px 18px}
html.jour .ap-cadre{background:conic-gradient(#e6e1d6 25%,#f4f2ec 0 50%,#e6e1d6 0 75%,#f4f2ec 0) 0 0/18px 18px}
.ap-cadre img{max-width:100%;max-height:100%;object-fit:contain;cursor:zoom-in}
.ap-cadre.reel{overflow:auto;align-items:flex-start;justify-content:flex-start}
.ap-cadre.reel img{max-width:none;max-height:none;cursor:zoom-out}
.ap-vide{color:var(--tx2);font-size:.9rem;padding:2rem;text-align:center;background:var(--f-carte);border-radius:12px}
`;
function pagePhotoApercu() {
  return `${TETE()}
<title>${T("Aperçu de la photo")}</title>
<style>${CSS_AP}${CSS_JOUR}</style></head><body>
<div class="ap-tete"><span class="num" id="ap-code"></span><span class="nm" id="ap-nom"></span>
<button type="button" id="ap-ajuster" class="on">${T("Ajuster")}</button><button type="button" id="ap-reel">${T("Taille réelle")}</button></div>
<div class="ap-cadre" id="ap-cadre"><span class="ap-vide">${T("Choisissez une photo dans la Photothèque : elle s’affiche ici.")}</span></div>
<script>
(function(){
  'use strict';
  var cadre = document.getElementById('ap-cadre'), REEL = false;
  function poserMode(){
    cadre.classList.toggle('reel', REEL);
    document.getElementById('ap-ajuster').className = REEL ? '' : 'on';
    document.getElementById('ap-reel').className = REEL ? 'on' : '';
  }
  window.szPoser = function(d){
    d = d || {};
    var u = String(d.url || '');
    if (!/^(https:|data:image)/.test(u)) return;
    document.getElementById('ap-code').textContent = String(d.code || '');
    document.getElementById('ap-nom').textContent = String(d.nom || '');
    var img = cadre.querySelector('img');
    if (!img) { cadre.textContent = ''; img = document.createElement('img'); img.alt = ''; cadre.appendChild(img);
      img.onclick = function(){ REEL = !REEL; poserMode(); }; }
    img.src = u;
    try { document.title = (d.code ? d.code + ' · ' : '') + (d.nom || ''); } catch (e) {}
  };
  document.getElementById('ap-ajuster').onclick = function(){ REEL = false; poserMode(); };
  document.getElementById('ap-reel').onclick = function(){ REEL = true; poserMode(); };
})();
</script></body></html>`;
}

module.exports = { pagePhotos, pagePhotoApercu };
