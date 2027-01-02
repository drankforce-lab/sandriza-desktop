'use strict';

/* ⚠⚠ LES DEUX LANGUES. `T` rend le français tant que la langue courante est le
   français, et la phrase anglaise sinon — résolue À LA GÉNÉRATION, donc la page
   naît dans la bonne langue. Le dictionnaire est `src/langue/socle.js` : ce qu’il
   contient paraît dans les 99 fenêtres, d’où son poids — 28 textes, 1 978
   occurrences. Voir `src/langue/index.js` pour les trois décisions du chantier.
   ⚠ C’est aussi POURQUOI les blocs ci-dessous sont des FONCTIONS : une constante
   de module figerait la langue du premier `require`. */
const LANGUE = require('../langue');
const T = LANGUE.tr('socle');

/* ══ CE QUI N EST PAS DU TEXTE, ET QUE LE DICTIONNAIRE NE PEUT PAS ATTEINDRE ══
 * ⚠⚠⚠ UNE PAGE DECLARE SA LANGUE, ET CE N EST PAS UNE PHRASE. Les 99 fenetres
 * ecrivaient `<html lang="fr">` EN DUR : le chantier bilingue pouvait donc etre
 * fini a 100 %, chaque texte traduit, et la page ANGLAISE annoncait quand meme
 * le francais. Ce que ca casse n est pas visible a l oeil : un lecteur d ecran
 * prononce l anglais avec la phonetique francaise, la cesure se fait selon les
 * regles francaises, et le correcteur du champ de saisie corrige en francais.
 *
 * ⚠⚠ LA MEME CHOSE POUR LE LIEU. `toLocaleDateString('fr-CA')` et
 * `toLocaleString('fr-CA', { style: 'currency' })` etaient ecrits en dur dans
 * 34 fenetres : les dates et les montants restaient quebecois sur une page
 * anglaise — « 12,50 $ » la ou il faut « $12.50 ». Et douze fenetres forcaient
 * la virgule decimale a la main (`.replace('.', ',')`).
 *
 * ➡ TROIS PIECES, UNE SEULE PLACE. Elles sont des FONCTIONS pour la meme raison
 * que les blocs ci-dessous : une constante de module figerait la langue du
 * premier `require`. Garde : `banc-langue-page.js` refuse qu une fenetre
 * reecrive l une des trois a la main.
 */
/* LE THÈME DÈS LA PREMIÈRE PEINTURE (2026-11-18, sa remarque : « la section _ □ X est toujours blanche sur noir
   dans l'écran de chargement ») : une fenêtre naissait en NUIT (le défaut de la feuille) et ne recevait le jour,
   le jeu de couleurs et la densité qu'à la FIN du chargement (jsTheme, à did-finish-load) — elle restait noire tout
   le temps du chargement, sous une barre de titre blanche. Le principal fournit ici le thème du poste, et la
   page le porte dans sa balise <html> : peinte juste du premier coup. Sans fournisseur (bancs, captures),
   rien ne change. */
let _themeDepart = null;
const fournirThemeDepart = (f) => { _themeDepart = (typeof f === 'function') ? f : null; };
const _attrsTheme = () => {
  try {
    const t = _themeDepart && _themeDepart();
    if (!t) return '';
    const cl = [t.jour ? 'jour' : '', t.dense ? 'dense' : ''].filter(Boolean).join(' ');
    const th = /^[a-z0-9-]+$/.test(String(t.theme || '')) ? String(t.theme) : '';
    const te = require('../teintes').teinteValide(t.teinte);   // le THÈME du look Épuré (2026-11-18)
    return (cl ? ' class="' + cl + '"' : '') + (th ? ' data-sz-theme="' + th + '"' : '') + ' data-sz-teinte="' + te + '"'
      + ' style="color-scheme:' + (t.jour ? 'light' : 'dark') + '"';
  } catch (e) { return ''; }
};
const TETE = (attrs) =>
  '<!doctype html><html lang="' + LANGUE.langueCourante() + '"' + _attrsTheme()
  + (attrs ? ' ' + attrs : '') + '><head><meta charset="utf-8">';
const LIEU = () => (LANGUE.langueCourante() === 'en' ? 'en-CA' : 'fr-CA');
/* ⚠ En anglais, remplacer le point PAR LE POINT : le geste devient un
   non-geste, et le site d appel n a pas besoin de savoir dans quelle langue
   il tourne. */
const SEP_DEC = () => (LANGUE.langueCourante() === 'en' ? '.' : ',');

/*
 * SOCLE COMMUN DES FENÊTRES NATIVES
 * =============================================================================
 * Une feuille de style, un mécanisme d'assistant par étapes et quelques aides,
 * partagés par toutes les fenêtres écrites dans l'application.
 *
 * ⚠ POURQUOI UN SOCLE PLUTÔT QU'UNE COPIE PAR FENÊTRE.
 * Le menu détaché a déjà vécu le contraire : sa feuille avait été recopiée, puis
 * le rail ancré a gagné des emojis, un pied aligné, des espacements revus — et
 * les deux menus, censés être le même, ne se ressemblaient plus. Ici, une
 * fenêtre ajoutée demain hérite du même dessin et du même déroulé.
 *
 * ⚠ LE DÉFILEMENT EST UN DÉFAUT, PAS UNE SOLUTION (demandé le 2026-08-06).
 * Un formulaire qu'on fait défiler cache la moitié de ses champs et son bouton
 * d'action. D'où l'assistant : une étape tient dans la fenêtre, on avance. Les
 * listes qui peuvent grandir — produits, variantes — sont PAGINÉES : une liste
 * qui défile dans une étape qui ne défile pas est le même défaut, en plus petit.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) hors des gabarits eux-mêmes, y compris dans
 * les commentaires CSS : le contenu part dans des littéraux de gabarit, et un
 * accent grave égaré referme la chaîne. Ça s'est produit trois fois sur ce projet.
 */

// Les jetons de couleur, version NUIT. Une seule copie, injectee dans les DEUX
// feuilles : les fenetres n'incluent pas toutes le meme socle, et une fenetre
// sans ces jetons rend chaque var() invalide (bandeaux transparents en nuit).
const JETONS_NUIT = ':root{color-scheme:dark;--or:#c9a97e;--or-rgb:201,169,126;--or-clair:#d8bd97;--or-jour:#8a6a3e;--or-jour-rgb:138,106,62;--f-entete:#26334a;--v15:rgba(255,255,255,.15);--v18:rgba(255,255,255,.18);--v20:rgba(255,255,255,.2);--v25:rgba(255,255,255,.25);--v28:rgba(255,255,255,.28);--tx-sur-accent:#ffffff;--tx:#e8edf5;--tx-blanc:#fff;--tx2:#8fa1b8;--tx-bleute:#cbd8e6;--tx-gris2:#cbd5e1;--tx3:#8e9cad;--tx-gris:#8b9cb4;--tx-ok:#4ade80;--tx-ok2:#6ee7a0;--tx-err:#f87171;--tx-err2:#fca5a5;--tx-att:#fbbf24;--tx-jaune:#facc15;--tx-or:#c9a97e;--tx-or2:#f0d6a0;--tx-creme:#e8dcc6;--tx-creme2:#f7efe2;--tx-bleu:#93c5fd;--tx-f6a5a5:#f6a5a5;--tx-c3cede:#c3cede;--tx-94a3b8:#94a3b8;--tx-f6a6a6:#f6a6a6;--tx-fcd9a6:#fcd9a6;--tx-e6cfa8:#e6cfa8;--tx-f0e4d2:#f0e4d2;--tx-f1ece4:#f1ece4;--tx-e6ded2:#e6ded2;--tx-f0e2c8:#f0e2c8;--tx-f0a0a0:#f0a0a0;--tx-fda4af:#fda4af;--tx-f1f5f9:#f1f5f9;--tx-cdd7e5:#cdd7e5;--tx-cfd8e4:#cfd8e4;--tx-c0cad8:#c0cad8;--tx-e8dcc4:#e8dcc4;--tx-e7cfa8:#e7cfa8;--tx-c3cfdd:#c3cfdd;--f-page:#0e1522;--f-carte:#16202f;--f-pied:#0b1220;--f-champ:#0f1724;--f-carte2:#141d2c;--f-pill:#111a29;--f-0f1826:#0f1826;--f-0f172a:#0f172a;--f-131c2b:#131c2b;--f-16202c:#16202c;--f-bande:#1b2635;--v02:rgba(255,255,255,.02);--v025:rgba(255,255,255,.025);--v03:rgba(255,255,255,.03);--v035:rgba(255,255,255,.035);--v04:rgba(255,255,255,.04);--v045:rgba(255,255,255,.045);--v05:rgba(255,255,255,.05);--v055:rgba(255,255,255,.055);--v06:rgba(255,255,255,.06);--v07:rgba(255,255,255,.07);--v08:rgba(255,255,255,.08);--v09:rgba(255,255,255,.09);--v10:rgba(255,255,255,.1);--v12:rgba(255,255,255,.12);--v13:rgba(255,255,255,.13);--v14:rgba(255,255,255,.14);--v16:rgba(255,255,255,.16);--v22:rgba(255,255,255,.22);--v30:rgba(255,255,255,.3);--v35:rgba(255,255,255,.35);--v40:rgba(255,255,255,.4);--v50:rgba(255,255,255,.5);--v90:rgba(255,255,255,.9)}';

const CSS_SOCLE = `
/* == LES COULEURS DE TEXTE SONT DES JETONS, PAS DES LITTERAUX ===============
   Signale le 2026-09-04, deux captures a l appui : << en mode jour regarde ce
   n est pas beau >>. Il avait raison, et la mesure est accablante : 2 300
   declarations de couleur de texte litterales dans les 91 fenetres, presque
   toutes des couleurs de MODE SOMBRE posees sur le fond CLAIR du mode jour.
     #8fa1b8 (texte faible) : 828 endroits, 91 fenetres, ratio 2.36 en jour
     #e8edf5 (texte fort)   : 320 endroits, ratio 1.05 - invisible
     #4ade80, #f87171, #fbbf24, var(--or)... meme histoire.

   POURQUOI UNE REPRISE html.jour NE POUVAIT PAS SUFFIRE. CSS ne sait pas
   selectionner un element dont la couleur DECLAREE vaut #8fa1b8. Il aurait fallu
   re-declarer chaque selecteur de chaque fenetre : 88 reprises existaient dans ce
   socle, pour 4 fichiers sur 91 - les 87 autres n avaient RIEN. Une regle ecrite
   91 fois, c est 90 endroits qu on oubliera, et c est ce qui s est produit.

   LA VALEUR DE NUIT EST LE LITTERAL D ORIGINE, a l identique. Le mode sombre ne
   change donc PAS d un pixel : c est ce qui rend ce remplacement sur 2 000
   declarations sans danger. Seule la colonne jour est nouvelle.
   LES VALEURS DE JOUR SONT CALCULEES, pas choisies a l oeil : meme teinte,
   assombrie jusqu au ratio WCAG voulu sur le fond #f4f2ec - 5.2 pour le texte
   courant (confort de lecture), 4.7 pour les accents colores (ils doivent rester
   reconnaissables comme couleur). Aucune n est sous 4.69.
   UN JETON PAR LITTERAL, meme quand deux se ressemblent (#8fa1b8 et #cbd8e6) :
   les fusionner aurait change le mode sombre, un effet qu il n a pas demande.
   CES JETONS SONT POUR LE TEXTE. Les fonds et les bordures gardent leurs
   litteraux : la meme couleur n a pas le meme role, et un fond clair en jour
   n est pas la version assombrie d un fond sombre.
   ATTENTION, ET LE PIEGE A MORDU EN ECRIVANT CECI : aucun accent grave dans ce
   commentaire. Le contenu part dans un litteral de gabarit, et un accent grave
   egare le referme - la regle est en tete de ce fichier, elle a quand meme ete
   oubliee une quatrieme fois. */
/* == LES VOILES DE SURFACE SONT DES JETONS AUSSI =============================
   Meme mesure, meme jour, autre moitie du defaut : 1 401 emplois de blanc
   translucide (rgba(255,255,255,x)) dans 89 fenetres. En mode sombre c est le
   bon geste - un voile clair pose sur du sombre donne une carte, une bordure,
   un survol. En mode JOUR, c est du blanc sur du creme : la bordure disparait,
   la carte n a plus de contour, et le bouton << Detacher >> flotte sans cadre
   (sa capture du 2026-09-04).
   AUCUN de ces 1 401 emplois n est du TEXTE : 520 fonds, 871 bordures. Un seul
   jeu de jetons suffit donc, sans ambiguite de role - c est ce qui rend la
   conversion mecanique sure.
   LES OPACITES SONT REGROUPEES EN BANDES (29 valeurs distinctes pour un meme
   geste : .05 et .055 ne se distinguent pas a l oeil). L ecart introduit en
   nuit ne depasse 0,03 - imperceptible - et l on passe de 29 decisions a neuf.
   EN JOUR, LE VOILE S INVERSE : rgba(15,23,42,x) un peu PLUS opaque que son
   equivalent de nuit. Un voile sombre sur du creme porte moins loin qu un voile
   clair sur du bleu nuit ; a opacite egale, la bordure de jour serait plus
   faible que celle de nuit.
   Aucun accent grave ici : ce commentaire part dans un litteral de gabarit. */
/* == LES FONDS DE SURFACE AUSSI, ET C EST UNE REPARATION ====================
   Troisieme famille du meme defaut, et celle-ci etait devenue URGENTE : en
   convertissant les couleurs de TEXTE en jetons (meme jour), j ai casse les
   CHAMPS DE SAISIE en mode jour. Un champ s ecrit
       input{background:var(--f-champ);color:var(--tx)}
   et en jour --tx vaut #1d2433 : texte fonce sur champ FONCE, ratio 1.16. On ne
   pouvait plus lire ce qu on tape. Avant ma passe c etait laid mais lisible
   (texte clair sur champ sombre) ; le jeton de texte seul a transforme un defaut
   d aspect en defaut d USAGE.
   LA LECON, ET ELLE VAUT POUR TOUTE CONVERSION EN JETONS : le texte et son FOND
   forment une PAIRE. Convertir l un sans l autre ne deplace pas le probleme, il
   l aggrave. On convertit donc les fonds neutres ici, et la paire redevient
   coherente dans les deux modes.

   ⚠ --tx-sur-accent NE S INVERSE PAS, et c est tout son role. Un texte pose sur
   un fond d ACCENT fixe (rouge #7f1d1d, violet #7c5cff, dore #8f6f42) doit rester
   CLAIR en jour comme en nuit : ce fond-la ne change pas, donc son texte ne doit
   pas changer non plus. Employer --tx-blanc a cet endroit le faisait devenir
   fonce en jour, donc illisible.
   ⚠ NE PAS CONVERTIR LES FONDS D ACCENT en jetons de surface : un rouge d alerte
   n a pas de version claire, il reste rouge.
   Aucun accent grave ici : le tout part dans un litteral de gabarit. */
${JETONS_NUIT}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);
  font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}

.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;
  padding:.6rem 1.1rem;border-bottom:1px solid var(--v08);
  background:linear-gradient(180deg,#131c2b,#0e1522)}
.tete h1{margin:0;font:700 .98rem/1.2 Georgia,serif}
.tete .sous{margin-left:auto;font-size:.73rem;color:var(--tx2)}

/* Fil des etapes : cliquable, et il dit ce qui est FAIT — pas ce qui est passe. */
.pas{flex:0 0 auto;display:flex;gap:.2rem;padding:.45rem 1.1rem;
  border-bottom:1px solid var(--v08);background:var(--f-pill);
  overflow-x:auto;scrollbar-width:none}
.pas::-webkit-scrollbar{display:none}
.pas button{flex:0 0 auto;font:inherit;font-size:.76rem;padding:.24rem .58rem;
  border-radius:7px;border:1px solid transparent;background:transparent;
  color:var(--tx2);cursor:pointer;white-space:nowrap}
.pas button:hover{color:var(--tx-bleute)}
.pas button.on{background:rgba(var(--or-rgb),.16);border-color:rgba(var(--or-rgb),.45);color:var(--tx-creme)}
.pas button.fait{color:var(--tx-ok)}
.pas .n{display:inline-block;min-width:1.05rem;text-align:center;font-variant-numeric:tabular-nums}

/* ⚠ LE CORPS NE DEFILE PAS. Une etape doit tenir dans la fenetre ; si elle
   deborde, c est qu il faut la couper en deux, pas ajouter une glissiere. */
.corps{flex:1 1 auto;min-height:0;padding:.9rem 1.1rem;overflow:hidden;display:flex}
.etape{display:none;flex:1 1 auto;min-height:0;flex-direction:column;gap:.7rem}
.etape.on{display:flex}

.carte{background:var(--f-carte);border:1px solid var(--v08);border-radius:11px;
  padding:.85rem .95rem;min-height:0;flex:0 0 auto}
/* « plein » : pour les cartes qui portent une LISTE, qui doit occuper la place
   disponible pour montrer le plus de lignes possible. Une carte ordinaire epouse
   son contenu — sinon quatorze jetons laissent quatre cents pixels de vide. */
.carte.plein{flex:1 1 auto;display:flex;flex-direction:column;min-height:0}
/* Une etape dont AUCUNE carte n est « plein » se tasse en haut au lieu de s etirer. */
.etape{justify-content:flex-start}
.carte h2{margin:0 0 .6rem;font-size:.72rem;text-transform:uppercase;
  letter-spacing:.09em;color:var(--tx2);font-weight:700}

.grille{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:.65rem .75rem}
.ch{display:flex;flex-direction:column;gap:.24rem;min-width:0}
.ch.large{grid-column:1/-1}
.ch label{font-size:.73rem;color:var(--tx2)}
.ch .req{color:var(--tx-or)}
input,select,textarea{font:inherit;color:var(--tx);background:var(--f-champ);
  border:1px solid var(--v16);border-radius:8px;padding:.38rem .55rem;
  width:100%;min-width:0}
input:focus,select:focus,textarea:focus{outline:none;border-color:var(--or)}
textarea{resize:none}
input.manque{border-color:#f87171}
input[type=checkbox]{width:auto}
.cases{display:flex;flex-wrap:wrap;gap:.4rem .85rem}
.cases label{display:inline-flex;align-items:center;gap:.35rem;font-size:.84rem;
  color:var(--tx);cursor:pointer}

button{font:inherit;cursor:pointer;border-radius:8px;padding:.36rem .8rem;
  border:1px solid var(--v16);background:var(--v05);
  color:var(--tx);transition:background .13s,border-color .13s}
button:hover:not(:disabled){background:var(--v10);border-color:var(--v30)}
button:disabled{opacity:.4;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#17202c;font-weight:600}
button.prim:hover:not(:disabled){background:var(--or-clair);border-color:var(--or-clair)}

.pied{flex:0 0 auto;display:flex;justify-content:space-between;align-items:center;
  gap:.6rem;padding:.55rem 1.1rem;border-top:1px solid var(--v08);
  background:transparent}
.msg{font-size:.79rem;color:var(--tx2);min-height:1.15em;flex:1 1 auto;min-width:0;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
.actions{flex:0 0 auto;display:flex;gap:.4rem}
/* (2026-12-27, sa capture) le message part en bulle et quitte le pied : sans lui, « space-between » jetait les boutons à GAUCHE. */
.pied>.actions{margin-left:auto}

/* Listes PAGINEES : hauteur fixe, jamais de glissiere. Le nombre de lignes est
   calcule par la fenetre selon la place reelle, pas devine a l avance. */
.liste{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:.3rem;overflow:hidden}
.liste .lg{display:flex;align-items:center;gap:.5rem;padding:.26rem .3rem;
  border-radius:6px;font-size:.86rem;cursor:pointer}
.liste .lg:hover{background:var(--v03)}
.liste .lg .fin{margin-left:auto;font-size:.72rem;color:var(--tx2);flex:0 0 auto}
.pagi{flex:0 0 auto;display:flex;align-items:center;gap:.5rem;padding-top:.5rem;
  margin-top:.35rem;border-top:1px solid var(--v08);font-size:.78rem;color:var(--tx2)}
.pagi button{padding:.2rem .55rem;font-size:.78rem}
.pagi button.pgf{min-width:2rem;padding:.15rem .5rem;font-size:1rem;line-height:1.1}
.pagi .pos{margin-left:auto}

.rech{display:flex;gap:.5rem;align-items:center;margin-bottom:.5rem;flex:0 0 auto}
.rech input{flex:1 1 auto}
.rech .cpt{flex:0 0 auto;font-size:.77rem;color:var(--tx2);white-space:nowrap}

.aide{font-size:.75rem;color:var(--tx2);line-height:1.45}
.vide{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;
  justify-content:center;text-align:center;color:var(--tx2);gap:.3rem}
.vide .gros{font-size:1rem;color:var(--tx)}

@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/*
 * Aides communes : traductions des refus du pont, et le moteur d'assistant.
 * ⚠ Une fenetre qui ne sait pas doit le DIRE. Un ecran muet sur un refus de
 * droit ressemble a une panne, et on cherche au mauvais endroit.
 */
/*
 * ⚠ CE BLOC EST A PART, ET C EST VOULU : toutes les fenetres n incluent PAS le
 * socle. << Imprimantes >>, << Affichage client >> et << Caisse >> sont des ecrans
 * d etat ou d operation, pas des assistants a etapes : leur imposer le moteur
 * d etapes aurait produit de faux assistants a une seule etape pour satisfaire une
 * uniformite. Elles ont pourtant TOUTES besoin de dire << il y a quelqu un >> —
 * la caisse plus que les autres, puisqu on y travaille des heures.
 * Recopier ce bloc dans chaque fenetre l aurait fait diverger au premier
 * ajustement, et une fenetre oubliee aurait continue de faire deconnecter son
 * usager sans qu on comprenne pourquoi.
 */
const JS_ACTIVITE = () => `
// ⚠⚠ << IL Y A QUELQU UN >> — CE BLOC EMPECHE DE DECONNECTER UNE PERSONNE AFFAIREE.
// Le minuteur d inactivite du site n ecoute que les evenements de SA page. Une
// fenetre native est un document separe : ses clics et ses frappes ne l atteignent
// jamais. Quelqu un qui saisit une fiche pendant vingt minutes etait donc traite
// comme absent depuis vingt minutes, et renvoye a l ecran de connexion — sans
// meme voir le decompte, qui s ouvrait DERRIERE cette fenetre. Signale par
// l utilisateur le 2026-08-07 : << je suis constamment deconnecte >>.
//
// ⚠ SUR DE VRAIS GESTES SEULEMENT, JAMAIS SUR UNE MINUTERIE. Un envoi periodique
// — l enregistrement automatique du brouillon part toutes les 5 secondes —
// maintiendrait la session ouverte toute la nuit, et le minuteur ne protegerait
// plus rien du tout. On n ecoute donc que clic, frappe et saisie.
//
// ⚠ ETRANGLE A 20 SECONDES. Le site se protege deja (une ecriture par 5 s au
// plus), mais chaque appel traverse le pont jusqu a la fenetre principale : le
// faire a chaque touche encombrerait ce passage pour rien. Vingt secondes restent
// tres en dessous des quinze minutes d inactivite tolerees.
var _derniereActivite = 0;
function signalerActivite(){
  var t = Date.now();
  if (t - _derniereActivite < 20000) return;
  _derniereActivite = t;
  // Sans rattrapage visible : si ce signal echoue, ce n est pas a l usager de le
  // savoir — au pire l avertissement d inactivite paraitra, ce qui est le
  // comportement d avant et non une panne nouvelle.
  try { var p = P.appeler('session:activite'); if (p && p.then) p.then(function(){}, function(){}); }
  catch (e) {}
}
// En phase de CAPTURE, pour que rien ne puisse l empecher d etre vu — un
// gestionnaire qui arrete la propagation ne doit pas faire passer son usager pour
// un absent.
document.addEventListener('mousedown', signalerActivite, true);
document.addEventListener('keydown', signalerActivite, true);
document.addEventListener('input', signalerActivite, true);
// L ouverture de la fenetre EST un geste : on le dit tout de suite, sinon les
// vingt premieres secondes ne compteraient pas.
signalerActivite();
`;

/*
 * ⚠ LE BANDEAU DE MESSAGE S EFFACE SEUL — UNE SEULE SOURCE POUR TOUTES LES
 * FENETRES.
 *
 * Le patron d origine n effacait que les SUCCES. Un avertissement comme
 * << Aucune photo trouvee sur une cle USB. >> restait donc au bas de la fenetre
 * POUR TOUJOURS, et l on finissait par le lire comme l etat courant de l ecran
 * plutot que comme le verdict d un geste fait cinq minutes plus tot. Releve par
 * l utilisateur le 2026-08-09, capture a l appui.
 *
 * ⚠ SAUF CE QUI EST EN COURS, et c est la seule exception. Un message qui se
 * termine par des points de suspension annonce un TRAVAIL, pas un resultat :
 * << Import 3 / 12 - robe.jpg... >>, << Isolation du vetement... >>. L effacer
 * au bout de cinq secondes ferait passer une operation longue pour une fenetre
 * inerte — exactement le contraire de ce qu on cherche.
 *
 * ⚠ ON N EFFACE QUE CE QU ON A ECRIT : si un autre message est arrive entre
 * temps, le minuteur ne touche a rien. Sans ce controle, un verdict tout frais
 * disparaitrait parce qu un message anterieur arrive a echeance.
 *
 * ⚠ POURQUOI ICI ET PAS DANS CHAQUE FENETRE : il y en a QUARANTE-DEUX, et la
 * regle etait deja ecrite quarante-deux fois, avec quatre variantes (4 s, 10 s,
 * aucune, et deux jeux de genres differents). En corriger une par une, c est en
 * oublier une.
 */
/* Le compagnon JS du plein écran. ⚠ IL N'EST PLUS À INCLURE À LA MAIN : il est
   joint à JS_DIRE, que les 78 fenêtres incluent (directement ou via JS_SOCLE).
   L'inclure une seconde fois redéclarerait ses fonctions.
   ⚠ szPleinReinit est appelé tout seul par l'observateur dès qu'il n'y a plus de
   surcouche — la classe de zoom vit sur <html>, pas sur la boîte. */
const JS_PLEIN = () => `
var _szPleinOn = false;
function szPleinEtat(){ return _szPleinOn; }
function szPleinBasculer(boite, bouton){
  _szPleinOn = !_szPleinOn;
  if (boite) boite.classList.toggle('sz-plein', _szPleinOn);
  // Une boîte DÉPLACÉE (szDeplacable) revient à sa place pour occuper la fenêtre.
  if (boite) { try { boite.style.translate = ''; } catch (e) {} }
  document.documentElement.classList.toggle('sz-zoom', _szPleinOn);
  if (bouton){
    bouton.textContent = _szPleinOn ? '${T('⤡ Réduire')}' : '${T('⛶ Plein écran')}';
    bouton.title = _szPleinOn ? '${T('Revenir à la taille normale')}' : '${T('Occuper toute la fenêtre')}';
  }
}
function szPleinReinit(){
  _szPleinOn = false;
  document.documentElement.classList.remove('sz-zoom');
}
`;

/* ⚠ LE MESSAGE PART D'ABORD DANS LA SURCOUCHE OUVERTE, ET SEULEMENT ENSUITE AU
   PIED DE LA FENÊTRE. Le pied est DERRIÈRE le voile : un avertissement de saisie
   s'y affichait tout en bas, hors du champ de vision, sous le panneau qu'on est
   justement en train de remplir (signalé le 2026-08-13, capture à l'appui, sur
   l'assistant des incidents — mais le défaut valait pour TOUTES les fenêtres).
   ⚠ Le repli sur `#msg` est passé APRÈS : il sortait par `return` quand la
   fenêtre n'a pas de pied, ce qui aurait sauté aussi le routage. */
/* ══ szTd — LE VOCABULAIRE DU SITE, TRADUIT A L AFFICHAGE (2026-09-25) ══════
   Voir src/vocabulaire-site.js. Pose dans JS_DIRE, donc dans les 100 fenetres
   qui le chargent. En francais la table est VIDE : szTd rend le texte tel quel.
   ⚠ A N EMPLOYER QUE SUR CE QUI S AFFICHE — jamais sur une valeur qui repart. */
const VOCAB_SITE = require('../vocabulaire-site.js');
const JS_TD = () => 'var SZ_TD = ' + JSON.stringify(LANGUE.langueCourante() === 'en' ? VOCAB_SITE : {}) + ';'
  + 'function szTd(t){ if (t == null) return ""; var s = String(t);'
  + ' return Object.prototype.hasOwnProperty.call(SZ_TD, s) ? SZ_TD[s] : s; }';
const JS_DIRE_BASE = () => JS_TD() + `
var _szDireT = null;
/* (2026-11-25) LES ERREURS EN BULLE — sa demande : « l'affichage des erreurs à revoir, plus moderne que l'affichage dans
   le bas des modules ; une bulle moderne qui nous amène là où nous devons corriger, tout en affichant l'erreur — partout
   dans l'application ». Une erreur (genre 'err') s'affiche dans une BULLE flottante ; son bouton « Corriger » mène à la
   CIBLE : szDire(texte, 'err', cible) — un élément, son id, ou une fonction (qui ouvre la bonne étape et peut rendre
   l'élément). Sans cible : le premier champ marqué invalide de la fenêtre (aria-invalid, :invalid, .invalide).
   ⚠ Le pied garde le texte (lecteurs d'écran, bancs), mais ne l'affiche plus en rouge : la bulle le dit. */
var _szBulleT = null;
function _szCibleEl(c){
  if (!c) return null;
  if (typeof c === 'string') return document.getElementById(c) || (function(){ try { return document.querySelector(c); } catch (e) { return null; } })();
  return (c && c.nodeType === 1) ? c : null;
}
function _szVisible(el){ return !!(el && el.getClientRects && el.getClientRects().length); }
function _szCibleAuto(){
  var l = document.querySelectorAll('[aria-invalid="true"],.invalide,input:invalid,select:invalid,textarea:invalid');
  for (var i = 0; i < l.length; i++) if (_szVisible(l[i]) && !l[i].closest('#sz-bulle')) return l[i];
  return null;
}
function _szAller(cible){
  var el = null;
  if (typeof cible === 'function') { try { el = _szCibleEl(cible()); } catch (e) {} }
  else el = _szCibleEl(cible);
  if (!el) el = _szCibleAuto();
  if (!el) return;
  setTimeout(function(){
    try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
    var f = /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(el.tagName) ? el : el.querySelector('input:not([type=hidden]),select,textarea,button');
    if (f) { try { f.focus({ preventScroll: true }); } catch (e) {} }
    el.classList.remove('sz-a-corriger'); void el.offsetWidth; el.classList.add('sz-a-corriger');
    setTimeout(function(){ el.classList.remove('sz-a-corriger'); }, 2600);
  }, typeof cible === 'function' ? 220 : 0);
}
function szBulleFermer(){
  var b = document.getElementById('sz-bulle'); if (!b) return;
  clearTimeout(_szBulleT); b.classList.remove('on');
  setTimeout(function(){ if (!b.classList.contains('on')) b.hidden = true; }, 220);
}
/* (2026-11-26) La bulle ne se pose JAMAIS sur un contrôle : si, en bas, elle couvre un bouton ou un champ visible (le pied
   d'une boîte de dialogue), elle monte en haut de la fenêtre. */
function _szBulleLibre(b){
  try {
    var r = b.getBoundingClientRect();
    var l = document.querySelectorAll('button,input:not([type=hidden]),select,textarea,a[href],[role=button]');
    for (var i = 0; i < l.length; i++) {
      var e = l[i]; if (b.contains(e) || !_szVisible(e)) continue;
      var q = e.getBoundingClientRect();
      if (q.width < 2 || q.height < 2) continue;
      if (q.left < r.right - 2 && q.right > r.left + 2 && q.top < r.bottom + 4 && q.bottom > r.top - 4) { b.classList.add('haut'); return; }
    }
  } catch (x) {}
}
function szBulle(t, cible){
  var b = document.getElementById('sz-bulle');
  if (!b) {
    b = document.createElement('div'); b.id = 'sz-bulle'; b.setAttribute('role', 'alert'); b.hidden = true;
    b.innerHTML = '<span class="sz-bi" aria-hidden="true">!</span><span class="sz-bt"></span>'
      + '<button type="button" class="sz-bc">${T("Corriger")}</button>'
      + '<button type="button" class="sz-bx" aria-label="${T("Fermer")}" title="${T("Fermer")}">×</button>';
    document.body.appendChild(b);
    b.querySelector('.sz-bx').onclick = szBulleFermer;
    b.onmouseenter = function(){ clearTimeout(_szBulleT); };
    b.onmouseleave = function(){ clearTimeout(_szBulleT); _szBulleT = setTimeout(szBulleFermer, 4000); };
  }
  b.querySelector('.sz-bt').textContent = t;
  var a = cible || _szCibleAuto();
  var bc = b.querySelector('.sz-bc');
  bc.hidden = !a;
  bc.onclick = function(){ szBulleFermer(); _szAller(a); };
  b.hidden = false; b.classList.remove('haut'); void b.offsetWidth; b.classList.add('on');
  _szBulleLibre(b);
  /* Une boîte qui se dessine APRÈS l'erreur (Véhicules : la liste NHTSA échoue pendant l'ouverture) n'avait pas
     encore ses boutons : on regarde encore une fois, puis une dernière. */
  setTimeout(function(){ if (b.classList.contains('on') && !b.classList.contains('haut')) _szBulleLibre(b); }, 80);
  setTimeout(function(){ if (b.classList.contains('on') && !b.classList.contains('haut')) _szBulleLibre(b); }, 400);
  clearTimeout(_szBulleT); _szBulleT = setTimeout(szBulleFermer, 9000);
}
function szDire(texte, genre, cible){
  var t = texte == null ? '' : String(texte);
  /* (2026-12-01) « Erreur inattendue (pas_encore_natif) » : une opération que l'application autonome ne sait pas encore faire
     sans la page. Ce n'est pas une erreur à corriger : une phrase claire, sans la bulle rouge ni son bouton « Corriger ». */
  if (t.indexOf('pas_encore_natif') >= 0) { t = '${T("Cette action n’est pas encore disponible dans l’application autonome.")}'; genre = ''; }
  /* (2026-11-27) Le dernier message, retenu pour la fenetre mere quand cette page est une boite (szBoite). */
  try { if (t) window.__szDernierDire = { message: t, type: String(genre || ''), t: Date.now() }; } catch (e) {}
  var bulle = genre === 'err' && !!t;
  if (bulle) szBulle(t, cible);
  else if (genre === 'bon') szBulleFermer();   // un succès efface l'erreur d'avant
  szDireSurcouche(bulle ? '' : t, genre);
  var m = document.getElementById('msg');
  if (!m) return;
  m.textContent = t;
  m.className = 'msg' + (genre ? ' ' + genre : '');
  if (t) m.setAttribute('data-passe', '1'); else m.removeAttribute('data-passe');   // un message qui PASSE : il flotte (CSS_JOUR, .pied)
  clearTimeout(_szDireT);
  if (!t) return;
  if (t.charAt(t.length - 1) === '…' || t.slice(-3) === '...') return;
  _szDireT = setTimeout(function(){
    var m2 = document.getElementById('msg');
    if (m2 && m2.textContent === t) { m2.textContent = ''; m2.className = 'msg'; m2.removeAttribute('data-passe'); }
    szDireSurcouche('', '');
  }, 5000);
}
`;

/* ── LE PLEIN ÉCRAN S'INSTALLE TOUT SEUL, DANS TOUTES LES FENÊTRES ───────────
   Il l'a demandé « pour tous les assistants ou fenêtres ». Il y a 78 fenêtres et
   leurs surcouches n'ont PAS la même structure : `.voile > .boite` pour la
   plupart, `.sur > .boite` pour les plus récentes, `.asst > .bo` pour la
   photothèque, et l'en-tête est tantôt une barre `.tt`, tantôt un simple `h3`.
   Poser un bouton à la main dans chacune, c'était 22 modifications à refaire à
   chaque nouvelle surcouche — et une oubliée ne se voit pas.

   On observe donc le document : dès qu'une surcouche paraît, elle reçoit son
   bouton. Une surcouche écrite demain l'aura sans que personne y pense.

   ⚠ ON RETIRE LE ZOOM DÈS QU'IL N'Y A PLUS DE SURCOUCHE. La classe vit sur
   <html>, et la plupart des fenêtres retirent leur voile sans rien nous dire :
   sans ce filet, la fenêtre entière resterait en gros caractères après la
   fermeture, sans rien pour l'expliquer. */
const JS_PLEIN_AUTO = () => `
var SZ_VOILES = '.voile,.sur,.asst';
function _szVoileVisible(){
  var l = document.querySelectorAll(SZ_VOILES);
  for (var i = 0; i < l.length; i++){
    if (l[i].getClientRects().length) return l[i];
  }
  return null;
}
function _szBoite(v){
  return v.querySelector('.boite') || v.querySelector('.bo') || v.firstElementChild;
}
/* Le message dans la surcouche. Si la fenêtre a DÉJÀ sa propre zone (.msgsur),
   on n'y touche pas : elle sait mieux que nous où le poser. */
function szDireSurcouche(t, genre){
  var v = _szVoileVisible(); if (!v) return;
  var b = _szBoite(v); if (!b) return;
  if (b.querySelector('.msgsur')) return;
  var z = v.querySelector('.sz-msgauto');
  if (!z){
    if (!t) return;
    z = document.createElement('div');
    v.appendChild(z);   // dans le voile, pas dans la boite : il flotte, la boite ne bouge pas
  }
  z.textContent = t || '';
  z.className = 'sz-msgauto' + (genre ? ' ' + genre : '');
  z.style.display = t ? '' : 'none';
}
function _szPoserBouton(v){
  /* ⚠⚠ UNE FENETRE PEUT DIRE NON, ET C EST UNE VRAIE REPONSE. Le bouton se pose
     TOUT SEUL sur chaque fenetre — ce qui est bien, sauf quand il n a aucun sens.
     Sur la confirmation de deconnexion (560 x 340, non redimensionnable), il
     proposait d << occuper toute la fenetre >> a une carte qui la remplit deja.
     Ses mots, 2026-09-12 : << le mode plein ecran n est pas necessaire pour
     cette derniere >>.
     ⚠ Le refus se declare sur la RACINE de la page (data-sans-plein) plutot que
     par une liste de fenetres tenue ici : une liste vieillirait a la premiere
     fenetre ajoutee, et c est la fenetre qui sait si le plein ecran a un sens
     chez elle. */
  try { if (document.documentElement.hasAttribute('data-sans-plein')) return; } catch (e) {}
  if (v.getAttribute('data-szplein') === '1') return;
  var b = _szBoite(v); if (!b) return;
  v.setAttribute('data-szplein', '1');
  // La fenêtre a posé le sien (incidents, sauvegarde) : on la laisse faire.
  if (b.querySelector('.sz-btnplein')) return;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sz-btnplein';
  btn.textContent = '${T("⛶ Plein écran")}';
  btn.title = '${T("Occuper toute la fenêtre")}';
  var tt = b.querySelector('.tt');
  /* UNE RANGÉE DÉSIGNÉE (2026-10-14, sa capture : « le plein écran arrive par-dessus » la croix de l inspecteur
     des photos). Une boîte qui a sa propre rangée de titre sans être une « .tt » la marque « sz-plein-ici » : le
     bouton s y range AVANT son premier bouton (la croix reste au bord), au lieu de flotter au coin par-dessus. */
  var ici = b.querySelector('.sz-plein-ici');
  if (ici) {
    var premier = ici.querySelector('button');
    /* (2026-11-27) « premier » n est pas toujours un enfant DIRECT de « ici » (inspecteur de Photos) : on l insere chez son parent. */
    if (premier && premier.parentNode) premier.parentNode.insertBefore(btn, premier); else ici.appendChild(btn);
  }
  else if (tt) {
    /* ⚠ AVANT LES BOUTONS DEJA LA, ET TOUS A DROITE (2026-10-04). Pose en
       dernier dans une barre en << space-between >>, il repoussait le << Fermer >>
       de la fenetre AU MILIEU de l en-tete (Pages, sa planche). Il se range
       maintenant avant le premier element qui n est pas le titre, et c est lui
       qui porte la marge automatique. */
    var apres = null;
    for (var k = 0; k < tt.children.length; k++) {
      if (!/^H[1-6]$/.test(tt.children[k].tagName)) { apres = tt.children[k]; break; }
    }
    btn.style.marginLeft = 'auto';
    if (apres) { tt.insertBefore(btn, apres); try { apres.style.marginLeft = '0'; } catch (e) {} }
    else tt.appendChild(btn);
  }
  else {
    // Pas de barre d'en-tête : on le pose en surimpression au coin, et on
    // RÉSERVE la place à droite du titre — sinon un titre long passe dessous.
    btn.className = 'sz-btnplein flottant';
    try { if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; } catch(e){}
    var h = b.querySelector('h1,h2,h3');
    if (h) h.style.paddingRight = '8rem';
    b.appendChild(btn);
  }
  btn.onclick = function(){ szPleinBasculer(b, btn); };
}
/* ── TOUTE BOÎTE SE DÉPLACE PAR SON EN-TÊTE (2026-11-22, sa demande : « toutes les fenêtres de ce genre
   devraient être déplaçables ») ── Posé ici, sur CHAQUE surcouche (.voile, .sur, .asst), comme le plein
   écran : une boîte écrite demain se déplacera sans que personne y pense.
   La poignée : la bande du haut de la boîte (64 px), hors des boutons, champs, liens et listes — le titre,
   la barre « .tt », l espace autour. Le déplacement est un « translate » (la mise en page de la boîte ne
   bouge pas), borné pour que la boîte ne sorte jamais de la fenêtre. Double-clic sur l en-tête : elle
   revient au centre. En plein écran, rien ne bouge. */
function _szDeplacable(v){
  if (v.getAttribute('data-szdepl') === '1') return;
  var b = _szBoite(v); if (!b) return;
  v.setAttribute('data-szdepl', '1');
  var INTER = ['button', 'input', 'select', 'textarea', 'a', 'label', 'summary', '[contenteditable]', '[role=button]', '[role=switch]', 'video', 'canvas', '.sz-sans-depl'].join(',');
  function poignee(ev){
    if (b.classList.contains('sz-plein')) return false;
    var t = ev.target;
    if (!t || !t.closest || t.closest(INTER)) return false;
    var r = b.getBoundingClientRect();
    return (ev.clientY - r.top) <= 64;
  }
  var dep = null;
  b.addEventListener('pointermove', function(ev){
    if (dep) return;
    b.style.cursor = poignee(ev) ? 'move' : '';
  });
  b.addEventListener('pointerleave', function(){ if (!dep) b.style.cursor = ''; });
  b.addEventListener('pointerdown', function(ev){
    if (ev.button !== 0 || !poignee(ev)) return;
    var cur = String(b.style.translate || '').split(' ');
    var tx = parseFloat(cur[0]) || 0, ty = parseFloat(cur[1]) || 0;
    var r = b.getBoundingClientRect();
    dep = { x: ev.clientX, y: ev.clientY, tx: tx, ty: ty, l: r.left - tx, t: r.top - ty, w: r.width, h: r.height };
    try { b.setPointerCapture(ev.pointerId); } catch (e) {}
    document.documentElement.style.userSelect = 'none';
    ev.preventDefault();
  });
  b.addEventListener('pointermove', function(ev){
    if (!dep) return;
    var W = window.innerWidth, H = window.innerHeight;
    var nx = dep.tx + ev.clientX - dep.x, ny = dep.ty + ev.clientY - dep.y;
    // Bornée : au moins 80 px de la boîte et toute sa poignée restent dans la fenêtre.
    nx = Math.max(80 - dep.l - dep.w, Math.min(nx, W - 80 - dep.l));
    ny = Math.max(-dep.t, Math.min(ny, H - 48 - dep.t));
    b.style.translate = Math.round(nx) + 'px ' + Math.round(ny) + 'px';
  });
  function fin(ev){
    if (!dep) return;
    dep = null;
    try { b.releasePointerCapture(ev.pointerId); } catch (e) {}
    document.documentElement.style.userSelect = '';
  }
  b.addEventListener('pointerup', fin);
  b.addEventListener('pointercancel', fin);
  b.addEventListener('dblclick', function(ev){ if (poignee(ev)) b.style.translate = ''; });
}
var _szAutoEnCours = false;
/* ── LES « ACTIVER » EN INTERRUPTEUR, PARTOUT (2026-10-04) ────────────────
   Sa consigne : relooking 2026 de TOUTES les fenetres. Une vingtaine ont leur
   oui/non en case a cocher posee en premier dans un label de classe bascule.
   On pose le curseur juste apres la case (qui reste dessous, meme id, meme
   .checked : lecture, brouillons et enregistrement ne changent pas) et la
   classe .sz-inter-mini. ⚠ Seulement quand la case est le PREMIER enfant du
   label : un autre montage n est pas le meme objet. */
function _szInterAuto(){
  // Les noms de classes des fenetres (des noms de code, pas du texte).
  var sel = ['bascule', 'actif', 'auto'].map(function(c){ return 'label.' + c + ':not(.sz-inter-mini):not(.sz-inter)'; }).join(',');
  var l = document.querySelectorAll(sel);
  for (var i = 0; i < l.length; i++) {
    var lb = l[i], c = lb.firstElementChild;
    if (!c || c.tagName !== 'INPUT' || c.type !== 'checkbox') continue;
    var g = document.createElement('span'); g.className = 'sz-inter-g'; g.setAttribute('aria-hidden', 'true');
    c.insertAdjacentElement('afterend', g);
    c.setAttribute('role', 'switch');
    lb.classList.add('sz-inter-mini');
  }
}
function _szAutoPasse(){
  _szAutoEnCours = false;
  try { _szInterAuto(); } catch (e) {}
  var l = document.querySelectorAll(SZ_VOILES);
  for (var i = 0; i < l.length; i++) { _szPoserBouton(l[i]); try { _szDeplacable(l[i]); } catch (e) {} }
  if (!l.length && szPleinEtat()) szPleinReinit();
}
function szPleinAuto(){
  if (window._szPleinAutoOn) return;
  window._szPleinAutoOn = true;
  _szAutoPasse();
  // Différé : un écran qui se redessine produit des centaines de mutations, et
  // il n'y a aucune raison de reparcourir le document pour chacune.
  try {
    new MutationObserver(function(){
      if (_szAutoEnCours) return;
      _szAutoEnCours = true;
      setTimeout(_szAutoPasse, 0);
    }).observe(document.body, { childList: true, subtree: true });
  } catch(e){}
}
szPleinAuto();
`;

/* ── LE PLEIN ÉCRAN DE LA FENÊTRE ELLE-MÊME ──────────────────────────────────
   ⚠⚠ CE N'EST PAS LE MÊME PLEIN ÉCRAN QUE CELUI DE #28, ET C'EST TOUT LE POINT.
   L'installateur ci-dessus (JS_PLEIN_AUTO) équipe les SURCOUCHES : il fait
   remplir la fenêtre par une boîte qui flottait au milieu. Il ne peut rien pour
   une fenêtre dont l'assistant EST la page — « Préparation de commande » n'a
   aucune surcouche à agrandir, donc aucun bouton n'y paraissait jamais. Le
   défaut a été signalé là, mais il valait pour 82 fenêtres sur 84.

   Le vrai plein écran de fenêtre existait déjà (szPont.pleinEcran →
   `fenetre:pleinecran` → setFullScreen), et DEUX fenêtres seulement l'offraient :
   produit.js et photos.js, chacune avec son bouton écrit à la main. On le pose
   donc ici, une fois, pour toutes celles qui ont une barre de titre.

   ⚠ LE LIBELLÉ SE SYNCHRONISE SUR LA CLASSE, PAS SUR NOS CLICS. La coquille pose
   « sz-zoom-fen » sur <html> quand la fenêtre entre en plein écran, par quelque
   chemin que ce soit (notre bouton, le menu, la touche du système). Un bouton qui
   ne suivrait que ses propres clics mentirait dès que l'utilisateur sort du plein
   écran autrement. On observe donc la classe.
   ⚠ ET L'ÉTAT RENDU PAR LA COQUILLE PASSE EN PREMIER : la classe arrive par un
   aller-retour, un instant plus tard. Sans cela le bouton clignoterait à l'envers.

   ⚠ AUCUN BOUTON MORT : sans szPont.pleinEcran (coquille antérieure à 1.19.0,
   ou page ouverte dans un navigateur), on ne pose rien du tout. Un bouton qui
   reste là sans rien faire est un défaut qu'on ne peut pas diagnostiquer. */
const JS_FENPLEIN = () => `
function _szFenEtat(){ return document.documentElement.classList.contains('sz-zoom-fen'); }
function _szFenLibelle(b, on){
  if (on === undefined) on = _szFenEtat();
  b.textContent = on ? '⤡' : '⛶';
  b.title = on ? '${T("Quitter le plein écran")}' : '${T("Plein écran — toute la fenêtre")}';
}
function szFenPleinPoser(){
  var t = document.querySelector('.tete');
  if (!t) return;
  // Déjà posé, ou la fenêtre a le sien (produit.js) : on ne double pas.
  if (t.querySelector('[data-szfen]') || t.querySelector('#btn-fs')) return;
  if (!window.szPont || !window.szPont.pleinEcran) return;
  var b = document.createElement('button');
  b.type = 'button';
  b.className = 'sz-btnfen';
  b.setAttribute('data-szfen', '1');
  _szFenLibelle(b);
  b.onclick = function(){
    window.szPont.pleinEcran().then(function(etat){
      if (etat === null) return;          // la coquille n'a pas répondu
      _szFenLibelle(b, etat);
    });
  };
  t.appendChild(b);
  try {
    new MutationObserver(function(){ _szFenLibelle(b); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  } catch(e){}
}
szFenPleinPoser();
document.addEventListener('DOMContentLoaded', szFenPleinPoser);
`;

/* Ce que les fenêtres reçoivent réellement sous le nom `JS_DIRE` : le message,
   le plein écran des surcouches et son installateur, et le plein écran de la
   fenêtre. Elles n'ont RIEN à changer — c'est tout l'intérêt de le brancher ici
   plutôt que dans chacune. */
/* ══ CADENAS SUR LES LIGNES D UNE LISTE (#22) ═══════════════════════════════
   Signale avec capture : la fiche client OUVERTE disait bien << verrouillee
   par broubob >>, mais la LIGNE dans la liste ne montrait rien — un collegue
   devait cliquer pour decouvrir que la fiche etait prise. L information
   existait ; elle n etait simplement pas la ou l on regarde.

   #38 avait fait ce travail pour le seul tableau de bord. Il est ici pour que
   TOUTE liste en herite, sans le reinventer — et pour qu il n y ait qu un
   endroit a corriger.

   Usage dans une fenetre de liste :
     1. dans chaque ligne :  szVerrouCase('users', u.id)
     2. une fois, au demarrage :  szVerrousSuivre(['users'])
     3. apres chaque redessin :  szVerrousPeindre()

   ⚠ ON NE REDESSINE JAMAIS LA LISTE POUR UN CADENAS. Le sondage repeint les
   seules cases concernees : pas de clignotement, pas de perte de focus, pas de
   selection perdue pendant qu on tape. C est la regle du temps reel du projet.
   ⚠ Le minuteur s arrete a `pagehide` : une vue ancree dechargee laisserait
   sinon un sondage vivant pour rien.                                        */
/* ⚠⚠ REFAIT LE 2026-09-08, SUR SA DEMANDE : << un systeme de cadenas VISIBLE
   avec zone de survol qui indique la personne qui est dans la fiche pour voir
   directement >>.
   Ce qu il y avait : un emoji de 0,8 rem, sans fond, dont le NOM n etait que
   dans l attribut title. Trois defauts, un par mot de sa demande :
   • PAS VISIBLE — un caractere de la taille du texte, sans cadre, dans une
     colonne pleine de texte. On ne le trouve que si on le cherche.
   • LE NOM NE SE VOIT PAS — il fallait survoler pour savoir QUI. Sa demande dit
     << pour voir directement >> : le nom est donc ECRIT.
   • LA ZONE DE SURVOL ETAIT L EMOJI — viser douze pixels a la souris est un
     exercice d adresse. C est la pastille entiere maintenant.
   ⚠ AMBRE ET PAS ROUGE : une fiche tenue par un collegue n est pas une erreur,
   c est un etat d attente. Le rouge ferait chercher une panne.
   ⚠ << mine >> (je la tiens moi-meme) reste DISTINCT : meme forme, teinte or.
   Confondre les deux ferait croire a un conflit la ou il n y en a pas.
   ⚠ max-width sur le nom : un nom long ne doit pas pousser les colonnes du
   tableau. Le survol donne toujours le nom entier. */
const CSS_VERROUS = `
.cadslot{display:inline}
.cad{display:inline-flex;align-items:center;gap:.25em;margin-left:.4em;
  padding:.05em .5em .05em .4em;border-radius:99px;cursor:help;vertical-align:middle;
  font-size:.7rem;font-weight:600;line-height:1.5;white-space:nowrap;
  background:rgba(217,119,6,.16);border:1px solid rgba(217,119,6,.42);color:var(--tx-att);
  -webkit-user-select:none;user-select:none}
.cad .cadn{max-width:11ch;overflow:hidden;text-overflow:ellipsis}
.cad.mine{background:rgba(var(--or-rgb),.16);border-color:rgba(var(--or-rgb),.45);color:var(--tx-or)}
/* Mode jour : l ambre translucide sur du blanc perd son fond, et le texte clair
   devient illisible. On fonce les deux — valeurs du meme registre que les
   autres pastilles de ce projet. */
html.jour .cad{background:rgba(180,120,10,.13);border-color:rgba(180,120,10,.4);color:#6f4a00}
html.jour .cad.mine{background:rgba(140,100,45,.12);border-color:rgba(140,100,45,.4);color:#5c451c}
`;

const JS_VERROUS = () => `
var _szVerrous = {};      // { 'portee|id': { par, mine, depuis } }
var _szVerrousT = null;
var _szVerrousP = [];

/* Le cadenas, en SVG monochrome plutot qu en emoji (2026-09-08). Meme facture
   que la table ICO du socle : 24x24, trait 1,75, bouts arrondis, currentColor —
   donc il prend la couleur de la pastille et suit le mode jour comme le mode
   nuit. Un emoji gardait son dessin et ses couleurs quel que soit le theme, et
   changeait de forme d un systeme a l autre.
   aria-hidden : le nom est ecrit a cote, et la pastille porte deja son
   aria-label. Sans ca, le lecteur d ecran annoncerait l image EN PLUS du texte. */
var SZ_CAD_SVG = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none"'
  + ' stroke="currentColor" stroke-width="1.75" stroke-linecap="round"'
  + ' stroke-linejoin="round" aria-hidden="true" focusable="false"'
  + ' style="flex:0 0 auto;display:block">'
  + '<rect x="4.5" y="10.5" width="15" height="10" rx="2"></rect>'
  + '<path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"></path></svg>';

function szVerrouCase(portee, id){
  return '<span class="cadslot" data-cad="' + String(portee) + '|' + String(id == null ? '' : id) + '"></span>';
}

function _szVerrouInner(cle){
  var v = _szVerrous[cle];
  if (!v) return '';
  var qui = v.mine ? '${T('Vous')}' : (v.par || '${T("un autre utilisateur")}');
  var t = v.mine
    ? ('${T("Vous tenez cette fiche en modification")}' + (v.depuis ? ' — ' + v.depuis : ''))
    /* ⚠ LA CLAUSE FINALE A SA PROPRE ENTREE, et c est licite : elle vient
       APRES un « · », elle ne depend ni du nom ni de la date qui la precedent,
       et son ordre ne change pas d une langue a l autre. Ce n est pas un
       morceau de phrase decoupe — c est une phrase de plus.
       ⚠ Elle etait le texte francais le plus repandu du parc : 98 fenetres. */
    : ('${T("En traitement par")} ' + qui + (v.depuis ? ' — ' + v.depuis : '')
       + ' ${T("· vous seriez en lecture seule")}');
  var e = function(s){ return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  /* role=img + aria-label : une pastille n est pas un texte qu un lecteur
     d ecran lit tout seul, et sans role il epellerait le dessin. Le title sert
     la souris, l aria-label sert la voix — les deux disent la meme chose. */
  return '<span class="cad' + (v.mine ? ' mine' : '') + '" role="img"'
    + ' title="' + e(t) + '" aria-label="' + e(t) + '">'
    + SZ_CAD_SVG + '<span class="cadn">' + e(qui) + '</span></span>';
}

function szVerrousPeindre(){
  var s = document.querySelectorAll('.cadslot');
  for (var i = 0; i < s.length; i++){
    s[i].innerHTML = _szVerrouInner(s[i].getAttribute('data-cad'));
  }
}

function szVerrousLire(){
  if (!_szVerrousP.length) return;
  if (!window.szPont || !window.szPont.appeler) return;
  var p;
  try { p = window.szPont.appeler('verrous:liste', _szVerrousP); }
  catch (e) { return; }
  if (!p || typeof p.then !== 'function') return;
  p.then(function(r){
    if (!r || !r.ok || !r.portees) return;
    var n = {};
    for (var portee in r.portees){
      if (!Object.prototype.hasOwnProperty.call(r.portees, portee)) continue;
      var ids = r.portees[portee];
      for (var id in ids){
        if (Object.prototype.hasOwnProperty.call(ids, id)) n[portee + '|' + id] = ids[id];
      }
    }
    _szVerrous = n;
    szVerrousPeindre();
  }).catch(function(){});
}

function szVerrousSuivre(portees){
  _szVerrousP = (portees || []).slice();
  if (_szVerrousT) return;
  szVerrousLire();
  _szVerrousT = setInterval(szVerrousLire, 3000);
}

window.addEventListener('pagehide', function(){
  if (_szVerrousT) { clearInterval(_szVerrousT); _szVerrousT = null; }
});
`;

/* ══ LE BANDEAU DE TRAITEMENT, DANS TOUTES LES FENETRES (#27) ═══════════════
   Sa demande, mot pour mot : << le traitement doit pouvoir me suivre dans
   differents modules dans l application, autrement dit quand ses un traitement
   sa doit etre au premier plan >>.

   Le moteur vit dans la page principale ; ce bandeau n est qu un temoin. Il
   est pose ICI, dans le socle, pour qu AUCUNE fenetre n ait a y penser : un
   ecran ajoute demain l aura sans rien faire.

   ⚠ IL NE PARAIT QUE QUAND IL Y A QUELQUE CHOSE A DIRE. Une barre permanente
   qui annonce << rien en cours >> n apprend rien et vole de la place a chaque
   ecran. Pas de lot en marche : rien du tout.
   ⚠ IL NE SONDE PAS TANT QUE LA FENETRE EST CACHEE (document.hidden) : vingt
   fenetres ouvertes qui interrogent toutes les deux secondes, c est dix appels
   par seconde pour un temoin que personne ne regarde.
   ⚠ IL NE FAIT QUE MONTRER. Mettre en pause ou arreter se fait dans le Studio,
   ou l on voit CE QU ON arrete. Un bouton d arret sur un bandeau minuscule,
   au-dessus d un ecran sans rapport, est une facon de detruire un travail de
   500 photos par megarde.                                                    */
const CSS_LOTS = `
.sz-lots{position:fixed;left:0;right:0;bottom:0;z-index:60;display:flex;align-items:center;
  gap:.6rem;padding:.3rem .8rem;font-size:.76rem;color:var(--tx-creme);
  background:linear-gradient(180deg,var(--f-bande),var(--f-carte2));
  border-top:1px solid rgba(var(--or-rgb),.45);box-shadow:0 -4px 14px rgba(0,0,0,.35)}
.sz-lots .nom{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:16rem}
.sz-lots .jauge{flex:1 1 auto;min-width:4rem;height:.42rem;border-radius:99px;
  background:var(--v12);overflow:hidden}
.sz-lots .jauge i{display:block;height:100%;background:var(--or);transition:width .3s}
.sz-lots .cpt{white-space:nowrap;font-variant-numeric:tabular-nums}
.sz-lots .file{white-space:nowrap;color:var(--tx2)}
/* ⚠⚠ IL RECOUVRAIT LE BAS DE CHAQUE FENETRE. Le bandeau est en position FIXE :
   il ne pousse rien, il passe par-dessus. Dans le Studio il masquait a moitie
   << Generer en pleine qualite >> — le bouton qui depense — et ailleurs la
   derniere ligne d une liste. On lui reserve donc sa hauteur, et seulement
   quand il est la : la classe est posee a sa creation et retiree avec lui. */
html.sz-lots-on body{padding-bottom:1.9rem}
html.jour .sz-lots{background:linear-gradient(180deg,#fbf8f2,#f2ece1);color:#3a2f20;
  border-top-color:rgba(143,111,66,.5)}
html.jour .sz-lots .jauge{background:rgba(0,0,0,.1)}
html.jour .sz-lots .file{color:#6b5c47}
`;

const JS_LOTS = () => `
var _szLotsT = null, _szLotsEl = null;

function _szLotsPeindre(r){
  var actif = r && r.ok && r.resume;
  if (!actif) {
    if (_szLotsEl && _szLotsEl.parentNode) { _szLotsEl.parentNode.removeChild(_szLotsEl); _szLotsEl = null; }
    document.documentElement.classList.remove('sz-lots-on');
    return;
  }
  if (!_szLotsEl) {
    _szLotsEl = document.createElement('div');
    _szLotsEl.className = 'sz-lots';
    document.body.appendChild(_szLotsEl);
  }
  // La place qu il occupe, reservee tant qu il est la (voir CSS_LOTS).
  document.documentElement.classList.add('sz-lots-on');
  var s = r.resume;
  var pct = s.total ? Math.round((s.fait / s.total) * 100) : 0;
  /* ⚠ « en file » suit un NOMBRE : le mot seul se traduit, le nombre reste une
     donnee. L autre texte le plus repandu du parc — 98 fenetres, lui aussi. */
  var enFile = s.enFile ? ('<span class="file">+ ' + s.enFile + ' ${T("en file")}</span>') : '';
  _szLotsEl.innerHTML = '<span>⚙</span>'
    + '<span class="nom">' + String(s.nom || 'Traitement').replace(/[&<>"]/g, '') + '</span>'
    + '<span class="jauge"><i style="width:' + pct + '%"></i></span>'
    + '<span class="cpt">' + s.fait + ' / ' + s.total + '</span>' + enFile;
}

function _szLotsLire(){
  if (document.hidden) return;
  if (!window.szPont || !window.szPont.appeler) return;
  var p;
  try { p = window.szPont.appeler('lots:etat'); } catch (e) { return; }
  if (!p || typeof p.then !== 'function') return;
  p.then(_szLotsPeindre).catch(function(){});
}

function szLotsSuivre(){
  if (_szLotsT) return;
  _szLotsLire();
  _szLotsT = setInterval(_szLotsLire, 2000);
}

// Toute fenetre en herite : aucune n a a y penser.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', szLotsSuivre);
} else { szLotsSuivre(); }
document.addEventListener('visibilitychange', function(){ if (!document.hidden) _szLotsLire(); });
window.addEventListener('pagehide', function(){
  if (_szLotsT) { clearInterval(_szLotsT); _szLotsT = null; }
});
`;

/* ══ LA PASTILLE DES GÉNÉRATIONS — RETIRÉE LE 2026-10-19 ══
   Sa demande : « la notification de génération ne doit PAS être dessinée DANS les fenêtres de l'application (rien
   qui déforme ou recouvre l'administration) ». Le suivi des générations vit maintenant dans SA petite fenêtre Windows
   (src/taches.js, processus principal ; page src/fenetres/taches.js), avec la boîte de suivi des Photos (CSS_SUIVI).
   Le clic sur son titre ouvre la fenêtre Générations. */
/* ══ LE SUIVI (2026-10-19, sa décision : « le suivi des photos devient LE MODÈLE ») ══
   La boîte de suivi de la fenêtre Photos (suiviOuvrir : titre + « n / N », une ligne par élément avec son état et ses
   mesures, jauge + %, phrase d'état, Annuler / Fermer), extraite TELLE QUELLE pour être partagée : la fenêtre Photos
   l'emploie comme avant, et la petite fenêtre des générations (src/fenetres/taches.js) avec le même rendu. */
const CSS_SUIVI = `
/* Le SUIVI d import : une ligne par fichier, son etat, et ce qui lui arrive.
   ⚠ Un compteur << 3 / 12 >> dans le bandeau ne dit pas LESQUELLES ont echoue,
   ni pourquoi. Sur douze photos dont deux sont refusees, c est precisement ce
   qu on veut savoir. */
.suivi{position:fixed;right:1rem;bottom:3rem;width:min(26rem,calc(100vw - 2rem));
  max-height:60vh;display:flex;flex-direction:column;background:var(--f-carte);
  border:1px solid rgba(var(--or-rgb),.45);border-radius:11px;
  box-shadow:0 18px 44px rgba(0,0,0,.5);z-index:60}
.suivi .st{display:flex;align-items:center;gap:.5rem;padding:.55rem .8rem;
  border-bottom:1px solid var(--v08);font:700 .78rem/1.2 system-ui;
  text-transform:uppercase;letter-spacing:.06em;color:var(--tx2)}
.suivi .st .n{margin-left:auto;font-weight:600;text-transform:none;letter-spacing:0}
.suivi .lst{flex:1 1 auto;overflow-y:auto;padding:.3rem .5rem .5rem}
.suivi .lg{display:flex;align-items:center;gap:.5rem;padding:.26rem .3rem;
  border-top:1px solid var(--v05);font-size:.76rem}
.suivi .lg:first-child{border-top:0}
.suivi .lg{flex-wrap:wrap}
.suivi .lg .nm{flex:1 1 8rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* Les etapes, sous le nom : ce que l import a REELLEMENT fait, avec ses
   chiffres. << 6,2 Mo vers 88 Ko >> se verifie ; << compression reussie >> non. */
.suivi .lg .ep{flex:1 0 100%;font-size:.6875rem;color:var(--tx2);padding-left:.1rem;
  display:flex;gap:.45rem;flex-wrap:wrap}
.suivi .lg .ep i{font-style:normal}
.suivi .lg .ep i.ok{color:var(--tx-ok)}
.suivi .lg .ep i.non{color:var(--tx-err2)}
.suivi .lg .ep i.encours{color:var(--tx-or2)}
.suivi .lg .et{flex:0 0 auto;font-size:.6875rem;font-weight:700;padding:.03rem .4rem;border-radius:99px}
.suivi .lg .et.attente{background:rgba(148,163,184,.16);color:var(--tx-94a3b8)}
.suivi .lg .et.cours{background:rgba(var(--or-rgb),.2);color:var(--tx-or2)}
.suivi .lg .et.faite{background:rgba(34,197,94,.15);color:var(--tx-ok)}
.suivi .lg .et.double{background:rgba(234,179,8,.15);color:var(--tx-jaune)}
.suivi .lg .et.echec{background:rgba(248,113,113,.15);color:var(--tx-err2)}
.suivi .pd{padding:.45rem .8rem;border-top:1px solid var(--v08);
  display:flex;align-items:center;gap:.5rem;font-size:.74rem;color:var(--tx2);flex-wrap:wrap}
.suivi .pd .bt{margin-left:auto;display:flex;gap:.4rem}
/* La barre de progression : elle avance par TACHE TERMINEE, jamais toute seule.
   Une barre qui glisse pendant qu il ne se passe rien est un mensonge poli. */
.suivi .jauge{flex:1 0 100%;height:5px;border-radius:99px;background:var(--v10);
  overflow:hidden;margin:0 0 .1rem}
.suivi .jauge i{display:block;height:100%;background:linear-gradient(90deg,var(--or),#e0c9a6);
  border-radius:99px;transition:width .25s ease}
.suivi .pc{font-variant-numeric:tabular-nums;font-weight:700;color:var(--tx)}
.suivi.annule{border-color:rgba(248,113,113,.5)}
`;


/* ══ PAGINATION AUTOMATIQUE (#30) ═══════════════════════════════════════════
   Sa demande : << tous les journaux devraient avoir de la pagination auto >>,
   et la meme chose dans les liens.

   Le patron existait DEJA, dans commandes.js : autant de lignes que la hauteur
   REELLE le permet — mesuree, jamais devinee — donc jamais de glissiere, et
   une fenetre agrandie montre plus de lignes au lieu de laisser du vide. Il
   est ici pour que les autres ecrans en heritent au lieu de le recopier : une
   regle recopiee diverge au premier ajustement.

   Usage :
     szAutoPagination('.liste', function(n){ F.parPage = n; F.page = 0; charger(); });
   Le rappel n est appele QUE si le compte a change — sinon on rechargerait la
   liste a chaque redimensionnement d un pixel.

   ⚠ ON NE TOUCHE A RIEN SI LA MESURE EST ABSURDE (hauteur nulle ou NaN) :
   c est le cas au banc, ou rien n est reellement dispose. Un compte devine
   dans ces conditions ferait recharger la liste avec une valeur inventee. */
const JS_AUTOPAGE = () => `
/* (2026-10-25, audit) UN ENREGISTREMENT PAR SELECTEUR, LE DERNIER GAGNE. Avant : l ecouteur
   resize gardait la fermeture du PREMIER appel, et le dernier compte etait global. Journaux
   (deux onglets sur la meme « .liste ») redessinait l onglet d ouverture au redimensionnement,
   et un onglet dont la mesure egalait la precedente gardait son compte par defaut.
   Le dernier compte est remis a zero quand le rappel vient d un AUTRE endroit du code (son
   texte differe) — jamais quand la fenetre rappelle le meme depuis son propre redessin, sans
   quoi rappel -> redessin -> szAutoPagination -> rappel tournerait sans fin.
   ⚠ _szAutoDernier RESTE, et garde son sens : des fenetres (fidelisation, depenses) le remettent a 0
   pour forcer la prochaine mesure. A 0, la mesure suivante oublie le dernier compte de SON selecteur ;
   il vaut ensuite le dernier compte annonce. */
var _szAutoT = null, _szAutoReg = {}, _szAutoDernier = 0;

/* (2026-12-28) La hauteur RÉELLE (au dixième de pixel) de la ligne la plus haute : arrondie, ou prise sur la première
   ligne seulement, elle plaçait une ligne de trop — et le garde-fou des pages ajoutait une seconde barre. */
function szHauteurLigne(g){
  var m = 0; Array.prototype.forEach.call(g.querySelectorAll('tbody tr'), function(r){ var h = r.getBoundingClientRect().height; if (h > m) m = h; });
  return m;
}
function szAutoPagination(selecteur, surChangement){
  var site = String(surChangement);
  var ent = _szAutoReg[selecteur];
  if (!ent || ent.site !== site) ent = _szAutoReg[selecteur] = { site: site, dernier: 0 };
  ent.rappel = surChangement;
  function mesurer(){
    var g = document.querySelector(selecteur);
    if (!g) return;
    var th = g.querySelector('thead');
    var tr = g.querySelector('tbody tr');
    var hL = szHauteurLigne(g);
    if (!(hL > 0)) hL = 36;
    /* ⚠ LES LIGNES SONT DES CARTES ESPACEES (border-spacing, refonte du
       2026-09-25) : offsetHeight ne compte pas l espace entre elles. Sans
       l ajouter, Auto demanderait une ligne de trop et la derniere passerait
       sous le bas du cadre. */
    try {
      var tbE = g.querySelector('table');
      var esp = tbE ? parseFloat(String(getComputedStyle(tbE).borderSpacing || '').split(' ')[1]) : 0;
      if (esp > 0) hL += esp;
    } catch (e) {}
    var dispo = g.clientHeight - ((th && th.offsetHeight) || 30);
    if (!(dispo > 0)) return;
    var n = Math.max(5, Math.floor(dispo / hL));
    if (_szAutoDernier === 0) { ent.dernier = 0; ent.place = ''; }
    /* ⚠ (2026-12-28) TOURNER LA PAGE NE REMESURE PAS : les lignes de la page 2 n ont pas la hauteur de celles de
       la page 1, le compte changeait, et le rappel ramenait à la page 1. Même place = même compte. */
    var place = g.clientHeight + 'x' + window.innerWidth;
    if (tr && ent.dernier && ent.place === place) return;
    if (tr) ent.place = place;
    if (!isFinite(n) || n === ent.dernier) return;
    ent.dernier = n; _szAutoDernier = n;
    try { ent.rappel(n); } catch (e) {}
  }
  ent.mesurer = mesurer;
  mesurer();
  if (!_szAutoT) {
    window.addEventListener('resize', function(){
      clearTimeout(_szAutoT);
      _szAutoT = setTimeout(function(){
        // Chaque selecteur avec SON dernier rappel ; un absent ou cache ne mesure rien.
        Object.keys(_szAutoReg).forEach(function(k){ try { _szAutoReg[k].mesurer(); } catch (e) {} });
      }, 180);
    });
    _szAutoT = -1;   // l ecouteur n est pose qu une fois
  }
  return mesurer;
}
`;

/* ══ LES PAGES SANS GLISSIERE, POUR TOUTE LISTE QUI GRANDIT (2026-10-12) ═════
   Sa regle : << aucun scroll bar dans l application >>, puis << il faut que les
   ajouts de donnees soient tous sous controle de pagination, pour ne pas creer
   des deformations ou des barres de defilement >>. L audit au rendu
   (banc-debordement --gros) : 69 fenetres defilaient a 120 elements.

   Le mecanisme est POSE UNE FOIS ICI et chaque fenetre n a qu a MARQUER sa liste :
     <div class="liste" data-pages="abonnes"> ... </div>
   Le conteneur marque doit avoir une hauteur BORNEE (enfant flex avec
   min-height:0) : c est sa hauteur reelle qui decide combien d elements tiennent.
   Les elements sont les lignes du premier <tbody> s il y a un tableau, sinon les
   enfants directs. On les regroupe par LIGNE VISUELLE (meme haut) : une grille de
   cartes se pagine par rangees, une table par lignes, une pile de blocs par blocs
   — hauteurs variables comprises (decoupage glouton, mesure, jamais devine).
   Ce qui depasse est masque (display:none) et un pied << ‹ › 1–25 sur 120 · page
   1 / 5 >> est pose juste APRES le conteneur. Tout se refait seul : a chaque
   redessin (MutationObserver) et a chaque redimensionnement.
   La page courante survit aux redessins (par cle), et revient a 1 quand le
   nombre d elements change (recherche, filtre).
   ⚠ MESURE ABSURDE (hauteur nulle : rien n est dispose, ou un onglet cache) :
   on ne masque rien. */
const JS_PAGES = () => `
var _szPg = { pages: {}, obs: null, file: false };
function _szPgElements(c){
  var tb = c.querySelector('tbody');
  var src = tb || c;
  var out = [];
  for (var i = 0; i < src.children.length; i++) {
    var e = src.children[i];
    if (e.classList && e.classList.contains('sz-pages')) continue;
    if (e.tagName === 'TEMPLATE' || e.tagName === 'SCRIPT' || e.tagName === 'STYLE') continue;
    out.push(e);
  }
  return out;
}
function _szPgPied(c){
  var cle = c.getAttribute('data-pages') || '';
  var p = c.nextElementSibling;
  if (p && p.classList && p.classList.contains('sz-pages') && p.getAttribute('data-pour') === cle) return p;
  p = document.createElement('div');
  p.className = 'sz-pages';
  p.setAttribute('data-pour', cle);
  c.parentNode.insertBefore(p, c.nextSibling);
  p.addEventListener('click', function(ev){
    var b = ev.target.closest('[data-szpg]'); if (!b || b.disabled) return;
    var st = _szPg.pages[cle] || (_szPg.pages[cle] = { page: 0, n: -1 });
    var d = parseInt(b.getAttribute('data-szpg'), 10);
    var prec = p.previousElementSibling;
    /* (lot VOLUME 2) Au bord de la page du CŒUR : on demande la page voisine a la fenetre. */
    var co = prec ? _szPgCoeur(prec) : null;
    var S0 = prec && prec.__szL, de0 = prec && prec.__szPos || 0;
    if (co && ((d < 0 && st.page <= 0 && !(de0 > 0)) || (d > 0 && st.page >= (st.nbVis || 1) - 1))) {
      var aller = co.page + d;
      if (aller < 0 || aller >= co.pages) return;
      var fn = window.szPagesCoeur && window.szPagesCoeur[cle];
      if (typeof fn !== 'function') return;
      st.dir = d;
      fn(aller);
      return;
    }
    var vise = st.page + d;
    if (S0 && st.deb > 0) { vise = 0; S0.pages.forEach(function(x, i){ if (d > 0 ? !vise && x[0] > de0 : x[0] < de0) vise = i; }); if (d > 0 && !vise) vise = S0.pages.length - 1; }
    st.deb = 0; st.page = Math.max(0, vise); st.entrer = d;
    if (prec && prec.getAttribute('data-pages') === cle) szPagesAjuster(prec);
  });
  return p;
}
/* ══ LA PAGE DEMANDEE AU COEUR (2026-10-19, audit — lot VOLUME 2) ═════════════
   SA DECISION : data-pages RESTE, mais pour ce qu il sait faire — faire TENIR des lignes dans
   la hauteur de la fenetre, sans glissiere. Il ne sert plus a CACHER une grande liste : pour
   celle-la, la fenetre demande au coeur { page, parPage } et ne recoit que la page (le vrai
   total avec). Elle marque alors son conteneur :
     <div data-pages="coupons" data-pages-coeur="PAGE,PAGES,TOTAL,PARPAGE">
   et declare window.szPagesCoeur.coupons = function(page){ ...recharger cette page... }.
   Le pied reste UNIQUE : ses fleches parcourent les pages mesurees de la page du coeur, et au
   bord demandent la page voisine au coeur (la precedente s ouvre sur sa DERNIERE page mesuree).
   Le compte dit la position dans TOUTE la liste : « 51–65 sur 10 000 ». */
function _szPgCoeur(c){
  var v = c && c.getAttribute && c.getAttribute('data-pages-coeur');
  if (!v) return null;
  var x = String(v).split(',');
  var o = { page: parseInt(x[0], 10) || 0, pages: Math.max(1, parseInt(x[1], 10) || 1),
    total: Math.max(0, parseInt(x[2], 10) || 0), parPage: Math.max(1, parseInt(x[3], 10) || 1) };
  return o;
}
window.szPagesCoeur = window.szPagesCoeur || {};
function szPagesCoeurAttr(r){
  if (!r || !r.pagine) return '';
  return ' data-pages-coeur="' + (r.page || 0) + ',' + (r.pages || 1) + ',' + (r.total || 0) + ',' + (r.parPage || 50) + '"';
}
function szPagesAjuster(c){
  if (!c || !c.isConnected || !c.parentNode) return;
  if (c.__rl) _szRlFin(c);
  /* (2026-12-03, piste V3) Une liste COURTE se dessine a la hauteur de son contenu (sz-pg-court, plus bas) ;
     la mesure, elle, se fait toujours sur la pleine hauteur : on la lui rend AVANT de mesurer. */
  if (c.classList && c.classList.contains('sz-pg-court')) {
    c.classList.remove('sz-pg-court');
    if (c.parentNode.classList && c.parentNode.classList.contains('sz-pg-court')) c.parentNode.classList.remove('sz-pg-court');
  }
  var cle = c.getAttribute('data-pages') || '';
  var st = _szPg.pages[cle] || (_szPg.pages[cle] = { page: 0, n: -1 });
  var els = _szPgElements(c);
  var pied = _szPgPied(c);
  var pageVoulue = -1;
  /* ══ LA DENSITÉ SUIT LE NOMBRE (2026-11-22, sa règle : « une cinquantaine de produits doit entrer facilement dans une
     page ; s il y en a moins, espace ; plus il y en a, resserre — partout, sans rien déformer ») Le compte (celui du coeur
     quand la liste est paginée au serveur) choisit l allure AVANT la mesure : aérée (8 et moins), normale, serrée (21 à 40),
     très serrée (plus de 40). Seuls les espacements, les boutons et les vignettes des lignes bougent — jamais les colonnes.
     data-densite-fixe sur le conteneur garde son allure (une liste qui a déjà son propre mode Compact, par exemple). */
  if (!c.hasAttribute('data-densite-fixe')) {
    var _coD = _szPgCoeur(c), _nD = _coD ? _coD.total : els.length;
    var _dens = _nD <= 8 ? 'aeree' : _nD <= 20 ? '' : _nD <= 40 ? 'serree' : 'tres-serree';
    // L air ne se donne que s il ne coûte pas une page : essayé une fois pour ce compte, retiré s il en crée une.
    if (_dens === 'aeree' && c.__szAirKo === _nD) _dens = '';
    if ((c.getAttribute('data-densite') || '') !== _dens) { if (_dens) c.setAttribute('data-densite', _dens); else c.removeAttribute('data-densite'); }
  }
  if (c.hasAttribute('data-barillet')) { pied.innerHTML = ''; pied.style.display = 'none'; return; }   // l Inventaire : la liste roule, rien ne se cache
  /* data-pages-fin : une liste qui s ALLONGE montre sa DERNIERE page (la caisse : l article qu on vient de
     scanner doit se voir). Sinon un changement de compte ramene a la page 1. */
  var co = _szPgCoeur(c);
  if (co && st.cp !== co.page) { st.cp = co.page; st.page = (st.dir < 0) ? 1e6 : 0; st.dir = 0; st.n = els.length; st.deb = 0; }
  /* data-pages-garde : une pièce créée ou retirée PENDANT le travail ne ramène pas au début (importation de photos, 2026-12-28) */
  else if (els.length !== st.n) { if (!(c.hasAttribute('data-pages-garde') && st.n > 0 && els.length)) st.page = (c.hasAttribute('data-pages-fin') && els.length > st.n && st.n >= 0) ? 1e6 : 0; if (!c.hasAttribute('data-pages-garde')) st.deb = 0; st.n = els.length; }
  for (var i = 0; i < els.length; i++) els[i].style.display = '';
  if (!els.length) { pied.innerHTML = ''; pied.style.display = 'none'; return; }
  /* (2026-12-28) LA PREMIERE MESURE SE FAIT SANS LE PIED DE PAGES : mesuree avec lui, une liste qui tiendrait entiere le
     gardait pour toujours (il prenait la ligne qui manquait) : deux paginations l une sur l autre dans l Inventaire. S il
     faut vraiment des pages, il reprend sa place et la mesure se refait avec lui (plus bas). */
  pageVoulue = st.page;
  pied.style.display = c.__szPgRe ? '' : 'none';
  // (2026-12-22) une fenetre peut ajuster la taille de ses cartes a la place REELLE, juste avant la mesure
  if (window.szPagesAvant && window.szPagesAvant[cle]) { try { window.szPagesAvant[cle](c, els); } catch (x) {} }
  // Hauteur offerte : du haut du premier element au bas visible du conteneur.
  var rc = c.getBoundingClientRect();
  var bas = rc.top + c.clientHeight - (parseFloat(getComputedStyle(c).paddingBottom) || 0);
  var r0 = els[0].getBoundingClientRect();
  var dispo = bas - r0.top;
  if (!(c.clientHeight > 0)) { pied.innerHTML = ''; pied.style.display = 'none'; return; }
  // Le conteneur a une hauteur mais le premier element n y entre pas (ce qui est au-dessus a tout pris) :
  // une ligne par page plutot que tout montrer — montrer tout, c est deborder.
  if (!(dispo > 0)) dispo = 1;
  // Les lignes visuelles (meme haut, a 2 px pres).
  var lignes = [], derTop = null;
  for (var j = 0; j < els.length; j++) {
    var r = els[j].getBoundingClientRect();
    if (!(r.height > 0)) continue;
    if (derTop === null || Math.abs(r.top - derTop) > 2) { lignes.push({ top: r.top, bas: r.bottom, el: [els[j]] }); derTop = r.top; }
    else { var L = lignes[lignes.length - 1]; L.el.push(els[j]); if (r.bottom > L.bas) L.bas = r.bottom; }
  }
  if (!lignes.length) { pied.innerHTML = ''; pied.style.display = 'none'; return; }
  // Decoupage glouton : une page prend des lignes tant que leur bas tient dans la hauteur offerte.
  var pages = [], deb = 0;
  while (deb < lignes.length) {
    var org = lignes[deb].top, fin = deb;
    while (fin + 1 < lignes.length && lignes[fin + 1].bas - org <= dispo + 1) fin++;
    pages.push([deb, fin]);
    deb = fin + 1;
  }
  /* data-pages-suivre : la page de l élément EN COURS s ouvre quand il change ; ensuite, la personne feuillette librement (2026-12-29) */
  var suit = c.getAttribute('data-pages-suivre') || '';
  if (!c.__szPgRe) c.__szSuit = !!suit && st.suivi !== suit;
  st.suivi = suit;
  if (c.__szSuit) for (var s1 = 0; s1 < lignes.length; s1++) for (var s2 = 0; s2 < lignes[s1].el.length; s2++) {
    if (lignes[s1].el[s2].querySelector('[data-stpct="' + suit + '"]')) for (var s3 = 0; s3 < pages.length; s3++) if (s1 >= pages[s3][0] && s1 <= pages[s3][1]) { st.page = pageVoulue = s3; st.deb = 0; }
  }
  if (st.page >= pages.length) st.page = pages.length - 1;
  var pg = pages[st.page], md = lignes.length - 1;
  while (md > 0 && lignes[lignes.length - 1].bas - lignes[md - 1].top <= dispo + 1) md--;
  c.__szL = { l: lignes, dispo: dispo, pages: pages, md: md, co: co, n: els.length };
  /* (2026-12-28) la roulette pose la liste sur N IMPORTE QUELLE ligne : st.deb (0 : la page normale) */
  if (st.deb > 0) { st.deb = Math.min(st.deb, md); pg = _szRlVue(c.__szL, st.deb); st.page = _szRlPage(c.__szL, st.deb); }
  c.__szPos = pg[0];
  for (var k = 0; k < lignes.length; k++) {
    if (k >= pg[0] && k <= pg[1]) continue;
    for (var m = 0; m < lignes[k].el.length; m++) lignes[k].el[m].style.display = 'none';
  }
  st.nbVis = pages.length;
  if (pages.length > 1 && c.getAttribute('data-densite') === 'aeree' && !c.__szPgRe) {
    c.__szAirKo = els.length; c.removeAttribute('data-densite');
    c.__szPgRe = true; try { szPagesAjuster(c); } finally { c.__szPgRe = false; }
    return;
  }
  if (pages.length < 2 && !(co && co.pages > 1)) {
    pied.innerHTML = ''; pied.style.display = 'none';
    /* Tout tient sur une page : la carte d une liste pleine hauteur se ferme sous sa derniere rangee,
       au lieu d un grand cadre vide (Fournisseurs : une rangee, 80 % de vide). */
    try {
      if (c.matches && c.matches('.corps.plein>.liste')) c.classList.add('sz-pg-court');
      else if (c.matches && c.matches('.corps.plein>.carte.plein>.liste')) { c.classList.add('sz-pg-court'); c.parentNode.classList.add('sz-pg-court'); }
    } catch (x) {}
    return;
  }
  var hAvant = c.clientHeight;
  pied.style.display = '';
  _szPgEcrire(pied, c.__szL, st, pg);
  // Le pied vient de prendre sa place : si le conteneur a retreci, on remesure une fois.
  if (c.clientHeight + 1 < hAvant && !c.__szPgRe) { st.page = pageVoulue; c.__szPgRe = true; try { szPagesAjuster(c); } finally { c.__szPgRe = false; } return; }
  if (st.entrer) { var _se = st.entrer; st.entrer = 0; _szRlEntrer(_szRlEls(c.__szL, c.__szPos), _se); }
}
function _szPgEcrire(pied, S, st, pg){
  var co = S.co, premier = 0;
  for (var a = 0; a < pg[0]; a++) premier += S.l[a].el.length;
  var dernier = premier;
  for (var b2 = pg[0]; b2 <= pg[1]; b2++) dernier += S.l[b2].el.length;
  var base = co ? co.page * co.parPage : 0;
  var debut = pg[0] === 0 && (!co || co.page === 0), fin = pg[1] >= S.l.length - 1 && (!co || co.page >= co.pages - 1);
  var h = '<button type="button" class="pgf" data-szpg="-1" title="${T("Page précédente")}" aria-label="${T("Page précédente")}"' + (debut ? ' disabled' : '') + '>‹</button>'
    + '<button type="button" class="pgf" data-szpg="1" title="${T("Page suivante")}" aria-label="${T("Page suivante")}"' + (fin ? ' disabled' : '') + '>›</button>'
    + '<span class="pos">' + (base + premier + 1) + '–' + (base + dernier) + ' ${T("sur")} ' + (co ? co.total : S.n)
    + (co ? '' : '  ·  ${T("page")} ' + (st.page + 1) + ' / ' + S.pages.length) + '</span>';
  if (pied.__h !== h || !pied.firstChild) { pied.__h = h; pied.innerHTML = h; }
}
/* ══ LA ROULETTE, PARTOUT (2026-12-28, sa demande : << que la roulette et l effet roulette s appliquent partout ou on a une liste,
   comme les photos aussi >>) ══ Toute liste mise en pages ici ROULE ligne par ligne sous la roulette, comme l Inventaire : la ligne
   qui sort bascule autour de son bord, la liste s arrete toujours sur une ligne entiere. Au bout de ce que le coeur a envoye, la
   page voisine est demandee et entre dans le meme mouvement. Les ecrans qui ont leurs propres boutons de page (Photos, Commandes...)
   font rouler l ecran entier (szTourner). Une zone qui defile vraiment garde sa roulette. */
function _szRlVue(S, d){ var f = d; while (f + 1 < S.l.length && S.l[f + 1].bas - S.l[d].top <= S.dispo + 1) f++; return [d, f]; }
function _szRlPage(S, d){ if (d >= S.md) return S.pages.length - 1; var k = 0; while (k + 1 < S.pages.length && S.pages[k + 1][0] <= d) k++; return k; }
function _szRlEls(S, d){ var v = _szRlVue(S, d), o = []; for (var i = v[0]; i <= v[1]; i++) o = o.concat(S.l[i].el); return o; }
function _szRlNet(e){ e.style.transform = ''; e.style.transformOrigin = ''; e.style.opacity = ''; }
// la fin du mouvement : styles rendus, lignes entieres seules visibles
function _szRlFin(c){
  var R = c.__rl; if (!R) return; c.__rl = null;
  if (R.raf) cancelAnimationFrame(R.raf); clearTimeout(R.t);
  R.S.l.forEach(function(L){ L.el.forEach(_szRlNet); });
  (R.verrou || []).forEach(function(v){ v[0].style[v[1]] = v[2]; });
}
function _szRlCommencer(c, st){
  var S = c.__szL; if (!S || S.pages.length < 2) return null;
  var R = { S: S, st: st, tops: S.l.map(function(L){ return L.top - S.l[0].top; }), verrou: [], vus: '' };
  R.max = R.tops[S.md]; R.pas = R.tops.length > 1 ? R.tops[R.tops.length - 1] / (R.tops.length - 1) : 1;
  R.y = R.cible = R.tops[Math.min(c.__szPos || 0, S.md)];
  // pendant le mouvement, ni les colonnes du tableau ni le cadre ne changent de taille
  var fixe = function(e, k, v){ R.verrou.push([e, k, e.style[k]]); e.style[k] = v; };
  var tb = c.querySelector('table'), th = tb && tb.tHead && tb.tHead.rows.length === 1 ? tb.tHead.rows[0].cells : null;
  if (th) { var w = [].map.call(th, function(x){ return x.getBoundingClientRect().width; }), W = tb.getBoundingClientRect().width;
    [].forEach.call(th, function(x, i){ fixe(x, 'width', w[i] + 'px'); }); fixe(tb, 'width', W + 'px'); fixe(tb, 'tableLayout', 'fixed'); }
  var H = c.offsetHeight + 'px'; fixe(c, 'minHeight', H); fixe(c, 'maxHeight', H);
  c.__rl = R; return R;
}
function _szRlLigne(R, y){ var i = 0; while (i < R.tops.length - 1 && R.tops[i + 1] <= y + 0.5) i++; return i; }
function _szRlPeindre(c, R){
  var S = R.S, a = _szRlLigne(R, R.y), z = a;
  while (z + 1 < S.l.length && R.tops[z + 1] < R.y + S.dispo - 0.5) z++;
  if (R.vus !== a + '-' + z) {
    R.vus = a + '-' + z;
    S.l.forEach(function(L, i){ var v = i >= a && i <= z ? '' : 'none'; L.el.forEach(function(e){ if (e.style.display !== v) { e.style.display = v; if (v) _szRlNet(e); } }); });
  }
  var parti = R.y - R.tops[a];
  for (var i = a; i <= z; i++) {
    var L = S.l[i], h = L.bas - L.top, haut = i === a ? parti : 0, bas = R.tops[i] + h - R.y - S.dispo;
    var k = Math.min(1, Math.max(0, haut > 0.5 ? haut / h : (bas > 1 ? bas / h : 0))), enHaut = haut > 0.5;
    // l angle dont le cosinus est la hauteur qui reste : la ligne s enroule au bord sans jamais le depasser
    var tf = 'translateY(' + (-parti).toFixed(2) + 'px)' + (k > 0.01 ? 'perspective(900px)rotateX(' + ((enHaut ? 1 : -1) * Math.acos(1 - k) * 57.2958).toFixed(2) + 'deg)' : '');
    for (var j = 0; j < L.el.length; j++) { var e = L.el[j]; e.style.transformOrigin = enHaut ? '50% 100%' : '50% 0'; e.style.transform = tf; e.style.opacity = k > 0.01 ? (1 - 0.75 * k).toFixed(3) : ''; }
  }
  R.st.deb = a; c.__szPos = a; R.st.page = _szRlPage(S, a);
  _szPgEcrire(_szPgPied(c), S, R.st, _szRlVue(S, Math.min(a, S.md)));
}
function _szRlAller(c, R, y){
  R.cible = Math.max(0, Math.min(R.max, y));
  if (R.raf) return;
  var avant = 0;
  R.raf = requestAnimationFrame(function pas(t){
    if (c.__rl !== R) return;
    if (!c.isConnected) { _szRlFin(c); return; }
    var dt = avant ? Math.min(50, t - avant) : 16; avant = t;
    var reste = R.cible - R.y, saut = reste * (1 - Math.exp(-dt / 95)), fini = Math.abs(reste - saut) < 0.6;
    R.y = fini ? R.cible : R.y + saut;
    _szRlPeindre(c, R);
    if (fini) {
      R.raf = 0;
      var a = _szRlLigne(R, R.y); if (Math.abs(R.tops[a] - R.y) > 1) return;   // la main tourne encore : la pose suit
      R.st.deb = a; _szRlFin(c);
      R.S.l.forEach(function(L, i){ var v = _szRlVue(R.S, a), d = i >= v[0] && i <= v[1] ? '' : 'none'; L.el.forEach(function(e){ if (e.style.display !== d) e.style.display = d; }); });
      return;
    }
    R.raf = requestAnimationFrame(pas);
  });
}
// les lignes d une page neuve entrent dans le mouvement
function _szRlEntrer(l, sens){
  l = l.filter(function(x){ return x.animate; }).slice(0, 80);
  l.forEach(function(x, i){
    x.animate([{ transform: 'perspective(900px)translateY(' + (sens > 0 ? 34 : -34) + 'px)rotateX(' + (sens > 0 ? -58 : 58) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
      { duration: 300, delay: Math.min(180, (sens > 0 ? i : l.length - 1 - i) * 12), easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
  });
}
var _szRlFrein = 0;
// un cran de souris = deux lignes (une rangee de grandes cartes) ; le pave tactile suit le doigt. Vrai : la liste a pris le geste.
function _szRlTourner(c, delta){
  var cle = c.getAttribute('data-pages') || '', st = _szPg.pages[cle], S = c.__szL; if (!st || !S) return false;
  var co = S.co, sens = delta > 0 ? 1 : -1, R = c.__rl || _szRlCommencer(c, st);
  var y = R ? R.y : 0, max = R ? R.max : 0;   // la ou la liste EST, pas la ou elle va : on voit la fin avant de changer de page
  if (co && (sens > 0 ? y >= max - 1 && co.page + 1 < co.pages : y <= 1 && co.page > 0)) {
    var fn = window.szPagesCoeur && window.szPagesCoeur[cle], mnt = Date.now();
    if (typeof fn !== 'function') return !!R;
    if (mnt - _szRlFrein < 350) return true;
    _szRlFrein = mnt; if (R) { _szRlFin(c); szPagesAjuster(c); } st.dir = sens; st.entrer = sens; fn(co.page + sens); return true;
  }
  if (!R) return false;
  var grand = R.pas > S.dispo / 5, d = Math.abs(delta) >= 60 ? delta / 100 * (grand ? 1 : 2) * R.pas : delta;
  _szRlAller(c, R, R.cible + d);
  clearTimeout(R.t);
  R.t = setTimeout(function(){
    if (c.__rl !== R) return;
    var a = _szRlLigne(R, R.cible); if (a < S.md && R.cible - R.tops[a] > (R.tops[a + 1] - R.tops[a]) / 2) a++;
    _szRlAller(c, R, R.tops[Math.min(a, S.md)]);
  }, 130);
  return true;
}
/* L ecran entier roule : l ancienne page sort pendant que la nouvelle entre. zone() rend l element de la liste ; faire() change la page. */
function _szRlLignes(z){ return [].slice.call(z.tagName === 'TABLE' && z.tBodies[0] ? z.tBodies[0].rows : z.children).filter(function(x){ return x.getClientRects().length; }).slice(0, 120); }
function szTourner(zone, sens, faire){
  var z = zone(), h = z ? z.offsetHeight : 0, av = z && z.animate && h ? z.cloneNode(true) : null, sig = z ? z.innerHTML : '', t0 = Date.now();
  faire();
  if (!av) return;
  (function voir(){
    var n = zone();
    if (!n || (n === z && n.innerHTML === sig)) { if (Date.now() - t0 < 1500) requestAnimationFrame(voir); return; }
    [av].concat([].slice.call(av.querySelectorAll('*'))).forEach(function(e){ [].slice.call(e.attributes).forEach(function(a){ if (a.name === 'id' || a.name === 'name' || a.name.indexOf('data-') === 0) e.removeAttribute(a.name); }); });
    var b = document.createElement('div'), tete = n.tagName === 'TABLE' && n.tHead ? n.tHead.offsetHeight : 0;
    b.setAttribute('aria-hidden', 'true');
    b.style.cssText = 'position:absolute;overflow:hidden;pointer-events:none;margin:0;left:' + n.offsetLeft + 'px;top:' + n.offsetTop + 'px;width:' + n.offsetWidth + 'px;height:' + Math.min(h, (n.parentNode.clientHeight || h)) + 'px;clip-path:inset(' + tete + 'px 0 0 0)';
    av.style.margin = '0'; b.appendChild(av); n.parentNode.appendChild(b);
    var o = { duration: 420, easing: 'cubic-bezier(.3,.6,.2,1)', fill: 'both' }, va = function(y, a){ return 'perspective(1400px)translateY(' + y + 'px)rotateX(' + a + 'deg)'; };
    var sort = _szRlLignes(av).map(function(x){ return x.animate([{ transform: 'none', opacity: 1 }, { transform: va(-sens * h * 0.55, sens * 48), opacity: 0 }], o); });
    _szRlLignes(n).forEach(function(x){ x.animate([{ transform: va(sens * h * 0.55, -sens * 48), opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: o.easing, fill: 'backwards' }); });
    var fin = function(){ if (b.parentNode) b.parentNode.removeChild(b); };
    if (sort[0]) sort[0].onfinish = fin; setTimeout(fin, 700);
  })();
}
var _SZ_RL_BOUTONS = '[data-szpage],[data-page],[data-pg],[data-hpg],[data-dpg],[data-thpg],[data-vpg],[data-cm-pg],#p-prec,#p-suiv';
function _szRlVisible(e){ return e.getClientRects().length > 0; }
function _szRlMolette(ev){
  var t = ev.target;
  if (ev.defaultPrevented || !t || !t.closest || ev.ctrlKey || ev.shiftKey || ev.altKey || Math.abs(ev.deltaY) <= Math.abs(ev.deltaX)) return;
  var voile = [].slice.call(document.querySelectorAll('.voile')).filter(_szRlVisible).pop();
  if (voile && !voile.contains(t)) return;
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) && t === document.activeElement && (t.type === 'number' || t.tagName !== 'INPUT')) return;
  if (t.closest('canvas,svg.dessin,[data-sans-roulette]')) return;
  for (var e = t; e && e !== document.documentElement; e = e.parentElement) {
    if (e.hasAttribute('data-barillet')) return;
    if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return;   // elle defile vraiment
  }
  var racine = voile || document.body, delta = ev.deltaMode === 1 ? ev.deltaY * 33 : (ev.deltaMode === 2 ? ev.deltaY * 300 : ev.deltaY);
  // 1. la liste sous la souris, ou celle de son pied ; sinon la seule liste en pages de l ecran
  var c = t.closest('[data-pages]'), p = t.closest('.sz-pages');
  if (!c && p && p.previousElementSibling && p.previousElementSibling.hasAttribute('data-pages')) c = p.previousElementSibling;
  if (c && _szRlTourner(c, delta)) { ev.preventDefault(); return; }
  // 2. les boutons de page de l ecran, au plus pres de la souris
  for (var a = t; a && racine.contains(a); a = a.parentElement) {
    var b = [].slice.call(a.querySelectorAll(_SZ_RL_BOUTONS)).filter(function(x){ return x.tagName === 'BUTTON' && _szRlVisible(x) && !x.closest('.sz-pages'); });
    if (b.length < 2) { if (a.querySelector('.sz-pages button')) break; continue; }
    var g = b.filter(function(x){ return x.parentNode === b[0].parentNode; }), q = g[delta > 0 ? g.length - 1 : 0];
    ev.preventDefault();
    if (g.length < 2 || q.disabled || Date.now() - _szRlFrein < 420) return;
    _szRlFrein = Date.now();
    var zone = function(){
      var x = [].slice.call(document.querySelectorAll('table,.vgrille,.lignes,.theque')).filter(function(y){ return racine.contains(y) || !racine.isConnected; }).filter(_szRlVisible);
      return x.sort(function(u, v){ return v.offsetHeight * v.offsetWidth - u.offsetHeight * u.offsetWidth; })[0] || null;
    };
    szTourner(zone, delta > 0 ? 1 : -1, function(){ q.click(); });
    return;
  }
  if (c) return;
  var seules = [].slice.call(racine.querySelectorAll('[data-pages]')).filter(function(x){ return _szRlVisible(x) && x.__szL && (x.__szL.pages.length > 1 || (x.__szL.co && x.__szL.co.pages > 1)); });
  if (seules.length === 1 && !t.closest('[data-pages]') && _szRlTourner(seules[0], delta)) ev.preventDefault();
}
if (typeof document !== 'undefined' && document.addEventListener && !window.__szRoulette) { window.__szRoulette = true; document.addEventListener('wheel', _szRlMolette, { passive: false }); }
/* Les listes pleine hauteur du socle (CSS_HAUTEUR) sont mises en pages SANS marque : elles
   defilaient dans une vingtaine de fenetres. On leur donne une cle d office. */
var _SZ_PG_AUTO = '.carte.plein>.liste,.corps.plein>.liste';
function szPagesTout(){
  _szPg.file = false;
  var au = document.querySelectorAll(_SZ_PG_AUTO);
  for (var j = 0; j < au.length; j++) if (!au[j].hasAttribute('data-pages')) au[j].setAttribute('data-pages', 'auto' + j);
  var cs = document.querySelectorAll('[data-pages]');
  for (var i = 0; i < cs.length; i++) szPagesAjuster(cs[i]);
}
function _szPgPlus(){
  if (_szPg.file) return; _szPg.file = true;
  (window.requestAnimationFrame || setTimeout)(szPagesTout);
}
(function(){
  if (typeof document === 'undefined' || !window.MutationObserver || window.__szPages) return; window.__szPages = true;
  function _szPgDemarrer(){
    _szPg.obs = new MutationObserver(function(ms){
      for (var i = 0; i < ms.length; i++) {
        var t = ms[i].target;
        if (t && t.closest && t.closest('.sz-pages')) continue;
        _szPgPlus(); return;
      }
    });
    _szPg.obs.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', _szPgPlus);
    _szPgPlus();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _szPgDemarrer); else _szPgDemarrer();
})();
`;

/* ⚠ LES ICONES TRACEES. Voir la regle de `.ico` dans CSS_JOUR : un trace, une
   seule couleur, aucun fond. Le dessin est celui de la table `IC` d admin.js,
   pour qu un ecran se reconnaisse du site a la fenetre.
   ⚠ AUCUN ACCENT GRAVE ICI NON PLUS : ces chaines partent dans des gabarits. */
const ICO = {
  /* ⚠ UN BADGE, ET C EST POUR NE PAS CONFONDRE TROIS ECRANS. « Acces
     Utilisateurs » portait le meme groupe de bustes que « Clients » — or l un
     gere le PERSONNEL et l autre la CLIENTELE. Et trois ecrans de securite
     (Acces, Mon profil, Reglages) se seraient partage deux boucliers. Chacun a
     donc le sien : badge ici, `staffaccess` (bouclier + personne) pour Mon
     profil, `securite` (bouclier + cadenas) pour les Reglages. */
  acces: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9.3" cy="10" r="2.4"/><path d="M5.7 16.6a4 4 0 017.2 0"/><line x1="16" y1="9.5" x2="18.8" y2="9.5"/><line x1="16" y1="13" x2="18.8" y2="13"/></svg>',
  acctlink: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 13.5a3.5 3.5 0 005 0l2.5-2.5a3.54 3.54 0 00-5-5l-1 1"/><path d="M14.5 10.5a3.5 3.5 0 00-5 0L7 13a3.54 3.54 0 005 5l1-1"/><rect x="15.5" y="15.5" width="7" height="5.5" rx="1.2"/><path d="M17.4 15.5v-1.3a1.6 1.6 0 013.2 0v1.3"/></svg>',
  analytics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  apparence: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 010 18z" fill="currentColor" stroke="none"/></svg>',
  archives: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v9a2 2 0 002 2h12a2 2 0 002-2V9"/><line x1="10" y1="13" x2="14" y2="13"/></svg>',
  /* ⚠ LA CORBEILLE PORTE UNE FLÈCHE DE RETOUR, pas seulement un bac (#113).
     Un bac tout seul dit << ça part >> ; ici c est exactement le contraire —
     l écran existe pour REVENIR EN ARRIÈRE. Le pictogramme doit dire la
     fonction, pas le geste qui a mené là. */
  corbeille: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2"/><path d="M5 6l1 14a2 2 0 002 2h8a2 2 0 002-2l1-14"/><path d="M14.5 12.5l-2.5 2.5 2.5 2.5"/><path d="M12 15h3a2 2 0 010 4"/></svg>',
  argent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M14.8 9.2a3 3 0 00-2.8-1.7c-1.7 0-2.8.9-2.8 2.2 0 3 5.8 1.6 5.8 4.6 0 1.4-1.2 2.4-3 2.4a3.2 3.2 0 01-3-1.8"/><line x1="12" y1="5.6" x2="12" y2="18.4"/></svg>',
  bankrec: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="14" rx="2"/><path d="M3 9h18"/><path d="M7 15h2m4 0h2"/><path d="M8 20l2-3m4 3l-2-3"/></svg>',
  barcode: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="1"/><line x1="7" y1="9" x2="7" y2="15"/><line x1="10" y1="9" x2="10" y2="15"/><line x1="13.5" y1="9" x2="13.5" y2="15"/><line x1="17" y1="9" x2="17" y2="15"/></svg>',
  billing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',
  blacklist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>',
  catalogio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h4"/><polyline points="14 3 14 8 19 8"/><path d="M19 8v3"/><path d="M14 18h7"/><polyline points="18 15 21 18 18 21"/></svg>',
  // ⚠ Pas d entree dans `IC` : l assistant IA n existe pas cote site. Deux lobes
  // ouverts plutot qu un cerveau detaille — a 17 px, le detail devient une tache.
  cerveau: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4.6a2.6 2.6 0 00-4.8-1.1A3 3 0 005 6.6a3 3 0 00-1.1 4.6 2.9 2.9 0 001.4 4.5A2.7 2.7 0 009 19.9a2.6 2.6 0 003-1.3z"/><path d="M12 4.6a2.6 2.6 0 014.8-1.1A3 3 0 0119 6.6a3 3 0 011.1 4.6 2.9 2.9 0 01-1.4 4.5A2.7 2.7 0 0115 19.9a2.6 2.6 0 01-3-1.3z"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>',
  // Une VRAIE cle. `acctlink` porte deja un cadenas sur un maillon — c est le
  // rattachement d un compte, pas les cles d interface.
  cles: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="4.2"/><line x1="10.5" y1="12.5" x2="20.5" y2="2.5"/><line x1="17" y1="6" x2="19.5" y2="8.5"/><line x1="14.3" y1="8.7" x2="16.8" y2="11.2"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
  collections: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
  config: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="8" cy="6" r="2.25" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="2.25" fill="currentColor" stroke="none"/><circle cx="8" cy="18" r="2.25" fill="currentColor" stroke="none"/></svg>',
  customers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>',
  /* Le registre des deplacements (2026-10-02) : une auto vue de cote, ses deux
     roues et une ligne de route — le kilometrage, pas la depense. */
  /* Les analyses de fibres (2026-10-25) : une etiquette de vetement et la loupe qui lit sa fibre. */
  fibres: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h9l3 3v6"/><path d="M4 4v14h7"/><path d="M7 8h5M7 11h4M7 14h3"/><circle cx="16.5" cy="16.5" r="3.5"/><path d="M19 19l2.5 2.5"/></svg>',
  /* L atelier (2026-10-16) : un buste de couturiere sur son pied — creer un vetement, pas le vendre. */
  atelier: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8l1 4-1.5 3 1.5 4-2 3H9l-2-3 1.5-4L7 7z"/><path d="M12 17v4"/><path d="M9 21h6"/><path d="M9.5 7.5c1.5 1 3.5 1 5 0"/></svg>',
  vehicule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15.5V12l2-4.5A2 2 0 016.8 6.3h8.6a2 2 0 011.6.8L20 11l1.2.6a1 1 0 01.8 1v2.9"/><path d="M3 15.5h2.2m4.6 0h4.4m4.6 0H22"/><line x1="5" y1="11" x2="20" y2="11"/><circle cx="7.5" cy="16" r="2.2"/><circle cx="16.5" cy="16" r="2.2"/></svg>',
  /* Les rappels (2026-10-02) : une cloche, et le petit arc de son tintement. */
  /* Objectifs et défis (2026-11-20) : une cible, ses anneaux et la flèche plantée au centre. */
  /* Relance des clients endormis (2026-11-20) : une enveloppe et le croissant de lune du sommeil. */
  /* La santé des données (2026-11-22) : un bouclier et une coche. */
  fiabilite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M8.8 12.2l2.2 2.2 4.4-4.6"/></svg>',
  /* L'assistante (2026-11-22) : une bulle de dialogue et une petite étincelle. */
  assistante: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h11a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/><path d="M19 3v4M17 5h4"/></svg>',
  /* Démarque intelligente (2026-11-22) : une étiquette de prix et une flèche qui descend. */
  demarque: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12V4h8l9 9-8 8z"/><circle cx="7.5" cy="8.5" r="1.4"/><path d="M14 11v6M11.5 14.5L14 17l2.5-2.5"/></svg>',
  /* Prévision des ventes (2026-11-22) : une courbe qui monte, et son prolongement en pointillé. */
  prevision: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4v16h18"/><path d="M6 15l4-4 3 2 3-4"/><path d="M16 9l4-3" stroke-dasharray="2 2.4"/></svg>',
  /* Trésorerie des 90 jours (2026-11-22) : une courbe qui creuse puis remonte, et la ligne du seuil. */
  tresorerie: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4v16h18"/><path d="M6 9l4 5 3-2 3 3 4-7"/><path d="M6 17h14" stroke-dasharray="2 2.5"/></svg>',
  /* Fermeture de caisse (2026-11-21) : le tiroir-caisse et sa serrure. */
  fermeture: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="10" width="18" height="10" rx="2"/><path d="M3 14h18"/><path d="M10 17h4"/><rect x="8" y="3" width="8" height="5" rx="1"/><path d="M12 8v2"/></svg>',
  relance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="8" width="14" height="11" rx="2"/><path d="M3.5 9l6.5 5 6.5-5"/><path d="M19.5 3.5a3 3 0 1 0 2 4.6 3.6 3.6 0 0 1-2-4.6z"/></svg>',
  objectifs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/><path d="M12 12l7-7M16 5h3v3"/></svg>',
  rappels: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 004 0"/><path d="M19.5 5.5a6 6 0 011.5 3"/></svg>',
  depenses: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12V8H6a2 2 0 010-4h12v4"/><path d="M4 6v12a2 2 0 002 2h14v-4"/><path d="M18 12a2 2 0 000 4h4v-4z"/></svg>',
  explorateur: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><circle cx="9.5" cy="12" r="1.3"/><path d="M19 17l-4-4-3 3-1.5-1.5L7 18"/></svg>',
  fusee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.2c3 2.7 4.6 6.3 4.6 10.3l-1.8 3H9.2l-1.8-3C7.4 8.5 9 4.9 12 2.2z"/><circle cx="12" cy="9.4" r="1.8"/><path d="M9.3 15.5L6 18l1.5 3.5"/><path d="M14.7 15.5L18 18l-1.5 3.5"/></svg>',
  gabarit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/></svg>',
  giftcards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"/></svg>',
  homepage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>',
  image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M21 16l-5-5-5 5-2-2-6 6"/></svg>',
  impot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>',
  imprimante: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 8V3h10v5"/><rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7 16h10v5H7z"/></svg>',
  inventory: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8M10 12h4"/></svg>',
  invmeta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
  journaux: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H7a2 2 0 00-2 2v13a2 2 0 002 2h10a2 2 0 002-2V6a2 2 0 00-2-2h-2"/><rect x="9" y="2.5" width="6" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>',
  // Un maillon NU. `acctlink` porte un cadenas — il dit « compte rattache »,
  // pas « lien ». Deux dessins proches disent deux choses differentes.
  lien: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 007.5.6l3-3a5 5 0 00-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 00-7.5-.6l-3 3a5 5 0 007 7L12.2 18.7"/></svg>',
  liquidation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 002.5 2.5z"/></svg>',
  loupe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><line x1="16" y1="16" x2="21" y2="21"/></svg>',
  loyalty: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
  mktstats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 118 2.83"/><path d="M22 12A10 10 0 0012 2v10z"/></svg>',
  navmenu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="16" y2="12"/><polyline points="18 15 21 18 18 21"/></svg>',
  newsletter: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
  // Un crayon SUR la feuille. Une feuille seule serait `pages` ou `impot` — trois
  // ecrans qui se ressembleraient a l en-tete.
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-5"/><path d="M18.4 2.6a2 2 0 012.8 2.8L12.8 13.8l-3.5 1 1-3.5z"/></svg>',
  nuage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19a4.5 4.5 0 000-9h-.3A6 6 0 005.9 11.6 3.7 3.7 0 006.5 19z"/></svg>',
  orders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
  pages: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>',
  payments: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/><line x1="7" y1="15" x2="11" y2="15"/><line x1="15" y1="15" x2="17" y2="15"/></svg>',
  // Une silhouette DEBOUT, bras ecartes : un mannequin. `customers` est un groupe
  // de bustes — ce n est pas la meme chose qu un modele de defile.
  personne: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5.2" r="3"/><line x1="12" y1="8.2" x2="12" y2="15.5"/><line x1="7.5" y1="11" x2="16.5" y2="11"/><path d="M9.2 21.5L12 15.5l2.8 6"/></svg>',
  // ⚠ LE PIED DE PAGE, PAS UN PIED. Le pictogramme remplace etait 🦶, et un pied
  // dessine a 17 px ne se lit pas ; la bande BASSE d une page, si — et c est ce
  // que l ecran regle. On remplace ce que l image VEUT DIRE, pas sa forme.
  pied: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="16" x2="21" y2="16"/><line x1="6.5" y1="19" x2="11" y2="19"/><line x1="14" y1="19" x2="17.5" y2="19"/></svg>',
  products: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7" stroke-width="3"/></svg>',
  promoprint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4z"/><line x1="14" y1="6" x2="14" y2="18" stroke-dasharray="2 2"/></svg>',
  promotions: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
  reco: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 10.7l-4.9 3.6L17 20l-5-3.6L7 20l1.9-5.7L4 10.7l6.1-1.9z"/></svg>',
  refunds: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.82"/></svg>',
  returns: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 00-4-4H4"/></svg>',
  sauvegarde: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>',
  secincident: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="13"/><circle cx="12" cy="16" r="0.6" fill="currentColor" stroke="none"/></svg>',
  securite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><rect x="9" y="10.5" width="6" height="4.5" rx="1"/><path d="M10.2 10.5V9.2a1.8 1.8 0 013.6 0v1.3"/></svg>',
  shipping: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="1"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>',
  social: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
  staffaccess: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="10" r="2.3"/><path d="M8.5 16.2a3.5 3.5 0 017 0"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  studio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l9-9"/><path d="M14 4l1.2 2.6L18 8l-2.8 1.4L14 12l-1.2-2.6L10 8l2.8-1.4z"/><path d="M19 15l.7 1.5L21 17l-1.3.6L19 19l-.7-1.4L17 17l1.3-.5z"/></svg>',
  suppliers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><rect x="9" y="12" width="6" height="9"/><path d="M3 9v11"/><path d="M21 9v11"/></svg>',
  support: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>',
  tableau: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>',
  telephone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .3 1.9.6 2.8a2 2 0 01-.5 2.1L8.1 9.8a16 16 0 006 6l1.2-1.1a2 2 0 012.1-.5c.9.3 1.8.5 2.8.6a2 2 0 011.8 2z"/></svg>',
  // ⚠ L ANSE EST OUVERTE, ET C EST LE SENS DE L ECRAN. `securite` porte un cadenas
  // FERME (ce qui est protege) ; ici on gere les verrous qu on LEVE. Deux cadenas
  // identiques auraient dit le contraire l un de l autre.
  verrou: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="11" width="14" height="10" rx="2"/><path d="M7.5 11V7a5 5 0 019.9-1"/></svg>',
};

/* ══ LE BROUILLON D UNE FENETRE D EDITION ═══════════════════════
 * ⚠⚠ POURQUOI UNE AIDE PARTAGEE PLUTOT QU UN TROISIEME BLOC A LA MAIN.
 * L inventaire du 2026-08-20 a compte DEUX fenetres sur 88 protegees contre la
 * perte de saisie (l assistant Produit, les Depenses) et une vingtaine de
 * formulaires longs qui ne le sont pas. Les deux blocs existants ont chacun paye
 * ses erreurs ; les recopier vingt fois, c est vingt occasions d en oublier une.
 * Les cinq regles qu ils ont apprises sont donc ICI, une fois :
 *
 *  ① ETRANGLE SUR GESTE, JAMAIS SUR MINUTERIE SEULE. Une ecriture periodique
 *    passe pour de l activite et garde la session ouverte toute la nuit (vecu,
 *    corrige en 1.20.8 : le minuteur d inactivite n ecoute que la page).
 *  ② IMMEDIAT AVANT TOUTE FERMETURE, et LES VALEURS SONT PRISES MAINTENANT.
 *    C etait le defaut n°1 des Depenses : l ecriture etait differee de 3 s et la
 *    fermeture vidait le formulaire avant que la minuterie ne parte. Seul ce qui
 *    avait ete ecrit AVANT survivait — la categorie, et rien d autre.
 *  ③ UN FORMULAIRE VIDE NE MERITE AUCUNE QUESTION.
 *  ④ ON DEMANDE, ON NE DECIDE PAS. Fermer en gardant en silence est aussi
 *    surprenant que fermer en jetant : dans les deux cas la personne ne sait pas
 *    ce qu il est advenu de son travail.
 *  ⑤ UN ECHEC D ENREGISTREMENT SE DIT. Se croire a l abri est pire que de savoir
 *    qu on ne l est pas.
 *
 * ⚠ LE BROUILLON NE VIT PAS ICI. Une fenetre native est chargee en
 * data:text/html : son origine est null et localStorage y leve SecurityError
 * (MESURE — banc-executer-page.js en fait un cas d epreuve). Il vit dans le
 * stockage du SITE, par le pont, sous une entree par (portee, cle) et par profil.
 *
 * ⚠ LA QUESTION DE FERMETURE N EST PAS DESSINEE ICI, et c est le point le plus
 * important du montage. Le bouton << Fermer >> dessine dans la page passe par
 * szPont.fermer() → pont:fermer → win.close(), et le bouton X du cadre de Windows
 * arrive au MEME endroit : le garde de close() dans ouvrirNative. Une question
 * dessinee ici ferait DEUX habillages pour la meme question, dont un seul
 * couvrirait le X — c est-a-dire le chemin le plus courant. La page se contente
 * donc de LEVER UN DRAPEAU (szPont.brouillonSale) et de repondre a deux appels
 * que le principal lui fait au moment de fermer.
 *
 * MODE D EMPLOI, dans la fenetre :
 *   szBrouillonBrancher({
 *     portee: 'client',                  // nomme le formulaire
 *     cle:     function(){ return ID || '__new__'; },   // nomme CE QU ON EDITE
 *     actif:   function(){ return !!FORM; },            // un formulaire est ouvert
 *     rempli:  function(){ return ...; },               // y a-t-il quelque chose a perdre
 *     valeurs: function(){ return {...}; },             // SYNCHRONE, appele MAINTENANT
 *     remplir: function(v){ ... },                      // restaure
 *     ttlMin:  720
 *   });
 *   szBrouillonEcouter();      // une fois : delegue sur document, survit aux redessins
 *   szBrouillonProposer();     // a l ouverture du formulaire
 *   szBrouillonJeter();        // apres un enregistrement REUSSI
 */
const JS_BROUILLON = () => `
var _BR = null;          // la declaration de la fenetre
var _BR_T = null;        // minuterie de l ecriture differee
var _BR_DERNIER = '';    // derniere valeur ecrite : on n envoie rien d inutile
var _BR_SALE = false;    // etat annonce a la coquille
var _BR_ECOUTE = false;
/* ⚠ LE TIROIR DE CETTE FENETRE. Appris a l ouverture, pendant que la session est
   encore la, et repasse a chaque ecriture. C est ce qui fait qu une saisie
   survit a une session tombee ET revient a la bonne personne — voir la note de
   _brsProfil dans pont.js. */
var _BR_PROFIL = '';

function szBrouillonBrancher(cfg){ _BR = cfg || null; }

function _brPont(){ return (window.szPont && window.szPont.appeler) ? window.szPont : null; }
function _brActif(){
  if (!_BR || !_brPont()) return false;
  try { return _BR.actif ? !!_BR.actif() : true; } catch (e) { return false; }
}
function _brRempli(){ try { return !!(_BR && _BR.rempli && _BR.rempli()); } catch (e) { return false; } }
function _brCle(){
  try { return String((_BR && _BR.cle ? _BR.cle() : '') || '') || '__new__'; }
  catch (e) { return '__new__'; }
}
function _brValeurs(){ try { return (_BR && _BR.valeurs) ? _BR.valeurs() : null; } catch (e) { return null; } }

/* Le drapeau vers la coquille. C est LUI qui fait poser la question au bouton X
   du cadre : sans lui, le principal ferme la fenetre sans rien demander et
   l ecriture differee n a jamais lieu. */
function _brSale(on){
  var v = !!on;
  if (v === _BR_SALE) return;
  _BR_SALE = v;
  try { if (window.szPont && window.szPont.brouillonSale) window.szPont.brouillonSale(v); } catch (e) {}
}
function szBrouillonEtat(){ return _BR_SALE; }

function _brEcrire(v){
  var txt = '';
  try { txt = JSON.stringify(v); } catch (e) { txt = ''; }
  /* ON N ENVOIE QUE SI QUELQUE CHOSE A CHANGE : un brouillon peut porter une
     image en base64, et le pont n a pas a la reporter a chaque frappe. */
  if (txt && txt === _BR_DERNIER) return Promise.resolve({ ok: true });
  return _brPont().appeler('brouillon:ecrire', _BR.portee, _brCle(), v, _BR.ttlMin || 0, _BR_PROFIL)
    .then(function(r){
      if (r && r.ok) { _BR_DERNIER = txt; return r; }
      /* ⚠ UN ECHEC SE DIT, ET ON NOMME LA VRAIE RAISON : << trop gros >> et
         << stockage plein >> ne se corrigent pas de la meme facon (enregistrer
         maintenant, ou fermer un autre formulaire). Les confondre ferait chercher
         au mauvais endroit.
         ⚠ UN ECHEC SE DIT. Le site avale l echec du stockage plein ; ici on le
         montre, sinon on croit son travail a l abri alors qu il ne l est pas. */
      if (typeof szDire === 'function') {
        szDire(r && r.motif === 'trop_gros'
          ? '${T("Saisie trop volumineuse pour un brouillon. Enregistrez-la.")}'
          : '${T("Le brouillon n’a pas pu être conservé (stockage du poste plein).")}', 'att');
      }
      return r || { ok: false };
    }, function(){ return { ok: false }; });
}

/* Sur geste, etrangle a 3 s. ⚠ Le drapeau, lui, est leve TOUT DE SUITE : entre la
   frappe et l ecriture il y a trois secondes pendant lesquelles le bouton X doit
   deja poser la question. */
function szBrouillonPoser(){
  if (!_brActif()) { _brSale(false); return; }
  _brSale(_brRempli());
  clearTimeout(_BR_T);
  _BR_T = setTimeout(function(){ _BR_T = null; szBrouillonMaintenant(); }, 3000);
}

/* Immediat, et les valeurs sont prises MAINTENANT. Rend une promesse : le
   principal attend cette ecriture avant de laisser la fenetre partir. */
function szBrouillonMaintenant(){
  clearTimeout(_BR_T); _BR_T = null;
  if (!_brActif() || !_brRempli()) return Promise.resolve({ ok: true });
  var v = _brValeurs();
  if (!v) return Promise.resolve({ ok: true });
  return _brEcrire(v);
}

function szBrouillonJeter(){
  clearTimeout(_BR_T); _BR_T = null;
  _BR_DERNIER = ''; _brSale(false);
  if (!_BR || !_brPont()) return Promise.resolve({ ok: true });
  return _brPont().appeler('brouillon:jeter', _BR.portee, _brCle(), _BR_PROFIL)
    .then(function(r){ return r || { ok: true }; }, function(){ return { ok: true }; });
}

/* ⚠ DELEGUE SUR document, ET UNE SEULE FOIS. Les fenetres redessinent leur
   formulaire entier a chaque etape : des ecouteurs poses sur les champs
   dispararaitraient avec eux, et le brouillon cesserait de suivre la saisie sans
   que rien ne le dise. */
function szBrouillonEcouter(){
  if (_BR_ECOUTE) return;
  _BR_ECOUTE = true;
  document.addEventListener('input', szBrouillonPoser, true);
  document.addEventListener('change', szBrouillonPoser, true);
}

/* ══ LIRE ET REPOSER UN FORMULAIRE QUI NE VIT QUE DANS LE DOM ═══════════
   ⚠ C EST LE CAS DE PRESQUE TOUTES LES FENETRES, et c est la raison de fond du
   probleme : l etat du formulaire n est ni dans une variable ni dans le stockage.
   Il est dans les champs. Un redessin, une fermeture, et il n existe plus.
   Ces deux aides sont ici pour que chaque fenetre n ait qu a NOMMER ses champs :
   recopier la boucle vingt fois, c est vingt occasions d en oublier un.
   ⚠ ELLE REND null SI LE FORMULAIRE N EST PAS DESSINE. Sans ce garde, la
   fermeture ecrirait un brouillon de champs vides PAR-DESSUS le vrai — la
   << perte >> la plus vicieuse, puisqu elle passe par le mecanisme qui devait
   proteger.
   ⚠ ET ON NE MET JAMAIS UN MOT DE PASSE DEDANS. Le brouillon vit dans le
   stockage du navigateur : y deposer un mot de passe en clair serait creer une
   fuite pour eviter une contrariete. Les fenetres qui en portent un l excluent
   de leur liste de champs, et le disent a cet endroit-la. */
function szBrouillonDuDom(champs, cases){
  var l = champs || [], c = cases || [];
  if (!l.length || !document.getElementById(l[0])) return null;
  var v = { _c: {} };
  l.forEach(function(id){ var e = document.getElementById(id); if (e) v[id] = e.value; });
  c.forEach(function(id){ var e = document.getElementById(id); if (e) v._c[id] = !!e.checked; });
  return v;
}
/* ⚠ LES CHAMPS SE REPOSENT APRES remplir, PAS SEULEMENT DEDANS (2026-10-07).
   Un remplir qui redessine depuis l etat (Offres, Campagnes) effacait ce qu il
   venait de poser : << Reprendre >> rendait un formulaire VIDE, et le geste
   suivant ecrivait ce vide par-dessus le bon brouillon. Seulement pour un releve
   de champs (signature _c de szBrouillonDuDom) : un brouillon-modele (Studio,
   editeur promo, sondage) n a pas d identifiants a poser.
   Puis un change par champ : les blocs qui dependent d une liste (type de rabais,
   portee, statut d un retour, type de coupon) suivent la valeur reposee. */
function _brReposerDom(v){
  if (!v || typeof v !== 'object' || !v._c || typeof v._c !== 'object') return;
  szBrouillonAuDom(v);
  Object.keys(v).concat(Object.keys(v._c)).forEach(function(id){
    if (id.charAt(0) === '_') return;
    var e = document.getElementById(id); if (!e) return;
    try { e.dispatchEvent(new Event('change', { bubbles: true })); } catch (x) {}
  });
}
function szBrouillonAuDom(v){
  if (!v) return;
  Object.keys(v).forEach(function(k){
    if (k === '_c') return;
    var e = document.getElementById(k); if (e) e.value = v[k];
  });
  Object.keys(v._c || {}).forEach(function(k){
    var e = document.getElementById(k); if (e) e.checked = !!v._c[k];
  });
}
/* Y a-t-il quelque chose a perdre ? Vrai des qu UN des champs nommes porte
   quelque chose. ⚠ Pour un formulaire de MODIFICATION, une fenetre passe plutot
   sa propre comparaison : un formulaire identique a la fiche enregistree n a rien
   a proposer, et proposer de << reprendre >> l etat deja en base ne ferait
   qu inquieter. */
function szBrouillonQuelqueChose(v, champs){
  if (!v) return false;
  var l = champs && champs.length ? champs : Object.keys(v);
  for (var i = 0; i < l.length; i++) {
    if (l[i] === '_c') continue;
    if (String(v[l[i]] == null ? '' : v[l[i]]).trim()) return true;
  }
  return false;
}

/* ⚠⚠ QUATRE PHRASES ECRITES EN ENTIER, PAS DEUX RADICAUX PLUS UN << s >>.
   Ces deux lignes etaient des litteraux NUS doublement fautifs : pas traduits,
   et pluralises en ajoutant une lettre. En francais ca marche ; en anglais le
   pluriel ne se fabrique pas toujours ainsi, et un << s >> colle a part ne
   passe par aucun dictionnaire.
   ⚠ ELLES PARAISSENT DANS LES DIX-NEUF FENETRES qui gardent un brouillon —
   c est la duree que lit la boite << Une saisie non terminee >>. */
function _brIlYa(min){
  var m = Math.max(1, Math.round(min || 1));
  if (m < 60) {
    return (m > 1 ? '${T("il y a {0} minutes")}' : '${T("il y a {0} minute")}')
      .split('{0}').join(m);
  }
  var h = Math.round(m / 60);
  return (h > 1 ? '${T("il y a {0} heures")}' : '${T("il y a {0} heure")}')
    .split('{0}').join(h);
}

/* ══ LA QUESTION DE LA FERMETURE, DESSINEE ICI ════════════════════
   ⚠⚠ ELLE ETAIT POSEE PAR WINDOWS, ET C ETAIT UNE FAUTE. La 3.72.0 utilisait
   dialog.showMessageBoxSync : une boite du SYSTEME, donc fond clair, accent bleu
   et boutons de Windows au milieu d une application sombre. Signale le 2026-08-20,
   capture a l appui : << les fenetre doivent etre native ici et suivre notre
   theme >>. C est mot pour mot la lecon du menu systeme de la 1.55.1 (<< je perds
   mon theme et je dois cliquer >>), dont la reponse avait deja ete d abandonner le
   composant du systeme.

   ⚠ POURQUOI DANS LA PAGE PLUTOT QUE DANS UNE FENETRE A NOUS. Pendant un close
   EMPECHE, la page est encore vivante : elle a deja sa feuille de style, son
   theme jour/nuit, sa police. Une petite fenetre sans cadre marcherait aussi,
   mais il faudrait la placer, la centrer, la fermer, lui faire suivre le theme et
   lui parler par un canal de plus — pour obtenir exactement ce que la page a
   deja. Le principal GARDE LA DECISION : il demande seulement a la page
   d afficher et de rapporter le choix.

   Rend 0 = conserver, 1 = jeter, 2 = revenir. Ne rend jamais rien d autre. */
/* (2026-11-27) La question est une VRAIE FENETRE quand le pont le permet ; la boite ci-dessous est le repli.
   Rend 0 (conserver), 1 (jeter) ou 2 (revenir) — la croix et Echap reviennent au formulaire. */
function szBrouillonDemander(){
  if (window.szPont && typeof window.szPont.dialogue === 'function') {
    return Promise.resolve(window.szPont.dialogue({ genre: 'choix', titre: '${T("Vous avez une saisie en cours")}',
        texte: '${T("Conservée, elle vous sera proposée à la réouverture de cette fenêtre.")} ${T("Jetée, elle est perdue.")}',
        boutons: [{ id: '1', lib: '${T("Jeter la saisie")}' }, { id: '2', lib: '${T("Revenir au formulaire")}' },
          { id: '0', lib: '${T("Conserver le brouillon")}', prim: true }], echap: '2' }))
      .then(function(r){ if (r === undefined) return _szBrouillonDemanderPage(); var n = parseInt(r, 10); return (n === 0 || n === 1) ? n : 2; },
        function(){ return _szBrouillonDemanderPage(); });
  }
  return _szBrouillonDemanderPage();
}
function _szBrouillonDemanderPage(){
  return new Promise(function(resoudre){
    var v = document.createElement('div');
    v.className = 'szbr-voile';
    v.innerHTML = '<div class="szbr-boite" role="dialog" aria-modal="true">'
      /* ⚠ UN TRACE, PAS UN EMOJI GRISE — et je viens de refaire l erreur corrigee
         le matin meme dans les 23 en-tetes : le crayon-sur-papier est un dessin
         CLAIR, et le filtre monochrome ne lui laisse que son fond. On ne grise pas
         un pictogramme, on le remplace. */
      + '<h3><span class="ico">${ICO.gabarit}</span> ${T("Vous avez une saisie en cours")}</h3>'
      + '<p>${T("Conservée, elle vous sera proposée à la réouverture de cette fenêtre.")} '
      + '${T("Jetée, elle est perdue.")}</p>'
      + '<div class="szbr-pied">'
      + '<button type="button" id="szbr-f-jeter">${T("Jeter la saisie")}</button>'
      + '<button type="button" id="szbr-f-revenir">${T("Revenir au formulaire")}</button>'
      + '<button type="button" class="prim" id="szbr-f-garder">${T("Conserver le brouillon")}</button>'
      + '</div></div>';
    document.body.appendChild(v);
    var fini = function(choix){
      if (v.parentNode) v.parentNode.removeChild(v);
      document.removeEventListener('keydown', clavier, true);
      resoudre(choix);
    };
    /* ⚠ ECHAP REVIENT AU FORMULAIRE, il ne jette pas. Une touche qui ferait perdre
       une saisie serait la pire des surprises — et Echap est justement la touche
       qu on presse quand on ne sait pas ce qui se passe. */
    var clavier = function(ev){
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fini(2); }
    };
    document.addEventListener('keydown', clavier, true);
    document.getElementById('szbr-f-garder').onclick = function(){ fini(0); };
    document.getElementById('szbr-f-jeter').onclick = function(){ fini(1); };
    document.getElementById('szbr-f-revenir').onclick = function(){ fini(2); };
    /* Le bouton par defaut prend le focus : la touche Entree conserve. */
    try { document.getElementById('szbr-f-garder').focus(); } catch (e) {}
  });
}

/* == FERMER UNE BOITE PAR SON BOUTON, ET DEMANDER SI QUELQUE CHOSE A ETE TAPE ==
   Sa regle du 2026-10-07 : << une fenetre ne doit se fermer que par son bouton
   Fermer ; si des donnees ont ete tapees, proposer une sauvegarde dans les
   brouillons avant de quitter ; si rien n a ete tape, ne pas le proposer >>.
   Avant, Fermer gardait le brouillon EN SILENCE, et un clic a cote fermait tout.
   << Quelque chose a ete tape >> = le drapeau _BR_SALE, leve par la frappe (et
   par une reprise) quand le formulaire porte une valeur. Conserver ecrit le
   brouillon MAINTENANT et l attend ; Jeter l efface ; Revenir ne fait rien. */
function szFermerBoite(fermer){
  var go = function(){ try { fermer(); } catch (e) {} };
  if (!_BR_SALE || !_brActif() || !_brRempli()) { clearTimeout(_BR_T); _BR_T = null; go(); return; }
  szBrouillonDemander().then(function(c){
    if (c === 0) szBrouillonMaintenant().then(function(){ _brSale(false); go(); }, function(){ go(); });
    else if (c === 1) { szBrouillonJeter(); go(); }
  });
}

/* La question de la REOUVERTURE. Rend une promesse resolue a true si la saisie a
   ete reprise. ⚠ Rien n est restaure sans le demander : un formulaire qui se
   remplirait tout seul de la saisie d hier est aussi surprenant qu un formulaire
   vide apres une heure de travail. */
function szBrouillonProposer(){
  if (!_brActif()) return Promise.resolve(false);
  return _brPont().appeler('brouillon:lire', _BR.portee, _brCle()).then(function(r){
    /* On retient le tiroir DES MAINTENANT, meme s il n y a rien a reprendre : si
       la session tombe plus tard, c est la seule chose qui dira ou ecrire. */
    if (r && r.profil) _BR_PROFIL = String(r.profil);
    if (!r || !r.ok || !r.brouillon) return false;
    return new Promise(function(resoudre){
      var v = document.createElement('div');
      v.className = 'szbr-voile';
      var quoi = (_BR.libelle ? _BR.libelle : '${T("Une saisie")}');
      v.innerHTML = '<div class="szbr-boite" role="dialog" aria-modal="true">'
        + '<h3><span class="ico">${ICO.gabarit}</span> ${T("Une saisie non terminée")}</h3>'
        /* L accord suit le libelle (2026-09-30) : << Un coupon >>, << Un projet du
           Studio >>, << Un sondage >>... six fenetres ecrivaient << laissee >>. */
        + '<p>' + quoi + ' ' + (/^Un /.test(quoi) ? '${T("a été laissé en cours")}' : '${T("a été laissée en cours")}') + ' <strong>'
        + _brIlYa(r.ilYaMin) + '</strong>${T(". La reprendre, ou repartir à neuf ?")}</p>'
        + '<p class="szbr-note">${T("Un brouillon disparaît de lui-même après")} '
        + Math.round((_BR.ttlMin || 720) / 60) + ' ${T("heures, et il est jeté dès que la fiche est enregistrée.")}</p>'
        + '<div class="szbr-pied">'
        + '<button type="button" id="szbr-non">${T("Repartir à neuf")}</button>'
        + '<button type="button" class="prim" id="szbr-oui">${T("Reprendre")}</button>'
        + '</div></div>';
      document.body.appendChild(v);
      var fini = function(repris){ if (v.parentNode) v.parentNode.removeChild(v); resoudre(repris); };
      document.getElementById('szbr-oui').onclick = function(){
        /* remplir rend false pour REFUSER (brouillon d un autre bloc, type ou
           formulaire) : on ne repose alors rien, sinon on contournerait sa ceinture. */
        var refuse = false;
        try { if (_BR.remplir) refuse = (_BR.remplir(r.brouillon) === false); } catch (e) {}
        if (!refuse) _brReposerDom(r.brouillon);
        /* La valeur restauree EST celle du stockage : sans cette ligne, le
           premier geste reecrirait a l identique un brouillon deja la. */
        try { _BR_DERNIER = JSON.stringify(r.brouillon); } catch (e) { _BR_DERNIER = ''; }
        _brSale(true);
        fini(true);
      };
      document.getElementById('szbr-non').onclick = function(){ szBrouillonJeter(); fini(false); };
    });
  }, function(){ return false; });
}

/* == LES TROIS PORTES QUE LE PROCESSUS PRINCIPAL APPELLE ===================
   ⚠⚠ SANS CES TROIS LIGNES, TOUT CE FICHIER EST INJOIGNABLE DEPUIS LA COQUILLE,
   ET LE MECANISME NE FAIT RIEN. Ce bloc est injecte DANS L IIFE de chaque
   fenetre : une declaration << function szBrouillonMaintenant() >> y est une
   liaison LEXICALE, pas une propriete du global. Le principal, lui, appelle
   << window.szBrouillonMaintenant >> par executeJavaScript — qui trouvait
   undefined, retombait sur null, et fermait la fenetre SANS ECRIRE. La question
   s affichait, on repondait << Conserver le brouillon >>, et rien n etait
   conserve. Vecu en 3.72.0.
   ⚠ C EST LE MEME PIEGE QUE << const Newsletter = ... >> ou << window.Admin >>,
   deja note deux fois dans ce depot et dans les bancs : une liaison lexicale
   n est PAS une propriete du global. Il se represente des qu on fait appeler du
   code de page par la coquille.
   ⚠ ON N EXPOSE QUE CES TROIS-LA, et pas tout le bloc : ce sont les seules que
   le principal a besoin d appeler. Le reste appartient a la fenetre. */
window.szBrouillonDemander = szBrouillonDemander;
window.szBrouillonEtat = szBrouillonEtat;   // (2026-11-28) la coquille demande, AVANT d'installer une mise à jour, s'il reste du non enregistré
window.szBrouillonMaintenant = szBrouillonMaintenant;
window.szBrouillonJeter = szBrouillonJeter;
`;

/* ══ « 300 SUR 1 245 » — UNE LISTE PLAFONNÉE DOIT LE DIRE ═══════════════════
   Les cœurs plafonnent leurs listes (accès 300, impressions 500, journal
   d'infolettre 300, récompenses 100…) et font voyager leur vrai total à côté.
   Restait à l'ÉCRIRE : `journaux.js` affichait « 1 245 entrée(s) » au-dessus
   d'un tableau de trois cents lignes qui s'arrête net. Ce n'est pas seulement
   muet, c'est CONTRADICTOIRE — le nombre annoncé et ce qu'on peut faire défiler
   ne se rejoignent jamais, et rien n'explique l'écart.

   ⚠ POURQUOI ICI PLUTÔT QUE DANS CHAQUE FENÊTRE. La formule existait déjà —
   une fois, dans `fidelisation.js`, sous le nom `compte()`. C'est exactement
   comme ça que naît une règle dupliquée : la deuxième copie dira « 300/1245 »,
   la troisième « 300 (1245) », et plus personne ne saura laquelle est la bonne.
   `JS_DIRE` est inclus par 78 fenêtres : une seule définition les atteint.

   ⚠ SANS TOTAL, ON N'INVENTE RIEN. `tot` absent ou plus petit que ce qu'on
   montre veut dire « la liste est complète » : on écrit le nombre, sans « sur ».
   Affirmer « 300 sur 300 » là où le cœur n'a rien dit serait une affirmation
   fabriquée par l'affichage. */
const JS_COMPTE = () => `
function szCompte(n, tot, sing, plur){
  n = Number(n) || 0; tot = Number(tot) || 0;
  var mot = (n > 1 ? plur : sing);
  if (!tot || tot <= n) return n + ' ' + mot;
  /* ⚠ LE << sur >> EST DU TEXTE, ET IL ETAIT RESTE FRANCAIS. Trouve le
     2026-09-13 en traduisant fidelisation : ce mot de trois lettres n entre pas
     dans le lexique du banc du residuel (quatre lettres au moins), et le
     compteur ne lit pas le socle. Il paraissait dans SEPT listes, en anglais
     comme en francais. Les mots singulier/pluriel, eux, arrivent deja traduits
     par la fenetre qui appelle. */
  return n + '${T(" sur ")}' + tot + ' ' + plur;
}
`;

/* ⚠⚠ CES BLOCS SONT DES FONCTIONS, PAS DES CONSTANTES — ET C’EST LA LANGUE QUI
   L’EXIGE. Une constante de module est évaluée UNE FOIS, au premier `require`.
   Un `T('…')` écrit dedans aurait donc figé la langue du démarrage : changer de
   langue n’aurait plus rien changé aux fenêtres, et rien ne l’aurait dit — le
   réglage aurait marché « sauf pour le socle », c’est-à-dire pour ce que TOUTES
   les fenêtres montrent. Une fonction se réévalue à chaque page bâtie.
   ⚠ Les fenêtres les interpolent donc avec des parenthèses : ${JS_DIRE()}. */
/* ══ LES MESURES — LA QUATRIÈME PIÈCE QUE LE DICTIONNAIRE N'ATTEINT PAS ══════
 * ⚠⚠ SA REMARQUE DU 2026-09-13, sur une capture : « 417 Mo ». `Mo`, `Ko`, `Go`
 * sont des abréviations FRANÇAISES ; l'anglais écrit `MB`, `KB`, `GB`. Elles
 * étaient écrites en dur dans cinq fenêtres — et aucun dictionnaire ne pouvait
 * les atteindre, parce qu'elles ne sont pas du texte : elles sont fabriquées
 * dans le script de la page, à l'exécution, à partir d'un nombre.
 *
 * ⚠ LE SYMBOLE DE LA MONNAIE NE SE COLLE PAS NON PLUS. En français-canadien on
 * écrit « 12,50 $ » ; en anglais canadien, « $12.50 » — le symbole CHANGE DE
 * CÔTÉ. Vingt-deux fenêtres l'ajoutaient à la main après le nombre. Douze
 * passaient déjà par `toLocaleString({ style: 'currency' })`, qui place le
 * symbole tout seul : c'est cette voie-là qui devient la seule.
 *
 * ➡ **CE QUI EST FABRIQUÉ À L'EXÉCUTION ÉCHAPPE AU RELEVÉ DES TEXTES.** C'est
 * la même leçon que `TETE`/`LIEU`/`SEP_DEC` (2026-09-13, en tête de ce
 * fichier), repayée sur un quatrième terrain : le chantier bilingue pouvait
 * être à zéro faute et la page anglaise annoncer quand même « 417 Mo ».
 *
 * ⚠ DEUX FORMES POUR LA MONNAIE, ET LA SECONDE N'EST PAS UN DOUBLON.
 * `szArgent` groupe les milliers (« $1,234.50 ») : c'est ce qu'on LIT.
 * `szArgentChamp` ne groupe pas, parce qu'un CHAMP DE SAISIE est relu par
 * `parseFloat` après avoir retiré tout ce qui n'est pas un chiffre — et
 * « 1,234.50 » y deviendrait « 1.234.50 », donc 1,234 $. Le champ de prix des
 * produits fait exactement ça.
 *
 * ⚠ CES FONCTIONS SONT POSÉES DANS LES 99 FENÊTRES (par `JS_DIRE`, que
 * `JS_SOCLE` inclut) : une fenêtre écrite demain les a sans que personne y
 * pense. Garde : `tools/banc-langue-mesures.js` refuse qu'une fenêtre
 * refabrique l'une des deux à la main.
 * ⚠ AUCUN ACCENT GRAVE ici non plus — le script vit dans un littéral de gabarit. */
const JS_MESURES = () => {
  const en = (LANGUE.langueCourante() === 'en');
  /* ⚠ `o` / `B` : l octet s abrege `o` en francais, `B` (byte) en anglais. */
  const unites = en ? ['B', 'KB', 'MB', 'GB', 'TB'] : ['o', 'Ko', 'Mo', 'Go', 'To'];
  /* De quel cote le symbole se pose, une fois pour toutes. `poser(x)` rend le
     morceau de code JS qui accole le symbole a la variable nommee `x`.
     ⚠ ECRIT EN CLAIR PLUTOT QU EN UN TOUR DE PASSE-PASSE sur la chaine : un
     `split`/`join` sur le nom de la variable marcherait et serait illisible — et
     se casserait au premier renommage, en silence. */
  const poser = (x) => (en ? "'$' + " + x : x + " + ' $'");
  const repli = poser('s');
  return `
function szArgent(n){
  var v = Number(n); if (!isFinite(v)) v = 0;
  try { return v.toLocaleString('${LIEU()}', { style: 'currency', currency: 'CAD' }); }
  catch (e) {
    var s = (Math.round(v * 100) / 100).toFixed(2).replace('.', '${SEP_DEC()}');
    return ${repli};
  }
}
function szArgentChamp(n){
  var v = Number(n); if (!isFinite(v)) v = 0;
  var s = (Math.round(v * 100) / 100).toFixed(2).replace('.', '${SEP_DEC()}');
  return ${repli};
}
/* ⚠ POUR UN MONTANT DEJA MIS EN FORME AILLEURS. Le Studio, par exemple, garde
   TROIS decimales sous la demi-cenne — un detourage coute 0,002 $, et
   « 0,00 $ » pour cinq cents photos ferait croire a la gratuite. Cette
   decision-la lui appartient ; seul le cote du symbole vient d ici. */
function szArgentSymbole(s){
  var t = String(s == null ? '' : s);
  return ${poser('t')};
}
/* ⚠⚠ LE NOMBRE SEUL, GROUPE — POSE LE 2026-09-14 (#102).
   Le Studio et la telephonie recomposaient leur montant a la main :
   << toFixed(2).replace('.', ',') >>. Le separateur decimal etait bon, et c est
   ce qui rendait la faute invisible — mais le GROUPEMENT DES MILLIERS manquait.
   << szArgent >> rend « 1 234,50 $ » ; la version a la main rendait
   « 1234,50 $ ». Deux ecrans voisins, deux ecritures du meme montant.
   ⚠ POURQUOI PAS << szArgent >> DIRECTEMENT : le Studio garde TROIS decimales
   sous la demi-cenne (un detourage coute 0,002 $), et << style:'currency' >> en
   impose deux. On separe donc ce qui appartient a la langue — groupement et
   separateur — de ce qui appartient a l ecran : le nombre de decimales.
   ⚠ SANS SYMBOLE : le cote du « $ » change avec la langue, et c est le travail
   de << szArgentSymbole >>. Deux pieces, deux questions. */
function szArgentNombre(n, dec){
  var v = Number(n); if (!isFinite(v)) v = 0;
  var d = (dec === 0 || dec) ? Number(dec) : 2;
  if (!isFinite(d) || d < 0 || d > 6) d = 2;
  try {
    return v.toLocaleString('${LIEU()}', { minimumFractionDigits: d, maximumFractionDigits: d });
  } catch (e) {
    return v.toFixed(d).replace('.', '${SEP_DEC()}');
  }
}
function szOctets(n){
  var o = Number(n); if (!isFinite(o) || o < 0) o = 0;
  var u = ${JSON.stringify(unites)}, i = 0, v = o;
  while (v >= 1024 && i < u.length - 1) { v = v / 1024; i++; }
  /* ⚠ LE MEME ARRONDI QU AVANT : une decimale sous dix, entier au-dela. Les
     cinq fenetres le faisaient deja ainsi — « 417 Mo » sur sa capture. Changer
     l arrondi en passant aurait fait DEUX modifications la ou il en fallait
     une, et la seconde n aurait ete demandee par personne. */
  var d = (i === 0 || v >= 10) ? 0 : 1;
  return v.toFixed(d).replace('.', '${SEP_DEC()}') + ' ' + u[i];
}
`;
};

/* ⚠⚠⚠ LES LIBELLÉS VENUS DES DONNÉES NE SE TRADUISENT **PAS** ICI, ET C'EST
 * UNE DÉCISION PRISE APRÈS AVOIR ESSAYÉ L'AUTRE (2026-09-13).
 *
 * Premier jet : une table `SZ_LIBELLES` posée dans le script de chaque
 * fenêtre, et un `szLibelle()` appelé aux quarante endroits qui affichent un
 * libellé. Ça marchait — et ça a fait échouer DEUX bancs d'un coup. La raison
 * est imparable : la table est un dictionnaire FRANÇAIS→anglais, donc poser la
 * table, c'est poser trente-trois mots français DANS la page anglaise.
 * `banc-langue-residuel` et `banc-langue-effet` les ont vus, et ils avaient
 * raison de les voir.
 *
 * ➡ **QUAND UN CONTRÔLE REFUSE LA SOLUTION, C'EST PARFOIS LA SOLUTION QUI EST
 *   MAUVAISE.** La tentation était de lui apprendre à fermer les yeux sur cette
 *   table-là. Le vrai remède était de ne pas mettre le français dans la page :
 *   la traduction se fait dans le PROCESSUS PRINCIPAL, sur le trajet des
 *   données (`pont:appeler` dans `main.js`), donc la fenêtre ne reçoit QUE de
 *   l'anglais et les quarante affichages n'ont pas eu à bouger.
 *
 * Voir `src/langue/libelles.js` et `_traduireLibelles` dans `main.js`. */

/* ══ LES VERBES DE FINITION ═══════════════════════════════════════════════
   ⚠⚠ ILS VIVENT DANS JS_DIRE, ET PAS DANS JS_SOCLE — mesure du 2026-09-19,
   faite parce qu un banc a refuse << szPied is not defined >> sur une fenetre
   qui embarque pourtant le socle :

       JS_SOCLE    embarque par   4 fenetres sur 103
       JS_DIRE     embarque par 100 fenetres sur 103
       JS_ACTIVITE embarque par  96 fenetres sur 103

   Le bloc qui s appelle << socle >> n est PAS celui que les fenetres
   embarquent. Poser un verbe universel dans JS_SOCLE, c est le rendre
   disponible a quatre ecrans et absent des quatre-vingt-dix-neuf autres — et
   le defaut ne se voit qu a l execution, une fenetre a la fois.
   ⚠ Le nom ment, et on ne le renomme pas aujourd hui : 103 fenetres le citent.
   On ecrit ou ca marche, et on dit pourquoi.

   ⚠ AUCUN ACCENT GRAVE : litteral de gabarit. */
const JS_FINITIONS = () => `
/* szTransition(fn) — le redessin qui se voit, par transition de vue.
   ⚠ IL NE S ALLUME PAS TOUT SEUL : une transition de vue FIGE l ecran le temps
   de la prise, et sur un redessin qui revient toutes les deux secondes (le
   panier du Studio, le bandeau des lots) elle ferait clignoter l interface en
   permanence. Une fenetre l adopte en remplacant dessiner() par
   szTransition(dessiner), apres qu on l ait regardee.
   ⚠ TROIS REPLIS : pas de startViewTransition, mouvement reduit demande, ou la
   fonction leve. Et TOUJOURS une promesse en retour, sans quoi un appelant qui
   enchaine sur .then() marcherait dans un cas et pas dans l autre. */
function szTransition(fn){
  if (typeof fn !== 'function') return Promise.resolve();
  var doux = false;
  try { doux = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (doux || !document.startViewTransition) {
    try { fn(); } catch (e) { return Promise.reject(e); }
    return Promise.resolve();
  }
  try {
    var t = document.startViewTransition(fn);
    return t.finished.catch(function(){});
  } catch (e) {
    try { fn(); } catch (e2) { return Promise.reject(e2); }
    return Promise.resolve();
  }
}

/* szPied(compte, gestes) — ce qui FERME une liste.
     . compte : ce que la fenetre veut dire du nombre, deja traduit chez elle ;
     . gestes : le HTML des boutons suivants, ou rien.
   ⚠ AUCUN TEXTE N EST FABRIQUE ICI. Le socle ne connait ni la langue de la
   fenetre ni ce qu elle compte — un pluriel decide dans le socle serait faux
   une fois sur deux, et poser du francais dans un fichier partage par 102
   fenetres creerait une dette de langue a 102 endroits.
   ⚠ RIEN N EST RENDU SI L APPELANT N A RIEN A DIRE : un etat vide a deja son
   propre dessin, et << fin de la liste >> sous une liste qui n a jamais
   commence serait faux. */
function szPied(compte, gestes){
  var c = (compte == null) ? '' : String(compte);
  var g = gestes || '';
  if (!c && !g) return '';
  return '<div class="sz-pied">'
    + (c ? '<span class="cpt">' + c + '</span>' : '')
    + (g ? '<span class="gestes">' + g + '</span>' : '')
    + '</div>';
}

/* ══ szCSV — LE TABLEAU, EN FICHIER ═══════════════════════════════════════
   szCSV(entetes, lignes) rend le texte d un CSV. entetes = tableau de titres,
   lignes = tableau de tableaux de valeurs.

   ⚠ LE BOM EN TETE, ET CE N EST PAS DECORATIF : sans lui, Excel lit un fichier
   UTF-8 comme du latin-1 et toutes les accentuees sortent en charabia. C est le
   premier reproche qu on entend sur un export, et il n a rien a voir avec les
   donnees. bankrec.js le pose deja ; on fait pareil.

   ⚠ LA VIRGULE COMME SEPARATEUR, comme bankrec.js — et pas le point-virgule,
   meme si c est la convention d Excel en francais. DEUX conventions d export
   dans la meme application seraient pires qu une seule imparfaite : le comptable
   en apprend UNE.

   ⚠ TOUT EST ENTRE GUILLEMETS, et les guillemets internes doubles. Un nom de
   fournisseur contenant une virgule decalerait sinon toutes les colonnes a
   partir de lui — et ca ne se voit qu une fois le fichier ouvert. */
function szCSV(entetes, lignes){
  var q = function(v){
    if (v == null) return '""';
    return '"' + String(v).split('"').join('""') + '"';
  };
  var out = '\\ufeff';
  if (entetes && entetes.length) out += entetes.map(q).join(',') + '\\n';
  (lignes || []).forEach(function(l){ out += (l || []).map(q).join(',') + '\\n'; });
  return out;
}

/* ══ szExporter — ECRIRE LE FICHIER, ET DIRE OU IL EST ALLE ═══════════════
   szExporter(nom, contenu, quoi) ecrit dans le dossier des exports et annonce
   le resultat par dire(). quoi = ce qu on a exporte, deja traduit chez
   l appelant (<< La liste >>, << Le journal >>...).

   ⚠⚠ CE VERBE EXISTAIT DEJA DANS LA COQUILLE et DEUX fenetres sur 102 s en
   servaient (catalogio, sociaux). Ce n est donc pas une capacite qu on ajoute,
   c est une capacite qu on RAMENE au socle — la difference compte : rien de
   neuf n est a eprouver cote coquille.

   ⚠ LE REPLI DE LA VIEILLE COQUILLE EST OBLIGATOIRE. Le site se met a jour
   avant l application : une fenetre peut appeler un verbe que la coquille
   installee ne connait pas encore. Sans ce test, le bouton ne ferait RIEN et
   personne ne saurait pourquoi. catalogio le fait deja, mot pour mot.

   ⚠ ON NOMME LE DOSSIER REEL, PAS << le dossier des exports >>. C est la
   phrase qui trompait des qu un dossier personnel etait regle. Et on relit le
   dossier APRES l ecriture : le repli se decide au moment d ecrire, pas au
   dernier dessin. */
function szExporter(nom, contenu, quoi){
  var P0 = window.szPont;
  if (!P0 || !P0.enregistrerExport) {
    szDire('${T("Mise à jour de l’application requise.")} '
      + '${T("Fermez et relancez l’application : elle se met à jour au démarrage.")}', 'err');
    return Promise.resolve(false);
  }
  if (!nom || contenu == null) {
    szDire('${T("Rien à exporter.")}', 'att');
    return Promise.resolve(false);
  }
  return P0.enregistrerExport(nom, contenu).then(function(res){
    if (!res || !res.ok) {
      szDire('${T("Écriture impossible :")} ' + ((res && res.error) || '?'), 'err');
      return false;
    }
    var fin = function(d){
      var ou = (d && d.dir) ? d.dir : '${T("le dossier des exports")}';
      szDire((quoi || '${T("Le fichier")}') + ' ${T("enregistré :")} ' + nom
        + ' ${T("— dans")} ' + ou + '.'
        + ((d && d.repli) ? ' ${T("Votre dossier ne répondait pas.")}' : ''),
        (d && d.repli) ? 'att' : 'bon');
      return true;
    };
    if (!P0.dossierExports) return fin(null);
    return P0.dossierExports().then(fin).catch(function(){ return fin(null); });
  });
}

/* ⚠ EXPOSITION GARDEE, ET UN BANC L A EXIGEE. Le banc des mesures de langue
   execute les recettes du socle DANS NODE, ou window n existe pas : une
   affectation nue au premier niveau leve << window is not defined >> et
   emporte les quatre recettes avec elle. Le socle tourne dans DEUX mondes, et
   tout ce qui s ecrit a son premier niveau doit valoir dans les deux. */
try {
  if (typeof window !== 'undefined') {
    window.szTransition = szTransition;
    window.szPied = szPied;
    window.szCSV = szCSV;
    window.szExporter = szExporter;
  }
} catch (e) {}
`;

/* ══ LES DATES LISIBLES — szJour / szQuand (2026-09-29) ══════════════════════
   Le site envoie souvent ses dates DEJA mises en forme par
   toLocaleDateString('fr-CA') — ce qui donne « 2026-08-22 », la forme ISO. Une
   sonde passee sur les 1116 rendus en a trouve dans plus de vingt fenetres.
   ➡ szJour(v)  : « 22 août 2026 »            (date seule)
     szQuand(v) : « 22 août 2026, 10 h 05 »   (avec l heure s il y en a une)
     szQuand(v, true) garde les secondes (journaux) : « 22 août 2026, 10:05:33 »
   ⚠ CE QUI NE RESSEMBLE PAS A UNE DATE REVIENT TEL QUEL : on ne devine rien.
   ⚠ UNE DATE SEULE EST UN JOUR LOCAL : new Date('2026-08-22') serait minuit
     UTC, donc le 21 au Quebec.
   ⚠ AUCUNE EXPRESSION REGULIERE : ce script vit dans un litteral de gabarit,
     ou un antislash se perd. On lit les positions a la main. */
const JS_DATES = () => `
function szDateLue(v){
  if (v == null || v === '') return null;
  if (v instanceof Date) return isNaN(v.getTime()) ? null : { d: v, h: true };
  if (typeof v === 'number') { var dn = new Date(v); return isNaN(dn.getTime()) ? null : { d: dn, h: true }; }
  var s = String(v).trim();
  if (s.length < 10 || s.charAt(4) !== '-' || s.charAt(7) !== '-') return null;
  var a = +s.slice(0, 4), m = +s.slice(5, 7), j = +s.slice(8, 10);
  if (!(a > 1900) || !(m >= 1 && m <= 12) || !(j >= 1 && j <= 31)) return null;
  if (s.length === 10) return { d: new Date(a, m - 1, j), h: false };
  var c = s.charAt(10);
  if ((c === 'T' || c === ' ') && s.charAt(13) === ':') {
    var d = new Date(c === ' ' ? s.slice(0, 10) + 'T' + s.slice(11) : s);
    if (!isNaN(d.getTime())) return { d: d, h: true };
  }
  return null;
}
/* Un nombre a la francaise : « 0,9 », « 8,5 », « 4,25 » — au plus << dec >>
   decimales (2 par defaut), sans zeros inutiles. Pour les MONTANTS : szArgent. */
function szNombre(n, dec){
  var v = Number(n); if (!isFinite(v)) return n == null ? '' : String(n);
  var d = (dec === 0 || dec) ? Number(dec) : 2;
  try { return v.toLocaleString('${LIEU()}', { maximumFractionDigits: d }); }
  catch (e) { return String(v); }
}
/* Le singulier ou le pluriel, selon la REGLE DE LA LANGUE (2026-09-29) :
   en francais 0 et 1 sont au singulier (« 0 produit », « 1 produit »), en
   anglais seul 1 l est (« 0 products »). Remplace les « produit(s) » : une
   fenetre qui sait compter n a pas a laisser le lecteur accorder. */
/* LA VIGNETTE D UN PRODUIT DANS UNE LISTE (2026-10-12, sa demande : << la photo de mon article dans le
   petit rond >>, et en compact << simplement un point >>). La photo est posee PAR-DESSUS l initiale : si
   elle ne se charge pas, elle s efface et l initiale reste. En compact (.compacte), le rond devient un
   point a la couleur de la categorie (CSS_REFONTE). Seule une adresse https passe. */
function szVignette(url, ini, cc, titre){
  var e = function(x){ return String(x == null ? '' : x).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); };
  var coul = /^#[0-9a-f]{3,8}$/i.test(cc || '') ? cc : '';
  var ok = /^https:[/][/]/i.test(String(url || ''));
  return '<span class="rf-av sz-vig' + (coul ? ' tc' : '') + (ok ? ' a-photo' : '') + '"'
    + (coul ? ' style="--cc:' + coul + '"' : '') + ' title="' + e(titre) + '" aria-hidden="true">'
    + (ok ? '<img src="' + e(url) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer"'
      + ' data-c="a-photo" onerror="this.parentNode.classList.remove(this.dataset.c);this.remove()">' : '')
    + '<b>' + e(String(ini || '?').charAt(0).toUpperCase()) + '</b></span>';
}
/* LA PAGINATION D UNE LISTE (2026-12-28, sa demande) : ‹ 1 2 3 … 9 › — chaque numéro mène à sa page.
   Flèches et numéros portent data-szpage (page comptée depuis 0) ; la fenêtre branche le clic. */
function szPagesNav(page, nb){
  if (nb < 2) return '';
  var vus = [0, nb - 1, page - 1, page, page + 1]; if (page < 3) vus.push(1, 2, 3); if (page > nb - 4) vus.push(nb - 2, nb - 3, nb - 4);
  vus = vus.filter(function(n, i){ return n >= 0 && n < nb && vus.indexOf(n) === i; }).sort(function(a, b){ return a - b; });
  var h = '<span class="sz-nav" role="navigation" aria-label="${T("Pages")}"><button type="button" data-szpage="' + (page - 1) + '" title="${T("Page précédente")}" aria-label="${T("Page précédente")}"' + (page <= 0 ? ' disabled' : '') + '>‹</button>';
  vus.forEach(function(n, i){
    if (i && n - vus[i - 1] > 1) h += '<span class="tr">…</span>';
    h += '<button type="button" data-szpage="' + n + '"' + (n === page ? ' class="ici" aria-current="page"' : '') + ' aria-label="${T("Page")} ' + (n + 1) + '">' + (n + 1) + '</button>';
  });
  return h + '<button type="button" data-szpage="' + (page + 1) + '" title="${T("Page suivante")}" aria-label="${T("Page suivante")}"' + (page >= nb - 1 ? ' disabled' : '') + '>›</button></span>';
}
/* Le nom d utilisateur de l autre personne, quand le serveur le connaît : il remplace « un autre utilisateur ». */
function szQui(texte, r){
  var n = r && (r.parQui || (r.motif === 'deja_en_cours' && r.par)) || '';
  n = String(n).replace(/[<>&"]/g, '').trim();
  return n && texte ? String(texte).split('${T("un autre utilisateur")}').join(n) : texte;
}
function szPl(n, sing, plur){
  var v = Math.abs(Number(n) || 0);
  var en = ${LANGUE.langueCourante() === 'en' ? 'true' : 'false'};
  return en ? (v === 1 ? sing : plur) : (v < 2 ? sing : plur);
}
function szJour(v){
  var x = szDateLue(v);
  if (!x) return v == null ? '' : String(v);
  try { return x.d.toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short', year: 'numeric' }); }
  catch (e) { return String(v); }
}
function szQuand(v, secondes){
  var x = szDateLue(v);
  if (!x) return v == null ? '' : String(v);
  if (!x.h) return szJour(v);
  try {
    if (secondes) {
      var p2 = function(n){ return (n < 10 ? '0' : '') + n; };
      return szJour(v) + ', ' + p2(x.d.getHours()) + ':' + p2(x.d.getMinutes()) + ':' + p2(x.d.getSeconds());
    }
    return x.d.toLocaleString('${LIEU()}', { dateStyle: 'medium', timeStyle: 'short' });
  } catch (e) { return String(v); }
}
/* ── L INTERRUPTEUR DU RELOOKING 2026 (2026-10-04) ───────────────────────────
   Un oui/non pleine ligne : un titre, une phrase qui dit ce qu il change, et
   le curseur a droite. C est un <input type=checkbox> : << .checked >>, les
   brouillons et les lecteurs d ecran le lisent comme avant. Styles : .sz-inter
   dans CSS_REFONTE. ⚠ Nom NEUF expres : une vingtaine de fenetres ont deja
   leur propre << .bascule >>, chacune differente. */
function szInter(id, titre, aide, on, attrs){
  return '<label class="sz-inter" for="' + id + '"><span class="sz-inter-t"><span class="t1">' + titre + '</span>'
    + (aide ? '<span class="t2">' + aide + '</span>' : '') + '</span>'
    + '<input type="checkbox" role="switch" id="' + id + '"' + (on ? ' checked' : '') + (attrs ? ' ' + attrs : '') + '>'
    + '<span class="sz-inter-g" aria-hidden="true"></span></label>';
}
`;

/* La traduction pendant la frappe (2026-10-07) : aucune chaine visible, donc pas une fabrique. */
const JS_JUMEAUX = "/* == CHAMP FRANCAIS -> CHAMP ANGLAIS, PENDANT LA FRAPPE (2026-10-07) ==========\n   Sa demande : << on tape en francais et ca traduit en anglais >>, partout ou un\n   couple FR / (anglais) existe. Pose UNE fois, ici, pour toutes les fenetres :\n   un ecouteur delegue sur document survit aux redessins (paliers, menus IVR).\n   Le jumeau anglais se trouve :\n     A. par l identifiant : x -> x-en (ou x-fr -> x-en), x -> xEN / xEn / xen ;\n     B. par un attribut data- dans la meme ligne : v -> vEN / vEn, vFr -> vEn,\n        ou l attribut N -> Nen de meme valeur (guides de tailles) ;\n     C. ou par data-jumeau-fr=\"<id du champ francais>\" pose sur le champ anglais.\n   On ne remplit QUE si le champ anglais est vide ou porte encore la derniere\n   traduction automatique ; des qu on y tape soi-meme, il n est plus touche.\n   Le champ rempli recoit un evenement input : le brouillon et l etat << modifie >>\n   le voient. La traduction passe par le pont (langue:traduire) ; un echec ne\n   recopie JAMAIS le francais. */\n(function(){\n  if (typeof window === 'undefined' || typeof document === 'undefined' || !document.addEventListener || window.__szJumeaux) return; window.__szJumeaux = true;\n  function _jmEstTexte(e){\n    return !!(e && !e.disabled && !e.readOnly && (e.tagName === 'TEXTAREA'\n      || (e.tagName === 'INPUT' && /^(text|search|)$/i.test(e.type || ''))));\n  }\n  function _jmEstAnglais(e){\n    if (e.hasAttribute && e.hasAttribute('data-jumeau-fr')) return true;\n    if (/(-en|EN|En)$/.test(e.id || '') || /^(.+)(en)$/.test(e.id || '') && document.getElementById((e.id || '').slice(0, -2))) return true;\n    for (var i = 0; i < e.attributes.length; i++) {\n      var a = e.attributes[i];\n      if (a.name.indexOf('data-') === 0 && (/(EN|En)$/.test(a.value) || /en$/.test(a.name))) return true;\n    }\n    return false;\n  }\n  function _jmParId(id){ return id ? document.getElementById(id) : null; }\n  function _jmJumeau(fr){\n    var id = fr.id || '', c;\n    if (id) {\n      var base = id.replace(/-fr$/, '');\n      c = _jmParId(base + '-en') || _jmParId(id + 'EN') || _jmParId(id + 'En') || _jmParId(id + 'en');\n      if (c && c !== fr) return c;\n      c = document.querySelector('[data-jumeau-fr=\"' + id + '\"]');\n      if (c) return c;\n    }\n    var cands = [];\n    for (var i = 0; i < fr.attributes.length; i++) {\n      var a = fr.attributes[i];\n      if (a.name.indexOf('data-') !== 0 || !a.value || a.name === 'data-jumeau-fr') continue;\n      var v = a.value.replace(/\"/g, '');\n      cands.push('[' + a.name + '=\"' + v + 'EN\"]', '[' + a.name + '=\"' + v + 'En\"]',\n        '[' + a.name + 'en=\"' + v + '\"]');\n      if (/Fr$/.test(v)) cands.push('[' + a.name + '=\"' + v.slice(0, -2) + 'En\"]');\n    }\n    if (!cands.length) return null;\n    var sel = cands.join(','), p = fr.parentElement, n = 0;\n    while (p && n < 6) { c = p.querySelector(sel); if (c && c !== fr) return c; p = p.parentElement; n++; }\n    return null;\n  }\n  var MIN = new WeakMap(), JET = new WeakMap();\n  document.addEventListener('input', function(ev){\n    var e = ev.target;\n    if (!_jmEstTexte(e)) return;\n    if (_jmEstAnglais(e)) {\n      if (ev.isTrusted && e.value !== (e.getAttribute('data-sz-auto') || '')) e.setAttribute('data-sz-manuel', '1');\n      return;\n    }\n    var en = _jmJumeau(e);\n    if (!_jmEstTexte(en) || en.getAttribute('data-sz-manuel') === '1') return;\n    var auto = en.getAttribute('data-sz-auto') || '';\n    if (en.value && en.value !== auto) return;\n    clearTimeout(MIN.get(e));\n    var src = e.value;\n    if (!src.trim()) {\n      if (en.value && en.value === auto) { en.value = ''; en.setAttribute('data-sz-auto', ''); en.dispatchEvent(new Event('input', { bubbles: true })); }\n      return;\n    }\n    MIN.set(e, setTimeout(function(){\n      if (!window.szPont || !window.szPont.appeler) return;\n      var n = (JET.get(e) || 0) + 1; JET.set(e, n);\n      Promise.resolve(window.szPont.appeler('langue:traduire', src)).then(function(r){\n        if (JET.get(e) !== n || !r || !r.ok || !r.texte) return;\n        if (en.getAttribute('data-sz-manuel') === '1') return;\n        var a2 = en.getAttribute('data-sz-auto') || '';\n        if (en.value && en.value !== a2) return;\n        en.value = r.texte; en.setAttribute('data-sz-auto', r.texte);\n        en.dispatchEvent(new Event('input', { bubbles: true }));\n      }, function(){});\n    }, 700));\n  }, true);\n})();\n";
const JS_CTX = () => `
/* ══ LE CLIC DROIT, DANS TOUTES LES FENETRES (2026-10-13) ═════════════════════
   Sa demande : << passe l ensemble des fonctions de l administration, et la ou tu
   vois un gain, ajoute le menu contextuel >>. Trois fenetres avaient le leur
   (securite, commandes, photos) ; les autres, rien. Plutot que cent menus ecrits
   a la main — qui deriveraient chacun de leurs boutons —, le socle en pose UN,
   partout :
   · un clic droit sur une LIGNE de liste (tr, li, [data-ligne], [data-id]...)
     propose les BOUTONS DE CETTE LIGNE, avec leur libelle, dans leur ordre ;
     les gestes destructeurs a part, en rouge, apres un trait ;
   · si la ligne s ouvre au clic (curseur main), << Ouvrir >> vient en tete.
   ⚠ LE MENU N OFFRE QUE CE QUE LA LIGNE OFFRE DEJA (regle #110, securite.js) :
     chaque entree CLIQUE le vrai bouton. Memes droits, memes gardes, meme
     confirmation en deux temps — un bouton absent ou desactive n y parait pas.
   ⚠ UNE FENETRE PEUT DIRE MIEUX : window.szCtxEntrees(ligne, ev) rend une liste
     [{ lib, fn, dgr, off, trait }] (ou null pour le menu automatique). Les trois
     menus existants appellent preventDefault : celui-ci se tait alors.
   ⚠ LES CHAMPS DE SAISIE gardent leur comportement (copier / coller), et
     data-ctx="non" sur un conteneur l eteint. */
var _szCtxEl = null;
function szCtxFermer(){ if (_szCtxEl && _szCtxEl.parentNode) _szCtxEl.parentNode.removeChild(_szCtxEl); _szCtxEl = null; }
function _szCtxEsc(v){ return String(v == null ? '' : v).replace(/[&<>"]/g, function(c){ return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;' }[c]; }); }
function szCtxMenu(x, y, titre, entrees){
  szCtxFermer();
  var l = (entrees || []).filter(function(e){ return e && (e.trait || e.lib); });
  while (l.length && l[0].trait) l.shift();
  while (l.length && l[l.length - 1].trait) l.pop();
  if (!l.length) return false;
  var m = document.createElement('div');
  m.className = 'ctx sz-ctxg'; m.setAttribute('role', 'menu');
  var h = titre ? '<div class="tt">' + _szCtxEsc(titre) + '</div>' : '';
  l.forEach(function(e, i){
    if (e.trait) { h += '<div class="trait"></div>'; return; }
    h += '<button type="button" role="menuitem" data-i="' + i + '"' + (e.dgr ? ' class="dgr"' : '') + (e.off ? ' disabled' : '') + '>' + _szCtxEsc(e.lib) + '</button>';
  });
  m.innerHTML = h;
  document.body.appendChild(m);
  _szCtxEl = m;
  /* Replie dans la fenetre APRES l avoir pose : sa hauteur depend de ses entrees. */
  var r = m.getBoundingClientRect();
  m.style.left = Math.max(6, Math.min(x, window.innerWidth - r.width - 8)) + 'px';
  m.style.top = Math.max(6, Math.min(y, window.innerHeight - r.height - 8)) + 'px';
  m.onclick = function(ev){
    var b = ev.target && ev.target.closest ? ev.target.closest('button[data-i]') : null;
    if (!b || b.disabled) return;
    var e = l[+b.getAttribute('data-i')];
    szCtxFermer();
    try { if (e && e.fn) e.fn(); } catch (x) {}
  };
  return true;
}
function _szCtxLib(b){
  var t = String(b.textContent || '').replace(/\\s+/g, ' ').trim();
  if (!/[A-Za-z\\u00C0-\u017F]/.test(t)) t = b.getAttribute('title') || b.getAttribute('aria-label') || '';
  /* Le pictogramme de tete (🗑, ✎, 📋, ✓…) reste sur le bouton ; dans un menu de mots, il se lit comme du bruit. */
  try { t = String(t).replace(/^[\\p{Extended_Pictographic}\\u2190-\\u21FF\\u2700-\\u27BF\\uFE0F\\s]+/u, ''); } catch (x) {}
  return String(t).replace(/\\s+/g, ' ').trim();
}
var _SZ_DANGER = /supprim|effac|retir|purg|d\\u00e9trui|delete|remove|erase/i;
function _szCtxAuto(ligne){
  var out = [], vus = {}, dangers = [];
  var styl = window.getComputedStyle ? getComputedStyle(ligne) : null;
  if (styl && styl.cursor === 'pointer') out.push({ lib: '${T("Ouvrir")}', fn: function(){ ligne.click(); } });
  var bs = ligne.querySelectorAll('button, a.btn, [role=button]');
  for (var i = 0; i < bs.length; i++) {
    var b = bs[i];
    if (b.disabled || b.offsetParent === null || b.closest('.ctx') || (b.classList && b.classList.contains('sz-plus-btn'))) continue;
    var lib = _szCtxLib(b);
    if (!lib || vus[lib]) continue;
    vus[lib] = 1;
    var dgr = _SZ_DANGER.test(lib) || /(^|\\s)(danger|dgr|suppr)(\\s|$)/.test(String(b.className || ''));
    (dgr ? dangers : out).push({ lib: lib, dgr: dgr, fn: (function(x){ return function(){ x.click(); }; })(b) });
  }
  if (dangers.length) { if (out.length) out.push({ trait: true }); out = out.concat(dangers); }
  return out;
}
if (typeof document !== 'undefined' && typeof window !== 'undefined') {
document.addEventListener('contextmenu', function(ev){
  if (ev.defaultPrevented) return;
  var t = ev.target;
  if (!t || !t.closest) return;
  if (t.closest('input, textarea, select, [contenteditable=true], .ctx, [data-ctx=non]')) return;
  var ligne = t.closest('[data-ctx-ligne], [data-ligne], [data-id], tr, li, .ligne');
  if (!ligne || ligne.closest('thead')) return;
  var l = null;
  if (typeof window.szCtxEntrees === 'function') { try { l = window.szCtxEntrees(ligne, ev); } catch (x) { l = null; } }
  if (!l) l = _szCtxAuto(ligne);
  if (!l || !l.length) return;
  ev.preventDefault();
  var x = ev.clientX, y = ev.clientY;
  if (!x && !y) { var rr = ligne.getBoundingClientRect(); x = rr.left + 24; y = rr.bottom - 4; }
  szCtxMenu(x, y, ligne.getAttribute('data-ctx-titre') || '', l);
});
/* ══ LE MENU « ⋯ » DES RANGEES (2026-12-03, piste V2 de la revue) ═════════════
   Un « Supprimer » rouge sur chaque rangee attire l oeil sur le geste qu on fait
   le moins, et le met a portee d un clic manque. Dans un conteneur marque
   data-ctx-plus, le socle RANGE les gestes destructeurs de chaque rangee dans un
   menu « ⋯ » pose a leur place.
   ⚠ Le bouton n est pas retire : il est CACHE PAR DECOUPE (sz-plus-cache), donc
     toujours dans la page, toujours cliquable par programme. L entree du menu
     CLIQUE le vrai bouton : memes droits, meme szConfirmer, meme ecouteur delegue.
     (display:none l aurait retire du clic droit : _szCtxAuto saute un bouton sans
     offsetParent.)
   ⚠ Un conteneur redessine se repasse tout seul (observateur, une fois par image). */
function _szPlusDangers(ligne){
  var bs = ligne.querySelectorAll('button, a.btn, [role=button]'), out = [];
  for (var i = 0; i < bs.length; i++) {
    var b = bs[i];
    if (b.classList.contains('sz-plus-btn') || b.closest('.ctx')) continue;
    if (b.closest('[data-ctx-ligne], [data-ligne], [data-id], tr, li, .ligne') !== ligne) continue;
    var dgr = b.hasAttribute('data-suppr') || /(^|\\s)(danger|dgr|suppr)(\\s|$)/.test(String(b.className || '')) || _SZ_DANGER.test(_szCtxLib(b));
    if (dgr) out.push(b);
  }
  return out;
}
function szPlusPoser(racine){
  var zs = (racine || document).querySelectorAll('[data-ctx-plus]');
  for (var z = 0; z < zs.length; z++) {
    var lignes = zs[z].querySelectorAll('[data-ctx-ligne], [data-ligne], [data-id], tbody tr, li, .ligne');
    for (var k = 0; k < lignes.length; k++) {
      var ligne = lignes[k];
      if (ligne.closest('thead') || ligne.querySelector(':scope > * .sz-plus-btn, :scope > .sz-plus-btn')) continue;
      var ds = _szPlusDangers(ligne);
      if (!ds.length) continue;
      var plus = document.createElement('button');
      plus.type = 'button'; plus.className = 'mini sz-plus-btn';
      plus.setAttribute('aria-haspopup', 'menu');
      plus.title = '${T("Plus d’actions")}'; plus.setAttribute('aria-label', '${T("Plus d’actions")}');
      plus.textContent = '⋯';
      ds[0].parentNode.insertBefore(plus, ds[0]);
      ds.forEach(function(b){ b.classList.add('sz-plus-cache'); b.setAttribute('tabindex', '-1'); });
      plus.addEventListener('click', (function(l, btn){ return function(ev){
        ev.stopPropagation(); ev.preventDefault();
        if (_szCtxEl && _szCtxEl.__szPlus === btn) { szCtxFermer(); return; }
        var entrees = _szPlusDangers(l).filter(function(b){ return !b.disabled; }).map(function(b){
          return { lib: _szCtxLib(b) || '${T("Supprimer")}', dgr: true, fn: function(){ b.click(); } };
        });
        var r = btn.getBoundingClientRect();
        if (szCtxMenu(r.right - 200, r.bottom + 4, '', entrees) && _szCtxEl) {
          _szCtxEl.__szPlus = btn;
          var mr = _szCtxEl.getBoundingClientRect();
          _szCtxEl.style.left = Math.max(6, Math.min(r.right - mr.width, window.innerWidth - mr.width - 8)) + 'px';
          if (r.bottom + 4 + mr.height > window.innerHeight - 8) _szCtxEl.style.top = Math.max(6, r.top - mr.height - 4) + 'px';
        }
      }; })(ligne, plus));
    }
  }
}
/* L icône des boutons : d après le premier mot (français ou anglais), à gauche du texte. Un bouton qui a déjà un dessin, un onglet,
   un filtre ou une ligne de menu n en reçoit pas ; un bouton trop étroit garde son texte entier. */
var _szIcoV = [['save', /^(?:Enregistrer|Sauvegarder|Save)(?![\\p{L}])/u],
  ['eye', /^(?:Aperçu|Voir|Afficher|Dévoiler|Consulter|Preview|View|Show|Reveal)(?![\\p{L}])/u],
  ['trash', /^(?:Supprimer|Effacer|Vider|Purger|Jeter|Delete|Erase|Clear|Empty|Purge|Discard)(?![\\p{L}])/u],
  ['plus', /^(?:Ajouter|Créer|Nouveau|Nouvelle|Nouvel|Add|Create|New)(?![\\p{L}])/u],
  ['pen', /^(?:Modifier|Corriger|Renommer|Changer|Éditer|Rédiger|Edit|Correct|Fix|Rename|Change|Write)(?![\\p{L}])/u],
  ['print', /^(?:Imprimer|Print)(?![\\p{L}])/u],
  ['down', /^(?:Exporter|Télécharger|Export|Download)(?![\\p{L}])/u],
  ['up', /^(?:Importer|Téléverser|Publier|Republier|Import|Upload|Publish|Republish)(?![\\p{L}])/u],
  ['send', /^(?:Envoyer|Renvoyer|Relancer|Send|Resend)(?![\\p{L}])/u],
  ['copy', /^(?:Copier|Dupliquer|Copy|Duplicate)(?![\\p{L}])/u],
  ['find', /^(?:Chercher|Rechercher|Vérifier|Analyser|Search|Find|Check|Verify|Analyze)(?![\\p{L}])/u],
  ['redo', /^(?:Actualiser|Recharger|Réessayer|Refaire|Regénérer|Régénérer|Recommencer|Synchroniser|Refresh|Reload|Retry|Redo|Regenerate|Restart|Sync)(?![\\p{L}])/u],
  ['undo', /^(?:Restaurer|Rétablir|Réinitialiser|Remettre|Revenir|Défaire|Rouvrir|Rembourser|Restore|Reset|Undo|Reopen|Refund|Revert)(?![\\p{L}])/u],
  ['x', /^(?:Annuler|Fermer|Refuser|Rejeter|Retirer|Abandonner|Révoquer|Cancel|Close|Decline|Reject|Remove|Abandon|Revoke)(?![\\p{L}])/u],
  ['ok', /^(?:Confirmer|Valider|Appliquer|Approuver|Accepter|Terminer|Marquer|Autoriser|Compris|Confirm|Validate|Apply|Approve|Accept|Finish|Mark|Authorize|Got it)(?![\\p{L}])/u],
  ['play', /^(?:Lancer|Démarrer|Reprendre|Activer|Réactiver|Continuer|Start|Launch|Run|Resume|Activate|Enable|Continue)(?![\\p{L}])/u],
  ['stop', /^(?:Arrêter|Stop)(?![\\p{L}])/u],
  ['pause', /^(?:Désactiver|Suspendre|Deactivate|Disable|Suspend)(?![\\p{L}])/u],
  ['star', /^(?:Générer|Fabriquer|Proposer|Generate|Suggest)(?![\\p{L}])/u],
  ['open', /^(?:Ouvrir|Open)(?![\\p{L}])/u],
  ['clock', /^(?:Historique|History)(?![\\p{L}])/u],
  ['gear', /^(?:Réglages|Configurer|Ajuster|Paramètres|Settings|Configure|Adjust)(?![\\p{L}])/u],
  ['cal', /^(?:Planifier|Schedule)(?![\\p{L}])/u],
  ['lock', /^(?:Bloquer|Verrouiller|Clôturer|Block|Lock)(?![\\p{L}])/u],
  ['list', /^(?:Journal|Rapport|Log|Report)(?![\\p{L}])/u]];
var _SZ_ICO_HORS = '[role="tab"],[role="menuitem"],[role="option"],.onglet,.jeton,.puce,.chip,.fchip,.sz-ctxg,.sz-ctx,.menu .liste,.ed-bt,.ed-ligne,.pt,.lien,.sz-plus-cache,.fpuces,[data-sans-ico]';
function szIcones(){
  var neufs = [];
  document.querySelectorAll('button').forEach(function(b){
    var t = (b.textContent || '').replace(/^[^\\p{L}\\d(«]+/u, '').trim();
    if (b.__szi === t) return;
    b.__szi = t;
    var brut = (b.textContent || '').trim(), prem = b.firstElementChild, k = '';
    var emoji = prem && prem.classList.contains('ic') && brut.indexOf((prem.textContent || '').trim()) === 0;
    if (t && t.length <= 60 && (emoji || /^[\\p{L}]/u.test(brut)) && !b.querySelector('svg,img') && !b.closest(_SZ_ICO_HORS))
      for (var i = 0; i < _szIcoV.length; i++) if (_szIcoV[i][1].test(t)) { k = _szIcoV[i][0]; break; }
    if (k) { if (b.getAttribute('data-szi') !== k) { b.setAttribute('data-szi', k); neufs.push(b); } }
    else if (b.hasAttribute('data-szi')) b.removeAttribute('data-szi');
  });
  if (neufs.length) requestAnimationFrame(function(){
    neufs.forEach(function(b){ if (b.clientWidth && b.scrollWidth > b.clientWidth + 1) b.removeAttribute('data-szi'); });
  });
}
if (typeof MutationObserver === 'function') {
  var _szIcoVoir = function(){ try { szIcones(); } catch (x) {} };
  var _szIcoDes = function(){ _szIcoVoir(); new MutationObserver(_szIcoVoir).observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.body) _szIcoDes(); else document.addEventListener('DOMContentLoaded', _szIcoDes);
}
if (typeof MutationObserver === 'function') {
  var _szPlusRaf = 0;
  var _szPlusVoir = function(){ if (_szPlusRaf) return; _szPlusRaf = requestAnimationFrame(function(){ _szPlusRaf = 0; try { szPlusPoser(document); } catch (x) {} }); };
  if (document.body) new MutationObserver(_szPlusVoir).observe(document.body, { childList: true, subtree: true });
  else document.addEventListener('DOMContentLoaded', function(){ new MutationObserver(_szPlusVoir).observe(document.body, { childList: true, subtree: true }); _szPlusVoir(); });
  _szPlusVoir();
}
document.addEventListener('mousedown', function(ev){ if (_szCtxEl && !_szCtxEl.contains(ev.target) && !(_szCtxEl.__szPlus && _szCtxEl.__szPlus.contains(ev.target))) szCtxFermer(); }, true);
document.addEventListener('keydown', function(ev){ if (ev.key === 'Escape' && _szCtxEl) { szCtxFermer(); ev.stopPropagation(); } }, true);
window.addEventListener('blur', szCtxFermer);
window.addEventListener('resize', szCtxFermer);
document.addEventListener('wheel', szCtxFermer, { passive: true });
}
/* == « À RÉGLER (n) » (2026-12-03, piste V5 de la revue) ======================
   Deux bandeaux jaunes ou plus, empiles au-dessus d une liste, la poussent hors
   de la fenetre et se lisent comme du bruit. szARegler(liste, cle) les range
   dans UNE barre repliable : un seul bandeau reste tel quel ; a partir de deux,
   « À régler (n) » et le detail au clic. L etat ouvert/ferme est retenu par
   fenetre (localStorage), et reapplique a chaque redessin. Les boutons des
   bandeaux restent dans le DOM (ferme = cache, pas retire) : leurs ecouteurs
   par id fonctionnent sans rien changer. */
function szARegler(liste, cle){
  liste = (liste || []).filter(Boolean);
  if (!liste.length) return '';
  if (liste.length === 1) return liste[0];
  var k = 'sz-aregler:' + (cle || 'x'), ouvert = false;
  try { ouvert = localStorage.getItem(k) === '1'; } catch (x) {}
  return '<details class="sz-aregler" data-sz-cle="' + k + '"' + (ouvert ? ' open' : '') + '>'
    + '<summary><span class="ic">⚠</span> ${T("À régler")} <b>(' + liste.length + ')</b></summary>'
    + '<div class="sz-aregler-corps">' + liste.join('') + '</div></details>';
}
/* == APERÇU AU SURVOL DES VIGNETTES (2026-12-03, piste V8) ====================
   Une vignette de liste (.vign, .vg : Photos, Produits — 28 px en compact, 44 en
   détaillé) ne suffit pas à reconnaître la pièce. Au survol, après un court
   délai, la même image s affiche à 220 px à côté du pointeur ; elle part dès
   qu on quitte la vignette, qu on fait défiler ou qu on clique. */
if (typeof document !== 'undefined') (function(){
  var bulle = null, minut = 0, cible = null;
  function cacher(){ clearTimeout(minut); minut = 0; cible = null; if (bulle) bulle.style.display = 'none'; }
  function placer(ev){
    if (!bulle || bulle.style.display === 'none') return;
    var w = 236, x = ev.clientX + 18, y = ev.clientY - w / 2;
    if (x + w > innerWidth - 8) x = ev.clientX - w - 18;
    y = Math.max(8, Math.min(innerHeight - w - 8, y));
    bulle.style.left = x + 'px'; bulle.style.top = y + 'px';
  }
  document.addEventListener('mouseover', function(ev){
    var t = ev.target;
    var img = t && t.closest ? t.closest(':is(.vign,.vg) img') : null;
    if (!img || img === cible || !img.src) return;
    /* (2026-12-03, sa capture : « retire le survol ici, ça ne sert à rien ») une image DÉJÀ GRANDE (la photo principale
       de la fiche produit) n a pas d aperçu : il ne sert qu aux vignettes. */
    if (img.getBoundingClientRect().width > 120) { cacher(); return; }
    cacher(); cible = img;
    minut = setTimeout(function(){
      if (cible !== img || !img.isConnected) return;
      if (!bulle) { bulle = document.createElement('div'); bulle.className = 'sz-apercu-vign'; bulle.setAttribute('aria-hidden', 'true'); bulle.appendChild(document.createElement('img')); document.body.appendChild(bulle); }
      bulle.firstChild.src = img.currentSrc || img.src;
      bulle.style.display = 'flex'; placer(ev);
    }, 280);
  }, true);
  document.addEventListener('mousemove', function(ev){ if (cible) placer(ev); }, { passive: true });
  document.addEventListener('mouseout', function(ev){
    if (!cible) return;
    var r = ev.relatedTarget;
    if (r && (r === cible || (cible.parentNode && cible.parentNode.contains && cible.parentNode.contains(r)))) return;
    cacher();
  }, true);
  document.addEventListener('scroll', cacher, true);
  document.addEventListener('mousedown', cacher, true);
  window.addEventListener('blur', cacher);
})();
if (typeof document !== 'undefined') document.addEventListener('toggle', function(ev){
  var d = ev.target;
  if (!d || !d.classList || !d.classList.contains('sz-aregler')) return;
  try { localStorage.setItem(d.getAttribute('data-sz-cle'), d.open ? '1' : '0'); } catch (x) {}
}, true);
`;
/* Le menu du clic droit du socle (JS_CTX, 2026-10-13). Memes regles que les menus
   de securite.js / commandes.js : entree destructrice en rouge, trait avant elle. */
const CSS_CTX = `
.sz-ctxg{position:fixed;z-index:9000;min-width:13rem;max-width:22rem;background:var(--sz-surface,var(--f-carte));
  border:1px solid var(--sz-bord,var(--v16));border-radius:10px;padding:.3rem;box-shadow:0 10px 28px rgba(0,0,0,.45)}
.sz-ctxg .tt{font-size:.7rem;color:var(--tx2);padding:.3rem .55rem .35rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sz-ctxg button{display:block;width:100%;text-align:left;font:inherit;font-size:.82rem;border:0;border-radius:7px;
  padding:.42rem .6rem;background:none;color:var(--sz-texte,var(--tx));cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sz-ctxg button:hover:not(:disabled),.sz-ctxg button:focus-visible{background:var(--sz-survol,var(--v09));outline:none}
.sz-ctxg button:disabled{opacity:.45;cursor:default}
.sz-ctxg button.dgr{color:var(--tx-f6a6a6)}
.sz-ctxg button.dgr:hover{background:rgba(248,113,113,.16)}
html.jour .sz-ctxg button.dgr{color:#b91c1c}
.sz-ctxg .trait{height:1px;background:var(--sz-bord,var(--v08));margin:.25rem .3rem}
/* Le menu « ⋯ » des rangees (2026-12-03) : le geste cache l est par decoupe, jamais par display:none. */
.sz-plus-cache{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;border:0!important;
  overflow:hidden!important;clip:rect(0 0 0 0)!important;clip-path:inset(50%)!important;white-space:nowrap!important}
html button.sz-plus-btn,html[data-sz-theme] button.sz-plus-btn.mini{box-shadow:none!important;border-color:transparent!important;background:transparent!important}
button.sz-plus-btn{min-width:30px;padding-left:.45rem!important;padding-right:.45rem!important;font-size:1.05rem!important;line-height:1!important;
  letter-spacing:0;color:var(--tx2)!important;background:transparent!important;border-color:transparent!important}
.sz-apercu-vign{position:fixed;z-index:9100;width:236px;height:236px;display:none;align-items:center;justify-content:center;pointer-events:none;
  padding:8px;border-radius:12px;background:var(--sz-surface,var(--f-carte));border:1px solid var(--sz-bord,var(--v16));box-shadow:0 12px 32px rgba(0,0,0,.45)}
.sz-apercu-vign img{max-width:100%;max-height:100%;object-fit:contain;border-radius:6px}
.sz-aregler{border-radius:9px;background:rgba(245,158,11,.11);border:1px solid rgba(245,158,11,.42);color:var(--tx-or2,var(--tx))}
.sz-aregler>summary{cursor:pointer;list-style:none;font-size:.8rem;padding:.42rem .7rem;display:flex;align-items:center;gap:.4rem;user-select:none}
.sz-aregler>summary::-webkit-details-marker{display:none}
.sz-aregler>summary::after{content:"▾";margin-left:auto;font-size:.72rem;opacity:.8}
.sz-aregler[open]>summary::after{content:"▴"}
.sz-aregler-corps{display:flex;flex-direction:column;gap:.4rem;padding:0 .5rem .5rem}
.sz-aregler-corps>.avis{margin:0}
button.sz-plus-btn:hover,button.sz-plus-btn[aria-expanded=true]{background:var(--sz-survol,var(--v09))!important;color:var(--sz-texte,var(--tx))!important}
`;

const JS_CONFIRMER = () => `
/* ══ JS_CONFIRMER — TOUTE CONFIRMATION EST UNE BOITE A PART (2026-10-15) ══════════
   Sa regle, capture a l appui (« Envoyer » qui devenait « Confirmer l envoi ? ») :
   « les confirmations devraient toujours etre une fenetre a part et ce pour toute
   l administration et non un bouton qui change », puis « les messages de
   confirmation doivent etre faits de maniere professionnelle ».
   ⚠ DESSINEE PAR LA PAGE, PAS PAR WINDOWS : dialog.showMessageBox a ete refuse en
   aout (fond clair, accent bleu au milieu d une application sombre). Meme lecon que
   la question de fermeture (szBrouillonDemander).
   szConfirmer({ titre, texte, details: [..], oui, non, danger }) -> Promise<boolean>.
     · titre  : nomme l action (« Envoyer la campagne »)
     · texte  : ce qui va se passer, a qui, et si c est irreversible
     · details: quelques lignes « cle : valeur » facultatives (destinataires, montant…)
     · oui    : le VERBE de l action (« Envoyer à 412 abonnés »), jamais « OK »
     · danger : bouton rouge, focus sur Annuler
     · prudent: focus sur Annuler et Entree inactive, SANS rouge (un envoi massif n est pas une destruction)
   Echap et le voile annulent ; Entree ne valide QUE si l action n est pas dangereuse.
     · seul   : un seul bouton (un bilan a lire, rien a choisir — 2026-10-29). */
var _szConfOuverte = false;
/* (2026-11-27, sa demande : « la fenetre de suppression n est pas en natif et le devrait ») LA BOITE EST
   UNE VRAIE FENETRE DE L APPLICATION des que le pont le permet (szPont.dialogue -> main.js
   « dialogue:demander », page fenetres/dialogue.js) : modale, fille de la fenetre qui demande, au theme.
   La boite dessinee dans la page ci-dessous ne sert plus que de repli (pont absent : bancs, site).
   Options en plus : liste (les elements touches), listeTitre, note (l avertissement). */
function _szNatif(){ return !!(window.szPont && typeof window.szPont.dialogue === 'function'); }
function szConfirmer(o){
  o = o || {};
  if (_szConfOuverte) return Promise.resolve(false);
  if (!_szNatif()) return _szConfirmerPage(o);
  _szConfOuverte = true;
  return Promise.resolve(window.szPont.dialogue({ genre: 'confirmer', titre: o.titre, texte: o.texte, details: o.details,
      liste: o.liste, listeTitre: o.listeTitre, note: o.note, oui: o.oui, non: o.non,
      danger: !!o.danger, prudent: !!o.prudent, seul: !!o.seul }))
    .then(function(r){ _szConfOuverte = false; if (r === undefined) return _szConfirmerPage(o); return r === 'oui'; },
      function(){ _szConfOuverte = false; return _szConfirmerPage(o); });
}
/* ══ LES BOITES-FORMULAIRES EN VRAIES FENETRES (2026-11-27, phase 2) — src/boite-native.js ══
   COTE MERE : szBoite(nom, args, local) ouvre la boite « nom » dans une fenetre MODALE FILLE (la meme page,
   refabriquee en mode « boite seule ») et rend une promesse tenue a sa fermeture ({ fini, message, type }) :
   la mere recharge alors ses donnees. Sans pont (bancs, site) ou sans recette, « local() » ouvre la boite ici,
   comme avant, et la promesse rend null.
   COTE FILLE : szBoiteSiDemandee({ nom: function(args){ ... } }) est appelee par l ecran une fois ses
   donnees chargees ; en mode boite, elle ouvre la boite demandee (et rend true). « args » doit etre du JSON
   simple : des identifiants, jamais des objets de la page. */
/* (2026-11-27, phase 2) DEUX FORMES DE PLUS, quand la page CONTINUE son travail apres la reponse (une fenetre
   fille qui se fermerait le couperait) :
   · szConfirmerCase(o) : szConfirmer + une case ({ caseLib, caseValeur }) -> Promise<{ oui, coche }> ;
   · szChoisir({ titre, texte, note, boutons: [{ id, lib, prim, rouge }], echap }) -> Promise<id|null>. */
function szConfirmerCase(o){
  o = o || {};
  if (!_szNatif()) return _szConfirmerPage(o).then(function(oui){ return { oui: !!oui, coche: !!o.caseValeur }; });
  return Promise.resolve(window.szPont.dialogue({ genre: 'confirmer', titre: o.titre, texte: o.texte, details: o.details,
      liste: o.liste, listeTitre: o.listeTitre, note: o.note, oui: o.oui, non: o.non, danger: !!o.danger, prudent: !!o.prudent,
      caseLib: o.caseLib, caseValeur: !!o.caseValeur }))
    .then(function(r){
      if (r === undefined) return _szConfirmerPage(o).then(function(oui){ return { oui: !!oui, coche: !!o.caseValeur }; });
      if (r && typeof r === 'object') return { oui: !!r.oui, coche: !!r.coche };
      return { oui: r === 'oui', coche: false };
    });
}
function szChoisir(o){
  o = o || {};
  var b = o.boutons || [];
  if (!_szNatif()) return _szConfirmerPage({ titre: o.titre, texte: o.texte, oui: (b[b.length - 1] || {}).lib }).then(function(oui){ return oui ? (b[b.length - 1] || {}).id : (o.echap || null); });
  return Promise.resolve(window.szPont.dialogue({ genre: 'choix', titre: o.titre, texte: o.texte, note: o.note, details: o.details,
      boutons: b, echap: o.echap || '' }))
    .then(function(r){ return (r === undefined || r === null || r === '') ? (o.echap || null) : r; });
}
function szBoite(nom, args, local, titre){
  var ici = function(){ try { if (typeof local === 'function') local(); } catch (e) {} return null; };
  if (window.__szBoite || !(window.szPont && typeof window.szPont.boite === 'function')) return Promise.resolve(ici());
  return Promise.resolve(window.szPont.boite({ nom: String(nom || ''), args: args === undefined ? null : args, titre: titre || document.title }))
    .then(function(r){
      /* Une reponse qui n est pas un objet (pont d essai qui rend null, pont ancien) = pas de fenetre native : on ouvre ici. */
      if (!r || typeof r !== 'object' || r.introuvable) return ici();
      /* Seulement un VRAI message (genre connu) : un « type » maison sert a rendre un choix (Studio), pas a parler. */
      if (r && r.message && /^(|bon|ok|err|att|info)$/.test(String(r.type || '')) && typeof szDire === 'function') { try { szDire(r.message, r.type || 'bon'); } catch (e) {} }
      return r || { fini: true };
    }, function(){ return ici(); });
}
/* La fenetre fille RENDS une valeur a la mere (un choix, une selection) : elle la pose, puis ferme sa boite ;
   la mere la recoit dans r.valeur. JSON simple, et pas plus de 200 000 caracteres. */
function szBoiteRendre(v){ try { window.__szBoiteValeur = (v === undefined ? null : v); } catch (e) {} }
function szBoiteSiDemandee(table){
  var B = window.__szBoite;
  if (!B) return false;
  if (window.__szBoiteFaite) return true;
  var f = table && table[B.nom];
  if (typeof f !== 'function') return false;
  window.__szBoiteFaite = true;
  try { f(B.args); } catch (e) { try { window.szPont.boiteFin({ introuvable: true }); } catch (e2) {} }
  return true;
}
function _szConfirmerPage(o){
  o = o || {};
  if (_szConfOuverte) return Promise.resolve(false);
  _szConfOuverte = true;
  var esc = function(x){ return String(x == null ? '' : x).replace(/[&<>"]/g, function(c){
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
  return new Promise(function(resoudre){
    var v = document.createElement('div');
    v.className = 'szc-voile';
    v.innerHTML = '<div class="szc-boite' + (o.danger ? ' danger' : '') + '" role="alertdialog" aria-modal="true" aria-labelledby="szc-t" aria-describedby="szc-x">'
      + '<h3 id="szc-t">' + esc(o.titre || '${T("Confirmer l’action")}') + '</h3>'
      + (o.texte ? '<p id="szc-x">' + esc(o.texte) + '</p>' : '<p id="szc-x"></p>')
      + ((o.details && o.details.length) ? '<dl class="szc-details">' + o.details.map(function(d){
          return '<dt>' + esc(d[0]) + '</dt><dd>' + esc(d[1]) + '</dd>'; }).join('') + '</dl>' : '')
      + ((o.liste && o.liste.length) ? (o.listeTitre ? '<p class="szc-lt">' + esc(o.listeTitre) + '</p>' : '')
          + '<ul class="szc-liste">' + o.liste.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '')
      + (o.note ? '<p class="szc-note">' + esc(o.note) + '</p>' : '')
      + '<div class="szc-pied">'
      + (o.seul ? '' : '<button type="button" class="szc-non">' + esc(o.non || '${T("Annuler")}') + '</button>')
      + '<button type="button" class="szc-oui">' + esc(o.oui || '${T("Continuer")}') + '</button>'
      + '</div></div>';
    document.body.appendChild(v);
    var fini = function(ok){
      if (v.parentNode) v.parentNode.removeChild(v);
      document.removeEventListener('keydown', clavier, true);
      _szConfOuverte = false;
      resoudre(!!ok);
    };
    var clavier = function(ev){
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fini(false); }
      else if (ev.key === 'Enter' && !o.danger && !o.prudent && document.activeElement === v.querySelector('.szc-oui')) { ev.preventDefault(); fini(true); }
    };
    document.addEventListener('keydown', clavier, true);
    v.addEventListener('mousedown', function(ev){ if (ev.target === v) fini(false); });
    if (v.querySelector('.szc-non')) v.querySelector('.szc-non').onclick = function(){ fini(false); };
    v.querySelector('.szc-oui').onclick = function(){ fini(true); };
    try { ((o.danger || o.prudent) && !o.seul ? v.querySelector('.szc-non') : v.querySelector('.szc-oui')).focus(); } catch (e) {}
  });
}
/* ══ szDemanderNip — LA SAISIE D UN NIP, MEME BOITE QUE LA CONFIRMATION (2026-10-19) ══════════
   Reprend la boite de l Atelier (protection d un modele) : titre, texte, un champ masque a
   chiffres, un message d erreur, Annuler / le verbe. La fenetre NE CONNAIT PAS le NIP et ne le
   compare pas : la saisie part au serveur, qui seul la verifie (et compte les essais en base).
   szDemanderNip({ titre, texte, oui, erreur, min, max }) -> Promise<string|null>
     · erreur : le message a afficher d emblee (« NIP incorrect — essais restants : 3 »)
     · min/max : la longueur permise (4 a 8 par defaut) — une saisie hors bornes ne part pas. */
var _szNipOuverte = false;
function szDemanderNip(o){
  o = o || {};
  if (_szNipOuverte) return Promise.resolve(null);
  if (!_szNatif()) return _szDemanderNipPage(o);
  _szNipOuverte = true;
  return Promise.resolve(window.szPont.dialogue({ genre: 'nip', titre: o.titre || '${T("NIP de sécurité")}', texte: o.texte,
      oui: o.oui, erreur: o.erreur, min: o.min, max: o.max }))
    .then(function(r){ _szNipOuverte = false; if (r === undefined) return _szDemanderNipPage(o);
        return (r && typeof r === 'object' && r.valeur) ? String(r.valeur) : null; },
      function(){ _szNipOuverte = false; return _szDemanderNipPage(o); });
}
function _szDemanderNipPage(o){
  o = o || {};
  if (_szNipOuverte) return Promise.resolve(null);
  _szNipOuverte = true;
  var min = o.min || 4, max = o.max || 8;
  var esc = function(x){ return String(x == null ? '' : x).replace(/[&<>"]/g, function(c){
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
  return new Promise(function(resoudre){
    var v = document.createElement('div');
    v.className = 'szc-voile';
    v.innerHTML = '<div class="szc-boite" role="dialog" aria-modal="true" aria-labelledby="szn-t">'
      + '<h3 id="szn-t">' + esc(o.titre || '${T("NIP de sécurité")}') + '</h3>'
      + (o.texte ? '<p>' + esc(o.texte) + '</p>' : '')
      + '<label class="szc-nip"><span>${T("NIP")}</span><input type="password" inputmode="numeric" autocomplete="off" maxlength="' + max + '" aria-label="${T("NIP")}"></label>'
      + '<div class="szc-nip-err" role="alert">' + esc(o.erreur || '') + '</div>'
      + '<div class="szc-pied"><button type="button" class="szc-non">${T("Annuler")}</button>'
      + '<button type="button" class="szc-oui">' + esc(o.oui || '${T("Valider")}') + '</button></div></div>';
    document.body.appendChild(v);
    var champ = v.querySelector('input');
    champ.oninput = function(){ var d = this.value.replace(/[^0-9]/g, '').slice(0, max); if (d !== this.value) this.value = d; };
    var fini = function(r){
      if (v.parentNode) v.parentNode.removeChild(v);
      document.removeEventListener('keydown', clavier, true);
      _szNipOuverte = false;
      resoudre(r);
    };
    var valider = function(){
      var n = champ.value;
      if (!/^[0-9]+$/.test(n) || n.length < min || n.length > max) {
        v.querySelector('.szc-nip-err').textContent = '${T("Un NIP de")} ' + min + ' ${T("à")} ' + max + ' ${T("chiffres.")}';
        champ.focus(); return;
      }
      fini(n);
    };
    var clavier = function(ev){
      if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); fini(null); }
      // (2026-10-25, audit) Entrée sur « Annuler » (atteint par Tab) ANNULE : elle validait le NIP.
      else if (ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); if (document.activeElement === v.querySelector('.szc-non')) fini(null); else valider(); }
    };
    document.addEventListener('keydown', clavier, true);
    v.addEventListener('mousedown', function(ev){ if (ev.target === v) fini(null); });
    v.querySelector('.szc-non').onclick = function(){ fini(null); };
    v.querySelector('.szc-oui').onclick = valider;
    try { champ.focus(); } catch (e) {}
  });
}
`;

/* ══ LES BORNES DE SAISIE (2026-10-16, sa demande : « borne les champs affichés sur la boutique ») ══
   Un texte saisi ici s affiche chez la cliente (boutique, courriel, clavardage) :
   sans limite, un slogan de 3 000 caracteres deforme la page publique. Chaque
   fenetre declare SA table — { id ou selecteur : longueur } — et cette piece pose
   le maxlength, puis le REPOSE a chaque redessin (la plupart des fenetres
   reconstruisent leur formulaire par innerHTML, et un maxlength pose une fois
   disparaitrait au premier redessin).
   ⚠ LES MEMES CHIFFRES SONT DANS LE COEUR DU SITE (troncature a l ecriture) :
   le maxlength n arrete que la frappe, le coeur ne s y fie pas. A changer DES
   DEUX COTES. banc-champs.js les remplit a leur maximum. */
const JS_BORNER = (table) => `
  (function(){
    var B = ${JSON.stringify(table || {})};
    function poser(){
      for (var k in B) {
        var l = /^[a-z][\\w-]*$/i.test(k) ? [document.getElementById(k)] : document.querySelectorAll(k);
        for (var i = 0; i < l.length; i++) { var e = l[i]; if (e && e.maxLength !== B[k]) e.maxLength = B[k]; }
      }
    }
    poser();
    try { new MutationObserver(poser).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  })();
`;
/* (2026-12-28, sa demande) LES DÉCORS DU MANNEQUIN VIRTUEL, par saison — une seule liste pour l importation, la fiche et le Studio.
   Les clés sont celles de src/moteur/decors.js. */
const JS_DECORS = () => `
var SZ_DECORS = [
  ['${T("Studio coloré")}', [['pro', '${T("Au choix, un par vêtement")}'], ['set_terracotta', '${T("Terracotta")}'], ['set_sauge', '${T("Vert sauge")}'], ['set_bleu', '${T("Bleu poudré")}'], ['set_rose', '${T("Rose poudré")}'], ['set_ocre', '${T("Ocre doré")}'],
    ['set_lavande', '${T("Lavande")}'], ['set_emeraude', '${T("Velours émeraude")}'], ['set_peche', '${T("Pêche")}'], ['set_canard', '${T("Bleu canard")}'], ['set_prune', '${T("Prune")}']]],
  ['${T("Hiver")}', [['hiver_auto', '${T("Au choix, un par vêtement")}'], ['hiver_route', '${T("Petite route enneigée")}'], ['hiver_montagnes', '${T("Montagnes au soleil levant")}'], ['hiver_village', '${T("Village illuminé")}'], ['hiver_lac', '${T("Lac gelé")}'], ['hiver_foret', '${T("Forêt sous la neige")}'], ['hiver_chalet', '${T("Chalet en bois rond")}']]],
  ['${T("Printemps")}', [['printemps_auto', '${T("Au choix, un par vêtement")}'], ['printemps_cerisiers', '${T("Allée de cerisiers")}'], ['printemps_tulipes', '${T("Champ de tulipes")}'], ['printemps_verger', '${T("Verger en fleurs")}'], ['printemps_jardin', '${T("Jardin de château")}'], ['printemps_cascade', '${T("Cascade et mousse")}'], ['printemps_pont', '${T("Pont fleuri")}']]],
  ['${T("Été")}', [['ete_auto', '${T("Au choix, un par vêtement")}'], ['ete_plage', '${T("Plage au coucher du soleil")}'], ['ete_lavande', '${T("Champs de lavande")}'], ['ete_falaise', '${T("Falaises et mer turquoise")}'], ['ete_tournesols', '${T("Champ de tournesols")}'], ['ete_quai', '${T("Quai au bord du lac")}'], ['ete_dunes', '${T("Dunes dorées")}']]],
  ['${T("Automne")}', [['automne_auto', '${T("Au choix, un par vêtement")}'], ['automne_foret', '${T("Forêt aux feuilles rouges")}'], ['automne_sentier', '${T("Allée dorée")}'], ['automne_lac', '${T("Lac et montagnes d’automne")}'], ['automne_vignoble', '${T("Vignoble au couchant")}'], ['automne_pont', '${T("Pont couvert")}'], ['automne_champ', '${T("Champ de blé et brume")}']]],
  ['${T("En ville")}', [['ville_auto', '${T("Au choix, un par vêtement")}'], ['ville_pave', '${T("Rue pavée européenne")}'], ['ville_paris', '${T("Avenue parisienne")}'], ['ville_fleuriste', '${T("Devant le fleuriste")}'], ['ville_galerie', '${T("Galerie à arcades")}'], ['ville_vieuxquebec', '${T("Vieux-Québec")}'], ['ville_escalier', '${T("Escalier de pierre")}']]],
  ['${T("Fonds simples")}', [['studio_blanc', '${T("Studio blanc")}'], ['studio_gris', '${T("Studio gris uni")}'], ['studio_beige', '${T("Studio beige")}'], ['rue', '${T("Rue en ville")}'], ['cafe', '${T("Café")}'], ['interieur', '${T("Intérieur chic")}'], ['nature', '${T("Parc, verdure")}']]]
];
function szDecorsPlats(){ var o = []; SZ_DECORS.forEach(function(g){ g[1].forEach(function(d){ o.push([d[0], g[0] + ' · ' + d[1]]); }); }); return o; }
function szDecorsOptions(v){
  var connu = szDecorsPlats().some(function(d){ return d[0] === v; });
  return SZ_DECORS.map(function(g, i){ return '<optgroup label="' + g[0] + '">' + g[1].map(function(d){ return '<option value="' + d[0] + '"' + (d[0] === v || (!connu && d[0] === 'pro') ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('') + '</optgroup>'; }).join('');
}
`;
/* (2027-01-02, sa demande : « 5 ou 6 fonds présélectionnés pour les bijoux et accessoires ») les clés de src/moteur/fonds-bijoux.js. */
const JS_FONDS_BIJOU = () => `
var SZ_FONDS_BIJOU = [['auto', '${T("Automatique, selon le bijou")}'], ['noir', '${T("Socle noir laqué")}'], ['ivoire', '${T("Socle ivoire")}'], ['beige', '${T("Socle travertin beige")}'], ['marbre', '${T("Socle marbre veiné")}'], ['gris', '${T("Socle gris béton")}'], ['buste', '${T("Buste de velours crème (colliers)")}'], ['coussin', '${T("Coussin de velours crème (bracelets)")}']];
function szFondsBijou(v){ return SZ_FONDS_BIJOU.map(function(f){ return '<option value="' + f[0] + '"' + (f[0] === (v || 'auto') ? ' selected' : '') + '>' + f[1] + '</option>'; }).join(''); }
`;
/* ══ LES CASES À COCHER DES LISTES (2026-10-29, sa demande) ══════════════════════════════════════════
   « Tu m'avais donné des optimisations pour des cases à cocher, ça ne semble pas fait pour le traitement plus
   rapide des commandes, factures, remboursements… » — puis : TOUJOURS VISIBLES, partout où ça fait gagner du
   temps. Une seule pièce pour toutes les listes, parce qu'une règle recopiée diverge au premier ajustement :
     · une case au début de chaque ligne, et « tout cocher » (la page affichée) dans l'en-tête ;
     · Maj+clic coche toute la plage depuis la dernière case touchée ;
     · les coches vivent ICI, avec la FICHE retenue au moment de cocher : changer de page ne les perd pas ;
     · la barre d'actions n'apparaît que lorsqu'une case est cochée, et chaque bouton dit pour combien
       d'éléments il agira (« Marquer payée (3) ») : ceux qui ne s'y prêtent pas sont nommés à la confirmation.
   Usage (dans la fenêtre) :
     var CK = szCoches({ zone: corps, barre: 'k-barre', lignes: function(){ return DONNEES.lignes; },
       id: function(r){ return r.id; }, fiche: function(r){ return { statut: r.statut, nom: r.numero }; },
       compte: ['{0} commande sélectionnée', '{0} commandes sélectionnées'],
       actions: [{ cle: 'payer', libelle: LIBELLE_TRADUIT, prim: true, pour: function(f){ return !f.payee; } }],
       geste: function(cle, ids, tous){ ... } });
     en-tête : CK.th() · ligne : CK.td(r) et CK.classe(r) · au-dessus du tableau : CK.barre() ·
     APRÈS chaque dessin : CK.apres() · au début du gestionnaire de clic : if (CK.clic(ev)) return;
   ⚠ AUCUN accent grave ici : ce script vit dans un littéral de gabarit. */
const JS_COCHES = () => `
function szCoches(o){
  var S = {}, DERNIER = null, OCCUPE = false, CONTEXTE = null;
  var esc = function(x){ return String(x == null ? '' : x).replace(/[&<>"]/g, function(c){
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); };
  var _szkLignes = function(){ try { return o.lignes() || []; } catch (e) { return []; } };
  var n = function(){ return Object.keys(S).length; };
  /* « Tout cocher » = ce qu on VOIT : une liste en pages mesurées (data-pages) écrit toutes ses lignes et en
     cache une partie. Cocher l invisible ferait agir sur des lignes qu on n a pas regardées. Sans mise en
     page (aucune ligne mesurée), toutes les lignes comptent. */
  /* (2026-10-29, sa demande « corrige le tout cocher partiel ») LA CASE ELLE-MÊME dit si sa ligne est à l écran :
     une case dans une ligne cachée (display:none, de la ligne ou d un parent) n a aucune boîte. Valable pour un
     <tr> comme pour un rang en <div> — l ancien test cherchait un <tr> et, dans une liste en cartes, comptait
     TOUTES les lignes, d où une case d en-tête « partielle » après un changement de page. */
  var _szkVisibles = function(){
    var L = _szkLignes(); if (!o.zone || !o.zone.querySelector) return L;
    var mesure = false;
    var V = L.filter(function(r){ var c = o.zone.querySelector('[data-szk="' + String(o.id(r)).replace(/"/g, '') + '"]');
      if (!c || !c.getClientRects) return false;
      var vu = c.getClientRects().length > 0; if (vu) mesure = true; return vu && (!o.vue || o.vue(c)); });   // o.vue : la liste roule dans son cadre
    return mesure ? V : L;   // rien de mesuré (page sans mise en page, banc) : toutes les lignes comptent
  };
  var compte = function(k){ var c = o.compte || ['${T("{0} élément sélectionné")}', '${T("{0} éléments sélectionnés")}'];
    return szPl(k, c[0], c[1]).split('{0}').join(k); };
  var pour = function(a){ return Object.keys(S).filter(function(id){ return !a.pour || a.pour(S[id], id); }); };
  /* ⚠ LA BARRE GARDE SA HAUTEUR, cochée ou non (relecture du 2026-10-29) : en apparaissant, elle rétrécissait la
     liste, et la pagination mesurée retombait à la page 1 au redessin suivant. Vide, elle dit à quoi servent
     les cases, en discret. */
  function _szkPeindre(){
    var b = document.getElementById && document.getElementById(o.barre); if (!b) return;
    var k = n();
    b.classList.toggle('szk-repos', !k);
    /* (2026-11-18, sa demande : « retire ce genre de message ») Au repos, la barre ne dit RIEN : ses gestes paraissent
       dès qu'une ligne est cochée. Elle garde sa place (la liste ne saute pas au premier clic). */
    if (!k) { b.innerHTML = ''; return; }
    b.innerHTML = '<span class="szk-n">' + esc(compte(k)) + '</span>'
      + '<button type="button" class="mini szk-vider"' + (OCCUPE ? ' disabled' : '') + '>${T("Tout décocher")}</button>'
      + '<span class="szk-esp"></span>'
      + (o.actions || []).filter(function(a){ return !a.cache || !a.cache(); }).map(function(a){
          var m = pour(a).length;
          return '<button type="button" class="mini' + (a.prim ? ' prim' : '') + (a.danger ? ' danger' : '') + '" data-szk-a="' + esc(a.cle) + '"'
            + (m && !OCCUPE ? '' : ' disabled') + (a.aide ? ' title="' + esc(a.aide) + '"' : '') + '>' + esc(a.libelle)
            + (m && m !== k ? ' (' + m + ')' : '') + '</button>'; }).join('');
  }
  /* LA CASE D EN-TÊTE SUIT LA PAGE AFFICHÉE. La pagination mesurée (JS_PAGES) cache les lignes APRÈS le dessin, et
     encore à chaque changement de page, sans redessiner : on la recalcule dès qu une ligne de la zone change de
     visibilité. _szkTete ne pose que des PROPRIÉTÉS (checked, indeterminate) : il ne relance pas l observateur. */
  var _szkTeteT = null;
  function _szkTeteBientot(){ if (_szkTeteT || (o.pause && o.pause())) return; _szkTeteT = setTimeout(function(){ _szkTeteT = null; try { _szkTete(); } catch (e) {} }, 0); }
  if (o.zone && typeof MutationObserver !== 'undefined') {
    try { new MutationObserver(_szkTeteBientot).observe(o.zone, { subtree: true, attributes: true, attributeFilter: ['style', 'hidden'] }); } catch (e) {}
  }
  function _szkTete(){
    var t = o.zone && o.zone.querySelector && o.zone.querySelector('.szk-tout'); if (!t) return;
    var L = _szkVisibles(), c = L.filter(function(r){ return S[o.id(r)]; }).length;
    t.checked = !!L.length && c === L.length; t.indeterminate = c > 0 && c < L.length;
  }
  function _szkCocher(id, oui){
    id = String(id);
    if (oui) { var r = _szkLignes().filter(function(x){ return String(o.id(x)) === id; })[0];
      if (r || S[id]) S[id] = r ? (o.fiche ? o.fiche(r) : {}) : S[id]; }
    else delete S[id];
    if (o.zone && o.zone.querySelector) {
      var c = o.zone.querySelector('[data-szk="' + id.replace(/"/g, '') + '"]');
      if (c) { c.checked = !!S[id]; var tr = c.closest('tr'); if (tr) tr.classList.toggle('coche', !!S[id]); }
    }
  }
  var api = {
    th: function(){ return '<th class="c szk-c"><input type="checkbox" class="szk-tout" aria-label="${T("Tout cocher sur cette page")}" title="${T("Tout cocher sur cette page")}"></th>'; },
    td: function(r){ var id = String(o.id(r)), f = S[id];
      return '<td class="c szk-c"><input type="checkbox" data-szk="' + esc(id) + '"' + (f ? ' checked' : '')
        + ' aria-label="${T("Sélectionner")} ' + esc(o.nom ? o.nom(r) : id) + '"></td>'; },
    classe: function(r){ return S[String(o.id(r))] ? ' coche' : ''; },
    barre: function(){ return '<div class="szk-barre szk-repos" id="' + esc(o.barre) + '" role="toolbar" aria-label="${T("Actions sur la sélection")}"></div>'; },
    /* Après chaque dessin. (1) Un AUTRE filtre, onglet ou recherche (o.contexte) vide la sélection : on n agit
       jamais sur des lignes qu on ne voit plus ; changer de page, lui, la garde. (2) Les fiches cochées et
       présentes sont RELUES : un statut, un suivi ou un verrou changé depuis la coche compte pour le geste. */
    apres: function(){
      try {
        var cx = o.contexte ? String(o.contexte()) : '';
        if (CONTEXTE !== null && cx !== CONTEXTE && n() && !OCCUPE) { S = {}; DERNIER = null;
          if (o.zone && o.zone.querySelectorAll) o.zone.querySelectorAll('[data-szk]').forEach(function(c){ c.checked = false; var tr = c.closest('tr'); if (tr) tr.classList.remove('coche'); }); }
        CONTEXTE = cx;
        _szkLignes().forEach(function(r){ var id = String(o.id(r)); if (S[id] && o.fiche) S[id] = o.fiche(r); });
        _szkPeindre(); _szkTete();
      } catch (e) {}
    },
    tete: function(){ try { _szkTete(); } catch (e) {} },
    ids: function(){ return Object.keys(S); },
    fiches: function(){ return S; },
    n: n,
    occupe: function(){ return OCCUPE; },
    pour: function(cle){ var a = (o.actions || []).filter(function(x){ return x.cle === cle; })[0]; return a ? pour(a) : []; },
    vider: function(){ S = {}; DERNIER = null; if (o.zone && o.zone.querySelectorAll) o.zone.querySelectorAll('[data-szk]').forEach(function(c){ c.checked = false; var tr = c.closest('tr'); if (tr) tr.classList.remove('coche'); }); api.apres(); },
    // Rend vrai si le clic concernait une case (la fenêtre s'arrête là : la ligne ne s'ouvre pas).
    clic: function(ev){
      var t = ev.target; if (!t || !t.closest) return false;
      var a = t.closest('[data-szk-a]');
      /* ⚠ UN SEUL LOT À LA FOIS (relecture du 2026-10-29) : un double clic sur « Imprimer » sortait chaque
         document deux fois, et « Expédier » pouvait partir deux fois sur la même commande. La barre reste
         éteinte jusqu à ce que la promesse du geste soit réglée. */
      if (a) {
        if (a.disabled || OCCUPE || !o.geste) return true;
        var cle = a.getAttribute('data-szk-a'); var ac = (o.actions || []).filter(function(x){ return x.cle === cle; })[0];
        OCCUPE = true; _szkPeindre();
        var fin = function(){ OCCUPE = false; _szkPeindre(); };
        try { Promise.resolve(o.geste(cle, ac ? pour(ac) : [], api.ids())).then(fin, fin); } catch (e) { fin(); }
        return true;
      }
      if (t.closest('.szk-vider')) { if (!OCCUPE) api.vider(); return true; }
      if (t.closest('.szk-barre')) return true;
      if (OCCUPE && t.closest('.szk-c')) { if (t.matches && t.matches('[data-szk],.szk-tout')) t.checked = !t.checked; return true; }
      if (t.classList && t.classList.contains('szk-tout')) {
        var oui = t.checked; _szkVisibles().forEach(function(r){ _szkCocher(o.id(r), oui); }); api.apres(); return true; }
      var cell = t.closest('.szk-c'); if (!cell) return false;
      var c = cell.querySelector('[data-szk]'); if (!c) return true;
      var id = c.getAttribute('data-szk');
      var veut = (t === c) ? c.checked : !S[id];
      if (ev.shiftKey && DERNIER !== null) {
        var L = _szkLignes().map(function(r){ return String(o.id(r)); }), i = L.indexOf(DERNIER), j = L.indexOf(id);
        if (i >= 0 && j >= 0) { L.slice(Math.min(i, j), Math.max(i, j) + 1).forEach(function(x){ _szkCocher(x, veut); }); }
        else _szkCocher(id, veut);
      } else _szkCocher(id, veut);
      DERNIER = id; api.apres(); return true;
    }
  };
  return api;
}
/* Un lot, L UN APRES L AUTRE (une imprimante n en prend qu une, et un serveur sollicité vingt fois à la même
   seconde refuse) : la progression dans le bandeau, puis un BILAN qui nomme ce qui n a pas passé, et pourquoi.
   szLotDerouler({ titre, ids, nom: fn(id), faire: fn(id) -> Promise<{ok,…}>, motif: fn(r) }) -> Promise<{ok, rates}> */
function szLotDerouler(o){
  var ids = (o.ids || []).slice(), ok = 0, rates = [], i = 0;
  var nom = function(id){ try { return (o.nom && o.nom(id)) || id; } catch (e) { return id; } };
  var motif = function(r){ try { return (o.motif && o.motif(r)) || (r && (r.detail || r.motif)) || '${T("opération refusée")}'; } catch (e) { return '${T("opération refusée")}'; } };
  szDire((o.titre || '${T("Traitement")}') + '… 0 / ' + ids.length);
  return ids.reduce(function(p, id){
    return p.then(function(){
      return Promise.resolve().then(function(){ return o.faire(id); }).then(function(r){
        if (r && r.ok) ok++; else rates.push({ id: id, nom: nom(id), motif: motif(r) });
      }, function(e){ rates.push({ id: id, nom: nom(id), motif: String((e && e.message) || e) }); })
      .then(function(){ i++; szDire((o.titre || '${T("Traitement")}') + '… ' + i + ' / ' + ids.length); });
    });
  }, Promise.resolve()).then(function(){
    var phrase = '${T("{0} sur {1} faits.")}'.split('{0}').join(ok).split('{1}').join(ids.length);
    if (!rates.length) { szDire((o.fait ? o.fait(ok) : phrase), 'bon'); return { ok: ok, rates: rates }; }
    szDire(phrase + ' ' + szPl(rates.length, '${T("{0} n’a pas passé.")}', '${T("{0} n’ont pas passé.")}').split('{0}').join(rates.length), 'err');
    return szConfirmer({ titre: (o.titre || '${T("Traitement")}') + ' — ${T("bilan")}', texte: phrase,
      details: rates.slice(0, 12).map(function(x){ return [x.nom, x.motif]; })
        .concat(rates.length > 12 ? [['…', '${T("et {0} autres")}'.split('{0}').join(rates.length - 12)]] : []),
      oui: '${T("Fermer")}', seul: true }).then(function(){ return { ok: ok, rates: rates }; });
  });
}
`;

/* LE CONTRÔLE DES CHAMPS (2026-11-26, sa demande : « un champ où il ne doit y avoir que des chiffres ne doit pas permettre des
   lettres… pas de caractères spéciaux dans les champs financiers ou de prix »). `inputmode` ne filtre RIEN sur un ordinateur
   (il ne choisit qu'un clavier de téléphone), et `type=number` laisse passer e, E, + et -. Un seul garde, posé ici pour
   toutes les fenêtres, filtre ce qui ENTRE (frappe, collage, dépôt) — jamais la valeur déjà là :
     · type=number ............ chiffres + UN séparateur (, ou .) ; « - » en tête seulement si min < 0 ou absent ;
     · inputmode=decimal ...... chiffres + UN séparateur ; « - » en tête seulement avec data-negatif ;
     · inputmode=numeric ...... chiffres seulement (« - » avec data-negatif) ;
     · téléphone (type/inputmode tel, ou id/nom tel|phone) : chiffres, espace, + ( ) - . ;
     · code postal (id/nom postal|zip) : lettres et chiffres, espace, -, en MAJUSCULES ;
     · data-sz-filtre="chiffres|decimal|tel|postal|code|alnum" l'impose ailleurs
       (« code » : lettres, chiffres, espace, - — un no de TPS « 123456789 RT0001 ») ; data-sz-filtre="aucun" l'écarte.
   Un caractère refusé ne passe pas : le champ clignote et une bulle dit pourquoi ; un collage est nettoyé, la part valable
   entre. Banc : tools/banc-champs.js. */
function _szChampsGarde(M){
  if (typeof document === 'undefined' || window.__szChamps) return; window.__szChamps = true;
  function _czSorte(e){
    if (!e || e.tagName !== 'INPUT' || e.readOnly || e.disabled) return null;
    var f = (e.getAttribute('data-sz-filtre') || '').toLowerCase();
    if (f === 'aucun') return null;
    if (f) return f;
    var ty = (e.getAttribute('type') || 'text').toLowerCase(), im = (e.getAttribute('inputmode') || '').toLowerCase();
    var nom = (e.id || '') + ' ' + (e.name || '');
    if (ty === 'number') return 'nombre';
    if (ty === 'tel' || im === 'tel') return 'tel';
    if (ty !== 'text' && ty !== '') return null;
    if (im === 'decimal') return 'decimal';
    if (im === 'numeric') return 'chiffres';
    if (/(^|[-_ ])(postal|zip|code-?postal|cp)([-_ ]|$)|postal/i.test(nom)) return 'postal';
    if (/(^|[-_ ])(tel|phone|telephone|tél)([-_ ]|$)/i.test(nom)) return 'tel';
    return null;
  }
  function _czNegatif(e, s){
    if (e.hasAttribute('data-negatif')) return true;
    if (s !== 'nombre') return false;
    var mn = e.getAttribute('min');
    return mn == null || mn === '' || Number(mn) < 0;
  }
  var PERMIS = { chiffres: /[0-9]/, decimal: /[0-9.,]/, nombre: /[0-9.,]/, tel: /[0-9 +().\-]/, postal: /[A-Za-z0-9 \-]/, code: /[A-Za-z0-9 \-]/, alnum: /[A-Za-z0-9]/ };
  function _czFiltrer(e, s, txt){
    var p = PERMIS[s]; if (!p) return { ok: txt, refus: false };
    var v = e.value || '', a = 0, b = v.length;
    try { if (typeof e.selectionStart === 'number') { a = e.selectionStart; b = e.selectionEnd; } } catch (x) { a = v.length; b = v.length; }
    var reste = v.slice(0, a) + v.slice(b), sep = /[.,]/.test(reste), out = '', refus = false;
    for (var i = 0; i < txt.length; i++) {
      var c = txt.charAt(i);
      if (c === ' ' || c === ' ') c = ' ';
      if (c === '-' && (s === 'decimal' || s === 'nombre' || s === 'chiffres')) {
        if (_czNegatif(e, s) && a === 0 && out === '' && reste.indexOf('-') < 0) { out += c; continue; }
        refus = true; continue;
      }
      if (c === ' ' && (s === 'decimal' || s === 'nombre' || s === 'chiffres')) { if (i > 0 && i < txt.length - 1) refus = true; continue; }
      if (!p.test(c)) { refus = true; continue; }
      if ((s === 'decimal' || s === 'nombre') && (c === '.' || c === ',')) { if (sep) { refus = true; continue; } sep = true; }
      out += (s === 'postal' || s === 'code') ? c.toUpperCase() : c;
    }
    return { ok: out, refus: refus };
  }
  var bulle = null, minu = null;
  function _czSignaler(e, s){
    e.classList.remove('sz-refus'); void e.offsetWidth; e.classList.add('sz-refus');
    if (!bulle) { bulle = document.createElement('div'); bulle.className = 'sz-champ-bulle'; bulle.setAttribute('role', 'status'); document.body.appendChild(bulle); }
    bulle.textContent = M[s] || M.chiffres;
    var r = e.getBoundingClientRect();
    bulle.style.left = Math.max(6, Math.min(r.left, window.innerWidth - 240)) + 'px';
    bulle.style.top = (r.bottom + 6 + 28 > window.innerHeight ? r.top - 32 : r.bottom + 6) + 'px';
    bulle.classList.add('vu');
    clearTimeout(minu); minu = setTimeout(function(){ bulle.classList.remove('vu'); e.classList.remove('sz-refus'); }, 1600);
  }
  function _czInserer(e, t){
    try { if (document.execCommand('insertText', false, t)) return; } catch (x) {}
    try { e.setRangeText(t, e.selectionStart, e.selectionEnd, 'end'); } catch (x) { e.value += t; }
    e.dispatchEvent(new Event('input', { bubbles: true }));
  }
  /* (2026-11-26, O7) UNE BORNE PAR DÉFAUT : un champ texte sans maxlength en reçoit une — 1000 caractères (2048 pour
     une adresse), assez pour coller une clé d'API ou un jeton entier, assez court pour qu'un collage accidentel ne
     déforme rien. Les zones de texte (gabarits HTML) et les champs qui déclarent déjà leur borne ne sont pas touchés ;
     data-sz-nb l'écarte. Reposée à chaque redessin (MutationObserver), comme JS_BORNER. */
  function _czBorner(){
    var l = document.querySelectorAll('input:not([maxlength]):not([data-sz-nb])');
    for (var i = 0; i < l.length; i++) {
      var e = l[i], ty = (e.getAttribute('type') || 'text').toLowerCase();
      if (!/^(text|search|email|tel|url|password)$/.test(ty)) continue;
      e.maxLength = ty === 'url' ? 2048 : 1000;
    }
  }
  function _czBornerDes(){ _czBorner(); try { new MutationObserver(_czBorner).observe(document.body, { childList: true, subtree: true }); } catch (x) {} }
  if (document.body) _czBornerDes(); else document.addEventListener('DOMContentLoaded', _czBornerDes);
  document.addEventListener('beforeinput', function(ev){
    var e = ev.target, s = _czSorte(e); if (!s) return;
    var ty = ev.inputType || '';
    if (ty.indexOf('insert') !== 0 || ty === 'insertLineBreak' || ty === 'insertParagraph') return;
    var txt = ev.data;
    if (txt == null && ev.dataTransfer) { try { txt = ev.dataTransfer.getData('text/plain'); } catch (x) {} }
    if (txt == null || txt === '') return;
    var f = _czFiltrer(e, s, txt);
    if (f.ok === txt) return;
    ev.preventDefault();
    if (f.ok) _czInserer(e, f.ok);
    if (f.refus) _czSignaler(e, s);
  }, true);
  /* type=number : Chromium avale « e » et « + » AVANT beforeinput (ils sont légaux pour lui) — on les arrête à la touche. */
  document.addEventListener('keydown', function(ev){
    var e = ev.target; if (!e || e.tagName !== 'INPUT' || (e.getAttribute('type') || '').toLowerCase() !== 'number') return;
    if (ev.ctrlKey || ev.metaKey || ev.altKey || !ev.key || ev.key.length !== 1) return;
    if (/[eE+]/.test(ev.key) || (ev.key === '-' && !_czNegatif(e, 'nombre'))) { ev.preventDefault(); _czSignaler(e, 'nombre'); }
  }, true);
}
/* La feuille du contrôle des champs (le clignement d'un refus, la bulle qui dit pourquoi) : avec celles des fenêtres,
   aux couleurs de la bulle d'erreur (#sz-bulle). */
const CSS_CHAMPS = `
@keyframes szRefus{0%,100%{transform:none}25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}
input.sz-refus{animation:szRefus .18s ease 2;border-color:rgba(248,113,113,.75)!important;box-shadow:0 0 0 3px rgba(248,113,113,.22)!important}
.sz-champ-bulle{position:fixed;z-index:2147483000;max-width:240px;padding:.3rem .6rem;border-radius:8px;font-size:.74rem;font-weight:600;line-height:1.3;
  background:var(--f-carte);color:var(--tx);border:1px solid rgba(248,113,113,.38);box-shadow:0 6px 18px rgba(0,0,0,.35);
  opacity:0;transform:translateY(-3px);transition:opacity .15s,transform .15s;pointer-events:none}
.sz-champ-bulle.vu{opacity:1;transform:none}
html.jour .sz-champ-bulle{background:#ffffff;color:#1d2433;border-color:rgba(185,28,28,.35);box-shadow:0 6px 18px rgba(15,23,42,.18)}
`;
const JS_CHAMPS = () => '\n(' + _szChampsGarde.toString() + ')(' + JSON.stringify({
  chiffres: T('Chiffres seulement.'), nombre: T('Un nombre : chiffres et une virgule.'),
  decimal: T('Un nombre : chiffres et une virgule.'), tel: T('Un numéro : chiffres, espaces, + ( ) -.'),
  postal: T('Lettres et chiffres seulement.'), code: T('Lettres et chiffres seulement.'), alnum: T('Lettres et chiffres seulement.') }).replace(/</g, '\\u003c') + ');\n';

/* ⚠⚠ (2026-11-19, sa capture des Dépenses : « je t'ai demandé un contrôle de qualité… clairement c'est pas fait ») LE TABLEAU
   NE DÉPASSE JAMAIS SA CARTE. Une ligne par cellule (Épuré) : sur une fenêtre ancrée étroite, ou avec de vrais libellés plus
   longs que ceux des essais, un tableau devenait plus large que sa carte, qui coupait les dernières colonnes SANS RIEN DIRE
   (Taxes, Reçu…). Le banc des débordements le mesure désormais (« TABLEAUX ROGNÉS ») ; ici, le garde : tant que le tableau
   dépasse, la plus large de ses colonnes de TEXTE (jamais un montant .num, un bouton, un champ ni une pastille d'état seule)
   cède la place — « … », le texte entier au survol —, puis la suivante. Refait à chaque redessin et redimensionnement. */
const JS_CEDER = () => `
(function(){
  if (typeof document === 'undefined' || window.__szCeder) return; window.__szCeder = true;
  function _szCdRogneur(t){
    for (var a = t.parentElement; a && a !== document.body; a = a.parentElement) {
      var c = getComputedStyle(a);
      if (c.overflowX === 'visible') continue;
      return /(auto|scroll)/.test(c.overflowX) ? null : a;
    }
    /* (2026-11-19, Véhicules avec de vrais textes : « Supprimer » hors de la carte) Aucun ancêtre ne rogne : le tableau
       DÉBORDE à la vue. Sa borne est alors son conteneur direct (la carte ne le contient plus). */
    return t.parentElement || null;
  }
  function _szCdAjuster(){
    var tabs = document.querySelectorAll('table');
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i];
      if (t.__szSerre) {   // on repart de la mise en page naturelle avant de remesurer
        t.style.tableLayout = ''; t.style.width = ''; t.__szSerre = false;
        var cg = t.querySelector('colgroup.sz-cede-cols'); if (cg) cg.remove();
        var deja = t.querySelectorAll('.sz-cede-auto');
        for (var d = 0; d < deja.length; d++) { deja[d].classList.remove('sz-cede-auto'); deja[d].style.width = ''; }
      }
      if (!t.offsetParent || !t.tBodies[0] || !t.tBodies[0].rows.length) continue;
      var a = _szCdRogneur(t); if (!a) continue;
      var ra = a.getBoundingClientRect(), rt = t.getBoundingClientRect();
      if (rt.right - ra.right <= 1) continue;
      // La RÉFÉRENCE est la première ligne SANS cellule fusionnée (une ligne de groupe ou de total en tête n'en est pas une).
      var r0 = null, rs = t.tBodies[0].rows;
      for (var ri = 0; ri < rs.length && !r0; ri++) {
        var sansFus = true;
        for (var f = 0; f < rs[ri].cells.length; f++) if (rs[ri].cells[f].colSpan > 1) sansFus = false;
        if (sansFus && rs[ri].cells.length > 1) r0 = rs[ri];
      }
      if (!r0 || t.querySelector('colgroup')) continue;      // rien de sûr, ou largeurs déjà posées : on ne devine pas
      var n = r0.cells.length;
      var larg = [], texte = [], fixe = 0, souple = 0;
      for (var k = 0; k < n; k++) {
        var c0 = r0.cells[k], w = c0.offsetWidth;
        var seule = c0.children.length === 1 && c0.children[0].classList.contains('rf-pill') && !c0.textContent.replace(c0.children[0].textContent, '').trim();
        var tx = !(c0.classList.contains('num') || c0.classList.contains('arg') || c0.querySelector('button,input,select,textarea') || seule || w < 70);
        larg.push(w); texte.push(tx);
        if (tx) souple += w; else fixe += w;
      }
      var dispo = Math.floor(ra.right - rt.left) - 2, exces = Math.ceil(rt.width) - dispo;
      // Les colonnes de texte les plus larges BAISSENT ENSEMBLE à un même niveau (comme l'eau) : aucune n'est sacrifiée seule
      // (le numéro de facture restait « FAC-202… »), et les étroites (une date, un code) restent entières. Jamais sous 90 px.
      var txt = []; for (var o = 0; o < n; o++) if (texte[o]) txt.push(larg[o]);
      var niveau = Math.max.apply(null, txt.concat([0]));
      var perte = function(L){ var p = 0; for (var u = 0; u < txt.length; u++) if (txt[u] > L) p += txt[u] - L; return p; };
      while (niveau > 90 && perte(niveau) < exces) niveau--;
      if (perte(niveau) < exces) continue;                   // rien ne peut céder assez : le banc le dira
      var cede = {};
      for (var kk = 0; kk < n; kk++) if (texte[kk] && larg[kk] > niveau) { larg[kk] = niveau; cede[kk] = true; }
      t.__szSerre = true;
      // Un <colgroup> porte les largeurs : il vaut même quand l'en-tête a moins de cellules que les lignes (colonne de boutons).
      var grp = document.createElement('colgroup'); grp.className = 'sz-cede-cols';
      for (var k2 = 0; k2 < n; k2++) {
        var col = document.createElement('col');
        col.style.width = larg[k2] + 'px';
        grp.appendChild(col);
      }
      t.insertBefore(grp, t.firstChild);
      t.style.tableLayout = 'fixed'; t.style.width = dispo + 'px';
      for (var k2 = 0; k2 < n; k2++) {
        if (!cede[k2]) continue;
        for (var j = 0; j < t.rows.length; j++) {
          var cel = t.rows[j].cells[k2]; if (!cel) continue;
          cel.classList.add('sz-cede-auto');
          if (!cel.title && cel.tagName === 'TD') cel.title = (cel.textContent || '').replace(/\s+/g, ' ').trim();
        }
      }
    }
  }
  var tm = null, occupe = false;
  function _szCdBientot(){ if (occupe) return; clearTimeout(tm); tm = setTimeout(function(){ occupe = true; try { _szCdAjuster(); } catch (e) {} setTimeout(function(){ occupe = false; }, 0); }, 60); }
  function _szCdDemarrer(){
    // On ignore NOS propres <colgroup> : sinon le garde se relancerait lui-même sans fin.
    var nous = function(nd){ return nd.nodeType === 1 && nd.classList && nd.classList.contains('sz-cede-cols'); };
    try { new MutationObserver(function(ms){
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i], k;
        for (k = 0; k < m.addedNodes.length; k++) if (!nous(m.addedNodes[k])) { _szCdBientot(); return; }
        for (k = 0; k < m.removedNodes.length; k++) if (!nous(m.removedNodes[k])) { _szCdBientot(); return; }
      }
    }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    // Le thème, le mode jour/nuit et la densité changent les largeurs sans rien ajouter à la page ; la police aussi, en arrivant.
    try { new MutationObserver(_szCdBientot).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-sz-theme', 'data-sz-teinte'] }); } catch (e) {}
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(_szCdBientot); } catch (e) {}
    window.addEventListener('resize', _szCdBientot);
    window.addEventListener('load', _szCdBientot);
    _szCdBientot();
  }
  if (document.body) _szCdDemarrer(); else document.addEventListener('DOMContentLoaded', _szCdDemarrer);
})();
`;
const CSS_CEDER = `
/* (2026-11-19, banc --long : Réglages et Centre d'impression) Une liste déroulante prenait la largeur de sa plus LONGUE option
   et sortait de sa carte : elle ne dépasse plus jamais son conteneur. */
select{max-width:100%;min-width:0;text-overflow:ellipsis}
td.sz-cede-auto,th.sz-cede-auto{max-width:none!important;min-width:0!important;overflow:hidden!important;text-overflow:ellipsis;white-space:nowrap}
td.sz-cede-auto > div{max-width:100%;min-width:0;overflow:hidden}
td.sz-cede-auto > div > *{min-width:0}
td.sz-cede-auto > :is(b,strong,a,span:not(.rf-pill):not(.cx-code)){display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}
td.sz-cede-auto div :is(b,strong,a,span:not(.rf-pill):not(.cx-code):not(.rf-av)),td.sz-cede-auto div > div{min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
td.sz-cede-auto div :is(b,strong){display:block}
`;

/* === (2026-11-20) JS_VIVANT — idées 7 et 8 qu'il a cochées ===
   7 — Un compteur d'onglet (un chiffre seul dans un onglet) prend la couleur de l'onglet : rouge pour un retard,
       ambre pour ce qui attend une action.
   8 — Une liste vide (« Aucun… », « Rien… ») assez haute reçoit l'icône de la fenêtre dans un carré coloré, et le
       bouton « + Nouveau… » de la fenêtre s'il existe : un clic sur la copie clique l'original. */
const JS_VIVANT = () => `
(function(){
  if (typeof document === 'undefined' || window.__szVivant) return; window.__szVivant = true;
  var ROUGE = /retard|échu|echu|expir|urgent|rupture|overdue|late|expired/i;
  var AMBRE = /attente|à compléter|à traiter|à répondre|à confirmer|à faire|à analyser|à commander|à vérifier|à approuver|pending|to review/i;
  function compteurs(){
    var bs = document.querySelectorAll('.onglets button, .etats button, [role="tab"]');
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i], sp = b.querySelectorAll('span');
      for (var k = 0; k < sp.length; k++) {
        var c = sp[k]; if (c.children.length || !/^\\s*\\d+\\s*$/.test(c.textContent)) continue;
        var lib = b.textContent.replace(c.textContent, '');
        var ton = (+c.textContent > 0) ? (ROUGE.test(lib) ? 'rouge' : (AMBRE.test(lib) ? 'ambre' : '')) : '';
        c.classList.toggle('sz-cpt-rouge', ton === 'rouge'); c.classList.toggle('sz-cpt-ambre', ton === 'ambre');
      }
    }
  }
  var VIDE = /^(aucun|aucune|rien|pas encore|no |nothing)/i;
  var NOUV = /^(\\+\\s*)?(nouveau|nouvelle|ajouter|créer|new |add )/i;
  /* (2026-11-21, sa capture de l Import : « ça ne doit pas être en double ») Une fenêtre qui a DÉJÀ son propre
     accueil n en reçoit pas un second ; et le bouton n est recopié QUE s il n est visible nulle part ailleurs. */
  function visible(e){ var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; }
  function accueils(){
    if (document.querySelector('.accueil-vide, .vide-ob, .vide-r')) return;
    var vs = document.querySelectorAll('.vide:not(.sz-accueil), .ls-vide:not(.sz-accueil)');
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i]; if (v.children.length || !VIDE.test((v.textContent || '').trim())) continue;
      if (!v.offsetParent) continue;
      var boite = v.parentElement; if (!boite || boite.getBoundingClientRect().height < 150) continue;
      var ico = document.querySelector('.tete .ico svg');
      var txt = (v.textContent || '').trim(); v.textContent = '';
      v.classList.add('sz-accueil');
      var sq = document.createElement('span'); sq.className = 'sz-acc-ic'; sq.setAttribute('aria-hidden', 'true');
      if (ico) sq.appendChild(ico.cloneNode(true));
      v.appendChild(sq);
      var p = document.createElement('span'); p.textContent = txt; v.appendChild(p);
      var orig = null, cands = document.querySelectorAll('button');
      for (var k = 0; k < cands.length; k++) {
        var t = (cands[k].textContent || '').trim();
        if (!cands[k].disabled && cands[k].offsetParent && NOUV.test(t) && !v.contains(cands[k])) { orig = cands[k]; break; }
      }
      if (orig && visible(orig)) orig = null;
      if (orig) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'prim sz-acc-b'; b.textContent = (orig.textContent || '').trim();
        b.addEventListener('click', (function(o){ return function(){ o.click(); }; })(orig));
        v.appendChild(b);
      }
    }
  }
  var minu = null;
  function bientot(){ clearTimeout(minu); minu = setTimeout(function(){ try { compteurs(); accueils(); } catch (e) {} }, 60); }
  function go(){ bientot(); try { new MutationObserver(bientot).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
`;
const JS_DIRE = () => JS_DIRE_BASE() + JS_PLEIN() + JS_PLEIN_AUTO() + JS_FENPLEIN()
  + JS_VERROUS() + JS_LOTS() + JS_AUTOPAGE() + JS_PAGES() + JS_COMPTE() + JS_MESURES()
  + JS_DATES() + JS_FINITIONS() + JS_JUMEAUX + JS_CTX() + JS_CONFIRMER() + JS_COCHES() + JS_CEDER() + JS_VIVANT() + JS_CHAMPS();

const JS_SOCLE = () => `
var P = window.szPont;
` + JS_ACTIVITE() + JS_DIRE() + `
var MOTIFS = {
  maj_en_cours: '${T("Mise à jour en cours. Opération suspendue.")}',
  session:            '${T('Session requise. Connectez-vous dans la fenêtre principale.')}',
  droit:              '${T("Votre rôle ne donne pas accès à cette opération.")}',
  indisponible:       '${T('Module indisponible. Actualisez la fenêtre principale (Ctrl+R).')}',
  pont_indisponible:  '${T('La fenêtre principale ne répond pas.')}',
  delai:              '${T("Fenêtre principale indisponible. Actualisez-la (Ctrl+R).")}',
  operation_inconnue: '${T('Mise à jour de l’application requise.')}',
  introuvable:        '${T("Cette fiche n’existe plus.")}',
  nom_requis:         '${T("Le nom est obligatoire.")}',
  televersement:      '${T("Le dépôt de l’image a échoué. Rien n’a été enregistré.")}',
  verrou:             '${T("Fiche ouverte par un autre utilisateur.")}',
  module_photos:      '${T("Photothèque indisponible. Actualisez (Ctrl+R) ou reconnectez-vous.")}',
  echec:              '${T('L’opération a échoué.')}'
};
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
  return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
function expliquer(r){
  var m = r && r.motif;
  if (m === 'verrou') return szQui(MOTIFS.verrou, r);
  return szQui(MOTIFS[m], r) || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.');
}
function val(id){ var e = document.getElementById(id); return e ? e.value : ''; }
function poser(id, v){ var e = document.getElementById(id); if (e) e.value = (v == null ? '' : v); }
function coché(id){ var e = document.getElementById(id); return !!(e && e.checked); }

/* ── MOTEUR D ASSISTANT ────────────────────────────────────────────────────
   ETAPES : [{ t: 'Titre', obl: ['id-champ', …] }]
   ⚠ Une etape n est « faite » que si TOUS ses champs obligatoires sont remplis.
   Un fil qui verdit a mesure qu on avance, sans regarder le contenu, annonce un
   formulaire pret alors qu il ne l est pas. */
var Assist = {
  etapes: [], i: 0, surEtape: null,
  /* ⚠ LES ETAPES DEJA TRAVERSEES, et pourquoi il en faut la trace.
     Une etape sans champ obligatoire est « complete » des le depart :
     every sur une liste vide rend TRUE. Se fier a la seule completude
     verdissait donc « Tailles et couleurs », « Photo », « Mise en marche » et
     « Stock » AVANT qu on les ait ouvertes — un formulaire vierge s annoncait
     pret aux quatre cinquiemes. Le critere est double : VISITEE et complete. */
  vus: {},
  etapes_: null,
  poser: function(etapes, surEtape){
    this.etapes = etapes; this.surEtape = surEtape || null; this.i = 0;
    this.vus = {};
    var self = this;
    document.getElementById('pas').addEventListener('click', function(ev){
      var b = ev.target.closest('[data-etape]'); if (!b) return;
      var cible = parseInt(b.getAttribute('data-etape'), 10) || 0;
      /* ⚠ LE FIL NE SAUTE PAS PAR-DESSUS UNE ETAPE INACHEVEE (2026-08-07).
         « Suivant » etait garde, mais cliquer directement une etape du fil
         passait outre — la meme porte, sans le meme gardien. Pour avancer,
         chaque etape traversee doit accepter qu on la quitte ; on s arrete sur
         la PREMIERE qui refuse, la ou le travail reste. Reculer est libre. */
      if (cible > self.i) {
        for (var k = self.i; k < cible; k++) {
          var m = self.manquant(k);
          if (m) { self.aller(k); self.pointer(m, '${T("Remplissez ce champ pour continuer.")}'); return; }
          var f = self.freine(k);
          if (f) { self.aller(k); dire(f, 'att'); return; }
        }
      }
      self.aller(cible);
    });
    /* ⚠ UN SEUL ENDROIT QUI RAFRAICHIT LE FIL — delegue sur tout le corps.
       Sans lui, une etape ne verdissait qu au prochain deplacement : le fil
       affirmait « incomplet » alors que le dernier champ obligatoire venait
       d etre rempli sous les yeux. Le brancher champ par champ revient a en
       oublier un a chaque champ ajoute ; ici, ce qui arrive demain est couvert.
       Le fil ne reecrit que la barre d etapes, jamais le formulaire : le rendre
       a chaque frappe ne peut donc pas deplacer un curseur en cours de saisie. */
    var corps = document.getElementById('corps');
    if (corps && !corps._filBranche) {
      corps._filBranche = true;
      var rafraichir = function(){ self.fil(); };
      corps.addEventListener('input', rafraichir);
      corps.addEventListener('change', rafraichir);
    }
    this.aller(0);
  },
  /* ⚠ UNE ETAPE PEUT PORTER SA PROPRE REGLE D ACHEVEMENT — fait: function() —
     quand sa completude ne se lit pas dans des champs. Ajoute le 2026-08-07 pour
     la verification d un colis : elle vit dans un COMPTEUR, pas dans un
     formulaire, et « Suivant » laissait donc passer un colis a 0 sur 2. La regle
     sert aux DEUX endroits qui doivent dire la meme chose : le vert du fil, et
     le refus d avancer. refus (texte ou fonction) explique le blocage — un
     bouton qui refuse sans dire pourquoi se lit comme une panne. */
  freine: function(k){
    var e = this.etapes[k];
    if (e.fait && !e.fait()) {
      return (typeof e.refus === 'function' ? e.refus() : e.refus)
        || ('${T("Terminez l’étape «")} ' + e.t + ' ${T("» pour continuer.")}');
    }
    return '';
  },
  faite: function(k){
    var e = this.etapes[k];
    if (e.fait && !e.fait()) return false;
    return e.obl.every(function(c){ return String(val(c) || '').trim() !== ''; });
  },
  /* ⚠ VERT = VISITEE **ET** COMPLETE, et il faut les DEUX conditions.
     — Sans « complete » : on verdirait une etape dont il manque un champ.
     — Sans « visitee » : une etape sans champ obligatoire est complete d office
       (every sur une liste vide rend TRUE), donc verte avant d etre ouverte.
     Et le vert NE DEPEND PAS de l endroit ou l on se trouve : c est tout le
     point. Le code d origine exigeait k < i, si bien que revenir a l etape 1
     eteignait des etapes reellement validees — une validite ne se perd pas parce
     qu on a recule. La pastille ✓ et la couleur suivent desormais LE MEME
     critere ; elles obeissaient a deux regles differentes, et l ecran affirmait
     donc deux choses contraires en meme temps. */
  fil: function(){
    var self = this;
    document.getElementById('pas').innerHTML = this.etapes.map(function(e, k){
      var faite = !!self.vus[k] && self.faite(k);
      var cl = k === self.i ? ' class="on"' : (faite ? ' class="fait"' : '');
      return '<button type="button" data-etape="' + k + '"' + cl + ' title="' + esc(e.t) + '"><span class="n">'
        + (faite && k !== self.i ? '✓' : (k + 1)) + '</span> <span class="t">' + esc(e.t) + '</span></button>';
    }).join('');
    self.ajusterFil();
    if (!self._filResize) {
      self._filResize = true;
      var tm = null;
      window.addEventListener('resize', function(){ clearTimeout(tm); tm = setTimeout(function(){ self.ajusterFil(); }, 120); });
      try { document.fonts.ready.then(function(){ self.ajusterFil(); }); } catch (e) {}   // la vraie police est plus large que celle d attente
    }
  },
  /* (2026-10-25, sa capture « il faut faire attention à ce que ça ne tombe pas sur 2 lignes ») LA BARRE D ÉTAPES
     RESTE SUR UNE LIGNE. Huit étapes (la fiche produit) passaient à la ligne sur un écran moyen. On resserre d abord
     (marges et police), puis, s il le faut encore, les étapes autres que l étape EN COURS ne gardent que leur
     numéro (le nom reste au survol). Jamais de seconde ligne, jamais de glissière. */
  ajusterFil: function(){
    var p = document.getElementById('pas'); if (!p) return;
    p.classList.remove('serre', 'court');
    var deborde = function(){ return p.scrollWidth > p.clientWidth + 1; };
    if (deborde()) p.classList.add('serre');
    if (deborde()) p.classList.add('court');
  },
  aller: function(k){
    this.i = Math.max(0, Math.min(this.etapes.length - 1, k));
    /* On marque l etape A L ARRIVEE, pas au depart : « visitee » veut dire
       « on l a eue sous les yeux ». Marquer au depart n aurait jamais marque la
       derniere, et marquer toutes celles qu on survole en cliquant le fil aurait
       verdi un chemin qu on n a pas parcouru. */
    this.vus[this.i] = true;
    var self = this;
    Array.prototype.forEach.call(document.querySelectorAll('.etape'), function(el, n){
      el.classList.toggle('on', n === self.i);
    });
    this.fil();
    if (this.surEtape) this.surEtape(this.i);
    var p = document.querySelector('.etape.on input, .etape.on select, .etape.on textarea');
    if (p) p.focus();
  },
  manquant: function(k){
    var m = this.etapes[k].obl.filter(function(c){ return String(val(c) || '').trim() === ''; });
    return m.length ? m[0] : null;
  },
  pointer: function(id, texte){
    var e = document.getElementById(id);
    if (e) {
      e.classList.add('manque'); e.focus();
      /* Le rouge part dès qu on y touche (2026-10-25, audit) : sinon il restait après la saisie. */
      if (!e.__szManque) {
        e.__szManque = true;
        var ote = function(){ e.classList.remove('manque'); };
        e.addEventListener('input', ote); e.addEventListener('change', ote);
      }
    }
    dire(texte, 'err');
  },
  // Verifie TOUTES les etapes : on peut enregistrer depuis n importe laquelle.
  toutValide: function(){
    for (var k = 0; k < this.etapes.length; k++) {
      var m = this.manquant(k);
      if (m) { this.aller(k); this.pointer(m, '${T("Il manque un renseignement à l’étape «")} ' + this.etapes[k].t + ' ».'); return false; }
    }
    return true;
  }
};

/* ── LISTE PAGINEE ─────────────────────────────────────────────────────────
   ⚠ LE NOMBRE DE LIGNES SE MESURE, il ne se devine pas : une valeur fixe
   deborde sur un petit ecran et laisse du vide sur un grand. On calcule
   d apres la hauteur reellement disponible. */
function Pagi(zone, opts){
  this.zone = zone; this.tout = []; this.filtre = ''; this.page = 0;
  this.ligne = opts.ligne; this.parPage = opts.parPage || 0; this.surMaj = opts.surMaj || null;
}
Pagi.prototype.mesurer = function(){
  var l = this.zone.querySelector('.liste');
  if (!l) return 8;
  var h = l.clientHeight;
  /* (2026-10-25, audit) La hauteur d une VRAIE ligne, une fois qu une ligne a été dessinée :
     30 px devinés, c était trop peu pour une ligne avec champ et liste (~42 px) — les
     dernières lignes de chaque page débordaient, cachées par overflow:hidden. */
  return Math.max(3, Math.floor(h / (this._hl || 30)));
};
Pagi.prototype._hauteurLigne = function(l){
  var e = l && l.firstElementChild;
  if (!e || e.classList.contains('aide')) return 0;
  var hl = e.getBoundingClientRect().height;
  if (!(hl > 0)) return 0;
  var g = 0; try { g = parseFloat(getComputedStyle(l).rowGap) || 0; } catch (x) {}
  return hl + g;
};
Pagi.prototype.filtrees = function(){
  var q = this.filtre.trim().toLowerCase();
  if (!q) return this.tout;
  return this.tout.filter(function(x){ return String(x.nom || '').toLowerCase().indexOf(q) >= 0; });
};
Pagi.prototype.dessiner = function(){
  var f = this.filtrees();
  var pp = this.parPage || this.mesurer();
  var nb = Math.max(1, Math.ceil(f.length / pp));
  if (this.page >= nb) this.page = nb - 1;
  var deb = this.page * pp;
  var vues = f.slice(deb, deb + pp);
  var l = this.zone.querySelector('.liste');
  var self = this;
  l.innerHTML = vues.length ? vues.map(function(x){ return self.ligne(x); }).join('')
    : '<div class="aide" style="padding:.4rem .3rem">${T("Aucun résultat.")}</div>';
  /* La première vraie ligne mesurée : si elle change le compte par page, on redessine UNE fois. */
  if (!this.parPage && !this._re) {
    var hl = this._hauteurLigne(l);
    if (hl > 0 && Math.abs(hl - (this._hl || 30)) > 1) {
      this._hl = hl;
      if (this.mesurer() !== pp) { this._re = true; try { this.dessiner(); } finally { this._re = false; } return; }
    }
  }
  var p = this.zone.querySelector('.pagi');
  if (p) {
    /* ⚠ DES FLECHES, PAS « PRECEDENT / SUIVANT » (2026-10-01). Cette liste ne vit
       que dans les assistants, dont le pied porte deja Precedent / Suivant pour
       les ETAPES : deux paires des memes mots, l une qui change de page et
       l autre d etape, se confondaient. Le nom complet reste dans le titre. */
    /* Une seule page : pas de fleches grisees qui ne menent nulle part. */
    p.innerHTML = (nb > 1
      ? '<button type="button" class="pgf" data-pg="-1" title="${T("Page précédente")}" aria-label="${T("Page précédente")}"' + (this.page === 0 ? ' disabled' : '') + '>‹</button>'
      + '<button type="button" class="pgf" data-pg="1" title="${T("Page suivante")}" aria-label="${T("Page suivante")}"' + (this.page >= nb - 1 ? ' disabled' : '') + '>›</button>'
      : '')
      + '<span class="pos">' + (f.length ? (deb + 1) + '–' + Math.min(deb + pp, f.length) : 0)
      + ' ${T("sur")} ' + f.length + (nb > 1 ? '  ·  ${T("page")} ' + (this.page + 1) + ' / ' + nb : '') + '</span>';
  }
  if (this.surMaj) this.surMaj();
};
Pagi.prototype.brancher = function(){
  var self = this;
  var p = this.zone.querySelector('.pagi');
  if (p) p.addEventListener('click', function(ev){
    var b = ev.target.closest('[data-pg]'); if (!b || b.disabled) return;
    self.page += parseInt(b.getAttribute('data-pg'), 10); self.dessiner();
  });
  var r = this.zone.querySelector('.rech input');
  if (r) r.oninput = function(){ self.filtre = this.value; self.page = 0; self.dessiner(); };
  // Redessiner au redimensionnement : le nombre de lignes tenables change.
  window.addEventListener('resize', function(){ self.dessiner(); });
};

`;


/* ── LE MODE JOUR DES FENÊTRES NATIVES (1.58.1) ─────────────────────────────
   Les fenêtres sont dessinées NUIT d'abord ; quand l'administration est en
   mode jour (le thème du site), la coquille pose la classe `jour` sur <html>
   et cette feuille remappe le VOCABULAIRE COMMUN des fenêtres. UNE SEULE
   SOURCE pour toutes : une couleur oubliée se corrige ici, pas fenêtre par
   fenêtre. */
const CSS_JOUR = `
/* ══ LE TITRE DES FENETRES ══════════════════════════════════════════════════
   Sa demande du 2026-08-19, capture a l appui : << l affichage des titres dans
   l ensemble des fenetres natives, je veux que ce soit plus visible et
   moderne >>, puis << prend une belle police >>.

   AVANT : font:700 .98rem/1.2 Georgia,serif — un petit serif de 15,7 px, plus
   discret que le contenu qu il annonce.

   ⚠⚠ PAS DE POLICE TELECHARGEE, ET C EST UNE CONTRAINTE, PAS UN GOUT.
   L application tourne HORS LIGNE : une police servie par un tiers ne serait pas
   la au lancement suivant sans reseau, et le titre retomberait sur un repli
   qu on n aurait jamais regarde. On prend donc la police d AFFICHAGE de Windows
   11 — Segoe UI Variable Display —, dessinee exactement pour ca : des titres
   nets, un dessin moderne, presente sur le poste. La chaine de repli descend
   proprement jusqu a system-ui.

   ⚠ CETTE REGLE VIT ICI, UNE SEULE FOIS. Les 86 declarations locales
   << .tete h1 >> ont ete retirees : la meme decision ecrite 86 fois, c est 85
   endroits qu on oubliera. CSS_JOUR est appende APRES le CSS de chaque fenetre,
   donc il commande. */
/* ══ LA POLICE DES TITRES EST EMBARQUEE ═══════════════════════════════════════
   ⚠⚠ ENTRE CES DEUX MARQUEURS, C EST DE LA MACHINE. tools/police-en-base64.js
   reecrit ce bloc a partir de src/polices/*.woff2 : ne pas l editer a la main,
   le prochain passage de l outil ecraserait la retouche.

   ⚠⚠ POURQUOI DU BASE64 ET PAS UN CHEMIN. Les 91 fenetres sont chargees par
   win.loadURL("data:text/html;..."). Un document data: a une ORIGINE OPAQUE :
   il n y a pas d URL de base, donc url("polices/x.woff2") ne resout RIEN, et un
   file:// depuis un document data: est bloque par Chromium. Les fenetres sont
   en plus en sandbox: true. La police inlinee est la seule voie qui marche.

   ⚠ ET L APPLICATION TOURNE HORS LIGNE : pas de Google Fonts, jamais. Une police
   servie par un tiers ne serait pas la au lancement suivant sans reseau, et le
   titre retomberait sur un repli que personne n aurait regarde.
   ── DEBUT POLICE TITRES ── */
@font-face{font-family:"SzTitre";font-style:normal;font-weight:400;
  font-display:block;
  src:url(data:font/woff2;base64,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) format("woff2")}
/* ── FIN POLICE TITRES ── */

/* ══ LE TITRE DES FENETRES, QUATRIEME PASSE ═══════════════════════════
   Quatre demandes le meme jour, le 2026-08-19. Les garder toutes explique ou
   l on est arrive, et surtout POURQUOI ce n est aucune des trois polices qu il
   a nommees.
     1. << plus visible et moderne >> -> 3.53.0, Segoe UI Variable Display.
        Ecartee : trop neutre.
     2. << une police qui ressemble a Ironclad >> -> display geometrique ART DECO,
        capitales seulement. COMMERCIALE et absente du poste. League Spartan
        (ATF Spartan, 1939) avait ete posee en capitales espacees ; non livree,
        il a change d avis avant la publication.
     3. << prend cette police finalement verandah_reverie >> -> un script
        calligraphique. Sa version installee est la DEMO, et elle REMPLACE CHACUN
        DE SES CHIFFRES PAR UN ENCART PUBLICITAIRE : << Commande 1042 >> se
        composait en << Commande >> suivi de quatre reclames. Livre a la place :
        Pinyon Script (3.59.0), la plus lisible des anglaises libres.
     4. << change la police pour Sweet Cucumber Mocktail >> -> une manuscrite au
        feutre. Elle FONCTIONNE (chiffres, accents, aucun tatouage — verifie),
        mais Misti s Fonts la donne gratuite pour l usage PERSONNEL seulement :
        << If you make money from using this font, you must purchase a license. >>
        Sandriza est une entreprise, et embarquer une police dans un installateur
        distribue est un usage professionnel.

   PATRICK HAND tient donc la place : manuscrite au feutre sous licence libre
   (OFL), donc redistribuable, et la plus proche de Sweet Cucumber Mocktail des
   six candidates comparees sur de vrais titres — meme allure droite, memes
   proportions, meme nettete. C est une RESSEMBLANCE, pas une copie.
   S il achete la licence de Sweet Cucumber Mocktail, poser le fichier dans
   src/polices/ et relancer << node tools/police-en-base64.js >> suffit.

   ⚠⚠ LA REGLE QUI NE DOIT PAS SE DEFAIRE : text-transform:none et
   letter-spacing:0 sont ECRITS, pas omis. Ils ont ete poses pour Pinyon Script
   — une anglaise dont les liaisons vivent dans les minuscules et que le moindre
   espacement casse — et ils restent justes pour une manuscrite. Une geometrique
   en capitales espacees voudrait l inverse : c est un choix a REFAIRE si la
   police change de nature, pas un reglage a recopier.

   ⚠ 1.3rem, ET LA TAILLE A ETE MESUREE, PAS DEVINEE. Rendue a quatre valeurs
   avec les regles reelles de .tete, sur les deux fonds. Patrick Hand se lit
   des 1.18rem — c est un feutre, pas une anglaise — donc 1.3rem suffit, et le
   bandeau des 91 fenetres retrouve presque sa hauteur d origine : Pinyon Script
   exigeait 1.5rem pour la meme lisibilite.

   ⚠ LA CHAINE DE REPLI RESTE. Si le base64 est un jour tronque, le titre doit
   rester LISIBLE au lieu de disparaitre — et verifier-fenetres.js refuse de
   publier dans ce cas. font-display:block evite le clignotement : la police
   est locale, prete tout de suite.

   ⚠ CETTE REGLE VIT ICI, UNE SEULE FOIS. Les 86 declarations locales << .tete h1 >>
   ont ete retirees en 3.53.0 : la meme decision ecrite 86 fois, c est 85 endroits
   qu on oubliera. CSS_JOUR est appende APRES le CSS de chaque fenetre, donc il
   commande. */
/* ⚠⚠ CINQUIEME PASSE, 2026-09-14 — SA DEMANDE, CAPTURE A L APPUI : << tu vas
   changer la police ici, mais une police plus droite et epaisse >>.
   << SzTitre >> a un dessin arrondi, presque manuscrit, et ne porte qu une
   graisse (400). Sur un titre d ecran d administration, il se lit comme une
   note prise a la main au-dessus d un tableau de chiffres.
   ➡ On passe a la fonte de l INTERFACE du systeme, en 700 : droite, epaisse, et
   dessinee pour etre lue petite a l ecran — ce qu une fonte de titre arrondie
   n est pas.
   ⚠ ON NE DEMANDE PAS UNE GRAISSE QUE LA FONTE N A PAS. Mettre 700 sur SzTitre
   aurait donne un GRAS SYNTHETIQUE — les traits epaissis par le moteur, pas par
   le dessinateur : c est plus epais et c est plus laid. Changer de fonte est la
   seule facon d avoir une vraie graisse.
   ⚠ LE @font-face RESTE EN PLACE, et verifier-fenetres continue de le garder :
   la fonte est achetee et embarquee, la retirer serait une autre decision que
   celle qu il a prise. Elle n est simplement plus employee par le titre. */
.tete h1{margin:0;
  font-family:"Segoe UI Variable Display","Segoe UI",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif;
  font-size:1.3rem;font-weight:700;line-height:1.3;
  letter-spacing:.005em;text-transform:none;
  color:var(--tx-blanc)}
/* Les jetons de texte, version JOUR. Voir la fiche dans CSS_SOCLE. html.jour
   (element + classe) l emporte sur :root, et CSS_JOUR est appende APRES le CSS
   de chaque fenetre - donc ceci commande partout, sans une seule reprise locale. */
${JETONS_NUIT}
html.jour{--f-entete:#e9e5da;--v15:rgba(15,23,42,0.195);--v18:rgba(15,23,42,0.234);--v20:rgba(15,23,42,0.26);--v25:rgba(15,23,42,0.325);--v28:rgba(15,23,42,0.364);--tx-sur-accent:#ffffff;--tx:#1d2433;--tx-blanc:#1d2433;--tx2:#5a6574;--tx-bleute:#5f666c;--tx-gris2:#5f646a;--tx3:#576678;--tx-gris:#586578;--tx-ok:#297a46;--tx-ok2:#346e4c;--tx-err:#ab4e4e;--tx-err2:#895959;--tx-att:#6f5709;--tx-jaune:#80680b;--tx-or:#7d694e;--tx-or2:#72664c;--tx-creme:#6f6a5f;--tx-creme2:#6d6963;--tx-bleu:#516c8b;--tx-f6a5a5:#8c5e5e;--tx-c3cede:#656b73;--tx-94a3b8:#626c79;--tx-f6a6a6:#8c5f5f;--tx-fcd9a6:#796850;--tx-e6cfa8:#756a56;--tx-f0e4d2:#716b63;--tx-f1ece4:#6c6a67;--tx-e6ded2:#6e6b65;--tx-f0e2c8:#716a5e;--tx-f0a0a0:#8e5e5e;--tx-fda4af:#905d64;--tx-f1f5f9:#6a6c6e;--tx-cdd7e5:#676c73;--tx-cfd8e4:#686c72;--tx-c0cad8:#666b72;--tx-e8dcc4:#6f6a5e;--tx-e7cfa8:#766a56;--tx-c3cfdd:#656c73;--f-page:#f4f2ec;--f-carte:#ffffff;--f-pied:#efece4;--f-champ:#ffffff;--f-carte2:#faf8f3;--f-pill:#eeebe3;--f-0f1826:#ffffff;--f-0f172a:#ffffff;--f-131c2b:#faf8f3;--f-16202c:#ffffff;--f-bande:#efece4;--v02:rgba(15,23,42,0.026);--v025:rgba(15,23,42,0.033);--v03:rgba(15,23,42,0.039);--v035:rgba(15,23,42,0.046);--v04:rgba(15,23,42,0.052);--v045:rgba(15,23,42,0.059);--v05:rgba(15,23,42,0.065);--v055:rgba(15,23,42,0.072);--v06:rgba(15,23,42,0.078);--v07:rgba(15,23,42,0.091);--v08:rgba(15,23,42,0.104);--v09:rgba(15,23,42,0.117);--v10:rgba(15,23,42,0.13);--v12:rgba(15,23,42,0.156);--v13:rgba(15,23,42,0.169);--v14:rgba(15,23,42,0.182);--v16:rgba(15,23,42,0.208);--v22:rgba(15,23,42,0.286);--v30:rgba(15,23,42,0.39);--v35:rgba(15,23,42,0.455);--v40:rgba(15,23,42,0.52);--v50:rgba(15,23,42,0.65);--v90:rgba(15,23,42,0.95)}
html.jour .tete h1{color:#141c28}

/* ⚠⚠ TOUT PICTOGRAMME EST MONOCHROME, SANS EXCEPTION — ET LA REGLE EST ICI, UNE
   SEULE FOIS. Sa regle, posee le 2026-08-19 devant une capture : << les emojis
   sont pas encore en noir et blanc, sa devrais toujours etre comme sa >>.

   ⚠ POURQUOI DANS LE SOCLE ET PAS DANS CHAQUE FENETRE. Premiere ecriture : je
   l avais posee dans les 88 feuilles de style, une copie chacune. C est
   exactement le defaut que ce depot traque — la meme decision ecrite quatre-vingt
   -huit fois, dont quatre-vingt-sept qu on oubliera de corriger le jour ou le
   gris ne convient plus. Les 91 fenetres importent CSS_JOUR ou CSS_SOCLE, et
   CSS_JOUR entre dans les deux : une ligne ici les couvre toutes.

   ⚠ MODE D EMPLOI, ET IL N Y EN A QU UN : tout ce qui affiche un emoji le met
   dans <span class="ic">. Rien a declarer, rien a importer.

   ⚠ CE QUE CETTE REGLE NE PEUT PAS FAIRE : un emoji pose par textContent n a pas
   d element a lui, donc pas de filtre possible. Passer ces endroits en innerHTML
   serait une INJECTION la ou un nom d usager est interpole — voir la liste qui
   reste dans le carnet.

   ⚠⚠ ET AUCUN ACCENT GRAVE DANS CE COMMENTAIRE : il vit dans un litteral de
   gabarit, et un seul refermerait CSS_JOUR — donc les 91 fenetres d un coup.
   Mordu trois fois le 2026-08-19, dont ici. */
/* == LE PICTOGRAMME EST MONOCHROME, ET IL DOIT SE VOIR DANS LES DEUX MODES ===
   La regle du gris date du 2026-08-19 : << les emojis sont pas encore en noir et
   blanc, sa devrais toujours etre comme sa >>. Elle vit ici, une seule fois, pour
   les 91 fenetres.
   ⚠⚠ MAIS brightness(1.6) ECLAIRCIT, et c est juste sur fond SOMBRE seulement.
   En mode jour, un pictogramme grise puis eclairci devient BLANC SUR BLANC : sa
   capture du 2026-09-04 montre un cadenas et une carte bancaire tout simplement
   ABSENTS. 286 pictogrammes etaient dans ce cas.
   Le multiplicateur doit donc s inverser avec le mode, comme le reste : on
   eclaircit sur du sombre, on ASSOMBRIT sur du clair. Un multiplicateur (et non
   brightness(0), qui ecraserait tout en silhouette noire) garde le relief interne
   du glyphe.
   ⚠ LE FILTRE RESTE DANS LA REGLE .ic, pas dans 88 feuilles : c est tout l interet
   cette regle, et la premiere version de 2026-08-19 s etait justement fait
   prendre a la recopier partout. */
/* == LA BANDE D EN-TETE DES TABLEAUX, EN MODE SOMBRE AUSSI ==================
   Signale le 2026-09-04, deux captures cote a cote : la ligne NUMERO / CLIENT /
   TOTAL / STATUT porte une bande beige en mode JOUR et RIEN en mode sombre.
   ⚠ CE N ETAIT PAS UNE REGRESSION, et il faut le savoir : la nuit n a JAMAIS eu
   cette bande. Les 43 fenetres qui declarent thead th n y posent qu une bordure
   basse et une couleur de texte ; seule la reprise html.jour ajoutait un fond.
   C est en rendant le mode jour correct que l ecart est devenu visible - et il a
   fallu trois versions de reparation avant de comprendre que je cherchais une
   regression la ou il y avait un MANQUE.
   ⚠ LA REGLE VIT DANS LE SOCLE, PAS DANS LES 43 FENETRES. Le socle est ecrit
   AVANT la feuille de chaque fenetre, mais aucune d elles ne pose de fond sur
   thead th : la declaration survit donc partout, et une seule ligne couvre tout.
   La reprise de jour, ecrite APRES, garde son beige.
   Aucun accent grave ici : le tout part dans un litteral de gabarit.
   ⚠ ET LE POIDS EST MESURE, pas choisi a l oeil. En jour, la bande #e9e5da sur
   la carte blanche donne un rapport de clarte de 1.26. Reprendre --f-bande
   (#1b2635) n aurait donne que 1.07 sur la carte #16202f : deux fois plus faible,
   donc une bande qu on ne verrait pas davantage. --f-entete vaut #26334a, soit
   1.29 - le meme poids visuel qu en jour.
   ⚠ ET C EST UN JETON A PART, pas --f-bande : celui-la sert deja a trois autres
   endroits dont la nuit ne doit pas bouger. */
thead th{background:var(--f-entete)}
.ic{display:inline-block;filter:grayscale(1) brightness(1.6);opacity:.9;font-style:normal}

/* ⚠⚠ ET LA LIMITE DE LA REGLE AU-DESSUS, TROUVEE LE 2026-08-20 : GRISER UN
   EMOJI NE LE REND PAS LISIBLE, CA PEUT L EFFACER. Sa capture montrait l en-tete
   du Tableau de bord : un rectangle clair, presque vide, ou l on ne distinguait
   plus rien. Le fautif etait le graphique a barres, dont le dessin est un fond
   BLANC avec trois barres de couleur ; passe en niveaux de gris puis eclairci de
   moitie, il ne reste que le fond. Le filtre n a rien casse — il a fait
   exactement ce qu on lui demandait, sur un dessin qui ne pouvait pas y survivre.
   D ou la regle du carnet, qui disait deja la bonne chose : ON RETIRE le
   pictogramme, ON NE LE GRISE PAS.

   Une icone d ici est un TRACE : pas de fond, une seule couleur, qui suit celle
   du texte (<< currentColor >>). Elle est donc lisible de nuit comme de jour sans
   qu on ait rien a declarer, et elle ne peut pas s effacer sous un filtre.

   ⚠ LE MEME DESSIN QUE LE SITE, et ce n est pas de la coquetterie : la barre
   laterale de l administration web porte sa propre table (la table << IC >> d admin.js).
   Deux dessins pour la meme chose, c est ce qui fait qu on ne reconnait plus un
   ecran d une fenetre a l autre — le meme travers que les deux menus qui avaient
   deja derive et qui ont fait naitre ce socle.

   ⚠ IL RESTE 86 EN-TETES A PASSER. Ils portent tous un emoji dans
   <span class="ic">, et le probleme ne se voit que sur ceux dont le dessin est
   clair (le graphique a barres, la page blanche, l enveloppe). Le reste tient
   encore, donc on n a pas a tout faire d un coup — mais on a a le faire par ICI,
   une entree a la fois, pas par une seconde table dans chaque fenetre. */
.ico{display:inline-flex;align-items:center;justify-content:center;color:var(--tx-gris2)}
.ico svg{width:17px;height:17px;display:block}
.tete .ico{opacity:.95}
/* Le pictogramme en mode JOUR : on assombrit au lieu d eclaircir. Sans cette
   ligne il est blanc sur blanc - c est le defaut qu il a signale. */
html.jour .ic{filter:grayscale(1) brightness(.34);opacity:.92}
html.jour .ico{color:#414e66}

/* ══ LE FILTRE EFFACE LE PICTOGRAMME POSE SUR UNE SURFACE D ACCENT ═════════
   ⚠⚠ Trouve le 2026-09-05, quand le banc a enfin su composer les filtres (il
   jugeait jusque-la la couleur ECRITE, pas la couleur PEINTE). Sur un bouton
   dore, violet ou rouge, le glyphe herite du blanc du bouton ; grayscale le
   laisse blanc, puis brightness(.42) le ramene a un gris moyen — et un gris
   moyen sur de l or, c est 1.44. Le pictogramme d un bouton PRINCIPAL etait
   donc la ou il se voyait le moins.
   ⚠ La regle du dessus existe pour les pictogrammes poses sur une SURFACE
   NEUTRE, ou griser les rapproche du texte. Sur une surface d accent, la
   couleur est deja choisie pour contraster : il n y a rien a corriger, et tout
   a perdre. On rend donc ces pictogrammes tels quels.
   ⚠ .pt ET .pt.ic : un FILTRE SE PROPAGE AU SOUS-ARBRE. Quand la pastille porte
   elle-meme la classe (span class= pt ic ), c est ELLE qui recoit le filtre, et
   un filter:none pose sur le glyphe a l interieur n annule pas celui du parent.
   Il faut nommer le porteur, pas seulement le porte.
   ⚠ La specificite compte : html.jour .ic vaut (0,2,1), donc une regle en
   .prim .ic (0,2,0) NE GAGNERAIT PAS. Les deux modes sont ecrits. */
.prim .ic,.paie .ic,.ong.on .oi,.badge2 .ic,.pt .ic,.pt.ic,button.ic.prim,button.ic.plus,
html.jour .prim .ic,html.jour .paie .ic,html.jour .ong.on .oi,
html.jour .badge2 .ic,html.jour .pt .ic,html.jour .pt.ic,
html.jour button.ic.prim,html.jour button.ic.plus,
/* (2026-10-25, audit) le bouton d action des confirmations, désormais caramel le jour : son icône assombrie par le
   filtre tombait à 1,26:1 (🖨 de « Imprimer », fenêtre Commande). */
.szc-oui .ic,html.jour .szc-oui .ic{
  filter:none;opacity:1}
/* LA PAGINATION (2026-12-28, deux captures : « tout est collé ») — ici, dans le bloc que TOUTES les fenêtres portent. */
.pagi .pos.avec-nav{display:inline-flex;align-items:center;gap:1.25rem;white-space:nowrap}
.pagi .pos.avec-nav>span:first-child{font-variant-numeric:tabular-nums}
.sz-nav{display:inline-flex;align-items:center;gap:.45rem}
.pagi .sz-nav button{min-width:2rem;height:2rem;padding:0 .5rem;margin:0;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;border-color:transparent;background:transparent;font-size:.8rem;font-weight:500;line-height:1;color:var(--tx2);font-variant-numeric:tabular-nums}
.pagi .sz-nav button:hover:not(:disabled){background:var(--v08);color:var(--tx)}
.pagi .sz-nav button.ici{background:rgba(var(--or-rgb),.18);border-color:rgba(var(--or-rgb),.6);color:var(--tx);font-weight:700}
.pagi .sz-nav button:first-child,.pagi .sz-nav button:last-child{border-color:var(--v16);font-size:1.05rem}
.sz-nav .tr{min-width:1rem;text-align:center}
/* ══ L ICONE DES BOUTONS (2026-12-28, sa demande : « une petite disquette à gauche » d Enregistrer, un oeil pour Aperçu, partout) ══
   Une seule règle pour toutes les fenêtres : JS_ICONES pose data-szi selon le premier mot du bouton ; le dessin est ici, à la couleur du texte. */
[data-szi]::before{content:"";display:inline-block;flex:0 0 auto;width:1.05em;height:1.05em;margin-right:.42em;vertical-align:-.17em;background:currentColor;}
[data-szi]>.ic:first-child{display:none}
/* L'icône et son mot sur UNE ligne, partout ; s'ils ne tiennent pas, szIcones retire l'icône. */
button[data-szi]{white-space:nowrap}
[data-szi="save"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M3 2.5h8L13.5 5v8.5h-11V3zM5 2.5V6h5V2.5M5 13.5V9.5h6v4%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M3 2.5h8L13.5 5v8.5h-11V3zM5 2.5V6h5V2.5M5 13.5V9.5h6v4%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="eye"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="trash"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M2.5 4.5h11M6 4.5V2.5h4v2M4 4.5l.7 9h6.6l.7-9M6.7 7v4M9.3 7v4%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M2.5 4.5h11M6 4.5V2.5h4v2M4 4.5l.7 9h6.6l.7-9M6.7 7v4M9.3 7v4%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="plus"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M8 3v10M3 8h10%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M8 3v10M3 8h10%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="pen"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M3 13l.6-2.8L10.8 3 13 5.2 5.8 12.4zM9.4 4.4l2.2 2.2%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M3 13l.6-2.8L10.8 3 13 5.2 5.8 12.4zM9.4 4.4l2.2 2.2%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="print"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M4.5 6V2.5h7V6M4.5 11.5h-2V6h11v5.5h-2M4.5 9.5h7v4h-7z%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M4.5 6V2.5h7V6M4.5 11.5h-2V6h11v5.5h-2M4.5 9.5h7v4h-7z%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="down"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M8 2.5v7.5M4.8 7L8 10.2 11.2 7M2.5 13.5h11%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M8 2.5v7.5M4.8 7L8 10.2 11.2 7M2.5 13.5h11%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="up"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M8 10.5V3M4.8 5.8L8 2.6l3.2 3.2M2.5 13.5h11%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M8 10.5V3M4.8 5.8L8 2.6l3.2 3.2M2.5 13.5h11%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="send"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M14 2L1.8 6.8l5 2.2 2.2 5zM14 2L6.8 9%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M14 2L1.8 6.8l5 2.2 2.2 5zM14 2L6.8 9%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="copy"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M5.5 5.5h8v8h-8zM10.5 5.5v-3h-8v8h3%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="find"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM10.3 10.3L14 14%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM10.3 10.3L14 14%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="redo"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M13.5 8a5.5 5.5 0 1 1-1.7-4M13.5 2v3h-3%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M13.5 8a5.5 5.5 0 1 1-1.7-4M13.5 2v3h-3%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="undo"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M2.5 8a5.5 5.5 0 1 0 1.7-4M2.5 2v3h3%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M2.5 8a5.5 5.5 0 1 0 1.7-4M2.5 2v3h3%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="x"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M4 4l8 8M12 4l-8 8%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M4 4l8 8M12 4l-8 8%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="ok"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M2.8 8.6l3.4 3.4 7-7.6%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M2.8 8.6l3.4 3.4 7-7.6%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="play"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M5 3l8 5-8 5z%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M5 3l8 5-8 5z%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="stop"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M4 4h8v8H4z%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M4 4h8v8H4z%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="pause"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M5.5 3.5v9M10.5 3.5v9%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M5.5 3.5v9M10.5 3.5v9%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="open"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M9.5 2.5h4v4M13.5 2.5L7.5 8.5M6.5 3.5h-4v10h10v-4%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M9.5 2.5h4v4M13.5 2.5L7.5 8.5M6.5 3.5h-4v10h10v-4%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="clock"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zM8 4.8V8l2.3 1.5%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2zM8 4.8V8l2.3 1.5%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="gear"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M2.5 5h6M11.5 5h2M2.5 11h2M7.5 11h6M10 3.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM6 9.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M2.5 5h6M11.5 5h2M2.5 11h2M7.5 11h6M10 3.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM6 9.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="star"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M8 2l1.5 4.5L14 8l-4.5 1.5L8 14 6.5 9.5 2 8l4.5-1.5z%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M8 2l1.5 4.5L14 8l-4.5 1.5L8 14 6.5 9.5 2 8l4.5-1.5z%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="cal"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 2v3M10.5 2v3%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M2.5 3.5h11v10h-11zM2.5 6.5h11M5.5 2v3M10.5 2v3%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="lock"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M4 7.5h8v6H4zM5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M4 7.5h8v6H4zM5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5%22/%3E%3C/svg%3E') center/contain no-repeat}
[data-szi="list"]::before{-webkit-mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M3 4h10M3 8h10M3 12h10%22/%3E%3C/svg%3E') center/contain no-repeat;mask:url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 16 16%22 fill=%22none%22 stroke=%22black%22 stroke-width=%221.5%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M3 4h10M3 8h10M3 12h10%22/%3E%3C/svg%3E') center/contain no-repeat}

/* ══ LA BOITE DU BROUILLON ══════════════════════════════════
   ⚠ SES PROPRES CLASSES, ET C EST VOULU. La boite de reprise de l assistant
   Produit emprunte les classes .voile/.boite/.pied2 de SA feuille — elles
   n existent pas dans les 87 autres fenetres. Une aide partagee qui s appuierait
   dessus se dessinerait donc n importe comment ailleurs, ou pas du tout. Les
   classes .szbr-* vivent ici, avec le reste du socle : une fenetre qui branche
   un brouillon demain n a rien a declarer.
   ⚠ UNE BOITE, PAS UN BANDEAU (meme raison que dans l assistant Produit) : une
   etape doit tenir dans la fenetre, et un bandeau permanent volerait la place
   d une carte. La question se pose une fois, a l ouverture, et disparait. */
.szbr-voile{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;
  justify-content:center;padding:1.2rem;background:rgba(6,10,18,.62)}
.szbr-boite{max-width:33rem;width:100%;background:var(--f-carte2);color:var(--tx);
  border:1px solid var(--v12);border-radius:10px;padding:1rem 1.1rem;
  box-shadow:0 18px 44px rgba(0,0,0,.45)}
.szbr-boite h3{margin:0 0 .5rem;display:flex;align-items:center;gap:.45rem;
  font:700 1rem/1.25 Georgia,serif;color:var(--tx-creme)}
.szbr-boite p{margin:.35rem 0;font-size:.86rem;line-height:1.5}
.szbr-note{font-size:.78rem;color:var(--tx2)}
.szbr-pied{display:flex;gap:.5rem;justify-content:flex-end;margin-top:.9rem}
.szbr-pied button{font:inherit;font-size:.84rem;padding:.4rem .8rem;border-radius:6px;
  cursor:pointer;border:1px solid var(--v16);background:var(--v05);
  color:var(--tx);white-space:nowrap}
/* ⚠ white-space:nowrap ET une boite plus large : a trois boutons, << Conserver le
   brouillon >> se coupait en deux lignes et la question avait l air bricolee. Un
   libelle qui se casse en deux se lit deux fois moins vite, et c est une question
   qu on lit dans l urgence. */
.szbr-pied button.prim{background:#C49A6C;border-color:#C49A6C;color:#1b1206;font-weight:700}
html.jour .szbr-voile{background:rgba(29,36,51,.35)}
html.jour .szbr-boite{background:#ffffff;color:#1d2433;border-color:rgba(15,23,42,.14)}
html.jour .szbr-boite h3{color:#141c28}
html.jour .szbr-note{color:#414e66}
html.jour .szbr-pied button{background:rgba(15,23,42,.05);border-color:rgba(15,23,42,.18);color:#1d2433}
html.jour .szbr-pied button.prim{background:#C49A6C;border-color:#C49A6C;color:#1b1206}

/* ⚠⚠ LA LISTE DEROULEE D UN <select> EST DESSINEE PAR LE SYSTEME, PAS PAR NOUS.
   Elle ne prend NI le fond ni la couleur de la fenetre : les fenetres ecrivent
   << select{color:var(--tx);background:var(--v05)} >>, et un fond
   TRANSPARENT pose sur du blanc redonne du blanc. On obtenait donc, en mode
   nuit, une liste blanche a texte gris tres pale — illisible (releve le
   2026-08-09 sur le filtre de statut des Factures).
   Remede : les <option> portent un fond OPAQUE et leur propre couleur. Ces deux
   regles-ci ne sont PAS sous html.jour — elles valent en mode nuit, qui est le
   defaut ; la bascule jour les reprend plus bas. Comme cette feuille est ajoutee
   a TOUTES les fenetres, une liste deroulante ecrite demain est couverte
   d office. */
select{color-scheme:dark}
select option,select optgroup{background:var(--f-carte);color:var(--tx)}
html.jour select{color-scheme:light}
html.jour select option,html.jour select optgroup{background:#ffffff;color:#1d2433}

html.jour body{background:#f4f2ec;color:#1d2433}
/* Le fil des etapes est un bandeau navy en nuit (#111a28) : en jour il doit
   suivre le bandeau de pied, sinon la fiche s'ouvre sur une barre sombre. */
html.jour .pas{background:var(--f-pill)}
html.jour .tete{background:linear-gradient(180deg,#ffffff,#f4f2ec);border-bottom-color:rgba(15,23,42,.12)}
html.jour .tete .sous{color:#414e66}
html.jour .tuile .lbl{filter:grayscale(1)}
html.jour .corps::-webkit-scrollbar-thumb{background:rgba(15,23,42,.22)}
html.jour .barreoutils .droite{color:#414e66}
html.jour input,html.jour select,html.jour button,html.jour textarea{
  color:#1d2433;background:#ffffff;border-color:rgba(15,23,42,.18)}
html.jour button:hover:not(:disabled){background:#efece4}
html.jour button.actif{border-color:var(--or-jour);background:rgba(var(--or-jour-rgb),.12)}
html.jour button.prim{background:#C49A6C;border-color:#C49A6C;color:#241703}
html.jour button.prim:hover:not(:disabled){background:#d4ad80}
html.jour button.danger{border-color:rgba(185,28,28,.45);color:#b91c1c}
html.jour button .n{background:rgba(15,23,42,.08);color:#1d2433}
html.jour button .n.hi{background:rgba(180,120,10,.18);color:#6e4808}
html.jour .carte,html.jour .ligne,html.jour .tuile,html.jour .panneau{
  background:#ffffff;border-color:rgba(15,23,42,.12)}
html.jour .tuile:hover,html.jour .ligne:hover{border-color:var(--or-jour)}
html.jour .carte h2{color:#414e66}
html.jour thead th{color:#414e66;border-bottom-color:rgba(15,23,42,.14)}
html.jour tbody td{border-top-color:rgba(15,23,42,.08)}
html.jour tbody tr:hover td{background:rgba(15,23,42,.045)}
html.jour tfoot td{border-top-color:rgba(15,23,42,.25)}
html.jour .dt,html.jour .sub,html.jour .pagi,html.jour .vide,html.jour .msg{color:#414e66}
html.jour .msg.err{color:#b91c1c}
/* ⚠ #127136 ET NON #15803d : le vert de confirmation du bandeau tombait a
   4,25:1 sur le fond de jour — sous le seuil, sur la ligne qui dit que le
   geste a REUSSI. Il tenait parce que le plafond declare valait 2 ; la
   fenetre de l editeur en a ajoute deux, et le cliquet a refuse la
   construction. La bonne reparation n etait pas de relever le plafond : la
   teinte etait sous-lisible AUX QUATRE endroits, pas seulement aux deux
   nouveaux. #127136 est deja la teinte de << pill.bon >> en mode jour (5,2:1) —
   on ne cree pas une nuance de plus pour la meme intention. */
html.jour .msg.bon{color:#127136}
html.jour .num{color:#1d2433}
html.jour .sku,html.jour .etoile{color:var(--or-jour)}
html.jour .prixbarre{color:#414e66}
/* ⚠⚠ LES COULEURS DE PASTILLE EXISTENT AUSSI POUR LA NUIT, ICI ET PLUS EN
   STYLE EN LIGNE. Plusieurs fenetres ecrivaient
   un span class=pill avec un style= qui porte sa couleur :
   un style EN LIGNE bat toute regle CSS, y compris les reprises de mode jour
   juste en dessous. Ces pastilles-la ne pouvaient donc PAS suivre le theme —
   et aucun banc qui lit le CSS ne pouvait les voir, puisqu'elles vivent dans
   une chaine JavaScript. C'est ainsi que « ✗ Echec » sortait a 1.43 en mode
   jour. On donne la couleur a la CLASSE, des deux cotes, et les fenetres
   n ecrivent plus que class=pill err. */
.pill.bon{background:rgba(22,163,74,.2);color:var(--tx-ok2)}
.pill.att{background:rgba(245,158,11,.16);color:var(--tx-att)}
.pill.err{background:rgba(220,38,38,.18);color:var(--tx-err2)}
.pill.info{background:rgba(59,130,246,.16);color:var(--tx-bleu)}
html.jour .pill.bon{background:rgba(21,128,61,.12);color:#127136}
html.jour .pill.att{background:rgba(180,120,10,.14);color:#885a0b}
html.jour .pill.err{background:rgba(185,28,28,.1);color:#b91c1c}
html.jour .pill.info{background:rgba(30,64,175,.1);color:#1e40af}
html.jour .pill.neutre{background:rgba(91,103,121,.12);color:#414e66}
html.jour .pied{background:#efece4;border-top-color:rgba(15,23,42,.12)}
html.jour .voile{background:rgba(29,36,51,.35)}
html.jour .boite{background:#ffffff;border-color:rgba(15,23,42,.16);color:#1d2433}
html.jour .boite .grille{border-color:rgba(15,23,42,.1)}
html.jour .boite .grille .l{color:#414e66}
html.jour .boite .texte{background:rgba(15,23,42,.03);border-color:rgba(15,23,42,.1)}
html.jour .boite .reponse{background:rgba(var(--or-jour-rgb),.08);border-left-color:var(--or-jour)}
html.jour .boite .rang{border-top-color:rgba(15,23,42,.08)}
html.jour .stats .s{background:rgba(15,23,42,.05)}
html.jour .stats .s .n{color:var(--or-jour)}
html.jour .stats .s .l{color:#414e66}
html.jour .avis{background:rgba(180,120,10,.1);border-color:rgba(180,120,10,.4);color:#7a5410}
html.jour .fileligne{border-top-color:rgba(15,23,42,.08)}
html.jour .tuile .lbl,html.jour .tuile .sub{color:#414e66}
html.jour .tuile .val{color:#1d2433}
html.jour .tuile .val.att{color:#92610c}
html.jour .tuile .val.err{color:#b91c1c}
/* Vocabulaire de la fenetre Commandes/Expeditions (en-tete collant, etats
   bordes, jetons de filtre, priorites) — trop pale en jour (2026-08-09). */
html.jour thead th{background:#e9e5da}
html.jour .liste::-webkit-scrollbar-thumb{background:rgba(15,23,42,.22)}
html.jour tbody .num{color:#7a5a2e}
html.jour tbody .det,html.jour .det{color:#414e66}
html.jour .filtres .lbl{color:#414e66}
html.jour .jetons button.on{background:rgba(var(--or-jour-rgb),.14);border-color:var(--or-jour);color:#5c4620}
html.jour button.prio{color:#414e66;border-color:rgba(180,120,10,.5)}
html.jour button.prio.on{background:rgba(180,120,10,.16);border-color:#b47a0a;color:#7a5410;
  box-shadow:0 0 0 1px rgba(180,120,10,.3) inset}
html.jour button.traite{background:#fef3c7;color:#92400e;border-color:#d97706}
html.jour .et{color:#414e66;border-color:rgba(15,23,42,.28)}
html.jour .et.vert{border-color:rgba(21,128,61,.55);color:#15803d}
html.jour .et.bleu{border-color:rgba(30,64,175,.5);color:#1e40af}
html.jour .et.jaune{border-color:rgba(180,120,10,.55);color:#92610c}
html.jour .et.rouge{border-color:rgba(185,28,28,.5);color:#b91c1c}
html.jour .badge2{background:rgba(15,23,42,.1);color:#1d2433}
html.jour .bloc h3{color:#414e66}
html.jour .bloc .mut{color:#414e66}
html.jour tbody tr.attente{background:rgba(124,92,255,.08)}
html.jour input,html.jour select{background:#ffffff}
/* == LE PIED VIDE NE PREND PLUS DE PLACE, DANS TOUTES LES FENETRES ==========
   Sa capture du 2026-09-25, sur un registre a pied de liste : << tu as regle
   l espace dans les tableaux uniquement pour le tableau de bord, mais tu dois
   le regler pour toute l application et chacun de ses modules >>. La regle de
   la 6.13.0 etait restee LOCALE a tableau.js ; 64 fenetres gardaient une barre
   de messages vide de 17 a 19 px entre leur contenu et la barre d etat.
   ⚠⚠ LA REGLE NE REGARDE PAS LE MESSAGE, ELLE REGARDE TOUT LE PIED. Une copie
   de celle du tableau de bord (.pied:has(.msg:empty)) aurait fait disparaitre
   les VRAIS BOUTONS d une vingtaine de pieds (Enregistrer, Imprimer, Rester
   connecte...) des que le message est vide. Ici, le pied ne s efface que si
   CHACUN de ses enfants est vide ; un bouton, un compteur ou un texte le
   garde tel quel. Les champs et images sont vides au sens CSS : ils sont
   exclus nommement.
   ⚠ display:none ET PAS padding:0 COMME AU TABLEAU DE BORD : le .msg du socle
   porte min-height:1.15em, et un pied sans rembourrage garderait ses 15 px.
   ⚠ DU CSS, ET AUCUN JAVASCRIPT : szDire n est appele que quand un message
   change, jamais au chargement. Le CSS suit l etat reel, et le pied reparait
   de lui-meme des qu un message s y ecrit.
   ⚠ Limite connue : un texte pose DIRECTEMENT dans le pied, hors de tout
   element, ne se voit pas d un selecteur. Aucun pied n en porte (mesure au
   rendu sur les 104 fenetres le 2026-09-25). */
.pied:not(:has(> :not(:empty))):not(:has(input,select,textarea,img,svg,canvas,progress,meter,iframe)){
  display:none}
/* == UN MESSAGE QUI PASSE NE POUSSE PLUS RIEN (2026-12-28) ==================
   Ses captures : << des que l on clique sur une fiche, le tableau se deforme, on perd un article ; quelques secondes plus
   tard ca revient >>, puis << corrige ce genre de bug partout >>. Un pied SANS bouton etait replie, puis reparaissait
   cinq secondes a chaque message : la liste perdait une ligne, puis la reprenait. Il se pose maintenant PAR-DESSUS, au bas de
   la fenetre, sans toucher a la mise en page. (2026-12-29, sa capture : pas de bulle) En BANDEAU PLAT, bord a bord, sans ombre. Un pied qui porte des boutons a deja sa place : il ne
   change pas. Seuls les messages de szDire flottent (data-passe) : un texte permanent reste dans son pied. */
.pied:has(> .msg[data-passe]:not(:empty)):not(:has(> :not(:empty):not(.msg))):not(:has(input,select,textarea,img,svg,canvas,progress,meter,iframe)){
  position:fixed!important;left:0!important;right:0!important;bottom:0!important;top:auto!important;z-index:2147482000;
  width:auto!important;max-width:none!important;min-height:0!important;margin:0!important;padding:.4rem 1rem!important;box-sizing:border-box;
  border:0!important;border-top:1px solid #404753!important;border-radius:0!important;background:#1c2432!important;box-shadow:none!important;pointer-events:none}
html.jour .pied:has(> .msg[data-passe]:not(:empty)):not(:has(> :not(:empty):not(.msg))):not(:has(input,select,textarea,img,svg,canvas,progress,meter,iframe)){
  background:#ffffff!important;border-color:rgba(15,23,42,.16)!important}
`;

/* ── PLEIN ÉCRAN DES ASSISTANTS ET DES PANNEAUX (demandé le 2026-08-13) ──────
   DEUX effets, et le second compte autant que le premier : la boîte prend toute
   la fenêtre, ET le texte grossit. Agrandir un panneau sans grossir ce qu'il
   contient ne fait qu'étirer du vide — c'est la lisibilité qu'on vient chercher
   en passant en plein écran, pas la surface.

   ⚠ LE GROSSISSEMENT PASSE PAR LA RACINE, PAS PAR DES TAILLES RÉÉCRITES. Toutes
   les fenêtres dimensionnent en `rem` ; changer la police de <html> les emmène
   donc TOUTES d'un coup, sans qu'aucune ait à retoucher sa feuille — et revenir
   à la taille normale se fait en retirant une classe, donc il n'y a rien à
   défaire champ par champ. Écrire des tailles « en plein écran » aurait exigé de
   les tenir à jour dans chaque fenêtre, à perpétuité.

   Cette feuille est jointe à TOUTES les fenêtres (via CSS_JOUR) : une surcouche
   écrite demain n'a qu'à appeler szPleinBasculer pour en hériter. */
const CSS_PLEIN = `
/* DEUX classes, et il en faut deux : « sz-zoom » est la surcouche mise en plein
   écran par son bouton, « sz-zoom-fen » est la FENÊTRE passée en plein écran par
   le système. Une seule classe partagée ferait que fermer une surcouche annule
   le grossissement d'une fenêtre encore en plein écran — l'écran rapetisserait
   sans que rien ne l'explique. Même valeur, donc elles ne se cumulent pas. */
html.sz-zoom, html.sz-zoom-fen{font-size:112.5%}
.sz-plein{
  position:fixed!important; inset:0!important;
  width:100%!important; max-width:none!important;
  height:100%!important; max-height:none!important;
  border-radius:0!important; border-width:0!important;
}
/* Le bouton de bascule : discret, à côté de « Fermer ». */
.sz-btnplein{font:inherit;font-size:.74rem;padding:.14rem .5rem;margin-right:.35rem;
  border:1px solid var(--v16);border-radius:7px;background:var(--v05);
  color:var(--tx);cursor:pointer;-webkit-user-select:none;user-select:none}
.sz-btnplein:hover{background:var(--v08)}
html.jour .sz-btnplein{color:#1d2433;background:#ffffff;border-color:rgba(15,23,42,.18)}
html.jour .sz-btnplein:hover{background:#efece4}
/* Surcouches SANS barre d'en-tête : le bouton se pose en surimpression au coin.
   L'installateur réserve la place à droite du titre pour qu'il ne passe pas
   dessous. */
.sz-btnplein.flottant{position:absolute;top:.55rem;right:.6rem;margin-right:0;z-index:3}
/* Le bouton du plein écran DE LA FENÊTRE, posé dans la barre de titre de chaque
   fenêtre par son installateur (voir JS_FENPLEIN).
   ⚠ IL NE PEUT PAS EMPRUNTER la règle « .tete .outils button » : elle est locale
   à produit.js, la seule fenêtre qui avait son bouton écrit à la main. Une règle
   locale ne s'applique pas à un bouton posé dans les 82 autres.
   ⚠ « user-select:none » comme tous les contrôles cliquables : la sélection du
   texte avalait le clic de la souris (le clic sur le libellé ne faisait rien,
   à côté du libellé fonctionnait). */
/* Quand rien ne le pousse a droite (pas de .sous entre le titre et lui), le
   bouton se collait au titre — Configuration de la livraison, 2026-10-01. Pas
   de margin-left:auto pour tous : avec un .sous deja pousse, les deux marges
   se partageraient l espace et le .sous partirait au milieu. */
.tete > h1 + .sz-btnfen{margin-left:auto}
.sz-btnfen{flex:0 0 auto;font:inherit;font-size:.78rem;line-height:1.35;padding:.14rem .45rem;
  margin-left:.4rem;border:1px solid var(--v16);border-radius:7px;
  background:var(--v05);color:var(--tx);cursor:pointer;
  -webkit-user-select:none;user-select:none}
.sz-btnfen:hover{background:var(--v08)}
html.jour .sz-btnfen{color:#1d2433;background:#ffffff;border-color:rgba(15,23,42,.18)}
html.jour .sz-btnfen:hover{background:#efece4}
/* (2026-12-29, sa capture : « je ne veux plus de bulles ») UN BANDEAU PLAT, bord à bord, en bas (en haut s'il couvrait un bouton).
   (2026-11-25) LES ERREURS (szBulle) : au-dessus de tout (surcouches comprises), avec « Corriger ».
   Le pied garde le texte pour les lecteurs d'écran (#msg.err rendu invisible : la bulle le dit déjà). */
#sz-bulle{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;display:flex;align-items:center;gap:.7rem;
  padding:.5rem 1.2rem;border-radius:0;background:var(--f-carte);color:var(--tx);border:0;border-top:1px solid rgba(248,113,113,.55);
  box-shadow:none;font-size:.84rem;line-height:1.45;opacity:0;transition:opacity .2s ease}
#sz-bulle.on{opacity:1}
#sz-bulle[hidden]{display:none}
/* (2026-11-26) Elle couvrait le bouton « Annuler » d'une boîte (Véhicules) : posée sur un contrôle, elle monte en haut. */
#sz-bulle.haut{bottom:auto;top:0;border-top:0;border-bottom:1px solid rgba(248,113,113,.55)}
#sz-bulle .sz-bi{flex:0 0 auto;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:.9rem;
  background:rgba(248,113,113,.16);color:var(--tx-err)}
#sz-bulle .sz-bt{flex:1 1 auto;min-width:0}
#sz-bulle .sz-bc{flex:0 0 auto;font:inherit;font-weight:650;font-size:.8rem;cursor:pointer;border-radius:9px;padding:.4rem .8rem;
  border:1px solid var(--or);background:var(--or);color:#1a1208;white-space:nowrap}
#sz-bulle .sz-bc[hidden]{display:none}
#sz-bulle .sz-bx{flex:0 0 auto;font:inherit;font-size:1.05rem;line-height:1;cursor:pointer;border:0;background:transparent;color:var(--tx3);
  width:28px;height:28px;border-radius:8px}
#sz-bulle .sz-bx:hover{background:var(--v06);color:var(--tx)}
html.jour #sz-bulle{background:#ffffff;color:#1d2433;border-color:rgba(185,28,28,.45)}
html.jour #sz-bulle .sz-bi{background:rgba(185,28,28,.1);color:#9f1d1d}
html.jour #sz-bulle .sz-bx{color:#5b6273}
#msg.err{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important}
/* Le champ à corriger : un halo qui pulse deux fois, le temps que l'œil le trouve. */
.sz-a-corriger{animation:sz-corr 1.2s ease 2;border-radius:8px}
@keyframes sz-corr{0%{box-shadow:0 0 0 0 rgba(248,113,113,.0)}35%{box-shadow:0 0 0 4px rgba(248,113,113,.55)}100%{box-shadow:0 0 0 10px rgba(248,113,113,0)}}
/* Message posé DANS la surcouche par szDire, quand la fenêtre n'a pas déjà sa
   propre zone (.msgsur). */
.sz-msgauto{margin-top:.75rem;padding:.5rem .7rem;border-radius:8px;font-size:.8rem;
  line-height:1.5;background:var(--v05);border:1px solid var(--v12);color:var(--tx-bleute)}
.sz-msgauto.err{background:rgba(248,113,113,.12);border-color:rgba(248,113,113,.35);color:var(--tx-err2)}
.sz-msgauto.bon{background:rgba(22,163,74,.14);border-color:rgba(22,163,74,.32);color:var(--tx-ok2)}
.sz-msgauto.att{background:rgba(234,179,8,.12);border-color:rgba(234,179,8,.35);color:var(--tx-or2)}
/* (2026-12-28) Dans une boite AUSSI, un message qui passe se pose par-dessus : insere dans la boite, il la faisait grandir
   de cinquante pixels et la recentrait, puis tout revenait cinq secondes plus tard. Meme bandeau plat que .pied (plus haut). */
.sz-msgauto{position:fixed!important;left:0;right:0;bottom:0;z-index:2147482001;margin:0!important;padding:.4rem 1rem!important;box-sizing:border-box;
  border-width:1px 0 0!important;border-radius:0!important;pointer-events:none;
  background:#1c2432!important}
html.jour .sz-msgauto{background:#ffffff!important}
html.jour .sz-msgauto{background:rgba(15,23,42,.05);border-color:rgba(15,23,42,.14);color:#1d2433}
/* Les VARIANTES doivent survivre a la reprise generique ci-dessus : celle-ci a
   la specificite (0,2,1) et bat .sz-msgauto.err (0,2,0), donc sans ces trois
   lignes le message d'erreur, de succes et d'avertissement devenaient tous gris
   en mode jour. Leur couleur EST leur sens. */
html.jour .sz-msgauto.err{background:rgba(171,78,78,.10);border-color:rgba(171,78,78,.32);color:#8a4a4a}
html.jour .sz-msgauto.bon{background:rgba(21,128,61,.10);border-color:rgba(21,128,61,.30);color:#146c37}
html.jour .sz-msgauto.att{background:rgba(180,120,10,.12);border-color:rgba(180,120,10,.34);color:#855709}
/* L'encart d'information est un bleu clair pense pour le fond sombre : sur son
   propre fond bleute clair il tombe a 1.23 de ratio, illisible. */
html.jour .info{background:rgba(30,64,175,.09);border-color:rgba(30,64,175,.28);color:#1e40af}
`;

/* ══ LES JEUX DE COULEURS (#26) ═══════════════════════════════════════════════
   L ancien reglage << couleur de la barre laterale gauche >> ne s appliquait
   plus a rien : il teintait la barre de l ecran WEB, disparue avec le lot 5.
   Et il ne changeait qu une bande — les boutons restaient dores, le survol
   blanc, les menus identiques. Sa demande : que le theme prenne AUSSI les
   BOUTONS, le SURVOL et les MENUS.

   ⚠⚠ LE VRAI TRAVAIL N EST PAS LA PALETTE, C EST L ACCROCHE. Chaque fenetre
   ecrit ses couleurs EN DUR (#0e1522, #16202f, var(--or), rgba blanc
   au survol...). Un theme n a d effet que si ces valeurs passent par des
   variables. On ne reecrit pas les quarante fenetres : on REDECLARE ici les
   memes selecteurs avec des variables, et comme ce bloc est appende APRES le
   CSS de chaque fenetre, il gagne par ordre de cascade. C est exactement le
   mecanisme deja eprouve par CSS_JOUR.

   ⚠ PORTEE ASSUMEE : les themes habillent le mode SOMBRE, celui de tous les
   jours. En mode JOUR, les regles `html.jour` de CSS_JOUR sont plus
   specifiques et gagnent : l application reste claire et lisible, sans
   teinte. Habiller aussi le mode jour demanderait une seconde palette par
   theme — a faire si le besoin vient, pas avant.

   ⚠ AUCUN THEME NE TOUCHE AU ROUGE, A L AMBRE NI AU VERT des etats : une
   erreur doit rester rouge dans tous les jeux de couleurs. Teinter un
   avertissement en violet parce qu on a choisi << Violet >> le rendrait
   invisible en tant qu avertissement.                                        */
const CSS_THEMES = `
:root{
  --sz-fond:#0e1522; --sz-fond2:#131c2b; --sz-pied:#0b1220;
  --sz-surface:#16202f; --sz-surface2:#141d2c;
  --sz-bord:var(--v08); --sz-bord-fort:var(--v16);
  --sz-texte:#e8edf5; --sz-attenue:#8fa1b8;
  --sz-accent:var(--or); --sz-accent-fort:#a3824f; --sz-accent-txt:#17202c;
  --sz-accent-doux:rgba(var(--or-rgb),.16);
  --sz-btn:var(--v05); --sz-survol:var(--v10);
  --sz-btn-prim:var(--sz-accent); --sz-btn-prim-fort:var(--sz-accent-fort); --sz-btn-prim-txt:var(--sz-accent-txt); --sz-repere:var(--sz-accent);
}
html[data-sz-theme="carbone"]{
  --sz-fond:#0d0d10; --sz-fond2:#141417; --sz-pied:#0a0a0c;
  --sz-surface:#131316; --sz-surface2:#18181c;
  --sz-bord:var(--v08); --sz-bord-fort:var(--v14);
  --sz-accent:#fb7185; --sz-accent-fort:#f43f5e; --sz-accent-txt:#1a0408;
  --sz-accent-doux:rgba(244,63,94,.15);
  --sz-btn-prim:#d6193f; --sz-btn-prim-fort:#be123c; --sz-btn-prim-txt:#ffffff; --sz-repere:#f43f5e;
  /* L'OR ÉCRIT EN DUR, CONVERTI (2026-10-12) : sous Carbone, l'accent des fenêtres devient le rouge. Texte foncé
     posé dessus : 5,3 de contraste ; ce rouge comme texte sur la carte sombre : 5,2. */
  --or:#f43f5e; --or-rgb:244,63,94; --or-clair:#fb7185; --tx-or:#fb7185;
}
/* LES FONDS DES FENETRES AUSSI (2026-10-12, sa capture : « plusieurs zones ou le theme carbone ne s applique
   pas ») — la barre des etapes, le panneau de droite, le cadre photo, les champs, les en-tetes de tableaux.
   Les jeux ne changeaient que les jetons --sz-* ; les fenetres peignent avec les --f-* (bleu nuit la nuit,
   creme le jour). Sous Carbone : noir carbone la nuit, aluminium neutre le jour, gris sans bleu. */
html[data-sz-theme="carbone"]:not(.jour){
  --f-page:#0d0d10; --f-carte:#141417; --f-carte2:#121215; --f-pied:#0a0a0c; --f-champ:#0f0f12;
  --f-pill:#18181c; --f-0f1826:#0f0f12; --f-0f172a:#0e0e11; --f-131c2b:#131316; --f-16202c:#16161a;
  --f-bande:#18181c; --f-entete:#1d1d22;
  --tx2:#a1a1aa; --tx3:#8e8e98; --tx-gris:#9a9aa4; --tx-bleute:#d4d4d8; --tx-gris2:#d4d4d8; --tx-94a3b8:#a1a1aa;
}
html.jour[data-sz-theme="carbone"]{
  --f-page:#eceef1; --f-carte:#fbfbfc; --f-carte2:#f5f6f8; --f-pied:#e6e8ec; --f-champ:#ffffff;
  --f-pill:#e9ebee; --f-0f1826:#ffffff; --f-0f172a:#ffffff; --f-131c2b:#f5f6f8; --f-16202c:#ffffff;
  --f-bande:#e9ebee; --f-entete:#e3e5e9;
}
/* ══ LIN (2026-10-12, sa decision : « j'aime le theme Lin, applique-le partout, meme le tableau de bord et le
   menu ») — demo approuvee : https://claude.ai/artifact/JgQjiqV4qr3EzoJuQrchev. Le JOUR : une toile de lin lavee,
   greige, texte taupe, accent sauge. La NUIT : un brun-taupe chaud tres sombre (jamais un noir pur), texte ecru,
   sauge eclaircie. Pas de texture : la retenue est le parti pris. */
html[data-sz-theme="lin"]{
  --sz-fond:#1d1b18; --sz-fond2:#22201c; --sz-pied:#191714;
  --sz-surface:#22201c; --sz-surface2:#26231f;
  --sz-bord:var(--v08); --sz-bord-fort:var(--v14);
  --sz-accent:#a9bb97; --sz-accent-fort:#93a77f; --sz-accent-txt:#1b2014;
  --sz-accent-doux:rgba(169,187,151,.16);
  --sz-btn-prim:#a9bb97; --sz-btn-prim-fort:#bccbab; --sz-btn-prim-txt:#1b2014; --sz-repere:#a9bb97;
  --or:#a9bb97; --or-rgb:169,187,151; --or-clair:#bccbab; --tx-or:#b9c9a7;
}
html[data-sz-theme="lin"]:not(.jour){
  --f-page:#1d1b18; --f-carte:#22201c; --f-carte2:#201e1a; --f-pied:#191714; --f-champ:#1a1815;
  --f-pill:#2a2723; --f-0f1826:#1a1815; --f-0f172a:#1a1815; --f-131c2b:#22201c; --f-16202c:#24221e;
  --f-bande:#26231f; --f-entete:#2a2723;
  --tx:#ece6dc; --tx2:#a9a194; --tx3:#988f82; --tx-gris:#a39b8f; --tx-bleute:#ddd6ca; --tx-gris2:#ddd6ca; --tx-94a3b8:#a9a194;
}
html.jour[data-sz-theme="lin"]{
  --sz-fond:#efece6; --sz-fond2:#f5f3ef; --sz-pied:#ebe7df;
  --sz-surface:#fbfaf7; --sz-surface2:#f7f5f0;
  --sz-texte:#2e2b27; --sz-attenue:#6f695f;
  --sz-accent:#5f7150; --sz-accent-fort:#4e5e41; --sz-accent-txt:#ffffff;
  --sz-accent-doux:rgba(124,141,108,.16);
  --sz-btn-prim:#5f7150; --sz-btn-prim-fort:#4e5e41; --sz-btn-prim-txt:#ffffff; --sz-repere:#7c8d6c;
  --or:#9fb08d; --or-rgb:159,176,141; --or-clair:#b4c3a3; --tx-or:#55663f; --or-jour:#55663f; --or-jour-rgb:85,102,63;
  --f-page:#f5f3ef; --f-carte:#fbfaf7; --f-carte2:#f7f5f0; --f-pied:#ebe7df; --f-champ:#ffffff;
  --f-pill:#ebe7df; --f-0f1826:#ffffff; --f-0f172a:#ffffff; --f-131c2b:#f7f5f0; --f-16202c:#ffffff;
  --f-bande:#ece8e0; --f-entete:#e6e1d8;
}
html[data-sz-theme="ocean"]{
  --sz-fond:#0a1620; --sz-fond2:#0f2030; --sz-pied:#081219;
  --sz-surface:#122536; --sz-surface2:#102232;
  --sz-accent:#38bdf8; --sz-accent-fort:#0ea5e9; --sz-accent-txt:#05202e;
  --sz-accent-doux:rgba(56,189,248,.16);
}
html[data-sz-theme="violet"]{
  --sz-fond:#140f22; --sz-fond2:#1d1533; --sz-pied:#100c1c;
  --sz-surface:#1f1838; --sz-surface2:#1c1633;
  --sz-accent:#a78bfa; --sz-accent-fort:#8b5cf6; --sz-accent-txt:#160f2b;
  --sz-accent-doux:rgba(167,139,250,.18);
}
html[data-sz-theme="ardoise"]{
  --sz-fond:#0f172a; --sz-fond2:#16213c; --sz-pied:#0b1120;
  --sz-surface:#1b263f; --sz-surface2:#182238;
  --sz-accent:#7dd3fc; --sz-accent-fort:#38bdf8; --sz-accent-txt:#0b2233;
  --sz-accent-doux:rgba(125,211,252,.16);
}
html[data-sz-theme="graphite"]{
  --sz-fond:#121212; --sz-fond2:#1c1c1c; --sz-pied:#0d0d0d;
  --sz-surface:#1e1e1e; --sz-surface2:#1a1a1a;
  --sz-bord:var(--v10); --sz-bord-fort:var(--v16);
  --sz-accent:#fbbf24; --sz-accent-fort:#f59e0b; --sz-accent-txt:#211703;
  --sz-accent-doux:rgba(251,191,36,.16);
}
html[data-sz-theme="emeraude"]{
  --sz-fond:#08170f; --sz-fond2:#0d2318; --sz-pied:#06120b;
  --sz-surface:#102a1c; --sz-surface2:#0e2519;
  --sz-accent:#34d399; --sz-accent-fort:#10b981; --sz-accent-txt:#042315;
  --sz-accent-doux:rgba(52,211,153,.16);
}

/* ── LA MEME CHARTE, EN MODE JOUR ────────────────────────────────────────────
   Signale le 2026-09-04, capture a l appui : << il y a encore des zones de texte
   invisible en mode jour >>. L onglet actif d une fenetre s affichait en or
   clair sur un fond or clair, illisible.

   La cause : les jetons de la CHARTE ci-dessus (--sz-accent, --sz-texte, les
   fonds) n avaient AUCUNE valeur de jour. Ils sont dessines pour un fond sombre
   — un or clair, un texte presque blanc — et restaient tels quels quand la
   fenetre passait en clair. Meme faille que les jetons --f/--tx repares plus
   haut, un cran au-dessus.

   ⚠ LA REGLE D ECRITURE, ET ELLE EST DELICATE. html.jour (0,1,1) et
   html[data-sz-theme="ocean"] (0,1,1) ont LA MEME specificite : seul l ordre
   du fichier les departage. C est pourquoi ce bloc vient APRES les themes de
   nuit — sinon un theme de nuit ecraserait le mode jour. Et chaque theme a sa
   propre reprise html.jour[data-sz-theme="x"] (0,2,1), qui l emporte sur les
   deux : sans elle, le mode jour generique effacerait la couleur du theme.

   ⚠ LES ACCENTS SONT CALCULES, PAS CHOISIS. Chacun est assombri jusqu a tenir
   4.5 de ratio SUR BLANC *ET* SUR SON PROPRE FOND DOUX — c est ce second couple
   (.pill.acc : fond doux + texte accent) qui etait illisible, et le seul
   controle sur blanc l aurait laisse passer a 3.98. Le theme par defaut retombe
   exactement sur la palette de jour du reste des fenetres (#f4f2ec).           */
html.jour{
  --sz-fond:#f4f2ec; --sz-fond2:#ece8de; --sz-pied:#efece4;
  --sz-surface:#ffffff; --sz-surface2:#faf8f3;
  --sz-texte:#1d2433; --sz-attenue:#5a6574;
  --sz-accent:#77644a; --sz-accent-fort:#60513c; --sz-accent-txt:#ffffff;
  --sz-accent-doux:rgba(var(--or-rgb),0.18);
}
html.jour[data-sz-theme="carbone"]{
  --sz-fond:#e6e8ec; --sz-fond2:#dfe1e5; --sz-pied:#e2e4e8;
  --sz-surface:#f7f7f8; --sz-surface2:#efeff2;
  --sz-texte:#1d2433; --sz-attenue:#585c66;
  --sz-accent:#b23a0b; --sz-accent-fort:#963009; --sz-accent-txt:#ffffff;
  --sz-accent-doux:rgba(194,65,12,.14);
  --sz-btn-prim:#c2410c; --sz-btn-prim-fort:#a3360a; --sz-btn-prim-txt:#ffffff; --sz-repere:#c2410c;
  /* Le jour : un orange CLAIR comme fond d'accent (texte foncé dessus : 7,2), et un orange brûlé comme texte (6,0). */
  --or:#ea8a52; --or-rgb:234,138,82; --or-clair:#f2a273; --tx-or:#b23a0b; --or-jour:#b23a0b; --or-jour-rgb:178,58,11;
}
html.jour[data-sz-theme="ocean"]{
  --sz-fond:#ddedf2; --sz-fond2:#d5e5e9; --sz-pied:#d8e8ed;
  --sz-surface:#ffffff; --sz-surface2:#eef6f8;
  --sz-texte:#1d2433; --sz-attenue:#5a6574;
  --sz-accent:#1f6888; --sz-accent-fort:#195570; --sz-accent-txt:#ffffff;
  --sz-accent-doux:rgba(56,189,248,0.18);
}
html.jour[data-sz-theme="violet"]{
  --sz-fond:#eae7f2; --sz-fond2:#e2dfe9; --sz-pied:#e5e2ed;
  --sz-surface:#ffffff; --sz-surface2:#f5f3f8;
  --sz-texte:#1d2433; --sz-attenue:#5a6574;
  --sz-accent:#665599; --sz-accent-fort:#52447b; --sz-accent-txt:#ffffff;
  --sz-accent-doux:rgba(167,139,250,0.18);
}
html.jour[data-sz-theme="ardoise"]{
  --sz-fond:#e5eff2; --sz-fond2:#dde7ea; --sz-pied:#e0ebed;
  --sz-surface:#ffffff; --sz-surface2:#f3f8f8;
  --sz-texte:#1d2433; --sz-attenue:#5a6574;
  --sz-accent:#406c81; --sz-accent-fort:#35596a; --sz-accent-txt:#ffffff;
  --sz-accent-doux:rgba(125,211,252,0.18);
}
html.jour[data-sz-theme="graphite"]{
  --sz-fond:#f4edd8; --sz-fond2:#ece5d0; --sz-pied:#f0e8d3;
  --sz-surface:#ffffff; --sz-surface2:#faf6eb;
  --sz-texte:#1d2433; --sz-attenue:#5a6574;
  --sz-accent:#806112; --sz-accent-fort:#69500f; --sz-accent-txt:#ffffff;
  --sz-accent-doux:rgba(251,191,36,0.18);
}
html.jour[data-sz-theme="emeraude"]{
  --sz-fond:#dcefe6; --sz-fond2:#d4e7de; --sz-pied:#d8ebe1;
  --sz-surface:#ffffff; --sz-surface2:#eef8f2;
  --sz-texte:#1d2433; --sz-attenue:#5a6574;
  --sz-accent:#1c7051; --sz-accent-fort:#165b42; --sz-accent-txt:#ffffff;
  --sz-accent-doux:rgba(52,211,153,0.18);
}

/* ── L ACCROCHE : les memes selecteurs, en variables ─────────────────────── */
body{background:var(--sz-fond);color:var(--sz-texte)}
.tete{background:linear-gradient(180deg,var(--sz-fond2),var(--sz-fond));
  border-bottom-color:var(--sz-bord)}
/* (2026-12-02, sa demande : « la zone noire est toujours là ») Le pied ne porte plus de bande plus sombre que la page :
   transparent, un filet seul le sépare. C est CETTE règle qui assombrissait le pied de toutes les fenêtres. */
.pied{background:transparent;border-top-color:var(--sz-bord)}
.carte,.tuile,.boite,.ctx,.lotc,.repcarte,.phvig,.etapef{background:var(--sz-surface);
  border-color:var(--sz-bord)}
.voile .boite{background:var(--sz-surface2)}
.dt,.mut,.note,.aide,.sous,.phinfo,.msg{color:var(--sz-attenue)}
input,select,textarea,button{color:var(--sz-texte);background:var(--sz-btn);
  border-color:var(--sz-bord-fort)}
button:hover:not(:disabled),.ctx button:hover{background:var(--sz-survol);
  border-color:var(--sz-accent)}
input:focus,select:focus,textarea:focus,button:focus{border-color:var(--sz-accent);outline:none}
button.prim,.jeton.prim,button.paie{background:var(--sz-accent);border-color:var(--sz-accent);
  color:var(--sz-accent-txt);font-weight:600}
button.prim:hover:not(:disabled),.jeton.prim:hover:not(:disabled){background:var(--sz-accent-fort);
  border-color:var(--sz-accent-fort)}
button.actif,.jeton.on,.mini.actif{border-color:var(--sz-accent);background:var(--sz-accent-doux);
  color:var(--sz-texte)}
.onglets button.on{color:var(--sz-accent);border-bottom-color:var(--sz-accent)}
.pill.acc,.badge2.or{background:var(--sz-accent-doux);color:var(--sz-accent)}
.cad.mine,.crochet code,.stats .s .n{color:var(--sz-accent)}
.jauge i,.sz-lots .jauge i{background:var(--sz-accent)}
.sz-lots{background:linear-gradient(180deg,var(--sz-fond2),var(--sz-surface));
  border-top-color:var(--sz-accent);color:var(--sz-texte)}
.phvig.pris{border-color:var(--sz-accent);box-shadow:0 0 0 1px var(--sz-accent) inset}
.phvig:hover,.ligne:hover,.repcarte:hover{border-color:var(--sz-accent)}
.portee{background:var(--sz-accent-doux);border-color:var(--sz-accent);color:var(--sz-texte)}
`;

/* ── LES TEXTES QUI RESTAIENT ILLISIBLES EN MODE JOUR ────────────────────────
   Signale le 2026-09-04, capture a l appui : << il y a encore des zones de texte
   invisible en mode jour, corrige cela partout >>.

   CE QUI MANQUAIT AU CONTROLE EXISTANT. Le banc de contraste mesure chaque
   couleur de texte contre le fond de la PAGE. Or ces textes-la ne sont pas sur
   la page : ils sont dans une pastille, un encart, un badge, qui ont leur PROPRE
   fond teinte. Un vert clair sur un vert pale donne 1.02 de ratio et passait
   inapercu, parce que le meme vert sur le fond creme de la page passait le
   seuil. Il fallait mesurer le couple texte/fond de CHAQUE regle.

   COMMENT CES VALEURS ONT ETE OBTENUES. Chaque couleur est la couleur d origine
   ASSOMBRIE du minimum necessaire pour atteindre 4.6 de ratio sur son propre
   fond de jour — la teinte est conservee, un vert reste vert. Quand un meme
   selecteur existe dans plusieurs fenetres avec des fonds differents, la valeur
   retenue tient le seuil sur TOUS. Rien n a ete choisi a la main.

   ⚠ CE BLOC VIENT EN DERNIER, ET C EST OBLIGATOIRE. Ces reprises ont la meme
   specificite que celles de CSS_JOUR et de CSS_THEMES : seul l ordre les
   departage. Place avant, il ne servirait a rien.
   ⚠ ON N ECLAIRCIT JAMAIS UN TEXTE ICI. Un fond reste sombre en mode jour est un
   defaut de FOND — le blanchir figerait une boite noire dans une fenetre claire.
   Ces cas-la relevent de banc-fonds-jour.js.                                  */
const CSS_JOUR_TEXTES = `
/* (2026-11-28) L'icone des ECRANS VIDES (Paie : .em-vide .i ; Boite de style : .bx-vide .i) : l'or de nuit sur le gris
   pale du jour tombait a 1,94. Le meme or, assombri. */
html.jour .em-vide .i,html.jour .bx-vide .i,html.jour #corps .bx-vide .i{color:#7a5524}
/* (2026-11-28, sa remarque : apres « Supprimer definitivement », la commande restait cliquable tant que le serveur
   n avait pas repondu — on pouvait relancer une seconde suppression) La ligne en cours de suppression est grisee,
   barree, et ne recoit plus aucun geste. */
.sz-supp{opacity:.42!important;pointer-events:none!important;cursor:progress;text-decoration:line-through;text-decoration-color:var(--v30,var(--v16))}
/* ⚠⚠ LE GRAS D UN PANNEAU GARDAIT SA COULEUR DE NUIT — ET C ETAIT DU TEXTE
   INVISIBLE. Les panneaux (.info, .bien, .avis) ont bien leur reprise de jour ;
   mais le B a l interieur porte sa PROPRE couleur en dur (#dbe7fb, #d3f6e4 :
   des pales concus pour un fond sombre) et il est PLUS SPECIFIQUE que le
   panneau. En mode jour, le fond du panneau devient clair et ce gras sortait a
   1.00 de contraste — la couleur EXACTE de son fond. « Rien a deplacer. »
   n existait tout simplement pas a l ecran.
   ⚠ On ne lui invente pas une couleur : on lui fait HERITER celle du panneau,
   qui est deja juste dans les deux modes. Une reprise qui ne choisit rien ne
   peut pas se tromper, et elle suivra les changements a venir. */
html.jour .info b,html.jour .bien b,html.jour .avis b,
html.jour .alerte b,html.jour .info strong,html.jour .bien strong,
html.jour .avis strong,html.jour .alerte strong{color:inherit}
html.jour .alerte{color:#845555}
html.jour .aud{color:#5c574d}
html.jour .avis.att{color:#73693e}
html.jour .avis.bleu{color:#586980}
html.jour .avis.bon{color:#287644}
html.jour .avis.calme{color:#4c5363}
html.jour .avis.info{color:#4d6784}
html.jour .avis.jaune{color:#62533e}
html.jour .avis.mal{color:#885858}
html.jour .avis.non{color:#746845}
html.jour .avis.ok{color:#476e57}
html.jour .avis.rouge{color:#885b5b}
html.jour .avis.vert{color:#427052}
html.jour .badge.err{color:#774d4d}
html.jour .badge.info{color:#48607c}
html.jour .badge.ok{color:#3a674a}
html.jour .badge.warn{color:#6f5d22}
html.jour .bien{color:#4f6c5d}
html.jour .crochet code{color:#6e624e}
html.jour .echec{color:#795d5d}
html.jour .ed .zone .re-var-token{color:#70624d}
html.jour .ed .zone blockquote{color:#666a70}
html.jour .etat button{color:#8b5c5c}
html.jour .flot button.dgr:hover{color:#815757}
html.jour .fonds button.on{color:#6a655d}
html.jour .garde.rouge{color:#855656}
html.jour .gare{color:#885858}
html.jour .jeton{color:#5e656b}
html.jour .jeton.on{color:#686459}
html.jour .note{color:#4c5363}
html.jour .pas button.on{color:#6b665b}
html.jour .pas span.on{color:#5c574d}
html.jour .pastille.int{color:#71624d}
html.jour .pastille.perso{color:#5b5c87}
html.jour .permtb tr.grp td{color:#78654b}
html.jour .pill.acc{color:#70634f}
html.jour .pill.actif{color:#277342}
html.jour .pill.annule{color:#5e6369}
html.jour .pill.apr{color:#70624f}
html.jour .pill.bas{color:#806112}
html.jour .pill.clos{color:#326a49}
html.jour .pill.completed{color:#346d56}
html.jour .pill.creation{color:#48607c}
html.jour .pill.epuise{color:#7c650b}
html.jour .pill.erreur,html.jour .pill.conflit,html.jour .pill.echec{color:#774d4d}
html.jour .pill.eval{color:#786426}
html.jour .pill.expire{color:#5b6471}
html.jour .pill.fait{color:#3a674a}
html.jour .pill.g{color:#5d6773}
html.jour .pill.grave{color:#7a4f4f}
html.jour .pill.in_progress{color:#766324}
html.jour .pill.liq{color:#7a5d11}
html.jour .pill.maj{color:#6f5d22}
html.jour .pill.mfa{color:#595b79}
html.jour .pill.moi{color:#4a627e}
html.jour .pill.mort{color:#7a4f4f}
html.jour .pill.non{color:#764848}
html.jour .pill.off{color:#7a4f4f}
html.jour .pill.ok{color:#326a49}
html.jour .pill.on{color:#285a3c}
html.jour .pill.open{color:#4b6380}
html.jour .pill.ouvert{color:#786426}
html.jour .pill.recu{color:#3f7051}
html.jour .pill.revoque{color:#764848}
html.jour .pill.role{color:#5f666c}
html.jour .pill.rup{color:#984545}
html.jour .pill.sain{color:#326a49}
html.jour .pill.surveille{color:#595b79}
html.jour .pill.transit{color:#796525}
html.jour .pill.used{color:#585c70}
html.jour .pill.vfin{color:#7a4f4f}
html.jour .pill.vif{color:#326a49}
html.jour .pill.warn{color:#786426}
html.jour .portee{color:#6a655a}
html.jour .pt{color:#4c5363}
html.jour .rcbar button{color:#5e656b}
html.jour .recap .jt{color:#5c574d}
html.jour .souso button.on{color:#6f6552}
html.jour .sugg button{color:#6c675b}
html.jour .suivi .lg .et.attente{color:#5c6672}
html.jour .suivi .lg .et.cours{color:#6f634a}
html.jour .suivi .lg .et.double{color:#7c650b}
html.jour .suivi .lg .et.echec{color:#764848}
html.jour .suivi .lg .et.faite{color:#277342}
html.jour .tete .env.bac{color:#7f670b}
html.jour .tete .env.prod{color:#764848}
html.jour .tete .qlive{color:#7f670b}
html.jour .vars code{color:#6a5e4a}
html.jour button.arme{color:#72683e}
html.jour code{color:#5e656e}
`;

/* ── LES ETATS : CHARGEMENT, VIDE ────────────────────────────────────────────
   Sa demande du 2026-09-04 : << peux-tu me faire des avis plus modernes et
   dynamiques quand par exemple le tableau de bord est en chargement ou n est pas
   disponible, que juste du texte ecrit en background ; je veux quelque chose de
   vraiment 2026, tres dynamique >>.

   L ETAT DES LIEUX AVANT. 129 fois le mot << Chargement... >> pose en petit texte
   gris au milieu du vide, 393 etats vides du meme genre, et ZERO animation dans
   tout le socle : pas une seule regle keyframes. Rien ne bougeait, jamais.

   CE QUI REMPLACE. Un SQUELETTE : des barres arrondies a la forme du contenu qui
   arrive, balayees par une lueur qui glisse, plus un rail fin ou file un segment.
   L oeil comprend qu il attend quelque chose de precis, pas qu il est bloque.

   ⚠ POURQUOI DU CSS SEUL, ET AUCUN JAVASCRIPT. Aucune brique de script n atteint
   les 92 fenetres : JS_SOCLE n est dans que 4, JS_ACTIVITE dans 87. La feuille de
   jour, elle, est dans les 92. Tout tient donc en CSS, et le marquage se fait par
   une CLASSE posee sur les 112 emplacements de chargement.

   ⚠ CE BLOC VIENT EN DERNIER dans la chaine : ses regles ont la meme specificite
   que le .vide de chaque fenetre, seul l ordre les departage.

   ⚠ IL RESPECTE prefers-reduced-motion. Une animation qui ne s arrete jamais est
   une gene reelle pour certaines personnes, et la loi 25 n est pas la seule
   raison de le faire : une barre qui scintille huit heures par jour fatigue tout
   le monde.                                                                    */
const CSS_ETATS = `
/* Le squelette : la forme de ce qui arrive, pas un mot qui attend. */
.sz-squel{
  display:flex;flex-direction:column;gap:.55rem;width:100%;box-sizing:border-box;
  padding:1.05rem .15rem 1.1rem;position:relative;overflow:hidden;
  animation:sz-parait .28s ease-out both}
/* Le rail : le fond du trait, puis le segment qui le parcourt. */
.sz-squel::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;
  border-radius:99px;background:var(--v10)}
.sz-squel::after{content:"";position:absolute;top:0;height:3px;width:30%;
  border-radius:99px;background:var(--sz-accent);opacity:.8;
  animation:sz-rail 1.5s cubic-bezier(.55,.05,.35,1) infinite}
.sz-squel i{display:block;height:12px;border-radius:99px;
  background:linear-gradient(90deg,var(--v08) 20%,var(--v22) 38%,var(--v08) 56%);
  background-size:340% 100%;
  animation:sz-lueur 1.45s ease-in-out infinite}
/* Des largeurs inegales : un bloc de barres egales ressemble a un code-barres,
   pas a du texte qui arrive. */
.sz-squel i:nth-child(1){width:34%}
.sz-squel i:nth-child(2){width:86%;animation-delay:.11s}
.sz-squel i:nth-child(3){width:62%;animation-delay:.22s}
.sz-squel i:nth-child(4){width:76%;animation-delay:.33s}
.sz-squel i:nth-child(5){width:47%;animation-delay:.44s}

/* Variante TUILES : la forme du tableau de bord, pas des lignes de texte. */
.sz-squel.tuiles{display:grid;gap:.8rem;
  grid-template-columns:repeat(auto-fill,minmax(210px,1fr))}
.sz-squel.tuiles i{height:76px;border-radius:12px;width:auto}
/* Variante LIGNES : l interieur d un tableau. */
.sz-squel.lignes i{height:14px;width:100%}
.sz-squel.lignes i:nth-child(odd){width:94%}

@keyframes sz-lueur{0%{background-position:170% 0}100%{background-position:-70% 0}}
@keyframes sz-rail{0%{left:-32%}100%{left:100%}}
@keyframes sz-parait{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}

/* L etat vide, l etat indisponible, le message d erreur : ils partagent la meme
   classe et ne veulent PAS dire la meme chose. Pas de pictogramme, donc — il
   serait juste pour un cas sur quatre. De l air, une largeur de lecture, et une
   entree en fondu qui evite que le texte claque d un coup. */
.vide,.vide-page{position:relative;padding:1.35rem 1.1rem;text-align:center;color:var(--tx2);
  font-size:.84rem;line-height:1.6;max-width:52ch;
  margin:auto;
  animation:sz-parait .3s ease-out both}

/* Un trait d accent qui se TRACE a l ouverture. Il remplace le pictogramme
   auquel on a renonce : il ne veut rien dire de precis, donc il convient aussi
   bien a << aucun produit >>, a une erreur et a une information — alors qu une
   icone aurait ete juste pour un cas sur quatre. C est le mouvement qui fait le
   travail, pas le symbole. */
/* ⚠⚠ REMIS DANS LE FLUX LE 2026-09-09, ET C EST LA CORRECTION D UN DEFAUT QU IL
   A SIGNALE : << retire le trait dans le texte ici >>, capture du Studio a
   l appui. Le trait BARRAIT << L image apparaitra ici. >>

   CE QUI SE PASSAIT. Le trait etait en position ABSOLUE a top:.75rem, et la
   place lui etait reservee par un padding-top:1.85rem sur le bloc. Deux
   declarations qui doivent s accorder, dans deux regles differentes — et
   padding est precisement ce qu une fenetre ajuste quand son bloc est petit.
   NEUF fenetres ecrivent style="padding:.6rem" en ligne sur un .vide : le
   padding gagne (style en ligne), la reserve disparait, le trait reste a .75rem
   et tombe EN PLEIN MILIEU du texte. Il barrait donc du texte dans neuf ecrans,
   pas un seul.

   ⚠⚠ L ANCIEN COMMENTAIRE DISAIT << POSITIONNE EN ABSOLU, ET C EST OBLIGATOIRE >>,
   et il avait tort — il craignait qu un ::before en flux devienne un ELEMENT
   FLEX pose A COTE du texte. Verifie : les 91 definitions de .vide de ce depot
   sont soit en bloc, soit flex-direction:column; align-items:center. AUCUNE en
   ligne. Dans les deux cas, un bloc en flux se place AU-DESSUS et centre. La
   crainte etait raisonnable et la mesure la dement.

   ⚠ ET C EST TOUT L INTERET : en flux, le trait POUSSE le texte au lieu de se
   poser dessus. Il n y a plus de reserve a tenir, donc plus rien a accorder
   entre deux regles, donc plus aucune facon pour une fenetre de casser ca en
   changeant son padding. Le padding-top:1.85rem disparait avec le besoin.
   ⚠ margin:0 auto centre n importe quelle largeur : les variantes ci-dessous
   n ont plus a corriger un margin-left negatif quand elles changent la
   largeur du trait — c est une soustraction de moins a tenir juste. */
.vide:not(.charge)::before{content:"";display:block;width:44px;height:2px;
  margin:0 auto .85rem;
  border-radius:99px;background:var(--sz-accent);
  transform-origin:center;
  animation:sz-trait .42s cubic-bezier(.2,.7,.3,1) both}
@keyframes sz-trait{from{transform:scaleX(0);opacity:0}to{transform:scaleX(1);opacity:.45}}

/* LE MEME BLOC GRIS NE PEUT PAS DIRE QUATRE CHOSES. Les 40 refus des fenetres
   passent tous par le meme .vide : session fermee, droit refuse, fiche verrouillee,
   operation echouee. Depuis le 2026-09-04 chacun porte son MOTIF en classe
   (m-session, m-droit...) — pose directement dans le gabarit, sans fonction
   nouvelle : expliquer est recopie dans 88 fenetres, en ajouter une seconde les
   toucherait toutes. Le trait d accent suffit ensuite a les distinguer.

   Le LIEN COUPE : la fenetre principale ne repond pas, ou la session est fermee.
   Le trait se brise en deux et respire — il manque un maillon, ce n est pas une
   donnee absente, et ca peut revenir tout seul. */
.vide.m-session::before,.vide.m-indisponible::before,.vide.m-pont_indisponible::before,
.vide.m-delai::before,.vide.m-module_photos::before{
  /* ⚠ margin-left:-29px RETIRÉ le 2026-09-09 : le trait est en flux et centré
     par margin:0 auto, donc une largeur différente n'a plus besoin d'être
     recentrée à la main. Laissé en place, ce décalage aurait poussé le trait à
     gauche — une soustraction à tenir juste pour rien. */
  width:58px;
  background:linear-gradient(90deg,var(--sz-accent) 0 38%,transparent 38% 62%,var(--sz-accent) 62% 100%);
  animation:sz-trait .42s cubic-bezier(.2,.7,.3,1) both,
            sz-souffle 2.4s ease-in-out .5s infinite}
@keyframes sz-souffle{0%,100%{opacity:.45}50%{opacity:.16}}

/* Le REFUS et le VERROU : une barriere, pas une panne. Trait court, epais,
   IMMOBILE — rien ne va se debloquer tout seul en regardant l ecran. */
.vide.m-droit::before,.vide.m-verrou::before{width:26px;height:3px}

/* L ECHEC : le rouge de la charte, la ou tout le reste garde l accent. */
.vide.m-echec::before,.vide.m-televersement::before,.vide.m-operation_inconnue::before,
.vide.m-introuvable::before,.vide.m-nom_requis::before{background:var(--tx-err)}

/* Le chargement QUI DIT QUOI. Un squelette efface le message, or << Lecture des
   paiements chez Square pour 2026... >> vaut mieux qu un mot generique : on garde
   le texte et on lui pose une navette au-dessus. 33 emplacements. */
.vide.charge{position:relative;padding-top:1.9rem;color:var(--tx2)}
.vide.charge::before{content:"";position:absolute;top:.6rem;left:50%;
  margin-left:-60px;width:120px;height:3px;border-radius:99px;background:var(--v08)}
.vide.charge::after{content:"";position:absolute;top:.6rem;left:50%;
  margin-left:-60px;width:42px;height:3px;border-radius:99px;
  background:var(--sz-accent);opacity:.6;
  animation:sz-navette 1.25s cubic-bezier(.45,.05,.55,.95) infinite alternate}
@keyframes sz-navette{from{transform:translateX(0)}to{transform:translateX(78px)}}

/* ⚠ LE MODE JOUR (2026-10-11, son signalement : « les ecrans de chargement ne sont pas
   visibles en mode jour, c est trop clair »). Les jetons --v08 / --v22 sont des voiles
   calibres pour la NUIT (blanc sur bleu nuit) ; transposes en jour, ils donnaient des barres
   #e5e6e8 sur blanc — 1,2:1, un squelette qu on ne voit pas. Et le segment d accent a .6 /
   .8 d opacite fondait dans le creme. En jour : des barres franchement grises, une lueur
   plus sombre, le rail et la navette en accent FORT et pleins. La nuit ne change pas. */
html.jour .sz-squel i{background:linear-gradient(90deg,rgba(15,23,42,.17) 20%,rgba(15,23,42,.34) 38%,rgba(15,23,42,.17) 56%);
  background-size:340% 100%}
html.jour .sz-squel::before,html.jour .vide.charge::before{background:rgba(15,23,42,.16)}
html.jour .sz-squel::after,html.jour .vide.charge::after{background:var(--sz-accent-fort,var(--sz-accent));opacity:1}
html.jour .vide.charge{color:var(--tx)}

@media (prefers-reduced-motion:reduce){
  .sz-squel,.sz-squel i,.sz-squel::after,.vide,.vide-page,
  .vide.charge::after,.vide:not(.charge)::before{animation:none}
  .vide:not(.charge)::before{opacity:.45}
  .vide.charge::after{width:120px;opacity:.35}
  .sz-squel i{background:var(--v08)}
  html.jour .sz-squel i{background:rgba(15,23,42,.2)}
  .sz-squel::after{display:none}
}
`;

/* ══════════════════════════════════════════════════════════════════════════════
 * LES BANDEAUX DE TUILES CHIFFREES SE MASQUENT — SA DEMANDE DU 2026-09-14
 * ══════════════════════════════════════════════════════════════════════════════
 * << nouvelle audit partout ou tu a ses tuiles, je doit pouvoir les retirer au
 * besoin en les masquant >>, puis << et passe toute les fenetre >>.
 *
 * ⚠⚠ POURQUOI UNE PIECE COMMUNE PLUTOT QUE 26 BOUTONS. Le bandeau existe dans
 * 26 fenetres et son nom de classe a DERIVE en chemin : .tuiles/.tuile ici,
 * .stats/.s la, .stat-grid/.stat ailleurs. C est le meme objet, recopie puis
 * renomme. Ecrire le masquage 26 fois aurait fige cette derive pour de bon —
 * et la 27e fenetre serait arrivee sans, comme la barre laterale est arrivee
 * sans son interrupteur.
 *
 * ⚠⚠ LE BOUTON EST TOUJOURS RENDU, MASQUE COMME VISIBLE. C est le chemin du
 * RETOUR. Une commande qui se masque elle-meme est une commande a sens unique :
 * la lecon est ecrite deux fois dans ce depot — la barre laterale retiree en
 * 2026-08-17, dont le seul controle disparaissait avec elle, et l interrupteur
 * de la veille, qu on ne peut pas ranger dans le menu de l icone qu il retire.
 *
 * ⚠ LE BANDEAU EST DESSINE MEME QUAND IL EST MASQUE, et cache en CSS. On aurait
 * pu ne pas l ecrire du tout ; il aurait alors fallu REDESSINER tout l ecran
 * pour le faire revenir, donc connaitre le nom de la fonction de redessin de
 * chacune des 26 fenetres. Les chiffres arrivent de toute facon avec la reponse :
 * ce qu on economiserait, c est quelques centaines d octets de HTML, contre 26
 * raccords a tenir. La bascule est donc un simple changement de classe.
 *
 * ⚠ L ETAT EST CUIT A LA GENERATION (voir plus bas _tuilesOff) : la page NAIT
 * repliee. Le lire dans la page aurait montre les tuiles une demi-seconde puis
 * les aurait escamotees — exactement ce qu on reproche aux traductions faites
 * apres coup.
 *
 * ⚠ REGLAGE DE POSTE, dans reglages.json : c est la HAUTEUR DE L ECRAN qui
 * decide, et l ecran du comptoir n est pas celui du bureau.
 *
 * MODE D EMPLOI, dans la fenetre :
 *   const { JS_TUILES } = require('./socle.js');
 *   ... + JS_TUILES('remboursements') + ...      // dans la portion de script
 *   h += szTuiles('<div class="stats">' + ... + '</div>');   // au lieu de h +=
 */
const CSS_TUILES = `
.szbd{flex:0 0 auto;display:flex;flex-direction:column;gap:.3rem}
/* ⚠⚠ PAS D OPACITE SUR CE BOUTON, ET C EST UNE CORRECTION MESUREE.
   Il portait color:var(--tx3) avec opacity:.75 — ce qui se COMPOSE : la couleur
   reellement peinte devenait #6E7A8A sur #0E1522, soit un contraste de 4.20, et
   #707D8E sur #16202F, soit 3.91. Sous le seuil de 4.5, dans 62 rendus.
   ⚠ C EST LE TRAVAIL << contrastes >> QUI L A DIT, apres le push, et il a REFUSE
   LA PUBLICATION. Rien ici ne se voyait a l oeil : un gris pale sur fond sombre
   a l air discret, pas illisible. Une couleur ne se deduit pas, elle se mesure
   dans la page assemblee.
   ⚠ L OPACITE EST LE PIEGE, pas la teinte. Elle donne une couleur qu AUCUNE
   ligne du fichier n ecrit : on relit var(--tx3) et on croit lire #8e9cad.
   La discretion vient maintenant du CORPS et du POIDS, pas d un voile. */
/* Deploye : une fleche seule, sans texte, collee sous le coin du bandeau —
   la marge negative lui rend la ligne qu occupait « Masquer les totaux ». */
.szbd-b{align-self:flex-end;display:inline-flex;align-items:center;justify-content:center;gap:.35rem;
  font:inherit;font-size:.6875rem;line-height:1.25;cursor:pointer;color:var(--tx3);
  background:transparent;border:0;border-radius:6px;padding:.05rem .3rem;margin:-.2rem 0 -.25rem}
.szbd-b svg{display:block;flex:0 0 auto}
.szbd-b:hover{color:var(--tx);background:var(--v08)}
.szbd-b:focus-visible{outline:1px solid var(--or);outline-offset:1px}
.szbd.szplie>.szbd-c{display:none}
.szbd.szplie>.szbd-b{align-self:stretch;justify-content:flex-start;margin:0;
  color:var(--tx2);border:1px dashed var(--v12);padding:.24rem .55rem}
`;

/* L etat, lu dans les reglages du poste AU MOMENT DE FABRIQUER LA PAGE.
   ⚠ LE `try` N EST PAS DE LA PRUDENCE DECORATIVE : `reglages.js` demande
   `app.getPath('userData')` a Electron, et les 41 bancs tournent en Node nu, ou
   `app` n existe pas. Sans lui, exiger un bandeau masquable ferait tomber tous
   les bancs qui fabriquent une fenetre. En banc, rien n est masque — et tout ce
   qui etait vrai le reste. */
const _tuilesOff = (cle) => {
  try {
    const t = require('../reglages').lire().tuilesMasquees || {};
    return !!t[String(cle || '')];
  } catch (e) { return false; }
};

/* ══ PLUS DE BANDEAUX DE TUILES DANS LES MODULES (2026-10-12, sa décision) ══════════════════════
   Ses mots : « comme le nouveau tableau de bord est maintenant dynamique, il n'y a plus lieu de garder
   aucune tuile de ce genre partout sur l'administration ». La pièce commune rend donc un bandeau VIDE —
   un seul geste pour les quelque cinquante fenêtres qui l'appellent, et la place revient aux listes.
   ⚠ SAUF LES RAPPORTS : là, les chiffres ne doublent pas le tableau de bord, ils SONT l'écran
   (Statistiques, Publicité, Comptabilité, Comptable, Impôt, Livre, Banque, Coûts IA). Ils gardent leur
   bandeau, toujours masquable. */
/* ⚠⚠ PLUS D EXCEPTION (2026-10-16, ses mots, capture des Commandes a l appui : « j avais demande de retirer ces
   cellules partout », puis « sauf dans le tableau de bord »). Les rapports aussi perdent leur bandeau ; le
   tableau de bord n appelle pas cette piece et garde ses chiffres. */
const TUILES_DE_RAPPORT = new Set([]);
const JS_TUILES = (cle) => `
var _SZBD_CLE = ${JSON.stringify(String(cle || ''))};
var _SZBD_RETIRE = ${TUILES_DE_RAPPORT.has(String(cle || '')) ? 'false' : 'true'};
var _SZBD_OFF = ${_tuilesOff(cle) ? 'true' : 'false'};
var _SZBD_MASQ = ${JSON.stringify(T('Masquer les totaux'))};
var _SZBD_AFF = ${JSON.stringify(T('Afficher les totaux'))};
var _SZBD_ECOUTE = false;

/* ⚠ TOTAUX VISIBLES, UN BOUTON DISCRET POUR LES CACHER (2026-10-02, sa
   reponse : « ne pas masquer les totaux mais mettre un bouton plus discret pour
   les cacher, et ce partout »). Deploye : une petite fleche, le mot dans
   l infobulle et le nom accessible. Replie : le TEXTE reste — une fleche seule
   sur une barre vide ne se retrouverait pas. */
var _SZBD_HAUT = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10l4-4 4 4"/></svg>';
var _SZBD_BAS = '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6l4 4 4-4"/></svg>';
function _szbdDedans(){ return _SZBD_OFF ? _SZBD_BAS + '<span>' + _SZBD_AFF + '</span>' : _SZBD_HAUT; }
function _szbdAttrs(b){
  var t = _SZBD_OFF ? _SZBD_AFF : _SZBD_MASQ;
  b.setAttribute('aria-label', t); b.setAttribute('title', t);
  b.setAttribute('aria-expanded', _SZBD_OFF ? 'false' : 'true');
}

/* Enveloppe un bandeau de tuiles. Rend TOUJOURS le bouton. */
function szTuiles(html){
  if (_SZBD_RETIRE) return '';
  szTuilesEcouter();
  var t = _SZBD_OFF ? _SZBD_AFF : _SZBD_MASQ;
  return '<div class="szbd' + (_SZBD_OFF ? ' szplie' : '') + '">'
    + '<div class="szbd-c">' + html + '</div>'
    + '<button type="button" class="szbd-b" aria-label="' + t + '" title="' + t + '"'
    + ' aria-expanded="' + (_SZBD_OFF ? 'false' : 'true') + '">'
    + _szbdDedans() + '</button></div>';
}

function szTuilesMasque(){ return _SZBD_OFF; }

/* ⚠ DELEGUE SUR document : ces ecrans se redessinent entierement a chaque
   filtre, et un ecouteur pose sur le bouton mourrait au premier redessin. */
function szTuilesEcouter(){
  if (_SZBD_ECOUTE) return;
  _SZBD_ECOUTE = true;
  document.addEventListener('click', function(e){
    var b = (e.target && e.target.closest) ? e.target.closest('.szbd-b') : null;
    if (!b) return;
    e.preventDefault();
    _SZBD_OFF = !_SZBD_OFF;
    /* ⚠ TOUS LES BANDEAUX DE LA FENETRE, PAS SEULEMENT CELUI QU ON A CLIQUE.
       Sept fenetres en portent plusieurs (Campagnes et Publicite en ont trois,
       un par onglet). Un seul etat, une seule cle : ne redessiner que le bouton
       clique aurait laisse les autres afficher le contraire de ce qui est
       enregistre, jusqu au prochain redessin. */
    var envs = document.querySelectorAll('.szbd');
    for (var i = 0; i < envs.length; i++) {
      envs[i].className = 'szbd' + (_SZBD_OFF ? ' szplie' : '');
    }
    var bs = document.querySelectorAll('.szbd-b');
    for (var j = 0; j < bs.length; j++) {
      bs[j].innerHTML = _szbdDedans();
      _szbdAttrs(bs[j]);
    }
    /* ⚠ ON N ATTEND PAS LA REPONSE. L ecran a deja bouge ; si l ecriture
       echoue, le pire est que le bandeau revienne a la prochaine ouverture —
       et faire patienter quelqu un devant un repli de tuiles serait absurde. */
    try {
      if (window.szPont && window.szPont.tuilesMasquer) {
        window.szPont.tuilesMasquer(_SZBD_CLE, _SZBD_OFF);
      }
    } catch (er) {}
  });
}
`;

/* ══ LES FINITIONS ════════════════════════════════════════════════════════
   Ce bloc ne redessine rien : il pose ce qui MANQUAIT, et chaque regle est ici
   parce qu un releve du socle a montre son absence — pas parce qu elle fait
   partie d une liste de bonnes pratiques.

   ⚠ CE QUI EXISTAIT DEJA N EST PAS REFAIT. Le socle a ses squelettes
   (.sz-squel, avec miroitement et rail), son entree en fondu (sz-parait), ses
   etats vides et son respect de prefers-reduced-motion. Doubler tout ca aurait
   donne deux verites sur le meme element, et c est la plus forte qui aurait
   gagne — au hasard de l ordre des fichiers.

   ⚠ APPENDU EN DERNIER, DONC GAGNANT. C est voulu pour le focus et le survol,
   qui doivent valoir partout ; c est pour cette raison exacte que les couleurs
   litterales des fenetres sont ecrasees par CSS_THEMES (voir #129). On ne
   redefinit ici AUCUN role de couleur — uniquement des etats d interaction.

   ⚠ AUCUN ACCENT GRAVE ICI, meme en commentaire : ce bloc est un litteral de
   gabarit, et le premier accent grave le referme. Quatrieme rappel du projet. */
const CSS_FINITIONS = `
:root{
  /* Les durees et la courbe, nommees UNE fois. Elles etaient ecrites en dur a
     onze endroits, avec sept valeurs differentes — ce qui se voit : deux
     elements voisins ne repondaient pas au meme rythme. */
  --sz-vite:.12s; --sz-moyen:.2s; --sz-ample:.34s;
  --sz-courbe:cubic-bezier(.2,.7,.3,1);
}

/* ── 1. L ANNEAU DE FOCUS ──────────────────────────────────────────────────
   Le socle n en avait QU UN, sur le bouton de repli des blocs. Partout
   ailleurs, se deplacer au clavier ne montrait rien.
   ⚠ :focus-visible, PAS :focus — sinon chaque clic de souris laisse un anneau
   derriere lui, et on finit par retirer la regle entiere. */
a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,
textarea:focus-visible,summary:focus-visible,[tabindex]:focus-visible{
  outline:2px solid var(--sz-accent);outline-offset:2px;border-radius:6px}
button:focus:not(:focus-visible),a:focus:not(:focus-visible){outline:none}
/* (2026-12-02, sa demande : « des champs à double survol, pas beau ») Un champ de SAISIE s'allume déjà par sa bordure
   d'accent et sa lueur ; l'anneau de focus clavier s'y ajoutait, deux pixels plus loin — deux cadres l'un dans l'autre.
   Les champs texte gardent la seule bordure ; cases, boutons et liens gardent leur anneau. Et quand c'est une BANDE qui
   porte le champ (.saisie, recherche…), c'est elle seule qui s'allume. */
input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]):focus-visible,
select:focus-visible,textarea:focus-visible{outline:none}
:is(.saisie,.rf-rch,.rch,.mv-cm,.scan) :is(input,textarea,select):is(:focus,:focus-visible){outline:none!important;box-shadow:none!important}

/* ── 2. LES CHIFFRES D ARGENT S ALIGNENT ───────────────────────────────────
   Sans tabular-nums, le 1 est plus etroit que le 8 : une colonne de montants
   ondule, et l oeil ne peut plus comparer deux lignes sans les lire. C est le
   detail le moins visible et le plus utile d un ecran de comptabilite. */
td.dr,th.dr,.sol,.mnt,.montant,.prix,.tuile .v{font-variant-numeric:tabular-nums}

/* ── 3. LE SURVOL DES LIGNES, DANS LES DEUX MODES ──────────────────────────
   Il n existait QU EN MODE JOUR (html.jour tbody tr:hover). La nuit, passer sur
   une ligne de tableau ne repondait rien — sur des ecrans qui sont presque tous
   des tableaux.
   ⚠ On teinte le FOND, jamais le texte : la couleur du texte est ce que le banc
   de contraste mesure, et la deplacer au survol creerait une paire que personne
   ne regarde. Le survol du 2026-09-17 etait deja pire que le repos (2,28). */
tbody tr{transition:background var(--sz-vite) linear}
tbody tr:hover>td{background:var(--v05)}

/* ── 4. LA CARTE REPOND, SANS SE SOULEVER ──────────────────────────────────
   ⚠ PAS D ELEVATION AU SURVOL SUR TOUTES LES CARTES : la plupart ne sont pas
   cliquables, et une ombre qui grandit sous le curseur promet une action qui
   n existe pas. On ne bouge que la bordure — assez pour dire << je suis une
   piece >>, pas assez pour dire << clique-moi >>. */
.carte{transition:border-color var(--sz-moyen) var(--sz-courbe)}
.carte:hover{border-color:var(--v14)}

/* ── 5. LE BOUTON S ENFONCE ────────────────────────────────────────────────
   Un bouton qui ne bouge pas sous le doigt laisse douter que le clic a pris —
   et l on clique deux fois. Sur un bouton qui facture un appel, c est cher.
   ⚠ PAR LA PROPRIETE translate, JAMAIS PAR transform (2026-10-16). Un bouton
   centre par transform:translateY(-50%) (les fleches de la visionneuse des
   photos) PERDAIT son centrage sous le doigt : transform remplace transform,
   la fleche tombait de la moitie de sa hauteur puis remontait en glissant.
   translate se compose avec transform : il ne remplace rien. */
button{transition:background var(--sz-vite) linear,
  border-color var(--sz-vite) linear,translate var(--sz-vite) var(--sz-courbe)}
button:active:not(:disabled){translate:0 1px}

/* ── 6. LE DEFILEMENT DOUX ─────────────────────────────────────────────────
   Un saut d ancre instantane fait perdre le fil : on ne sait pas si la page a
   bouge ou si elle a change. */
html{scroll-behavior:smooth}

/* ── 7. ET TOUT CECI S ARRETE SI LA PERSONNE L A DEMANDE ───────────────────
   ⚠ Le socle respectait deja prefers-reduced-motion pour ses animations ; les
   regles POSEES ICI doivent s y ranger aussi, sinon on rouvre le trou qu il
   avait ferme. Le focus, lui, RESTE : ce n est pas du mouvement, c est ce qui
   dit ou l on est. */
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  .carte,button,tbody tr{transition:none!important}
  button:active:not(:disabled){translate:none}
}
`;

/* ══ LE PIED DE LISTE ═════════════════════════════════════════════════════
   Le defaut mesure par `banc-zones-mortes` : sur presque tous les ecrans, une
   carte de trois lignes flotte au-dessus d un trou pleine largeur qui descend
   jusqu en bas — 1100 x 567 px sur `fournisseurs`, 75 % de l ecran.

   ⚠⚠ ON N ETIRE PAS LA CARTE POUR REMPLIR. C est la correction evidente, et
   elle est mauvaise : une carte vide de 1100 x 567 est PIRE qu une page vide,
   parce qu elle promet un contenu qui n arrive pas. Le vide honnete vaut mieux
   que le vide encadre.

   ➡ CE QUI MANQUE VRAIMENT, ce n est pas du remplissage : c est de savoir que
   LA LISTE EST FINIE. Devant trois lignes et six cents pixels de rien, l oeil
   ne sait pas s il a tout vu ou si le chargement s est arrete. Le pied de
   liste repond a cette question-la, et il porte les gestes suivants pendant
   qu il y est — la ou le regard tombe.

   ⚠ LE SOCLE DONNE LA FORME, LA FENETRE DONNE LES MOTS. Aucun texte francais
   n est ecrit ici : la fenetre passe ses propres chaines, deja traduites par
   son T(). Poser du texte dans le socle creerait une dette de langue dans un
   fichier que 102 fenetres partagent.

   ⚠ AUCUN ACCENT GRAVE : litteral de gabarit. */
const CSS_PIED = `
.sz-pied{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap;
  margin:.85rem .15rem 0;padding-top:.8rem;position:relative;
  font-size:.79rem;color:var(--tx2)}
/* Le trait qui FERME la liste. Il ne barre rien : il est au-dessus du pied,
   pas dans le texte — la faute signalee le 2026-09-09 sur le Studio. */
.sz-pied::before{content:"";position:absolute;top:0;left:0;right:0;height:1px;
  background:var(--v10)}
.sz-pied .cpt{white-space:nowrap;font-variant-numeric:tabular-nums}
.sz-pied .gestes{margin-left:auto;display:flex;align-items:center;gap:.45rem;
  flex-wrap:wrap}
/* ⚠ Le pied n entre PAS en fondu comme les cartes : il arrive avec la liste
   qu il ferme, et le voir paraitre une fraction de seconde apres elle donnerait
   l impression que quelque chose charge encore. C est exactement le doute que
   ce bloc existe pour lever. */
.sz-pied{animation:none}
`;

/* ══ LA PLEINE HAUTEUR ════════════════════════════════════════════════════
   Sa demande du 2026-09-19, capture a l appui : << je veux que les tableaux
   soient jusqu en bas dans chacun des modules >>.

   MESURE AVANT DE CORRIGER — la bande morte au bas de la fenetre :
       clients      446 px        commandes     12 px
       produits     410 px        inventaire    36 px
   ➡ Deux ecrans sur quatre n ont DEJA presque aucun vide. La difference n est
   donc pas le socle : `commandes` et `inventaire` portent une mise en page
   PLEINE HAUTEUR ecrite chez eux, les autres laissent leur carte se
   dimensionner sur son contenu — et une liste de trois lignes s arrete a trois
   lignes, quelle que soit la fenetre.

   ⚠⚠ LE PATRON QUI MARCHE EXISTAIT DEJA DANS LE DEPOT. On ne l invente pas :
   on le REMONTE ici pour qu il ait UNE definition, au lieu d etre recopie dans
   vingt fenetres ou il finirait par diverger d une a l autre.

   ── COMMENT UNE FENETRE L ADOPTE ───────────────────────────────────────────
     <div class="corps plein">          le corps ne defile plus lui-meme
       <div class="barreoutils">…       (hauteur naturelle)
       <div class="carte plein">        prend tout le reste
         <div class="liste">…</div>     c est ELLE qui defile
         <div class="pagi">…</div>      reste visible, en bas de la carte
   ⚠ TROIS CLASSES, ET IL LES FAUT TOUTES LES TROIS. Sans `plein` sur le corps,
   le corps defile et la carte ne sait pas jusqu ou s etendre ; sans `liste`,
   c est la carte entiere qui deborde et la pagination sort de l ecran.

   ⚠ ON NE TOUCHE PAS AU `.corps` ORDINAIRE. Beaucoup de fenetres sont des
   FORMULAIRES qui doivent defiler en entier : leur imposer `overflow:hidden`
   couperait le bas de leur contenu. L adoption est donc un choix, ecran par
   ecran, et jamais une regle qui s applique toute seule.

   ⚠ AUCUN ACCENT GRAVE : litteral de gabarit. */
const CSS_HAUTEUR = `
.corps.plein{overflow:hidden;display:flex;flex-direction:column;min-height:0}
.corps.plein>*{flex:0 0 auto}
.corps.plein>.carte.plein{flex:1 1 auto;display:flex;flex-direction:column;min-height:0}
/* ⚠ DEUX FORMES, ET IL FAUT LES DEUX. Certains ecrans posent une TABLE dans une
   carte (clients, produits) ; d autres alignent des LIGNES RICHES sans carte du
   tout (retours, ramassages). La zone defilante peut donc etre fille de la
   carte OU du corps — n en couvrir qu une laisserait la moitie des ecrans sans
   correction, et le defaut ne se verrait qu ecran par ecran. */
/* ➡ 2026-10-12 : CES LISTES NE DEFILENT PLUS — elles sont mises en PAGES par JS_PAGES (sa regle :
   << aucun scroll bar dans l application >>). Meme selecteur des deux cotes : voir _SZ_PG_AUTO. */
.carte.plein>.liste,.corps.plein>.liste{flex:1 1 auto;min-height:0;overflow:hidden}
.carte.plein>.sz-pages,.corps.plein>.sz-pages{flex:0 0 auto}
/* Une liste de lignes riches garde son espacement entre les lignes. */
.corps.plein>.liste{display:flex;flex-direction:column;gap:.55rem}
.corps.plein>.liste.sz-pg-court,.corps.plein>.carte.plein.sz-pg-court,.carte.plein.sz-pg-court>.liste.sz-pg-court{flex:0 1 auto!important}
.corps.plein>.liste.sz-pg-court,.corps.plein>.carte.plein.sz-pg-court{margin-bottom:auto!important}
/* La pagination reste COLLEE au bas de la carte, jamais emportee par le
   defilement : c est elle qui dit ou l on en est. */
.carte.plein>.pagi{flex:0 0 auto}
`;

/* ══ LES TRANSITIONS ══════════════════════════════════════════════════════
   Ce que le mouvement doit faire ici : dire qu une chose VIENT D ARRIVER, et
   ou elle se range. Rien de plus. Une interface de gestion n est pas une page
   de presentation — on y passe des heures, et une animation qu on subit dix
   fois par minute devient une lenteur.

   ⚠⚠ ON ENTRE PAR UNE TRANSITION, PAS PAR UNE ANIMATION, ET C EST LE POINT.
   Le socle avait deja << animation:sz-parait .28s ease-out both >>. Le mot
   << both >> tient l ETAT DE DEPART tant que l animation n a pas commence —
   donc opacity 0. Sous temps virtuel elle ne commence pas toujours : le banc
   de contraste au rendu a vu un voile et ECARTE 30 des 32 elements d accueil,
   en se declarant content. Une transition avec @starting-style n a pas d etat
   retenu : si rien ne la declenche, l element est a sa valeur normale.
   ➡ Le meme effet a l oeil, et le banc voit ce qu il doit voir.

   ⚠ Chromium 126 (Electron 31.7.7) : @starting-style demande 117+, les
   transitions de vue 111+. Mesure faite, pas supposee.

   ⚠ AUCUN ACCENT GRAVE ICI : litteral de gabarit. */
const CSS_REFONTE = `
/* ══ LA REFONTE VISUELLE, COMMUNE A TOUTES LES FENETRES (2026-09-25) ═════════
   Sa demande : << continue la refonte visuelle comme tu as fait a l inventaire,
   mais on doit reviser tous les modules au complet >>. L Inventaire avait ete
   refait a la main (voir .gp dans inventaire.js) ; cent fenetres ne se refont
   pas une par une sans diverger. Cette couche porte ce qu elles PARTAGENT.
   ➡ LES REGLES, les memes qu a l Inventaire :
     . pas un tableur : de l air dans les lignes, pas de quadrillage ;
     . la bande d en-tete des tableaux RESTE — elle a ete DEMANDEE le 2026-09-04
       (voir plus haut << LA BANDE D EN-TETE DES TABLEAUX >>) — mais arrondie ;
     . une couleur = un sens : l or pour l onglet actif, rien de decoratif.
   ⚠ POURQUOI EN DERNIER : ce bloc est ajoute APRES toutes les autres feuilles du
   socle, elles-memes ajoutees apres celle de chaque fenetre. A specificite egale
   il l emporte donc sur les regles GENERIQUES d une fenetre (thead th, tbody td)
   — et une fenetre qui a une regle PLUS PRECISE (.grille tbody td...) garde la
   sienne : c est voulu, ce sont ses cas particuliers.
   ⚠ border-collapse:separate + border-spacing:0 : meme dessin qu en collapse
   pour des bordures du haut seulement, mais les coins arrondis deviennent
   possibles. Une fenetre qui quadrille chaque cellule verrait ses traits
   doubler : a surveiller a la planche-contact.
   ⚠ AUCUN ACCENT GRAVE DANS CE BLOC : il vit dans un litteral de gabarit. */
/* ⚠⚠ 2e PASSE, LE MEME JOUR — << je ne vois pas ou tu as applique la meme
   refonte que l inventaire, je veux vraiment que tu le fasses partout >>. La
   1re passe (lignes aerees, bande arrondie) etait trop discrete pour se voir.
   ➡ LA SIGNATURE DE L INVENTAIRE, TELLE QUELLE (voir .gp dans inventaire.js) :
     chaque ligne est une CARTE espacee, arrondie, a peine plus claire que le
     fond ; l en-tete n est plus une bande mais un intitule discret. La bande
     demandee le 2026-09-04 cede donc la place au dessin qu il a approuve pour
     l Inventaire et veut partout.
   ⚠ Les etats de ligne des fenetres (tr.a, tr.attente...) restent visibles : la
   carte est TRANSLUCIDE (--v03) et se pose par-dessus la teinte de la ligne.
   ⚠ La pagination Auto compte l espace entre les cartes (szAutoPagination). */
table{border-collapse:separate;border-spacing:0 6px}
thead th{background:var(--f-carte);padding:.3rem .8rem .1rem;font-size:.6875rem;letter-spacing:.08em;
  color:var(--tx3);border-bottom:0}
/* ⚠ LA CARTE SE DESSINE PAR SON CONTOUR, PAS PAR UN FOND : un fond --v03 changeait
   la surface sous TOUS les textes des tableaux, et le banc des contrastes les a
   tous revus comme des couples neufs (la dette declaree portait sur l ancienne
   surface). Le contour arrondi garde le dessin de l Inventaire sans deplacer une
   seule couleur de texte. Le survol, lui, eclaire la carte. */
tbody td{padding:.62rem .8rem;border-top:1px solid var(--v08);
  border-bottom:1px solid var(--v08);transition:background .13s,border-color .13s}
tbody td:first-child{border-left:1px solid var(--v08);border-radius:11px 0 0 11px}
tbody td:last-child{border-right:1px solid var(--v08);border-radius:0 11px 11px 0}
tbody td:only-child{border-radius:11px}
tbody tr:hover>td{background:var(--v06);border-color:rgba(var(--or-rgb),.35)}
th:first-child,td:first-child{padding-left:.9rem}
th:last-child,td:last-child{padding-right:.9rem}
/* En jour, la bande beige de l en-tete s efface aussi : meme dessin qu en nuit. */
html.jour thead th{background:var(--f-carte)}
/* Les feuilles de document (etat de compte, facture) restent des DOCUMENTS :
   pas de cartes sur le papier. */
.feuille table,.papier table{border-collapse:collapse;border-spacing:0}
.feuille tbody td,.papier tbody td{background:transparent;border-left:0;border-right:0;border-radius:0;
  border-top:1px solid #e3e0d8;border-bottom:0}
.carte{border-radius:14px}
/* 3e PASSE (2026-09-25, << continue la refonte en te basant sur l inventaire,
   partout ou cela peut s appliquer >>) : les tuiles, pastilles, champs et
   boutons prennent les mesures de l Inventaire. */
.tuile{border-radius:13px;padding:.75rem .95rem}
/* LA TUILE CHOISIE SE VOIT (2026-09-29). Dix fenetres filtrent en cliquant une
   tuile (Retours, Clients, Avis, Coupons...) et posent << .on >> sur la tuile
   active — mais la reprise de jour (html.jour .tuile{border-color}) l ecrasait :
   le filtre en cours ne se voyait plus. Un contour or, dans les deux modes. */
.tuile.on,html.jour .tuile.on{border-color:rgba(var(--or-rgb),.9);box-shadow:inset 0 0 0 1px rgba(var(--or-rgb),.6)}
html.jour .tuile.on{border-color:#a8804e;box-shadow:inset 0 0 0 1px rgba(168,128,78,.55)}
.tuile .lbl{font-size:.76rem;font-weight:600;text-transform:none;letter-spacing:0;color:var(--tx2)}
.tuile .val{font-size:1.6rem;font-weight:800;line-height:1.15;margin:.2rem 0 .1rem}
/* ⚠ LES DEUX AUTRES NOMS DU MEME OBJET (2026-09-25). La tuile a derive en
   chemin : .lbl/.val/.sub ici, .k/.v/.z dans Newsletter, Publicite et la fiche
   client, .stat/.l/.v dans Sauvegarde, Incidents et Journaux. Les regles
   ci-dessus ne voyaient que le premier nom — les deux autres gardaient les
   capitales et la Georgia de l ancien dessin. */
.tuile .k,.stat .l{font-size:.76rem;font-weight:600;text-transform:none;letter-spacing:0;color:var(--tx2)}
.tuile .v,.stat .v{font-family:inherit;font-size:1.6rem;font-weight:800;line-height:1.15;margin:.2rem 0 .1rem}
.tuile .z{font-size:.72rem;color:var(--tx3)}
/* ⚠ LES TITRES DE CARTE EN PHRASE (2026-09-25). Quarante-sept fenetres
   ecrivaient << .carte h2 >> en petites capitales grises espacees : c est ce
   qui donnait aux fiches (client, retour, commande, produit) leur air de
   formulaire administratif. Comme a l Inventaire : le titre tel qu il est
   ecrit, en gras, dans l encre du texte. */
.carte h2{text-transform:none;letter-spacing:0;font-size:.95rem;font-weight:700;color:var(--tx)}
/* ⚠ ET LES h3 (2026-09-26) : la regle ci-dessus ne voyait que h2. Quarante
   fenetres gardaient la Georgia sur les titres de leurs boites et voiles
   (.boite h3, .voile h3, .sur .tt h3) et de quelques cartes — la seule police
   a empattements restee dans l application, apres son retrait des titres de
   fenetre et des chiffres. SEULE LA FAMILLE change : ni la taille ni la
   couleur, donc aucun couple de contraste ne bouge. Memes selecteurs que les
   fenetres, donc meme specificite : ce bloc, pose en dernier, l emporte. */
.carte h3,.boite h3,.voile h3,.sur .tt h3{font-family:inherit}
/* ⚠ LES CHAMPS (2026-09-26, sa demande : « tu dois ameliorer les champs aussi »,
   capture de Telephonie). Trente fenetres de reglages dessinent leurs champs par
   la meme piece .ch — 8 px d arrondi, bordure pale, etiquette maigre : l air
   d un formulaire d avant la refonte. Aux mesures de la barre de recherche de
   l Inventaire : plus hauts, 10 px, bordure nette qui s eclaire au survol,
   anneau d or a la mise au point, etiquette en gras discret.
   ⚠ NI LE FOND NI L ENCRE ne changent : chaque fenetre garde les siens, donc
   aucun couple de contraste ne bouge. Le :not(...) laisse cases, curseurs et
   pipettes a leur dessin natif — et donne a ces regles la specificite qu il
   faut pour passer devant celles, generiques, des fenetres. */
.ch label{font-size:.76rem;font-weight:600;margin-bottom:.3rem}
.ch input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),.ch select,.ch textarea,.champ input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),.champ select,.champ textarea{
  min-height:2.4rem;border-radius:10px;border-width:1px;border-style:solid;border-color:var(--v14);
  padding:.45rem .7rem;font-size:.85rem;transition:border-color .15s,box-shadow .15s}
/* 3,2 rem = trois lignes : assez pour ecrire (verifier-mise-en-page refuse la
   fente de deux lignes), pas assez pour pousser le formulaire hors de la
   fenetre — 4,2 rem faisait defiler Telephonie et d autres (sonde, 2026-09-26). */
.ch textarea,.champ textarea{min-height:3.2rem;line-height:1.45}
.ch input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):hover:not(:disabled),.ch select:hover:not(:disabled),.ch textarea:hover:not(:disabled),.champ input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):hover:not(:disabled),.champ select:hover:not(:disabled),.champ textarea:hover:not(:disabled){border-color:var(--v16)}
.ch input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):focus,.ch select:focus,.ch textarea:focus,.champ input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):focus,.champ select:focus,.champ textarea:focus{outline:none;border-color:var(--or);box-shadow:0 0 0 3px rgba(var(--or-rgb),.18)}
html.jour .ch input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),html.jour .ch select,html.jour .ch textarea,html.jour .champ input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),html.jour .champ select,html.jour .champ textarea{border-color:rgba(15,23,42,.16)}
html.jour .ch input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):focus,html.jour .ch select:focus,html.jour .ch textarea:focus,html.jour .champ input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):focus,html.jour .champ select:focus,html.jour .champ textarea:focus{border-color:#a8864f;box-shadow:0 0 0 3px rgba(168,134,79,.2)}
/* (2026-10-25, audit) LE CHAMP MANQUANT RESTE ROUGE. Assist.pointer pose .manque, mais
   input.manque (0,1,1) perdait contre les règles ci-dessus (0,5,1 à 0,7,2) : « Remplissez ce
   champ » ne désignait jamais le champ. !important parce que le champ pointé a AUSSI le
   foyer (:focus). Champs seulement : des fenêtres ont des <div class="manque">. */
input.manque,select.manque,textarea.manque{border-color:#f87171!important;box-shadow:0 0 0 2px rgba(248,113,113,.25)!important}
html.jour input.manque,html.jour select.manque,html.jour textarea.manque{border-color:#c0392b!important;box-shadow:0 0 0 2px rgba(192,57,43,.18)!important}
/* ══ LES FINITIONS DE LA REFONTE FINE (2026-09-26) ═══════════════════════
   Sa demande : « la refonte, c est partout, et ameliore le visuel dans les
   moindres details ». Les pieces que TOUTES les fenetres partagent, reprises
   une fois ici. ⚠ GEOMETRIE ET ACCENTS SEULEMENT : aucune encre, aucun fond
   de texte ne change, donc aucun couple de contraste ne bouge. */
/* Le petit bouton (70 fenetres) : une hauteur, un arrondi, un poids — et son
   icone alignee sur le texte au lieu de flotter au-dessus de la ligne. */
button.mini,.mini{display:inline-flex;align-items:center;justify-content:center;gap:.35rem;
  min-height:1.9rem;padding:.25rem .7rem;border-radius:9px;font-size:.76rem;font-weight:600;
  line-height:1.2;white-space:nowrap;transition:background-color .15s,border-color .15s}
/* Cases et boutons radio : la teinte de l application, pas le bleu du systeme. */
input[type=checkbox],input[type=radio]{accent-color:var(--or);cursor:pointer}
html.jour input[type=checkbox],html.jour input[type=radio]{accent-color:#a8864f}
/* ⚠ EN JOUR, LES CONTROLES NATIFS SE DESSINAIENT EN NUIT : la racine porte
   color-scheme:dark (jetons de nuit) et le theme de jour ne le relevait que pour
   <select>. Une case NON cochee sortait en carre noir, un calendrier en sombre
   (vu le 2026-09-26 sur Automatisations). */
html.jour input,html.jour textarea{color-scheme:light}
/* La liste deroulante d un formulaire : un chevron dessine, a la meme place
   dans toutes les fenetres, plutot que celui du systeme qui change de taille
   avec l echelle d affichage. */
.ch select,.champ select{-webkit-appearance:none;appearance:none;padding-right:2rem;
  background-image:url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right .7rem center;background-size:12px}
/* Les aides, notes et avis : un interligne qui se lit, des coins de la meme
   famille que les cartes. */
.aide{line-height:1.45}
.ch .aide{margin-top:.3rem}
.note,.avis{border-radius:10px;line-height:1.5}
/* Les etiquettes de champ EN PHRASE, comme a l Inventaire. Trois pieces les
   ecrivaient en petites capitales espacees (label.champ .lbl dans huit
   fenetres, .champ label dans trois, .ch label de la fiche client). */
label.champ .lbl,.champ label,.ch label,.champ .lbl,.form .champ .lbl,.lbl,.dossier .dk{text-transform:none;letter-spacing:0;font-weight:600}
/* Et les autres etiquettes : intertitres de groupe (.grpH, .vgrp) et cles des
   grilles cle-valeur des boites (Avis, Messagerie, Photos, Ramassages,
   Securite). ⚠ PAS les en-tetes de colonnes : l Inventaire les garde en
   capitales, c est le modele. */
.grpH,.vgrp,.fgr .lbl,.recap dt,.boite .grille .l,.boite .champs .l,.slot .lbl{text-transform:none;letter-spacing:0;font-weight:600}
/* La Georgia qui restait : des titres de fenetres qui la reecrivaient par-dessus
   le socle. ⚠ PAS Marque, Gabarits, Affichage client ni l apercu de Pages : la,
   c est la typographie de la BOUTIQUE qu on montre, et elle doit y rester. */
.carte h2,.entete h2,.pop .titre,.pas h4,.pnt h2,.szbr-boite h3{font-family:inherit}
/* Le bandeau « lecture seule » (.ro, recopie dans une trentaine de fenetres) :
   une ligne mince, pas un encadre — il poussait les formulaires hors de la
   fenetre (sonde des debordements, 2026-09-26). */
.ro{margin-top:.45rem;padding:.28rem .7rem;font-size:.76rem}
/* L etat d un secret sous son champ : pastille + fin en code, sur une ligne. */
.ch .etat{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap;margin-top:.35rem}
/* Le titre de section (.stitre, cinq fenetres) : celui des cartes de
   l Inventaire — en phrase, en gras, dans l encre du texte — et non plus un
   petit libelle bleute. */
.carte .stitre{font-size:.95rem;font-weight:700;color:var(--tx);letter-spacing:0;text-transform:none;margin:0 0 .65rem}
/* ⚠ LA BARRE D ETAPES DES ASSISTANTS (2026-09-25, sa demande : « refaire aussi
   les fenetres comme ajout de produit, detail de commande »). Une seule piece,
   .pas (Assist, plus haut), sert tous les assistants : la refaire ICI relooke
   Produit, Retour, Preparation, Caisse d un coup. Pastilles arrondies aux
   mesures de la barre d outils ; le numero dans un rond — or pour l etape en
   cours, vert une fois faite. Le crochet data-etape ne change pas.
   ⚠ ET LES ETAPES EN <span> (2026-09-26) : Expedition montre ses etapes sans
   qu on les clique — la meme piece, sans bouton, doit avoir le meme dessin. */
.pas{gap:.4rem;padding:.6rem 1.1rem}
.pas button,.pas > span{display:inline-flex;align-items:center;gap:.5rem;height:2.3rem;padding:0 .85rem 0 .4rem;
  border-radius:99px;border:1px solid var(--v10);background:var(--f-0f1826);color:var(--tx-gris2);font-size:.8rem}
.pas .n{display:inline-flex;align-items:center;justify-content:center;width:1.55rem;height:1.55rem;
  min-width:0;border-radius:99px;background:var(--v08);font-weight:800;font-size:.74rem}
.pas button.on,.pas > span.on{background:rgba(var(--or-rgb),.14);border-color:rgba(var(--or-rgb),.55);color:var(--tx-or2);font-weight:700}
/* Une seule ligne, toujours (Assist.ajusterFil) : resserrée, puis les étapes non courantes en numéro seul. */
#pas.pas{flex-wrap:nowrap;overflow:hidden}
#pas.pas.serre{gap:.25rem;padding-left:.8rem;padding-right:.8rem}
#pas.pas.serre button{padding:0 .6rem 0 .3rem;gap:.35rem;font-size:.75rem}
#pas.pas.court button:not(.on) .t{display:none}
#pas.pas.court button:not(.on){padding:0 .3rem}
.pas button.on .n,.pas > span.on .n{background:var(--or);color:#17202c}
.pas button.fait,.pas > span.fait{color:var(--tx-ok)}
.pas button.fait .n,.pas > span.fait .n{background:rgba(34,197,94,.18)}
html.jour .pas button,html.jour .pas > span{background:#fff;border-color:rgba(15,23,42,.12);color:#414e66}
html.jour .pas button.on,html.jour .pas > span.on{background:rgba(var(--or-rgb),.2);border-color:rgba(140,100,45,.45);color:#5c451c}
html.jour .pas button.fait,html.jour .pas > span.fait{color:#326a49}
.stat{background:var(--f-carte);border-color:var(--v07);border-radius:13px}
.pill{font-size:.72rem;font-weight:600;padding:.18rem .6rem}
button{border-radius:9px}
input,select,textarea{border-radius:9px}
/* Les onglets : l actif en or, les autres a plat — comme l Inventaire. Les
   fenetres nomment l actif << on >> ou << actif >> : les deux sont couverts. */
.onglets button{border-radius:9px}
.onglets button.on,.onglets button.actif{background:var(--or);border-color:var(--or);color:#17202c;font-weight:700}
/* ⚠ CE QUI EST DANS L ONGLET ACTIF SUIT SA COULEUR. Le banc des contrastes l a
   refuse a la premiere construction : un sous-titre gris (Studio, << A choisir >>)
   tombait a 1,19 sur l or, une coche verte a 1,44, et les pastilles << A faire >>
   et << ✓ >> du Profil passaient sous 4,5 en jour. Sur un onglet choisi, le texte
   et ses pastilles prennent l encre de l onglet ; la pastille garde sa forme. */
.onglets button.on *,.onglets button.actif *{color:inherit!important}
/* ⚠ !important, ET SEULEMENT ICI : les fenetres ont leurs propres regles, plus
   precises (Studio .ong.on .oe, Profil .pill en jour), qui gagnaient. Sur un
   fond d or, AUCUNE encre de fenetre n est lisible : celle de l onglet doit
   passer toujours. */
.onglets button.on .pill,.onglets button.actif .pill{background:rgba(23,32,44,.14);border-color:transparent}
/* Le mode jour : html.jour button repeint TOUT bouton en boite blanche, onglets
   compris (vu a l Inventaire). L actif prend l accent du jour. */
/* ══ LES BRIQUES DE L INVENTAIRE, POUR LES MODULES REFAITS (2026-09-25) ═════
   Sa remarque, en 6.18 : << tu n as pas ameliore les autres modules comme tu as
   fait a l inventaire, je ne vois pas de difference >>. Il a raison : une couche
   de style ne change pas le CONTENU d un ecran, et c est le contenu qui fait
   l Inventaire. Chaque module est donc refait, un par un, avec CES briques —
   les memes partout, pour que les ecrans refaits se ressemblent entre eux :
     rf-prod / rf-av / rf-nom / rf-sous / rf-code : la cellule principale riche
       (pastille a l initiale, nom en gras, sous-ligne grise) ;
     rf-pill (+ vert, ambre, rouge, bleu) : la pastille d etat a point — une
       couleur = un sens ;
     rf-tb / rf-rch / rf-jet / rf-droite : la barre d outils sur UNE ligne, la
       recherche a loupe, les filtres en pastilles. */
.rf-prod{display:flex;align-items:center;gap:.75rem;min-width:0}
.rf-av{width:2.4rem;height:2.4rem;flex:0 0 auto;border-radius:99px;display:flex;align-items:center;
  justify-content:center;font-weight:800;font-size:.86rem;background:var(--v06);border:1px solid var(--v08);color:var(--tx-gris2)}
.sz-vig{position:relative;overflow:hidden}
.sz-vig>b{font-weight:800}
.sz-vig>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#fff;border-radius:inherit}
.sz-vig.a-photo{border-color:var(--v12);background:#fff}
/* EN COMPACT : un point a la couleur de la categorie, cerne d un halo de la meme teinte — sobre, lisible. */
.compacte .sz-vig{width:.62rem!important;height:.62rem!important;min-width:0!important;border:0!important;padding:0!important;
  border-radius:99px!important;background:var(--cc,#8a94a6)!important;box-shadow:0 0 0 3px color-mix(in srgb,var(--cc,#8a94a6) 22%,transparent);
  margin:0 .25rem 0 .2rem;align-self:center}
.compacte .sz-vig>img,.compacte .sz-vig>b{display:none}
.rf-nom{font-size:.93rem;font-weight:700;color:var(--tx)}
.rf-sous{display:flex;align-items:center;gap:.4rem;font-size:.74rem;color:var(--tx2);margin-top:.12rem;flex-wrap:wrap}
.rf-code{font-family:ui-monospace,monospace;font-size:.72rem;color:var(--tx2)}
.rf-pill{display:inline-flex;align-items:center;gap:.4rem;font-size:.72rem;font-weight:600;padding:.22rem .65rem;
  border-radius:99px;background:var(--v05);color:var(--tx2);white-space:nowrap}
.rf-pill::before{content:"";width:6px;height:6px;border-radius:99px;background:currentColor}
.rf-pill.vert{background:rgba(34,197,94,.14);color:var(--tx-ok)}
.rf-pill.ambre{background:rgba(245,158,11,.16);color:var(--tx-att)}
.rf-pill.rouge{background:rgba(239,68,68,.16);color:var(--tx-err)}
.rf-pill.bleu{background:rgba(96,165,250,.14);color:var(--tx-bleu)}
html.jour .rf-pill.vert{color:#326a49}
html.jour .rf-pill.ambre{color:#806112}
html.jour .rf-pill.rouge{color:#984545}
html.jour .rf-pill.bleu{color:#44607e}
.rf-mont{font-size:1rem;font-weight:800;white-space:nowrap}
.rf-tb{display:flex;align-items:center;gap:.4rem;flex-wrap:nowrap}
.rf-tb > *{flex:0 0 auto;white-space:nowrap}
.rf-rch{display:flex;align-items:center;gap:.5rem;flex:1 1 14rem;min-width:9rem;max-width:22rem;height:2.4rem;
  padding:0 .7rem;background:var(--f-0f1826);border:1px solid var(--v14);border-radius:10px;color:var(--tx2)}
.rf-rch:focus-within{border-color:var(--or)}
.rf-rch svg{width:17px;height:17px;flex:0 0 auto}
.rf-rch input{border:0!important;background:transparent!important;padding:0!important;height:100%;width:100%;
  max-width:none!important;outline:none;font-size:.88rem}
.rf-tb .rf-jet{height:2.4rem;padding:0 .75rem;border-radius:10px;font-size:.8rem;background:var(--f-0f1826);
  border:1px solid var(--v10);color:var(--tx-gris2)}
.rf-tb .rf-jet.on{background:rgba(var(--or-rgb),.14);border-color:rgba(var(--or-rgb),.55);color:var(--tx-or2);font-weight:700}
.rf-droite{margin-left:auto;display:flex;gap:.4rem;align-items:center}
html.jour .onglets button{background:transparent;border-color:transparent;color:#414e66}
/* LE CADENAS DE VERROU AUX MESURES DE LA REFONTE (demande du 2026-09-25 :
   << pas assez gros, pas conforme >>). Meme facture que rf-pill : fond plein,
   pas de contour, texte gras plus grand, cadenas plus grand. Ambre pour une
   fiche tenue par un collegue (attente) ; le BLEU d information pour soi-meme,
   comme rf-pill.bleu (l or translucide se lisait gris sur ce fond).
   Place ICI, en dernier : il passe devant la reprise de theme (.cad.mine)
   et les regles locales (tableau.js). */
.cad{gap:.4em;margin-left:.5em;padding:.26rem .72rem .26rem .58rem;border:0;border-radius:99px;
  font-size:.78rem;font-weight:700;line-height:1.25;background:rgba(245,158,11,.16);color:var(--tx-att)}
.cad svg{width:1.1em;height:1.1em}
.cad .cadn{max-width:14ch}
.cad.mine{background:rgba(96,165,250,.14);color:var(--tx-bleu)}
html.jour .cad{background:rgba(245,158,11,.16);color:#806112;border:0}
html.jour .cad.mine{background:rgba(96,165,250,.14);color:#44607e}
/* ⚠ L ENCRE DES ONGLETS NON CHOISIS, EN JOUR : l or pale de la fenetre Marque
   (#7d694e) posait 4,40 sur la barre creme, une fois la boite blanche retiree. */
/* Une pastille dans un onglet NON choisi garde un fond blanc : sur la barre grisee
   des onglets, << A faire >> tombait a 4,26 et << ✓ >> a 4,31 (Profil, en jour). */
html.jour .onglets button .pill{background:#fff}
html.jour .onglets button.on,html.jour .onglets button.actif{background:rgba(var(--or-jour-rgb),.12);border-color:var(--or-jour);color:#1d2433}
html.jour .onglets button.on .pill,html.jour .onglets button.actif .pill{background:rgba(29,36,51,.1);color:#1d2433!important}
/* ⚠ LES FEUILLES DE DOCUMENT (etat de compte, facture) NE SONT PAS L INTERFACE.
   Elles montrent un document tel qu il s imprime : blanc, encre noire. La bande
   d en-tete de l interface y posait un bandeau SOMBRE sur papier blanc — un
   defaut anterieur a cette refonte, que la planche-contact a montre. Le document
   garde son propre dessin : trait bas, fond transparent, pas d arrondi. */
.feuille thead th,.papier thead th{background:transparent;border-radius:0;border-bottom:1px solid #d6d3cc;color:#444}
/* ⚠ UNE CASE A COCHER N EST JAMAIS ETIREE (2026-10-04, sa capture des Offres).
   << input[type=checkbox]{width:auto} >> ci-dessus perd contre toute regle de
   fenetre du genre << .ch input{width:100%} >> (meme poids, ecrite apres) : la
   case partait au milieu de la ligne et poussait son libelle a droite. 41
   fenetres ont une telle regle. Un PLAFOND plutot qu une largeur : les deux
   fenetres qui donnent volontairement 1 rem a leurs cases les gardent. */
html body input[type=checkbox],html body input[type=radio]{max-width:1.4rem;flex:0 0 auto}
/* ── PIECES DU RELOOKING 2026 (2026-10-04) : section en carte, interrupteur ── */
.sz-sect{background:var(--v03);border:1px solid var(--v07);border-radius:12px;padding:.8rem .9rem .9rem}
.sz-sect > h4{margin:0 0 .65rem;font-size:.6875rem;text-transform:uppercase;letter-spacing:.07em;color:var(--tx-or);font-weight:700}
.sz-inter{position:relative;display:flex;align-items:center;gap:.8rem;padding:.55rem .75rem;min-height:2.45rem;
  border:1px solid var(--v10);border-radius:10px;cursor:pointer;background:var(--v04)}
.sz-inter:hover{border-color:var(--v16)}
.sz-inter-t{display:flex;flex-direction:column;gap:.12rem;flex:1 1 auto;min-width:0}
.sz-inter-t .t1{font-size:.84rem;font-weight:600;color:var(--tx)}
.sz-inter-t .t2{font-size:.72rem;color:var(--tx3);line-height:1.35}
html body .sz-inter input[type=checkbox]{position:absolute;opacity:0;width:1px;height:1px;margin:0}
.sz-inter-g{flex:0 0 auto;width:2.45rem;height:1.4rem;border-radius:99px;background:var(--v16);position:relative;transition:background .2s ease}
.sz-inter-g::after{content:"";position:absolute;top:.17rem;left:.17rem;width:1.06rem;height:1.06rem;border-radius:50%;
  background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s ease}
.sz-inter input:checked + .sz-inter-g{background:#a3824f}
.sz-inter input:checked + .sz-inter-g::after{transform:translateX(1.05rem)}
.sz-inter input:focus-visible + .sz-inter-g{outline:2px solid var(--or);outline-offset:2px}
.sz-inter input:disabled + .sz-inter-g{opacity:.45}
/* Le mini-interrupteur d en-tete de carte (« Activer », 2026-10-04) : la case
   dessous, le curseur et son mot a cote. */
.sz-inter-mini{position:relative;display:inline-flex;align-items:center;gap:.45rem;cursor:pointer;font-size:.78rem;color:var(--tx2);user-select:none}
html body .sz-inter-mini input[type=checkbox]{position:absolute;opacity:0;width:1px;height:1px;margin:0}
.sz-inter-mini .sz-inter-g{width:2.1rem;height:1.2rem}
.sz-inter-mini .sz-inter-g::after{width:.86rem;height:.86rem}
.sz-inter-mini input:checked + .sz-inter-g{background:#a3824f}
.sz-inter-mini input:checked + .sz-inter-g::after{transform:translateX(.9rem)}
.sz-inter-mini input:focus-visible + .sz-inter-g{outline:2px solid var(--or);outline-offset:2px}
.sz-inter-mini input:checked ~ .lbl-on{color:var(--tx)}
.sz-inter-mini{align-items:flex-start}
.sz-inter-mini > .sz-inter-g{margin-top:.08rem}
.sz-inter-mini > span:not(.sz-inter-g){min-width:0}
/* La boite de formulaire en deux colonnes (Offres, Coupons, ...) :
   en-tete (titre + sous-titre), corps en deux colonnes, pied separe.
   ⚠ .voile > .boite.sz-fiche : la largeur, la hauteur et le padding de la
   boite de chaque fenetre sont repris ici. */
.boite.sz-fiche{max-width:62rem;width:100%;max-height:96vh;padding:0;display:flex;flex-direction:column;overflow:hidden}
.sz-fiche-tete{flex:0 0 auto;display:flex;flex-direction:column;gap:.12rem;padding:.85rem 1.2rem .7rem;border-bottom:1px solid var(--v08)}
.sz-fiche-tete h3{margin:0;font:600 1.05rem/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.sz-fiche-tete .st{font-size:.74rem;color:var(--tx3)}
.sz-fiche-corps{flex:1 1 auto;min-height:0;overflow:auto;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);
  gap:.9rem;padding:.9rem 1.2rem;align-items:start}
.sz-fiche-col{display:flex;flex-direction:column;gap:.9rem;min-width:0}
.sz-g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.6rem .7rem}
.sz-fiche-col .sz-inter + .sz-inter{margin-top:.5rem}
.boite.sz-fiche .pied-boite{flex:0 0 auto;margin:0;padding:.7rem 1.2rem;border-top:1px solid var(--v08)}
.boite.sz-fiche .pied-boite button{min-height:2.2rem;padding:0 1rem}
@media (max-width:900px){.sz-fiche-corps{grid-template-columns:minmax(0,1fr)}}
/* ── LES BOITES DE L ANCIENNE FACTURE, AU MEME DESSIN (2026-10-04) ──────────
   Une trentaine de fenetres ont leur boite << h3 + champs + pied-boite >>.
   Sans les reecrire : le titre se separe du contenu par un trait, le pied
   aussi, et les boutons du pied prennent la meme hauteur partout. Le titre
   quitte la Georgia (il etait le seul endroit de l interface a la garder). */
.voile > .boite:not(.sz-fiche) > h3:first-child{padding-bottom:.65rem;margin-bottom:.85rem;border-bottom:1px solid var(--v08);
  font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-weight:600;font-size:1.02rem}
.voile > .boite:not(.sz-fiche) > .pied-boite{padding-top:.75rem;border-top:1px solid var(--v08)}
.voile > .boite > .pied-boite button{min-height:2.15rem;padding-left:.95rem;padding-right:.95rem}
/* ⚠ LA FLECHE DES LISTES DISPARAISSAIT EN MODE JOUR (2026-10-04, vu a la capture
   du Produit) : << html.jour select{background:#ffffff} >> est un RACCOURCI, il
   remet aussi background-image a zero — et il est plus specifique que
   << .ch select >>. Un menu deroulant sans fleche ne se reconnait plus. */
html.jour .ch select,html.jour .champ select{background-color:#ffffff;
  background-image:url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%235a6574' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right .7rem center;background-size:12px}
`;

const CSS_TRANSITIONS = `
/* ── 1. CE QUI ARRIVE SE POSE, AU LIEU DE CLAQUER ──────────────────────────
   ⚠ Les CARTES et les TUILES bougent de 4 px ; les LIGNES de tableau, non.
   Cent vingt lignes qui glissent en meme temps donnent une vague, et sur un
   tableau de comptabilite c est illisible. Elles se contentent de paraitre. */
.carte,.tuile{
  transition:opacity var(--sz-moyen) var(--sz-courbe),
             transform var(--sz-moyen) var(--sz-courbe)}
@starting-style{
  .carte,.tuile{opacity:0;transform:translateY(4px)}
}
tbody tr{transition:opacity var(--sz-vite) linear,background var(--sz-vite) linear}
@starting-style{
  tbody tr{opacity:0}
}

/* ── 2. L ONGLET COURANT GLISSE ────────────────────────────────────────────
   Le trait sous l onglet sautait d un libelle a l autre. Il glisse, et c est
   ce glissement qui dit d ou l on vient — une information que le saut perd. */
.onglets button{
  transition:color var(--sz-vite) linear,
             border-bottom-color var(--sz-moyen) var(--sz-courbe)}

/* ── 3. LES VOILES ET LES BOITES ───────────────────────────────────────────
   Une boite de dialogue qui apparait d un coup se lit comme une erreur. */
/* ⚠⚠ LE VOILE N A PLUS D ETAT DE DEPART, ET C EST MESURE — le 2026-09-19,
   par trois constructions a distance apres que << contrastes >> a REFUSE la 6.7.0.
   Le banc de contraste COMPOSE les couleurs a travers les opacites : son
   journal compte 1027 couples mesures ainsi, et 4684 elements juges DERRIERE
   une modale ouverte. Donner au voile un @starting-style{opacity:0} deplace
   donc TOUTES les couleurs composees derriere lui — des couples declares
   disparaissent, des couples neufs apparaissent, et la construction refuse.
   ➡ SYMPTOME A RECONNAITRE : quand des couples declares << ne sont plus
   rencontres >> PENDANT que des couples neufs apparaissent, ce n est pas un
   compte qui grossit, c est UNE COULEUR QUI BOUGE.
   ➡ La boite entre encore en fondu ; le VOILE, lui, reste a son opacite
   normale. L effet visible est presque le meme, et celui-la est mesure. */
.voile .boite{
  transition:opacity var(--sz-moyen) var(--sz-courbe),
             transform var(--sz-moyen) var(--sz-courbe)}
@starting-style{
  .voile .boite{opacity:0;transform:translateY(-8px) scale(.985)}
}

/* ── 4. LA TRANSITION DE VUE, POUR QUI LA DEMANDE ──────────────────────────
   ⚠ ELLE NE S ALLUME PAS TOUTE SEULE. Une fenetre l obtient en passant son
   redessin a szTransition() (voir JS_SOCLE) ; sans cet appel, rien ne change.
   C est voulu : une transition de vue fige l ecran le temps de la prise, et
   l imposer aux 102 fenetres sans les avoir regardees une par une, c est
   promettre un effet qu on n a pas mesure. */
::view-transition-old(root){animation:sz-vt-part .16s ease-in both}
::view-transition-new(root){animation:sz-vt-vient .22s ease-out both}
@keyframes sz-vt-part{to{opacity:0}}
@keyframes sz-vt-vient{from{opacity:0;transform:translateY(6px)}}

/* ── 5. ET TOUT CECI S EFFACE SI LA PERSONNE L A DEMANDE ──────────────────
   ⚠ Y COMPRIS LES ETATS DE DEPART. Couper la transition sans retirer le
   @starting-style laisserait l element A SON ETAT DE DEPART, donc invisible :
   on aurait fabrique exactement le defaut que ce bloc existe pour eviter. */
@media (prefers-reduced-motion:reduce){
  .carte,.tuile,tbody tr,.voile .boite,.onglets button{
    transition:none!important}
  @starting-style{
    .carte,.tuile,tbody tr,.voile .boite{opacity:1;transform:none}
  }
  ::view-transition-old(root),::view-transition-new(root){animation:none!important}
}
`;

/* ══ LE VOLET « FICHE » DES ASSISTANTS (2026-09-30, Produit ; partage le
   2026-10-01 avec Collection et Fournisseur) — un corps #corps en rangee :
   l etape a gauche, le volet <aside class="pf-fiche" id="pf-fiche"> a droite. */
const CSS_FICHE = `
#corps{gap:1rem}
.pf-fiche{flex:0 0 17.5rem;min-width:0;min-height:0;display:flex;flex-direction:column;gap:.7rem;
  background:var(--f-carte);border:1px solid var(--v08);border-radius:12px;padding:.85rem;overflow:hidden}
.pf-fiche .ph{position:relative;aspect-ratio:1/1;max-height:13.5rem;border-radius:10px;overflow:hidden;
  background:var(--f-pied);display:flex;align-items:center;justify-content:center;color:var(--tx3);
  font-size:.76rem;text-align:center}
.pf-fiche .ph img{width:100%;height:100%;object-fit:cover}
.pf-fiche .ph .ico svg{width:26px;height:26px;opacity:.6}
.pf-fiche .nm{font-size:1rem;font-weight:800;line-height:1.25;color:var(--tx);word-break:break-word}
.pf-fiche .nm.sansnom{color:var(--tx3);font-weight:600}
.pf-fiche .sk{font:600 .72rem/1.2 ui-monospace,Consolas,monospace;color:var(--tx-or);margin-top:.15rem}
.pf-fiche .px{display:flex;align-items:baseline;gap:.45rem;flex-wrap:wrap}
.pf-fiche .px .v{font-size:1.15rem;font-weight:800;color:var(--tx)}
.pf-fiche .px .b{font-size:.8rem;color:var(--tx3);text-decoration:line-through}
.pf-fiche .px .m{font-size:.72rem;color:var(--tx2);flex:1 1 100%}
.pf-fiche .l{display:flex;justify-content:space-between;gap:.5rem;font-size:.78rem;align-items:center}
.pf-fiche .l .k{color:var(--tx2);flex:0 0 auto}
.pf-fiche .l .v{text-align:right;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pf-fiche .pts{display:inline-flex;gap:.2rem;vertical-align:middle}
.pf-fiche .pts i{width:.7rem;height:.7rem;border-radius:50%;border:1px solid var(--v25);display:inline-block}
.pf-fiche .etat{display:inline-flex;align-items:center;gap:.3rem;font-size:.72rem;font-weight:700;
  padding:.1rem .5rem;border-radius:99px}
.pf-fiche .etat.on{background:rgba(74,222,128,.14);color:var(--tx-ok)}
.pf-fiche .etat.off{background:var(--v06);color:var(--tx2)}
html.jour .pf-fiche .etat.on{color:#1f6b3d}
.pf-fiche .reste{margin-top:auto;border-top:1px solid var(--v08);padding-top:.6rem}
.pf-fiche .reste .t{font-size:.72rem;font-weight:700;color:var(--tx2);margin-bottom:.35rem}
.pf-fiche .reste button{display:flex;align-items:center;gap:.45rem;width:100%;text-align:left;
  background:none;border:0;padding:.18rem .1rem;font:inherit;font-size:.78rem;color:var(--tx);cursor:pointer;border-radius:6px}
.pf-fiche .reste button:hover{background:var(--v05)}
.pf-fiche .reste button .o{flex:0 0 auto;width:.95rem;height:.95rem;border-radius:50%;
  border:1.5px solid var(--tx-att)}
.pf-fiche .reste .ok{font-size:.78rem;color:var(--tx-ok);font-weight:600}
.pf-fiche .reste .ok{margin-bottom:.35rem}
.pf-fiche .reste button.fait{color:var(--tx2)}
.pf-fiche .reste button.fait .o{border-color:var(--tx-ok);background:var(--tx-ok);display:flex;align-items:center;justify-content:center}
.pf-fiche .reste button.fait .o svg{width:.7rem;height:.7rem;fill:none;stroke:var(--f-carte);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
/* (2026-11-22, ses captures « Nouveau fournisseur » et « Nouvelle collection » : la moitié de la fenêtre vide) Le volet reste
   visible jusqu'à 760 px — plus étroit sous 1100 px — au lieu de disparaître dès 1100. */
@media (max-width:1100px){.pf-fiche{flex-basis:14rem}}
@media (max-width:760px){.pf-fiche{display:none}}
/* Ajouts pour Collection et Fournisseur (2026-10-01) : un monogramme quand
   la fiche n a pas de photo par nature, des puces pour une liste courte, et
   les premieres lignes d une selection. */
.pf-fiche .ph.mono{aspect-ratio:auto;height:6.5rem;font-size:2rem;font-weight:800;line-height:1;color:var(--tx-or);letter-spacing:.02em}
.pf-fiche .so{font-size:.76rem;color:var(--tx2);margin-top:.15rem;word-break:break-word}
.pf-fiche .tags{display:flex;flex-wrap:wrap;gap:.25rem;justify-content:flex-end}
.pf-fiche .tags span{font-size:.7rem;padding:.05rem .45rem;border-radius:99px;background:var(--v06);color:var(--tx2)}
.pf-fiche .sel{display:flex;flex-direction:column;gap:.15rem;font-size:.76rem;min-height:0;overflow:hidden}
.pf-fiche .sel .t{font-size:.72rem;font-weight:700;color:var(--tx2);margin-bottom:.1rem}
.pf-fiche .sel div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--tx)}
.pf-fiche .sel .plus{color:var(--tx3)}
.pf-fiche .sel .tags{justify-content:flex-start;white-space:normal}
`;


/* ══ CSS_AIR — ÉTAPE 1 DU PLAN DE LISIBILITÉ (2026-10-11, sa demande : « plus lisible et moins condensé,
   un travail professionnel, bien utiliser l espace ») ══════════════════════════════════════════════
   Passe en DERNIER (après CSS_REFONTE) : seule couche qui atteint les 108 fenêtres.
   ① TYPOGRAPHIE : libellés, aides, pastilles et en-têtes de tableau un cran plus grands — quasi sans
     effet sur la hauteur (mesuré par tools/banc-debordement.js, 1400 × 833).
   ② LA DISPOSITION « RÉGLAGES EN SECTIONS » (szr-*) : un en-tête (titre, état, interrupteur), puis des
     CARTES DE SECTION côte à côte sur toute la largeur (« Identifiants », « Compte »…), chacune avec ses
     champs EMPILÉS (libellé au-dessus). Remplace la carte unique étroite au centre et les champs
     répartis sur deux colonnes sans logique. */
const CSS_AIR = `
body{line-height:1.55}
/* Les pages sans glissiere (JS_PAGES) : le conteneur marque ne defile JAMAIS, et son pied
   reprend l allure du pied .pagi. */
[data-pages]{overflow:hidden!important;grid-auto-rows:max-content}
/* Un element pagine garde SA hauteur : s il pouvait retrecir (enfant flex, rangee de grille a carte
   overflow:hidden), tout << tiendrait >> en s ecrasant — vu le 2026-10-12, 120 logos aplatis a 26 px. */
[data-pages]>*{flex-shrink:0}
/* LA DENSITÉ (voir szPagesAjuster) — tableaux, rangées .ls-rang, cartes de liste .ligne. */
[data-densite="aeree"] tbody td{padding-top:.85rem;padding-bottom:.85rem}
[data-densite="aeree"]>.ls-rang{margin-bottom:.75rem}
[data-densite="serree"] tbody td{padding-top:.38rem;padding-bottom:.38rem}
[data-densite="serree"]>.ls-rang{min-height:3.4rem;padding-top:.45rem;padding-bottom:.45rem;margin-bottom:.35rem}
[data-densite="serree"]>.ligne{padding-top:.45rem;padding-bottom:.45rem}
[data-densite="tres-serree"] tbody td{padding-top:.2rem;padding-bottom:.2rem;line-height:1.3}
[data-densite="serree"] table{border-spacing:0 4px}[data-densite="tres-serree"] table{border-spacing:0 2px}
[data-densite="tres-serree"] tbody td button,[data-densite="tres-serree"] tbody td .mini{height:auto;min-height:1.6rem;padding-top:.12rem;padding-bottom:.12rem}
[data-densite="tres-serree"] tbody td img,[data-densite="tres-serree"] tbody td .vign,[data-densite="tres-serree"] tbody td .vig{max-height:1.9rem;max-width:1.9rem}
[data-densite="tres-serree"] tbody td .rf-pill{padding-top:.05rem;padding-bottom:.05rem}
[data-densite="tres-serree"]>.ls-rang{min-height:2.5rem;padding-top:.25rem;padding-bottom:.25rem;margin-bottom:.22rem;gap:1rem}
[data-densite="tres-serree"]>.ls-rang .bico{width:1.8rem;height:1.8rem}
[data-densite="tres-serree"]>.ls-rang button{height:1.75rem}
[data-densite="tres-serree"]>.ligne{padding-top:.3rem;padding-bottom:.3rem}
/* Serrée et très serrée : les pastilles d initiales et les gestes d une ligne restent sur UNE rangée, plus petits. */
[data-densite="serree"] tbody td .av,[data-densite="tres-serree"] tbody td .av,[data-densite="tres-serree"] tbody td .ini,[data-densite="tres-serree"] tbody td .rf-av,[data-densite="tres-serree"] tbody td .cx-av{width:1.6rem;height:1.6rem;font-size:.62rem}
[data-densite="tres-serree"] tbody td small,[data-densite="tres-serree"] tbody td .dt,[data-densite="tres-serree"] tbody td .sous{font-size:.72rem;line-height:1.2}
.sz-pages{flex:0 0 auto;display:flex;align-items:center;gap:.5rem;padding-top:.45rem;
  margin-top:.35rem;border-top:1px solid var(--v08);font-size:.78rem;color:var(--tx2)}
.sz-pages button.pgf{min-width:2rem;padding:.15rem .5rem;font-size:1rem;line-height:1.1}
.sz-pages .pos{margin-left:auto}
/* La carte qui porte une liste paginee prend la place qui reste dans un corps en colonne (jamais plus),
   et son conteneur [data-pages] la remplit : c est cette hauteur-la qui decide du nombre de lignes. */
.sz-pagee{flex:1 1 0;min-height:7rem;display:flex;flex-direction:column}
.sz-pagee>[data-pages]{flex:1 1 auto;min-height:0}
/* LA FENETRE DETACHEE (1080 x 780, 2026-10-12) : rien ne sort a droite non plus. Sous 1240 px, la barre
   d outils peut passer sur deux lignes et les boutons d une ligne de tableau se rangent les uns sous les
   autres — plutot que pousser le tableau hors du cadre. Les pages se remesurent d elles-memes. */
/* Fenetre BASSE (detachee : 780 px) : on resserre l air avant de couper quoi que ce soit — marges du corps,
   ecarts entre cartes, rembourrage des cartes et des tuiles. */
@media (max-height:820px){
  .corps{padding-top:.6rem!important;padding-bottom:.6rem!important;row-gap:.55rem!important}
  .carte{padding-top:.65rem!important;padding-bottom:.65rem!important}
  .tuile{padding-top:.55rem!important;padding-bottom:.55rem!important}
  .tuiles{gap:.5rem!important}
}
/* ⚠ LES PETITS ÉCRANS (2026-10-17, son signalement : « sur un plus petit écran, tu n en tiens pas compte : dans
   l Atelier de création, on perd le bouton Dossier de protection ; l application doit se redimensionner »). Presque
   toutes les mesures sont en rem : baisser la taille de BASE met toute l interface à l échelle, par paliers, selon
   la place réelle — sans toucher aux coordonnées des dessins (une « zoom » CSS les aurait décalées). Le plein écran
   choisi (sz-zoom) garde sa propre taille. */
@media (max-height:760px), (max-width:1180px){ html:not(.sz-zoom):not(.sz-zoom-fen){font-size:92%} }
@media (max-height:660px), (max-width:1020px){ html:not(.sz-zoom):not(.sz-zoom-fen){font-size:84%} }
@media (max-height:560px){ html:not(.sz-zoom):not(.sz-zoom-fen){font-size:76%} }
@media (max-width:1240px){
  .rf-tb{flex-wrap:wrap;row-gap:.4rem}
  /* .pas reste sur UNE ligne (Assist.ajusterFil la resserre au besoin) — plus de retour à la ligne. */
  .rf-rch{min-width:7rem}
  td.fin,td.acts,td:has(>button~button),td:has(>.mini~.mini){white-space:normal!important}
  td.fin>button,td.fin>.mini,td.acts>button,td:has(>button~button)>button{margin:.1rem 0}
}
/* Onze fenetres dessinent dans un <div id="corps"> NICHE dans .corps : sans cette regle, la carte
   paginee n y est pas bornee (elle prenait 8600 px, et la liste croyait que tout tenait). On ne touche
   qu aux corps qui portent une carte paginee. */
.corps:has(>#corps>.sz-pagee),.corps:has(>#corps>[data-pages]){display:flex;flex-direction:column}
.corps>#corps:has(>.sz-pagee),.corps>#corps:has(>[data-pages]){flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.corps>#corps:has(>.sz-pagee)>*,.corps>#corps:has(>[data-pages])>*{flex:0 0 auto}
.corps>#corps>.sz-pagee,.corps>#corps>[data-pages]{flex:1 1 0;min-height:0}
.ch label,label.champ .lbl{font-size:.8rem}
.aide,.ch .aide{font-size:.78rem;line-height:1.5}
.pill,.rf-pill{font-size:.75rem}
thead th{font-size:.7rem}
.szr-tete{display:flex;align-items:center;gap:.8rem 1rem;flex-wrap:wrap;margin:0 0 1rem}
.szr-tete h2{margin:0;font:700 1.15rem/1.2 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--tx)}
.szr-tete .bascule{margin-left:auto}
.szr-tete .cot{flex:1 1 100%;margin:0}
.szr-sections{display:grid;grid-template-columns:repeat(auto-fit,minmax(22rem,1fr));gap:1.1rem;align-items:stretch}
.szr-sec{background:var(--f-carte);border:1px solid var(--v07);border-radius:12px;padding:1.15rem 1.3rem 1.25rem;min-width:0;display:flex;flex-direction:column}
.szr-sec > h3{margin:0 0 .25rem;font:700 .95rem/1.25 system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--tx)}
.szr-sec > .szr-sous{margin:0 0 1rem;font-size:.8rem;color:var(--tx3);line-height:1.5}
.szr-sec .ch{margin:0 0 1rem}
.szr-sec .ch:last-child{margin-bottom:0}
.szr-sec .ch input,.szr-sec .ch select{min-height:2.5rem;font-size:.88rem}
.szr-sec .info{margin:0 0 1rem}
.szr-duo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 1rem}
.szr-large{grid-column:1 / -1}
`;

/* ══ CSS_RESPIRE — LE LANGAGE « QUI RESPIRE » DU MARKETING (2026-10-15, sa demande : « plus clair et plus beau,
   il nous faut quelque chose qui respire », puis « applique ce meme genre de refonte a chacun des modules de marketing »).
   Ne dans l editeur de campagne (campagnes.js), mis en commun pour les autres fenetres : boutons a choix (.ed-seg),
   boutons d en-tete (.ed-bt), et les LISTES aerees (.ls, .ls-tete, .ls-rang). Tout en variables du socle. */
const CSS_RESPIRE = `
/* (2026-10-15, trouvé par l audit des boutons) L attribut hidden CACHE, toujours. Sans cette règle,
   .mini{display:inline-flex} et ses voisines l emportaient : « Réinitialiser » de la Page d accueil restait
   affiché — et cliquable — en lecture seule, alors que le code le cachait. */
[hidden]{display:none!important}
.ed-pill{font-size:.74rem;padding:.2rem .65rem;border-radius:999px;background:var(--f-pill);color:var(--tx2);
  border:1px solid var(--sz-bord-fort);white-space:nowrap}
.ed-bt{height:2.4rem;padding:0 1rem;border-radius:10px;font-weight:600;display:inline-flex;align-items:center;gap:.45rem;white-space:nowrap}
.ed-bt.ia{border-color:rgba(var(--or-rgb),.45);background:var(--sz-accent-doux);color:var(--tx)}
.ed-bt.fort{background:var(--sz-btn-prim);border-color:var(--sz-btn-prim);color:var(--sz-btn-prim-txt);font-weight:700}
.ed-bt.fort:hover:not(:disabled){background:var(--sz-btn-prim-fort)}
.ed-seg{display:inline-flex;padding:3px;border-radius:10px;background:var(--f-carte);border:1px solid var(--sz-bord)}
.ed-seg button{height:1.9rem;padding:0 .85rem;border:none;border-radius:8px;background:transparent;color:var(--tx2);font-size:.8rem}
.ed-seg button.on{background:var(--f-pill);color:var(--tx);font-weight:600}
.ed-seg.plein{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);width:100%}
/* ══ LES LISTES, REFAITES (2026-10-15, lot A) — meme langage que les editeurs : une tete (onglets a choix,
   geste principal a droite), les chiffres dans UNE bande, des rangs aeres. Tout en variables du socle. */
.corps.ls-corps{padding:0;gap:0}
.ls{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:.9rem;padding:1rem 1.6rem .9rem}
.ls>*{flex:0 0 auto}
.ls-tete{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}
.ls-onglets button{height:2.25rem;padding:0 1.1rem;font-size:.86rem}
.ls-tete .droite{margin-left:auto;display:flex;gap:.6rem;align-items:center}
.ls-titre{display:flex;flex-direction:column;gap:.15rem;min-width:0}
.ls-titre b{font-size:1.05rem;font-weight:650}
.ls-titre span{font-size:.76rem;color:var(--tx2)}
.ls-rch{display:flex;align-items:center;gap:.5rem;height:2.4rem;width:20rem;padding:0 .8rem;border-radius:10px;
  background:var(--f-champ);border:1px solid var(--sz-bord-fort);color:var(--tx2)}
.ls-rch svg{width:1rem;height:1rem;flex:0 0 auto}
.ls-rch input{flex:1 1 auto;min-width:0;border:none;background:transparent;padding:0;height:100%}
.ls .tuiles{display:flex;flex-wrap:wrap;gap:.6rem 2.6rem;padding:.85rem 1.3rem;border-radius:14px;background:var(--f-carte);
  border:1px solid var(--sz-bord)}
.ls .tuile{background:none;border:none;padding:0;min-width:0}
.ls .tuile .val{font-size:1.45rem;font-weight:750;line-height:1.2;margin-top:.15rem}
.ls .avis{border-radius:12px;padding:.65rem 1rem;font-size:.8rem}
.ls-note{font-size:.78rem;line-height:1.55;color:var(--tx2);padding:0 .2rem}
.ls-note strong{color:var(--tx)}
.ls-action{display:flex;align-items:center;gap:1rem;padding:.7rem .8rem .7rem 1.2rem;border-radius:14px;
  background:var(--sz-accent-doux);border:1px solid var(--sz-bord-fort)}
.ls-action span{flex:1 1 auto;font-size:.88rem;font-weight:600}
.ls-liste{flex:1 1 0;min-height:7rem}
.ls-vide{flex:1 1 auto;display:flex;align-items:center;justify-content:center;text-align:center;color:var(--tx2);
  font-size:.88rem;line-height:1.6;padding:2rem;border-radius:16px;border:1px dashed var(--sz-bord-fort)}
.ls-pied{font-size:.74rem;color:var(--tx2);padding:0 .2rem}
.ls-rang{display:grid;align-items:center;gap:1.4rem;min-height:4.6rem;padding:.75rem 1rem .75rem .9rem;margin-bottom:.55rem;
  border-radius:14px;background:var(--f-carte);border:1px solid var(--sz-bord)}
.ls-rang:hover{border-color:var(--sz-bord-fort)}
/* (2026-11-22, sa demande : « un mode compact doit être ajouté ici aussi » — Offres, Coupons…) LE MODE COMPACT des listes en
   rangées : une ligne serrée, sans pastille d'initiales, sous-titre sur la même ligne, gestes plus petits. */
.ls.compacte .ls-rang{min-height:2.5rem;padding:.3rem .8rem;margin-bottom:.22rem;gap:1rem;border-radius:10px}
.ls.compacte .ls-rang .bico{display:none}
.ls.compacte .ls-rang .tx{flex-direction:row;align-items:baseline;gap:.6rem}
.ls.compacte .ls-rang .tx b{white-space:nowrap}
.ls.compacte .ls-rang .tx span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ls.compacte .ls-rang .ou,.ls.compacte .ls-rang .etat,.ls.compacte .ls-rang .bilan{flex-direction:row;align-items:center;gap:.5rem}
.ls.compacte .ls-rang button{height:1.75rem;padding:0 .6rem;font-size:.75rem}
.ls-vue{display:inline-flex;gap:0;margin-right:.5rem}
/* (2026-11-21, sa capture : « agrandis la zone du titre pour maximiser l’affichage du nom ») Le nom prend la place ;
   la colonne des gestes ne prend que ce qu’il faut à ses boutons. */
.ls-camp{grid-template-columns:minmax(0,2.4fr) minmax(0,1.1fr) 7.5rem 7.5rem auto}
.ls-ch{grid-template-columns:minmax(0,1.6fr) minmax(0,1.4fr) 9.5rem 8rem auto}
.ls-seg{grid-template-columns:minmax(0,1.8fr) minmax(10rem,1fr) 10rem 12rem}
.ls-rang .qui{display:flex;align-items:center;gap:.85rem;min-width:0}
.ls-rang .bico{width:2.5rem;height:2.5rem;border-radius:11px;background:var(--f-pill);color:var(--tx-or);display:flex;
  align-items:center;justify-content:center;font-size:.8rem;font-weight:700;flex:0 0 auto}
.ls-rang .tx,.ls-rang .ou,.ls-rang .etat,.ls-rang .bilan{display:flex;flex-direction:column;gap:.2rem;min-width:0}
.ls-rang .tx b{font-size:.95rem;font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ls-rang .ou b{font-size:.84rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ls-rang .tx span,.ls-rang .ou span,.ls-rang .etat>span:not(.rf-pill),.ls-rang .bilan span{font-size:.76rem;color:var(--tx2);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ls-rang .etat{align-items:flex-start}
.ls-rang .bilan b{font-size:1.15rem;font-weight:700;line-height:1.15}
.ls-rang .bilan em{font-style:normal;color:var(--tx-err)}
/* (2026-10-15, sa capture : « Supprimer » passait sous les autres) Les gestes d un rang restent sur UNE ligne. */
.ls-rang .gestes{display:flex;gap:.4rem;justify-content:flex-end;flex-wrap:nowrap;white-space:nowrap}
.ls-rang .bico svg{width:1.15rem;height:1.15rem}
.ls-rang .gestes button{height:2.1rem;padding:0 .8rem;border-radius:9px}
.ls-ch.eteinte .bico{color:var(--tx2)}
/* La ligne du temps d une chaine : un point par etape, relies d un trait. */
.ls-temps{display:flex;align-items:flex-start;min-width:0}
.ls-temps.rien{font-size:.78rem;color:var(--tx2)}
.ls-temps .pt{flex:1 1 0;min-width:0;position:relative;padding:1.05rem .7rem 0 0;display:flex;flex-direction:column;gap:.1rem}
.ls-temps .pt i{position:absolute;top:.15rem;left:0;width:.62rem;height:.62rem;border-radius:50%;background:var(--sz-accent)}
.ls-temps .pt::before{content:"";position:absolute;top:.45rem;left:.8rem;right:.25rem;height:1px;background:var(--sz-bord-fort)}
.ls-temps .pt:last-of-type::before{display:none}
.ls-temps .pt b{font-size:.78rem;font-weight:650}
.ls-temps .pt small{font-size:.72rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ls-temps .plus{flex:0 0 auto;align-self:center;font-size:.76rem;color:var(--tx2)}
.ls-ch.eteinte .ls-temps .pt i{background:var(--sz-bord-fort)}
/* La portee d un segment : le nombre, puis la part des abonnees actives. */
.ls-seg .prt{display:flex;flex-direction:column;gap:.4rem;min-width:0}
.ls-seg .prt .ligne{display:flex;align-items:baseline;gap:.55rem;min-width:0}
.ls-seg .prt b{font-size:1.25rem;font-weight:700}
.ls-seg .prt span{font-size:.74rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ls-seg .barre{height:.4rem;border-radius:99px;background:var(--f-champ);overflow:hidden}
.ls-seg .barre i{display:block;height:100%;border-radius:99px;background:var(--sz-accent)}
/* Dans un corps « plein » (le socle y fige chaque enfant), la liste prend ce qui reste ; le pied garde les marges des rangs. */
/* La boite de confirmation (szConfirmer, 2026-10-15) : a part, au theme, professionnelle. */
.szc-voile{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;padding:1.5rem;
  background:rgba(4,8,14,.62)}
.szc-boite{width:100%;max-width:30rem;padding:1.5rem 1.6rem 1.25rem;border-radius:16px;background:var(--f-carte2);color:var(--tx);
  border:1px solid var(--sz-bord-fort);box-shadow:0 28px 70px rgba(0,0,0,.5)}
.szc-boite h3{margin:0 0 .6rem;font-size:1.08rem;font-weight:700;line-height:1.35}
.szc-boite p{margin:0;font-size:.88rem;line-height:1.6;color:var(--tx2)}
.szc-details{display:grid;grid-template-columns:auto minmax(0,1fr);gap:.35rem 1rem;margin:1rem 0 0;padding:.8rem 1rem;border-radius:10px;
  background:var(--f-champ);border:1px solid var(--sz-bord);font-size:.84rem}
.szc-details dt{color:var(--tx2)}
.szc-details dd{margin:0;color:var(--tx);font-weight:600;min-width:0;overflow-wrap:anywhere}
.szc-boite .szc-lt{margin:1rem 0 .4rem;font-weight:600;color:var(--tx)}
.szc-liste{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:.3rem}
.szc-liste li{padding:.45rem .7rem;border-radius:8px;background:var(--v05);border:1px solid var(--v08);font-size:.86rem}
.szc-boite .szc-note{margin-top:.9rem;color:var(--tx-err);font-weight:600}
.szc-pied{display:flex;gap:.6rem;justify-content:flex-end;margin-top:1.4rem}
.szc-pied button{height:2.4rem;padding:0 1.1rem;border-radius:10px;font-weight:600;font-size:.86rem}
.szc-oui{background:var(--sz-btn-prim);border-color:var(--sz-btn-prim);color:var(--sz-btn-prim-txt);font-weight:700}
.szc-oui:hover:not(:disabled){background:var(--sz-btn-prim-fort)}
/* Le rouge de l action DANGEREUSE garde son sens jour comme nuit : la reprise generique du mode jour
   (html.jour button) le repeindrait en blanc. Texte : #fff sur #b42318 = 6,5:1. */
.szc-boite.danger .szc-oui{background:#b42318;border-color:#b42318;color:var(--tx-sur-accent)}
.szc-boite.danger .szc-oui:hover:not(:disabled){background:#912018;border-color:#912018}
/* (2026-10-25, audit) Et l action ORDINAIRE garde sa couleur d action en jour : sans cette reprise,
   html.jour button (0,1,2) battait .szc-oui (0,1,0) — « Continuer » devenait un bouton blanc
   identique à « Annuler ». Placée AVANT la reprise .danger, de spécificité plus haute. */
html.jour .szc-oui{background:var(--sz-btn-prim);border-color:var(--sz-btn-prim);color:var(--sz-btn-prim-txt)}
html.jour .szc-oui:hover:not(:disabled){background:var(--sz-btn-prim-fort);border-color:var(--sz-btn-prim-fort);color:var(--sz-btn-prim-txt)}

html.jour .szc-boite.danger .szc-oui{background:#b42318;border-color:#b42318;color:var(--tx-sur-accent)}
html.jour .szc-boite.danger .szc-oui:hover:not(:disabled){background:#912018;border-color:#912018}
html.jour .szc-voile{background:rgba(29,36,51,.38)}
/* La saisie d un NIP (szDemanderNip, 2026-10-19) : la meme boite, un champ a chiffres masque. */
.szc-nip{display:flex;flex-direction:column;gap:.3rem;margin:1rem 0 0;font-size:.8rem;color:var(--tx2)}
.szc-nip input{font-size:1.15rem;letter-spacing:.3em;padding:.45rem .6rem;border-radius:10px;background:var(--f-champ);
  border:1px solid var(--sz-bord-fort);color:var(--tx)}
.szc-nip-err{min-height:1.2rem;margin-top:.45rem;font-size:.8rem;color:var(--rouge,#DC2626)}
.corps.plein>.ls{flex:1 1 auto}
.corps.plein>.ls-liste{flex:1 1 0;min-height:0}
.corps.ls-corps>.sz-pied{margin:0 1.6rem .8rem}
`;

/* ══ LA GRAMMAIRE DE LA COMPTABILITÉ (2026-10-16, sa demande : « un nouveau look » pour les 12 modules ;
   esquisses approuvées « un go pour toute cette refonte » — https://claude.ai/artifact/2CEGeees4GPBM7xDhH9bus)
   Une seule anatomie : la TETE porte titre, résumé, période et geste principal (.cx-actions, toujours à droite) ;
   puis une bande de 4 chiffres (.cx-kpis), des onglets segmentés (.ed-seg), et le travail : un tableau et un
   panneau d appui (.cx-deux). Les avertissements sont une PASTILLE (.cx-averti), jamais un bandeau. Tout en
   variables du socle : la nuit, le jour et les six thèmes suivent sans retouche.
   ⚠ PAS D ACCENT GRAVE DANS CE BLOC : il vit dans un littéral de gabarit. */
const CSS_COMPTA = `
.tete .cx-resume{font-size:.8rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.tete .cx-actions{margin-left:auto;display:flex;align-items:center;gap:.55rem;flex:0 0 auto}
.cx{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:.9rem;padding:1rem 1.6rem 1.1rem}
.cx>*{flex:0 0 auto}
.cx>.cx-deux,.cx>.cx-plein{flex:1 1 0;min-height:0}
/* ⚠⚠ LA BANDE DE CHIFFRES EST ETEINTE (2026-10-16, sa regle du 2026-10-12 redite : aucune tuile hors du tableau de
   bord). La refonte de la comptabilite l avait posee en ecrivant .cx-kpis A LA MAIN, hors de szTuiles — la garde ne
   la voyait pas. L eteindre ICI couvre les quatorze fenetres d un coup, et celles qui la recopieront. */
.cx-kpis{display:none!important}
/* Un bouton de filtre porte son libelle SEUL (sa regle du 2026-10-15) : les comptes poses dans les onglets
   segmentes de la comptabilite (.ed-seg .n) sont eteints ici, pour toutes les fenetres. */
.ed-seg .n{display:none!important}
.cx-kpi{padding:.8rem 1rem;border-radius:14px;background:var(--f-carte);border:1px solid var(--sz-bord);min-width:0}
.cx-kpi>span{display:block;font-size:.74rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cx-kpi>b{display:block;font-size:1.42rem;font-weight:700;margin:.18rem 0 .06rem;font-variant-numeric:tabular-nums;letter-spacing:-.01em;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cx-kpi>small{display:block;font-size:.72rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cx-kpi.ok>b{color:var(--tx-ok)}.cx-kpi.err>b{color:var(--tx-err)}.cx-kpi.att>b{color:var(--tx-att)}.cx-kpi.or>b{color:var(--tx-or)}
.cx-kpi>b.mot{font-size:1.1rem;margin:.42rem 0 .18rem}
.cx-barre{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}
.cx-barre>.droite{margin-left:auto;display:flex;align-items:center;gap:.5rem}
/* (2026-11-19, Dépenses à 1160 px : Reçu rogné) La colonne d'appui ne garde ses 22 rem que si la fenêtre les a : étroite, elle
   rend la place au tableau (26 % de la largeur, jamais sous 15 rem). */
.cx-deux{display:grid;grid-template-columns:minmax(0,1fr) clamp(15rem,26vw,22rem);gap:.9rem}
.cx-deux.moitie{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.cx-carte{min-height:0;overflow:hidden;padding:.95rem 1.1rem;border-radius:16px;background:var(--f-carte);border:1px solid var(--sz-bord);
  display:flex;flex-direction:column;gap:.62rem}
.cx-carte>*{flex:0 0 auto}
.cx-carte>.cx-pages{flex:1 1 0;min-height:0}
.cx-carte h2{margin:0;font-size:.88rem;font-weight:650;display:flex;align-items:center;gap:.6rem;min-width:0}
.cx-carte h2 .cx-sub{font-weight:400}
.cx-carte h2 .droite{margin-left:auto;display:flex;align-items:center;gap:.5rem}
.cx-sub{font-size:.75rem;color:var(--tx2)}
.cx-pied{margin-top:auto;display:flex;align-items:center;gap:.6rem;font-size:.75rem;color:var(--tx2);padding-top:.2rem}
.cx-pied .droite{margin-left:auto;display:flex;align-items:center;gap:.5rem}
.cx-sep{height:1px;background:var(--v08);flex:0 0 auto}
.cx-neg{color:var(--tx-err)}.cx-pos{color:var(--tx-ok)}.cx-gris{color:var(--tx3)}
td .cx-l2,.cx-l2{display:block;font-size:.72rem;color:var(--tx3);margin-top:.12rem}
.cx-averti,.cx-bon,.cx-info{display:inline-flex;align-items:center;gap:.5rem;min-height:1.9rem;padding:.2rem .8rem;border-radius:999px;font-size:.78rem;
  max-width:100%;min-width:0}
.cx-averti{border:1px solid color-mix(in srgb,var(--tx-att) 40%,transparent);background:color-mix(in srgb,var(--tx-att) 9%,transparent);color:color-mix(in srgb,var(--tx-att) 78%,var(--tx))}
.cx-bon{border:1px solid color-mix(in srgb,var(--tx-ok) 36%,transparent);background:color-mix(in srgb,var(--tx-ok) 8%,transparent);color:color-mix(in srgb,var(--tx-ok) 78%,var(--tx))}
.cx-info{border:1px solid color-mix(in srgb,var(--tx-bleu) 36%,transparent);background:color-mix(in srgb,var(--tx-bleu) 8%,transparent);color:color-mix(in srgb,var(--tx-bleu) 78%,var(--tx))}
/* (7.37.0, contrastes Linux : 4.29 et 4.38 au jour) Le texte d une pastille tire vers --tx : plus fonce le jour,
   plus clair la nuit — le contraste monte dans les deux modes. */
.cx-averti b,.cx-bon b,.cx-info b{font-weight:700}
.cx-averti>span,.cx-bon>span,.cx-info>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cx-ligne{display:grid;grid-template-columns:7rem minmax(0,1fr) 6rem;gap:.6rem;align-items:center;font-size:.78rem}
.cx-ligne>span:last-child{text-align:right;font-variant-numeric:tabular-nums}
.cx-piste{height:.5rem;border-radius:99px;background:var(--f-champ);overflow:hidden}
.cx-piste>i{display:block;height:100%;border-radius:99px;background:var(--or)}
.cx-piste>i.ok{background:var(--tx-ok)}.cx-piste>i.err{background:var(--tx-err)}.cx-piste>i.info{background:var(--tx-bleu)}
.cx-etat{display:flex;justify-content:space-between;align-items:baseline;gap:.8rem;padding:.42rem .1rem;border-bottom:1px solid var(--v08);font-size:.82rem}
.cx-etat>span:last-child{font-variant-numeric:tabular-nums;text-align:right;white-space:nowrap}
.cx-etat.ret{padding-left:1rem;color:var(--tx2)}
.cx-etat.fort{font-weight:700;border-bottom:0;padding-top:.55rem}
.cx-code{display:inline-flex;align-items:center;height:1.25rem;padding:0 .42rem;border-radius:6px;background:var(--f-pill);color:var(--tx2);
  font-size:.72rem;font-weight:600;font-variant-numeric:tabular-nums;margin-right:.5rem;white-space:nowrap}
.cx-qui{display:flex;align-items:center;gap:.6rem;min-width:0}
.cx-av{width:1.9rem;height:1.9rem;flex:0 0 auto;border-radius:50%;background:var(--f-pill);display:inline-flex;align-items:center;justify-content:center;
  font-size:.7rem;font-weight:700;color:var(--tx2)}
.cx-tuile{padding:.95rem 1.05rem;border-radius:14px;border:1px solid var(--sz-bord);background:var(--f-carte2);display:flex;flex-direction:column;gap:.6rem;min-width:0}
.cx-tuile.att{border-color:color-mix(in srgb,var(--tx-att) 38%,transparent)}
.cx-tuile.ok{border-color:color-mix(in srgb,var(--tx-ok) 34%,transparent)}
.cx-depot{border:1.5px dashed rgba(var(--or-rgb),.5);border-radius:12px;display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:.35rem;padding:.9rem 1rem;color:var(--tx-or);font-size:.78rem;text-align:center}
`;
const CSS_CARBONE = `
/* ══ LE THÈME CARBONE (2026-10-12, sa décision : « applique carbone partout ») ══════════════════════════
   Démo approuvée : https://claude.ai/artifact/9h2zUz8KeHf1e1Ms3WKwVi — SANS le halo qui suivait la souris.
   La NUIT : une vraie trame de fibre de carbone, un reflet rouge discret en haut à droite, accent rouge.
   Le JOUR : de l'aluminium brossé, accent orange brûlé. Les jetons (fonds, cartes, boutons, onglets)
   sont dans CSS_THEMES ; ici, la MATIÈRE et les détails : repère devant le titre, relief des cartes,
   filet sous l'en-tête des tableaux, une ligne sur deux voilée, barre de couleur au survol.
   ⚠ Les cartes restent OPAQUES : la texture ne passe jamais sous un texte.
   ⚠ La ligne voilée et la barre de survol passent par :where() — spécificité minimale : la sélection,
   la ligne prioritaire ou cochée d'une fenêtre gardent TOUJOURS le dernier mot. */
html[data-sz-theme="carbone"] body{background:
  radial-gradient(55% 40% at 88% 0%,rgba(244,63,94,.12),transparent 70%),
  linear-gradient(45deg,var(--v03) 25%,transparent 25% 50%,var(--v03) 50% 75%,transparent 75%) 0 0/8px 8px,
  linear-gradient(-45deg,rgba(0,0,0,.45) 25%,transparent 25% 50%,rgba(0,0,0,.45) 50% 75%,transparent 75%) 0 0/8px 8px,
  var(--sz-fond)}
html.jour[data-sz-theme="carbone"] body{background:
  radial-gradient(55% 40% at 88% 0%,rgba(194,65,12,.08),transparent 70%),
  repeating-linear-gradient(90deg,rgba(255,255,255,.55) 0 1px,rgba(0,0,0,.025) 1px 2px,transparent 2px 3px),
  linear-gradient(180deg,#eceef1,#dcdee3)}
html[data-sz-theme="lin"] body{background:var(--sz-fond)}
html[data-sz-theme="lin"] .tete{background:var(--sz-fond2)}
html[data-sz-theme="lin"] .carte,html[data-sz-theme="lin"] .tuile,html[data-sz-theme="lin"] .szr-sec{box-shadow:0 1px 0 var(--v04),0 10px 24px rgba(0,0,0,.28)}
html.jour[data-sz-theme="lin"] .carte,html.jour[data-sz-theme="lin"] .tuile,html.jour[data-sz-theme="lin"] .szr-sec{box-shadow:0 1px 2px rgba(60,50,35,.06),0 8px 22px rgba(60,50,35,.06)}
html.jour[data-sz-theme="lin"] .gp tbody td{background:linear-gradient(180deg,#ffffff,#f9f8f4)}
html[data-sz-theme="carbone"] .tete{background:linear-gradient(180deg,rgba(20,20,24,.94),rgba(13,13,16,.94))}
html.jour[data-sz-theme="carbone"] .tete{background:linear-gradient(180deg,rgba(236,238,241,.94),rgba(226,228,232,.94))}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .tete h1::before{content:"";display:inline-block;width:4px;height:1em;margin-right:.5rem;
  border-radius:2px;background:var(--sz-repere);vertical-align:-.12em}
html[data-sz-theme="carbone"] .carte,html[data-sz-theme="carbone"] .tuile,html[data-sz-theme="carbone"] .szr-sec{
  box-shadow:inset 0 1px 0 var(--v05),0 12px 28px rgba(0,0,0,.45)}
html.jour[data-sz-theme="carbone"] .carte,html.jour[data-sz-theme="carbone"] .tuile,html.jour[data-sz-theme="carbone"] .szr-sec{
  box-shadow:inset 0 1px 0 #fff,0 8px 20px rgba(0,0,0,.08)}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) button.prim,html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .jeton.prim,html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) button.paie{
  background:var(--sz-btn-prim);border-color:var(--sz-btn-prim);color:var(--sz-btn-prim-txt)}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) button.prim:hover:not(:disabled),html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .jeton.prim:hover:not(:disabled){
  background:var(--sz-btn-prim-fort);border-color:var(--sz-btn-prim-fort)}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) thead th:first-child{background-image:linear-gradient(var(--sz-repere),var(--sz-repere));
  background-repeat:no-repeat;background-size:24px 2px;background-position:0 100%}
:where(html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) tbody tr:nth-child(even))>td{background-color:var(--v02)}
:where(html.jour[data-sz-theme="carbone"] tbody tr:nth-child(even))>td{background-color:rgba(0,0,0,.022)}
:where(html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) tbody tr:hover)>td:first-child{box-shadow:inset 3px 0 0 var(--sz-repere)}
/* LE HALO DU THEME AU SURVOL, PAS SEULEMENT AU CLIC (2026-10-12, sa remarque : « plusieurs zones de choix ne
   fonctionnent pas avec le survol, le halo rouge ne s applique que si on clique »). Les champs, les listes
   deroulantes, les cases, les pastilles de choix et les boutons prennent au SURVOL le meme halo que le focus ;
   le jour, l orange du theme remplace le dore ecrit en dur. Un etat CHOISI (.on, .actif, aria-pressed) garde
   le sien. */
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) :is(.ch,.champ) :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea):hover:not(:disabled),
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) :is(.ch,.champ) :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea):focus{
  border-color:rgba(var(--or-rgb),.75);box-shadow:0 0 0 3px rgba(var(--or-rgb),.16)}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea):hover:not(:disabled):not(:focus){
  border-color:rgba(var(--or-rgb),.6)!important;box-shadow:0 0 0 3px rgba(var(--or-rgb),.12)!important}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) button:hover:not(:disabled):not(.on):not(.actif):not([aria-pressed="true"]):not(.prim):not(.paie):not(.onglets button){
  border-color:rgba(var(--or-rgb),.6)!important;box-shadow:0 0 0 3px rgba(var(--or-rgb),.14)!important}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) :is(input[type=checkbox],input[type=radio]){accent-color:var(--or)}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) :is(input[type=checkbox],input[type=radio]):hover:not(:disabled){box-shadow:0 0 0 3px rgba(var(--or-rgb),.22);border-radius:4px}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) :is(button,input,select,textarea){transition:border-color .2s ease,box-shadow .2s ease,background-color .2s ease}
/* LES TABLEAUX EN CARBONE (2026-10-12, sa demande : « ameliore le look des tableaux en mode carbone »). L en-tete
   n a plus de bande : un fin filet, le repere rouge sous la premiere colonne. Les lignes en cartes (grilles .gp)
   prennent un leger relief ; au survol, un voile rouge qui s estompe et un filet a gauche. */
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) thead th{background-color:transparent;border-bottom:1px solid var(--v10)}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .gp tbody td{background:linear-gradient(180deg,var(--v045),var(--v02));border-color:var(--v07)}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .gp tbody tr[data-ligne]:hover td{background:rgba(var(--or-rgb),.08);border-color:rgba(var(--or-rgb),.38)}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .gp tbody tr[data-ligne]:hover td:first-child{box-shadow:inset 3px 0 0 var(--or)}
html.jour:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .gp tbody td{background:linear-gradient(180deg,#ffffff,#f6f7f9)}
/* LES ONGLETS EN CARBONE (2026-10-12, sa remarque : « je n aime pas le jeu de couleurs des onglets ») : plus
   d aplat rouge a texte sombre. L onglet ouvert est un verre teinte de rouge, texte clair, un trait rouge
   dessous ; les autres en gris neutre ; le survol, un voile et le trait qui monte en fondu. */
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .onglets button{color:var(--tx2);background:transparent;border-color:transparent;
  box-shadow:inset 0 -2px 0 transparent;transition:background-color .22s ease,box-shadow .22s ease,color .22s ease,border-color .22s ease}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .onglets button:hover:not(.on):not(.actif){color:var(--tx);background:var(--v05);
  box-shadow:inset 0 -2px 0 rgba(var(--or-rgb),.5)}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .onglets button.on,html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .onglets button.actif{
  background:linear-gradient(180deg,rgba(var(--or-rgb),.22),rgba(var(--or-rgb),.08))!important;
  border-color:rgba(var(--or-rgb),.5)!important;color:var(--tx)!important;font-weight:700;
  box-shadow:inset 0 -2px 0 var(--or),0 0 0 3px rgba(var(--or-rgb),.08)}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .onglets button.on .pill,html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .onglets button.actif .pill{
  background:rgba(var(--or-rgb),.22);border-color:transparent}
html.jour:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .onglets button{color:#4b4f58}
/* LES DERNIERS RESTES BLEUTES (balayage des 108 fenetres sous Carbone, 2026-10-12) : les voiles des boites,
   le damier de transparence des vignettes photo, le bouton d enregistrement de l acces anticipe. */
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]):not(.jour) :is(.voile,#bc-voile){background-color:rgba(4,4,6,.76)!important}
/* (2026-10-25, audit) .vign.damier seulement : sur toutes les .vign, le damier recouvrait la case vide
   « choisir une photo » de la fiche produit, et les vignettes d autres fenêtres (promo, encan). */
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]):not(.jour) .vign.damier{background:conic-gradient(#3a3a40 25%,#2a2a2f 0 50%,#3a3a40 0 75%,#2a2a2f 0) 0 0/12px 12px}
html:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) button#v-ecrire.bsc:not(:disabled){background:var(--sz-btn-prim)!important}
html.jour:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .onglets button.on,html.jour:is([data-sz-theme="carbone"],[data-sz-theme="lin"]) .onglets button.actif{
  background:linear-gradient(180deg,rgba(var(--or-rgb),.16),rgba(var(--or-rgb),.05))!important;border-color:rgba(var(--or-rgb),.55)!important;
  color:#1d2433!important;box-shadow:inset 0 -2px 0 var(--sz-repere)}
`;

/* ══ LES CASES À COCHER DES LISTES (2026-10-29) — voir JS_COCHES ══ */
const CSS_COCHES = `
th.szk-c,td.szk-c{width:2.2rem;min-width:2.2rem;padding-left:.55rem!important;padding-right:.2rem!important;text-align:center;cursor:pointer}
.szk-c input[type=checkbox]{width:1rem;height:1rem;margin:0;vertical-align:middle;cursor:pointer;accent-color:var(--or)}
tr.coche>td{background:rgba(var(--or-rgb),.1)}
.szk-barre{display:flex;align-items:center;gap:.5rem;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;flex:0 0 auto;padding:.45rem .75rem;margin:0 0 .55rem;
  border:1px solid rgba(var(--or-rgb),.45);border-radius:10px;background:rgba(var(--or-rgb),.08);font-size:.8rem}
.szk-barre{min-height:2.55rem}
/* UNE ligne, toujours (relecture du 2026-10-29) : une barre qui passe à deux lignes change la hauteur de la liste,
   et la pagination mesurée retombe à la page 1. Trop de gestes pour la largeur : la barre défile, elle ne grandit pas. */
.szk-barre>*{flex:0 0 auto}
.szk-barre .szk-esp{flex:1 1 auto}
.szk-barre.szk-repos{border-color:transparent;background:transparent}
.szk-barre .szk-aide{color:var(--tx3,var(--tx2));font-size:.76rem}
html.jour .szk-barre.szk-repos{border-color:transparent;background:transparent}
.szk-barre .szk-n{font-weight:600;white-space:nowrap}
.szk-barre .szk-esp{flex:1 1 auto}
.szk-barre button{white-space:nowrap}
html.jour .szk-barre{background:rgba(143,111,66,.08);border-color:rgba(143,111,66,.45)}
html.jour tr.coche>td{background:rgba(143,111,66,.1)}
`;

/* Le look « Épuré » (phase 0 du relooking) : voir le bloc CSS_EPURE. */
const POLICE_EPURE = require('../police-epure.js');   // hors de src/fenetres/ : ce dossier ne contient que des fenêtres
const CSS_DENSE = `
/* ══ LA DENSITÉ COMPACTE (2026-11-18, relooking — ajout choisi par elle) ═══════════════════════════
   « Plus de lignes à l'écran quand tu travailles vite. » Classe html.dense posée par la coquille (réglage
   du poste, Affichage › Densité), dans TOUS les jeux. Les listes paginées « mesurées » comptent leurs
   lignes à la hauteur réelle : elles en montrent d'elles-mêmes davantage. */
html.dense tbody td{padding-top:.3rem;padding-bottom:.3rem}
html.dense .carte{padding:.6rem .75rem}
html.dense .cx{gap:.6rem;padding:.7rem 1.2rem .8rem}
html.dense .liste .lg{padding-top:.12rem;padding-bottom:.12rem}
html.dense .rf-pill{padding-top:.1rem;padding-bottom:.1rem}
`;
const CSS_EPURE = `
/* ══ LE LOOK « ÉPURÉ » — RELOOKING « TABLEAU DE TRAVAIL » (phase 0, 2026-11-18) ══════════════════
   Maquettes approuvées : https://claude.ai/artifact/XgFsxvLA3zT2aoU8k6vo9a · plan : https://claude.ai/artifact/6sW7SvkVjY2sVqav7PGwUV
   UN JEU DE COULEURS DE PLUS, PAS UN REMPLACEMENT (sa condition : « je veux pouvoir revenir à ce que j'ai déjà ») :
   tout est sous html[data-sz-theme="epure"] ; les autres jeux ne voient rien de ce bloc.
   Ses règles, dites sur les maquettes :
   · TROIS TONS seulement pour les états — neutre, ambre (une action attend), rouge (un problème) ; le brun
     Sandriza pour le bouton principal. Ce bloc ne pose que les jetons et les pièces communes ; les pastilles
     propres à chaque fenêtre se convertissent aux phases 2 à 5, écran par écran.
   · Police ronde et nette (SzEpure = Plus Jakarta Sans, embarquée : hors ligne), coins plus ronds, plus d'air.
   ⚠ Les sélecteurs portent html[data-sz-theme="epure"] : ils l'emportent sur le CSS propre d'une fenêtre
     (spécificité), sans !important.
   ⚠⚠ LE JOUR S'ÉCRIT html[data-sz-theme="epure"].jour, JAMAIS html.jour[data-sz-theme="epure"] (mesuré le
     2026-11-18, livraison 8.34.0 refusée) : les bancs STATIQUES (banc-texte-sur-fond, banc-jetons) lisent toute
     règle « html.jour… » comme une reprise de jour qui vaut pour TOUTES les fenêtres et tous les jeux — les jetons
     d'Épuré écrasaient alors ceux du jeu par défaut dans leur calcul (244 faux couples). Même effet à l'écran ;
     la lisibilité d'Épuré, elle, se mesure AU RENDU : banc-contraste-rendu.js --theme=epure.
   ⚠ Les jetons --ep-* sont déclarés à la racine (:root, nuit) : banc-jetons exige qu'un var() employé soit
     défini par :root ou html. Inoffensifs ailleurs — seules les règles d'Épuré les lisent. */
:root{--ep-rayon:14px;--ep-rayon-btn:10px;
  --ep-neutre-f:#252d3b;--ep-neutre-t:#c9d1dd;--ep-ambre-f:#33270f;--ep-ambre-t:#f2c27e;--ep-rouge-f:#3a1d1d;--ep-rouge-t:#f2a3a1}
${POLICE_EPURE}
html[data-sz-theme="epure"]{
  --sz-fond:#11151d; --sz-fond2:#161b25; --sz-pied:#0e1118;
  --sz-surface:#181e29; --sz-surface2:#1c2330;
  --sz-bord:var(--v08); --sz-bord-fort:var(--v16);
  --sz-texte:#e8ecf2; --sz-attenue:#9aa4b5;
  --sz-accent:#c9a27a; --sz-accent-fort:#b88f64; --sz-accent-txt:#1a1208;
  --sz-accent-doux:rgba(201,162,122,.16);
  --sz-btn-prim:#c9a27a; --sz-btn-prim-fort:#d8b892; --sz-btn-prim-txt:#1a1208; --sz-repere:#c9a27a;
  --or:#c9a27a; --or-rgb:201,162,122; --or-clair:#d8b892; --tx-or:#e3c29e;
}
html[data-sz-theme="epure"]:not(.jour){
  --f-page:#11151d; --f-carte:#181e29; --f-carte2:#1c2330; --f-pied:#141923; --f-champ:#131822;
  --f-pill:#222a38; --f-0f1826:#131822; --f-0f172a:#131822; --f-131c2b:#181e29; --f-16202c:#1a202c;
  --f-bande:#1c2330; --f-entete:#222a38;
  --tx:#e8ecf2; --tx-blanc:#f3f5f9; --tx2:#9aa4b5; --tx3:#8f99aa; --tx-gris:#98a2b3; --tx-bleute:#d5dbe5; --tx-gris2:#d5dbe5; --tx-94a3b8:#9aa4b5;
  --tx-err:#fa9494;   /* le rouge des gestes dangereux, lisible aussi sur le survol bleu nuit (4,48 → au-dessus de 4,5) */
  --tx-att:#f2c27e;   /* (phase 4) l'AMBRE des maquettes, et non l'olive du jeu par défaut : un seul ambre partout */
}
html[data-sz-theme="epure"].jour{
  --sz-fond:#f4f5f9; --sz-fond2:#ffffff; --sz-pied:#ffffff;
  --sz-surface:#ffffff; --sz-surface2:#f7f8fb;
  --sz-texte:#1f2533; --sz-attenue:#5b6273;
  --sz-accent:#8a5a2b; --sz-accent-fort:#6b431e; --sz-accent-txt:#ffffff; --sz-accent-doux:rgba(138,90,43,.12);
  --sz-btn-prim:#7f5228; --sz-btn-prim-fort:#6b431e; --sz-btn-prim-txt:#ffffff; --sz-repere:#8a5a2b;
  /* ⚠ L'ACCENT --or RESTE CARAMEL CLAIR LE JOUR (mesuré le 2026-11-18) : les fenêtres posent un texte FONCÉ sur
     --or (pastilles, avatars, puces actives — #17202c…) ; un brun foncé ici tombait à 2,6–3,2 de contraste en
     13 endroits. Le brun foncé ne sert qu'au bouton principal (--sz-btn-prim, texte blanc) et au texte (--tx-or). */
  --or:#c9a27a; --or-rgb:201,162,122; --or-clair:#d8b892; --tx-or:#6b431e; --tx-or2:#6b431e;
  --f-page:#f4f5f9; --f-carte:#ffffff; --f-carte2:#f7f8fb; --f-pied:#ffffff; --f-champ:#ffffff;
  --f-pill:#eef0f4; --f-0f1826:#ffffff; --f-0f172a:#ffffff; --f-131c2b:#f7f8fb; --f-16202c:#ffffff;
  --f-bande:#f4f5f9; --f-entete:#eef0f4;
  --tx:#1f2533; --tx-blanc:#1f2533; --tx2:#5b6273; --tx3:#5b6273; --tx-gris:#5b6273;
  --ep-neutre-f:#eef0f4; --ep-neutre-t:#3d4456; --ep-ambre-f:#fdebd3; --ep-ambre-t:#8a3f00; --ep-rouge-f:#fbe3e2; --ep-rouge-t:#9f2422;
  --tx-att:#8a3f00;
}
/* ⚠ LE FOND DE PAGE (corrigé 2026-11-18, comparé à la maquette) : « html.jour body{background:#f4f2ec} » du socle
   (le crème de l'ancien look) l'emportait sur --f-page — toutes les fenêtres restaient beiges en Épuré jour, au
   lieu du gris bleuté #F4F5F9 de la maquette. */
html[data-sz-theme="epure"].jour body{background:var(--f-page);color:var(--tx)}
/* La police : partout, titres compris (le titre des fenêtres quitte Segoe UI Variable sous ce jeu seulement). */
html[data-sz-theme="epure"] body,html[data-sz-theme="epure"] button,html[data-sz-theme="epure"] input,
html[data-sz-theme="epure"] select,html[data-sz-theme="epure"] textarea,html[data-sz-theme="epure"] .tete h1{
  font-family:"SzEpure","Segoe UI",system-ui,-apple-system,sans-serif}
html[data-sz-theme="epure"] .tete h1{font-weight:800;letter-spacing:-.01em}
/* Les cartes : blanches le jour, bordure fine, une ombre à peine ; plus d'air dedans. */
html[data-sz-theme="epure"] .carte{border-radius:var(--ep-rayon);border-color:var(--v08)}
/* (2026-11-22) Partout : le fond d'une carte s'arrête à sa bordure — sous une bordure translucide, il faisait un coin sombre. */
.carte,.cx-carte,.ls-rang{background-clip:padding-box}
html[data-sz-theme="epure"].jour .carte{box-shadow:0 1px 2px rgba(16,24,40,.05)}
html[data-sz-theme="epure"] .carte h2{letter-spacing:.06em;font-weight:700}
/* Boutons et champs : coins de 10 px ; le principal en brun, texte blanc le jour. */
html[data-sz-theme="epure"] button{border-radius:var(--ep-rayon-btn);font-weight:600}
html[data-sz-theme="epure"] button.prim{background:var(--sz-btn-prim);border-color:var(--sz-btn-prim);color:var(--sz-btn-prim-txt);font-weight:700}
html[data-sz-theme="epure"] button.prim:hover:not(:disabled){background:var(--sz-btn-prim-fort);border-color:var(--sz-btn-prim-fort)}
html[data-sz-theme="epure"] input,html[data-sz-theme="epure"] select,html[data-sz-theme="epure"] textarea{border-radius:var(--ep-rayon-btn)}
html[data-sz-theme="epure"] input:focus,html[data-sz-theme="epure"] select:focus,html[data-sz-theme="epure"] textarea:focus{
  border-color:var(--sz-accent);box-shadow:0 0 0 3px var(--sz-accent-doux)}
/* Les lignes de liste et la pagination, plus nettes. */
html[data-sz-theme="epure"] .liste .lg{border-radius:8px}
html[data-sz-theme="epure"] .pagi button{border-radius:8px}
/* Les trois tons, prêts pour les fenêtres (phases 2 à 5) : .ep-n neutre, .ep-a ambre, .ep-r rouge. */
html[data-sz-theme="epure"] .ep-n,html[data-sz-theme="epure"] .ep-a,html[data-sz-theme="epure"] .ep-r{
  display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:99px;font-size:.72rem;font-weight:700;white-space:nowrap}
html[data-sz-theme="epure"] .ep-n{background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] .ep-a{background:var(--ep-ambre-f);color:var(--ep-ambre-t)}
html[data-sz-theme="epure"] .ep-r{background:var(--ep-rouge-f);color:var(--ep-rouge-t)}
/* ── PHASE 2 (2026-11-18) : LES TROIS TONS APPLIQUÉS AUX PIÈCES COMMUNES ──────────────────────────────
   Vu sur capture (Commandes) : « étiquette prête » en BLEU, la ligne d'étiquette en attente en VIOLET, la puce
   d'information en bleu — quatre, cinq couleurs là où sa règle en veut TROIS. Converties ICI une fois, pour toutes
   les fenêtres : vert (fait) et bleu (information) → NEUTRE ; ambre → AMBRE (une action attend) ; rouge → ROUGE.
   ⚠ Sélecteurs doublés en .jour : les reprises « html.jour .rf-pill.vert » du socle ont la même spécificité que
   la forme nuit, et le CSS propre d'une fenêtre vient APRÈS le socle. */
html[data-sz-theme="epure"] .rf-pill.vert,html[data-sz-theme="epure"].jour .rf-pill.vert,html[data-sz-theme="epure"] .rf-pill.bleu,html[data-sz-theme="epure"].jour .rf-pill.bleu,html[data-sz-theme="epure"] .pill.bon,html[data-sz-theme="epure"].jour .pill.bon,html[data-sz-theme="epure"] .pill.info,html[data-sz-theme="epure"].jour .pill.info,html[data-sz-theme="epure"] .cad.mine,html[data-sz-theme="epure"].jour .cad.mine,html[data-sz-theme="epure"] .badge2.vertf,html[data-sz-theme="epure"].jour .badge2.vertf{background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] .rf-pill.ambre,html[data-sz-theme="epure"].jour .rf-pill.ambre,html[data-sz-theme="epure"] .pill.att,html[data-sz-theme="epure"].jour .pill.att{background:var(--ep-ambre-f);color:var(--ep-ambre-t)}
html[data-sz-theme="epure"] .rf-pill.rouge,html[data-sz-theme="epure"].jour .rf-pill.rouge,html[data-sz-theme="epure"] .pill.err,html[data-sz-theme="epure"].jour .pill.err{background:var(--ep-rouge-f);color:var(--ep-rouge-t)}
html[data-sz-theme="epure"] .cx-bon,html[data-sz-theme="epure"].jour .cx-bon,html[data-sz-theme="epure"] .cx-info,html[data-sz-theme="epure"].jour .cx-info{border-color:var(--v10);background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] .cx-averti,html[data-sz-theme="epure"].jour .cx-averti{border-color:transparent;background:var(--ep-ambre-f);color:var(--ep-ambre-t)}
html[data-sz-theme="epure"] .cx-piste>i.ok,html[data-sz-theme="epure"].jour .cx-piste>i.ok,html[data-sz-theme="epure"] .cx-piste>i.info,html[data-sz-theme="epure"].jour .cx-piste>i.info{background:var(--tx2)}
html[data-sz-theme="epure"] .cx-tuile.ok,html[data-sz-theme="epure"].jour .cx-tuile.ok{border-color:var(--sz-bord)}
html[data-sz-theme="epure"] .cx-kpi.ok>b,html[data-sz-theme="epure"].jour .cx-kpi.ok>b{color:var(--tx)}
/* Inventaire : « Seuil non atteint » (.pill.ok, vert) et la jauge des variantes en stock (verte) → neutre ; les
   variantes basses (ambre) et en rupture (rouge) gardent leur ton. Avatars teintés par catégorie (.rf-av.tc :
   rose, bleu…) → NEUTRES (sa règle : « avatars et icônes neutres »). */
html[data-sz-theme="epure"] .pill.ok,html[data-sz-theme="epure"].jour .pill.ok{background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] .gp .jauge i:not(.bas):not(.rup),html[data-sz-theme="epure"].jour .gp .jauge i:not(.bas):not(.rup){background:color-mix(in srgb,var(--tx2) 45%,transparent)}
html[data-sz-theme="epure"] .rf-av.tc,html[data-sz-theme="epure"].jour .rf-av.tc{background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
/* L'étiquette imprimée mais pas partie : une action attend (le dépôt) → un voile AMBRE, plus le violet. */
html[data-sz-theme="epure"] tbody tr.attente,html[data-sz-theme="epure"].jour tbody tr.attente{background:color-mix(in srgb,var(--ep-ambre-f) 60%,transparent)}
/* Les compteurs dans les onglets de statut (maquette « 50 commandes ») : écrits par la fenêtre dans TOUS les jeux,
   montrés sous Épuré seulement — une pastille nette, jamais collée au libellé. */
.ed-seg .ct{display:none}
html[data-sz-theme="epure"] .ed-seg .ct,html[data-sz-theme="epure"].jour .ed-seg .ct{display:inline-flex;align-items:center;justify-content:center;min-width:1.6rem;height:1.2rem;margin-left:.4rem;
  padding:0 .35rem;border-radius:99px;font-size:.7rem;line-height:1;font-weight:800;font-variant-numeric:tabular-nums;
  background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] .ed-seg .ct.a,html[data-sz-theme="epure"].jour .ed-seg .ct.a{background:var(--ep-ambre-f);color:var(--ep-ambre-t)}
html[data-sz-theme="epure"] .ed-seg .ct.z,html[data-sz-theme="epure"].jour .ed-seg .ct.z{opacity:.55}
/* Onglets resserrés : avec leurs compteurs, la recherche passait sur une 2e ligne (capture 1400 px). */
html[data-sz-theme="epure"] .ed-seg button,html[data-sz-theme="epure"].jour .ed-seg button{padding:0 .6rem}
html[data-sz-theme="epure"] .cx-barre,html[data-sz-theme="epure"].jour .cx-barre{gap:.45rem}
html[data-sz-theme="epure"] .cx-barre .rf-rch,html[data-sz-theme="epure"].jour .cx-barre .rf-rch{min-width:20rem}
/* ⚠ Le retour à la ligne se décide sur la largeur SOUHAITÉE du bloc (recherche jusqu’à 22rem), pas sur son minimum :
   base 0 et un plancher (recherche 20rem = son texte indicatif ENTIER, mesuré 262 px : banc-champs refuse un indicatif coupé) — la
   recherche se loge sur la ligne quand elle y tient en entier, et passe dessous sinon. */
html[data-sz-theme="epure"] .cx-barre>.droite,html[data-sz-theme="epure"].jour .cx-barre>.droite{flex:1 1 0;min-width:25rem;justify-content:flex-end}
/* LES LIGNES DE TABLEAU À PLAT (phase 3, 2026-11-18) : les maquettes (Produits, Commandes à 50) dessinent des
   rangées séparées d'un filet, pas des cartes arrondies. Les feuilles de document (.feuille, .papier) gardent leur dessin. */
html[data-sz-theme="epure"] table:not(.feuille table):not(.papier table){border-collapse:collapse;border-spacing:0}
html[data-sz-theme="epure"] tbody td{border-left:0;border-right:0;border-top:0;border-radius:0;border-bottom:1px solid var(--v06);background:transparent}
html[data-sz-theme="epure"] tbody td:first-child,html[data-sz-theme="epure"] tbody td:last-child,html[data-sz-theme="epure"] tbody td:only-child{border-radius:0;border-left:0;border-right:0}
html[data-sz-theme="epure"] tbody tr:hover>td{background:var(--v03);border-color:var(--v06)}
html[data-sz-theme="epure"] thead th{border-bottom:1px solid var(--v08);padding-bottom:.55rem}
/* LES LISTES EN RANGÉES (.ls-rang : coupons, cartes-cadeaux, campagnes…) : à plat dans UNE carte blanche, un filet
   entre deux rangées — la grammaire des tableaux des maquettes. La jauge d'usage passe au brun (trois tons). */
html[data-sz-theme="epure"] :has(> .ls-rang){background:var(--f-carte);border:1px solid var(--v08);border-radius:16px;overflow:hidden}
html[data-sz-theme="epure"] .ls-rang{margin:0;border:0;border-radius:0;border-bottom:1px solid var(--v06);background:transparent}
html[data-sz-theme="epure"] .ls-rang:last-child{border-bottom:0}
html[data-sz-theme="epure"] .ls-rang:hover{background:var(--v03)}
html[data-sz-theme="epure"] .jaugeu i{background:var(--sz-btn-prim)}
html[data-sz-theme="epure"] .jaugeu i.plein{background:var(--ep-ambre-t)}
/* LES JAUGES EN TROIS TONS : le vert des jauges (réponses, usage, variantes) passe au brun ou au neutre ; ambre et
   rouge gardent leur sens. Et le trait décoratif au-dessus d'un état vide (absent des maquettes) s'efface. */
html[data-sz-theme="epure"] .jauger i,html[data-sz-theme="epure"] .jaugec i{background:var(--sz-btn-prim)}
html[data-sz-theme="epure"] .gp .jauge i{background:var(--v20)}
html[data-sz-theme="epure"] .gp .jauge i.bas{background:var(--ep-ambre-t)}
html[data-sz-theme="epure"] .gp .jauge i.rup{background:var(--ep-rouge-t)}
html[data-sz-theme="epure"] .vide::before{display:none}
/* PHASE 5 (2026-11-18) — trois écarts communs, relevés sur la Configuration :
   · le PIED restait crème le jour (« html.jour .pied » du socle) : blanc à filet, comme les maquettes ;
   · les TITRES de carte gardaient l'espacement des petites étiquettes en capitales : 15 px gras, sans espacement ;
   · le VERT (« ok ») était un quatrième ton : il devient le texte fort, neutre (trois tons). */
html[data-sz-theme="epure"].jour .pied{background:var(--f-carte);border-top:1px solid var(--v08)}
html[data-sz-theme="epure"] .carte h2:not(:empty){text-transform:none;letter-spacing:0;font-size:15px;font-weight:800;color:var(--tx)}
html[data-sz-theme="epure"].jour{--tx-ok:#1f2533;--tx-ok2:#1f2533}
html[data-sz-theme="epure"]:not(.jour){--tx-ok:#e8ecf2;--tx-ok2:#e8ecf2}
/* Les PASTILLES PARTAGÉES (.rf-pill) en trois tons : vert et bleu deviennent neutres ; ambre et rouge prennent ceux des maquettes. */
html[data-sz-theme="epure"] .rf-pill.vert,html[data-sz-theme="epure"] .rf-pill.bleu{background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] .rf-pill.ambre{background:var(--ep-ambre-f);color:var(--ep-ambre-t)}
html[data-sz-theme="epure"] .rf-pill.rouge{background:var(--ep-rouge-f);color:var(--ep-rouge-t)}
/* REVUE COMPLÈTE (125 fenêtres, 2026-11-18) — les derniers écarts de ton :
   · le bouton « paie » (violet Square) devient le bouton principal brun ;
   · les badges « ok » (vert) et « info » (bleu) deviennent neutres, « warn » l'ambre des maquettes ;
   · l'étiquette « Terminée » des générations, neutre. */
html[data-sz-theme="epure"] button.paie,html[data-sz-theme="epure"].jour button.paie{background:var(--sz-btn-prim);border-color:var(--sz-btn-prim);color:var(--sz-btn-prim-txt)}
html[data-sz-theme="epure"] button.paie:hover:not(:disabled){background:var(--sz-btn-prim-fort);border-color:var(--sz-btn-prim-fort)}
html[data-sz-theme="epure"] .badge.ok,html[data-sz-theme="epure"] .badge.info,html[data-sz-theme="epure"].jour .badge.ok,html[data-sz-theme="epure"].jour .badge.info,html[data-sz-theme="epure"] .etq.fini,html[data-sz-theme="epure"].jour .etq.fini{background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] .badge.warn,html[data-sz-theme="epure"].jour .badge.warn{background:var(--ep-ambre-f);color:var(--ep-ambre-t)}
/* LES BOUTONS BRUNS GARDENT LEUR BRUN AU SURVOL (2026-11-18, sa capture) : le survol générique (gris) les rendait illisibles. */
html[data-sz-theme="epure"] button.prep:hover:not(:disabled),html[data-sz-theme="epure"] button.go:hover:not(:disabled),
html[data-sz-theme="epure"] .tm-tete .prim:hover:not(:disabled),html[data-sz-theme="epure"] button.prim:hover:not(:disabled){
  background:var(--sz-btn-prim-fort);border-color:var(--sz-btn-prim-fort);color:var(--sz-btn-prim-txt)}
/* ══ LE PRINCIPE « MONDAY » (2026-11-18, maquette validée : « c'est la bonne direction ») ══════════════════════
   Sous le titre : les VUES en onglets ; puis UNE barre d'outils — l'action principale à gauche (brune), Rechercher,
   Filtrer (un petit panneau), puis les raccourcis qui filtrent (ambre quand ils sont allumés). Pièces communes :
   .mo-vues, .mo-outils, .mo-o, .mo-pop. */
.mo-vues{flex:none;display:flex;gap:4px;border-bottom:1px solid var(--v08);margin:0 0 12px}
.mo-vues button{height:auto;padding:8px 12px;border:0;border-bottom:2px solid transparent;border-radius:0;margin-bottom:-1px;background:transparent!important;
  font-size:13px;font-weight:600;color:var(--tx2);white-space:nowrap;cursor:pointer}
.mo-vues button:hover{color:var(--tx)}
.mo-vues button.on{color:var(--tx);border-bottom-color:var(--sz-btn-prim)}
html[data-sz-theme="epure"] .mo-vues button{border-top:0!important;border-left:0!important;border-right:0!important;border-radius:0!important;box-shadow:none!important;min-height:0}
/* (Monday) La barre des gestes sur la sélection : absente au repos, elle FLOTTE en bas de la fenêtre dès qu'une ligne est cochée —
   la liste ne saute plus, et plus de bande vide sous la barre d'outils. */
html[data-sz-theme="epure"] .szk-barre.szk-repos{display:none!important}
html[data-sz-theme="epure"] .szk-barre:not(.szk-repos){position:fixed;left:50%;bottom:60px;transform:translateX(-50%);z-index:60;max-width:calc(100vw - 48px);
  background:var(--f-carte)!important;border:1px solid var(--v12)!important;border-radius:14px;box-shadow:0 18px 40px -16px rgba(0,0,0,.45);padding:8px 12px}
.mo-outils{flex:none;display:flex;align-items:center;gap:6px;flex-wrap:nowrap;margin:0 0 14px;min-width:0}
.mo-outils>.prim{height:36px;padding:0 14px;border-radius:9px;font-size:13px;white-space:nowrap}
.mo-sep{flex:none;width:1px;height:20px;background:var(--v10);margin:0 4px}
.mo-rch{flex:0 1 240px;min-width:140px;height:34px}
.mo-o{flex:none;height:34px;padding:0 10px;border-radius:8px;border:0!important;background:transparent!important;font-size:13px;font-weight:600;color:var(--tx);
  display:inline-flex;align-items:center;gap:7px;white-space:nowrap;cursor:pointer}
.mo-o:hover{background:var(--v05)!important}
.mo-o svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.mo-o.actif{background:var(--ep-ambre-f)!important;color:var(--ep-ambre-t)}
.mo-o .nb{font-size:11px;font-weight:800;padding:1px 7px;border-radius:99px;background:var(--ep-ambre-t);color:var(--ep-ambre-f)}
.mo-fil{position:relative;flex:none}
.mo-pop{position:absolute;left:0;top:40px;z-index:30;min-width:240px;padding:6px;border-radius:12px;background:var(--f-carte);border:1px solid var(--v12);
  box-shadow:0 14px 34px -14px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:2px}
.mo-pop button{display:flex;align-items:center;justify-content:space-between;gap:12px;height:34px;padding:0 10px;border:0!important;border-radius:8px;
  background:transparent!important;font-size:13px;font-weight:600;color:var(--tx);white-space:nowrap;cursor:pointer;text-align:left}
.mo-pop button:hover{background:var(--v05)!important}
.mo-pop button.on{background:var(--ep-ambre-f)!important;color:var(--ep-ambre-t)}
.mo-pop .ct{font-size:11.5px;font-weight:800;padding:1px 8px;border-radius:99px;background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
.mo-pop .ct.a{background:var(--ep-ambre-f);color:var(--ep-ambre-t)}
.mo-outils .droite{margin-left:auto;display:flex;align-items:center;gap:6px}
/* LE PRINCIPE « MONDAY » DANS TOUS LES MODULES (2026-11-18) — sans toucher à leur logique : les onglets d'état (.ed-seg)
   deviennent des onglets SOULIGNÉS, comme les vues de Monday ; les boutons de filtre (.rf-jet) deviennent des boutons
   de barre, ambre quand ils filtrent ; la recherche prend la même taille partout ; la barre tient sur une ligne. */
html[data-sz-theme="epure"] .ed-seg{padding:0;border:0;border-radius:0;background:transparent!important;gap:2px;border-bottom:1px solid var(--v08);box-shadow:none}
html[data-sz-theme="epure"] .ed-seg button{height:34px;padding:0 12px;border-radius:0!important;border:0!important;border-bottom:2px solid transparent!important;margin-bottom:-1px;
  background:transparent!important;color:var(--tx2);font-size:13px;font-weight:600;box-shadow:none!important}
html[data-sz-theme="epure"] .ed-seg button:hover{color:var(--tx)}
html[data-sz-theme="epure"] .ed-seg button.on{color:var(--tx);border-bottom-color:var(--sz-btn-prim)!important;background:transparent!important}
/* (2026-11-18, sa capture de l'Atelier : « c'est pas beau ») Un .ed-seg qui sert à CHOISIR (role="group" : outil, matière,
   taille affichée…) n'est pas une rangée d'onglets : en onglets soulignés il se cassait sur deux lignes. Il devient une
   rangée de puces qui passent à la ligne proprement ; le choix actif prend l'accent doux du thème. */
html[data-sz-theme="epure"] .ed-seg[role="group"]{display:flex;flex-wrap:wrap;gap:4px;border-bottom:0}
html[data-sz-theme="epure"] .ed-seg[role="group"] button{height:30px;padding:0 10px;margin:0;border:1px solid var(--v10)!important;border-radius:8px!important;
  background:var(--f-carte)!important;color:var(--tx)!important;font-size:12.5px;white-space:nowrap}
html[data-sz-theme="epure"] .ed-seg[role="group"] button:hover{background:var(--v05)!important}
html[data-sz-theme="epure"] .ed-seg[role="group"] button.on{background:var(--sz-accent-doux)!important;border-color:var(--sz-accent)!important;color:var(--tx-or)!important}
html[data-sz-theme="epure"] .st-onglets button{border-radius:0!important}
/* « ← Configuration » (posé par la coquille quand l'écran vient de la page Configuration) : un lien de retour discret, en tête. */
/* (2026-11-28, « refais le bouton de retour, je n'aime pas ») Un fil d'Ariane : chevron fin + « Configuration » en gris,
   un filet avant le titre ; au survol, le texte s'éclaire. Ni cadre, ni pastille, ni or. */
.sz-retour-cfg,html[data-sz-theme="epure"] .sz-retour-cfg{flex:none;display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 8px 0 4px;
  margin:0 12px 0 -4px;border:0!important;border-radius:7px!important;background:transparent!important;box-shadow:none!important;
  color:var(--tx2)!important;font:inherit;font-size:12.5px!important;font-weight:600!important;letter-spacing:.01em;white-space:nowrap;cursor:pointer;
  position:relative;-webkit-app-region:no-drag;transition:color .15s ease,background .15s ease}
.sz-retour-cfg svg{flex:none;opacity:.85;transition:transform .15s ease}
.sz-retour-cfg::after{content:"";position:absolute;right:-7px;top:6px;bottom:6px;width:1px;background:var(--v12,var(--v08))}
.sz-retour-cfg:hover,html[data-sz-theme="epure"] .sz-retour-cfg:hover{color:var(--tx)!important;background:var(--v05)!important}
.sz-retour-cfg:hover svg{transform:translateX(-2px)}
.sz-retour-cfg:focus-visible{outline:2px solid var(--or);outline-offset:1px}
/* (2026-11-19, banc des contrastes au rendu) Le COMPTEUR d'un onglet (Bons de commande, Transferts…) : l'onglet actif lui
   passait la couleur de son texte (claire la nuit) sur l'accent — illisible. Les compteurs d'onglets sont en ton NEUTRE. */
html[data-sz-theme="epure"] .onglets button .pastille{background:var(--ep-neutre-f)!important;color:var(--ep-neutre-t)!important}
/* (2026-11-18) La case « tout cocher » posée seule au-dessus d'une liste (Coupons, Bons de commande) : une fine bande d'en-tête
   avec son libellé, au lieu d'une case perdue. La barre des gestes, elle, reste flottante en bas quand on coche. */
html[data-sz-theme="epure"] :is(.cp-lot,.lot-rang,.lot-haut):has(.lot-lib){display:flex;align-items:center;gap:10px;padding:6px 14px;margin:0 0 8px;
  border-radius:10px;background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
.lot-lib{font-size:12.5px;font-weight:600;color:var(--tx2);white-space:nowrap}
/* (2026-11-18, sa capture des Transporteurs : « pas comme ça ») Les onglets « en dossiers » (.tr-ong) deviennent les onglets
   soulignés du look, comme partout ailleurs ; leur pastille d'état (point) reste. */
html[data-sz-theme="epure"] .tr-ong{padding:0 16px!important;gap:2px!important;border-bottom:1px solid var(--v08);background:transparent!important}
html[data-sz-theme="epure"] .tr-ong button{height:38px;padding:0 12px!important;border:0!important;border-bottom:2px solid transparent!important;border-radius:0!important;
  margin-bottom:-1px;background:transparent!important;color:var(--tx2)!important;font-size:13px;font-weight:600;box-shadow:none!important;white-space:nowrap}
html[data-sz-theme="epure"] .tr-ong button:hover:not(:disabled){color:var(--tx)!important}
html[data-sz-theme="epure"] .tr-ong button.on{color:var(--tx)!important;border-bottom-color:var(--sz-btn-prim)!important}
/* (2026-11-18, contrôle des fenêtres de Configuration) Les encadrés d'aide « .info » (bleus dans Statistiques, Lancement…) :
   le bleu n'est pas un des trois tons — ils passent en NEUTRE. */
html[data-sz-theme="epure"] .info{background:var(--ep-neutre-f)!important;border:0!important;color:var(--ep-neutre-t)!important;border-radius:10px}
html[data-sz-theme="epure"] .info *{color:inherit!important}
html[data-sz-theme="epure"] .rf-tb .rf-jet,html[data-sz-theme="epure"] .cx-barre .rf-jet{height:34px;padding:0 10px;border-radius:8px;border:0!important;background:transparent!important;
  color:var(--tx);font-size:13px;font-weight:600;box-shadow:none}
html[data-sz-theme="epure"] .rf-tb .rf-jet:hover,html[data-sz-theme="epure"] .cx-barre .rf-jet:hover{background:var(--v05)!important}
html[data-sz-theme="epure"] .rf-tb .rf-jet.on,html[data-sz-theme="epure"] .cx-barre .rf-jet.on{background:var(--ep-ambre-f)!important;color:var(--ep-ambre-t);border:0!important}
html[data-sz-theme="epure"] .rf-rch{height:34px;max-width:260px;border-radius:8px}
html[data-sz-theme="epure"] .cx-barre{gap:6px}
/* (Monday, suite) Les ONGLETS de section (.onglets, 26 fenêtres) : soulignés, comme les vues ; les filtres d'état en
   boutons groupés (.etats, Inventaire) : boutons de barre, ambre quand ils filtrent. */
html[data-sz-theme="epure"] .onglets{background:transparent!important;border-bottom:1px solid var(--v08);padding-bottom:0!important;gap:2px}
html[data-sz-theme="epure"] .onglets button{height:36px;padding:0 12px;border:0!important;border-bottom:2px solid transparent!important;border-radius:0!important;margin-bottom:-1px;
  background:transparent!important;color:var(--tx2)!important;font-size:13px;font-weight:600;box-shadow:none!important}
html[data-sz-theme="epure"] .onglets button:hover{color:var(--tx)!important}
html[data-sz-theme="epure"] .onglets button.actif,html[data-sz-theme="epure"] .onglets button.on{color:var(--tx)!important;border-bottom-color:var(--sz-btn-prim)!important;background:transparent!important}
html[data-sz-theme="epure"] .etats{gap:2px;background:transparent;border:0}
html[data-sz-theme="epure"] .etats button{height:34px;padding:0 10px;border-radius:8px;border:0!important;background:transparent!important;color:var(--tx);font-size:13px;font-weight:600;box-shadow:none}
html[data-sz-theme="epure"] .etats button:hover{background:var(--v05)!important}
html[data-sz-theme="epure"] .etats button.actif{background:var(--ep-ambre-f)!important;color:var(--ep-ambre-t)!important}
/* (Monday, suite) La bascule Détaillé / Compact (.vue-bascule) devient des onglets de vue : texte, souligné quand actif. */
html[data-sz-theme="epure"] .vue-bascule{padding:0;gap:2px;border:0!important;border-radius:0;background:transparent!important}
html[data-sz-theme="epure"] .vue-bascule button{height:34px;padding:0 10px;border:0!important;border-bottom:2px solid transparent!important;border-radius:0!important;
  background:transparent!important;color:var(--tx2)!important;font-size:13px;font-weight:600;box-shadow:none!important}
html[data-sz-theme="epure"] .vue-bascule button.on{color:var(--tx)!important;border-bottom-color:var(--sz-btn-prim)!important;background:transparent!important}
/* (Monday) LES ÉTATS EN CELLULES PLEINES, dans tous les tableaux : une cellule qui ne porte QU'UNE pastille d'état prend sa couleur
   entière (trois tons) ; la pastille s'efface dedans. */
html[data-sz-theme="epure"] tbody td:has(> .rf-pill:only-child){text-align:center;background:var(--ep-neutre-f)!important;border-left:2px solid var(--f-carte)}
html[data-sz-theme="epure"] tbody td:has(> .rf-pill.ambre:only-child){background:var(--ep-ambre-f)!important}
html[data-sz-theme="epure"] tbody td:has(> .rf-pill.rouge:only-child){background:var(--ep-rouge-f)!important}
html[data-sz-theme="epure"] tbody td > .rf-pill:only-child{background:transparent!important;padding:0;font-size:12.5px;font-weight:700;color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] tbody td > .rf-pill.ambre:only-child{color:var(--ep-ambre-t)}
html[data-sz-theme="epure"] tbody td > .rf-pill.rouge:only-child{color:var(--ep-rouge-t)}
html[data-sz-theme="epure"] tbody td > .rf-pill:only-child::before{display:none}
/* (Monday, suite) L'ACTION PRINCIPALE EN TÊTE DE BARRE, tout aligné à gauche : le groupe de droite rejoint la barre ; le bouton
   brun passe premier, la recherche juste après ; les onglets d'état, s'il y en a, prennent leur propre rangée au-dessus. */
html[data-sz-theme="epure"] .rf-tb .rf-droite,html[data-sz-theme="epure"] .cx-barre>.droite{display:contents}
html[data-sz-theme="epure"] .cx-barre{flex-wrap:wrap;row-gap:12px}
html[data-sz-theme="epure"] .cx-barre>.ed-seg{order:-3;flex:1 1 100%}
html[data-sz-theme="epure"] .rf-tb .prim,html[data-sz-theme="epure"] .cx-barre .prim{order:-2}
html[data-sz-theme="epure"] .rf-tb .rf-rch,html[data-sz-theme="epure"] .cx-barre .rf-rch{order:-1}
html[data-sz-theme="epure"] .ls-tete{flex-wrap:wrap;row-gap:12px;gap:6px}
html[data-sz-theme="epure"] .ls-tete>.droite{display:contents}
html[data-sz-theme="epure"] .ls-tete>.ed-seg{order:-3;flex:1 1 100%}
html[data-sz-theme="epure"] .ls-tete .ed-bt.fort{order:-2}
html[data-sz-theme="epure"] .ls-tete .ls-rch{order:-1;height:34px;max-width:260px}
/* ══ SES RETOURS DU 2026-11-18 (soir) : « les couleurs ne sont pas unies », « les entrées ne se démarquent pas »,
   « tout est trop pogné ». Tête de fenêtre UNIE (plus de dégradé), rangées franches (filet, liseré brun, une rangée sur
   deux teintée), gestes de rangée sans cadre, onglets en pastilles (rf-jet data-onglet) soulignés comme les autres. */
html[data-sz-theme="epure"] .tete{background:var(--f-carte)!important;-webkit-backdrop-filter:none;backdrop-filter:none}
html[data-sz-theme="epure"] .mo-vues button{border-top:0!important;border-left:0!important;border-right:0!important;border-bottom:2px solid transparent!important}
html[data-sz-theme="epure"] .mo-vues button.on{border-bottom-color:var(--sz-btn-prim)!important}
html[data-sz-theme="epure"] .ls-note{display:none!important}
html[data-sz-theme="epure"] .ls-liste:has(.ls-rang){background:var(--f-carte);border:1px solid var(--v10);border-radius:14px;overflow:hidden}
html[data-sz-theme="epure"] .ls-liste:has(.ls-rang) :has(> .ls-rang){background:transparent;border:0;border-radius:0}
html[data-sz-theme="epure"] .ls-liste>.lot-rang{margin:0!important;padding:8px 16px!important;background:var(--ep-neutre-f);border-bottom:1px solid var(--v10)}
html[data-sz-theme="epure"] .ls-rang{border-bottom:1px solid var(--v10)!important;box-shadow:inset 3px 0 0 var(--sz-btn-prim)}
html[data-sz-theme="epure"] .ls-rang:nth-child(even){background:var(--f-carte2)}
html[data-sz-theme="epure"] .ls-rang:hover{background:var(--v05)}
html[data-sz-theme="epure"] .ls-rang.eteint{box-shadow:inset 3px 0 0 var(--v16)}
html[data-sz-theme="epure"] .ls-rang .qui b{font-size:14px;font-weight:700;color:var(--tx)}
html[data-sz-theme="epure"] .ls-rang .gestes{gap:2px}
html[data-sz-theme="epure"] .ls-rang .gestes button,html[data-sz-theme="epure"] .ls-rang button.geste{border:0!important;background:transparent!important;box-shadow:none!important;
  color:var(--tx2)!important;height:30px;min-height:0;padding:0 10px;border-radius:8px;font-size:13px;font-weight:600}
html[data-sz-theme="epure"] .ls-rang .gestes button:hover:not(:disabled),html[data-sz-theme="epure"] .ls-rang button.geste:hover:not(:disabled){background:var(--v08)!important;color:var(--tx)!important}
html[data-sz-theme="epure"] .ls-rang .gestes button.danger,html[data-sz-theme="epure"] .ls-rang button.geste.danger{color:var(--ep-rouge-t)!important}
html[data-sz-theme="epure"] .ls-rang .gestes button:disabled,html[data-sz-theme="epure"] .ls-rang button.geste:disabled{opacity:.35}
html[data-sz-theme="epure"] .carte:has(> .rf-tb:only-child){background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}
html[data-sz-theme="epure"] .rf-tb:has(> .rf-jet[data-onglet]){flex-wrap:wrap;row-gap:14px}
html[data-sz-theme="epure"] .rf-tb:has(> .rf-jet[data-onglet])::before{content:"";order:-3;flex:1 1 100%;height:1px;background:var(--v08);margin-top:-15px}
html[data-sz-theme="epure"] .rf-tb > .rf-jet[data-onglet]{order:-4;height:36px;padding:0 12px;border:0!important;border-bottom:2px solid transparent!important;border-radius:0!important;
  background:transparent!important;color:var(--tx2)!important;font-size:13px;font-weight:600;box-shadow:none!important}
html[data-sz-theme="epure"] .rf-tb > .rf-jet[data-onglet]:hover{color:var(--tx)!important}
html[data-sz-theme="epure"] .rf-tb > .rf-jet[data-onglet].on{color:var(--tx)!important;border-bottom-color:var(--sz-btn-prim)!important}
/* « ça prend trop de lignes par entrée » (Factures, Dépenses) : en Épuré, UNE ligne par cellule dans tous les tableaux ; seule la
   colonne principale (la première après la case à cocher) cède la place, et un nom trop long y finit par « … » (le nom entier au
   survol, posé par JS_SOCLE). Les en-têtes ne se coupent plus en deux. */
html[data-sz-theme="epure"] thead th{white-space:nowrap}
html[data-sz-theme="epure"] tbody td{white-space:nowrap}
/* ⚠ (2026-11-19, contrôle des Véhicules : les boutons « Supprimer » sortaient du cadre) La colonne qui CÈDE la place n'est plus
   « la première » (une date, parfois) : c'est toute cellule qui porte un NOM — un gras, une fiche (.rf-prod/.rf-nom) — et
   aucun bouton. Plusieurs peuvent céder ensemble (trajet ET raison) ; chacune finit par « … », le texte entier au survol. */
html[data-sz-theme="epure"] tbody td:is(:has(> b),:has(> strong),:has(.rf-prod),:has(.rf-nom),:has(> div > b)):not(:has(button)):not(.c):not(.d):not(.num){max-width:0;width:38%;min-width:11rem;overflow:hidden;text-overflow:ellipsis}
html[data-sz-theme="epure"] tbody td:is(:has(> b),:has(> strong),:has(.rf-prod),:has(.rf-nom),:has(> div > b)):not(:has(button)):not(.c):not(.d):not(.num) :is(div,b,strong,span:not(.rf-pill):not(.rf-av)){white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
html[data-sz-theme="epure"] tbody td:is(:has(> b),:has(> strong),:has(.rf-prod),:has(.rf-nom),:has(> div > b)):not(:has(button)):not(.c):not(.d):not(.num) :is(b,strong,span:not(.rf-pill):not(.rf-av)){display:inline-block;max-width:100%;vertical-align:bottom}
/* ⚠ (2026-11-19, sa capture des Dépenses : un « … » ISOLÉ après chaque nom) La seconde ligne (.cx-l2 : fournisseur · paiement)
   devenait elle aussi un bloc-en-ligne, posé À CÔTÉ du nom, réduit à son « … ». Une ligne par cellule : dans une cellule
   qui cède, la seconde ligne se retire (le texte entier reste au survol).
   ⚠ Et un MONTANT en gras (td.num > b) était pris pour un nom : il réservait 11 rem et 38 % de la largeur, dans TOUS les
   tableaux — c'est ce qui poussait Taxes et Reçu hors de la carte. Les cellules de chiffres (.num) ne cèdent jamais. */
html[data-sz-theme="epure"] tbody td:is(:has(> b),:has(> strong),:has(.rf-prod),:has(.rf-nom),:has(> div > b)):not(:has(button)):not(.c):not(.d):not(.num) .cx-l2{display:none!important}
/* ⚠ (2026-11-18, sa capture des Dépenses : « c'est ça que tu appelles beau… ») Un nom en GRAS est un élément EN LIGNE :
   overflow:hidden ne le rogne pas — il passait par-dessus les colonnes voisines. La CELLULE se rogne elle-même, et les
   éléments en ligne deviennent des blocs-en-ligne bornés à la cellule, qui finissent par « … ». */
html[data-sz-theme="epure"] .onglets,html[data-sz-theme="epure"] .ls-onglets{margin-bottom:14px}
/* (2026-11-18, sa capture de la Conciliation bancaire : « plein de déformations ») Des onglets DANS la tête (.ed-seg, .onglets — 13
   fenêtres) : titre, onglets et boutons sur une seule rangée se coupaient en deux lignes. En Épuré, les onglets descendent sur
   leur propre rangée sous le titre ; le titre et le résumé ne se coupent plus. */
html[data-sz-theme="epure"] .tete{flex-wrap:wrap;row-gap:0}
html[data-sz-theme="epure"] .tete h1{white-space:nowrap}
html[data-sz-theme="epure"] .tete>:is(.ed-seg,.onglets){order:10;flex:1 1 100%;margin:4px 0 -1px!important;border-bottom:0!important}
html[data-sz-theme="epure"] .tete>:is(.ed-seg,.onglets):empty{display:none}
html[data-sz-theme="epure"] .tete .cx-resume{overflow:visible;text-overflow:clip;flex:0 1 auto}
/* (2026-12-28, sa capture : « Collier pendentif rectangulaire… ») UN TITRE QUI PORTE UN NOM (.tete.nomme : fiches, factures, retours…) ne pousse plus le
   verrou et le plein écran sur une 2e rangée : la tête reste sur une ligne, le nom se coupe par « … » (entier dans l infobulle). */
.tete.nomme{flex-wrap:nowrap!important}
.tete.nomme>h1{flex:0 1 auto;min-width:3.5em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.35}
.tete.nomme>:not(h1){flex-shrink:0;white-space:nowrap}
html[data-sz-theme="epure"] :is(.ed-seg,.onglets,.mo-vues,.vue-bascule) button{white-space:nowrap}
html[data-sz-theme="epure"] .kb-vide *{color:inherit!important;text-decoration:none!important}
/* (2026-11-18, « retire le texte inutile ici ») Les renvois « … : Configuration → … » en tête de liste (Réseaux sociaux, Chat). */
html[data-sz-theme="epure"] :is(.so-renvoi,.ch-renvoi){display:none!important}
/* Fenêtre DÉTACHÉE (cadre retiré, boutons _ □ ✕ dessinés par Windows dans la tête) : la tête tire la fenêtre et laisse la place
   des boutons. La classe sz-wco n'est posée que si Windows dessine vraiment ces boutons (jamais dans le panneau ancré). */
html.sz-wco .tete{-webkit-app-region:drag;min-height:44px;padding-right:calc(100vw - env(titlebar-area-x, 0px) - env(titlebar-area-width, 100vw) + 12px)!important}
html.sz-wco .tete :is(button,a,input,select,label,[role=button]){-webkit-app-region:no-drag}
/* ⚠ PLUS DE CHASSE FIXE DANS LES TABLEAUX (2026-11-21, sa demande : « Photos : codes PH-…, poids 1020 Ko — épuré partout »).
   Codes, numéros, poids et montants des listes prennent la police de l'application ; les chiffres restent alignés
   (chiffres tabulaires). Restent en chasse fixe ce qui EST du code : champs de saisie, <code>, <pre>, <kbd>. */
:is(td,th),:is(td,th) :not(code,pre,kbd,input,textarea,code *,pre *){font-family:inherit!important}
td{font-variant-numeric:tabular-nums}
.rf-code{font-family:inherit!important;letter-spacing:.01em}/* ══ LES ONGLETS UNIFIÉS (2026-11-25, sa demande : « unifie les onglets partout ») ══════════════════════════════════════
   UN SEUL dessin pour toutes les rangées d'onglets du look : le COMMUTATEUR ARRONDI de la Publication (un fond discret, l'onglet
   actif en carte claire et ombrée). Il remplace les onglets soulignés (.onglets, .ed-seg, .vue-bascule), les dossiers des
   Transporteurs (.tr-ong), ceux de l'Atelier (.st-onglets) et du Chat (.ong). Les rangées de CHOIX (.ed-seg[role=group])
   gardent leurs puces. Posé en dernier : ces règles l'emportent sur les précédentes du même look. */
html[data-sz-theme="epure"] :is(.onglets,.tr-ong,.st-onglets,body>.ong,.ed-seg:not([role="group"]),.vue-bascule){display:flex!important;flex-wrap:wrap;align-items:center;
  width:fit-content;max-width:100%;box-sizing:border-box;gap:2px!important;padding:3px!important;border-radius:11px!important;background:var(--v04)!important;
  border:1px solid var(--v07)!important;box-shadow:none!important}
html[data-sz-theme="epure"] body>:is(.onglets,.tr-ong,.st-onglets,.ong){margin:12px 16px 10px!important;max-width:calc(100% - 32px)}
html[data-sz-theme="epure"] .tete>:is(.ed-seg,.onglets){flex:0 1 auto!important;margin:6px 0 4px!important;border:1px solid var(--v07)!important}
html[data-sz-theme="epure"] :is(.onglets,.tr-ong,.st-onglets,body>.ong,.ed-seg:not([role="group"]),.vue-bascule) button{height:32px;padding:0 14px!important;margin:0!important;
  border:0!important;border-radius:8px!important;background:transparent!important;color:var(--tx2)!important;font-size:13px;font-weight:600;box-shadow:none!important;
  white-space:nowrap;display:inline-flex;align-items:center;gap:6px}
html[data-sz-theme="epure"] :is(.onglets,.tr-ong,.st-onglets,body>.ong,.ed-seg:not([role="group"]),.vue-bascule) button:hover:not(:disabled){color:var(--tx)!important;background:var(--v03)!important}
html[data-sz-theme="epure"] :is(.onglets,.tr-ong,.st-onglets,body>.ong,.ed-seg:not([role="group"]),.vue-bascule) button:is(.on,.actif,[aria-selected="true"]){
  background:var(--f-carte)!important;color:var(--tx)!important;box-shadow:0 1px 2px rgba(0,0,0,.28)!important}
html[data-sz-theme="epure"].jour :is(.onglets,.tr-ong,.st-onglets,body>.ong,.ed-seg:not([role="group"]),.vue-bascule) button:is(.on,.actif,[aria-selected="true"]){
  background:#ffffff!important;color:#1d2433!important;box-shadow:0 1px 2px rgba(15,23,42,.14)!important}
html[data-sz-theme="epure"] :is(.onglets,.tr-ong,.st-onglets,body>.ong,.ed-seg:not([role="group"]),.vue-bascule) button:is(.on,.actif,[aria-selected="true"]) *{color:inherit!important}
/* ══ LA PASSE DES ÉCRANS DE CONFIGURATION (2026-11-25, sa demande : « tout bien épuré, bien placé et super beau ») ══════════
   · Les ÉMOJIS DÉCORATIFS (.ic, .em) tombent là où un mot dit déjà tout : titres de carte et de section, onglets, bouton
     principal, encadrés de conseil. Les boutons qui ne portent QU'UNE icône les gardent (ils n'ont pas d'autre texte).
   · Les boutons dorés DANS une carte (« Enregistrer les métriques », « Planifier… ») deviennent des boutons secondaires :
     un seul doré par écran — celui du pied, l'action de la fenêtre. */
html[data-sz-theme="epure"] :is(.stitre,.carte>h2,.carte>h3,.carte .t,.metriques .t,.reco,.th,
  .onglets button,.tr-ong button,body>.ong button,.prim,.pied .prim) > :is(.ic,.em){display:none!important}
html[data-sz-theme="epure"] .carte>h2:not(:empty):not(:has(+ :is(.sous,.desc,.aide,p,small))){margin-bottom:.75rem}
html[data-sz-theme="epure"] :is(.info,.info>b,.entete h3,.entete h2,.aide) > .ic,html[data-sz-theme="epure"] .prot .em{display:none!important}
html[data-sz-theme="epure"] .carte button.prim:not(.pied *):not(:is(.voile,dialog,[role="dialog"]) *){background:var(--v05)!important;border:1px solid var(--v12)!important;color:var(--tx)!important;
  box-shadow:none!important;font-weight:600}
html[data-sz-theme="epure"] .carte button.prim:not(.pied *):not(:is(.voile,dialog,[role="dialog"]) *):hover:not(:disabled){background:var(--v10)!important}
html[data-sz-theme="epure"].jour .carte button.prim:not(.pied *):not(:is(.voile,dialog,[role="dialog"]) *){background:#ffffff!important;border-color:#d4d8e0!important;color:#1d2433!important}
`;

const CSS_VIVANT = `
/* ══ LE LOOK « VIVANT » — MÉLANGE C + D (2026-11-20, sa demande : « je trouve ça mort », puis « fais-moi un mixte de
   C et D partout ») · maquette : https://claude.ai/artifact/PD7Nop2EV99kbdXr5mTtyZ
   C (profondeur et chaleur) : une lueur dorée et bleutée sur la page du thème Épuré (les autres thèmes ont déjà la leur),
   des cartes en relief (reflet en haut, ombre), les en-têtes de tableau dorés.
   D (tableau de bord vivant) : les tuiles de chiffres prennent une couleur chacune, en dégradé doux (vert, bleu, lilas,
   rose, dans l'ordre) ; ce qui va bien redevient VERT. L'ambre et le rouge gardent leur sens : une tuile en état
   (.on, .att, .err, .ok…) n'est pas recolorée.
   ⚠ Les teintes de tuile : 20 % la nuit, 14 % le jour, au coin le plus coloré. Les gris secondaires du thème Épuré sont
     montés d'un cran (comme les autres thèmes) : ils gardent 5 de contraste à cet endroit, les deux modes.
   ⚠ Seulement sous le look Épuré (son look) ; les anciens jeux ne voient rien de ce bloc. */
:root{--vv:#5fd4a4;--vv-1:#5fd4a4;--vv-2:#7cb4f5;--vv-3:#b49cf7;--vv-4:#f08fb8;--vv-pct:20%;
  --ep-vert-f:#173326;--ep-vert-t:#86e0a8}
html[data-sz-theme="epure"].jour{--vv-1:#1f7a57;--vv-2:#2f6aa8;--vv-3:#6a4fb0;--vv-4:#a8436f;--vv-pct:14%;
  --ep-vert-f:#e2f4e8;--ep-vert-t:#1d6a3b}
/* C — la lueur de la page (thème Épuré seul : les autres thèmes en ont une) ; gris secondaires d'un cran, comme les thèmes. */
html[data-sz-theme="epure"][data-sz-teinte="epure"]:not(.jour){--tx2:#a9b2c1;--tx3:#a3acbb;--tx-gris:#a9b2c1;--sz-attenue:#a9b2c1}
html[data-sz-theme="epure"][data-sz-teinte="epure"].jour{--tx2:#4c5363;--tx3:#4c5363;--tx-gris:#4c5363;--sz-attenue:#4c5363}
/* (2026-11-21, sa capture : « je ne dois pas voir de démarcation, on voit clairement que c'est un tableau ») Le fond du
   module prend la couleur EXACTE de ce qui l'entoure dans la fenêtre principale (bande de titre, colonne : --ep-carteN
   #181e29) : aucune lueur, aucun angle — le module ne se lit plus comme un rectangle posé dessus. Les cartes montent
   d'un cran pour rester distinctes du fond. */
html[data-sz-theme="epure"][data-sz-teinte="epure"]:not(.jour){--f-page:#181e29;--f-carte:#1f2633;--f-carte2:#252d3b}
html[data-sz-theme="epure"][data-sz-teinte="epure"]:not(.jour) body{background-color:var(--f-page);background-image:none}
html[data-sz-theme="epure"][data-sz-teinte="epure"]:not(.jour) .tete{background:var(--f-page)!important}
html[data-sz-theme="epure"][data-sz-teinte="epure"].jour body{background-color:var(--f-page);background-attachment:fixed;
  background-image:radial-gradient(55% 45% at 8% 0%,rgba(201,162,122,.12),transparent 70%),radial-gradient(45% 45% at 100% 0%,rgba(124,180,245,.10),transparent 70%)}
/* C — les cartes en relief : un reflet en haut, une ombre portée. */
html[data-sz-theme="epure"]:not(.jour) :is(.carte,.tm-c,.tm-a){background-image:linear-gradient(180deg,var(--v035),transparent 55%);
  box-shadow:inset 0 1px 0 var(--v045),0 8px 22px rgba(0,0,0,.22)}
html[data-sz-theme="epure"].jour :is(.carte,.tm-c,.tm-a,.tm-k){box-shadow:0 1px 2px rgba(16,24,40,.05),0 6px 18px rgba(16,24,40,.06)}
/* C — les en-têtes de tableau à l'accent du thème. */
html[data-sz-theme="epure"] thead th{color:var(--tx-or);border-bottom-color:rgba(var(--or-rgb),.35)}
/* D — les tuiles de chiffres, une couleur chacune. */
html[data-sz-theme="epure"] :is(.tuiles>.tuile,.cx-kpis>.cx-kpi,.inv>div,.tm-kpi>.tm-k):not(.on,.ok,.att,.err,.alerte,.rouge,.ambre,.danger,.warn,.bas,.rup){
  --vv:var(--vv-1);background-image:linear-gradient(140deg,color-mix(in srgb,var(--vv) var(--vv-pct),transparent) 0%,transparent 85%);
  border-color:color-mix(in srgb,var(--vv) 42%,transparent)}
html[data-sz-theme="epure"] :is(.tuiles>.tuile,.cx-kpis>.cx-kpi,.inv>div,.tm-kpi>.tm-k):nth-child(4n+2){--vv:var(--vv-2)}
html[data-sz-theme="epure"] :is(.tuiles>.tuile,.cx-kpis>.cx-kpi,.inv>div,.tm-kpi>.tm-k):nth-child(4n+3){--vv:var(--vv-3)}
html[data-sz-theme="epure"] :is(.tuiles>.tuile,.cx-kpis>.cx-kpi,.inv>div,.tm-kpi>.tm-k):nth-child(4n+4){--vv:var(--vv-4)}
html[data-sz-theme="epure"]:not(.jour) :is(.tuiles>.tuile,.cx-kpis>.cx-kpi,.inv>div,.tm-kpi>.tm-k){box-shadow:0 6px 16px rgba(0,0,0,.18)}
/* D — ce qui va bien redevient vert (doux) ; le bleu « info » reste neutre. */
html[data-sz-theme="epure"] :is(.pill.ok,.pill.bon,.rf-pill.vert,.badge.ok,.etq.fini),
html[data-sz-theme="epure"].jour :is(.pill.ok,.pill.bon,.rf-pill.vert,.badge.ok,.etq.fini){background:var(--ep-vert-f);color:var(--ep-vert-t)}
html[data-sz-theme="epure"] :is(.cx-bon),html[data-sz-theme="epure"].jour :is(.cx-bon){background:var(--ep-vert-f);color:var(--ep-vert-t);border-color:color-mix(in srgb,var(--ep-vert-t) 30%,transparent)}
html[data-sz-theme="epure"] :is(.cx-kpi.ok>b),html[data-sz-theme="epure"].jour :is(.cx-kpi.ok>b){color:var(--ep-vert-t)}
html[data-sz-theme="epure"] tbody td:has(> .rf-pill.vert:only-child){background:var(--ep-vert-f)!important}
html[data-sz-theme="epure"] tbody td > .rf-pill.vert:only-child{color:var(--ep-vert-t)!important}

/* (2026-11-20, sa capture : « ça ne doit pas être carré, je veux que ça se fonde à l'application ») L'en-tête garde la
   couleur EXACTE de la bande de titre de la fenêtre : aucun dégradé, aucun bord — il se fond. La séparation n'est plus
   qu'un filet fin qui naît et s'éteint en fondu, sans angle ; l'icône garde son carré teinté. */
html[data-sz-theme="epure"] .tete{position:relative;background:var(--f-carte)!important;border-bottom-color:transparent!important;box-shadow:none!important}
html[data-sz-theme="epure"] .tete::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:1px;pointer-events:none;
  background:linear-gradient(90deg,transparent,rgba(var(--or-rgb),.55) 12%,color-mix(in srgb,var(--vv-2) 45%,transparent) 55%,transparent 92%)}
html[data-sz-theme="epure"] .tete>.ico{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9px;
  background:rgba(var(--or-rgb),.16);box-shadow:inset 0 0 0 1px rgba(var(--or-rgb),.32);opacity:1}

/* === (2026-11-20) LES IDEES QU'IL A COCHEES (page « Dix idées pour ton nouveau look ») === */
/* 4 — La ligne survolée s'allume : léger fond, liseré doré à gauche. Les cellules d'état pleines gardent leur couleur. */
html[data-sz-theme="epure"] tbody tr:hover>td:not(:has(>.rf-pill:only-child)){background-color:var(--v04)}
html[data-sz-theme="epure"] tbody tr:hover>td:first-child{box-shadow:inset 3px 0 0 var(--or)}
html[data-sz-theme="epure"].jour tbody tr:hover>td:not(:has(>.rf-pill:only-child)){background-color:rgba(var(--or-rgb),.07)}
/* 5 — Des états vivants : le point des pastilles brille ; ce qui est EN COURS (bleu) pulse doucement. */
html[data-sz-theme="epure"] .rf-pill::before{box-shadow:0 0 0 2px color-mix(in srgb,currentColor 22%,transparent),0 0 7px currentColor}
html[data-sz-theme="epure"] .rf-pill.bleu::before{animation:sz-pouls 1.8s ease-in-out infinite}
@keyframes sz-pouls{50%{box-shadow:0 0 0 5px color-mix(in srgb,currentColor 0%,transparent),0 0 12px currentColor}}
/* 6 — Le bouton principal en relief (dégradé, ombre de sa couleur) ; les secondaires des barres d'action en verre. */
html[data-sz-theme="epure"] button.prim:not(:disabled){background-image:linear-gradient(180deg,color-mix(in srgb,var(--sz-btn-prim) 70%,#ffffff),var(--sz-btn-prim) 55%,var(--sz-btn-prim-fort));
  box-shadow:inset 0 1px 0 color-mix(in srgb,var(--sz-btn-prim) 45%,#ffffff),0 6px 16px color-mix(in srgb,var(--sz-btn-prim) 35%,transparent)}
html[data-sz-theme="epure"] button.prim:not(:disabled):hover{filter:brightness(1.05)}
html[data-sz-theme="epure"]:not(.jour) :is(.rf-tb,.barre,.pied,.cx-barre,.tm-tete,.tete,.actions,.bas,.entete) button:not(.prim):not(:disabled):not(.x):not([role="tab"]){
  background-image:linear-gradient(180deg,var(--v06),var(--v02));box-shadow:inset 0 1px 0 var(--v08)}
html[data-sz-theme="epure"].jour :is(.rf-tb,.barre,.pied,.cx-barre,.tm-tete,.tete,.actions,.bas,.entete) button:not(.prim):not(:disabled):not(.x):not([role="tab"]){
  box-shadow:0 1px 2px rgba(15,23,42,.08)}
/* Prime — Le champ actif s'éclaire d'un halo doré. */
html[data-sz-theme="epure"] :is(input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea):focus{border-color:var(--or)!important;
  box-shadow:0 0 0 4px rgba(var(--or-rgb),.18)!important;outline:none}
/* (2026-12-03, sa capture : deux contours) …sauf un champ SANS BORDURE posé dans un cadre qui s'éclaire lui-même (zone de question,
   scan, recherches) : le halo se dessinait DANS le cadre. Les :not() comptent : il faut dépasser (0,5,2). */
html[data-sz-theme="epure"] :is(.saisie,.scan,.rch,.rf-rch) :is(input,textarea):not([type=checkbox]):not([type=radio]):not([type=range]):is(:focus,:focus-visible){
  box-shadow:none!important;border-color:transparent!important;outline:none!important}
/* 7 — Les compteurs d'onglets prennent la couleur de ce qu'ils annoncent (classe posée par JS_VIVANT). */
html[data-sz-theme="epure"] .sz-cpt-ambre{background:var(--ep-ambre-f)!important;color:var(--ep-ambre-t)!important}
html[data-sz-theme="epure"] .sz-cpt-rouge{background:var(--ep-rouge-f)!important;color:var(--ep-rouge-t)!important}
/* 8 — Une liste vide devient un accueil : icône de la fenêtre dans un carré coloré, phrase, bouton pour commencer. */
html[data-sz-theme="epure"] .sz-accueil{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:28px 16px;font-size:14px}
html[data-sz-theme="epure"] .sz-accueil .sz-acc-ic{width:52px;height:52px;border-radius:15px;display:inline-flex;align-items:center;justify-content:center;
  background:color-mix(in srgb,var(--vv) 16%,transparent);color:var(--vv);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--vv) 40%,transparent)}
html[data-sz-theme="epure"] .sz-accueil .sz-acc-ic svg{width:26px;height:26px}
html[data-sz-theme="epure"] .sz-accueil .sz-acc-b{margin-top:4px}
@media (prefers-reduced-motion:reduce){html[data-sz-theme="epure"] .rf-pill.bleu::before{animation:none}}

/* (2026-11-21, sa capture des campagnes : « mets des petits boutons ici, avec label ») Les gestes d'une ligne de liste ne
   sont plus du texte nu : de petits boutons encadrés, le geste principal doré, la suppression en rouge. */
html[data-sz-theme="epure"] .ls-rang .gestes button,html[data-sz-theme="epure"] .ls-rang button.geste{border:1px solid var(--v14)!important;background:var(--v04)!important;
  color:var(--tx)!important;height:28px;padding:0 10px;font-size:12px;border-radius:8px}
html[data-sz-theme="epure"] .ls-rang .gestes button:hover:not(:disabled),html[data-sz-theme="epure"] .ls-rang button.geste:hover:not(:disabled){background:var(--v10)!important}
html[data-sz-theme="epure"] .ls-rang .gestes button.prim,html[data-sz-theme="epure"] .ls-rang button.geste.prim{background:var(--sz-btn-prim)!important;border-color:var(--sz-btn-prim)!important;color:var(--sz-btn-prim-txt)!important}
html[data-sz-theme="epure"] .ls-rang .gestes button.danger,html[data-sz-theme="epure"] .ls-rang button.geste.danger{color:var(--ep-rouge-t)!important;border-color:color-mix(in srgb,var(--ep-rouge-t) 35%,transparent)!important;background:transparent!important}
`;

/* Les THÈMES du look Épuré (src/teintes.js) : en dernier, ils surchargent l'accent et la page d'Épuré. */
const CSS_TEINTES = require('../teintes').css();
module.exports = { CSS_SOCLE: CSS_SOCLE + CSS_JOUR + CSS_PLEIN + CSS_VERROUS + CSS_LOTS + CSS_THEMES + CSS_JOUR_TEXTES + CSS_ETATS + CSS_TUILES + CSS_FINITIONS + CSS_PIED + CSS_HAUTEUR + CSS_TRANSITIONS + CSS_REFONTE + CSS_AIR + CSS_RESPIRE + CSS_COMPTA + CSS_CARBONE + CSS_CTX + CSS_COCHES + CSS_EPURE + CSS_DENSE + CSS_TEINTES,
  CSS_JOUR: CSS_JOUR + CSS_PLEIN + CSS_VERROUS + CSS_LOTS + CSS_THEMES + CSS_JOUR_TEXTES + CSS_ETATS + CSS_TUILES + CSS_FINITIONS + CSS_PIED + CSS_HAUTEUR + CSS_TRANSITIONS + CSS_REFONTE + CSS_AIR + CSS_RESPIRE + CSS_COMPTA + CSS_CARBONE + CSS_CTX + CSS_COCHES + CSS_EPURE + CSS_DENSE + CSS_TEINTES,
  JS_DECORS, JS_FONDS_BIJOU, JS_SOCLE, JS_ACTIVITE, JS_DIRE, JS_CHAMPS, JS_MESURES, JS_BROUILLON, JS_TUILES, JS_BORNER, CSS_THEMES, CSS_FICHE, ICO,
  /* La page, pas son texte : voir l en-tete de ce fichier. */
  TETE, LIEU, SEP_DEC, CSS_SUIVI, fournirThemeDepart, themeDepart: () => { try { return _themeDepart ? _themeDepart() : null; } catch (e) { return null; } } };
/* Le garde des tableaux (JS_CEDER) : sa feuille en DERNIER dans les deux feuilles que chargent les fenêtres. */
module.exports.CSS_SOCLE += CSS_CEDER;
module.exports.CSS_JOUR += CSS_CEDER;
/* Le contrôle des champs (2026-11-26). */
module.exports.CSS_SOCLE += CSS_CHAMPS;
module.exports.CSS_JOUR += CSS_CHAMPS;
/* Le look « vivant » (2026-11-20) : tout en dernier, après les thèmes. */
module.exports.CSS_SOCLE += CSS_VIVANT;
module.exports.CSS_JOUR += CSS_VIVANT;

/* (2026-12-02, sa demande : « quand il n'y a pas de données, fais-moi un fond professionnel, comme pour la Publication,
   et ce partout ») L'ÉTAT VIDE COMMUN : un pictogramme dans un rond, le message centré et aéré. Posé ici, en dernier et
   un cran plus spécifique que le « .vide » de chaque fenêtre, il s'applique aux 300 et quelques états vides sans les
   toucher un par un. Dans une boîte (dialogue), il reste compact. */
const CSS_VIDES = `
html body .vide,html body .mq-vide,html body .vide-page{display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:.75rem;padding:3.2rem 1.5rem;text-align:center;color:var(--tx2);font-size:.9rem;line-height:1.55;min-height:12rem;box-sizing:border-box}
html body .vide::before,html body .mq-vide::before,html body .vide-page::before{content:"";flex:0 0 auto;width:60px;height:60px;border-radius:50%;
  background:var(--v04) url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238fa1b8' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'><path d='M22 12h-6l-2 3h-4l-2-3H2'/><path d='M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z'/></svg>") center/26px 26px no-repeat;border:1px solid var(--v08);
  box-shadow:0 0 0 8px var(--v02)}
html body .vide strong,html body .vide b{color:var(--tx);font-size:1rem}
html body .boite .vide,html body .szc-boite .vide,html body .vide.petit{min-height:0;padding:1.4rem 1rem;gap:.5rem;font-size:.84rem}
html body .boite .vide::before,html body .szc-boite .vide::before,html body .vide.petit::before{width:40px;height:40px;background-size:18px 18px;box-shadow:none}
`;
module.exports.CSS_SOCLE += CSS_VIDES;
module.exports.CSS_JOUR += CSS_VIDES;
