'use strict';

/*
 * FENÊTRE « INVENTAIRE » — NATIVE, LES QUATRE ONGLETS DE L'ÉCRAN DU SITE
 * =============================================================================
 * D'abord bâtie comme « Ajustement de stock » (la liste de réachat, le scan et
 * la grille des variantes), elle porte depuis 1.35.0 l'écran d'inventaire
 * ENTIER : Produits (tuiles, recherche, filtres, SKU, vente finale en lot),
 * Réapprovisionnement, Produits endommagés (avec le rapport imprimable,
 * reconstruit des DONNÉES — celui du site lisait le tableau affiché) et
 * Entrepôt (ajout/édition en ligne, suppression refusée si utilisé).
 * La SUPPRESSION d'un produit se fait ici aussi (demandé le 2026-08-07) : même
 * cœur que la modale du site (`Admin._produitSupprimerEcrire` — nettoyage R2,
 * purge de l'historique), confirmation dans la fenêtre, droits au pont.
 * « Modifier » ouvre l'assistant Produit natif.
 * Elle ne charge aucune page du site et ne fait aucun appel web — tout passe
 * par le pont, qui interroge la fenêtre principale, seule porteuse de la
 * session.
 *
 * ⚠⚠ CE QU'IL A FALLU FAIRE AVANT D'ÉCRIRE UNE SEULE LIGNE D'ICI.
 * `Admin.saveStock` LISAIT LE DOM : elle allait chercher, pour chaque taille ×
 * couleur, les champs `stock-…`, `seuil-…`, `wh-…` de la modale du site. Appelée
 * depuis une fenêtre native — où aucun de ces champs n'existe — chaque lecture
 * aurait rendu `0`. Résultat : l'inventaire ENTIER du produit remis à zéro, sans
 * une erreur, sous un « Inventaire mis à jour. » vert. Une vente ratée se voit
 * dans la minute ; un stock effacé ne se découvre qu'au réassort, des semaines
 * plus tard, quand il n'y a plus rien à quoi le comparer.
 * La règle vit donc dans `Admin._stockEcrire`, qui ne touche à aucun élément
 * d'écran, et la modale du site en est devenue un simple lecteur de grille. Les
 * deux écrans enregistrent par le MÊME chemin.
 *
 * ⚠⚠ L'ÉTAT VIT HORS DE LA LISTE, ET C'EST VITAL ICI.
 * La grille est paginée et filtrable. Si l'on lisait les champs à
 * l'enregistrement, on n'obtiendrait que la PAGE AFFICHÉE — et le cœur, qui
 * exige une grille complète, refuserait ; ou pire, sans ce garde, on écrirait des
 * zéros partout ailleurs. Toute saisie est donc recopiée dans `VARS` à l'instant
 * où elle se fait, et c'est `VARS` — entier — qui part.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit, et un accent grave égaré
 * referme la chaîne et casse toute la fenêtre. C'est arrivé six fois ici.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('inventaire');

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

/* ⚠ LE CORPS NE DEFILE PAS. Seule la GRILLE des variantes peut defiler, et
   seulement quand une page ne tient pas — la pagination existe justement pour
   que cela n arrive pas. Le bouton d enregistrement reste toujours en vue. */
.corps{flex:1 1 auto;min-height:0;padding:.8rem 1.05rem;overflow:hidden;
  display:flex;flex-direction:column;gap:.6rem}

.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.6rem .75rem;flex:0 0 auto;min-height:0}
.carte.plein{flex:1 1 auto;display:flex;flex-direction:column;min-height:0}
.carte h2{margin:0 0 .45rem;font-size:.71rem;text-transform:uppercase;
  letter-spacing:.09em;color:var(--tx2);font-weight:700}
.carte h2 .note{font-weight:400;text-transform:none;letter-spacing:0;color:var(--tx3)}

input,select{font:inherit;color:var(--tx);background:var(--f-0f1826);
  border:1px solid var(--v14);border-radius:8px;padding:.3rem .45rem;
  width:100%;min-width:0}
