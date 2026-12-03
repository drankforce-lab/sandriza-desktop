'use strict';

/*
 * FENÊTRE « VÉHICULES ET DÉPLACEMENTS » — NATIVE (2026-10-02)
 * =============================================================================
 * Sa demande : « un registre des déplacements, le total des kilomètres, la date,
 * la destination, la raison et les kilomètres parcourus, le tout lié aux
 * dépenses de déplacement au niveau de l'impôt ; plusieurs autos, un odomètre de
 * départ qui se met à jour chaque année, un registre des changements de
 * véhicule. Peaufine au maximum, ne rien laisser de côté. »
 *
 * CINQ ONGLETS, CHACUN RÉPOND À UNE QUESTION :
 *   · Registre     — où suis-je allé pour affaires, et combien de kilomètres ?
 *   · Véhicules    — quelles autos, et que disait leur compteur cette année ?
 *   · Changements  — quand ai-je changé de véhicule, à quel odomètre ?
 *   · Dépenses     — ce que m'ont coûté ces véhicules, et quelle part j'en déduis.
 *   · Bilan fiscal — ce que je reporte sur la T2125 (ligne 9281), le TP-80, et
 *                    en CTI (ligne 106) / RTI (ligne 206) — et ce qui manque.
 *
 * ⚠⚠ CETTE FENÊTRE NE CALCULE AUCUNE PART. La part d'affaires (km d'affaires ÷
 * km totaux à l'odomètre), le déductible et les CTI/RTI admissibles viennent du
 * site (`Vehicules.bilanCoeur`, assets/js/vehicules.js) par `vehicules:donnees`.
 * La même formule recopiée ici serait la deuxième source d'un chiffre fiscal —
 * c'est la leçon des quatorze rabais recopiés. Le seul calcul fait ici est
 * l'APERÇU des kilomètres d'un déplacement en cours de saisie, et le site le
 * refait de son côté : c'est lui qui fait foi.
 *
 * ⚠ ON N'ENVOIE JAMAIS UN TEXTE TRADUIT. Les types de frais et les raisons
 * arrivent en français ({ cle, nom }) ; on AFFICHE `szTd(nom)` et on ENVOIE `cle`.
 *
 * ⚠ AUCUNE BARRE DE DÉFILEMENT (sa règle du 2026-09-26) : chaque liste se
 * PAGINE à la hauteur MESURÉE — si la page déborde, une ligne de moins et on
 * redessine, comme le journal du livre de comptes.
 *
 * ⚠ UN CLIC NE REDESSINE PAS LA LISTE. Un clic sur une ligne la marque (une
 * classe, rien d'autre) ; c'est le DOUBLE-clic qui ouvre la modification.
 * Redessiner au premier clic remplacerait la ligne sous le pointeur, et le
 * second clic tomberait sur un élément neuf : le double-clic ne partirait jamais.
 *
 * ⚠ AUCUN CARACTÈRE accent grave NI ANTISLASH dans la portion de script,
 * COMMENTAIRES COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU, SEP_DEC } = require('./socle.js');
/* ⚠ LES DEUX LANGUES, résolues À LA GÉNÉRATION. On ne traduit QUE ce qui se
   lit — jamais une valeur enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('vehicules');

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
.tete h1{margin:0;font:700 .95rem/1.2 system-ui}
.tete .ico{display:inline-flex;width:19px;height:19px;color:var(--or,var(--or))}
.tete .ico svg{width:100%;height:100%}
/* LA REFONTE DE LA COMPTABILITE (2026-10-16) : la grammaire .cx du socle (CSS_COMPTA). La tete porte le
   resume, l annee et le geste de l onglet (#outils, dans .cx-actions) ; les cinq onglets sont des onglets
   segmentes (.ed-seg) dans une barre (#vh-barre) que le dessin pose DANS le corps, sous les chiffres.
   ⚠ La barre est un NOEUD QUI SURVIT aux redessins (elOnglets y reste attache) : poserBarre() la remet
   a sa place apres chaque corps.innerHTML. */
#vh-barre{flex:0 0 auto}
body>#vh-barre{padding:.8rem 1.3rem 0}
#vh-barre .ed-seg button .nb{display:inline-block;margin-left:.4rem;padding:0 .4rem;border-radius:99px;background:var(--v08);
  font-size:.7rem;font-weight:600;color:var(--tx)}
#vh-barre .ed-seg button .pt{display:inline-block;width:.45rem;height:.45rem;border-radius:99px;
  background:var(--tx-att);margin-left:.35rem;vertical-align:middle}
#vh-barre select{font-size:.8rem}
/* Le corps : la grammaire, un peu resserree — la mesure des listes (dessiner) compte chaque ligne. */
#corps.cx{padding:.8rem 1.3rem .6rem;gap:.7rem;overflow-y:auto}
/* (2026-11-22, sa capture : « corrige les coins des zones ») Le fond de la carte ne passe plus sous sa bordure translucide
   (le coin arrondi laissait voir une teinte plus sombre), et la zone qui défile n'a pas de fond à elle. */
.carte{background-clip:padding-box}
#corps.cx{background:transparent}
#corps::-webkit-scrollbar{width:8px}
#corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
/* Les cartes des cinq onglets prennent l allure de .cx-carte (meme rayon, meme bord, meme titre). */
.carte{background:var(--f-carte);border:1px solid var(--sz-bord,var(--v07));border-radius:16px;
  padding:.85rem 1.05rem;min-width:0}
.carte h2{margin:0 0 .55rem;font-size:.88rem;font-weight:650;display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;min-width:0}
.carte h2 .gris{font-weight:400;font-size:.75rem}
.vh-pied{display:flex;align-items:center;gap:.6rem;font-size:.75rem;color:var(--tx2);padding-top:.45rem}
.vh-pied .droite{margin-left:auto;display:flex;align-items:center;gap:.5rem}
.vh-pied .pages{margin-left:0}
/* Les avis : une PASTILLE courte ; le texte complet s ouvre dessous, rien n est efface. */
.vh-avis{display:flex;flex-wrap:wrap;align-items:flex-start;gap:.5rem}
/* Le detail flotte SOUS la pastille, par-dessus la page : l ouvrir ne pousse rien (la mesure des listes tient). */
.vh-avis details{position:relative;min-width:0;max-width:100%}
.vh-avis>details.avis{border:0;background:none;padding:0;border-radius:0}
.vh-avis summary{list-style:none;cursor:pointer}
.vh-avis summary::-webkit-details-marker{display:none}
.vh-avis details>p{position:absolute;z-index:20;top:calc(100% + .35rem);left:0;width:min(40rem,80vw);margin:0;
  padding:.6rem .8rem;border-radius:12px;background:var(--f-carte2);border:1px solid var(--sz-bord,var(--v14));
  box-shadow:0 12px 28px rgba(0,0,0,.35);font-size:.78rem;line-height:1.45;color:var(--tx)}
