'use strict';

/*
 * FENÊTRE « RÉSEAUX SOCIAUX » — NATIVE (1.70.0, palier 4)
 * =============================================================================
 * La FILE d'attente et l'HISTORIQUE des publications : quatre compteurs, chaque
 * entrée avec son contenu et ses réseaux, publier une entrée ou toute la file,
 * ignorer, vider le journal.
 *
 * ⚠⚠ LES PATRONS DE PUBLICATION SONT ICI DEPUIS #33. Cet en-tête disait qu'ils
 * « restaient à l'écran web et suivraient avec la Configuration, au palier 5 ».
 * Les jetons ont suivi (3.7.0) ; les patrons, jamais — et l'écran web ne
 * s'ouvre plus depuis que cette section est ancrable. Ils sont donc restés
 * joignables NULLE PART, comme la configuration du chat. Trouvé par l'audit
 * de couverture (#32).
 * ⚠ Ils vivent dans la fenêtre des OPÉRATIONS, pas dans celle de la
 * configuration : on ajuste un patron en regardant la file qu'il produit.
 * Les COMPTES et JETONS, eux, restent dans Configuration → Communications.
 *
 * ⚠ PUBLIER ENGAGE L'EXTÉRIEUR. Le message part chez Facebook, Instagram ou X
 * et ne se rattrape pas : une boîte de confirmation à part (szConfirmer) le
 * précède (2026-10-15 ; avant, le bouton s'armait en deux clics), et le verdict est
 * donné RÉSEAU PAR RÉSEAU. Annoncer « publié » sur un envoi partiel enverrait
 * chercher longtemps une publication qui n'est jamais partie.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_BROUILLON, JS_TUILES, CSS_JOUR, ICO, TETE } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('sociaux');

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
.corps{flex:1 1 auto;min-height:0;padding:.8rem 1.05rem;overflow:hidden;
  display:flex;flex-direction:column;gap:.7rem}
/* Refonte fine (2026-09-26) : la barre d onglets de toutes les fenetres — et
   non quatre petits boutons. L actif prend l or du socle (.onglets .actif). */
.onglets{display:flex;gap:.25rem;flex-wrap:wrap;align-items:center;border-bottom:1px solid var(--v08);padding:0 0 .5rem}
.onglets > button{background:transparent;border:1px solid transparent;color:var(--tx2);padding:.38rem .7rem;
  font:inherit;font-weight:600;font-size:.82rem;cursor:pointer}
.onglets > button:hover{background:var(--v05);color:var(--tx)}
.onglets .droite{margin-left:auto;display:flex;align-items:center;gap:.5rem}
.barreoutils{flex:0 0 auto;display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
.barreoutils .droite{margin-left:auto;display:flex;gap:.5rem;align-items:center;
  font-size:.78rem;color:var(--tx2)}
button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .55rem;cursor:pointer}
button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .42rem;font-size:.74rem}
button.geste{padding:.14rem .5rem;font-size:.73rem;white-space:nowrap}
button.actif{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
button.prim{background:#8f6f42;border-color:#a3824f;color:var(--tx-sur-accent);font-weight:600}
button.prim:hover:not(:disabled){background:#a3824f}
button.danger{border-color:rgba(239,68,68,.5);color:var(--tx-err2)}
button .n{display:inline-block;margin-left:.3rem;font-size:.6875rem;font-weight:700;
  background:rgba(148,163,184,.18);border-radius:99px;padding:0 .4rem}
button .n.hi{background:rgba(245,158,11,.25);color:var(--tx-att)}
.tuiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:.5rem}
.tuile{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;padding:.5rem .65rem}
.tuile .lbl{font-size:.6875rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2)}
.tuile .val{font-size:.95rem;font-weight:800;margin-top:.1rem}
.tuile .val.att{color:var(--tx-att)}.tuile .val.bon{color:var(--tx-ok)}.tuile .val.err{color:var(--tx-err)}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.6rem .75rem}
.carte h2{margin:0 0 .5rem;font-size:.72rem;text-transform:uppercase;
  letter-spacing:.07em;color:var(--tx2);font-weight:700}
.entree{border-top:1px solid var(--v055);padding:.5rem .1rem}
.entree:first-of-type{border-top:0}
.entree .haut{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}
.entree .droite{margin-left:auto;display:flex;gap:.35rem;align-items:center}
.entree .texte{font-size:.84rem;white-space:pre-wrap;overflow-wrap:anywhere;
  margin-top:.25rem;color:var(--tx-bleute);max-height:5.5rem;overflow:hidden}
/* 2026-10-12 : aucune glissiere (sa regle) — le texte d une entree est COUPE a 5.5rem au lieu
   de defiler, et les listes (file, journal, patrons) sont en PAGES mesurees (JS_PAGES du socle). */
.res{display:inline-flex;gap:.3rem;align-items:center}
.res span{font-size:1rem}
.dt{font-size:.72rem;color:var(--tx2)}
/* La pastille a point de la refonte (2026-09-25) : la forme de rf-pill, les memes sens. */
.pill{display:inline-flex;align-items:center;gap:.4rem;font-size:.72rem;font-weight:600;padding:.22rem .65rem;border-radius:99px;white-space:nowrap}
.pill::before{content:"";width:6px;height:6px;border-radius:99px;background:currentColor;flex:0 0 auto}
.pill.bon{background:rgba(34,197,94,.14);color:var(--tx-ok)}
.pill.att{background:rgba(245,158,11,.16);color:var(--tx-att)}
.pill.err{background:rgba(239,68,68,.16);color:var(--tx-err)}
.pill.neutre{background:rgba(148,163,184,.16);color:var(--tx-gris2)}
.detail{margin-top:.35rem;display:flex;gap:.4rem;flex-wrap:wrap}
/* ── Editeur de patron (#33) ── */
label.champ{display:block;margin:0 0 .7rem}
label.champ .lbl{display:block;font-size:.6875rem;text-transform:uppercase;letter-spacing:.05em;
  color:var(--tx2);margin:0 0 .22rem}
label.champ .sub{display:block;font-size:.6875rem;color:var(--tx3);margin:.2rem 0 0;line-height:1.5}
input.t,select.t,textarea.t{width:100%;background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;
  color:var(--tx);font:inherit;font-size:.85rem;padding:.4rem .55rem}
textarea.t{resize:vertical;line-height:1.5}
input.t:focus,select.t:focus,textarea.t:focus{outline:none;border-color:var(--or)}
.cases{display:flex;flex-wrap:wrap;gap:.5rem}
label.case{display:inline-flex;align-items:center;gap:.35rem;font-size:.82rem;cursor:pointer;
  border:1px solid var(--v12);border-radius:9px;padding:.25rem .55rem;
  background:var(--v03);-webkit-user-select:none;user-select:none}
label.case input{width:15px;height:15px;accent-color:var(--or)}
.vide{padding:1.3rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
/* ══ L EPINGLE PINTEREST (#115, 2026-09-14) ═════════════════════════════════
   Deux colonnes : ce qu on ecrit a gauche, ce que Pinterest montrera a droite.
   ⚠ L APERCU GARDE SON RAPPORT PAR aspect-ratio, ET PAS PAR UNE HAUTEUR EN
   PIXELS — et ce rapport est POSE EN LIGNE, depuis la fiche du reseau choisi.
   Chaque reseau ne montre en entier qu un format ; un apercu qui mentirait d un
   cheveu sur la proportion ferait valider un cadrage qui sera rogne. Le 2:3
   ci-dessous n est que le defaut, celui de Pinterest.
   ⚠ AUCUNE OPACITE SUR UN TEXTE (lecon du 2026-09-14) : --tx2 est mesure. */
/* La barre des reseaux (Pinterest, Instagram…) : sa regle vivait dans campagnes.js seulement,
   et ici les quatre boutons se touchaient (2026-10-16, banc-champs). */
.bqbar{display:flex;gap:.3rem;flex-wrap:wrap}
/* LA PUBLICATION IA EN TROIS ETAPES (2026-10-16, maquette A approuvee). */
.epg{display:grid;grid-template-columns:minmax(0,1fr) 21rem;gap:1.1rem;align-items:start}
@media (max-width:52rem){.epg{grid-template-columns:minmax(0,1fr)}}
.epg .cg,.epg .cd{display:flex;flex-direction:column;gap:.7rem;min-width:0}
.ep-etapes{padding:1.15rem 1.4rem;border-radius:18px;background:var(--f-carte);border:1px solid var(--sz-bord);gap:.85rem!important}
.ep-et{display:flex;flex-direction:column;gap:.55rem;min-width:0}
.ep-et-ligne{flex-direction:row;align-items:center;gap:1rem;flex-wrap:wrap}
.ep-et-t{display:flex;align-items:center;gap:.65rem;min-width:0}
.ep-et-ligne .ep-et-t{width:14rem}
.ep-n{flex:0 0 auto;width:1.5rem;height:1.5rem;border-radius:50%;background:var(--or);color:#1a1208;font-size:.75rem;font-weight:800;
  display:inline-flex;align-items:center;justify-content:center}
.ep-et-t b{font-size:.9rem;font-weight:650}
.ep-et .aide{font-size:.76rem;color:var(--tx2)}
.ep-res button{height:2rem;padding:0 1rem}
.ep-res button.on{background:var(--or);color:#1a1208;font-weight:700}
.ep-sep{height:1px;background:var(--v08)}
.ep-corps{padding-left:2.15rem;display:flex;flex-direction:column;gap:.5rem;min-width:0}
.ep-ligne{display:grid;grid-template-columns:15.5rem minmax(0,1fr) auto;gap:.65rem;align-items:end}
.ep-go{height:2.5rem;padding:0 1.15rem;display:inline-flex;align-items:center;gap:.5rem;border-radius:10px;font-weight:700}
.ep-go svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}
.ep-sous{display:flex;align-items:center;gap:1rem;font-size:.76rem;color:var(--tx2)}
.ep-lien{background:none!important;border:0!important;padding:0;height:auto;color:var(--or);font-size:.76rem}
.ep-lien:hover:not(:disabled){text-decoration:underline}
.ep-grp{font-size:.68rem;letter-spacing:.08em;text-transform:uppercase;color:var(--tx2);font-weight:700;margin-top:.15rem}
.ep-g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem}
.ep-g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem}
.epg label{font-size:.72rem;color:var(--tx2);display:block;margin-bottom:.22rem}
.epg label.epc{display:flex;justify-content:space-between;gap:.6rem}
.epg input,.epg select,.epg textarea{width:100%;box-sizing:border-box;font-size:.82rem;padding:.45rem .7rem;border-radius:9px}
.epg input,.epg select{height:2.3rem}
.ep-ligne input,.ep-ligne select{height:2.5rem}
.epg textarea{font-family:inherit;min-height:4.6rem;resize:none}
.epg .cnt{font-size:.6875rem;color:var(--tx2)}
.epg .cnt.trop{color:var(--tx-err)}
.ep-note{font-size:.76rem;color:var(--tx2)}
/* (2026-11-22, lot 1) Les mots-clics en pastilles modifiables, et ceux qu'on propose (saison, déjà employés). */
.ep-mots{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center}
.ep-mot{display:inline-flex;align-items:center;gap:.3rem;height:1.7rem;padding:0 .25rem 0 .6rem;border-radius:99px;
  background:rgba(var(--or-rgb),.14);border:1px solid rgba(var(--or-rgb),.35);font-size:.76rem;color:var(--tx)}