input:focus,select:focus{outline:none;border-color:var(--or)}
input.manque,select.manque{border-color:#f87171}
#rech{font-size:1rem;padding:.45rem .6rem}

button{font:inherit;cursor:pointer;border-radius:8px;padding:.32rem .7rem;
  border:1px solid var(--v16);background:var(--v05);
  color:var(--tx);transition:background .13s,border-color .13s}
button:hover:not(:disabled){background:var(--v10);border-color:var(--v30)}
button:disabled{opacity:.4;cursor:default}
button.prim{background:var(--or);border-color:var(--or);color:#17202c;font-weight:600}
button.prim:hover:not(:disabled){background:var(--or-clair);border-color:var(--or-clair)}
button.mini{padding:.12rem .42rem;font-size:.74rem}

/* Encarts d avertissement : le meme jaune que l administration. */
.avis{font-size:.78rem;line-height:1.45;border-radius:9px;padding:.45rem .7rem;
  background:rgba(245,158,11,.11);border:1px solid rgba(245,158,11,.42);color:var(--tx-or2)}
.aide{font-size:.73rem;color:var(--tx2);line-height:1.45}
.aide b{color:var(--tx-bleute);font-weight:600}

/* ── Filtres couleur / taille ─────────────────────────────────────────────── */
.filtres{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap;margin-bottom:.45rem}
.filtres .lbl{font-size:.72rem;color:var(--tx2)}
.menu{position:relative}
.menu .voile2{position:fixed;inset:0;z-index:39}
.menu .liste{position:absolute;top:calc(100% + 5px);left:0;z-index:40;min-width:170px;
  max-height:240px;overflow-y:auto;background:var(--f-carte);border:1px solid var(--v14);
  border-radius:9px;box-shadow:0 12px 30px rgba(0,0,0,.45);padding:.3rem}
.menu .liste label{display:flex;align-items:center;gap:.5rem;padding:.3rem .45rem;
  cursor:pointer;font-size:.8rem;border-radius:5px}
.menu .liste label:hover{background:var(--v06)}
.menu .liste input{width:auto}

/* ── La grille des variantes ──────────────────────────────────────────────── */
/* 2026-10-12 : plus de glissiere — toutes les grilles sont en pages (data-pages, JS_PAGES du socle) ; la page
   << Auto >> du serveur tient deja, et une taille fixe choisie (50, 100…) se repagine ici sans defiler. */
.grille{flex:1 1 auto;min-height:0;overflow:hidden}
.grille::-webkit-scrollbar{width:8px}
.grille::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
table{width:100%;border-collapse:collapse;font-size:.86rem}
thead th{position:sticky;top:0;background:var(--f-bande);text-align:left;
  padding:.34rem .5rem;font-size:.71rem;text-transform:uppercase;
  letter-spacing:.06em;color:var(--tx2);font-weight:700}
thead th.c{text-align:center}
tbody td{padding:.24rem .5rem;border-top:1px solid var(--v055);vertical-align:middle}
tbody td.c{text-align:center}
tbody tr.a{background:rgba(34,197,94,.07)}
tbody .var{display:inline-flex;align-items:center;gap:.5rem;white-space:nowrap}
tbody .pastille{width:14px;height:14px;border-radius:50%;flex:0 0 auto;
  border:1px solid rgba(0,0,0,.3)}
tbody .pastille.deg{border-radius:4px}
tbody .nom{font-size:.85rem;font-weight:600}
tbody tr.a .nom{color:var(--tx-ok)}
tbody .code{font-family:ui-monospace,monospace;font-size:.72rem;color:var(--tx-or)}
tbody .rien{color:var(--tx3)}
td.q input,td.s input{width:4.6rem;text-align:center}
td.e select{min-width:8rem}

.pagi{flex:0 0 auto;display:flex;align-items:center;gap:.55rem;padding-top:.45rem;
  margin-top:.35rem;border-top:1px solid var(--v07);
  font-size:.78rem;color:var(--tx2);flex-wrap:wrap}
.pagi .pos{margin-left:auto}
.pagi select{width:auto;padding:.16rem .35rem;font-size:.76rem}

/* ── Liste de reachat et resultats de recherche ───────────────────────────── */
/* Aucune glissiere (2026-10-12) : la liste va en PAGES mesurees (data-pages, JS_PAGES du socle). */
.lignes{flex:1 1 auto;min-height:0;overflow:hidden}
.lg{display:flex;align-items:center;gap:.6rem;padding:.3rem .45rem;border-radius:7px;
  cursor:pointer;font-size:.85rem;border-top:1px solid var(--v05)}
.lg:first-child{border-top:0}
.lg:hover{background:var(--v055)}
.lg .principal{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lg .det{color:var(--tx2);font-size:.78rem}
.lg .fin{flex:0 0 auto;font-size:.78rem;color:var(--tx2);white-space:nowrap}
.lg .q{font-weight:700}
.lg .q.rup{color:var(--tx-err)}
.lg .q.bas{color:var(--tx-att)}

.pied{flex:0 0 auto;display:flex;justify-content:space-between;align-items:center;
  gap:.6rem;padding:.55rem 1.05rem;border-top:1px solid var(--v08);
  background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
.actions{flex:0 0 auto;display:flex;gap:.4rem}
.vide{padding:1.5rem 1rem;text-align:center;color:var(--tx2);font-size:.86rem}

/* Le compte rendu : un voile, pas une boite du systeme — celle-ci s ouvrirait
   DERRIERE la fenetre, comme le decompte d inactivite l a fait. */
.voile{position:fixed;inset:0;background:rgba(8,12,20,.82);display:flex;
  align-items:center;justify-content:center;padding:1.5rem;z-index:50}
.voile .boite{background:var(--f-carte);border:1px solid var(--v12);
  border-radius:13px;padding:1.1rem 1.25rem;max-width:34rem;width:100%;
  max-height:80vh;overflow-y:auto}
.voile h3{margin:0 0 .55rem;font:700 1.05rem/1.25 Georgia,serif}
.voile p{margin:.35rem 0;font-size:.86rem}
.voile .rangee{display:flex;justify-content:space-between;gap:1rem;padding:.22rem 0;
  font-size:.84rem;border-top:1px solid var(--v06)}
.voile .fin2{display:flex;gap:.45rem;justify-content:flex-end;margin-top:.85rem}
.voile textarea{width:100%;font:inherit;font-size:.78rem;color:var(--tx);
  background:var(--f-0f1826);border:1px solid var(--v14);border-radius:8px;
  padding:.4rem .5rem;resize:none}
/* ── Les quatre onglets ───────────────────────────────────────────────────── */
.onglets{flex:0 0 auto;display:flex;gap:.3rem;padding:.55rem 1.05rem;
  border-bottom:1px solid var(--v08);background:var(--f-page)}
.onglets button{border:1px solid transparent;
  border-radius:9px;background:transparent;color:var(--tx2);
  padding:.45rem .95rem;font-size:.84rem;font-weight:600}
.onglets button.actif{background:var(--or);border-color:var(--or);
  color:#17202c;font-weight:700}
.onglets button:hover:not(.actif){background:var(--v05);color:var(--tx)}

/* ── Tuiles de statistiques (onglet Produits) ─────────────────────────────── */
.tuiles{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.6rem;flex:0 0 auto}
.tuile{background:var(--f-carte);border:1px solid var(--v07);
  border-radius:13px;padding:.75rem .95rem;min-width:0}
.tuile .lbl{font-size:.76rem;font-weight:600;
  color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tuile .val{font-size:1.75rem;font-weight:800;line-height:1.15;margin:.2rem 0 .1rem}
.tuile .sub{font-size:.6875rem;color:var(--tx3);white-space:nowrap;overflow:hidden;
  text-overflow:ellipsis}
/* ⚠ La palette du 2026-09-25 : une tuile qui va bien reste GRISE (plus de
   vert), et le cadre ne se colore plus — seul le chiffre d un probleme le fait. */
.tuile.att,.tuile.err{border-color:var(--v07)}
.val.att{color:var(--tx-att)}.val.err{color:var(--tx-err)}.val.bon{color:inherit}
.tuile .sub{font-size:.72rem}
/* Une tuile qui FILTRE se reconnait au survol — et au clavier de la souris
   seulement : pas de :hover-only pour l information, juste pour l affordance. */
.tuile.cliq{cursor:pointer;user-select:none;position:relative}
.tuile.cliq::after{content:"›";position:absolute;top:.55rem;right:.8rem;font-size:1.1rem;color:var(--tx3)}
.tuile.cliq:hover{border-color:var(--or)}
/* La ligne entiere ouvre la fiche (demande le 2026-08-08) : la selection de
   texte avalerait le clic (le bug connu des controles cliquables), donc
   user-select:none sur la ligne — les codes se copient depuis la fiche. */
tbody tr[data-ligne]{cursor:pointer;user-select:none}
tbody tr[data-ligne]:hover td{background:var(--v045)}

/* Pastilles d etat, badges et puce de categorie */
.pill{display:inline-block;font-size:.6875rem;padding:.05rem .5rem;
  border-radius:99px;white-space:nowrap}
.pill.rup{background:rgba(239,68,68,.16);color:var(--tx-err2)}
.pill.bas{background:rgba(245,158,11,.16);color:var(--tx-att)}
.pill.ok{background:rgba(34,197,94,.14);color:var(--tx-ok)}
.pill.neutre{background:rgba(148,163,184,.16);color:var(--tx-gris2)}
.badge{display:inline-block;font-size:.6875rem;padding:0 .4rem;border-radius:99px;
  margin-left:.35rem;vertical-align:1px}
.badge.vente{background:var(--or);color:#17202c}
/* (2026-12-28, sa demande : « plus discret ») l'attente est une mention, pas une pastille : ni fond, ni cadre, ni ambre. */
.prod .l1 .badge.attente{background:transparent!important;border-color:transparent!important;color:var(--tx2)!important;font-weight:400;padding:0;white-space:nowrap}
.suivi-ic{display:inline-grid;grid-template-columns:1.4rem 1.4rem 1.4rem;gap:.35rem;align-items:center;justify-items:center;font-size:1rem;line-height:1}
.plie-ic{display:inline-flex;color:var(--tx2)}.plie-ic svg{width:1.1rem;height:1.1rem;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}
.gp .suiv{width:1%;white-space:nowrap;text-align:center}
.cadran{display:inline-flex;align-items:center;gap:.25rem}.cadran svg{width:13px;height:13px;fill:none;stroke:currentColor;stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.badge.finale{background:#dc2626;color:var(--tx-sur-accent)}
.puce{width:10px;height:10px;border-radius:50%;display:inline-block;
  vertical-align:middle}

button.rouge{background:#dc2626;border-color:#dc2626;color:var(--tx-sur-accent);font-weight:600}
/* La reprise generique du mode jour repeint TOUT bouton en blanc
   (html.jour button, specificite 0,1,2) et l'emporte sur button.rouge
   (0,1,1). Sans cette ligne, ce bouton perd sa couleur en plein jour. */
html.jour button.rouge{background:#dc2626;color:#fff;border-color:#dc2626}
/* ⚠ LE VERT AUSSI, ET POUR LA MÊME RAISON QUE LE ROUGE JUSTE AU-DESSUS. La
   reprise générique du mode jour repeint TOUT bouton en blanc ; sans cette
   ligne, le bouton qui VALIDE perdrait sa couleur en plein jour et deviendrait
   identique à celui qui annule. Une couleur qui porte un sens doit survivre au
   changement de mode.
   ⚠ Le texte passe par le jeton d accent (blanc dans les deux modes), pas par
   une couleur en dur : le relevé du mode jour compte les couleurs écrites à la
   main, et une de plus serait une dette de plus pour rien. */
html.jour button.vert{background:#15803d;border-color:#15803d;color:var(--tx-sur-accent)}
html.jour button.vert:hover:not(:disabled){background:#166534;border-color:#166534}
button.rouge:hover:not(:disabled){background:#ef4444;border-color:#ef4444}
/* ⚠⚠ LE VERT A FONCÉ — #122, mesuré au rendu le 2026-09-17. Blanc sur #16a34a
   donne 3,30, sous le seuil de 4,5 d un texte de 14 px en 600 (600 n est PAS
   gras au sens WCAG : il faut 700, et 18,66 px). #15803d donne 5,02.
   ⚠⚠ ET LE SURVOL ÉTAIT PIRE QUE LE REPOS — 2,28 sur #22c55e. C est le piège de
   ce genre de correction : on règle l état au repos, on laisse l état qu on
   déclenche en visant le bouton. Le survol FONCE désormais (#166534, 7,13) au
   lieu d éclaircir ; le changement reste franc, et il va dans le bon sens.
   ⚠ L un des DEUX vrais défauts sur les dix relevés en mode nuit. */
/* ⚠⚠⚠ ET LE JETON A CHANGÉ AUSSI — UN DÉFAUT PRÉEXISTANT QUE CETTE CORRECTION A
   MIS AU JOUR. Le texte était << var(--tx-blanc) >>, et ce jeton VAUT #1d2433
   EN MODE JOUR : le bouton vert y portait du texte SOMBRE sur du vert, dans les
   deux fenêtres, depuis toujours. Personne ne l avait vu parce que le fond, lui,
   est en dur et ne bascule pas — c est le TEXTE qui bougeait tout seul.
   ⚠ << --tx-sur-accent >> vaut #ffffff dans LES DEUX modes : c est le jeton fait
   pour du texte posé sur une couleur d accent. << --tx-blanc >> est fait pour du
   texte qui doit s inverser avec le fond de la fenêtre — ce n est pas le cas ici.
   ➡ Deux jetons dont le nom se ressemble et dont le rôle est opposé : on lit ce
     qu ils VALENT dans les deux modes, jamais ce que leur nom suggère.
   ⚠⚠ ET L ACCENT GRAVE A REFERMÉ CE GABARIT — NEUVIÈME FOIS, dans ce commentaire
   même, en citant deux noms de jetons. Sept bancs sont devenus rouges d un coup.
   Le garde n est pas la consigne : c est de relancer les bancs après avoir
   écrit. */
button.vert{background:#15803d;border-color:#15803d;color:var(--tx-sur-accent);font-weight:600}
button.vert:hover:not(:disabled){background:#166534;border-color:#166534}

.toolbar{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap;
  margin-bottom:.45rem}
.toolbar input[type=text]{width:15rem}
/* Entrepot (2026-10-04) : la recherche des emplacements partage la rangee du
   filtre et du bouton (elle passait seule sur sa ligne) ; le bouton des lieux
   vit dans le titre. */
.toolbar input[type=search]{flex:1 1 14rem;width:auto;min-width:0}
.h2-act{display:flex;align-items:center;gap:.4rem}
.h2-act > button{margin-left:auto}
.toolbar select{width:auto}
.toolbar .droite{margin-left:auto;display:flex;gap:.4rem;align-items:center}
/* ══ LA REFONTE DE L ONGLET PRODUITS (2026-09-25) ═════════════════════════════
   Sa demande : << je veux que ce soit beau visuellement, pas que ca ressemble a
   un fichier Excel >>, puis, sur la maquette : << trop de couleur, ca fait arc
   en ciel, fais-le plus professionnel >>.
   ➡ LA REGLE DE PALETTE, qui vaut pour la suite : UN seul accent, l or de la
   marque (bouton principal, onglet et filtre actifs, selection). Tout le reste
   en gris. La couleur ne sert plus qu a signaler un PROBLEME : ambre = a
   commander, rouge = rupture. Ce qui va bien reste gris.
   ⚠ TOUT EST SOUS .gp, la classe de la grille des PRODUITS : la table de la
   fiche (les variantes) et celles des autres onglets gardent leur dessin.
   ⚠ Des JETONS partout (--f-carte, --v06, --tx2...) : les six themes et le
   mode jour suivent sans une ligne de plus. L or reste var(--or), comme le
   bouton principal de ce fichier.
   ⚠ LA STRUCTURE DU TABLEAU EST GARDEE (tr[data-ligne], thead, la case du lot)
   parce que le code s y accroche : clic de ligne, mesure de la pagination
   Auto, compteur du lot. Seul le dessin change. */
.gp table{border-collapse:separate;border-spacing:0 6px;font-size:.88rem}
.gp thead th{z-index:3;background:var(--f-carte);font-size:.6875rem;color:var(--tx3);
  padding:.25rem .8rem .1rem;letter-spacing:.08em}
.gp tbody td{padding:.62rem .8rem;border-top:1px solid var(--v06);
  border-bottom:1px solid var(--v06);background:var(--v03);transition:background .13s,border-color .13s}
.gp tbody td:first-child{border-left:1px solid var(--v06);border-radius:11px 0 0 11px}
.gp tbody td:last-child{border-right:1px solid var(--v06);border-radius:0 11px 11px 0}
.gp tbody tr[data-ligne]:hover td{background:var(--v06);border-color:rgba(var(--or-rgb),.35)}
/* La ligne cochee (gestes groupes, 2026-10-29) : le fond de carte de .gp passerait par-dessus celui du socle. */
.gp tbody tr.coche td{background:rgba(var(--or-rgb),.1)}
html.jour .gp tbody tr.coche td{background:rgba(143,111,66,.1)}
.gp .prod{display:flex;align-items:center;gap:.8rem;min-width:0}
.gp .cat{width:2.5rem;height:2.5rem;flex:0 0 auto;border-radius:10px;display:flex;
  align-items:center;justify-content:center;font-weight:800;font-size:.98rem;
  background:var(--v06);border:1px solid var(--v08);color:var(--tx-gris2)}
/* ⚠ UN PEU DE COULEUR, REMISE LE 2026-09-25 — ses mots, sur la version toute
   grise : << tu peux mettre un peu de couleur quand meme, la tu en as trop
   enleve >>. Elle revient LA OU ELLE A UN SENS, et adoucie :
   · le carre de categorie prend la couleur de SA categorie (celle qu il a
     reglee), en teinte a 16 % ; la lettre est eclaircie la nuit, foncee le
     jour, pour rester lisible sur les deux fonds ;
   · ce qui va bien redevient vert (la pastille et la jauge), mais sourd.
   L or reste le SEUL accent des boutons et des selections. */
/* --cc : la couleur de la categorie, posee EN LIGNE par la ligne (style=).
   Chaque var() porte son repli gris, pour que la propriete reste valide. */
.gp .cat.tc{background:color-mix(in srgb,var(--cc,#6d7f96) 16%,transparent);
  border-color:color-mix(in srgb,var(--cc,#6d7f96) 34%,transparent);color:color-mix(in srgb,var(--cc,#6d7f96) 72%,white)}
html.jour .gp .cat.tc{color:color-mix(in srgb,var(--cc,#6d7f96) 55%,black);
  background:color-mix(in srgb,var(--cc,#6d7f96) 14%,white);border-color:color-mix(in srgb,var(--cc,#6d7f96) 32%,white)}
.gp .l1{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}
.gp .nom{font-size:.95rem;font-weight:700}
.gp .l2{display:flex;align-items:center;gap:.4rem;font-size:.74rem;color:var(--tx2);margin-top:.15rem}
.gp .code{font-size:.74rem;color:var(--tx2)}
.gp .badge{margin-left:0;font-size:.6875rem;font-weight:600;padding:.05rem .45rem;
  border-radius:6px;background:transparent;border:1px solid var(--v14);color:var(--tx2)}
.gp .badge.finale{background:var(--v08);border-color:var(--v20);color:var(--tx)}
.gp .vars{font-size:.8rem;color:var(--tx2);white-space:nowrap}
.gp .vars b{color:var(--tx)}
.gp .jauge{display:flex;gap:3px;max-width:12rem;margin-top:.4rem}
.gp .jauge i{flex:1 1 0;height:5px;border-radius:3px;background:color-mix(in srgb,var(--tx-ok) 45%,transparent)}
.gp .jauge i.bas{background:var(--tx-att)}
.gp .jauge i.rup{background:var(--tx-err)}
.gp .stk{display:flex;align-items:center;gap:.7rem;white-space:nowrap}
/* (2026-12-28, sa capture) Trois colonnes DROITES dans la cellule : le nombre à droite, sur la largeur du plus long de la
   liste (--nch, posé par dessinerProduits) ; « unité » et « unités » sur la même largeur ; la pastille part donc toujours du même point. */
.gp .stk .n{display:inline-block;min-width:calc(var(--nch,1) * 1ch);text-align:right;font-variant-numeric:tabular-nums;font-size:1.3rem;font-weight:800;line-height:1}
.gp .stk .n.zero{color:var(--tx-err)}
/* Les onglets Reapprovisionnement, Endommages et Ventes a rabais portent la meme grille (2026-10-12). */
.gp td.fl{width:1.5rem;text-align:right;color:var(--tx3);font-size:1.1rem}
.gp tbody tr[data-ligne]:hover td.fl{color:var(--or)}
.gp .qn{font-size:1.05rem;font-weight:800}
.gp tbody tr.total td{background:transparent;border-color:transparent;font-weight:700;padding-top:.5rem}
.gp tbody tr[data-fac]{cursor:pointer}
.gp .stk .u{display:inline-block;min-width:3em;font-size:.78rem;color:var(--tx2);margin-left:.6rem}
.gp .pill{display:inline-flex;align-items:center;gap:.4rem;font-size:.72rem;font-weight:600;
  padding:.22rem .65rem}
.gp .pill::before{content:"";width:6px;height:6px;border-radius:99px;background:currentColor}
.gp .pill.neutre{background:var(--v05);color:var(--tx2)}
/* .pill.bas et .pill.rup : les regles de base, et leurs reprises du mode jour
   (CSS_JOUR_TEXTES), valent telles quelles. */
.gp td.acts{text-align:right;white-space:nowrap}
.gp .acts button{height:2.2rem;padding:0 .75rem;font-size:.8rem;font-weight:600;
  border-radius:9px;vertical-align:middle;margin-left:.25rem}
.gp .acts button.ico{width:2.2rem;padding:0;display:inline-flex;align-items:center;justify-content:center;
  background:transparent;color:var(--tx2)}
.gp .acts button.ico svg{width:17px;height:17px}
.gp .acts button.ico:hover:not(:disabled){color:var(--tx)}
/* ⚠ SANS FOND ROSE AU SURVOL : en mode jour, le rouge du texte sur ce rose
   tombait a 4,23 (banc-texte-sur-fond). Le pictogramme et le cadre rouges
   suffisent a dire << attention >>. */
.gp .acts button.ico.sup:hover:not(:disabled){color:var(--tx-err);border-color:rgba(239,68,68,.45)}
.gp .acts button.inv{display:inline-flex;align-items:center;gap:.45rem}
.gp .acts button.inv svg{width:16px;height:16px}
/* ── L AFFICHAGE COMPACT (2026-10-12, sa demande : << un affichage compact que je peux desactiver et
   activer >>) : une ligne par produit, sans jauge ; le nom, le SKU et la categorie sur la meme ligne,
   les actions en icones. Retenu sur le POSTE. La pagination Auto remesure la ligne : plus de produits
   par page, jamais de glissiere. */
.gp.compacte table{border-spacing:0 3px;font-size:.84rem}
.gp.compacte tbody td{padding:.3rem .7rem}
.gp.compacte .prod{gap:.6rem}
.gp.compacte .prod>div{display:flex;align-items:baseline;gap:.7rem;min-width:0;flex-wrap:nowrap}
.gp.compacte .cat{width:1.65rem;height:1.65rem;border-radius:7px;font-size:.78rem}
.gp.compacte .nom{font-size:.88rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gp.compacte .l1{flex-wrap:nowrap;min-width:0}
.gp.compacte .l2{margin-top:0;white-space:nowrap}
.gp.compacte .badge{font-size:.6875rem;padding:0 .4rem}
.gp.compacte .jauge{display:none}
.gp.compacte .stk{gap:.5rem}
.gp.compacte .stk .n{font-size:1rem}
.gp.compacte .pill{font-size:.6875rem;padding-top:.08rem;padding-bottom:.08rem}
.gp.compacte .acts button{height:1.75rem;padding:0 .5rem}
.gp.compacte .acts button.ico{width:1.75rem}
.gp.compacte .acts button svg,.gp.compacte .acts button.ico svg{width:15px;height:15px}
.gp.compacte .acts button.inv .tx{display:none}
/* (2026-11-22, sa capture : « le mode compact est affreux ») Les gestes s'EMPILAIENT (le thème Épuré pose les boutons en
   bloc) : chaque rangée prenait trois hauteurs de bouton. En compact, ils restent côte à côte, sans cadre. */
.gp.compacte td.acts{width:1%;white-space:nowrap!important}
.gp.compacte .acts button,.gp.compacte .acts button.ico{display:inline-flex!important;vertical-align:middle;margin:0 0 0 .2rem!important;
  height:1.7rem!important;width:auto!important;padding:0 .4rem!important;border-color:transparent!important;background:transparent!important}
.gp.compacte .acts button.ico,.gp.compacte .acts button.inv{width:1.7rem!important;padding:0!important;justify-content:center}
.gp.compacte .acts button:hover:not(:disabled){background:var(--v06)!important}
.gp.compacte tbody tr{height:auto}
/* LA BASCULE D AFFICHAGE (2026-10-12, sa demande : << un genre de bouton toggle >>) : deux positions
   accolees dans un rail, la position choisie en or. Un bouton d application est PLAT (pas d ombre). */
.vue-bascule{display:inline-flex;align-items:stretch;gap:2px;padding:3px;border-radius:10px;
  background:var(--v04);border:1px solid var(--v12);flex:0 0 auto}
.vue-bascule button{display:inline-flex;align-items:center;gap:.4rem;height:2rem;padding:0 .75rem;
  border:0!important;border-radius:7px;background:transparent!important;color:var(--tx2);font-size:.8rem;font-weight:600}
.vue-bascule button svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round}
.vue-bascule button:hover:not(.on){color:var(--tx);background:var(--v06)!important}
.vue-bascule button.on{background:var(--or)!important;color:#1a1208}
/* LA BARRE SUR DEUX RANGEES (2026-10-12) : les filtres en haut ; dessous, les gestes a droite
   (bascule d affichage, ajouter un produit). Une seule rangee ecrasait la recherche. */
/* ➡ DE RETOUR SUR UNE SEULE LIGNE (2026-10-12, sa demande : « adapte les deux lignes de boutons en une seule »).
   La recherche cede la place en premier ; sous 1240 px (fenetre detachee) la barre repasse sur deux lignes. */
.tb2{flex-wrap:nowrap!important}
.tb2>.rch{flex:1 1 11rem;min-width:8rem}
.tb2>.droite{flex:0 0 auto!important;display:flex;align-items:center;gap:.4rem;margin-left:auto}
@media (max-width:900px){.tb2{flex-wrap:wrap!important;row-gap:.5rem!important}}
/* Les boutons de la barre des produits : meme hauteur que la recherche, libelle net. */
.tb2 .droite>button{height:2.4rem;padding:0 .95rem;border-radius:10px;font-weight:600;font-size:.82rem}
/* La barre d outils de l onglet : champs plus hauts, pastilles d etat.
   ⚠⚠ UNE SEULE LIGNE (sa capture du 2026-09-25, en anglais : les deux boutons
   de droite passaient dessous). flex-wrap:nowrap, et c est la RECHERCHE qui cede
   la place en premier (flex 1 1, plancher 8rem) ; tout le reste garde sa taille
   naturelle et ne se coupe pas. Aucun element retire. */
.tb2{gap:.4rem;margin-bottom:.2rem;flex-wrap:nowrap}
/* Fenetre detachee (2026-10-12) : sous 1240 px la barre passe sur deux lignes plutot que sortir a droite. */
/* La rangée des onglets, avec les gestes de la liste à droite (2026-12-27). */
.inv-rang{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;background:var(--f-page);border-bottom:1px solid var(--v08)}
.inv-rang>.onglets{flex:0 1 auto;border-bottom:0}
.inv-dr{margin-left:auto;display:flex;align-items:center;gap:.4rem;padding-right:1.05rem;white-space:nowrap}
.inv-dr:empty{display:none}
.inv-dr>button{height:2.3rem;padding:0 .8rem;border-radius:10px;font-size:.8rem;font-weight:600}
html[data-sz-theme="epure"] .inv-rang{margin:12px 16px 10px;border-bottom:0;background:transparent}
html[data-sz-theme="epure"] .inv-rang>.onglets{margin:0!important}
html[data-sz-theme="epure"] .inv-dr{padding-right:0}
/* LA LISTE DÉTAILLÉE, SERRÉE (2026-12-27, ses captures : « trop d'espace de perdu », « que les noms ne soient pas trop
   longs », « réduis la police ») : les gestes côte à côte à toute largeur, le nom sur UNE ligne, plus petit, coupé par « … »
   (le nom complet est au survol). */
.gp.detail tbody td{padding-top:.35rem!important;padding-bottom:.35rem!important}
.gp.detail td.pr{width:46%;max-width:0}
.gp.detail .prod>div{flex:1 1 auto;overflow:hidden}
/* (2026-12-31, sa demande : « grossir un peu mes vignettes en réajustant le tableau ») Coins arrondis plutôt qu'un rond : le vêtement se
   voit en entier. La hauteur des deux lignes de texte ; le barillet remesure ses rangées. */
.gp.detail tbody td .prod .rf-av{width:2.75rem;height:2.75rem;border-radius:9px;font-size:.95rem}
.gp.detail tbody td .prod .sz-vig>img{object-fit:contain;max-width:none;max-height:none}   /* la densité très serrée bridait la photo à 1,9rem */
.gp.detail .l1{flex-wrap:nowrap;min-width:0}
.gp.detail .l1 .nom{font-size:.84rem;font-weight:600;min-width:0;max-width:24rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gp.detail .l1 .badge{flex:0 0 auto;white-space:nowrap}
.gp.detail .l2{white-space:nowrap}
.gp.detail .jauge{min-width:7rem;margin-top:.3rem}
.gp.detail .stk .n{font-size:1.05rem}
.gp.detail td.acts{width:1%;white-space:nowrap!important}
.gp.detail td.acts>button{display:inline-flex!important;align-items:center;justify-content:center;vertical-align:middle;height:1.95rem!important;margin:0 0 0 .25rem!important}
.gp.detail td.acts>button.ico{width:1.95rem!important;padding:0!important}
@media (max-width:900px){.tb2{flex-wrap:wrap;row-gap:.4rem}}
.tb2 > *{flex:0 0 auto}
.tb2 .rch{display:flex;align-items:center;gap:.5rem;flex:1 1 13rem;min-width:8rem;max-width:17rem;height:2.4rem;padding:0 .7rem;
  background:var(--f-0f1826);border:1px solid var(--v14);border-radius:10px;color:var(--tx2)}
.tb2 .rch:focus-within{border-color:var(--or)}
.tb2 .rch svg{width:17px;height:17px;flex:0 0 auto}
.tb2 .rch input{border:0;background:transparent;padding:0;height:100%;width:100%}
.tb2 select,.tb2 input#fp-section{height:2.4rem;border-radius:10px}
.tb2 .droite{flex:0 0 auto;display:flex;gap:.4rem;white-space:nowrap}
.tb2 .droite button{height:2.4rem;padding:0 .8rem;border-radius:10px;font-size:.82rem;white-space:nowrap}
.tb2 [data-menu-cats]{height:2.4rem;padding:0 .7rem;border-radius:10px;font-size:.82rem;white-space:nowrap}
/* (2026-12-27, << tout est pogne, ca doit respirer >>) deux rangees : chercher et choisir l etat, puis les filtres. */
.tb3{display:flex;flex-direction:column;gap:.75rem;padding:.35rem .25rem .8rem}
.tb3 .tb2{gap:.75rem;margin:0;padding:0}
.tb3 .tb2 .rch{flex:1 1 16rem;max-width:28rem}
html .tb3 .tb2 .etats{margin-left:auto;gap:2px;padding:3px;border-radius:12px;background:var(--v04,rgba(127,127,127,.08));border:1px solid var(--v08)}
html .tb3 .tb2 .etats button{height:calc(2.4rem - 8px);padding:0 .8rem;border-radius:9px;border:0!important;background:transparent;font-weight:600}
html .tb3 .tb2 .etats button.actif{background:rgba(var(--or-rgb),.16)!important}
.fpan .fbt{display:inline-flex;align-items:center;gap:.5rem;height:2.4rem;padding:0 .95rem;border-radius:12px;font-size:.82rem;font-weight:600;white-space:nowrap}
.fpan .fbt.on{border-color:rgba(var(--or-rgb),.55)}
.fpan .fbt svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round}
.fpan .fbt b{min-width:1.2rem;padding:0 .3rem;border-radius:99px;background:var(--or);color:#17202c;font-size:.7rem;line-height:1.2rem;text-align:center}
.menu .fliste{left:auto;right:0;width:34rem;max-width:calc(100vw - 3rem);padding:1rem;display:flex;flex-direction:column;gap:.9rem;max-height:none;overflow:visible}
.fliste .fg{display:flex;flex-direction:column;gap:.35rem;min-width:0}
/* Deux colonnes égales : Lieu et Section, puis Cabine et Fibre ; les catégories sur trois colonnes égales (2026-12-28). */
.fliste .fg3{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.9rem .75rem}
.menu .fliste .fl{font-size:.74rem;font-weight:600;color:var(--tx2);padding:0}
/* (2026-12-28, sa demande) chaque catégorie sur UNE ligne, en pastille à cocher ; la couleur n est plus qu un point adouci */
.fliste .fcats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45rem}
.menu .fliste .fchip>span:last-child{overflow:hidden;text-overflow:ellipsis}
.menu .fliste .fchip{position:relative;gap:.45rem;height:2.1rem;padding:0 .8rem;border-radius:99px;border:1px solid var(--v10);background:var(--v04,rgba(127,127,127,.08));font-size:.8rem;white-space:nowrap;cursor:pointer}
.menu .fliste .fchip:hover{border-color:var(--v16);background:var(--v08)}
.menu .fliste .fchip.on{border-color:rgba(var(--or-rgb),.6);background:rgba(var(--or-rgb),.16);font-weight:600}
.menu .fliste .fchip input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.menu .fliste .fchip:focus-within{outline:2px solid rgba(var(--or-rgb),.6);outline-offset:1px}
.menu .fliste .fchip .puce{width:.42rem;height:.42rem;margin:0;border-radius:50%;filter:saturate(.45);opacity:.85;flex:none}
.menu .fliste select,.menu .fliste input[type=text]{width:100%!important;min-width:0!important;max-width:none!important;height:2.4rem;border-radius:10px;box-sizing:border-box}
.fliste .fpied{display:flex;justify-content:space-between;gap:.5rem;padding-top:.2rem}
.fliste .fpied button{height:2.2rem;padding:0 .95rem;border-radius:10px}
.fpuces{display:flex;flex-wrap:wrap;gap:.45rem}
.fpuces button{height:1.8rem;padding:0 .7rem;border-radius:99px;font-size:.76rem;font-weight:600;background:rgba(var(--or-rgb),.12);border:1px solid rgba(var(--or-rgb),.35);color:var(--tx)}
@media (max-width:900px){html .tb3 .tb2 .etats{margin-left:0;flex-wrap:wrap}.menu .fliste{right:auto;left:0}}
.etats{display:flex;gap:.25rem}
.etats button{height:2.4rem;padding:0 .65rem;border-radius:10px;font-size:.8rem;white-space:nowrap;
  background:var(--f-0f1826);border-color:var(--v10);color:var(--tx-gris2)}
.etats button.actif{background:rgba(var(--or-rgb),.14);border-color:rgba(var(--or-rgb),.55);
  color:var(--tx-or2);font-weight:700}
/* ── LE MODE JOUR — trois reprises generiques du socle defaisaient le dessin,
   vues sur la capture du 2026-09-25 :
   · html.jour button repeint TOUT bouton en boite blanche, onglets compris ;
   · html.jour .pill.ok remet << Seuil non atteint >> en VERT ;
   · html.jour thead th pose une bande grise sous les en-tetes.
   (La classe << danger >> de la poubelle est devenue << sup >> pour la meme
   raison : html.jour button.danger lui posait un cadre rouge permanent.) */
html.jour .onglets button{background:transparent;border-color:transparent}
html.jour .onglets button.actif{background:rgba(var(--or-jour-rgb),.12);border-color:var(--or-jour);color:#1d2433}
html.jour .gp .pill.neutre{color:var(--tx2)}
html.jour .gp thead th{background:var(--f-carte)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/** Page complète de la fenêtre native « Inventaire » (les quatre onglets).
 *  `id` : vide = onglet Produits ; « onglet:reappro » (ou endommages,
 *  entrepots) = ouvrir sur cet onglet ; tout autre = ouvrir la grille de ce
 *  produit directement. */
function pageInventaire(id) {
  const depart = JSON.stringify(String(id || ''));
  return `${TETE()}
<title>${T("Inventaire — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.inventory}</span><h1 id="titre">${T("Inventaire")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="inv-rang" id="rang"><div class="onglets" id="onglets"></div><span class="inv-dr" id="onglets-dr"></span></div>
<div class="corps" id="corps"></div>
<div class="pied"><span class="msg" id="msg"></span>
  <span class="actions" id="actions"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('inventaire')}
  var msg = document.getElementById('msg');
  var corps = document.getElementById('corps');
  var actions = document.getElementById('actions');
  var sous = document.getElementById('sous');

  var onglets = document.getElementById('onglets'), rang = document.getElementById('rang'), dr = document.getElementById('onglets-dr');

  var CTX = null;      // contexte : entrepots, droit d ecriture, seuil general
  // L onglet courant, et — a l interieur de Reapprovisionnement — la sous-vue.
  var ONGLET = 'produits'; // 'produits' | 'reappro' | 'endommages' | 'entrepots'
  var VUE = 'reappro'; // 'reappro' | 'recherche' | 'produit' (la grille)
  var REAPPRO = [];    // lignes de la liste de reachat
  /* (2026-10-19, lot VOLUME 2) LA PAGE EST DEMANDEE AU COEUR (stock:reappro { page, parPage }) : la
     reponse porte pagine, total, nbAlertes. Un ancien site rend toute la liste (REAPPRO_PG reste null). */
  var REAPPRO_PG = null, REAPPRO_PAGE = 0;
  var TROUVES = [];    // resultats de la recherche par nom
  var PROD = null;     // { id, nom, sku, seuilHerite }
  var VARS = [];       // ⚠ L ETAT DE LA GRILLE, HORS de la liste affichee
  var BASE = null;     // instantane pris a l OUVERTURE — reference du conflit
  var ENTREPOTS = [];
  var FILTRE = { couleur: [], taille: [], menu: null };
  var PAGE = 0, TAILLE_PAGE = 25, GRILLE_AUTO = true;
  var enCours = false;

  // ── Onglet Produits ── La liste est paginee et filtree PAR LE SITE
  // (stock:produits) : la fenetre n envoie que le filtre, jamais un catalogue.
  var PRODS = null;    // derniere reponse de stock:produits
  /* LE BARILLET (2026-12-28, sa demande : << une transition avec la roulette fluide, non saccadee, sur les articles, le principe d un
     barillet >>) : la liste des produits se lit par tranches de 200 et ROULE dans son cadre ; le numero de page n est qu un repere.
     haut : la ligne du dessus ; y : la position ; cible : ou l on va ; tranches : combien sont chargees. */
  var BAR = { cle: '', haut: 0, y: 0, cible: 0, raf: 0, tranches: 1, tops: [], h: 0, tete: 0, peintes: [], fin: null, suite: false, vue: null };
  var BAR_TRANCHE = 200;
  // lieuId et section : sa demande du 2026-08-22 — « qu est-ce que j ai a la
  // Maison ? », la question qu on se pose en preparant une commande.
  // ⚠ AUCUN ACCENT GRAVE ICI : ce commentaire vit dans un gabarit.
  var FP = { q: '', etat: '', cats: [], lieuId: '', section: '', cabine: '', cabIds: null, fibre: '', plie: '', page: 0, parPage: 25, menu: false };
  /* (2026-12-27, sa demande) LA CABINE DANS LA LISTE : quelles fiches l ont, lesquelles ne l ont pas (les vetements seulement ;
     un accessoire n en a jamais). Lu a cote, sans retarder la liste, et relu apres une minute. */
  var CAB = { oui: {}, non: {}, lu: 0, cours: false };
  function lireCabine(){
    if (CAB.cours || Date.now() - CAB.lu < 60000) return;
    CAB.cours = true;
    appeler('cabine:articles', ['photos']).then(function(r){
      CAB.cours = false; CAB.lu = Date.now();
      if (!CAB.refait) { CAB.refait = true; appeler('cabine:rafraichir'); }   // les decoupes d une version precedente, en arriere-plan
      if (!r || !r.ok) return;
      var avant = JSON.stringify([CAB.oui, CAB.non]); CAB.oui = {}; CAB.non = {};
      (r.prets || []).forEach(function(i){ CAB.oui[i] = 1; }); (r.sans || []).forEach(function(i){ CAB.non[i] = 1; });
      if (JSON.stringify([CAB.oui, CAB.non]) === avant || ONGLET !== 'produits') return;
      if (FP.cabine) { FP.cabIds = Object.keys(FP.cabine === 'oui' ? CAB.oui : CAB.non); chargerOnglet(true); return; }
      document.querySelectorAll('[data-cab]').forEach(function(e){ e.innerHTML = cabMarque(e.getAttribute('data-cab')); });
    });
  }
  function cabMarque(id){
    return CAB.oui[id] ? '<span role="img" title="${T("Cabine d’essayage")}" aria-label="${T("Cabine d’essayage")}"><span class="ic">👗</span></span>' : '';
  }
  // L affichage compact de la liste des produits, retenu sur le poste (sous garde).
  var COMPACT = false;
  try { COMPACT = localStorage.getItem('sz-inv-compact') === '1'; } catch (e) {}
  /* << Vente finale en lot >> est parti dans la fenetre Produits en vente (2026-10-12, sa demande). */
  var NB_REAPPRO = null; // compte pour le libelle de l onglet (des qu on le sait)

  /* LES GESTES GROUPES DE L ONGLET PRODUITS (2026-10-29, sa demande : cases toujours visibles). Imprimer les
     etiquettes, assigner les SKU, mettre en vente, vente finale — JAMAIS supprimer en lot (la suppression passe
     par son apercu, qui pose la question de la phototheque produit par produit).
     · etiquettes : les variantes de chaque produit sont LUES (stock:lire, sans verrou), puis UN SEUL envoi a
       l imprimante (stock:etiquettes prend une liste) — selon les quantites EN INVENTAIRE ;
     · SKU et mise en vente : UN appel de lot (stock:skuLot, stock:vendreLot) dont le compte rendu est celui du
       SERVEUR (relecture du 2026-10-29 : les ops unitaires n attendent pas le serveur) ;
     · PAS de vente finale ici : elle vit dans la fenetre Produits en vente (2026-10-12, sa demande).
     La selection vit a l onglet Produits : la quitter la vide (une selection invisible qui s appliquerait plus
     tard serait un piege). */
  var CK = szCoches({
    zone: corps, barre: 'k-barre',
    lignes: function(){ return (PRODS && PRODS.lignes) || []; },
    vue: barVisible, pause: function(){ return !!BAR.raf; },
    // Un autre filtre ou une autre recherche vide la selection ; changer de page la garde.
    contexte: function(){ return JSON.stringify([FP.q, FP.etat, FP.cats, FP.lieuId, FP.section, FP.cabine, FP.fibre, FP.plie]); },
    id: function(l){ return l.id; },
    nom: function(l){ return l.nom || l.sku || l.id; },
    fiche: function(l){ return Object.assign({}, l); },
    compte: ['${T("{0} produit sélectionné")}', '${T("{0} produits sélectionnés")}'],
    actions: [
      { cle: 'etiquettes', libelle: '${T("Imprimer les étiquettes")}', prim: true, cache: function(){ return !(PRODS && PRODS.peutEcrire); },
        pour: function(f){ return !!f.sku && Number(f.unites) > 0; } },
      { cle: 'sku', libelle: '${T("Assigner les SKU")}', cache: function(){ return !(PRODS && PRODS.peutEcrire); },
        pour: function(f){ return !f.sku; } },
      { cle: 'vendre', libelle: '${T("Mettre en vente")}', cache: function(){ return !(PRODS && PRODS.peutEcrire); },
        pour: function(f){ return !!f.sku && !f.enVente; } }
    ],
    geste: function(cle, ids, tous){ return lotGeste(cle, ids, tous); }
  });
  function lotFiche(id){ return CK.fiches()[id] || {}; }
  function lotNom(id){ var f = lotFiche(id); return f.nom || f.sku || id; }
  function lotMotif(r){ return (r && r.detail && r.motif !== 'imprimante' && r.motif !== 'impression') ? String(r.detail) : expliquer(r); }
  function lotDetails(ids){
    return ids.slice(0, 8).map(function(id){ var f = lotFiche(id); return [f.nom || id, f.sku || '${T("sans SKU")}']; })
      .concat(ids.length > 8 ? [['…', '${T("et {0} autres")}'.split('{0}').join(ids.length - 8)]] : []);
  }
  function lotEcartes(ids, tous){
    var n = tous.length - ids.length;
    return n ? ' ' + szPl(n, '${T("{0} autre produit sélectionné ne s’y prête pas : il ne change pas.")}', '${T("{0} autres produits sélectionnés ne s’y prêtent pas : ils ne changent pas.")}').split('{0}').join(n) : '';
  }
  function lotGeste(cle, ids, tous){
    if (!ids.length) return;
    if (cle === 'etiquettes') return lotEtiquettes(ids, tous);
    var sku = cle === 'sku';
    return szConfirmer({ prudent: true, titre: sku ? '${T("Assigner les SKU")}' : '${T("Mettre en vente")}',
      texte: (sku
        ? szPl(ids.length, '${T("{0} produit recevra un code SKU automatique : il deviendra disponible à l’achat.")}', '${T("{0} produits recevront un code SKU automatique : ils deviendront disponibles à l’achat.")}')
        : szPl(ids.length, '${T("{0} produit sera mis en vente en boutique.")}', '${T("{0} produits seront mis en vente en boutique.")}')).split('{0}').join(ids.length) + lotEcartes(ids, tous),
      details: lotDetails(ids),
      oui: (sku ? szPl(ids.length, '${T("Assigner {0} SKU")}', '${T("Assigner {0} codes SKU")}')
                : szPl(ids.length, '${T("Mettre {0} produit en vente")}', '${T("Mettre {0} produits en vente")}')).split('{0}').join(ids.length) }).then(function(oui){
      if (!oui) return;
      dire(sku ? '${T("Attribution des SKU…")}' : '${T("Mise en vente…")}');
      return appeler(sku ? 'stock:skuLot' : 'stock:vendreLot', [ids]).then(function(r){
        if (!r || !r.ok) { dire(lotMotif(r), 'err'); return; }
        var k = Number(r.n) || 0;
        var msg = sku ? szPl(k, '${T("{0} SKU assigné.")}', '${T("{0} SKU assignés.")}').split('{0}').join(k)
          : szPl(k, '${T("{0} produit mis en vente.")}', '${T("{0} produits mis en vente.")}').split('{0}').join(k);
        // (2026-10-26) Un produit en acces anticipe (paliers) n est pas encore visible de tous : on le dit.
        if (!sku && r.anticipes) msg += ' ' + szPl(r.anticipes, '${T("{0} est en accès anticipé : il s’ouvrira à tous plus tard.")}', '${T("{0} sont en accès anticipé : ils s’ouvriront à tous plus tard.")}').split('{0}').join(r.anticipes);
        if (sku && r.sansCode) msg += ' ' + szPl(r.sansCode, '${T("{0} produit est dans une catégorie sans code : aucun SKU possible.")}', '${T("{0} produits sont dans une catégorie sans code : aucun SKU possible.")}').split('{0}').join(r.sansCode);
        if (r.nonConfirmes) msg += ' ' + r.nonConfirmes + ' ${T("non confirmé(s) par le serveur — relancez pour les reprendre.")}';
        dire(msg, r.nonConfirmes ? 'att' : 'bon');
        CK.vider(); chargerOnglet();
      });
    });
  }
  /* Les etiquettes de plusieurs produits : les variantes de chacun sont lues l une apres l autre (stock:lire ne
     prend aucun verrou), puis la confirmation dit combien d etiquettes sortiront, et UN seul envoi part. */
  function lotEtiquettes(ids, tous){
    var items = [], prods = 0, illisibles = 0;
    dire('${T("Lecture des variantes…")}');
    return ids.reduce(function(p, id){
      return p.then(function(){
        return appeler('stock:lire', [id]).then(function(r){
          if (!r || !r.ok) { illisibles++; return; }
          var avant = items.length;
          (r.variantes || []).forEach(function(v){
            var q = parseInt(v.qte, 10) || 0;
            if (v.sku && q > 0) items.push({ sku: v.sku, name: (r.produit && r.produit.nom) || lotNom(id), size: v.taille, color: v.couleur, qty: q });
          });
          if (items.length > avant) prods++;
        });
      });
    }, Promise.resolve()).then(function(){
      if (!items.length) { dire('${T("Aucune variante en stock à imprimer.")}', 'att'); return; }
      var total = items.reduce(function(n, it){ return n + it.qty; }, 0);
      // Tout ce qui n a rien donne a imprimer : ecarte par la barre, ou retenu mais sans variante en stock avec SKU.
      var n = tous.length - prods - illisibles;
      dire('');
      return szConfirmer({ prudent: true, titre: '${T("Imprimer les étiquettes")}',
        texte: szPl(total, '${T("{0} étiquette sera imprimée, selon les quantités en inventaire.")}', '${T("{0} étiquettes seront imprimées, selon les quantités en inventaire.")}').split('{0}').join(total)
          + (n ? ' ' + szPl(n, '${T("{0} autre produit sélectionné n’a rien à imprimer (sans SKU ou sans stock).")}', '${T("{0} autres produits sélectionnés n’ont rien à imprimer (sans SKU ou sans stock).")}').split('{0}').join(n) : '')
          + (illisibles ? ' ' + szPl(illisibles, '${T("{0} produit n’a pas pu être lu : il est laissé de côté.")}', '${T("{0} produits n’ont pas pu être lus : ils sont laissés de côté.")}').split('{0}').join(illisibles) : ''),
        details: [['${T("Produits")}', String(prods)], ['${T("Variantes")}', String(items.length)], ['${T("Étiquettes")}', String(total)]],
        oui: szPl(total, '${T("Imprimer {0} étiquette")}', '${T("Imprimer {0} étiquettes")}').split('{0}').join(total) }).then(function(oui){
        if (!oui) return;
        dire('${T("Impression…")}');
        return appeler('stock:etiquettes', [items]).then(function(z){
          dire(z.ok ? (z.envoyees + ' ' + szPl(z.envoyees, '${T("étiquette envoyée à «")}', '${T("étiquettes envoyées à «")}') + ' ' + z.imprimante + ' ».')
                    : expliquer(z), z.ok ? 'bon' : 'err');
        });
      });
    });
  }

  // ── Onglet Produits endommages ──
  var DMG = null, DMG_AN = 'all';

  // ── Onglet Ventes a rabais (2026-10-04) : le registre des rabais du comptoir ──
  var RAB = null, RAB_AN = 'all', RAB_Q = '', rabT = null;

  // ── Onglet Entrepot ──
  var WHS = null;
  var WH_EDIT = null;  // null | { id:'' (ajout) | id (edition) }
  var LX_EDIT = null;  // idem pour les LIEUX (batiment + adresse)
  // Filtres de la liste des emplacements — sa demande du 2026-08-22.
  var WH_FILTRE = { lieu: '', txt: '' };

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  // ⚠ Une BONNE nouvelle s efface d elle-meme : << Fiche produit ouverte dans sa
  // fenetre >> qui reste affiche des heures finit par mentir. Les ERREURS et les
  // avertissements, eux, restent — on doit pouvoir les lire en revenant.
  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  // ⚠ CHAQUE REFUS A SA PHRASE. Un ecran muet sur un refus de droit ressemble a
  // une panne, et l on cherche partout sauf dans les permissions.
  var MOTIFS = {
  maj_en_cours: '${T("Mise à jour en cours. Opération suspendue.")}',
    session:            '${T("Session requise. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne permet pas de modifier l’inventaire.")}',
    indisponible:       '${T("Module indisponible. Actualisez la fenêtre principale (Ctrl+R).")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("Fenêtre principale indisponible. Actualisez-la (Ctrl+R).")}',
    operation_inconnue: '${T("Mise à jour de l’application requise.")}',
    introuvable:        '${T("Ce produit n’existe plus.")}',
    verrou:             '${T("Produit ouvert par un autre utilisateur.")}',
    session_expiree:    '${T("Session expirée. Inventaire non enregistré. Reconnectez-vous.")}',
    reseau:             '${T("Inventaire NON enregistré (réseau). Réessayez.")}',
    agent_absent:       '${T("Impression indisponible dans cette fenêtre.")}',
    aucune_etiquette:   '${T("Aucune étiquette à imprimer (quantité 0).")}',
    imprimante:         '${T("Aucune imprimante de codes-barres prête — voir Configuration puis Imprimantes.")}',
    impression:         '${T("L’impression a échoué.")}',
    categorie_sans_code: '${T("Aucun code de catégorie configuré.")}',
    aucun_produit:      '${T("Aucun produit sélectionné.")}',
    code_requis:        '${T("Donnez au moins un lieu, un casier ou une section.")}',
    // Les LIEUX (2026-08-22). ⚠ Sans ces phrases, ces refus tomberaient sur
    // « Erreur inattendue » : le pont les nomme, la fenêtre doit les traduire.
    nom_requis:         '${T("Donnez un nom au lieu.")}',
    lieu_introuvable:   '${T("Ce lieu n’existe plus — rechargez l’écran.")}',
    version_coquille:   '${T("Mise à jour de l’application requise.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    if (m === 'verrou') return szQui(MOTIFS.verrou, r);
    if ((m === 'imprimante' || m === 'impression') && r.detail) return MOTIFS[m] + ' ' + esc(r.detail);
    // Les refus RACONTES du nouvel onglet Produits / Entrepot.
    if (m === 'collision') return '${T("Impossible :")} ' + esc(r.avant) + ' deviendrait ' + esc(r.apres) + '${T(", déjà utilisé.")}';
    if (m === 'emplacement_utilise') return '${T("Suppression impossible —")} ' + (r.n || '?')
      + ' ' + szPl(r.n, '${T("variante utilise l’emplacement")}', '${T("variantes utilisent l’emplacement")}') + ' ' + esc(r.code || '') + '${T(". Réassignez-les d’abord.")}';
    if (m === 'lieu_utilise') return '${T("Suppression impossible —")} ' + (r.n || '?')
      + ' ' + szPl(r.n, '${T("emplacement est dans le lieu")}', '${T("emplacements sont dans le lieu")}') + ' ' + esc(r.nom || '') + '${T(". Déplacez-les d’abord.")}';
    // ⚠ Deux lieux du même nom rendraient les libellés d'emplacement
    // indiscernables — et c'est le libellé que l'import CSV retrouve.
    if (m === 'nom_double') return '${T("Un lieu s’appelle déjà «")} ' + esc(r.nom || '') + ' ».';
    return szQui(MOTIFS[m], r) || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.');
  }

  /* ⚠ UN SEUL POINT D APPEL, AVEC LE RATTRAPAGE CHAINE. Le second argument de
     << then >> ne rattrape que le rejet de la promesse d avant : ce que le premier
     LEVE lui passe a cote et devient un rejet non traite, invisible dans une
     fenetre native. Cette nuance a couche la fenetre Imprimantes pendant quatre
     versions publiees. Ici, tout passe par appeler(). */
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }

  function vide(titre, detail){
    corps.innerHTML = '<div class="carte plein"><div class="vide"><strong>' + esc(titre)
      + '</strong><div style="margin-top:.4rem">' + esc(detail || '') + '</div></div></div>';
    actions.innerHTML = '';
  }

  // ══ DESSIN ════════════════════════════════════════════════════════════════
  // ⚠ TOUT LE DESSIN PASSE PAR ICI, et rien d autre n ecrit dans le corps : c est
  // ce qui rend la fenetre eprouvable au chargement (voir le garde-fou).
  function dessiner(){
    // La grille d un produit prend la fenetre entiere : les onglets s effacent,
    // le << Retour >> ramene a l onglet d ou l on vient.
    if (VUE === '${T("produit")}') { rang.style.display = 'none'; dessinerProduit(); return; }
    rang.style.display = '';
    dessinerOnglets();
    if (ONGLET === 'produits') { dessinerProduits(); return; }
    if (ONGLET === 'endommages') { dessinerEndommages(); return; }
    if (ONGLET === 'rabais') { dessinerRabais(); return; }
    if (ONGLET === 'entrepots') { dessinerEntrepots(); return; }
    dessinerListe();
  }

  function dessinerOnglets(){
    var reappro = (NB_REAPPRO === null) ? '' : (NB_REAPPRO ? ' (' + NB_REAPPRO + ')' : '');
    var defs = [
      ['produits', '${T("Produits")}'],
      ['reappro', '${T("Réapprovisionnement")}' + reappro],
      ['endommages', '${T("Produits endommagés")}'],
      ['rabais', '${T("Ventes à rabais")}'],
      ['entrepots', '${T("Entrepôt")}']
    ];
    onglets.innerHTML = defs.map(function(d){
      return '<button data-onglet="' + d[0] + '"' + (ONGLET === d[0] ? ' class="actif"' : '')
        + '>' + d[1] + '</button>';
    }).join('');
    /* (2026-12-27, sa capture) « Détaillé / Compact » et « Ajouter un produit » vivent sur la rangée des onglets : dans la
       barre de filtres, ils prenaient une deuxième ligne. */
    dr.innerHTML = (ONGLET !== 'produits' || !PRODS) ? '' : '<span class="vue-bascule" role="group" aria-label="${T("Affichage de la liste")}">'
      +   '<button type="button" data-vue="detail" aria-pressed="' + (!COMPACT) + '" class="' + (!COMPACT ? 'on' : '') + '" title="${T("Affichage détaillé")}" aria-label="${T("Affichage détaillé")}">'
      +     '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2.5" width="12" height="4.5" rx="1.2"/><rect x="2" y="9" width="12" height="4.5" rx="1.2"/></svg></button>'
      +   '<button type="button" data-vue="compact" aria-pressed="' + COMPACT + '" class="' + (COMPACT ? 'on' : '') + '" title="${T("Affichage compact : une ligne par produit, plus de produits par page")}" aria-label="${T("Compact")}">'
      +     '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3.5h12M2 6.5h12M2 9.5h12M2 12.5h12"/></svg></button>'
      + '</span>'
      // ⚠ CE BOUTON MANQUAIT (#6) : depuis l inventaire, il fallait sortir vers
      // l ecran Produits pour en creer un. L op existait deja cote pont, elle
      // n etait simplement offerte nulle part ici.
      + (PRODS.peutAjouterProduit ? '<button class="mini prim" id="btn-nouveau-${T("produit")}">${T("+ Ajouter un produit")}</button>' : '');
  }
  dr.onclick = function(ev){ if (ONGLET === 'produits' && corps.onclick) corps.onclick(ev); };

  // Pose UNE fois : le conteneur des onglets n est jamais remplace, seulement
  // son contenu — l ecouteur delegue survit donc a tous les redessins.
  onglets.onclick = function(ev){
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-onglet]') : null;
    if (!b) return;
    var cible = b.getAttribute('data-onglet');
    if (cible === ONGLET) return;
    // Quitter l Entrepot referme toute ligne d ajout/edition en cours — comme
    // l ecran du site. Quitter Produits sort du mode lot : une selection
    // invisible qui s appliquerait plus tard serait un piege.
    if (cible !== 'entrepots') { WH_EDIT = null; LX_EDIT = null; }
    if (ONGLET === 'produits' && CK.n() && !CK.occupe()) CK.vider();   // la selection ne survit pas a l onglet
    ONGLET = cible;
    VUE = 'reappro';
    dire('');
    // Redessine tout de suite (cache ou << Chargement… >>) : un onglet qui ne
    // reagit qu a l arrivee de la reponse semble mort.
    dessiner();
    chargerOnglet();
  };

  function dessinerListe(){
    var enRecherche = VUE === 'recherche';
    var lignes = enRecherche ? TROUVES : REAPPRO;
    var nbListe = (!enRecherche && REAPPRO_PG) ? (REAPPRO_PG.total || 0) : lignes.length;
    var h = '<div class="carte">'
      + '<input aria-label="${T("Scannez une étiquette, ou tapez un nom de produit")}" id="rech" autocomplete="off" placeholder="${T("Scannez une étiquette, ou tapez un nom de produit…")}">'
      + '<div class="aide" style="margin-top:.35rem">${T("Un code de variante scanné ouvre directement sa fiche.")} '
      + '${T("Trois caractères minimum pour une recherche par nom.")}</div>'
      + '</div>';

    h += '<div class="carte plein"><h2>' + (enRecherche
        ? '${T("Résultats")} <span class="note">— ' + lignes.length + ' '
          + (lignes.length > 1 ? '${T("produits")}' : '${T("produit")}') + '</span>'
        /* ⚠ LES DEUX ALTERNATIVES EN ENTIER, plus de << s >> colle : c est la
           faute qui donnait << 11 variantes to restock >> sur sa capture. */
        : '${T("À réapprovisionner")} <span class="note">— ' + nbListe + ' '
          + (nbListe > 1 ? '${T("variantes sous leur seuil")}' : '${T("variante sous son seuil")}')
          + '</span>') + '</h2>';

    if (!lignes.length) {
      h += '<div class="vide">' + (enRecherche
        ? '${T("Aucun produit trouvé.")}'
        : '${T("✓ Aucune variante à réapprovisionner — toutes sont au-dessus de leur seuil.")}')
        + '</div>';
    } else {
      if (enRecherche) h += '<div class="lignes" data-pages="inventaire-recherche">';
      if (enRecherche) {
        lignes.forEach(function(a){
          h += '<div class="lg" data-pid="' + esc(a.id) + '">'
            + '<span class="principal"><strong>' + esc(a.nom) + '</strong>'
            + (a.code ? ' <span class="code">' + esc(a.code) + '</span>' : '')
            + '</span>'
            + '<span class="fin">' + a.unites + ' ' + (a.unites > 1 ? '${T("unités")}' : '${T("unité")}')
            + ' · ' + a.variantes + ' ' + (a.variantes > 1 ? '${T("variantes")}' : '${T("variante")}')
            + (a.alertes ? ' · <span class="q bas">' + a.alertes + ' ${T("à commander")}</span>' : '')
            + '</span></div>';
        });
      } else {
        // ⚠ MEME TRI QUE L ECRAN DU SITE (il vient deja trie du pont) : ce qui est
        // a zero d abord, puis le plus proche de la rupture EN PROPORTION.
        /* AU LOOK DE LA GRILLE PRODUITS (2026-10-12, sa demande) : la photo dans le rond, le nom et sa
           ligne secondaire, la variante, la quantite en grand contre son seuil, une pastille. */
        h += '<div class="grille gp' + (COMPACT ? ' compacte' : '') + '" data-pages="inventaire-reappro"' + (REAPPRO_PG ? szPagesCoeurAttr(REAPPRO_PG) : '') + '><table><thead><tr>'
          + '<th>${T("Produit")}</th><th>${T("Variante")}</th><th>${T("Inventaire")}</th><th></th></tr></thead><tbody>';
        lignes.forEach(function(r){
          var ini = String(r.categorieNom || r.nom || '?').charAt(0).toUpperCase();
          h += '<tr data-ligne="' + esc(r.produitId) + '" data-pid="' + esc(r.produitId) + '" title="${T("Ouvrir la fiche d’inventaire")}">'
            + '<td><div class="prod">' + szVignette(r.image, ini, r.couleurCat, r.categorieNom)
            +   '<div style="min-width:0"><div class="l1"><span class="nom">' + esc(r.nom) + '</span></div>'
            +   '<div class="l2">' + (r.sku ? '<span class="code">' + esc(r.sku) + '</span>' : '<span class="rien">${T("sans SKU")}</span>')
            +     (r.categorieNom ? '<span>·</span><span>' + esc(r.categorieNom) + '</span>' : '') + '</div></div></div></td>'
            /* ⚠ LE LIBELLE S AFFICHE, LA DONNEE RESTE — voir la fiche de src/langue/couleurs.js. */
            + '<td><div class="vars"><b>' + esc(r.taille) + '</b> · ' + esc(r.couleurLibelle || r.couleur) + '</div></td>'
            + '<td><div class="stk"><span><span class="n' + (r.qte === 0 ? ' zero' : '') + '">' + r.qte + '</span>'
            +   '<span class="u">/ ${T("seuil")} ' + r.seuil + '</span></span>'
            +   (r.rupture || r.qte === 0 ? '<span class="pill rup">${T("Rupture")}</span>' : '<span class="pill bas">${T("Sous le seuil")}</span>') + '</div></td>'
            + '<td class="fl" aria-hidden="true">›</td></tr>';
        });
        h += '</tbody></table>';
      }
      h += '</div>';
    }
    h += '</div>';
    corps.innerHTML = h;

    actions.innerHTML = enRecherche ? '<button id="btn-retour">${T("← Réapprovisionnement")}</button>'
      /* (2026-10-27, point C de la refonte) De la liste « a commander » au BON DE COMMANDE FOURNISSEUR : la fenetre
         des bons s ouvre sur son onglet « A commander », qui regroupe ces lignes par fournisseur. */
      : ((lignes.length && CTX && CTX.peutEcrire) ? '<button class="prim" id="btn-commander"><span class="ic">🧾</span> ${T("Préparer les bons de commande fournisseurs")}</button>' : '');
    var bc = document.getElementById('btn-commander');
    if (bc) bc.onclick = function(){
      appeler('bc:voeu', ['proposer']).then(function(){
        if (P && P.ouvrirModule) { P.ouvrirModule('bons-commande'); dire('${T("Les bons de commande fournisseurs s’ouvrent…")}'); }
      });
    };
    brancherListe();
  }

  // ── La grille d un produit ────────────────────────────────────────────────
  function visibles(){
    return VARS.filter(function(v){
      return (!FILTRE.couleur.length || FILTRE.couleur.indexOf(v.couleur) >= 0)
          && (!FILTRE.taille.length || FILTRE.taille.indexOf(v.taille) >= 0);
    });
  }

  function dessinerProduit(){
    var lot = visibles();
    var pages = Math.max(1, Math.ceil(lot.length / TAILLE_PAGE));
    if (PAGE > pages - 1) PAGE = pages - 1;
    if (PAGE < 0) PAGE = 0;
    var debut = PAGE * TAILLE_PAGE;
    var page = lot.slice(debut, debut + TAILLE_PAGE);

    var h = '';
    // ⚠ LES DEUX AVERTISSEMENTS DE L ECRAN DU SITE, repris au mot : sans entrepot
    // on ne peut pas assigner d emplacement, et sans SKU de base il n y a ni code
    // de variante ni etiquette.
    if (!ENTREPOTS.length) {
      h += '<div class="avis"><span class="ic">⚠</span> ${T("Aucun emplacement configuré — créez-en un dans")} '
        + '${T("Inventaire puis Entrepôt pour pouvoir en assigner un aux variantes en stock.")}</div>';
    }
    if (!PROD.sku) {
      h += '<div class="avis"><span class="ic">⚠</span> ${T("Ce produit n’a pas de SKU de base — assignez-lui un SKU")} '
        + '${T("dans la liste d’inventaire pour générer les codes de variante et les étiquettes.")}</div>';
    }

    h += '<div class="carte plein">';
    h += '<h2>' + esc(PROD.nom)
      + (PROD.sku ? ' <span class="note">— ' + esc(PROD.sku) + '</span>' : '')
      + ' <span class="note">· ' + VARS.length + ' '
      + (VARS.length > 1 ? '${T("variantes")}' : '${T("variante")}')
      + '</span></h2>';

    h += dessinerFiltres();

    if (!lot.length) {
      h += '<div class="vide">${T("Aucune variante ne correspond aux filtres.")}</div>';
    } else {
      h += '<div class="grille" data-pages="inventaire-variantes"><table><thead><tr>'
        + '<th>${T("Variante")}</th><th>${T("Code")}</th><th class="c">${T("Qté")}</th>'
        + '<th class="c">${T("Seuil")}</th><th>${T("Emplacement")}</th><th class="c"></th>'
        + '</tr></thead><tbody>';
      page.forEach(function(v){
        var i = VARS.indexOf(v);
        var actif = (parseInt(v.qte, 10) || 0) > 0;
        var deg = String(v.teinte || '').indexOf('linear-gradient') === 0;
        var manqueLieu = actif && !v.entrepot && ENTREPOTS.length;
        h += '<tr class="' + (actif ? 'a' : '') + '" data-l="' + i + '">'
          + '<td><span class="var">'
          +   '<span class="pastille' + (deg ? ' deg' : '') + '" style="background:'
          +   esc(v.teinte || '#ccc') + '"></span>'
          +   '<span class="nom">' + esc(v.taille) + ' / ' + esc(v.couleurLibelle || v.couleur) + '</span></span></td>'
          + '<td>' + (v.sku ? '<span class="code">' + esc(v.sku) + '</span>'
                            : '<span class="rien">—</span>') + '</td>'
          + '<td class="q"><input type="number" min="0" data-q="' + i + '" value="' + (parseInt(v.qte, 10) || 0) + '"'
      +   ' aria-label="' + esc('${T("Quantité —")} ' + v.taille + ' / ' + (v.couleurLibelle || v.couleur)) + '"></td>'
          // ⚠ TEXTE DE REMPLACEMENT = LE SEUIL HERITE, jamais une valeur posee dans
          // le champ : la poser en ferait une EXCEPTION que vider n effacerait plus.
          + '<td class="s"><input type="number" min="0" data-s="' + i + '" value="' + esc(v.seuil)
          +   '" placeholder="' + esc(PROD.seuilHerite == null ? '' : PROD.seuilHerite)
          +   '" title="${T("Seuil de cette variante — vide = celui du produit")}"'
          +   (v.seuil === '' ? ' style="opacity:.6"' : '') + '></td>'
          + '<td class="e"><select data-e="' + i + '"'
          +   ' aria-label="' + esc('${T("Emplacement —")} ' + v.taille + ' / ' + (v.couleurLibelle || v.couleur)) + '"'
          +   (manqueLieu ? ' class="manque"' : '') + '>'
          +   '<option value="">—</option>'
          +   ENTREPOTS.map(function(w){
                return '<option value="' + esc(w.id) + '"' + (v.entrepot === w.id ? ' selected' : '')
                  + '>' + esc(w.code || w.nom || w.id) + '</option>'; }).join('')
          +   '</select></td>'
          + '<td class="c">' + (v.sku
              ? '<button class="mini" data-etiq="' + i + '" title="${T("Imprimer les étiquettes de cette variante")}"><span class="ic">🖨</span></button>'
              : '') + '</td>'
          + '</tr>';
      });
      h += '</tbody></table></div>';

      h += '<div class="pagi">'
        + '<span>${T("Afficher")}</span><select id="pg-taille" aria-label="${T("Nombre de lignes par page")}">'
        + '<option value="auto"' + (GRILLE_AUTO ? ' selected' : '') + '>Auto</option>'
        + [5, 10, 25, 50, 9999].map(function(n){
            return '<option value="' + n + '"' + (!GRILLE_AUTO && TAILLE_PAGE === n ? ' selected' : '') + '>'
              + (n === 9999 ? '${T("Tout")}' : n) + '</option>'; }).join('')
        + '</select><span>${T("par page")}</span>'
        + '<span class="pos avec-nav"><span>' + lot.length + ' ' + (lot.length > 1 ? '${T("variantes")}' : '${T("variante")}') + '</span>' + szPagesNav(PAGE, pages)
        + '</span></div>';
    }

    h += '';
    h += '</div>';
    corps.innerHTML = h;

    actions.innerHTML = '<button id="btn-retour">${T("← Liste")}</button>'
      + (PROD.sku ? '<button id="btn-tout"><span class="ic">🖨</span> ${T("Tous les codes-barres")}</button>' : '')
      + '<button class="prim" id="btn-enr">${T("Enregistrer l’inventaire")}</button>';
    brancherProduit();
    majBouton();
    grilleAutoAjuste();
  }

  // La grille des variantes suit la meme regle Auto que l onglet Produits :
  // autant de lignes que la hauteur reelle le permet, jamais de glissiere.
  var AUTO_EN_COURS = false;      // voir le verrou, plus bas
  var GRILLE_PLACE = '';
  function grilleAutoAjuste(){
    if (!GRILLE_AUTO || VUE !== '${T("produit")}') return;
    var g = corps.querySelector('.grille');
    if (!g) return;
    var th = g.querySelector('thead');
    var tr = g.querySelector('tbody tr');
    var hL = szHauteurLigne(g);
    if (!(hL > 0)) hL = 34;
    /* 2026-10-12 : les lignes sont des cartes ESPACEES (border-spacing) — sans l ecart, Auto demandait une
       ligne de trop et la derniere etait coupee (vu en fenetre detachee). Meme calcul que szAutoPagination. */
    try { var tbE = g.querySelector('table'); var esp = tbE ? parseFloat(String(getComputedStyle(tbE).borderSpacing || '').split(' ')[1]) : 0; if (esp > 0) hL += esp; } catch (e) {}
    var dispo = g.clientHeight - ((th && th.offsetHeight) || 30);
    if (!(dispo > 0)) return; // le banc mesure NaN : on ne touche a rien
    var n = Math.max(1, Math.floor(dispo / hL));
    /* ⚠⚠ UNE SEULE CORRECTION PAR DESSIN — SANS CE VERROU, LA FENÊTRE SE TUE.
       Le chemin est court et il boucle sur lui-même : dessiner() ->
       dessinerProduit() -> grilleAutoAjuste() -> dessiner(). Il ne s arrête que
       si le nombre de lignes calcule est le MÊME qu au tour precedent. Or la
       mesure peut osciller : avec trois lignes la grille est basse et l on en
       calcule dix ; avec dix lignes une glissiere apparait, la hauteur utile
       diminue et l on retombe a trois. Deux valeurs qui se renvoient la balle,
       indefiniment, et de facon SYNCHRONE — aucune minuterie ne tourne entre
       deux tours, donc rien ne peut s en apercevoir de l interieur.
       C est ce qui faisait mourir le moteur de rendu : la fenetre Inventaire
       etait la SEULE des 92 que le banc de contraste ne pouvait pas mesurer, et
       elle emportait au passage les 19 autres pages de son lot (2026-09-05).
       ⚠ Ce n est pas qu un probleme de banc : sur une hauteur de fenetre qui
       tombe au mauvais endroit, ouvrir une fiche produit fige l application.
       Le verrou laisse le redessin se faire, mais il empeche le redessin de
       redemander un ajustement : on converge en un tour, ou l on garde ce qu on
       a. Une ligne de trop ou de moins vaut mieux qu une fenetre morte. */
    var place = g.clientHeight + 'x' + window.innerWidth;
    if (PAGE > 0 && place === GRILLE_PLACE && !(n < TAILLE_PAGE)) return;   // tourner la page ne remesure pas (les lignes n ont pas toutes la meme hauteur)
    GRILLE_PLACE = place;
    if (isFinite(n) && n !== TAILLE_PAGE && !AUTO_EN_COURS) {
      PAGE = Math.floor(PAGE * TAILLE_PAGE / n); TAILLE_PAGE = n;
      AUTO_EN_COURS = true;
      try { dessiner(); } finally { AUTO_EN_COURS = false; }
    }
  }

  function dessinerFiltres(){
    var couleurs = [], tailles = [], LUES = {};
    VARS.forEach(function(v){
      if (couleurs.indexOf(v.couleur) < 0) couleurs.push(v.couleur);
      if (tailles.indexOf(v.taille) < 0) tailles.push(v.taille);
      /* ⚠ LA CORRESPONDANCE DONNEE → LIBELLE, prise sur les variantes elles
         memes. Le filtre COMPARE sur la donnee et AFFICHE le
         libelle : cocher << Red >> doit selectionner les variantes << rouge >>,
         sans quoi le filtre ne retiendrait plus rien sur un poste anglais. */
      if (v.couleurLibelle) LUES[v.couleur] = v.couleurLibelle;
    });
    var couleurLue = function(n){ return LUES[n] || n; };
    /* ⚠ LE DERNIER ARGUMENT TRADUIT CE QUI S AFFICHE, PAS CE QUI EST COCHE. Sans lui, ce menu
       montrerait la donnee brute — et c est exactement ce que sa capture du
       2026-09-13 reprochait au tableau des variantes. */
    function menu(type, libelle, toutes, choisies, lu){
      var _lu = lu || function(x){ return x; };
      if (toutes.length < 2) return '';
      var ouvert = FILTRE.menu === type;
      var h = '<div class="menu">';
      if (ouvert) h += '<div class="voile2" data-menu="' + type + '"></div>';
      h += '<button class="mini' + (choisies.length ? ' prim' : '') + '" data-menu="' + type + '"'
        + ' style="position:relative;z-index:41">' + libelle
        + (choisies.length ? ' (' + choisies.length + ')' : '') + (ouvert ? ' ▴' : ' ▾') + '</button>';
      if (ouvert) {
        h += '<div class="liste">';
        if (choisies.length) h += '<button class="mini" data-vider="' + type + '" style="width:100%;margin-bottom:.2rem">${T("Tout afficher")}</button>';
        toutes.forEach(function(v, k){
          h += '<label><input type="checkbox" data-f="' + type + '" data-fi="' + k + '"'
            + (choisies.indexOf(v) >= 0 ? ' checked' : '') + '><span>' + esc(_lu(v)) + '</span></label>';
        });
        h += '</div>';
      }
      return h + '</div>';
    }
    // ⚠ FILTRER NE PERD AUCUNE SAISIE : les valeurs vivent dans VARS, pas dans les
    // champs. C etait deja la promesse de l ecran du site, elle est tenue ici par
    // construction et non par precaution.
    var h = '<div class="filtres"><span class="lbl">${T("Filtrer :")}</span>'
      + menu('couleur', '${T("Couleur")}', couleurs, FILTRE.couleur, couleurLue)
      + menu('taille', '${T("Taille")}', tailles, FILTRE.taille) + '</div>';
    // Les index servent au clic (voir brancherProduit) : on les retient.
    window._fCouleurs = couleurs; window._fTailles = tailles;
    return h;
  }

  function majBouton(){
    var b = document.getElementById('btn-enr');
    if (!b) return;
    var peut = !!(CTX && CTX.peutEcrire) && !enCours;
    b.disabled = !peut;
    b.textContent = enCours ? '${T("Enregistrement…")}'
      : (CTX && CTX.peutEcrire ? '${T("Enregistrer l’inventaire")}' : '${T("Lecture seule")}');
  }

  // ══ ECOUTEURS ═════════════════════════════════════════════════════════════
  // ⚠ PLUS DE BOUTON << Fermer >> AU PIED (retire sur demande, 2026-08-07) : la
  // barre de titre et Echap ferment, et les deux passent par quitter() — le
  // verrou est donc toujours rendu. La fonction reste comme point d ancrage des
  // dessins, vide.
  var rechT = null;
  function brancherListe(){
    var r = document.getElementById('btn-retour');
    if (r) r.onclick = function(){ VUE = 'reappro'; dessiner(); };
    var champ = document.getElementById('rech');
    if (champ) {
      champ.oninput = function(){
        var q = this.value;
        clearTimeout(rechT);
        rechT = setTimeout(function(){ chercher(q); }, 220);
      };
      champ.onkeydown = function(ev){
        if (ev.key === 'Enter') { ev.preventDefault(); clearTimeout(rechT); chercher(this.value); }
      };
      champ.focus();
    }
    // ⚠ ECOUTEUR DELEGUE : les lignes sont redessinees a chaque recherche, un
    // ecouteur pose sur chacune serait reperdu au premier redessin.
    corps.onclick = function(ev){
      var t = ev.target;
      if (!t || !t.closest) return;
      var l = t.closest('[data-pid]');
      if (l) ouvrirProduit(l.getAttribute('data-pid'));
    };
  }

  function brancherProduit(){
    var r = document.getElementById('btn-retour');
    if (r) r.onclick = function(){ rendreVerrou(); VUE = 'reappro'; PROD = null; charger(); };
    var e = document.getElementById('btn-enr');
    if (e) e.onclick = enregistrer;
    var tt = document.getElementById('btn-tout');
    if (tt) tt.onclick = toutesLesEtiquettes;
    var pt = document.getElementById('pg-taille');
    if (pt) pt.onchange = function(){
      if (this.value === 'auto') { GRILLE_AUTO = true; PAGE = 0; dessiner(); }
      else { GRILLE_AUTO = false; TAILLE_PAGE = parseInt(this.value, 10) || 25; PAGE = 0; dessiner(); }
    };
    document.querySelectorAll('.sz-nav [data-szpage]').forEach(function(b){ b.onclick = function(){ PAGE = Number(b.getAttribute('data-szpage')) || 0; dessiner(); }; });

    /* ⚠⚠ TOUTE SAISIE PART DANS VARS A L INSTANT MEME. C est le point qui rend
       cette fenetre sure : la grille est paginee et filtrable, lire les champs a
       l enregistrement ne rendrait que la page affichee — et le reste partirait a
       zero, sans un mot. On ecoute donc en delegue, sur le corps, et l on recopie. */
    corps.oninput = function(ev){
      var t = ev.target;
      if (!t || !t.getAttribute) return;
      var iq = t.getAttribute('data-q');
      if (iq !== null) {
        var v = VARS[parseInt(iq, 10)];
        if (!v) return;
        v.qte = Math.max(0, parseInt(t.value, 10) || 0);
        var tr = t.closest ? t.closest('tr') : null;
        if (tr) tr.className = v.qte > 0 ? 'a' : '';
        var sel = tr ? tr.querySelector('select') : null;
        if (sel) sel.className = (v.qte > 0 && !v.entrepot && ENTREPOTS.length) ? 'manque' : '';
        return;
      }
      var is = t.getAttribute('data-s');
      if (is !== null) {
        var w = VARS[parseInt(is, 10)];
        if (!w) return;
        w.seuil = String(t.value || '').trim();
        t.style.opacity = w.seuil === '' ? '.6' : '1';
      }
    };
    corps.onchange = function(ev){
      var t = ev.target;
      if (!t || !t.getAttribute) return;
      var ie = t.getAttribute('data-e');
      if (ie === null) return;
      var v = VARS[parseInt(ie, 10)];
      if (!v) return;
      v.entrepot = t.value || '';
      t.className = ((parseInt(v.qte, 10) || 0) > 0 && !v.entrepot && ENTREPOTS.length) ? 'manque' : '';
    };
    corps.onclick = function(ev){
      var t = ev.target;
      if (!t || !t.closest) return;
      var m = t.closest('[data-menu]');
      if (m) { var n = m.getAttribute('data-menu'); FILTRE.menu = (FILTRE.menu === n) ? null : n; dessiner(); return; }
      var vd = t.closest('[data-vider]');
      if (vd) { FILTRE[vd.getAttribute('data-vider')] = []; PAGE = 0; dessiner(); return; }
      if (t.getAttribute && t.getAttribute('data-f')) {
        var type = t.getAttribute('data-f');
        var liste = type === 'couleur' ? (window._fCouleurs || []) : (window._fTailles || []);
        var val = liste[parseInt(t.getAttribute('data-fi'), 10)];
        var k = FILTRE[type].indexOf(val);
        if (k >= 0) FILTRE[type].splice(k, 1); else FILTRE[type].push(val);
        PAGE = 0; dessiner();
        return;
      }
      var et = t.closest('[data-etiq]');
      if (et) etiquettesVariante(parseInt(et.getAttribute('data-etiq'), 10));
    };
  }

  // ══ ONGLET PRODUITS ═══════════════════════════════════════════════════════
  // « geste » : la tuile devient cliquable et pose ce filtre (ou ouvre cet
  // onglet). Les compteurs qui invitent a agir doivent mener a la liste qu ils
  // comptent — lire << 3 en rupture >> et devoir chercher ou les voir est le
  // genre de detour qu on ne fait qu une fois.
  function tuile(libelle, valeur, sousTitre, ton, geste){
    return '<div class="tuile' + (ton ? ' ' + ton : '') + (geste ? ' cliq" data-tuile="' + geste : '')
      + '"' + (geste ? ' title="${T("Cliquer pour voir la liste")}"' : '') + '>'
      + '<div class="lbl">' + libelle + '</div>'
      + '<div class="val' + (ton ? ' ' + ton : '') + '">' + valeur + '</div>'
      + '<div class="sub">' + sousTitre + '</div></div>';
  }

  /* Le crayon de << Modifier >> : ICO n en a pas, et c est le seul endroit qui
     en demande un. Trace, monochrome, comme les autres pictogrammes. */
  var CRAYON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';

  function pilule(l){
    if (!l.sku) return '<span class="pill neutre">${T("Non inventorié (sans SKU)")}</span>';
    if (l.unites === 0) return '<span class="pill rup">${T("Rupture")}</span>';
    if (l.basses > 0) return '<span class="pill bas">' + l.basses + ' ${T("à commander")}</span>';
    return '<span class="pill ok">${T("Seuil non atteint")}</span>';
  }

  // les lignes de la liste des produits (tout le dessin, ou la tranche qui s ajoute au barillet)
  function lignesProduits(l0, d){
    var h = '';
    l0.forEach(function(l){
      // La ligne entiere est cliquable : elle ouvre la fiche (ou coche, en
      // mode lot). Les boutons de la colonne Actions restent prioritaires.
      /* La JAUGE DES VARIANTES : un trait par variante, gris au-dessus du
         seuil, ambre sous le seuil. Le nombre vient du pont (variantes) ; un
         site plus ancien ne l envoie pas, on retombe alors sur tailles x
         couleurs. Au-dela de 24 variantes, deux traits proportionnels : une
         barre de soixante crans ne se lirait plus. */
      var nv = Number(l.variantes) || (l.tailles * l.couleurs) || 0;
      var nb = Math.min(nv, Number(l.basses) || 0);
      var jauge = '';
      if (l.sku && nv > 0) {
        jauge = '<div class="jauge" title="' + nv + ' ' + (nv > 1 ? '${T("variantes")}' : '${T("variante")}')
          + (nb ? ' — ' + nb + ' ${T("à commander")}' : '') + '">';
        /* Rupture (0 unite) : toute la jauge en rouge. Un seuil a zero ne compte
           pas la variante << a commander >>, et elle serait sinon toute verte. */
        var rup = l.unites === 0;
        if (nv <= 24) { for (var k = 0; k < nv; k++) jauge += '<i' + (rup ? ' class="rup"' : (k >= nv - nb ? ' class="bas"' : '')) + '></i>'; }
        else {
          if (rup) jauge += '<i class="rup"></i>';
          else if (nv - nb > 0) jauge += '<i style="flex-grow:' + (nv - nb) + '"></i>';
          if (!rup && nb > 0) jauge += '<i class="bas" style="flex-grow:' + nb + '"></i>';
        }
        jauge += '</div>';
      }
      var initiale = String(l.categorieNom || l.categorie || '?').charAt(0).toUpperCase();
      h += '<tr data-ligne="' + esc(l.id) + '" class="' + CK.classe(l) + '" title="${T("Cliquer pour modifier la fiche produit")}">' + CK.td(l)
        + '<td class="pr"><div class="prod">' + szVignette(l.image, initiale, l.couleurCat, l.categorieNom)
        +   '<div style="min-width:0"><div class="l1"><span class="nom" title="' + esc(l.nom) + '">' + esc(l.nom) + '</span>'
        /* (2026-10-26, sa demande) En accès anticipé : « En vente dans 41 h », qui se met à jour seul. */
        +     (l.enVente ? (l.ouvertLe > Date.now()
            ? '<span class="badge attente" data-ouvert="' + Number(l.ouvertLe) + '">' + venteDans(l.ouvertLe) + '</span>'
            : '<span class="badge vente">${T("En vente")}</span>') : '')
        +     (l.venteFinale ? '<span class="badge finale">${T("Vente finale")}</span>' : '')
        +     '</div>'
        +   '<div class="l2">' + (l.sku ? '<span class="code">' + esc(l.sku) + '</span>'
                                     : '<span class="rien">${T("sans SKU")}</span>')
        +     (l.categorieNom ? '<span>·</span><span>' + esc(l.categorieNom) + '</span>' : '') + '</div></div></div></td>'
        + '<td><div class="vars"><b>' + l.tailles + '</b> ' + (l.tailles > 1 ? '${T("tailles")}' : '${T("taille")}')
        +   ' · <b>' + l.couleurs + '</b> ' + (l.couleurs > 1 ? '${T("couleurs")}' : '${T("couleur")}') + '</div>' + jauge + '</td>'
        /* (2026-12-28, sa demande) cabine et fibre agrandie dans LEUR colonne ; chaque icône garde sa place, l autre absente. */
        + '<td class="suiv"><span class="suivi-ic"><span class="cab-m" data-cab="' + esc(l.id) + '">' + cabMarque(l.id) + '</span>'
        +   '<span class="cab-m">' + (l.fibre ? '<span role="img" title="${T("Fibre agrandie")}" aria-label="${T("Fibre agrandie")}"><span class="ic">🧵</span></span>' : '') + '</span>'
        +   '<span class="cab-m">' + (l.plie ? '<span class="plie-ic" role="img" title="${T("Vêtement plié")}" aria-label="${T("Vêtement plié")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5 8.5 5.5c1 1.7 6 1.7 7 0L20 9.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z"/><path d="M4 14.5h16M12 7v3.5"/></svg></span>' : '') + '</span></span></td>'
        + '<td><div class="stk"><span><span class="n' + (l.unites === 0 ? ' zero' : '') + '">' + l.unites + '</span>'
        +   '<span class="u">' + (l.unites > 1 ? '${T("unités")}' : '${T("unité")}') + '</span></span>' + pilule(l) + '</div></td>'
        + '<td class="acts">'
        +   '<button class="mini inv" data-inv="' + esc(l.id) + '" title="${T("Gérer l’inventaire")}" aria-label="${T("Gérer l’inventaire")}">${ICO.inventory}<span class="tx">${T("Inventaire")}</span></button>'
        +   (!l.sku && d.peutEcrire ? '<button class="mini" data-sku="' + esc(l.id) + '" title="${T("Assigner un SKU")}">SKU</button>' : '')
        +   (l.sku && !l.enVente && d.peutEcrire ? '<button class="mini" data-vendre="' + esc(l.id) + '" title="${T("Mettre en vente")}">${T("Vendre")}</button>' : '')
        +   (d.peutEcrire ? '<button class="mini ico" data-mod="' + esc(l.id) + '" title="${T("Modifier la fiche produit")}" aria-label="${T("Modifier la fiche produit")}">' + CRAYON + '</button>' : '')
        +   (d.peutSupprimer ? '<button class="mini ico sup" data-suppr="' + esc(l.id) + '" data-nom="' + esc(l.nom) + '" title="${T("Supprimer de l’inventaire")}" aria-label="${T("Supprimer de l’inventaire")}">${ICO.corbeille}</button>' : '')
        + '</td></tr>';
    });
    return h;
  }

  function dessinerProduits(){
    var d = PRODS;
    if (!d) {
      corps.innerHTML = '<div class="carte plein"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>';
      actions.innerHTML = '';
      return;
    }
    var st = d.stats;
    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et l etat retenu pour
       ce poste. Voir JS_TUILES dans socle.js. */
    var h = szTuiles('<div class="tuiles">'
      + tuile('${T("Produits inventoriés")}', st.inventories, st.total + ' ${T("produits au total")}', '')
      + tuile('${T("Sans code SKU")}', st.sansSku,
          st.sansSku > 0 ? '${T("non disponibles à l’achat")}' : '${T("tous assignés ✓")}',
          st.sansSku > 0 ? 'att' : 'bon')
      + tuile('${T("En rupture")}', st.rupture, '${T("inventaire = 0")}', st.rupture > 0 ? 'err' : 'bon',
          st.rupture > 0 ? 'rupture' : '')
      + tuile('${T("À réapprovisionner")}', st.aCommander,
          st.aCommander ? '${T("voir l’onglet Réapprovisionnement")}' : '${T("tout est au-dessus du seuil ✓")}',
          st.aCommander ? 'att' : 'bon',
          st.aCommander > 0 ? 'reappro' : '')
      + tuile('${T("Unités en inventaire")}', st.unites, '${T("toutes variantes")}', '')
      + '</div>');

    // ⚠ LES DEUX BANDEAUX DE L ECRAN DU SITE, repris au mot — et comme lui, ils
    // disparaissent d eux-memes une fois la reprise faite.
    /* Rangés dans UNE barre « À régler (n) » dès qu ils sont deux (szARegler, socle). */
    var aRegler = [];
    if (st.sansSku > 0 && d.peutEcrire) {
      aRegler.push('<div class="avis" style="display:flex;align-items:center;gap:.8rem;flex-wrap:wrap">'
        + '<span style="flex:1 1 auto"><span class="ic">⚠</span> <b>' + st.sansSku + ' ' + szPl(st.sansSku, '${T("produit")}', '${T("produits")}') + '</b> ${T("sans code SKU")} '
        + szPl(st.sansSku, '${T("— il est bloqué à l’achat en boutique.")}', '${T("— ils sont bloqués à l’achat en boutique.")}') + '</span>'
        + '<button class="mini" id="btn-skus-tous">${T("Assigner automatiquement")}</button></div>');
    }
    if (d.pad6 && d.pad6.n > 0 && d.peutEcrire) {
      aRegler.push('<div class="avis" style="display:flex;align-items:center;gap:.8rem;flex-wrap:wrap">'
        + '<span style="flex:1 1 auto"><span class="ic">🏷</span> <b>' + d.pad6.n + ' ' + szPl(d.pad6.n, '${T("produit")}', '${T("produits")}') + '</b> ' + szPl(d.pad6.n, '${T("porte encore un")}', '${T("portent encore un")}') + ' '
        + '${T("numéro à quatre chiffres (")}' + esc(d.pad6.avant || '') + '${T("). Les nouveaux en comptent six")} '
        + '— ' + esc(d.pad6.apres || '') + '. <em>${T("Renuméroter oblige à réimprimer les étiquettes")} '
        + '${T("déjà collées.")}</em></span>'
        + '<button class="mini" id="btn-pad6">${T("Passer à six chiffres")}</button></div>');
    }
    h += szARegler(aRegler, 'inventaire');


    h += '<div class="carte plein">';
    /* ⚠ L ETAT DU STOCK EN PASTILLES (2026-09-25), plus en liste deroulante :
       les quatre choix se voient d un coup d oeil, et l actif porte l or. Le
       geste est le meme qu avant (FP.etat, page 0, rechargement) — voir
       data-etat dans brancherProduits. */
    h += '<div class="tb3"><div class="toolbar tb2">'
      + '<label class="rch">${ICO.loupe}<input aria-label="${T("SKU ou nom du produit")}" type="text" id="fp-q" autocomplete="off" placeholder="${T("SKU ou nom…")}" value="' + esc(FP.q) + '"></label>'
      + '<div class="etats" role="group" aria-label="${T("Filtrer par état du stock")}">'
      +   [['', '${T("Tout l’inventaire")}'], ['rupture', '${T("En rupture")}'],
           ['low', '${T("À commander")}'], ['ok', '${T("Seuil non atteint")}']].map(function(e){
            var on = (FP.etat || '') === e[0];
            return '<button data-etat="' + e[0] + '" aria-pressed="' + (on ? 'true' : 'false') + '"'
              + (on ? ' class="actif"' : '') + '>' + e[1] + '</button>';
          }).join('')
      + '</div>' + panneauFiltres(d) + '</div>' + pucesFiltres(d) + '</div>';

    h += CK.barre();
    if (!d.lignes.length) {
      h += '<div class="vide">${T("Aucun produit trouvé.")}</div>';
    } else {
      var nch = d.lignes.reduce(function(m, l){ return Math.max(m, String(l.unites).length); }, 1);   // le nombre le plus long de la liste
      h += '<div class="grille gp' + (COMPACT ? ' compacte' : ' detail') + '" id="barillet" data-pages="inventaire-produits" data-barillet="1" data-pages-coeur="0,1,' + d.total + ',1"><table style="--nch:' + nch + '"><thead><tr>'
        + CK.th() + '<th>${T("Produit")}</th><th>${T("Variantes")}</th><th class="suiv">${T("Suivi")}</th>'
        + '<th>${T("Inventaire")}</th><th style="text-align:right">${T("Actions")}</th>'
        + '</tr></thead><tbody>';
      h += lignesProduits(d.lignes, d);
      h += '</tbody></table></div>';

      h += '<div class="pagi"><span class="pos avec-nav" id="bar-pos"></span></div>';
    }
    h += '</div>';
    corps.innerHTML = h;
    actions.innerHTML = '';
    brancherProduits();
    barPoser();
    CK.apres();
  }

  var autoT = null;
  function barGrille(){ return ONGLET === 'produits' && VUE !== '${T("produit")}' ? document.getElementById('barillet') : null; }
  // les hauteurs REELLES : la position de chaque ligne, la place sous l en-tete, et la page qui y tient
  function barMesurer(g){
    var l = [].slice.call(g.querySelectorAll('tbody tr')), th = g.querySelector('thead');
    BAR.l = l; BAR.tete = l.length ? l[0].offsetTop : ((th && th.offsetHeight) || 0); BAR.h = g.clientHeight - BAR.tete;
    BAR.tops = l.map(function(x){ return x.offsetTop - l[0].offsetTop; });
    var H = l.length ? l[l.length - 1].offsetHeight : 0;
    BAR.pas = l.length > 1 ? BAR.tops[l.length - 1] / (l.length - 1) : H;
    var total = l.length ? BAR.tops[l.length - 1] + H : 0;
    BAR.ok = BAR.h > 0 && BAR.pas > 0;   // un faux document (le banc) ne mesure rien
    FP.parPage = BAR.ok ? Math.max(1, Math.floor((BAR.h + 1 + BAR.pas - H) / BAR.pas)) : 25;
    // la derniere position tombe sur une ligne entiere : le vide necessaire se met sous la derniere
    var t = g.querySelector('table'), fin = 0;
    if (BAR.ok && total > BAR.h + 1) { while (fin < l.length - 1 && total - BAR.tops[fin] > BAR.h + 1) fin++; }
    BAR.max = fin ? BAR.tops[fin] : 0; BAR.finLigne = fin;
    if (t && BAR.ok) t.style.marginBottom = fin ? Math.max(0, Math.ceil(BAR.max + BAR.h - total)) + 'px' : '0';
  }
  function barLigne(y){ var i = 0; while (i < BAR.tops.length - 1 && BAR.tops[i + 1] <= y + 1) i++; return i; }
  function barProche(y){ var i = barLigne(y); return i < BAR.finLigne && y - BAR.tops[i] > (BAR.tops[i + 1] - BAR.tops[i]) / 2 ? i + 1 : Math.min(i, BAR.finLigne); }
  // une case compte pour << tout cocher >> si sa ligne est ENTIERE dans le cadre
  function barVisible(k){
    var g = barGrille(); if (!g || !BAR.ok) return true;
    var r = k.closest('tr'), i = BAR.l.indexOf(r); if (i < 0) return true;
    var y = BAR.tops[i] - g.scrollTop; return y >= -2 && y + r.offsetHeight <= BAR.h + 2;
  }
  // la ligne qui sort bascule autour de son bord, comme sur un barillet ; a l arret, les lignes entieres sont droites
  function barPeindre(g, elan){
    var y = g.scrollTop, neuves = [], e = Math.min(1, Math.abs(elan || 0));
    for (var i = Math.max(0, barLigne(y) - 1); i < BAR.l.length; i++) {
      var tr = BAR.l[i], H = tr.offsetHeight || BAR.pas, haut = BAR.tops[i] - y, bas = BAR.h - haut - H;
      if (haut > BAR.h) break;
      var enHaut = haut < bas, d = Math.min(haut, bas) / H;   // en lignes : negatif, elle sort
      var k = Math.max(0, Math.min(1, -d)) + (d < 1.5 ? e * 0.22 * (1.5 - Math.max(0, d)) / 1.5 : 0);
      if (k < 0.01) continue;
      k = Math.min(1, k);
      tr.style.transformOrigin = enHaut ? '50% 100%' : '50% 0';
      tr.style.transform = 'perspective(900px)rotateX(' + ((enHaut ? 64 : -64) * k).toFixed(2) + 'deg)';
      tr.style.opacity = (1 - 0.72 * k).toFixed(3);
      neuves.push(tr);
    }
    BAR.peintes.forEach(function(t){ if (neuves.indexOf(t) < 0) { t.style.transform = ''; t.style.transformOrigin = ''; t.style.opacity = ''; } });
    BAR.peintes = neuves;
  }
  function barPied(){
    var p = document.getElementById('bar-pos'), n = PRODS ? PRODS.total : 0; if (!p || !n) return;
    var pages = Math.max(1, Math.ceil(n / FP.parPage)), auBout = BAR.haut >= BAR.finLigne && BAR.tops.length >= n;
    FP.page = auBout && BAR.finLigne ? pages - 1 : Math.min(pages - 1, Math.floor(BAR.haut / FP.parPage));
    var h = '<span>' + (BAR.haut + 1) + '–' + Math.min(n, BAR.haut + FP.parPage) + ' ${T("sur")} ' + n + '</span>' + szPagesNav(FP.page, pages);
    if (p.__h !== h) { p.__h = h; p.innerHTML = h; }
  }
  // apres chaque dessin : la liste reprend la ou elle etait
  function barPoser(){
    var g = barGrille(); BAR.peintes = [];
    if (BAR.vue) { BAR.vue.disconnect(); BAR.vue = null; }
    if (!g) return;
    barMesurer(g);
    if (BAR.ok) {
      if (!BAR.raf) { BAR.haut = Math.min(BAR.haut, BAR.finLigne); BAR.y = BAR.cible = BAR.tops[BAR.haut] || 0; }
      g.scrollTop = BAR.y; barPeindre(g, 0);
    }
    barPied();
    // le clavier (Tab) amene une ligne cachee : le barillet suit
    g.addEventListener('scroll', function(){
      if (BAR.raf || !BAR.ok || Math.abs(g.scrollTop - BAR.y) < 2) return;
      BAR.y = g.scrollTop; barAller(BAR.tops[barProche(BAR.y)]);
    });
    if (typeof ResizeObserver !== 'undefined') {
      BAR.vue = new ResizeObserver(function(){
        if (!g.isConnected || BAR.raf) return;
        barMesurer(g); if (!BAR.ok) return;
        BAR.haut = Math.min(BAR.haut, BAR.finLigne); BAR.y = BAR.cible = BAR.tops[BAR.haut] || 0; g.scrollTop = BAR.y; barPeindre(g, 0); barPied();
      });
      BAR.vue.observe(g); var tb = g.querySelector('tbody'); if (tb) BAR.vue.observe(tb);
    }
  }
  function barAller(y){
    if (!BAR.ok) return;
    BAR.cible = Math.max(0, Math.min(BAR.max, y));
    if (BAR.raf) return;
    var avant = 0;   // toujours en mouvement, meme animations de Windows coupees (son poste l est) : c est sa demande
    BAR.raf = requestAnimationFrame(function pas(t){
      var g = barGrille(); if (!g || !BAR.ok) { BAR.raf = 0; return; }
      var dt = avant ? Math.min(50, t - avant) : 16; avant = t;
      var reste = BAR.cible - BAR.y, saut = reste * (1 - Math.exp(-dt / 95));
      var fini = Math.abs(reste - saut) < 0.6;
      BAR.y = fini ? BAR.cible : BAR.y + saut;
      g.scrollTop = BAR.y; BAR.haut = barLigne(BAR.y);
      barPeindre(g, fini ? 0 : saut / dt / 1.6); barPied();
      if (fini) { BAR.raf = 0; CK.tete(); barSuite(); return; }
      BAR.raf = requestAnimationFrame(pas);
    });
  }
  // un cran de souris = deux articles ; le pave tactile suit le doigt. A l arret de la main, on se pose sur une ligne entiere.
  function barTourner(ev){
    var d = ev.deltaMode === 1 ? ev.deltaY * 33 : ev.deltaY;
    barAller(BAR.cible + (Math.abs(d) >= 60 ? d / 100 * 2 * BAR.pas : d));
    clearTimeout(BAR.fin);
    BAR.fin = setTimeout(function(){ if (barGrille() && BAR.ok) barAller(BAR.tops[barProche(BAR.cible)]); }, 130);
    barSuite();
  }
  // pres du bout de ce qui est charge : la tranche suivante s ajoute dessous, sans rien redessiner
  function barSuite(voulue){
    var d = PRODS; if (!d || BAR.suite || d.lignes.length >= d.total) return Promise.resolve();
    if (voulue == null && BAR.haut + 40 < d.lignes.length) return Promise.resolve();
    BAR.suite = true; var cle = BAR.cle;
    return appeler('stock:produits', [barDemande(BAR.tranches)]).then(function(r){
      BAR.suite = false;
      if (!r || !r.ok || !r.lignes || !r.lignes.length || cle !== BAR.cle || PRODS !== d || r.page !== BAR.tranches) return;
      BAR.tranches++; d.lignes = d.lignes.concat(r.lignes);
      var g = barGrille(), tb = g && g.querySelector('tbody'); if (!tb) return;
      tb.insertAdjacentHTML('beforeend', lignesProduits(r.lignes, d)); barMesurer(g); lireCabine(); barPied();
      if (voulue != null && voulue >= d.lignes.length) return barSuite(voulue);
    }, function(){ BAR.suite = false; });
  }
  function barDemande(t){ var f = {}; Object.keys(FP).forEach(function(k){ f[k] = FP[k]; }); f.page = t; f.parPage = BAR_TRANCHE; return f; }
  function barPage(n){
    var i = Math.max(0, n) * FP.parPage, aller = function(){ if (barGrille() && BAR.ok) barAller(BAR.tops[Math.min(i, BAR.finLigne)]); };
    if (PRODS && i + FP.parPage > PRODS.lignes.length) barSuite(i + FP.parPage).then(aller); else aller();
  }
  // les autres vues tournent par page : leurs lignes entrent dans le meme mouvement
  function barEntrer(bas){
    requestAnimationFrame(function(){ requestAnimationFrame(function(){
      var l = [].slice.call(document.querySelectorAll('#corps .grille tbody tr, #corps .lignes > *')).filter(function(x){ return x.offsetParent && x.animate; }).slice(0, 60);
      l.forEach(function(x, i){
        x.animate([{ transform: 'perspective(900px)translateY(' + (bas ? 34 : -34) + 'px)rotateX(' + (bas ? -58 : 58) + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }],
          { duration: 300, delay: (bas ? i : l.length - 1 - i) * 12, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
      });
    }); });
  }

  /* (2026-12-28, sa demande : << le deroulement de la liste devrait fonctionner avec la roulette >>) les produits roulent
     (le barillet) ; les autres vues tournent d une page : la roulette appuie sur le bouton precedent / suivant affiche. Une zone qui defile vraiment (menu
     ouvert), un nombre en cours de saisie et une boite ouverte gardent la leur. */
  var MOLETTE = 0;
  corps.addEventListener('wheel', function(ev){
    var t = ev.target, liste = t && t.closest && t.closest('.grille,.lignes,.sz-pages,.pied');
    if (!liste || ev.ctrlKey || ev.shiftKey || Math.abs(ev.deltaY) <= Math.abs(ev.deltaX) || document.querySelector('.voile')) return;
    if (t.tagName === 'INPUT' && t.type === 'number' && t === document.activeElement) return;
    for (var e = t; e && e !== corps; e = e.parentElement)
      if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return;
    if (barGrille() && BAR.ok) { ev.preventDefault(); if (BAR.max) barTourner(ev); return; }
    if (t.closest('[data-pages]:not([data-barillet])')) return;   // le socle la fait rouler ligne par ligne
    var bas = ev.deltaY > 0, mnt = Date.now(), b = null;
    [].slice.call(document.querySelectorAll('.sz-pages,.sz-nav')).some(function(z){
      var l = z.querySelectorAll('button'), x = l.length > 1 ? l[bas ? l.length - 1 : 0] : null;
      if (x && !x.disabled && z.offsetParent) b = x;
      return !!b;
    });
    if (!b) return;
    ev.preventDefault();
    if (mnt - MOLETTE < 220) return;   // le pave tactile, plus bavard, est freine
    MOLETTE = mnt;
    b.click(); barEntrer(bas);
  }, { passive: false });
  window.addEventListener('resize', function(){
    clearTimeout(autoT);
    autoT = setTimeout(function(){
      if (VUE === '${T("produit")}') grilleAutoAjuste();   // la liste des produits se remesure seule (barPoser)
    }, 180);
  });

  /* (2026-12-28, sa demande : << il y a trop de boutons pele-mele >>) UN bouton << Filtres >> : categorie, lieu, cabine et section dans son
     panneau ; ce qui filtre se lit dessous, en pastilles qu on retire d un clic. */
  function nbFiltres(){ return FP.cats.length + (FP.lieuId ? 1 : 0) + (FP.cabine ? 1 : 0) + (FP.fibre ? 1 : 0) + (FP.plie ? 1 : 0) + (FP.section ? 1 : 0); }
  function panneauFiltres(d){
    var n = nbFiltres(), cats = d.cats || [];
    var h = '<div class="menu fpan">' + (FP.menu ? '<div class="voile2" data-menu-cats="1"></div>' : '')
      + '<button type="button" class="fbt' + (n ? ' on' : '') + '" data-menu-cats="1" aria-expanded="' + (FP.menu ? 'true' : 'false') + '">'
      + '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M4.5 8h7M6.5 12h3"/></svg>${T("Filtres")}' + (n ? '<b>' + n + '</b>' : '') + '</button>';
    if (FP.menu) {
      h += '<div class="liste fliste">';
      if (cats.length) h += '<div class="fg"><span class="fl">${T("Catégorie")}</span><div class="fcats">' + cats.map(function(c){
        return '<label class="fchip' + (FP.cats.indexOf(c.cle) >= 0 ? ' on' : '') + '"><input type="checkbox" data-cat="' + esc(c.cle) + '"' + (FP.cats.indexOf(c.cle) >= 0 ? ' checked' : '') + '><span class="puce" style="background:' + esc(c.couleur || '#6d7f96') + '"></span><span>' + esc(c.nom) + '</span></label>'; }).join('') + '</div></div>';
      h += '<div class="fg3"><div class="fg"><label class="fl" for="fp-lieu">${T("Lieu")}</label><select id="fp-lieu"><option value="">${T("Tous les lieux")}</option>'
        + (d.lieux || []).map(function(l){ return '<option value="' + esc(l.id) + '"' + (FP.lieuId === l.id ? ' selected' : '') + '>' + esc(l.nom) + '</option>'; }).join('')
        + '<option value="_sans"' + (FP.lieuId === '_sans' ? ' selected' : '') + '>${T("— sans lieu —")}</option></select></div>'
        + '<div class="fg"><label class="fl" for="fp-section">${T("Section")}</label><input type="text" id="fp-section" autocomplete="off" value="' + esc(FP.section) + '"></div>'
        + '<div class="fg"><label class="fl" for="fp-cabine">${T("Cabine d’essayage")}</label><select id="fp-cabine">' + [['', '${T("Toutes")}'], ['oui', '${T("Avec cabine")}'], ['non', '${T("Sans cabine")}']].map(function(e){
          return '<option value="' + e[0] + '"' + (FP.cabine === e[0] ? ' selected' : '') + '>' + e[1] + '</option>'; }).join('') + '</select></div>'
        + '<div class="fg"><label class="fl" for="fp-fibre">${T("Fibre agrandie")}</label><select id="fp-fibre">' + [['', '${T("Toutes")}'], ['oui', '${T("Avec fibre agrandie")}'], ['non', '${T("Sans fibre agrandie")}']].map(function(e){
          return '<option value="' + e[0] + '"' + (FP.fibre === e[0] ? ' selected' : '') + '>' + e[1] + '</option>'; }).join('') + '</select></div>'
        + '<div class="fg"><label class="fl" for="fp-plie">${T("Vêtement plié")}</label><select id="fp-plie">' + [['', '${T("Toutes")}'], ['oui', '${T("Avec vêtement plié")}'], ['non', '${T("Sans vêtement plié")}']].map(function(e){
          return '<option value="' + e[0] + '"' + (FP.plie === e[0] ? ' selected' : '') + '>' + e[1] + '</option>'; }).join('') + '</select></div>'
        + '</div><div class="fpied"><button type="button" class="mini" id="fp-raz"' + (n || FP.q || FP.etat ? '' : ' disabled') + '>${T("Réinitialiser")}</button>'
        + '<button type="button" class="mini prim" data-menu-cats="1">${T("Fermer")}</button></div></div>';
    }
    return h + '</div>';
  }
  function pucesFiltres(d){
    if (!nbFiltres()) return '';
    var p = FP.cats.map(function(k){ var c = (d.cats || []).find(function(x){ return x.cle === k; }); return ['cat:' + k, c ? c.nom : k]; });
    if (FP.lieuId) { var l = (d.lieux || []).find(function(x){ return x.id === FP.lieuId; }); p.push(['lieu', FP.lieuId === '_sans' ? '${T("— sans lieu —")}' : (l ? l.nom : FP.lieuId)]); }
    if (FP.cabine) p.push(['cabine', FP.cabine === 'oui' ? '${T("Avec cabine")}' : '${T("Sans cabine")}']);
    if (FP.fibre) p.push(['fibre', FP.fibre === 'oui' ? '${T("Avec fibre agrandie")}' : '${T("Sans fibre agrandie")}']);
    if (FP.plie) p.push(['plie', FP.plie === 'oui' ? '${T("Avec vêtement plié")}' : '${T("Sans vêtement plié")}']);
    if (FP.section) p.push(['section', '${T("Section")} : ' + FP.section]);
    return '<div class="fpuces">' + p.map(function(x){ return '<button type="button" data-oter="' + esc(x[0]) + '" title="${T("Retirer ce filtre")}">' + esc(x[1]) + ' <span aria-hidden="true">×</span></button>'; }).join('') + '</div>';
  }

  var fpT = null;
  function brancherProduits(){
    corps.onkeydown = null;
    corps.oninput = function(ev){
      var t = ev.target;
      if (t && t.id === 'fp-q') {
        var q = t.value;
        clearTimeout(fpT);
        fpT = setTimeout(function(){ FP.q = q; FP.page = 0; chargerOnglet(true); }, 280);
      }
      // Meme temporisation que la recherche : une frappe par requete ferait
      // repartir la liste a chaque lettre.
      if (t && t.id === 'fp-section') {
        var s = t.value;
        clearTimeout(fpT);
        fpT = setTimeout(function(){ FP.section = s; FP.page = 0; chargerOnglet(true); }, 280);
      }
    };
    corps.onchange = function(ev){
      var t = ev.target;
      if (!t) return;
      if (t.id === 'fp-etat') { FP.etat = t.value; FP.page = 0; chargerOnglet(); return; }
      if (t.id === 'fp-cabine') { FP.cabine = t.value; FP.cabIds = t.value ? Object.keys(t.value === 'oui' ? CAB.oui : CAB.non) : null; FP.page = 0; chargerOnglet(); return; }
      if (t.id === 'fp-plie') { FP.plie = t.value; FP.page = 0; chargerOnglet(); return; }
      if (t.id === 'fp-fibre') { FP.fibre = t.value; FP.page = 0; chargerOnglet(); return; }
      if (t.id === 'fp-lieu') { FP.lieuId = t.value; FP.page = 0; chargerOnglet(); return; }
    };
    corps.onclick = function(ev){
      var t = ev.target;
      if (!t || !t.closest) return;
      if (CK.clic(ev)) return;   // une case, « tout cocher » ou la barre d actions
      var ot = t.closest('[data-oter]');
      if (ot) {
        var q = ot.getAttribute('data-oter');
        if (q.indexOf('cat:') === 0) FP.cats = FP.cats.filter(function(k){ return k !== q.slice(4); });
        else if (q === 'lieu') FP.lieuId = ''; else if (q === 'cabine') { FP.cabine = ''; FP.cabIds = null; } else if (q === 'fibre') FP.fibre = ''; else if (q === 'plie') FP.plie = ''; else if (q === 'section') FP.section = '';
        FP.page = 0; chargerOnglet(); return;
      }
      if (t.closest('[data-menu-cats]')) { FP.menu = !FP.menu; dessiner(); return; }
      if (t.closest('[data-vider-cats]')) { FP.cats = []; FP.page = 0; FP.menu = false; chargerOnglet(); return; }
      // Les tuiles-compteurs menent a leur liste : « En rupture » pose le
      // filtre, « À réapprovisionner » ouvre son onglet (demande 2026-08-08).
      var tu = t.closest('[data-tuile]');
      if (tu) {
        var geste = tu.getAttribute('data-tuile');
        if (geste === 'rupture') { FP.etat = 'rupture'; FP.page = 0; chargerOnglet(); return; }
        if (geste === 'reappro') {
          ONGLET = 'reappro'; VUE = 'reappro';
          dire(''); dessiner(); chargerOnglet();
        }
        return;
      }
      var cat = t.getAttribute && t.getAttribute('data-cat');
      if (cat) {
        var k = FP.cats.indexOf(cat);
        if (k >= 0) FP.cats.splice(k, 1); else FP.cats.push(cat);
        FP.page = 0; chargerOnglet();
        return;
      }
      var et = t.closest('[data-etat]');
      if (et) { FP.etat = et.getAttribute('data-etat') || ''; FP.page = 0; chargerOnglet(); return; }
      var b = t.closest('button');
      if (!b) {
        // ⚠ Le clic sur la LIGNE, en dernier : apres les boutons et jamais sur
        // un champ — la case a cocher a deja bascule par onchange, la rejouer
        // ici l annulerait aussitot.
        if (t.closest('input') || t.closest('select') || t.closest('label')) return;
        var tr = t.closest('tr[data-ligne]');
        if (!tr) return;
        var lid = tr.getAttribute('data-ligne');
        // Le geste principal de la ligne : MODIFIER la fiche. En lecture seule
        // on ouvre la grille d inventaire, qui sait se mettre en consultation.
        if (PRODS && PRODS.peutEcrire) modifier(lid); else ouvrirProduit(lid);
        return;
      }
      if (b.id === 'fp-raz') { clearTimeout(fpT); FP.q = ''; FP.etat = ''; FP.cats = []; FP.lieuId = ''; FP.cabine = ''; FP.cabIds = null; FP.fibre = ''; FP.plie = ''; FP.section = ''; FP.menu = false; FP.page = 0; chargerOnglet(); return; }
      if (b.hasAttribute('data-szpage')) { if (VUE === '${T("produit")}') return; barPage(Number(b.getAttribute('data-szpage')) || 0); return; }
      if (b.id === 'btn-nouveau-${T("produit")}') {
        // L assistant Produit natif, en mode creation — le meme que celui de
        // l ecran Produits. Rien n est duplique ici.
        appeler('produits:nouveau', []).then(function(r){
          dire(r && r.ok ? '${T("Nouveau produit ouvert dans sa fenêtre.")}' : expliquer(r),
            (r && r.ok) ? 'bon' : 'err');
        });
        return;
      }
      if (b.hasAttribute('data-vue')) {
        var veut = b.getAttribute('data-vue') === 'compact';
        if (veut === COMPACT) return;
        COMPACT = veut;
        try { localStorage.setItem('sz-inv-compact', COMPACT ? '1' : '0'); } catch (e) {}
        dessiner(); return;
      }
      if (b.id === 'btn-skus-tous') { skusTous(b); return; }
      if (b.id === 'btn-pad6') { pad6(); return; }
      var pid = b.getAttribute('data-inv');
      if (pid) { ouvrirProduit(pid); return; }
      pid = b.getAttribute('data-sku');
      if (pid) { skuUn(pid, b); return; }
      pid = b.getAttribute('data-mod');
      if (pid) { modifier(pid); return; }
      pid = b.getAttribute('data-vendre');
      if (pid) { vendre(pid, b); return; }
      pid = b.getAttribute('data-suppr');
      if (pid) { supprimer(pid, b.getAttribute('data-nom') || ''); return; }
    };
  }

  // ── Les gestes de l onglet Produits ── Comme l ecran du site : l assignation
  // de SKU et la mise en vente agissent DIRECTEMENT (avec leur message) ; seule
  // la renumerotation 4 → 6 exige une confirmation, parce qu elle perime des
  // etiquettes deja collees.
  function skuUn(pid, b){
    b.disabled = true;
    appeler('stock:skuUn', [pid]).then(function(r){
      dire(r.ok ? '${T("SKU assigné :")} ' + r.sku : expliquer(r), r.ok ? 'bon' : 'err');
      if (r.ok) chargerOnglet();
      else b.disabled = false;
    });
  }
  function skusTous(b){
    b.disabled = true;
    dire('${T("Attribution des SKU et envoi au serveur…")}', 'att');
    appeler('stock:skuTous').then(function(r){
      /* (lot VOLUME) n = ce que le SERVEUR a confirme ; le reste est nomme, jamais compte comme fait. */
      var reste = (r && r.nonConfirmes) ? ' ' + r.nonConfirmes + ' ${T("non confirmé(s) par le serveur — relancez pour les reprendre.")}' : '';
      dire(r.ok ? r.n + ' ' + szPl(r.n, '${T("SKU assigné automatiquement.")}', '${T("SKU assignés automatiquement.")}') + reste : expliquer(r), r.ok && !reste ? 'bon' : (r.ok ? 'att' : 'err'));
      if (r.ok) chargerOnglet();
      else b.disabled = false;
    });
  }
  function pad6(){
    var d = PRODS && PRODS.pad6;
    if (!d || !d.n) return;
    /* (2026-11-27) Une vraie fenetre de l application (szConfirmer), plus une surimpression. */
    szConfirmer({
      titre: '${T("Passer les SKU à six chiffres")}',
      texte: d.n + ' ' + szPl(d.n, '${T("produit sera renuméroté.")}', '${T("produits seront renumérotés.")}'),
      details: (d.avant || d.apres) ? [['${T("Exemple")}', [d.avant || '', d.apres || ''].join(' → ')]] : null,
      note: '${T("Les étiquettes déjà imprimées ne correspondront plus au nouveau code : il faudra les réimprimer pour la marchandise concernée. Cette action est irréversible.")}',
      oui: '${T("Renuméroter")}',
      prudent: true
    }).then(function(oui){
      if (!oui) return;
      appeler('stock:skuPad6').then(function(r){
        dire(r.ok ? r.n + ' ' + szPl(r.n, '${T("SKU normalisé.")}', '${T("SKU normalisés.")}') : expliquer(r), r.ok ? 'bon' : 'err');
        if (r.ok) chargerOnglet();
      });
    });
  }
  function modifier(pid){
    dire('${T("Ouverture…")}');
    appeler('stock:modifier', [pid]).then(function(r){
      dire(r.ok ? '${T("Fiche produit ouverte dans sa fenêtre.")}' : expliquer(r), r.ok ? 'bon' : 'err');
    });
  }
  /* « En vente dans 41 h » (2026-10-26) : les heures qui restent avant l'ouverture à tous ; sous une heure, les minutes.
     Un minuteur réécrit les pastilles chaque minute, et redessine la liste quand l'une arrive à zéro. */
  function venteDans(ms){
    var r = Number(ms) - Date.now();
    if (!(r > 0)) return '${T("En vente")}';
    var d = r < 3600000 ? Math.max(1, Math.ceil(r / 60000)) + ' min' : Math.ceil(r / 3600000) + ' h';
    return '<span class="cadran" title="${T("En vente dans")} ' + d + '" aria-label="${T("En vente dans")} ' + d + '"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2"/><path d="M8 4.4V8l2.4 1.6"/></svg>(' + d + ')</span>';
  }
  setInterval(function(){
    var fini = false;
    document.querySelectorAll('[data-ouvert]').forEach(function(b){
      var ms = Number(b.getAttribute('data-ouvert'));
      if (!(ms > Date.now())) { fini = true; b.className = 'badge vente'; b.removeAttribute('data-ouvert'); }
      b.innerHTML = venteDans(ms);
    });
    if (fini) { try { chargerOnglet(); } catch (e) {} }
  }, 60000);
  function vendre(pid, b){
    b.disabled = true;
    appeler('stock:vendre', [pid]).then(function(r){
      /* (2026-10-26) Si le produit entre en accès anticipé (paliers), on le dit : « en vente » seul faisait croire
         que les visiteurs le voyaient déjà (sa Chemise Walla). */
      dire(r.ok ? (r.nom || '${T("Le produit")}') + (r.ouvertLe ? ' ${T("est en vente — en accès anticipé, ouvert à tous le")} ' + r.ouvertLe + '.' : ' ${T("est maintenant en vente.")}') : expliquer(r), r.ok ? (r.ouvertLe ? 'att' : 'bon') : 'err');
      if (r.ok) chargerOnglet();
      else b.disabled = false;
    });
  }
  function supprimer(pid, nom){
    // L apercu d abord : si la fiche emploie des photos de la MEDIATHEQUE, la
    // question de les retirer aussi se pose ICI — et elle reste VOLONTAIRE, la
    // case part decochee (regle du 2026-08-08). Un apercu qui echoue n empeche
    // pas la suppression : on pose la question sans la partie phototheque.
    /* (2026-11-27, phase 2) LA QUESTION EST UNE VRAIE FENETRE (szConfirmerCase) et non plus un voile :
       la page fait la suppression APRES la reponse, une fenetre fille la couperait. La case de la
       phototheque n est posee que si la fiche en emploie, et part toujours decochee. */
    appeler('stock:supprimerApercu', [pid]).then(function(a){
      var photos = (a && a.ok && a.phototheque) || [];
      var o = { danger: true, titre: '${T("Supprimer de l’inventaire")}',
        texte: '${T("Supprimer définitivement")} ' + nom + ' ${T("de l’inventaire ?")} ${T("Cette action est irréversible.")}',
        oui: '${T("Supprimer")}', non: '${T("Annuler")}' };
      var question;
      if (photos.length) {
        o.caseLib = '${T("Retirer aussi")} ' + (photos.length > 1 ? '${T("ses")} ' + photos.length + ' ${T("photos")}' : '${T("sa photo")}')
          + ' ${T("de la photothèque (")}' + photos.map(function(x){ return x.code; }).join(', ') + '). '
          + '${T("Sans cette case,")} ' + (photos.length > 1 ? '${T("elles y restent")}' : '${T("elle y reste")}')
          + ' ${T("pour servir à d’autres fiches.")}';
        o.caseValeur = false;
        question = szConfirmerCase(o);
      } else {
        question = szConfirmer(o).then(function(oui){ return { oui: !!oui, coche: false }; });
      }
      question.then(function(rep){
        if (!rep || !rep.oui) return;
        appeler('stock:supprimer', [pid, !!rep.coche]).then(function(r){
          dire(r.ok ? ('${T("Produit supprimé")}' + (r.photosRetirees
              ? ' — ' + r.photosRetirees + ' ' + szPl(r.photosRetirees, '${T("photo retirée de la photothèque")}', '${T("photos retirées de la photothèque")}') : '') + '.')
            : expliquer(r), r.ok ? 'bon' : 'err');
          if (r.ok) chargerOnglet();
        });
      });
    });
  }


  // ══ ONGLET PRODUITS ENDOMMAGES ════════════════════════════════════════════
  function dessinerEndommages(){
    var d = DMG;
    if (!d) {
      corps.innerHTML = '<div class="carte plein"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>';
      actions.innerHTML = '';
      return;
    }
    var h = '<div class="carte plein">'
      + '<h2>${T("Produits endommagés")} <span class="note">${T("— articles de retours non remis en inventaire")}</span></h2>'
      + '<div class="toolbar">'
      + '<select id="dmg-an"><option value="all">${T("Tout cumulé")}</option>'
      + (d.annees || []).map(function(a){
          return '<option value="' + a + '"' + (String(DMG_AN) === String(a) ? ' selected' : '') + '>' + a + '</option>'; }).join('')
      + '</select>'
      + '<button class="mini" id="dmg-imp"><span class="ic">🖨</span> ${T("Imprimer le rapport")}</button>'
      + '<span class="droite aide"><span class="ic">🔧</span> <b>' + d.totalQte + '</b> '
      + (d.totalQte > 1 ? '${T("articles endommagés")}' : '${T("article endommagé")}')
      + ' · <span class="ic">💸</span> <b>' + szArgent(d.totalValeur)
      + '</b> ${T("valeur perdue (avant taxes)")}</span>'
      + '</div>';

    if (!d.lignes.length) {
      h += '<div class="vide">${T("Aucun article endommagé")}'
        + (DMG_AN === 'all' ? '' : '${T(" pour ")}' + esc(String(DMG_AN))) + '.</div>';
    } else {
      /* En PAGES mesurees, plus de glissiere (2026-10-12). Le total passe en DERNIERE ligne du
         tbody : un tfoot sous des lignes paginees serait pousse hors du cadre. La barre
         d outils le redit en tout temps. */
      /* AU LOOK DE LA GRILLE PRODUITS (2026-10-12, sa demande). En PAGES mesurees ; le total reste en
         DERNIERE ligne du tbody (un tfoot sous des lignes paginees serait pousse hors du cadre). */
      h += '<div class="grille gp' + (COMPACT ? ' compacte' : '') + '" data-pages="inventaire-endommages"><table><thead><tr>'
        + '<th>${T("Article")}</th><th class="c">${T("Qté")}</th>'
        + '<th style="text-align:right">${T("Prix")}</th><th style="text-align:right">${T("Valeur")}</th><th>${T("Raison")}</th>'
        + '</tr></thead><tbody>';
      d.lignes.forEach(function(l){
        var ini = String(l.categorieNom || l.nom || '?').charAt(0).toUpperCase();
        h += '<tr>'
          + '<td><div class="prod">' + szVignette(l.image, ini, l.couleurCat, l.categorieNom)
          +   '<div style="min-width:0"><div class="l1"><span class="nom">' + esc(l.nom) + '</span></div>'
          +   '<div class="l2"><span class="code">' + esc(l.commande) + '</span><span>·</span><span>'
          +     new Date(l.date).toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short', year: 'numeric' }) + '</span></div></div></div></td>'
          + '<td class="c"><span class="qn">' + l.qte + '</span></td>'
          + '<td style="text-align:right;white-space:nowrap">' + szArgent(l.prix) + '</td>'
          + '<td style="text-align:right;white-space:nowrap"><b>' + szArgent(l.qte * l.prix) + '</b></td>'
          + '<td>' + (l.raison ? '<span class="pill neutre">' + esc(l.raison) + '</span>' : '—') + '</td></tr>';
      });
      h += '<tr class="total"><td>${T("Total")}</td><td class="c"><span class="qn">' + d.totalQte + '</span></td><td></td>'
        + '<td style="text-align:right;white-space:nowrap"><b>' + szArgent(d.totalValeur) + '</b></td><td></td></tr></tbody></table></div>';
    }
    h += '</div>';
    corps.innerHTML = h;
    actions.innerHTML = '';
    brancherEndommages();
  }

  function brancherEndommages(){
    corps.onkeydown = null;
    corps.oninput = null;
    corps.onchange = function(ev){
      if (ev.target && ev.target.id === 'dmg-an') {
        DMG_AN = ev.target.value;
        chargerOnglet();
      }
    };
    corps.onclick = function(ev){
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!b || b.id !== 'dmg-imp') return;
      b.disabled = true;
      dire('${T("Impression…")}');
      // Le rapport se reconstruit des DONNEES cote site et s imprime par
      // l application — jamais en relisant le tableau affiche ici.
      appeler('stock:endommagesRapport', [DMG_AN]).then(function(r){
        b.disabled = false;
        dire(r.ok ? '${T("Rapport envoyé à l’impression.")}' : expliquer(r), r.ok ? 'bon' : 'err');
      });
    };
  }

  // ══ ONGLET VENTES A RABAIS ═══════════════════════════════════════════════
  /* Le registre des articles vendus a rabais au COMPTOIR (sa demande du
     2026-10-04) : qui, quoi, combien, pourquoi, et sur quelle facture.
     ⚠ IL EST LU DANS LES COMMANDES par le site (stock:rabaisComptoir) : rien
     n est stocke a part, donc rien ne peut diverger de la facture. Une ligne par
     article rabaisse, plus une ligne << toute la vente >> pour un rabais global.
     Cliquer une ligne ouvre sa facture. */
  function dessinerRabais(){
    var d = RAB;
    if (!d) {
      corps.innerHTML = '<div class="carte plein"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>';
      actions.innerHTML = '';
      return;
    }
    var h = '<div class="carte plein">'
      + '<h2>${T("Ventes à rabais")} <span class="note">${T("— rabais accordés à la vente au comptoir")}</span></h2>'
      + '<div class="toolbar">'
      + '<select id="rab-an" aria-label="${T("Année")}"><option value="all">${T("Tout cumulé")}</option>'
      + (d.annees || []).map(function(a){
          return '<option value="' + a + '"' + (String(RAB_AN) === String(a) ? ' selected' : '') + '>' + a + '</option>'; }).join('')
      + '</select>'
      + '<input id="rab-q" autocomplete="off" style="max-width:20rem" value="' + esc(RAB_Q) + '" aria-label="${T("Filtrer le registre")}" placeholder="${T("Article, code, facture, client, remarque…")}">'
      + '<button class="mini" id="rab-imp">${T("Imprimer le registre")}</button>'
      + '<span class="droite aide"><b>' + d.nbVentes + '</b> ' + szPl(d.nbVentes, '${T("vente")}', '${T("ventes")}')
      + ' · <b>' + d.nbArticles + '</b> ' + szPl(d.nbArticles, '${T("article rabaissé")}', '${T("articles rabaissés")}')
      + ' · <b>' + szArgent(d.totalRabais) + '</b> ${T("accordés (avant taxes)")}</span>'
      + '</div>';

    if (!d.lignes.length) {
      h += '<div class="vide">' + (RAB_Q ? '${T("Aucune ligne ne correspond au filtre.")}'
        : '${T("Aucun rabais accordé au comptoir")}' + (RAB_AN === 'all' ? '' : '${T(" pour ")}' + esc(String(RAB_AN))) + '.') + '</div>';
    } else {
      // En PAGES mesurees, total en derniere ligne du tbody (meme raison qu aux endommages, 2026-10-12).
      // AU LOOK DE LA GRILLE PRODUITS (2026-10-12, sa demande) ; total en derniere ligne du tbody.
      h += '<div class="grille gp' + (COMPACT ? ' compacte' : '') + '" data-pages="inventaire-rabais"><table><thead><tr>'
        + '<th>${T("Article")}</th><th>${T("Facture")}</th><th class="c">${T("Qté")}</th>'
        + '<th style="text-align:right">${T("Prix courant")}</th><th style="text-align:right">${T("Rabais")}</th>'
        + '<th style="text-align:right">${T("Prix vendu")}</th><th>${T("Client")}</th>'
        + '</tr></thead><tbody>';
      d.lignes.forEach(function(l){
        var ini = String(l.categorieNom || l.nom || '%').charAt(0).toUpperCase();
        var art = l.type === 'vente'
          ? '<div class="prod">' + szVignette('', '%', '', '') + '<div style="min-width:0"><div class="l1"><span class="nom">${T("Toute la vente")}</span></div>'
            + '<div class="l2">' + (l.remarque ? esc(l.remarque) : '${T("rabais global")}') + '</div></div></div>'
          : '<div class="prod">' + szVignette(l.image, ini, l.couleurCat, l.categorieNom)
            + '<div style="min-width:0"><div class="l1"><span class="nom">' + esc(l.nom) + '</span></div>'
            + '<div class="l2"><span>' + esc([l.taille, l.couleur].filter(Boolean).join(' / ') || '—') + '</span>'
            + (l.sku ? '<span>·</span><span class="code">' + esc(l.sku) + '</span>' : '')
            + (l.remarque ? '<span>·</span><span>' + esc(l.remarque) + '</span>' : '') + '</div></div></div>';
        var rab = (l.pct > 0 ? '−' + szNombre(l.pct, 2).replace(/[.,]00$/, '') + ' % · ' : '') + '−' + szArgent(l.rabais);
        h += '<tr data-ligne="' + esc(l.factureId || '') + '" data-fac="' + esc(l.factureId || '') + '" title="${T("Ouvrir la facture")}">'
          + '<td>' + art + '</td>'
          + '<td><div class="code">' + esc(l.facture || '—') + '</div><div class="l2">'
          +   new Date(l.date).toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short', year: 'numeric' }) + '</div></td>'
          + '<td class="c"><span class="qn">' + l.qte + '</span></td>'
          + '<td style="text-align:right;white-space:nowrap">' + (l.type === 'vente' ? '—' : szArgent(l.prixOriginal)) + '</td>'
          + '<td style="text-align:right;white-space:nowrap"><span class="pill bas">' + rab + '</span></td>'
          + '<td style="text-align:right;white-space:nowrap"><b>' + (l.type === 'vente' ? '—' : szArgent(l.prixVendu)) + '</b></td>'
          + '<td>' + esc(l.client || '—') + (l.par ? '<div class="l2">${T("par")} ' + esc(l.par) + '</div>' : '') + '</td></tr>';
      });
      h += '<tr class="total"><td colspan="4">${T("Total")}</td>'
        + '<td style="text-align:right;white-space:nowrap"><b>−' + szArgent(d.totalRabais) + '</b></td><td colspan="2"></td></tr></tbody></table></div>';
    }
    h += '</div>';
    corps.innerHTML = h;
    actions.innerHTML = '';
    brancherRabais();
  }

  function brancherRabais(){
    corps.onkeydown = null;
    corps.onchange = function(ev){
      if (ev.target && ev.target.id === 'rab-an') { RAB_AN = ev.target.value; chargerOnglet(); }
    };
    // ⚠ Le filtre se tape : on redessine SANS voler le focus (garderFocus).
    corps.oninput = function(ev){
      if (!ev.target || ev.target.id !== 'rab-q') return;
      RAB_Q = ev.target.value;
      clearTimeout(rabT);
      rabT = setTimeout(function(){ chargerOnglet(true); }, 220);
    };
    corps.onclick = function(ev){
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (b && b.id === 'rab-imp') {
        b.disabled = true;
        dire('${T("Impression…")}');
        appeler('stock:rabaisComptoirRapport', [RAB_AN, RAB_Q]).then(function(r){
          b.disabled = false;
          dire(r.ok ? '${T("Registre envoyé à l’impression.")}' : expliquer(r), r.ok ? 'bon' : 'err');
        });
        return;
      }
      var tr = ev.target && ev.target.closest ? ev.target.closest('tr[data-fac]') : null;
      if (!tr) return;
      var id = tr.getAttribute('data-fac');
      if (!id) { dire('${T("Aucune facture liée à cette vente.")}', 'att'); return; }
      appeler('factures:ouvrir', [id]).then(function(r){ if (!r || !r.ok) dire(expliquer(r), 'err'); });
    };
  }

  // ══ ONGLET ENTREPOT ═══════════════════════════════════════════════════════
  function dessinerEntrepots(){
    var d = WHS;
    if (!d) {
      corps.innerHTML = '<div class="carte plein"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>';
      actions.innerHTML = '';
      return;
    }
    /* ⚠ DEUX NIVEAUX depuis le 2026-08-22, sur sa demande. Le LIEU (bâtiment +
       adresse) se déclare une fois ; l emplacement choisit son lieu puis precise
       son casier et sa section. Sa raison : l adresse appartient au batiment, et
       repetee sur dix casiers elle finit par diverger. */
    var lieuxParId = {};
    (d.lieux || []).forEach(function(l){ lieuxParId[l.id] = l; });

    function ligneLieuEdition(l){
      return '<tr style="background:rgba(var(--or-rgb),.08)">'
        + '<td><input type="text" id="lx-nom" aria-label="${T("Nom du lieu")}" value="' + esc(l ? l.nom : '') + '" placeholder="${T("Ex : Entrepôt, Maison")}"></td>'
        + '<td colspan="2"><input aria-label="${T("Adresse (optionnel)")}" type="text" id="lx-adr" value="' + esc(l ? l.adresse : '') + '" placeholder="${T("Adresse (optionnel)")}"></td>'
        + '<td class="c" style="white-space:nowrap">'
        + '<button class="mini prim" id="lx-enr" title="${T("Enregistrer (Entrée)")}">✓</button> '
        + '<button class="mini" id="lx-annuler" title="${T("Annuler (Échap)")}">✕</button></td></tr>';
    }

    function ligneEdition(w){
      var opts = '<option value="">${T("— aucun —")}</option>'
        + (d.lieux || []).map(function(l){
            return '<option value="' + esc(l.id) + '"' + (w && w.lieuId === l.id ? ' selected' : '') + '>'
              + esc(l.nom) + '</option>'; }).join('');
      return '<tr style="background:rgba(var(--or-rgb),.08)">'
        + '<td><select id="wh-lieu" aria-label="${T("Lieu de cet emplacement")}">' + opts + '</select></td>'
        + '<td><input type="text" id="wh-casier" aria-label="${T("Casier")}" value="' + esc(w ? w.casier : '') + '" placeholder="${T("Ex : Casier 1")}"></td>'
        + '<td><input type="text" id="wh-section" aria-label="${T("Section")}" value="' + esc(w ? w.section : '') + '" placeholder="${T("Ex : Section A")}"></td>'
        + '<td><input aria-label="${T("Référence (optionnel)")}" type="text" id="wh-ref" value="' + esc(w ? w.reference : '') + '" placeholder="${T("Référence (optionnel)")}"></td>'
        + '<td class="c"><span class="rien">' + (w ? w.usage : '—') + '</span></td>'
        + '<td class="c" style="white-space:nowrap">'
        + '<button class="mini prim" id="wh-enr" title="${T("Enregistrer (Entrée)")}">✓</button> '
        + '<button class="mini" id="wh-annuler" title="${T("Annuler (Échap)")}">✕</button></td></tr>';
    }

    var h = '';

    /* ⚠ LE COMPTE RENDU DE LA MIGRATION S AFFICHE, IL NE SE TAIT PAS. Ses
       emplacements existants viennent d etre decoupes en lieu/casier/section :
       reecrire ses donnees sans le lui montrer serait le laisser decouvrir seul
       que ses lignes ont change de forme. */
    if (d.migre && d.migre.repartis > 0) {
      h += '<div class="carte plein" style="border-color:rgba(var(--or-rgb),.4)">'
        + '<div style="font-size:.84rem;line-height:1.6">'
        + '<strong>' + d.migre.repartis + ' ' + szPl(d.migre.repartis, '${T("emplacement réparti")}', '${T("emplacements répartis")}') + '</strong> ${T("en lieu, casier et section")}'
        + (d.migre.crees.length ? ' ' + szPl(d.migre.crees.length, '${T("— lieu créé :")}', '${T("— lieux créés :")}') + ' <strong>' + d.migre.crees.map(esc).join(', ') + '</strong>' : '')
        + '.<br><span class="note">${T("Le libellé affiché n’a pas changé. Il ne manque que l’adresse de chaque lieu.")}</span>'
        + '</div></div>';
    }

    // ── LES LIEUX ────────────────────────────────────────────────────────────
    /* ⚠ LE BOUTON SUR LA LIGNE DU TITRE (2026-10-04) : seul sur sa rangee, il
       volait la hauteur de la liste, qui defilait des qu on ajoutait un lieu. */
    h += '<div class="carte plein">'
      + '<h2 class="h2-act">${T("Lieux")} <span class="note">${T("— les bâtiments, avec leur adresse")}</span>'
      + (d.peutAjouter ? '<button class="mini" id="lx-ajouter"' + (LX_EDIT && LX_EDIT.id === '' ? ' disabled' : '')
        + '>${T("+ Ajouter un lieu")}</button>' : '')
      + '</h2>';
    h += '<div class="grille" data-pages="inventaire-lieux"><table><thead><tr>'
      + '<th>${T("Lieu")}</th><th colspan="2">${T("Adresse")}</th><th class="c">${T("Actions")}</th>'
      + '</tr></thead><tbody>';
    if (LX_EDIT && LX_EDIT.id === '') h += ligneLieuEdition(null);
    if (!(d.lieux || []).length && !(LX_EDIT && LX_EDIT.id === '')) {
      h += '<tr><td colspan="4"><div class="vide">${T("Aucun lieu — cliquez sur")} '
        + '<b>${T("+ Ajouter un lieu")}</b> ${T("pour déclarer un bâtiment.")}</div></td></tr>';
    }
    (d.lieux || []).forEach(function(l){
      if (LX_EDIT && LX_EDIT.id === l.id) { h += ligneLieuEdition(l); return; }
      var n = (d.lignes || []).filter(function(w){ return w.lieuId === l.id; }).length;
      h += '<tr>'
        + '<td style="font-weight:600">' + esc(l.nom) + '</td>'
        + '<td colspan="2">' + (l.adresse ? esc(l.adresse) : '<span class="rien">${T("— adresse à remplir —")}</span>') + '</td>'
        + '<td class="c" style="white-space:nowrap">'
        + (d.peutEcrire ? '<button class="mini" data-lx-mod="' + esc(l.id) + '" title="${T("Modifier")}"><span class="ic">✎</span></button> ' : '')
        + (d.peutSupprimer ? '<button class="mini" data-lx-del="' + esc(l.id) + '" title="'
            + (n > 0 ? n + ' ' + szPl(n, '${T("emplacement dans ce lieu")}', '${T("emplacements dans ce lieu")}') : '${T("Supprimer")}') + '"><span class="ic">🗑</span></button>' : '')
        + '</td></tr>';
    });
    h += '</tbody></table></div></div>';

    // ── LES EMPLACEMENTS ─────────────────────────────────────────────────────
    h += '<div class="carte plein">'
      + '<h2>${T("Emplacements")} <span class="note">${T("— où ranger les variantes")}</span></h2>';
    /* ⚠ LES FILTRES SONT LA MOITIE DE SA DEMANDE (<< la possibilite de filtre
       par entrepot et par section, adresse etc. >>). Ils portent sur ce qui est
       AFFICHE, pas sur ce qui est enregistre — une ligne en cours d edition
       reste visible meme si elle ne correspond plus au filtre, sinon elle
       disparaitrait sous les doigts. */
    h += '<div class="toolbar">'
      + '<select id="wh-f-lieu"><option value="">${T("Tous les lieux")}</option>'
      +   (d.lieux || []).map(function(l){
            return '<option value="' + esc(l.id) + '"' + (WH_FILTRE.lieu === l.id ? ' selected' : '') + '>'
              + esc(l.nom) + '</option>'; }).join('')
      +   '<option value="_sans"' + (WH_FILTRE.lieu === '_sans' ? ' selected' : '') + '>${T("— sans lieu —")}</option>'
      + '</select>'
      + '<input aria-label="${T("Casier, section, adresse, référence")}" type="search" id="wh-f-txt" value="' + esc(WH_FILTRE.txt) + '" placeholder="${T("Casier, section, adresse, référence…")}">'
      + (WH_FILTRE.lieu || WH_FILTRE.txt ? '<button class="mini" id="wh-f-vider">${T("Effacer")}</button>' : '')
      + '<span class="droite">'
      + (d.peutAjouter ? '<button class="mini" id="wh-ajouter"' + (WH_EDIT && WH_EDIT.id === '' ? ' disabled' : '')
          + (!(d.lieux || []).length ? ' title="${T("Déclarez d’abord un lieu")}"' : '')
          + '>${T("+ Ajouter un emplacement")}</button>' : '')
      + '</span></div>';

    var visibles = (d.lignes || []).filter(function(w){
      if (WH_EDIT && WH_EDIT.id === w.id) return true;   // celle qu on modifie ne s evapore pas
      if (WH_FILTRE.lieu === '_sans') { if (w.lieuId) return false; }
      else if (WH_FILTRE.lieu && w.lieuId !== WH_FILTRE.lieu) return false;
      var q = String(WH_FILTRE.txt || '').trim().toLowerCase();
      if (!q) return true;
      return [w.casier, w.section, w.adresse, w.reference, w.lieuNom, w.code]
        .join(' ').toLowerCase().indexOf(q) >= 0;
    });

    h += '<div class="grille" data-pages="inventaire-casiers"><table><thead><tr>'
      + '<th>${T("Lieu")}</th><th>${T("Casier")}</th><th>${T("Section")}</th><th>${T("Référence")}</th>'
      + '<th class="c">${T("Variantes assignées")}</th><th class="c">${T("Actions")}</th>'
      + '</tr></thead><tbody>';
    if (WH_EDIT && WH_EDIT.id === '') h += ligneEdition(null);
    if (!visibles.length && !(WH_EDIT && WH_EDIT.id === '')) {
      h += '<tr><td colspan="6"><div class="vide">'
        + ((d.lignes || []).length
            ? '${T("Aucun emplacement ne correspond au filtre.")}'
            : '${T("Aucun emplacement — cliquez sur <b>+ Ajouter un emplacement</b> pour en créer un.")}')
        + '</div></td></tr>';
    }
    visibles.forEach(function(w){
      if (WH_EDIT && WH_EDIT.id === w.id) { h += ligneEdition(w); return; }
      h += '<tr>'
        + '<td style="font-weight:600">' + (w.lieuNom ? esc(w.lieuNom) : '<span class="rien">${T("— sans lieu —")}</span>')
        +   (w.adresse ? '<br><span class="note">' + esc(w.adresse) + '</span>' : '') + '</td>'
        + '<td>' + (w.casier ? esc(w.casier) : '<span class="rien">—</span>') + '</td>'
        + '<td>' + (w.section ? esc(w.section) : '<span class="rien">—</span>') + '</td>'
        + '<td>' + (w.reference ? esc(w.reference) : '<span class="rien">—</span>') + '</td>'
        + '<td class="c">' + w.usage + '</td>'
        + '<td class="c" style="white-space:nowrap">'
        + (d.peutEcrire ? '<button class="mini" data-wh-mod="' + esc(w.id) + '" title="${T("Modifier")}"><span class="ic">✎</span></button> ' : '')
        + (d.peutSupprimer ? '<button class="mini" data-wh-del="' + esc(w.id) + '" title="'
            + (w.usage > 0 ? w.usage + ' ' + szPl(w.usage, '${T("variante utilise cet emplacement")}', '${T("variantes utilisent cet emplacement")}') : '${T("Supprimer")}') + '"><span class="ic">🗑</span></button>' : '')
        + '</td></tr>';
    });
    h += '</tbody></table></div></div>';
    corps.innerHTML = h;
    actions.innerHTML = '';
    brancherEntrepots();
    // (2026-10-25, audit) « wh-code » n existe plus : le curseur va au champ du formulaire ouvert.
    var champ = document.getElementById(WH_EDIT ? 'wh-casier' : (LX_EDIT ? 'lx-nom' : ''));
    if (champ) { champ.focus(); try { champ.setSelectionRange(champ.value.length, champ.value.length); } catch (e) {} }
  }

  function brancherEntrepots(){
    corps.oninput = null;
    corps.onchange = null;
    corps.onclick = function(ev){
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!b) return;
      if (b.id === 'wh-ajouter') { WH_EDIT = { id: '' }; LX_EDIT = null; dessiner(); return; }
      if (b.id === 'wh-annuler') { WH_EDIT = null; dessiner(); return; }
      if (b.id === 'wh-enr') { entrepotEnregistrer(); return; }
      if (b.id === 'lx-ajouter') { LX_EDIT = { id: '' }; WH_EDIT = null; dessiner(); return; }
      if (b.id === 'lx-annuler') { LX_EDIT = null; dessiner(); return; }
      if (b.id === 'lx-enr') { lieuEnregistrer(); return; }
      if (b.id === 'wh-f-vider') { WH_FILTRE = { lieu: '', txt: '' }; dessiner(); return; }
      var id = b.getAttribute('data-wh-mod');
      if (id) { WH_EDIT = { id: id }; LX_EDIT = null; dessiner(); return; }
      id = b.getAttribute('data-wh-del');
      if (id) { entrepotSupprimer(id); return; }
      id = b.getAttribute('data-lx-mod');
      if (id) { LX_EDIT = { id: id }; WH_EDIT = null; dessiner(); return; }
      id = b.getAttribute('data-lx-del');
      if (id) { lieuSupprimer(id); return; }
    };
    /* ⚠ LE FILTRE SE REDESSINE SANS PERDRE LE CURSEUR. On redessine tout le
       tableau a chaque frappe, donc le champ est recree : sans replacer le
       curseur a la fin, on taperait a l envers des la deuxieme lettre. */
    corps.oninput = function(ev){
      var t = ev.target;
      if (!t || t.id !== 'wh-f-txt') return;
      WH_FILTRE.txt = t.value;
      dessiner();
      var n = document.getElementById('wh-f-txt');
      if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch (e) {} }
    };
    corps.onchange = function(ev){
      var t = ev.target;
      if (!t || t.id !== 'wh-f-lieu') return;
      WH_FILTRE.lieu = t.value;
      dessiner();
    };
    // Entree enregistre, Echap referme la ligne (sans fermer la fenetre : le
    // gestionnaire global d Echap ne joue que s il n y a pas de voile, mais la
    // ligne d edition n en est pas un — on arrete donc la propagation ici).
    corps.onkeydown = function(ev){
      var t = ev.target;
      if (!t || !t.id) return;
      var estEmpl = (t.id === 'wh-casier' || t.id === 'wh-section' || t.id === 'wh-ref' || t.id === 'wh-lieu');
      var estLieu = (t.id === 'lx-nom' || t.id === 'lx-adr');
      if (!estEmpl && !estLieu) return;
      if (ev.key === 'Enter') { ev.preventDefault(); if (estLieu) lieuEnregistrer(); else entrepotEnregistrer(); }
      else if (ev.key === 'Escape') {
        ev.preventDefault(); ev.stopPropagation();
        if (estLieu) LX_EDIT = null; else WH_EDIT = null;
        dessiner();
      }
    };
  }

  /* (2026-10-25, audit) Deux Entree rapides envoyaient deux ecritures, et la seconde
     reponse lisait LX_EDIT.id / WH_EDIT.id deja remis a null (TypeError). Un drapeau
     bloque la seconde soumission, et l identifiant est garde AVANT l appel. */
  var LX_ENVOI = false, WH_ENVOI = false;
  function lieuEnregistrer(){
    if (!LX_EDIT || LX_ENVOI) return;
    var nom = (document.getElementById('lx-nom') || {}).value || '';
    var adr = (document.getElementById('lx-adr') || {}).value || '';
    if (!String(nom).trim()) {
      dire('${T("Le nom du lieu est requis.")}', 'err');
      var c = document.getElementById('lx-nom');
      if (c) { c.className = 'manque'; c.focus(); }
      return;
    }
    var idLx = LX_EDIT.id || '';
    LX_ENVOI = true;
    appeler('stock:lieuEcrire', [idLx, nom, adr]).then(function(r){
      LX_ENVOI = false;
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      dire(idLx ? '${T("Lieu modifié.")}' : '${T("Lieu créé.")}', 'bon');
      LX_EDIT = null;
      chargerOnglet();
    });
  }

  function lieuSupprimer(id){
    var l = ((WHS && WHS.lieux) || []).filter(function(x){ return x.id === id; })[0];
    if (!l) return;
    var n = ((WHS && WHS.lignes) || []).filter(function(w){ return w.lieuId === id; }).length;
    /* ⚠ MEME REGLE QU UN EMPLACEMENT ENCORE ASSIGNE : on refuse, on ne casse
       pas. Des casiers pointant vers un batiment disparu perdraient la premiere
       moitie de leur libelle — et c est ce libelle que l import CSV retrouve. */
    if (n > 0) {
      szConfirmer({
        titre: '${T("Suppression impossible")}',
        texte: '${T("Le lieu")} ' + l.nom + ' ${T("contient")} ' + n + ' ' + szPl(n, '${T("emplacement")}', '${T("emplacements")}') + '. '
          + '${T("Déplacez ou supprimez ces emplacements")} ' + '${T("avant de supprimer le lieu.")}',
        oui: '${T("Compris")}',
        seul: true
      });
      return;
    }
    szConfirmer({
      titre: '${T("Supprimer le lieu")}',
      texte: '${T("Supprimer")} ' + l.nom + ' ${T("? Aucun emplacement ne s’y trouve.")}',
      oui: '${T("Supprimer")}',
      danger: true
    }).then(function(oui){
      if (!oui) return;
      appeler('stock:lieuSupprimer', [id]).then(function(r){
        dire(r.ok ? '${T("Lieu «")} ' + (r.nom || '') + ' ${T("» supprimé.")}' : expliquer(r), r.ok ? 'bon' : 'err');
        chargerOnglet();
      });
    });
  }

  function entrepotEnregistrer(){
    if (!WH_EDIT || WH_ENVOI) return;
    var lieuId = (document.getElementById('wh-lieu') || {}).value || '';
    var casier = (document.getElementById('wh-casier') || {}).value || '';
    var section = (document.getElementById('wh-section') || {}).value || '';
    var ref = (document.getElementById('wh-ref') || {}).value || '';
    /* ⚠ IL FAUT AU MOINS UNE DES TROIS PARTIES : le libellé est composé d elles,
       et un emplacement sans libellé ne se distingue pas d un autre dans la
       liste déroulante de la fiche produit — ni ne se retrouve à l import CSV. */
    if (!String(lieuId).trim() && !String(casier).trim() && !String(section).trim()) {
      dire(MOTIFS.code_requis, 'err');
      var c = document.getElementById('wh-casier');
      if (c) { c.className = 'manque'; c.focus(); }
      return;
    }
    var idWh = WH_EDIT.id || '';
    WH_ENVOI = true;
    appeler('stock:entrepotEcrire', [idWh,
      { lieuId: lieuId, casier: casier, section: section, reference: ref }]).then(function(r){
      WH_ENVOI = false;
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      dire(idWh ? '${T("Emplacement modifié.")}' : '${T("Emplacement créé.")}', 'bon');
      WH_EDIT = null;
      chargerOnglet();
    });
  }

  function entrepotSupprimer(id){
    var w = (WHS && WHS.lignes || []).filter(function(x){ return x.id === id; })[0];
    if (!w) return;
    // ⚠ MEME REGLE QUE L ECRAN DU SITE : utilise = pas supprimable, on
    // reassigne d abord. Le pont refuse aussi — ceci n est que le recit.
    if (w.usage > 0) {
      szConfirmer({
        titre: '${T("Suppression impossible")}',
        texte: '${T("L’emplacement")} ' + w.code + ' ${T("est utilisé par")} ' + w.usage + ' ' + szPl(w.usage, '${T("variante")}', '${T("variantes")}')
          + ' ${T("de produit.")} ' + '${T("Réassignez ces variantes à un autre")} ' + '${T("emplacement avant de supprimer celui-ci.")}',
        oui: '${T("Compris")}',
        seul: true
      });
      return;
    }
    szConfirmer({
      titre: '${T("Supprimer l’emplacement")}',
      texte: '${T("Supprimer")} ' + w.code + ' ${T("? Aucune variante ne l’utilise.")}',
      oui: '${T("Supprimer")}',
      danger: true
    }).then(function(oui){
      if (!oui) return;
      appeler('stock:entrepotSupprimer', [id]).then(function(r){
        dire(r.ok ? '${T("Emplacement «")} ' + (r.code || '') + ' ${T("» supprimé.")}' : expliquer(r), r.ok ? 'bon' : 'err');
        chargerOnglet();
      });
    });
  }

  // ══ CHARGEMENT ════════════════════════════════════════════════════════════
  function chercher(texte){
    var q = String(texte || '').trim();
    if (!q) { VUE = 'reappro'; dessinerListe(); return; }
    appeler('stock:chercher', [q]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      if (r.sku) { dire(''); ouvrirProduit(r.sku.produitId, r.sku.cle); return; }
      if (r.court) { dire('${T("Trois caractères minimum.")}', 'att'); return; }
      dire('');
      TROUVES = r.articles || [];
      VUE = 'recherche';
      // ⚠ ON REDESSINE SANS RENDRE LE FOCUS : la personne est en train de taper.
      var champ = document.getElementById('rech');
      var pos = champ ? champ.selectionStart : null;
      var val = champ ? champ.value : '';
      dessinerListe();
      var neuf = document.getElementById('rech');
      if (neuf) { neuf.value = val; if (pos !== null) { try { neuf.setSelectionRange(pos, pos); } catch (e) {} } }
    });
  }

  function ouvrirProduit(pid, cleEnAvant){
    if (!pid) return;
    dire('${T("Ouverture…")}');
    appeler('stock:lire', [pid]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      PROD = r.produit;
      ENTREPOTS = r.entrepots || [];
      // ⚠ L INSTANTANE VIENT DU SITE ET NE BOUGE PLUS : c est la reference de la
      // detection de conflit. Le recalculer au moment d enregistrer reviendrait a
      // comparer l etat courant a lui-meme, donc a ne rien detecter du tout.
      BASE = r.base;
      VARS = (r.variantes || []).map(function(v){
        // (2026-10-25, audit) couleurLibelle garde : c est le libelle TRADUIT de la
        // couleur (main.js) ; sans lui, la grille montrait « rouge » sur un poste en anglais.
        return { cle: v.cle, taille: v.taille, couleur: v.couleur, couleurLibelle: v.couleurLibelle, sku: v.sku,
                 teinte: v.teinte, qte: v.qte, seuil: v.seuil, entrepot: v.entrepot };
      });
      VARS0 = signatureGrille();
      FILTRE = { couleur: [], taille: [], menu: null };
      PAGE = 0;
      // Un code scanne designe une variante : on la met en avant en filtrant sur
      // sa couleur, plutot que de laisser chercher une ligne parmi trente.
      if (cleEnAvant) {
        var v = VARS.filter(function(x){ return x.cle === cleEnAvant; })[0];
        if (v) FILTRE.couleur = [v.couleur];
      }
      VUE = '${T("produit")}';
      document.getElementById('titre').textContent = '${T("Ajustement de stock")}';
      dire('');
      dessiner();
      prendreVerrou(pid);
    });
  }

  var VERROU_PRIS = false, VERROU_ID = '';
  function prendreVerrou(pid){
    // ⚠ A L OUVERTURE, PAS A L ENREGISTREMENT : decouvrir le verrou apres avoir
    // saisi trente quantites, c est perdre la saisie.
    VERROU_ID = String(pid || '');
    appeler('verrou:prendre', ['products', pid]).then(function(v){
      if (!v || !v.ok) { sous.textContent = ''; return; }
      VERROU_PRIS = !!v.obtenu;
      if (v.obtenu) { sous.textContent = v.horsLigne ? '${T("hors ligne")}' : '${T("Section verrouillée en modification par :")} ' + (v.par || '${T("vous")}'); return; }
      sous.textContent = '${T("ouverte par ")}' + (v.parQui || '${T("un autre utilisateur")}');
      var b = document.getElementById('btn-enr');
      if (b) { b.disabled = true; b.textContent = '${T("Ouverte ailleurs")}'; }
      dire('${T("Enregistrement bloqué : ce produit est ouvert ailleurs.")}', 'err');
    });
  }
  function rendreVerrou(){
    if (!VERROU_PRIS) return;
    VERROU_PRIS = false;
    sous.textContent = '';
    // (2026-10-19) [portée, id] : le poste tient un verrou PAR fiche — rendre ce produit-ci.
    appeler('verrou:rendre', ['products', VERROU_ID]);
  }

  // Recharge les donnees de L ONGLET COURANT, et lui seul : la fenetre ne
  // demande jamais les quatre a la fois.
  // (lot VOLUME 2) Le pied du socle demande la page voisine du reachat au coeur.
  window.szPagesCoeur = window.szPagesCoeur || {};
  window.szPagesCoeur['inventaire-reappro'] = function(pg){ REAPPRO_PAGE = Math.max(0, pg | 0); chargerOnglet(); };
  function chargerOnglet(garderFocus){
    dessinerOnglets();
    if (ONGLET === 'produits') {
      // un autre filtre repart du haut ; sinon (une fiche enregistree, un retour), la liste reste ou elle etait
      var cleB = JSON.stringify([FP.q, FP.etat, FP.cats, FP.lieuId, FP.section, FP.cabine, FP.fibre, FP.plie]);
      if (cleB !== BAR.cle) { BAR.cle = cleB; BAR.haut = 0; BAR.y = BAR.cible = 0; BAR.tranches = 1; clearTimeout(BAR.fin); }
      var voulues = []; for (var tr0 = 0; tr0 < BAR.tranches; tr0++) voulues.push(appeler('stock:produits', [barDemande(tr0)]));
      Promise.all(voulues).then(function(rs){
        var r = rs[0]; if (cleB !== BAR.cle) return;   // un filtre plus recent est parti
        rs.slice(1).forEach(function(x, k){ if (r && r.ok && x && x.ok && x.page === k + 1) r.lignes = r.lignes.concat(x.lignes); });
        if (r && r.ok) BAR.tranches = Math.max(1, Math.ceil(r.lignes.length / BAR_TRANCHE));
        if (!r || !r.ok) { vide('${T("Inventaire indisponible")}', expliquer(r)); return; }
        PRODS = r;
        NB_REAPPRO = r.stats.aCommander;
        lireCabine();
        // ⚠ On redessine SANS voler le focus : la personne est en train de taper.
        // La recherche OU la section : le champ ou l on tape garde son curseur.
        var idF = document.activeElement && document.activeElement.id === 'fp-section' ? 'fp-section' : 'fp-q', av = document.getElementById(idF);
        var focus = garderFocus && av && document.activeElement === av;
        var pos = focus ? av.selectionStart : null;
        dessiner();
        if (focus) {
          var neuf = document.getElementById(idF);
          if (neuf) { neuf.focus(); try { neuf.setSelectionRange(pos, pos); } catch (e) {} }
        }
      });
      return;
    }
    if (ONGLET === 'reappro') {
      appeler('stock:reappro', [{ page: REAPPRO_PAGE, parPage: 50 }]).then(function(r){
        if (!r || !r.ok) { vide('${T("Inventaire indisponible")}', expliquer(r)); return; }
        REAPPRO = r.lignes || [];
        REAPPRO_PG = r.pagine ? r : null;
        if (r.pagine) REAPPRO_PAGE = r.page || 0;
        NB_REAPPRO = r.pagine ? (r.total || 0) : REAPPRO.length;
        dessiner();
      });
      return;
    }
    if (ONGLET === 'endommages') {
      appeler('stock:endommages', [DMG_AN]).then(function(r){
        if (!r || !r.ok) { vide('${T("Inventaire indisponible")}', expliquer(r)); return; }
        DMG = r;
        dessiner();
      });
      return;
    }
    if (ONGLET === 'rabais') {
      appeler('stock:rabaisComptoir', [RAB_AN, RAB_Q]).then(function(r){
        if (!r || !r.ok) { vide('${T("Inventaire indisponible")}', expliquer(r)); return; }
        RAB = r;
        var av = document.getElementById('rab-q');
        var focus = garderFocus && av && document.activeElement === av;
        var pos = focus ? av.selectionStart : null;
        dessiner();
        if (focus) { var n = document.getElementById('rab-q'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} } }
      });
      return;
    }
    appeler('stock:entrepots').then(function(r){
      if (!r || !r.ok) { vide('${T("Inventaire indisponible")}', expliquer(r)); return; }
      WHS = r;
      dessiner();
    });
  }

  function charger(){
    appeler('stock:contexte').then(function(c){
      if (!c || !c.ok) { vide('${T("Inventaire indisponible")}', expliquer(c)); return; }
      CTX = c;
      sous.textContent = c.peutEcrire ? '' : '${T("Lecture seule")}';
      /* En fenetre fille (szBoite) : ni voeu (lu une fois, par la mere) ; on rouvre la boite demandee. */
      if (window.__szBoite) {
        chargerOnglet();
        szBoiteSiDemandee({ etiquettes: function(a){ boiteEtiquettes(a); } });
        return;
      }
      lireVoeu().then(function(){ chargerOnglet(); });
    });
  }
  /* LE VŒU D UN LIEN DU TABLEAU DE BORD (2026-10-12) : « reappro » ouvre le Reapprovisionnement, « rupture »
     ou « low » la liste des produits filtree. Lu une fois (stock:voeu). Jamais pendant un travail en cours :
     la grille d un produit ou un voile ouvert se laissent finir. */
  function lireVoeu(){
    return appeler('stock:voeu').then(function(r){
      var v = r && r.ok ? r.voeu : '';
      if (!v || VUE === '${T("produit")}' || document.querySelector('.voile')) return false;
      WH_EDIT = null; LX_EDIT = null;
      if (v === 'reappro') { ONGLET = 'reappro'; VUE = 'reappro'; }
      else if (v === 'rupture' || v === 'low') { ONGLET = 'produits'; VUE = 'reappro'; FP.etat = v; FP.page = 0; }
      dire(''); dessiner();
      return true;
    });
  }
  window.szRevenir = function(){
    return lireVoeu().then(function(change){ if (change) chargerOnglet(); });
  };

  // ══ ENREGISTREMENT ════════════════════════════════════════════════════════
  function enregistrer(){
    if (enCours || !PROD) return;
    enCours = true; majBouton(); dire('${T("Enregistrement…")}');
    // ⚠ LA GRILLE PART ENTIERE, filtres et pagination ignores. Les cartes stock et
    // lowStockVar font autorite pour le produit : une saisie
    // partielle mettrait le reste a zero. Le coeur refuse d ailleurs une grille
    // incomplete plutot que d ecrire une version amputee.
    var saisie = {
      variantes: VARS.map(function(v){
        return { cle: v.cle, taille: v.taille, couleur: v.couleur,
                 qte: v.qte, seuil: v.seuil, entrepot: v.entrepot };
      }),
      base: BASE
    };
    appeler('stock:enregistrer', [PROD.id, saisie]).then(function(r){
      enCours = false;
      if (r.ok) { majBouton(); apresSucces(r); return; }
      majBouton();
      echec(r);
    });
  }

  function nommer(cle){
    var v = VARS.filter(function(x){ return x.cle === cle; })[0];
    return v ? (v.taille + ' / ' + v.couleur) : cle;
  }

  function echec(r){
    if (r.motif === 'seuil_invalide') {
      dire('${T("Seuil invalide pour :")} ' + (r.seuilsInvalides || []).map(nommer).join(', ') + '.', 'err');
      return;
    }
    if (r.motif === 'emplacement_requis') {
      var m = r.manquants || [];
      dire('${T("Sélectionnez un emplacement pour :")} ' + m.map(nommer).join(', ') + '.', 'err');
      // On amene la personne SUR la variante fautive : sans cela, la ligne
      // nommee peut se trouver sur une autre page et le message ne sert a rien.
      if (m.length) {
        FILTRE = { couleur: [], taille: [], menu: null };
        var v = VARS.filter(function(x){ return x.cle === m[0]; })[0];
        if (v) { var k = VARS.indexOf(v); PAGE = Math.floor(k / TAILLE_PAGE); }
        dessiner();
      }
      return;
    }
    if (r.motif === 'conflit') {
      conflit(r);
      return;
    }
    if (r.motif === 'grille_incomplete') {
      dire('${T("Inventaire NON enregistré — la grille est incomplète (")}'
        + (r.absentes || []).slice(0, 3).join(', ') + '${T("). Rouvrez le produit.")}', 'err');
      return;
    }
    dire(expliquer(r), 'err');
  }

  /* ⚠ UN CONFLIT N EST PAS UNE PANNE, ET IL SE RACONTE. Le collegue a touche la
     MEME variante que moi : rien n a ete ecrit, et la grille est rechargee avec
     les quantites a jour pour que la saisie se refasse par-dessus, en connaissance
     de cause. (Quand il a touche d AUTRES variantes, le site a deja fusionne et
     rejoue tout seul — on n arrive jamais ici dans ce cas.) */
  function conflit(r){
    /* (2026-11-27) Une vraie fenetre (szConfirmer, un seul bouton) : quelle que soit la sortie
       (bouton, Echap, fermeture), la grille est rechargee — comme le seul bouton de l ancienne boite. */
    szConfirmer({
      titre: '${T("Inventaire non enregistré")}',
      texte: szQui('${T("Quantités modifiées par un autre utilisateur. Rechargez la grille, puis refaites la saisie.")}', r),
      details: (r.conflits || []).map(function(c){ return [nommer(c.cle), String(c.actuel)]; }),
      oui: '${T("Recharger la grille")}',
      seul: true
    }).then(function(){
      var pid = PROD.id;
      rendreVerrou();
      ouvrirProduit(pid);
    });
  }

  function apresSucces(r){
    /* (2026-11-27) Une vraie fenetre de l application (szConfirmer) : le bilan, et la question
       des etiquettes quand il y en a (sinon un seul bouton « Fermer »). */
    var texte = [];
    var note = '', liste = null;
    var c = r.courriels;
    if (c && c.manuel) {
      // ⚠ ON NE PRETEND PAS QUE C EST PARTI. Resend n est pas configure : aucun
      // courriel n a ete envoye, et les demandes restent en attente en base.
      // (2026-10-25, audit) Phrases ENTIERES traduites : « client(s) attend(ent) » restait en français.
      note = (c.adresses.length > 1
            ? '${T("{0} clients attendent cette variante, et")}'.replace('{0}', c.adresses.length)
            : '${T("1 client attend cette variante, et")}') + ' '
        + '${T("aucun courriel n’est parti")} ${T("— la clé d’envoi n’est pas configurée")} '
        + '${T("(Configuration puis Infolettre). Les demandes restent en attente.")}';
      // La fenetre ne montre que 14 lignes : au-dela, on le DIT au lieu de couper en silence.
      liste = c.adresses.length > 14
        ? c.adresses.slice(0, 13).concat([('… ' + '${T("et {0} autres")}').split('{0}').join(c.adresses.length - 13)])
        : c.adresses.slice();
    } else if (c) {
      texte.push(c.envoyes + ' '
        + (c.envoyes > 1
            ? '${T("courriels de retour en inventaire envoyés")}'
            : '${T("courriel de retour en inventaire envoyé")}')
        + (c.echecs ? ', ' + c.echecs + ' ' + (c.echecs > 1 ? '${T("échecs")}' : '${T("échec")}') : '') + '.');
    }
    var etiq = r.etiquettes || [];
    var total = 0;
    etiq.forEach(function(it){ total += (parseInt(it.qty, 10) || 0); });
    if (etiq.length) {
      texte.push('${T("Imprimer les étiquettes code-barres selon les quantités saisies ?")} '
        + total + ' ' + (total > 1 ? '${T("étiquettes")}' : '${T("étiquette")}')
        + '${T(" pour ")}' + etiq.length + ' '
        + (etiq.length > 1 ? '${T("variantes")}' : '${T("variante")}') + '.');
    }
    szConfirmer({
      titre: '${T("Inventaire enregistré")}',
      texte: texte.join(' '),
      details: r.nom ? [['${T("Produit")}', r.nom]] : null,
      listeTitre: liste ? '${T("Adresses des demandes en attente")}' : '',
      liste: liste,
      note: note,
      oui: etiq.length ? '${T("Imprimer maintenant")}' : '${T("Fermer")}',
      non: etiq.length ? '${T("Plus tard")}' : '',
      seul: !etiq.length
    }).then(function(oui){
      if (!oui || !etiq.length) { retourListe(); return; }
      dire('${T("Impression…")}');
      appeler('stock:etiquettes', [etiq]).then(function(z){
        dire(z.ok ? (z.envoyees + ' ' + szPl(z.envoyees, '${T("étiquette envoyée à «")}', '${T("étiquettes envoyées à «")}') + ' ' + z.imprimante + ' ».')
                  : expliquer(z), z.ok ? 'bon' : 'err');
        retourListe();
      });
    });
  }

  // Apres un enregistrement reussi on revient a la liste, RECHARGEE : la variante
  // qu on vient de remplir ne doit plus figurer parmi celles a commander.
  function retourListe(){
    rendreVerrou();
    PROD = null; VARS = []; BASE = null;
    VUE = 'reappro';
    charger();
  }

  // ══ ETIQUETTES ════════════════════════════════════════════════════════════
  /* (2026-11-27, phase 2) La boite s ouvre dans une VRAIE FENETRE (szBoite) : elle ne porte que la
     variante (JSON simple). En fenetre fille, l IMPRESSION SE FAIT DANS LA FILLE, qui attend la reponse
     avant de se fermer (et reste ouverte sur un echec, qui s y lit) : rien ne continue dans la page apres. */
  function etiquettesVariante(i){
    var v = VARS[i];
    if (!v || !v.sku) return;
    var e = { sku: v.sku, nom: PROD.nom, taille: v.taille, couleur: v.couleur,
      defaut: Math.max(1, parseInt(v.qte, 10) || 1) };
    szBoite('etiquettes', e, function(){ boiteEtiquettes(e); }).then(function(){});
  }
  function boiteEtiquettes(v){
    if (!v || !v.sku) return;
    var defaut = Math.max(1, parseInt(v.defaut, 10) || 1);
    voile('<h3><span class="ic">🏷</span> ${T("Imprimer des étiquettes")}</h3>'
      + '<p><span class="code">' + esc(v.sku) + '</span> — ' + esc(v.taille) + ' / ' + esc(v.couleur) + '</p>'
      + '<p><label>${T("Nombre d’étiquettes")}<input type="number" min="1" id="v-qte" value="' + defaut + '"></label></p>'
      + '<div class="fin2"><button id="v-non">${T("Annuler")}</button>'
      + '<button class="prim" id="v-oui">${T("Imprimer")}</button></div>',
      function(fermer){
        var champ = document.getElementById('v-qte');
        if (champ) champ.focus();
        document.getElementById('v-non').onclick = fermer;
        document.getElementById('v-oui').onclick = function(){
          var n = parseInt(champ.value, 10);
          if (!(n > 0)) { dire('${T("Quantité invalide.")}', 'err'); return; }
          var item = { sku: v.sku, name: v.nom, size: v.taille, color: v.couleur, qty: n };
          if (window.__szBoite) {
            var bo = this; bo.disabled = true;
            imprimer([item]).then(function(z){ if (z && z.ok) fermer(); else bo.disabled = false; });
            return;
          }
          fermer();
          imprimer([item]);
        };
      });
  }

  // ⚠ LES QUANTITES SAISIES, PAS CELLES EN BASE — comme le bouton de l ecran du
  // site : on imprime pour la marchandise qu on vient de recevoir et d entrer,
  // pas pour celle d avant.
  function toutesLesEtiquettes(){
    var items = [];
    var total = 0;
    VARS.forEach(function(v){
      var q = parseInt(v.qte, 10) || 0;
      if (v.sku && q > 0) { items.push({ sku: v.sku, name: PROD.nom, size: v.taille, color: v.couleur, qty: q }); total += q; }
    });
    if (!items.length) { dire('${T("Aucune variante en stock à imprimer.")}', 'att'); return; }
    szConfirmer({
      titre: '${T("Imprimer les étiquettes")}',
      texte: '${T("Imprimer")} ' + total + ' ' + (total > 1 ? '${T("étiquettes")}' : '${T("étiquette")}')
        + '${T(" pour ")}' + items.length + ' '
        + (items.length > 1 ? '${T("variantes")}' : '${T("variante")}') + ' ${T("en stock ?")} '
        + '${T("Quantités telles qu’elles sont saisies à l’écran,")} '
        + '${T("même si l’inventaire n’est pas encore enregistré.")}',
      oui: '${T("Imprimer")}'
    }).then(function(oui){ if (oui) imprimer(items); });
  }

  function imprimer(items){
    dire('${T("Impression…")}');
    return appeler('stock:etiquettes', [items]).then(function(z){
      dire(z.ok ? (z.envoyees + ' ' + szPl(z.envoyees, '${T("étiquette envoyée à «")}', '${T("étiquettes envoyées à «")}') + ' ' + z.imprimante + ' ».')
                : expliquer(z), z.ok ? 'bon' : 'err');
      return z;
    });
  }

  // ══ VOILE ═════════════════════════════════════════════════════════════════
  function voile(html, apres){
    var v = document.createElement('div');
    v.className = 'voile';
    v.innerHTML = '<div class="boite">' + html + '</div>';
    document.body.appendChild(v);
    var fermer = function(){ if (v.parentNode) v.parentNode.removeChild(v); };
    if (apres) apres(fermer);
    return fermer;
  }

  function quitter(){ rendreVerrou(); P.fermer(); }

  /* (2026-10-25, audit) LA GRILLE D UN PRODUIT NE SE PERD PLUS D UN ECHAP. Echap
     fermait toute la fenetre, saisie comprise, sans question. Il ramene maintenant
     a la liste (comme « ← Liste »), et demande d abord si la grille a change. */
  var VARS0 = '';
  function signatureGrille(){
    return JSON.stringify((VARS || []).map(function(v){
      return [String(v.qte == null ? '' : v.qte), String(v.seuil == null ? '' : v.seuil), String(v.entrepot || '')];
    }));
  }
  function sortirGrille(){ rendreVerrou(); VUE = 'reappro'; PROD = null; charger(); }

  // Echap ferme, comme partout ailleurs — mais pas quand un voile est ouvert :
  // il fermerait la fenetre entiere au lieu de la question posee.
  document.addEventListener('keydown', function(ev){
    if (ev.key !== 'Escape' || document.querySelector('.voile')) return;
    ev.preventDefault();
    if (VUE === '${T("produit")}' && PROD) {
      if (enCours) return;   // un enregistrement part : on attend son verdict
      if (signatureGrille() === VARS0) { sortirGrille(); return; }
      szConfirmer({ danger: true, titre: '${T("Abandonner la saisie")}',
        texte: '${T("Les quantités, seuils et emplacements modifiés de ce produit seront perdus.")}',
        oui: '${T("Abandonner")}' }).then(function(ok){ if (ok) sortirGrille(); });
      return;
    }
    quitter();
  });
  window.addEventListener('beforeunload', function(){ rendreVerrou(); });

  /* ⚠ ACTUALISATION POUSSEE PAR LA COQUILLE (2026-08-08) : un produit modifie
     AILLEURS (assistant Produit, caisse, retour, remboursement) fait relire
     cette fenetre sans geste. JAMAIS pendant un travail en cours : la grille
     d un produit, un voile ouvert ou une ligne d entrepot en edition se
     laissent finir — leurs chemins de sortie rechargent deja tout. */
  var ACT_T = null;
  window.szActualiser = function(){
    if (VUE === '${T("produit")}') return;
    // une saisie ou un voile en cours : la relecture attend, elle ne se perd pas
    clearTimeout(ACT_T);
    if (WH_EDIT || document.querySelector('.voile')) { ACT_T = setTimeout(window.szActualiser, 1000); return; }
    CAB.lu = 0;
    chargerOnglet(true);
  };


  /* ── MODE ANCRE ── La coquille appelle szModeAncre(true) quand cette page
     vit DANS la fenetre principale : on offre alors << Detacher >>, qui
     emporte la vue — et tout son etat — dans une vraie fenetre. */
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
    // Le meme bouton dit l inverse selon le mode : detacher la vue ancree,
    // ou RAMENER la vue detachee dans la fenetre principale (etat retenu).
    if (actif) {
      b.textContent = '\u29c9 ${T("Détacher")}';
      b.title = '${T("Ouvrir cet écran dans sa propre fenêtre")}';
      b.onclick = function(){ if (P && P.detacher) P.detacher(); };
    } else {
      b.textContent = '\u2693 ${T("Ancrer")}';
      b.title = '${T("Ramener cet écran dans la fenêtre principale")}';
      b.onclick = function(){ if (P && P.ancrer) P.ancrer(); };
    }
  };

  var DEPART = ${depart};
  // << onglet:… >> ouvre la fenetre sur un onglet precis ; tout autre identifiant
  // est un produit dont on ouvre la grille directement.
  if (DEPART.indexOf('onglet:') === 0) {
    var ong = DEPART.slice(7);
    if (['produits', 'reappro', 'endommages', 'rabais', 'entrepots'].indexOf(ong) >= 0) ONGLET = ong;
    DEPART = '';
  }
  dessiner();
  charger();
  // En fenetre fille, pas de grille ni de verrou : la mere les tient (le rendre ici le lui retirerait).
  if (DEPART && !window.__szBoite) ouvrirProduit(DEPART);
})();
</script>
</body></html>`;
}

module.exports = { pageInventaire };
