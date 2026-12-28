'use strict';

/*
 * FENÊTRE « VENTE AU COMPTOIR » — NATIVE
 * =============================================================================
 * L'écran le plus utilisé de la boutique, écrit dans l'application. Il ne charge
 * aucune page du site et ne fait aucun appel web : tout passe par le pont, qui
 * interroge la fenêtre principale — seule porteuse de la session.
 *
 * ⚠⚠ AUCUNE RÈGLE DE VENTE N'EST ÉCRITE ICI. Ni taxes, ni prix, ni rabais, ni
 * statut de commande, ni décompte de stock. Tout cela vit dans le site
 * (`Admin._posVente`, `Admin._posTotauxDe`, `Cart.calcTotals`) et n'existe qu'en
 * UN exemplaire. Cette fenêtre SAISIT et AFFICHE ; elle ne calcule rien. En
 * recopier ne serait-ce que le calcul de taxes — ou d'un pourcentage de rabais —
 * garantirait qu'un jour les deux écrans ne donnent plus le même total pour le
 * même panier, et la différence se verrait en comptabilité, des semaines plus
 * tard, sans qu'on sache lequel a raison.
 *
 * LES RABAIS DU COMPTOIR (2026-10-04, sa demande) : un pourcentage PAR ARTICLE
 * (« 25 % sur ce chandail — petit défaut »), et un rabais SUR LA VENTE en dollars
 * ou en pourcentage. Chacun peut porter une REMARQUE. La fenêtre envoie le
 * pourcentage et la remarque tels quels ; le site calcule le prix net, l'écrit
 * sur la facture et en garde la trace — le registre de l'Inventaire les relit.
 *
 * ⚠ ELLE N'ENCAISSE JAMAIS UNE CARTE. Saisir un numéro ici ferait basculer la
 * boutique en PCI SAQ-D. On enregistre un paiement DÉJÀ REÇU (comptant, Interac,
 * terminal), ou l'on envoie un lien de paiement pour une vente au téléphone.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit, et un accent grave égaré
 * referme la chaîne et casse toute la fenêtre.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, SEP_DEC } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('caisse');

const CSS = `
/* ══ LE MODE COMPTOIR (2026-11-18, relooking — ajout choisi par elle) ══════════════════════════════
   « La vente au comptoir sans barre ni menu, grands boutons, pour la tablette ou la caisse. » La fenêtre
   n'a déjà ni menu ni barre : le mode = le VRAI plein écran (szPont.pleinEcran) + texte et cibles
   agrandis. Il s'arrête de lui-même quand la fenêtre quitte le plein écran (Échap, ⛶, le système).
   ⚠ MESURÉ (captures 1366×768 et 1920×1080) : à 131 % le bouton « Effectuer la vente » sortait de l'écran
   à 1366×768, et l'éditeur de rabais coupait ses boutons à 1920×1080. Le grossissement suit donc la HAUTEUR :
   sous 1000 px, la taille du plein écran actuel (112,5 %, déjà tenue) ; au-delà, 120 % et des cibles plus hautes. */
@media (min-height:1000px){
  html.comptoir,html.comptoir.sz-zoom-fen{font-size:120%}
  html.comptoir button{min-height:2.6rem}
  html.comptoir button.mini{padding:.35rem .9rem}
}
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);
  font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}

/* ── RELOOKING 2026 (2026-10-04) : cartes arrondies, champs plus hauts, une seule
   couleur d action (l or), les montants en chiffres tabulaires. */
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;
  padding:.7rem 1.2rem;border-bottom:1px solid var(--v08);background:var(--f-carte2)}
.tete h1{margin:0;font-size:1.08rem;font-weight:700;letter-spacing:.01em}
.tete .sous{font-size:.76rem;color:var(--tx2);margin-left:.2rem}
.tete .pastille-par{display:inline-flex;align-items:center;gap:.4rem;padding:.2rem .65rem;border-radius:99px;
  background:var(--v05);font-size:.74rem;color:var(--tx2)}
.tete .pastille-par:empty{display:none}

/* ⚠ DEUX COLONNES, ET LE CORPS NE DEFILE PAS. Seule la LISTE DES ARTICLES a le
   droit de defiler — elle peut grandir, le reste non. A droite, tout est empile
   SANS TROU et c est la colonne entiere qui defile si elle deborde : le bouton
   reste atteignable, et il PORTE LE TOTAL (<< Effectuer la vente (77,61 $) >>). */
/* LA CAISSE HORS LIGNE (2026-11-22) : le bandeau qui dit la coupure et la file d envoi. */
.hl{flex:0 0 auto;display:flex;align-items:center;flex-wrap:wrap;gap:.5rem .8rem;margin:.6rem 1.2rem 0;padding:.5rem .9rem;
  border-radius:10px;border:1px solid var(--tx-att);background:var(--f-carte);color:var(--tx);font-size:.86rem;line-height:1.4}
.hl.err{border-color:var(--tx-err)}
.hl .hl-t{flex:1 1 18rem;min-width:0}
.hl .hl-t strong{color:var(--tx-att)}
.hl .hl-t strong.ref{color:var(--tx-err)}
.hl .hl-t .no{white-space:nowrap}
.hl .hl-b{display:flex;gap:.4rem;flex:0 0 auto}
.corps{flex:1 1 auto;min-height:0;padding:1rem 1.2rem;overflow:hidden;
  display:grid;grid-template-columns:minmax(0,1.3fr) minmax(360px,.8fr);gap:1rem}
.col{min-width:0;min-height:0;display:flex;flex-direction:column;gap:.75rem}
.defile{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:.75rem;
  justify-content:flex-start;scrollbar-width:thin}
@media (max-width:1000px){
  .corps{grid-template-columns:minmax(0,1fr);overflow-y:auto}
  .col{min-height:auto}
  .defile{overflow:visible;min-height:auto}
}

.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:16px;
  padding:.95rem 1.1rem;flex:0 0 auto;min-height:0}
.carte.plein{flex:1 1 auto;display:flex;flex-direction:column;min-height:0;padding:.95rem 0 .45rem}
.carte.plein > .entete{padding:0 1.1rem .6rem}
.carte h2{margin:0 0 .55rem;font-size:.78rem;font-weight:700;color:var(--tx2);letter-spacing:.02em;
  display:flex;align-items:center;gap:.45rem}
.carte h2 .lie{color:var(--tx-ok);font-size:.72rem;margin-left:auto}
.carte h2 .compte{margin-left:auto;font-weight:600;font-size:.72rem;padding:.12rem .55rem;border-radius:99px;background:var(--v06);color:var(--tx2)}
.carte h2 .compte:empty{display:none}
.entete h2{margin:0}

input,select{font:inherit;color:var(--tx);background:var(--f-champ);
  border:1px solid var(--v12);border-radius:10px;padding:.45rem .65rem;
  width:100%;min-width:0;min-height:38px}
input:focus,select:focus{outline:none;border-color:var(--or);box-shadow:0 0 0 3px rgba(var(--or-rgb),.18)}
input[type=checkbox]{width:auto;min-height:0}
.ch{display:flex;flex-direction:column;gap:.25rem;min-width:0}
.ch > span{font-size:.74rem;color:var(--tx2);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.55rem}
/* (2026-11-18) Épuré : « Téléphone — 000 000-0000 » ne tenait plus à moitié de rangée (police plus large). */
html[data-sz-theme="epure"] .champs .g2{grid-template-columns:minmax(0,.85fr) minmax(0,1.15fr)}
.g3{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1fr);gap:.55rem}
.champs{display:flex;flex-direction:column;gap:.4rem}
.fact{margin-top:.5rem}
.fact summary{cursor:pointer;font-size:.8rem;font-weight:600;color:var(--tx2);padding:.2rem 0;list-style:none}
.fact summary::-webkit-details-marker{display:none}
.fact summary::before{content:'+ ';color:var(--tx-or)}
.fact[open] summary::before{content:'− '}
.fact .champs{margin-top:.35rem}
.fact .g3{display:grid;grid-template-columns:minmax(0,1.3fr) 4.6rem minmax(0,.9fr);gap:.45rem}
.fact .exp{font-size:.72rem;color:var(--tx2);line-height:1.35}
.sep{height:1px;background:var(--v07);margin:.65rem 0}
.num{font-variant-numeric:tabular-nums}

/* Le champ de scan : la porte d entree, avec sa loupe. */
.scan{position:relative}
.scan svg{position:absolute;left:.9rem;top:50%;transform:translateY(-50%);width:18px;height:18px;
  fill:none;stroke:var(--tx2);stroke-width:1.8;stroke-linecap:round;pointer-events:none}
#scan{font-size:1rem;padding:.65rem .9rem .65rem 2.6rem;border-radius:12px;min-height:46px}

/* Resultats de recherche : hauteur bornee, sinon les articles fileraient hors ecran. */
.res{margin-top:.6rem;border:1px solid var(--v10);border-radius:12px;max-height:32vh;overflow-y:auto}
.res .art{padding:.55rem .75rem;border-top:1px solid var(--v06)}
.res .art:first-child{border-top:0}
.res .nom{font-weight:600;font-size:.88rem}
.res .code{font-family:ui-monospace,monospace;font-size:.73rem;color:var(--tx2);margin-left:.4rem}
.res .vars{display:flex;flex-wrap:wrap;gap:.3rem;margin-top:.35rem}
.res .vars button{font-size:.76rem;padding:.2rem .6rem;border-radius:99px}
.res .vars button .q{color:var(--tx2)}

/* ── LES ARTICLES : une ligne par article, le rabais visible sur la ligne. */
/* Les articles de la vente en PAGES (2026-10-12, << aucun scroll bar >>) ; data-pages-fin : l article qu on
   vient de scanner (ajoute en bas) est toujours a l ecran. */
.lignes{flex:1 1 auto;min-height:0;overflow:hidden;padding:0 .5rem}
.lg{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;align-items:center;gap:.8rem;
  padding:.6rem .5rem;border-top:1px solid var(--v06);border-radius:10px}
.lg:first-child{border-top:0}
.lg.ouverte{background:var(--v03)}
.lg .px{text-align:right;min-width:5.6rem}
.lg .px .net{font-weight:600}
.lg .px .barre{display:block;font-size:.74rem;color:var(--tx2);text-decoration:line-through}
.lg .tot{text-align:right;min-width:5.6rem;font-weight:700}
.lg .act{display:flex;gap:.3rem;align-items:center}
.lg .act .tot{margin-right:.45rem}
.qte{display:inline-flex;align-items:center;border:1px solid var(--v12);border-radius:99px;overflow:hidden}
.qte{padding:2px}
.qte button{border:0;border-radius:99px;background:none;width:28px;height:28px;min-height:0;padding:0;font-size:1rem;line-height:1}
.qte button:hover:not(:disabled){background:var(--v08)}
.qte strong{min-width:1.8rem;text-align:center;font-size:.9rem}
.rab-pill{display:inline-flex;align-items:center;gap:.3rem;padding:.08rem .5rem;border-radius:99px;
  background:rgba(var(--or-rgb),.16);color:var(--tx-or);font-size:.72rem;font-weight:700}
.rab-note{font-size:.74rem;color:var(--tx2);font-style:italic}
.ico-btn{width:32px;height:32px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:99px}
.ico-btn svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.ico-btn.on{border-color:var(--or);color:var(--tx-or)}