.ep-mot button{width:1.25rem;height:1.25rem;padding:0;border:0;background:transparent;border-radius:50%;font-size:.7rem;line-height:1;color:var(--tx2)}
.ep-mot button:hover:not(:disabled){background:var(--v10);color:var(--tx)}
.ep-mots input{flex:1 1 9rem;min-width:8rem;max-width:14rem;height:1.7rem!important;padding:0 .6rem!important;font-size:.76rem!important;border-radius:99px!important}
.ep-prop{display:flex;flex-wrap:wrap;gap:.3rem;align-items:center;font-size:.72rem;color:var(--tx2)}
.ep-prop button{height:1.5rem;padding:0 .55rem;border-radius:99px;font-size:.72rem;background:transparent;border:1px dashed var(--v16);color:var(--tx2)}
.ep-prop button:hover:not(:disabled){border-style:solid;color:var(--tx);background:var(--v05)}
/* Les 4 réseaux d'un geste : la case sous « Rédiger », et la pastille « prêt » sur chaque réseau rédigé. */
.ep-tous{display:inline-flex;align-items:center;gap:.4rem;font-size:.76rem;color:var(--tx);cursor:pointer;margin:0!important}
.ep-tous input{width:auto!important;height:auto!important;margin:0}
.ep-res button.pret::after{content:"";display:inline-block;width:.4rem;height:.4rem;border-radius:50%;background:var(--tx-ok);margin-left:.4rem;vertical-align:middle}
.ep-res button.on.pret::after{background:currentColor}
/* (2026-11-22, lot 2) Planifier, recyclage, performances. */
.epenv.eppub{display:flex;flex-direction:column;gap:.45rem}
/* (2026-11-22, lot 3) Mise en scène IA sous l'aperçu ; la vidéo courte dans « Publier ». */
.ep-scene{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.35rem;width:100%;align-items:center}
.ep-scene select{height:1.95rem!important;font-size:.76rem!important;padding:0 .5rem!important}
.ep-scene button{height:1.95rem;padding:0 .7rem;border-radius:9px;font-size:.76rem;white-space:nowrap}
.ep-scene .ep-lien{grid-column:1/-1;justify-self:start;font-size:.72rem}
.ep-vid{display:flex;flex-direction:column;gap:.4rem;font-size:.76rem;color:var(--tx2)}
.ep-vid .ligne{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap}
.ep-vid button{height:2.1rem;border-radius:9px;padding:0 .8rem}
.ep-grpl{display:flex;align-items:center;gap:1rem;justify-content:space-between}
.eppub .ep-pubt b{margin-right:auto}
.epenv.eppub .ep-mom button{height:1.45rem;border-radius:99px;padding:0 .5rem}
.eppub .ep-pubt{display:flex;align-items:center;gap:.5rem}
.eppub .ep-pubt b{font-size:.8rem}
.eppub .ed-seg{margin-left:auto}
.eppub .ed-seg button{height:1.7rem;padding:0 .7rem;font-size:.74rem}
.eppub .ed-seg button.on{background:var(--or);color:#1a1208;font-weight:700}
.ep-quand{display:grid;grid-template-columns:minmax(0,1fr) 6.2rem auto;gap:.4rem;align-items:center}
.ep-quand input{height:2.1rem!important}
.ep-quand button{height:2.1rem;border-radius:9px;white-space:nowrap}
.ep-mom{display:flex;flex-wrap:wrap;gap:.3rem;font-size:.7rem;color:var(--tx2);align-items:center}
.ep-mom button{height:1.45rem;padding:0 .5rem;border-radius:99px;font-size:.7rem;background:transparent;border:1px dashed var(--v16);color:var(--tx2)}
.ep-mom button:hover:not(:disabled){border-style:solid;color:var(--tx)}
.ep-recy{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;font-size:.74rem;color:var(--tx2);padding:.4rem .6rem;border:1px dashed var(--v14);border-radius:10px}
.ep-recy .it{display:inline-flex;align-items:center;gap:.25rem;padding:.1rem .15rem .1rem .55rem;border-radius:99px;background:var(--v05);color:var(--tx)}
.ep-recy .it button{height:1.4rem;padding:0 .5rem;border-radius:99px;font-size:.7rem}
.ep-suivi{display:flex;align-items:center;gap:.4rem;font-size:.74rem;color:var(--tx2);margin:0!important}
.ep-suivi input{width:auto!important;height:auto!important;margin:0}
.so-perf{display:flex;flex-direction:column;gap:.7rem;min-height:0;flex:1 1 auto}
.so-perf .pf-tot{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}
.so-perf table{width:100%;border-collapse:separate;border-spacing:0 4px;font-size:.8rem}
.so-perf th{text-align:left;font-size:.68rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2);font-weight:700;padding:0 .6rem}
.so-perf td{background:var(--f-carte);padding:.45rem .6rem;border-top:1px solid var(--v07);border-bottom:1px solid var(--v07)}
.so-perf td:first-child{border-left:1px solid var(--v07);border-radius:9px 0 0 9px}
.so-perf td:last-child{border-right:1px solid var(--v07);border-radius:0 9px 9px 0}
.so-perf td.n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.so-perf th.n{text-align:right}
.so-perf .tit{max-width:22rem;white-space:normal}
.so-perf .mots{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;font-size:.76rem;color:var(--tx2)}
/* (lot 1) Fenêtre basse : la Publication IA se resserre au lieu de passer sous le pied (aucune barre de défilement). */
@media (max-height:940px){
  .ep-etapes{padding:.8rem 1.1rem;gap:.5rem!important}
  .ep-et{gap:.38rem}.ep-corps{gap:.38rem}
  .ep-g3,.ep-g2{gap:.45rem}
  .epg label{margin-bottom:.1rem}
  .epg input,.epg select{height:2.05rem}
  .ep-ligne input,.ep-ligne select,.ep-go{height:2.25rem}
  .epg textarea{min-height:3.1rem}
  .ep-res button{height:1.8rem}
  .bqbar button.mini{height:1.7rem;min-width:1.7rem}
  .ep-sep{margin:0}
  .ep-recy{padding:.25rem .5rem}
  .ep-et-t{gap:.5rem}
}
/* (lot 2) Deuxième cran, fenêtre vraiment basse : zones de texte plus courtes, étapes plus serrées. */
@media (max-height:800px){
  .ep-etapes{padding:.65rem 1rem;gap:.4rem!important}
  .epg textarea{min-height:2.55rem}
  .epg input,.epg select{height:1.95rem}
  .ep-grp{margin-top:0}
  .epg label{font-size:.68rem}
}
/* Variantes A/B de l'accroche, au-dessus de l'aperçu. */
.ep-ab{display:flex;align-items:center;gap:.5rem;width:100%;font-size:.74rem;color:var(--tx2)}
.ep-ab .ed-seg{margin-left:auto}
.ep-ab button{height:1.75rem;padding:0 .8rem;font-size:.76rem}
.ep-ab button.on{background:var(--or);color:#1a1208;font-weight:700}
.ep-apercu{padding:.9rem;border-radius:18px;background:var(--f-carte);border:1px solid var(--sz-bord);display:flex;flex-direction:column;align-items:center;gap:.55rem}
.epvue{border:1px solid var(--v16);border-radius:12px;overflow:hidden;background:#F8F6F3;
  aspect-ratio:2/3;display:flex;align-items:center;justify-content:center}
.epvue img{display:block;width:100%;height:100%;object-fit:contain}
/* ⚠ LA HAUTEUR SUIT LA FENETRE, LA LARGEUR SUIT LE FORMAT (2026-09-26, sa demande : aucune barre de
   defilement) : on fixe la HAUTEUR a ce qui reste, aspect-ratio en deduit la largeur. */
.epvue{height:max(9rem, min(calc(100vh - 38.5rem), 24rem));width:auto;max-width:100%;align-self:center}
.epvue .rien{font-size:.76rem;color:#4A4A4A;padding:1rem;text-align:center}
.epinfo{font-size:.72rem;color:var(--tx2);text-align:center}
.ep-enr{height:2.75rem;border-radius:12px;font-size:.88rem;font-weight:700}
.ep-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem}
.ep-2 button{height:2.35rem;border-radius:10px;white-space:nowrap;padding:0 .6rem}
.epenv{padding:.75rem .9rem;border-radius:14px;background:var(--f-carte);border:1px solid var(--sz-bord);
  display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.45rem;align-items:end}
.epenv label{grid-column:1/-1;font-size:.8rem;font-weight:650;color:var(--tx);display:block;margin-bottom:0}
.epenv input{width:100%;font-size:.82rem;padding:.45rem .7rem;height:2.3rem;border-radius:9px}
.epenv button{height:2.3rem;border-radius:9px}
.epenv .epinfo{grid-column:1/-1;text-align:left}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
/* La tete refaite (2026-10-15, lot E). */
.so-tete .so-renvoi{font-size:.74rem;color:var(--tx2);max-width:22rem;text-align:right}
/* ══ LOT F (2026-10-26, « Édition publicitaire ») : LA FILE, LE JOURNAL ET LES PATRONS EN RANGS AERES, le langage
   des listes du marketing (lots A a E). Plus de grande carte qui descend jusqu au pied pour une seule entree :
   chaque entree est SON rang (fond, bord, coins), la liste a la hauteur de ses rangs et ne va en pages que quand
   ils ne tiennent plus. Le patron : ce qu il dit a gauche, son declencheur et ses gestes a droite, sur une ligne. */
.so-liste{flex:0 1 auto;min-height:0;display:flex;flex-direction:column}
.so-liste>[data-pages]{flex:0 1 auto;min-height:0}
.so-liste .entree,.so-liste .entree:first-of-type{border:1px solid var(--sz-bord);border-radius:14px;background:var(--f-carte);
  padding:.85rem 1rem;margin-bottom:.55rem}
.so-liste .entree:hover{border-color:var(--sz-bord-fort)}
.so-liste .entree .haut strong{font-size:.95rem;font-weight:650}
.so-liste .entree .texte{color:var(--tx);margin-top:.4rem}
.so-pat{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1.4rem;align-items:center}
.so-pat .tx{display:flex;flex-direction:column;gap:.35rem;min-width:0}
.so-pat .gab{font-size:.84rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.so-pat .res-l{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center}
.so-pat .cote{display:flex;flex-direction:column;align-items:flex-end;gap:.5rem}
.so-pat .gestes{display:flex;gap:.4rem;flex-wrap:nowrap;white-space:nowrap}
.so-pat .gestes button{height:2.1rem;padding:0 .8rem;border-radius:9px}
`;

/**
 * Page complète de la fenêtre native « Réseaux sociaux ».
 * `onglet` = 'historique', 'patrons' ou 'epingle' pour ouvrir directement dessus.
 * ⚠ Sans ce paramètre, le garde-fou ne verrait QUE la file : il ne simule aucun
 * clic, et l'onglet des patrons — celui qui avait disparu — resterait dans
 * l'ombre exactement comme avant.
 * ⚠ `epingle` y est entré le 2026-09-14 EN MÊME TEMPS QUE L'ONGLET, et pas
 * après : un onglet qu'aucun banc n'ouvre est un onglet dont on n'apprend la
 * panne que par lui.
 */
function pageSociaux(onglet) {
  /* ⚠⚠ « PUBLICATION IA » EST L'ONGLET PAR DÉFAUT DEPUIS LE 2026-09-14, à sa
     demande. Et ce n'est pas un raccourci de confort : cette fenêtre a changé de
     métier. La FILE d'attente était sa raison d'être quand elle ne servait qu'à
     pousser des publications déjà écrites ailleurs ; depuis que l'écriture se
     fait ICI, on l'ouvre pour CRÉER neuf fois sur dix. Un écran s'ouvre sur ce
     qu'on vient y faire, pas sur ce qu'il faisait avant.
     ⚠ ÇA VAUT POUR LES DEUX PORTES — le menu « Édition publicitaire » et
     l'entrée « Réseaux sociaux » de Marketing mènent à la MÊME fenêtre, et il
     n'y en a qu'une. Lui donner deux onglets de départ selon l'entrée
     emprunterait deux vérités pour un seul écran ; la file reste à un clic. */
  const depart = (['historique', 'patrons', 'file', 'epingle', 'perf'].indexOf(String(onglet || '')) >= 0)
    ? String(onglet) : 'epingle';
  return `${TETE()}
<title>${T("Réseaux sociaux — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.social}</span><h1>${T("Réseaux sociaux")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_BROUILLON()}${JS_TUILES('sociaux')}
  var msg = document.getElementById('msg');
  var corps = document.getElementById('corps');
  var sous = document.getElementById('sous');

  var D = null;
  var ONGLET = '${depart}';  // file | historique | patrons
  var ARME = '';             // id arme pour publication, ou '__tout', ou '__vider'
  var OCCUPE = false;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès aux réseaux sociaux.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    introuvable:        '${T("Cette publication n’existe plus.")}',
    file_vide:          '${T("Il n’y a rien à publier.")}',
    publication:        '${T("La publication a échoué.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  /* (2026-10-25, audit) SANS esc : ce texte part vers dire() (textContent) ; ce qui le pose en HTML l echappe. */
  function expliquer(r){
    var m = r && r.motif;
    var t = MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + (m || '?') + '.');
    if (r && r.detail) t += ' (' + String(r.detail).slice(0, 160) + ')';
    return t;
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec' }; });
  }
  function vide(titre, detail){
    corps.innerHTML = '<div class="vide"><strong>' + esc(titre)
      + '</strong><div style="margin-top:.4rem">' + esc(detail || '') + '</div></div>';
  }

  var LIB = { published: '${T("Publiée")}', partial: '${T("Partielle")}', failed: '${T("Échouée")}',
              skipped: '${T("Ignorée")}', pending: '${T("En attente")}', held: '${T("Retenue")}' };
  var TONS = { published: 'bon', partial: 'att', failed: 'err',
               skipped: 'neutre', pending: 'att', held: 'err' };

  function reseaux(list){
    if (!list.length) return '<span class="dt">${T("aucun réseau")}</span>';
    return '<span class="res">' + list.map(function(r){
      return '<span title="' + esc(r.nom) + '">' + esc(r.icone || r.nom) + '</span>';
    }).join('') + '</span>';
  }

  /* Le detail PAR RESEAU : c est lui qui distingue << tout est parti >> de
     << deux sur trois >>. Sans lui, une publication partielle passe pour un
     succes et l on cherche longtemps ce qui n est jamais parti. */
  function detailResultats(rs){
    if (!rs || !rs.length) return '';
    return '<div class="detail">' + rs.map(function(x){
      return '<span class="pill ' + (x.ok ? 'bon' : 'err') + '" title="' + esc(x.detail || '') + '">'
        + esc(x.reseau) + (x.ok ? ' ✓' : ' ✕') + '</span>';
    }).join('') + '</div>';
  }

  function entree(e, avecGestes){
    var h = '<div class="entree"><div class="haut">'
      + '<strong>' + esc(e.patron || '${T("Publication")}') + '</strong>'
      + '<span class="pill ' + (TONS[e.statut] || 'neutre') + '">' + esc(LIB[e.statut] || e.statut) + '</span>'
      + reseaux(e.reseaux || [])
      + (e.image ? '<span class="pill neutre">${T("image")}</span>' : '')
      + (e.retenue ? '<span class="pill err" title="' + esc(e.motifRetenue === 'rupture' ? '${T("Le produit est en rupture : elle ne partira pas avant son retour en stock.")}' : (e.motifRetenue || '')) + '">${T("Produit en rupture")}</span>' : '')
      + (e.prevue ? '<span class="pill neutre">${T("Prévue le ")}' + esc(szQuand(e.prevue)) + '</span>' : '')
      + (e.lienCode ? '<span class="pill neutre" title="${T("Lien suivi : clics et ventes mesurés")}">${T("lien suivi")}</span>' : '')
      + '<span class="droite">';
    if (avecGestes && D.peutModifier && e.retenue) {
      h += '<button class="mini geste" data-relacher="' + esc(e.id) + '">${T("Relâcher")}</button>';
    } else if (avecGestes && D.peutModifier) {
      h += '<button class="mini geste prim" data-publier="' + esc(e.id) + '">'
        + '${T("Publier")}' + '</button>'
        + '<button class="mini geste" data-ignorer="' + esc(e.id) + '">${T("Ignorer")}</button>';
    }
    h += '<span class="dt">' + esc(szQuand(e.partie || e.creee)) + '</span>'
      + '</span></div>'
      + '<div class="texte">' + esc(e.contenu || '') + '</div>'
      + detailResultats(e.resultats)
      + '</div>';
    return h;
  }

  /* ══ PATRONS DE PUBLICATION (#33) ═══════════════════════════════════════════
     ⚠ ILS N ETAIENT JOIGNABLES NULLE PART. L en-tete de ce fichier promettait
     qu ils << suivraient avec la Configuration, au palier 5 >> ; les jetons ont
     suivi en 3.7.0, les patrons jamais — et l ecran web ne s ouvre plus depuis
     que cette section est ancrable (1.70.0). Trouve par l audit #32.
     ⚠ ILS VIVENT ICI ET NON DANS LA FENETRE DE CONFIGURATION : on ajuste un
     patron en regardant la file qu il produit, pas en saisissant un jeton.
     ⚠ UN PATRON FOURNI D ORIGINE NE SE SUPPRIME PAS, il se desactive : le
     retirer le ferait reapparaitre au prochain chargement, puisque la liste
     enregistree est FUSIONNEE avec les defauts. Le coeur refuse, on le dit. */
  var PAT = null;        // patrons:liste
  var EDIT = null;       // patron en cours d edition, ou 'nouveau'
  var PAT_ARME = '';     // suppression armee

  /* ══ L EPINGLE PINTEREST (#115, 2026-09-14) ═══════════════════════════════
     Sa demande, dans ses mots : << le plus important pinterest >>.

     ⚠⚠ ET C EST LE RESEAU QUI RESSEMBLE LE MOINS AUX AUTRES. Une publication
     Facebook est un texte avec une image en piece jointe ; une epingle est une
     IMAGE, verticale, dont le texte fait partie du dessin. Pinterest est un
     MOTEUR DE RECHERCHE, pas un fil : une epingle se retrouve six mois plus
     tard par ses MOTS, pas par sa date. C est pourquoi cet onglet ecrit trois
     choses a la fois — le texte peint dans l image, le titre, et une
     description faite pour etre CHERCHEE.

     ⚠⚠ LA FENETRE NE PEINT PAS L EPINGLE. Elle envoie un modele et recoit une
     image : seule la page du site a l origine du stockage, et un canevas qui
     dessinerait ici une photo de produit serait TEINT — l apercu marcherait,
     l export echouerait, et l erreur parlerait de securite au lieu d image.
     C est mot pour mot la lecon de l editeur d objets promotionnels.

     ⚠⚠ TOUT CE QUE L IA ECRIT EST DANS UN CHAMP, PAS DANS UN BLOC DE TEXTE.
     Sa demande vaut ici comme pour le courriel : << je dois etre en mesure
     d apporter des modifications >>. Chaque champ redessine l apercu — on voit
     donc ce qu on change pendant qu on le change, au lieu de deviner. */
  /* ⚠⚠ UN CHOIX DE RESEAU, PAS TROIS ONGLETS (#115, Facebook et Instagram).
     Sa demande dit exactement la forme : << si je choisis Facebook ca me genere
     un post […] meme chose pour Instagram, et le plus important Pinterest >>.
     C est UN flux dont la SORTIE s adapte, pas trois outils cote a cote. Trois
     onglets auraient fait retaper la meme demande trois fois pour la meme
     annonce — et auraient invite a trois bouts de code qui divergent.
     ⚠ Le format, les bornes et le droit de poser un lien viennent du COEUR
     (nl:epingleDonnees rend la table des reseaux). Les recopier ici ferait deux
     verites : le jour ou Instagram change de format, l apercu mentirait sur ce
     que l export produit. */
  var EPRES = 'pinterest'; // pinterest | instagram | facebook
  var EPD = null;        // nl:epingleDonnees
  var EP = null;         // le modele en cours : { produitId, sur, gros, sous, titre, description, alt, motsCles, lien }
  var EPIMG = '';        // la derniere image rendue (data URL)
  var EPMODE = 'simple'; // simple | avance
  var EPOCC = false;     // un appel IA est en cours
  var EPRENDU = false;   // un rendu est en cours
  var EPETAT = null;     // nl:iaEtat — cle posee ? plafond ?
  var EPMINUT = null;    // le rendu differe apres une frappe

  /* ⚠⚠ LE MODELE PORTE UNE SUITE DE DIAPOS, MEME QUAND IL N EN A QU UNE.
     TikTok publie plusieurs images ; les trois autres une seule. Ecrire << si
     tiktok, alors une boucle >> aurait mis ce << si >> dans l edition, dans le
     rendu, dans l apercu et dans l export — quatre endroits a tenir d accord.
     Ici, tout le monde a une liste ; elle est simplement longue de un. */
  function epVide(){
    return { produitId: '', diapos: [{ sur: '', gros: '', sous: '' }], iDia: 0,
             titre: '', description: '', alt: '', motsCles: [],
             lien: (EPD && EPD.siteUrl) || '' };
  }
  // La diapo en cours d edition — jamais nulle, meme sur un modele abime.
  function epDia(){
    if (!EP.diapos || !EP.diapos.length) EP.diapos = [{ sur: '', gros: '', sous: '' }];
    if (EP.iDia >= EP.diapos.length || EP.iDia < 0) EP.iDia = 0;
    return EP.diapos[EP.iDia];
  }
  function epProduitPar(id){
    var l = (EPD && EPD.produits) || [];
    for (var i = 0; i < l.length; i++) { if (l[i].id === id) return l[i]; }
    return null;
  }
  // Les produits du carrousel d'une catégorie : les cinq plus récents (la liste du coeur est déjà triée).
  function epProduitsCat(cat){
    return ((EPD && EPD.produits) || []).filter(function(p){ return p.categorie === cat; }).slice(0, 5);
  }
  function epProduit(){
    if (!EPD || !EP || !EP.produitId) return null;
    var l = EPD.produits || [];
    for (var i = 0; i < l.length; i++) { if (l[i].id === EP.produitId) return l[i]; }
    return null;
  }
  /* Le modele envoye au rendu. ⚠ La PHOTO et le nom de l entreprise viennent du
     coeur, pas de la fenetre : deux sources feraient deux epingles differentes
     selon l ecran qui les a composees. */
  function epModeleRendu(i){
    var p = epProduit();
    var n = (typeof i === 'number') ? i : EP.iDia;
    var d = (EP.diapos && EP.diapos[n]) || { sur: '', gros: '', sous: '' };
    /* (2026-11-22, lot 1) CARROUSEL : chaque diapo porte SON produit, donc sa photo. */
    if (d.produitId) { var pd = epProduitPar(d.produitId); if (pd) p = pd; }
    // (lot 3) Une mise en scène IA remplace la photo de la PREMIÈRE diapo (celle qu'on voit dans le fil).
    var ph = (n === 0 && EP.scene) ? EP.scene : (p ? p.photo : '');
    return { reseau: EPRES, photo: ph, entreprise: (EPD && EPD.entreprise) || '',
             sur: d.sur, gros: d.gros, sous: d.sous,
             no: n + 1, total: (EP.diapos || []).length };
  }
  // La fiche du reseau choisi, telle que le coeur la decrit.
  function epFiche(){
    var l = (EPD && EPD.reseaux) || [];
    for (var i = 0; i < l.length; i++) { if (l[i].cle === EPRES) return l[i]; }
    return { cle: EPRES, nom: EPRES, largeur: 1000, hauteur: 1500,
             titre: 100, description: 500, lienCliquable: true };
  }

  /* ⚠ ON NE REND QUE LA DIAPO REGARDEE, pas les six. Peindre toute la suite a
     chaque frappe ferait six images de 1080 x 1920 par lettre tapee. Les autres
     se peignent au moment ou on les regarde, et TOUTES a l export — la seule
     fois ou l on en a vraiment besoin. */
  /* ⚠ UNE DEMANDE ARRIVEE PENDANT UN RENDU N EST PLUS PERDUE (2026-10-25, audit) : elle etait ignoree, et
     l apercu montrait l avant-derniere frappe. Elle est retenue (EP_REDEMANDE) et relancee au retour. */
  var EP_REDEMANDE = false;
  function epDemanderRendu(){
    if (!EP) return;
    if (EPRENDU) { EP_REDEMANDE = true; return; }
    EPRENDU = true; EP_REDEMANDE = false;
    appeler('nl:epingleRendu', [epModeleRendu()]).then(function(r){
      EPRENDU = false;
      if (r && r.ok) { EPIMG = r.image || ''; epMajVue(); }
      else { EPIMG = ''; epMajVue(); if (r && r.motif) dire(epExpliquer(r), 'err'); }
      if (EP_REDEMANDE) epDemanderRendu();
    });
  }
  /* ⚠ LE RENDU EST DIFFERE, PAS IMMEDIAT. Chaque frappe demanderait sinon une
     image de 1000 x 1500 a la page principale — des dizaines d allers-retours
     pour taper un titre, et un apercu qui saccade a chaque lettre. */
  function epRenduBientot(){
    if (EPMINUT) clearTimeout(EPMINUT);
    EPMINUT = setTimeout(function(){ EPMINUT = null; epDemanderRendu(); }, 400);
  }

  function epMajVue(){
    var z = document.getElementById('ep-vue');
    if (!z) return;
    z.innerHTML = EPIMG
      ? '<img src="' + esc(EPIMG) + '" alt="${T("Aperçu de la publication")}">'
      : '<div class="rien">' + (EPRENDU ? '${T("Rendu…")}' : '${T("Choisissez un produit, ou écrivez une accroche.")}') + '</div>';
    epMajBoutons();
  }
  /* ⚠ LES BOUTONS SUIVENT L APERCU (2026-10-25, audit) : leur etat etait fige au dessin (EPIMG vide a ce
     moment-la, apres un changement de reseau ou de diapo), et le retour du rendu ne touchait que l image —
     « Enregistrer la publication » et « Envoyer » restaient grises. EPENVOI : un envoi en vol garde
     « Envoyer » ferme. */
  var EPENVOI = false;
  function epMajBoutons(){
    var be = document.getElementById('ep-enr');
    if (be) be.disabled = !EPIMG;
    var bv = document.getElementById('ep-envoi');
    if (bv) bv.disabled = !EPIMG || EPENVOI || !!(EPD && EPD.resendPret === false);
    var bpl = document.getElementById('ep-plan');
    if (bpl) bpl.disabled = !EPIMG || EPENVOI;
  }

  function epChoix(id, lib, opts, val){
    var o = opts.map(function(q){
      return '<option value="' + esc(q[0]) + '"' + (q[0] === val ? ' selected' : '') + '>' + esc(q[1]) + '</option>';
    }).join('');
    return '<div><label for="' + id + '">' + esc(lib) + '</label>'
      + '<select id="' + id + '">' + o + '</select></div>';
  }
  /* Un champ du modele, avec son compteur quand le reseau impose une borne.
     ⚠ LE COMPTEUR N EST PAS DU DECOR : chaque reseau COUPE — un titre a 100
     caracteres chez Pinterest, une legende a 2000 chez Instagram. Sans le
     chiffre a l ecran, on s en apercoit apres publication, chez les autres.
     ⚠ La borne vient de la fiche du reseau, jamais d un nombre ecrit ici. */
  // Les trois lignes PEINTES vivent dans la diapo regardee ; le reste (titre,
  // texte, lien) appartient a la publication entiere. Une seule fonction sait
  // ou chercher, pour que l edition et le rendu ne divergent jamais.
  var EP_LIGNES = { sur: 1, gros: 1, sous: 1 };
  function epLire(cle){
    if (EP_LIGNES[cle]) return String(epDia()[cle] || '');
    return String((EP && EP[cle]) || '');
  }
  function epEcrire(cle, v){
    if (EP_LIGNES[cle]) { epDia()[cle] = v; return; }
    EP[cle] = v;
  }
  function epChamp(cle, lib, max, longue){
    var id = 'ep-' + cle, v = epLire(cle);
    var n = v.length, trop = (max && n > max);
    /* ⚠ LA LIMITE ANNONCEE EST TENUE (2026-10-16, banc-champs) : le compteur disait
       « 300 / 100 » et le champ l acceptait — le reseau l aurait refusee a l envoi.
       maxlength n arrete que la FRAPPE : un texte plus long venu de l IA reste
       affiche, et le compteur rouge le signale. */
    var lim = max ? ' maxlength="' + max + '"' : '';
    var corps2 = longue
      ? '<textarea id="' + id + '" data-epc="' + cle + '"' + lim + '>' + esc(v) + '</textarea>'
      : '<input id="' + id + '" data-epc="' + cle + '" value="' + esc(v) + '"' + lim + '>';
    /* Deux par deux (sa demande : aucune barre de defilement) — plus de "plein". */
    return '<div><label class="epc" for="' + id + '"><span>' + esc(lib) + '</span>'
      + (max ? '<span class="cnt' + (trop ? ' trop' : '') + '" id="' + id + '-n">' + n + ' / ' + max + '</span>' : '')
      + '</label>' + corps2
      + '</div>';
  }

  /* ══ LA PUBLICATION IA, EN TROIS ETAPES (2026-10-16, maquette A approuvee : « A est parfait ») ══
     Sa demande : « redonne un nouveau look, c est trop complexe ». Une seule page lue de haut en bas —
     ① le reseau, ② l idee et « Rediger » sur UNE ligne, ③ le texte range en deux groupes (sur l image /
     la publication) — et, a droite, l apercu avec UN geste principal. Les options avancees se deplient.
     Maquette : https://claude.ai/artifact/RRcFuXtyj25GN41tAa92y9
     ⚠ LES IDENTIFIANTS N ONT PAS CHANGE (ep-prod, ep-but, ep-go, ep-simple/ep-avance, ep-sur… ep-lien,
     ep-enr, ep-copier, ep-dossier, ep-a, ep-envoi, ep-presse, data-epres, data-epdia) : les gestes
     branches plus bas les retrouvent tels quels.
     ⚠ L IDEE ET LES OPTIONS SURVIVENT AU REDESSIN (EPSAISIE) : deplier les options, ou changer de
     reseau, redessine la page — l idee tapee disparaissait. */
  var EPSAISIE = { but: '', ton: 'elegant', langue: 'fr', plus: '', tous: false };
  /* (2026-11-22, lot 1) UNE PUBLICATION PAR RÉSEAU quand on rédige pour les quatre d'un geste : EPMAP[reseau] = le
     modèle de ce réseau. Sans rédaction multiple, EPMAP reste vide et le comportement d'avant tient (un seul modèle,
     qui suit le réseau choisi). */
  var EPMAP = {};
  var EPMOT = '';   // le mot-clic en cours de frappe (survit au redessin)
  /* (2026-11-22, lot 2) La sortie : PLANIFIER (dans la file, à une date) ou PAR COURRIEL (vers le téléphone). Le lien
     suivi est posé par défaut là où le réseau rend le lien cliquable. RECY : les publications à recycler. */
  var EPPUB = 'planifier', EPQD = '', EPQH = '', RECY = null;
  if (EPSAISIE.suivi === undefined) EPSAISIE.suivi = true;
  var PERF = null;
  /* (lot 3) L'ambiance de la mise en scène ; l'état de la vidéo courte du produit choisi (sondé toutes les 8 s tant
     qu'elle se fabrique et que l'onglet « Vidéo » est ouvert). */
  var EPAMB = 'studio', EPSCOCC = false, EPVID = null, EPVIDT = null;
  function vueEpingle(){
    if (!EPD) return '<div class="carte"><div class="vide charge">${T("Lecture du catalogue…")}</div></div>';
    if (!EP) EP = epVide();
    var pret = !!(EPETAT && EPETAT.clePosee);
    var F = epFiche();
    var multi = (F.diapos && F.diapos[1] > 1) || (EP && EP.diapos && EP.diapos.length > 1);
    var num = function(n, titre, aide){
      return '<div class="ep-et-t"><span class="ep-n" aria-hidden="true">' + n + '</span><b>' + titre + '</b>'
        + (aide ? '<span class="aide">' + aide + '</span>' : '') + '</div>';
    };
    var h = '<div class="epg"><div class="cg ep-etapes">';

    // ── ① Le reseau : la MEME demande, une sortie differente ─────────────
    var champsDuReseau = (F.titre ? '${T("titre, ")}' : '') + '${T("description")}' + (F.lienCliquable ? '${T(" et lien")}' : '');
    h += '<div class="ep-et ep-et-ligne">' + num(1, '${T("Pour quel réseau ?")}', '')
      + '<div class="ed-seg ep-res">' + (EPD.reseaux || []).map(function(r){
          return '<button type="button" class="' + (r.cle === EPRES ? 'on' : '') + (EPMAP[r.cle] ? ' pret' : '') + '" data-epres="' + esc(r.cle) + '"'
            + (EPMAP[r.cle] ? ' title="${T("Publication rédigée pour ce réseau")}"' : '') + '>' + esc(r.nom) + '</button>';
        }).join('') + '</div>'
      + '<span class="aide">' + F.largeur + ' &times; ' + F.hauteur + ' · ' + champsDuReseau
      + ((F.diapos && F.diapos[1] > 1) ? ' · ' + F.diapos[0] + '${T(" à ")}' + F.diapos[1] + ' ${T("diapos")}' : '') + '</span></div>';
    h += '<div class="ep-sep"></div>';

    // ── ② L idee ─────────────────────────────────────────────────────────
    h += '<div class="ep-et" id="ep-ia">' + num(2, '${T("Que voulez-vous annoncer ?")}', '');
    if (EPETAT && !pret) {
      h += '<div class="ep-corps"><div class="vide">${T("Aucune clé d’écriture IA n’est enregistrée. Elle se pose dans Configuration ▸ Clés API.")}</div></div>';
    } else {
      var valProd = EP.carrousel ? ('cat:' + EP.carrousel) : EP.produitId;
      var selProd = '<div><label for="ep-prod">${T("Produit ou carrousel")}</label><select id="ep-prod">'
        + '<option value="">${T("— aucun produit —")}</option>'
        + ((EPD.categories || []).length
            ? '<optgroup label="${T("Carrousel d’une collection (5 produits)")}">' + EPD.categories.map(function(c){
                var n = epProduitsCat(c).length;
                return n >= 2 ? '<option value="cat:' + esc(c) + '"' + (valProd === 'cat:' + c ? ' selected' : '') + '>'
                  + '${T("Carrousel · ")}' + esc(c) + ' (' + n + ')</option>' : '';
              }).join('') + '</optgroup>'
            : '')
        + '<optgroup label="${T("Un produit")}">' + (EPD.produits || []).map(function(p){
            return '<option value="' + esc(p.id) + '"' + (valProd === p.id ? ' selected' : '') + '>' + esc(p.nom + (p.categorie ? ' · ' + p.categorie : '')) + '</option>';
          }).join('') + '</optgroup></select></div>';
      h += '<div class="ep-corps">' + epVueRecy() + '<div class="ep-ligne">' + selProd
        + '<div><label for="ep-but">${T("L’idée, en une phrase")}</label>'
        + '<input id="ep-but" value="' + esc(EPSAISIE.but) + '" placeholder="${T("ex. la coupe et la matière de ce manteau, pour l’automne")}"></div>'
        + '<button type="button" class="prim ep-go" id="ep-go"' + (EPOCC ? ' disabled' : '') + '>'
        + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/></svg>'
        + (EPOCC ? '${T("Rédaction…")}' : '${T("Rédiger")}') + '</button></div>'
        + '<div class="ep-sous"><label class="ep-tous"><input type="checkbox" id="ep-tous"' + (EPSAISIE.tous ? ' checked' : '') + '> ${T("Rédiger pour les 4 réseaux d’un geste")}</label>'
        + '<span>' + esc(epSousBudget()) + '</span>'
        + (EPMODE === 'avance'
            ? '<button type="button" class="ep-lien" id="ep-simple">${T("Masquer les options ▴")}</button>'
            : '<button type="button" class="ep-lien" id="ep-avance">${T("Ton, langue et consignes ▾")}</button>')
        + '</div>';
      if (EPMODE === 'avance') {
        h += '<div class="ep-g3">'
          + epChoix('ep-ton', '${T("Ton")}', [['chaleureux', '${T("Chaleureux")}'], ['elegant', '${T("Élégant")}'],
              ['enjoue', '${T("Enjoué")}'], ['urgent', '${T("Pressant")}']], EPSAISIE.ton)
          + epChoix('ep-langue', '${T("Langue")}', [['fr', '${T("Français")}'], ['en', '${T("Anglais")}']], EPSAISIE.langue)
          + '<div><label for="ep-plus">${T("Consignes supplémentaires")}</label>'
          + '<input id="ep-plus" value="' + esc(EPSAISIE.plus) + '" placeholder="${T("ex. viser la recherche « manteau de laine Québec »")}"></div>'
          + '</div>';
      }
      h += '</div>';
    }
    h += '</div><div class="ep-sep"></div>';

    // ── ③ Le texte, entierement modifiable ────────────────────────────────
    h += '<div class="ep-et ep-texte">' + num(3, '${T("Le texte")}', '') + '<div class="ep-corps">';
    /* ⚠ LA BANDE DES DIAPOS N APPARAIT QUE LA OU IL Y EN A PLUSIEURS. Sur
       Pinterest, un bandeau << Diapo 1 sur 1 >> avec un bouton << ajouter >>
       ferait croire qu on peut publier une suite la ou le reseau n en veut pas. */
    if (multi) {
      h += '<div class="bqbar">'
        + (EP.diapos || []).map(function(d, i){
            return '<button class="mini' + (i === EP.iDia ? ' actif' : '') + '" data-epdia="' + i + '">' + (i + 1) + '</button>';
          }).join('')
        + ((EP.diapos || []).length < F.diapos[1] ? '<button class="mini" id="ep-dia-plus" title="${T("Ajouter une diapo")}">+</button>' : '')
        + ((EP.diapos || []).length > 1 ? '<button class="mini" id="ep-dia-moins" title="${T("Retirer cette diapo")}">✕</button>' : '')
        + '<span class="aide" style="margin-left:auto">${T("Diapo ")}' + (EP.iDia + 1) + '${T(" sur ")}' + (EP.diapos || []).length + '</span></div>';
    }
    h += '<span class="ep-grp">${T("Sur l’image")}</span><div class="ep-g3">'
      + epChamp('sur', '${T("Sur-titre")}', 0, false)
      + epChamp('gros', '${T("Accroche")}', 0, false)
      + epChamp('sous', '${T("Précision")}', 0, false)
      + '</div>';
    /* ⚠ LE TITRE N EXISTE QUE CHEZ PINTEREST, ET LE LIEN DISPARAIT LA OU IL NE CLIQUE PAS
       (Instagram ne rend aucune adresse cliquable dans une legende). La fiche du reseau le dit. */
    /* (lot 2) Le lien suivi se coche sur la ligne du groupe : pas de rangée de plus. */
    h += '<div class="ep-grpl"><span class="ep-grp">${T("La publication")}</span>'
      + (F.lienCliquable ? '<label class="ep-suivi" title="${T("Clics et ventes de cette publication mesurés dans Performances")}"><input type="checkbox" id="ep-suivi"' + (EPSAISIE.suivi ? ' checked' : '') + '> ${T("Lien suivi (clics et ventes)")}</label>' : '')
      + '</div><div class="ep-g2">'
      + (F.titre ? epChamp('titre', '${T("Titre de l’épingle")}', F.titre, false) : '')
      + (F.lienCliquable ? epChamp('lien', '${T("Lien de destination")}', 0, false) : '')
      + epChamp('description', F.cle === 'pinterest' ? '${T("Description (elle sert à être trouvée)")}' : '${T("Texte de la publication")}', F.description, true)
      + epChamp('alt', '${T("Texte de remplacement de l’image")}', 500, true)
      + '</div>';
    if (!F.lienCliquable) h += '<div class="ep-note">${T("Ce réseau ne rend pas les liens cliquables : mettez l’adresse dans la bio du compte.")}</div>';

    h += epVueMots(F);
    h += '</div></div></div>';

    // ── L apercu, au format que CE reseau-la montre, et UN geste principal ──
    var ab = (EP.variantes || []).length === 2
      ? '<div class="ep-ab"><span>${T("Accroche à tester")}</span><div class="ed-seg">'
        + '<button type="button" class="' + (EP.ab ? '' : 'on') + '" data-epab="0" title="' + esc(EP.variantes[0]) + '">A</button>'
        + '<button type="button" class="' + (EP.ab ? 'on' : '') + '" data-epab="1" title="' + esc(EP.variantes[1]) + '">B</button></div></div>'
      : '';
    h += '<div class="cd"><div class="ep-apercu">' + ab + '<div class="epvue" id="ep-vue" style="aspect-ratio:' + F.largeur + '/' + F.hauteur + '"></div>'
      + '<div class="epinfo">' + F.largeur + ' &times; ' + F.hauteur + ' px' + (EP.scene ? ' · ${T("photo mise en scène par l’IA")}' : '') + '</div>'
      + epVueScene() + '</div>'
      + '<button type="button" class="prim ep-enr" id="ep-enr"' + (EPIMG ? '' : ' disabled') + '>'
      + (Object.keys(EPMAP).length > 1 ? ('${T("Enregistrer les ")}' + Object.keys(EPMAP).length + '${T(" publications")}') : '${T("Enregistrer la publication")}')
      + ((EP.variantes || []).length === 2 ? '${T(" (A et B)")}' : '') + '</button>'
      + '<div class="ep-2"><button type="button" id="ep-copier">${T("Copier le texte")}</button>'
      + '<button type="button" id="ep-dossier">${T("Dossier des exports")}</button></div>'
      /* ⚠⚠ L ENVOI PAR COURRIEL N EST PAS UN CONFORT, C EST LE SEUL PONT VERS LE TELEPHONE :
         Instagram et TikTok ne se publient pas depuis un bureau. */
      + '<div class="epenv eppub"><div class="ep-pubt"><b>${T("Publier")}</b>'
      + '<div class="ed-seg"><button type="button" class="' + (EPPUB === 'planifier' ? 'on' : '') + '" data-eppub="planifier">${T("Planifier")}</button>'
      + '<button type="button" class="' + (EPPUB === 'courriel' ? 'on' : '') + '" data-eppub="courriel">${T("Courriel")}</button>'
      + '<button type="button" class="' + (EPPUB === 'video' ? 'on' : '') + '" data-eppub="video">${T("Vidéo")}</button></div></div>'
      + (EPPUB === 'video' ? epVueVideo() : EPPUB === 'planifier' ? epVuePlanifier()
        : ('<div class="ep-quand" style="grid-template-columns:minmax(0,1fr) auto"><input id="ep-a" type="email" aria-label="${T("Vers le téléphone")}" value="' + esc((EPD && EPD.courrielDefaut) || '') + '" placeholder="${T("votre@courriel.com")}"'
          + ((EPD && EPD.resendPret === false) ? ' disabled' : '') + '>'
          + '<button type="button" id="ep-envoi"' + ((EPIMG && !EPENVOI && !(EPD && EPD.resendPret === false)) ? '' : ' disabled') + '>${T("Envoyer")}</button></div>'
          + ((EPD && EPD.resendPret === false)
              ? '<div class="epinfo">${T("Aucune clé Resend : l’envoi de courriel n’est pas configuré.")}</div>'
              : '')))
      + '</div>'
      + '<textarea id="ep-presse" aria-hidden="true" tabindex="-1" style="position:absolute;left:-9999px;top:0;width:1px;height:1px"></textarea>'
      + '</div></div>';
    return h;
  }

  /* (2026-11-22, lot 1) LES MOTS-CLICS : des pastilles qu'on retire d'un clic, un champ pour en ajouter, et une rangée de
     propositions — la saison, puis ceux qu'on a déjà employés. Pinterest n'en affiche pas le croisillon : ce sont des
     mots de recherche. */
  function epVueMots(F){
    var pin = F.cle === 'pinterest';
    var l = EP.motsCles || [];
    var h = '<span class="ep-grp">' + (pin ? '${T("Mots de recherche")}' : '${T("Mots-clics")}') + '</span><div class="ep-mots">'
      + l.map(function(m, i){
          return '<span class="ep-mot">' + esc(pin ? m : ('#' + m)) + '<button type="button" data-epmotx="' + i + '" aria-label="${T("Retirer")}" title="${T("Retirer")}">✕</button></span>';
        }).join('')
      + '<input id="ep-mot-plus" value="' + esc(EPMOT) + '" placeholder="${T("+ ajouter (Entrée)")}" aria-label="${T("Ajouter un mot-clic")}"></div>';
    var deja = {}; l.forEach(function(m){ deja[String(m).toLowerCase()] = 1; });
    var prop = [];
    ((EPD && EPD.motsClesHist) || []).concat((EPD && EPD.motsClesSaison) || []).forEach(function(m){
      if (!deja[m] && prop.indexOf(m) < 0) prop.push(m);
    });
    prop = prop.slice(0, 9);
    if (prop.length) {
      h += '<div class="ep-prop"><span>${T("Proposés :")}</span>' + prop.map(function(m){
        return '<button type="button" data-epmotadd="' + esc(m) + '">' + esc(pin ? m : ('#' + m)) + '</button>';
      }).join('') + '</div>';
    }
    return h;
  }
  /* (lot 2) LE RECYCLAGE : de retour en stock (une publication retenue pour rupture), ou ancien succès. « Réécrire »
     prépare une rédaction neuve sur le même produit, avec ses mots-clics ; « Republier » relâche la retenue telle quelle. */
  function epVueRecy(){
    if (!RECY || !RECY.length) return '';
    return '<div class="ep-recy"><span>${T("À recycler :")}</span>' + RECY.map(function(x, i){
      return '<span class="it" title="' + esc(x.texte || '') + '">' + (x.sorte === 'retour' ? '${T("De retour · ")}' : '${T("Succès · ")}') + esc(x.produit)
        + (x.sorte === 'succes' ? ' (' + (x.ventes ? x.ventes + ' ${T("ventes")}' : x.clics + ' ${T("clics")}') + ')' : '')
        + '<button type="button" data-recy="' + i + '">${T("Réécrire")}</button>'
        + (x.sorte === 'retour' ? '<button type="button" data-recyrel="' + i + '">${T("Republier")}</button>' : '') + '</span>';
    }).join('') + '</div>';
  }
  function epMotAjouter(v){
    var m = String(v || '').replace(/^#+/, '').trim().toLowerCase().replace(/\\s+/g, '');
    if (!m) return false;
    EP.motsCles = EP.motsCles || [];
    if (EP.motsCles.indexOf(m) >= 0) return false;
    EP.motsCles.push(m);
    return true;
  }

  /* (lot 2) LE CALENDRIER DE PUBLICATION : la date et l'heure (par défaut, le prochain « meilleur moment »), les moments
     proposés d'après les ventes, et « Planifier ». Les réseaux par l'API (Facebook, Instagram, Pinterest) partent seuls à
     l'heure ; TikTok reste un rappel dans le calendrier. */
  function epVuePlanifier(){
    var M = (EPD && EPD.moments && EPD.moments.moments) || [];
    if (!EPQD && M[0]) { EPQD = M[0].quand.slice(0, 10); EPQH = M[0].quand.slice(11, 16); }
    var JS = ['${T("dim.")}', '${T("lun.")}', '${T("mar.")}', '${T("mer.")}', '${T("jeu.")}', '${T("ven.")}', '${T("sam.")}'];
    var nb = Object.keys(EPMAP).length > 1 ? Object.keys(EPMAP).length : 1;
    var h = '<div class="ep-quand"><input type="date" id="ep-qd" value="' + esc(EPQD) + '" aria-label="${T("Date")}">'
      + '<input type="time" id="ep-qh" value="' + esc(EPQH) + '" aria-label="${T("Heure")}">'
      + '<button type="button" class="prim" id="ep-plan"' + (EPIMG && !EPENVOI ? '' : ' disabled') + '>${T("Planifier")}' + (nb > 1 ? ' (' + nb + ')' : '') + '</button></div>';
    if (M.length) {
      h += '<div class="ep-mom"><span>' + (EPD.moments.d_apres_ventes ? '${T("Meilleurs moments (vos ventes) :")}' : '${T("Moments conseillés :")}') + '</span>'
        + M.map(function(m){
            return '<button type="button" data-epmom="' + esc(m.quand) + '">' + JS[m.jour] + ' ' + m.heure + ' h</button>';
          }).join('') + '</div>';
    }
    return h;
  }
  // Le texte qu'on colle — le même que « Copier le texte », avec le lien donné.
  function epTexteCollable(F, lien){
    var clics = (F.cle === 'pinterest') ? '' : (EP.motsCles || []).map(function(m){ return '#' + m; }).join(' ');
    return [EP.titre, EP.titre ? '' : null, EP.description, clics ? '' : null, clics,
      F.lienCliquable ? '' : null, F.lienCliquable ? lien : null]
      .filter(function(x){ return x !== null; }).join('\\n');
  }
  function epPlusJours(qd, qh, n){
    var d = new Date(qd + 'T' + qh); d.setDate(d.getDate() + n);
    var z = function(x){ return (x < 10 ? '0' : '') + x; };
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes());
  }
  /* PLANIFIER : chaque réseau rédigé, et pour chacun A puis B (B deux jours plus tard, même heure — publier les deux
     le même jour ferait doublon dans le fil). Chaque publication reçoit son lien suivi, son image et sa date. */
  function epPlanifier(){
    var qd = (document.getElementById('ep-qd') || {}).value || '', qh = (document.getElementById('ep-qh') || {}).value || '';
    if (!qd || !qh) { dire('${T("Choisissez une date et une heure.")}', 'att'); return; }
    if (Date.parse(qd + 'T' + qh) < Date.now() - 60000) { dire('${T("Cette heure est déjà passée.")}', 'att'); return; }
    if (EPENVOI) return;
    var garderRes = EPRES, garderEP = EP;
    var cles = Object.keys(EPMAP).length > 1 ? Object.keys(EPMAP) : [EPRES];
    var pubId = 'p' + Date.now().toString(36);
    var taches = [];
    cles.forEach(function(cle){
      var m = (cles.length > 1) ? EPMAP[cle] : EP;
      ((m.variantes || []).length === 2 ? [0, 1] : [-1]).forEach(function(vi){ taches.push({ cle: cle, m: m, vi: vi }); });
    });
    var faits = 0, retenues = 0, rates = [];
    EPENVOI = true; epMajBoutons(); dire('${T("Planification…")}');
    var fin = function(){
      EPENVOI = false; EPRES = garderRes; EP = garderEP;
      if (EP.variantes && EP.variantes.length === 2) epDia0Gros(EP, EP.ab || 0);
      appeler('nl:epingleNoter', [{ motsCles: EP.motsCles || [], reseau: EPRES }]);
      dessiner();
      dire(faits ? (faits + ' ' + szPl(faits, '${T("publication planifiée")}', '${T("publications planifiées")}')
          + (retenues ? ('${T(" — ")}' + retenues + ' ' + szPl(retenues, '${T("retenue (produit en rupture)")}', '${T("retenues (produit en rupture)")}')) : '')
          + (rates.length ? ('${T(" — en échec : ")}' + rates.join(', ')) : ''))
        : ('${T("Rien n’a été planifié : ")}' + (rates.join(', ') || '?')), (faits && !rates.length) ? 'bon' : 'att');
    };
    var suivante = function(){
      var t = taches.shift();
      if (!t) { fin(); return; }
      EPRES = t.cle; EP = t.m;
      if (t.vi >= 0) epDia0Gros(EP, t.vi);
      var F = epFiche();
      var quand = t.vi === 1 ? epPlusJours(qd, qh, 2) : (qd + 'T' + qh);
      var gros = (EP.diapos && EP.diapos[0] && EP.diapos[0].gros) || '';
      var titre = EP.titre || gros || '${T("Publication IA")}';
      var var_ = t.vi >= 0 ? (t.vi ? 'B' : 'A') : '';
      var prod = EP.produitId || (EP.diapos && EP.diapos[0] && EP.diapos[0].produitId) || '';
      var lienP = (EPSAISIE.suivi && F.lienCliquable && EP.lien)
        ? appeler('sociaux:liens', [[{ url: EP.lien, reseau: F.cle, variante: var_, pub: pubId, produit: prod || EP.carrousel || '', titre: titre + (var_ ? ' (' + var_ + ')' : '') }]])
        : Promise.resolve(null);
      lienP.then(function(rl){
        var L = (rl && rl.ok && rl.liens && rl.liens[0]) ? rl.liens[0] : null;
        var lien = L ? L.court : EP.lien;
        epPeindreTout(F.cle, function(images){
          appeler('sociaux:planifier', [{ reseaux: [F.cle], contenu: epTexteCollable(F, lien),
            image: images[0] ? images[0].dataUrl : '', quand: quand, produitId: prod, lien: lien, lienCode: L ? L.code : '',
            motsCles: EP.motsCles || [], variante: var_, pub: pubId, titre: titre }]).then(function(r){
            if (r && r.ok) { faits++; if (r.retenue) retenues++; }
            else rates.push(F.nom + (var_ ? ' ' + var_ : '') + ' (' + expliquer(r) + ')');
            suivante();
          });
        });
      });
    };
    suivante();
  }

  /* (lot 3) LA MISE EN SCÈNE IA : le vêtement de la photo du produit, posé dans un décor (studio, saison, fêtes, ville),
     au format du réseau. Le prix est sur le bouton ; rien n'est attaché au produit. */
  function epVueScene(){
    var p = epProduit() || (EP.diapos && EP.diapos[0] && EP.diapos[0].produitId ? epProduitPar(EP.diapos[0].produitId) : null);
    var amb = [['studio', '${T("Studio ivoire")}'], ['automne', '${T("Automne")}'], ['hiver', '${T("Hiver")}'], ['printemps', '${T("Printemps")}'],
      ['ete', '${T("Été")}'], ['fetes', '${T("Fêtes")}'], ['urbain', '${T("Vieux-Montréal")}']];
    return '<div class="ep-scene"><select id="ep-amb" aria-label="${T("Ambiance de la mise en scène")}">' + amb.map(function(a){
        return '<option value="' + a[0] + '"' + (a[0] === EPAMB ? ' selected' : '') + '>' + a[1] + '</option>'; }).join('') + '</select>'
      + '<button type="button" id="ep-scene"' + ((!p || !p.photo || EPSCOCC) ? ' disabled' : '')
      + ' title="' + (p && p.photo ? '${T("Le vêtement reste identique ; seul le décor change. Environ 0,04 $ l’image.")}' : '${T("Choisissez d’abord un produit avec une photo.")}') + '">'
      + (EPSCOCC ? '${T("Mise en scène…")}' : '${T("Mise en scène IA · 0,04 $")}') + '</button>'
      + (EP.scene ? '<button type="button" class="ep-lien" id="ep-scene-x">${T("Revenir à la photo d’origine")}</button>' : '')
      + '</div>';
  }
  /* (lot 3) LA VIDÉO COURTE (5 s, pour TikTok et les Reels) : le moteur vidéo de la fiche produit, lancé sur la mise en
     scène si elle existe, sinon sur la photo du produit. */
  function epVueVideo(){
    var p = epProduit() || (EP.diapos && EP.diapos[0] && EP.diapos[0].produitId ? epProduitPar(EP.diapos[0].produitId) : null);
    if (!p) return '<div class="ep-vid">${T("Choisissez un produit : la vidéo part de sa photo (ou de la mise en scène).")}</div>';
    var v = EPVID || {};
    var h = '<div class="ep-vid">';
    if (v.etat === 'en_cours') {
      h += '<div>' + '${T("Fabrication en cours")}' + (v.position != null ? ' · ${T("place en file : ")}' + v.position : '') + '${T(" — 1 à 3 minutes. Vous pouvez continuer ailleurs.")}</div>';
    } else if (v.etat === 'prete') {
      h += '<div>${T("La vidéo de 5 s est prête (sans son). Elle est aussi proposée dans la fiche du produit.")}</div>'
        + '<div class="ligne"><button type="button" class="prim" id="ep-vid-enr">${T("Enregistrer la vidéo (.mp4)")}</button></div>';
    } else {
      if (v.etat === 'echec') h += '<div>${T("La dernière vidéo a échoué : ")}' + esc(v.erreur || '') + '</div>';
      h += '<div class="ligne"><button type="button" class="prim" id="ep-vid-go">${T("Créer la vidéo 5 s · 0,42 $")}</button>'
        + '<span>' + (EP.scene ? '${T("à partir de la mise en scène")}' : '${T("à partir de la photo du produit")}') + '</span></div>';
    }
    return h + '</div>';
  }
  function epVideoSonder(){
    clearTimeout(EPVIDT); EPVIDT = null;
    var p = epProduit() || (EP && EP.diapos && EP.diapos[0] && EP.diapos[0].produitId ? epProduitPar(EP.diapos[0].produitId) : null);
    if (!p || EPPUB !== 'video' || ONGLET !== 'epingle') return;
    appeler('sociaux:videoEtat', [p.id]).then(function(r){
      var avant = EPVID && EPVID.etat;
      EPVID = (r && r.ok) ? r : null;
      if (EPPUB === 'video' && ONGLET === 'epingle' && (!avant || avant !== (EPVID && EPVID.etat) || (EPVID && EPVID.etat === 'en_cours'))) dessiner();
      if (EPVID && EPVID.etat === 'en_cours') EPVIDT = setTimeout(epVideoSonder, 8000);
    });
  }
  function epVideoLancer(forcer){
    var p = epProduit() || (EP.diapos && EP.diapos[0] && EP.diapos[0].produitId ? epProduitPar(EP.diapos[0].produitId) : null);
    if (!p) return;
    dire('${T("Lancement de la vidéo…")}');
    appeler('sociaux:videoLancer', [p.id, EP.scene || '', 0.42, !!forcer]).then(function(r){
      if (r && r.ok) { dire('${T("Vidéo lancée : 1 à 3 minutes.")}', 'bon'); EPVID = { etat: 'en_cours' }; dessiner(); EPVIDT = setTimeout(epVideoSonder, 8000); return; }
      if (r && r.motif === 'avertir') {
        szConfirmer({ prudent: true, titre: '${T("Une autre vidéo pour ce produit ?")}',
          texte: '${T("Ce produit a déjà des vidéos générées. Chacune est facturée.")}',
          details: [['${T("Déjà faites")}', String(r.deja || 0)], ['${T("Coût")}', szArgent(0.42)]],
          oui: '${T("Créer quand même")}' }).then(function(ok){ if (ok) epVideoLancer(true); });
        return;
      }
      dire(r && r.motif === 'limite' ? '${T("Limite atteinte : 3 vidéos en 24 heures pour ce produit.")}'
        : (r && r.motif === 'deja_en_cours' ? '${T("Une vidéo de ce produit est déjà en cours.")}' : expliquer(r)), 'err');
    });
  }

  function epSousBudget(){
    if (!EPETAT || !EPETAT.budget) return '';
    var p = Number(EPETAT.budget.plafond || 0), d = Number(EPETAT.budget.depense || 0);
    if (!p) return szArgent(d) + ' ${T(" ce mois-ci (aucun plafond)")}';
    return szArgent(d) + ' ${T(" sur ")}' + szArgent(p) + ' ${T(" ce mois-ci")}';
  }

  function epExpliquer(r){
    var m = (r && (r.motif || r.error)) || '';
    if (m === 'budget') return r.error || '${T("Le plafond mensuel d’écriture IA est atteint. Il se règle dans Configuration ▸ Clés API.")}';
    if (m === 'sans_but') return '${T("Dites d’abord ce qu’il faut annoncer.")}';
    if (m === 'epingle_vide') return '${T("Le modèle n’a rien produit d’utilisable. Reformulez la demande.")}';
    if (m === 'canevas_teint') return r.detail || '${T("Cette photo ne peut pas être relue pour l’export.")}';
    /* ⚠ LES QUATRE REFUS DE L ENVOI DISENT CHACUN QUOI FAIRE. << Echec de
       l envoi >> pour les quatre ferait chercher la panne dans le reseau alors
       qu il suffit parfois de retirer deux diapos ou de poser une cle. */
    if (m === 'sans_destinataire') return '${T("Indiquez une adresse courriel.")}';
    if (m === 'adresse') return '${T("Cette adresse ne ressemble pas à une adresse courriel : ")}' + esc(r.detail || '');
    if (m === 'resend_absent') return '${T("Aucune clé Resend n’est enregistrée. Elle se pose dans Configuration ▸ Clés API.")}';
    if (m === 'sans_image') return '${T("Aucune image à envoyer.")}';
    if (m === 'trop_lourd') return '${T("Le message est trop lourd (")}' + esc(r.detail || '')
      + '${T("). Retirez des diapos, ou envoyez-les en deux fois.")}';
    if (m === 'envoi') return '${T("L’envoi a échoué : ")}' + esc(r.detail || '');
    if (m === 'json_illisible') return '${T("La réponse du modèle n’a pas pu être lue. Réessayez.")}';
    if (m === 'lecture_seule') return '${T("Vous n’avez pas le droit de composer des publications.")}';
    if (m === 'injoignable') return '${T("La passerelle d’écriture IA est injoignable.")}';
    return (r && r.error) || MOTIFS[m] || '${T("La rédaction a échoué.")}';
  }

  function epRediger(){
    var v = function(id){ var e = document.getElementById(id); return e ? e.value : ''; };
    var but = v('ep-but').trim();
    if (!but) { dire('${T("Dites d’abord ce qu’il faut annoncer.")}', 'att'); return; }
    var p = epProduit();
    var carr = EP.carrousel ? epProduitsCat(EP.carrousel) : [];
    var base = { but: but, ton: v('ep-ton') || 'elegant', langue: v('ep-langue') || 'fr',
      consignesLibres: v('ep-plus') || '',
      motsClesVoulus: (EP.motsCles || []).slice(0, 12),
      produit: p ? { nom: p.nom, categorie: p.categorie, prix: p.prix } : null,
      produits: carr.map(function(x){ return { nom: x.nom, categorie: x.categorie, prix: x.prix }; }) };
    /* (2026-11-22, lot 1) LES QUATRE RÉSEAUX D'UN GESTE : la même demande part quatre fois, en parallèle — chaque réseau
       reçoit SON format et SON ton (le coeur écrit la consigne depuis la fiche du réseau). Le coût est celui de quatre
       rédactions ; il s'affiche à la fin. */
    var cles = EPSAISIE.tous ? (EPD.reseaux || []).map(function(r){ return r.cle; }) : [EPRES];
    var modeleDe = function(r){
      var m = (cles.length > 1 || !EP) ? epVide() : EP;
      m.produitId = EP.produitId; m.carrousel = EP.carrousel;
      m.diapos = (r.diapos && r.diapos.length) ? r.diapos : [{ sur: '', gros: '', sous: '' }];
      if (carr.length >= 2) m.diapos.forEach(function(dd, i){ if (carr[i]) dd.produitId = carr[i].id; });
      m.iDia = 0;
      m.titre = r.titre || ''; m.description = r.description || '';
      m.alt = r.altTexte || ''; m.motsCles = r.motsCles || [];
      m.variantes = r.variantes || []; m.ab = 0;
      /* ⚠ LE LIEN N EST PAS ECRIT PAR L IA. Une adresse inventee par un modele
         menerait quelque part — et sur Pinterest, ou l epingle vit des annees,
         personne ne verifierait jamais. Il vient du catalogue, ou du site. */
      if (p && p.lien) m.lien = p.lien;
      else if (!m.lien) m.lien = EPD.siteUrl || '';
      return m;
    };
    EPOCC = true; dessiner();
    dire(cles.length > 1 ? '${T("Rédaction pour les 4 réseaux — une vingtaine de secondes…")}' : '${T("Rédaction en cours — cela prend une dizaine de secondes.")}');
    var cout = 0, faits = 0, rates = [], restant = cles.length, dernier = null;
    if (cles.length > 1) EPMAP = {};
    cles.forEach(function(cle){
      var d = {}; for (var k in base) d[k] = base[k];
      d.reseau = cle;
      appeler('nl:iaEpingle', [d]).then(function(r){
        if (r && r.ok) {
          faits++; cout += Number(r.cout || 0); dernier = r;
          if (r.budget) { EPETAT = EPETAT || {}; EPETAT.budget = r.budget; EPETAT.clePosee = true; }
          var m = modeleDe(r);
          if (cles.length > 1) EPMAP[cle] = m; else { EP = m; if (Object.keys(EPMAP).length) EPMAP[cle] = m; }
        } else rates.push({ cle: cle, r: r });
        if (--restant > 0) return;
        EPOCC = false;
        if (cles.length > 1 && EPMAP[EPRES]) EP = EPMAP[EPRES];
        else if (cles.length > 1 && faits) { EPRES = Object.keys(EPMAP)[0]; EP = EPMAP[EPRES]; }
        EPIMG = '';
        dessiner();
        if (faits) epDemanderRendu();
        if (!faits) { dire(epExpliquer(rates[0] && rates[0].r), 'err'); return; }
        dire((cles.length > 1 ? (faits + '${T(" publications rédigées sur ")}' + cles.length) : '${T("Publication rédigée")}')
          + (cout ? ' · ' + szArgent(cout) : '')
          + (rates.length ? ('${T(" — en échec : ")}' + rates.map(function(x){ return x.cle; }).join(', ')) : ''),
          rates.length ? 'att' : 'bon');
      });
    });
  }

  /* (2026-11-22, lot 1) ENREGISTRER enregistre TOUT ce qui est rédigé : chaque réseau de EPMAP (ou le seul en cours),
     et pour chacun les deux accroches A et B quand il y en a deux. Un réseau à la fois, une variante à la fois : le
     rendu lit EPRES et EP, qu'on pose puis qu'on rétablit. */
  function epEnregistrer(){
    if (!EPIMG) { dire('${T("Aucune image à enregistrer.")}', 'att'); return; }
    var garderRes = EPRES, garderEP = EP;
    var cles = Object.keys(EPMAP).length > 1 ? Object.keys(EPMAP) : [EPRES];
    var taches = [];
    cles.forEach(function(cle){
      var m = (cles.length > 1) ? EPMAP[cle] : EP;
      var vars = (m.variantes || []).length === 2 ? [0, 1] : [-1];
      vars.forEach(function(vi){ taches.push({ cle: cle, m: m, vi: vi }); });
    });
    var tot = 0, bons = 0;
    var suivante = function(){
      var t = taches.shift();
      if (!t) {
        EPRES = garderRes; EP = garderEP;
        if (EP.variantes && EP.variantes.length === 2) epDia0Gros(EP, EP.ab || 0);
        dire(bons === tot ? ('${T("Enregistré : ")}' + tot + ' ' + szPl(tot, '${T("publication")}', '${T("publications")}') + '${T(" (images et texte)")}')
                          : ('${T("Enregistré partiellement : ")}' + bons + '${T(" sur ")}' + tot), bons === tot ? 'bon' : 'att');
        appeler('nl:epingleNoter', [{ motsCles: EP.motsCles || [], reseau: EPRES }]);
        return;
      }
      EPRES = t.cle; EP = t.m;
      if (t.vi >= 0) epDia0Gros(EP, t.vi);
      tot++;
      epEnregistrerUn(t.vi >= 0 ? (t.vi ? '-B' : '-A') : '', function(ok){ if (ok) bons++; suivante(); });
    };
    suivante();
  }
  // Pose l'accroche A (0) ou B (1) sur la première diapo.
  function epDia0Gros(m, vi){
    if (!m || !m.diapos || !m.diapos.length || !(m.variantes || [])[vi]) return;
    m.diapos[0].gros = m.variantes[vi];
  }
  function epEnregistrerUn(suffixe, fini){
    /* ⚠⚠ L IMAGE ET SON TEXTE PARTENT ENSEMBLE, EN DEUX FICHIERS D UN SEUL
       GESTE. Une publication sans son texte est a moitie faite : il faudrait
       revenir le recopier a la main au moment de la deposer sur le reseau, et
       c est exactement la ou l on colle n importe quoi pour en finir.
       ⚠ LE NOM DU FICHIER PORTE LE RESEAU : trois epingles du meme jour dans le
       meme dossier, et l on ne sait plus laquelle va ou. */
    var F = epFiche();
    var base = F.cle + '-' + new Date().toISOString().slice(0, 10) + '-'
      + String(Date.now()).slice(-5) + (suffixe || '');
    /* ⚠ LE TEXTE EXPORTE EST CELUI QU ON COLLE, PAS UNE FICHE. Les mots-clics
       sont donc DANS le texte, a la fin — comme ils doivent l etre sur le
       reseau — et non sur une ligne intitulee. Le reste (lien, texte de
       remplacement) vient apres une separation, pour ne pas etre colle par
       megarde dans la legende. */
    var clics = (EP.motsCles || []).length
      ? (F.cle === 'pinterest' ? '' : EP.motsCles.map(function(m){ return '#' + m; }).join(' '))
      : '';
    var texte = [EP.titre, EP.titre ? '' : null, EP.description, clics ? '' : null, clics,
      '', '---',
      F.lienCliquable ? ('${T("Lien : ")}' + EP.lien) : '${T("Lien : à mettre dans la bio du compte")}',
      '${T("Texte de remplacement : ")}' + EP.alt,
      (F.cle === 'pinterest' && (EP.motsCles || []).length)
        ? ('${T("Mots de recherche : ")}' + EP.motsCles.join(', ')) : ''
    ].filter(function(x){ return x !== '' && x !== null; }).join('\\n');
    dire('${T("Enregistrement…")}');
    epPeindreTout(base, function(images, rates){
      if (!images.length) { fini(false); return; }
      var faites = 0, restant = images.length;
      images.forEach(function(im){
        P.enregistrerExport(im.nom, im.dataUrl).then(function(rr){
          if (rr && rr.ok) faites++;
          if (--restant > 0) return;
          P.enregistrerExport(base + '.txt', texte).then(function(r2){
            var n = (EP.diapos || []).length;
            fini(faites === n && !rates && r2 && r2.ok);
          });
        });
      });
    });
  }

  /* ⚠⚠ UNE SEULE ROUTINE PEINT LA SUITE, POUR L EXPORT COMME POUR LE COURRIEL.
     Les deux ont besoin de TOUTES les diapos — l apercu, lui, n en rend qu une.
     Ecrire la boucle deux fois, c etait la certitude qu un jour l export en
     sorte six et le courriel cinq, sans que rien ne s en plaigne.
     ⚠ Numerotees sur 2 chiffres : sans ca, le dossier range 10 avant 2. */
  function epPeindreTout(base, apres){
    var n = (EP.diapos || []).length;
    var images = [], rates = 0, reste = n;
    if (!n) { apres([], 0); return; }
    var poser = function(i, dataUrl){
      if (dataUrl) {
        images.push({ i: i, nom: base + (n > 1 ? ('-' + (i < 9 ? '0' : '') + (i + 1)) : '') + '.png',
                      dataUrl: dataUrl });
      } else { rates++; }
      if (--reste > 0) return;
      // Remises dans l ordre : les rendus reviennent comme ils veulent.
      images.sort(function(a, b){ return a.i - b.i; });
      apres(images, rates);
    };
    for (var i = 0; i < n; i++) {
      (function(k){
        appeler('nl:epingleRendu', [epModeleRendu(k)]).then(function(r){
          poser(k, (r && r.ok && r.image) ? r.image : '');
        });
      })(i);
    }
  }

  function epEnvoyer(){
    var ch = document.getElementById('ep-a');
    var a = ch ? String(ch.value || '').trim() : '';
    if (!a) { dire('${T("Indiquez une adresse courriel.")}', 'att'); return; }
    var F = epFiche();
    var base = F.cle + '-' + new Date().toISOString().slice(0, 10);
    var clics = (F.cle === 'pinterest') ? ''
      : (EP.motsCles || []).map(function(m){ return '#' + m; }).join(' ');
    /* ⚠ LE TEXTE ENVOYE EST CELUI QU ON COLLERA, exactement — c est un bloc a
       copier d un geste sur le telephone, pas une fiche a relire. */
    var texte = [EP.titre, EP.titre ? '' : null, EP.description,
      clics ? '' : null, clics,
      F.lienCliquable ? '' : null, F.lienCliquable ? EP.lien : null]
      .filter(function(x){ return x !== null; }).join('\\n');
    if (EPENVOI) return;
    EPENVOI = true; epMajBoutons();
    dire('${T("Préparation des images…")}');
    epPeindreTout(base, function(images, rates){
      if (!images.length) { EPENVOI = false; epMajBoutons(); dire('${T("Aucune image à envoyer.")}', 'err'); return; }
      dire('${T("Envoi…")}');
      appeler('nl:publicationCourriel', [{ reseau: F.cle, a: a, texte: texte,
        note: EP.alt || '', images: images }]).then(function(r){
        EPENVOI = false; epMajBoutons();
        if (r && r.ok) {
          appeler('nl:epingleNoter', [{ motsCles: EP.motsCles || [], reseau: F.cle }]);
          // dire() ecrit en texte brut : l adresse s y pose telle quelle (2026-10-25, audit — esc y affichait « &amp; »).
          dire('${T("Envoyé à ")}' + a + ' ${T("· ")}' + r.images + ' ' + szPl(r.images, '${T("image")}', '${T("images")}')
            + (rates ? (' ${T(" — ")}' + rates + ' ' + szPl(rates, '${T("non rendue")}', '${T("non rendues")}')) : ''),
            rates ? 'att' : 'bon');
        } else dire(epExpliquer(r), 'err');
      });
    });
  }

  function epCopier(){
    var ta = document.getElementById('ep-presse');
    if (!ta) return;
    /* ⚠ ON COPIE CE QUI SE COLLE, ET RIEN D AUTRE. Le presse-papiers sert a
       deposer la legende sur le reseau : y glisser le texte de remplacement ou
       une etiquette << Lien : >> ferait coller ces mots-la dans la publication.
       Le LIEN n y entre que la ou il clique. */
    var F = epFiche();
    var clics = (F.cle === 'pinterest') ? ''
      : (EP.motsCles || []).map(function(m){ return '#' + m; }).join(' ');
    ta.value = [EP.titre, EP.titre ? '' : null, EP.description,
      clics ? '' : null, clics,
      F.lienCliquable ? '' : null, F.lienCliquable ? EP.lien : null]
      .filter(function(x){ return x !== null; }).join('\\n');
    ta.select();
    // execCommand ET NON navigator.clipboard : la fenetre est chargee en data:,
    // son origine est nulle, donc l API moderne du presse-papiers y est refusee.
    var fait = false;
    try { fait = document.execCommand('copy'); } catch (e) { fait = false; }
    dire(fait ? '${T("Texte de la publication copié.")}' : '${T("Copie refusée — utilisez Ctrl+C.")}',
      fait ? 'bon' : 'att');
  }

  function brancherEpingle(){
    var b;
    /* ⚠ CHANGER DE RESEAU NE JETTE PAS CE QUI EST ECRIT. On garde le modele et
       l on redemande seulement l image au bon format : la meme annonce sert aux
       trois, et c est tout l interet d un choix de sortie plutot que de trois
       outils. Le texte, lui, se reecrit d un clic sur << Rédiger >> si l on veut
       qu il colle vraiment aux usages du reseau choisi. */
    var zres = document.getElementById('corps');
    (zres ? zres.querySelectorAll('[data-epres]') : []).forEach(function(el){
      el.onclick = function(){
        var cle = el.getAttribute('data-epres');
        if (cle === EPRES) return;
        EPRES = cle; EPIMG = '';
        // (lot 1) Un réseau rédigé à part garde SA publication.
        if (EPMAP[cle]) EP = EPMAP[cle];
        dessiner();
        epDemanderRendu();
      };
    });
    // La bande des diapos : changer, ajouter, retirer.
    var zdia = document.getElementById('corps');
    (zdia ? zdia.querySelectorAll('[data-epdia]') : []).forEach(function(el){
      el.onclick = function(){
        var i = Number(el.getAttribute('data-epdia'));
        if (i === EP.iDia) return;
        EP.iDia = i; EPIMG = ''; dessiner(); epDemanderRendu();
      };
    });
    b = document.getElementById('ep-dia-plus');
    if (b) b.onclick = function(){
      EP.diapos.push({ sur: '', gros: '', sous: '' });
      EP.iDia = EP.diapos.length - 1; EPIMG = ''; dessiner(); epDemanderRendu();
    };
    b = document.getElementById('ep-dia-moins');
    if (b) b.onclick = function(){
      /* ⚠ ON NE DESCEND JAMAIS SOUS UNE DIAPO : une publication sans image n est
         pas une publication, et l ecran n aurait plus rien a montrer. Le bouton
         disparait deja a une seule, mais la garde est ecrite ici aussi — un
         bouton qu on croit absent revient toujours un jour. */
      if (EP.diapos.length <= 1) return;
      EP.diapos.splice(EP.iDia, 1);
      if (EP.iDia >= EP.diapos.length) EP.iDia = EP.diapos.length - 1;
      EPIMG = ''; dessiner(); epDemanderRendu();
    };
    b = document.getElementById('ep-simple');
    if (b) b.onclick = function(){ EPMODE = 'simple'; dessiner(); };
    b = document.getElementById('ep-avance');
    if (b) b.onclick = function(){ EPMODE = 'avance'; dessiner(); };
    b = document.getElementById('ep-go');
    if (b) b.onclick = epRediger;
    b = document.getElementById('ep-tous');
    if (b) b.onchange = function(){ EPSAISIE.tous = !!this.checked; };
    // (lot 2) Lien suivi, planification, recyclage.
    b = document.getElementById('ep-suivi');
    if (b) b.onchange = function(){ EPSAISIE.suivi = !!this.checked; };
    b = document.getElementById('ep-plan');
    if (b) b.onclick = epPlanifier;
    ['ep-qd', 'ep-qh'].forEach(function(k){ var e = document.getElementById(k); if (e) e.onchange = function(){ if (k === 'ep-qd') EPQD = e.value; else EPQH = e.value; }; });
    var zp = document.getElementById('corps');
    (zp ? zp.querySelectorAll('[data-eppub]') : []).forEach(function(el){
      el.onclick = function(){ EPPUB = el.getAttribute('data-eppub'); dessiner(); if (EPPUB === 'video') epVideoSonder(); };
    });
    // (lot 3) Mise en scène IA, vidéo courte.
    b = document.getElementById('ep-amb');
    if (b) b.onchange = function(){ EPAMB = this.value; };
    b = document.getElementById('ep-scene');
    if (b) b.onclick = function(){
      var p = epProduit() || (EP.diapos && EP.diapos[0] && EP.diapos[0].produitId ? epProduitPar(EP.diapos[0].produitId) : null);
      if (!p || EPSCOCC) return;
      EPSCOCC = true; dessiner(); dire('${T("Mise en scène en cours — une quinzaine de secondes…")}');
      appeler('sociaux:miseEnScene', [p.id, EPAMB, EPRES]).then(function(r){
        EPSCOCC = false;
        if (r && r.ok && r.image) { EP.scene = r.image; EPIMG = ''; dessiner(); epDemanderRendu(); dire('${T("Mise en scène prête : ")}' + szArgent(r.cout || 0.04), 'bon'); return; }
        dessiner();
        dire(r && r.motif === 'photo_absente' ? '${T("Ce produit n’a pas de photo à mettre en scène.")}'
          : (r && r.motif === 'droit' ? '${T("Votre rôle ne permet pas de traiter les photos.")}' : expliquer(r)), 'err');
      });
    };
    b = document.getElementById('ep-scene-x');
    if (b) b.onclick = function(){ EP.scene = ''; EPIMG = ''; dessiner(); epDemanderRendu(); };
    b = document.getElementById('ep-vid-go');
    if (b) b.onclick = function(){ epVideoLancer(false); };
    b = document.getElementById('ep-vid-enr');
    if (b) b.onclick = function(){
      if (!EPVID || !EPVID.url) return;
      var bb = this; bb.disabled = true; dire('${T("Téléchargement de la vidéo…")}');
      appeler('sociaux:videoDonnees', [EPVID.url]).then(function(r){
        if (!r || !r.ok) { bb.disabled = false; dire(expliquer(r), 'err'); return; }
        var nom = 'video-' + (EPRES || 'reseau') + '-' + new Date().toISOString().slice(0, 10) + '-' + String(Date.now()).slice(-5) + '.mp4';
        P.enregistrerExport(nom, r.donnees).then(function(x){
          bb.disabled = false;
          dire(x && x.ok ? ('${T("Vidéo enregistrée : ")}' + nom) : '${T("La vidéo n’a pas pu être enregistrée.")}', x && x.ok ? 'bon' : 'err');
        });
      });
    };
    (zp ? zp.querySelectorAll('[data-epmom]') : []).forEach(function(el){
      el.onclick = function(){ var q = el.getAttribute('data-epmom'); EPQD = q.slice(0, 10); EPQH = q.slice(11, 16); dessiner(); };
    });
    (zp ? zp.querySelectorAll('[data-recy]') : []).forEach(function(el){
      el.onclick = function(){
        var x = RECY[Number(el.getAttribute('data-recy'))]; if (!x) return;
        EP = epVide(); EPMAP = {}; EP.produitId = x.produitId;
        EP.motsCles = (x.motsCles || []).slice(0, 15);
        var p = epProduit(); if (p && p.lien) EP.lien = p.lien;
        EPSAISIE.but = (x.sorte === 'retour' ? '${T("De retour en stock : ")}' : '${T("On le remet de l’avant : ")}') + x.produit;
        EPIMG = ''; dessiner(); epDemanderRendu();
        dire('${T("Prêt à réécrire : vérifiez l’idée, puis « Rédiger ».")}', 'bon');
      };
    });
    (zp ? zp.querySelectorAll('[data-recyrel]') : []).forEach(function(el){
      el.onclick = function(){
        var x = RECY[Number(el.getAttribute('data-recyrel'))]; if (!x) return;
        el.disabled = true;
        appeler('sociaux:retenir', [x.id, false, '']).then(function(r){
          if (!r || !r.ok) { el.disabled = false; dire(expliquer(r), 'err'); return; }
          RECY.splice(RECY.indexOf(x), 1); dessiner();
          dire('${T("Republiée : elle reprend sa place dans la file.")}', 'bon');
        });
      };
    });
    // (lot 1) Les mots-clics : retirer, ajouter (Entrée ou virgule), reprendre une proposition.
    var zm = document.getElementById('corps');
    (zm ? zm.querySelectorAll('[data-epmotx]') : []).forEach(function(el){
      el.onclick = function(){ EP.motsCles.splice(Number(el.getAttribute('data-epmotx')), 1); dessiner(); };
    });
    (zm ? zm.querySelectorAll('[data-epmotadd]') : []).forEach(function(el){
      el.onclick = function(){ if (epMotAjouter(el.getAttribute('data-epmotadd'))) dessiner(); };
    });
    var mi = document.getElementById('ep-mot-plus');
    if (mi) {
      mi.oninput = function(){ EPMOT = mi.value; };
      mi.onkeydown = function(ev){
        if (ev.key === 'Enter' || ev.key === ',') {
          ev.preventDefault();
          if (epMotAjouter(mi.value)) { EPMOT = ''; dessiner(); var n2 = document.getElementById('ep-mot-plus'); if (n2) n2.focus(); }
        }
      };
    }
    // (lot 1) A/B : l'accroche essayée sur la première diapo.
    (zm ? zm.querySelectorAll('[data-epab]') : []).forEach(function(el){
      el.onclick = function(){
        var vi = Number(el.getAttribute('data-epab'));
        if ((EP.ab || 0) === vi) return;
        EP.ab = vi; epDia0Gros(EP, vi);
        if (EP.iDia !== 0) EP.iDia = 0;
        EPIMG = ''; dessiner(); epDemanderRendu();
      };
    });
    [['ep-but', 'but'], ['ep-ton', 'ton'], ['ep-langue', 'langue'], ['ep-plus', 'plus']].forEach(function(x){
      var e = document.getElementById(x[0]);
      if (e) e.addEventListener(e.tagName === 'SELECT' ? 'change' : 'input', function(){ EPSAISIE[x[1]] = e.value; });
    });
    b = document.getElementById('ep-enr');
    if (b) b.onclick = epEnregistrer;
    b = document.getElementById('ep-copier');
    if (b) b.onclick = epCopier;
    b = document.getElementById('ep-dossier');
    if (b) b.onclick = function(){ P.ouvrirDossierExports(); };
    b = document.getElementById('ep-envoi');
    if (b) b.onclick = epEnvoyer;
    var sel = document.getElementById('ep-prod');
    if (sel) sel.onchange = function(){
      /* (lot 1) « cat:… » = le CARROUSEL d'une collection : une diapo par produit, chacune avec sa photo. */
      if (sel.value.indexOf('cat:') === 0) {
        EP.carrousel = sel.value.slice(4); EP.produitId = '';
        var lc = epProduitsCat(EP.carrousel);
        EP.diapos = lc.map(function(x, i){ var o = (EP.diapos && EP.diapos[i]) || {}; return { sur: o.sur || '', gros: o.gros || '', sous: o.sous || '', produitId: x.id }; });
        EP.iDia = 0; EPIMG = '';
        if (lc[0] && lc[0].lien) EP.lien = lc[0].lien.replace(/#product\\?id=.*$/, '#shop?cat=' + encodeURIComponent(EP.carrousel));
        dessiner(); epDemanderRendu();
        return;
      }
      if (EP.carrousel) { EP.carrousel = ''; EP.diapos = [EP.diapos && EP.diapos[0] ? { sur: EP.diapos[0].sur, gros: EP.diapos[0].gros, sous: EP.diapos[0].sous } : { sur: '', gros: '', sous: '' }]; EP.iDia = 0; }
      EP.produitId = sel.value;
      var p = epProduit();
      if (p && p.lien) { EP.lien = p.lien; var li = document.getElementById('ep-lien'); if (li) li.value = EP.lien; }
      epDemanderRendu();
    };
    /* ⚠ ON NE REDESSINE PAS LE FORMULAIRE A CHAQUE FRAPPE : le champ perdrait
       le curseur au milieu d un mot. On met a jour le modele, le compteur et
       l apercu — trois choses qui ne touchent pas le champ ou l on tape. */
    var zone = document.getElementById('corps');
    (zone ? zone.querySelectorAll('[data-epc]') : []).forEach(function(el){
      el.oninput = function(){
        var cle = el.getAttribute('data-epc');
        epEcrire(cle, el.value);
        var cnt = document.getElementById('ep-' + cle + '-n');
        if (cnt) {
          /* ⚠ LA BORNE VIENT DE LA FICHE DU RESEAU, jamais d un nombre ecrit
             ici : 100 et 500 etaient ceux de Pinterest, et le compteur aurait
             menti sur Instagram (2000) des le premier essai. */
          var fx = epFiche();
          var max = (cle === 'titre') ? fx.titre : (cle === 'description' ? fx.description : 0);
          if (max) {
            cnt.textContent = el.value.length + ' / ' + max;
            cnt.className = 'cnt' + (el.value.length > max ? ' trop' : '');
          }
        }
        if (cle === 'sur' || cle === 'gros' || cle === 'sous') epRenduBientot();
      };
    });
    epMajVue();
  }

  function chargerEpingle(){
    if (EPD) return;
    appeler('nl:epingleDonnees', []).then(function(r){
      EPD = (r && r.ok) ? r : { produits: [], siteUrl: '', entreprise: '' };
      if (!EP) EP = epVide();
      if (ONGLET === 'epingle') dessiner();
    });
    if (EPPUB === 'video') epVideoSonder();
    // (lot 2) Les publications à recycler (de retour en stock, anciens succès).
    appeler('sociaux:recyclage', []).then(function(r){
      RECY = (r && r.ok) ? (r.items || []) : [];
      if (ONGLET === 'epingle' && RECY.length) dessiner();
    });
    if (!EPETAT) {
      appeler('nl:iaEtat', []).then(function(r){
        EPETAT = (r && r.ok) ? r : { clePosee: false, budget: {} };
        if (ONGLET === 'epingle') dessiner();
      });
    }
  }

  /* ══ PERFORMANCES (2026-11-22, lot 2) : les liens suivis — clics (s.php), ventes (commandes portant le code),
     la gagnante d'un A/B, et les mots-clics qui rapportent. ══ */
  function chargerPerf(){
    PERF = PERF || { charge: true };
    appeler('sociaux:stats', []).then(function(r){
      PERF = (r && r.ok) ? r : { erreur: r };
      if (ONGLET === 'perf') dessiner();
    });
  }
  function vuePerf(){
    if (!PERF || PERF.charge) return '<div class="carte"><div class="vide charge">${T("Lecture des liens suivis…")}</div></div>';
    if (PERF.erreur) return '<div class="carte"><div class="vide">' + esc(expliquer(PERF.erreur)) + '</div></div>';
    var l = PERF.liens || [], t = PERF.totaux || {};
    var h = '<div class="so-perf"><div class="pf-tot">'
      + '<div class="tuile"><div class="lbl">${T("Clics")}</div><div class="val">' + szNombre(t.clics || 0, 0) + '</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Ventes")}</div><div class="val' + ((t.ventes || 0) > 0 ? ' bon' : '') + '">' + szNombre(t.ventes || 0, 0) + '</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Revenu")}</div><div class="val">' + szArgent(t.revenu || 0) + '</div></div></div>';
    if ((PERF.motsCles || []).length) {
      h += '<div class="mots"><span>${T("Mots-clics qui rapportent :")}</span>' + PERF.motsCles.slice(0, 10).map(function(m){
        return '<span class="pill neutre">#' + esc(m.mot) + ' · ' + m.clics + ' ${T("clics")}' + (m.ventes ? ' · ' + m.ventes + ' ${T("ventes")}' : '') + '</span>';
      }).join('') + '</div>';
    }
    if (!l.length) return h + '<div class="ls-vide">${T("Aucun lien suivi pour l’instant : planifiez une publication depuis la Publication IA, le lien se pose tout seul.")}</div></div>';
    var AB = { gagne: '<span class="pill bon">${T("gagnante")}</span>', perd: '<span class="pill neutre">${T("moins bonne")}</span>',
               tot: '<span class="pill neutre" title="${T("Moins de 10 clics en tout : trop tôt pour départager.")}">${T("trop tôt")}</span>' };
    h += '<div data-pages="sociaux-perf"><table><thead><tr><th>${T("Publication")}</th><th>${T("Réseau")}</th><th>${T("A/B")}</th>'
      + '<th class="n">${T("Clics")}</th><th class="n">${T("Ventes")}</th><th class="n">${T("Revenu")}</th><th>${T("Créé")}</th></tr></thead><tbody>'
      + l.map(function(x){
          return '<tr><td class="tit">' + esc(x.titre || x.code) + '</td><td>' + esc(x.reseau || '') + '</td>'
            + '<td>' + (x.variante ? esc(x.variante) + ' ' : '') + (AB[x.ab] || '') + '</td>'
            + '<td class="n">' + szNombre(x.clics || 0, 0) + '</td><td class="n">' + szNombre(x.ventes || 0, 0) + '</td>'
            + '<td class="n">' + szArgent(x.revenu || 0) + '</td><td>' + esc(szQuand(x.cree)) + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
    return h;
  }

  function vuePatrons(){
    if (!PAT) return '<div class="carte"><div class="vide charge">${T("Lecture des patrons…")}</div></div>';
    if (EDIT) return vuePatronEditeur();
    var l = PAT.patrons || [];
    // Les patrons en PAGES mesurees (JS_PAGES du socle) : la carte prend la hauteur qui reste.
    /* Lot F (2026-10-26) : la liste a la hauteur de ses rangs ; « + Nouveau patron » est dans la tete (dessiner),
       comme le geste principal des autres listes. Crochet garde : #pa-nouveau. */
    var h = '<div class="so-liste">';
    if (!l.length) { h += '<div class="ls-vide">${T("Aucun patron.")}</div></div>'; return h; }
    h += '<div data-pages="sociaux-patrons">' + l.map(function(p){
      return '<div class="entree so-pat"><div class="tx">'
        + '<div class="haut"><strong>' + esc(p.nom) + '</strong>'
        + '<span class="pill ' + (p.actif ? 'bon' : 'neutre') + '">' + (p.actif ? '${T("actif")}' : '${T("inactif")}') + '</span>'
        + (p.defaut ? '<span class="pill neutre">${T("fourni")}</span>' : '') + '</div>'
        + '<div class="gab">'
        /* ⚠ DOUBLE ANTISLASH OBLIGATOIRE : ce script vit dans un litteral de
           gabarit, ou un antislash-n simple devient un VRAI saut de ligne. La
           regex se retrouvait coupee en deux — << Invalid regular expression >>,
           attrape par le banc a l instant meme ou j ai ecrit cette ligne. */
        + esc(String(p.gabarit).replace(/\\n/g, ' ').slice(0, 120))
        + (String(p.gabarit).length > 120 ? '…' : '') + '</div>'
        + '<div class="res-l">' + (p.reseaux.length
            ? p.reseaux.map(function(r){ return '<span class="pill neutre">' + esc(r) + '</span>'; }).join('')
            : '<span class="pill neutre">${T("aucun réseau")}</span>')
          + (p.motsCles.length ? ' <span class="dt">#' + p.motsCles.map(esc).join(' #') + '</span>' : '')
          + '</div></div>'
        + '<div class="cote"><span class="dt">' + esc(szTd(p.declencheurLibelle)) + '</span>'
        + '<div class="gestes">'
        + '<button class="mini" data-apercu="' + esc(p.id) + '">${T("Aperçu")}</button>'
        + (PAT.peutEcrire
            ? '<button class="mini" data-modifier="' + esc(p.id) + '">${T("Modifier")}</button>'
              + '<button class="mini" data-bascule="' + esc(p.id) + '">' + (p.actif ? '${T("Désactiver")}' : '${T("Activer")}') + '</button>'
              + (p.defaut ? ''
                  : '<button class="mini danger" data-patsuppr="' + esc(p.id) + '">'
                    + '${T("Supprimer")}' + '</button>')
            : '')
        + '</div></div></div>';
    }).join('') + '</div>';
    h += '</div>';
    return h;
  }

  function vuePatronEditeur(){
    var p = (EDIT === 'nouveau')
      ? { id: '', nom: '', gabarit: '', declencheur: 'manual', reseaux: [], motsCles: [], image: true, actif: true }
      : (PAT.patrons || []).find(function(x){ return x.id === EDIT; });
    if (!p) { EDIT = null; return vuePatrons(); }
    var h = '<div class="carte">'
      + '<div class="haut" style="margin-bottom:.5rem"><strong>'
      + (EDIT === 'nouveau' ? '${T("Nouveau patron")}' : '${T("Modifier « ")}' + esc(p.nom) + ' »') + '</strong></div>'
      + '<label class="champ"><span class="lbl">${T("Nom du patron")}</span>'
      + '<input class="t" id="pa-nom" value="' + esc(p.nom) + '" placeholder="${T("Annonce d’un nouveau produit")}"></label>'
      + '<label class="champ"><span class="lbl">${T("Déclencheur")}</span><select class="t" id="pa-decl">'
      + (PAT.declencheurs || []).map(function(d){
          return '<option value="' + esc(d.v) + '"' + (p.declencheur === d.v ? ' selected' : '') + '>'
            + esc(szTd(d.l)) + '</option>'; }).join('')
      + '</select></label>'
      + '<label class="champ"><span class="lbl">${T("Réseaux")}</span><span class="cases">'
      + (PAT.reseaux || []).map(function(r){
          return '<label class="case"><input type="checkbox" data-net="' + esc(r.v) + '"'
            + (p.reseaux.indexOf(r.v) >= 0 ? ' checked' : '') + '> ' + esc(r.icone) + ' ' + esc(r.l) + '</label>';
        }).join('')
      + '</span></label>'
      + '<label class="champ"><span class="lbl">${T("Texte publié")}</span>'
      + '<textarea class="t" id="pa-gab" rows="5">' + esc(p.gabarit) + '</textarea>'
      + '<span class="sub">${T("Variables : ")}'
      + (PAT.variables || []).map(function(v){ return esc(v.v) + ' (' + esc(szTd(v.l)) + ')'; }).join(' · ')
      + '</span></label>'
      + '<label class="champ"><span class="lbl">${T("Mots-clics")}</span>'
      + '<input class="t" id="pa-tags" value="' + esc(p.motsCles.join(', ')) + '" placeholder="${T("mode, quebec, nouveaute")}">'
      + '<span class="sub">${T("Séparés par des virgules, sans le croisillon.")}</span></label>'
      + '<label class="case"><input type="checkbox" id="pa-img"' + (p.image ? ' checked' : '')
      + '> ${T("Joindre l’image du produit")}</label>'
      + '<div style="display:flex;gap:.4rem;margin-top:.7rem">'
      + '<button class="mini prim" id="pa-enr">${T("Enregistrer")}</button>'
      + '<button class="mini" id="pa-annuler">${T("Annuler")}</button></div>'
      + '</div>';
    return h;
  }

  function brancherPatrons(){
    var n = document.getElementById('pa-nouveau');
    if (n) n.onclick = function(){ EDIT = 'nouveau'; dessiner(); szBrouillonProposer(); };
    var a = document.getElementById('pa-annuler');
    /* ⚠ << Annuler >> N EFFACE PAS LE BROUILLON : la personne ferme son
       formulaire, elle ne declare pas jeter son texte. Il lui sera propose a la
       reouverture, et la boite de reprise a son bouton pour repartir a neuf. */
    if (a) a.onclick = function(){ szFermerBoite(function(){ EDIT = null; dessiner(); dire(''); }); };
    var e = document.getElementById('pa-enr');
    if (e) e.onclick = enregistrerPatron;
  }

  /* ══ LE BROUILLON D UN PATRON DE PUBLICATION ═══════════════════
     C est le formulaire ou l on perd le plus : le gabarit est du TEXTE LIBRE, une
     annonce redigee mot a mot, avec ses mots-cles. Rien ne le gardait — le bouton
     Annuler remettait EDIT a null et redessinait par-dessus.
     ⚠ LA CLE DISTINGUE LE NOUVEAU PATRON DE CHAQUE PATRON EXISTANT. Sans elle,
     un texte laisse sur un patron serait propose sur le suivant, et l on
     publierait l annonce d un produit sous le nom d un autre.
     ⚠ LES RESEAUX SONT DES CASES SANS IDENTIFIANT (attribut data-net) : elles ne
     passent pas par l aide generique, d ou la liste explicite. */
  var BR_CHAMPS = ['pa-nom', 'pa-decl', 'pa-gab', 'pa-tags'];
  function brNets(){
    var l = document.querySelectorAll('[data-net]'), r = [];
    for (var i = 0; i < l.length; i++) if (l[i].checked) r.push(l[i].getAttribute('data-net'));
    return r;
  }
  szBrouillonBrancher({
    portee: 'patron-social',
    libelle: '${T("Un patron de publication")}',
    ttlMin: 720,
    cle: function(){ return EDIT ? (EDIT === 'nouveau' ? '__new__' : ('p:' + EDIT)) : ''; },
    actif: function(){ return !!EDIT && !!document.getElementById('pa-nom'); },
    valeurs: function(){
      var v = szBrouillonDuDom(BR_CHAMPS, ['pa-img']);
      if (v) v._nets = brNets();
      return v;
    },
    rempli: function(){
      var v = szBrouillonDuDom(BR_CHAMPS, ['pa-img']); if (!v) return false;
      return szBrouillonQuelqueChose(v, ['pa-nom', 'pa-gab', 'pa-tags']);
    },
    remplir: function(v){
      szBrouillonAuDom(v);
      var nets = v._nets || [];
      var l = document.querySelectorAll('[data-net]');
      for (var i = 0; i < l.length; i++) l[i].checked = nets.indexOf(l[i].getAttribute('data-net')) >= 0;
    },
  });
  szBrouillonEcouter();

  var PATRON_PART = false;   // (2026-12-22) deux clics : un seul patron
  function enregistrerPatron(){
    if (PATRON_PART) return;
    PATRON_PART = true;
    var v = function(id){ var el = document.getElementById(id); return el ? el.value : ''; };
    var nets = [];
    var cs = document.querySelectorAll('[data-net]');
    for (var i = 0; i < cs.length; i++) if (cs[i].checked) nets.push(cs[i].getAttribute('data-net'));
    var img = document.getElementById('pa-img');
    dire('${T("Enregistrement…")}');
    appeler('patrons:ecrire', [{
      id: EDIT === 'nouveau' ? '' : EDIT,
      nom: v('pa-nom'), gabarit: v('pa-gab'), declencheur: v('pa-decl'),
      reseaux: nets, motsCles: v('pa-tags'), image: !!(img && img.checked)
    }]).then(function(r){
      PATRON_PART = false;
      if (!r || !r.ok) { dire('${T("Échec : ")}' + expliquer(r), 'err'); return; }
      szBrouillonJeter(); PAT = r; EDIT = null; dessiner();
      dire('${T("Patron enregistré.")}', 'bon');
    });
  }

  /* ⚠ LU A LA DEMANDE, comme le profil fiscal : on ne fait pas attendre la file
     des publications pour une liste qu on ouvre rarement. */
  function chargerPatrons(){
    if (PAT) return;
    appeler('patrons:liste', []).then(function(r){
      if (!r || !r.ok) { dire('${T("Patrons illisibles : ")}' + expliquer(r), 'err'); return; }
      PAT = r;
      if (ONGLET === 'patrons') dessiner();
    });
  }

  function dessiner(){
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    var t = D.tuiles || {};
    if (sous) {
      sous.innerHTML = (D.reseauxActifs || []).length
        ? (D.reseauxActifs || []).map(function(r){
            return '<span title="' + esc(r.nom) + '">' + esc(r.icone || '') + '</span>';
          }).join(' ')
        : '<span class="pill neutre">${T("aucun réseau branché")}</span>';
    }

    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et l etat retenu pour
       ce poste. Voir JS_TUILES dans socle.js. */
    /* La couleur ne dit un etat QUE s il y a quelque chose : « 0 echouee » en
       rouge se lisait comme une alerte (2026-09-29). */
    var h = szTuiles('<div class="tuiles">'
      + '<div class="tuile"><div class="lbl">${T("En attente")}</div><div class="val' + ((t.enAttente || 0) > 0 ? ' att' : '') + '">' + (t.enAttente || 0) + '</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Publiées")}</div><div class="val' + ((t.publiees || 0) > 0 ? ' bon' : '') + '">' + (t.publiees || 0) + '</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Échouées")}</div><div class="val' + ((t.echouees || 0) > 0 ? ' err' : '') + '">' + (t.echouees || 0) + '</div></div>'
      + '<div class="tuile"><div class="lbl">${T("Ignorées")}</div><div class="val">' + (t.ignorees || 0) + '</div></div>'
      + '</div>');

    /* ══ LA TETE REFAITE (2026-10-15, lot E de la refonte du marketing) : les onglets en boutons a
       choix — le mot seul ; seule la FILE garde son compte, parce qu il dit ce qui ATTEND d etre
       publie (les autres comptes vivent dans les tuiles). HORS de .onglets : le socle y peint
       l onglet courant en pastille doree. Crochets gardes : data-onglet, #so-tout, #so-vider.
       ⚠ L EPINGLE EST UN ONGLET, PAS UNE FENETRE A PART. Elle vit ou vivent deja les publications :
       on compose, on regarde la file juste a cote. */
    var og = function(v, lib){
      return '<button type="button" class="' + (ONGLET === v ? 'on' : '') + '" data-onglet="' + v + '">' + lib + '</button>';
    };
    h += '<div class="ls-tete so-tete"><div class="ed-seg ls-onglets">'
      + og('file', '${T("File d’attente")}' + ((D.file || []).length ? ' <span class="n hi">' + D.file.length + '</span>' : ''))
      + og('historique', '${T("Historique")}') + og('patrons', '${T("Patrons")}') + og('perf', '${T("Performances")}') + og('epingle', '${T("Publication IA")}')
      + '</div><div class="droite"><span class="so-renvoi">${T("Comptes et jetons des réseaux : ")}'
      + '${T("Configuration → Communications → Réseaux sociaux")}</span>';
    if (ONGLET === 'file' && D.peutModifier && (D.file || []).length) {
      h += '<button class="ed-bt fort" id="so-tout"' + (OCCUPE ? ' disabled' : '') + '>'
        + (OCCUPE ? '${T("Publication…")}' : '${T("Tout publier")}') + '</button>';
    }
    if (ONGLET === 'patrons' && PAT && PAT.peutEcrire && !EDIT) {
      h += '<button class="ed-bt fort" id="pa-nouveau">${T("+ Nouveau patron")}</button>';
    }
    if (ONGLET === 'historique' && D.peutModifier && (D.historique || []).length) {
      h += '<button class="ed-bt danger" id="so-vider">'
        + '${T("Vider le journal")}' + '</button>';
    }
    h += '</div></div>';

    if (ONGLET === 'patrons') {
      h += vuePatrons();
    } else if (ONGLET === 'perf') {
      h += vuePerf();
    } else if (ONGLET === 'epingle') {
      h += vueEpingle();
    } else {
      var pile = ONGLET === 'file' ? (D.file || []) : (D.historique || []);
      // La file et le journal en PAGES mesurees (JS_PAGES du socle) : la carte prend la hauteur qui reste.
      h += '<div class="so-liste">';
      if (!pile.length) {
        h += '<div class="ls-vide">' + (ONGLET === 'file'
          ? '${T("Aucune publication en attente.")}' : '${T("Rien au journal pour l’instant.")}') + '</div>';
      } else {
        h += '<div data-pages="sociaux-' + ONGLET + '">' + pile.map(function(e){ return entree(e, ONGLET === 'file'); }).join('') + '</div>';
      }
      h += '</div>';
    }

    corps.innerHTML = h;
    if (ONGLET === 'patrons') brancherPatrons();
    if (ONGLET === 'epingle') brancherEpingle();

    var bt = document.getElementById('so-tout');
    if (bt) bt.onclick = function(){
      if (ARME !== '__tout') {
        var nF = (D.file || []).length;
        szConfirmer({ prudent: true, titre: '${T("Publier toute la file")}',
          texte: '${T("Toutes les publications en attente seront envoyées aux réseaux sociaux configurés. Une publication envoyée ne peut pas être retirée depuis l’application.")}',
          details: [['${T("Publications")}', szNombre(nF, 0)]],
          oui: '${T("Tout publier")}' }).then(function(ok){ if (ok) { ARME = '__tout'; bt.onclick(); } });
        return;
      }
      ARME = ''; OCCUPE = true; dessiner();
      dire('${T("Publication de la file…")}', 'att');
      appeler('sociaux:publierTout', []).then(function(r){
        OCCUPE = false;
        if (!r.ok) { dire(expliquer(r), 'err'); dessiner(); return; }
        /* ⚠ Le singulier et le pluriel, chacun entier. */
        var bilan = r.completes + (r.completes > 1 ? '${T(" publiées")}' : '${T(" publiée")}')
          + (r.partielles ? ', ' + r.partielles + (r.partielles > 1 ? '${T(" partielles")}' : '${T(" partielle")}') : '')
          + (r.echecs ? ', ' + r.echecs + '${T(" en échec")}' : '')
          + '${T(" sur ")}' + r.tentees + '.';
        dire(bilan, (r.partielles || r.echecs) ? 'att' : 'bon');
        ONGLET = 'historique';
        charger();
      });
    };

    var bv = document.getElementById('so-vider');
    if (bv) bv.onclick = function(){
      if (ARME !== '__vider') {
        szConfirmer({ danger: true, titre: '${T("Vider le journal des publications")}',
          texte: '${T("Toutes les entrées du journal seront effacées définitivement. Les publications déjà parues restent en ligne sur les réseaux. Cette action est irréversible.")}',
          details: [['${T("Entrées")}', szNombre((D.historique || []).length, 0)]],
          oui: '${T("Vider le journal")}' }).then(function(ok){ if (ok) { ARME = '__vider'; bv.onclick(); } });
        return;
      }
      ARME = '';
      appeler('sociaux:viderHistorique', []).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); dessiner(); return; }
        dire(r.efface + (r.efface > 1 ? '${T(" entrées effacées du journal.")}' : '${T(" entrée effacée du journal.")}'), 'bon');
        charger();
      });
    };
  }

  corps.addEventListener('click', function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;

    var og = t.closest('[data-onglet]');
    if (og) { ONGLET = og.getAttribute('data-onglet'); ARME = ''; PAT_ARME = ''; EDIT = null;
      dessiner();
      if (ONGLET === 'patrons') chargerPatrons();
      if (ONGLET === 'epingle') chargerEpingle();
      if (ONGLET === 'perf') chargerPerf();
      return; }

    var pm = t.closest('[data-modifier]');
    if (pm) { EDIT = pm.getAttribute('data-modifier'); dessiner(); szBrouillonProposer(); return; }
    var pb = t.closest('[data-bascule]');
    if (pb) {
      var idB = pb.getAttribute('data-bascule');
      var cur = (PAT.patrons || []).find(function(x){ return x.id === idB; });
      dire('…');
      appeler('patrons:basculer', [idB, !(cur && cur.actif)]).then(function(r){
        /* ⚠ LES ACCENTS SONT DES TEXTES VISIBLES, pas du code : « Echec »,
           « desactive », « active », « supprime » s affichaient nus dans le
           bandeau. Corrige le 2026-09-13, en traduisant la fenetre. */
        if (!r || !r.ok) { dire('${T("Échec : ")}' + expliquer(r), 'err'); return; }
        PAT = r; dessiner(); dire(cur && cur.actif ? '${T("Patron désactivé.")}' : '${T("Patron activé.")}', 'bon');
      });
      return;
    }
    var ps = t.closest('[data-patsuppr]');
    if (ps) {
      var idS = ps.getAttribute('data-patsuppr');
      if (PAT_ARME !== idS) {
        var pS = ((PAT && PAT.patrons) || []).filter(function(x){ return x.id === idS; })[0];
        szConfirmer({ danger: true, titre: '${T("Supprimer le patron")}',
          texte: '${T("Le patron")}' + ' « ' + (pS ? pS.nom : '') + ' » ' + '${T("sera supprimé définitivement. Les publications déjà faites ne sont pas touchées. Cette action est irréversible.")}',
          oui: '${T("Supprimer le patron")}' }).then(function(ok){ if (ok) { PAT_ARME = idS; ps.click(); } });
        return;
      }
      PAT_ARME = '';
      appeler('patrons:supprimer', [idS]).then(function(r){
        if (!r || !r.ok) { dessiner(); dire('${T("Échec : ")}' + expliquer(r), 'err'); return; }
        PAT = r; dessiner(); dire('${T("Patron supprimé.")}', 'bon');
      });
      return;
    }
    var pa = t.closest('[data-apercu]');
    if (pa) {
      dire('${T("Composition de l’aperçu…")}');
      appeler('patrons:apercu', [pa.getAttribute('data-apercu')]).then(function(r){
        if (!r || !r.ok) { dire('${T("Échec : ")}' + expliquer(r), 'err'); return; }
        /* ⚠ L APERCU SE LIT DANS L ECRAN, pas dans le bandeau : un texte de
           publication tient sur plusieurs lignes, et le bandeau en montrerait
           la premiere moitie avec des points de suspension. */
        var z = document.createElement('div');
        z.className = 'carte';
        z.style.marginTop = '.5rem';
        z.innerHTML = '<div class="haut"><strong>${T("Aperçu — ")}' + esc(r.nom) + '</strong>'
          + '<span class="droite"><span class="dt">'
          + (r.produit ? '${T("exemple : ")}' + esc(r.produit) : '${T("aucun produit actif pour l’exemple")}')
          + '</span></span></div>'
          + '<div class="dt" style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:.85rem;color:var(--tx)">'
          + esc(r.texte) + '</div>'
          + '<div class="dt" style="margin-top:.3rem">' + (r.reseaux.length
              ? r.reseaux.map(function(x){ return '<span class="pill neutre">' + esc(x) + '</span>'; }).join('')
              : '<span class="pill att">${T("aucun réseau — ce patron ne publiera nulle part")}</span>') + '</div>';
        /* 2026-10-12 : l apercu se pose DANS l entree, plus a cote : la liste est en pages
           (data-pages), et un element de plus remettrait la page a 1. */
        var anc = pa.closest('.entree');
        if (anc) anc.appendChild(z);
        dire('');
      });
      return;
    }

    var bp = t.closest('[data-publier]');
    if (bp) {
      var idP = bp.getAttribute('data-publier');
      /* ARME EN DEUX CLICS : le message part a l exterieur et ne revient pas. */
      if (ARME !== idP) {
        var eP = (D.file || []).filter(function(x){ return x.id === idP; })[0];
        var resP = ((eP && eP.reseaux) || []).map(function(x){ return x.nom; }).join(', ');
        szConfirmer({ prudent: true, titre: '${T("Publier sur les réseaux sociaux")}',
          texte: '${T("La publication")}' + ' « ' + ((eP && eP.patron) || '${T("Publication")}') + ' » ' + '${T("sera envoyée aux réseaux sociaux. Une publication envoyée ne peut pas être retirée depuis l’application.")}',
          details: resP ? [['${T("Réseaux")}', resP]] : [],
          oui: '${T("Publier")}' }).then(function(ok){ if (ok) { ARME = idP; bp.click(); } });
        return;
      }
      ARME = '';
      bp.disabled = true;
      dire('${T("Publication…")}', 'att');
      appeler('sociaux:publier', [idP]).then(function(r){
        if (!r.ok) { dire(expliquer(r), 'err'); dessiner(); return; }
        if (r.complet) {
          dire('« ' + (r.patron || '') + '${T(" » publiée sur tous les réseaux.")}', 'bon');
        } else {
          var rates = (r.resultats || []).filter(function(x){ return !x.ok; })
            .map(function(x){ return x.reseau; }).join(', ');
          dire('${T("Envoi partiel — ")}' + (rates || '${T("un réseau")}') + '${T(" n’a pas reçu la publication. Voir le journal.")}', 'att');
        }
        charger();
      });
      return;
    }

    var brl = t.closest('[data-relacher]');
    if (brl) {
      brl.disabled = true;
      appeler('sociaux:retenir', [brl.getAttribute('data-relacher'), false, '']).then(function(r){
        if (!r.ok) { brl.disabled = false; dire(expliquer(r), 'err'); return; }
        dire('${T("Publication relâchée : elle partira à son heure.")}', 'bon');
        charger();
      });
      return;
    }
    var bi = t.closest('[data-ignorer]');
    if (bi) {
      ARME = '';
      bi.disabled = true;
      appeler('sociaux:ignorer', [bi.getAttribute('data-ignorer')]).then(function(r){
        if (!r.ok) { bi.disabled = false; dire(expliquer(r), 'err'); return; }
        dire('« ' + (r.patron || '') + '${T(" » retirée de la file.")}', 'bon');
        charger();
      });
      return;
    }

    /* ⚠⚠ UN CLIC SUR UN BOUTON NE DOIT PAS DÉSARMER CE QU'IL VIENT D'ARMER.
       Les boutons branches par la fonction de branchement posent l armement,
       puis le clic REMONTE jusqu ici : la ligne de desarmement ci-dessous
       s executait dans la foulee, et le bouton revenait a son libelle
       d origine : on voyait l avertissement sans jamais voir Confirmer ?
       (2026-08-09). Un clic sur une commande est traite par SA commande. */
    if (t.closest('button, input, select, label')) return;
    if (ARME) { ARME = ''; dessiner(); }
  });

  function charger(){
    appeler('sociaux:liste', []).then(function(r){
      if (!r || !r.ok) { vide('${T("Réseaux sociaux indisponibles")}', expliquer(r)); return; }
      D = r;
      dessiner();
      if (ONGLET === 'patrons') chargerPatrons();
      if (ONGLET === 'epingle') chargerEpingle();
      if (ONGLET === 'perf') chargerPerf();
    });
  }

  window.szActualiser = function(){ if (!OCCUPE && !ARME) charger(); };
  /* (2026-10-25, audit) Pas de rechargement pendant l edition d un patron : l editeur repartait de PAT et le
     texte tape etait perdu. Meme garde que Promotions, Recommandations et Pages. */
  window.szRevenir = function(){ if (!OCCUPE && !EDIT) charger(); };

  /* ── MODE ANCRE ── Le meme bouton que les autres ecrans.
     ⚠⚠ LE PARAMETRE NE S APPELLE PLUS << actif >> ICI, ET C EST DELIBERE. Le
     dictionnaire de cette fenetre traduit le mot << actif >> (la pastille d un
     patron), et le poseur l a enveloppe DANS LE NOM DU PARAMETRE et DANS LA
     CONDITION — le nom du parametre est devenu une enveloppe. La page francaise restait
     identique — T rend le meme mot — donc rien ne criait ; en anglais, le
     parametre se serait appele << active >> et la condition aurait lu une
     variable qui n existe pas. Un nom de code ne doit jamais pouvoir etre une
     cle de dictionnaire. */
  window.szModeAncre = function(estAncree){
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
    if (estAncree) {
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
      ev.preventDefault();
      if (ARME) { ARME = ''; dessiner(); return; }
      P.fermer();
    }
  });

  charger();
})();
</script>
</body></html>`;
}

module.exports = { pageSociaux };