select,input,button,textarea{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.28rem .5rem;cursor:pointer}
input,textarea{cursor:text}
input[type=checkbox]{width:auto;padding:0;cursor:pointer}
textarea{resize:none}
input.n{text-align:right;font-family:ui-monospace,Consolas,monospace;font-size:.8rem}
input.n.auto{color:var(--tx2);font-style:italic}
select:focus,input:focus,button:focus,textarea:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.45;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.mini{padding:.1rem .42rem;font-size:.74rem}
button.danger{border-color:rgba(248,113,113,.45);color:var(--tx-err2)}
button.aconf{background:rgba(248,113,113,.16);color:var(--tx-err2)}
html.jour button.aconf{color:#7f1d1d}

/* ── Les grands chiffres : .cx-kpis du socle (refonte 2026-10-16) ─────────── */

/* ── Tableaux serres (un registre est un document, pas une liste de cartes) ── */
#corps table{border-collapse:collapse;border-spacing:0}
#corps tbody td{padding:.42rem .5rem;border:0;border-top:1px solid var(--v055);border-radius:0;background:transparent}
#corps tbody tr:hover>td{background:var(--v03);border-color:var(--v055)}
#corps thead th{padding:.22rem .35rem;background:transparent}
table{width:100%;border-collapse:collapse;font-size:.79rem}
thead th{text-align:left;padding:.22rem .35rem;font-size:.6875rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
thead th.n,tbody td.n{text-align:right;font-family:ui-monospace,Consolas,monospace;white-space:nowrap}
table.vh-reg{table-layout:fixed;width:100%}
table.vh-reg td{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:none!important;min-width:0!important}
table.vh-reg td :is(b,span){display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bilan td.n small{white-space:normal}
tbody td{padding:.42rem .5rem;border-top:1px solid var(--v055);vertical-align:middle}
tbody tr.ligne{cursor:default}
tbody tr.ligne.mod{cursor:pointer}
#corps tbody tr.sel>td{background:rgba(var(--or-rgb),.10)}
#corps tbody tr.tot>td{border-top:1px solid var(--v16);font-weight:700}
#corps tbody tr.grp>td{padding-top:.5rem;font-size:.6875rem;text-transform:uppercase;letter-spacing:.06em;
  color:var(--tx2);font-weight:700;border-top:0}
.nowrap{white-space:nowrap}
.sous2{font-size:.7rem;color:var(--tx2);margin-top:.05rem}
.traj{font-weight:600}
.bon{color:var(--tx-ok)}.mauvais{color:var(--tx-err2)}.gris{color:var(--tx2)}.attn{color:var(--tx-att)}
.pill{display:inline-block;font-size:.6875rem;padding:.04rem .45rem;border-radius:99px;
  white-space:nowrap;font-weight:700;vertical-align:baseline}
.pill.g{background:rgba(148,163,184,.14);color:var(--tx-94a3b8);font-weight:600}
.pill.ok{background:rgba(74,222,128,.14);color:var(--tx-ok)}
.pill.att{background:rgba(234,179,8,.16);color:var(--tx-att)}
.pill.non{background:rgba(248,113,113,.14);color:var(--tx-err2)}
.pages{display:flex;align-items:center;gap:.4rem;margin-left:auto;font:400 .74rem/1 system-ui;
  text-transform:none;letter-spacing:0;color:var(--tx2)}
.pages button.pgf{min-width:1.9rem;padding:.08rem .45rem;font-size:.95rem;line-height:1.1}

/* ── Mises en page ───────────────────────────────────────────────────────── */
.duo{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(19rem,1fr);gap:.7rem;align-items:start}
.duo.inv{grid-template-columns:minmax(19rem,1fr) minmax(0,1.65fr)}
.duo>div{display:flex;flex-direction:column;gap:.7rem;min-width:0}
.aide{font-size:.76rem;color:var(--tx2);line-height:1.45}
.aide strong{color:var(--tx)}
/* Un avis qui EST le contenu (le bilan a completer, avec sa liste) reste un bloc : il prend l allure
   d une tuile .cx-tuile.att du socle. Les simples bandeaux sont devenus des pastilles (.vh-avis). */
.avis{border:1px solid color-mix(in srgb,var(--tx-att) 38%,transparent);background:var(--f-carte2);
  border-radius:14px;padding:.6rem .85rem;font-size:.78rem;line-height:1.45}
.avis strong{color:var(--tx-att)}
.ok-box{border:1px solid color-mix(in srgb,var(--tx-ok) 34%,transparent);background:var(--f-carte2);
  border-radius:14px;padding:.6rem .85rem;font-size:.8rem;line-height:1.45}
.vide{padding:1.2rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem;line-height:1.5}
.vide strong{display:block;color:var(--tx);font-size:.92rem;margin-bottom:.3rem}
.appel{display:flex;flex-direction:column;align-items:center;gap:.6rem;padding:1.6rem 1rem;text-align:center}
.appel strong{font-size:.98rem}
.appel .aide{max-width:34rem}

/* ── Formulaires ─────────────────────────────────────────────────────────── */
.form2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.42rem .65rem}
/* Fenetre basse (detachee, 2026-10-12 : le formulaire depassait de 21 px) : champs et ecarts resserres. */
@media (max-height:820px){.form2{gap:.3rem .65rem}.form2 input,.form2 select{padding-top:.28rem!important;padding-bottom:.28rem!important;min-height:0!important}}
.champ{display:flex;flex-direction:column;gap:.16rem;min-width:0}
.champ label{font-size:.71rem;color:var(--tx2)}
.champ input,.champ select,.champ textarea{width:100%;min-width:0}
.large{grid-column:1/-1}
.ar{display:flex;align-items:center;gap:.4rem;font-size:.76rem;color:var(--tx2);margin-top:.2rem;cursor:pointer}
/* La case garde sa taille : la règle .champ input (largeur 100 %) l étirait sur toute la colonne. */
.champ .ar input{width:auto;flex:0 0 auto;margin:0}
.calc{font-size:.8rem;padding:.35rem .6rem;border-radius:10px;background:var(--f-carte2);border:1px solid var(--sz-bord,var(--v08))}
.boutons{display:flex;gap:.5rem;justify-content:flex-end;align-items:center;margin-top:.55rem;flex-wrap:wrap}
.boutons .gauche{margin-right:auto}

/* ── Les cartes de vehicule ──────────────────────────────────────────────── */
.vgrille{display:grid;grid-template-columns:repeat(auto-fill,minmax(21rem,1fr));gap:.7rem;align-items:start}
.vcarte{display:flex;flex-direction:column;gap:.45rem;padding:.85rem .95rem}
.vcarte .vt{display:flex;align-items:center;gap:.7rem}
.vcarte .vic{width:38px;height:38px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;
  background:rgba(var(--or-rgb),.14);color:var(--or);box-shadow:inset 0 0 0 1px rgba(var(--or-rgb),.3)}
.vcarte .vic svg{width:21px;height:21px}
.vcarte .vn{flex:1;min-width:0;display:flex;flex-direction:column}
.vcarte .vn strong{font-size:1rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vcarte .meta{font-size:.76rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vcarte .vid{display:flex;gap:1rem;flex-wrap:wrap;font-size:.76rem;color:var(--tx2)}
.vcarte .vid b{color:var(--tx);font-weight:600}
.vstats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.4rem;margin-top:.4rem}
.vstats div{background:var(--v04);border:1px solid var(--v08);border-radius:10px;padding:.3rem .5rem;display:flex;flex-direction:column;min-width:0}
.vstats span{font-size:.68rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vstats b{font-size:.92rem;font-variant-numeric:tabular-nums}
.lv{display:flex;align-items:baseline;justify-content:space-between;gap:.6rem;font-size:.8rem;padding:.08rem 0}
.lv>span{color:var(--tx2);min-width:0}
.lv>b{font-variant-numeric:tabular-nums;white-space:nowrap;font-weight:600}
.lv.fort{border-top:1px solid var(--v08);margin-top:.15rem;padding-top:.35rem}
.lv.fort>span,.lv.fort>b{color:var(--tx);font-weight:800}
.odo{border-top:1px solid var(--v08);padding-top:.55rem;margin-top:0}
.odo .ot{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.odo .ot .mini{text-transform:none;letter-spacing:0;font-weight:600}
.odo .ot{font-size:.6875rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2);font-weight:700;margin-bottom:.3rem}
.odo .og{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.6rem}
.odo .of{display:flex;flex-direction:column;gap:.2rem;min-width:0}
.odo .of input{width:100%}
.odo .og label{font-size:.74rem;color:var(--tx2);font-weight:600}
.odo .src{font-size:.6875rem;color:var(--tx3)}
.kv{display:flex;gap:.9rem;flex-wrap:wrap;font-size:.78rem}
.kv b{font-variant-numeric:tabular-nums}
.vact{display:flex;gap:.4rem;justify-content:flex-end;margin-top:.2rem;padding-top:.5rem;border-top:1px solid var(--v08)}
.odo .vact{border-top:0;padding-top:0}

/* ── Bilan ───────────────────────────────────────────────────────────────── */
.bilan td:first-child{color:var(--tx2)}
#corps .bilan tbody td{padding-top:.17rem;padding-bottom:.17rem}
#corps .bilan tbody tr.grp>td{padding-top:.38rem}
.bilan td.n small{display:block;font:400 .6875rem/1.2 system-ui;color:var(--tx3)}
.bilan thead th.n{text-transform:none;letter-spacing:0;font-size:.72rem;color:var(--tx)}
.bilan tr.cle>td{font-weight:700;color:var(--tx)}
.manque{margin:.2rem 0 0;padding-left:1.1rem;font-size:.78rem;line-height:1.45}
.manque li{margin-bottom:.3rem}
.lignes{margin:0;padding-left:1.05rem;font-size:.78rem;line-height:1.55}

/* ── La boite du vehicule ───────────────────────────────────────────────── */
.voile{position:fixed;inset:0;background:rgba(6,10,18,.72);display:flex;align-items:center;
  justify-content:center;z-index:50;padding:1rem}
.boite{background:var(--f-carte2);border:1px solid var(--sz-bord,var(--v14));border-radius:16px;
  max-width:44rem;width:100%;max-height:92vh;overflow:hidden;padding:.9rem 1rem}
.boite h3{margin:0 0 .6rem;font:700 .98rem/1.3 system-ui}
.boite.large{max-width:66rem}
.deuxcol{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1.1rem;align-items:start}
.ot2{font-size:.6875rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2);font-weight:700;margin-bottom:.35rem}
.coches{flex-direction:row;gap:1.1rem;flex-wrap:wrap}
.dpa-l{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;gap:.35rem;align-items:center;margin:.2rem 0}
.dpa-l label{font-size:.74rem;color:var(--tx2)}
.champ input.autre{margin-top:.25rem}
.catligne{display:flex;gap:.6rem;align-items:center;flex-wrap:wrap;font-size:.72rem;margin-top:-.1rem}
.dpa-l input{min-width:0;width:100%}
.bascule{display:inline-flex;gap:.25rem;margin-left:auto;text-transform:none;letter-spacing:0;font-weight:400}
.bascule button.on{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (max-width:980px){.duo,.duo.inv{grid-template-columns:minmax(0,1fr)}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
/* Un « Supprimer » par ligne : neutre au repos, rouge au survol et quand il
   demande confirmation — douze boutons rouges faisaient une liste en alerte
   (regle de la palette : le rouge signale un probleme, 2026-10-04). */
button[data-sup-dep]:not(.aconf),button[data-sup-veh]:not(.aconf){border-color:var(--v16);color:var(--tx2);background:transparent}
button[data-sup-dep]:not(.aconf):hover,button[data-sup-veh]:not(.aconf):hover{border-color:rgba(239,68,68,.55);color:var(--tx-err2)}
`;

/**
 * Page complète de la fenêtre native « Véhicules et déplacements ».
 * `ouverture` = 'registre' (défaut), 'vehicules', 'changements', 'depenses',
 * 'bilan' — ou deux états qui ne s'atteignent autrement qu'au clic :
 * 'vehicule-nouveau' (la boîte d'inscription d'un véhicule) et
 * 'deplacement-modifier' (le premier déplacement ouvert en modification).
 * Et, pour la DPA : 'vehicule-modifier' (la fiche du DERNIER véhicule ouverte
 * dans la boîte), 'dpa-tableau' (le tableau année par année du dernier véhicule
 * qui en a un) et 'bilan-dpa' (le bilan sur sa vue Amortissement).
 * ⚠ Ils existent pour le garde-fou de rendu, qui ne simule aucun clic : un
 * panneau jamais dessiné par un jeu d'essai est un panneau qui peut mourir en
 * silence.
 */
function pageVehicules(ouverture) {
  const onglets = ['registre', 'vehicules', 'changements', 'depenses', 'bilan'];
  const etats = ['vehicule-nouveau', 'vehicule-modifier', 'catalogue-maj', 'deplacement-km', 'bilan-plafonds', 'deplacement-modifier', 'dpa-tableau', 'bilan-dpa'];
  const o = String(ouverture || '');
  const depart = onglets.indexOf(o) >= 0 ? o
    : ((o === 'vehicule-nouveau' || o === 'vehicule-modifier' || o === 'catalogue-maj' || o === 'dpa-tableau') ? 'vehicules' : ((o === 'bilan-dpa' || o === 'bilan-plafonds') ? 'bilan' : 'registre'));
  const etat = etats.indexOf(o) >= 0 ? o : '';
  return `${TETE()}
<title>${T("Véhicules et déplacements — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.vehicule}</span><h1>${T("Véhicules et déplacements")}</h1>
  <span class="cx-resume" id="sous"></span>
  <div class="cx-actions" id="outils"></div></div>
<div class="cx-barre" id="vh-barre"><div class="ed-seg" id="onglets" role="tablist" aria-label="${T("Onglets du registre")}"></div><div class="droite" id="vh-droite"></div></div>
<div class="cx" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('vehicules')}
  var corps = document.getElementById('corps');
  var elOnglets = document.getElementById('onglets');
  var elOutils = document.getElementById('outils');
  var elSous = document.getElementById('sous');
  var elBarre = document.getElementById('vh-barre');
  var elDroite = document.getElementById('vh-droite');

  var D = null;               /* le registre, tel que le site le rend */
  var ONGLET = '${depart}';
  var ETAT = '${etat}';       /* ouverture directe d un etat (jeu d essai) */
  var ANNEE = 0;
  var OCCUPE = false;
  var PA = false, PM = false, PS = false;   /* droits : ajouter, modifier, supprimer */
  var SAISIE = null;          /* le deplacement en cours de saisie */
  var CHG = null;             /* le changement de vehicule en cours de saisie */
  var VFORM = null;           /* la fiche de vehicule ouverte dans la boite */
  var ODO = {};               /* les odometres tapes et pas encore enregistres */
  var DPAS = {};              /* les DPA demandees tapees et pas encore appliquees */
  var DPATAB = '';            /* le vehicule dont le tableau de DPA est ouvert */
  var DPAPG = 0;
  var CATMAJ = false;          /* la liste des modeles est en cours de mise a jour */
  var CATMSG = null;          /* le verdict de la derniere mise a jour { texte, genre } */
  var BVUE = '';              /* le bilan : '' (depenses et km) ou 'dpa' */
  var FVEH = '';              /* filtre du registre : un vehicule, ou tous */
  var PG = { reg: 0, veh: 0, chg: 0, dep: 0, bil: 0 };
  var BU = { reg: 0, veh: 0, chg: 0, dep: 0, bil: 4 };   /* lignes par page, MESUREES */
  var ARME = null;            /* la suppression armee : { cle, minuterie } */
  var ECHAP = false;          /* Echap arme sur une boite remplie */
  var SEP = '${SEP_DEC()}';

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function argent(n){ return szArgent(n); }
  function km(n){ return (n == null || !isFinite(Number(n))) ? '—' : szNombre(n, 1) + ' km'; }
  function pct(p){
    if (p == null || !isFinite(Number(p))) return '';
    try { return Number(p).toLocaleString('${LIEU()}', { style: 'percent', maximumFractionDigits: 1 }); }
    catch (e) { return Math.round(Number(p) * 1000) / 10 + ' %'; }
  }
  /* Un nombre TAPE : virgule ou point, espaces (y compris insecables) ignores.
     ⚠ SANS EXPRESSION REGULIERE : un antislash se perd dans ce gabarit. On garde
     les chiffres, le premier separateur et un signe ; le reste tombe.
     Rend null pour un champ vide, NaN pour un champ illisible. */
  /* ⚠ LES SEPARATEURS DE MILLIERS (2026-10-06) : « 125,300 » tape en anglais donnait 125,3 km, et
     « 125.300,5 » etait refuse. Regle : avec deux sortes de separateurs, le DERNIER est la decimale ;
     une seule sorte repetee = des milliers ; une virgule seule suivie de trois chiffres = des
     milliers en anglais. Sinon, le separateur unique est la decimale, comme avant. */
  var LIRE_EN = '${LIEU()}'.indexOf('en') === 0;
  function lireNombre(v){
    var s = String(v == null ? '' : v), t = '', virg = 0, pts = 0, dern = -1;
    for (var j = 0; j < s.length; j++) {
      var cj = s.charAt(j);
      if (cj === ',') { virg++; dern = j; } else if (cj === '.') { pts++; dern = j; }
    }
    var dec = -1;
    if (virg && pts) dec = dern;
    else if (virg + pts === 1) {
      var apres = 0;
      for (var k = dern + 1; k < s.length; k++) { var ck = s.charAt(k); if (ck >= '0' && ck <= '9') apres++; }
      dec = (LIRE_EN && s.charAt(dern) === ',' && apres === 3) ? -1 : dern;
    }
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c >= '0' && c <= '9') t += c;
      else if (c === ',' || c === '.') { if (i === dec) t += '.'; }
      else if (c === '-' && !t) t = '-';
      else if (c === ' ' || s.charCodeAt(i) === 160 || s.charCodeAt(i) === 8239) continue;
      else return NaN;
    }
    if (t === '' || t === '-') return null;
    var n = parseFloat(t);
    return isFinite(n) ? n : NaN;
  }
  /* Un nombre REMIS dans un champ : le separateur de la langue, sans groupement
     (un champ est relu par lireNombre, et un espace de milliers y passerait). */
  function champNombre(n){
    if (n == null || n === '' || !isFinite(Number(n))) return '';
    return String(n).split('.').join(SEP);
  }
  function deuxChiffres(n){ return (n < 10 ? '0' : '') + n; }
  function isoJour(d){ return d.getFullYear() + '-' + deuxChiffres(d.getMonth() + 1) + '-' + deuxChiffres(d.getDate()); }
  /* La date proposee : aujourd hui si l annee affichee est l annee courante,
     sinon le 31 decembre de l annee affichee — on saisit l annee qu on regarde. */
  function dateDefaut(){
    var d = new Date();
    return (!ANNEE || d.getFullYear() === ANNEE) ? isoJour(d) : (ANNEE + '-12-31');
  }

  /* ── Les refus du site, mot pour mot ──────────────────────────────────── */
  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne permet pas cette opération sur le registre des véhicules.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    module_depenses:    '${T("Le module des dépenses n’a pas pu être chargé dans la fenêtre principale. Rechargez-la (Ctrl+R).")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    nom:                '${T("Donnez un nom au véhicule (par exemple « Civic 2021 »).")}',
    dates:              '${T("La date de retrait précède la date d’acquisition.")}',
    odometre:           '${T("L’odomètre de fin doit dépasser celui du début : un compteur ne recule pas.")}',
    introuvable:        '${T("Cette fiche n’existe plus — elle a peut-être été retirée depuis un autre poste. Le registre a été relu.")}',
    annee:              '${T("Année invalide.")}',
    date:               '${T("Date invalide.")}',
    vehicule:           '${T("Choisissez un véhicule.")}',
    'hors-service':     '${T("Ce véhicule n’était pas en service à cette date (avant son acquisition ou après son retrait).")}',
    destination:        '${T("Indiquez la destination du déplacement.")}',
    raison:             '${T("Choisissez la raison d’affaires du déplacement.")}',
    detail:             '${T("« Autre raison d’affaires » exige une précision : dites ce qui a motivé le déplacement.")}',
    km:                 '${T("Indiquez les kilomètres parcourus, ou l’odomètre au départ et à l’arrivée.")}',
    'km-excessif':      '${T("Plus de 2 000 km pour un seul déplacement : vérifiez la saisie (un zéro de trop ?).")}',
    meme:               '${T("Le véhicule sortant et le véhicule entrant sont le même.")}',
    'odo-ancien':       '${T("Indiquez l’odomètre du véhicule sortant au jour du changement.")}',
    'odo-nouveau':      '${T("Indiquez l’odomètre du véhicule entrant au jour du changement.")}',
    nuage:              '${T("Le nuage a refusé l’écriture : elle n’existe que sur ce poste et sera perdue ailleurs. Vérifiez la connexion, puis refaites la saisie.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  /* ⚠ Un meme motif ne dit pas la meme chose selon le geste : << vehicule >>
     sur un changement veut dire qu AUCUN des deux cotes n est choisi. */
  var CAT_MOTIFS = {
    reseau:       '${T("Le service de la NHTSA est injoignable : vérifiez la connexion Internet, puis réessayez. La liste actuelle reste en place.")}',
    indisponible: '${T("La NHTSA n’a pas rendu de liste exploitable. La liste actuelle reste en place ; réessayez plus tard.")}',
    nuage:        '${T("La liste est à jour sur ce poste, mais le nuage a refusé l’écriture : les autres postes ne la verront pas. Réessayez.")}',
    annee:        '${T("Année du modèle invalide : quatre chiffres.")}',
    droit:        '${T("Votre rôle ne permet pas de mettre la liste à jour.")}',
    delai:        '${T("La mise à jour a dépassé 90 secondes. Elle s’est peut-être terminée : rouvrez la fiche pour voir la liste.")}'
  };
  function expliquer(r, geste){
    var m = r && r.motif;
    if (m === 'utilise') {
      var nd = Number(r.deplacements) || 0, ne = Number(r.depenses) || 0;
      return '${T("Ce véhicule porte")} ' + nd + ' ' + szPl(nd, '${T("déplacement")}', '${T("déplacements")}')
        + ' ${T("et")} ' + ne + ' ' + szPl(ne, '${T("dépense")}', '${T("dépenses")}')
        + ' ${T(": ils justifient des déductions, on ne le supprime pas. Donnez-lui plutôt une date de retrait (bouton Modifier).")}';
    }
    if (geste === 'catalogue' && CAT_MOTIFS[m]) return CAT_MOTIFS[m];
    if (m === 'dpa-depasse') return '${T("La DPA demandée dépasse le maximum permis pour l’année :")} ' + argent(r.max) + '.';
    if (m === 'montant') return '${T("Montant de DPA illisible : des chiffres seulement.")}';
    if (m === 'vehicule' && geste === 'changement') return '${T("Choisissez au moins un véhicule : le sortant, l’entrant, ou les deux.")}';
    if (m === 'odometre' && geste === 'vehicule') return '${T("L’odomètre au retrait doit dépasser celui de l’acquisition.")}';
    var t = MOTIFS[m] || ('${T("Erreur inattendue (")}' + (m || '?') + ').');
    if (r && r.detail && m === 'echec') t += ' (' + String(r.detail).slice(0, 150) + ')';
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

  /* ── Les recherches dans le registre ──────────────────────────────────── */
  function vehicule(id){
    var L = (D && D.vehicules) || [];
    for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
    return null;
  }
  function nomVeh(id){
    if (!id) return '';
    var v = vehicule(id);
    return v ? v.nom : '${T("Véhicule retiré du registre")}';
  }
  function libVeh(v){ return v.nom + (v.plaque ? ' · ' + v.plaque : ''); }
  function nomType(cle){
    var L = (D && D.types) || [];
    for (var i = 0; i < L.length; i++) if (L[i].cle === cle) return szTd(L[i].nom);
    return '';
  }
  function typeEntier(cle){
    var L = (D && D.types) || [];
    for (var i = 0; i < L.length; i++) if (L[i].cle === cle) return !!L[i].entiere;
    return false;
  }
  function nomRaison(cle){
    var L = (D && D.raisons) || [];
    for (var i = 0; i < L.length; i++) if (L[i].cle === cle) return szTd(L[i].nom);
    return cle || '';
  }
  function ligneBilan(id){
    var L = (D && D.bilan && D.bilan.vehicules) || [];
    for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i];
    return null;
  }
  function enServiceListe(garder){
    return ((D && D.vehicules) || []).filter(function(v){ return v.enService || v.id === garder; });
  }
  /* D ou vient un odometre que personne n a tape. Le site ecrit sa source en
     clair (saisi, fin AAAA, debut AAAA, acquisition, retrait) : on la reconnait
     a son PREMIER CARACTERE et a l annee qui la termine, sans recopier ses mots. */
  function source(s){
    s = String(s || '');
    if (!s) return '';
    var c = s.charAt(0), an = parseInt(s.slice(-4), 10);
    if (s === 'auto') return '${T("clôture automatique")}';
    if (c === 's') return '${T("saisi")}';
    if (c === 'f' && an > 1900) return '${T("repris de la fin")} ' + an;
    if (c === 'a') return '${T("relevé à l’acquisition")}';
    if (c === 'r') return '${T("relevé au retrait")}';
    if (an > 1900) return '${T("repris du début")} ' + an;
    return '';
  }

  /* ── LE CHARGEMENT — une seule porte, elle rend tout ──────────────────── */
  function charger(){
    if (OCCUPE) return Promise.resolve();
    OCCUPE = true;
    return appeler('vehicules:donnees', [ANNEE || null]).then(function(r){
      OCCUPE = false;
      if (!r || !r.ok) {
        D = null; dessiner();
        corps.innerHTML = '<div class="vide"><strong>${T("Registre indisponible")}</strong>' + esc(expliquer(r)) + '</div>';
        return;
      }
      D = r;
      ANNEE = Number(r.annee) || ANNEE;
      PA = !!r.peutAjouter; PM = !!r.peutModifier; PS = !!r.peutSupprimer;
      if (FVEH && !vehicule(FVEH)) FVEH = '';
      if (!SAISIE) SAISIE = nouveauDeplacement(null);
      else if (!SAISIE.id && (SAISIE.odoDebutAuto || !String(SAISIE.odoDebut || '').trim()) && !String(SAISIE.km || '').trim() && !String(SAISIE.odoFin || '').trim()) {
        SAISIE.odoDebut = odoDepart(SAISIE.vehiculeId, SAISIE.date); SAISIE.odoDebutAuto = SAISIE.odoDebut !== '';
      }
      if (ETAT === 'deplacement-km' && SAISIE && !SAISIE.id) { SAISIE.km = '24'; SAISIE.allerRetour = true; calculOdo('d-km'); }
      if (!CHG) CHG = nouveauChangement();
      if (ETAT === 'vehicule-nouveau' && PA) { VFORM = vehiculeVierge(); ONGLET = 'vehicules'; }
      if (ETAT === 'dpa-tableau') {
        var vd = (r.vehicules || []).filter(function(x){ return x.dpa && x.dpa.applicable && (x.dpa.lignes || []).length; });
        if (vd.length) { DPATAB = vd[vd.length - 1].id; ONGLET = 'vehicules'; }
      }
      if (ETAT === 'vehicule-modifier' && PM && (r.vehicules || []).length) { VFORM = poserAutres(depuisVehicule(r.vehicules[r.vehicules.length - 1])); ONGLET = 'vehicules'; }
      if (ETAT === 'catalogue-maj' && PA) { VFORM = vehiculeVierge(); VFORM.annee = '2026'; ONGLET = 'vehicules'; ETAT = ''; dessiner(); majCatalogue(); return; }
      if (ETAT === 'bilan-dpa') { BVUE = 'dpa'; ONGLET = 'bilan'; }
      if (ETAT === 'bilan-plafonds') { BVUE = 'plafonds'; ONGLET = 'bilan'; }
      if (ETAT === 'deplacement-modifier' && PM && (r.deplacements || []).length) {
        SAISIE = depuisDeplacement(r.deplacements[0]); ONGLET = 'registre';
      }
      ETAT = '';
      dessiner();
      // En fenetre fille (szBoite) : la boite demandee, seule a l ecran.
      szBoiteSiDemandee({
        vehicule: function(a){ ouvrirVehiculeIci((a && a.id) || ''); },
        dpa: function(a){ if (a && a.id && vehicule(a.id)) { ONGLET = 'vehicules'; ouvrirDpaIci(a.id); } }
      });
    });
  }

  /* ── LES ONGLETS ──────────────────────────────────────────────────────── */
  var ONGLETS = [
    ['registre',    '${T("Registre des déplacements")}'],
    ['vehicules',   '${T("Véhicules")}'],
    ['changements', '${T("Changements de véhicule")}'],
    ['depenses',    '${T("Dépenses du véhicule")}'],
    ['bilan',       '${T("Bilan fiscal")}']
  ];
  function onglets(){
    var n = {
      registre: D ? (D.deplacements || []).length : null,
      vehicules: D ? (D.vehicules || []).length : null,
      changements: D ? (D.changements || []).length : null,
      depenses: D ? (D.depenses || []).length : null
    };
    var incomplet = D && D.bilan && !D.bilan.complet;
    elOnglets.innerHTML = ONGLETS.map(function(o){
      return '<button type="button" data-o="' + o[0] + '"' + (ONGLET === o[0] ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>'
        + esc(o[1])
        + (n[o[0]] != null ? '<span class="nb">' + n[o[0]] + '</span>' : '')
        + (o[0] === 'bilan' && incomplet ? '<span class="pt" title="${T("Des renseignements manquent")}"></span>' : '')
        + '</button>';
    }).join('');
  }

  function outils(){
    if (!D) { elOutils.innerHTML = ''; elDroite.innerHTML = ''; return; }
    /* LA TETE (refonte 2026-10-16) : l annee de l exercice, puis le geste de l onglet, toujours a droite. */
    var h = '<select id="an" aria-label="${T("Année")}">'
      + (D.annees || []).map(function(a){
          return '<option value="' + esc(a) + '"' + (Number(a) === ANNEE ? ' selected' : '') + '>${T("Exercice")} ' + esc(a) + '</option>';
        }).join('') + '</select>';
    if (ONGLET === 'vehicules' && PA) h += '<button type="button" class="prim" data-act="veh-nouveau">${T("+ Inscrire un véhicule")}</button>';
    if (ONGLET === 'depenses') h += '<button type="button" data-act="ouvrir-depenses">${T("Ouvrir les Dépenses")}</button>';
    elOutils.innerHTML = h;
    /* La barre des onglets, a droite : le filtre du registre (il vivait dans le titre de la liste). */
    elDroite.innerHTML = (ONGLET === 'registre') ? filtreVehicule() : '';
    var sel = document.getElementById('an');
    if (sel) sel.onchange = function(){
      if (formSale()) szDire('${T("La saisie en cours est gardée : elle reste dans le formulaire.")}', 'att');
      ANNEE = parseInt(sel.value, 10) || ANNEE;
      PG = { reg: 0, veh: 0, chg: 0, dep: 0, bil: 0 };
      if (SAISIE && !SAISIE.id && !String(SAISIE.destination || '').trim()) SAISIE = null;
      if (CHG && !CHG.ancienId && !CHG.nouveauId && !String(CHG.motif || '').trim()) CHG = null;
      charger();
    };
  }

  function bandeauLecture(){
    if (PA || PM || PS) return '';
    return '<div class="vh-avis">' + avis('${T("Lecture seule.")}',
      '${T("Votre rôle permet de consulter le registre et le bilan, pas de les modifier.")}') + '</div>';
  }
  /* LES PIECES DE LA GRAMMAIRE (refonte 2026-10-16). Un avis : une PASTILLE courte,
     et le texte complet s ouvre dessous au clic — on n efface aucune information. */
  function avis(court, long){
    /* ⚠ class="avis" reste sur l element : les jeux d essai de la lecture seule
       (tools/reponses-fenetres.js) le cherchent pour savoir que l avis est dessine. */
    return '<details class="avis"><summary class="cx-averti"><span>' + court + '</span></summary><p>' + long + '</p></details>';
  }
  function kpi(cl, lbl, val, sous, mot){
    return '<div class="cx-kpi' + (cl ? ' ' + cl : '') + '"><span>' + esc(lbl) + '</span><b' + (mot ? ' class="mot"' : '') + '>'
      + esc(val) + '</b><small title="' + esc(sous) + '">' + esc(sous) + '</small></div>';
  }
  /* Les quatre chiffres du registre. Tout vient du bilan du site (D.bilan) : la
     fenetre ne calcule aucune part. Les cinq anciens chiffres y sont tous :
     km d affaires et deplacements, part et km totaux, deductible — et le bilan. */
  function kpisRegistre(){
    var B = (D.bilan && D.bilan.total) || {};
    var nD = B.nDeplacements || 0;
    var points = 0;
    ((D.bilan && D.bilan.vehicules) || []).forEach(function(l){ points += (l.manque || []).length; });
    return szTuiles('<div class="cx-kpis">'
      + kpi('or', '${T("Km d’affaires")}', km(B.kmAffaires || 0),
          nD + ' ' + szPl(nD, '${T("déplacement")}', '${T("déplacements")}') + ' ${T("inscrits en")} ' + ANNEE)
      + kpi(B.part == null ? 'att' : '', '${T("Part d’affaires")}', B.part == null ? '${T("À établir")}' : pct(B.part),
          B.kmTotal ? '${T("Km totaux")} ' + km(B.kmTotal) + ' · ${T("lus à l’odomètre")}' : '${T("odomètre à compléter")}',
          B.part == null)
      + kpi('', '${T("Déductible")}', argent(B.deductible || 0), '${T("dépenses de véhicule, part appliquée")}')
      + kpi(points ? 'att' : 'ok', '${T("Bilan fiscal")}',
          points ? points + ' ' + szPl(points, '${T("point")}', '${T("points")}') + ' ${T("à compléter")}' : '${T("Complet")}',
          '${T("détail dans l’onglet Bilan fiscal")}', true)
      + '</div>');
  }
  /* Le filtre du registre, dans la barre des onglets. ⚠ id f-veh : lu par l ecouteur change. */
  function filtreVehicule(){
    var tous = (D.deplacements || []);
    var vehs = (D.vehicules || []).filter(function(v){
      return v.enService || tous.some(function(d){ return d.vehiculeId === v.id; }); });
    if (vehs.length <= 1) return '';
    return '<select id="f-veh" aria-label="${T("Filtrer par véhicule")}">'
      + '<option value="">${T("Tous les véhicules")}</option>'
      + vehs.map(function(v){ return '<option value="' + esc(v.id) + '"' + (FVEH === v.id ? ' selected' : '') + '>' + esc(v.nom) + '</option>'; }).join('')
      + '</select>';
  }
  /* La barre des onglets est un noeud qui survit : on la remet a sa place (#vh-place) apres chaque dessin. */
  function poserBarre(){
    var place = document.getElementById('vh-place');
    if (place && place.parentNode) place.parentNode.replaceChild(elBarre, place);
  }

  /* La navigation d une liste paginee. Des fleches, le nom complet en titre. */
  function nav(cle, nbp){
    if (nbp <= 1) return '';
    return '<span class="pages">'
      + '<button type="button" class="mini pgf" data-pg="' + cle + '" data-d="-1" title="${T("Page précédente")}" aria-label="${T("Page précédente")}"' + (PG[cle] <= 0 ? ' disabled' : '') + '>‹</button>'
      + '<span>${T("Page")} ' + (PG[cle] + 1) + ' / ' + nbp + '</span>'
      + '<button type="button" class="mini pgf" data-pg="' + cle + '" data-d="1" title="${T("Page suivante")}" aria-label="${T("Page suivante")}"' + (PG[cle] >= nbp - 1 ? ' disabled' : '') + '>›</button></span>';
  }
  function estimer(cle){
    var h = corps.clientHeight || 640;
    if (cle === 'reg') return Math.max(4, Math.floor((h - 220) / 38));
    if (cle === 'dep') return Math.max(4, Math.floor((h - 210) / 31));
    if (cle === 'chg') return Math.max(4, Math.floor((h - 90) / 33));
    if (cle === 'veh') return 6;
    return 4;
  }
  function tranche(liste, cle){
    if (!(BU[cle] > 0)) BU[cle] = estimer(cle);
    var bu = BU[cle];
    var nbp = Math.max(1, Math.ceil(liste.length / bu));
    if (PG[cle] >= nbp) PG[cle] = nbp - 1;
    if (PG[cle] < 0) PG[cle] = 0;
    return { vue: liste.slice(PG[cle] * bu, (PG[cle] + 1) * bu), nbp: nbp };
  }

  /* ══ ONGLET REGISTRE ═══════════════════════════════════════════════════ */
  function nouveauDeplacement(avant){
    var deps = (D && D.deplacements) || [];
    var actifs = enServiceListe('');
    var veh = (avant && avant.vehiculeId && vehicule(avant.vehiculeId) && vehicule(avant.vehiculeId).enService) ? avant.vehiculeId
      : (actifs.length === 1 ? actifs[0].id
        : ((deps[0] && vehicule(deps[0].vehiculeId) && vehicule(deps[0].vehiculeId).enService) ? deps[0].vehiculeId : ''));
    var _dj = dateDefaut();
    return { id: '', date: _dj, vehiculeId: veh,
      /* Le point de depart revient presque toujours le meme : on reprend celui
         du dernier deplacement inscrit. */
      depart: (avant && avant.depart) || (deps[0] && deps[0].depart) || '',
      destination: '', raison: '', detail: '', km: '', allerRetour: false,
      odoDebut: odoDepart(veh, _dj), odoDebutAuto: odoDepart(veh, _dj) !== '', odoSource: 'km', odoFin: '', commande: '' };
  }
  /* ══ L ODOMETRE CALCULE (2026-10-02) ═══════════════════════════════════════
     Sa demande : « fais le calcul automatique au niveau de l odometre ; si tu
     as deja la valeur de depart, deduis-la simplement ». Le DEPART d un
     nouveau deplacement est le dernier odometre connu du vehicule (le site le
     donne : arrivee du dernier deplacement, releve d annee, acquisition). Puis :
       · on tape les km (x 2 si aller-retour) → l arrivee = depart + km ;
       · on tape l arrivee → les km = arrivee - depart (l aller-retour se decoche).
     Le DERNIER champ tape gagne (odoSource), et l on n ecrit jamais dans le
     champ ou l on tape. ⚠ Le site retient l odometre des qu il a les deux
     releves : l apercu dit donc la meme chose que ce qui part. */
  /* ⚠ LE DEPART A LA DATE DU TRAJET (2026-10-06) : le plus grand releve AU PLUS TARD ce jour-la.
     Avant, un trajet antidate prenait le dernier releve, venu de l avenir, et gonflait l odometre. */
  function odoDepart(vid, date){
    var v = vehicule(vid);
    if (!v) return '';
    var L = String(date || '').slice(0, 10);
    if (L && v.releves && v.releves.length) {
      var m = null;
      for (var i = 0; i < v.releves.length; i++) { var r = v.releves[i]; if (r[0] <= L && (m == null || r[1] > m)) m = r[1]; }
      return m == null ? '' : champNombre(m);
    }
    return (v.dernierOdometre != null && isFinite(Number(v.dernierOdometre))) ? champNombre(v.dernierOdometre) : '';
  }
  function rond1(n){ return Math.round(n * 10) / 10; }
  function poserChamp(id, cle, v){
    SAISIE[cle] = v;
    var e = document.getElementById(id);
    if (e && document.activeElement !== e && typeof e.value === 'string') e.value = v;
  }
  function calculOdo(champ){
    var s = SAISIE; if (!s) return;
    if (champ === 'd-km' || champ === 'd-ar') s.odoSource = 'km';
    if (champ === 'd-odo2') s.odoSource = 'odo';
    if (champ === 'd-odo1') { s.odoDebutAuto = false; var e1 = document.getElementById('d-odo1'); if (e1 && e1.classList) e1.classList.remove('auto'); }
    var a = lireNombre(s.odoDebut);
    if (a == null || !isFinite(a)) return;
    if (s.odoSource === 'odo') {
      var b = lireNombre(s.odoFin);
      if (b != null && isFinite(b) && b > a) {
        poserChamp('d-km', 'km', champNombre(rond1(b - a)));
        if (s.allerRetour) { s.allerRetour = false; var c = document.getElementById('d-ar'); if (c && typeof c.checked === 'boolean') c.checked = false; }
      }
      return;
    }
    var k = lireNombre(s.km);
    if (k != null && isFinite(k) && k > 0) poserChamp('d-odo2', 'odoFin', champNombre(rond1(a + k * (s.allerRetour ? 2 : 1))));
    else if (k == null) poserChamp('d-odo2', 'odoFin', '');
  }
  /* Un autre vehicule : un autre depart — sauf si on l a tape soi-meme. */
  function changerVehiculeSaisie(){
    var s = SAISIE; if (!s || s.id) return;
    if (s.odoDebutAuto || !String(s.odoDebut || '').trim()) {
      var ed = document.getElementById('d-date'); if (ed && ed.value) s.date = ed.value;
      var d = odoDepart(s.vehiculeId, s.date);
      poserChamp('d-odo1', 'odoDebut', d);
      s.odoDebutAuto = d !== '';
      var e1 = document.getElementById('d-odo1');
      if (e1 && e1.classList) { if (s.odoDebutAuto) e1.classList.add('auto'); else e1.classList.remove('auto'); }
      calculOdo('');
    }
  }
  function depuisDeplacement(d){
    var parOdo = d.odoDebut != null && d.odoFin != null;
    return { id: d.id, date: d.date, vehiculeId: d.vehiculeId, depart: d.depart || '',
      destination: d.destination || '', raison: d.raison || '', detail: d.detail || '',
      km: parOdo ? '' : champNombre(d.kmSaisis != null ? d.kmSaisis : d.km),
      allerRetour: !parOdo && !!d.allerRetour,
      odoDebut: champNombre(d.odoDebut), odoFin: champNombre(d.odoFin), commande: d.commande || '',
      odoDebutAuto: false, odoSource: parOdo ? 'odo' : 'km' };
  }
  /* L APERCU des kilometres retenus — le site refait le calcul et fait foi. */
  function apercuKm(s){
    if (!s) return '';
    var a = lireNombre(s.odoDebut), b = lireNombre(s.odoFin), k = lireNombre(s.km);
    if (a != null && b != null) {
      if (!isFinite(a) || !isFinite(b)) return '${T("Odomètre illisible : des chiffres seulement.")}';
      if (b <= a) return '${T("L’odomètre d’arrivée doit dépasser celui du départ.")}';
      var ar = (s.odoSource === 'km' && s.allerRetour && k != null && isFinite(k) && rond1(k * 2) === rond1(b - a))
        ? ' (' + szNombre(k, 1) + ' × 2, ${T("aller-retour")})' : '';
      return '${T("Kilomètres retenus :")} ' + km(rond1(b - a)) + ar + ' — ${T("odomètre")} ' + szNombre(a, 1) + ' → ' + szNombre(b, 1);
    }
    if (k != null) {
      if (!isFinite(k) || k <= 0) return '${T("Kilomètres illisibles : un nombre plus grand que zéro.")}';
      return s.allerRetour
        ? '${T("Kilomètres retenus :")} ' + km(Math.round(k * 20) / 10) + ' (' + szNombre(k, 1) + ' × 2, ${T("aller-retour")})'
        : '${T("Kilomètres retenus :")} ' + km(k);
    }
    return '${T("Kilomètres retenus : —")}';
  }
  function vueRegistre(){
    /* Les chiffres sont poses par rendu() AVANT la barre des onglets (kpisRegistre). */
    if (!(D.vehicules || []).length) return appelPremierVehicule();
    /* (2026-11-21, sa capture : « l’entrée de déplacement doit se faire à gauche et le tableau à droite ») */
    return '<div class="duo inv"><div>' + formDeplacement() + '</div><div>' + listeDeplacements() + '</div></div>';
  }
  function appelPremierVehicule(){
    return '<div class="carte appel"><strong>${T("Aucun véhicule inscrit")}</strong>'
      + '<div class="aide">${T("Le registre compte les kilomètres d’un véhicule précis : inscrivez d’abord votre véhicule et son odomètre de départ. La part d’affaires de ses dépenses (essence, entretien, assurance…) en découlera, et le bilan fiscal se remplira tout seul.")}</div>'
      + (PA ? '<button type="button" class="prim" data-act="veh-nouveau">${T("+ Inscrire un véhicule")}</button>'
            : '<div class="aide">${T("Votre rôle ne permet pas d’inscrire un véhicule : demandez-le à un administrateur.")}</div>')
      + '</div>';
  }
  function listeDeplacements(){
    var tous = (D.deplacements || []);
    var L = FVEH ? tous.filter(function(d){ return d.vehiculeId === FVEH; }) : tous;
    var total = L.reduce(function(s, d){ return s + (Number(d.km) || 0); }, 0);
    var t = tranche(L, 'reg');
    /* LE REGISTRE (refonte 2026-10-16) : le trajet en gras et sa raison dessous,
       puis le vehicule et les km ; le filtre est monte dans la barre des onglets,
       la navigation descend au pied de la carte. */
    var h = '<div class="carte">';
    if (!L.length) {
      return h + '<div class="vide"><strong>${T("Aucun déplacement inscrit")}</strong>'
        + (FVEH ? '${T("pour ce véhicule en")} ' : '${T("en")} ') + ANNEE + '.<br>'
        + (PA ? '${T("Chaque sortie pour affaires s’inscrit à gauche : la date, la destination, la raison et les kilomètres.")}' : '')
        + '</div></div>';
    }
    /* (2026-11-19, banc --long : « Supprimer » sortait de la carte avec de vrais noms de véhicules et de trajets) Largeurs
       DÉCIDÉES : la date, les km et l'action gardent la leur ; le trajet et le véhicule se partagent le reste et s'abrègent. */
    h += '<table class="vh-reg"><colgroup><col style="width:6.6rem"><col><col style="width:28%"><col style="width:5.6rem"><col style="width:6.8rem"></colgroup>'
      + '<thead><tr><th>${T("Date")}</th><th>${T("Trajet et raison")}</th><th>${T("Véhicule")}</th>'
      + '<th class="n">${T("Km")}</th><th></th></tr></thead><tbody>';
    h += t.vue.map(function(d){
      var parOdo = d.odoDebut != null && d.odoFin != null;
      var sous = esc(nomRaison(d.raison)) + (d.detail ? ' — ' + esc(d.detail) : '')
        + (d.commande ? ' · ${T("commande")} ' + esc(d.commande) : '')
        + (d.allerRetour ? ' · ${T("aller-retour")}' : '')
        + (parOdo ? ' · <span title="${T("Lus à l’odomètre")}">${T("odomètre")} ' + szNombre(d.odoDebut, 1) + ' → ' + szNombre(d.odoFin, 1) + '</span>' : '');
      return '<tr class="ligne' + (PM ? ' mod' : '') + (SAISIE && SAISIE.id === d.id ? ' sel' : '') + '" data-dep="' + esc(d.id) + '"'
        + (PM ? ' title="${T("Double-cliquez pour modifier")}"' : '') + '>'
        + '<td class="nowrap">' + esc(szJour(d.date)) + '</td>'
        + '<td><b class="traj">' + (d.depart ? esc(d.depart) + ' → ' : '') + esc(d.destination) + '</b>'
        + '<span class="cx-l2">' + sous + '</span></td>'
        + '<td>' + esc(nomVeh(d.vehiculeId)) + '</td>'
        + '<td class="n"><b>' + km(d.km) + '</b></td><td class="n">'
        + (PS ? '<button type="button" class="mini danger" data-sup-dep="' + esc(d.id) + '" aria-label="${T("Supprimer ce déplacement")}" title="${T("Supprimer ce déplacement")}">${T("Supprimer")}</button>' : '')
        + '</td></tr>';
    }).join('');
    h += '<tr class="tot"><td colspan="3">${T("Total")} ' + (FVEH ? esc(nomVeh(FVEH)) + ' ' : '') + ANNEE + ' — '
      + L.length + ' ' + szPl(L.length, '${T("déplacement")}', '${T("déplacements")}') + '</td>'
      + '<td class="n">' + km(Math.round(total * 10) / 10) + '</td><td></td></tr>';
    var prem = PG.reg * (BU.reg || 1) + 1, dern = Math.min(L.length, prem - 1 + t.vue.length);
    h += '</tbody></table>'
      + '<div class="vh-pied"><span>' + prem + '–' + dern + ' ${T("sur")} ' + L.length + '</span>'
      + '<div class="droite">' + nav('reg', t.nbp) + '</div></div>';
    return h + '</div>';
  }
  function formDeplacement(){
    var s = SAISIE;
    var modif = !!(s && s.id);
    if (!(modif ? PM : PA)) {
      return '<div class="carte"><h2>${T("Inscrire un déplacement")}</h2><div class="aide">'
        + '${T("Votre rôle permet de consulter le registre, pas d’y inscrire des déplacements.")}</div></div>';
    }
    if (!s) s = SAISIE = nouveauDeplacement();
    var actifs = enServiceListe(s.vehiculeId);
    if (!actifs.length) {
      return '<div class="carte"><h2>${T("Inscrire un déplacement")}</h2><div class="aide">'
        + '${T("Aucun véhicule n’est en service en")} ' + ANNEE + '${T(" : inscrivez le véhicule utilisé, ou corrigez ses dates d’acquisition et de retrait (onglet Véhicules).")}</div>'
        + (PA ? '<div class="boutons"><button type="button" class="prim" data-act="veh-nouveau">${T("+ Inscrire un véhicule")}</button></div>' : '')
        + '</div>';
    }
    var autre = s.raison === 'autre';
    return '<div class="carte" id="f-dep"><h2>' + (modif ? '${T("Modifier le déplacement")}' : '${T("Ajouter un déplacement")}') + '</h2>'
      + '<div class="form2">'
      + '<div class="champ"><label for="d-date">${T("Date")}</label><input type="date" id="d-date" value="' + esc(s.date) + '"></div>'
      + '<div class="champ"><label for="d-veh">${T("Véhicule")}</label><select id="d-veh">'
      + (s.vehiculeId ? '' : '<option value="">${T("— choisir —")}</option>')
      + actifs.map(function(v){ return '<option value="' + esc(v.id) + '"' + (s.vehiculeId === v.id ? ' selected' : '') + '>' + esc(libVeh(v)) + '</option>'; }).join('')
      + '</select></div>'
      + '<div class="champ"><label for="d-depart">${T("Départ")}</label><input type="text" id="d-depart" maxlength="120" value="' + esc(s.depart) + '" placeholder="${T("La boutique, le bureau…")}"></div>'
      + '<div class="champ"><label for="d-dest">${T("Destination")}</label><input type="text" id="d-dest" maxlength="120" value="' + esc(s.destination) + '" placeholder="${T("Ville, adresse ou lieu")}"></div>'
      + '<div class="champ"><label for="d-raison">${T("Raison d’affaires")}</label><select id="d-raison">'
      + (s.raison ? '' : '<option value="">${T("— choisir —")}</option>')
      + (D.raisons || []).map(function(r){ return '<option value="' + esc(r.cle) + '"' + (s.raison === r.cle ? ' selected' : '') + '>' + esc(szTd(r.nom)) + '</option>'; }).join('')
      + '</select></div>'
      + '<div class="champ"><label for="d-detail" id="d-detail-l">' + (autre ? '${T("Précision (obligatoire)")}' : '${T("Précision (facultative)")}') + '</label>'
      + '<input type="text" id="d-detail" maxlength="200" value="' + esc(s.detail) + '" placeholder="${T("Fournisseur, client, objet…")}"></div>'
      + '<div class="champ"><label for="d-km">${T("Kilomètres parcourus")}</label><input type="text" inputmode="decimal" class="n" id="d-km" value="' + esc(s.km) + '" placeholder="0${SEP_DEC()}0">'
      + '<label class="ar" for="d-ar"><input type="checkbox" id="d-ar"' + (s.allerRetour ? ' checked' : '') + '> ${T("Aller-retour (× 2)")}</label></div>'
      + '<div class="champ"><label for="d-cmd">${T("N° de commande (facultatif)")}</label><input type="text" id="d-cmd" maxlength="40" value="' + esc(s.commande) + '" placeholder="${T("pour une livraison")}"></div>'
      + '<div class="champ"><label for="d-odo1">${T("Odomètre au départ")}</label><input type="text" inputmode="decimal" class="n' + (s.odoDebutAuto ? ' auto' : '') + '" id="d-odo1" value="' + esc(s.odoDebut) + '"'
        + (s.odoDebutAuto ? ' title="${T("Dernier odomètre connu de ce véhicule — modifiez-le au besoin.")}"' : '') + '></div>'
      + '<div class="champ"><label for="d-odo2">${T("odomètre à l’arrivée")}</label><input type="text" inputmode="decimal" class="n" id="d-odo2" value="' + esc(s.odoFin) + '"></div>'
      + '<div class="calc large" id="d-calc" aria-live="polite">' + esc(apercuKm(s)) + '</div>'
      + '</div>'
      + '<div class="boutons">'
      + (modif ? '<button type="button" id="d-annuler">${T("Annuler la modification")}</button>'
               : '<button type="button" class="gauche mini" id="d-vider">${T("Vider")}</button>')
      + '<button type="button" class="prim" id="d-ok">' + (modif ? '${T("Enregistrer")}' : '${T("+ Ajouter le déplacement")}') + '</button>'
      + '</div>'
      + '<div class="aide" style="margin-top:.45rem">${T("Seuls les déplacements d’affaires s’inscrivent ici. L’aller simple de la maison au lieu d’affaires habituel est personnel aux yeux du fisc.")}</div>'
      + '</div>';
  }

  /* ══ ONGLET VEHICULES ══════════════════════════════════════════════════ */
  function vehiculeVierge(){
    return { id: '', nom: '', marque: '', modele: '', annee: '', plaque: '', acquisLe: '',
      odometreAcquis: '', retireLe: '', odometreRetrait: '', notes: '',
      modeAcquisition: 'achat', prixAvantTaxes: '', taxesNonRecuperees: '', miseEnService: '',
      tourisme: true, zeroEmission: false, classeDpa: '', classeDeduite: '', plafondDpa: '', prixDisposition: '', prixDetailSuggere: '' };
  }
  function depuisVehicule(v){
    return { id: v.id, nom: v.nom || '', marque: v.marque || '', modele: v.modele || '', annee: v.annee || '',
      plaque: v.plaque || '', acquisLe: v.acquisLe || '', odometreAcquis: champNombre(v.odometreAcquis),
      retireLe: v.retireLe || '', odometreRetrait: champNombre(v.odometreRetrait), notes: v.notes || '',
      modeAcquisition: v.modeAcquisition === 'location' ? 'location' : 'achat',
      prixAvantTaxes: champNombre(v.prixAvantTaxes), taxesNonRecuperees: champNombre(v.taxesNonRecuperees),
      miseEnService: v.miseEnService || '', tourisme: v.tourisme !== false, zeroEmission: !!v.zeroEmission,
      classeDpa: v.classeDpa || '', classeDeduite: v.classeDeduite || '', plafondDpa: champNombre(v.plafondDpa),
      prixDisposition: champNombre(v.prixDisposition), prixDetailSuggere: champNombre(v.prixDetailSuggere), plafondConnu: (v.dpa && v.dpa.plafond) || null };
  }

  /* ══ LA DPA (deduction pour amortissement) ═══════════════════════════════
     ⚠ CALCULEE PAR LE SITE (Vehicules.dpaCoeur), ligne par ligne, annee par
     annee : la fenetre affiche, et ne modifie qu une chose — la DPA DEMANDEE
     d une annee (on peut en prendre moins que le maximum et garder la FNACC
     pour plus tard). La regle de chaque ligne arrive en francais (« demi-annee »,
     « IIA x 1,5 »…) et se traduit a l affichage (szTd). */
  function ligneDpa(v){
    var L = (v && v.dpa && v.dpa.lignes) || [];
    for (var i = 0; i < L.length; i++) if (L[i].annee === ANNEE) return L[i];
    return null;
  }
  function nomClasse(c){ return c ? '${T("catégorie")} ' + c : '—'; }
  function plafondTexte(p){
    if (!p || p.montant == null) return '${T("plafond inconnu")}';
    var s = String(p.source || '').charAt(0);
    return argent(p.montant) + ' — ' + (s === 's' ? '${T("saisi sur la fiche")}'
      : (s === 't' ? '${T("plafond de l’ARC")}' : '${T("dernier plafond connu, à confirmer")}'));
  }
  function regle(r){ return r ? szTd(r) : ''; }
  function blocDpa(v){
    var d = v.dpa || {};
    var h = '<div class="odo"><div class="ot">${T("Amortissement (DPA)")} ' + ANNEE
      + (d.applicable ? ' · ' + esc(nomClasse(d.classe)) : '') + '</div>';
    if (!d.applicable) {
      if (d.raison === 'location') return h + '<div class="sous2">${T("Véhicule loué : pas de DPA. Les loyers se déclarent en frais de véhicule (type « Location »).")}</div></div>';
      return h + '<div class="sous2 attn">${T("Coût d’achat manquant : saisissez le prix avant taxes et la date de mise en service (Modifier) pour calculer la DPA.")}</div></div>';
    }
    var l = ligneDpa(v);
    var plaf = d.plafond && d.plafond.montant != null && (d.classe === '10.1' || d.classe === '54');
    h += '<div class="lv"><span>${T("Coût en capital")}'
      + (plaf ? ' <span class="pill g" title="' + esc(plafondTexte(d.plafond)) + '">${T("plafonné")}</span>' : '')
      + (d.plafond && d.plafond.aConfirmer ? ' <span class="pill att" title="' + esc(plafondTexte(d.plafond)) + '">${T("plafond à confirmer")}</span>' : '')
      + '</span><b>' + argent(d.cout) + '</b></div>';
    if (!l) {
      return h + '<div class="sous2">${T("Aucune DPA en")} ' + ANNEE + ' (${T("mise en service le")} ' + esc(szJour(d.miseEnService)) + ').</div></div>';
    }
    h += '<div class="lv"><span>${T("FNACC")}</span><b>' + argent(l.fnaccDebut + (l.ajout || 0)) + ' → ' + argent(l.fnaccFin) + '</b></div>'
      + '<div class="lv"><span>${T("DPA maximale")} <span class="gris">' + esc(regle(l.regle)) + '</span></span><b>' + argent(l.dpaMax) + '</b></div>';
    if (l.vendu) {
      h += '<div class="sous2">' + (l.recuperation
        ? '${T("Vendu : récupération de")} <b class="attn">' + argent(l.recuperation) + '</b> ${T("(un revenu, ligne 8230)")}'
        : '${T("Vendu : perte finale de")} <b>' + argent(l.perteFinale) + '</b> ${T("(une déduction, ligne 9270)")}') + '</div>';
    }
    if (PM && !l.vendu && l.dpaMax > 0) {
      var tape = DPAS[v.id];
      var val = tape != null ? tape : (l.reduite ? champNombre(l.dpaDemandee) : '');
      h += '<div class="dpa-l"><label for="dpa-' + esc(v.id) + '">${T("DPA demandée")}</label>'
        + '<input type="text" inputmode="decimal" class="n" id="dpa-' + esc(v.id) + '" data-dpa="' + esc(v.id) + '"'
        + ' value="' + esc(val) + '" placeholder="' + esc(champNombre(l.dpaMax)) + '"'
        + ' title="${T("Laissez vide pour demander le maximum. On peut demander moins et garder la FNACC pour plus tard.")}">'
        + '<button type="button" class="mini" data-dpa-enr="' + esc(v.id) + '">${T("Appliquer")}</button>'
        + (l.reduite ? '<button type="button" class="mini" data-dpa-max="' + esc(v.id) + '">${T("Maximum")}</button>' : '')
        + '</div>';
    } else {
      h += '<div class="lv"><span>${T("DPA demandée")}</span><b>' + argent(l.dpaDemandee) + '</b></div>';
    }
    h += '<div class="lv"><span>${T("Part d’affaires")}</span><b>' + (l.partEtablie ? pct(l.part) : '<span class="attn">${T("non établie")}</span>') + '</b></div>'
      + '<div class="lv fort"><span>${T("DPA déductible")}' + (l.reduite ? ' <span class="pill g">${T("réduite")}</span>' : '') + '</span><b>' + argent(l.deductible) + '</b></div>';
    return h + '</div>';
  }
  /* Le tableau annee par annee, dans une boite — la carte n a de place que pour
     l annee affichee (sa regle : aucune barre de defilement). */
  function boiteDpa(){
    if (!DPATAB) return '';
    var v = vehicule(DPATAB);
    if (!v || !v.dpa || !v.dpa.applicable) return '';
    var d = v.dpa, L = d.lignes || [];
    var parPage = 10, nbp = Math.max(1, Math.ceil(L.length / parPage));
    if (DPAPG >= nbp) DPAPG = nbp - 1;
    if (DPAPG < 0) DPAPG = 0;
    var vue = L.slice(DPAPG * parPage, (DPAPG + 1) * parPage);
    var vente = L.some(function(l){ return l.vendu; });
    var navb = nbp > 1 ? '<span class="pages">'
      + '<button type="button" class="mini pgf" data-dpg="-1" title="${T("Page précédente")}" aria-label="${T("Page précédente")}"' + (DPAPG <= 0 ? ' disabled' : '') + '>‹</button>'
      + '<span>${T("Page")} ' + (DPAPG + 1) + ' / ' + nbp + '</span>'
      + '<button type="button" class="mini pgf" data-dpg="1" title="${T("Page suivante")}" aria-label="${T("Page suivante")}"' + (DPAPG >= nbp - 1 ? ' disabled' : '') + '>›</button></span>' : '';
    return '<div class="voile" id="dpa-voile"><div class="boite large" role="dialog" aria-modal="true" aria-labelledby="dpa-titre">'
      + '<h3 id="dpa-titre" style="display:flex;align-items:center;gap:.6rem">${T("Tableau de DPA")} — ' + esc(v.nom) + navb + '</h3>'
      + '<div class="kv" style="margin-bottom:.5rem"><span>' + esc(nomClasse(d.classe)) + '</span>'
      + '<span>${T("Coût en capital")} <b>' + argent(d.cout) + '</b></span>'
      + (d.plafond ? '<span>${T("Plafond")} <b>' + esc(plafondTexte(d.plafond)) + '</b></span>' : '')
      + '<span>${T("Mise en service")} <b>' + esc(szJour(d.miseEnService)) + '</b></span></div>'
      + '<table><thead><tr><th>${T("Année")}</th><th class="n">${T("FNACC début")}</th><th class="n">${T("Ajout")}</th>'
      + '<th class="n">${T("DPA max.")}</th><th class="n">${T("DPA demandée")}</th><th>${T("Règle")}</th>'
      + '<th class="n">${T("Part")}</th><th class="n">${T("Déductible")}</th>'
      + (vente ? '<th class="n">${T("Récupération / perte")}</th>' : '')
      + '<th class="n">${T("FNACC fin")}</th></tr></thead><tbody>'
      + vue.map(function(l){
          return '<tr class="ligne' + (l.annee === ANNEE ? ' sel' : '') + '"><td>' + l.annee + '</td>'
            + '<td class="n">' + argent(l.fnaccDebut) + '</td>'
            + '<td class="n">' + (l.ajout ? argent(l.ajout) : '—') + '</td>'
            + '<td class="n">' + argent(l.dpaMax) + '</td>'
            + '<td class="n">' + argent(l.dpaDemandee) + (l.reduite ? ' <span class="pill g">${T("réduite")}</span>' : '') + '</td>'
            + '<td>' + esc(regle(l.regle)) + '</td>'
            + '<td class="n">' + (l.partEtablie ? pct(l.part) : '<span class="attn">${T("non établie")}</span>') + '</td>'
            + '<td class="n">' + argent(l.deductible) + '</td>'
            + (vente ? '<td class="n">' + (l.recuperation ? '<span class="attn">+' + argent(l.recuperation) + '</span>'
                : (l.perteFinale ? '−' + argent(l.perteFinale) : '—')) + '</td>' : '')
            + '<td class="n">' + argent(l.fnaccFin) + '</td></tr>';
        }).join('')
      + '</tbody></table>'
      + '<div class="aide" style="margin-top:.5rem">${T("La FNACC baisse de la DPA entière ; seule la part d’affaires se déduit. Une part non établie vaut 100 % en attendant l’odomètre.")}</div>'
      + '<div class="boutons"><button type="button" id="dpa-fermer">${T("Fermer")}</button></div>'
      + '</div></div>';
  }
  function etatVehicule(v){
    if (v.retireLe && v.retireLe.slice(0, 4) <= String(ANNEE)) {
      return '<span class="pill g">${T("Retiré le")} ' + esc(szJour(v.retireLe)) + '</span>';
    }
    if (!v.enService) return '<span class="pill g">${T("Pas en service en")} ' + ANNEE + '</span>';
    return '<span class="pill ok">${T("En service")}</span>'
      + (v.retireLe ? ' <span class="pill g">${T("retrait prévu le")} ' + esc(szJour(v.retireLe)) + '</span>' : '');
  }
  function champOdo(v, champ){
    var o = v.odometre || {};
    var saisi = (o.saisi || {})[champ];
    var deduit = o[champ];
    var src = (o.source || {})[champ];
    var tape = ODO[v.id] && ODO[v.id][champ] != null ? ODO[v.id][champ] : null;
    var val = tape != null ? tape : (saisi != null ? champNombre(saisi) : '');
    var ph = (saisi == null && deduit != null) ? champNombre(deduit) : '';
    var lbl = champ === 'debut' ? '${T("Début")}' : '${T("Fin")}';
    var id = 'o-' + champ + '-' + v.id;
    /* ⚠ LA CLOTURE AUTOMATIQUE (2026-10-02) : le site releve lui-meme le dernier
       odometre connu au 31 decembre, 23 h 59, et le pose en fin d annee (et en
       debut de la suivante). La valeur se montre comme une vraie, avec une
       etiquette ; la taper la remplace (le site efface alors la marque). */
    var auto = (src === 'auto') || !!(o.auto && o.auto[champ]) || !!(o.saisi && o.saisi[champ + 'Auto']);
    if (auto && val === '' && deduit != null) val = champNombre(deduit);
    var aideAuto = '${T("Relevé automatique au 31 décembre, 23 h 59 (dernier odomètre connu) — corrigez s’il diffère du compteur.")}';
    var note = auto ? '' : ((saisi == null && deduit != null) ? source(src)
      : (saisi != null ? '' : (champ === 'debut' ? '${T("à saisir : le compteur au 1er janvier")}' : '${T("à saisir : le compteur au 31 décembre")}')));
    return '<div class="of"><label for="' + esc(id) + '">' + lbl + '</label>'
      + '<input type="text" inputmode="decimal" class="n" id="' + esc(id) + '" data-odo="' + esc(v.id) + '" data-champ="' + champ + '"'
      + ' data-orig="' + esc(val) + '" value="' + esc(val) + '" placeholder="' + esc(ph) + '"' + (auto ? ' title="' + aideAuto + '"' : '') + (PM ? '' : ' disabled') + '>'
      + (auto ? '<div class="src"><span class="pill g" title="' + aideAuto + '">${T("auto · 31 déc.")}</span></div>' : '')
      + (note ? '<div class="src">' + esc(note) + '</div>' : '') + '</div>';
  }
  function carteVehicule(v){
    var o = v.odometre || {};
    var b = ligneBilan(v.id);
    var meta = [v.marque, v.modele, v.annee].filter(Boolean).join(' ');
    var h = '<div class="carte vcarte' + (PM ? ' mod' : '') + '" data-veh="' + esc(v.id) + '"'
      + (PM ? ' title="${T("Double-cliquez pour modifier la fiche")}"' : '') + '>'
      /* (2026-11-21, sa capture : « améliore l’affichage des véhicules, ça doit faire professionnel ») Une fiche : icône,
         nom et état, puis UNE ligne d’identité ; odomètre en deux champs côte à côte et trois chiffres-clés ; DPA en
         lignes libellé / montant alignées ; les gestes au pied. */
      + '<div class="vt"><span class="vic" aria-hidden="true">${ICO.vehicule}</span><div class="vn"><strong>' + esc(v.nom) + '</strong>'
      + '<span class="meta">' + esc(meta || '${T("Marque et modèle non précisés")}') + (v.plaque ? ' · ${T("plaque")} ' + esc(v.plaque) : '') + '</span>'
      + ((v.acquisLe || v.retireLe) ? '<span class="meta">'
          + (v.acquisLe ? '${T("Acquis le")} ' + esc(szJour(v.acquisLe)) + (v.odometreAcquis != null ? ' · ' + km(v.odometreAcquis) : '') : '')
          + (v.retireLe ? (v.acquisLe ? ' — ' : '') + '${T("Retiré le")} ' + esc(szJour(v.retireLe)) + (v.odometreRetrait != null ? ' · ' + km(v.odometreRetrait) : '') : '')
          + '</span>' : '')
      + '</div>' + etatVehicule(v) + '</div>';
    if (v.enService) {
      var manque = (o.manque || []);
      h += '<div class="odo"><div class="ot"><span>${T("Odomètre")} ' + ANNEE + '</span>'
        + (PM ? '<button type="button" class="mini" data-odo-enr="' + esc(v.id) + '">${T("Enregistrer l’odomètre")}</button>' : '') + '</div><div class="og">'
        + champOdo(v, 'debut') + champOdo(v, 'fin') + '</div>'
        + '<div class="vstats"><div><span>${T("Km de l’année")}</span><b>' + (o.km != null ? km(o.km) : '—') + '</b></div>'
        + '<div><span>${T("Km d’affaires")}</span><b>' + (b ? km(b.kmAffaires) : '—') + '</b></div>'
        + '<div><span>${T("Part d’affaires")}</span><b>' + (b && b.part != null ? pct(b.part) : '—') + '</b></div></div>'
        + (manque.indexOf('incoherent') >= 0 ? '<div class="sous2 mauvais">${T("La fin est inférieure au début : corrigez l’un des deux.")}</div>' : '')
        + '</div>';
    } else {
      h += '<div class="odo"><div class="aide">${T("Ce véhicule n’était pas en service en")} ' + ANNEE + '${T(" : aucun odomètre à relever cette année-là.")}</div></div>';
    }
    if (v.dpa && (v.enService || ligneDpa(v))) h += blocDpa(v);
    if (v.notes) h += '<div class="sous2" title="' + esc(v.notes) + '" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(v.notes) + '</div>';
    var aTab = !!(v.dpa && v.dpa.applicable && (v.dpa.lignes || []).length);
    if (PM || PS || aTab) {
      h += '<div class="vact">'
        + (aTab ? '<button type="button" class="mini" data-dpa-tab="' + esc(v.id) + '">${T("Tableau DPA")}</button>' : '')
        + (PM ? '<button type="button" class="mini" data-veh-mod="' + esc(v.id) + '">${T("Modifier")}</button>' : '')
        + (PS ? '<button type="button" class="mini danger" data-sup-veh="' + esc(v.id) + '">${T("Supprimer")}</button>' : '')
        + '</div>';
    }
    return h + '</div>';
  }
  function vueVehicules(){
    var L = (D.vehicules || []);
    if (!L.length) return appelPremierVehicule() + boiteVehicule();
    var t = tranche(L, 'veh');
    return '<div class="aide" style="display:flex;gap:.8rem;align-items:center">'
      + '<span>${T("L’année se ferme d’elle-même le 31 décembre à 23 h 59 quand des déplacements avec odomètre ont été inscrits : le dernier relevé devient la fin de l’année et le début de la suivante (étiquette « auto »). Sinon, relevez le compteur au 31 décembre et saisissez-le en « Fin ». Une valeur en gris est déduite ; tapez par-dessus pour la remplacer.")}</span>'
      + nav('veh', t.nbp) + '</div>'
      + '<div class="vgrille">' + t.vue.map(carteVehicule).join('') + '</div>'
      + boiteVehicule();
  }
  /* ══ LES MARQUES ET MODELES (2026-10-02) ══════════════════════════════════
     Sa demande : « des listes deroulantes, la marque puis les modeles associes,
     et un bouton pour mettre la liste a jour chaque annee ». La liste vient du
     site (vehicules:donnees, catalogue) : une liste de BASE integree, et les
     annees mises a jour depuis la NHTSA. ⚠ Meme regle que catalogueAnnee du
     site : l annee du modele si elle est a jour, sinon la plus proche, sinon la
     base — et les marques de la base restent toujours (une marque sans reponse
     ce jour-la ne disparait pas). ⚠ Ce qui s enregistre reste du TEXTE
     (marque, modele) : « Autre… » laisse saisir ce que la liste ignore. */
  var AUTRE = '__autre';
  function catalogueAnnee(anneeModele){
    var c = (D && D.catalogue) || {};
    var base = c.base || {}, annees = c.annees || {};
    var ans = Object.keys(annees).filter(function(y){ return y.length === 4 && parseInt(y, 10) > 1900; });
    var voulu = parseInt(anneeModele, 10) || 0, an = '';
    if (voulu && annees[String(voulu)]) an = String(voulu);
    else if (ans.length) an = ans.sort(function(a, b){ return Math.abs(a - (voulu || 9999)) - Math.abs(b - (voulu || 9999)); })[0];
    var fusion = {};
    Object.keys(base).forEach(function(m){ fusion[m] = base[m]; });
    if (!an) return { annee: '', source: 'base', marques: fusion, maj: c.maj || '' };
    Object.keys(annees[an] || {}).forEach(function(m){ fusion[m] = annees[an][m]; });
    return { annee: an, source: an === String(voulu) ? 'nhtsa' : 'nhtsa-proche', marques: fusion, maj: c.maj || '' };
  }
  function trie(L){ return L.slice().sort(function(a, b){ return String(a).localeCompare(String(b), '${LIEU()}', { sensitivity: 'base' }); }); }
  /* La marque connue de la liste qui correspond au texte (sans tenir compte de la casse). */
  function marqueDe(cat, txt){
    var t = String(txt || '').trim().toLowerCase(); if (!t) return '';
    var k = Object.keys(cat.marques); for (var i = 0; i < k.length; i++) if (k[i].toLowerCase() === t) return k[i];
    return '';
  }
  function modeleDe(cat, marque, txt){
    var t = String(txt || '').trim().toLowerCase(); if (!t || !marque) return '';
    var L = cat.marques[marque] || []; for (var i = 0; i < L.length; i++) if (String(L[i]).toLowerCase() === t) return L[i];
    return '';
  }
  /* A l ouverture d une fiche : une marque ou un modele hors liste ouvre sur
     « Autre… », le texte rempli. */
  function poserAutres(f){
    var cat = catalogueAnnee(f.annee);
    var m = marqueDe(cat, f.marque);
    f.marqueAutre = !!(String(f.marque || '').trim() && !m);
    if (m) f.marque = m;
    var mo = f.marqueAutre ? '' : modeleDe(cat, m, f.modele);
    f.modeleAutre = !!(String(f.modele || '').trim() && !mo);
    if (mo) f.modele = mo;
    return f;
  }
  function nomSuggere(f){
    if (String(f.nom || '').trim()) return '';
    var base = String(f.modele || '').trim() || String(f.marque || '').trim();
    return base ? (base + (String(f.annee || '').length === 4 ? ' ' + f.annee : '')).slice(0, 60) : '';
  }
  function champsMarqueModele(f){
    var cat = catalogueAnnee(f.annee);
    var marques = trie(Object.keys(cat.marques));
    var mAutre = !!f.marqueAutre, moAutre = mAutre || !!f.modeleAutre;
    var modeles = (!mAutre && f.marque && cat.marques[f.marque]) ? trie(cat.marques[f.marque]) : [];
    var h = '<div class="champ"><label for="v-marque-l">${T("Marque")}</label>'
      + '<select id="v-marque-l" aria-label="${T("Marque")}">'
      + '<option value=""' + (!f.marque && !mAutre ? ' selected' : '') + '>${T("— choisir —")}</option>'
      + marques.map(function(m){ return '<option value="' + esc(m) + '"' + (!mAutre && f.marque === m ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('')
      + '<option value="' + AUTRE + '"' + (mAutre ? ' selected' : '') + '>${T("Autre…")}</option></select>'
      + (mAutre ? '<input type="text" id="v-marque" class="autre" aria-label="${T("Marque (autre)")}" maxlength="40" value="' + esc(f.marque) + '" placeholder="${T("La marque, en toutes lettres")}">' : '')
      + '</div>';
    h += '<div class="champ"><label for="v-modele-l">${T("Modèle")}</label>';
    if (mAutre) {
      h += '<input type="text" id="v-modele" aria-label="${T("Modèle")}" maxlength="40" value="' + esc(f.modele) + '" placeholder="${T("Le modèle, en toutes lettres")}">';
    } else {
      h += '<select id="v-modele-l" aria-label="${T("Modèle")}"' + (f.marque ? '' : ' disabled') + '>'
        + '<option value=""' + (!f.modele && !moAutre ? ' selected' : '') + '>' + (f.marque ? '${T("— choisir —")}' : '${T("— d’abord la marque —")}') + '</option>'
        + modeles.map(function(m){ return '<option value="' + esc(m) + '"' + (!moAutre && f.modele === m ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('')
        + (f.marque ? '<option value="' + AUTRE + '"' + (moAutre ? ' selected' : '') + '>${T("Autre…")}</option>' : '')
        + '</select>'
        + (moAutre ? '<input type="text" id="v-modele" class="autre" aria-label="${T("Modèle (autre)")}" maxlength="40" value="' + esc(f.modele) + '" placeholder="${T("Le modèle, en toutes lettres")}">' : '');
    }
    h += '</div>';
    /* La source de la liste, sa date, et le bouton qui la met a jour. */
    var anMaj = (String(f.annee || '').length === 4 && parseInt(f.annee, 10) > 1900) ? parseInt(f.annee, 10) : new Date().getFullYear();
    var src = cat.source === 'nhtsa' ? '${T("NHTSA, modèles")} ' + cat.annee
      : (cat.source === 'nhtsa-proche' ? '${T("NHTSA, année la plus proche :")} ' + cat.annee : '${T("Liste de base")}');
    h += '<div class="catligne large"><span class="gris">' + esc(src)
      + (cat.maj && cat.source !== 'base' ? ' · ${T("mise à jour le")} ' + esc(szJour(cat.maj)) : '') + '</span>'
      + '<button type="button" class="mini" id="v-cat"' + ((PA || PM) && !CATMAJ ? '' : ' disabled')
      + ' title="${T("Demande à la NHTSA les marques et modèles de cette année de modèle. Les nouveaux modèles de l’année apparaissent dans la liste.")}">'
      + (CATMAJ ? '${T("Mise à jour en cours… (jusqu’à 30 s)")}' : '${T("↻ Mettre à jour la liste")} (' + anMaj + ')') + '</button>'
      + (CATMSG ? '<span class="' + (CATMSG.genre === 'err' ? 'mauvais' : (CATMSG.genre === 'att' ? 'attn' : 'bon')) + '" aria-live="polite">' + esc(CATMSG.texte) + '</span>' : '')
      + '</div>';
    return h;
  }
  /* Le bouton « Mettre a jour la liste » : 10 a 30 secondes (37 demandes a
     la NHTSA). La boite reste ouverte, sa saisie gardee ; on recharge ensuite
     le registre (qui porte le catalogue) et on redessine. */
  function majCatalogue(){
    if (CATMAJ || !VFORM) return;
    ramasser();
    var an = (String(VFORM.annee || '').length === 4 && parseInt(VFORM.annee, 10) > 1900) ? parseInt(VFORM.annee, 10) : new Date().getFullYear();
    CATMAJ = true; CATMSG = null; dessiner();
    szDire('${T("Mise à jour de la liste des modèles…")}');
    appeler('vehicules:catalogue', [an]).then(function(r){
      CATMAJ = false;
      if (!r || !r.ok) { CATMSG = { texte: expliquer(r, 'catalogue'), genre: 'err' }; szDire(CATMSG.texte, 'err'); dessiner(); return; }
      var ec = (r.echecs || []);
      var t = (Number(r.modeles) || 0) + ' ${T("modèles de")} ' + (Number(r.marques) || 0) + ' ${T("marques pour")} ' + (r.annee || an) + '.'
        + (ec.length ? ' ' + ec.length + ' ' + szPl(ec.length, '${T("marque sans réponse :")}', '${T("marques sans réponse :")}') + ' ' + ec.join(', ') + '.' : '');
      CATMSG = { texte: t, genre: ec.length ? 'att' : 'bon' };
      szDire(t, CATMSG.genre);
      charger().then(function(){ if (VFORM) { poserAutres(VFORM); dessiner(); } });
    });
  }
  function boiteVehicule(){
    if (!VFORM) return '';
    var f = VFORM, modif = !!f.id;
    function ch(id, lbl, ctrl, large){
      return '<div class="champ' + (large ? ' large' : '') + '"><label for="' + id + '">' + lbl + '</label>' + ctrl + '</div>';
    }
    var loc = f.modeAcquisition === 'location';
    var auto = '${T("Automatique")}' + (f.classeDeduite ? ' (' + esc(nomClasse(f.classeDeduite)) + ')' : '');
    var pc = f.plafondConnu;
    /* ⚠ DEUX COLONNES : la fiche a gauche, la DPA a droite. Empilees, les deux
       depassaient la hauteur de l ecran (sa regle : aucune barre de defilement). */
    var dpa = '<div class="ot2">${T("Amortissement (DPA)")}</div><div class="form2">'
      + ch('v-mode', '${T("Mode d’acquisition")}', '<select id="v-mode" aria-label="${T("Mode d’acquisition")}">'
          + '<option value="achat"' + (loc ? '' : ' selected') + '>${T("Achat")}</option>'
          + '<option value="location"' + (loc ? ' selected' : '') + '>${T("Location (crédit-bail)")}</option></select>', true);
    if (loc) {
      dpa += '<div class="aide large">${T("Un véhicule loué n’a pas de DPA : les loyers se déclarent comme frais de véhicule, dans les Dépenses, avec le type « Location (crédit-bail) ». Ils suivent la part d’affaires comme les autres frais.")}</div>'
        + ch('v-pds', '${T("Prix de détail suggéré (location)")}', '<input type="text" inputmode="decimal" class="n" id="v-pds" aria-label="${T("Prix de détail suggéré (location)")}" value="' + esc(f.prixDetailSuggere) + '"'
          + ' title="${T("Le prix de détail suggéré par le fabricant, avant taxes.")}">')
        + '<div class="aide">${T("Sert au plafond de location (tableau C) d’une voiture de tourisme.")}</div>'
        + '<div class="champ large coches"><label class="ar" for="v-tour"><input type="checkbox" id="v-tour"' + (f.tourisme ? ' checked' : '') + '> ${T("Voiture de tourisme")}</label></div>';
    } else {
      dpa += ch('v-prix', '${T("Prix avant taxes")}', '<input type="text" inputmode="decimal" class="n" id="v-prix" aria-label="${T("Prix avant taxes")}" value="' + esc(f.prixAvantTaxes) + '">')
        + ch('v-taxes', '${T("Taxes non récupérées")}', '<input type="text" inputmode="decimal" class="n" id="v-taxes" aria-label="${T("Taxes non récupérées")}" value="' + esc(f.taxesNonRecuperees) + '"'
          + ' title="${T("La TPS et la TVQ payées à l’achat qui n’ont PAS été demandées en CTI / RTI. Elles s’ajoutent au coût en capital.")}">')
        + ch('v-mes', '${T("Mise en service")}', '<input type="date" id="v-mes" aria-label="${T("Mise en service")}" value="' + esc(f.miseEnService) + '"'
          + ' title="${T("Vide : la date d’acquisition. Elle décide de la règle de première année.")}">')
        + ch('v-classe', '${T("Catégorie")}', '<select id="v-classe" aria-label="${T("Catégorie")}">'
          + '<option value=""' + (f.classeDpa ? '' : ' selected') + '>' + auto + '</option>'
          + ['10', '10.1', '54'].map(function(c){ return '<option value="' + c + '"' + (f.classeDpa === c ? ' selected' : '') + '>' + esc(nomClasse(c)) + '</option>'; }).join('')
          + '</select>')
        + '<div class="champ large coches">'
        + '<label class="ar" for="v-tour"><input type="checkbox" id="v-tour"' + (f.tourisme ? ' checked' : '') + '> ${T("Voiture de tourisme")}</label>'
        + '<label class="ar" for="v-zero"><input type="checkbox" id="v-zero"' + (f.zeroEmission ? ' checked' : '') + '> ${T("Zéro émission (catégorie 54)")}</label></div>'
        + ch('v-plafond', '${T("Plafond (facultatif)")}', '<input type="text" inputmode="decimal" class="n" id="v-plafond" aria-label="${T("Plafond (facultatif)")}" value="' + esc(f.plafondDpa) + '"'
          + ' placeholder="' + esc(pc && pc.montant != null ? champNombre(pc.montant) : '') + '"'
          + ' title="${T("Le plafond de coût des catégories 10.1 et 54 pour l’année de mise en service. À saisir quand il est marqué « à confirmer ».")}">')
        + (f.retireLe ? ch('v-pv', '${T("Prix de vente")}', '<input type="text" inputmode="decimal" class="n" id="v-pv" aria-label="${T("Prix de vente")}" value="' + esc(f.prixDisposition) + '">') : '')
        + '<div class="aide large">' + (pc && pc.aConfirmer ? '<strong>${T("Plafond à confirmer.")}</strong> ' : '')
        + '${T("Voiture de tourisme au-dessus du plafond : catégorie 10.1, coût ramené au plafond. Camionnette ou véhicule de travail : catégorie 10.")}</div>';
    }
    dpa += '</div>';
    return '<div class="voile" id="v-voile"><div class="boite large" role="dialog" aria-modal="true" aria-labelledby="v-titre">'
      + '<h3 id="v-titre">' + (modif ? '${T("Modifier le véhicule")}' : '${T("Inscrire un véhicule")}') + '</h3>'
      + '<div class="deuxcol"><div>'
      + '<div class="form2">'
      + ch('v-nom', '${T("Nom (obligatoire)")}', '<input type="text" id="v-nom" aria-label="${T("Nom (obligatoire)")}" maxlength="60" value="' + esc(f.nom) + '" placeholder="' + esc(nomSuggere(f) || '${T("Ex. : Civic grise")}') + '"'
          + (nomSuggere(f) ? ' title="${T("Laissé vide, le nom proposé en gris sera retenu.")}"' : '') + '>', true)
      + ch('v-annee', '${T("Année du modèle")}', '<input type="text" inputmode="numeric" maxlength="4" id="v-annee" aria-label="${T("Année du modèle")}" value="' + esc(f.annee) + '" placeholder="2021">')
      + ch('v-plaque', '${T("Plaque")}', '<input type="text" id="v-plaque" aria-label="${T("Plaque")}" maxlength="12" value="' + esc(f.plaque) + '">')
      + champsMarqueModele(f)
      + ch('v-acq', '${T("Acquis le")}', '<input type="date" id="v-acq" aria-label="${T("Acquis le")}" value="' + esc(f.acquisLe) + '">')
      + ch('v-oacq', '${T("Odomètre à l’acquisition")}', '<input type="text" inputmode="decimal" class="n" id="v-oacq" aria-label="${T("Odomètre à l’acquisition")}" value="' + esc(f.odometreAcquis) + '">')
      + ch('v-ret', '${T("Retiré le (vendu, remplacé)")}', '<input type="date" id="v-ret" aria-label="${T("Retiré le (vendu, remplacé)")}" value="' + esc(f.retireLe) + '">')
      + ch('v-oret', '${T("Odomètre au retrait")}', '<input type="text" inputmode="decimal" class="n" id="v-oret" aria-label="${T("Odomètre au retrait")}" value="' + esc(f.odometreRetrait) + '">')
      + ch('v-notes', '${T("Notes")}', '<textarea id="v-notes" aria-label="${T("Notes")}" rows="2" maxlength="400">' + esc(f.notes) + '</textarea>', true)
      + '</div>'
      + '<div class="aide" style="margin-top:.5rem">${T("L’odomètre à l’acquisition sert de début d’année l’année où le véhicule entre au registre. Le retrait ne supprime rien : le véhicule reste au registre avec ses kilomètres et ses dépenses, qui justifient les déductions passées.")}</div>'
      + '</div><div>' + dpa + '</div></div>'
      + '<div class="boutons"><button type="button" id="v-annuler">${T("Annuler")}</button>'
      + '<button type="button" class="prim" id="v-ok">' + (modif ? '${T("Enregistrer")}' : '${T("+ Inscrire le véhicule")}') + '</button></div>'
      + '</div></div>';
  }

  /* ══ ONGLET CHANGEMENTS ════════════════════════════════════════════════ */
  function nouveauChangement(){
    return { date: dateDefaut(), ancienId: '', odoAncien: '', nouveauId: '', odoNouveau: '', motif: '' };
  }
  function vueChangements(){
    var L = (D.changements || []);
    var t = tranche(L, 'chg');
    /* (2026-11-21, sa capture : « même chose ici, ça doit être inversé ») Le formulaire à gauche, l’historique à droite. */
    var h = '<div class="duo inv"><div>' + formChangement() + '</div><div><div class="carte"><h2>${T("Historique des changements")}' + nav('chg', t.nbp) + '</h2>';
    if (!L.length) {
      h += '<div class="vide"><strong>${T("Aucun changement inscrit")}</strong>'
        + '${T("Un changement de véhicule (vente, fin de location, remplacement) se note ici, avec l’odomètre des deux véhicules ce jour-là.")}</div>';
    } else {
      h += '<table><thead><tr><th>${T("Date")}</th><th>${T("Véhicule sortant")}</th><th></th><th>${T("Véhicule entrant")}</th><th>${T("Motif")}</th></tr></thead><tbody>'
        + t.vue.map(function(c){
            return '<tr class="ligne"><td class="nowrap">' + esc(szJour(c.date)) + '</td>'
              + '<td>' + (c.ancienId ? esc(nomVeh(c.ancienId)) + '<div class="sous2">' + km(c.odoAncien) + '</div>' : '<span class="gris">${T("aucun")}</span>') + '</td>'
              + '<td class="gris">→</td>'
              + '<td>' + (c.nouveauId ? esc(nomVeh(c.nouveauId)) + '<div class="sous2">' + km(c.odoNouveau) + '</div>' : '<span class="gris">${T("aucun")}</span>') + '</td>'
              + '<td>' + (c.motif ? esc(c.motif) : '<span class="gris">—</span>') + '</td></tr>';
          }).join('')
        + '</tbody></table>';
    }
    h += '</div></div></div>';
    return h;
  }
  function formChangement(){
    if (!PA) return '<div class="carte"><h2>${T("Enregistrer un changement")}</h2><div class="aide">${T("Votre rôle permet de consulter l’historique, pas d’y inscrire un changement.")}</div></div>';
    var c = CHG || (CHG = nouveauChangement());
    var L = (D.vehicules || []);
    if (!L.length) {
      return '<div class="carte"><h2>${T("Enregistrer un changement")}</h2><div class="aide">'
        + '${T("Un changement relie deux véhicules du registre : inscrivez d’abord le véhicule entrant (et le sortant, s’il roulait déjà pour l’entreprise).")}</div>'
        + '<div class="boutons"><button type="button" class="prim" data-act="veh-nouveau">${T("+ Inscrire un véhicule")}</button></div></div>';
    }
    var sortants = L.filter(function(v){ return !v.retireLe || v.id === c.ancienId; });
    return '<div class="carte" id="f-chg"><h2>${T("Enregistrer un changement")}</h2><div class="form2">'
      + '<div class="champ large"><label for="c-date">${T("Date du changement")}</label><input type="date" id="c-date" value="' + esc(c.date) + '"></div>'
      + '<div class="champ"><label for="c-anc">${T("Véhicule sortant")}</label><select id="c-anc">'
      + '<option value="">${T("Aucun (premier véhicule)")}</option>'
      + sortants.map(function(v){ return '<option value="' + esc(v.id) + '"' + (c.ancienId === v.id ? ' selected' : '') + '>' + esc(libVeh(v)) + '</option>'; }).join('')
      + '</select></div>'
      + '<div class="champ"><label for="c-oanc">${T("Son odomètre ce jour-là")}</label><input type="text" inputmode="decimal" class="n" id="c-oanc" value="' + esc(c.odoAncien) + '"></div>'
      + '<div class="champ"><label for="c-nou">${T("Véhicule entrant")}</label><select id="c-nou">'
      + '<option value="">${T("— aucun (non remplacé) —")}</option>'
      + L.filter(function(v){ return !v.retireLe || v.id === c.nouveauId; }).map(function(v){ return '<option value="' + esc(v.id) + '"' + (c.nouveauId === v.id ? ' selected' : '') + '>' + esc(libVeh(v)) + '</option>'; }).join('')
      + '</select></div>'
      + '<div class="champ"><label for="c-onou">${T("Son odomètre ce jour-là")} </label><input type="text" inputmode="decimal" class="n" id="c-onou" value="' + esc(c.odoNouveau) + '"></div>'
      + '<div class="champ large"><label for="c-motif">${T("Motif (facultatif)")}</label><input type="text" id="c-motif" maxlength="200" value="' + esc(c.motif) + '" placeholder="${T("Vente, fin de location, accident…")}"></div>'
      + '</div><div class="boutons">'
      + '<button type="button" class="gauche mini" data-act="veh-nouveau">${T("+ Inscrire le nouveau véhicule")}</button>'
      + '<button type="button" class="prim" id="c-ok">${T("Enregistrer le changement")}</button></div>'
      + '<div class="aide" style="margin-top:.5rem">${T("Le véhicule entrant doit être inscrit d’abord. À l’enregistrement, le sortant reçoit cette date comme date de retrait, avec son odomètre ; l’entrant la reçoit comme date d’acquisition, avec le sien. C’est ce qui borne les kilomètres de chacun pour l’année du changement.")}</div>'
      + '</div>';
  }

  /* ══ ONGLET DEPENSES ═══════════════════════════════════════════════════ */
  /* Une depense d interets ou de location d une voiture de tourisme dont le
     plafond (tableau B ou C) a mordu : sa part affichee le comprend deja. */
  function plafonne(e){
    if (e.type !== 'interets' && e.type !== 'location') return false;
    var v = vehicule(e.vehiculeId), t = v && v.tableaux;
    var x = t ? (e.type === 'interets' ? t.b : t.c) : null;
    return !!(x && x.rapport < 1);
  }
  function vueDepenses(){
    var L = (D.depenses || []);
    var h = '<div class="aide">${T("Les dépenses de véhicule se saisissent dans la fenêtre Dépenses, catégorie « Frais de véhicule à moteur » (ligne 9281) : on y choisit le véhicule et le type de frais. Ce registre en établit la part d’affaires ; la comptabilité, elle, garde la dépense entière.")}</div>';
    if (!L.length) {
      return h + '<div class="carte appel"><strong>${T("Aucune dépense de véhicule en")} ' + ANNEE + '</strong>'
        + '<div class="aide">${T("Essence, entretien, assurance, immatriculation, intérêts du prêt, stationnement d’affaires… Chaque reçu saisi dans les Dépenses avec la catégorie « Frais de véhicule à moteur » paraîtra ici.")}</div>'
        + '<button type="button" class="prim" data-act="ouvrir-depenses">${T("Ouvrir les Dépenses")}</button></div>';
    }
    var nonEtablies = L.filter(function(e){ return !e.partEtablie; }).length;
    var nonRatt = L.filter(function(e){ return !e.vehiculeId; }).length;
    /* Les deux avertissements : des PASTILLES, le texte complet s ouvre au clic (refonte 2026-10-16). */
    var pas = '';
    if (nonEtablies) {
      pas += avis('<b>' + nonEtablies + '</b> ' + szPl(nonEtablies, '${T("dépense sans part établie")}', '${T("dépenses sans part établie")}'),
        '${T("Faute d’odomètre complet pour l’année, elles se déclarent en entier. Complétez l’odomètre (onglet Véhicules) : la part s’appliquera d’elle-même.")}');
    }
    if (nonRatt) {
      pas += avis('<b>' + nonRatt + '</b> ' + szPl(nonRatt, '${T("dépense non rattachée")}', '${T("dépenses non rattachées")}'),
        '${T("Sans véhicule, elles prennent la part globale de l’année. Rattachez-les dans les Dépenses (fiche, Modifier) pour une part exacte.")}');
    }
    if (pas) h += '<div class="vh-avis">' + pas + '</div>';
    var tot = { m: 0, d: 0, tps: 0, tvq: 0 };
    L.forEach(function(e){ tot.m += Number(e.montant) || 0; tot.d += Number(e.deductible) || 0; tot.tps += Number(e.tps) || 0; tot.tvq += Number(e.tvq) || 0; });
    var t = tranche(L, 'dep');
    h += '<div class="carte"><h2>${T("Dépenses de véhicule")} ' + ANNEE + ' <span class="gris">— ' + L.length + ' ' + szPl(L.length, '${T("dépense")}', '${T("dépenses")}') + '</span>' + nav('dep', t.nbp) + '</h2>'
      + '<table><thead><tr><th>${T("Date")}</th><th>${T("Véhicule")}</th><th>${T("Type de frais")}</th><th>${T("Fournisseur / description")}</th>'
      + '<th class="n">${T("Montant (hors taxes)")}</th><th class="n">${T("Part")}</th><th class="n">${T("Déductible")}</th></tr></thead><tbody>'
      + t.vue.map(function(e){
          var type = nomType(e.type) || szTd(e.typeNom) || '';
          var part = !e.partEtablie
            ? '<span class="pill att" title="${T("Odomètre de l’année incomplet : la dépense se déclare en entier.")}">${T("non établie")}</span>'
            : (pct(e.part) + (typeEntier(e.type) ? '<div class="sous2">${T("toujours 100 %")}</div>' : '')
              + (plafonne(e) ? '<div class="sous2"><span class="pill g" title="${T("Voiture de tourisme : la part comprend le plafond des intérêts (tableau B) ou de la location (tableau C).")}">${T("plafonné")}</span></div>' : ''));
          return '<tr class="ligne"><td class="nowrap">' + esc(szJour(e.date)) + '</td>'
            + '<td>' + (e.vehiculeId ? esc(nomVeh(e.vehiculeId)) : '<span class="pill g">${T("non rattachée")}</span>') + '</td>'
            + '<td>' + (type ? esc(type) : '<span class="gris">${T("non précisé")}</span>') + '</td>'
            + '<td>' + esc(e.fournisseur || '—') + (e.description ? '<div class="sous2">' + esc(e.description) + '</div>' : '') + '</td>'
            + '<td class="n">' + argent(e.montant) + '</td>'
            + '<td class="n">' + part + '</td>'
            + '<td class="n">' + argent(e.deductible) + '</td></tr>';
        }).join('')
      + '<tr class="tot"><td colspan="4">${T("Total de l’année")}</td><td class="n">' + argent(tot.m) + '</td><td></td>'
      + '<td class="n">' + argent(Math.round(tot.d * 100) / 100) + '</td></tr>'
      + '</tbody></table></div>';
    return h;
  }

  /* ══ ONGLET BILAN FISCAL ═══════════════════════════════════════════════ */
  var MANQUE = {
    'odometre-debut':        '${T("Odomètre du début d’année manquant. Saisissez-le dans l’onglet Véhicules — ou la fin de l’année précédente, qui le reprend tout seul.")}',
    'odometre-fin':          '${T("Odomètre de fin d’année manquant. Relevez le compteur au 31 décembre (ou le jour de la vente) et saisissez-le dans l’onglet Véhicules.")}',
    'odometre-incoherent':   '${T("L’odomètre de fin est inférieur à celui du début : l’un des deux est faux. Corrigez-le dans l’onglet Véhicules.")}',
    'km-affaires-depassent': '${T("Les km d’affaires du registre dépassent les km totaux à l’odomètre : un déplacement est sans doute mal saisi (un zéro de trop ?), ou l’odomètre est faux. La part est plafonnée à 100 % en attendant.")}',
    'aucun-deplacement':     '${T("Des dépenses sont rattachées à ce véhicule, mais aucun déplacement n’est inscrit : sans registre, la part d’affaires ne se défend pas. Inscrivez les déplacements de l’année.")}',
    'depenses-non-rattachees': '${T("Des dépenses de véhicule ne sont rattachées à aucun véhicule : elles prennent la part globale de l’année (ou 100 % si elle n’est pas établie). Rattachez-les dans la fenêtre Dépenses.")}',
    'dpa-cout':              '${T("Coût d’achat manquant : la DPA ne peut pas se calculer. Saisissez le prix avant taxes et la date de mise en service sur la fiche du véhicule (onglet Véhicules, Modifier).")}',
    'location-pds':          '${T("Voiture de tourisme louée sans prix de détail suggéré : le troisième plafond du tableau C ne peut pas se calculer. Saisissez-le sur la fiche du véhicule (Mode : Location).")}',
    'dpa-plafond':           '${T("Le plafond de coût (catégorie 10.1 ou 54) de l’année de mise en service n’est pas connu avec certitude : le dernier plafond connu sert en attendant. Vérifiez-le auprès de l’ARC et saisissez-le sur la fiche du véhicule (champ « Plafond »).")}'
  };
  function nomLigne(l){ return l.id ? (l.nom || nomVeh(l.id)) : '${T("Non rattachées")}'; }
  function vueBilan(){
    var B = D.bilan || {};
    var L = B.vehicules || [];
    var T0 = B.total || {};
    if (!L.length) {
      return '<div class="carte appel"><strong>${T("Rien à déclarer pour")} ' + ANNEE + '</strong>'
        + '<div class="aide">${T("Aucun véhicule en service cette année-là et aucune dépense de véhicule. Inscrivez un véhicule pour tenir le registre : le bilan se remplira de lui-même.")}</div>'
        + (PA ? '<button type="button" class="prim" data-act="veh-nouveau">${T("+ Inscrire un véhicule")}</button>' : '') + '</div>';
    }
    var t = tranche(L, 'bil');
    var cols = t.vue;
    /* Les types de frais presents, dans l ordre du site. */
    var types = (D.types || []).filter(function(ty){
      return L.some(function(l){ return l.depenses && l.depenses.parType && l.depenses.parType[ty.cle]; }); });
    function somme(f){ return L.reduce(function(s, l){ return s + (Number(f(l)) || 0); }, 0); }
    function rang(lbl, f, ftot, cl){
      return '<tr' + (cl ? ' class="' + cl + '"' : '') + '><td>' + lbl + '</td>'
        + cols.map(function(l){ return '<td class="n">' + f(l) + '</td>'; }).join('')
        + '<td class="n">' + ftot() + '</td></tr>';
    }
    function grp(lbl){ return '<tr class="grp"><td colspan="' + (cols.length + 2) + '">' + lbl + '</td></tr>'; }
    function odo(l, c){
      if (!l.odometre) return '—';
      var v = l.odometre[c];
      if (v == null) return '<span class="attn">${T("manquant")}</span>';
      var s = source((l.odometre.source || {})[c]);
      return szNombre(v, 1) + (s && s !== '${T("saisi")}' ? '<small>' + esc(s) + '</small>' : '');
    }
    /* ══ VOITURE DE TOURISME — LES TABLEAUX B ET C (T2125 / TP-80) ══════════
       Calcules par le site (tableauxBC) : on montre le paye, l admissible et le
       plafond qui l a borne. Seule la part ADMISSIBLE, multipliee par la part
       d affaires, va a la ligne 9281. */
    var aB = L.some(function(l){ return l.tableaux && l.tableaux.b; });
    var aC = L.some(function(l){ return l.tableaux && l.tableaux.c; });
    /* ⚠ UNE VUE A PART, COMME LA DPA (2026-10-02). Posees sous le tableau
       general, ces lignes le faisaient deborder de 300 a 400 px (sa regle :
       aucune barre de defilement). Ici, elles ont la place de montrer le calcul
       entier : paye, plafond mensuel, jours, plafond(s), admissible. */
    function lignesPlafonds(){
      function de(k, f){ return function(l){ var x = l.tableaux && l.tableaux[k]; return x ? f(x, l) : '<span class="gris">—</span>'; }; }
      function tot(k, c){ return function(){ return argent(somme(function(l){ return l.tableaux && l.tableaux[k] ? l.tableaux[k][c] : 0; })); }; }
      function vide(){ return ''; }
      function mensuel(x){ return argent(x.plafondMensuel) + (x.aConfirmer ? '<small class="attn">${T("plafond à confirmer")}</small>' : ''); }
      var h = '';
      if (aB) {
        h += grp('${T("Tableau B — intérêts (voiture de tourisme)")}')
          + rang('${T("Intérêts payés")}', de('b', function(x){ return argent(x.paye); }), tot('b', 'paye'))
          + rang('${T("Plafond mensuel")}', de('b', mensuel), vide)
          + rang('${T("Jours dans l’année")}', de('b', function(x, l){ return String(l.tableaux.jours || 0); }), vide)
          + rang('${T("Plafond de l’année (mensuel × jours ÷ 30)")}', de('b', function(x){ return argent(x.plafond); }), vide)
          + rang('${T("Intérêts admissibles")}', de('b', function(x){ return argent(x.admis); }), tot('b', 'admis'), 'cle');
      }
      if (aC) {
        h += grp('${T("Tableau C — location (voiture de tourisme)")}')
          + rang('${T("Loyers payés")}', de('c', function(x){ return argent(x.paye); }), tot('c', 'paye'))
          + rang('${T("Plafond mensuel")}', de('c', mensuel), vide)
          + rang('${T("Jours de bail dans l’année")}', de('c', function(x, l){ return String(l.tableaux.jours || 0); }), vide)
          + rang('${T("Plafond (mensuel × jours ÷ 30)")}', de('c', function(x){ return argent(x.plafondB); }), vide)
          + rang('${T("Plafond selon le prix de détail suggéré")}', de('c', function(x){
              return x.plafondC != null ? argent(x.plafondC) + '<small>${T("prix")} ' + argent(x.prixDetailSuggere) + '</small>'
                : '<span class="attn">${T("prix de détail suggéré manquant")}</span>'; }), vide)
          + rang('${T("Location admissible (le moindre des trois)")}', de('c', function(x){ return argent(x.admis); }), tot('c', 'admis'), 'cle');
      }
      return h;
    }
    var kmPersoTot = (T0.kmTotal ? Math.max(0, Math.round((T0.kmTotal - (T0.kmAffaires || 0)) * 10) / 10) : null);
    var aDpa = L.some(function(l){ return l.dpa; });
    var dpaV = (BVUE === 'dpa') && aDpa;
    var plafV = (BVUE === 'plafonds') && (aB || aC);
    var genV = !dpaV && !plafV;
    function bouton(cle, lbl, on){ return '<button type="button" class="mini' + (on ? ' on' : '') + '" data-bvue="' + cle + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + lbl + '</button>'; }
    var h = '<div class="duo"><div><div class="carte"><h2>${T("Bilan")} ' + ANNEE
      + ((aDpa || aB || aC) ? '<span class="bascule" role="group" aria-label="${T("Vue du bilan")}">'
          + bouton('', '${T("Dépenses et kilométrage")}', genV)
          + (aDpa ? bouton('dpa', '${T("Amortissement (DPA)")}', dpaV) : '')
          + ((aB || aC) ? bouton('plafonds', '${T("Plafonds B / C")}', plafV) : '')
          + '</span>' : '')
      + nav('bil', t.nbp) + '</h2>'
      + '<table class="bilan"><thead><tr><th></th>'
      + cols.map(function(l){ return '<th class="n">' + esc(nomLigne(l)) + '</th>'; }).join('')
      + '<th class="n">${T("Total")}</th></tr></thead><tbody>'
      + (dpaV ? lignesDpa() : '')
      + (plafV ? lignesPlafonds() : '')
      + (!genV ? '' : grp('${T("Kilométrage")}')
      + rang('${T("Odomètre au début")}', function(l){ return odo(l, 'debut'); }, function(){ return ''; })
      + rang('${T("Odomètre à la fin")}', function(l){ return odo(l, 'fin'); }, function(){ return ''; })
      + rang('${T("Km totaux")}', function(l){ return l.kmTotal == null ? (l.id ? '<span class="attn">${T("à établir")}</span>' : '—') : km(l.kmTotal); }, function(){ return T0.kmTotal ? km(T0.kmTotal) : '—'; })
      + rang('${T("Km d’affaires (registre)")}', function(l){ return l.id ? km(l.kmAffaires) : '—'; }, function(){ return km(T0.kmAffaires || 0); })
      + rang('${T("Km personnels")}', function(l){ return l.kmPersonnels == null ? '—' : km(l.kmPersonnels); }, function(){ return kmPersoTot == null ? '—' : km(kmPersoTot); })
      + rang('${T("Part d’affaires")}', function(l){ return l.part == null ? '<span class="attn">${T("à établir")}</span>' : pct(l.part); }, function(){ return T0.part == null ? '<span class="attn">${T("à établir")}</span>' : pct(T0.part); }, 'cle')
      + grp('${T("Dépenses payées (hors taxes)")}')
      + types.map(function(ty){
          return rang(esc(szTd(ty.nom)) + (ty.entiere ? ' <span class="pill g">' + pct(1) + '</span>' : ''),
            function(l){ var v = l.depenses && l.depenses.parType ? l.depenses.parType[ty.cle] : 0; return v ? argent(v) : '<span class="gris">—</span>'; },
            function(){ return argent(somme(function(l){ return l.depenses && l.depenses.parType ? l.depenses.parType[ty.cle] : 0; })); });
        }).join('')
      + rang('${T("Total des dépenses")}', function(l){ return argent(l.depenses ? l.depenses.total : 0); }, function(){ return argent(T0.depenses || 0); }, 'cle')
      + grp('${T("À déclarer")}')
      + rang('${T("Déductible — T2125 ligne 9281 / TP-80")}', function(l){ return argent(l.deductible); }, function(){ return argent(T0.deductible || 0); }, 'cle')
      + rang('${T("TPS payée")}', function(l){ return argent(l.tps); }, function(){ return argent(somme(function(l){ return l.tps; })); })
      + rang('${T("CTI admissibles — ligne 106")}', function(l){ return argent(l.tpsAdmissible); }, function(){ return argent(T0.tpsAdmissible || 0); }, 'cle')
      + rang('${T("TVQ payée")}', function(l){ return argent(l.tvq); }, function(){ return argent(somme(function(l){ return l.tvq; })); })
      + rang('${T("RTI admissibles — ligne 206")}', function(l){ return argent(l.tvqAdmissible); }, function(){ return argent(T0.tvqAdmissible || 0); }, 'cle')
      + (L.some(function(l){ return l.dpa && l.dpa.applicable; }) ? rang('${T("DPA déductible — ligne 9936")}', function(l){ var g = l.dpa && l.dpa.ligne; return g ? argent(g.deductible) : '—'; }, function(){ return argent(T0.dpaDeductible || 0); }, 'cle') : ''))
      + '</tbody></table></div></div><div>';
    /* ══ LA VUE DPA : une colonne par vehicule, la ligne de l annee. */
    function lignesDpa(){
      function g(l){ return l.dpa && l.dpa.applicable ? l.dpa.ligne : null; }
      function m(f){ return function(l){ var x = g(l); return x ? argent(f(x)) : '—'; }; }
      function tot(f){ return function(){ return argent(somme(function(l){ var x = g(l); return x ? f(x) : 0; })); }; }
      var rec = Number(T0.recuperation) || 0, pf = Number(T0.perteFinale) || 0;
      return grp('${T("Amortissement (DPA)")}')
        + rang('${T("Catégorie")}', function(l){
            if (!l.dpa) return '—';
            if (!l.dpa.applicable) return l.dpa.raison === 'location' ? '<span class="gris">${T("location — sans DPA")}</span>' : '<span class="attn">${T("coût manquant")}</span>';
            return esc(l.dpa.classe); }, function(){ return ''; })
        + rang('${T("Coût en capital")}', function(l){ return l.dpa && l.dpa.applicable ? argent(l.dpa.cout) : '—'; }, function(){ return ''; })
        + rang('${T("Plafond")}', function(l){
            var pl = l.dpa && l.dpa.applicable ? l.dpa.plafond : null;
            if (!pl || pl.montant == null) return '—';
            return argent(pl.montant) + (pl.aConfirmer ? '<small class="attn">${T("à confirmer")}</small>' : ''); }, function(){ return ''; })
        + rang('${T("Mise en service")}', function(l){ return l.dpa && l.dpa.applicable ? esc(szJour(l.dpa.miseEnService)) : '—'; }, function(){ return ''; })
        + rang('${T("FNACC au début")}', m(function(x){ return x.fnaccDebut; }), tot(function(x){ return x.fnaccDebut; }))
        + rang('${T("Ajout de l’année")}', m(function(x){ return x.ajout; }), tot(function(x){ return x.ajout; }))
        + rang('${T("DPA maximale")}', function(l){ var x = g(l); return x ? argent(x.dpaMax) + '<small>' + esc(regle(x.regle)) + '</small>' : '—'; }, tot(function(x){ return x.dpaMax; }))
        + rang('${T("DPA demandée")}', function(l){ var x = g(l); return x ? argent(x.dpaDemandee) + (x.reduite ? '<small>${T("réduite")}</small>' : '') : '—'; }, tot(function(x){ return x.dpaDemandee; }))
        + rang('${T("Part d’affaires")}', function(l){ var x = g(l); return x ? (x.partEtablie ? pct(x.part) : '<span class="attn">${T("non établie")}</span>') : '—'; }, function(){ return ''; })
        + rang('${T("DPA déductible — T2125 ligne 9936 / TP-80")}', m(function(x){ return x.deductible; }), function(){ return argent(T0.dpaDeductible || 0); }, 'cle')
        + (rec ? rang('${T("Récupération — un revenu, ligne 8230")}', m(function(x){ return x.recuperation; }), function(){ return argent(rec); }, 'cle') : '')
        + (pf ? rang('${T("Perte finale — ligne 9270")}', m(function(x){ return x.perteFinale; }), function(){ return argent(pf); }, 'cle') : '')
        + rang('${T("FNACC à la fin (reportée)")}', m(function(x){ return x.fnaccFin; }), tot(function(x){ return x.fnaccFin; }));
    }
    /* Ce qui manque, vehicule par vehicule, avec le geste qui le corrige. */
    var items = [];
    L.forEach(function(l){
      (l.manque || []).forEach(function(c){
        items.push('<li><strong>' + esc(nomLigne(l)) + '</strong> — ' + esc(MANQUE[c] || c) + '</li>');
      });
    });
    if (items.length) {
      h += '<div class="avis"><strong>${T("À compléter avant de déclarer")}</strong> <span class="gris">— '
        + items.length + ' ' + szPl(items.length, '${T("point")}', '${T("points")}') + '</span>'
        + '<ul class="manque">' + items.join('') + '</ul>'
        + (L.some(function(l){ return l.part == null && l.depenses && l.depenses.n; })
            ? '<div class="aide">${T("Tant qu’une part n’est pas établie, les dépenses de ce véhicule se déclarent en entier : on ne fabrique ni une part de 0 % qui ferait disparaître une déduction, ni une part inventée.")}</div>'
            : '')
        + '</div>';
    } else {
      h += '<div class="ok-box"><strong class="bon">${T("Bilan complet.")}</strong> ${T("Chaque part d’affaires est appuyée par l’odomètre et par le registre des déplacements.")}</div>';
    }
    h += '<div class="carte"><h2>${T("Où reporter ces chiffres")}</h2><ul class="lignes">'
      + '<li>${T("Fédéral — formulaire T2125, ligne 9281 « Frais de véhicule à moteur » : le déductible.")}</li>'
      + '<li>${T("Québec — formulaire TP-80, frais de véhicule à moteur : le même déductible.")}</li>'
      + '<li>${T("Déclaration de TPS — ligne 106 : les CTI admissibles.")}</li>'
      + '<li>${T("Déclaration de TVQ — ligne 206 : les RTI admissibles.")}</li>'
      + (aDpa ? '<li>${T("T2125, ligne 9936 « Déduction pour amortissement » : la DPA déductible (le détail va à la partie de la DPA du formulaire).")}</li>' : '')
      + (Number(T0.recuperation) ? '<li>${T("T2125, ligne 8230 « Autres revenus » : la récupération d’amortissement.")}</li>' : '')
      + (Number(T0.perteFinale) ? '<li>${T("T2125, ligne 9270 « Autres dépenses » : la perte finale.")}</li>' : '')
      + '</ul></div>'
      + (dpaV
        ? '<div class="carte"><h2>${T("Les règles de la DPA")}</h2><ul class="lignes">'
          + '<li>${T("Taux de 30 % dégressif sur la FNACC (catégories 10, 10.1 et 54).")}</li>'
          + '<li>${T("Première année selon la mise en service : demi-année avant le 21 nov. 2018 et dès 2028 ; × 1,5 de 2019 à 2023 ; sans demi-année de 2024 à 2027 (catégorie 54 : 100 %, 75 %, puis 55 %).")}</li>'
          + '<li>${T("Catégorie 10.1 : voiture de tourisme au-dessus du plafond — coût ramené au plafond, une catégorie par véhicule, ni récupération ni perte finale ; la moitié de la DPA l’année de la vente.")}</li>'
          + '<li>${T("Seule la part d’affaires se déduit ; la FNACC baisse de la DPA entière. Un véhicule loué n’a pas de DPA : ses loyers sont des frais de véhicule.")}</li>'
          + '</ul></div>'
        : '<div class="carte"><h2>${T("La règle")}</h2><div class="aide">'
          + '${T("Part d’affaires = km d’affaires de l’année ÷ km totaux à l’odomètre (ARC, guide T4002 ; Revenu Québec). Elle s’applique aux dépenses ET aux taxes récupérables.")} '
          + '<strong>${T("Stationnement et péages d’affaires : 100 %")}</strong>${T(", hors de la répartition.")} '
          + ((aB || aC) ? '${T("Voiture de tourisme : les intérêts (tableau B) et la location (tableau C) sont plafonnés ; seule la part admissible, × la part d’affaires, va à la ligne 9281. Un camion ou une camionnette n’a pas ces plafonds.")} ' + (plafV ? '' : '${T("Le calcul : vue « Plafonds B / C ».")} ') : '')
          + '${T("La comptabilité garde la dépense entière ; seule la déclaration applique la part.")}'
          + '</div></div>')
      + '</div></div>';
    return h;
  }

  /* ── LE DESSIN ──────────────────────────────────────────────────────── */
  function rendu(){
    /* L ordre de la grammaire : la pastille, les chiffres (registre), la barre des onglets, le travail. */
    var h = bandeauLecture();
    if (ONGLET === 'registre') h += kpisRegistre();
    h += '<div id="vh-place"></div>';
    if (ONGLET === 'vehicules') h += vueVehicules();
    else if (ONGLET === 'changements') h += vueChangements();
    else if (ONGLET === 'depenses') h += vueDepenses();
    else if (ONGLET === 'bilan') h += vueBilan();
    else h += vueRegistre();
    if (ONGLET !== 'vehicules' && VFORM) h += boiteVehicule();
    if (ONGLET === 'vehicules' && !VFORM) h += boiteDpa();
    return h;
  }
  function cleListe(){
    return ({ registre: 'reg', vehicules: 'veh', changements: 'chg', depenses: 'dep' })[ONGLET] || '';
  }
  function dessiner(){
    onglets(); outils();
    if (!D) return;
    var deps = (D.deplacements || []);
    var kmA = (D.bilan && D.bilan.total) ? D.bilan.total.kmAffaires : 0;
    elSous.textContent = ANNEE + ' · ' + deps.length + ' ' + szPl(deps.length, '${T("déplacement")}', '${T("déplacements")}')
      + ' · ' + km(kmA || 0) + ' ${T("d’affaires")}';
    corps.innerHTML = rendu(); poserBarre();
    /* LE BUDGET SE MESURE : si la page deborde, une ligne de moins et on
       redessine (quelques tours au plus) ; jamais de glissiere. */
    var cle = cleListe(), tours = 0;
    /* (2026-10-16, vu a la capture) L estimation ne faisait que DESCENDRE : 8 deplacements par page
       et le bas de la fenetre vide. On remplit tant qu il reste une page suivante, puis on recule. */
    while (cle && corps.querySelector('[data-pg="' + cle + '"]') && corps.scrollHeight <= corps.clientHeight + 1 && tours < 40) {
      BU[cle]++; tours++;
      corps.innerHTML = rendu(); poserBarre();
    }
    tours = 0;
    while (cle && corps.scrollHeight > corps.clientHeight + 1 && BU[cle] > 1 && tours < 60) {
      var avant = corps.scrollHeight;
      BU[cle]--; tours++;
      corps.innerHTML = rendu(); poserBarre();
      /* ⚠ (2026-10-25) On NE S ARRÊTE PAS quand une ligne de moins ne gagne rien : l essai de l audit (rendre la
         ligne et s arrêter) laissait une GLISSIÈRE sur #corps (banc de débordement, 1400 × 833, V+50) — sa règle :
         jamais de barre. Mieux vaut une liste courte qu une page qui défile. */
    }
    var b = document.getElementById('v-nom');
    if (b && VFORM && !VFORM._vu) { VFORM._vu = true; try { b.focus(); } catch (e) {} }
  }

  /* ⚠ LA SAISIE EST RAMASSEE A CHAQUE FRAPPE (ecouteurs input et change plus
     bas), PAS AU DEBUT DU DESSIN. Redessiner sans l avoir relue rendrait les
     champs a leur valeur d origine — un changement de page du registre
     effacerait le deplacement a moitie tape a cote.
     ⚠⚠ ET SURTOUT PAS AU DEBUT DU DESSIN, premier jet : quand un geste
     REMPLACE la saisie (enregistrer, annuler, ouvrir une ligne en
     modification), le formulaire encore a l ecran porte l ANCIENNE ; le relire
     a ce moment-la la recopiait dans la nouvelle — le deplacement qu on venait
     d enregistrer revenait dans le formulaire vide. */
  function lu(id){
    var e = document.getElementById(id);
    return (e && typeof e.value === 'string') ? e.value : null;
  }
  function coche(id){
    var e = document.getElementById(id);
    return (e && typeof e.checked === 'boolean') ? e.checked : null;
  }
  function ramasser(){
    var v;
    if (SAISIE && document.getElementById('d-dest')) {
      [['d-date', 'date'], ['d-veh', 'vehiculeId'], ['d-depart', 'depart'], ['d-dest', 'destination'],
       ['d-raison', 'raison'], ['d-detail', 'detail'], ['d-km', 'km'], ['d-odo1', 'odoDebut'],
       ['d-odo2', 'odoFin'], ['d-cmd', 'commande']].forEach(function(p){
        v = lu(p[0]); if (v != null) SAISIE[p[1]] = v;
      });
      v = coche('d-ar'); if (v != null) SAISIE.allerRetour = v;
    }
    if (CHG && document.getElementById('c-ok')) {
      [['c-date', 'date'], ['c-anc', 'ancienId'], ['c-oanc', 'odoAncien'], ['c-nou', 'nouveauId'],
       ['c-onou', 'odoNouveau'], ['c-motif', 'motif']].forEach(function(p){
        v = lu(p[0]); if (v != null) CHG[p[1]] = v;
      });
    }
    if (VFORM && document.getElementById('v-ok')) {
      [['v-nom', 'nom'], ['v-marque', 'marque'], ['v-modele', 'modele'], ['v-annee', 'annee'],
       ['v-plaque', 'plaque'], ['v-acq', 'acquisLe'], ['v-oacq', 'odometreAcquis'], ['v-ret', 'retireLe'],
       ['v-oret', 'odometreRetrait'], ['v-notes', 'notes'], ['v-mode', 'modeAcquisition'], ['v-prix', 'prixAvantTaxes'],
       ['v-taxes', 'taxesNonRecuperees'], ['v-mes', 'miseEnService'], ['v-classe', 'classeDpa'], ['v-plafond', 'plafondDpa'],
       ['v-pv', 'prixDisposition'], ['v-pds', 'prixDetailSuggere']].forEach(function(p){
        v = lu(p[0]); if (v != null) VFORM[p[1]] = v;
      });
      /* Les listes : « Autre… » garde le texte tape ; une marque ou un modele
         choisi le remplace. Passer a « Autre… » repart d un champ vide. */
      v = lu('v-marque-l');
      if (v != null) {
        if (v === AUTRE) { if (!VFORM.marqueAutre) { VFORM.marque = ''; VFORM.modele = ''; VFORM.modeleAutre = false; } VFORM.marqueAutre = true; }
        else { if (VFORM.marqueAutre || VFORM.marque !== v) { VFORM.modeleAutre = false; if (!modeleDe(catalogueAnnee(VFORM.annee), v, VFORM.modele)) VFORM.modele = ''; } VFORM.marqueAutre = false; VFORM.marque = v; }
      }
      v = lu('v-modele-l');
      if (v != null) {
        if (v === AUTRE) { if (!VFORM.modeleAutre) VFORM.modele = ''; VFORM.modeleAutre = true; }
        else { VFORM.modeleAutre = false; VFORM.modele = v; }
      }
      v = coche('v-tour'); if (v != null) VFORM.tourisme = v;
      v = coche('v-zero'); if (v != null) VFORM.zeroEmission = v;
    }
    Array.prototype.forEach.call(corps.querySelectorAll('input[data-dpa]') || [], function(el){
      if (typeof el.value === 'string') DPAS[el.getAttribute('data-dpa')] = el.value;
    });
    Array.prototype.forEach.call(corps.querySelectorAll('input[data-odo]') || [], function(el){
      var id = el.getAttribute('data-odo'), c = el.getAttribute('data-champ');
      if (typeof el.value !== 'string') return;
      if (!ODO[id]) ODO[id] = {};
      ODO[id][c] = el.value;
    });
  }
  function formSale(){
    ramasser();
    var s = SAISIE;
    var dep = !!(s && (s.id || String(s.destination || '').trim() || String(s.km || '').trim()
      || String(s.odoDebut || '').trim() || String(s.detail || '').trim()));
    var chg = !!(CHG && (CHG.ancienId || CHG.nouveauId || String(CHG.odoAncien || '').trim() || String(CHG.motif || '').trim()));
    return dep || chg || !!VFORM;
  }

  /* ── LES GESTES ─────────────────────────────────────────────────────── */
  /* (2026-10-25, audit) VFORM0 : la fiche telle qu ouverte. Echap sur une fiche
     EXISTANTE modifiee la fermait d un coup (seule une fiche neuve etait gardee). */
  var VFORM0 = '';
  /* (2026-10-25, audit) ENVOI : une ecriture part. Deux Entree rapides inscrivaient
     deux deplacements (km d affaires doubles), deux changements ou deux vehicules —
     la voie du clavier ne consultait pas le bouton desactive. */
  var ENVOI = false;
  /* (2026-11-27, phase 2) La fiche du vehicule s ouvre dans une VRAIE FENETRE (szBoite) ; le registre se relit
     a sa fermeture. Sans pont (bancs) : la boite d avant, ici. */
  function ouvrirVehicule(id){
    szBoite('vehicule', { id: id || '' }, function(){ ouvrirVehiculeIci(id); }).then(function(r){ if (r) charger(); });
  }
  function ouvrirDpa(id){
    szBoite('dpa', { id: id }, function(){ ouvrirDpaIci(id); });
  }
  function ouvrirDpaIci(id){
    DPATAB = id; DPAPG = 0; dessiner();
    var bf = document.getElementById('dpa-fermer'); if (bf) bf.focus();
  }
  function ouvrirVehiculeIci(id){
    if (id) { var v = vehicule(id); if (!v) return; VFORM = poserAutres(depuisVehicule(v)); }
    else VFORM = vehiculeVierge();
    CATMSG = null;
    ECHAP = false;
    dessiner();
    // Releve APRES le dessin : la fiche passe par les champs, comme a l Echap qui la compare.
    ramasser();
    VFORM0 = JSON.stringify(VFORM);
  }
  function fermerVehicule(){ VFORM = null; ECHAP = false; dessiner(); }

  function enregistrerDeplacement(b){
    if (ENVOI) return;
    ramasser();
    var s = SAISIE;
    if (!s) return;
    var k = lireNombre(s.km), a = lireNombre(s.odoDebut), z = lireNombre(s.odoFin);
    if ((k != null && !isFinite(k)) || (a != null && !isFinite(a)) || (z != null && !isFinite(z))) {
      szDire('${T("Kilomètres ou odomètre illisibles : des chiffres seulement.")}', 'err'); return;
    }
    var charge = { id: s.id || undefined, date: s.date, vehiculeId: s.vehiculeId, depart: s.depart,
      destination: s.destination, raison: s.raison, detail: s.detail, km: k, allerRetour: !!s.allerRetour,
      odoDebut: a, odoFin: z, commande: s.commande };
    if (b) b.disabled = true;
    ENVOI = true;
    szDire('${T("Enregistrement…")}');
    appeler('vehicules:deplacement', [charge]).then(function(r){
      ENVOI = false;
      if (b) b.disabled = false;
      if (!r || !r.ok) { szDire(expliquer(r, 'deplacement'), 'err'); if (r && r.motif === 'introuvable') charger(); return; }
      var autreAnnee = String(s.date || '').slice(0, 4) !== String(ANNEE);
      szDire((s.id ? '${T("Déplacement modifié.")}' : '${T("Déplacement inscrit.")}')
        + (autreAnnee ? ' ${T("Il est daté d’une autre année : choisissez-la en haut pour le voir.")}' : ''), autreAnnee ? 'att' : 'bon');
      var garde = SAISIE;
      SAISIE = null;
      SAISIE = nouveauDeplacement(garde);
      charger();
    });
  }
  function enregistrerVehicule(b){
    if (ENVOI) return;
    ramasser();
    var f = VFORM;
    if (!f) return;
    var oa = lireNombre(f.odometreAcquis), orr = lireNombre(f.odometreRetrait);
    if ((oa != null && !isFinite(oa)) || (orr != null && !isFinite(orr))) {
      szDire('${T("Odomètre illisible : des chiffres seulement.")}', 'err'); return;
    }
    var prix = lireNombre(f.prixAvantTaxes), tx = lireNombre(f.taxesNonRecuperees),
        plaf = lireNombre(f.plafondDpa), pv = lireNombre(f.prixDisposition), pds = lireNombre(f.prixDetailSuggere);
    if ([prix, tx, plaf, pv, pds].some(function(n){ return n != null && !isFinite(n); })) {
      szDire('${T("Montant illisible : des chiffres seulement.")}', 'err'); return;
    }
    if (!String(f.nom || '').trim() && nomSuggere(f)) f.nom = nomSuggere(f);
    if (!String(f.nom || '').trim()) { szDire(MOTIFS.nom, 'err'); var n = document.getElementById('v-nom'); if (n) n.focus(); return; }
    var charge = { id: f.id || undefined, nom: f.nom, marque: f.marque, modele: f.modele, annee: f.annee,
      plaque: f.plaque, acquisLe: f.acquisLe, odometreAcquis: oa, retireLe: f.retireLe,
      odometreRetrait: orr, notes: f.notes,
      modeAcquisition: f.modeAcquisition === 'location' ? 'location' : 'achat',
      prixAvantTaxes: prix, taxesNonRecuperees: tx, miseEnService: f.miseEnService || '',
      tourisme: f.tourisme !== false, zeroEmission: !!f.zeroEmission, classeDpa: f.classeDpa || '',
      plafondDpa: plaf, prixDisposition: f.retireLe ? pv : null,
      prixDetailSuggere: f.modeAcquisition === 'location' ? pds : null };
    if (b) b.disabled = true;
    ENVOI = true;
    szDire('${T("Enregistrement…")}');
    appeler('vehicules:ecrire', [charge]).then(function(r){
      ENVOI = false;
      if (b) b.disabled = false;
      if (!r || !r.ok) { szDire(expliquer(r, 'vehicule'), 'err'); return; }
      szDire(f.id ? '${T("Fiche du véhicule enregistrée.")}' : '${T("Véhicule inscrit. Saisissez maintenant son odomètre de l’année.")}', 'bon');
      VFORM = null;
      if (!f.id) ONGLET = 'vehicules';
      charger();
    });
  }
  function enregistrerOdometre(id, b){
    ramasser();
    var o = ODO[id] || {};
    var v = vehicule(id);
    if (!v) return;
    var saisi = (v.odometre && v.odometre.saisi) || {};
    /* ⚠ SEULS LES CHAMPS CHANGES PARTENT. Renvoyer un releve qu on n a pas
       touche le ferait passer pour une saisie — et une cloture automatique
       perdrait sa marque sans que personne l ait corrigee. */
    var charge = {}, illisible = false;
    ['debut', 'fin'].forEach(function(c){
      var el = document.getElementById('o-' + c + '-' + id);
      var t = (el && typeof el.value === 'string') ? el.value : (o[c] != null ? o[c] : null);
      var orig = el && el.getAttribute ? el.getAttribute('data-orig') : (saisi[c] != null ? champNombre(saisi[c]) : '');
      if (t == null || t === orig) return;
      var n = lireNombre(t);
      if (n != null && !isFinite(n)) illisible = true;
      charge[c] = n;
    });
    if (illisible) { szDire('${T("Odomètre illisible : des chiffres seulement.")}', 'err'); return; }
    if (!('debut' in charge) && !('fin' in charge)) { szDire('${T("Rien à enregistrer : les deux relevés sont inchangés.")}', 'att'); return; }
    if (b) b.disabled = true;
    szDire('${T("Enregistrement…")}');
    appeler('vehicules:odometre', [id, ANNEE, charge]).then(function(r){
      if (b) b.disabled = false;
      if (!r || !r.ok) { szDire(expliquer(r, 'odometre'), 'err'); return; }
      delete ODO[id];
      szDire('${T("Odomètre enregistré pour")} ' + v.nom + ' (' + ANNEE + ').', 'bon');
      charger();
    });
  }
  /* La DPA demandee d une annee. Vide ou << Maximum >> : on revient au maximum
     (null). Un montant superieur au maximum est refuse par le site, qui dit lequel. */
  function enregistrerDpa(id, maximum, b){
    ramasser();
    var v = vehicule(id);
    if (!v) return;
    var m = maximum ? null : lireNombre(DPAS[id] != null ? DPAS[id] : '');
    if (m != null && !isFinite(m)) { szDire('${T("Montant de DPA illisible : des chiffres seulement.")}', 'err'); return; }
    if (b) b.disabled = true;
    szDire('${T("Enregistrement…")}');
    appeler('vehicules:dpa', [id, ANNEE, m]).then(function(r){
      if (b) b.disabled = false;
      if (!r || !r.ok) { szDire(expliquer(r, 'dpa'), 'err'); return; }
      delete DPAS[id];
      szDire(m == null ? '${T("DPA ramenée au maximum pour")} ' + v.nom + ' (' + ANNEE + ').'
        : '${T("DPA demandée enregistrée pour")} ' + v.nom + ' (' + ANNEE + ') : ' + argent(m) + '.', 'bon');
      charger();
    });
  }
  function enregistrerChangement(b){
    if (ENVOI) return;
    ramasser();
    var c = CHG;
    if (!c) return;
    var oa = lireNombre(c.odoAncien), on = lireNombre(c.odoNouveau);
    if ((oa != null && !isFinite(oa)) || (on != null && !isFinite(on))) {
      szDire('${T("Odomètre illisible : des chiffres seulement.")}', 'err'); return;
    }
    if (b) b.disabled = true;
    ENVOI = true;
    szDire('${T("Enregistrement…")}');
    appeler('vehicules:changement', [{ date: c.date, ancienId: c.ancienId, odoAncien: oa,
      nouveauId: c.nouveauId, odoNouveau: on, motif: c.motif }]).then(function(r){
      ENVOI = false;
      if (b) b.disabled = false;
      if (!r || !r.ok) { szDire(expliquer(r, 'changement'), 'err'); return; }
      szDire('${T("Changement enregistré : les dates et les odomètres des deux véhicules sont à jour.")}', 'bon');
      CHG = nouveauChangement();
      charger();
    });
  }
  /* ⚠ TOUTE ACTION QUI DETRUIT SE CONFIRME, et depuis le 2026-10-15 dans une
     boite a part (szConfirmer) : plus de bouton qui change de texte. */
  function armer(b, cle, faire, o){
    if (ARME) desarmer();
    szConfirmer(o || {}).then(function(ok){ if (ok) faire(); });
  }
  function desarmer(){
    if (!ARME) return;
    clearTimeout(ARME.t);
    if (ARME.b) { ARME.b.textContent = ARME.b.getAttribute('data-texte') || '${T("Supprimer")}'; ARME.b.classList.remove('aconf'); }
    ARME = null;
  }
  function supprimerDeplacement(id){
    appeler('vehicules:deplacementOter', [id]).then(function(r){
      if (!r || !r.ok) { szDire(expliquer(r, 'deplacement'), 'err'); if (r && r.motif === 'introuvable') charger(); return; }
      if (SAISIE && SAISIE.id === id) SAISIE = null;
      szDire('${T("Déplacement retiré du registre.")}', 'bon');
      charger();
    });
  }
  function supprimerVehicule(id){
    appeler('vehicules:supprimer', [id]).then(function(r){
      if (!r || !r.ok) { szDire(expliquer(r, 'vehicule'), r && r.motif === 'utilise' ? 'att' : 'err'); return; }
      szDire('${T("Véhicule retiré du registre.")}', 'bon');
      charger();
    });
  }

  /* ── UN SEUL ECOUTEUR POUR TOUTE LA PAGE ────────────────────────────────
     ⚠ DELEGUE SUR document : chaque dessin remplace le balisage, et un
     ecouteur pose sur un bouton mourrait au premier redessin. */
  document.addEventListener('click', function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;
    var o = t.closest('[data-o]');
    if (o && elOnglets.contains(o)) {
      var n = o.getAttribute('data-o');
      if (n === ONGLET) return;
      desarmer(); ramasser();
      ONGLET = n; dessiner(); return;
    }
    var a = t.closest('[data-act]');
    if (a) {
      var act = a.getAttribute('data-act');
      if (act === 'veh-nouveau') { if (PA) ouvrirVehicule(''); return; }
      if (act === 'ouvrir-depenses') {
        if (P && P.ouvrirModule) { P.ouvrirModule('depenses'); szDire('${T("Les Dépenses s’ouvrent…")}'); }
        return;
      }
    }
    var pg = t.closest('[data-pg]');
    if (pg) {
      var k = pg.getAttribute('data-pg');
      PG[k] = (PG[k] || 0) + (parseInt(pg.getAttribute('data-d'), 10) || 0);
      desarmer(); dessiner(); return;
    }
    var sd = t.closest('[data-sup-dep]');
    if (sd) {
      var idd = sd.getAttribute('data-sup-dep');
      var dD = ((D && D.deplacements) || []).filter(function(x){ return x.id === idd; })[0];
      armer(sd, 'dep:' + idd, function(){ supprimerDeplacement(idd); }, { danger: true,
        titre: '${T("Supprimer le déplacement")}',
        texte: '${T("Le déplacement")}' + (dD ? ' « ' + (dD.depart ? dD.depart + ' → ' : '') + (dD.destination || '') + ' » ${T("du")} ' + szJour(dD.date) : '')
          + ' ${T("sera retiré définitivement du registre, et ses kilomètres ne compteront plus dans le calcul de l’usage d’affaires. Cette action est irréversible.")}',
        details: dD ? [['${T("Véhicule")}', nomVeh(dD.vehiculeId) || '—'], ['${T("Km")}', km(dD.km)]] : [],
        oui: '${T("Supprimer le déplacement")}' });
      return;
    }
    var sv = t.closest('[data-sup-veh]');
    if (sv) {
      var idv = sv.getAttribute('data-sup-veh');
      var vV = vehicule(idv);
      armer(sv, 'veh:' + idv, function(){ supprimerVehicule(idv); }, { danger: true,
        titre: '${T("Supprimer le véhicule")}',
        texte: '${T("Le véhicule")}' + ' « ' + (vV ? libVeh(vV) : '') + ' » '
          + '${T("sera retiré définitivement du registre. Cette action est irréversible.")}',
        oui: '${T("Supprimer le véhicule")}' });
      return;
    }
    var mv = t.closest('[data-veh-mod]');
    if (mv) { ouvrirVehicule(mv.getAttribute('data-veh-mod')); return; }
    var dt = t.closest('[data-dpa-tab]');
    if (dt) { ouvrirDpa(dt.getAttribute('data-dpa-tab')); return; }
    var de = t.closest('[data-dpa-enr]');
    if (de) { enregistrerDpa(de.getAttribute('data-dpa-enr'), false, de); return; }
    var dm = t.closest('[data-dpa-max]');
    if (dm) { enregistrerDpa(dm.getAttribute('data-dpa-max'), true, dm); return; }
    var dg = t.closest('[data-dpg]');
    if (dg) { DPAPG += parseInt(dg.getAttribute('data-dpg'), 10) || 0; dessiner(); return; }
    var bv = t.closest('[data-bvue]');
    if (bv) { BVUE = bv.getAttribute('data-bvue'); dessiner(); return; }
    var vv = document.getElementById('dpa-voile');
    if (vv && t === vv) { DPATAB = ''; dessiner(); return; }
    var oe = t.closest('[data-odo-enr]');
    if (oe) { enregistrerOdometre(oe.getAttribute('data-odo-enr'), oe); return; }
    var id = t.id || '';
    if (id === 'd-ok') { enregistrerDeplacement(t); return; }
    if (id === 'd-annuler') { SAISIE = nouveauDeplacement(SAISIE); SAISIE.destination = ''; dessiner(); szDire('${T("Modification abandonnée.")}'); return; }
    if (id === 'd-vider') { SAISIE = nouveauDeplacement(null); dessiner(); return; }
    if (id === 'c-ok') { enregistrerChangement(t); return; }
    if (id === 'v-ok') { enregistrerVehicule(t); return; }
    if (id === 'v-annuler') { fermerVehicule(); return; }
    if (id === 'v-cat') { majCatalogue(); return; }
    if (id === 'dpa-fermer') { DPATAB = ''; dessiner(); return; }
    /* Un clic sur une ligne la MARQUE, sans redessiner (voir l en-tete). */
    var tr = t.closest('tr[data-dep]');
    if (tr && !t.closest('button')) {
      Array.prototype.forEach.call(corps.querySelectorAll('tr.sel') || [], function(x){ if (x !== tr && !(SAISIE && x.getAttribute('data-dep') === SAISIE.id)) x.classList.remove('sel'); });
      tr.classList.add('sel');
    }
  });
  document.addEventListener('dblclick', function(ev){
    var t = ev.target;
    if (!t || !t.closest || t.closest('button') || t.closest('input') || t.closest('select')) return;
    var tr = t.closest('tr[data-dep]');
    if (tr && PM) {
      var id = tr.getAttribute('data-dep');
      var d = (D.deplacements || []).filter(function(x){ return x.id === id; })[0];
      if (!d) return;
      SAISIE = depuisDeplacement(d);
      dessiner();
      var f = document.getElementById('d-dest'); if (f) f.focus();
      szDire('${T("Déplacement ouvert en modification.")}');
      return;
    }
    var vc = t.closest('[data-veh]');
    if (vc && PM) ouvrirVehicule(vc.getAttribute('data-veh'));
  });
  /* La saisie suit la frappe : l apercu des km et l etiquette de la precision
     changent EN PLACE, sans redessin (le curseur ne saute pas). */
  document.addEventListener('input', function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;
    ramasser();
    if (VFORM && (t.id === 'v-nom' || t.id === 'v-marque' || t.id === 'v-modele' || t.id === 'v-annee')) {
      var nn = document.getElementById('v-nom');
      if (nn) nn.placeholder = nomSuggere(VFORM) || '${T("Ex. : Civic grise")}';
    }
    if (t.closest('#f-dep')) {
      if (t.id === 'd-km' || t.id === 'd-odo1' || t.id === 'd-odo2') calculOdo(t.id);
      var c = document.getElementById('d-calc');
      if (c) c.textContent = apercuKm(SAISIE);
    }
  });
  document.addEventListener('change', function(ev){
    var t = ev.target;
    if (!t) return;
    if (t.id === 'f-veh') { FVEH = t.value; PG.reg = 0; dessiner(); return; }
    ramasser();
    /* Le mode et la date de retrait changent les champs de la DPA (location :
       aucun ; vendu : le prix de vente). */
    if (t.id === 'v-marque-l' || t.id === 'v-modele-l' || t.id === 'v-annee') {
      dessiner();
      var suite = (t.id === 'v-marque-l' && VFORM && VFORM.marqueAutre) ? 'v-marque'
        : ((t.id === 'v-modele-l' && VFORM && VFORM.modeleAutre) ? 'v-modele' : (t.id === 'v-marque-l' ? 'v-modele-l' : t.id));
      var e3 = document.getElementById(suite); if (e3) e3.focus();
      return;
    }
    if (t.id === 'v-mode' || t.id === 'v-ret') { dessiner(); var e2 = document.getElementById(t.id); if (e2) e2.focus(); return; }
    if (t.closest && t.closest('#f-dep')) {
      if (t.id === 'd-ar') calculOdo('d-ar');
      if (t.id === 'd-veh' || t.id === 'd-date') changerVehiculeSaisie();   // une autre date : un autre depart
      var c = document.getElementById('d-calc');
      if (c) c.textContent = apercuKm(SAISIE);
      if (t.id === 'd-raison') {
        var l = document.getElementById('d-detail-l');
        if (l) l.textContent = t.value === 'autre' ? '${T("Précision (obligatoire)")}' : '${T("Précision (facultative)")}';
        if (t.value === 'autre') { var dd = document.getElementById('d-detail'); if (dd) dd.focus(); }
      }
    }
  });
  document.addEventListener('keydown', function(ev){
    var t = ev.target;
    if (ev.key === 'Enter' && t && t.closest && t.tagName !== 'TEXTAREA' && t.tagName !== 'BUTTON') {
      if (t.closest('#f-dep')) { ev.preventDefault(); enregistrerDeplacement(document.getElementById('d-ok')); return; }
      if (t.closest('#f-chg')) { ev.preventDefault(); enregistrerChangement(document.getElementById('c-ok')); return; }
      if (t.closest('#v-voile')) { ev.preventDefault(); enregistrerVehicule(document.getElementById('v-ok')); return; }
      if (t.getAttribute && t.getAttribute('data-dpa')) { ev.preventDefault(); enregistrerDpa(t.getAttribute('data-dpa'), false, null); return; }
      if (t.getAttribute && t.getAttribute('data-odo')) { ev.preventDefault(); enregistrerOdometre(t.getAttribute('data-odo'), null); return; }
    }
    if (ev.key !== 'Escape') return;
    ev.preventDefault();
    if (ARME) { desarmer(); return; }
    if (DPATAB) { DPATAB = ''; dessiner(); return; }
    if (VFORM) {
      ramasser();
      var rempli = VFORM.id ? JSON.stringify(VFORM) !== VFORM0 : !!String(VFORM.nom || '').trim();
      if (rempli && !ECHAP) { ECHAP = true; szDire('${T("Appuyez de nouveau sur Échap pour fermer sans enregistrer.")}', 'att'); return; }
      fermerVehicule(); return;
    }
    if (SAISIE && SAISIE.id) { SAISIE = nouveauDeplacement(SAISIE); dessiner(); szDire('${T("Modification abandonnée.")}'); return; }
    if (formSale()) { szDire('${T("Une saisie est en cours : enregistrez-la ou videz le formulaire avant de fermer.")}', 'att'); return; }
    if (P && P.fermer) P.fermer();
  });
  window.addEventListener('resize', function(){
    clearTimeout(window._vhT);
    window._vhT = setTimeout(function(){ BU = { reg: 0, veh: 0, chg: 0, dep: 0, bil: 4 }; if (D) dessiner(); }, 180);
  });

  /* ⚠ ON RECHARGE QUAND LA FENETRE REVIENT AU PREMIER PLAN : les depenses de
     vehicule se saisissent AILLEURS (fenetre Depenses), et un bilan fige sur
     l etat d il y a une heure est un bilan faux qui ne se declare pas comme tel.
     ⚠⚠ JAMAIS PENDANT UNE SAISIE : recharger la remettrait a zero. */
  function rechargerSiLibre(){ if (!OCCUPE && !formSale()) charger(); }
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) rechargerSiLibre(); });
  window.szActualiser = rechargerSiLibre;
  window.szRevenir = rechargerSiLibre;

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

  charger();
})();
</script></body></html>`;
}

module.exports = { pageVehicules };