/* L editeur de rabais d un article : sous sa ligne, jamais une autre fenetre. */
.edit{grid-column:1 / -1;margin-top:.5rem;padding:.75rem .8rem;border:1px solid var(--v10);border-radius:12px;background:var(--f-carte2)}
.edit .titre{font-size:.76rem;font-weight:700;color:var(--tx2);margin-bottom:.45rem}
.puces{display:flex;flex-wrap:wrap;gap:.3rem;margin-bottom:.55rem}
.puces button{border-radius:99px;padding:.22rem .7rem;font-size:.8rem}
.puces button.on{background:var(--or);border-color:var(--or);color:#17202c;font-weight:700}
.edit .g-ed{display:grid;grid-template-columns:7rem 8.5rem minmax(0,1fr);gap:.5rem;align-items:end}
/* Le NOUVEAU PRIX (2026-10-14) : il exige le NIP, et la regle de non-cumul est ecrite sous les champs. */
.edit .regle{font-size:.73rem;color:var(--tx2);margin-top:.45rem;line-height:1.4}
.boite.nip{max-width:26rem}
.boite.nip .resume{font-size:.84rem;color:var(--tx2);margin:0 0 .7rem;line-height:1.45}
#nip-saisie,.nip-champ{font-size:1.2rem;letter-spacing:.35em;text-align:center;font-variant-numeric:tabular-nums}
.nip-msg{min-height:1.3em;font-size:.8rem;margin-top:.45rem;color:var(--tx2)}
.nip-msg.err{color:var(--tx-err)}.nip-msg.bon{color:var(--tx-ok)}
.nip-actuel{display:flex;align-items:center;gap:.6rem;padding:.5rem .7rem;border:1px solid var(--v10);border-radius:10px;margin-bottom:.5rem}
.nip-actuel strong{font-size:1.15rem;letter-spacing:.3em;font-variant-numeric:tabular-nums}
.nip-actuel button{margin-left:auto}
.edit .fin{display:flex;justify-content:flex-end;gap:.4rem;margin-top:.6rem;align-items:center}
.edit .apercu{margin-right:auto;font-size:.8rem;color:var(--tx2)}
.pct-champ{position:relative}
.pct-champ input{padding-right:1.8rem}
.pct-champ i{position:absolute;right:.7rem;top:50%;transform:translateY(-50%);font-style:normal;color:var(--tx2);font-size:.85rem;pointer-events:none}

/* Bascule $ / % du rabais sur la vente. */
/* La bascule REMPLIT sa colonne (sa capture du 2026-10-04 : un vide a droite du
   <<  % >>). Deux moitiés égales, la choisie en pastille arrondie a l interieur. */
.seg{display:flex;width:100%;gap:3px;padding:3px;border:1px solid var(--v12);border-radius:10px;min-height:38px;background:var(--f-champ)}
.seg button{flex:1 1 0;border:0;border-radius:7px;background:none;padding:0;font-weight:700;color:var(--tx2);min-height:0}
.seg button:hover:not(.on){background:var(--v06);color:var(--tx)}
.seg button.on{background:var(--or);color:#17202c}
.rab-vente{display:grid;grid-template-columns:8.5rem 6.5rem minmax(0,1fr);gap:.5rem;align-items:end}

/* Totaux : la ligne du total ne peut pas se confondre avec une taxe. */
.tot .l{display:flex;justify-content:space-between;gap:1rem;padding:.16rem 0;font-size:.86rem}
.tot .l > span:last-child{font-variant-numeric:tabular-nums}
.tot .l.rab{color:var(--tx-or)}
.tot .l.grand{margin-top:.35rem;padding-top:.4rem;border-top:1px solid var(--v12);font-size:1.22rem;font-weight:800}

button{font:inherit;cursor:pointer;border-radius:10px;padding:.4rem .85rem;
  border:1px solid var(--v14);background:var(--v04);
  color:var(--tx);transition:background .13s,border-color .13s}
button:hover:not(:disabled){background:var(--v08);border-color:var(--v28)}
button:disabled{opacity:.4;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#17202c;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair);border-color:var(--or-clair)}
button.large{width:100%;padding:.75rem .9rem;font-size:1.05rem;margin-top:.6rem;border-radius:12px}
.rang-vente{display:flex;gap:.5rem}
.rang-vente #btn-vider{width:auto;flex:0 0 auto;font-size:.92rem}
.rang-vente #btn-vider.arme{border-color:rgba(230,110,90,.7);color:var(--tx-err2)}
.rang-vente #btn-vendre{flex:1 1 auto;min-width:0}
button.large .tourne{display:inline-block;width:1em;height:1em;margin-right:.55rem;vertical-align:-.15em;
  border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:tourne .8s linear infinite}
@keyframes tourne{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion: reduce){button.large .tourne{animation-duration:2.4s}}
button.mini{padding:.22rem .6rem;font-size:.78rem}

/* ⚠ LA LISTE DES CLIENTS FLOTTE (sa demande du 2026-10-04 : << une liste
   flottante des noms sans nous deformer la zone >>). Glissee dans la carte, elle
   repoussait tout ce qui suit. Elle est en position FIXE, calee sous le champ
   tape : la colonne de droite defile, une liste absolue y serait coupee. */
#c-res{position:fixed;z-index:40;display:none}
#c-res.ouverte{display:block}
.liste-cli{background:var(--f-carte);border:1px solid var(--v14);border-radius:12px;overflow:hidden;
  box-shadow:0 14px 36px rgba(0,0,0,.45);max-height:18rem;overflow-y:auto}
.liste-cli .tete-l{padding:.4rem .75rem;font-size:.72rem;color:var(--tx2);border-bottom:1px solid var(--v07)}
.cli{display:flex;align-items:center;gap:.6rem;padding:.5rem .75rem;cursor:pointer;border-top:1px solid var(--v06)}
.cli:first-of-type{border-top:0}
.cli:hover,.cli.on{background:var(--v06)}
.cli .av{width:2rem;height:2rem;flex:0 0 auto;border-radius:99px;display:flex;align-items:center;justify-content:center;
  font-weight:800;font-size:.8rem;background:var(--v06);color:var(--tx-gris2)}
.cli .t{min-width:0}
.cli .n{font-weight:700;font-size:.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cli .m{color:var(--tx2);font-size:.75rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.jour .liste-cli{box-shadow:0 14px 36px rgba(15,23,42,.18)}

.case{display:flex;align-items:flex-start;gap:.5rem;margin-top:.5rem;font-size:.8rem;cursor:pointer}
.case .exp{display:block;color:var(--tx2);font-size:.73rem;line-height:1.45}

.pied{flex:0 0 auto;display:flex;justify-content:space-between;align-items:center;
  gap:.6rem;padding:.6rem 1.2rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.8rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
.actions{flex:0 0 auto;display:flex;gap:.4rem}

.aide{font-size:.73rem;color:var(--tx2);line-height:1.4;margin-top:.4rem}
.vide{padding:2.2rem 1rem;text-align:center;color:var(--tx2);font-size:.88rem}
.vide svg{display:block;margin:0 auto .6rem;width:34px;height:34px;fill:none;stroke:var(--tx3);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}

/* Le compte rendu de vente : un voile, pas une autre fenetre. */
.voile{position:fixed;inset:0;background:rgba(8,12,20,.82);display:flex;
  align-items:center;justify-content:center;padding:1.5rem;z-index:50}
.voile .boite{background:var(--f-carte);border:1px solid var(--v12);
  border-radius:16px;padding:1.2rem 1.35rem;max-width:34rem;width:100%}
.voile h3{margin:0 0 .6rem;font-size:1.08rem;font-weight:700}
.voile .rangee{display:flex;justify-content:space-between;gap:1rem;
  padding:.3rem 0;font-size:.87rem;border-top:1px solid var(--v06)}
.voile .rangee:first-of-type{border-top:0}
.voile .fin{display:flex;gap:.45rem;justify-content:flex-end;margin-top:.9rem}
.voile .lien{display:flex;gap:.4rem;margin-top:.55rem}
.voile .lien input{font-family:ui-monospace,monospace;font-size:.78rem}
/* La demande de congé (2026-11-23) */
.dc-ch{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem .7rem;margin:.2rem 0 .4rem}
.dc-ch label{display:flex;flex-direction:column;gap:.25rem;font-size:.74rem;font-weight:600;color:var(--tx2)}
.dc-ch label.large{grid-column:1 / -1}
.dc-ch input,.dc-ch select{height:2.2rem;color:var(--tx)}
.dc-l{display:flex;align-items:center;gap:.6rem;padding:.4rem 0;border-top:1px solid var(--v06);font-size:.82rem}
.dc-l .tx{margin-right:auto;display:flex;flex-direction:column;line-height:1.35}
.dc-l small{color:var(--tx2);font-size:.74rem}
.dc-p{font-size:.7rem;font-weight:700;padding:.1rem .5rem;border-radius:99px;white-space:nowrap;background:var(--ep-neutre-f,var(--v08));color:var(--ep-neutre-t,var(--tx2))}
.dc-p.v{background:var(--ep-vert-f,rgba(74,222,128,.14));color:var(--ep-vert-t,var(--tx-ok))}
.dc-p.r{background:var(--ep-rouge-f);color:var(--ep-rouge-t)}
.dc-p.a{background:var(--ep-ambre-f);color:var(--ep-ambre-t)}

html.jour .tete{background:#faf8f3}
html.jour .rab-pill{background:rgba(var(--or-jour-rgb),.12);color:#6f5530}
html.jour .tot .l.rab{color:#6f5530}
html.jour .ico-btn.on{border-color:var(--or-jour);color:#6f5530}
html.jour .puces button.on,html.jour .seg button.on{background:var(--or-jour);border-color:var(--or-jour);color:#ffffff}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/* Les icones au trait de la fenetre. */
const SVG_LOUPE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
const SVG_PCT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5L5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/></svg>';
const SVG_X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const SVG_SAC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';

/** Page complète de la fenêtre native « Vente au comptoir ».
 *  `mode` : '' (normal) ; 'attente' = compte rendu temoin d un paiement en
 *  attente ; 'rabais' = une vente temoin avec un article rabaisse et l editeur
 *  ouvert. Les deux temoins sont INERTES (aucune vente) et servent aux bancs :
 *  ces etats n existent qu apres des clics, que le banc ne fait pas. */
function pageCaisse(mode) {
  const attenteTemoin = String(mode || '') === 'attente';
  const rabaisTemoin = String(mode || '') === 'rabais';
  return `${TETE()}
<title>${T("Vente au comptoir — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.payments}</span><h1>${T("Vente au comptoir")}</h1>
  <span class="pastille-par" id="sous"></span>
  <button id="btn-comptoir" class="mini" style="margin-left:auto;display:none"
    title="${T("Plein écran, texte et boutons agrandis — pour la tablette ou l’écran de caisse. Échap pour sortir.")}">${T("Mode comptoir")}</button>
  <button id="btn-afficheur" class="mini"
    title="${T("Ouvrir l’écran tourné vers le client, à poser sur un second moniteur")}">${T("Affichage client")}</button>
  <!-- (2026-11-22, module Employés) Le pointage de la personne connectée : entrée, puis sortie. Caché si le module manque. -->
  <button id="btn-pointer" class="mini" style="display:none"></button>
  <!-- (2026-11-23) Demander un congé : la gestion l'accepte ou le refuse dans Employés et paie. -->
  <button id="btn-conge" class="mini" style="display:none" title="${T("Demander un congé : la gestion l’accepte ou le refuse dans Employés et paie.")}">${T("Demander un congé")}</button>
  <!-- Le NIP des prix modifies (2026-10-14) : montre à l’administrateur général seulement ; le serveur
       refuse de toute facon tout autre role. -->
  <button id="btn-nip" class="mini" style="display:none"
    title="${T("Voir ou changer le NIP exigé pour modifier un prix à la caisse")}">${T("NIP des prix")}</button></div>
<!-- LA CAISSE HORS LIGNE (2026-11-22) : caché tant que le réseau est là et que la file est vide. -->
<div class="hl" id="hl" role="status" aria-live="polite" style="display:none"><span class="hl-t" id="hl-t"></span>
  <span class="hl-b"><button type="button" class="mini" id="hl-env">${T("Envoyer maintenant")}</button>
  <button type="button" class="mini" id="hl-rel" style="display:none">${T("Réessayer les refusées")}</button></span></div>
<div class="corps" id="corps">
  <div class="col">
    <div class="carte">
      <div class="scan">${SVG_LOUPE}<input aria-label="${T("Scannez le code-barres, ou tapez un nom d’article")}" id="scan" autocomplete="off" placeholder="${T("Scannez le code-barres, ou tapez un nom d’article…")}"></div>
      <div id="res"></div>
    </div>
    <div class="carte plein">
      <div class="entete"><h2>${T("Articles")} <span class="compte num" id="nb-art"></span></h2></div>
      <div class="lignes" id="lignes" data-pages="caisse-lignes" data-pages-fin></div>
    </div>
    <div class="carte tot" id="totaux"></div>
  </div>
  <div class="col droite">
   <div class="defile">
    <div class="carte">
      <h2>${T("Client")}<span class="lie" id="lie"></span></h2>
      <div class="champs">
        <input aria-label="${T("Nom")}" id="c-nom" autocomplete="off" placeholder="${T("Nom")}">
        <div class="g2">
          <input aria-label="${T("Courriel")}" id="c-mail" autocomplete="off" inputmode="email" placeholder="${T("Courriel")}">
          <input aria-label="${T("Téléphone — 000 000-0000")}" id="c-tel" autocomplete="off" inputmode="tel" placeholder="${T("Téléphone — 000 000-0000")}">
        </div>
      </div>
      <div id="c-res"></div>
      <!-- (2026-11-22, sa demande) L ENTREPRISE ET L ADRESSE DE FACTURATION, saisies à la main : elles vont sur la facture
           et METTENT À JOUR le profil du client au moment de la vente. Les taxes restent celles du comptoir (Québec). -->
      <details class="fact" id="c-fact-zone">
        <summary title="${T("Facultatif. Remplie, elle va sur la facture et dans le profil du client ; les taxes restent celles du comptoir.")}">${T("Entreprise et adresse de facturation")}</summary>
        <div class="champs">
          <input aria-label="${T("Nom d’entreprise")}" id="c-entr" autocomplete="off" maxlength="120" placeholder="${T("Nom d’entreprise (facultatif)")}">
          <input aria-label="${T("Adresse de facturation — rue")}" id="c-fact-rue" autocomplete="off" maxlength="160" placeholder="${T("Adresse de facturation — rue")}">
          <div class="g3">
            <input aria-label="${T("Ville")}" id="c-fact-ville" autocomplete="off" maxlength="80" placeholder="${T("Ville")}">
            <select aria-label="${T("Province")}" id="c-fact-prov"></select>
            <input aria-label="${T("Code postal")}" id="c-fact-cp" autocomplete="off" maxlength="10" placeholder="${T("Code postal")}">
          </div>
        </div>
      </details>
      <label class="case" id="c-creer-zone"><input type="checkbox" id="c-creer">
        <span>${T("Ouvrir un compte et lui envoyer le lien pour le finaliser")}
        <span class="exp">${T("Courriel requis. Historique et retours pour lui ; aucune inscription à l’infolettre.")}</span></span></label>
      <div class="sep"></div>
      <div class="rab-vente">
        <div class="ch"><span>${T("Rabais sur la vente")}</span>
          <div class="seg" role="group" aria-label="${T("Rabais en dollars ou en pourcentage")}">
            <button type="button" id="rt-montant" class="on" aria-pressed="true">$</button>
            <button type="button" id="rt-pct" aria-pressed="false">%</button>
          </div></div>
        <label class="ch"><span>${T("Valeur")}</span><input id="v-rab" class="num" inputmode="decimal" value="" placeholder="0${SEP_DEC()}00" title="${T("Rabais")}"></label>
        <label class="ch"><span>${T("Remarque")}</span><input id="v-rabnote" list="sugg-rab" maxlength="200" autocomplete="off" placeholder="${T("ex. : client fidèle")}"></label>
      </div>
      <!-- Rempli par le script depuis SZ_DONNEES.suggRab (voir plus bas). -->
      <datalist id="sugg-rab"></datalist>
    </div>
    <div class="carte">
      <h2>${T("Encaissement")}</h2>
      <div class="g2">
        <label class="ch"><span>${T("Mode de paiement")}</span><select id="v-paie"></select></label>
        <label class="ch"><span>${T("Facture")}</span><select id="v-remise" title="${T("Ce qu’on fait de la facture après la vente")}"></select></label>
      </div>
      <input aria-label="${T("Note interne (facultatif)")}" id="v-note" placeholder="${T("Note interne (facultatif)")}" style="margin-top:.55rem">
      <!-- Reinitialiser a cote de Effectuer la vente, sur la MEME rangee : sa
           demande du 2026-10-05. L ancien << Vider la vente >> du pied passait
           inapercu et laissait le client, la remarque et la note en place.
           Meme rangee = aucune hauteur ajoutee (regle : pas de defilement). -->
      <div class="rang-vente">
        <button class="large" id="btn-vider" disabled title="${T("Tout effacer : articles, rabais, client et note")}">${T("Réinitialiser la vente")}</button>
        <button class="prim large" id="btn-vendre" disabled>${T("Effectuer la vente")}</button>
      </div>
    </div>
   </div>
  </div>
</div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
  window.szModeAncre = function(actif){
    var t = document.querySelector('.tete'); if (!t) return;
    var b = document.getElementById('sz-detacher');
    if (!b) { b = document.createElement('button'); b.id='sz-detacher'; b.type='button'; b.className='mini'; t.appendChild(b); }
    if (actif) { b.textContent='${T("⧉ Détacher")}'; b.title='${T("Ouvrir cet écran dans sa propre fenêtre")}'; b.onclick=function(){ if(P&&P.detacher)P.detacher(); }; }
    else { b.textContent='${T("⚓ Ancrer")}'; b.title='${T("Ramener cet écran dans la fenêtre principale")}'; b.onclick=function(){ if(P&&P.ancrer)P.ancrer(); }; }
  };
${JS_ACTIVITE()}${JS_DIRE()}
  var CTX = null;            // contexte recu du site (provinces, moyens, droits)
  // { productId, name, sku, size, color, price, quantity, rabaisPct?, rabaisNote? }
  // ⚠ price reste le PRIX COURANT recu du site ; le pourcentage voyage a cote et
  // c est le site qui en tire le prix net (TOT.lignes).
  var LIGNES = [];
  // La photo de chaque article, par produit : elle voyage A COTE des lignes (la vente ne la lit jamais).
  var IMGS = {};
  var CLI = null;            // identifiant du compte lie, s il y en a un
  var TOT = null;            // dernier compte rendu de totaux, venu du SITE
  var TROUVES = [];          // fiches clientes trouvees, retenues entieres
  var EDIT = -1;             // ligne dont l editeur de rabais est ouvert
  var RABTYPE = 'montant';   // rabais sur la vente : 'montant' | 'pct'
  var RABNIP = null;         // autorisation du rabais sur la vente : { jeton, type, valeur } (NIP verifie)
  var enVente = false;
  /* TAP TO PAY (2026-11-22) : le jeton PAYÉ (confirmé par le serveur après relecture de Square) que la prochaine vente
     consommera. Gardé si la vente est refusée pour une autre raison (client manquant…) : l argent est déjà pris. */
  var TAPJ = null, TAPMIN = null;
  var PUCES = [10, 15, 20, 25, 30, 40, 50];
  /* ⚠ LES SUGGESTIONS DE REMARQUE SONT DES DONNEES (2026-10-25, audit). Choisies, elles deviennent la
     remarque, conservee a la facture, au registre des rabais et au journal. Passees par T(), une caisse
     en anglais y ecrivait « Minor defect ». Elles restent donc en francais, declarees ici : le nom
     SZ_DONNEES est reconnu par les bancs de langue (voir tools/textes-visibles.js). */
  var SZ_DONNEES = {
    suggRab: 'Petit défaut|Fin de série|Article de démonstration|Dernier en stock|Geste commercial|Client fidèle|Rabais employé'
  };

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  (function(){
    var dl = document.getElementById('sugg-rab');
    if (dl) dl.innerHTML = SZ_DONNEES.suggRab.split('|').map(function(s){ return '<option value="' + esc(s) + '">'; }).join('');
  })();
  /* ⚠ Le symbole change de COTE en anglais : << $12.50 >>. Voir szArgent (socle). */
  function argent(n){ return szArgent(n); }
  function pctTxt(n){ return szNombre(n, 2).replace(/[.,]00$/, '') + ' %'; }

  var MOTIFS = {
    tap_hors_ligne:     '${T("Hors ligne : Tap to Pay exige le réseau (Square doit confirmer le paiement). Encaissez autrement, ou attendez le retour du réseau.")}',
    tap_minimum:        '${T("Tap to Pay : le total doit être d’au moins 1,00 $.")}',
    tap_montant:        '${T("Le total a changé depuis le paiement par Tap to Pay. Remettez la vente comme elle était, ou remboursez le paiement dans Square.")}',
    tap_jeton:          '${T("Tap to Pay : aucun paiement confirmé pour cette vente.")}',
    tap_non_paye:       '${T("Tap to Pay : Square n’a pas confirmé le paiement.")}',
    tap_deja_consomme:  '${T("Ce paiement Tap to Pay a déjà servi à une autre vente.")}',
    tap_reseau:         '${T("Tap to Pay : le serveur ne répond pas. Réessayez dans un instant — le paiement confirmé reste gardé.")}',
    tap_base:           '${T("Tap to Pay : le serveur ne répond pas. Réessayez dans un instant — le paiement confirmé reste gardé.")}',
    tap_droit:          '${T("Votre rôle ne permet pas d’encaisser une vente.")}',
    lien_hors_ligne:    '${T("Hors ligne : le lien de paiement ne peut pas être créé (Square doit le fabriquer). Encaissez sur place — comptant, Interac ou terminal — ou attendez le retour du réseau.")}',
    nip_hors_ligne:     '${T("Hors ligne : un prix modifié ou un rabais autorisé par NIP ne peut pas être vérifié. Retirez-le, ou attendez le retour du réseau.")}',
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne permet pas d’encaisser une vente.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps. Réessayez ; si cela persiste, rechargez-la (Ctrl+R).")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    introuvable:        '${T("Cet article n’existe plus.")}',
    aucun_article:      '${T("Aucun article dans la vente.")}',
    total_invalide:     '${T("Total invalide — la vente n’a pas été enregistrée.")}',
    client_requis:      '${T("Le nom du client est obligatoire — aucune vente anonyme.")}',
    courriel_invalide:  '${T("Un courriel valide est requis pour ouvrir un compte.")}',
    taxes_indisponibles:'${T("Moteur de taxes indisponible — n’encaissez pas.")}',
    // Le prix modifie et son NIP (2026-10-14).
    aucun_nip:          '${T("Aucun NIP défini — un administrateur général doit en créer un.")}',
    nip_faux:           '${T("NIP incorrect.")}',
    bloque:             '${T("Trop d’essais : les prix modifiés et les rabais sont bloqués pour quelques minutes.")}',
    prix_invalide:      '${T("Le nouveau prix doit être un montant supérieur à zéro.")}',
    prix_nip_echu:      '${T("Une autorisation par NIP n’est plus valable (30 minutes, une seule vente) — retapez le NIP.")}',
    rabais_nip_requis:  '${T("Un rabais exige le NIP de la boutique.")}',
    pct_invalide:       '${T("Le pourcentage doit être entre 0 et 100.")}',
    rabais_invalide:    '${T("Le rabais doit être supérieur à zéro.")}',
    nip_invalide:       '${T("Le NIP compte de 4 à 8 chiffres.")}',
    superadmin_requis:  '${T("Réservé aux administrateurs généraux.")}',
    role_perime:        '${T("Votre rôle a changé depuis la connexion — reconnectez-vous.")}',
    reseau:             '${T("Le serveur n’a pas répondu — rien n’a été modifié.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(m){ return MOTIFS[m] || '${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.'; }

  // ⚠ UN SEUL POINT D APPEL, avec le rattrapage CHAINE : ce que le premier << then >>
  // LEVE deviendrait sinon un rejet non traite, invisible dans une fenetre native.
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }

  /* ⚠ UNE VENTE AU COMPTOIR SE FAIT TOUJOURS AU QUÉBEC (sa décision, 2026-10-05) :
     la liste « Province » est partie, et les taxes sont celles du Québec quelle
     que soit l adresse du client — elle ne sert plus à rien ici. */
  var PROV = 'QC';
  /* ⚠ ET SANS LIVRAISON (sa décision, 2026-10-05) : le client repart avec
     l article. Le champ est parti ; le coeur reçoit toujours 0. */
  var LIV = '0';
  function val(id){ var e = document.getElementById(id); return e ? e.value : ''; }

  // ══ TOTAUX ════════════════════════════════════════════════════════════════
  // ⚠ ILS VIENNENT DU SITE, TOUJOURS — rabais compris.
  var totT = null;
  function majTotaux(){
    clearTimeout(totT);
    // Anti-rebond : plusieurs changements a la suite, un seul aller-retour.
    totT = setTimeout(function(){
      if (!LIGNES.length) { TOT = null; dessinerTotaux(); dessinerLignes(); majBouton(); return; }
      appeler('caisse:totaux', [LIGNES, PROV, LIV, val('v-rab'), RABTYPE]).then(function(r){
        if (!r.ok) { TOT = null; dire(expliquer(r.motif), 'err'); }
        else { TOT = r; dire(''); }
        dessinerTotaux(); dessinerLignes(); majBouton(); diffuser();
      });
    }, 150);
  }

  /* ⚠ L AFFICHEUR SUIT LE PANIER, ET LE MESSAGE PART DE LA FENETRE PRINCIPALE
     (caisse:diffuser) : son canal n accepte qu elle. Vide quand la vente est vide :
     le client suivant ne doit pas voir le panier du precedent. */
  function diffuser(){
    appeler('caisse:diffuser', [LIGNES, PROV, LIV, val('v-rab'), RABTYPE])
      .then(function(){ /* l afficheur ne doit jamais faire tomber la caisse */ });
  }

  function dessinerTotaux(){
    var z = document.getElementById('totaux');
    if (!TOT) {
      z.innerHTML = '<div class="vide" style="padding:1rem">' + (LIGNES.length
        ? '${T("Calcul des totaux…")}' : '${T("Les totaux s’afficheront ici.")}') + '</div>';
      return;
    }
    var brut = (TOT.sousTotalBrut != null) ? TOT.sousTotalBrut : TOT.sousTotal;
    var h = '<div class="l"><span>${T("Sous-total")}</span><span>' + argent(brut) + '</span></div>';
    if (TOT.rabaisArticles > 0) h += '<div class="l rab"><span>${T("Rabais sur les articles")}</span><span>−' + argent(TOT.rabaisArticles) + '</span></div>';
    // Un prix modifie A LA HAUSSE rend l ecart negatif : on l ecrit comme un ajout, jamais « −−x ».
    if (TOT.rabaisArticles < 0) h += '<div class="l"><span>${T("Prix modifiés à la hausse")}</span><span>+' + argent(-TOT.rabaisArticles) + '</span></div>';
    if (TOT.rabais > 0) h += '<div class="l rab"><span>${T("Rabais sur la vente")}'
      + (TOT.rabaisType === 'pct' ? ' (' + pctTxt(TOT.rabaisValeur) + ')' : '') + '</span><span>−' + argent(TOT.rabais) + '</span></div>';
    (TOT.taxes || []).forEach(function(x){
      // Le taux est affiche : il permet de verifier une taxe d un coup d oeil.
      var taux = szNombre(Math.round((x.taux || 0) * 1000000) / 10000, 4);
      h += '<div class="l"><span>' + esc(x.nom) + ' (' + taux + ' %)</span><span>' + argent(x.montant) + '</span></div>';
    });
    h += '<div class="l grand"><span>${T("Total")}</span><span>' + argent(TOT.total) + '</span></div>';
    z.innerHTML = h;
  }

  function majBouton(){
    var b = document.getElementById('btn-vendre');
    // ⚠ LE NOM DU CLIENT FAIT PARTIE DES CONDITIONS : le site refuse une vente
    // anonyme, autant le dire avant d avoir tout saisi.
    var nomOk = !!val('c-nom').trim();
    // « Courriel seulement » sans adresse valide : le client repartirait sans aucune facture.
    /* ⚠ ANTISLASHS DOUBLES (2026-10-25, audit) : on est dans un gabarit Node, qui mange un antislash
       simple. Ecrit « [^s@] », le motif excluait la LETTRE s : « sophie@gmail.com » etait refuse et la
       vente devenait impossible en « Courriel seulement ». Meme motif que _posVente (admin.js). */
    var mailOk = val('v-remise') !== 'courriel' || /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(val('c-mail').trim());
    /* ⚠ PLUS DE CADRE ROUGE SUR « NOM » (2026-10-14, sa demande : « pas besoin de me mettre le champ en rouge
       dès que l on a entré un produit »). Le bouton dit déjà « Nom du client requis » : le rouge, posé au premier
       article, accusait d une faute qu on n avait pas encore eu le temps de ne pas commettre. */
    var pret = !!(TOT && TOT.total > 0 && LIGNES.length && nomOk && mailOk && CTX && CTX.peutVendre && !enVente);
    b.disabled = !pret;
    /* Pendant l enregistrement : bouton FERME et un cercle qui tourne — un second
       clic ne doit pas pouvoir creer une seconde vente. */
    if (enVente) {
      b.innerHTML = '<span class="tourne" aria-hidden="true"></span>${T("Commande en traitement…")}';
    } else {
      b.textContent = pret ? '${T("Effectuer la vente")} (' + argent(TOT.total) + ')'
        : (LIGNES.length && !nomOk ? '${T("Nom du client requis")}'
          : (LIGNES.length && !mailOk ? '${T("Courriel du client requis")}' : '${T("Effectuer la vente")}'));
    }
    // Actif des que QUOI QUE CE SOIT est saisi, pas seulement des articles : un
    // client ou un rabais laisse d une vente abandonnee se reinitialise aussi.
    document.getElementById('btn-vider').disabled = enVente || !(LIGNES.length || CLI
      || ['c-nom', 'c-mail', 'c-tel', 'v-note', 'v-rabnote'].some(function(id){ return val(id).trim(); })
      || (parseFloat(String(val('v-rab')).replace(',', '.')) || 0) > 0);
  }

  // ══ ARTICLES ══════════════════════════════════════════════════════════════
  // Le prix NET d une ligne : celui que le site a rendu. Tant qu il n est pas
  // arrive, on montre le prix courant — jamais un pourcentage calcule ici.
  function netDe(i){
    var t = TOT && TOT.lignes && TOT.lignes[i];
    return t ? t.prix : LIGNES[i].price;
  }

  function dessinerLignes(){
    var z = document.getElementById('lignes');
    var nb = 0; LIGNES.forEach(function(l){ nb += l.quantity; });
    document.getElementById('nb-art').textContent = nb ? String(nb) : '';
    if (!LIGNES.length) {
      z.innerHTML = '<div class="vide">${SVG_SAC}${T("Aucun article — scannez un code-barres pour commencer.")}</div>';
      return;
    }
    var garder = document.activeElement && document.activeElement.id;
    z.innerHTML = LIGNES.map(function(l, i){
      var det = [l.size, l.color].filter(Boolean).join(' / ') || '—';
      // Prix modifie (2026-10-14) : il REMPLACE le pourcentage, les deux ne se cumulent jamais.
      var force = !!l.prixForce;
      var pct = force ? 0 : (parseFloat(String(l.rabaisPct || '').replace(',', '.')) || 0);
      var net = netDe(i);
      var h = '<div class="lg' + (EDIT === i ? ' ouverte' : '') + '">'
        + '<div class="rf-prod">' + szVignette(IMGS[l.productId], String(l.name || '?').trim(), '', l.name) + '<div style="min-width:0">'
        + '<div class="rf-nom">' + esc(l.name) + '</div>'
        + '<div class="rf-sous"><span>' + esc(det) + '</span>'
        + (l.sku ? '<span>·</span><span class="rf-code">' + esc(l.sku) + '</span>' : '')
        + (pct > 0 ? '<span class="rab-pill">−' + esc(pctTxt(pct)) + '</span>' : '')
        + (force ? '<span class="rab-pill" title="' + (l.prixForce.superadmin ? '${T("Prix modifié — administrateur général")}' : '${T("Prix modifié — NIP vérifié par le serveur")}') + '">${T("Prix modifié")}</span>' : '')
        + ((pct > 0 || force) && l.rabaisNote ? '<span class="rab-note">' + esc(l.rabaisNote) + '</span>' : '')
        + '</div></div></div>'
        + '<span class="qte"><button data-q="' + i + '" data-d="-1" aria-label="${T("Retirer un")}">−</button>'
        + '<strong class="num">' + l.quantity + '</strong>'
        + '<button data-q="' + i + '" data-d="1" aria-label="${T("Ajouter un")}">+</button></span>'
        + '<span class="px num"><span class="net">' + argent(net) + '</span>'
        + ((pct > 0 || (force && net !== l.price)) ? '<span class="barre">' + argent(l.price) + '</span>' : '') + '</span>'
        + '<span class="act"><span class="tot num">' + argent(net * l.quantity) + '</span>'
        + '<button class="ico-btn' + (pct > 0 || force ? ' on' : '') + '" data-rab="' + i + '" title="${T("Rabais sur cet article")}" aria-label="${T("Rabais sur cet article")}">${SVG_PCT}</button>'
        + '<button class="ico-btn" data-retirer="' + i + '" title="${T("Retirer")}" aria-label="${T("Retirer")}">${SVG_X}</button></span>';
      if (EDIT === i) h += editeur(l, i, pct);
      return h + '</div>';
    }).join('');
    if (garder && EDIT >= 0) { var g = document.getElementById(garder); if (g) g.focus(); }
  }

  /* L editeur de rabais d un article : pourcentage (puces ou saisie libre) et
     REMARQUE. ⚠ Il ne calcule rien : l apercu du prix vient du site au prochain
     aller-retour, apres << Appliquer >>. */
  /* LE NOUVEAU PRIX (2026-10-14, sa demande : « changer le prix au besoin ; par contre si on le fait on
     doit devoir entrer un NIP de securite »). Il est saisi ici, mais il n est ACCEPTE qu apres le NIP :
     le serveur rend un jeton a usage unique (ce produit, ce prix), et c est lui que la vente presente.
     ⚠ REGLE DE NON-CUMUL, la plus simple et ecrite a l ecran : un nouveau prix REMPLACE le pourcentage.
     La remarque sert de motif dans les deux cas. */
  function editeur(l, i, pct){
    var force = !!l.prixForce;
    var prixVal = force ? l.prixForce.prix : (l.prixVoulu || null);
    return '<div class="edit">'
      + '<div class="titre">${T("Rabais sur cet article, pour cette vente seulement")}</div>'
      + '<div class="puces">' + PUCES.map(function(p){
          return '<button type="button" data-puce="' + p + '"' + (pct === p ? ' class="on"' : '') + '>' + p + ' %</button>'; }).join('') + '</div>'
      + '<div class="g-ed">'
      + '<label class="ch"><span>${T("Pourcentage")}</span><span class="pct-champ"><input id="ed-pct" class="num" inputmode="decimal" value="' + (pct > 0 ? esc(String(l.rabaisPct)) : '') + '" placeholder="0"><i>%</i></span></label>'
      + '<label class="ch"><span>${T("Nouveau prix")}</span><input id="ed-prix" class="num" inputmode="decimal" autocomplete="off" value="' + (prixVal != null ? esc(szNombre(prixVal, 2)) : '') + '" placeholder="' + esc(szArgentChamp(0)) + '" title="${T("Nouveau prix unitaire — exige le NIP de sécurité")}"></label>'
      + '<label class="ch"><span>${T("Remarque")}</span><input id="ed-note" list="sugg-rab" maxlength="200" autocomplete="off" value="' + esc(l.rabaisNote || '') + '" placeholder="${T("ex. : petit défaut à la manche")}"></label>'
      + '</div>'
      + '<div class="regle">${T("Un nouveau prix remplace le pourcentage (ils ne se cumulent pas). Prix et rabais exigent le NIP de sécurité, sauf pour un administrateur général. La remarque en est le motif.")}</div>'
      + '<div class="fin"><span class="apercu">' + ((pct > 0 || force) ? '${T("Prix courant")} ' + argent(l.price) + ' → ' + argent(netDe(i)) : '${T("Prix courant")} ' + argent(l.price)) + '</span>'
      + ((pct > 0 || force) ? '<button type="button" class="mini" data-rab-retirer="' + i + '">${T("Retirer le rabais")}</button>' : '')
      + '<button type="button" class="mini" data-rab-fermer="1">${T("Fermer")}</button>'
      + '<button type="button" class="mini prim" data-rab-appliquer="' + i + '">${T("Appliquer")}</button></div>'
      + '</div>';
  }

  // « 12,50 », « 12.50 $ », « 1 234,5 » : un montant saisi a la quebecoise, ou NaN.
  function lirePrix(s){
    var t = String(s == null ? '' : s).replace(/[\\s  $]/g, '').replace(',', '.');
    // ⚠ Antislash DOUBLE devant le point (2026-10-25, audit) : simple, le gabarit le mangeait, le point
    // valait alors « tout caractere », et « 12-50 » passait pour 12,00 $.
    if (!/^[0-9]+(\\.[0-9]{0,2})?$/.test(t)) return NaN;
    return Math.round(parseFloat(t) * 100) / 100;
  }

  function appliquerRabais(i){
    var l = LIGNES[i]; if (!l) return;
    var note = String(val('ed-note') || '').trim();
    /* LE NOUVEAU PRIX D ABORD : s il est saisi, il gagne, et le pourcentage est ignore (non-cumul). */
    var prixBrut = String(val('ed-prix') || '').trim();
    if (prixBrut) {
      var p = lirePrix(prixBrut);
      if (!(p > 0)) { dire(expliquer('prix_invalide'), 'err'); return; }
      // Meme prix, deja autorise : seule la remarque change, aucun NIP a retaper.
      if (l.prixForce && Math.round(l.prixForce.prix * 100) === Math.round(p * 100)) {
        l.rabaisNote = note; delete l.rabaisPct;
        EDIT = -1; dessinerLignes(); majTotaux();
        var s0 = document.getElementById('scan'); if (s0) s0.focus();
        return;
      }
      /* LE ADMINISTRATEUR GÉNÉRAL EST DISPENSE DU NIP (2026-10-14, sa demande). CTX.superadmin n est qu un
         affichage : c est le SERVEUR qui relit le role a l ecriture, et refuse la ligne a toute autre personne. */
      if (CTX && CTX.superadmin) {
        l.prixForce = { superadmin: true, prix: p, par: '' };
        delete l.rabaisPct; delete l.prixVoulu; delete l.rabaisNip;
        l.rabaisNote = note;
        EDIT = -1; dessinerLignes(); majTotaux();
        dire('${T("Prix modifié — administrateur général, sans NIP.")}', 'bon');
        var s1 = document.getElementById('scan'); if (s1) s1.focus();
        return;
      }
      demanderNipPrix(i, p, note);
      return;
    }
    var brut = String(val('ed-pct') || '').trim();
    var n = parseFloat(brut.replace(',', '.'));
    if (brut && !(n >= 0 && n <= 100)) { dire('${T("Le pourcentage doit être entre 0 et 100.")}', 'err'); return; }
    /* UN RABAIS EXIGE AUSSI LE NIP (2026-10-14, sa demande), sauf pour l’administrateur général. Le meme
       pourcentage deja autorise ne le redemande pas : seule la remarque change. */
    if (n > 0 && !(CTX && CTX.superadmin) && !(l.rabaisNip && l.rabaisNip.pct === n && !l.prixForce)) {
      demanderNipRabais(i, n, note);
      return;
    }
    delete l.prixForce; delete l.prixVoulu;
    if (!(n > 0)) { delete l.rabaisPct; delete l.rabaisNote; delete l.rabaisNip; }
    else { l.rabaisPct = brut; l.rabaisNote = note; }
    EDIT = -1;
    dessinerLignes(); majTotaux();
    var s = document.getElementById('scan'); if (s) s.focus();
  }

  /* ══ LE NIP DE SECURITE (2026-10-14) ═════════════════════════════════════════
     ⚠ LA FENETRE NE CONNAIT PAS LE NIP ET NE LE COMPARE PAS : la saisie part au serveur
     (caisse:nipVerifier), qui ne rend qu un JETON a usage unique pour CE produit a CE prix.
     Cinq essais faux bloquent la modification de prix quinze minutes — compte EN BASE, pour
     toute la boutique ; recharger la fenetre n y change rien. */
  function fermerVoileNip(){ var v = document.getElementById('voile-nip'); if (v) v.remove(); }
  /* UNE SEULE BOITE POUR LES TROIS GESTES (2026-10-14) : prix modifie, rabais d article, rabais sur la vente.
     o = { resume (HTML deja echappe), bouton, produitId, valeur, geste (null = prix), ok(r) }. */
  function demanderNip(o){
    fermerVoileNip();
    var v = document.createElement('div');
    v.className = 'voile'; v.id = 'voile-nip';
    v.innerHTML = '<div class="boite nip" role="dialog" aria-modal="true" aria-labelledby="nip-titre">'
      + '<h3 id="nip-titre">${T("NIP de sécurité")}</h3>'
      + '<p class="resume">' + o.resume + '</p>'
      + '<input id="nip-saisie" type="password" inputmode="numeric" autocomplete="off" maxlength="8" aria-label="${T("NIP de sécurité")}" placeholder="••••">'
      + '<div class="nip-msg" id="nip-msg" role="status" aria-live="polite"></div>'
      + '<div class="fin"><button type="button" id="nip-annuler">${T("Annuler")}</button>'
      + '<button type="button" class="prim" id="nip-valider">' + o.bouton + '</button></div></div>';
    document.body.appendChild(v);
    var champ = document.getElementById('nip-saisie'), msg = document.getElementById('nip-msg'), bv = document.getElementById('nip-valider');
    function nipMsg(t, cl){ msg.textContent = t || ''; msg.className = 'nip-msg' + (cl ? ' ' + cl : ''); }
    function fermer(){ fermerVoileNip(); var e = document.getElementById('ed-prix') || document.getElementById('scan'); if (e) e.focus(); }
    champ.oninput = function(){ var d = this.value.replace(/[^0-9]/g, '').slice(0, 8); if (d !== this.value) this.value = d; };
    function valider(){
      var nip = champ.value;
      if (!/^[0-9]{4,8}$/.test(nip)) { nipMsg(expliquer('nip_invalide'), 'err'); champ.focus(); return; }
      bv.disabled = true; nipMsg('${T("Vérification…")}');
      appeler('caisse:nipVerifier', [nip, o.produitId || '', o.valeur, o.geste || null]).then(function(r){
        bv.disabled = false;
        if (r.ok && r.jeton) { fermerVoileNip(); o.ok(r); return; }
        champ.value = '';
        if (r.motif === 'nip_faux') {
          nipMsg(r.restant > 0 ? '${T("NIP incorrect — essais restants :")} ' + r.restant
            : '${T("NIP incorrect — prix modifiés et rabais bloqués 15 minutes.")}', 'err');
        } else if (r.motif === 'bloque') {
          nipMsg('${T("Trop d’essais — prix modifiés et rabais bloqués. Minutes restantes :")} ' + (r.minutes || 1), 'err');
        } else nipMsg(expliquer(r.motif), 'err');
        champ.focus();
      });
    }
    bv.onclick = valider;
    document.getElementById('nip-annuler').onclick = fermer;
    v.addEventListener('keydown', function(ev){
      if (ev.key === 'Enter') { ev.preventDefault(); valider(); }
      else if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fermer(); }
    });
    champ.focus();
  }

  // La ligne a pu etre retiree pendant l aller-retour : on ne pose jamais une autorisation sur une autre.
  function ligneChangee(){ dire('${T("La vente a changé pendant la vérification — refaites la modification.")}', 'err'); }
  // apres : la suite (la vente reprend quand l autorisation de prix etait echue au moment d encaisser).
  function demanderNipPrix(i, prix, note, apres){
    var l = LIGNES[i]; if (!l) return;
    demanderNip({
      resume: esc(l.name) + ' : ' + argent(l.price) + ' → <strong>' + argent(prix) + '</strong><br>${T("Modifier un prix exige le NIP de la boutique.")}',
      bouton: '${T("Valider le prix")}', produitId: l.productId, valeur: prix, geste: null,
      ok: function(r){
        if (LIGNES[i] !== l) { ligneChangee(); return; }
        l.prixForce = { jeton: r.jeton, prix: prix, par: r.par || '' };
        delete l.rabaisPct; delete l.prixVoulu; delete l.rabaisNip;
        l.rabaisNote = note;
        EDIT = -1; dessinerLignes(); majTotaux();
        dire('${T("Prix modifié — NIP vérifié.")}', 'bon');
        if (apres) { apres(); return; }
        var s = document.getElementById('scan'); if (s) s.focus();
      }
    });
  }
  // apres : la suite (la vente reprend quand le NIP manquait au moment d encaisser).
  function demanderNipRabais(i, pct, note, apres){
    var l = LIGNES[i]; if (!l) return;
    demanderNip({
      resume: esc(l.name) + ' : <strong>−' + esc(pctTxt(pct)) + '</strong><br>${T("Accorder un rabais exige le NIP de la boutique.")}',
      bouton: '${T("Valider le rabais")}', produitId: l.productId, valeur: pct, geste: { nature: 'rabais', pct: pct },
      ok: function(r){
        if (LIGNES[i] !== l) { ligneChangee(); return; }
        delete l.prixForce; delete l.prixVoulu;
        l.rabaisPct = String(pct); l.rabaisNote = note;
        l.rabaisNip = { jeton: r.jeton, pct: pct };
        EDIT = -1; dessinerLignes(); majTotaux();
        dire('${T("Rabais accordé — NIP vérifié.")}', 'bon');
        if (apres) { apres(); return; }
        var s = document.getElementById('scan'); if (s) s.focus();
      }
    });
  }
  function demanderNipVente(apres){
    var brut = String(val('v-rab') || '').trim(), type = RABTYPE;
    var quoi = type === 'pct' ? esc(pctTxt(parseFloat(brut.replace(',', '.')) || 0)) : argent(lirePrix(brut) || 0);
    demanderNip({
      resume: '${T("Rabais sur la vente")} : <strong>−' + quoi + '</strong><br>${T("Accorder un rabais exige le NIP de la boutique.")}',
      bouton: '${T("Valider le rabais")}', produitId: '', valeur: 0, geste: { nature: 'vente', type: type, valeur: brut },
      ok: function(r){
        RABNIP = { jeton: r.jeton, type: type, valeur: brut };
        dire('${T("Rabais accordé — NIP vérifié.")}', 'bon');
        if (apres) apres();
      }
    });
  }
  // Le rabais sur la vente est-il couvert par l autorisation en main (meme type, meme valeur saisie) ?
  function rabVenteAutorise(){
    var brut = String(val('v-rab') || '').trim();
    return !!(RABNIP && RABNIP.type === RABTYPE && RABNIP.valeur === brut);
  }

  /* (2026-10-19, sa demande) TOUS LES NIP SE REGLENT DANS Configuration > Securite > NIP, par l’administrateur général.
     Ce volet posait et relisait le NIP de la caisse ici : deux endroits qui ecrivent la meme chose finissent par
     se contredire. Le bouton (montre à l’administrateur général seulement) ouvre maintenant la section NIP. */
  function panneauNip(){
    var lien = function(ok){ if (!ok) dire('${T("Le NIP de la caisse se règle dans Configuration › Sécurité › NIP.")}', 'att'); };
    if (P && P.ouvrirModule) Promise.resolve(P.ouvrirModule('nips')).then(lien, function(){ lien(false); });
    else lien(false);
  }

  /* ⚠ RIEN NE CHANGE PENDANT L ENREGISTREMENT (2026-10-25, audit) : la vente part avec LIGNES tel quel et,
     au retour, reinitialiser() vide tout. Un article scanne, une quantite ou un retrait faits pendant
     l attente etaient effaces sans un mot, et ce qui etait enregistre n etait plus ce qu on voyait. */
  function venteEnCours(){
    if (!enVente) return false;
    dire('${T("Vente en cours d’enregistrement — attendez la fin avant de modifier les articles.")}', 'att');
    return true;
  }

  function ajouter(pid, taille, couleur){
    if (venteEnCours()) return;
    var cle = pid + '|' + (taille || '') + '|' + (couleur || '');
    var ex = null;
    for (var i = 0; i < LIGNES.length; i++) {
      if ((LIGNES[i].productId + '|' + LIGNES[i].size + '|' + LIGNES[i].color) === cle) { ex = LIGNES[i]; break; }
    }
    if (ex) { ex.quantity++; apresAjout(); return; }
    // ⚠ LE PRIX EST DEMANDE AU SITE, jamais devine ici : c est lui qui connait les
    // promotions en cours.
    appeler('caisse:article', [pid, taille, couleur]).then(function(r){
      if (!r.ok) { dire(expliquer(r.motif), 'err'); return; }
      // La vente est partie pendant la recherche de l article : on ne l ajoute pas en douce.
      if (venteEnCours()) return;
      if (r.image) IMGS[r.ligne.productId] = r.image;
      LIGNES.push(r.ligne);
      apresAjout();
    });
  }

  function apresAjout(){
    videRecherche();
    dessinerLignes();
    majTotaux();
    var s = document.getElementById('scan');
    if (s) { s.value = ''; s.focus(); }
  }

  function videRecherche(){ document.getElementById('res').innerHTML = ''; }

  // ══ RECHERCHE ET SCAN ═════════════════════════════════════════════════════
  // ⚠ ON NE REDESSINE QUE #res : reconstruire la carte detruirait le champ ou
  // l on tape, et le lecteur enchaine parfois deux articles.
  var rechT = null;
  function chercher(texte, entree){
    clearTimeout(rechT);
    var q = String(texte || '').trim();
    if (!q) { videRecherche(); return; }
    if (!entree && q.length < 3) { videRecherche(); return; }
    rechT = setTimeout(function(){
      appeler('caisse:chercher', [q]).then(function(r){
        if (!r.ok) { dire(expliquer(r.motif), 'err'); return; }
        dire('');
        // ⚠ LE CODE EXACT GAGNE TOUJOURS : c est ce que le lecteur envoie.
        if (r.sku) { ajouter(r.sku.produitId, r.sku.taille, r.sku.couleur); return; }
        if (r.court) { videRecherche(); dire('${T("Trois caractères minimum pour chercher.")}', 'att'); return; }
        dessinerResultats(r.articles || [], q);
      });
    }, entree ? 0 : 160);
  }

  function dessinerResultats(articles, q){
    var z = document.getElementById('res');
    if (!articles.length) {
      z.innerHTML = '<div class="res"><div class="art">${T("Aucun article ne correspond à «")} ' + esc(q) + ' ».</div></div>';
      return;
    }
    z.innerHTML = '<div class="res">' + articles.map(function(a){
      // ⚠ ON NE PROPOSE PAS UNE TAILLE ABSENTE : bouton grise.
      var vars = (a.variantes || []).map(function(v){
        return '<button data-pid="' + esc(a.id) + '" data-sz="' + esc(v.taille) + '"'
          + ' data-col="' + esc(v.couleur) + '"'
          + (v.quantite <= 0 ? ' disabled title="${T("Aucun en stock")}"' : '') + '>'
          + esc(v.cle) + ' <span class="q">(' + v.quantite + ')</span></button>';
      }).join('');
      return '<div class="art"><div class="nom">' + esc(a.nom)
        + (a.code ? '<span class="code">' + esc(a.code) + '</span>' : '') + '</div>'
        + '<div class="vars">' + (vars || '<span class="q">${T("aucune variante")}</span>') + '</div></div>';
    }).join('') + '</div>';
  }

  // ══ CLIENT ════════════════════════════════════════════════════════════════
  var cliT = null;
  function chercherClient(texte){
    clearTimeout(cliT);
    // ⚠ MODIFIER L IDENTITE ROMPT LE LIEN AU COMPTE.
    CLI = null;
    majLie();
    var q = String(texte || '').trim();
    if (q.length < 3) { fermerListeCli(); return; }
    var champ = document.activeElement;
    cliT = setTimeout(function(){
      appeler('caisse:client', [q]).then(function(r){
        if (!r.ok) { dire(expliquer(r.motif), 'err'); return; }
        if (r.exact) { remplirClient(r.exact); return; }
        TROUVES = r.trouves || [];
        CLI_SEL = -1;
        dessinerListeCli(champ);
      });
    }, 160);
  }

  /* La liste flottante : sous le champ ou l on tape, de la largeur du bloc client. */
  var CLI_SEL = -1, CLI_ANCRE = null;
  function dessinerListeCli(ancre){
    var z = document.getElementById('c-res');
    if (!TROUVES.length) { fermerListeCli(); return; }
    CLI_ANCRE = (ancre && ancre.id && /^c-/.test(ancre.id)) ? ancre : document.getElementById('c-nom');
    z.innerHTML = '<div class="liste-cli" role="listbox" aria-label="${T("Clients trouvés")}">'
      + '<div class="tete-l">' + TROUVES.length + ' ' + szPl(TROUVES.length, '${T("client trouvé")}', '${T("clients trouvés")}') + '</div>'
      + TROUVES.map(function(u, i){
          var nom = u.nom || '${T("(sans nom)")}';
          var det = [u.courriel || '${T("sans courriel")}', u.tel || '']
            .concat(u.commandes > 0 ? [u.commandes + ' ' + szPl(u.commandes, '${T("commande")}', '${T("commandes")}')] : [])
            .filter(Boolean).join(' · ');
          return '<div class="cli' + (i === CLI_SEL ? ' on' : '') + '" role="option" aria-selected="' + (i === CLI_SEL) + '" data-uid="' + esc(u.id) + '">'
            + '<span class="av" aria-hidden="true">' + esc(String(nom).trim().charAt(0).toUpperCase() || '?') + '</span>'
            + '<span class="t"><div class="n">' + esc(nom) + '</div><div class="m">' + esc(det) + '</div></span></div>';
        }).join('') + '</div>';
    z.className = 'ouverte';
    placerListeCli();
  }
  function placerListeCli(){
    var z = document.getElementById('c-res');
    if (!z.className || !CLI_ANCRE) return;
    var bloc = CLI_ANCRE.closest('.champs') || CLI_ANCRE;
    var rb = bloc.getBoundingClientRect(), ra = CLI_ANCRE.getBoundingClientRect();
    z.style.left = rb.left + 'px';
    z.style.width = rb.width + 'px';
    z.style.top = (ra.bottom + 4) + 'px';
  }
  function fermerListeCli(){
    var z = document.getElementById('c-res');
    z.className = ''; z.innerHTML = ''; CLI_SEL = -1;
  }
  // Fleches, Entree, Echap dans les trois champs du client.
  function clavierCli(ev){
    var z = document.getElementById('c-res');
    if (!z.className || !TROUVES.length) return;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      CLI_SEL = (CLI_SEL + (ev.key === 'ArrowDown' ? 1 : -1) + TROUVES.length) % TROUVES.length;
      dessinerListeCli(CLI_ANCRE);
    } else if (ev.key === 'Enter' && CLI_SEL >= 0) {
      ev.preventDefault();
      remplirClient(TROUVES[CLI_SEL]);
    } else if (ev.key === 'Escape') {
      ev.preventDefault(); ev.stopPropagation();
      fermerListeCli();
    }
  }

  function remplirClient(u){
    CLI = u.id;
    document.getElementById('c-nom').value = u.nom || '';
    document.getElementById('c-mail').value = u.courriel || '';
    // (2026-11-22) L entreprise et la facturation du profil, reprises (modifiables : la vente les remettra à jour).
    var f = u.facturation || null;
    document.getElementById('c-entr').value = u.entreprise || '';
    document.getElementById('c-fact-rue').value = f ? (f.street || '') : '';
    document.getElementById('c-fact-ville').value = f ? (f.city || '') : '';
    document.getElementById('c-fact-cp').value = f ? (f.postalCode || '') : '';
    if (f && f.province) document.getElementById('c-fact-prov').value = f.province;
    if (u.entreprise || f) document.getElementById('c-fact-zone').open = true;
    var tel = document.getElementById('c-tel');
    tel.value = u.tel || '';
    masquerTel(tel);
    fermerListeCli();
    majLie();
    majTotaux();
    dire('${T("Fiche de")} ' + (u.nom || u.courriel) + ' ${T("reprise.")}', 'bon');
  }

  /* ⚠ UN CLIENT DÉJÀ INSCRIT NE SE VOIT PAS PROPOSER UN COMPTE (sa demande du
     2026-10-04). La case disparaît dès que la fiche est reprise, et se décoche :
     cochée puis cachée, elle partirait quand même avec la vente. Elle revient
     si l on change d identité (le lien au compte est alors rompu). */
  function majLie(){
    document.getElementById('lie').textContent = CLI ? '${T("✓ compte lié")}' : '';
    var zc = document.getElementById('c-creer-zone');
    if (zc) zc.style.display = CLI ? 'none' : '';
    if (CLI) document.getElementById('c-creer').checked = false;
  }

  /* ⚠ MASQUE DU TELEPHONE — 000 000-0000. Il ne reformate que si le curseur est
     AU BOUT du champ : corriger un chiffre au milieu ne doit pas le renvoyer a la fin. */
  function masquerTel(el){
    var auBout = (el.selectionStart == null) || (el.selectionStart === el.value.length);
    var d = String(el.value || '').replace(/[^0-9]/g, '');
    if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
    d = d.slice(0, 10);
    var s = d;
    if (d.length > 6) s = d.slice(0, 3) + ' ' + d.slice(3, 6) + '-' + d.slice(6);
    else if (d.length > 3) s = d.slice(0, 3) + ' ' + d.slice(3);
    if (s === el.value) return;
    el.value = s;
    if (auBout) { try { el.selectionStart = el.selectionEnd = s.length; } catch (e) {} }
  }

  /* (2026-11-22, 9.1.3) LE CHANGEMENT DE LANGUE NE VIDE PLUS LA VENTE. La coquille photographie la page avant de la
     refaire dans l'autre langue (main.js, _PHOTO_SAISIE) : les champs, et cet état-ci — les lignes vivent en mémoire,
     aucun champ ne les porte. La reprise attend le contexte (CTX) : avant lui, rien ne se dessine. */
  window.szEtatLangue = function(){
    if (!LIGNES.length && !CLI) return null;
    return { lignes: LIGNES, imgs: IMGS, cli: CLI, rabtype: RABTYPE, prov: PROV, liv: LIV };
  };
  window.szEtatLangueReprendre = function(e){
    if (!CTX) return false;
    if (!e) return true;
    try {
      LIGNES = Array.isArray(e.lignes) ? e.lignes : []; IMGS = e.imgs || {}; CLI = e.cli || null;
      if (e.prov) PROV = e.prov; if (e.liv != null) LIV = e.liv;
      poserRabType(e.rabtype);
      dessinerLignes(); majTotaux();
    } catch (x) {}
    return true;
  };

  function poserRabType(t){
    RABTYPE = (t === 'pct') ? 'pct' : 'montant';
    var a = document.getElementById('rt-montant'), b = document.getElementById('rt-pct');
    a.className = RABTYPE === 'montant' ? 'on' : ''; a.setAttribute('aria-pressed', String(RABTYPE === 'montant'));
    b.className = RABTYPE === 'pct' ? 'on' : ''; b.setAttribute('aria-pressed', String(RABTYPE === 'pct'));
    // Le filigrane suit l unite choisie : « 0,00 $ » ou « 0 % ».
    var c = document.getElementById('v-rab');
    if (c) c.placeholder = RABTYPE === 'pct' ? '0 %' : szArgentChamp(0);
  }

  // ══ REINITIALISER ═════════════════════════════════════════════════════════
  // UNE seule remise a zero pour les deux usages (apres une vente, et le bouton
  // Reinitialiser) : deux listes de champs a vider finiraient par diverger.
  // ⚠ Rien n est encore en base tant que la vente n est pas effectuee : le stock
  // n est pas touche, il n y a rien a defaire cote site.
  function reinitialiser(){
    LIGNES = []; CLI = null; TOT = null; EDIT = -1; TROUVES = []; RABNIP = null;
    videRecherche(); fermerListeCli();
    ['c-nom', 'c-mail', 'c-tel', 'v-note', 'v-rabnote', 'c-entr', 'c-fact-rue', 'c-fact-ville', 'c-fact-cp'].forEach(function(id){ document.getElementById(id).value = ''; });
    document.getElementById('c-fact-prov').value = 'QC'; document.getElementById('c-fact-zone').open = false;
    document.getElementById('c-creer').checked = false;
    // VIDE, avec l indication en filigrane (2026-10-05) : un « 0,00 $ » ecrit
    // dans le champ devait etre efface a la main avant de taper un pourcentage.
    // Vide vaut 0 pour le site (_posMontant / _posPct).
    document.getElementById('v-rab').value = '';
    poserRabType('montant');
    majLie(); dessinerLignes(); dessinerTotaux(); majBouton(); dire('');
    diffuser();
  }

  // ══ ENREGISTRER LA VENTE ══════════════════════════════════════════════════
  function vendre(){
    if (enVente || !LIGNES.length || !TOT || !(TOT.total > 0)) return;
    /* UN RABAIS SANS AUTORISATION SE DEMANDE ICI (2026-10-14) : le rabais sur la vente se tape librement,
       son NIP vient au moment d encaisser ; un rabais d article dont l autorisation est tombee (echue)
       aussi. Le NIP donne, la vente reprend d elle-meme. L’administrateur général en est dispense. */
    if (!(CTX && CTX.superadmin)) {
      for (var k = 0; k < LIGNES.length; k++) {
        var lk = LIGNES[k], nk = parseFloat(String(lk.rabaisPct || '').replace(',', '.')) || 0;
        /* ⚠ UN PRIX MODIFIE DONT L AUTORISATION EST TOMBEE (2026-10-25, audit) : apres « prix_nip_echu », la
           ligne ne garde que prixVoulu. Sans cette garde, le clic suivant encaissait AU PRIX COURANT, sans
           NIP : le client payait un autre prix que celui convenu. On redemande le NIP, puis la vente reprend. */
        if (!lk.prixForce && lk.prixVoulu > 0) { demanderNipPrix(k, lk.prixVoulu, lk.rabaisNote || '', vendre); return; }
        if (!lk.prixForce && nk > 0 && !(lk.rabaisNip && lk.rabaisNip.pct === nk)) { demanderNipRabais(k, nk, lk.rabaisNote || '', vendre); return; }
      }
      if ((parseFloat(String(val('v-rab') || '').replace(',', '.')) || 0) > 0 && !rabVenteAutorise()) { demanderNipVente(vendre); return; }
    }
    /* TAP TO PAY : d abord le paiement (code QR → téléphone → Square → serveur), ensuite seulement la vente. */
    if (val('v-paie') === 'tap' && !TAPJ) { tapOuvrir(); return; }
    enVente = true; majBouton(); dire('${T("Enregistrement…")}', 'att');
    appeler('caisse:vendre', [{
      tapJeton: val('v-paie') === 'tap' ? TAPJ : '',
      lignes: LIGNES,
      prov: PROV, liv: LIV, rab: val('v-rab'),
      rabType: RABTYPE, rabNote: val('v-rabnote').trim(),
      rabNip: rabVenteAutorise() ? { jeton: RABNIP.jeton } : null,
      nom: val('c-nom').trim(), courriel: val('c-mail').trim(), tel: val('c-tel').trim(),
      entreprise: val('c-entr').trim(),
      facturation: val('c-fact-rue').trim() ? { street: val('c-fact-rue').trim(), city: val('c-fact-ville').trim(),
        province: val('c-fact-prov') || 'QC', postalCode: val('c-fact-cp').trim().toUpperCase(), country: 'Canada' } : null,
      moyen: val('v-paie'), note: val('v-note').trim(), remise: val('v-remise'),
      veutCompte: !!document.getElementById('c-creer').checked,
      cliId: CLI,
      // ⚠ C EST CETTE FENETRE QUI IMPRIME (voir compteRendu) : lancee par le site,
      // l impression partait dans la page CACHEE derriere nous et n apparaissait
      // jamais (2026-10-05, « je n ai pas eu l invite pour lancer l impression »).
      imprimeParAppelant: true
    }]).then(function(r){
      enVente = false;
      /* Une autorisation de prix echue : le jeton est jete, le prix VOULU reste propose dans l editeur —
         il ne manque que le NIP a retaper. */
      if (!r.ok && r.motif === 'prix_nip_echu') {
        // Les rabais gardent leur valeur : seul le NIP sera redemande au prochain « Encaisser ».
        LIGNES.forEach(function(l){ if (l.prixForce && l.prixForce.jeton) { l.prixVoulu = l.prixForce.prix; delete l.prixForce; } delete l.rabaisNip; });
        RABNIP = null;
        dessinerLignes(); majTotaux();
      }
      /* ⚠ UN DÉLAI N EST PAS UN REFUS : la vente a pu être enregistrée pendant qu on attendait. Recommencer
         sans regarder créerait une SECONDE vente. */
      if (!r.ok && r.motif === 'tap_deja_consomme') TAPJ = null;
      if (!r.ok && r.motif === 'delai') { majBouton(); dire('${T("La réponse tarde : la vente a peut-être été enregistrée. Vérifiez dans Commandes avant de recommencer.")}', 'err'); return; }
      if (!r.ok) { majBouton(); dire(expliquer(r.motif), 'err'); return; }
      // Lu AVANT la remise a zero, qui ramene la liste a son choix par defaut.
      var remise = val('v-remise');
      // La vente est en base : on peut vider CETTE fenetre.
      TAPJ = null;
      reinitialiser();
      compteRendu(r, remise === 'impression' || remise === 'deux');
      if (r.enFile) hlLire();
    });
  }

  /* ══ TAP TO PAY — LE VOILE DU CODE QR (2026-11-22) ══════════════════════════════
     Le site pose le jeton (montant au serveur) et dessine le code ; on suit l état toutes les 2 s. « payé » ne vient
     que du serveur, après relecture de Square. Annuler ferme le jeton : un téléphone qui l ouvrirait ensuite est refusé. */
  function tapOuvrir(){
    if (document.getElementById('voile-tap')) return;
    var v = document.createElement('div');
    v.className = 'voile'; v.id = 'voile-tap';
    v.innerHTML = '<div class="boite" style="text-align:center;max-width:380px"><h3>${T("Tap to Pay")}</h3>'
      + '<div id="tap-corps" class="aide">${T("Préparation du paiement…")}</div>'
      + '<div class="fin" style="justify-content:center"><button id="tap-annuler">${T("Annuler")}</button></div></div>';
    document.body.appendChild(v);
    var jeton = null, fini = false, minut = null;
    function fermer(){ fini = true; clearTimeout(minut); if (v.parentNode) v.parentNode.removeChild(v); majBouton(); }
    function corps(h){ var c = document.getElementById('tap-corps'); if (c) c.innerHTML = h; }
    document.getElementById('tap-annuler').onclick = function(){
      if (jeton) appeler('caisse:tapAnnuler', [jeton]);
      fermer(); dire('${T("Paiement Tap to Pay annulé.")}', '');
    };
    appeler('caisse:tapDemarrer', [{ lignes: LIGNES, prov: PROV, liv: LIV, rab: val('v-rab'), rabType: RABTYPE }]).then(function(r){
      if (fini) { if (r && r.ok && r.jeton) appeler('caisse:tapAnnuler', [r.jeton]); return; }
      if (!r || !r.ok) { corps('<span style="color:var(--tx-err)">' + expliquer(r && r.motif) + '</span>'); return; }
      jeton = r.jeton;
      corps('<div style="font-size:1.6rem;font-weight:700;margin:.2rem 0 .6rem">' + argent(r.total) + '</div>'
        + '<div style="background:#fff;padding:10px;border-radius:12px;width:230px;height:230px;margin:0 auto">' + (r.qr || '') + '</div>'
        + '<p>${T("Scannez avec le téléphone de la boutique : l’app Square s’ouvre avec ce montant. La vente s’enregistre dès que Square confirme le paiement.")}</p>'
        + '<p id="tap-etat" style="color:var(--tx-att)">${T("En attente du paiement…")}</p>');
      function suivre(){
        if (fini) return;
        appeler('caisse:tapEtat', [jeton]).then(function(e){
          if (fini) return;
          if (e && e.ok && e.statut === 'paye') {
            TAPJ = jeton; fermer(); dire('${T("Paiement confirmé par Square.")}', 'bon');
            vendre();
            return;
          }
          if (e && e.ok && (e.statut === 'expire' || e.statut === 'annule' || e.statut === 'inconnu')) {
            corps('<span style="color:var(--tx-err)">' + (e.statut === 'expire' ? '${T("Le code a expiré (15 minutes). Annulez puis recommencez.")}'
              : '${T("Cette demande n’est plus valide. Annulez puis recommencez.")}') + '</span>');
            return;
          }
          var et = document.getElementById('tap-etat');
          if (et && e && e.ok && e.motif) et.textContent = '${T("Square a refusé la vérification :")} ' + e.motif;
          minut = setTimeout(suivre, 2000);
        });
      }
      minut = setTimeout(suivre, 2000);
    });
  }

  /* ⚠ LE COMPTE RENDU EST UN VOILE DANS CETTE FENETRE, pas une boite du systeme,
     et il DIT ce qui n a pas marche : stock non decompte, base non confirmee,
     facture non partie. */
  function compteRendu(r, imprimer){
    var lignes = '';
    lignes += rangee('${T("Commande")}', esc(r.numero || '—'));
    lignes += rangee('${T("Total")}', argent(r.total));
    if (r.rabaisTotal > 0) lignes += rangee('${T("Rabais accordés")}', '−' + argent(r.rabaisTotal));
    if (r.enAttente) {
      lignes += rangee('${T("Paiement")}', '<span style="color:var(--tx-att)">${T("en attente — lien à envoyer")}</span>');
    } else if (r.enFile && !r.stockOk) {
      lignes += rangee('${T("Stock décompté")}', '${T("au retour du réseau")}');
    } else {
      lignes += rangee('${T("Stock décompté")}', r.stockOk ? '${T("oui")}'
        : '<strong style="color:var(--tx-err)">${T("NON — à vérifier")}</strong>');
    }
    if (r.enFile) {
      /* LA CAISSE HORS LIGNE (2026-11-22) : la vente est EN SÛRETÉ sur ce poste ; la file l envoie au retour du
         réseau (stock, points et courriel compris). Ce n est pas une erreur : pas de rouge. */
      lignes += rangee('${T("Enregistrement en base")}', '<strong style="color:var(--tx-att)">${T("gardée sur ce poste — partira au retour du réseau")}</strong>');
    } else {
      lignes += rangee('${T("Enregistrement en base")}', r.nuageOk ? '${T("confirmé")}'
        : '<strong style="color:var(--tx-err)">${T("non confirmé")}</strong>');
    }
    if (r.envoiDiffere) lignes += rangee('${T("Facture")}', '${T("partira par courriel au retour du réseau")}');
    if (r.envoiCourriel === true)  lignes += rangee('${T("Facture")}', '${T("envoyée par courriel")}');
    if (r.envoiCourriel === false) lignes += rangee('${T("Facture")}', '<strong style="color:var(--tx-err)">${T("NON envoyée")}</strong>');
    if (r.compteNeuf) lignes += rangee('${T("Compte client")}', '${T("ouvert · lien de finalisation envoyé")}');
    if (imprimer && r.factureId) lignes += rangee('${T("Impression")}', '<span id="imp-etat">${T("envoi à l’imprimante…")}</span>');

    var lien = '';
    if (r.enAttente) {
      lien = r.lien && r.lien.url
        ? '<div class="lien"><input id="lien-url" aria-label="${T("Lien de paiement à copier")}" readonly value="' + esc(r.lien.url) + '">'
          + '<button class="mini" id="btn-copier">${T("Copier")}</button>'
          /* ⚠ LE RECOURS QUAND LA CONFIRMATION AUTOMATIQUE N ARRIVE PAS : une vente
             PAYEE chez Square et une facture restee impayee chez nous. */
          + '<button class="mini" id="btn-verif" data-hc="' + esc((r.lien && r.lien.hcId) || '')
          + '" data-cmd="' + esc(r.commandeId || '') + '">${T("↻ Vérifier le paiement")}</button></div>'
          + '<div class="aide">${T("Le stock sera décompté et la facture marquée payée quand Square")} '
          + '${T("confirmera — automatiquement au retour du client. Rien n’est encaissé par cet écran.")} '
          + '${T("S’il a payé mais que rien ne bouge, pressez ")}<strong>${T("Vérifier le paiement")}</strong>.</div>'
        : '<div class="aide" style="color:var(--tx-err)">${T("La commande est enregistrée, mais Square a refusé")} '
          + '${T("de créer le lien :")} ' + esc(r.lienMotif || '${T("raison inconnue")}') + '${T(". Réessayez depuis la")} '
          + '${T("commande, ou encaissez autrement.")}</div>';
    }

    var avis = (r.avis || []).map(function(a){
      var c = a.ton === 'error' ? 'var(--tx-err)' : (a.ton === 'warning' ? 'var(--tx-att)' : 'var(--tx-ok)');
      return '<div class="aide" style="color:' + c + '">' + esc(a.texte) + '</div>';
    }).join('');

    var v = document.createElement('div');
    v.className = 'voile';
    v.innerHTML = '<div class="boite"><h3>' + (r.enAttente ? '${T("Vente")}${T(" en attente de paiement")}'
      : (r.enFile ? '${T("Vente enregistrée hors ligne")}' : '${T("Vente enregistrée")}')) + '</h3>' + lignes + lien + avis
      + '<div class="fin">'
      // Toujours offert, choisi ou non : c est aussi le RECOURS quand l impression
      // automatique echoue — un clic ici est un vrai geste dans cette fenetre.
      + (r.factureId ? '<button id="btn-imp">${T("Imprimer la facture")}</button>' : '')
      + '<button class="prim" id="btn-ok">${T("Continuer")}</button></div></div>';
    document.body.appendChild(v);
    var bimp = document.getElementById('btn-imp');
    function imprimerFacture(){
      var et = document.getElementById('imp-etat');
      if (bimp) bimp.disabled = true;
      appeler('facture:imprimer', [r.factureId]).then(function(res){
        if (bimp) bimp.disabled = false;
        var echec = !res || !res.ok;
        // ⚠ ON DIT L ECHEC, AVEC SA RAISON : c est exactement ce qui manquait.
        var txt = echec ? '${T("échec")} — ' + esc((res && (res.detail || expliquer(res.motif))) || '?')
          : '${T("lancée")}';
        if (et) { et.innerHTML = echec ? '<strong style="color:var(--tx-err)">' + txt + '</strong>' : txt; }
        else dire('${T("Impression")} ' + txt, echec ? 'err' : 'bon');
      });
    }
    if (bimp) bimp.onclick = imprimerFacture;
    if (imprimer && r.factureId) imprimerFacture();
    var bvf = document.getElementById('btn-verif');
    if (bvf) bvf.onclick = function(){
      var hc = bvf.getAttribute('data-hc');
      if (!hc) { dire('${T("Aucun lien de paiement à vérifier.")}', 'err'); return; }
      bvf.disabled = true;
      dire('${T("Vérification auprès de Square…")}');
      appeler('caisse:verifierPaiement', [hc, bvf.getAttribute('data-cmd')]).then(function(res){
        bvf.disabled = false;
        if (!res || !res.ok) { dire(expliquer(res && res.motif), 'err'); return; }
        if (res.etat === 'paye') {
          dire('${T("Paiement confirmé")}' + (res.numero ? ' — ' + res.numero : '')
            + (res.stockOk ? ' ${T("· stock décompté.")}' : ' ${T("· stock à vérifier.")}'),
            res.stockOk ? 'bon' : 'att');
          v.remove();
          var sc = document.getElementById('scan');
          if (sc) sc.focus();
          return;
        }
        if (res.etat === 'annule') { dire('${T("Paiement annulé par le client.")}', 'att'); return; }
        if (res.etat === 'insuffisant') { dire('${T("Montant reçu INFÉRIEUR au total — à vérifier dans Square.")}', 'err'); return; }
        dire('${T("Pas encore payé. Le lien reste valide — réessayez plus tard.")}', 'att');
      });
    };

    var ok = document.getElementById('btn-ok');
    ok.onclick = function(){
      v.remove();
      var s = document.getElementById('scan');
      if (s) s.focus();
    };
    ok.focus();
    var cp = document.getElementById('btn-copier');
    if (cp) cp.onclick = function(){
      var i = document.getElementById('lien-url');
      i.select();
      // ⚠ execCommand ET NON navigator.clipboard : une fenetre chargee en data:
      // n est pas un contexte securise, l API moderne y est refusee.
      var fait = false;
      try { fait = document.execCommand('copy'); } catch (e) { fait = false; }
      cp.textContent = fait ? '${T("✓ Copié")}' : '${T("Ctrl+C pour copier")}';
    };
  }

  function rangee(k, v){
    return '<div class="rangee"><span style="color:var(--tx2)">' + k + '</span><span>' + v + '</span></div>';
  }

  // ══ DEMARRAGE ═════════════════════════════════════════════════════════════
  function remplirListe(id, options, defaut){
    var s = document.getElementById(id);
    s.innerHTML = options.map(function(o){
      var v = (o.cle != null) ? o.cle : o;
      var t = (o.libelle != null) ? o.libelle : o;
      // Le LIBELLE se traduit (szTd), jamais la valeur envoyee au site.
      return '<option value="' + esc(v) + '"' + (v === defaut ? ' selected' : '') + '>' + esc(szTd(t)) + '</option>';
    }).join('');
  }

  /* ══ LA CAISSE HORS LIGNE (2026-11-22) ══ L état de la file est lu dans la page principale (caisse:file, qui
     SONDE le serveur) toutes les 20 s, et après chaque vente. Le bandeau ne paraît que s il a quelque chose à dire. */
  var HL = null, HL_T = null, HL_ENVOI = false;
  function hlDessiner(){
    var b = document.getElementById('hl'), t = document.getElementById('hl-t');
    var be = document.getElementById('hl-env'), br = document.getElementById('hl-rel');
    if (!b || !t || !be || !br) return;
    var e = HL;
    if (!e || !e.ok || (e.enLigne && !e.attente && !e.refusees)) { b.style.display = 'none'; return; }
    var txt = '';
    if (!e.enLigne) txt = '<strong>${T("Hors ligne.")}</strong> ${T("La caisse continue : les ventes payées sur place sont gardées sur ce poste et partiront au retour du réseau.")}';
    else if (e.attente) txt = '<strong>${T("Réseau revenu.")}</strong> ${T("Envoi des ventes gardées sur ce poste…")}';
    if (e.attente) txt += ' ' + '${T("En attente d’envoi : {0}.")}'.split('{0}').join(String(e.attente));
    if (e.refusees) {
      var r1 = null;
      for (var i = 0; i < (e.ventes || []).length; i++) { if (e.ventes[i].refus) { r1 = e.ventes[i]; break; } }
      txt += ' <strong class="ref">' + '${T("Refusées par le serveur : {0}.")}'.split('{0}').join(String(e.refusees)) + '</strong>'
        + (r1 ? ' <span class="no">' + esc(r1.numero || '') + '</span> — ' + esc(r1.refus) : '');
    }
    b.className = 'hl' + (e.refusees ? ' err' : '');
    t.innerHTML = txt;
    be.style.display = (e.attente && e.enLigne) ? '' : 'none';
    be.disabled = HL_ENVOI;
    br.style.display = e.refusees ? '' : 'none';
    br.disabled = HL_ENVOI;
    b.style.display = '';
  }
  function hlLire(){
    clearTimeout(HL_T);
    appeler('caisse:file', [true]).then(function(r){ if (r && r.ok) HL = r; hlDessiner(); HL_T = setTimeout(hlLire, 20000); });
  }
  function hlEnvoyer(op){
    if (HL_ENVOI) return;
    HL_ENVOI = true; hlDessiner();
    appeler(op).then(function(r){
      HL_ENVOI = false;
      if (r && r.ok) HL = r;
      hlDessiner();
      var n = r && r.envoi ? (r.envoi.envoyees || 0) : 0;
      if (n) dire('${T("Ventes envoyées au nuage : {0}.")}'.split('{0}').join(String(n)), 'bon');
      else if (r && r.envoi && r.envoi.motif === 'hors_ligne') dire('${T("Toujours hors ligne : les ventes restent gardées sur ce poste.")}', 'att');
    });
  }
  document.getElementById('hl-env').addEventListener('click', function(){ hlEnvoyer('caisse:fileEnvoyer'); });
  document.getElementById('hl-rel').addEventListener('click', function(){ hlEnvoyer('caisse:fileRelancer'); });
  window.addEventListener('online', function(){ setTimeout(hlLire, 2500); });
  window.addEventListener('offline', function(){ hlLire(); });

  function demarrer(){
    hlLire();
    appeler('caisse:contexte').then(function(r){
      if (!r.ok) {
        // ⚠ ON DESARME L ECRAN AU LIEU DE LE LAISSER CROIRE QU IL PEUT VENDRE.
        document.getElementById('corps').innerHTML =
          '<div class="vide" style="grid-column:1/-1"><div style="font-size:1rem;color:var(--tx);margin-bottom:.4rem">'
          + '${T("Caisse indisponible")}</div>' + esc(expliquer(r.motif)) + '</div>';
        dire(expliquer(r.motif), 'err');
        return;
      }
      CTX = r;
      remplirListe('v-paie', r.paiements, 'terminal');
      /* ⚠ LA FACTURE S IMPRIME A CHAQUE VENTE (sa demande, 2026-10-05) : on la remet
         au client sur place. Il ne reste a choisir que le courriel EN PLUS — sans
         courriel saisi, « deux » imprime seulement (le coeur ne l envoie qu a une
         adresse valide). */
      remplirListe('v-remise', [
        { cle: 'deux', libelle: '${T("Imprimer + courriel")}' },
        { cle: 'impression', libelle: '${T("Imprimer seulement")}' },
        // Courriel SEULEMENT (2026-10-14, sa demande) : rien ne sort de l imprimante ; le courriel est alors exigé.
        { cle: 'courriel', libelle: '${T("Courriel seulement")}' }
      ], 'deux');
      document.getElementById('sous').textContent = r.par
        ? (r.par + (r.peutVendre ? '' : ' ${T("· lecture seule")}')) : '';
      if (!r.peutVendre) dire('${T("Votre rôle ne permet pas d’enregistrer une vente.")}', 'att');
      // Le NIP des prix : le bouton n apparait qu à l’administrateur général (le serveur tranche).
      document.getElementById('btn-nip').style.display = r.superadmin ? '' : 'none';
      if (${rabaisTemoin ? 'true' : 'false'}) {
        /* Une vente TEMOIN, inerte : deux articles, le premier rabaisse de 25 %
           avec sa remarque, et son editeur ouvert. Rien n est enregistre. */
        /* Le nom de la vente TÉMOIN est une DONNÉE posée dans un champ : elle ne se traduit pas.
           Sa remarque aussi (2026-10-25, audit) : une remarque est une donnée enregistrée. */
        var SZ_DONNEES = { clientTemoin: 'Marie Tremblay', noteTemoin: 'Petit défaut' };
        LIGNES = [
          { productId: 'p_0001', name: 'Aurora', sku: 'ROB-0001-M-NOI', size: 'M', color: 'Noir', price: 129.95, quantity: 1, rabaisPct: '25', rabaisNote: SZ_DONNEES.noteTemoin },
          { productId: 'p_0002', name: 'Lina', sku: 'HAU-0007-S-IVO', size: 'S', color: 'Ivoire', price: 89, quantity: 2 }
        ];
        EDIT = 0;
        document.getElementById('c-nom').value = SZ_DONNEES.clientTemoin;
        majTotaux();
      }
      dessinerLignes(); dessinerTotaux(); majBouton();
      var s = document.getElementById('scan');
      if (s) s.focus();
    });
  }

  /* ⚠ TOUJOURS PRÊT À SCANNER (2026-10-17, sa demande : « par défaut être déjà prêt pour scanner des produits »).
     Le lecteur de codes-barres EST un clavier : une frappe qui n arrive dans AUCUN champ (après un clic sur la
     liste, un bouton, le fond) est renvoyée dans la zone de scan, et la fenêtre qui reprend le clavier y remet le
     curseur. Un champ de saisie (client, prix, remise) garde ses frappes. */
  function champActif(){ var a = document.activeElement; return !!(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)); }
  function voileOuvert(){ return !!document.querySelector('.voile, .szc-voile, [role="dialog"]'); }
  window.addEventListener('focus', function(){ if (!champActif() && !voileOuvert()) { var s = document.getElementById('scan'); if (s) s.focus(); } });
  document.addEventListener('keydown', function(ev){
    if (champActif() || voileOuvert() || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    if (ev.key && ev.key.length === 1) { var s = document.getElementById('scan'); if (s) { s.focus(); } }
  }, true);

  // ── Ecouteurs ──────────────────────────────────────────────────────────────
  document.getElementById('scan').oninput = function(){ chercher(this.value, false); };
  document.getElementById('scan').onkeydown = function(ev){
    if (ev.key === 'Enter') { ev.preventDefault(); chercher(this.value, true); }
  };
  // Les provinces de l adresse de facturation : des codes (données), posés ici plutôt qu écrits dans la page.
  document.getElementById('c-fact-prov').innerHTML = ['QC','ON','BC','AB','MB','SK','NS','NB','NL','PE','NT','NU','YT'].map(function(p){ return '<option>' + p + '</option>'; }).join('');
  ['c-nom','c-mail'].forEach(function(id){
    document.getElementById(id).oninput = function(){ chercherClient(this.value); majBouton(); };
  });
  ['c-nom', 'c-mail', 'c-tel'].forEach(function(id){ document.getElementById(id).addEventListener('keydown', clavierCli); });
  document.addEventListener('mousedown', function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;
    if (t.closest('#c-res') || (t.id && /^c-(nom|mail|tel)$/.test(t.id))) return;
    fermerListeCli();
  });
  // ⚠ La liste est en position fixe : elle suit son champ quand la colonne defile.
  document.addEventListener('scroll', placerListeCli, true);
  window.addEventListener('resize', placerListeCli);
  document.getElementById('c-tel').oninput = function(){
    masquerTel(this);
    chercherClient(this.value);
    // Un telephone seul suffit a rendre « Reinitialiser la vente » utile (2026-10-25, audit).
    majBouton();
  };
  document.getElementById('v-remise').onchange = majBouton;
  /* Les totaux suivent la FRAPPE du rabais (2026-10-25, audit) : sur « change » seulement, le bouton
     « Effectuer la vente (X $) » et l afficheur client gardaient l ancien total jusqu a la sortie du
     champ. majTotaux a deja son anti-rebond de 150 ms. */
  ['v-rab'].forEach(function(id){
    document.getElementById(id).onchange = function(){ majTotaux(); };
    document.getElementById(id).addEventListener('input', majTotaux);
  });
  // La remarque et la note ne changent aucun total, mais elles suffisent a rendre
  // « Reinitialiser » utile : le bouton doit s allumer des la frappe.
  ['v-note', 'v-rabnote', 'v-rab'].forEach(function(id){
    document.getElementById(id).addEventListener('input', majBouton);
  });
  document.getElementById('rt-montant').onclick = function(){ if (RABTYPE !== 'montant') { poserRabType('montant'); majTotaux(); } };
  document.getElementById('rt-pct').onclick = function(){ if (RABTYPE !== 'pct') { poserRabType('pct'); majTotaux(); } };
  document.getElementById('btn-vendre').onclick = vendre;
  /* ⚠ UNE BOITE A PART (szConfirmer, 2026-10-15) : un clic egare a cote de
     « Effectuer la vente » ne doit pas faire perdre une vente saisie. */
  document.getElementById('btn-vider').onclick = function(){
    var nArt = 0;
    LIGNES.forEach(function(l){ nArt += (parseInt(l.quantity, 10) || 0); });
    var nomCli = val('c-nom');
    szConfirmer({ danger: true, titre: '${T("Réinitialiser la vente")}',
      texte: '${T("La vente en cours sera effacée : les articles, le client, la note et le rabais saisis seront perdus. Aucune vente n’a encore été enregistrée ni encaissée.")}',
      details: [['${T("Articles")}', String(nArt)], ['${T("Total")}', argent(TOT ? TOT.total : 0)]]
        .concat(nomCli ? [['${T("Client")}', nomCli]] : []),
      oui: '${T("Réinitialiser la vente")}' }).then(function(ok){
      if (!ok) return;
      reinitialiser();
      var s = document.getElementById('scan'); if (s) s.focus();
    });
  };
  document.getElementById('btn-nip').onclick = panneauNip;
  /* Le mode comptoir : un geste pour entrer (plein écran + grands boutons), et il suit l'état RÉEL de la fenêtre
     (classe sz-zoom-fen posée par la coquille) — sortir du plein écran par n'importe quel chemin le quitte. */
  (function(){
    var b = document.getElementById('btn-comptoir');
    if (!b || !window.szPont || !window.szPont.pleinEcran) return;   // aucun bouton mort
    b.style.display = '';
    var H = document.documentElement;
    var maj = function(){ b.textContent = H.classList.contains('comptoir') ? '${T("Quitter le mode comptoir")}' : '${T("Mode comptoir")}'; };
    b.onclick = function(){
      var plein = H.classList.contains('sz-zoom-fen');
      if (H.classList.contains('comptoir')) { H.classList.remove('comptoir'); if (plein) window.szPont.pleinEcran(); maj(); return; }
      H.classList.add('comptoir'); maj();
      if (!plein) window.szPont.pleinEcran().then(function(etat){ if (etat === false) { H.classList.remove('comptoir'); maj(); } });
    };
    var etaitPlein = H.classList.contains('sz-zoom-fen');
    try {
      new MutationObserver(function(){
        var plein = H.classList.contains('sz-zoom-fen');
        if (etaitPlein && !plein && H.classList.contains('comptoir')) { H.classList.remove('comptoir'); maj(); }
        etaitPlein = plein;
      }).observe(H, { attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
  })();
  /* ══ LE POINTAGE (2026-11-22, module Employés) ══════════════════════════════════════════════
     La personne connectée pointe SON entrée, puis SA sortie. Le serveur ne laisse poser que l'heure réelle ;
     un oubli de plus de 16 heures ne se ferme pas seul : la gestion le corrige dans Employés et paie. */
  var bPointer = document.getElementById('btn-pointer');
  function hmPt(iso){ var d = new Date(iso); return isNaN(d) ? '' : (d.getHours() + ' h ' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes()); }
  function pointageEtat(){
    appeler('employes:monEtat', []).then(function(r){
      if (!r || !r.ok) { bPointer.style.display = 'none'; return; }
      bPointer.style.display = '';
      bPointer.textContent = r.enPoste ? '${T("Pointer la sortie")}' : '${T("Pointer l’entrée")}';
      bPointer.title = r.enPoste ? ('${T("En poste depuis ")}' + hmPt(r.depuis)) : '${T("Commencer votre quart : l’heure est notée pour la paie.")}';
      bPointer.classList.toggle('prim', !r.enPoste);
    });
  }
  bPointer.onclick = function(){
    bPointer.disabled = true;
    appeler('employes:pointer', []).then(function(r){
      bPointer.disabled = false;
      if (r && r.ok) {
        dire(r.enPoste ? ('${T("Entrée pointée à ")}' + hmPt(r.depuis) + '${T(". Bon quart !")}')
          : ('${T("Sortie pointée : ")}' + szNombre(r.heures || 0, 2) + '${T(" h aujourd’hui.")}'), 'bon');
      } else if (r && r.motif === 'oubli') {
        dire('${T("Votre dernière entrée date de plus de 16 heures : demandez à la gestion de corriger le pointage dans Employés et paie.")}', 'err');
      } else dire('${T("Le pointage n’a pas pu être enregistré.")}', 'err');
      pointageEtat();
    });
  };
  pointageEtat();

  /* ══ LA DEMANDE DE CONGÉ (2026-11-23) ══════════════════════════════════════════════════════
     Chacun demande pour soi ; la gestion accepte (le congé se pose à l'horaire) ou refuse avec une raison, dans
     Employés et paie › Aujourd'hui. Ici : la demande, et l'état des siennes. */
  var bConge = document.getElementById('btn-conge');
  var DC_MOTIF = { vacances: '${T("Vacances")}', maladie: '${T("Maladie")}', sans_solde: '${T("Sans solde")}', autre: '${T("Autre absence")}' };
  var DC_MOIS = ['${T("janv.")}', '${T("févr.")}', '${T("mars")}', '${T("avr.")}', '${T("mai")}', '${T("juin")}', '${T("juill.")}', '${T("août")}', '${T("sept.")}', '${T("oct.")}', '${T("nov.")}', '${T("déc.")}'];
  function dcJour(iso){ var p = String(iso).split('-'); return (+p[2]) + ' ' + DC_MOIS[(+p[1]) - 1]; }
  function dcEsc(x){ return String(x == null ? '' : x).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  appeler('employes:mesDemandes', []).then(function(r){ if (r && r.ok) bConge.style.display = ''; });
  bConge.onclick = function(){
    appeler('employes:mesDemandes', []).then(function(r){
      var l = (r && r.ok && r.demandes) || [];
      var d = new Date(); d.setDate(d.getDate() + 7);
      var dj = d.getFullYear() + '-' + (d.getMonth() < 9 ? '0' : '') + (d.getMonth() + 1) + '-' + (d.getDate() < 10 ? '0' : '') + d.getDate();
      var v = document.createElement('div');
      v.className = 'voile';
      v.innerHTML = '<div class="boite" role="dialog" aria-modal="true" aria-labelledby="dc-t"><h3 id="dc-t">${T("Demander un congé")}</h3>'
        + '<div class="dc-ch"><label>${T("Du")}<input type="date" id="dc-d" value="' + dj + '"></label><label>${T("Au")}<input type="date" id="dc-f" value="' + dj + '"></label>'
        + '<label class="large">${T("Type")}<select id="dc-m"><option value="vacances">${T("Vacances")}</option><option value="maladie">${T("Maladie")}</option>'
        + '<option value="sans_solde">${T("Sans solde")}</option><option value="autre">${T("Autre absence")}</option></select></label>'
        + '<label class="large">${T("Note pour la gestion (facultatif)")}<input id="dc-n" maxlength="200"></label></div>'
        + (l.length ? '<div style="margin-top:.6rem;font-size:.74rem;font-weight:700;color:var(--tx2);text-transform:uppercase;letter-spacing:.05em">${T("Vos demandes")}</div>' + l.map(function(x){
            var st = x.statut === 'acceptee' ? '<span class="dc-p v">${T("acceptée")}</span>' : (x.statut === 'refusee' ? '<span class="dc-p r">${T("refusée")}</span>' : '<span class="dc-p a">${T("en attente")}</span>');
            return '<div class="dc-l"><span class="tx"><b>' + dcEsc((DC_MOTIF[x.motif] || '') + ' · ' + dcJour(x.debut) + (x.fin !== x.debut ? ' – ' + dcJour(x.fin) : '')) + '</b>'
              + (x.raison ? '<small>' + dcEsc(x.raison) + '</small>' : '') + '</span>' + st
              + (x.statut === 'attente' ? '<button class="mini" data-dcx="' + dcEsc(x.id) + '">${T("Annuler")}</button>' : '') + '</div>';
          }).join('') : '')
        + '<div class="fin"><button class="mini" id="dc-x">${T("Fermer")}</button><button class="mini prim" id="dc-ok">${T("Envoyer la demande")}</button></div></div>';
      document.body.appendChild(v);
      var fermer = function(){ document.removeEventListener('keydown', clav, true); v.remove(); };
      var clav = function(ev){ if (ev.key === 'Escape') { ev.preventDefault(); fermer(); } };
      document.addEventListener('keydown', clav, true);
      v.addEventListener('mousedown', function(ev){ if (ev.target === v) fermer(); });
      v.querySelector('#dc-x').onclick = fermer;
      v.addEventListener('click', function(ev){
        var b = ev.target.closest && ev.target.closest('[data-dcx]'); if (!b) return;
        appeler('employes:demandeAnnuler', [b.getAttribute('data-dcx')]).then(function(r2){
          fermer(); dire(r2 && r2.ok ? '${T("Demande annulée.")}' : '${T("La demande n’a pas pu être annulée.")}', r2 && r2.ok ? 'bon' : 'err');
        });
      });
      v.querySelector('#dc-ok').onclick = function(){
        var g = function(id){ return v.querySelector('#' + id).value; };
        var ok = this; ok.disabled = true;
        appeler('employes:demander', [{ debut: g('dc-d'), fin: g('dc-f') || g('dc-d'), motif: g('dc-m'), note: g('dc-n') }]).then(function(r2){
          ok.disabled = false;
          if (r2 && r2.ok) { fermer(); dire('${T("Demande envoyée : la gestion la verra dans Employés et paie.")}', 'bon'); return; }
          var m = r2 && r2.motif;
          dire(m === 'passe' ? '${T("Un congé se demande pour aujourd’hui ou plus tard.")}' : (m === 'duree' || m === 'date' ? '${T("Vérifiez les dates : la fin suit le début, 60 jours au plus.")}' : '${T("La demande n’a pas pu être envoyée.")}'), 'err');
        });
      };
      try { v.querySelector('#dc-d').focus(); } catch (e) {}
    });
  };

  document.getElementById('btn-afficheur').onclick = function(){
    var b = this;
    b.disabled = true;
    appeler('caisse:affichage').then(function(r){
      b.disabled = false;
      if (!r.ok) { dire(expliquer(r.motif), 'err'); return; }
      // ⚠ ON DIFFUSE TOUT DE SUITE APRES L OUVERTURE, sinon l afficheur montrerait
      // le panier vide de la caisse du site pendant la vente en cours.
      diffuser();
      dire('${T("Affichage client ouvert.")}', 'bon');
    });
  };

  // ⚠ ECOUTEURS DELEGUES : les boutons sont redessines a chaque changement.
  document.getElementById('corps').addEventListener('click', function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;
    // Pendant l enregistrement, les gestes qui changent les articles sont refuses (voir venteEnCours).
    if (enVente && t.closest('[data-q], [data-retirer], [data-rab], [data-puce], [data-rab-appliquer], [data-rab-retirer]')) { venteEnCours(); return; }
    var v = t.closest('.vars button');
    if (v && !v.disabled) { ajouter(v.getAttribute('data-pid'), v.getAttribute('data-sz'), v.getAttribute('data-col')); return; }
    var q = t.closest('[data-q]');
    if (q) {
      var i = parseInt(q.getAttribute('data-q'), 10);
      var d = parseInt(q.getAttribute('data-d'), 10);
      if (LIGNES[i]) { LIGNES[i].quantity = Math.max(1, LIGNES[i].quantity + d); dessinerLignes(); majTotaux(); }
      return;
    }
    var rb = t.closest('[data-rab]');
    if (rb) {
      var k = parseInt(rb.getAttribute('data-rab'), 10);
      EDIT = (EDIT === k) ? -1 : k;
      dessinerLignes();
      var ep = document.getElementById('ed-pct'); if (ep) ep.focus();
      return;
    }
    var pu = t.closest('[data-puce]');
    if (pu) {
      var champ = document.getElementById('ed-pct');
      if (champ) champ.value = pu.getAttribute('data-puce');
      // Choisir un pourcentage vide le nouveau prix : les deux ne se cumulent pas, et le prix gagnerait.
      var cp2 = document.getElementById('ed-prix'); if (cp2) cp2.value = '';
      var tous = document.querySelectorAll('[data-puce]');
      for (var m = 0; m < tous.length; m++) tous[m].className = (tous[m] === pu) ? 'on' : '';
      var en = document.getElementById('ed-note'); if (en) en.focus();
      return;
    }
    var ap = t.closest('[data-rab-appliquer]');
    if (ap) { appliquerRabais(parseInt(ap.getAttribute('data-rab-appliquer'), 10)); return; }
    var rr2 = t.closest('[data-rab-retirer]');
    if (rr2) {
      var j = parseInt(rr2.getAttribute('data-rab-retirer'), 10);
      if (LIGNES[j]) { delete LIGNES[j].rabaisPct; delete LIGNES[j].rabaisNote; delete LIGNES[j].prixForce; delete LIGNES[j].prixVoulu; delete LIGNES[j].rabaisNip; }
      EDIT = -1; dessinerLignes(); majTotaux();
      return;
    }
    if (t.closest('[data-rab-fermer]')) { EDIT = -1; dessinerLignes(); return; }
    var rr = t.closest('[data-retirer]');
    if (rr) {
      LIGNES.splice(parseInt(rr.getAttribute('data-retirer'), 10), 1);
      EDIT = -1;
      dessinerLignes(); majTotaux();
      return;
    }
    var c = t.closest('.cli');
    if (c) {
      var uid = c.getAttribute('data-uid');
      // La fiche COMPLETE est deja la, retenue au moment du dessin.
      for (var n = 0; n < TROUVES.length; n++) {
        if (TROUVES[n].id === uid) { remplirClient(TROUVES[n]); return; }
      }
      dire('${T("Fiche introuvable — relancez la recherche.")}', 'err');
    }
  });
  // Entree dans l editeur de rabais = Appliquer.
  document.getElementById('corps').addEventListener('keydown', function(ev){
    if (ev.key !== 'Enter' || EDIT < 0) return;
    var id = ev.target && ev.target.id;
    if (id === 'ed-pct' || id === 'ed-prix' || id === 'ed-note') { ev.preventDefault(); appliquerRabais(EDIT); }
  });

  // Echap ferme d abord l editeur de rabais, puis la fenetre — jamais un voile ouvert.
  document.addEventListener('keydown', function(ev){
    if (ev.key !== 'Escape' || document.querySelector('.voile')) return;
    ev.preventDefault();
    if (EDIT >= 0) { EDIT = -1; dessinerLignes(); return; }
    P.fermer();
  });

  (function(){ var z = document.getElementById('c-res'); if (z && z.parentNode !== document.body) document.body.appendChild(z); })();
  // Le clic sur un client : la liste n est plus dans #corps, elle a son propre ecouteur.
  document.getElementById('c-res').addEventListener('click', function(ev){
    var c = ev.target && ev.target.closest ? ev.target.closest('.cli') : null;
    if (!c) return;
    var uid = c.getAttribute('data-uid');
    for (var n = 0; n < TROUVES.length; n++) { if (TROUVES[n].id === uid) { remplirClient(TROUVES[n]); return; } }
    dire('${T("Fiche introuvable — relancez la recherche.")}', 'err');
  });
  demarrer();
  if (${attenteTemoin ? 'true' : 'false'}) {
    /* Un compte rendu TEMOIN, avec un paiement en attente : le seul etat qui
       dessine le lien, << Copier >> et << Verifier le paiement >>. */
    compteRendu({ numero: 'SZ-100252', total: 149.95, enAttente: true,
      commandeId: 'ord_temoin', paiement: 'lien',
      lien: { url: 'https://square.link/u/TEMOIN', hcId: 'hc_temoin' },
      envoiCourriel: true, compteNeuf: false,
      avis: [{ ton: 'warning', texte: '${T("Temoin : aucune vente n a eu lieu.")}' }] });
  }
})();
</script>
</body></html>`;
}

module.exports = { pageCaisse };
