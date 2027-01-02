'use strict';

/*
 * ASSISTANT « PRODUIT » — NATIF, SEPT ÉTAPES
 * =============================================================================
 * La réécriture fidèle de l'éditeur de produit : identité, classement, tailles
 * et couleurs, prix et poids, photo, détails, stock. Écrit ici, aucune page du
 * site chargée, aucun appel web.
 *
 * ⚠ L'ENREGISTREMENT PASSE PAR `Admin._pfDoSave`, LA MÊME FONCTION QUE L'ÉDITEUR
 * DU SITE. Elle prend ses données en paramètre — elle ne lit pas le DOM — donc la
 * fenêtre native peut s'en servir telle quelle. C'est ce qui garantit que la
 * détection de conflit, le dépôt des images vers R2 et le ménage des images
 * orphelines se comportent EXACTEMENT pareil selon la fenêtre d'où l'on part.
 * Réécrire tout cela ici aurait créé une seconde façon d'enregistrer un produit,
 * qui aurait dérivé de la première au premier ajustement.
 *
 * ⚠ CE QUI N'EST PAS ICI, ET POURQUOI.
 * L'aperçu boutique de l'éditeur du site est la fiche RÉELLE, dessinée par les
 * feuilles de style de la boutique. Le reproduire ici en ferait une IMITATION —
 * et une imitation qui diverge est pire qu'aucun aperçu, parce qu'on y croit.
 * ⚠⚠ CE PARAGRAPHE A ÉTÉ CORRIGÉ LE 2026-08-20 : il disait le contraire de la
 * réalité depuis des semaines, et la déclaration de couverture le répétait.
 * L'APERÇU BOUTIQUE EST ICI, et ce n'est pas une imitation : le SITE le dessine
 * (`produit:apercu` → `Admin._pfApercuHtml` → `Shop.renderProductCard`), règles
 * CSS vivantes comprises. La génération par IA, le détourage et la teinte sont
 * ici aussi (`produit:photoIa` / `detourer` / `teinter`) : c'est toujours le site
 * qui appelle les services, avec ses clés — aucune clé ne traverse le pont — mais
 * le geste part d'ici. Il ne reste AUCUN renvoi vers l'éditeur du site.
 *
 * ⚠ LE COIN DROIT DE L'EN-TÊTE EST RÉSERVÉ AU VERROU, et à rien d'autre.
 */

const { REGLE_JS } = require('./taches');   // l'avancement d'une génération : une seule règle, la carte et la fiche
const { JS_DECORS, JS_FONDS_BIJOU, CSS_SOCLE, CSS_JOUR, CSS_FICHE, JS_SOCLE, ICO, TETE, LIEU, JS_BORNER, SEP_DEC } = require('./socle');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('produit');

const CSS_PROPRE = `
/* ══ LA NOUVELLE REFONTE (2026-09-30, sa demande : « refaire aussi les ajouts
   de produit en nouvelle refonte ») ═════════════════════════════════════════
   ① LE VOLET « FICHE », a droite de chaque etape : la photo principale, le nom,
   le prix et la marge, les tailles, les couleurs, le stock, la visibilite — et
   ce qui MANQUE pour enregistrer. Les etapes 2 et 4 laissaient la moitie de la
   fenetre vide ; on y voit maintenant le produit se construire, et on sait a
   tout moment pourquoi « Enregistrer » refuserait.
   ② L ETAPE 1 TIENT ENTIERE : la rangee Etiquette / Fournisseur passait sous le
   pied de la fenetre, sans barre pour l atteindre. */
/* L etape 1 : Identification en quatre colonnes, Classement en trois. */
/* ⚠ ETAPE 3 DU PLAN DE LISIBILITE (2026-10-11) : quatre colonnes tassaient le nom, la
   categorie et le SKU sur une ligne et laissaient 170 px vides sous les cartes. Trois
   colonnes (nom sur deux, puis marque / poids / SKU), la description sur toute la largeur,
   des ecarts plus francs, et le Classement et le Prix a la meme hauteur. Mesure a
   1400 x 833 : tout tient, sans barre. */
/* ══ L'ÉDITEUR REFAIT (2026-10-26, sa demande : « vraiment moderne, avec champs dynamiques » — direction A des
   esquisses) ══
   ① L'ÉTIQUETTE DANS LE CHAMP : le libellé se pose en petit dans le haut du cadre, la saisie dessous — un champ
     se lit d'un seul bloc, et la grille respire. Seuls les champs simples (étiquette puis saisie) le prennent.
   ② Des PASTILLES au lieu d'un menu pour les choix courts (genre, groupe d'âge) : le menu reste dans la page,
     caché, et c'est toujours lui qu'on lit et qu'on enregistre (crochets p-genre, p-age gardés).
   ③ Le prix soldé ne paraît que si l'on met en solde ; la marge se lit sur une barre.
   ④ Aucune bulle ni texte d'aide (sa demande) : l'écran dit ce qu'il fait par ce qu'il montre. */
.etape .ch:has(>label:first-child + :is(input:not([type=checkbox]):not([type=radio]),select,textarea,.paire)){position:relative;gap:0}
.etape .ch:has(>label:first-child + :is(input:not([type=checkbox]):not([type=radio]),select,textarea,.paire))>label:first-child{
  position:absolute;top:.5rem;left:.95rem;right:.95rem;z-index:1;margin:0;font-size:.68rem;font-weight:600;letter-spacing:.01em;
  color:var(--tx2);pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.etape .ch:has(>label:first-child + :is(input:not([type=checkbox]):not([type=radio]),select,textarea,.paire)):focus-within>label:first-child{color:var(--tx-or)}
.etape .ch>label:first-child + input:not([type=checkbox]):not([type=radio]),.etape .ch>label:first-child + select,
.etape .ch>label:first-child + textarea,.etape .ch>label:first-child + .paire input,.etape .ch>label:first-child + .paire select{
  padding-top:1.5rem!important;padding-bottom:.5rem!important;min-height:3.35rem;border-radius:12px!important;font-size:.95rem}
.etape .ch>label:first-child + select{background-position:right .8rem top 1.55rem!important}
.prixgrille{grid-template-rows:auto!important;align-items:start}
.prixgrille .ch{display:flex!important;grid-row:auto!important}
.carte{border-radius:16px}
.carte>h2{font-size:.95rem;letter-spacing:0;text-transform:none;font-weight:650;color:var(--tx)}
.etape label[data-cpt]::after{content:attr(data-cpt);float:right;font-weight:400;color:var(--tx2)}
.pf-puces{display:flex;flex-wrap:wrap;gap:.35rem;padding-top:1.55rem}
.pf-puces button{height:2.05rem;padding:0 .7rem;font-size:.8rem!important;border-radius:99px;border:1px solid var(--v16);background:transparent;color:var(--tx2);font-size:.84rem}
.pf-puces button.on{background:rgba(var(--or-rgb),.16);border-color:var(--or);color:var(--tx);font-weight:600}
.ch.a-puces{position:relative}
.ch.a-puces>select{display:none}
.ch.a-puces>label:first-child{position:absolute;top:.2rem;left:.1rem;font-size:.68rem;font-weight:600;color:var(--tx2)}
.pf-sw{margin-top:.8rem;padding-top:.75rem;border-top:1px solid var(--v08)}
/* (2026-11-26) Le prix a changé : garder le % ou le montant soldé. */
.pf-garde{display:flex;flex-wrap:wrap;align-items:center;gap:.45rem .6rem;margin-top:.7rem;padding:.6rem .75rem;border-radius:10px;background:var(--v05);border:1px solid var(--v12);font-size:.8rem;color:var(--tx)}
.pf-garde[hidden]{display:none}
.pf-garde span{flex:1 1 14rem;min-width:0}
.pf-garde button{font:inherit;font-size:.76rem;font-weight:600;padding:.28rem .65rem;border-radius:8px;border:1px solid var(--v12);background:var(--f-carte);color:var(--tx);cursor:pointer}
.pf-garde button:hover{background:var(--v10)}
.sans-solde .prixgrille .ch:has(#p-solde),.sans-solde #p-rabais{display:none!important}
.sans-solde .prixgrille{grid-template-columns:repeat(2,minmax(0,1fr))!important}
.pf-marge-barre{height:.45rem;border-radius:99px;background:var(--v10);overflow:hidden;margin-top:.4rem}
.pf-marge-barre i{display:block;height:100%;border-radius:99px;background:#6fae73}
.pf-marge-barre i.perte{background:var(--tx-err)}
.pf-ia{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;margin-top:.5rem}
.pf-ia .ed-seg button{height:1.85rem;font-size:.78rem;padding:0 .75rem}
.pf-ia-nom{display:inline-flex;align-items:center;gap:.35rem;font-size:.8rem;cursor:pointer}
/* (2026-11-22) LA BOITE DE REVISION de la proposition de l IA (voir reviserIa). */
.szbr-boite.pf-rev{max-width:46rem}
.pf-rev-l{display:block;font-size:.8rem;font-weight:700;color:var(--tx2);margin:.75rem 0 .3rem}
.pf-rev input,.pf-rev textarea{width:100%;box-sizing:border-box;font:inherit;font-size:.88rem}
.pf-rev textarea{min-height:9.5rem;resize:vertical}
.pf-rev-anc{margin-top:.35rem;max-height:3.1em;overflow:hidden}
.pf-rev-att{color:var(--tx-att);font-size:.82rem}
/* L'étape Photos (2026-10-26) : la principale en GRAND à gauche ; à droite, l'aperçu 3D EN HAUT (sa demande), puis les
   autres photos. */
/* (2026-10-26, sa capture : « prends toute l'espace de haut en bas et agrandis les photos en conséquence ») La carte
   Photos REMPLIT l'étape, et ajusterPhotos() calcule la taille des cases d'après la place réelle : la principale prend
   la hauteur, les autres cases la plus grande taille qui tient sans rien couper (variables --pv-*). */
.carte.pf-photos{flex:1 1 auto;display:flex;flex-direction:column;min-height:0}
.carte.pf-photos>.ligne-photos{flex:1 1 auto;min-height:0}
.ligne-photos{display:grid!important;grid-template-columns:var(--pv-main-w,15.5rem) minmax(0,1fr);column-gap:1.3rem;row-gap:.8rem;align-items:start;align-content:start}
/* (2026-11-22, sa capture : un grand vide entre la cabine et l'aperçu 3D, et « Fibre agrandie » coupée en bas) La principale
   couvrait 4 rangées : sa hauteur s'étalait ENTRE les cartes de droite. Six rangées à leur taille, puis une rangée souple
   qui prend le reste — les cartes de droite restent serrées en haut. */
.ligne-photos{grid-template-rows:auto auto auto auto auto auto 1fr}
.ligne-photos>.vue-principale{grid-column:1;grid-row:1 / -1;width:auto}
.ligne-photos .vue-principale .mini-decor.pf-ia-photo{opacity:1;margin-top:.5rem;padding:.55rem .6rem;font-size:.8rem;font-weight:600;border-color:var(--or);color:var(--tx-or)}
.ligne-photos .vue-principale .mini-decor.pf-ia-photo:disabled{opacity:.4;border-color:var(--v08);color:inherit}
.ligne-photos>:not(.vue-principale){grid-column:2}
.ligne-photos .vue-principale .vign{width:var(--pv-main-w,15.5rem);height:var(--pv-main-h,19.5rem);border-radius:16px}
.ligne-photos .vue-principale .mini-decor{width:100%}
.pf-3d{margin:0;padding:.75rem .9rem;border-radius:14px;background:var(--v03);border:1px solid var(--v08)}
.pf-3d .pf-med-l{margin:0}
.pf-cab{margin-bottom:.6rem}
.pf-cab .t{font-weight:700;font-size:.85rem;margin-bottom:.3rem}
.cab-tete{display:flex;align-items:center;gap:.6rem;margin-bottom:.35rem}
.cab-tete b{font-size:.88rem;font-weight:700}
.cab-etat{margin-left:auto;font-size:.72rem;font-weight:700;padding:.12rem .6rem;border-radius:99px;background:var(--v06);color:var(--tx2);white-space:nowrap}
.cab-etat.ok{background:rgba(74,222,128,.14);color:var(--tx-ok)}
.cab-etat.a{background:rgba(240,180,80,.14);color:var(--tx-jaune)}
.cab-etat.att{color:var(--tx-att)}
.cab-etat.err{color:var(--tx-err)}
.trav-t{display:flex;align-items:center;gap:.5rem;color:var(--tx-att)!important}
.trav-r{width:.85rem;height:.85rem;border-radius:50%;border:2px solid var(--v20);border-top-color:var(--tx-att);animation:travTourne 1s linear infinite}
@keyframes travTourne{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.trav-r{animation:none}}
.trav{display:flex;justify-content:space-between;gap:.6rem;font-size:.8rem;padding:.2rem 0}
.trav,.trav-t{white-space:nowrap}
.trav span{overflow:hidden;text-overflow:ellipsis}
.trav b{color:var(--tx-att);white-space:nowrap}
.trav + :not(.trav){margin-top:.6rem}
.cab-r{display:flex;align-items:center;gap:.4rem 1.1rem;flex-wrap:wrap;margin:.3rem 0;font-size:.78rem}
.cab-r label{display:flex;align-items:center;gap:.4rem;color:var(--tx)}
.cab-r select{font-size:.78rem;padding:.2rem .4rem;border-radius:7px}
.cab-pb{color:var(--tx-jaune)!important}
.cab-sq{display:inline-block;height:1.1rem;width:9rem;border-radius:6px;background:var(--v06);animation:cabSq 1.2s ease-in-out infinite alternate}
.cab-sq.c{width:6rem}
@keyframes cabSq{to{opacity:.45}}
html.jour .cab-etat.a{color:#6b5509}
html.jour .cab-etat.ok{color:#1f6b3d}
html.jour .cab-pb{color:#7a5a06!important}
.pf-cab .cab-l{font-size:.78rem;color:var(--tx2);margin:.2rem 0}
.pf-cab .cab-l b{color:var(--tx)}
.pf-cab .cab-6{display:flex;gap:.4rem;align-items:center;cursor:pointer;color:var(--tx)}
.pf-cab .cab-a{display:flex;gap:.3rem;flex-wrap:wrap;margin:.4rem 0}
.pf-cab .cab-a span{font-size:.7rem;padding:.05rem .5rem;border-radius:99px;background:var(--v06);color:var(--tx2)}
.pf-cab .cab-a span.ok{background:rgba(74,222,128,.14);color:var(--tx-ok)}
html.jour .pf-cab .cab-a span.ok{color:#1f6b3d}
.pf-cab .cab-a span.cours{color:var(--tx-att)}
.pf-cab .cab-a span.rate{color:var(--tx-err,#e5484d)}
/* (2026-12-28, sa capture : « les étiquettes dos et devant ne sont pas alignées ») Une tuile par angle : la vignette, et sous
   elle, à la même largeur, son nom puis « Rejeter ». Plus de rangée de pastilles au-dessus qui répétait les noms. */
.pf-cab .cab-v{display:grid;grid-template-columns:repeat(auto-fill,5.6rem);gap:.6rem;margin:.5rem 0}
.pf-cab .cab-v figure{margin:0;display:flex;flex-direction:column;align-items:stretch;overflow:hidden;border:1px solid var(--v10);border-radius:10px;background:var(--v04)}
.pf-cab .cab-v img{width:100%;height:7.4rem;object-fit:cover;object-position:50% 22%;display:block;background:#ece6df}
/* (2026-12-28, sa demande) un clic sur la vignette la montre en grand, dans une boîte par-dessus la fiche. */
#p-cab-carte img{cursor:zoom-in}
#p-cab-carte img:focus-visible{outline:2px solid var(--or);outline-offset:-2px}
.voile .boite.cz-b{width:auto;max-width:92vw;padding:.8rem}
.cz-b img{display:block;margin:0 auto;max-width:100%;max-height:calc(100vh - 9rem);object-fit:contain;border-radius:8px;cursor:zoom-out}
.cz-b .cz-p{display:flex;align-items:center;gap:.5rem;margin-top:.7rem}
.cz-b .cz-p b{margin-right:auto;font-size:.9rem;color:var(--tx)}
.pf-cab .cab-v figure.rate{border-color:var(--tx-err)}
.pf-cab .cab-v figure.rate img{opacity:.75}
.pf-cab .cab-v figcaption{display:flex;flex-direction:column;align-items:center;gap:.25rem;padding:.35rem .3rem .4rem;font-size:.74rem;color:var(--tx)}
.pf-cab .cab-v figcaption b{font-weight:600;white-space:nowrap}
.pf-cab .cab-v figcaption i{font-style:normal;color:var(--tx-ok)}
.pf-cab .cab-v figure.rate figcaption i{color:var(--tx-err)}
.pf-cab .cab-v button{font-size:.68rem;padding:.15rem .3rem;max-width:100%;white-space:nowrap}
.pf-cab .cab-v button[data-szi]::before{margin-right:.3em}
.pf-id{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.95rem 1.1rem}
.pf-id .l2{grid-column:span 2}
.pf-id .l4{grid-column:1 / -1}
.pf-id #p-desc{min-height:4.6rem}
/* (2026-12-28, sa demande : << pas de barre de defilement, ajuste la zone >>) la zone prend la hauteur du texte. */
#p-desc,#pf-rev-desc,#p-ent-autre{field-sizing:content;height:auto!important;max-height:none!important;overflow:hidden!important;resize:none}
/* le bas des lettres (g, p, e accentue) etait coupe dans les listes */
.etape .ch>label:first-child + select{line-height:1.45!important;padding-bottom:.1rem!important}
.pf-cl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.95rem 1.1rem}
.cote.pf-bas{align-items:stretch}
.cote.pf-bas .prixgrille{gap:.95rem 1.1rem}
/* La carte « Médias » (2026-10-07) : le mannequin sur une rangée de trois, puis
   la vidéo et la vue 360 chacune sur sa ligne, avec leur bouton de retrait. */
.pf-med{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem .75rem}
.pf-med-l{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin-top:.65rem}
.pf-med-l video{height:96px;max-width:170px;border-radius:8px;background:#000}
html.jour .pf-med-l video{background:#1d2433}
/* ⚠ LA CARTE NE SE TASSE PAS (2026-10-18) : « plein » la laisse rétrécir dans l'étape, et 36 vues 360° plus la ligne
   de génération débordaient de son cadre. Elle prend la hauteur de son contenu ; c'est l'étape qui défile. */
#p-med-carte{flex:0 0 auto}
/* LA BARRE D'ÉTAPES DE L'APERÇU 3D (2026-10-18, sa demande : « chaque étape cochée, l'étape en cours et sa durée »). */
#p-3dg-etapes{list-style:none;margin:.55rem 0 0;padding:0;display:flex;flex-wrap:wrap;gap:.3rem .45rem}
#p-3dg-etapes li{display:flex;align-items:center;gap:.35rem;font-size:.75rem;color:var(--tx2);
  padding:.2rem .55rem;border-radius:99px;border:1px solid var(--v12);background:var(--v05)}
#p-3dg-etapes li .m{font-weight:700;min-width:1em;text-align:center}
#p-3dg-etapes li .d{color:var(--tx3);font-variant-numeric:tabular-nums}
#p-3dg-etapes li.cours{border-color:var(--or);color:var(--tx)}
#p-3dg-etapes li.fait{color:var(--tx)}
#p-3dg-etapes li.fait .m{color:var(--tx-ok)}
#p-3dg-etapes li.err{border-color:var(--tx-err);color:var(--tx-err)}
#p-3dg-etapes li.attente{border-color:var(--tx-att);color:var(--tx-att)}
/* LE VERROU DES PHOTOS PENDANT UNE GÉNÉRATION (2026-10-18) : ni ajout, ni retrait, ni déplacement de photo jusqu'à
   la fin ; le reste de la fiche reste modifiable. Le serveur refuse de toute façon (gen_photos_garde) : l'écran le
   montre AVANT, pour qu'on ne fasse pas un geste qui serait refusé à l'enregistrement. */
.p-verrou-photos{display:none;margin:0 0 .6rem;padding:.45rem .7rem;border-radius:9px;font-size:.8rem;
  border:1px solid rgba(var(--or-rgb),.55);background:rgba(var(--or-rgb),.10);color:var(--tx)}
html.photos-verrou .p-verrou-photos{display:block}
.b3d-l{display:flex;align-items:center;gap:.6rem;white-space:nowrap}
.b3d-t{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.b3d-l button{flex:0 0 auto;min-height:0;padding:.25rem .7rem;font-size:.78rem}
.b3d-j{height:5px;margin-top:.4rem;border-radius:99px;background:var(--v12);overflow:hidden}
.b3d-j i{display:block;height:100%;width:0;border-radius:99px;background:var(--or);transition:width .6s linear}
#p-3dg-etat{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.photos-verrou .ligne-photos,html.photos-verrou #p-parcoul,html.photos-verrou #p-cv-gen,
html.photos-verrou #p-360-choisir,html.photos-verrou #p-360-retirer,html.photos-verrou #p-360-bande{pointer-events:none;opacity:.55}
#p-360-bande{display:flex;gap:4px;flex-wrap:wrap;margin-top:.4rem}
#p-360-bande img{width:40px;height:52px;object-fit:cover;border-radius:5px;border:1px solid var(--v22)}
.cote.pf-bas{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)}
/* Composition et entretien (2026-10-11) : les consignes en cases, par groupe, le pictogramme
   de la boutique a cote (il vient du site par le pont, avec la liste). */
.ent-modeles{display:flex;gap:.5rem;flex-wrap:wrap;align-items:center;margin:.7rem 0 .7rem}
.ent-modeles .aide{margin-right:.15rem;font-weight:600}
.ent-seg{display:inline-flex;border:1px solid var(--v12);border-radius:10px;overflow:hidden}
.ent-seg button{border:0;border-radius:0;background:transparent;padding:.42rem .8rem;font-size:.8rem}
.ent-seg button+button{border-left:1px solid var(--v12)}
.ent-seg button:hover{background:var(--v05)}
.ent-seg button.on{background:rgba(var(--or-rgb),.18);color:var(--tx);font-weight:700}
.ent-vider{font-size:.78rem}
/* En colonnes (et non en grille) : les groupes se tassent l un sous l autre — « Lavage » et ses neuf
   consignes ne laissent plus un trou sous « Javellisant », et l etape tient dans l ecran. */
/* trois colonnes aussi dans la fenêtre à sa taille d ouverture (980 px) : à deux, les dernières consignes sortaient par le bas */
#p-ent{columns:3 200px;column-gap:.6rem}
.ent-groupe{border:1px solid var(--v10);border-radius:11px;padding:.5rem .55rem .45rem;background:var(--v03);break-inside:avoid;margin:0 0 .5rem;display:inline-block;width:100%;box-sizing:border-box}
.ent-groupe h3{display:flex;justify-content:space-between;align-items:center;font-size:.72rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2);margin:0 0 .35rem;padding:0 .2rem;font-weight:700}
.ent-groupe h3 .n{font-size:.7rem;letter-spacing:0;text-transform:none;font-weight:700;color:var(--tx);background:rgba(var(--or-rgb),.2);border-radius:999px;padding:.05rem .45rem}
.ent-grille{display:flex;flex-direction:column;gap:2px}
.ent-grille label{display:flex;align-items:center;gap:.5rem;font-size:.8rem;line-height:1.2;cursor:pointer;padding:.1rem .35rem;border-radius:7px;border:1px solid transparent;min-width:0}
.ent-grille label span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ent-grille label:hover{background:var(--v05)}
.ent-grille label.on{background:rgba(var(--or-rgb),.13);border-color:rgba(var(--or-rgb),.45)}
.ent-grille svg{width:20px;height:20px;flex:0 0 auto;color:var(--tx2)}
.ent-grille label.on svg{color:var(--tx)}
.ent-grille input{margin:0;flex:0 0 auto;accent-color:var(--or)}
#p-ent-carte .ent-haut{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:0 .9rem}
#p-ent-carte .ent-haut .ch{margin:0}
#p-ent-autre{min-height:0;height:2.45rem;resize:vertical}
#p-ent-autre.bijou{height:4.6rem}
/* L ajustement du modele, sous les tailles (2026-10-07). */
.pf-aj{margin-top:.7rem;max-width:30rem}
.pf-aj .aide .mini{margin-left:.4rem}
/* Les tailles : de vraies touches, pas des pastilles de 1,75 rem. */
#p-tailles .jeton{height:2.4rem;min-width:3.1rem;justify-content:center;font-weight:700;border-radius:10px;font-size:.88rem}
/* (2026-12-27) hors de la section choisie : cachée, sauf si la fiche l a déjà */
#p-tailles:not(.tout) .jeton.hors:not(.on){display:none}
#p-tailles .jeton.on{background:var(--or);border-color:var(--or);color:#1a1208}
/* Un emplacement de photo vide DIT qu il attend : un signe plus, pas un mot seul. */
.vue .cadre:not(.pleine)::before{content:'+';display:block;font-size:1.5rem;line-height:1;color:var(--tx3);margin-bottom:.15rem}
.vue .cadre:not(.pleine){flex-direction:column}
.ligne-photos .lgd-principale{text-transform:none;letter-spacing:0;font-size:.72rem}
.jetons{display:flex;flex-wrap:wrap;gap:.35rem;align-content:flex-start;
  flex:1 1 auto;min-height:0;overflow:hidden}
.jeton{display:inline-flex;align-items:center;gap:.32rem;padding:.2rem .55rem;
  border:1px solid var(--v16);border-radius:99px;font-size:.82rem;
  cursor:pointer;user-select:none;height:1.75rem}
.jeton.on{background:rgba(var(--or-rgb),.18);border-color:var(--or);color:var(--tx-f0e4d2)}
.jeton .pt{width:10px;height:10px;border-radius:50%;border:1px solid var(--v30);flex:0 0 auto}
.photo{display:flex;gap:.85rem;align-items:flex-start}
/* ── LA LIGNE UNIQUE DES PHOTOS (fusion demandee le 2026-08-08) ──
   Principale et secondaires cote a cote ; la principale se reconnait a son
   contour PLEIN or et a son libelle, les secondaires restent en POINTILLE
   meme remplies. Tout se glisse : une secondaire deposee sur la principale
   prend sa place (l ancienne descend dans la ligne). */
.ligne-photos{display:flex;gap:.7rem;align-items:flex-start;flex-wrap:wrap}
.vue-principale{flex:0 0 auto;width:160px}
/* ⚠ STYLE COMPLET, pas un simple habillage : la vignette vivait dans .photo
   et ses regles (centrage flex, couleurs, curseur) etaient prefixees .photo —
   sortie du conteneur a la fusion, elle avait tout perdu et << aucune photo >>
   collait au coin (2026-08-08). */
.ligne-photos .vign{position:relative;width:160px;height:160px;border-radius:10px;
  display:flex;align-items:center;justify-content:center;color:var(--tx2);
  font-size:.75rem;overflow:hidden;text-align:center;cursor:pointer;
  background:var(--f-0f1826);border:2px solid var(--or)}
.ligne-photos .vign:hover{border-color:var(--or-clair)}
.ligne-photos .vign img{width:100%;height:100%;object-fit:cover}
.lgd-principale{font-size:.6875rem;color:var(--tx-or);text-align:center;margin-top:.22rem;
  font-weight:700;text-transform:uppercase;letter-spacing:.04em}
#p-vues .vue .cadre{width:100%;height:160px}
#p-vues .cadre.pleine{border-style:dashed;border-color:var(--v40)}
.cadre.survol,.vign.survol{outline:3px solid #4ade80;outline-offset:2px}
/* Pendant le glisser (2026-10-18) : la case qu on tire s estompe, la case visee dit ce que le depot va faire. */
#p-vues .cadre{position:relative}
.cadre.tire,.vign.tire{opacity:.38}
.cadre.survol[data-geste]::after,.vign.survol[data-geste]::after{content:attr(data-geste);position:absolute;left:50%;bottom:8px;
  transform:translateX(-50%);padding:.22rem .6rem;border-radius:99px;background:#14532d;color:var(--tx-sur-accent);font-size:.72rem;
  font-weight:700;white-space:nowrap;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.35)}
/* Les gestes au clavier : ‹ ⇤ › au pied de la case, visibles au survol et au foyer. */
.vue .depl{position:absolute;left:0;right:0;bottom:6px;display:flex;justify-content:center;gap:4px;
  opacity:0;transition:opacity .12s}
/* (2026-11-23, sa capture : « les options de déplacement des photos ne sont pas belles ») L'image et ses gestes vivent
   dans .vue-img : la barre ‹ ⇤ › se pose AU BAS DE L'IMAGE, quelle que soit sa hauteur (3:4), jamais sur le libellé. */
.vue-img{position:relative}
#p-vues .vue .depl{left:50%;right:auto;transform:translateX(-50%);gap:0;padding:2px;border-radius:9px;
  background:rgba(10,14,22,.78);box-shadow:0 4px 12px -4px rgba(0,0,0,.5)}
#p-vues .vue .depl button{width:24px;height:22px;border:0;background:transparent;border-radius:7px;font-size:.8rem}
.vue:hover .depl,.vue .depl:focus-within{opacity:1}
.vue .depl button{width:26px;height:24px;padding:0;border-radius:7px;font-size:.85rem;line-height:1;font-weight:700;
  background:rgba(12,18,28,.86);border:1px solid var(--v28);color:var(--tx-blanc)}
.vue .depl button:hover:not(:disabled){background:var(--or);border-color:var(--or);color:#1a1208}
.vue .depl button:focus-visible{outline:2px solid var(--or);outline-offset:1px}
.vue .depl button:disabled{opacity:.35;cursor:default}
/* (2026-11-23) « Fibre » : envoie la photo dans la case Fibre agrandie — en haut à gauche, en face du ×, au survol. */
.vue .afibre{position:absolute;top:6px;left:6px;height:22px;padding:0 .45rem;border-radius:7px;font-size:.68rem;font-weight:700;
  background:rgba(12,18,28,.86);border:1px solid var(--v28);color:var(--tx-blanc);opacity:0;transition:opacity .12s}
.vue:hover .afibre,.vue .afibre:focus-visible{opacity:1}
.vue .afibre:hover{background:var(--or);border-color:var(--or);color:#1a1208}
html.jour .cadre.survol[data-geste]::after,html.jour .vign.survol[data-geste]::after{background:#166534;color:var(--tx-sur-accent)}
html.jour .vue .depl button{background:rgba(255,255,255,.92);color:#1d2433;border-color:rgba(29,36,51,.25)}
.mini-decor{display:block;width:100%;margin-top:.3rem;font-size:.72rem;
  padding:.14rem .3rem;border-radius:7px;border:1px solid var(--v16);
  background:var(--v05);color:var(--tx);cursor:pointer}
.mini-decor:hover:not(:disabled){border-color:var(--or)}
.mini-decor:disabled{opacity:.35;cursor:default}
/* Le gros plan sur la fibre (2026-10-17) */
.gp-deux{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.8rem;margin:.6rem 0}
.gp-photo{position:relative;border-radius:10px;overflow:hidden;background:var(--f-0f1826);cursor:crosshair;align-self:start}
.gp-photo img{display:block;width:100%;height:auto}
.gp-cadre{position:absolute;border:2px solid #F59E0B;box-shadow:0 0 0 9999px rgba(0,0,0,.35);pointer-events:none}
.gp-res{border-radius:10px;overflow:hidden;background:var(--f-0f1826);aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;color:var(--tx2);font-size:.8rem;text-align:center}
.gp-res .vu{width:100%;height:100%;background-repeat:no-repeat}
.gp-res img{display:block;width:100%;height:100%;object-fit:cover}
.gp-lgd{font-size:.74rem;color:var(--tx2);margin-top:.25rem}
.gp-ia{display:flex;align-items:center;gap:.45rem;font-size:.82rem;margin:.2rem 0 .4rem}
.gp-modes{display:flex;flex-direction:column;gap:.15rem;margin:.3rem 0 .4rem}
.gp-modes .gp-ia{margin:0}
.fonds{display:flex;gap:.4rem;flex-wrap:wrap;margin:.5rem 0}
.fonds button{display:inline-flex;align-items:center;gap:.35rem;font-size:.76rem;
  padding:.2rem .5rem;border-radius:99px;border:1px solid var(--v18);
  background:var(--v05);color:var(--tx);cursor:pointer}
.fonds button.on{border-color:var(--or);background:rgba(var(--or-rgb),.18);color:var(--tx-f0e4d2)}
.fonds .past{width:12px;height:12px;border-radius:50%;border:1px solid rgba(0,0,0,.3);flex:0 0 auto}
.modeles{display:flex;gap:.45rem;flex-wrap:wrap;margin:.4rem 0}
.modeles .md{width:64px;cursor:pointer;text-align:center}
.modeles .md .cd{height:84px;border-radius:7px;overflow:hidden;
  border:2px solid var(--v16)}
.modeles .md.on .cd{border-color:var(--or)}
.modeles .md img{width:100%;height:100%;object-fit:cover;display:block}
.modeles .md .nm{font-size:.6875rem;color:var(--tx2);white-space:nowrap;
  overflow:hidden;text-overflow:ellipsis;margin-top:.1rem}
[draggable=true]{cursor:grab}
.photo .vign{position:relative;flex:0 0 auto;width:172px;height:172px;border-radius:10px;
  border:1px dashed var(--v18);display:flex;align-items:center;
  justify-content:center;color:var(--tx2);font-size:.75rem;overflow:hidden;text-align:center;
  cursor:pointer;background:var(--f-0f1826)}
.photo .vign:hover{border-color:var(--or)}
.photo .vign.pleine{border-style:solid;border-color:var(--v22)}
.photo .vign img{width:100%;height:100%;object-fit:cover}
.photo .cmd{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:.45rem}
#p-coul-sug{position:absolute;top:100%;left:0;right:11rem;z-index:40;margin-top:2px;
  background:var(--f-carte);border:1px solid var(--v14);border-radius:9px;
  box-shadow:0 10px 28px rgba(0,0,0,.45);max-height:230px;overflow-y:auto;display:none}
#p-coul-sug.on{display:block}
#p-coul-sug .s{display:flex;align-items:center;gap:.5rem;padding:.3rem .55rem;cursor:pointer;font-size:.85rem}
#p-coul-sug .s:hover,#p-coul-sug .s.vis{background:rgba(var(--or-rgb),.16)}
#p-coul-sug .s .pt{width:16px;height:16px;border-radius:50%;flex:0 0 auto;
  border:1px solid var(--v25)}
#p-coul-sug .s .deja{margin-left:auto;font-size:.72rem;color:var(--tx2);flex:0 0 auto}
.jeton .x{margin-left:.15rem;opacity:.55}
.jeton:hover .x{opacity:1}
.vues{display:flex;flex-wrap:wrap;gap:.5rem;align-content:flex-start;overflow:hidden}
.vue{position:relative;width:88px;flex:0 0 auto}
.vue .cadre{width:88px;height:88px;border-radius:9px;border:1px dashed var(--v18);
  display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;
  background:var(--f-0f1826);color:var(--tx2);font-size:.6875rem;text-align:center;padding:.2rem}
.vue .cadre:hover{border-color:var(--or)}
.vue .cadre.pleine{border-style:solid;border-color:var(--v22)}
/* Photo de couleur OBLIGATOIRE encore vide (2026-10-09) : le contour or la signale. */
.vue .cadre.requise{border-color:var(--or);color:var(--tx2)}
.vue img{width:100%;height:100%;object-fit:cover}
/* Mesures du vêtement (7.13.0, refaites le 2026-10-20) : les cartes ne se compriment plus
   (c est ce qui faisait déborder le tableau de sa carte), cases étroites avec leur unité. */
#p-mesv-carte,#p-ent-carte{flex:0 0 auto}
.mesv-barre{display:flex;flex-wrap:wrap;align-items:flex-end;gap:.6rem 1rem;margin-bottom:.9rem}
.mesv-barre .mv-ch{display:flex;flex-direction:column;gap:.25rem}
.mesv-barre label{font-size:.74rem;color:var(--tx2);font-weight:600;margin:0}
#p-mesv-type{width:16.5rem;min-width:0}
.mesv-barre .esp{flex:1 1 auto}
.mesv-cadre{border:1px solid var(--v10);border-radius:11px;overflow-x:auto;overflow-y:hidden}
table.mesv{width:100%;border-collapse:collapse;font-size:.84rem;font-variant-numeric:tabular-nums;table-layout:fixed}
table.mesv col.c-t{width:5.5rem}
table.mesv thead th{text-align:left;vertical-align:bottom;padding:.6rem .8rem .5rem;border-bottom:1px solid var(--v10);background:var(--v05)}
html table.mesv thead th:first-child{background-image:none}
table.mesv thead th b{display:block;font-size:.72rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tx);font-weight:700}
table.mesv thead th small{display:block;font-size:.7rem;color:var(--tx2);font-weight:400;margin-top:.12rem;line-height:1.25;letter-spacing:0;text-transform:none;white-space:normal}
table.mesv tbody th{padding:.32rem .8rem;text-align:left;background:transparent}
table.mesv tbody th span{display:inline-flex;align-items:center;justify-content:center;min-width:2.4rem;height:1.8rem;padding:0 .5rem;border-radius:8px;border:1px solid var(--v12);font-weight:700;font-size:.8rem}
table.mesv td{padding:.32rem .8rem}
table.mesv tbody tr+tr th,table.mesv tbody tr+tr td{border-top:1px solid var(--v05)}
.mv-cm{display:inline-flex;align-items:center;border:1px solid var(--v12);border-radius:8px;overflow:hidden;max-width:100%}
.mv-cm:focus-within{border-color:var(--or)}
table.mesv .mv-cm input{width:4.2rem;height:auto;min-height:0;border:0;border-radius:0;background:transparent;text-align:right;padding:.34rem .3rem;box-shadow:none}
.mv-cm i{font-style:normal;font-size:.72rem;color:var(--tx3,var(--tx2));padding:0 .55rem 0 .15rem}
.voile .boite.rfx-b{max-width:56rem}.rfx-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.8rem}
.rfx-c{display:flex;flex-direction:column;gap:.4rem;min-width:0;font-size:.82rem;color:var(--tx)}.rfx-c>b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rfx-im{position:relative;aspect-ratio:3/4;max-height:44vh;border:1px solid var(--v10);border-radius:10px;overflow:hidden;background:#fff}.rfx-im img{width:100%;height:100%;object-fit:contain}
.rfx-pc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.35rem;background:rgba(10,14,20,.62);color:#fff;font-weight:700;font-size:1.6rem;font-variant-numeric:tabular-nums}
.rfx-pc small{font-size:.78rem;font-weight:600}.rfx-pc i{display:block;width:70%;height:5px;border-radius:3px;background:#6d7178;overflow:hidden}.rfx-pc i b{display:block;height:100%;background:var(--or);transition:width .8s}
.rfx-ch{display:grid;grid-template-columns:1fr 1fr;gap:.3rem}.rfx-ch button{padding:.3rem .2rem;font-size:.76rem}.rfx-ch button.on{border-color:var(--or);background:rgba(var(--or-rgb),.14);font-weight:700}
.rfx-e{height:2.7em;line-height:1.35;overflow:hidden;font-size:.78rem;color:var(--tx2)}.rfx-e.ok{color:var(--tx-ok)}.rfx-e.att{color:var(--tx-or)}.rfx-e.non{color:var(--tx-err2)}
.rfx-c label{display:flex;align-items:center;gap:.4rem}.rfx-n{margin-top:.6rem;min-height:1.4em;font-size:.8rem;color:var(--tx2)}
.plie-b{max-width:44rem!important}.plie-l{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:1.1rem;margin-top:.7rem}
.plie-im{aspect-ratio:3/4;max-height:62vh;border-radius:12px;background:var(--v05);display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:.8rem;color:var(--tx2)}
.ens-l{display:flex;flex-direction:column;gap:.5rem;margin:.8rem 0}.ens-r{display:flex;align-items:center;gap:.7rem;padding:.45rem .6rem;border-radius:10px;background:var(--v05);font-size:.84rem;color:var(--tx)}.ens-r .v{width:44px;height:58px;flex:0 0 44px;border-radius:6px;overflow:hidden;background:#fff;display:flex;align-items:center;justify-content:center}.ens-r .v img{width:100%;height:100%;object-fit:contain}.ens-r b{flex:1 1 auto;min-width:0}.ens-r label{display:flex;gap:.4rem;align-items:center;white-space:nowrap}.ens-r select{max-width:15rem}
.plie-im img{width:100%;height:100%;object-fit:contain}
.plie-r{display:flex;flex-direction:column;gap:.55rem;font-size:.84rem;color:var(--tx)}.plie-r select{width:100%}.plie-o{display:flex;align-items:center;gap:.45rem}
.stm-voile{z-index:60}
.stm-boite{max-width:58rem!important;width:min(58rem,calc(100vw - 2rem))}
.stm-tete{display:flex;align-items:center;justify-content:space-between;gap:.6rem}
.stm-boite .stm-tete h3{margin:0 7rem .2rem 0;color:var(--tx)}
.stm-x{border:0;background:transparent;font-size:1rem;padding:.2rem .5rem;color:var(--tx2)}
.stm-titre{margin:.75rem 0 .35rem;font-size:.74rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2);font-weight:700}
.stm-photos{display:flex;gap:.8rem}
.stm-photo{width:12rem;border:1px dashed var(--v22);border-radius:12px;padding:.5rem;display:flex;flex-direction:column;gap:.4rem}
.stm-photo.on{border-style:solid;border-color:var(--or)}
.stm-vign{aspect-ratio:3/4;border-radius:9px;background:var(--v05);display:flex;align-items:center;justify-content:center;overflow:hidden;color:var(--tx2);font-size:.8rem;text-align:center;padding:.3rem}
.stm-vign img{width:100%;height:100%;object-fit:contain}
.stm-photo label{display:flex;align-items:center;gap:.35rem;cursor:pointer}
.stm-etat{font-size:.78rem;color:var(--tx2)}
.stm-voies{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.6rem}
.stm-voie{display:flex;flex-direction:column;align-items:flex-start;gap:.2rem;text-align:left;padding:.6rem .75rem;border-radius:11px;white-space:normal}
.stm-voie span{font-size:.76rem;color:var(--tx2);font-weight:400}
.stm-voie.on{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
.stm-regl{display:flex;flex-wrap:wrap;gap:1rem;margin-top:.7rem;font-size:.84rem}
.stm-desc{display:flex;flex-direction:column;gap:.3rem;margin-top:.7rem;font-size:.82rem}
.stm-desc textarea{min-height:0;resize:vertical}
.stm-sourire{display:flex;align-items:center;gap:.4rem;color:var(--tx)}
.stm-defr{margin-top:.7rem;font-size:.85rem}.stm-defr .aide{margin:0}
.stm-regl label{display:flex;align-items:center;gap:.45rem}
/* Une section MODIFIÉE depuis l ouverture : un point dans son onglet, jusqu à l enregistrement. */
#pas button.modif .n{box-shadow:0 0 0 2px var(--or)}
/* barre serrée : l'anneau du numéro suffit, le point prend la place d'une étape */
#pas.serre button.modif::after{display:none!important}
#pas button.modif::after{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--or);margin-left:.4rem;vertical-align:middle}
.mesv-pages{display:flex;align-items:center;justify-content:flex-end;gap:.5rem;margin-top:.5rem;font-size:.8rem;color:var(--tx2)}
/* La grille des photos par couleur (étape à part) : autant de colonnes que la largeur en
   permet, cases au format portrait — dix couleurs ne déforment rien, elles passent à la ligne. */
#p-parcoul{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:.75rem;overflow:visible}
#p-parcoul .vue{width:auto}
#p-parcoul .vue .cadre{width:100%;height:auto;aspect-ratio:3/4;font-size:.78rem}
#p-parcoul .lgd{text-align:center;font-weight:600;margin-top:.3rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vue .lgd{font-size:.6875rem;color:var(--tx2);text-align:center;margin-top:.18rem;
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vue .x,.vign .x{position:absolute;top:3px;right:3px;width:20px;height:20px;padding:0;
  border-radius:50%;font-size:.78rem;line-height:1;font-weight:700;
  background:rgba(200,40,40,.94);border:1px solid var(--v28);color:var(--tx-sur-accent)}
.vue .x:hover,.vign .x:hover{background:#e04141;border-color:var(--v50)}
/* (2026-10-25, audit) Le × reste BLANC sur le rouge en jour (--tx-blanc y vaut #1d2433),
   et le survol reste rouge : html.jour button:hover:not(:disabled) le rendait beige. */
html.jour .vue .x:hover:not(:disabled),html.jour .vign .x:hover:not(:disabled){background:#e04141;color:var(--tx-sur-accent)}
/* La pastille « Dos » (mode photos simples, 2026-10-18) : désigne la photo du dos de l’aperçu 3D. */
.vue .dos{position:absolute;top:3px;left:3px;height:20px;padding:0 .5rem;border-radius:99px;
  font-size:.6875rem;font-weight:700;line-height:1;background:var(--f-carte);border:1px solid var(--v28);color:var(--tx2)}
.vue .dos.on{background:var(--or);border-color:var(--or);color:#1a1208}
#p-3d-vues{font-size:.75rem;color:var(--tx2)}
/* ⚠ CINQ CADRES, UNE SEULE LIGNE, A TOUTE LARGEUR DE FENETRE. Une largeur fixe
   ne peut pas tenir les deux promesses a la fois : assez grande sur une fenetre
   large, elle passe a deux lignes des qu on la reduit — or le nombre de photos
   ne depend pas de la taille de la fenetre. Les cadres se PARTAGENT donc la
   largeur disponible ; « aspect-ratio » tient le carre, donc ils grandissent et
   se resserrent sans jamais se deformer, et « nowrap » interdit le retour a la
   ligne au lieu de compter sur la chance. */
/* (2026-10-26) Le dos à part, puis une GRILLE qui passe à la ligne : plus rien ne sort de la carte. */
#p-vues{display:block!important;overflow:visible}
#p-vues .pv-grille{display:grid;grid-template-columns:repeat(auto-fill,var(--pv-w,7.5rem));gap:.6rem}
#p-vues .vue-dos .lgd{color:var(--tx-or);font-weight:650}
#p-vues .vue{flex:none;width:auto;max-width:none;min-width:0}
#p-vues .vue .cadre{width:100%;height:auto;aspect-ratio:3/4;font-size:.72rem}
.pv-t{font-size:.76rem;font-weight:650;color:var(--tx2);margin:0 0 .4rem}
.pv-opt{font-weight:400;color:var(--tx3);margin-left:.3rem}
.pv-fibre{margin-top:1rem;padding-top:.9rem;border-top:1px solid var(--v08)}
.pv-fibre-l{display:flex;gap:1rem;align-items:center;flex-wrap:nowrap}
/* (2026-11-19, « repasse toutes les fenêtres ») Le bouton et son explication passaient SOUS la case, puis sous la carte : ils
   restent À CÔTÉ d'elle, en colonne, et l'explication se coupe en lignes au lieu de pousser. */
.pv-fibre-l > :not(.cadre-fibre){min-width:0;flex:1 1 auto}
.pv-fibre-g{flex-direction:column;align-items:flex-start!important}
.cadre-fibre{width:var(--pv-w,7.5rem);aspect-ratio:1/1;border-radius:12px;border:1.5px dashed var(--v16);display:flex;align-items:center;
  justify-content:center;overflow:hidden;font-size:.72rem;color:var(--tx3);flex:0 0 auto}
.cadre-fibre.pleine{border-style:solid;border-color:var(--v16)}
.cadre-fibre img{width:100%;height:100%;object-fit:cover}
.pv-fibre-g{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap}
.pv-etat{font-size:.78rem;color:var(--tx2)}
/* Les paliers de resserrement (voir _ajusterPhotos). */
.pf-serre .pf-3d{padding:.4rem .7rem}
.pf-serre .ligne-photos{row-gap:.45rem}
.pf-serre .pf-3d .aide{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1 1 0}
.pf-serre .pf-3d .pf-med-l{flex-wrap:nowrap}
.pf-serre .pf-3d button{padding-top:.3rem;padding-bottom:.3rem}
.pf-serre .pv-fibre{margin-top:.5rem;padding-top:.5rem}
.pf-serre .pv-t{margin-bottom:.25rem}
.pf-serre .pv-fibre-g .pv-etat{display:none}
.pv-ens-on{display:flex;gap:.45rem;align-items:center;font-size:.8rem;cursor:pointer}
.pv-ens-l{display:flex;flex-direction:column;gap:.45rem;margin-top:.5rem}
.pv-ens-p{display:flex;gap:.45rem;align-items:center}
.pv-ens-c{display:flex;gap:.4rem;flex:1 1 auto;min-width:0;align-items:center}
.pv-ens-c input{flex:1.5 1 0;min-width:0;height:34px!important;min-height:0!important;padding:0 .6rem!important;font-size:.8rem}
.pv-ens-c select{flex:1 1 0;min-width:0;height:34px!important;min-height:0!important;padding:0 .5rem!important;font-size:.8rem}
.pv-ens-p > button[data-ens-x]{width:30px;height:30px;padding:0;flex:0 0 30px}
.pv-ens-l{gap:.35rem!important}
.cadre-ens{position:relative;width:38px;height:38px;flex:0 0 38px;border-radius:9px;border:1.5px dashed var(--v16);display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:.62rem;color:var(--tx2);background:transparent;padding:0;cursor:pointer}
.cadre-ens.pleine{border-style:solid}
.cadre-ens img{width:100%;height:100%;object-fit:cover}
.pv-ens .pv-etat{font-size:.72rem}
.pf-serre2 .pf-3d .aide,.pf-serre2 .pf-cab .aide{display:none}
.pf-serre2 .pf-cab{padding:.35rem .7rem}
.pv-demarquer{display:block;width:100%;margin-top:.25rem;height:1.75rem;font-size:.74rem!important;padding:0 .4rem}
/* Une fenêtre basse : des cases un peu plus petites, pour que la fibre reste au-dessus du pied. */
.lgstk{display:flex;align-items:center;gap:.5rem;padding:.2rem .3rem;border-radius:6px}
/* (2026-10-25, audit) La liste du stock est paginée par Pagi : elle vit dans un CADRE pour ne pas
   être enfant direct de .carte.plein, sans quoi le socle (_SZ_PG_AUTO) la paginait une SECONDE fois
   — deux barres de pages, et des lignes masquées que ni l une ni l autre ne montrait. */
#p-zone>.stk-cadre{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.lgstk .c1{flex:0 0 4.5rem}
/* ⚠ LA COULEUR NE PREND PLUS TOUTE LA LARGEUR RESTANTE, l ENTREPOT l absorbe.
   Un nom de couleur tient en un mot ; un entrepot porte son CODE et sa
   reference — c est lui qui manquait de place, et sa liste etait coupee. */
/* ⚠ LES DEUX COLONNES SE PARTAGENT LE RESTE, a parts egales. Donner toute la
   largeur restante a l entrepot le rendait demesurement large sur une grande
   fenetre — un menu de quarante caracteres pour choisir un code de trois. Et la
   lui refuser entierement coupait sa liste. Les deux grandissent donc ensemble,
   et l entrepot est PLAFONNE : au-dela, le surplus retourne a la couleur. */
.lgstk .c2{flex:1 1 9rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lgstk .c3{flex:0 0 7.4rem;display:flex;align-items:center;gap:.35rem}
.lgstk .c3 .q{width:4.9rem;flex:0 0 auto}
.lgstk .c4{flex:1 1 12rem;max-width:22rem;min-width:0}
/* Sous le seuil : un AVERTISSEMENT, pas un refus. On peut tres bien enregistrer
   une variante juste sous son seuil — mais on doit le savoir, et savoir combien
   il en manque, sans avoir a faire la soustraction soi-meme. */
.lgstk .al{flex:0 0 auto;font-size:.86rem;line-height:1;cursor:help;color:var(--tx-att)}
.lgstk .al.pf-promis{color:var(--tx3);font-size:1rem}
.lgstk.entete{font-size:.6875rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2);
  border-bottom:1px solid var(--v12);padding-bottom:.3rem;margin-bottom:.25rem;flex:0 0 auto}
.lgstk:not(.entete):hover{background:var(--v04)}
/* ⚠ UNE LIGNE QUI PORTE DU STOCK SE VOIT, comme dans le tableau d inventaire du
   site : on balaie la liste et l on sait ou il y a de la marchandise sans lire
   les chiffres un par un. Le site teinte a 6 % sur un fond CLAIR ; sur ce fond
   sombre la meme valeur est invisible — c est la teinte qui s adapte au fond,
   pas l intention qui change. */
.lgstk.enstock{background:rgba(34,197,94,.10)}
.lgstk.enstock:hover{background:rgba(34,197,94,.15)}
.lgstk.enstock .c1,.lgstk.enstock .c2{color:#86efac;font-weight:600}
/* ⚠ EN JOUR, le vert pale sur la teinte verte etait illisible (vu a la capture). */
html.jour .lgstk.enstock .c1,html.jour .lgstk.enstock .c2{color:#166534}
/* ⚠ EMPLACEMENT OBLIGATOIRE DES QUE LA QUANTITE DEPASSE ZERO — et depuis le
   2026-08-08, une CREATION exige au moins une variante avec une quantite
   (une fiche entiere a zero se creait sans un mot). Sans ce rappel on
   enregistre de la marchandise que l inventaire ne sait pas ou aller
   chercher. */
.lgstk select.manque{border-color:#f87171}
.theque{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:.5rem;
  align-content:start;overflow:hidden}
.theque .ph{height:8.4rem;cursor:pointer;border-radius:8px;overflow:hidden;border:1px solid var(--v12);
  background:var(--f-0f1826)}
.theque .ph:hover{border-color:var(--or)}
.theque .ph img{width:100%;height:calc(100% - 2.8rem);object-fit:cover;display:block}
.theque .ph .lg{font-size:.6875rem;color:var(--tx2);padding:.16rem .25rem;white-space:nowrap;
  overflow:hidden;text-overflow:ellipsis}
/* Le code de l article qui se sert deja de la photo — en couleur d accent, pour
   qu il se distingue du code de la photo elle-meme juste au-dessus. */
.theque .ph .lg.sku{color:var(--tx-or);font-weight:700;padding-top:0;
  font-family:ui-monospace,Consolas,monospace}
.theque .ph .lg.libre{color:var(--tx-ok);padding-top:0}
.avis{display:none;font-size:.74rem;line-height:1.4;color:var(--tx-att);margin-top:.3rem}
.avis.on{display:block}
.voile{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;
  background:rgba(8,12,18,.6);padding:1.2rem}
.voile .boite{width:100%;max-width:460px;background:var(--f-carte);border:1px solid var(--v10);
  border-radius:12px;padding:1rem 1.1rem;box-shadow:0 24px 64px rgba(0,0,0,.5)}
.voile h3{margin:0 0 .5rem;font-size:1rem;font-weight:700;line-height:1.3;color:var(--tx)}
/* (2026-10-25, audit) Le rouge d erreur seulement pour l alerte (prix sous le coût) :
   « Détourer », « Gros plan », le Studio sont des boîtes neutres. */
.voile .boite.alerte h3{color:var(--tx-err2)}
.voile p{margin:0 0 .7rem;font-size:.86rem;line-height:1.5;color:var(--tx-bleute)}
.voile .pied2{display:flex;justify-content:flex-end;gap:.45rem;margin-top:.8rem}
.cote{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.7rem;align-items:start}
.cote .grille{grid-template-columns:repeat(2,minmax(0,1fr))}
.pf-duo{margin-top:0;align-items:stretch}
.pf-duo>.carte{margin:0}
.prixgrille{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.65rem .9rem;align-items:start}
/* (2026-12-27, ses captures : champs déformés, « Seconde main » coupée) La fenêtre s'ouvre à 980 px : à ce seuil tout s'empilait et la
   dernière carte sortait par le bas (le corps ne défile pas). Deux colonnes jusqu'à 720 px. Tous les champs d'une ligne ont la même
   hauteur (une date était plus haute), un champ seul prend la ligne, et une case ne touche plus le champ qui la suit. */
@media (max-width:720px){.cote{grid-template-columns:minmax(0,1fr)}}
.etape .ch>label:first-child + input:not([type=checkbox]):not([type=radio]),.etape .ch>label:first-child + select{height:3.35rem;box-sizing:border-box}
.etape .ch>label:first-child + input[type=date]::-webkit-datetime-edit{padding:0;line-height:1.2}
.etape .ch>label:first-child + input[type=date]::-webkit-calendar-picker-indicator{margin:0;padding:0}
.bascules + .grille{margin-top:.7rem}
.grille + .bascules{margin-top:.75rem}
.pf-marche .grille>.ch:only-child{grid-column:1 / -1}
@media (max-height:700px){.pf-marche.on{overflow-y:auto}.pf-marche>*{flex:0 0 auto}}
/* ALIGNEMENT (2026-10-04, sa capture) : le libelle etait un flex — l etoile partait au bout de la colonne et un libelle sur deux lignes descendait son champ. Libelle en texte, et les trois champs partagent leurs RANGEES (subgrid) : les cases restent sur une meme ligne. */
.prixgrille{grid-template-rows:auto auto}
.prixgrille .ch{display:grid;grid-row:span 2;grid-template-rows:subgrid;row-gap:.3rem}
.prixgrille .ch label{display:block;align-self:end;margin-bottom:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.prixgrille .ch label .pastille{margin-left:.4rem;vertical-align:middle}
.pastille{margin-left:auto;padding:.06rem .4rem;border-radius:99px;background:var(--or);
  color:#17202c;font-size:.7rem;font-weight:700;display:none}
.pastille.on{display:inline-block}
/* ⚠ UNE SEULE LIGNE (2026-09-25, sa regle : << ca ne doit pas etre sur deux lignes, ramene tout sur une ligne ou propose-moi quelque chose sans perdre le contenu >>). Mesure a 1280 px en ANGLAIS, ou les libelles sont les plus longs. */
.rabais{display:flex;gap:.2rem;flex-wrap:nowrap;margin-top:.35rem}
.rabais button{padding:.14rem .3rem;font-size:.7rem;border-radius:6px;white-space:nowrap}
.rabais button.on{background:var(--or);border-color:var(--or);color:#17202c;font-weight:600}
@media (max-width:700px){.prixgrille{grid-template-columns:minmax(0,1fr)}}
.paire{display:flex;gap:.4rem;align-items:center}
.paire input{flex:1 1 auto}
.paire select{flex:0 0 5rem}
.stk{width:100%;border-collapse:collapse}
.stk th{font-size:.69rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2);
  text-align:left;padding:.22rem .35rem;border-bottom:1px solid var(--v10)}
.stk td{padding:.14rem .35rem;border-bottom:1px solid var(--v05)}
.stk input,.stk select{padding:.18rem .35rem;font-size:.83rem}
.stk .q{width:5rem}
.bascules{display:flex;flex-direction:column;gap:.45rem}
/* ⚠ LES OUTILS SE POSENT APRES LE TITRE, JAMAIS AU COIN DROIT — celui-la est
   reserve au verrou (.sous, qui garde son margin-left:auto). */
.tete .outils{display:flex;align-items:center;gap:.3rem;flex:0 0 auto}
.tete .outils button{padding:.14rem .45rem;font-size:.78rem;line-height:1.35}
.tete .outils .n{font-variant-numeric:tabular-nums;font-weight:700}
/* Journal des modifications — une boite qui SE LIT, donc elle peut defiler : la
   regle « aucun defilement » vise les etapes du formulaire, pas la consultation
   d une liste dont on ne connait pas la longueur (meme choix que .theque). */
.jrn{max-height:52vh;overflow-y:auto;padding-right:.2rem;text-align:left}
.jrn .sec{display:flex;align-items:center;gap:.4rem;margin:.5rem 0 .5rem}
.jrn .sec .t{font-size:.6875rem;font-weight:800;letter-spacing:.06em;
  text-transform:uppercase;color:var(--tx-or);flex:0 0 auto}
.jrn .sec .tr{flex:1 1 auto;height:1px;background:var(--v12)}
.jrn .bl{padding:.5rem .6rem;border:1px solid var(--v10);border-radius:8px;
  background:var(--f-0f1826);margin-bottom:.45rem}
.jrn .bl.cliq{cursor:pointer;user-select:none}
.jrn .bl.cliq:hover{border-color:rgba(var(--or-rgb),.45)}
.jrn .et{font-size:.6875rem;font-weight:700;text-transform:uppercase;letter-spacing:.04em;
  color:var(--tx2);margin-bottom:.15rem}
.jrn .dif{display:flex;align-items:center;gap:.4rem;font-size:.82rem;flex-wrap:wrap}
.jrn .dif .av{color:var(--tx2);text-decoration:line-through;opacity:.75;word-break:break-word}
.jrn .dif .fl{color:var(--tx-or);flex:0 0 auto}
.jrn .dif .ap{color:var(--tx);font-weight:600;word-break:break-word}
.jrn .qd{display:flex;justify-content:space-between;align-items:center;gap:.4rem;
  font-size:.6875rem;color:var(--tx2);margin-bottom:.35rem}
.jrn .qui{margin-top:.45rem;padding-top:.4rem;border-top:1px dashed var(--v14);
  font-size:.72rem;color:var(--tx2);line-height:1.5}
.jrn .an{font-size:.72rem;font-weight:800;letter-spacing:.06em;color:var(--tx-or);
  text-transform:uppercase;margin:.2rem 0 .5rem;border-bottom:1px solid var(--v12);
  padding-bottom:.3rem}
.jrn .fin{font-size:.7rem;color:var(--tx2);text-align:center;line-height:1.45;margin-top:.5rem}
.jrn .lien{color:var(--tx-or);text-decoration:none;font-weight:600;cursor:pointer}

/* ══ L'ÉTAPE PHOTOS, PISTE A (2026-11-23) ══════════════════════════════════════════════════════════════════════ */
.ligne-photos{display:grid!important;grid-template-columns:var(--pv-main-w,22rem) minmax(0,1fr)!important;grid-template-rows:none!important;column-gap:1.5rem;align-items:start}
.ligne-photos>.pf-gauche{grid-column:1!important;grid-row:auto!important;display:flex;flex-direction:column;gap:.75rem;min-width:0}
.ligne-photos>.pf-outils{grid-column:2!important;display:flex;flex-direction:column;gap:.65rem;min-width:0}
/* (2026-11-29, sa capture : la carte « Cabine d'essayage » coupée au bas de la fiche, ses vignettes sous la barre des boutons)
   Aperçu 3D et Vidéo, deux cartes courtes, partagent UNE rangée ; la place gagnée revient à la cabine. */
.ligne-photos>.pf-outils{gap:.5rem!important;display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-content:start}
.ligne-photos>.pf-outils>*{grid-column:1 / -1}
.ligne-photos>.pf-outils>#p-3d-carte,.ligne-photos>.pf-outils>#p-vidia-carte{grid-column:auto}
.ligne-photos .pf-cab .cab-v{grid-template-columns:repeat(auto-fill,5.9rem)}
.ligne-photos .pf-cab .cab-v img{height:5.6rem}
.ligne-photos .pf-cab .cab-v{margin:.3rem 0}
.pf-gauche .vue-principale{width:auto!important}
.pf-gauche .vue-principale .vign{width:100%!important;height:var(--pv-main-h,29rem)!important;border-radius:16px}
.pf-gauche .lgd-principale{display:none}
.pf-gestes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem;margin-top:.6rem}
.pf-gestes .mini-decor{margin:0!important;width:auto!important;min-height:2.5rem;border-radius:10px;font-size:.8rem;font-weight:600;display:flex;align-items:center;justify-content:center;gap:.35rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pf-gestes .mini-decor.pf-ia-photo{margin:0!important;background:var(--sz-btn-prim,var(--or));border-color:transparent!important;color:var(--sz-btn-prim-txt,#1a1208)!important;font-weight:800}
/* Le ✨ sur le bouton doré : même exception que .prim .ic du socle (le filtre du jour l'éteignait à 1,26:1). */
.pf-gestes .pf-ia-photo .ic,html.jour .pf-gestes .pf-ia-photo .ic{filter:none;opacity:1}
.pf-gestes .mini-decor.pf-ia-photo:disabled{opacity:1!important;background:var(--f-carte);color:var(--tx2)!important;border-color:var(--v08)!important}
#p-vues .pv-t{font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--tx-or,var(--tx2));margin:0 0 .45rem}
#p-vues .pv-grille{grid-template-columns:repeat(var(--pv-n,6),minmax(0,1fr))!important;gap:8px!important}
#p-vues .vue .cadre{border-radius:10px}
#p-vues .vue .lgd{font-size:.7rem}
.vue-img{position:relative}
.vue .vmenu{position:absolute;right:5px;bottom:5px;width:26px;height:22px;padding:0;border:0;border-radius:7px;background:rgba(10,14,22,.86);color:var(--tx-sur-accent);font-size:.9rem;line-height:1}
/* (2026-12-28, sa demande) toujours visible : au survol seulement, personne ne le trouvait */
.vue .vmenu:hover,.vue .vmenu:focus-visible{background:var(--or);color:#1a1208}
.vue .vmenu-l{position:absolute;z-index:30;top:auto;bottom:calc(100% + 4px);left:0;min-width:13.5rem;padding:5px;border-radius:12px;background:var(--f-carte);border:1px solid var(--v12);
  box-shadow:0 16px 36px -14px rgba(0,0,0,.6);display:flex;flex-direction:column;gap:1px}
.vue .vmenu-l button{border:0;background:transparent;text-align:left;padding:.45rem .6rem;border-radius:8px;font-size:.8rem;font-weight:600;color:var(--tx);white-space:nowrap}
.vue .vmenu-l button:hover:not(:disabled){background:var(--v06)}
.vue .vmenu-l button:disabled{opacity:.4}
.vue .depl,.vue .afibre,.pv-demarquer{display:none!important}
.pf-outils-t{font-size:.95rem;font-weight:800;color:var(--tx)}
.pf-outils .pf-3d,.pf-outils .pv-fibre{margin:0!important;padding:.6rem .9rem!important;border-radius:16px!important;background:var(--f-carte)!important;border:1px solid var(--v08)!important;box-shadow:0 14px 30px -22px rgba(0,0,0,.5)}
.pf-outils .pv-fibre .pv-t{font-size:.85rem;font-weight:700;color:var(--tx)}
.outil-t{display:flex;align-items:center;gap:.65rem;margin-bottom:.35rem}
.outil-t b{font-size:.88rem;font-weight:700}
.outil-ic{flex:none;width:34px;height:34px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;
  background:color-mix(in srgb,var(--oc,var(--vv-1,#5fd4a4)) 20%,var(--f-carte));color:color-mix(in srgb,var(--oc,var(--vv-1,#5fd4a4)) 45%,var(--tx))}
.pf-outils .pf-med-l{margin-top:.45rem}
.pf-outils .pf-med-l button{border-radius:9px}
.pf-gestes .mini-decor.pf-ia-photo{grid-column:1/-1}
.pf-outils .pv-fibre .cadre-fibre{width:58px!important;height:58px;flex:0 0 58px;border-radius:10px;font-size:.68rem}
.pf-outils .pv-fibre .pv-fibre-l{gap:.85rem}
.pf-outils .pv-fibre-g{flex-direction:row!important;align-items:center!important;flex-wrap:wrap}

/* ══ LA PASSE DE PROPRETÉ (2026-11-25, ses captures : « tout est déformé, on perd du texte, des zones déplacent des cadres » ;
   « je ne veux pas d'auto-ajustement à chaque ouverture ») ══════════════════════════════════════════════════════════ */
/* — Photos : des tailles FIXES, calculées par le CSS seul (plus de calcul après l'ouverture, donc plus de saut). La
     principale garde le format 3:4 ; sa colonne prend la plus petite de deux limites : 44 % de la largeur, ou ce que la
     hauteur de la fenêtre permet. */
.ligne-photos{grid-template-columns:min(44%,calc((100vh - 23.5rem) * .56)) minmax(0,1fr)!important}
.pf-gauche .vue-principale .vign{width:100%!important;height:auto!important;aspect-ratio:3 / 4}
/* le prix se lit en entier : le libellé passe à la ligne au lieu d'être coupé (« Générer une vidé… », 2026-12-27) */
.pf-outils .pf-med-l button,.pf-outils .pv-fibre-g button{white-space:normal;max-width:100%;line-height:1.25;font-size:.82rem;padding:.42rem .7rem;height:auto}
/* L'aperçu 3D : une rangée de boutons, l'état en pastille dans le titre, le texte seulement quand il faut agir. */
/* (2026-12-27, sa capture : « c'est pas beau ici ») Aperçu 3D et Vidéo, MÊME dessin : icône, titre, prix à droite ; dessous, un bouton
   pleine largeur. align-content:start — sinon la carte la moins haute écartait ses rangées. */
#p-3d-carte,#p-vidia-carte{display:flex;flex-wrap:wrap;align-items:center;align-content:flex-start;gap:.5rem}
#p-vidia-carte>*{flex:1 1 100%;margin:0!important}
#p-vidia-etat:empty{display:none}
#p-vidia-etat{flex:1 1 100%;font-size:.76rem;margin:0}
.pf-outils .pf-med-l>#p-3d-gen,.pf-outils .pf-med-l>#p-vidia-gen{flex:1 1 100%;min-height:2.3rem;font-weight:600}
#p-3d-l button{flex:1 1 auto}
.pf-outils #p-3d-l button:not(#p-3d-gen){padding-left:.4rem;padding-right:.4rem}   /* « Refaire le rendu » et « Retirer » sur une rangée */
.outil-px{margin-left:auto;font-size:.78rem;font-weight:600;color:var(--tx2);white-space:nowrap}
/* (2026-12-28, << Apercu 3D est sur 2 lignes >>) le nom sur UNE ligne, le prix dessous, a la hauteur de l icone : la carte ne grandit pas. */
:is(#p-3d-carte,#p-vidia-carte)>.outil-t{display:grid;grid-template-columns:34px minmax(max-content,1fr) minmax(0,auto);column-gap:.65rem;row-gap:0;min-width:0;max-width:100%;box-sizing:border-box}
:is(#p-3d-carte,#p-vidia-carte)>.outil-t>.outil-ic{grid-column:1;grid-row:1 / 3}
:is(#p-3d-carte,#p-vidia-carte)>.outil-t>b{grid-column:2;grid-row:1;white-space:nowrap;line-height:1.25}
:is(#p-3d-carte,#p-vidia-carte)>.outil-t:not(:has(>.outil-px:not(:empty)))>b{grid-row:1 / 3}
:is(#p-3d-carte,#p-vidia-carte)>.outil-t>.outil-px{grid-column:2;grid-row:2;margin:0;font-size:.74rem;line-height:1.25}
:is(#p-3d-carte,#p-vidia-carte)>.outil-t>.pf3-puce{grid-column:3;grid-row:1 / 3;min-width:0;max-width:100%;box-sizing:border-box;overflow:hidden;text-overflow:ellipsis}
#p-3d-carte>.outil-t,#p-3d-carte>ol,#p-3d-carte>#p-3d-attente{flex:1 1 100%}
#p-3d-carte>.outil-t{margin-bottom:.1rem}
#p-3dg-l,#p-3d-l{display:contents}
#p-3d-carte .pf-med-l button{margin:0}
#p-3d-vues{display:none}
#p-3dg-etat,#p-3d-etat{flex:1 1 100%;order:9;font-size:.76rem;margin:0}
#p-3dg-etat:empty,#p-3d-etat:empty{display:none}
.pf3-puce{margin-left:auto;font-size:.7rem;font-weight:700;padding:.12rem .6rem;border-radius:99px;background:var(--v06);color:var(--tx2);white-space:nowrap}
.pf3-puce:empty{display:none}
.pf3-puce.ok{padding:.12rem .4rem;background:rgba(74,222,128,.14);color:var(--tx-ok)}
html.jour .pf3-puce.ok{color:#1f6b3d}
/* — Identité : Classement sur deux colonnes (les menus ne se coupent plus), le Prix à la même hauteur ; les libellés
     des pastilles (Genre, Groupe d'âge) alignés sur elles ; les rabais passent à la ligne au lieu de sortir. */
.cote.pf-bas{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important}
.pf-cl{grid-template-columns:repeat(2,minmax(0,1fr))!important}
.etape .ch.a-puces>label:first-child{left:.15rem!important;right:auto!important;top:.15rem!important}
.ch.a-puces .pf-puces{flex-wrap:nowrap}
.prixgrille{grid-template-columns:repeat(auto-fit,minmax(7.5rem,1fr))!important}
.rabais{flex-wrap:wrap!important;gap:.3rem!important}
.rabais button{padding:.18rem .45rem!important}
/* — Couleurs : l'état vide dit quoi faire, au centre, avec le bouton. */
.pc-vide{grid-column:1 / -1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:.6rem;
  padding:2.5rem 1rem;color:var(--tx2);font-size:.86rem;line-height:1.5}
.pc-vide b{color:var(--tx);font-size:.95rem}
.pc-vide .pastille-c{display:inline-block;width:.8rem;height:.8rem;border-radius:50%;vertical-align:-1px;margin-right:.3rem;border:1px solid var(--v16)}
/* — Mesurer sur la photo : la boîte TIENT dans la fenêtre (elle dépassait en haut et en bas). */
/* — Composition : le raccourci « fibres mixtes ». */
.pf-compo-l{display:flex;gap:.4rem;align-items:center;margin-top:.4rem;flex-wrap:wrap}
.pf-compo-l button{font-size:.76rem;padding:.25rem .7rem;border-radius:99px}
`;

/** Page complète de l'assistant. `id` vide = création. */
/* (8.33.0) `importId` : une fiche d'import fournisseur — la fiche NEUVE naît préremplie (import:prefill), ses photos
   téléchargées par la coquille ; à l'enregistrement, le pont en range une copie dans la photothèque, liée au produit. */
function pageProduit(id, importId) {
  const ident = JSON.stringify(String(id || ''));
  const identImport = JSON.stringify(String(importId || ''));
  return `${TETE()}
<title>${T("Produit — Administration Sandriza")}</title>
<style>${CSS_SOCLE}${CSS_FICHE}${CSS_PROPRE}${CSS_JOUR}</style></head><body>
<div class="tete nomme"><span class="ico">${ICO.products}</span><h1 id="titre" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${T("Produit")}</h1>
  <span class="outils">
    <button type="button" id="btn-jrn" title="${T("Modifications de cette fiche")}" style="display:none"><span class="ic">🕘</span> <span class="n" id="jrn-n">0</span></button>
    <button type="button" id="btn-apercu" title="${T("Aperçu boutique — dessiné par le site, avec ses vraies fonctions")}"><span class="ic">👁</span> ${T("Aperçu")}</button>
  </span>
  <span class="sous" id="sous"></span></div>
<div class="pas" id="pas"></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <span class="actions">
    <button id="btn-annuler">${T("Annuler")}</button>
    <button id="btn-enr" class="prim" disabled>${T("Enregistrer")}</button>
  </span></div>
<script>
(function(){
  'use strict';
  ${JS_SOCLE()}${JS_BORNER({'p-marque':60,'p-desc':4000,'p-prix':12,'p-solde':12,'p-cout':12})}
  MOTIFS.prix_invalide  = '${T("Le prix doit être supérieur à zéro.")}';
  MOTIFS.cout_requis    = '${T("Le coût d’acquisition est obligatoire.")}';
  MOTIFS.poids_requis   = '${T("Le poids unitaire est obligatoire.")}';
  // Les motifs du DOUBLE FILET du pont (produit:enregistrer). Les gardes
  // locales les attrapent avant lui en temps normal : s’ils arrivent ici,
  // c’est qu’une garde a été contournée — ils doivent avoir une phrase,
  // sinon le socle dirait « Erreur inattendue » sur un refus légitime.
  MOTIFS.photo_requise = '${T("La photo principale est obligatoire.")}';
  MOTIFS.tailles_couleurs_requises = '${T("Choisissez au moins une taille ET une couleur.")}';
  MOTIFS.composition_requise = '${T("La composition est obligatoire : le nom ou la description nomme une fibre.")}';
  MOTIFS.composition_contredite = '${T("La composition ne contient pas une fibre que le texte annonce :")}';
  MOTIFS.emplacement_requis = '${T("Un emplacement d’entrepôt manque pour des variantes en stock.")}';
  MOTIFS.nom_pris = '${T("Ce nom est déjà utilisé par un autre article, ou presque identique. Choisissez-en un autre.")}';
  MOTIFS.stock_requis = '${T("Saisissez une quantité pour au moins une variante.")}';
  MOTIFS.couleur_non_mappee = '${T("Cette couleur n’a pas de teinte unie attribuée.")}';
  MOTIFS.fal = '${T("Fal.ai a refusé la demande.")}';
  MOTIFS.limite3d = '${T("Limite atteinte : 3 aperçus par article en 24 heures.")}';
  MOTIFS.cle_absente = '${T("Clé The New Black absente : posez-la dans Configuration › Sécurité.")}';
  MOTIFS.credits_insuffisants = '${T("Crédits The New Black insuffisants.")}';
  MOTIFS.tnb_echec = '${T("The New Black n’a pas pu générer le modèle 3D (crédits remboursés).")}';
  MOTIFS.version_coquille = '${T("Mise à jour de l’application requise.")}';
  MOTIFS.tnb_erreur = '${T("The New Black a refusé la demande.")}';
  MOTIFS.tnb_injoignable = '${T("The New Black est injoignable.")}';
  MOTIFS.plafond = '${T("Plafond mensuel des traitements d’image atteint.")}';
  MOTIFS.produit_non_enregistre = '${T("Enregistrez d’abord la fiche : l’aperçu 3D se pose directement sur elle, même si vous la fermez.")}';
  MOTIFS.file_pleine = '${T("Limite de 4 générations simultanées atteinte.")}';
  MOTIFS.photos_verrouillees = '${T("Aperçu 3D lancé par un autre utilisateur. Photos verrouillées.")}';
  // Le NIP des photos (2026-10-19) : retirer une photo de l'article l'exige — le serveur le vérifie.
  MOTIFS.photos_nip_absent = '${T("Aucun NIP des photos n’est défini : seul un administrateur général peut retirer une photo d’un article. Il se définit dans Configuration › NIP.")}';
  MOTIFS.photos_nip_bloque = '${T("Trop d’essais faux — les retraits de photos sont bloqués 15 minutes.")}';
  MOTIFS.photo_format = '${T("La photo principale n’est pas dans un format accepté.")}';
  // L'aperçu 3D exige le devant ET le dos (2026-10-18) : refusé au pont et au relais, motifs nommés.
  MOTIFS.photo_absente = '${T("Choisissez d’abord la photo principale.")}';
  MOTIFS.photo_dos_absente = '${T("Ajoutez une photo du dos pour générer l’aperçu 3D.")}';
  MOTIFS.photo_dos_format = '${T("La photo du dos n’est pas dans un format accepté.")}';
  MOTIFS.photo_dos_identique = '${T("La photo du dos est la même que celle du devant : choisissez une vraie photo du dos.")}';
  MOTIFS.modele3d_trop_lourd = '${T("L’aperçu 3D est trop lourd (plus de 5,5 Mo).")}';
  MOTIFS.modele3d_format = '${T("L’aperçu 3D n’est pas dans un format accepté.")}';
  // La cabine d’essayage (2026-10-30) : refus du pont (double filet) et du serveur (tnb-proxy.php, actions cabine*).
  MOTIFS.cabine_requise = '${T("Cabine d’essayage requise (étape Photos).")}';
  MOTIFS.cabine_injoignable = '${T("Vérification de la cabine impossible. Réessayez.")}';
  MOTIFS.face_non_tnb = '${T("Photo « sans mannequin » du Studio requise.")}';
  MOTIFS.dos_non_tnb = '${T("Photo « sans mannequin » du Studio requise.")}';
  MOTIFS.mannequin_absente = '${T("Cabine non configurée.")}';
  MOTIFS.photo_detail = '${T("Gros plan ou étiquette : cette photo ne se regénère pas ainsi. Rien n’a été payé.")}';
  MOTIFS.angle_illisible = '${T("Angle de la photo illisible. Rien n’a été payé.")}';
  MOTIFS.photo_portee = '${T("Mannequin virtuel : laissée telle quelle")}';
  MOTIFS.photo_illisible = '${T("Photo illisible.")}';
  MOTIFS.depot = '${T("La photo n’a pas pu être rangée. Réessayez : elle ne sera pas repayée.")}';
  MOTIFS.prix_change = '${T("Le prix a changé. Confirmez de nouveau.")}';
  MOTIFS.serveur_indisponible = '${T("Base injoignable : rien n’a été lancé.")}';
  MOTIFS.reprise_a_confirmer = '${T("Cet angle a été rejeté : sa reprise (payante) doit être demandée explicitement.")}';
  MOTIFS.rien_a_rejeter = '${T("Aucun essayage réussi à rejeter pour cet angle.")}';
  MOTIFS.angle_hors_vues = '${T("Angle non inclus. Cochez « 6 angles ».")}';
  MOTIFS.plafond_angle = '${T("Cet angle a déjà été repris une fois : plus de reprise possible.")}';
  MOTIFS.mannequin_incomplet = '${T("Mannequin : le prénom, la taille (120 à 220 cm) et la taille portée vont ensemble.")}';
  MOTIFS.ensemble_pieces = '${T("Ensemble : il faut 2 ou 3 pièces.")}';
  MOTIFS.ensemble_piece_incomplete = '${T("Ensemble : chaque pièce a besoin d’un nom et d’un type.")}';
  MOTIFS.ensemble_piece_illisible = '${T("La photo d’une pièce de l’ensemble est illisible. Rien n’a été lancé.")}';
  MOTIFS.rendu_introuvable = '${T("Le rendu déjà payé n’a pas été retrouvé.")}';
  MOTIFS.ensemble_a_isoler = '${T("Une pièce n’est pas encore isolée de son fond.")}';
  MOTIFS.fond_present = '${T("Le détourage a échoué.")}';
  MOTIFS.decoupe_vide = '${T("Le détourage a échoué.")}';
  MOTIFS.ensemble_photo = '${T("Ensemble : chaque pièce a besoin de sa photo de face.")}';
  MOTIFS.mannequin_taille = '${T("Mannequin : la taille portée doit être une des tailles offertes.")}';
  MOTIFS.video_trop_lourde = '${T("Vidéo trop lourde (maximum 5,5 Mo).")}';
  MOTIFS.video_format = '${T("Format refusé — MP4 ou WebM seulement.")}';
  MOTIFS.vue360_nombre = '${T("La vue 360° demande de 8 à 36 images.")}';
  MOTIFS.vue360_format = '${T("Vue 360° : une des images est illisible.")}';
  MOTIFS.anticipe_date = '${T("Accès anticipé : indiquez la date d’ouverture à tous.")}';
  MOTIFS.non_enregistre ='${T("Fiche non enregistrée : modifiée par un autre utilisateur.")}';

  var ID   = ${ident};
  var IMPORT = ID ? '' : ${identImport};   // (8.33.0) la fiche d'import qui préremplit cette fiche neuve
  var IMP_SRC = null;                        // { ref, url, fournisseur } de la fiche d'import
  MOTIFS.import_sans_fiche = '${T("Cette fiche d’import n’a pas encore de produit choisi chez le fournisseur.")}';
  MOTIFS.import_sans_categorie = '${T("Choisissez d’abord la catégorie de cette fiche d’import.")}';
  MOTIFS.deja_creee = '${T("Ce produit a déjà été créé depuis cette fiche d’import.")}';
  var bEnr = document.getElementById('btn-enr');
  var sous = document.getElementById('sous');
  var CTX = null, FICHE = null, IMAGE = '', STOCK = {}, STOCK0 = null, LOCS = {}, PAGI = null;
  // ⚠ CES DEUX-LA ETAIENT DEJA ENVOYES AU PONT MAIS JAMAIS REMPLIS : la fenetre
  // expediait deux objets vides, et modifier une fiche depuis l application lui
  // FAISAIT PERDRE ses photos par couleur. Un defaut qui ne se voit pas a
  // l enregistrement — il se decouvre plus tard, sur la boutique.
  var VUES = {};      // { 'vue-2': dataUrl | url, … }
  // LA PHOTO DU DOS EN MODE PHOTOS SIMPLES (2026-10-18) : l'aperçu 3D exige un devant (la principale) ET un
  // dos. En mode angles, le dos est la vue « Derrière » ; en mode simple, les photos n'ont pas de rôle — la
  // pastille « Dos » en marque une, retenue ICI par sa chaîne (elle survit au glisser-déposer). Enregistrée
  // dans la fiche sous photoDos (le pont ne la garde que si elle est une des photos supplémentaires).
  var DOS_SRC = '';
  var PARCOUL = {};   // { 'Noir': { principale: dataUrl | url }, … }
  // ⚠ LES VUES SUIVENT LA CATEGORIE, comme dans l editeur du site. Une categorie
  // en mode « standard » demande une serie de vues sans couleur ; les autres
  // demandent des vues par ANGLE plus une photo par couleur. Ce reglage vit dans
  // Inventaire → Categories : si la fenetre en decidait autrement, deux ecrans du
  // meme produit ne demanderaient pas les memes photos.
  var ANGLES = { devant: '${T("Devant")}', derriere: '${T("Derrière")}', coteG: '${T("Côté gauche")}', coteD: '${T("Côté droit")}', autres: '${T("Autre")}' };
  function modeStandard(){
    var c = val('p-cat');
    return !!(c && CTX.modesPhoto && CTX.modesPhoto[c] === 'standard');
  }
  // ⚠ ABSENTE = ACTIVÉE, la règle de l’éditeur du site (_catHasAiColorGen) :
  // une catégorie qui n’a jamais réglé aiColorGen est en mode auto. Un site
  // antérieur à couleursAuto ne l’envoie pas — même défaut, même résultat.
  function modeAutoCouleur(){
    var c = val('p-cat');
    if (!c || !CTX.couleursAuto) return true;
    return CTX.couleursAuto[c] !== false;
  }
  // ⚠ EN MODE MANUEL, LES PHOTOS N ONT PAS DE ROLE FIXE. La categorie dit
  // « manuel » justement parce que ces articles ne se photographient pas selon
  // des angles convenus : imposer cinq cases nommees aurait redonne la
  // contrainte que le reglage sert a lever. On ajoute autant de photos qu il en
  // faut, et l ordre est celui de l ajout.
  function clesVues(){
    if (modeStandard()) {
      /* ⚠ LES CASES PEUVENT AVOIR DES TROUS (2026-10-18, sa demande : glisser la photo 1 dans la case 2 vide
         doit l y mettre). On montre donc jusqu a la PLUS HAUTE case occupée, plus une vide au bout. Le pont
         remet les photos dans l ordre des cases à l enregistrement : un trou ne part jamais sur la boutique. */
      var occ = Object.keys(VUES).filter(function(k){ return k.indexOf('libre') === 0 && VUES[k]; });
      var hi = 0;
      occ.forEach(function(k){ var x = parseInt(k.slice(5), 10) || 0; if (x > hi) hi = x; });
      var l = [];
      // Une case vide au bout TANT QU IL RESTE DE LA PLACE : en proposer une
      // sixieme laisserait croire qu on peut depasser, et le refus arriverait
      // apres avoir choisi le fichier.
      var max = Math.min(Math.max(hi, occ.length) + 1, MAX_PHOTOS);
      for (var i = 1; i <= max; i++) l.push('libre' + i);
      return l;
    }
    return (CTX.vuesAngles || ['devant', 'derriere', 'coteG', 'coteD', 'autres']);
  }
  function nomVue(k){ return ANGLES[k] || ('Photo ' + String(k).replace(/^libre/, '')); }

  /* Le bandeau de message : une seule regle, dans le socle (szDire) —
     tout verdict s efface seul apres cinq secondes, sauf ce qui se termine
     par des points de suspension, qui annonce un travail en cours. */
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  function vide(titre, detail){
    document.getElementById('corps').innerHTML =
      '<div class="vide"><div class="gros">' + esc(titre) + '</div><div>' + esc(detail || '') + '</div></div>';
    document.getElementById('pas').innerHTML = '';
    document.getElementById('btn-enr').disabled = true;
  }

  function ch(id, lbl, o){
    o = o || {};
    return '<div class="ch' + (o.large ? ' large' : '') + '">'
      + '<label for="' + id + '">' + esc(lbl) + (o.requis ? ' <span class="req">*</span>' : '') + '</label>'
      + (o.multi ? '<textarea id="' + id + '" rows="' + (o.rows || 4) + '"></textarea>'
                 : '<input id="' + id + '" type="' + (o.argent ? 'text' : (o.type || 'text')) + '"'
                   + (o.argent ? ' inputmode="decimal" class="argent"' : '')
                   + (o.pas ? ' step="' + o.pas + '"' : '') + (o.min !== undefined ? ' min="' + o.min + '"' : '')
                   + (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + '>')
      + '</div>';
  }
  function sel(id, lbl, opts, o){
    o = o || {};
    return '<div class="ch' + (o.large ? ' large' : '') + '">'
      + '<label for="' + id + '">' + esc(lbl) + (o.requis ? ' <span class="req">*</span>' : '') + '</label>'
      + '<select id="' + id + '">'
      + opts.map(function(x){ return '<option value="' + esc(x.v) + '">' + esc(x.l) + '</option>'; }).join('')
      + '</select></div>';
  }
  function bascule(id, lbl){
    return '<label style="display:flex;align-items:center;gap:.45rem;font-size:.86rem;cursor:pointer">'
      + '<input type="checkbox" id="' + id + '">' + esc(lbl) + '</label>';
  }
  var rien = [{ v: '', l: '${T("Non précisé")}' }];
  function opt(l, cV, cL){ return l.map(function(x){ return { v: x[cV], l: x[cL] }; }); }

  function dessiner(){
    var h = [];

    /* (2026-10-26, sa demande) LES PHOTOS D'ABORD : l'IA s'en sert ensuite pour rédiger la description. */
    // 5 — Photos : principale, vues supplémentaires, et par couleur
    h.push('<div class="etape">'
      // ⚠ LA VIGNETTE EST LE CONTROLE, plus un bouton a cote d elle. Un bouton
      // « Retirer » pose sous la carte n indique pas a quelle photo il
      // s applique, et il occupait la place d une action principale pour un
      // geste secondaire. On clique la photo pour la choisir, on clique la
      // pastille rouge de son coin pour la retirer — la ou l oeil est deja.
      /* ⚠ COTE A COTE, SANS TEXTE D AIDE (demande le 2026-08-07) : la vignette
         principale laissait toute sa moitie droite vide, et les deux phrases
         d explication n apprenaient rien apres la premiere utilisation. Le
         MAXIMUM, seul renseignement qui compte, vit dans le TITRE. */
      + '<div class="carte pf-photos"><div class="p-verrou-photos" role="status"></div><h2 id="p-vues-titre">Photos</h2>'
      + '<div class="ligne-photos">'
      /* ══ PISTE A (2026-11-23, sa demande : « refais cette section, tout est trop pogné » — « A est parfait ») ══
         Maquette https://claude.ai/artifact/2HetdANRv3ct24KgQfRR1a (artboard Main). À GAUCHE : la photo principale, ses trois
         gestes sur une ligne, puis le dos et les photos sur UNE rangée. À DROITE : « Outils de la photo », une carte par outil
         (cabine, aperçu 3D, vidéo, fibre agrandie). Chaque vignette ne garde que le × et un menu ⋯. */
      + '<div class="pf-gauche"><div class="vue-principale">'
      + '<div class="vign" id="p-vign" >${T("choisir une photo")}</div>'
      + '<div class="lgd-principale">${T("Photo principale")}</div>'
      + '<div class="pf-gestes">'
      + '<button type="button" id="p-detourer" class="mini-decor" disabled '
      + '><span class="ic">✂</span> ${T("Décor")}</button>'
      + '<button type="button" id="p-studio" class="mini-decor" disabled title="${T("Créer au studio")}" '
      + '><span class="ic">📷</span> ${T("Studio")}</button>'
      + '<button type="button" id="p-corr" class="mini-decor" disabled title="${T("Corriger les photos")}">${T("Corriger")}</button>'
      /* (2026-11-22, sa question : « où est le bouton pour lancer la création automatique par IA une fois l'image placée ? »)
         Il vivait seulement à l'étape 2, sous la description. Le même geste est offert ICI, là où la photo vient d'être posée :
         la proposition (nom + description) s'ouvre dans la boîte de révision, puis on passe à l'étape 2 pour la voir. */
      + '<button type="button" id="p-ia-photo" class="mini-decor pf-ia-photo" disabled><span class="ic">✨</span> ${T("Rédiger avec l’IA")}</button></div></div>'
      + '<div class="vues" id="p-vues"></div></div>'
      + '<div class="pf-outils"><div class="pf-outils-t">${T("Outils de la photo")}</div>'
      + '<div class="aide p-studio-attente" id="p-studio-attente" style="display:none"></div>'
      /* LA CABINE D ESSAYAGE (2026-10-30, ses décisions) : obligatoire pour les vêtements et les accessoires de tête ;
         le coût affiché PENDANT la création est celui du serveur (cabine:etat). Dessinée par dessinerCabine. */
      + '<div class="pf-3d" id="p-3d-carte">'
      + '<div class="outil-t"><span class="outil-ic" style="--oc:var(--vv-2,#7cb4f5)"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"></path><path d="M3 7.5 12 12l9-4.5M12 12v9"></path></svg></span><b>${T("Aperçu 3D")}</b><span class="pf3-puce" id="p-3d-puce"></span><span class="outil-px" id="p-3d-px"></span></div>'
      + '<div class="pf-med-l" id="p-3dg-l">'
      + '<button type="button" id="p-3d-gen">${T("Générer")}</button>'
      + '<span id="p-3d-vues"></span>'
      + '<span class="aide" id="p-3dg-etat"></span></div>'
      + '<ol id="p-3dg-etapes" style="display:none"></ol>'
      + '<div class="pf-med-l" id="p-3d-attente" style="display:none">'
      + '<button type="button" id="p-3d-publier">${T("Publier quand même")}</button>'
      + '<button type="button" id="p-3d-rejeter">${T("Rejeter le modèle")}</button></div>'
      + '<div class="pf-med-l" id="p-3d-l" style="display:none">'
      + '<span class="aide" id="p-3d-etat"></span>'
      + '<button type="button" id="p-3d-refaire" >${T("Refaire le rendu")}</button>'
      + '<button type="button" id="p-3d-retirer">${T("Retirer")}</button></div>'
      + '</div>'
      /* LA VIDÉO PAR L'IA (2026-11-22, sa demande : « SUR DEMANDE SEULEMENT, coût affiché dans la fiche ») : la photo
         principale → 5 secondes animées (Kling, par fal.ai). Le prix est montré AVANT le clic ; la génération continue
         si la fiche se ferme (suivie par la page principale) ; la vidéo prête attend « Ajouter à la fiche ». */
      + '<div class="pf-3d" id="p-vidia-carte" aria-live="polite">'
      + '<div class="outil-t"><span class="outil-ic" style="--oc:var(--vv-3,#b49cf7)"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="6" width="13" height="12" rx="2"></rect><path d="m16 10 5-3v10l-5-3"></path></svg></span><b>${T("Vidéo")}</b><span class="outil-px" id="p-vidia-px"></span></div>'
      + '<div class="pf-med-l"><button type="button" id="p-vidia-gen">${T("Générer")}</button>'
      + '<span class="aide" id="p-vidia-etat"></span></div>'
      + '<div class="pf-med-l" id="p-vidia-l" style="display:none"></div>'
      + '</div>'
      /* LA FIBRE AGRANDIE (2026-10-26, sa demande) : une case à part, FACULTATIVE, sous les photos ; un bouton qui
         génère TOUJOURS le rendu le plus précis (la macro professionnelle) — pas de choix à faire. La boutique
         la montre comme dernière PHOTO de la galerie (2026-12-27). Champ de la fiche : photoFibre. */
      + '<div class="pv-fibre" id="p-fibre-bloc"></div>'
      /* LE VÊTEMENT PLIÉ (2026-12-28, sa demande) : une génération, puis un cadre vendeur composé au poste ; la photo prend une case libre. */
      + '<div class="pv-fibre" id="p-plie-bloc"></div>'
      /* LES FICHES D'ENSEMBLE (2026-12-04, lot 1) : 2 ou 3 pièces vendues dans UNE fiche — stock propre, une taille pour
         tout l'ensemble, vendu en ensemble seulement. Chaque pièce : nom, type, photo de face (exigée), dos (facultatif). */
      + '<div class="pv-fibre pv-ens" id="p-ens-bloc"></div>'
      /* (2026-11-24, sa capture : « à l'ouverture je vois ça, et 5 secondes plus tard tout se déforme ») LA CABINE EN
         DERNIER, et sa place RÉSERVÉE dès l'ouverture pour un vêtement (squelette de même hauteur) : la réponse du
         serveur (≈ 5 s) ne pousse plus les outils et ne relance plus le calcul de la grande photo. */
      + '<div class="pf-3d pf-cab" id="p-cab-carte" style="display:none" aria-live="polite"></div>'
      + '</div></div></div>'
      /* ⚠ LES MÉDIAS (2026-10-07, sa demande : « Sophie mesure 1,68 m et porte
         un S », « une courte vidéo de 5 secondes qui montre le tombé », « un 360
         degrés »). Tout est FACULTATIF : une fiche sans médias s affiche en
         boutique exactement comme avant. La taille portée se CHOISIT parmi les
         tailles offertes — tapée, elle finirait par annoncer une taille que la
         fiche ne vend pas. */
      + '<div hidden aria-hidden="true" id="p-med-carte">'
      + '<div class="pf-med">'
      + ch('p-mq-prenom', '${T("Prénom du mannequin")}', { placeholder: '${T("Ex : Sophie")}' })
      + ch('p-mq-cm', '${T("Taille du mannequin (cm)")}', { type: 'number', min: 120, pas: '1', placeholder: '${T("Ex : 168")}' })
      + sel('p-mq-taille', '${T("Taille portée")}', [{ v: '', l: '—' }])
      + '</div>'
      + '<div class="aide" id="p-mq-apercu" style="margin-top:.35rem"></div>'
      + '<div class="pf-med-l">'
      + '<button type="button" id="p-vid-choisir"><span class="ic">🎬</span> ${T("Choisir une vidéo (MP4, WebM)")}</button>'
      + '<span id="p-vid-apercu"></span>'
      + '<span class="aide" id="p-vid-etat"></span>'
      + '<button type="button" id="p-vid-retirer" style="display:none">${T("Retirer la vidéo")}</button></div>'
      + '<div class="pf-med-l">'
      + '<button type="button" id="p-360-choisir"><span class="ic">🔄</span> ${T("Choisir les vues 360° (8 à 36 images)")}</button>'
      + '<span class="aide" id="p-360-etat"></span>'
      + '<button type="button" id="p-360-retirer" style="display:none">${T("Tout retirer")}</button></div>'
      + '<div id="p-360-bande"></div>'
      /* L'APERÇU 3D GÉNÉRÉ (2026-10-18, sa décision : « Image to 3D » de The New Black — la vue 360° en images est
         retirée). Devant ET dos exigés (sinon le bouton est désactivé, avec la raison) ; ≈ 0,65 $ US (10 crédits). La
         barre d'étapes, la conformité et, sous le seuil, « Publier quand même / Rejeter ». */
      + '</div>'      + '</div></div>');

    // 1 — Identité ET classement (fusionnées : elles décrivent la même chose,
    // et les séparer obligeait à un aller-retour pour une poignée de listes).
    h.push('<div class="etape">'
      + '<div class="carte"><h2>${T("Identification")}</h2><div class="pf-id">'
      + '<div class="l2">' + ch('p-nom', '${T("Nom du produit")}', { requis: true, placeholder: '${T("Ex : Robe fleurie été")}' }) + '</div>'
      + sel('p-cat', '${T("Catégorie")}', rien.concat(opt(CTX.categories, 'cle', 'libelle')), { requis: true })
      + ch('p-marque', '${T("Marque")}')
      // Le poids appartient a l identite du vetement, pas au prix : c est une
      // caracteristique de l article, et il tenait seul dans une carte entiere.
      + '<div class="ch"><label for="p-poids">${T("Poids unitaire ")}<span class="req">*</span></label>'
      + '<div class="paire"><input id="p-poids" type="number" step="0.001" min="0" placeholder="${T("Ex : 350")}">'
      + '<select id="p-unite" aria-label="${T("Unité du poids")}"><option value="g">g</option><option value="kg">kg</option>'
      + '<option value="lb">lb</option></select></div>'
      + '</div>'
      // ⚠ LE SKU EST VISIBLE, en lecture seule. Un code attribué « quelque part
      // plus tard » ne peut ni être lu, ni recopié sur une étiquette, ni
      // vérifié. Il se calcule dès que la catégorie est choisie.
      + '<div class="ch"><label for="p-sku">${T("Code (SKU)")}</label>'
      + '<input id="p-sku" readonly style="font-family:ui-monospace,Consolas,monospace;'
      + 'background:var(--f-pied);color:var(--tx-or)" placeholder="${T("choisissez une catégorie")}"></div>'
      + '<div class="ch l4"><label for="p-desc">${T("Description")}'
      + '</label>'
      + '<textarea id="p-desc" rows="3"></textarea>'
      // La redaction par IA passe par le PONT : la fenetre envoie la photo et les
      // renseignements, le SITE interroge le service avec sa cle. Rien ne sort
      // d ici, aucune cle ne voyage.
      + '<div class="pf-ia">'
      + '<button type="button" id="p-ia"><span class="ic">✨</span> ${T("Rédiger avec l’IA")}</button>'
      + '<span class="ed-seg" id="p-ia-ton" role="group" aria-label="${T("Ton de la description")}">'
      + '<button type="button" data-ton="chaleureux" class="on">${T("Chaleureux")}</button>'
      + '<button type="button" data-ton="sobre">${T("Sobre")}</button>'
      + '<button type="button" data-ton="court">${T("Court")}</button></span>'
      // (2026-11-01, sa demande) La même lecture de la photo propose aussi un NOM accrocheur. Coché par défaut ;
      // décocher garde le nom tapé et ne réécrit que la description.
      + '<label class="pf-ia-nom"><input type="checkbox" id="p-ia-nom" checked> ${T("Proposer aussi un nom")}</label>'
      + '</div></div>'
      + '</div></div>'
      + '<div class="cote pf-bas">'
      + '<div class="carte"><h2>${T("Classement")}</h2><div class="pf-cl">'
      + sel('p-genre', '${T("Genre")}', rien.concat(opt(CTX.genres, 'cle', 'libelle')))
      + sel('p-age', '${T("Groupe d’âge")}', rien.concat(opt(CTX.groupesAge, 'cle', 'libelle')))
      + sel('p-style', '${T("Style")}', rien.concat(opt(CTX.styles, 'cle', 'libelle')))
      + sel('p-guide', '${T("Guide des tailles")}', rien.concat(opt(CTX.guides, 'id', 'nom')))
      // ⚠⚠ LA VALEUR N EST PAS TRADUITE, LE LIBELLE L EST. Ce qui part dans
      // le champ v est ECRIT dans la fiche et relu par le site ; le traduire ferait
      // enregistrer « Popular » depuis un poste anglais et « Populaire »
      // depuis un poste francais, pour la meme etiquette. On ne traduit que
      // ce qui se lit.
      + sel('p-etiq', '${T("Étiquette")}', [{ v: '', l: '${T("Aucune")}' }, { v: 'Populaire', l: '${T("Populaire")}' },
            // ⚠ LE LIBELLE NE REPREND PAS LE MOT DE LA VALEUR, ET C EST VOULU.
            // La valeur est posee telle quelle dans le champ plus bas, quand le
            // prix solde passe sous le prix de vente : c est de la DONNEE. Une
            // entree de dictionnaire portant ce mot le rendrait traduisible
            // PARTOUT, y compris la ou il s ecrit — banc-langue-donnees le
            // refuse, et il a raison. Le libelle porte donc sa propre phrase.
            { v: 'Solde', l: '${T("En solde")}' }].concat(opt(CTX.etiquettes, 'cle', 'libelle')))
      + sel('p-fourn', '${T("Fournisseur")}', rien.concat(opt(CTX.fournisseurs, 'id', 'nom')))
      + '</div></div>'
      + '<div class="carte sans-solde" id="p-prix-carte"><h2>${T("Prix")}</h2>'
      + '<div class="prixgrille">'
      + ch('p-prix', '${T("Prix de vente")}', { requis: true, argent: true })
      + '<div class="ch"><label for="p-solde">${T("Prix soldé")}'
      + '<span id="p-pastille" class="pastille"></span></label>'
      + '<input id="p-solde" type="text" inputmode="decimal" class="argent" placeholder="${T("aucun")}"></div>'
      + ch('p-cout', '${T("Coût d’achat")}', { requis: true, argent: true })
      + '</div>'
      // Les rabais rapides sous TOUTE la carte (2026-09-30) : sous le seul champ
      // du prix solde, la carte plus etroite les coupait au cinquieme.
      + '<div id="p-rabais" class="rabais"></div>'
      + '<div id="p-garde" class="pf-garde" role="status" hidden></div>'
      + '<div class="aide" id="p-marge" style="margin-top:.7rem"></div><div class="pf-marge-barre" id="p-marge-barre" hidden><i></i></div>'
      + '<div class="pf-sw">' + szInter('p-solde-on', '${T("Mettre en solde")}', '', false) + '</div>'
      + '<div id="p-alerte" style="display:none;color:var(--tx-err);font-size:.78rem;margin-top:.4rem"></div></div>'
      + '</div></div>');

    // 3 — Tailles et couleurs
    h.push('<div class="etape">'
      + '<div class="carte"><h2>${T("Tailles offertes")}</h2><div class="jetons" id="p-tailles">'
      + (CTX.tailles.length
          ? CTX.tailles.map(function(t){ return '<span class="jeton" data-t="' + esc(t) + '">' + esc(t) + '</span>'; }).join('')
          : '<span class="aide">${T("Aucune taille au référentiel.")}</span>')
      + '</div><button type="button" class="mini" id="p-tailles-tout" style="display:none;margin-top:.5rem">${T("Voir toutes les tailles")}</button>'
      // L AJUSTEMENT DU MODELE (2026-10-07) : un champ PUBLIC de la fiche, que la
      // boutique affiche sous le choix de la taille. Pose A LA MAIN ; la ligne
      // dessous PROPOSE une valeur calculee d apres les retours << taille
      // incorrecte >> (produit:ajustement) — les retours ne quittent jamais
      // l administration. ⚠ Les valeurs (petit, grand) sont de la DONNEE : seuls
      // les libelles se traduisent.
      + '<div class="pf-aj">'
      + sel('p-ajust', '${T("Ajustement")}', [{ v: '', l: '${T("Normal")}' },
            { v: 'petit', l: '${T("Taille petit (conseiller la taille au-dessus)")}' },
            { v: 'grand', l: '${T("Taille grand (conseiller la taille au-dessous)")}' }])
      + '<div class="aide" id="p-ajust-sug"></div></div>'
      + '</div>'
      + '<div class="carte plein"><h2>${T("Couleurs offertes")}</h2>'
      // ⚠ UNE RECHERCHE, PAS UN MUR DE JETONS. Le moteur de couleurs en propose
      // des centaines : les afficher toutes etait impossible, et c est
      // exactement pour cela que l editeur du site propose une recherche.
      // Les jetons montrent les couleurs CHOISIES ; la recherche sert a en
      // ajouter, du referentiel ou hors referentiel.
      + '<div class="rech" style="margin-bottom:.4rem;position:relative">'
      + '<input aria-label="${T("Chercher une couleur, ou en saisir une nouvelle")}" id="p-coul-libre" autocomplete="off" placeholder="${T("Chercher une couleur, ou en saisir une nouvelle…")}">'
      + '<button type="button" id="p-coul-add">${T("Ajouter")}</button>'
      + '<button type="button" id="p-coul-det" title="${T("Lire les couleurs sur la photo principale")}">${T("Détecter")}</button>'
      + '<div id="p-coul-sug"></div></div>'
      + '<div class="jetons" id="p-couleurs"></div>'
      + '<div class="aide" id="p-coul-vide" style="margin-top:.3rem">${T("Aucune couleur choisie.")}</div>'
      + '</div></div>');

    /* 5 bis — PHOTOS PAR COULEUR, ÉTAPE À PART (2026-10-09, sa demande : « que les espaces pour
       les photos puissent prendre plusieurs couleurs sans déformer l’assistant ; au besoin ajoute
       des étapes »). Coincée sous les vues et les médias, la rangée de cases débordait dès cinq ou
       six couleurs. Ici : une grille qui se remplit à la largeur de la fenêtre, une case par
       couleur, au format portrait d’une photo de vêtement. */
    h.push('<div class="etape">'
      /* ⚠ DEUX MODES, DÉCIDÉS PAR LA CATÉGORIE, comme l’éditeur du site :
         AUTO (aiColorGen) = les variantes se GÉNÈRENT en teintant les photos
         du produit au canevas — par le site, via le pont — et se régénèrent à
         l’enregistrement ; MANUEL = on dépose une photo par couleur. La
         1ʳᵉ couleur n’a jamais de variante : ses photos SONT celles du
         produit (la boutique ne lit une variante que pour les autres). */
      + '<div class="carte plein" id="p-parcoul-carte"><div class="p-verrou-photos" role="status"></div><h2 id="p-parcoul-titre">${T("Photo par couleur")}</h2>'
      + '<div class="aide" id="p-parcoul-aide" style="margin-bottom:.5rem"></div>'
      + '<div class="vues" id="p-parcoul"></div>'
      + '<div style="margin-top:.5rem"><button type="button" id="p-cv-gen" style="display:none" '
      + '>'
      + '${T("Tout générer")}</button></div></div>'
      + '</div>');

    /* 5 ter — MESURES DU VÊTEMENT (7.13.0) : facultatives, elles font la taille suggérée. */
    h.push('<div class="etape"><div class="carte plein" id="p-mesv-carte"><h2>${T("Mesures du vêtement")}</h2>'
      + '<div class="mesv-barre"><div class="mv-ch"><label for="p-mesv-type">${T("Type")}</label><select id="p-mesv-type">'
      + '<option value="haut">${T("Haut (chandail, chemisier, veste)")}</option><option value="bas">${T("Bas (pantalon, jupe, short)")}</option>'
      + '<option value="robe">${T("Robe ou combinaison")}</option>'
      + '<optgroup label="${T("Accessoires")}"><option value="collier">${T("Collier ou chaîne")}</option><option value="bracelet">${T("Bracelet")}</option>'
      + '<option value="boucles">${T("Boucles d’oreilles")}</option><option value="bague">${T("Bague")}</option><option value="sac">${T("Sac")}</option>'
      + '<option value="ceinture">${T("Ceinture")}</option><option value="chapeau">${T("Chapeau ou tuque")}</option><option value="foulard">${T("Foulard ou écharpe")}</option>'
      + '<option value="montre">${T("Montre")}</option><option value="lunettes">${T("Lunettes")}</option><option value="broche">${T("Broche ou épinglette")}</option>'
      + '<option value="cheveux">${T("Accessoire pour cheveux")}</option><option value="gants">${T("Gants ou mitaines")}</option><option value="accessoire">${T("Autre accessoire")}</option></optgroup>'
      + '<option value="aucun">${T("Aucune mesure")}</option></select></div>'
      + '</div>'
      + '<div id="p-mesv-table"></div></div></div>');
    h.push('<div class="etape">'
      /* COMPOSITION ET ENTRETIEN (2026-10-11, sa demande) : des cases, pas du texte libre — la
         boutique affiche chaque consigne dans la langue de la cliente, avec son pictogramme. */
      + '<div class="carte plein" id="p-ent-carte"><h2>${T("Composition et entretien")}</h2>'
      /* (2026-11-04, sa demande) FACULTATIVE, sauf quand le nom ou la description nomme une fibre (majCompo). */
      + '<div class="ent-haut"><div class="ch"><label for="p-compo">${T("Composition")} <span id="p-compo-etat">${T("(facultative)")}</span></label>'
      + '<input id="p-compo" maxlength="200" placeholder="${T("Ex : 95 % polyester, 5 % élasthanne")}">'
      /* (2026-11-25, sa demande) Le raccourci « 100 % Fibres Mixtes » : la valeur est une DONNÉE (écrite telle quelle
         dans la fiche, comme le fait l'analyse des fibres), le libellé du bouton est traduit. */
      + '<div class="pf-compo-l"><button type="button" id="p-compo-mixte">${T("Fibres mixtes (100 %)")}</button></div>'
      + '<div class="aide" id="p-compo-avis" aria-live="polite"></div></div>'
      + '<div class="ch"><label for="p-ent-autre">${T("Autre consigne (facultatif)")}</label>'
      + '<textarea id="p-ent-autre" rows="1" maxlength="400"></textarea></div></div>'
      + '<div class="ent-modeles" id="p-ent-modeles"></div>'
      + '<div id="p-ent"></div>'
      + '</div></div>');

    // 6 — Détails
    // ⚠ LE REGIME DE VENTE N EST PAS UN JEU DE CASES INDEPENDANTES. Mes cases
    // permettaient « vente finale ET aucun retour ET liquidation » — une
    // combinaison que l editeur du site ne peut pas produire et que la boutique
    // ne sait pas afficher. D ou deux menus dont les valeurs se contraignent.
    h.push('<div class="etape pf-marche"><div class="carte"><h2>${T("Mise en marché")}</h2><div class="bascules">'
      + bascule('p-actif', '${T("Produit actif (visible en boutique)")}')
      /* (2026-10-26, sa demande) METTRE EN VENTE DIRECTEMENT : le produit sort de l'accès anticipé automatique (48 h
         réservées aux paliers de fidélité) et paraît à tous dès l'enregistrement. Champ de la fiche : anticipeExclu. */
      + bascule('p-direct', '${T("Mettre en vente directement, pour tout le monde (sans accès anticipé)")}')
      // ⚠ DEUX CONTROLES, LES MEMES QUATRE ETATS QU AVANT. Un menu unique
      // melangeait deux questions sans rapport : comment l article est mis en
      // marche, et si la cliente peut le retourner. Rien ne disait que
      // << Vente finale >> excluait les retours — il fallait le savoir.
      // Combinaisons : normal+retour, normal+aucun, liquidation, vente finale.
      // Soit les quatre d origine, ni plus ni moins.
      + '<div class="cote" style="margin-top:.3rem">'
      + '<div class="ch"><label for="p-regime">${T("Régime de vente")}</label>'
      + '<select id="p-regime">'
      // (2026-10-25, audit) Pas d émoji dans un <option> : l analyseur y jette le
      // <span class="ic">, l émoji brut restait EN COULEUR, hors de la règle des
      // pictogrammes monochromes.
      + '<option value="normal">${T("Normal")}</option>'
      + '<option value="liq">${T("Liquidation")}</option>'
      + '<option value="final">${T("Vente finale")}</option>'
      + '</select></div>'
      + '<div class="ch"><label for="p-retours">${T("Retours")}</label>'
      + '<select id="p-retours">'
      + '<option value="ok">${T("Acceptés")}</option>'
      + '<option value="aucun">${T("Aucun retour")}</option>'
      + '</select></div>'
      + '</div>'
      // ⚠ DEUX ENCARTS RETIRES le 2026-08-07, a la demande : ils EXPLIQUAIENT ce
      // que l ecran montrait deja. Un champ grise et desactive dit tout seul qu il
      // est impose ; lui ajouter << Impose par le regime de vente choisi >> ne
      // renseigne personne et occupe la place utile. Meme chose pour le paragraphe
      // sur l etiquette de mise en marche : le champ Etiquette se vide sous les
      // yeux, ce qui est plus clair que trois lignes pour le dire.
      // ⚠ « VENTE FINALE, MAIS RETOUR ACCEPTE MALGRE TOUT » A ETE RETIRE, et il
      // n aurait jamais du reapparaitre ici. Le site a ABANDONNE ce reglage :
      // admin.js le dit explicitement (<< finalSaleReturnOk n a donc plus de
      // mode qui le mette a true, ancien mode liq_ok retire >>) et ses trois
      // modes le forcent tous a false. Cette fenetre etait devenue le SEUL
      // endroit du projet capable de le remettre a vrai — donc de produire une
      // fiche que l editeur du site ne sait pas representer, et dont la boutique
      // afficherait deux promesses contraires a la meme cliente.
      + '</div></div>'
      // ⚠ « Repères » retire a la demande. L emoji et la couleur d accent ne
      // servent qu au rendu interne des listes ; les demander a la creation d un
      // produit occupait une carte entiere pour deux reglages qu on ne touche
      // jamais. Le SEUIL, lui, reste : il declenche les alertes de stock.
      + '<div class="carte"><h2>${T("Alerte et limites")}</h2><div class="grille">'
      + ch('p-seuil', '${T("Seuil d’alerte")}', { type: 'number', min: 0, pas: '1' })
      // ⚠ LIMITE PAR CLIENT (2026-08-08) : toutes commandes confondues, par
      // adresse courriel — le cumul est tranché par le SERVEUR à la caisse
      // (client_limit_check). Vide = aucune limite propre au produit.
      // ⚠ SANS texte d aide (retire a la demande, 2026-08-08) : l explication
      // vit dans l INFOBULLE, comme le veut la regle des encarts qui expliquent
      // ce que l ecran montre deja.
      + '<div class="ch"><label for="p-limclient">${T("Limite par client")}</label>'
      + '<input id="p-limclient" type="number" min="1" step="1" placeholder="${T("aucune")}" '
      + '></div>'
      + '</div>'
      // L ACCES ANTICIPE DES PALIERS DE FIDELITE (2026-10-07) : avant la date, le
      // produit n est visible qu aux paliers qui y ont droit (Fidelisation > Paliers).
      // Paliers eteints : la marque est ignoree, le produit est visible de tous.
      + '<div class="bascules">' + bascule('p-anticipe', '${T("Accès anticipé (paliers de fidélité)")}') + '</div>'
      + '<div class="grille">' + ch('p-publie', '${T("Ouvert à tous le")}', { type: 'date' }) + '</div>'
      + '</div>'
      /* LA PRÉCOMMANDE (8.27.0, sa demande du 2026-11-05) : un interrupteur PAR PRODUIT, éteint par défaut — un
         article qui ne sera pas renouvelé le laisse éteint et reste « épuisé ». Allumé : une variante épuisée se
         précommande en boutique ; son stock descend sous zéro (les pièces promises) et la prochaine réception les
         sert en premier. Date prévue et plafond facultatifs ; le serveur refuse au-delà du plafond. */
      // (8.29.0) Précommande et seconde main CÔTE À CÔTE : quatre cartes empilées dépassaient la hauteur de l étape.
      + '<div class="cote pf-duo">'
      + '<div class="carte"><h2>${T("Précommande")}</h2><div class="bascules">'
      + bascule('p-preco', '${T("Accepter les précommandes si épuisé")}')
      // (2026-12-03, sa demande) le délai dit à la cliente quand aucune date n est posée
      + bascule('p-preco-23', '${T("Afficher « livraison en 2 à 3 semaines »")}') + '</div>'
      + '<div class="grille">'
      + ch('p-preco-date', '${T("Expédition prévue vers le")}', { type: 'date' })
      + '<div class="ch"><label for="p-preco-max">${T("Plafond de précommandes")}</label>'
      + '<input id="p-preco-max" type="number" min="1" step="1" placeholder="${T("aucun")}" '
      + 'title="${T("Plafond de précommandes. Vide : illimité.")}"></div>'
      + '</div><div class="aide" id="p-preco-etat"></div></div>'
      /* LA SECONDE MAIN (8.29.0) : une pièce déjà portée (une reprise, par exemple), vendue dans la section « Seconde
         main » de la boutique — et nulle part ailleurs en boutique. L état est dit sur la fiche et la tuile. */
      + '<div class="carte"><h2>${T("Seconde main")}</h2><div class="bascules">'
      + bascule('p-sm', '${T("Vendre dans la section Seconde main")}') + '</div>'
      + '<div class="grille">' + sel('p-sm-etat', '${T("État de la pièce")}', [{ v: 'neuf', l: '${T("Comme neuf")}' }, { v: 'tresbon', l: '${T("Très bon état")}' }, { v: 'bon', l: '${T("Bon état")}' }])
      + '</div></div></div></div>');

    // 7 — Stock
    h.push('<div class="etape"><div class="carte plein" id="p-zone"><h2>${T("Stock par variante")}</h2>'
      // ⚠ LA REGLE DE L EDITEUR DU SITE, DITE ICI AUSSI. Sans entrepot configure,
      // la colonne disparaissait sans un mot : on saisissait des quantites en
      // croyant l emplacement facultatif, alors qu il est obligatoire des que la
      // quantite depasse zero.
      + (CTX.entrepots.length
          ? ''
          : '<div class="aide" style="margin:-.2rem 0 .5rem;color:var(--tx-att)"><span class="ic">⚠</span> ${T("Aucun emplacement ")}'
            + '${T("configuré — créez-en un dans Inventaire → Entrepôt pour pouvoir en assigner un aux")} '
            + '${T("variantes en stock.")}</div>')
      + '<div class="rech"><input aria-label="${T("Filtrer par taille ou couleur")}" placeholder="${T("Filtrer par taille ou couleur…")}"><span class="cpt" id="p-somme"></span></div>'
      + '<div class="lgstk entete"><span class="c1">${T("Taille")}</span><span class="c2">${T("Couleur")}</span>'
      + '<span class="c3">${T("Quantité")}</span><span class="c4">${T("Entrepôt")}</span></div>'
      + '<div class="stk-cadre"><div class="liste"></div></div><div class="pagi"></div></div></div>');

    document.getElementById('corps').innerHTML = h.join('')
      + '<aside class="pf-fiche" id="pf-fiche" aria-label="${T("Fiche du produit")}"></aside>';
    brancher();
    brancherMedias();
    // Le volet suit CHAQUE saisie, et les gestes qui ne passent pas par un champ
    // (tailles, couleurs, photos, stock) le rappellent eux-memes.
    var corpsEl = document.getElementById('corps');
    corpsEl.addEventListener('input', majFicheBientot);
    corpsEl.addEventListener('change', majFicheBientot);
    corpsEl.addEventListener('click', majFicheBientot);
    if (FICHE) remplir(FICHE);
    else {
      document.getElementById('p-actif').checked = true;
      SEUIL_DIT = String(CTX.seuilDefaut); poser('p-seuil', SEUIL_DIT);
      poser('p-regime', 'normal');
      poser('p-retours', 'ok');
      // Une categorie deja choisie n emet aucun evenement : on demande le code
      // des l ouverture, sinon il n arrive qu au premier changement.
      if (val('p-cat')) majSku();
    }
    if (window.__pfMajDirect) window.__pfMajDirect();   // « directement » et l'accès anticipé s'excluent
    majNom();
    MODE_PH = modeStandard();
    dessinerJetons();
    majMarge();
    majFiche();

    Assist.poser([
      // ⚠ Les obligations du prix rejoignent la PREMIERE etape avec ses champs :
      // une etape ne peut pas exiger un champ qui vit ailleurs — le fil dirait
      // « incomplet » sur une etape ou rien ne manque a l ecran.
      { t: 'Photos',                  obl: [] },
      { t: '${T("Identité, prix et poids")}', obl: ['p-nom', 'p-cat', 'p-poids', 'p-prix', 'p-cout'] },
      { t: '${T("Tailles et couleurs")}',     obl: [] },
      { t: '${T("Couleurs")}',                obl: [] },
      /* « Composition et entretien » A PART (2026-10-20, sa demande : « tu vas me mettre ça dans une
         section à part ») : sous les mesures, la carte tombait sous le pied de la fenêtre. */
      { t: '${T("Mesures")}',                 obl: [] },
      { t: '${T("Composition et entretien")}', obl: [] },
      { t: '${T("Mise en marché")}',          obl: [] },
      { t: 'Stock',                   obl: [] }
    ], function(i){ if (i === 0) { dessinerVues(); dessinerMedias(); setTimeout(ajusterPhotos, 30); } if (i === 3) dessinerVues(); if (i === 4) dessinerMesures(); if (i === 5) dessinerEntretien(); if (i === 7) majStock(); });

    bEnr.disabled = !(ID ? CTX.peutModifier : CTX.peutAjouter);
    chargerCouts();   // les coûts numériques de l'article (journal des appels payants)
    if (bEnr.disabled) dire('${T("Consultation seulement — votre rôle ne permet pas d’enregistrer.")}', 'att');
  }

  /* ══ LE VOLET « FICHE » (2026-09-30) ═══════════════════════════════════
     ⚠ IL NE DECIDE RIEN : il relit les champs, CHOIX, IMAGE et STOCK — les
     memes sources que l enregistrement. La liste « Pour enregistrer » reprend
     les gardes d enregistrer() dans le meme ordre ; un clic mene a l etape. */
  var FICHE_T = null;
  /* ── LA COMPOSITION OBLIGATOIRE SELON LE TEXTE (2026-11-04, sa demande ; C.R.C. c. 1551, art. 22-24) ──
     Une fiche qui NOMME une fibre (« robe en coton », « blouse de soie ») doit donner sa composition, et
     celle-ci doit contenir la fibre annoncée. La liste des mots vient du site (CTX.motsFibres, la même que le
     pont applique à l enregistrement) ; ici, on prévient en direct. Satin, jersey, soyeux… ne comptent pas. */
  var RE_FIBRES = null;
  function sansAccent(t){ return String(t || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase(); }
  function fibresNommees(texte){
    /* Pas de mise en cache d une liste vide : le contexte (CTX) peut arriver après la première frappe. */
    if (!RE_FIBRES || !RE_FIBRES.length) RE_FIBRES = ((CTX && CTX.motsFibres) || []).map(function(f){
      return { cle: f.cle, re: new RegExp('(?<![\\\\p{L}\\\\p{N}])(' + f.mots.map(function(m){ return sansAccent(m).replace(/ /g, '\\\\s+'); }).join('|') + ')(?![\\\\p{L}\\\\p{N}])', 'iu') };
    });
    var brut = String(texte || ''), net = sansAccent(brut), out = [];
    RE_FIBRES.forEach(function(f){ var m = f.re.exec(net); if (m) out.push({ cle: f.cle, mot: net.length === brut.length ? brut.substr(m.index, m[0].length) : m[0] }); });
    return out;
  }
  function exigenceCompo(){
    var vus = fibresNommees(String(val('p-nom') || '') + ' ' + String(val('p-desc') || ''));
    var compo = String(val('p-compo') || '').trim();
    var dans = {}; fibresNommees(compo).forEach(function(x){ dans[x.cle] = true; });
    return { requise: vus.length > 0, vide: !compo, mots: vus.map(function(x){ return x.mot; }),
      manquantes: compo ? vus.filter(function(x){ return x.cle !== 'fibre' && !dans[x.cle]; }).map(function(x){ return x.mot; }) : [] };
  }
  function guillemets(l){ return '« ' + l.join(' », « ') + ' »'; }
  function majCompo(){
    var et = document.getElementById('p-compo-etat'), av = document.getElementById('p-compo-avis'), ch = document.getElementById('p-compo');
    if (!et || !av || !ch) return;
    var ex = exigenceCompo();
    et.textContent = ex.requise ? '${T("(obligatoire)")}' : '${T("(facultative)")}';
    ch.classList.toggle('manque', ex.requise && (ex.vide || ex.manquantes.length > 0));
    av.innerHTML = !ex.requise ? ''
      : ex.manquantes.length ? '<strong>' + esc('${T("Le texte annonce")} ' + guillemets(ex.manquantes) + ' ${T("mais la composition ne le contient pas.")}') + '</strong>'
      : '<strong>' + esc('${T("Obligatoire : le nom ou la description nomme")} ' + guillemets(ex.mots) + '.') + '</strong> '
        + esc(ex.vide ? '${T("Inscrivez la composition, ou retirez ce mot du texte.")}' : '${T("La loi l’exige dès qu’une fibre est nommée.")}');
  }
  function majFicheBientot(){ majCompo(); clearTimeout(FICHE_T); FICHE_T = setTimeout(majFiche, 60); }
  /* LES PASTILLES (2026-10-26) : un menu court devient une rangée de pastilles. Le <select> reste la source :
     une pastille le pose et émet « change » ; majPuces() relit le menu (fiche ouverte, brouillon repris). */
  function pucer(id){
    var se = document.getElementById(id); if (!se || se.options.length > 7) return;
    var chp = se.parentNode; if (!chp || !chp.classList) return; chp.classList.add('a-puces');
    var z = document.createElement('div'); z.className = 'pf-puces'; z.setAttribute('data-puces', id);
    // « Non précisé » n'a pas de pastille : on DÉSÉLECTIONNE en recliquant la pastille choisie.
    z.innerHTML = Array.prototype.filter.call(se.options, function(o){ return o.value !== ''; }).map(function(o){
      return '<button type="button" data-v="' + esc(o.value) + '">' + esc(o.textContent) + '</button>';
    }).join('');
    z.onclick = function(ev){
      var b = ev.target.closest && ev.target.closest('[data-v]'); if (!b) return;
      var v = b.getAttribute('data-v'); se.value = (se.value === v) ? '' : v; se.dispatchEvent(new Event('change', { bubbles: true })); majPuces();
    };
    chp.appendChild(z); majPuces();
  }
  function majPuces(){
    document.querySelectorAll('[data-puces]').forEach(function(z){
      var se = document.getElementById(z.getAttribute('data-puces')); if (!se) return;
      z.querySelectorAll('[data-v]').forEach(function(b){ if (b.classList) b.classList.toggle('on', b.getAttribute('data-v') === se.value); });
    });
  }
  /* (2026-12-27, sa règle) À la CRÉATION, le seuil d alerte suit la quantité saisie, tant qu on n y a pas touché. SEUIL_DIT : la
     valeur posée ici ; une autre valeur dans le champ est la sienne, et elle reste. */
  var SEUIL_DIT;
  function seuilAuto(){ return !ID && SEUIL_DIT != null && String(val('p-seuil')) === SEUIL_DIT; }
  function seuilSuivre(){
    if (!seuilAuto()) return;
    var l = Object.keys(STOCK).map(function(k){ return parseInt(STOCK[k], 10) || 0; }).filter(function(n){ return n > 0; });
    var s = String(l.length ? Math.min.apply(null, l) : CTX.seuilDefaut);
    if (s !== SEUIL_DIT) { SEUIL_DIT = s; poser('p-seuil', s); }
  }
  /* (2026-12-28, sa demande) Le titre d une fiche existante est le NOM de l article ; il suit la saisie. */
  function majTitre(nom){ var h = document.getElementById('titre'); if (h) { h.textContent = nom.trim() || '${T("Modifier le produit")}'; h.title = h.textContent; } }
  function majFiche(){
    if (ID && document.getElementById('p-nom')) majTitre(String(val('p-nom') || ''));
    if (CTX) seuilSuivre();
    majPuces();
    majCabine();
    var z = document.getElementById('pf-fiche');
    if (!z || !CTX) return;
    var nom = String(val('p-nom') || '').trim();
    var sku = String(val('p-sku') || '').trim();
    var p = argentNombre(val('p-prix')) || 0, so = argentNombre(val('p-solde')) || 0, co = argentNombre(val('p-cout')) || 0;
    var eff = (so > 0 && so < p) ? so : p;
    var t = tailles(), c = couleurs();
    var tot = 0; clesStock().forEach(function(k){ tot += Math.max(0, +STOCK[k] || 0); });   // (8.27.0) sous zéro = précommandes, pas du stock
    var actif = !!(document.getElementById('p-actif') || {}).checked;
    var h = '<div class="ph">' + (IMAGE ? '<img src="' + esc(IMAGE) + '" alt="">'
          : '<span><span class="ico">${ICO.image}</span><br>${T("Aucune photo principale")}</span>') + '</div>';
    h += '<div><div class="nm' + (nom ? '' : ' sansnom') + '">' + esc(nom || '${T("Sans nom")}') + '</div>'
      + (sku ? '<div class="sk">' + esc(sku) + '</div>' : '') + '</div>';
    if (p > 0) {
      h += '<div class="px"><span class="v">' + esc(szArgent(eff)) + '</span>'
        + (eff < p ? '<span class="b">' + esc(szArgent(p)) + '</span>' : '')
        + (co > 0 ? '<span class="m">${T("Marge :")} ' + esc(szArgent(eff - co)) + ' (' + Math.round((eff - co) / eff * 100) + ' %)</span>' : '')
        + '</div>';
    }
    var ligne = function(k, v, ti){ return '<div class="l"' + (ti ? ' title="' + esc(ti) + '"' : '') + '><span class="k">' + k + '</span><span class="v">' + v + '</span></div>'; };
    /* LES COÛTS NUMÉRIQUES DE L'ARTICLE (7.16.0) : ce que le journal a facturé pour lui (Fal.ai,
       Photoroom, 3D), et la marge une fois ce coût réparti sur ses unités en stock. */
    var totU = 0; clesStock().forEach(function(k){ totU += Math.max(0, +STOCK[k] || 0); });
    if (COUTS && COUTS.total > 0) {
      var NOMS_GESTE = { apercu3d_tnb: '${T("Aperçu 3D (The New Black)")}', vue360: '${T("Vue 360°")}', apercu3d: '${T("Aperçu 3D")}', fantome: '${T("Mannequin retiré")}' };
      var det = (COUTS.detail || []).map(function(x){ return x.n + ' × ' + (NOMS_GESTE[x.geste] || x.geste || x.modele) + ' : ' + szArgent(x.cout); }).join(' · ');
      var parU = COUTS.total / Math.max(1, totU);
      h += '<div class="l" title="' + esc(COUTS.n + ' ' + szPl(COUTS.n, '${T("appel")}', '${T("appels")}') + ' — ' + det) + '"><span class="k">${T("Coûts numériques")}</span><span class="v">' + esc(szArgent(COUTS.total)) + '</span></div>';   // (2026-12-27) le nombre d'appels est dans l'infobulle : la ligne était coupée
      if (p > 0 && co > 0) h += ligne('${T("Marge nette")}', esc(szArgent(eff - co - parU)) + ' (' + Math.round((eff - co - parU) / eff * 100) + ' %)', '${T("Marge après coûts numériques")}');
    }
    h += ligne('${T("Catégorie")}', esc(libCat(val('p-cat')) || '—'));
    h += ligne('${T("Tailles")}', esc(t.length ? t.join(' · ') : '—'));
    h += ligne('${T("Couleurs")}', c.length
      ? '<span class="pts">' + c.slice(0, 8).map(function(n){ return '<i style="background:' + esc(teinte(n)) + '" title="' + esc(couleurLue(n)) + '"></i>'; }).join('') + '</span>'
        + (c.length > 8 ? ' +' + (c.length - 8) : '')
      : '—');
    h += ligne('${T("Stock")}', tot ? szNombre(tot) + ' ' + (tot > 1 ? '${T("unités")}' : '${T("unité")}') : '—');
    h += ligne('${T("Boutique")}', '<span class="etat ' + (actif ? 'on">${T("Visible")}' : 'off">${T("Masqué")}') + '</span>');
    // Les gardes d enregistrer(), dans leur ordre. ⚠ TOUTES restent affichees
    // (2026-10-04, sa demande) : celle qui est remplie prend un crochet vert au lieu
    // de disparaitre — on voit ce qui est fait, pas seulement ce qui reste.
    var exig = [
      [0, '${T("Photo principale")}', !!IMAGE],
      [1, '${T("Nom du produit")}', !!nom],
      [1, '${T("Catégorie")}', !!val('p-cat')],
      [1, '${T("Poids unitaire")}', !!String(val('p-poids') || '').trim()],
      [1, '${T("Prix de vente")}', p > 0],
      [1, '${T("Coût d’achat")}', co > 0],
      [2, '${T("Tailles et couleurs")}', !!(t.length && c.length)]
    ];
    if (c.length > 1) exig.push([3, '${T("Une photo par couleur secondaire")}',
      c.slice(1).every(function(x){ return !!(PARCOUL[x] && (PARCOUL[x].main || PARCOUL[x].principale)); })]);
    if (!ID && t.length && c.length) exig.push([7, '${T("Une quantité en stock")}', tot > 0]);
    if (cabExigee()) exig.push([0, '${T("Cabine d’essayage prête")}', !!CAB.t.pret]);
    var nManque = exig.filter(function(m){ return !m[2]; }).length;
    var tr = attenteEnr() ? travaux() : [];
    h += '<div class="reste">' + (tr.length ? '<div class="t trav-t"><i class="trav-r"></i> ${T("Traitement en cours…")}</div>' + tr.map(function(x){
          return '<div class="trav"><span>' + x[0] + '</span>' + (x[1] ? '<b data-trav="' + x[1] + '"></b>' : '') + '</div>'; }).join('')
        : '') + (tr.length && !nManque ? '' : nManque
      ? '<div class="t">${T("Pour enregistrer")}</div>'
      : '<div class="ok"><span class="ic">✓</span> ${T("Prête à enregistrer")}</div>')
      + exig.map(function(m){
          return '<button type="button" data-pfaller="' + m[0] + '"' + (m[2] ? ' class="fait"' : '') + '><span class="o">'
            + (m[2] ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 8.5l2.6 2.5L12 5.5"/></svg>' : '')
            + '</span>' + m[1] + '</button>'; }).join('')
      + '</div>';
    // ⚠ RIEN DE CHANGE, RIEN DE REECRIT (2026-10-04). Le volet suit chaque CLIC du
    // formulaire : le reecrire a l identique declenchait l observateur de hauteur,
    // la fenetre se redimensionnait — et Windows ferme une liste deroulante ouverte
    // quand sa fenetre change de taille. La Categorie se refermait seule.
    if (z.getAttribute('data-h') === h) return;
    z.setAttribute('data-h', h);
    z.innerHTML = h;
    z.querySelectorAll('[data-pfaller]').forEach(function(b){
      b.onclick = function(){ Assist.aller(parseInt(b.getAttribute('data-pfaller'), 10) || 0); };
    });
  }

  /* ══ LA CABINE D ESSAYAGE (2026-10-30, ses décisions) ══
     · OBLIGATOIRE pour les vêtements et les accessoires de tête (chapeaux, écharpes…), à la création comme à la
       modification d un ancien article ; chaussures, sacs, bijoux exemptés — la règle vit au pont (_cabineRequise) ;
     · seulement si la face ET le dos sont des photos « sans mannequin » faites au Studio (The New Black) ;
     · le coût affiché ici est celui du SERVEUR (tableau cabine:etat) : déjà payé, reste à faire ; « Préparer la
       cabine » lance chaque angle manquant au prix annoncé — le serveur refuse tout ce qui serait payé deux fois ;
     · tant que la mannequin n est pas configurée au serveur, la cabine est fermée : rien n est exigé. */
  /* (2026-10-30, sa décision) FACE ET DOS PAR DÉFAUT (2 essayages) ; la case « Vue 6 angles » (champ cabineVues = '6')
     ajoute les 4 autres pour CET article — ce qui est déjà payé reste. Sans les 6 vues, la boutique ne fait pas tourner
     le vêtement : face et dos seulement. */
  var CAB = { cle: '', t: null, charge: false, enCours: false, suivis: {}, minuterie: null, vues: 'fd', calque: { cle: '', enCours: false, r: null }, type: '' };
  var CAB_T = null;
  var CAB_ANGLES = { a000: '${T("Face")}', a060: '60°', a120: '120°', a180: '${T("Dos")}', a240: '240°', a300: '300°' };
  var CAB_EXEMPTE = /chaussur|soulier|botte|sandale|espadrille|sacs?|sacoche|bijou|accessoir|ceinture|lunette|montre/i;
  function cabCategorie(){ return String(val('p-cat') || '') + ' ' + (libCat(val('p-cat')) || ''); }
  function cabRequiseLocale(){
    var c = cabCategorie(), n = String(val('p-nom') || '');
    if (!String(val('p-cat') || '')) return false;
    // (2026-12-03, sa règle) une catégorie accessoire n exige JAMAIS la cabine, chapeau ou foulard compris
    return !CAB_EXEMPTE.test(c);
  }
  /* (2026-11-25, sa capture : un vieux veston refusé pour un simple changement de prix) LA RÈGLE DU SERVEUR
     (lib-cabine.php, cabine_fiche_refus) : une fiche EXISTANTE dont la photo principale, le dos, le nom, la catégorie
     et les vues de la cabine n'ont pas changé s'enregistre sans cabine. La cabine s'exige dès qu'on touche à l'un d'eux. */
  function cleCab(){ return [cabFace(), photoDos() || '', cabCategorie(), String(val('p-nom') || '').trim(), CAB.vues].join('|'); }
  // Comparé aux valeurs de la FICHE ouverte (pas au formulaire au chargement : une liste pas encore garnie fausserait tout).
  // (2026-12-28, sa capture : une fiche renommée exigeait de repayer sa cabine) ni le NOM, ni le passage d un vêtement à un autre
  // ne changent ce que la cabine montre : seules les photos, les vues, ou une catégorie jusque-là exemptée comptent.
  function cabInchangee(){ var o = CAB.orig; return !!o && cabFace() === o.i && (photoDos() || '') === o.d && CAB.vues === o.v
    && (String(val('p-cat') || '') === o.c || (!!o.c && !CAB_EXEMPTE.test(o.c))); }
  // Déjà en boutique (livrée avec le site) : rien n est exigé, quoi qu on change dans la fiche.
  function cabEnBoutique(){ var t = CAB.t; return !!(t && t.livree && (t.livree.angles || []).length); }
  /* (2026-11-29, sa décision : « la cabine d'essayage ne devrait pas être obligatoire si on n'a pas de dos — juste ne pas
     rendre l'option disponible, la laisser grisée ») Sans photo du dos, rien n'est exigé (le pont et le serveur, lib-cabine.php,
     appliquent la même règle). */
  function cabSansDos(){ return !String(photoDos() || '').trim(); }
  // (2026-12-28, sa règle : « un minimum de 1 photo de face, le dos est optionnel ») La cabine peut se préparer dès qu il y a une
  // face ; sans dos elle reste FACULTATIVE (rien n est exigé pour enregistrer) et la boutique ne montre que la face.
  function cabPossible(){ var t = CAB && CAB.t; return !!(t && t.ok && t.requise && t.ouverte && cabFace().trim()); }
  // (2026-12-29, sa règle : « pour les ensembles, la cabine ne doit pas être obligatoire ») offerte, jamais exigée — comme le moteur et le serveur
  function cabEnsemble(){ return !!ENS || /^(ensemble|coordonne|set)s?$/i.test(String(val('p-cat') || '')); }
  function cabExigee(){ if (!CAB || cabSansDos() || cabEnsemble()) return false; var t = CAB.t; return !!(t && t.ok && t.requise && t.ouverte) && !cabEnBoutique() && !cabInchangee(); }
  function majCabine(force){
    if (!CAB) return;   // appelée par majFiche avant que la cabine soit posée (premier dessin)
    var k = cleCab();
    if (!force && k === CAB.cle) return;
    CAB.cle = k;
    if (!CAB.t) dessinerCabine();   // le squelette tout de suite : la place est prise avant la réponse
    clearTimeout(CAB_T);
    CAB_T = setTimeout(function(){
      var k0 = CAB.cle;
      CAB.charge = true; dessinerCabine();
      P.appeler('cabine:etat', { id: ID || '', face: cabFace(), dos: photoDos() || '', categorie: cabCategorie(), nom: String(val('p-nom') || '').trim(), type: cabType(), vues: CAB.vues }).then(function(t){
        if (k0 !== CAB.cle) return;   // les photos ont changé pendant la lecture : la lecture suivante fait foi
        CAB.charge = false; CAB.t = t || { ok: false, motif: 'cabine_injoignable' };
        dessinerCabine(); majFicheBientot(); cabReprendre(); cabCalquer();
      });
    }, 400);
  }
  /* (2026-12-28, sa demande : « corrige le fait que je doive toujours reconnaître les photos, c'est tannant ») PLUS D'ÉTAPE À PART : des
     photos absentes du registre du Studio (faites avant la cabine, retouchées ailleurs) y entrent toutes seules quand on LANCE la
     cabine, la confirmation du prix valant attestation (le serveur la note au nom de la personne ; cabineAttester). */
  // Un type choisi autrefois ne vaut que pour SA catégorie : elle change, il tombe, et la catégorie décide.
  function cabType(){ return CAB.type && CAB.orig && String(val('p-cat') || '') === CAB.orig.c ? CAB.type : ''; }
  function cabReconnues(){ var t = CAB.t; return !!(t && t.face && t.face.reconnue && t.dos && t.dos.reconnue); }
  function cabReconnaitre(){
    if (cabReconnues()) return Promise.resolve({ ok: true });
    return P.appeler('cabine:attester', { face: cabFace(), dos: photoDos() || '' });
  }
  /* (2026-12-27) LE DOS D'UNE FICHE IMPORTÉE : créée sans la cabine, elle ne dit pas quelle photo est le dos — son lot, oui. */
  function chercherDos(){
    if (!ID || CAB.dosDe === ID) return;
    CAB.dosDe = ID; CAB.dos = '';
    var id0 = ID;
    P.appeler('importphotos:cabineDos', String(ID)).then(function(r){ if (id0 === ID && r && r.ok && r.dos) { CAB.dos = r.dos; dessinerCabine(); } });
  }
  function prendreDos(){
    var u = CAB.dos, id0 = ID; if (!u || CAB.dosCours) return;
    CAB.dosCours = true; dessinerCabine();
    P.appeler('importphotos:cabineDos', String(ID), true).then(function(){
      CAB.dosCours = false;
      if (id0 !== ID) return;
      var k = Object.keys(VUES).filter(function(x){ return VUES[x] === u; })[0];
      if (!k) { dessinerCabine(); return; }
      if (modeStandard()) DOS_SRC = u;
      else if (k !== 'derriere') { var av = VUES.derriere; VUES.derriere = u; if (av) VUES[k] = av; else delete VUES[k]; }
      CAB.t = null; dessinerVues(); majCabine(true);
    });
  }
  function cabMontant(cr, us){ return szNombre(cr) + ' ' + szPl(cr, '${T("crédit")}', '${T("crédits")}') + ' (' + prixUS(us) + ')'; }
  // Ce qui manque, en une phrase — la même pour la carte et pour le refus d enregistrer.
  function raisonCabine(){
    var t = CAB.t; if (!cabExigee() || t.pret) return '';
    if (t.photosManquantes) return '${T("Cabine d’essayage requise (étape Photos).")}';
    if (t.identiques) return '${T("La photo du dos descend de la même photo que la face : choisissez une vraie photo du dos.")}';
    var enCours = (t.angles || []).some(function(a){ return a.etat === 'cours'; });
    if (enCours || CAB.enCours) return '${T("Cabine en préparation. Enregistrement disponible à la fin.")}';
    if (t.aFaire === 0 && cabRates().length) return '${T("Essayage non conforme. Reprenez-le avant d’enregistrer.")}';
    return (t.aFaire > 1 ? '${T("Préparez la cabine d’essayage avant d’enregistrer : {0} angles à faire, {1}.")}' : '${T("Préparez la cabine d’essayage avant d’enregistrer : {0} angle à faire, {1}.")}')
      .split('{0}').join(String(t.aFaire)).split('{1}').join(t.resteCredits != null ? cabMontant(t.resteCredits, t.resteDollars) : '…');
  }
  function dessinerCabine(){
    var z = document.getElementById('p-cab-carte'); if (!z) return;
    var t = CAB.t;
    var tete = function(etat, cl){ return '<div class="cab-tete"><b><span class="ic">👗</span> ${T("Cabine d’essayage")}</b><span class="cab-etat ' + (cl || '') + '">' + etat + '</span></div>'; };
    // Pas encore de réponse : un squelette de la MÊME hauteur pour un vêtement, rien pour le reste.
    if (!t) {
      if (!cabRequiseLocale()) { z.style.display = 'none'; z.innerHTML = ''; z.removeAttribute('data-h'); return; }
      z.style.display = '';
      var hs = tete('${T("Lecture…")}', 'att') + '<div class="cab-r"><span class="cab-sq"></span><span class="cab-sq c"></span></div><div class="pf-med-l"><button type="button" disabled><span class="ic">👗</span> ${T("Préparer la cabine")}</button></div>';
      if (z.getAttribute('data-h') !== hs) { z.setAttribute('data-h', hs); z.innerHTML = hs; }
      return;
    }
    if (t.ok && t.requise === false) { z.style.display = 'none'; z.innerHTML = ''; z.removeAttribute('data-h'); return; }
    z.style.display = '';
    var h;
    if (!t.ok) h = tete('${T("indisponible")}', 'err') + '<div class="cab-l">' + esc(expliquer(t)) + '</div>';
    else if (!t.ouverte) h = tete('${T("pas encore ouverte")}', '') + '<div class="cab-l">${T("Facultatif.")}</div>';
    else {
      var enCours = CAB.enCours || (t.angles || []).some(function(a){ return a.etat === 'cours'; });
      h = t.pret && CAB.calque.enCours ? tete('${T("⏳ calques en cours")} <span id="p-cal-pc">(' + calPourcent() + ' %)</span>', 'att')
        : t.pret ? tete(t.dejaPaye > 0 ? '${T("✓ prête · payé {0}")}'.split('{0}').join(prixUS(t.dejaPaye)) : '${T("✓ prête")}', 'ok')
        : tete(enCours ? '${T("⏳ en préparation")} <span id="p-cab-pc">(' + cabPourcent() + ' %)</span>' : '${T("à préparer")}', enCours ? 'att' : 'a');
      var sansDos = cabSansDos();
      var libre = sansDos || cabInchangee() || cabEnsemble();
      if (libre && !t.pret && !enCours) h = tete('${T("facultative")}', '');
      // Déjà en boutique : livrée avec le site, avant que l application ne prépare les cabines. On la montre, rien n est à payer.
      var liv = (!t.pret && !enCours && t.livree && (t.livree.angles || []).length) ? t.livree.angles : null, livH = '';
      if (liv) {
        livH = tete('${T("✓ en boutique")}', 'ok') + '<div class="cab-l">${T("Cabine en service.")}</div>'
          + '<div class="cab-v">' + liv.filter(function(a){ return a.image; }).map(function(a){
            var na = esc(CAB_ANGLES[a.angle] || a.angle);
            return '<figure><img tabindex="0" title="${T("Agrandir")}" src="' + esc(a.image) + '" alt="' + na + '"><figcaption><b><i>✓</i> ' + na + '</b></figcaption></figure>';
          }).join('') + '</div>';
        h = livH;
        if (z.getAttribute('data-h') !== h) { z.setAttribute('data-h', h); z.innerHTML = h; try { requestAnimationFrame(ajusterPhotos); } catch (e) {} }
        return;
      }
      // Sans dos : la cabine de face, jamais exigée. Un dos retrouvé dans l'importation est proposé d'abord.
      if (!t.pret && sansDos && !enCours) {
        chercherDos();
        if (CAB.dos && Object.keys(VUES).some(function(k){ return VUES[k] === CAB.dos; })) {
          h = tete('${T("facultative")}', '') + '<div class="cab-r"><img tabindex="0" title="${T("Agrandir")}" src="' + esc(CAB.dos) + '" alt="${T("Dos")}" style="height:3.4rem;border-radius:6px"><div class="cab-l">${T("Photo du dos trouvée dans l’importation.")}</div></div>'
            + '<div class="pf-med-l"><button type="button" id="p-cab-dos"' + (CAB.dosCours ? ' disabled' : '') + '><span class="ic">👗</span> ' + (CAB.dosCours ? '${T("Un instant…")}' : '${T("Utiliser cette photo de dos")}') + '</button></div>';
          if (z.getAttribute('data-h') !== h) { z.setAttribute('data-h', h); z.innerHTML = h; }
          var bd = document.getElementById('p-cab-dos'); if (bd) bd.onclick = prendreDos;
          return;
        }
      }
      if (!t.pret && libre && t.photosManquantes) {
        h = tete('${T("facultative")}', '') + '<div class="cab-l">' + (sansDos ? '${T("Ajoutez une photo principale (« sans mannequin » du Studio) pour préparer la cabine.")}' : '${T("Photo de face ou de dos manquante.")}') + '</div>';
        if (z.getAttribute('data-h') !== h) { z.setAttribute('data-h', h); z.innerHTML = h; }
        return;
      }
      if (t.photosManquantes) h += '<div class="cab-l cab-pb">${T("Il manque la face ou le dos : photos « sans mannequin » du Studio.")}</div>';
      else if (t.identiques) h += '<div class="cab-l cab-pb">${T("Le dos est la même photo que la face.")}</div>';
      if (sansDos) h += '<div class="cab-l">${T("Sans photo du dos : en boutique, la cabine montre la face seulement.")}</div>';
      // Les réglages : une rangée (sans dos, il n y a qu un angle : pas de choix à faire).
      // (2026-12-28, sa remarque : « type ici n a pas de raison, ça devrait se fier à la catégorie ») plus de choix du type : la catégorie décide
      if (!sansDos) h += '<div class="cab-r"><label class="cab-6"><input type="checkbox" id="p-cab-6"' + (CAB.vues === '6' ? ' checked' : '') + (CAB.enCours ? ' disabled' : '') + '> ${T("6 angles (+4 essais)")}</label></div>';
      // Les angles : seulement quand il y a un progrès à montrer.
      var ang = (t.angles || []).filter(function(a){ return a.exige || a.etat === 'reussi'; });
      ang = ang.filter(function(a){ return !a.image; });   // un angle qui a sa vignette porte déjà son nom et son état
      if (ang.some(function(a){ return a.etat; })) h += '<div class="cab-a">' + ang.map(function(a){
        var cl = a.etat === 'reussi' ? 'ok' : (a.etat === 'cours' ? 'cours' : (a.etat === 'rejete' ? 'rate' : ''));
        var ic = a.etat === 'reussi' ? '✓ ' : (a.etat === 'cours' ? '⏳ ' : (a.etat === 'rejete' ? '✗ ' : ''));
        return '<span class="' + cl + '">' + ic + esc(CAB_ANGLES[a.angle] || a.angle) + '</span>';
      }).join('') + '</div>';
      var vus = (t.angles || []).filter(function(a){ return a.image && (a.exige || a.etat === 'reussi'); });
      if (vus.length) h += '<div class="cab-v">' + vus.map(function(a){
        var na = esc(CAB_ANGLES[a.angle] || a.angle);
        return '<figure' + (a.etat === 'rejete' ? ' class="rate"' : '') + '><img tabindex="0" title="${T("Agrandir")}" src="' + esc(a.image) + '" alt="' + na + '"><figcaption>'
          + '<b>' + (a.etat === 'reussi' ? '<i>✓</i> ' : (a.etat === 'rejete' ? '<i>✗</i> ' : '')) + na + '</b>' + (a.etat === 'reussi' && !CAB.enCours ? ' <button type="button" class="cab-rej" data-angle="' + esc(a.angle) + '">${T("Rejeter")}</button>' : '')
          + '</figcaption></figure>';
      }).join('') + '</div>';
      if (t.pret) h += cabLigneCalques();
      else {
        cabRates().forEach(function(a){
          h += '<div class="cab-l cab-pb">' + '${T("✗ {0} : essayage raté — {1}")}'.split('{0}').join(esc(CAB_ANGLES[a.angle] || a.angle)).split('{1}').join(esc(a.motif === 'manuel' ? '${T("rejeté à la main")}' : (a.motif || '${T("rejeté")}')))
            + (a.payes >= 2 ? ' ' + '${T("(plus de reprise possible : changez de photos)")}' : '') + '</div>';
        });
        var rep = cabRates().filter(function(a){ return a.payes < 2; });
        if (rep.length && t.prixParEssai != null && t.aFaire === 0) h += '<div class="pf-med-l"><button type="button" id="p-cab-rep"' + (CAB.enCours ? ' disabled' : '') + '>'
          + '<span class="ic">↻</span> ' + '${T("Reprendre ({0})")}'.split('{0}').join(cabMontant(rep.length * t.creditsParEssai, rep.length * t.prixParEssai)) + '</button></div>';
        var peut = !CAB.enCours && t.aFaire > 0 && !t.photosManquantes && !t.identiques;
        // Le coût est DANS le bouton (plus de ligne « Reste : … » qui le répétait).
        if (t.aFaire > 0) h += '<div class="pf-med-l"><button type="button" id="p-cab-go"' + (peut ? '' : ' disabled') + '>'
          + (CAB.enCours ? '<span class="ic">⏳</span> ${T("Lancement…")}' : '<span class="ic">👗</span> ' + '${T("Préparer la cabine · {0}")}'.split('{0}').join(cabMontant(t.resteCredits || 0, t.resteDollars || 0))) + '</button>'
          + (t.dejaPaye > 0 ? '<span class="aide">' + '${T("déjà payé : {0}")}'.split('{0}').join(esc(prixUS(t.dejaPaye))) + '</span>' : '') + '</div>';
      }
    }
    // (le pourcentage avance seul, sans redessiner la carte : il ne compte pas comme un changement)
    var hk = h.replace(/\\(\\d+ %\\)/, '');
    if (z.getAttribute('data-h') === hk) return;   // rien de changé, rien de réécrit (voir majFiche)
    z.setAttribute('data-h', hk); z.innerHTML = h;
    // La carte change de hauteur : les cases photo se recalculent (sinon elles sortent de la carte).
    try { requestAnimationFrame(ajusterPhotos); } catch (e) {}
    var b = document.getElementById('p-cab-go'); if (b) b.onclick = preparerCabine;
    var br = document.getElementById('p-cab-rep'); if (br) br.onclick = reprendreCabine;
    Array.prototype.forEach.call(z.querySelectorAll('.cab-rej'), function(x){ x.onclick = function(){ rejeterCabine(x.getAttribute('data-angle')); }; });
    var c6 = document.getElementById('p-cab-6');
    if (c6) c6.onchange = function(){ CAB.vues = c6.checked ? '6' : 'fd'; majCabine(); };
  }
  // La vignette de la cabine, EN GRAND. Échap la ferme (le guet de la fenêtre retire le voile du dessus) ; les flèches passent d'un angle à l'autre.
  function agrandirCabine(im){
    var ims = [].slice.call(document.querySelectorAll('#p-cab-carte img')).map(function(x){ return { src: x.src, nom: x.alt }; });
    var i = [].indexOf.call(document.querySelectorAll('#p-cab-carte img'), im); if (i < 0) return;
    var v = document.createElement('div'); v.className = 'voile'; v.tabIndex = -1;
    v.innerHTML = '<div class="boite cz-b" role="dialog" aria-modal="true" aria-label="${T("Cabine d’essayage")}"><img alt=""><div class="cz-p"><b></b>'
      + (ims.length > 1 ? '<button type="button" data-cz="-1">${T("Précédente")}</button><button type="button" data-cz="1">${T("Suivante")}</button>' : '')
      + '<button type="button" data-cz="0">${T("Fermer")}</button></div></div>';
    function montrer(d){ i = (i + d + ims.length) % ims.length; var g = v.querySelector('img'); g.src = ims[i].src; g.alt = ims[i].nom; v.querySelector('.cz-p b').textContent = ims[i].nom; }
    v.onclick = function(ev){
      var b = ev.target.closest('[data-cz]'), d = b ? Number(b.getAttribute('data-cz')) : 0;
      if (d) montrer(d); else if (b || ev.target === v || ev.target.tagName === 'IMG') v.remove();
    };
    v.onkeydown = function(ev){ if (ims.length > 1 && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) { ev.preventDefault(); montrer(ev.key === 'ArrowLeft' ? -1 : 1); } };
    montrer(0); document.body.appendChild(v); v.querySelector('[data-cz="0"]').focus();
  }
  document.addEventListener('click', function(ev){ var im = ev.target.closest && ev.target.closest('#p-cab-carte img'); if (im) agrandirCabine(im); });
  document.addEventListener('keydown', function(ev){ if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('#p-cab-carte img')) { ev.preventDefault(); agrandirCabine(ev.target); } });
  function preparerCabine(){
    var t = CAB.t;
    if (!cabPossible() || t.pret || CAB.enCours) return;
    var aFaire = (t.angles || []).filter(function(a){ return a.exige && a.etat === 'a_faire'; }).map(function(a){ return a.angle; });
    if (!aFaire.length || t.prixParEssai == null) return;
    szConfirmer({ prudent: true, titre: '${T("Préparer la cabine d’essayage")}',
      texte: '${T("Essayage par The New Black, facturé une fois par angle.")}'
        + (cabSansDos() ? ' ' + '${T("Sans photo du dos : en boutique, la cabine montre la face seulement.")}' : CAB.vues === '6' ? '' : ' ' + '${T("Face et dos seulement : en boutique, le vêtement ne tournera pas.")}')
        + (cabReconnues() ? '' : ' ' + '${T("Je confirme que les photos montrent le vêtement seul.")}'),
      details: [['${T("Angles")}', aFaire.map(function(a){ return CAB_ANGLES[a] || a; }).join(' · ')],
        ['${T("Coût")}', cabMontant(t.resteCredits, t.resteDollars)],
        ['${T("Déjà payé pour ces photos")}', prixUS(t.dejaPaye || 0)]],
      oui: '${T("Lancer ({0})")}'.split('{0}').join(prixUS(t.resteDollars)) }).then(function(ok){
        if (!ok || CAB.enCours) return;
        CAB.enCours = true; dessinerCabine();
        var face = cabFace(), dos = photoDos() || '', prix = t.prixParEssai, refus = null;
        var suite = function(i){
          if (i >= aFaire.length || refus) {
            CAB.enCours = false;
            if (refus) dire(expliquer(refus), 'err'); else dire('${T("Essayages lancés — la cabine se prépare (environ une minute par angle).")}', 'bon');
            majCabine(true); cabSuivre();
            return;
          }
          P.appeler('cabine:essayer', { face: face, dos: dos, angle: aFaire[i], prixAnnonce: prix, produit: ID ? String(ID) : '', vues: CAB.vues }).then(function(r){
            if (r && r.ok && r.id && !r.deja) CAB.suivis[r.id] = aFaire[i];
            else if (!(r && r.ok)) refus = r || { motif: 'echec' };   // le premier refus ARRÊTE la suite : rien d autre ne part
            suite(i + 1);
          });
        };
        cabReconnaitre().then(function(r){
          if (r && r.ok) { suite(0); return; }
          CAB.enCours = false; dessinerCabine();   // rien n est parti, rien n est payé
          dire(r && r.motif === 'reserve_superadmin' ? '${T("Ces photos ne viennent pas du Studio de l’application : seul un administrateur général peut lancer leur cabine. Rien n’a été payé.")}' : expliquer(r), 'err');
        });
      });
  }
  /* (étape 4) LES CALQUES : la cabine prête, chaque essayage réussi est découpé (le vêtement seul) et recoloré sur la
     photo de CHAQUE couleur de l article — la couleur vendue. Au poste (le pont, assets/js/cabine.js), gratuit, sans
     rien demander ; une fois par jeu de photos. Une couleur dont la photo n est pas encore enregistrée attend
     l enregistrement (seules les photos publiées servent de référence). */
  function cabCouleurs(){
    var o = [{ face: cabFace(), dos: photoDos() || '' }];
    couleurs().slice(1).forEach(function(c){ var v = PARCOUL[c] || {}; o.push({ face: String(v.main || v.principale || ''), dos: '' }); });
    return o;
  }
  function cabCalquer(){
    // (2026-12-28) une fiche inchangée aussi : ses calques peuvent être à refaire (couleur), et c'est gratuit
    var t = CAB.t; if (!t || !t.ok || !t.ouverte || !t.pret || CAB.calque.enCours) return;
    var k = CAB.cle + '|' + JSON.stringify(cabCouleurs());
    if (CAB.calque.cle === k) return;
    /* (2026-12-28, << que ca ne se refasse pas a chaque ouverture >>) tout est deja decoupe : aucun appel, aucun traitement. */
    var DOS = { a120: 1, a180: 1, a240: 1 }, reste = 0;
    (t.angles || []).forEach(function(a){ if (a.etat === 'reussi') cabCouleurs().forEach(function(c){
      var ph = (DOS[a.angle] && c.dos) ? c.dos : c.face; if (/^https:/.test(ph) && !((t.calques || {})[a.angle] || {})[ph]) reste++; }); });
    if (!reste) { CAB.calque = { cle: k, enCours: false, r: null }; return; }
    CAB.calque = { cle: k, enCours: true, r: null, deb: Date.now(), n: reste }; dessinerCabine(); majOccupe();
    P.appeler('cabine:calquer', { face: cabFace(), dos: photoDos() || '', vues: CAB.vues, couleurs: cabCouleurs() }).then(function(r){
      CAB.calque.enCours = false; CAB.calque.r = r || { ok: false, motif: 'echec' };
      // tout est découpé : l'état se relit, et les vignettes deviennent celles de la boutique
      if (r && r.ok && r.faits && !((r.refus || []).length)) { CAB.calque.r = null; majCabine(true); }
      dessinerCabine();
    });
  }
  function cabLigneCalques(){
    var c = CAB.calque, t = CAB.t, n = 0;
    Object.keys((t && t.calques) || {}).forEach(function(a){ n += Object.keys(t.calques[a] || {}).length; });
    if (c.enCours) return '<div class="cab-l">${T("Calques : découpe et couleur en cours, au poste…")}</div>';
    var r = c.r; if (r && r.ok) n += r.faits || 0;
    var refus = (r && r.refus) || [];
    if (refus.some(function(x){ return x.motif === 'silhouette_absente'; })) return '<div class="cab-l">${T("Calques en attente de configuration.")}</div>';
    if (r && (!r.ok || refus.length)) return '<div class="cab-l">' + '${T("Calques : {0} faits, {1} en attente.")}'.split('{0}').join(String(n)).split('{1}').join(String(refus.length || 1)) + '</div>';
    return '';   // tout est prêt : la carte le dit déjà en tête
  }
  // (étape 3) Les angles exigés REJETÉS — par le serveur (image double, décalée) ou à la main.
  function cabRates(){ return ((CAB.t && CAB.t.angles) || []).filter(function(a){ return a.exige && a.etat === 'rejete'; }); }
  // Rejeter à la main : gratuit, ouvre UNE reprise (payante, demandée ensuite). Ce que le serveur ne voit pas : un
  // mauvais angle, un autre corps, un vêtement déformé.
  function rejeterCabine(angle){
    var t = CAB.t; if (!t || !t.empreintes || CAB.enCours) return;
    szConfirmer({ prudent: true, titre: '${T("Rejeter cet essayage")}',
      texte: '${T("L’essayage sera rejeté. Une reprise payante par angle.")}',
      details: [['${T("Angle")}', CAB_ANGLES[angle] || angle], ['${T("Coût de la reprise")}', t.prixParEssai != null ? cabMontant(t.creditsParEssai, t.prixParEssai) : '…']],
      oui: '${T("Rejeter")}' }).then(function(ok){
        if (!ok) return;
        P.appeler('cabine:rejeter', { face: t.empreintes.face, dos: t.empreintes.dos, angle: angle, motif: 'manuel' }).then(function(r){
          if (!(r && r.ok)) dire(expliquer(r || { motif: 'echec' }), 'err');
          majCabine(true);
        });
      });
  }
  function reprendreCabine(){
    var t = CAB.t; if (!cabPossible() || CAB.enCours || t.prixParEssai == null) return;
    var rep = cabRates().filter(function(a){ return a.payes < 2; }).map(function(a){ return a.angle; });
    if (!rep.length) return;
    szConfirmer({ prudent: true, titre: '${T("Reprendre les essayages ratés")}',
      texte: '${T("Reprise payante, une seule fois par angle.")}',
      details: [['${T("Angles")}', rep.map(function(a){ return CAB_ANGLES[a] || a; }).join(' · ')],
        ['${T("Coût")}', cabMontant(rep.length * t.creditsParEssai, rep.length * t.prixParEssai)]],
      oui: '${T("Reprendre ({0})")}'.split('{0}').join(prixUS(rep.length * t.prixParEssai)) }).then(function(ok){
        if (!ok || CAB.enCours) return;
        CAB.enCours = true; dessinerCabine();
        var face = cabFace(), dos = photoDos() || '', prix = t.prixParEssai, refus = null;
        var suite = function(i){
          if (i >= rep.length || refus) {
            CAB.enCours = false;
            if (refus) dire(expliquer(refus), 'err'); else dire('${T("Reprise lancée — la cabine se prépare (environ une minute par angle).")}', 'bon');
            majCabine(true); cabSuivre();
            return;
          }
          P.appeler('cabine:essayer', { face: face, dos: dos, angle: rep[i], prixAnnonce: prix, produit: ID ? String(ID) : '', vues: CAB.vues, reprise: true }).then(function(r){
            if (r && r.ok && r.id && !r.deja) CAB.suivis[r.id] = rep[i];
            else if (!(r && r.ok)) refus = r || { motif: 'echec' };
            suite(i + 1);
          });
        };
        suite(0);
      });
  }
  // Les essayages « en cours » du tableau (lancés ici, ou sur un autre poste) sont suivis jusqu à leur fin.
  /* (2026-12-27, sa demande : « on devrait voir en préparation (45 %) » et « Enregistrer devrait être grisé pendant la
     préparation ou la génération ») LE POURCENTAGE : The New Black ne dit pas où il en est ; on compte les angles finis et,
     pour ceux qui tournent, le temps écoulé sur la durée habituelle (75 s), sans jamais dépasser 95 % avant la vraie fin. */
  var CAB_DEB = {};
  function part(debut, duree){ return Math.max(0, Math.min(0.95, (Date.now() - debut) / duree)); }
  function cabPourcent(){
    var l = ((CAB.t && CAB.t.angles) || []).filter(function(a){ return a.exige || a.etat === 'cours'; }), s = 0;
    l.forEach(function(a){
      if (a.etat === 'reussi') { s += 1; return; }
      if (a.etat !== 'cours') return;
      var k = a.tnb || a.angle; if (!CAB_DEB[k]) CAB_DEB[k] = Date.now() - (a.ecoule || 0) * 1000;
      s += part(CAB_DEB[k], 75000);
    });
    return l.length ? Math.round(100 * s / l.length) : 0;
  }
  /* ENREGISTRER GRISÉ tant qu une génération tourne pour cette fiche (cabine, fibre, 3D, vidéo). Au bout de 15 minutes sans
     fin, il se rouvre : un service en panne ne bloque pas la fiche. */
  var OCC_DEB = 0, OCC_GRIS = false, FIBRE_DEB = 0;
  function calPourcent(){ var c = CAB.calque || {}; return c.deb ? Math.round(100 * part(c.deb, 8000 * (c.n || 1))) : 0; }
  /* (2026-12-28, sa demande : << quand quelque chose est en traitement, il doit etre clairement indique dans le suivi >>) CE QUI
     TOURNE, nomme, avec son pourcentage quand on le connait : le volet << Suivi >> ne dit << Prete a enregistrer >> qu a la fin. */
  function travaux(){
    var l = [];
    if (CAB && CAB.t && CAB.t.pret && CAB.calque.enCours) l.push(['${T("Cabine : calques")}', 'cal']);
    else if (CAB && (CAB.enCours || CAB.dosCours || ((CAB.t && CAB.t.angles) || []).some(function(a){ return a.etat === 'cours'; }))) l.push(['${T("Cabine : essayages")}', 'cab']);
    if (FIBRE_OCC) l.push(['${T("Gros plan de la fibre")}', 'fib']);
    if (PLIE && PLIE.occ) l.push(['${T("Vêtement plié")}', 'plie']);
    if (G3D && G3D.enCours) l.push(['${T("Aperçu 3D")}', '']);
    if (VIDIA && VIDIA.etat === 'en_cours') l.push(['${T("Vidéo")}', '']);
    return l;
  }
  function pliePourcent(){ return PLIE && PLIE.deb ? Math.round(100 * part(PLIE.deb, 60000)) : 0; }
  function travPourcent(k){ return k === 'plie' ? pliePourcent() : k === 'cal' ? calPourcent() : k === 'cab' ? cabPourcent() : (k === 'fib' && FIBRE_DEB) ? Math.round(100 * part(FIBRE_DEB, 25000)) : 0; }
  var TRAV_VU = '';
  function occupee(){
    if (CAB && (CAB.enCours || CAB.dosCours || CAB.calque.enCours || ((CAB.t && CAB.t.angles) || []).some(function(a){ return a.etat === 'cours'; }))) return '${T("Cabine en préparation. Enregistrement disponible à la fin.")}';
    if (FIBRE_OCC) return '${T("Gros plan en cours. Enregistrement disponible à la fin.")}';
    if (PLIE && PLIE.occ) return '${T("Vêtement plié en cours. Enregistrement disponible à la fin.")}';
    if (G3D && G3D.enCours) return '${T("L’aperçu 3D se génère : l’enregistrement s’ouvre dès qu’il est fini.")}';
    if (VIDIA && VIDIA.etat === 'en_cours') return '${T("La vidéo se génère : l’enregistrement s’ouvre dès qu’elle est finie.")}';
    return '';
  }
  function attenteEnr(){
    var r = occupee();
    if (!r) OCC_DEB = 0; else if (!OCC_DEB) OCC_DEB = Date.now();
    return r && Date.now() - OCC_DEB < 900000 ? r : '';
  }
  function majOccupe(){
    var r = attenteEnr();
    if (r) { if (!bEnr.disabled) { bEnr.disabled = true; OCC_GRIS = true; } if (OCC_GRIS) bEnr.title = r; }
    else if (OCC_GRIS) { OCC_GRIS = false; bEnr.disabled = false; bEnr.title = ''; }
    var tv = r ? travaux().map(function(x){ return x[1] + x[0]; }).join() : '';
    if (tv !== TRAV_VU) { TRAV_VU = tv; majFiche(); }
    document.querySelectorAll('[data-trav]').forEach(function(e){ e.textContent = travPourcent(e.getAttribute('data-trav')) + ' %'; });
    var pl = document.getElementById('p-cal-pc'); if (pl) pl.textContent = '(' + calPourcent() + ' %)';
    var pc = document.getElementById('p-cab-pc'); if (pc) pc.textContent = '(' + cabPourcent() + ' %)';
    var pp = document.getElementById('p-plie-pc'); if (pp) pp.textContent = '(' + pliePourcent() + ' %)';
    if (!FIBRE_OCC) FIBRE_DEB = 0; else if (!FIBRE_DEB) FIBRE_DEB = Date.now();
    var pf = document.getElementById('p-fibre-pc'); if (pf && FIBRE_DEB) pf.textContent = '(' + Math.round(100 * part(FIBRE_DEB, 25000)) + ' %)';
  }
  setInterval(majOccupe, 500);
  function cabReprendre(){
    var t = CAB.t; if (!t || !t.ok || !t.angles) return;
    t.angles.forEach(function(a){ if (a.etat === 'cours' && a.tnb) CAB.suivis[a.tnb] = a.angle; });
    cabSuivre();
  }
  function cabSuivre(){
    if (CAB.minuterie || !Object.keys(CAB.suivis).length) return;
    CAB.minuterie = setTimeout(function(){
      var ids = Object.keys(CAB.suivis), fini = 0, n = ids.length;
      ids.forEach(function(id){
        P.appeler('cabine:suivre', { id: id }).then(function(r){
          if (r && r.termine) { delete CAB.suivis[id]; fini++; }
          if (r && r.rate && r.rate.rejete) dire('${T("Essayage non conforme, rejeté automatiquement. Reprise possible.")}', 'err');
          if (--n > 0) return;
          CAB.minuterie = null;
          if (fini) majCabine(true);
          cabSuivre();
        });
      });
    }, 4000);
  }

  function brancher(){
    document.getElementById('corps').addEventListener('click', function(ev){
      var x = ev.target.closest('[data-coulretire]');
      if (x) { retirerCouleur(x.getAttribute('data-coulretire')); return; }
      // Les TAILLES restent des jetons a bascule ; les COULEURS sont une liste
      // qu on alimente par la recherche, donc leurs jetons ne basculent plus.
      var j = ev.target.closest('#p-tailles .jeton');
      if (j) j.classList.toggle('on');
    });
    ['p-prix', 'p-cout', 'p-solde'].forEach(function(i){
      var e = document.getElementById(i); if (!e) return;
      e.onfocus = function(){ argentFocus(this); };
      e.onblur  = function(){ argentBlur(this); this.classList.remove('manque'); };
      e.oninput = majMarge;
    });
    /* (2026-11-26, l'essai de la Chemise Walla : 135 $ -> 150 $, le solde resté à 67,50 $ faisait passer le rabais de
       50 % à 55 % sans qu'on le veuille.) Quand le PRIX change et qu'un prix soldé existe, on propose de garder le
       POURCENTAGE ou le MONTANT soldé. Rien n'est changé sans un clic. */
    (function(){
      var ep = document.getElementById('p-prix'), zg = document.getElementById('p-garde');
      if (!ep || !zg) return;
      var avant = null;
      ep.addEventListener('focus', function(){ avant = argentNombre(val('p-prix')) || 0; zg.hidden = true; });
      ep.addEventListener('blur', function(){
        var p0 = avant, p1 = argentNombre(val('p-prix')) || 0, s = argentNombre(val('p-solde')) || 0;
        avant = null;
        if (!p0 || !p1 || !s || p0 === p1 || s >= p0) { zg.hidden = true; return; }
        var pc0 = Math.round((1 - s / p0) * 100), pc1 = Math.round((1 - s / p1) * 100);
        if (pc0 === pc1) { zg.hidden = true; return; }
        var s1 = +(p1 * (1 - pc0 / 100)).toFixed(2);
        zg.innerHTML = '<span>' + '${T("Le rabais passe de {0} % à {1} %.")}'.split('{0}').join(pc0).split('{1}').join(pc1) + '</span>'
          + '<button type="button" data-garde="pct">' + '${T("Garder {0} %")}'.split('{0}').join(pc0) + ' (' + esc(szArgent(s1)) + ')</button>'
          + '<button type="button" data-garde="mnt">' + '${T("Garder {0}")}'.split('{0}').join(esc(szArgent(s))) + '</button>';
        zg.hidden = false;
        zg.onclick = function(ev){
          var b = ev.target.closest && ev.target.closest('[data-garde]'); if (!b) return;
          if (b.getAttribute('data-garde') === 'pct') poser('p-solde', szArgentChamp(s1));
          zg.hidden = true; majMarge();
        };
      });
    })();
    ['p-nom', 'p-cat', 'p-poids'].forEach(function(i){
      var e = document.getElementById(i);
      if (e) e.oninput = e.onchange = function(){ this.classList.remove('manque'); Assist.fil(); majNom(); };
    });
    var nm = document.getElementById('p-nom');
    if (nm) nm.setAttribute('maxlength', '70');
    majNom();
    var bIa = document.getElementById('p-ia');
    if (bIa) bIa.onclick = rediger;
    var bIa2 = document.getElementById('p-ia-photo');
    // (2026-11-24, sa demande) Une fiche DÉJÀ créée n'a pas ce bouton à l'étape Photos (il reste à l'étape 2, sous la description).
    if (bIa2 && ID) bIa2.remove();
    else if (bIa2) bIa2.onclick = rediger;
    var tons = document.getElementById('p-ia-ton');
    if (tons) tons.onclick = function(ev){
      var b = ev.target.closest && ev.target.closest('[data-ton]'); if (!b) return;
      tons.querySelectorAll('[data-ton]').forEach(function(x){ if (x.classList) x.classList.toggle('on', x === b); });
    };
    var sw = document.getElementById('p-solde-on');
    if (sw) sw.onchange = function(){
      if (!this.checked) { var so = document.getElementById('p-solde'); if (so && so.value) { so.value = ''; so.dispatchEvent(new Event('input', { bubbles: true })); } }
      majMarge();
    };
    pucer('p-genre'); pucer('p-age');
    var cmx = document.getElementById('p-compo-mixte');
    if (cmx) cmx.onclick = function(){
      // ⚠ une DONNÉE (la fiche est écrite en français, comme l'analyse des fibres) : jamais traduite, d'où l'assemblage
      poser('p-compo', ['100', '%', 'Fibres', 'Mixtes'].join(' '));
      var cc = document.getElementById('p-compo'); if (cc) cc.dispatchEvent(new Event('input', { bubbles: true }));
      majCompo();
    };
    var pDir = document.getElementById('p-direct'), pAnt = document.getElementById('p-anticipe');
    var majDirect = function(){
      if (!pDir || !pAnt) return;
      if (pDir.checked) pAnt.checked = false;
      pAnt.disabled = pDir.checked;
      var pu = document.getElementById('p-publie'); if (pu) pu.disabled = pDir.checked;
    };
    if (pDir) pDir.addEventListener('change', majDirect);
    if (pAnt) pAnt.addEventListener('change', function(){ if (pAnt.checked && pDir) { pDir.checked = false; majDirect(); } });
    window.__pfMajDirect = majDirect;
    /* (8.27.0) Précommande : la date et le plafond ne servent que l'interrupteur allumé ; la ligne d'état dit combien
       de pièces sont déjà PROMISES (variantes sous zéro) — c'est ce que la prochaine réception servira d'abord. */
    var majPreco = function(){
      var on = coché('p-preco');
      ['p-preco-date', 'p-preco-max', 'p-preco-23'].forEach(function(i){ var e = document.getElementById(i); if (e) e.disabled = !on; });
      var et = document.getElementById('p-preco-etat'); if (!et) return;
      var promis = 0;
      Object.keys(STOCK || {}).forEach(function(k){ var n = parseInt(STOCK[k], 10) || 0; if (n < 0) promis -= n; });
      et.textContent = promis > 0
        ? '${T("Précommandes en attente : {0}.")}'.replace('{0}', String(promis))
        : (on ? '${T("Aucune précommande.")}' : '');
    };
    var pcEl = document.getElementById('p-preco'); if (pcEl) pcEl.addEventListener('change', majPreco);
    window.__pfMajPreco = majPreco;
    majPreco();
    var majSm = function(){ var e = document.getElementById('p-sm-etat'); if (e) e.disabled = !coché('p-sm'); };
    var smEl = document.getElementById('p-sm'); if (smEl) smEl.addEventListener('change', majSm);
    window.__pfMajSm = majSm;
    majSm();
    majIa();
    // Le SKU suit la categorie — sauf sur une fiche existante, dont le code est
    // deja attribue : le recalculer lui en donnerait un autre a chaque ouverture.
    // ⚠ CHANGER L UNITE NE CHANGE PAS LE POIDS. Passer de « 350 g » a « kg »
    // doit donner « 0.35 », pas « 350 kg ». Sans cette conversion, on croit
    // corriger une unite et l on multiplie le poids par mille — les frais
    // d expedition suivent.
    var uni = document.getElementById('p-unite');
    if (uni) {
      uni.dataset.prec = uni.value;
      uni.onchange = function(){
        var v = parseFloat(val('p-poids')) || 0;
        if (v > 0) {
          var kg = enKg(v, this.dataset.prec || 'g');
          var n = (this.value === 'kg') ? kg : (this.value === 'lb') ? kg / 0.45359237 : kg * 1000;
          poser('p-poids', String(Math.round(n * 1000) / 1000));
        }
        this.dataset.prec = this.value;
      };
    }
    // ⚠ « VENTE FINALE » (1) ET « LIQUIDATION » (3) RETIRENT L ETIQUETTE, pas
    // « aucun retour » (4) : ce dernier bloque les retours sans etre un mode de
    // solde, et son etiquette marketing reste donc legitime. Confondre les trois
    // aurait efface une etiquette voulue.
    // ⚠ LE CHAMP « RETOURS » EST UN MIROIR DE LA CONSEQUENCE, PAS UN 2e REGLAGE.
    // Sur liquidation ou vente finale, il affiche << Aucun retour >>, se grise et
    // se desactive : ces regimes excluent deja les retours par finalSale et
    // liquidation, que la boutique lit depuis toujours.
    // ⚠ ET noReturn N EST PAS FORCE A VRAI POUR AUTANT. Il ne vaut vrai que
    // dans le cas << normal + aucun retour >>, exactement comme avant : l ecrire
    // aussi pour la liquidation reecrirait des donnees que personne n a demande
    // de changer, et la colonne aucun_retour de l export CSV s en trouverait
    // modifiee sur tout le catalogue. Ce qui change, c est ce qu on MONTRE.
    var reg = document.getElementById('p-regime');
    var ret = document.getElementById('p-retours');
    if (reg) reg.onchange = majRegime;
    if (ret) ret.onchange = majRegime;
    majRegime();
    var cat = document.getElementById('p-cat');
    if (cat) cat.addEventListener('change', function(){ majSku(); suivreModePhotos(); dessinerVues(); majTaillesSection(); });
    var rab = document.getElementById('p-rabais');
    if (rab) rab.addEventListener('click', function(ev){
      var b = ev.target.closest('[data-pct]'); if (!b || b.disabled) return;
      var pr = argentNombre(val('p-prix')) || 0;
      if (!pr) return;
      // ⚠ RECLIQUER SUR LE RABAIS ACTIF LE RETIRE. Sans cela, il fallait vider le
      // champ a la main pour revenir au plein prix — et l on garde un solde qu on
      // ne voulait plus, sans s en apercevoir.
      if (b.classList.contains('on')) { poser('p-solde', ''); majMarge(); return; }
      poser('p-solde', szArgentChamp(pr * (1 - parseInt(b.getAttribute('data-pct'), 10) / 100)));
      majMarge();
    });
    document.getElementById('corps').addEventListener('click', function(ev){
      // ⚠ LA PASTILLE DE RETRAIT SE TESTE AVANT LE CADRE QUI LA PORTE. Elle est
      // DANS la vignette : chercher le cadre d abord aurait rouvert le selecteur
      // au moment ou l on voulait retirer la photo.
      if (ev.target.closest('#p-vider')) {
        IMAGE = ''; montrerImage(''); majIa(); dire('');
        return;
      }
      var vmb = ev.target.closest('[data-vmenu]');
      if (vmb) {
        var lst = vmb.parentNode.querySelector('.vmenu-l'), ouvert = lst && !lst.hidden;
        Array.prototype.forEach.call(document.querySelectorAll('#p-vues .vmenu-l'), function(x){ x.hidden = true; });
        if (lst && !ouvert) { lst.hidden = false; var b0 = lst.querySelector('button:not([disabled])'); if (b0) b0.focus(); }
        return;
      }
      if (!ev.target.closest('.vmenu-l')) Array.prototype.forEach.call(document.querySelectorAll('#p-vues .vmenu-l'), function(x){ x.hidden = true; });
      if (ev.target.closest('#p-detourer')) { ouvrirDetourage(); return; }
      if (ev.target.closest('#p-fibre-gen')) { genererFibre(); return; }
      if (ev.target.closest('#p-plie-gen')) { genererPlie(false); return; }
      if (ev.target.closest('#p-plie-cadre')) { if (PLIE.decoupe) ouvrirPlie(); else genererPlie(true); return; }
      if (ev.target.closest('#p-fibre-x')) { FIBRE = ''; dessinerFibre(); return; }
      if (ev.target.closest('#p-ens-bloc') && gesteEns(ev)) return;
      if (ev.target.closest('#p-studio')) { ouvrirStudio(); return; }
      if (ev.target.closest('#p-corr')) { ouvrirRefaire(); return; }
      if (ev.target.closest('#p-studio-placer')) { placerPrevues(); return; }
      if (ev.target.closest('#p-cv-gen')) { genererVariantes(); return; }
      if (ev.target.closest('#p-vign')) {
        choisirPhoto(function(ds){ IMAGE = ds[0]; montrerImage(IMAGE); majIa(); });
        return;
      }
      var c = ev.target.closest('[data-vue]');
      if (c && modeStandard() && c.getAttribute('data-vue') === cleDos() && cleDos()) {
        // La case Dos PLEINE du mode simple : une seule photo, qui remplace le dos.
        var kr = c.getAttribute('data-vue');
        choisirPhoto(function(ds){ VUES[kr] = ds[0]; DOS_SRC = ds[0]; dessinerVues(); }, false);
        return;
      }
      if (c && c.getAttribute('data-vue') === '__dos__') {
        // La case Dos du mode simple : la photo prend une case libre ET devient le dos.
        choisirPhoto(function(ds){
          var kd = ajouterLibre(ds[0]);
          if (!kd) { dire('Maximum ' + MAX_PHOTOS + ' ${T("photos supplémentaires —")} ${T("retirez-en une pour ajouter le dos.")}', 'att'); return; }
          DOS_SRC = ds[0]; dessinerVues();
        }, false);
        return;
      }
      if (c) {
        var k = c.getAttribute('data-vue');
        // Les cases NOMMEES (angles) prennent une photo chacune ; les cases
        // LIBRES du mode manuel se remplissent en serie.
        var libre = k.indexOf('libre') === 0;
        choisirPhoto(function(ds){
          if (!libre) { VUES[k] = ds[0]; dessinerVues(); return; }
          // Les cases VIDES reçoivent les photos — celle qu on a cliquée d abord, puis les autres dans l ordre
          // (les cases peuvent avoir des trous depuis le glisser-déposer : compter les pleines écraserait).
          var places = [];
          if (!VUES[k]) places.push(k);
          for (var ip = 1; ip <= MAX_PHOTOS; ip++) { if (!VUES['libre' + ip] && ('libre' + ip) !== k) places.push('libre' + ip); }
          var place = places.length;
          if (ds.length > place) {
            dire('Maximum ' + MAX_PHOTOS + ' ${T("photos supplémentaires —")} '
              + (ds.length - place) + ' ' + szPl(ds.length - place, '${T("ignorée.")}', '${T("ignorées.")}'), 'att');
          }
          ds.slice(0, place).forEach(function(d, i){ VUES[places[i]] = d; });
          dessinerVues();
        }, libre);
        return;
      }
      var x = ev.target.closest('[data-vuex]');
      if (x) { var kx = x.getAttribute('data-vuex'); if (DOS_SRC && VUES[kx] === DOS_SRC) DOS_SRC = ''; delete VUES[kx]; dessinerVues(); return; }
      var dp = ev.target.closest('[data-depl]');
      if (dp) { deplacerAuClavier(dp.getAttribute('data-cle'), dp.getAttribute('data-depl')); return; }
      var af = ev.target.closest('[data-afibre]');
      if (af) {
        var kf = af.getAttribute('data-afibre'), sf = VUES[kf] || '';
        if (!sf) return;
        var ancienne = FIBRE;
        FIBRE = sf; delete VUES[kf];
        // (le dos envoyé en fibre perd sa marque : la ligne suivante s'en charge)
        if (DOS_SRC === sf) DOS_SRC = '';
        dessinerVues(); dessinerFibre(); dessinerPlie();
        dire(ancienne ? '${T("Photo placée dans « Fibre agrandie ».")}'
          : '${T("Photo placée dans « Fibre agrandie ».")}', 'bon');
        return;
      }
      if (ev.target.closest('[data-dosnon]')) { DOS_SRC = ''; dessinerVues(); dire('${T("La photo redevient une photo supplémentaire.")}', 'bon'); return; }
      var xd = ev.target.closest('[data-vuedos]');
      if (xd) {
        var sd = VUES[xd.getAttribute('data-vuedos')] || '';
        DOS_SRC = (sd && sd !== DOS_SRC) ? sd : '';
        dessinerVues();
        return;
      }
      var p = ev.target.closest('[data-coul]');
      if (p) {
        var n = p.getAttribute('data-coul');
        // ⚠ « main », JAMAIS « principale » : la boutique lit main (et les clés
        // d’angle) dans colorVariants. La fenêtre a déposé sous « principale »
        // de 1.40.1 à 1.43.0 — des photos enregistrées que la boutique
        // n’affichait jamais. Le pont traduit encore l’ancienne clé, mais plus
        // personne ne doit l’écrire.
        choisirPhoto(function(ds){
          PARCOUL[n] = PARCOUL[n] || {};
          PARCOUL[n].main = ds[0];
          delete PARCOUL[n].principale;
          dessinerVues();
        });
        return;
      }
      var px = ev.target.closest('[data-coulx]');
      if (px) { delete PARCOUL[px.getAttribute('data-coulx')]; dessinerVues(); }
    });
    var ca = document.getElementById('p-coul-add');
    if (ca) ca.onclick = function(){ ajouterCouleur(); };
    var cd = document.getElementById('p-coul-det');
    if (cd) cd.onclick = function(){ detecterCouleur(cd); };
    var cl = document.getElementById('p-coul-libre');
    if (cl) {
      cl.oninput = function(){ chercher(this.value); };
      cl.onkeydown = function(ev){
        if (ev.key === 'ArrowDown') { ev.preventDefault(); viser(1); return; }
        if (ev.key === 'ArrowUp')   { ev.preventDefault(); viser(-1); return; }
        if (ev.key === 'Escape')    { if (SUG.length) { ev.stopPropagation(); cacherSug(); } return; }
        if (ev.key === 'Enter') {
          ev.preventDefault();
          // Entree prend la suggestion visee si elle existe, la saisie sinon :
          // c est ce qui permet d ajouter une couleur qui n est pas au catalogue.
          ajouterCouleur(SUG.length && SUGi >= 0 ? SUG[SUGi].nom : null);
        }
      };
      cl.onblur = function(){ setTimeout(cacherSug, 160); };
    }
    var zs = document.getElementById('p-coul-sug');
    if (zs) zs.addEventListener('mousedown', function(ev){
      var e = ev.target.closest('[data-sug]'); if (!e) return;
      ev.preventDefault(); ajouterCouleur(e.getAttribute('data-sug'));
    });
  }

  // ⚠ La marge se calcule sur le prix REELLEMENT paye : un solde actif remplace
  // le prix de vente. L afficher sur le prix barre donnerait une marge que
  // personne n encaisse.
  // Le prochain code libre pour la categorie choisie. "configure: false" veut
  // dire qu aucun prefixe n est defini pour cette categorie : on le DIT, au lieu
  // de laisser un champ vide qui ressemble a un chargement qui n arrive jamais.
  function majSku(){
    var c = val('p-cat');
    if (!c) { poser('p-sku', ''); return; }
    var e = document.getElementById('p-sku');
    if (e) e.placeholder = '${T("calcul du code…")}';
    P.appeler('produit:sku', c, ID || '').then(function(r){
      if (!e) return;
      // ⚠ UN ECHEC NE DOIT PAS VIDER LE CHAMP EN SILENCE. C est ce que je faisais :
      // le code n apparaissait pas et rien ne disait pourquoi — coquille trop
      // ancienne pour connaitre l operation, droit refuse, ou simplement aucun
      // prefixe configure. Trois causes, un seul symptome, aucun message.
      if (!r || !r.ok) {
        poser('p-sku', '');
        e.placeholder = '${T("code indisponible")}';
        dire('${T("Code (SKU) :")} ' + expliquer(r), 'att');
        return;
      }
      poser('p-sku', r.sku);
      e.placeholder = r.configure ? '' : '${T("aucun code configuré pour cette catégorie")}';
      if (!r.configure) {
        dire('${T("Aucun préfixe de code n’est configuré pour cette catégorie — voyez Inventaire → Catégories.")}', 'att');
      } else { dire(''); }
    });
  }

  function majNom(){
    /* (2026-10-26) Le compteur du NOM (70 au plus) se lit dans SON étiquette : il était posé dans celle de la
       Description, et ne suivait pas la fiche ouverte. */
    var e = document.getElementById('p-nom'), z = document.querySelector('label[for="p-nom"]');
    if (e && z && z.setAttribute) z.setAttribute('data-cpt', (e.value || '').length + '/70');
  }

  // ⚠ AU NIVEAU DU MODULE, PAS DANS brancher. Elle etait imbriquee dans
  // brancher(), donc invisible depuis la reprise d un brouillon : l appeler de
  // la aurait leve une erreur, et le champ des retours serait reste modifiable
  // sur une fiche en vente finale.
  // ⚠ LE CHAMP « RETOURS » EST UN MIROIR DE LA CONSEQUENCE, PAS UN 2e REGLAGE.
  // Sur liquidation ou vente finale, il affiche << Aucun retour >>, se grise et
  // se desactive : ces regimes excluent deja les retours par finalSale et
  // liquidation, que la boutique lit depuis toujours.
  // ⚠ ET noReturn N EST PAS FORCE A VRAI POUR AUTANT (voir pont.js) : il ne
  // vaut vrai que dans le cas << normal + aucun retour >>, exactement comme
  // avant. Ce qui change ici est ce qu on MONTRE, pas ce qu on ecrit.
  function majRegime(){
    var reg = document.getElementById('p-regime');
    var ret = document.getElementById('p-retours');
    var impose = !!reg && reg.value !== 'normal';
    if (impose) { var t = document.getElementById('p-etiq'); if (t) t.value = ''; }
    if (ret) {
      if (impose) {
        // On garde le choix precedent : revenir a << Normal >> doit rendre ce qui
        // avait ete pose, pas un defaut arbitraire.
        if (!ret.disabled) ret.dataset.avant = ret.value;
        ret.value = 'aucun';
        ret.disabled = true;
        ret.style.opacity = '.55';
        ret.style.cursor = 'not-allowed';
      } else {
        if (ret.disabled && ret.dataset.avant) ret.value = ret.dataset.avant;
        ret.disabled = false;
        ret.style.opacity = '';
        ret.style.cursor = '';
      }
    }
    majMarge();
  }

  // Le bouton de redaction n a de sens qu avec une photo : le service regarde
  // le vetement. On le DIT plutot que de laisser cliquer pour rien.
  function majIa(){
    var pret = !!IMAGE;
    // (2026-11-22) Le bouton de l'étape Photos suit le même état que celui de l'étape 2.
    ['p-ia', 'p-ia-photo'].forEach(function(id){ var e = document.getElementById(id); if (e) e.disabled = !pret; });
    // ⚠ L explication passe par l INFOBULLE, pas par une ligne sous le bouton.
    // Une phrase d aide permanente occupe la place du formulaire pour dire une
    // chose qu on n a besoin de lire qu une fois.

  }

  function rediger(ev){
    var b = document.getElementById('p-ia');
    // (2026-11-22) Lancée depuis l'étape Photos : après « Approuver », on montre l'étape 2 où le texte vient de se poser.
    var depuisPhotos = !!(ev && ev.currentTarget && ev.currentTarget.id === 'p-ia-photo');
    var b2 = document.getElementById('p-ia-photo');
    var occupe = function(oui){ if (b) b.disabled = oui; if (b2) b2.disabled = oui; };
    occupe(true); dire('${T("Rédaction en cours…")}');
    var cat = (CTX.categories.find(function(c){ return c.cle === val('p-cat'); }) || {}).libelle || '';
    var cNom = document.getElementById('p-ia-nom');
    var avecNom = !!(cNom && cNom.checked);
    var ancienNom = val('p-nom');
    P.appeler('produit:decrire', {
      id: ID || '', nom: ancienNom, categorie: cat, couleurs: couleurs(), imageDataUrl: IMAGE, avecNom: avecNom,
      ton: ((document.querySelector('#p-ia-ton .on') || {}).getAttribute ? document.querySelector('#p-ia-ton .on').getAttribute('data-ton') : 'chaleureux')
    }).then(function(r){
      occupe(false);
      if (!r || !r.ok) { dire(expliquer(r) + (r && r.detail ? ' — ' + r.detail : ''), 'err'); return; }
      /* (2026-11-04) La consigne interdit les noms de fibre ; le site redemande une fois. S il en reste, on le dit. */
      var resteF = (r.fibres && r.fibres.length) ? ' ${T("Le texte nomme encore")} ' + guillemets(r.fibres) + ' ${T("— retirez-le, ou inscrivez la composition.")}' : '';
      /* (2026-11-22, sa demande : « on doit pouvoir réviser et approuver avant la création ») La proposition ne s écrit
         plus d elle-même dans la fiche : elle s ouvre dans la boîte de révision (reviserIa). */
      /* (2026-12-01, constat) Les anglicismes restés après la seconde demande : la fenêtre le dit aussi, avant d approuver. */
      if (r.anglicismes && r.anglicismes.length) resteF += ' ${T("Anglicismes à remplacer :")} ' + guillemets(r.anglicismes) + '.';
      if (r.nomPris) resteF += ' ' + MOTIFS.nom_pris;
      reviserIa(r, avecNom, ancienNom, resteF, depuisPhotos);
    });
  }

  /* ══ LA RÉVISION DE LA PROPOSITION DE L IA (2026-11-22, sa demande : « fiches produit rédigées par l IA — on doit
     pouvoir réviser et approuver avant la création ») ═══════════════════════════════════════════════════════════
     Le nom et la description proposés s ouvrent dans une boîte, éditables. « Approuver et appliquer » les pose dans
     la fiche — qui ne sera créée qu à « Enregistrer », comme toujours ; « Rejeter » (ou Échap) ne touche à rien.
     L ancien nom et le début de l ancienne description restent sous les yeux : un texte tapé avec soin ne disparaît
     pas sans qu on l ait vu. */
  function reviserIa(r, avecNom, ancienNom, resteF, depuisPhotos){
    var ancDesc = val('p-desc') || '';
    var v = document.createElement('div');
    v.className = 'szbr-voile';
    v.innerHTML = '<div class="szbr-boite pf-rev" role="dialog" aria-modal="true" aria-labelledby="pf-rev-t">'
      + '<h3 id="pf-rev-t">${T("Proposition de l’IA — à réviser")}</h3>'
      + '<p class="szbr-note">${T("Texte modifiable avant approbation.")}</p>'
      + ((avecNom && r.nom) ? '<label class="pf-rev-l" for="pf-rev-nom">${T("Nom proposé")}</label><input id="pf-rev-nom" maxlength="70">'
          + (ancienNom ? '<div class="szbr-note">${T("Nom actuel :")} « ' + esc(ancienNom) + ' »</div>' : '') : '')
      + '<label class="pf-rev-l" for="pf-rev-desc">${T("Description proposée")}</label><textarea id="pf-rev-desc" maxlength="3000"></textarea>'
      + (ancDesc ? '<div class="szbr-note pf-rev-anc">${T("Description actuelle :")} ' + esc(ancDesc.slice(0, 240)) + (ancDesc.length > 240 ? '…' : '') + '</div>' : '')
      + (resteF ? '<p class="pf-rev-att">' + esc(resteF.trim()) + '</p>' : '')
      + '<div class="szbr-pied"><button type="button" id="pf-rev-non">${T("Rejeter")}</button>'
      + '<button type="button" class="prim" id="pf-rev-oui">${T("Approuver et appliquer")}</button></div></div>';
    document.body.appendChild(v);
    var eN = document.getElementById('pf-rev-nom'); if (eN) eN.value = r.nom || '';
    var eD = document.getElementById('pf-rev-desc'); eD.value = r.texte || '';
    try { eD.focus(); } catch (e) {}
    var touche = function(ev){ if (ev.key === 'Escape') { ev.preventDefault(); rejeter(); } };
    var fermer = function(){ if (v.parentNode) v.parentNode.removeChild(v); document.removeEventListener('keydown', touche, true); };
    var rejeter = function(){ fermer(); dire('${T("Proposition rejetée — la fiche n’a pas changé.")}'); };
    document.addEventListener('keydown', touche, true);
    document.getElementById('pf-rev-non').onclick = rejeter;
    document.getElementById('pf-rev-oui').onclick = function(){
      var d = (eD.value || '').trim(), n = eN ? (eN.value || '').trim() : '';
      if (d) poser('p-desc', d);
      if (eN && n) {
        poser('p-nom', n);
        var pn = document.getElementById('p-nom'); if (pn) pn.classList.remove('manque');
        majNom(); Assist.fil();
      }
      majCompo();
      fermer();
      if (depuisPhotos) { try { Assist.aller(1); } catch (e) {} }
      dire('${T("Proposition approuvée et appliquée — elle sera enregistrée avec la fiche.")}' + (resteF || ''), resteF ? 'att' : 'bon');
    };
  }
  // Pour les bancs et la capture : ouvrir la boîte avec une proposition fabriquée (aucun appel à l IA).
  window._pfReviserIa = function(nom, texte){ reviserIa({ nom: nom, texte: texte }, !!nom, val('p-nom') || '', ''); };

  // Les couleurs CHOISIES vivent dans ce tableau, pas dans le DOM : les jetons
  // sont redessines a chaque ajout.
  var CHOIX = [];
  // les mélanges (« rouge et blanc », « noir/or ») : la même règle que le moteur, son texte est recopié ici
  var composerMelange = ${require('../moteur/pastilles').composer.toString()};
  function melange(nom){
    return composerMelange(nom, function(n){
      var c = CTX.couleurs.find(function(x){ return x.nom === n || String(x.libelle || '').toLowerCase() === n; });
      return c && String(c.hex || '').charAt(0) === '#' && c.hex !== '#CCC' ? c.hex : '';
    });
  }
  function teinte(nom){
    var c = CTX.couleurs.find(function(x){ return x.nom === nom; });
    if (!c || !c.hex || c.hex === '#CCC') { var m = melange(nom); if (m) return m.hex; }
    return (c && c.hex) || '#888';
  }
  /* ══ LE NOM D UNE COULEUR A DEUX FACES, ET UNE SEULE SE TRADUIT ═══════════
     ⚠⚠⚠ Sa capture du 2026-09-13 : un tableau << SIZE / COLOUR >> dont les
     lignes disaient << XS / rouge >>. La couleur est a la fois une DONNEE et
     un TEXTE :
       · ce que CHOIX garde, ce qui compose la cle de stock (XS-rouge) et ce
         qui repart au site est la DONNEE — elle ne bouge JAMAIS ;
       · ce qui s affiche est le LIBELLE, que la coquille a traduit en chemin.
     Traduire la donnee scinderait l inventaire en silence : XS-rouge et XS-red
     deviendraient deux variantes.
     ⚠ UNE COULEUR AJOUTEE A LA MAIN n est pas au lexique : elle ressort telle
     qu elle a ete tapee, dans les deux langues. C est le mot de la boutique. */
  function couleurLue(nom){
    var c = CTX.couleurs.find(function(x){ return x.nom === nom; });
    return (c && c.libelle) || nom;
  }
  function dessinerJetons(){
    var z = document.getElementById('p-couleurs');
    if (!z) return;
    z.innerHTML = CHOIX.map(function(n){
      return '<span class="jeton on" data-c="' + esc(n) + '">'
        + '<span class="pt" style="background:' + esc(teinte(n)) + '"></span>'
        + esc(couleurLue(n)) + '<span class="x" data-coulretire="' + esc(n) + '">×</span></span>';
    }).join('');
    var v = document.getElementById('p-coul-vide');
    if (v) v.style.display = CHOIX.length ? 'none' : '';
    dessinerVues();
    majFicheBientot();
  }
  function ajouterCouleur(nom){
    var e = document.getElementById('p-coul-libre');
    var v = String(nom != null ? nom : (e ? e.value : '')).trim();
    if (!v) return;
    if (!CTX.couleurs.some(function(x){ return x.nom === v.toLowerCase(); })) { var ml = melange(v); if (ml) v = ml.nom; }
    if (CHOIX.indexOf(v) >= 0) { dire('« ' + v +' ${T("» est déjà dans la liste.")}', 'att'); }
    else { CHOIX.push(v); dire(''); COUL_NEUVES[v] = true; reprendreStock(); }
    if (e) e.value = '';
    cacherSug();
    dessinerJetons();
  }
  // La couleur (ou le mélange) lue sur la photo principale, sur le poste : rien n est facturé, et la personne garde la main.
  function detecterCouleur(b){
    if (!IMAGE) { dire('${T("Ajoutez d’abord la photo principale.")}', 'att'); return; }
    b.disabled = true; dire('${T("Lecture des couleurs…")}');
    P.appeler('produit:couleurDetecter', photoVetement()).then(function(r){
      b.disabled = false;
      if (!r || !r.ok) { dire(r && r.motif === 'introuvable' ? '${T("Aucune couleur nette sur cette photo.")}' : expliquer(r), 'att'); return; }
      if (CHOIX.indexOf(r.nom) >= 0) { dire('${T("Couleur confirmée par la photo :")} ' + couleurLue(r.nom) + '.', 'bon'); return; }
      ajouterCouleur(r.nom);
      dire('${T("Couleur détectée :")} ' + couleurLue(r.nom) + '.', 'bon');
    });
  }
  function retirerCouleur(nom){
    var i = CHOIX.indexOf(nom);
    if (i >= 0) { CHOIX.splice(i, 1); COUL_RETIREES[nom] = true; reprendreStock(); }
    dessinerJetons();
  }
  /* (2026-12-28, son constat : « quand je change la couleur principale le stock retombe à zéro ») REMPLACER UNE COULEUR GARDE
     SES QUANTITÉS ET SES EMPLACEMENTS — dans les deux ordres (ajouter puis retirer, ou l inverse). Seulement quand le
     remplacement est évident : UNE couleur retirée qui avait du stock, UNE couleur ajoutée qui n en a pas. */
  var COUL_NEUVES = {}, COUL_RETIREES = {};
  function reprendreStock(){
    var t = tailles();
    var aStock = function(c){ return t.some(function(x){ return (parseInt(STOCK[x + '-' + c], 10) || 0) > 0; }); };
    var de = Object.keys(COUL_RETIREES).filter(function(c){ return CHOIX.indexOf(c) < 0 && aStock(c); });
    var vers = CHOIX.filter(function(c){ return COUL_NEUVES[c] && !aStock(c); });
    if (de.length !== 1 || vers.length !== 1) return;
    t.forEach(function(x){
      var a = x + '-' + de[0], b = x + '-' + vers[0], n = parseInt(STOCK[a], 10) || 0;
      if (n > 0) { STOCK[b] = n; STOCK[a] = 0; }
      if (LOCS[a] && !LOCS[b]) LOCS[b] = LOCS[a];
    });
  }

  // ── Suggestions, calquees sur l editeur du site ─────────────────────────
  // Celles qui COMMENCENT par la saisie viennent d abord : c est ce qu on
  // cherche quand on tape « no » pour « noir ».
  var SUG = [], SUGi = -1;
  function cacherSug(){
    var z = document.getElementById('p-coul-sug');
    if (z) { z.classList.remove('on'); z.innerHTML = ''; }
    SUG = []; SUGi = -1;
  }
  function chercher(q){
    q = String(q || '').trim().toLowerCase();
    var z = document.getElementById('p-coul-sug');
    if (!z) return;
    if (!q) { cacherSug(); return; }
    /* ⚠ ON CHERCHE DANS LES DEUX NOMS, et c est necessaire : sur un poste
       anglais la liste affiche << red >>, donc c est << red >> qu on tape. Ne
       chercher que dans la donnee ferait une recherche qui ne trouve pas ce
       qu elle montre. On garde aussi le francais — le meme poste peut recevoir
       un code d article ou une consigne ecrite dans l autre langue. */
    var _cherchable = function(c){ return (c.nom + ' ' + (c.libelle || '')).toLowerCase(); };
    var _debut = function(c){
      return (c.nom.toLowerCase().indexOf(q) === 0 || String(c.libelle || '').toLowerCase().indexOf(q) === 0) ? 0 : 1;
    };
    SUG = CTX.couleurs.filter(function(c){ return _cherchable(c).indexOf(q) >= 0; })
      .sort(function(a, b){ return _debut(a) - _debut(b); }).slice(0, 40);
    // un mélange en cours de frappe : « rouge et bl » propose « rouge et blanc », « rouge et bleu »…
    var lie = /^(.+(?:[/+&,]| et | and | avec | with ) *)([^/+&,]+)$/.exec(q);
    if (lie && !SUG.some(function(c){ return c.nom === q; })) {
      var fin = lie[2].trim(), vus = {}, mel = [melange(q)].concat(CTX.couleurs.filter(function(c){ return c.nom.indexOf(fin) === 0 || String(c.libelle || '').toLowerCase().indexOf(fin) === 0; })
        .sort(function(a, b){ return a.nom.length - b.nom.length; }).slice(0, 12).map(function(c){ return melange(lie[1] + c.nom); }))
        .filter(function(m){ if (!m || vus[m.nom]) return false; vus[m.nom] = 1; return true; });
      SUG = mel.concat(SUG).slice(0, 40);
    }
    if (!SUG.length) { cacherSug(); return; }
    SUGi = 0;
    z.innerHTML = SUG.map(function(c, i){
      var deja = CHOIX.indexOf(c.nom) >= 0;
      return '<div class="s' + (i === 0 ? ' vis' : '') + '" data-sug="' + esc(c.nom) + '">'
        + '<span class="pt" style="background:' + esc(c.hex || '#888') + '"></span>'
        + '<span style="text-transform:capitalize">' + esc(c.libelle || c.nom) + '</span>'
        + (deja ? '<span class="deja">${T("déjà choisie")}</span>' : '') + '</div>';
    }).join('');
    z.classList.add('on');
  }
  function viser(d){
    if (!SUG.length) return;
    SUGi = Math.max(0, Math.min(SUG.length - 1, SUGi + d));
    var z = document.getElementById('p-coul-sug');
    Array.prototype.forEach.call(z.querySelectorAll('.s'), function(e, i){
      e.classList.toggle('vis', i === SUGi);
      if (i === SUGi) e.scrollIntoView({ block: 'nearest' });
    });
  }

  // ── Champs d argent, calques sur l editeur du site ──────────────────────
  // ⚠ LA VIRGULE EST ACCEPTEE. C est le separateur decimal d ici : quelqu un qui
  // tape « 125,50 » a raison, et un champ qui lui rend zero a tort.
  // A la prise de focus on montre le nombre NU — on ne corrige pas « 125.00 $ »
  // en se battant contre le curseur. Au depart du champ, on met en forme.
  // ⚠ ET LE SEPARATEUR DE MILLIERS AUSSI (2026-10-25, audit). « 1,234.50 » tapé
  // en anglais devenait « 1.234.50 » → 1,23 $ : le prix divisé par mille. Règle :
  // si les deux signes sont présents, le DERNIER est la décimale ; un signe
  // répété est un groupement ; en anglais, une virgule seule suivie de trois
  // chiffres groupe les milliers. Un point seul reste décimal dans les deux
  // langues (argentFocus écrit « 125.5 »).
  function argentNombre(v){
    var s = String(v || '').replace(/[^0-9.,-]/g, '');
    var pv = s.lastIndexOf(','), pp = s.lastIndexOf('.');
    if (pv >= 0 && pp >= 0) {
      s = (pv > pp) ? s.split('.').join('').replace(',', '.') : s.split(',').join('');
    } else if (pv >= 0) {
      if (s.indexOf(',') !== pv) s = s.split(',').join('');
      else if ('${SEP_DEC()}' === '.' && /^-?[0-9]{1,3},[0-9]{3}$/.test(s)) s = s.replace(',', '');
      else s = s.replace(',', '.');
    } else if (pp >= 0 && s.indexOf('.') !== pp) {
      s = s.split('.').join('');
    }
    var n = parseFloat(s);
    return isNaN(n) ? null : n;
  }
  function argentFocus(e){ var n = argentNombre(e.value); e.value = (n === null) ? '' : String(n); }
  function argentBlur(e){
    var n = argentNombre(e.value);
    e.value = (n === null) ? '' : szArgentChamp(n);
    majMarge(); Assist.fil();
  }

  var PCTS = [10, 15, 20, 25, 30, 40, 50];
  function majMarge(){
    // ⚠ On lit par "argentNombre" : le champ contient « 125.00 $ » une fois mis
    // en forme, et "parseFloat" s arreterait au premier caractere non numerique
    // — ce qui marche par hasard ici, mais pas avec une virgule decimale.
    var p = argentNombre(val('p-prix')) || 0;
    var s = argentNombre(val('p-solde')) || 0;
    var c = argentNombre(val('p-cout')) || 0;
    var eff = (s > 0 && s < p) ? s : p;

    // Rabais rapides — un bouton par pourcentage, DESACTIVE si le prix obtenu
    // passe sous le cout. Proposer un rabais qui fait vendre a perte, c est
    // proposer une erreur.
    // Sans etiquette : les boutons sont sous le champ qu ils modifient, et
    // « -10% » se comprend seul.
    var z = document.getElementById('p-rabais');
    if (z) {
      z.innerHTML = PCTS.map(function(pct){
        var sp = p ? +(p * (1 - pct / 100)).toFixed(2) : 0;
        var sousCout = c > 0 && sp > 0 && sp < c;
        var actif = s > 0 && p > 0 && Math.round((1 - s / p) * 100) === pct;
        return '<button type="button" data-pct="' + pct + '"' + (actif ? ' class="on"' : '')
          + (!p || sousCout ? ' disabled' : '') + '>'
          + '−' + pct + ' %</button>';
      }).join('');
    }
    // La pastille se pose DANS l etiquette du prix solde, a droite : c est la
    // qu on regarde pour savoir de combien on rabat.
    var pa = document.getElementById('p-pastille');
    if (pa) {
      var remise = (s > 0 && p > 0 && s < p) ? Math.round((1 - s / p) * 100) : 0;
      pa.textContent = remise ? '−' + remise + ' %' : '';
      pa.classList.toggle('on', !!remise);
    }

    // ⚠ ETIQUETTE « SOLDE » AUTOMATIQUE, comme dans l editeur du site — mais
    // JAMAIS sur un produit deja en liquidation ou en vente finale : ces regimes
    // ont leur propre etiquette, et en poser une seconde par-dessus donne deux
    // messages contradictoires sur la meme fiche.
    var etiq = document.getElementById('p-etiq');
    var reg = val('p-regime');
    if (etiq && reg === 'normal') {
      if (p && s && s < p) etiq.value = 'Solde';
      else if (etiq.value === 'Solde') etiq.value = '';
    }

    var al = document.getElementById('p-alerte');
    if (al) {
      if (c > 0 && eff > 0 && eff < c) {
        al.textContent = '${T("Le prix de vente effectif (")}' + szArgent(eff) + '${T(") est inférieur au coût d’acquisition (")}'
          + szArgent(c) + ').';
        al.style.display = 'block';
      } else { al.style.display = 'none'; }
    }

    // « Mettre en solde » (2026-10-26) : un prix soldé posé (fiche, brouillon, rabais rapide) ouvre la bascule.
    var sw = document.getElementById('p-solde-on'), pc = document.getElementById('p-prix-carte');
    if (sw && s > 0) sw.checked = true;
    if (pc && sw && pc.classList) pc.classList.toggle('sans-solde', !sw.checked);
    var el = document.getElementById('p-marge'); if (!el) return;
    var mb = document.getElementById('p-marge-barre');
    if (!(eff > 0) || !(c > 0)) { el.textContent = ''; if (mb) mb.hidden = true; return; }
    var m = eff - c, pct = Math.round((m / eff) * 100);
    if (mb) { mb.hidden = false; var mi = mb.querySelector && mb.querySelector('i'); if (mi) mi.style.width = Math.max(2, Math.min(100, pct)) + '%'; if (mi && mi.classList) mi.classList.toggle('perte', m <= 0); }
    el.innerHTML = '${T("Marge :")} <strong>' + szArgent(m) + '</strong> (' + szNombre(pct, 1) + ' %)'
      + (s > 0 && s < p ? ' ${T("— calculée sur le prix soldé")}' : '')
      + (m <= 0 ? ' <span style="color:var(--tx-err)">${T("— vente à perte")}</span>' : '');
  }

  // Un cadre par vue : on clique, on choisit un fichier. Le « x » retire.
  /* ══ MESURES DU VÊTEMENT ══ saisies À LA MAIN (2026-12-27, sa décision : « retirer les calculs intelligents pour les
     tailles, ça ne marche pas bien ; on prendra nos mesures nous-mêmes »). Plus de lecture sur la photo, plus de contour
     demandé à un service, plus de gradation des autres tailles. Mesures de tour prises À PLAT (moitié du tour) ; la
     boutique les compare à celles de la cliente (taille suggérée). */
  var MESV = { type: '', tailles: {} };
  var MV_TYPES = {
    haut: [['poitrine', '${T("Poitrine (à plat)")}', '${T("d’une aisselle à l’autre")}'],
           ['longueur', '${T("Longueur")}', '${T("du haut de l’épaule jusqu’au bas")}'],
           ['manche', '${T("Manche")}', '${T("de la couture d’épaule au poignet")}'],
           ['epaules', '${T("Épaules")}', '${T("d’une couture d’épaule à l’autre")}']],
    bas:  [['taille', '${T("Taille (à plat)")}', '${T("d’un côté à l’autre de la ceinture")}'],
           ['hanches', '${T("Hanches (à plat)")}', '${T("au plus large, sous la braguette")}'],
           ['longueur', '${T("Longueur")}', '${T("de la ceinture jusqu’au bas")}'],
           ['entrejambe', '${T("Entrejambe")}', '${T("de l’entrejambe jusqu’au bas")}']],
    robe: [['poitrine', '${T("Poitrine (à plat)")}', '${T("d’une aisselle à l’autre")}'],
           ['taille', '${T("Taille (à plat)")}', '${T("au plus étroit")}'],
           ['hanches', '${T("Hanches (à plat)")}', '${T("au plus large")}'],
           ['longueur', '${T("Longueur")}', '${T("du haut de l’épaule jusqu’au bas")}']],
    /* (2026-12-03, sa demande : « pour les mesures, quand c est un accessoire, ça doit s adapter ») LES ACCESSOIRES :
       leurs propres dimensions, au millimètre, sans gradation ni mesure sur photo. Mêmes clés que le pont et l import
       (ImportFournisseur.MES_ACC), qui les lit chez le fournisseur. */
    collier: [['longueur', '${T("Longueur de la chaîne")}', '${T("fermoir compris, sans la rallonge")}'],
              ['rallonge', '${T("Rallonge")}', '${T("la chaînette d’ajustement")}'],
              ['pendentif', '${T("Pendentif (hauteur)")}', '${T("bélière comprise")}'],
              ['pendentifL', '${T("Pendentif (largeur)")}', '${T("au plus large")}']],
    bracelet: [['longueur', '${T("Longueur")}', '${T("fermoir compris, sans la rallonge")}'],
               ['rallonge', '${T("Rallonge")}', '${T("la chaînette d’ajustement")}'],
               ['largeur', '${T("Largeur")}', '${T("au plus large")}']],
    boucles: [['hauteur', '${T("Hauteur")}', '${T("du crochet jusqu’au bas")}'], ['largeur', '${T("Largeur")}', '${T("au plus large")}']],
    bague: [['diametre', '${T("Diamètre intérieur")}', '${T("d’un bord intérieur à l’autre")}'], ['largeur', '${T("Largeur de l’anneau")}', '${T("au plus large")}']],
    sac: [['largeur', '${T("Largeur")}', '${T("à la base")}'], ['hauteur', '${T("Hauteur")}', '${T("sans l’anse")}'],
          ['profondeur', '${T("Profondeur")}', '${T("le soufflet")}'], ['anse', '${T("Anse ou bandoulière")}', '${T("la hauteur de portée")}']],
    ceinture: [['longueur', '${T("Longueur")}', '${T("boucle comprise")}'], ['largeur', '${T("Largeur")}', '${T("de la bande")}']],
    chapeau: [['tour', '${T("Tour de tête")}', '${T("à l’intérieur, au bandeau")}'], ['bord', '${T("Largeur du bord")}', '${T("de la calotte au bord")}']],
    foulard: [['longueur', '${T("Longueur")}', '${T("d’un bout à l’autre")}'], ['largeur', '${T("Largeur")}', '${T("d’un bord à l’autre")}']],
    /* (2026-12-07, n° 58, sa demande : « tous les types d accessoires ») montre, lunettes, broche, accessoire pour
       cheveux, gants — et « Autre accessoire » pour tout le reste : plus jamais « Aucune mesure » faute de type. */
    montre: [['boitier', '${T("Boîtier (diamètre)")}', '${T("sans la couronne")}'], ['longueur', '${T("Longueur du bracelet")}', '${T("fermoir compris")}'],
             ['largeur', '${T("Largeur du bracelet")}', '${T("à l’attache")}']],
    lunettes: [['verre', '${T("Largeur d’un verre")}', '${T("le chiffre gravé sur la branche")}'], ['pont', '${T("Pont")}', '${T("entre les deux verres")}'],
               ['branche', '${T("Branche")}', '${T("de la charnière au bout")}']],
    broche: [['hauteur', '${T("Hauteur")}', '${T("au plus haut")}'], ['largeur', '${T("Largeur")}', '${T("au plus large")}']],
    cheveux: [['longueur', '${T("Longueur")}', '${T("d’un bout à l’autre")}'], ['largeur', '${T("Largeur")}', '${T("au plus large")}']],
    gants: [['tour', '${T("Tour de main")}', '${T("aux jointures, pouce exclu")}'], ['longueur', '${T("Longueur")}', '${T("du poignet au bout du majeur")}']],
    accessoire: [['longueur', '${T("Longueur")}', '${T("au plus long")}'], ['largeur', '${T("Largeur")}', '${T("au plus large")}'],
                 ['hauteur', '${T("Hauteur")}', '${T("au plus haut")}']]
  };
  var MV_ACC = { collier: 1, bracelet: 1, boucles: 1, bague: 1, sac: 1, ceinture: 1, chapeau: 1, foulard: 1,
    montre: 1, lunettes: 1, broche: 1, cheveux: 1, gants: 1, accessoire: 1 };
  // Le type d un accessoire d après son nom (sans antislash : ce script vit dans une chaîne)
  function mvTypeAcc(n){
    n = String(n || '').toLowerCase();
    if (/montre|watch/.test(n)) return 'montre';
    if (/lunette|glasses|sunglass/.test(n)) return 'lunettes';
    if (/broche|brooch|épinglette|epinglette/.test(n)) return 'broche';
    if (/barrette|pince|chouchou|scrunchie|serre-tête|serre-tete|headband|bandeau|élastique à cheveux|cheveux|hair/.test(n)) return 'cheveux';
    if (/(^| )(gants?|mitaines?)( |$)|glove|mitten/.test(n)) return 'gants';
    if (/boucle|earring|puces|stud|créole|creole|dormeuse/.test(n)) return 'boucles';
    if (/collier|necklace|choker|sautoir|pendentif|pendant/.test(n)) return 'collier';
    if (/bracelet|bangle|jonc|cheville|anklet/.test(n)) return 'bracelet';
    if (/bague|ring|anneau|alliance/.test(n)) return 'bague';
    if (/sac |sac$|^sac|bag|pochette|sacoche|tote|cabas|portefeuille/.test(n)) return 'sac';
    if (/ceinture|belt/.test(n)) return 'ceinture';
    if (/chapeau|tuque|casquette|béret|beret|capeline|bob |hat/.test(n)) return 'chapeau';
    if (/foulard|écharpe|echarpe|scarf|châle|chale|bandana/.test(n)) return 'foulard';
    if (/chaîne|chaine|chain/.test(n)) return 'collier';
    return '';
  }
  function mvTypeDefaut(){
    var c = String(val('p-cat') || '').toLowerCase();
    if (/robe|combin/.test(c)) return 'robe';
    if (/pantalon|jean|jupe|short|legging/.test(c)) return 'bas';
    if (/accessoire|bijou|sac/.test(c)) return mvTypeAcc(val('p-nom')) || 'accessoire';   // (n° 58) jamais sans mesures
    if (/chaussure/.test(c)) return '';
    return 'haut';
  }
  function mvType(){ return MESV.type === 'aucun' ? '' : (MESV.type || mvTypeDefaut()); }
  function mvDepuisFiche(m){
    var o = { type: '', tailles: {} };
    if (!m || typeof m !== 'object') return o;
    o.type = MV_TYPES[m.type] ? m.type : '';
    Object.keys(m.tailles || {}).forEach(function(t){
      var src = m.tailles[t] || {}, d = {};
      Object.keys(src).forEach(function(k){ var n = parseFloat(src[k]); if (n > 0) d[k] = n; });
      if (Object.keys(d).length) o.tailles[t] = d;
    });
    return o;
  }
  /* (2026-12-03, sa capture : « ce n est pas une mesure de vêtement ») un ACCESSOIRE sans taille se mesure quand
     même : une seule ligne, « TU » (taille unique), acceptée par le pont pour un accessoire sans taille. */
  function mvTs(){ var ts = tailles(); return (!ts.length && MV_ACC[mvType()]) ? ['TU'] : ts; }
  function mvPourEnvoi(){
    var ty = mvType(); if (!ty) return null;
    var cles = MV_TYPES[ty].map(function(x){ return x[0]; }), out = {};
    mvTs().forEach(function(t){
      var src = MESV.tailles[t] || {}, d = {};
      cles.forEach(function(k){ var n = parseFloat(src[k]); if (n > 0) d[k] = MV_ACC[ty] ? Math.round(n * 10) / 10 : Math.round(n * 2) / 2; });
      if (Object.keys(d).length) out[t] = d;
    });
    return Object.keys(out).length ? { type: ty, unite: 'cm', tailles: out } : null;
  }
  /* ══ COMPOSITION ET ENTRETIEN (2026-10-11) ═══════════════════════════════
     ENT = les CLÉS cochées. La liste et les libellés viennent du site (CTX.entretien) :
     la fenêtre n'en a pas de copie. Seules les clés partent ; le pont refuse les autres. */
  var ENT = new Set();
  /* (2026-12-27, sa règle : une option tient sur UNE ligne) Libellés COURTS, dans la fiche seulement : la boutique garde le texte
     complet (shop.js), montré ici au survol. */
  var ENT_COURT = {
    lav_froid: '${T("Machine, eau froide")}',
    lav_30: '${T("Machine, 30 °C au plus")}',
    lav_main: '${T("À la main, eau froide")}',
    lav_couleurs: '${T("Avec couleurs semblables")}',
    lav_sac: '${T("Dans un sac en filet")}',
    lav_separe: '${T("Séparément au début")}',
    pas_javel: '${T("Pas de javellisant")}',
    javel_sans_cl: '${T("Sans chlore seulement")}',
    sech_bas: '${T("Culbutage, basse temp.")}',
    pas_sech: '${T("Pas de culbutage")}',
    rep_bas: '${T("Basse température")}',
    rep_moyen: '${T("Température moyenne")}',
    pas_rep_deco: '${T("Pas sur les imprimés")}',
    pas_assoupl: '${T("Pas d’assouplissant")}',
    detacher: '${T("Détacher localement")}',
    ranger_plie: '${T("Ranger plié")}' };
  var ENT_LG = '${require('../langue').langueCourante() === 'en' ? 'en' : 'fr'}';
  function dessinerEntretien(){
    var z = document.getElementById('p-ent'); if (!z || !CTX) return;
    var liste = CTX.entretien || [], groupes = CTX.entretienGroupes || [], modeles = CTX.entretienModeles || [];
    if (!liste.length) { z.innerHTML = '<div class="aide">${T("Liste des consignes indisponible — mettez le site à jour.")}</div>'; return; }
    var zm = document.getElementById('p-ent-modeles');
    if (entBijou(zm, z)) return;
    if (zm) {
      var pareil = function(m){ return m.codes.length === ENT.size && m.codes.every(function(c){ return ENT.has(c); }); };
      zm.innerHTML = '<span class="aide">${T("Ensembles rapides :")}</span><span class="ent-seg">' + modeles.map(function(m){
        return '<button type="button" data-ent-modele="' + esc(m.cle) + '"' + (pareil(m) ? ' class="on"' : '') + '>' + esc(m[ENT_LG] || m.fr) + '</button>';
      }).join('') + '</span>' + (ENT.size ? '<button type="button" class="mini ent-vider" data-ent-vider="1">${T("Tout décocher")}</button>' : '');
      zm.querySelectorAll('[data-ent-modele]').forEach(function(b){
        b.onclick = function(){
          var m = modeles.filter(function(x){ return x.cle === b.getAttribute('data-ent-modele'); })[0];
          if (!m) return;
          ENT = new Set(m.codes); dessinerEntretien(); majFicheBientot();
        };
      });
      var bv = zm.querySelector('[data-ent-vider]');
      if (bv) bv.onclick = function(){ ENT = new Set(); dessinerEntretien(); majFicheBientot(); };
    }
    z.innerHTML = groupes.map(function(g){
      var items = liste.filter(function(c){ return c.groupe === g.cle; });
      if (!items.length) return '';
      var pris = items.filter(function(c){ return ENT.has(c.cle); }).length;
      return '<div class="ent-groupe"><h3><span>' + esc(g[ENT_LG] || g.fr) + '</span>' + (pris ? '<span class="n">' + pris + '</span>' : '') + '</h3><div class="ent-grille">'
        + items.map(function(c){
          var on = ENT.has(c.cle);
          return '<label class="' + (on ? 'on' : '') + '" title="' + esc(c[ENT_LG] || c.fr) + '"><input type="checkbox" data-ent="' + esc(c.cle) + '"' + (on ? ' checked' : '') + '>'
            + (c.ico || '') + '<span>' + esc(ENT_COURT[c.cle] || c[ENT_LG] || c.fr) + '</span></label>';
        }).join('') + '</div></div>';
    }).join('');
    z.querySelectorAll('input[data-ent]').forEach(function(cb){
      cb.onchange = function(){
        var k = cb.getAttribute('data-ent');
        if (cb.checked) ENT.add(k); else ENT.delete(k);
        dessinerEntretien(); majFicheBientot();
        var re = document.querySelector('input[data-ent="' + k + '"]'); if (re) re.focus();
      };
    });
  }
  /* (2026-12-03, sa capture : « ça n a aucun rapport avec des accessoires comme des bijoux ») UN ACCESSOIRE n a pas
     d étiquette de lavage : les MATÉRIAUX (métal, placage, pierre) et les consignes d un bijou, posées dans « Autre
     consigne » d un clic. Les consignes textiles déjà cochées restent gardées, simplement cachées. */
  /* Les consignes ÉCRITES dans la fiche (données en français, relues par la cliente) : déclarées SZ_DONNEES. */
  var SZ_DONNEES = {
    bijou1: 'Éviter le contact avec l’eau, le parfum et les crèmes.',
    bijou2: 'Retirer avant la douche, la baignade et le sport.',
    bijou3: 'Ranger séparément, à l’abri de l’air et de l’humidité.',
    bijou4: 'Essuyer avec un chiffon doux et sec.',
    bijou5: 'Hypoallergénique.',
    cuir1: 'Éviter la pluie et l’humidité.',
    cuir2: 'Tenir loin de la chaleur et du soleil direct.',
    cuir3: 'Nourrir le cuir avec un produit adapté.',
    cuir4: 'Ranger rembourré, dans son sac à poussière.',
    lun1: 'Nettoyer les verres avec le chiffon fourni.',
    lun2: 'Ranger dans leur étui.',
    lun3: 'Ne pas laisser au soleil dans une voiture.',
    lun4: 'Ne pas utiliser de produits ménagers sur les verres.',
    acc1: 'Éviter le contact avec l’eau.'
  };
  var ENT_BIJOU = [
    { l: '${T("Éviter l’eau, le parfum et les crèmes")}', d: SZ_DONNEES.bijou1 },
    { l: '${T("Retirer avant la douche et le sport")}', d: SZ_DONNEES.bijou2 },
    { l: '${T("Ranger séparément, à l’abri de l’humidité")}', d: SZ_DONNEES.bijou3 },
    { l: '${T("Essuyer avec un chiffon doux")}', d: SZ_DONNEES.bijou4 },
    { l: '${T("Hypoallergénique")}', d: SZ_DONNEES.bijou5 }
  ];
  /* (2026-12-07, n° 58, sa demande : « s adapte correctement à tous les types d accessoires ») LES CONSIGNES SUIVENT
     LE TYPE : un bijou (collier, bracelet, boucles, bague, montre, broche), un article en CUIR (sac, ceinture), des
     LUNETTES, un accessoire quelconque. Un accessoire TEXTILE (foulard, chapeau, gants) a une étiquette de lavage :
     il garde la grille des vêtements. */
  var ENT_FAMILLES = {
    bijou: { t: '${T("Consignes d’un bijou :")}', c: ENT_BIJOU },
    cuir: { t: '${T("Consignes d’un article en cuir :")}', c: [
      { l: '${T("Éviter la pluie et l’humidité")}', d: SZ_DONNEES.cuir1 },
      { l: '${T("Loin de la chaleur et du soleil")}', d: SZ_DONNEES.cuir2 },
      { l: '${T("Nourrir le cuir")}', d: SZ_DONNEES.cuir3 },
      { l: '${T("Ranger dans son sac à poussière")}', d: SZ_DONNEES.cuir4 },
      { l: '${T("Essuyer avec un chiffon doux")}', d: SZ_DONNEES.bijou4 } ] },
    lunettes: { t: '${T("Consignes de lunettes :")}', c: [
      { l: '${T("Nettoyer avec le chiffon fourni")}', d: SZ_DONNEES.lun1 },
      { l: '${T("Ranger dans l’étui")}', d: SZ_DONNEES.lun2 },
      { l: '${T("Pas au soleil dans une voiture")}', d: SZ_DONNEES.lun3 },
      { l: '${T("Pas de produits ménagers")}', d: SZ_DONNEES.lun4 } ] },
    accessoire: { t: '${T("Consignes d’un accessoire :")}', c: [
      { l: '${T("Éviter l’eau")}', d: SZ_DONNEES.acc1 },
      { l: '${T("Ranger à l’abri de l’humidité")}', d: SZ_DONNEES.bijou3 },
      { l: '${T("Essuyer avec un chiffon doux")}', d: SZ_DONNEES.bijou4 },
      { l: '${T("Hypoallergénique")}', d: SZ_DONNEES.bijou5 } ] }
  };
  var ENT_FAM_TYPE = { collier: 'bijou', bracelet: 'bijou', boucles: 'bijou', bague: 'bijou', montre: 'bijou', broche: 'bijou',
    sac: 'cuir', ceinture: 'cuir', lunettes: 'lunettes', cheveux: 'accessoire', accessoire: 'accessoire',
    foulard: 'textile', chapeau: 'textile', gants: 'textile' };
  function estAccessoire(){ return /accessoir|bijou/.test(String(val('p-cat') || '')) || !!MV_ACC[mvType()]; }
  // La famille d entretien : '' pour un vêtement (et un accessoire textile), sinon bijou | cuir | lunettes | accessoire.
  function entFamille(){
    if (!estAccessoire()) return '';
    var ty = mvType();
    var f = ENT_FAM_TYPE[ty] || ENT_FAM_TYPE[mvTypeAcc(val('p-nom'))] || (/bijou/.test(String(val('p-cat') || '')) ? 'bijou' : 'accessoire');
    return f === 'textile' ? '' : f;
  }
  function entBijou(zm, z){
    var acc = estAccessoire(), fam = entFamille();
    var h2 = document.querySelector('#p-ent-carte h2'); if (h2) h2.textContent = acc ? '${T("Matériaux et entretien")}' : '${T("Composition et entretien")}';
    var lb = document.querySelector('label[for="p-compo"]');
    if (lb && lb.firstChild) lb.firstChild.nodeValue = acc ? '${T("Matériaux")} ' : '${T("Composition")} ';
    var ex = { bijou: '${T("Ex : acier inoxydable plaqué or 18 K, zircon")}', cuir: '${T("Ex : cuir de vachette, doublure 100 % coton")}',
      lunettes: '${T("Ex : monture en acétate, verres polarisés UV400")}', accessoire: '${T("Ex : alliage, résine, acétate")}' };
    var cc = document.getElementById('p-compo'); if (cc) cc.placeholder = fam ? ex[fam] : '${T("Ex : 95 % polyester, 5 % élasthanne")}';
    var cmx = document.getElementById('p-compo-mixte'); if (cmx && cmx.parentNode) cmx.parentNode.hidden = !!fam;
    var ta = document.getElementById('p-ent-autre'); if (ta) ta.classList.toggle('bijou', !!fam);
    if (!fam) return false;
    var F = ENT_FAMILLES[fam], txt = String(val('p-ent-autre') || '');
    if (zm) {
      zm.innerHTML = '<span class="aide">' + F.t + '</span><span class="ent-seg">' + F.c.map(function(c, i){
        return '<button type="button" data-ent-bijou="' + i + '"' + (txt.indexOf(c.d) >= 0 ? ' class="on"' : '') + '>' + c.l + '</button>';
      }).join('') + '</span>';
      zm.querySelectorAll('[data-ent-bijou]').forEach(function(b){
        b.onclick = function(){
          var ph = F.c[+b.getAttribute('data-ent-bijou')].d, t = String(val('p-ent-autre') || '');
          t = t.indexOf(ph) >= 0 ? t.replace(ph, '').replace(/ {2,}/g, ' ').trim() : (t ? t.trim() + ' ' : '') + ph;
          poser('p-ent-autre', t.slice(0, 400));
          dessinerEntretien(); majFicheBientot();
        };
      });
    }
    z.innerHTML = '<div class="aide">${T("Un accessoire n’a pas d’étiquette de lavage : indiquez ses matériaux et, au besoin, ses consignes ci-dessus.")}</div>';
    return true;
  }
  function entPourEnvoi(){
    return { codes: Array.from(ENT), autre: String(val('p-ent-autre') || '').trim(), composition: String(val('p-compo') || '').trim() };
  }
  function dessinerMesures(){
    var z = document.getElementById('p-mesv-table'); if (!z) return;
    var sel = document.getElementById('p-mesv-type');
    var ty = mvType();
    if (sel) { sel.value = ty || 'aucun'; sel.onchange = function(){ MESV.type = sel.value; dessinerMesures(); dessinerEntretien(); }; }
    var acc = !!MV_ACC[ty];
    var h2 = document.querySelector('#p-mesv-carte h2'); if (h2) h2.textContent = acc ? '${T("Mesures de l’accessoire")}' : '${T("Mesures du vêtement")}';
    var ts = mvTs();
    if (!ty) { z.innerHTML = '<div class="aide">${T("Aucune mesure pour ce type d’article.")}</div>'; return; }
    if (!ts.length) { z.innerHTML = '<div class="aide">${T("Choisissez d’abord les tailles à l’étape « Tailles et couleurs ».")}</div>'; return; }
    var cols = MV_TYPES[ty];
    /* DES PAGES, PAS UNE GLISSIÈRE (2026-10-20, sa question : « as-tu prévu une vingtaine de lignes ? ») : au-delà
       de 8 tailles, le tableau se lit page par page */
    var PAR = 8, nbP = Math.max(1, Math.ceil(ts.length / PAR));
    if (MV_PAGE == null || MV_PAGE >= nbP) MV_PAGE = 0;
    var tsP = ts.slice(MV_PAGE * PAR, MV_PAGE * PAR + PAR);
    z.innerHTML = '<div class="mesv-cadre"><table class="mesv"><colgroup><col class="c-t">' + cols.map(function(){ return '<col>'; }).join('') + '</colgroup><thead><tr><th><b>${T("Taille")}</b></th>'
      + cols.map(function(c){ return '<th><b>' + c[1] + '</b><small>' + c[2] + '</small></th>'; }).join('') + '</tr></thead><tbody>'
      + tsP.map(function(t){
          var r = MESV.tailles[t] || {};
          return '<tr><th><span>' + (t === 'TU' && acc ? '${T("Taille unique")}' : esc(t)) + '</span></th>' + cols.map(function(c){
            return '<td><span class="mv-cm"><input type="number" min="0" step="' + (MV_ACC[ty] ? '0.1' : '0.5') + '" inputmode="decimal" data-mvt="' + esc(t) + '" data-mvk="' + c[0] + '" value="' + (r[c[0]] || '') + '" aria-label="' + esc(t + ' — ' + c[1]) + '"><i>cm</i></span></td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody></table></div>'
      + (nbP > 1 ? '<div class="mesv-pages"><button type="button" class="mini" data-mvp="-1"' + (MV_PAGE ? '' : ' disabled') + '>‹</button><span>${T("Tailles")} '
          + (MV_PAGE * PAR + 1) + '–' + Math.min(ts.length, MV_PAGE * PAR + PAR) + ' ${T("sur")} ' + ts.length + '</span>'
          + '<button type="button" class="mini" data-mvp="1"' + (MV_PAGE < nbP - 1 ? '' : ' disabled') + '>›</button></div>' : '')
      + '<div class="aide" style="margin-top:.5rem">${T("Prenez les mesures sur le vêtement posé à plat, puis écrivez-les en centimètres. Une case vide n’est pas affichée.")}</div>';
    z.querySelectorAll('[data-mvp]').forEach(function(b){ b.onclick = function(){ MV_PAGE += +b.getAttribute('data-mvp'); dessinerMesures(); }; });
    z.querySelectorAll('input[data-mvt]').forEach(function(el){
      el.oninput = function(){
        var t = el.getAttribute('data-mvt'), k = el.getAttribute('data-mvk'), n = parseFloat(String(el.value).replace(',', '.'));
        MESV.tailles[t] = MESV.tailles[t] || {};
        if (n > 0) MESV.tailles[t][k] = n; else delete MESV.tailles[t][k];
      };
    });
  }
  var MV_PAGE = null;

  function dessinerVues(){
    majFicheBientot();   // la photo principale a pu changer (volet « Fiche »)
    var bs0 = document.getElementById('p-studio');
    if (bs0) bs0.disabled = !IMAGE && !photoDos();   // le Studio part d au moins une photo (2026-10-21)
    majBoutonCorr();
    var t = document.getElementById('p-vues-titre');
    if (t) t.textContent = modeStandard()
      ? '${T("Photos — 1 principale +")} ' + MAX_PHOTOS + ' ${T("supplémentaires maximum")}'
      : '${T("Photos — principale + vues")}';
    var z = document.getElementById('p-vues');
    if (z) {
      /* ══ LES CASES REFAITES (2026-10-26, sa demande : « une case pour la photo de dos, et le reste ses photos
         supplémentaires ») ══ Le DOS a SA case, à part et nommée ; les autres photos suivent dans une grille qui
         PASSE À LA LIGNE (avant : une rangée fixe de cases de 160 px qui sortait de la carte sur une fenêtre
         étroite — sa capture, « Côté droit » coupé).
         · Mode « angles » : la case Dos est la vue « Derrière » (la clé derriere, inchangée).
         · Mode « simple » : la case Dos montre la photo marquée dos (DOS_SRC, dans une case libreN) ; vide, elle
           s'appelle « __dos__ » : la photo choisie va dans une case libre ET devient le dos. */
      var std = modeStandard();
      var kDos = std ? (cleDos() || '__dos__') : 'derriere';
      var cles = clesGrille();
      var tuile = function(cle, i, n, nom, dos){
        var src = cle === '__dos__' ? '' : (VUES[cle] || '');
        var lib = esc(nom);
        /* (2026-11-23, piste A) Un seul menu ⋯ : les gestes ont des mots, pas des flèches de 24 px. Ses entrées portent les
           MÊMES attributs que les anciens boutons (data-depl, data-vuedos, data-dosnon, data-afibre) : mêmes traitements. */
        var menu = '';
        if (src) {
          var it = function(attrs, txt, off){ return '<button type="button" role="menuitem" ' + attrs + (off ? ' disabled' : '') + '>' + txt + '</button>'; };
          menu = '<button type="button" class="vmenu" data-vmenu="' + esc(cle) + '" aria-haspopup="menu" aria-label="${T("Options")} — ' + lib + '">⋯</button>'
            + '<div class="vmenu-l" role="menu" hidden>'
            + (dos
                ? (std && cle !== '__dos__' ? it('data-dosnon="1"', '${T("Démarquer (redevient une photo)")}') : '')
                : it('data-depl="g" data-cle="' + esc(cle) + '"', '${T("Déplacer avant")}', i === 0)
                  + it('data-depl="d" data-cle="' + esc(cle) + '"', '${T("Déplacer après")}', i === n - 1)
                  + it('data-depl="p" data-cle="' + esc(cle) + '"', '${T("Mettre en photo principale")}')
                  + (std ? it('data-vuedos="' + esc(cle) + '"', '${T("Marquer comme dos")}') : ''))
            + it('data-afibre="' + esc(cle) + '"', '${T("Utiliser comme fibre agrandie")}')
            + '</div>';
        }
        var depl = '';
        return '<div class="vue' + (dos ? ' vue-dos' : '') + '"><div class="vue-img"><div class="cadre' + (src ? ' pleine" draggable="true' : '') + '" data-vue="' + esc(cle) + '">'
          + (src ? '<img src="' + esc(src) + '" alt="" draggable="false">' : '${T("ajouter")}') + '</div>'
          + (src ? '<button type="button" class="x" data-vuex="' + esc(cle) + '" aria-label="${T("Retirer")} — ' + lib + '">×</button>' : '')
          + menu
          + depl + '</div><div class="lgd">' + lib + '</div></div>';
      };
      /* (2026-10-26, sa demande) Plus de « Devant / Côté gauche / Côté droit / Autre » : des PHOTOS ADDITIONNELLES
         numérotées. Les clés enregistrées (devant, coteG…) ne changent pas — seul le nom affiché change. */
      z.innerHTML = '<div class="pv-t">${T("Dos et photos additionnelles")}</div><div class="pv-grille">'
        + tuile(kDos, 0, 1, '${T("Dos")}', true)
        + cles.map(function(cle, i){ return tuile(cle, i, cles.length, 'Photo ' + (i + 1), false); }).join('')
        + '</div>';
      // Mode simple : la photo du dos peut redevenir une photo additionnelle (elle garde sa place).
      if (std && kDos !== '__dos__') {
        var vd = z.querySelector('.vue-dos');
        if (vd && false) vd.insertAdjacentHTML('beforeend', '');   // (2026-11-23) « Démarquer » vit dans le menu ⋯ du dos
      }
    }
    // Deux passes : tout de suite, puis une fois la page entièrement posée (3D, fibre, polices).
    setTimeout(ajusterPhotos, 0); setTimeout(ajusterPhotos, 180);
    dessinerFibre();
    if (!document.querySelector('#p-ens-bloc .pv-t')) dessinerEns();   // une première fois (ne redessine pas sous la frappe)
    dessiner3d();   // le bouton de l'aperçu 3D dépend de la photo du dos
    var p = document.getElementById('p-parcoul');
    if (!p) return;
    // ⚠ ON MASQUE LA CARTE ENTIERE, on n y met pas un message d excuse. Une carte
    // qui explique pourquoi elle est vide occupe la place d une carte utile, et
    // laisse croire qu il manque quelque chose alors que le reglage est respecte.
    /* ⚠ OBLIGATOIRE DANS TOUTES LES CATÉGORIES (2026-10-09, sa demande : « une photo pour chaque
       couleur secondaire, et cette photo est obligatoire ; les autres photos ne changent pas de
       couleur, elles restent liées à la photo principale »). Avant : la carte disparaissait en mode
       « standard » et la photo était facultative. Chaque case reste cliquable, même en mode auto :
       une couleur que la teinte ne sait pas faire doit pouvoir recevoir sa photo à la main. */
    var carte = p.closest('.carte');
    if (carte) carte.style.display = '';
    var auto = modeAutoCouleur() && !modeStandard();
    var titre = document.getElementById('p-parcoul-titre');
    if (titre) titre.textContent = '${T("Photo par couleur (obligatoire)")}';
    var aide = document.getElementById('p-parcoul-aide');
    if (aide) { aide.textContent = ''; aide.style.display = 'none'; }   // (2026-10-26) aucune aide dans l'éditeur, sa demande
    var cs = couleurs();
    var bg = document.getElementById('p-cv-gen');
    // ⚠ LA 1ʳᵉ COULEUR N’A PAS DE CASE : ses photos sont celles du produit, et
    // la boutique ne lit jamais de variante pour elle. Lui offrir une case
    // faisait déposer une photo qui ne s’affichait nulle part.
    var variantes = cs.slice(1);
    if (bg) bg.style.display = (auto && variantes.length && IMAGE) ? '' : 'none';
    if (!cs.length) {
      p.innerHTML = '<div class="aide" style="grid-column:1/-1;max-width:none">${T("Choisissez d’abord des couleurs à l’étape « Tailles et couleurs ».")}</div>';
      return;
    }
    if (!variantes.length) {
      // (2026-11-25, sa capture : « on ne sait pas trop ce que c'est ») Une seule couleur : rien à faire ici, et on le dit.
      if (titre) titre.textContent = '${T("Photo par couleur")}';
      p.innerHTML = '<div class="pc-vide"><b>${T("Couleur unique.")}</b>'
        + '<span><span class="pastille-c" style="background:' + esc(teinte(cs[0])) + '"></span>' + esc(cs[0]) + ' — ${T("ses photos sont celles du produit.")}</span>'
        + '<span>${T("Une photo par couleur n’est demandée que pour les couleurs ajoutées.")}</span>'
        + '<button type="button" id="p-pc-ajout">${T("Ajouter une couleur")}</button></div>';
      var pa = document.getElementById('p-pc-ajout'); if (pa) pa.onclick = function(){ Assist.aller(2); };
      return;
    }
    p.innerHTML = variantes.map(function(c){
      var src = (PARCOUL[c] && (PARCOUL[c].main || PARCOUL[c].principale)) || '';
      /* Une case vide se MARQUE (obligatoire) ; en mode auto elle dit qu’elle sera générée. */
      return '<div class="vue"><div class="cadre' + (src ? ' pleine' : ' requise') + '" data-coul="' + esc(c) + '">'
        + (src ? '<img src="' + esc(src) + '" alt="">' : (auto ? '${T("à générer")}' : '${T("ajouter *")}')) + '</div>'
        + (src ? '<button type="button" class="x" data-coulx="' + esc(c) + '" title="${T("Retirer")}">×</button>' : '')
        + '<div class="lgd">' + esc(c) + '</div></div>';
    }).join('');
  }

  // Un seul sélecteur de fichier, réutilisé : en créer un par cadre laisserait
  // autant d’éléments invisibles dans la page, et le navigateur n’en garde pas
  // la trace une fois le cadre redessiné.
  // ⚠ PLUSIEURS PHOTOS D UN COUP. On en depose rarement une seule : obliger a
  // rouvrir le selecteur cinq fois pour cinq vues d un meme vetement transforme
  // une minute de travail en cinq. Le selecteur accepte donc une selection
  // multiple, et les fichiers remplissent les cases libres dans l ordre.
  var MAX_PHOTOS = 5;
  function choisirFichier(surCharge, multiple){
    var e = document.createElement('input');
    e.type = 'file'; e.accept = 'image/*';
    if (multiple) e.multiple = true;
    e.onchange = function(){
      var fs = Array.prototype.slice.call(e.files || []);
      if (!fs.length) return;
      var trop = fs.filter(function(f){ return f.size > MAX_MO * 1024 * 1024; });
      fs = fs.filter(function(f){ return f.size <= MAX_MO * 1024 * 1024; });
      if (trop.length) {
        dire(trop.length + (trop.length > 1 ? '${T(" photos ignorées : plus de ")}' : '${T(" photo ignorée : plus de ")}')
          + szOctets(MAX_MO * 1048576) + '.', 'att');
      }
      if (!fs.length) return;
      // ⚠ Les lectures sont ASYNCHRONES : sans ce compteur, les photos
      // arriveraient dans le desordre et la derniere lue ecraserait l ordre
      // choisi. On les repose a leur rang une fois toutes lues.
      var lues = new Array(fs.length), reste = fs.length;
      fs.forEach(function(f, i){
        var l = new FileReader();
        l.onload = function(){
          lues[i] = String(l.result || '');
          if (--reste === 0) { surCharge(lues.filter(Boolean)); if (!trop.length) dire(''); }
        };
        l.onerror = function(){ if (--reste === 0) { surCharge(lues.filter(Boolean)); } };
        l.readAsDataURL(f);
      });
    };
    e.click();
  }

  // ⚠ LA PHOTOTHEQUE D ABORD, L ORDINATEUR ENSUITE — pour TOUS les emplacements
  // photo, pas seulement la principale. Une photo deja importee dans la session a
  // deja ete choisie et nommee : aller la rechercher dans un dossier refait un
  // travail deja fait, et depose un second exemplaire du meme fichier dans le
  // stockage. L import reste offert, dans la meme boite — il n est pas cache, il
  // est second.
  // La fonction de retour recoit TOUJOURS un TABLEAU, quelle que soit la porte
  // empruntee : sans quoi chaque appelant devrait distinguer les deux cas, et
  // l un d eux l aurait oublie.
  function choisirPhoto(surChoix, multiple){
    ouvrirTheque(surChoix, multiple);
  }

  // ⚠ ELLE DIT CE QU ELLE EST. La photothèque se vide à chaque démarrage : sans
  // cette phrase, un sélecteur vide ressemble à une panne alors que c est un plan
  // de travail neuf. On renvoie aussi vers l endroit où l on importe.
  function ouvrirTheque(surChoix, multiple){
    /* (2026-10-19, audit — lot VOLUME 2) LA PHOTOTHEQUE PAR PAGES, EN VIGNETTES. Elle recevait TOUTES les
       photos en pleine taille (des data URL de centaines de Ko) pour en montrer une grille : 2 000 photos
       faisaient des centaines de Mo sur le pont. On demande { page, parPage: 24, q } ; le pont rend la
       page, le vrai total et une VIGNETTE reduite par photo. La photo ENTIERE se demande au choix
       (photos:source). Un site plus ancien (sans « pagine ») rend tout : l ancienne grille, en lazy. */
    var TH = { q: '', minu: null, v: null, no: 0 };
    /* (2026-12-29, sa demande : << tu n as pas mis l effet barillet >>) TOUTES LES PHOTOS A LA SUITE, comme l Inventaire : le socle
       (data-pages) les fait rouler rangee par rangee. Lues par tranches de 60, la suite s ajoute pendant qu on regarde le debut. */
    function grille(){ var z = document.getElementById('th-corps'); return z && z.querySelector('.theque'); }
    function hauteur(g){
      var z = document.getElementById('th-corps'), b = z.closest('.boite'), p = g.querySelector('.ph:not([style*="none"])'), nb = function(x){ return parseFloat(x) || 0; };
      var ec = nb(getComputedStyle(g).rowGap), hp = p ? p.getBoundingClientRect().height : 134, cs = getComputedStyle(b);
      // ce qui entoure la grille : titre, recherche, pied, boutons de page
      var reste = nb(cs.paddingTop) + nb(cs.paddingBottom) + nb(cs.borderTopWidth) + nb(cs.borderBottomWidth) + z.offsetHeight - g.offsetHeight;
      [].forEach.call(b.children, function(e){ var c = getComputedStyle(e); if (e !== z && c.position !== 'absolute') reste += e.offsetHeight + nb(c.marginTop) + nb(c.marginBottom); });
      return Math.ceil(Math.max(1, Math.floor((window.innerHeight * .94 - reste + ec) / (hp + ec))) * (hp + ec) - ec);
    }
    function ajuster(){
      var g = grille(); if (!g || g.__rl) return;
      for (var k = 0; k < 2; k++) {   // le pied de pages prend sa place au premier passage
        var h = hauteur(g) + 'px'; if (g.style.height === h) break;
        g.style.height = h; szPagesAjuster(g);
      }
      avance();
    }
    // les photos des rangees voisines se chargent avant d entrer
    function avance(){
      var g = grille(); if (!g) return;
      var l = [].slice.call(g.children), vus = l.map(function(e, i){ return e.style.display === 'none' ? -1 : i; }).filter(function(i){ return i >= 0; });
      l.slice(Math.max(0, (vus[0] || 0) - 20), (vus[vus.length - 1] || 0) + 41).forEach(function(e){ var m = e.querySelector('img[loading=lazy]'); if (m) m.loading = 'eager'; });
    }
    function bulleDe(x){
      var sku = x.codeProduit || '';
      // ⚠ DOUBLE ANTISLASH VOULU (le script vit dans un litteral de gabarit).
      return x.nom + (x.rattacheA ? '\\n' + '${T("Déjà utilisée par :")} ' + x.rattacheA
        + (sku ? ' (' + sku + ')' : '') : '\\n' + '${T("Jamais utilisée")}');
    }
    function caseDe(x, img, entiere){
      var sku = x.codeProduit || '';
      return '<div class="ph" data-src="' + esc(entiere ? '' : img) + '" data-id="' + esc(x.id) + '"'
        + (entiere ? ' data-entiere="1"' : '') + ' title="' + esc(bulleDe(x)) + '">'
        + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" decoding="async">' : '<div style="height:88px"></div>')
        + '<div class="lg">' + esc(x.code) + '</div>'
        + (x.rattacheA
            ? '<div class="lg sku" title="' + esc(x.rattacheA) + '">' + esc(sku || x.rattacheA) + '</div>'
            : '<div class="lg libre">${T("libre")}</div>')
        + '</div>';
    }
    function casesDe(r){
      return (r.pagine ? (r.lignes || []) : (r.photos || [])).map(function(x){
        if (r.pagine) return caseDe(x, x.vignette || '', !!x.entiere);
        return caseDe(x, x.src, false);
      }).join('');
    }
    function corpsDe(r){
      if (!r || !r.ok) {
        // ⚠ « INDISPONIBLE » N EST PAS « VIDE » : le motif du refus s affiche.
        return '<p style="font-size:.86rem;line-height:1.5;color:var(--tx-att)">${T("Photothèque")} '
          + '${T("indisponible : ")}' + esc(expliquer(r)) + '</p>';
      }
      var l = r.pagine ? (r.lignes || []) : (r.photos || []);
      if (!l.length) {
        if (r.pagine && TH.q) return '<p style="font-size:.86rem;color:var(--tx2)">${T("Aucune photo ne correspond.")}</p>';
        return '<p style="font-size:.86rem;line-height:1.5;color:var(--tx2)">${T("La photothèque est vide. ")}'
          + '${T("Elle se remplit par ")}<strong>${T("Catalogue → Photos")}</strong>${T(", dans la fenêtre principale, ")}'
          + '${T("et repart à zéro à chaque démarrage de l’application.")}</p>';
      }
      return '<div class="theque" data-pages="theque" data-pages-garde data-densite-fixe>' + casesDe(r) + '</div>';
    }
    function charger(premier){
      var no = ++TH.no;
      var lire = function(p){ return P.appeler('photos:liste', { page: p, parPage: 60, q: TH.q }); };
      lire(0).then(function(r){
        if (no !== TH.no) return;   // une recherche plus recente est partie
        delete _szPg.pages.theque;
        if (premier) monter(r);
        else { var z = document.getElementById('th-corps'); if (z) z.innerHTML = corpsDe(r); }
        ajuster();
        if (r && r.ok && r.pagine) suite(1, r.pages);
        function suite(p, n){
          if (p >= n) return;
          lire(p).then(function(x){
            (function poser(){
              var g = grille(); if (no !== TH.no || !g || !x || !x.ok) return;
              if (g.__rl) { setTimeout(poser, 120); return; }   // jamais pendant que la liste roule
              g.insertAdjacentHTML('beforeend', casesDe(x)); szPagesAjuster(g); avance(); suite(p + 1, x.pages);
            })();
          });
        }
      });
    }
    function monter(r){
      var v = document.createElement('div');
      TH.v = v;
      v.className = 'voile';
      v.innerHTML = '<div class="boite" style="max-width:620px"><h3 style="color:var(--tx-creme)">${T("Photothèque")}</h3>'
        + ((r && r.ok && r.pagine) ? '<input type="search" id="th-q" placeholder="${T("Chercher : code, nom ou SKU…")}"'
            + ' aria-label="${T("Chercher une photo")}" style="margin-bottom:.4rem;width:100%">' : '')
        + '<div id="th-corps">' + corpsDe(r) + '</div>'
        + '<div class="pied2" style="justify-content:space-between">'
        + '<button type="button" id="th-fich"><span class="ic">📂</span> ${T("Importer de l’ordinateur…")}</button>'
        + '<button type="button" id="th-non">${T("Annuler")}</button></div></div>';
      document.body.appendChild(v);
      document.getElementById('th-non').onclick = function(){ v.remove(); };
      if (window.ResizeObserver) { var ro = new ResizeObserver(function(){ if (!v.isConnected) { ro.disconnect(); return; } clearTimeout(TH.aj); TH.aj = setTimeout(ajuster, 120); }); ro.observe(v.querySelector('.boite')); ro.observe(document.documentElement); }
      document.getElementById('th-fich').onclick = function(){
        v.remove(); choisirFichier(surChoix, multiple);
      };
      var q = document.getElementById('th-q');
      if (q) q.oninput = function(){
        clearTimeout(TH.minu);
        TH.minu = setTimeout(function(){ TH.q = q.value.trim(); charger(false); }, 250);
      };
      v.addEventListener('wheel', avance, { passive: true });
      v.addEventListener('click', function(ev){
        if (ev.target === v) return;   // le voile ne ferme plus (2026-10-07) : seulement Fermer
        if (ev.target.closest('.sz-pages')) { avance(); return; }
        var p2 = ev.target.closest('.ph'); if (!p2) return;
        if (p2.getAttribute('data-entiere') === '1') {
          // La photo ENTIERE se demande maintenant, une seule.
          P.appeler('photos:source', p2.getAttribute('data-id')).then(function(rs){
            if (!rs || !rs.ok || !rs.src) { dire(expliquer(rs), 'err'); return; }
            v.remove();
            surChoix([rs.src]);
            dire('${T("Photo reprise de la photothèque.")}', 'bon');
          });
          return;
        }
        v.remove();
        surChoix([p2.getAttribute('data-src')]);
        dire('${T("Photo reprise de la photothèque.")}', 'bon');
      });
    }
    charger(true);
  }

  /* ══ L ALLER-RETOUR ASSISTANT → STUDIO → ASSISTANT (2026-10-19, sa demande) ══════════════════════════════════
     « Créer au studio » ouvre le Studio POUR cet article (un identifiant PROVISOIRE s il n est pas encore
     enregistré) ; « Placer dans la fiche », au Studio, dépose la photo dans la boîte aux lettres de cette fiche :
     ce qui suit la relève toutes les 2 s et la pose dans sa case — le devant en photo principale, le dos dans la
     case « Derrière » (ou marqué « Dos »), le reste dans une case libre — ⚠ EN DEMANDANT avant de remplacer une
     photo. L enregistrement de la fiche les attache ; un article provisoire passe alors à son vrai identifiant.
     ⚠ Fenêtre fermée : rien ne se perd — la photo attend, étiquetée, et la fiche la propose à son ouverture. */
  var PROV = 'prov_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  var RET_VU = {}, RET_OCC = false, RET_T = null, PREVUES = [];
  function cleStudio(){ return ID ? String(ID) : PROV; }
  /* LES ORIGINALES ENVOYÉES AU STUDIO (2026-10-20, sa demande) : la photo traitée qui revient les REMPLACE sans
     question (c est pour ça qu on est allé au Studio) ; l originale est RETIRÉE (poserDuStudio) — l enregistrement ne
     pose plus de question (2026-10-25, audit). */
  var STU_ORIG = null;
  /* ══ LE STUDIO DANS LA FICHE (2026-10-20, sa demande, capture à l appui) ═══════════════════════════════════════
     « J aimerais plutôt voir cela, mais sans le module Studio en arrière : garder l inventaire ouvert, comme gelé en
     attente le temps du traitement. » Le Studio séparé se réduisait au premier clic et cachait la fiche : l écran
     simple s ouvre donc ICI, en voile par-dessus la fiche. Les photos traitées se posent directement dans leurs
     cases (les originales passent en case libre ; l enregistrement proposera de les effacer). Pendant un
     traitement, le voile ne se ferme pas ; sinon « Fermer » (ou Échap) le quitte sans rien changer. */
  ${JS_DECORS()}${JS_FONDS_BIJOU()}
  var STM = null, STM_PRESETS = null;
  var STM_VOIES = [
    { cle: 'humain',  t: '${T("Mannequin virtuel")}', d: '${T("Porté par un modèle, décor intégré")}' },
    { cle: 'fantome', t: '${T("Vêtement sans mannequin")}', d: '${T("Mannequin retiré, col et volume reconstruits, fond transparent ou uni")}' },
    { cle: 'plat',    t: '${T("Produit à plat")}', d: '${T("Détourage + décor + ombre")}' }
  ];
  var STM_POSES = [['hasard', '${T("Au hasard, vendeuse")}'], ['34turn', '${T("Trois-quarts")}'], ['standing', '${T("Debout, de face")}'], ['hanche', '${T("Main sur la hanche")}'], ['handinpocket', '${T("Main dans la poche")}'],
    ['croisee', '${T("Un pied devant l’autre")}'], ['cheveux', '${T("Main près des cheveux")}'],
    ['appui', '${T("Décontractée")}'], ['walkingforward', '${T("En marche")}'], ['regardcote', '${T("Regard de côté")}'], ['powerstance', '${T("Posture affirmée")}']];
  function cadragesOptions(v){ return [['entier', '${T("En entier")}'], ['rapproche', '${T("Rapproché")}']].map(function(c){ return '<option value="' + c[0] + '"' + ((v || 'entier') === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join(''); }
  var STM_MODELES = ['sophia', 'emma', 'ava', 'zoe', 'maya', 'lena', 'julia', 'fiona'];
  function stmNom(m){ return m.charAt(0).toUpperCase() + m.slice(1); }
  function stmPreset(){ return STM.preset === 'transparent' ? ((STM_PRESETS[0] || {}).cle || '') : STM.preset; }
  function stmSaisie(image){
    var s = { geste: STM.voie, preset: stmPreset(), apercu: false, image: image,
      produit: ID ? String(ID) : '', produitNom: val('p-nom').trim(), produitSku: val('p-sku') };
    if (STM.voie === 'fantome') { s.palier = 'standard'; if (STM.preset === 'transparent') s.fondTransparent = true; if (STM.defroisser !== false) s.defroisser = true; }
    // LA DESCRIPTION LIBRE (2026-10-21, sa demande : « garde la possibilité de décrire ce que l on veut ») : scène, tenue,
    // accessoires — The New Black génère le mannequin d après ces mots (le sourire est demandé d office).
    if (STM.voie === 'humain') s.options = { pose: STM.pose || 'hasard', cadrage: STM.cadrage || 'entier', sourire: STM.sourire === false ? 0 : 1, extra: STM.desc || '', decor: STM.decor || 'pro' };
    if (STM.voie === 'humain') { s.preset = 'pro'; s.memeModele = STM.meme !== false; }
    if (STM.prix != null) s.prixAnnonce = STM.prix;
    return s;
  }
  function stmEstimer(){
    STM.prix = null;
    P.appeler('studio:estimer', { geste: STM.voie, palier: STM.voie === 'fantome' ? 'standard' : '', preset: stmPreset(), nb: 1,
      finition: {}, options: STM.voie === 'humain' ? { pose: STM.pose || 'hasard', sourire: 1 } : {} }).then(function(r){
      if (!STM) return;
      STM.prix = (r && r.ok && r.coutMax != null) ? r.coutMax : null;
      stmDessiner();
    });
  }
  function stmEnsemble(){ return !!(STM && STM.ens && STM.voie === 'humain' && ensFaces().length >= 2); }
  // les pièces photographiées de l ensemble, nommées dans l ordre de leurs images
  function ensNommees(){ return ENS ? ENS.pieces.filter(function(x){ return x.face; }).slice(0, 3).map(function(x){ return { nom: String(x.nom || '').trim(), type: x.type }; }) : []; }
  function stmChoisies(){
    // L'ENSEMBLE : UNE génération, la face de la 1re pièce en tête, les autres avec elle (imagesEnsemble).
    if (stmEnsemble()) return [{ role: 'devant', src: ensFaces()[0], on: true, ens: true }];
    return STM.photos.filter(function(p){ return p.on && p.src; });
  }
  function stmFermer(){ if (!STM || STM.enCours) return; var v = STM.voile; STM = null; if (v) v.remove(); }
  function ouvrirStudio(){
    if (!P || !P.appeler) return;
    var dos = photoDos();
    if (!IMAGE && !dos && ensFaces().length < 2) return;   // au moins une photo (ou un ensemble de 2 faces) (2026-10-21, sa demande) : le bouton est grisé sans elle
    STU_ORIG = { devant: photoVetement() || '', dos: dos || '' };
    var v = document.createElement('div'); v.className = 'voile stm-voile';
    v.innerHTML = '<div class="boite stm-boite" role="dialog" aria-modal="true"><div class="aide">${T("Chargement du Studio…")}</div></div>';
    document.body.appendChild(v);
    STM = { voile: v, photos: [{ role: 'devant', src: photoVetement() || '', on: !!photoVetement() }, { role: 'dos', src: dos || '', on: !!dos }],
      // Par défaut : le vêtement SANS mannequin, fond transparent (2026-10-20, sa demande : « c est lui qui sera le plus utilisé »).
      voie: 'fantome', modele: 'sophia', preset: 'transparent', prix: null, etats: {}, enCours: false,
      // (2026-12-04, lot 2) UN ENSEMBLE : le mannequin virtuel porte toutes les pièces, en une génération — proposé d'office.
      ens: ensFaces().length >= 2 };
    if (STM.ens) STM.voie = 'humain';
    // (2026-10-25, audit) Plus de fermeture d un clic à côté : comme les autres
    // boîtes de cette fenêtre, le Studio ne se ferme que par son bouton (ou Échap).
    var charger = STM_PRESETS ? Promise.resolve({ ok: true, presets: STM_PRESETS }) : P.appeler('studio:presets');
    charger.then(function(r){
      if (!STM) return;
      if (!r || !r.ok) { STM.erreur = expliquer(r); stmDessiner(); return; }
      STM_PRESETS = r.presets || [];
      if (STM.voie !== 'fantome') STM.preset = (STM_PRESETS[0] || {}).cle || '';
      stmDessiner(); stmEstimer();
      // l article a déjà ses photos portées : leur décor est proposé d office
      if (ID) P.appeler('studio:decorDe', String(ID)).then(function(q){ if (STM && !STM.decor && !STM.enCours && q && q.ok && q.decor) { STM.decor = q.decor; stmDessiner(); } });
    });
  }
  function stmDessiner(){
    if (!STM) return;
    var b = STM.voile.querySelector('.stm-boite'), occ = STM.enCours;
    if (STM.erreur) { b.innerHTML = '<h3>${T("Studio")}</h3><p class="aide">' + esc(STM.erreur) + '</p><div class="pied2"><button type="button" id="stm-x">${T("Fermer")}</button></div>'; document.getElementById('stm-x').onclick = stmFermer; return; }
    var lib = { devant: '${T("Devant")}', dos: '${T("Dos")}' };
    var cartes = STM.photos.map(function(p, i){
      var et = STM.etats[p.role] || '';
      return '<div class="stm-photo' + (p.on && p.src ? ' on' : '') + '"><div class="stm-vign">'
        + (p.src ? '<img src="' + esc(p.src) + '" alt="">' : '<span>' + (p.role === 'dos' ? '${T("Pas de photo du dos")}' : '${T("Aucune photo")}') + '</span>') + '</div>'
        + '<label><input type="checkbox" data-stm-on="' + i + '"' + (p.on && p.src ? ' checked' : '') + (p.src && !occ ? '' : ' disabled') + '> <b>' + lib[p.role] + '</b></label>'
        + (et ? '<div class="stm-etat">' + esc(et) + '</div>' : '') + '</div>';
    }).join('');
    // (lot 2) EN ENSEMBLE, la section 1 montre les PIÈCES (leur face) : c'est elles que le mannequin portera.
    if (stmEnsemble()) cartes = ENS.pieces.filter(function(x){ return x.face; }).map(function(x){
      return '<div class="stm-photo on"><div class="stm-vign"><img src="' + esc(x.face) + '" alt=""></div>'
        + '<label><b>' + esc(x.nom || '${T("Pièce")}') + '</b></label>'
        + (STM.etats.devant ? '<div class="stm-etat">' + esc(STM.etats.devant) + '</div>' : '') + '</div>';
    }).join('');
    var voies = STM_VOIES.map(function(x){
      return '<button type="button" class="stm-voie' + (STM.voie === x.cle ? ' on' : '') + '" data-stm-voie="' + x.cle + '"' + (occ ? ' disabled' : '') + '><b>' + x.t + '</b><span>' + x.d + '</span></button>';
    }).join('');
    var fonds = (STM.voie === 'fantome' ? [{ cle: 'transparent', label: '${T("Fond transparent")}' }] : []).concat(STM_PRESETS || []);
    var n = stmChoisies().length, prix = STM.prix != null && n ? ' — ≈ ' + szArgentSymbole(szArgentNombre(STM.prix * n, 2)) : '';
    b.innerHTML = '<div class="stm-tete"><h3>' + '${T("Photos de « {p} »")}'.replace('{p}', esc(val('p-nom').trim() || '${T("cet article")}')) + '</h3></div>'
      + '<div class="stm-titre">' + (stmEnsemble() ? '${T("1. Les pièces de l’ensemble")}' : '${T("1. Les photos")}') + '</div><div class="stm-photos">' + cartes + '</div>'
      + '<div class="stm-titre">${T("2. La présentation")}</div><div class="stm-voies">' + voies + '</div>'
      + (STM.voie === 'humain' && ensFaces().length >= 2 ? '<label class="stm-sourire stm-ens"><input type="checkbox" id="stm-ens"' + (STM.ens ? ' checked' : '') + (occ ? ' disabled' : '') + '> '
          + '${T("Porter l’ensemble complet ({n} pièces) — une seule génération")}'.replace('{n}', ensFaces().length) + '</label>' : '')
      + (STM.voie === 'humain' ? '<div class="stm-desc"><label for="stm-desc">${T("Décrivez la scène, la tenue et les accessoires (facultatif)")}</label>'
          + '<textarea id="stm-desc" rows="2" maxlength="300" placeholder="${T("Ex. : sur une plage au coucher du soleil, chapeau de paille, sandales, souriante")}"' + (occ ? ' disabled' : '') + '>' + esc(STM.desc || '') + '</textarea>'
          + '<label class="stm-sourire"><input type="checkbox" id="stm-sourire"' + (STM.sourire === false ? '' : ' checked') + (occ ? ' disabled' : '') + '> ${T("Mannequin souriant")}</label></div>' : '')
      // LE DÉFROISSAGE (7.70.8) : sans mannequin ET défroissé en un seul appel The New Black, au même prix ; coché par défaut
      + (STM.voie === 'fantome' ? '<label class="stm-sourire stm-defr"><input type="checkbox" id="stm-defroisser"' + (STM.defroisser === false ? '' : ' checked') + (occ ? ' disabled' : '') + '> ${T("Défroisser le vêtement")} <span class="aide">${T("(même prix)")}</span></label>' : '')
      + '<div class="stm-regl">'
      + (STM.voie === 'humain' ? '<label>${T("Pose")} <select id="stm-pose"' + (occ ? ' disabled' : '') + '>'
        + STM_POSES.map(function(p){ return '<option value="' + p[0] + '"' + ((STM.pose || 'hasard') === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></label><label>${T("Cadrage")} <select id="stm-cadre"' + (occ ? ' disabled' : '') + '>' + cadragesOptions(STM.cadrage) + '</select></label>' : '')
      + '<label>' + (STM.voie === 'humain' ? '${T("Décor")}' : '${T("Fond")}') + ' <select id="stm-fond"' + (occ ? ' disabled' : '') + '>'
      + (STM.voie === 'humain' ? szDecorsOptions(STM.decor || 'pro') : fonds.map(function(p){ return '<option value="' + esc(p.cle) + '"' + (p.cle === STM.preset ? ' selected' : '') + '>' + esc(p.label) + '</option>'; }).join('')) + '</select></label></div>'
      + (STM.voie === 'humain' ? '<label class="stm-sourire"><input type="checkbox" id="stm-meme"' + (STM.meme === false ? '' : ' checked') + (occ ? ' disabled' : '') + '> ${T("Même personne et même décor que les photos déjà faites")}</label>' : '')
      + '<div class="pied2"><button type="button" id="stm-annuler"' + (occ ? ' disabled' : '') + '>${T("Fermer")}</button>'
      + '<button type="button" class="prim" id="stm-go"' + (occ || !n ? ' disabled' : '') + '>' + (occ ? '${T("Génération en cours…")}' : '${T("Générer et placer dans la fiche")}' + prix) + '</button></div>';
    var $ = function(id){ return document.getElementById(id); };
    b.querySelectorAll('[data-stm-on]').forEach(function(cb){ cb.onchange = function(){ STM.photos[+cb.getAttribute('data-stm-on')].on = cb.checked; stmDessiner(); }; });
    b.querySelectorAll('[data-stm-voie]').forEach(function(x){ x.onclick = function(){
      STM.voie = x.getAttribute('data-stm-voie');
      if (STM.voie !== 'fantome' && STM.preset === 'transparent') STM.preset = (STM_PRESETS[0] || {}).cle || '';
      if (STM.voie === 'fantome' && !STM.choisiFond) STM.preset = 'transparent';
      stmDessiner(); stmEstimer(); }; });
    if ($('stm-fond')) $('stm-fond').onchange = function(){ if (STM.voie === 'humain') { STM.decor = this.value; return; } STM.preset = this.value; STM.choisiFond = true; stmEstimer(); };
    if ($('stm-cadre')) $('stm-cadre').onchange = function(){ STM.cadrage = this.value; };
    if ($('stm-pose')) $('stm-pose').onchange = function(){ STM.pose = this.value; };
    if ($('stm-desc')) $('stm-desc').oninput = function(){ STM.desc = this.value; };
    if ($('stm-meme')) $('stm-meme').onchange = function(){ STM.meme = this.checked; };
    if ($('stm-sourire')) $('stm-sourire').onchange = function(){ STM.sourire = this.checked; };
    if ($('stm-ens')) $('stm-ens').onchange = function(){ STM.ens = this.checked; stmDessiner(); };
    if ($('stm-defroisser')) $('stm-defroisser').onchange = function(){ STM.defroisser = this.checked; };
    $('stm-annuler').onclick = stmFermer;
    $('stm-go').onclick = stmGenerer;
  }
  function stmSource(src, fini){
    if (/^data:/.test(src) || !(P && P.imageLocale)) { fini(src); return; }
    P.imageLocale(src).then(function(d){ fini(d || src); }, function(){ fini(src); });
  }
  function stmGenerer(){
    if (!STM || STM.enCours) return;
    var liste = stmChoisies(); if (!liste.length) return;
    STM.enCours = true; STM.etats = {}; stmDessiner();
    var refDevant = '', refMannequin = '', echec = false;
    var suite = function(i){
      if (!STM) return;
      if (i >= liste.length) {
        STM.enCours = false;
        if (!echec) { dire('${T("Photos du Studio placées dans la fiche. Enregistrez la fiche pour les attacher.")}', 'bon'); stmFermer(); }
        else stmDessiner();
        return;
      }
      var p = liste[i];
      STM.etats[p.role] = '${T("Génération…")}'; stmDessiner();
      stmSource(p.src, function(img){
       var autres = p.ens ? ensFaces().slice(1, 3) : [], locales = [];
       var chargerAutres = function(k, fini){ if (k >= autres.length) { fini(); return; } stmSource(autres[k], function(d){ locales.push(d); chargerAutres(k + 1, fini); }); };
       chargerAutres(0, function(){
        // (2026-12-22) la photo du DOS part avec son angle, et se porte de dos : sinon le générateur invente un devant
        var saisie = stmSaisie(img); saisie.role = p.role; if (p.role === 'dos' && saisie.options) saisie.options.pose = 'back';
        // la 2e photo de la même demande : la personne et le décor de la 1re
        if (saisie.geste === 'humain' && refMannequin) saisie.modeleRef = refMannequin;
        if (locales.length) { saisie.imagesEnsemble = locales; saisie.pieces = ensNommees(); }
        P.appeler('studio:traiter', saisie).then(function(r){
          if (!STM) return;
          if (!r || !r.ok) { STM.etats[p.role] = '✗ ' + expliquer(r); echec = true; suite(liste.length); return; }
          if (saisie.geste === 'humain' && !refMannequin) refMannequin = r.image;
          /* RANGÉE DANS LA PHOTOTHÈQUE D ABORD (7.70.10, sa remarque : « tu n enregistres pas les photos de dos dans la
             photothèque ») : le Studio de la fiche posait le rendu tel quel, en donnée — ni le devant ni le dos n étaient
             rangés. Chaque photo est maintenant importée, étiquetée (article et rôle), et la fiche reçoit son ADRESSE ;
             un rangement raté garde la donnée, rien ne se perd. */
          var poser = function(im){
            if (p.role === 'devant') refDevant = im;
            STM.etats[p.role] = '${T("Rangement dans la photothèque…")}'; stmDessiner();
            var nom = (val('p-sku') || val('p-nom').trim() || 'studio') + '-' + (p.role === 'dos' ? 'dos' : 'devant');
            // parentTnb : l empreinte de l image rendue par The New Black — la photo finie lui est rattachée (cabine d essayage)
            P.appeler('studio:enregistrer', { image: im, nom: nom, cadrer: saisie.geste === 'humain' ? false : undefined, produit: ID ? String(ID) : '', produitNom: val('p-nom').trim(), role: p.role, parentTnb: r.empreinte || '', decor: r.decor || '' }).then(function(e){
              if (!STM) return;
              var ok = !!(e && e.ok && e.url);
              /* (2026-12-04) LE RENDU D'ENSEMBLE ne remplace JAMAIS une photo principale déjà posée : c'est elle (et le dos,
                 « sans mannequin ») que la cabine d'essayage prépare. Sans photo principale, il le devient. */
              poserDuStudio({ url: ok ? e.url : im, role: (p.ens && IMAGE) ? 'autre' : p.role, code: (e && e.code) || '' }, function(){
                if (!STM) return;
                STM.etats[p.role] = '✓ ' + (ok ? '${T("Placée dans la fiche et rangée dans la photothèque")}' : '${T("Placée dans la fiche (non rangée dans la photothèque)")}');
                suite(i + 1);
              });
            });
          };
          /* LA COULEUR DE L ORIGINAL (2026-10-20, sa capture : le gris taupe devenu gris bleuté). Chaque résultat est
             mesuré contre SA photo d origine et ramené sur elle dès qu il s en écarte (ΔE > 6) ; le dos, contre le
             devant déjà accordé — les deux faces portent alors la même teinte. */
          // (lot 2) UN ENSEMBLE se pose tel quel : accorder ses couleurs sur la 1re pièce teindrait les autres.
          if (p.ens) {
            /* (2026-12-28, sa demande : « un haut et un bas doivent bien se combiner ») LE RENDU EST REGARDÉ avant d entrer dans la fiche :
               une pièce manquante ou changée est montrée, et la personne décide. */
            STM.etats[p.role] = '${T("Vérification des pièces…")}'; stmDessiner();
            P.appeler('studio:verifierEnsemble', { image: r.image, sources: [img].concat(locales), pieces: ensNommees(), cadrage: STM.cadrage || '' }).then(function(q){
              if (!STM) return;
              if (!q || !q.ok || q.bon) { poser(r.image); return; }
              szConfirmer({ prudent: true, titre: '${T("Placer ce résultat ?")}',
                texte: '${T("Pièces reconnues : {n} sur {t}.")}'.replace('{n}', q.n).replace('{t}', q.total) + (q.resume ? ' ' + q.resume : ''),
                oui: '${T("Placer dans la fiche")}', non: '${T("Ne pas placer")}' }).then(function(ok){
                  if (!STM) return;
                  if (ok) { poser(r.image); return; }
                  STM.etats[p.role] = '✗ ${T("Non placée")}'; echec = true; suite(liste.length);
                });
            });
            return;
          }
          // une scène portée : la couleur du vêtement seul est déjà ramenée à l original ; accorder l image entière teindrait le décor
          if (saisie.geste === 'humain') { poser(r.image); return; }
          var ref = p.role === 'dos' && refDevant ? refDevant : img;
          STM.etats[p.role] = '${T("Accord de la couleur sur l’original…")}'; stmDessiner();
          P.appeler('studio:teinte', { image: r.image, reference: ref }).then(function(t){
            if (t && t.ok && t.meme && t.deltaE <= 6) { poser(r.image); return; }
            /* ⚠ L ACCORD EST VÉRIFIÉ (2026-10-21, sa capture : un dos nettement plus foncé que le devant) : après un
               passage, on remesure ; encore à plus de ΔE 4, un second passage — on ne pose jamais un accord à moitié fait. */
            P.appeler('studio:harmoniser', { image: r.image, reference: ref }).then(function(hh){
              var im1 = hh && hh.ok ? hh.image : r.image;
              if (!(hh && hh.ok)) { poser(im1); return; }
              P.appeler('studio:teinte', { image: im1, reference: ref }).then(function(t2){
                if (t2 && t2.ok && t2.meme && t2.deltaE <= 4) { poser(im1); return; }
                P.appeler('studio:harmoniser', { image: im1, reference: ref }).then(function(h2){ poser(h2 && h2.ok ? h2.image : im1); });
              });
            });
          });
        });
       });
      });
    };
    suite(0);
  }
  document.addEventListener('keydown', function(ev){ if (ev.key === 'Escape' && STM && !STM.enCours) { ev.stopPropagation(); stmFermer(); } }, true);
  /* ══ CORRIGER LES PHOTOS (2026-12-29, sa demande : « les mêmes contrôles que sur l importation, pour mes photos encore croches, en format
     mannequin ou froissées ») ══ Chaque photo est d abord vérifiée et corrigée au poste, sans frais ; celles qui sont cochées sont ensuite
     regénérées, une génération chacune, au prix du bouton. L ancienne et la nouvelle se comparent : rien n entre dans la fiche sans choix. */
  var RFX = null, RFX_PAR = 4;
  var RFX_DITS = { droit: '${T("encore de travers")}', plis: '${T("des plis restent")}', mannequin: '${T("reste du mannequin")}', forme: '${T("forme changée")}', silhouette: '${T("proportions changées")}',
    vue: '${T("angle ou pièce changés")}', motif: '${T("motif redessiné")}', couleur: '${T("couleur différente")}', couleurVue: '${T("couleur à vérifier")}', vues: '${T("couleur accordée à la face")}',
    cadrage: '${T("cadrage")}', fond: '${T("fond irrégulier")}', bords: '${T("contours")}', details: '${T("détails perdus")}', nettete: '${T("moins nette")}', resolution: '${T("petite image")}', regard: '${T("non vérifiée par l’IA")}', integrite: '${T("comparez avec l’ancienne")}', pixels: '${T("mesure impossible")}' };
  /* UN BIJOU OU UN ACCESSOIRE (2026-12-31, sa demande) : la photo du fournisseur est refaite en HD, pas « défroissée ». Un accessoire en tissu
     garde le traitement des vêtements : son imprimé serait redessiné. */
  function ficheAcc(){ return val('p-cat') === 'accessoires'; }
  function ficheBijou(){ return ficheAcc() && !ENS && !/foulard|écharpe|echarpe|châle|étole|chapeau|tuque|bonnet|casquette|béret|gants|mitaines|scarf|shawl|gloves/i.test(val('p-nom')); }
  function rfxListe(){
    var L = [], vus = {};
    var ajout = function(src, role, nom, piece){ if (!src || vus[src]) return; vus[src] = 1; L.push({ src: src, role: role, nom: nom, piece: piece || null, etat: 'attente', choix: 'avant' }); };
    if (ENS && ENS.montage && IMAGE === ENS.montage) vus[IMAGE] = 1;   // l image composée a son propre bouton
    if (ENS && ENS.portee) vus[ENS.portee] = 1;
    ajout(IMAGE, 'devant', '${T("Devant")}'); ajout(photoDos(), 'dos', '${T("Dos")}');
    if (ficheBijou()) couleurs().slice(1).forEach(function(c){ var v = PARCOUL[c] || {}; ajout(v.main || v.principale, 'couleur', c); });
    clesGrille().forEach(function(k, i){ ajout(VUES[k], 'autre', 'Photo ' + (i + 1)); });
    if (ENS) ENS.pieces.forEach(function(x){ var pc = { nom: String(x.nom || '').trim(), type: x.type }, n = pc.nom || '${T("Pièce")}'; ajout(x.face, 'devant', n, pc); ajout(x.dos, 'dos', n + ' · ${T("Dos")}', pc); });
    return L;
  }
  function rfxSaisie(p){
    var f = p.piece ? null : RFX.L.filter(function(q){ return q.role === 'devant' && !q.piece; })[0];
    return { src: p.src, role: p.role, piece: p.piece, bijou: !!RFX.bijou, fond: RFX.fond || '', fondForce: !!RFX.fondP && RFX.fond !== 'auto' && RFX.fond !== RFX.fondP, produit: ID ? String(ID) : '', cle: cleStudio(), nom: val('p-nom').trim(), sku: val('p-sku'), categorie: val('p-cat'), description: val('p-desc') || '',
      couleurs: couleurs(), face: f && f !== p && f.genre === 'isolee' ? rfxImage(f) : '' };
  }
  function rfxImage(p){ return p.choix === 'apres' && p.apres ? (p.apres.url || p.apres.image) : p.src; }
  function ouvrirRefaire(){
    if (!P || !P.appeler || RFX) return;
    var L = rfxListe(), bij = ficheBijou(); if (!L.length) return;
    var v = document.createElement('div'); v.className = 'voile'; v.innerHTML = '<div class="boite rfx-b" role="dialog" aria-modal="true" aria-label="${T("Corriger les photos")}"></div>';
    document.body.appendChild(v);
    RFX = { voile: v, L: L, page: 0, prix: null, occ: true, pay: false, dit: '', bijou: bij, fond: 'auto', fondP: '' };
    var moi = RFX; rfxDessiner();
    // le fond de ses photos déjà faites : un produit = un fond
    if (bij) P.appeler('studio:fondBijou', ID ? String(ID) : cleStudio()).then(function(r){ if (RFX !== moi || !r || !r.ok || !r.fond) return; moi.fond = moi.fondP = r.fond; rfxDessiner(); });
    P.appeler('studio:estimer', bij ? { geste: 'bijou', nb: 1 } : { geste: 'fantome', palier: 'standard', defroisser: true, preset: '', nb: 1, finition: {}, options: {} }).then(function(r){ if (r && r.ok && bij && r.geste !== 'bijou') r = { ok: false, motif: 'estimation' }; if (RFX !== moi) return; moi.prix = r && r.ok && r.coutMax != null ? Number(r.coutMax) : null; if (moi.prix == null) moi.dit = expliquer(r); rfxDessiner(); });
    var un = function(i){
      if (RFX !== moi) return;
      if (i >= L.length) { moi.occ = false; rfxDessiner(); return; }
      var p = L[i]; p.etat = 'verif'; rfxDessiner();
      P.appeler('produit:photoVerifier', rfxSaisie(p)).then(function(r){
        if (RFX !== moi) return;
        p.etat = 'pret';
        if (!r || !r.ok) { p.genre = ''; p.erreur = expliquer(r); }
        else { p.genre = r.genre; p.drape = !!r.drape; p.travers = !!r.aRedresser; p.on = bij ? !!IMPORT && (p.role === 'devant' || p.role === 'couleur') : p.travers;
          if (r.image) { p.apres = { image: r.image, vues: r.vues }; p.choix = p.role === 'autre' ? 'apres' : 'avant'; } }
        un(i + 1);
      });
    };
    un(0);
  }
  // LE POURCENTAGE SUR LA PHOTO, comme à l importation : lu au moteur, mis à jour sur place, il ne recule jamais
  function rfxPc(p){ var a = p.av || { pct: 1, phase: 'preparation' };
    return '<span class="rfx-pc" id="rfx-pc">' + a.pct + ' %<small>' + (a.phase === 'controle' ? '${T("contrôle de qualité…")}' : a.phase === 'generation' ? '${T("génération")}' : '${T("préparation")}') + '</small><i><b style="width:' + a.pct + '%"></b></i></span>'; }
  function rfxSuivre(moi, p){
    p.av = null; clearInterval(moi.pcT);
    moi.pcT = setInterval(function(){
      if (RFX !== moi || p.etat !== 'cours') { clearInterval(moi.pcT); return; }
      P.appeler('produit:photoAvance').then(function(a){
        if (RFX !== moi || p.etat !== 'cours' || !a || !a.ok || a.pct == null) return;
        p.av = { pct: Math.max(p.av ? p.av.pct : 1, a.pct), phase: a.phase };
        var el = document.getElementById('rfx-pc'); if (el) el.outerHTML = rfxPc(p);
      });
    }, 1000);
  }
  function rfxPeut(p){ return p.etat === 'pret' && (p.genre === 'isolee' || p.genre === 'decor'); }
  function rfxDit(p){
    if (p.etat === 'attente') return ['', '${T("En attente")}'];
    if (p.etat === 'verif') return ['', '${T("Vérification…")}'];
    if (p.etat === 'cours') return ['', '${T("Génération en cours…")}'];
    if (RFX && RFX.pay && p.on && rfxPeut(p)) return ['', '${T("En attente")}'];
    if (p.erreur) return ['non', p.erreur];
    if (p.genre === 'portee') return ['', '${T("Mannequin virtuel : laissée telle quelle")}'];
    if (p.genre === 'pliee') return ['', '${T("Vêtement plié : laissée telle quelle")}'];
    if (p.apres && p.apres.qc) {
      var q = p.apres.qc, m = (q.controles || []).filter(function(c){ return c.r === (q.verdict === 'non' ? 'non' : 'att'); }).map(function(c){ return RFX_DITS[c.cle] || c.cle; }).slice(0, 2).join(', ');
      return q.verdict === 'ok' ? ['ok', '${T("Réussie")}'] : [q.verdict, (q.verdict === 'non' ? '${T("À refaire")}' : '${T("À regarder")}') + (m ? ' : ' + m : '')];
    }
    if (RFX && RFX.bijou) return ['', '${T("Photo du fournisseur")}'];
    if (p.genre === 'decor') return ['att', '${T("Photo sur décor : le vêtement sera isolé")}'];
    if (p.travers) return ['att', '${T("De travers ou pose du mannequin : à regénérer")}'];
    if (p.apres) return ['ok', '${T("Correction sans frais prête")}'];
    if (p.drape) return ['', '${T("Pièce drapée : jugez l’aplomb à l’œil")}'];
    return ['ok', '${T("Aucun défaut mesuré")}'];
  }
  function rfxDessiner(){
    if (!RFX) return;
    var b = RFX.voile.firstChild, occ = RFX.occ, L = RFX.L, np = Math.ceil(L.length / RFX_PAR), coches = L.filter(function(p){ return p.on && rfxPeut(p); }), neufs = L.filter(function(p){ return p.apres && p.choix === 'apres'; });
    RFX.page = Math.max(0, Math.min(np - 1, RFX.page));
    var cartes = L.slice(RFX.page * RFX_PAR, RFX.page * RFX_PAR + RFX_PAR).map(function(p){
      var i = L.indexOf(p), d = rfxDit(p), seg = function(c, t){ return '<button type="button" data-rfx-ch="' + i + ':' + c + '" aria-pressed="' + (p.choix === c) + '" class="' + (p.choix === c ? 'on' : '') + '"' + (occ ? ' disabled' : '') + '>' + t + '</button>'; };
      return '<div class="rfx-c"><div class="rfx-im"><img src="' + esc(rfxImage(p)) + '" alt="">' + (p.etat === 'cours' ? rfxPc(p) : '') + '</div><b>' + esc(p.nom) + '</b>'
        + '<div class="rfx-ch"' + (p.apres ? '' : ' style="visibility:hidden"') + '>' + seg('avant', '${T("Ancienne")}') + seg('apres', '${T("Nouvelle")}') + '</div>'
        + '<div class="rfx-e ' + d[0] + '" title="' + esc(d[1]) + '">' + esc(d[1]) + '</div>'
        + '<label' + (rfxPeut(p) ? '' : ' style="visibility:hidden"') + '><input type="checkbox" data-rfx-on="' + i + '"' + (p.on ? ' checked' : '') + (occ ? ' disabled' : '') + '> ${T("Regénérer")}</label></div>';
    }).join('');
    b.innerHTML = RFX.bijou ? '<h3>${T("Bijou HD")}</h3><p>${T("Chaque photo cochée est refaite en photo de catalogue, une seule fois : métal net, parties cachées complétées. Comparez l’ancienne et la nouvelle avant de placer.")}</p>'
      + '<p><label>${T("Fond")} <select id="rfx-fond"' + (occ ? ' disabled' : '') + '>' + szFondsBijou(RFX.fond) + '</select></label> ' + (RFX.fondP && RFX.fond !== RFX.fondP ? '${T("Ses autres photos ont un fond différent : refaites-les aussi.")}' : '${T("Le même fond sert à toutes les photos de ce produit.")}') + '</p>'
      : '<h3>${T("Corriger les photos")}</h3><p>${T("Cochez les photos croches, froissées ou qui gardent la forme du mannequin. Chaque photo cochée est regénérée une seule fois.")}</p>';
    b.innerHTML += '<div class="rfx-g">' + cartes + '</div>'
      + (np > 1 ? '<div class="mesv-pages"><button type="button" data-rfx-p="-1"' + (RFX.page ? '' : ' disabled') + ' aria-label="${T("Photos précédentes")}">‹</button><span>' + (RFX.page + 1) + ' / ' + np + '</span><button type="button" data-rfx-p="1"' + (RFX.page < np - 1 ? '' : ' disabled') + ' aria-label="${T("Photos suivantes")}">›</button></div>' : '')
      + '<div class="rfx-n" role="status">' + esc(RFX.dit || '${T("La cabine d’essayage déjà préparée est conservée. L’aperçu 3D garde les anciennes photos tant qu’il n’est pas refait.")}') + '</div>'
      + '<div class="pied2"><button type="button" id="rfx-x"' + (occ ? ' disabled' : '') + '>${T("Fermer")}</button>'
      + '<button type="button" id="rfx-go"' + (occ || !coches.length || RFX.prix == null ? ' disabled' : '') + '>' + (RFX.pay ? '${T("Génération en cours…")}' : '${T("Regénérer les photos cochées")}' + (coches.length && RFX.prix != null ? ' (' + coches.length + ') · ≈ ' + szArgentSymbole(szArgentNombre(RFX.prix * coches.length, 2)) + ' US' : '')) + '</button>'
      + '<button type="button" class="prim" id="rfx-ok"' + (occ || !neufs.length ? ' disabled' : '') + '>${T("Placer les nouvelles")}' + (neufs.length ? ' (' + neufs.length + ')' : '') + '</button></div>';
    b.querySelectorAll('[data-rfx-on]').forEach(function(c){ c.onchange = function(){ L[+c.getAttribute('data-rfx-on')].on = c.checked; rfxDessiner(); }; });
    b.querySelectorAll('[data-rfx-ch]').forEach(function(c){ c.onclick = function(){ var x = c.getAttribute('data-rfx-ch').split(':'); L[+x[0]].choix = x[1]; rfxDessiner(); }; });
    b.querySelectorAll('[data-rfx-p]').forEach(function(c){ c.onclick = function(){ RFX.page += +c.getAttribute('data-rfx-p'); rfxDessiner(); }; });
    var rf = document.getElementById('rfx-fond'); if (rf) rf.onchange = function(){ RFX.fond = rf.value; rfxDessiner(); };
    document.getElementById('rfx-x').onclick = rfxFermer; document.getElementById('rfx-go').onclick = rfxGenerer; document.getElementById('rfx-ok').onclick = rfxPlacer;
  }
  function rfxGenerer(){
    if (!RFX || RFX.occ || RFX.prix == null) return;
    var moi = RFX, L = moi.L.filter(function(p){ return p.on && rfxPeut(p); }); if (!L.length) return;
    moi.occ = moi.pay = true; moi.dit = '';
    var fin = function(){ moi.occ = moi.pay = false; rfxDessiner(); chargerCouts(); };
    var un = function(i){
      if (RFX !== moi) return;
      if (i >= L.length) { fin(); return; }
      var p = L[i], s = rfxSaisie(p); p.etat = 'cours'; p.erreur = ''; moi.page = Math.floor(moi.L.indexOf(p) / RFX_PAR); rfxSuivre(moi, p); rfxDessiner();
      s.prixAnnonce = moi.prix; if (p.apres && p.apres.qc) s.qc = p.apres.qc;
      P.appeler('produit:photoRefaire', s).then(function(r){
        if (RFX !== moi) return;
        p.etat = 'pret';
        if (!r || !r.ok) {
          if (r && r.motif === 'prix_change' && r.prixReel != null) moi.prix = Number(r.prixReel);
          p.erreur = expliquer(r);
          // une photo sans angle lisible n arrête pas les autres ; un refus du service ou du prix, oui : rien d autre ne part
          if (r && ['photo_detail', 'angle_illisible', 'photo_portee', 'photo_illisible', 'photo_format'].indexOf(r.motif) >= 0) { p.on = false; un(i + 1); return; }
          moi.dit = '${T("Arrêté : les photos suivantes n’ont pas été lancées.")}'; fin(); return;
        }
        if (p.apres && p.apres.id) P.appeler('produit:photoRefuser', p.apres.id);   // l essai précédent est remplacé
        if (moi.bijou && r.fond) moi.fond = moi.fondP = r.fond;   // les suivantes reprennent ce fond
        p.apres = { url: r.url, id: r.id, qc: r.qc }; p.on = false; p.choix = r.qc && r.qc.verdict === 'non' ? 'avant' : 'apres';
        un(i + 1);
      });
    };
    un(0);
  }
  function rfxClore(){ var v = RFX && RFX.voile; RFX = null; if (v) v.remove(); }
  function rfxFermer(){
    if (!RFX || RFX.occ) return;
    var n = RFX.L.filter(function(p){ return p.apres && p.apres.id && p.choix === 'apres'; }).length;
    if (!n) { rfxJeter(); rfxClore(); return; }
    szConfirmer({ prudent: true, titre: '${T("Fermer sans placer les nouvelles photos ?")}', texte: '${T("Les photos déjà générées restent dans la photothèque.")}', oui: '${T("Fermer")}', non: '${T("Revenir")}' }).then(function(ok){ if (ok && RFX) { rfxJeter(); rfxClore(); } });
  }
  // un rendu écarté par choix quitte la photothèque ; l ancienne photo, elle, n a pas bougé
  function rfxJeter(){ RFX.L.forEach(function(p){ if (p.apres && p.apres.id && p.choix === 'avant') P.appeler('produit:photoRefuser', p.apres.id); }); }
  function rfxRemplacer(a, n){
    if (IMAGE === a) IMAGE = n;
    Object.keys(VUES).forEach(function(k){ if (VUES[k] === a) VUES[k] = n; });
    if (DOS_SRC === a) DOS_SRC = n;
    Object.keys(PARCOUL).forEach(function(c){ var v = PARCOUL[c] || {}; if (v.main === a) v.main = n; if (v.principale === a) v.principale = n; });
    if (ENS) ENS.pieces.forEach(function(x){ if (x.face === a) x.face = n; if (x.dos === a) x.dos = n; });
  }
  function rfxPlacer(){
    if (!RFX || RFX.occ) return;
    var moi = RFX, L = moi.L.filter(function(p){ return p.apres && p.choix === 'apres'; }), poses = [], rates = 0; moi.occ = true; moi.dit = '${T("Rangement dans la photothèque…")}'; rfxDessiner();
    var un = function(i){
      if (RFX !== moi) return;
      if (i >= L.length) {
        moi.occ = false;
        poses.forEach(function(x){ rfxRemplacer(x[0].src, x[1]); });
        var piece = ENS && ENS.montage && poses.some(function(x){ return x[0].piece; });
        poses.forEach(function(x){ x[0].src = x[1]; x[0].apres = null; x[0].choix = 'avant'; });
        if (poses.length) { dessinerVues(); montrerImage(IMAGE); majIa(); dessiner3d(); majFicheBientot(); }
        if (rates) { rfxDessiner(); return; }
        rfxJeter(); rfxClore();
        dire(piece ? '${T("Photos remplacées. Refaites l’image de l’ensemble, puis enregistrez la fiche.")}' : '${T("Photos remplacées. Enregistrez la fiche pour les garder.")}', 'bon');
        return;
      }
      var p = L[i]; if (p.apres.url) { poses.push([p, p.apres.url]); un(i + 1); return; }
      var s = rfxSaisie(p); s.image = p.apres.image;
      P.appeler('produit:photoPoser', s).then(function(r){ if (r && r.ok && r.url) poses.push([p, r.url]); else { rates++; moi.dit = p.nom + ' : ' + expliquer(r); } un(i + 1); });
    };
    un(0);
  }
  document.addEventListener('keydown', function(ev){ if (ev.key === 'Escape' && RFX && !RFX.occ && document.body.lastElementChild === RFX.voile) { ev.stopPropagation(); rfxFermer(); } }, true);
  function suivreStudio(){
    if (RET_T) return;
    var tour = function(){ if (!document.hidden) releverStudio(); };
    tour();
    RET_T = setInterval(tour, 2000);
  }
  function releverStudio(){
    if (RET_OCC) return;
    P.appeler('studio:retours', cleStudio()).then(function(r){
      if (!r || !r.ok) return;
      var l = (r.retours || []).filter(function(x){ return !RET_VU[x.id]; });
      if (!l.length) return;
      RET_OCC = true;
      var suite = function(i){
        if (i >= l.length) { RET_OCC = false; return; }
        RET_VU[l[i].id] = 1;
        poserDuStudio(l[i], function(){ P.appeler('studio:retourPris', cleStudio(), l[i].id); suite(i + 1); });
      };
      suite(0);
    });
  }
  // Une case libre pour une photo : la première libre (mode simple), ou « Autre » puis les côtés (mode angles).
  function caseLibre(){
    var cles = modeStandard() ? (function(){ var x = []; for (var i = 1; i <= MAX_PHOTOS; i++) x.push('libre' + i); return x; })() : ['autres', 'coteG', 'coteD'];
    for (var i = 0; i < cles.length; i++) if (!VUES[cles[i]]) return cles[i];
    return '';
  }
  function ajouterLibre(url){ var k = caseLibre(); if (k) VUES[k] = url; return k; }
  function nomRoleStudio(r){ return r === 'dos' ? '${T("Dos")}' : (r === 'autre' ? '${T("Autre")}' : '${T("Devant")}'); }
  function poserDuStudio(it, fini){
    var url = it.url, role = it.role || 'autre';
    var conclure = function(ou){
      dessinerVues(); montrerImage(IMAGE); majIa(); dessiner3d();
      try { Assist.fil(); } catch (e) {}
      dire(ou ? '${T("Photo du Studio posée ({r}) — {c}. Enregistrez la fiche pour l’attacher.")}'.replace('{r}', nomRoleStudio(role)).replace('{c}', ou)
        : '${T("Plus de case libre pour la photo du Studio {c} : retirez une photo, puis rouvrez la fiche.")}'.replace('{c}', it.code || ''), ou ? 'bon' : 'att');
      fini();
    };
    var deja = function(){ return url === IMAGE || Object.keys(VUES).some(function(k){ return VUES[k] === url; }); };
    if (deja()) { fini(); return; }
    try { if (P && P.premierPlan) P.premierPlan(); } catch (e) {}
    var retirerVue = function(a){ if (!a) return; Object.keys(VUES).forEach(function(k){ if (VUES[k] === a) delete VUES[k]; }); if (DOS_SRC === a) DOS_SRC = ''; };
    if (role === 'devant') {
      if (!IMAGE) { IMAGE = url; conclure('${T("photo principale")}'); return; }
      /* L ORIGINALE EST RETIRÉE (2026-10-20, sa demande : « quand tu termines les photos avec le Studio, tu dois retirer
         les anciennes aussi ») : la photo traitée prend sa place, et l originale quitte la fiche — l enregistrement
         efface du stockage ce qui n est plus cité. */
      if (STU_ORIG && STU_ORIG.devant && IMAGE === STU_ORIG.devant) { var a0 = IMAGE; IMAGE = url; retirerVue(a0); STU_ORIG.devant = ''; conclure('${T("photo principale")}'); return; }
      szConfirmer({ prudent: true, titre: '${T("Remplacer la photo principale ?")}',
        texte: '${T("Nouvelle photo du Studio ({c}). La photo actuelle est conservée.")}'.replace('{c}', it.code || ''),
        oui: '${T("Remplacer")}', non: '${T("Ajouter aux photos")}' }).then(function(ok){
          if (ok) { var a = IMAGE; IMAGE = url; ajouterLibre(a); conclure('${T("photo principale")}'); }
          else conclure(ajouterLibre(url) ? '${T("case libre")}' : '');
        });
      return;
    }
    if (role === 'dos') {
      if (!modeStandard()) {
        if (!VUES.derriere) { VUES.derriere = url; conclure('${T("case « Derrière »")}'); return; }
        if (STU_ORIG && STU_ORIG.dos && VUES.derriere === STU_ORIG.dos) { var a1 = VUES.derriere; VUES.derriere = url; retirerVue(a1); STU_ORIG.dos = ''; conclure('${T("case « Derrière »")}'); return; }
        szConfirmer({ prudent: true, titre: '${T("Remplacer la photo « Derrière » ?")}',
          texte: '${T("Nouvelle photo du Studio ({c}). La photo actuelle est conservée.")}'.replace('{c}', it.code || ''),
          oui: '${T("Remplacer")}', non: '${T("Ajouter aux photos")}' }).then(function(ok){
            if (ok) { var a = VUES.derriere; VUES.derriere = url; ajouterLibre(a); conclure('${T("case « Derrière »")}'); }
            else conclure(ajouterLibre(url) ? '${T("case libre")}' : '');
          });
        return;
      }
      var marquer = function(){ var k = ajouterLibre(url); if (k) DOS_SRC = url; conclure(k ? '${T("marquée « Dos »")}' : ''); };
      if (!photoDos()) { marquer(); return; }
      if (STU_ORIG && STU_ORIG.dos && photoDos() === STU_ORIG.dos) { var a2 = STU_ORIG.dos; STU_ORIG.dos = ''; retirerVue(a2); marquer(); return; }
      szConfirmer({ prudent: true, titre: '${T("Marquer la nouvelle photo « Dos » ?")}',
        texte: '${T("Nouvelle photo du Studio ({c}). La photo actuelle est conservée.")}'.replace('{c}', it.code || ''),
        oui: '${T("Marquer « Dos »")}', non: '${T("Ajouter aux photos")}' }).then(function(ok){
          if (ok) marquer(); else conclure(ajouterLibre(url) ? '${T("case libre")}' : '');
        });
      return;
    }
    conclure(ajouterLibre(url) ? '${T("case libre")}' : '');
  }
  // À l ouverture d une fiche : les photos du Studio étiquetées pour elle et pas encore posées sont PROPOSÉES.
  function proposerPrevues(){
    if (!ID) return;
    P.appeler('studio:retours', String(ID), { prevues: true }).then(function(r){
      var b = document.getElementById('p-studio-attente');
      PREVUES = (r && r.ok && r.prevues) ? r.prevues : [];
      if ((r && r.ok && (r.retours || []).length)) suivreStudio();
      if (!b) return;
      b.style.display = PREVUES.length ? '' : 'none';
      b.innerHTML = PREVUES.length ? (PREVUES.length > 1 ? '${T("{n} photos du Studio attendent cette fiche.")}' : '${T("{n} photo du Studio attend cette fiche.")}').replace('{n}', String(PREVUES.length))
        + ' <button type="button" id="p-studio-placer">${T("Les placer")}</button>' : '';
    });
  }
  function placerPrevues(){
    var l = PREVUES.slice(); PREVUES = [];
    var b = document.getElementById('p-studio-attente'); if (b) b.style.display = 'none';
    var suite = function(i){ if (i < l.length) poserDuStudio({ url: l[i].url, role: l[i].role, code: l[i].code }, function(){ suite(i + 1); }); };
    suite(0);
  }
  window.addEventListener('pagehide', function(){ if (RET_T) { clearInterval(RET_T); RET_T = null; } });

  /* LA TAILLE DES CASES (2026-10-26) : la carte Photos remplit l'étape ; on donne à la principale toute la hauteur
     (moins ses gestes), puis on cherche la PLUS GRANDE case (3:4) qui tient — grille du dos et des photos
     additionnelles, puis la fibre — dans la colonne de droite. Recalculée au dessin, à l'ouverture de l'étape, au
     redimensionnement. */
  /* ⚠⚠ (2026-11-22, sa capture en 9.1.6 : « toujours pas corrigé » — Fibre agrandie encore sous le pied) Rapetisser les cases
     ne suffit pas quand ce sont les CARTES fixes (cabine, 3D, vidéo) qui mangent la hauteur : sur un petit écran, même à
     48 px la fibre sortait. Deux paliers de RESSERREMENT, essayés seulement si le bas sort encore : 1) cartes et fibre
     resserrées, explications sur une ligne ; 2) les explications des cartes tombent (le bouton reste, le texte au survol).
     Chaque calcul repart du palier 0 : agrandir la fenêtre rend la mise en page aérée. */
  function ajusterPhotos(){ _ajusterPhotos(0); }
  /* (2026-11-23, piste A) La colonne de gauche porte la photo principale, la rangée de ses gestes et UNE rangée de vignettes
     (n cases de même largeur, 3:4) : la hauteur offerte H fixe tout d'un coup —
       H = principale (mw × 4/3) + gestes + titre des vignettes + vignette ((mw − écarts) / n × 4/3) + légende.
     La colonne de droite (les outils) garde sa hauteur naturelle ; si elle sort encore du bas, les deux paliers de
     resserrement d'avant (pf-serre, pf-serre2) s'appliquent. */
  function _ajusterPhotos(niv){
    var lp = document.querySelector('.carte.pf-photos .ligne-photos');
    if (!lp || !lp.offsetParent) return;
    var carte = lp.closest('.carte') || lp;

    if (!carte.__pvSuivi && typeof ResizeObserver !== 'undefined') {
      carte.__pvSuivi = true;
      var dernier = 0;
      new ResizeObserver(function(){ var hh = carte.clientHeight + 'x' + carte.clientWidth; if (hh !== dernier) { dernier = hh; requestAnimationFrame(ajusterPhotos); } }).observe(carte);
    }
    var rc = carte.getBoundingClientRect(), rl = lp.getBoundingClientRect();
    var H = Math.floor(rc.bottom - rl.top - (parseFloat(getComputedStyle(carte).paddingBottom) || 0) - 6), W = lp.clientWidth;
    var n = Math.max(1, document.querySelectorAll('#p-vues .vue').length);
    // (2026-12-28, sa capture : deux cases seulement s étiraient et leurs légendes sortaient de la carte) jamais moins de trois colonnes
    lp.style.setProperty('--pv-n', Math.max(3, n));
    /* (2026-11-25, sa demande : « je ne veux pas d'auto-ajustement à chaque ouverture ») Les tailles sont FIXÉES par le CSS
       (passe de propreté) : plus rien ne se recalcule ni ne saute après l'ouverture. Seul le nombre de cases se pose. */
    carte.classList.remove('pf-serre', 'pf-serre2');
    if (n || !n) return;
    if (!(H > 150 && W > 300)) return;
    var g = lp.querySelector('.pf-gestes'), gh = (g ? g.offsetHeight : 40) + 10;
    var t = lp.querySelector('#p-vues .pv-t'), th = (t ? t.offsetHeight : 18) + 8;
    var lg = 20, ec = 8 * (n - 1);
    // mw × 4/3 × (1 + 1/n) = H − gh − th − lg − 12 + ec × 4/(3n)
    var mw = (H - gh - th - lg - 12 + ec * 4 / (3 * n)) / ((4 / 3) * (1 + 1 / n));
    mw = Math.max(200, Math.min(mw, W * 0.46));
    lp.style.setProperty('--pv-main-w', Math.floor(mw) + 'px');
    lp.style.setProperty('--pv-main-h', Math.floor(mw * 4 / 3) + 'px');
    // La gauche tient-elle ? Sinon on rapetisse la principale par pas de 8 px (les vignettes suivent sa largeur).
    var bas = rc.bottom - (parseFloat(getComputedStyle(carte).paddingBottom) || 0) - 2;
    var gauche = lp.querySelector('.pf-gauche');
    for (var k = 0; k < 40 && gauche && gauche.getBoundingClientRect().bottom > bas && mw > 200; k++) {
      mw -= 8; lp.style.setProperty('--pv-main-w', Math.floor(mw) + 'px'); lp.style.setProperty('--pv-main-h', Math.floor(mw * 4 / 3) + 'px');
    }
    var outils = lp.querySelector('.pf-outils');
    if (outils && outils.getBoundingClientRect().bottom > bas && niv < 2) _ajusterPhotos(niv + 1);
  }
  window.addEventListener('resize', function(){ clearTimeout(window.__pvT); window.__pvT = setTimeout(ajusterPhotos, 80); });
  /* La case FIBRE (2026-10-26). FIBRE : l'image (data: neuve, ou adresse déjà en ligne) — vide, rien n'est envoyé. */
  var FIBRE = '', FIBRE_OCC = false, PRIX_FIBRE = 0.04;
  function dessinerFibre(){
    var z = document.getElementById('p-fibre-bloc'); if (!z) return;
    z.innerHTML = '<div class="pv-t">${T("Fibre agrandie")} <span class="pv-opt">${T("facultatif")}</span></div>'
      + '<div class="pv-fibre-l"><div class="cadre-fibre' + (FIBRE ? ' pleine' : '') + '">'
      + (FIBRE ? '<img src="' + esc(FIBRE) + '" alt="">' : '<span>${T("aucune")}</span>') + '</div>'
      + '<div class="pv-fibre-g">'
      + '<button type="button" id="p-fibre-gen"' + (!IMAGE || FIBRE_OCC ? ' disabled' : '') + '>'
      + (FIBRE_OCC ? '${T("Génération en cours…")} <span id="p-fibre-pc"></span>' : (FIBRE ? '${T("Regénérer le gros plan")}' : '${T("Générer le gros plan de la fibre")}'))
      + ' · ' + szArgentSymbole(szArgentNombre(PRIX_FIBRE, 2)) + ' US</button>'
      + (FIBRE ? '<button type="button" id="p-fibre-x">${T("Retirer")}</button>' : '')
      + (!IMAGE ? '<span class="pv-etat">${T("Choisissez d’abord la photo principale.")}</span>' : '')
      + '</div></div>';
  }
  /* ══ LE VÊTEMENT PLIÉ (2026-12-28, sa demande : « plié et dans un cadre vendeur en respectant les couleurs du vêtement ») ══
     decoupe : la pièce pliée détourée, gardée le temps de la fiche ; url : la photo placée. Le rendu payé reste au serveur :
     « Changer le cadre » ne coûte rien, même un autre jour. */
  var PLIE = { decoupe: '', url: '', cadre: 'clair', past: true, fibre: false, occ: false, prix: null, vus: '', de: '', image: '', deb: 0, pret: false, su: '' };
  var PLIE_CADRES = [['clair', '${T("Clair")}'], ['teinte', '${T("Teinté à la couleur du vêtement")}'], ['sombre', '${T("Sombre")}'],
    ['lin', '${T("Lin naturel")}'], ['bois', '${T("Bois chaud")}'], ['terre', '${T("Terre cuite")}'], ['rose', '${T("Rose poudré")}'], ['caramel', '${T("Caramel")}']];
  function plieRemettre(){ PLIE.decoupe = ''; PLIE.url = ''; PLIE.vus = ''; PLIE.image = ''; PLIE.occ = false; PLIE.deb = 0; PLIE.pret = false; PLIE.su = ''; PLIE.de = cleStudio(); }
  /* (2026-12-28) la fiche rouverte pendant (ou apres) la generation la retrouve : elle a ete payee, elle ne se relance pas */
  function plieRetrouver(){
    var cle = cleStudio(); if (PLIE.su === cle || !cle || !P || !P.appeler) return; PLIE.su = cle;
    var voir = function(){
      P.appeler('produit:plierEtat', cle).then(function(r){
        if (cle !== cleStudio() || !r || !r.ok) return;
        if (r.cours) { if (!PLIE.occ) { PLIE.occ = true; PLIE.deb = Date.now() - (r.ecoule || 0); PLIE.suivi = true; dessinerPlie(); } if (PLIE.suivi) setTimeout(voir, 3000); return; }
        if (PLIE.suivi) { PLIE.suivi = false; PLIE.occ = false; PLIE.deb = 0; }
        PLIE.pret = !!r.pret; if (!PLIE.occ) dessinerPlie();
      });
    };
    voir();
  }
  function plieEnFiche(){ return !!PLIE.url && Object.keys(VUES).some(function(k){ return VUES[k] === PLIE.url; }); }
  function dessinerPlie(){
    var z = document.getElementById('p-plie-bloc'); if (!z) return;
    if (PLIE.de !== cleStudio()) plieRemettre();
    plieRetrouver();
    var la = plieEnFiche(), pret = !la && !PLIE.decoupe && PLIE.pret && !!IMAGE;
    z.innerHTML = '<div class="pv-t">${T("Vêtement plié")} <span class="pv-opt">${T("facultatif")}</span></div>'
      + '<div class="pv-fibre-l"><div class="cadre-fibre' + (la ? ' pleine' : '') + '">' + (la ? '<img src="' + esc(PLIE.url) + '" alt="">' : '<span>${T("aucune")}</span>') + '</div>'
      + '<div class="pv-fibre-g"><button type="button" id="p-plie-gen"' + (!IMAGE || PLIE.occ || PLIE.prix == null ? ' disabled' : '') + '>'
      + (PLIE.occ ? '${T("Génération en cours…")} <span id="p-plie-pc">(' + pliePourcent() + ' %)</span>' : (la || PLIE.decoupe ? '${T("Regénérer")}' : '${T("Générer la photo pliée")}'))
      + (PLIE.prix != null && !PLIE.occ ? ' · ' + szArgentSymbole(szArgentNombre(PLIE.prix, 2)) + ' US' : '') + '</button>'
      + (la || PLIE.decoupe || pret ? '<button type="button" id="p-plie-cadre"' + (PLIE.occ ? ' disabled' : '') + '>' + (pret ? '${T("Voir la photo générée")}' : '${T("Changer le fond")}') + '</button>' : '') + '</div></div>';
    if (PLIE.prix == null && !PLIE.demande && P && P.appeler) { PLIE.demande = true; pliePrix(); }
    // la photo pliée de cette fiche, reconnue parmi ses photos (une seule question par jeu de photos)
    var u = Object.keys(VUES).map(function(k){ return VUES[k]; }).filter(function(x){ return /^https:/.test(x); }), cle = u.join();
    if (!la && u.length && cle !== PLIE.vus && P && P.appeler) {
      PLIE.vus = cle;
      P.appeler('produit:plierDe', u).then(function(r){ if (cle === PLIE.vus && r && r.ok && r.url) { PLIE.url = r.url; PLIE.cadre = r.cadre || 'clair'; PLIE.past = r.pastilles !== false; PLIE.fibre = !!r.fibre; if (!PLIE.decoupe) PLIE.decoupe = r.decoupe || ''; dessinerPlie(); } });
    }
  }
  function pliePrix(){
    P.appeler('studio:estimer', { geste: 'fantome', palier: 'standard', defroisser: true, preset: '', nb: 1, finition: {}, options: {} }).then(function(r){
      PLIE.prix = r && r.ok && r.coutMax != null ? Number(r.coutMax) : null; dessinerPlie();
    });
  }
  function plieSaisie(){ return { image: photoVetement(), produit: ID ? String(ID) : '', cle: cleStudio(), nom: val('p-nom').trim(), sku: val('p-sku'), categorie: val('p-cat') }; }
  function genererPlie(gratuit){
    if (!IMAGE || PLIE.occ) return;
    var cle = cleStudio(), s = plieSaisie();
    PLIE.occ = true; PLIE.deb = Date.now(); dessinerPlie(); dire('');
    var lancer = function(im){
      s.image = im; if (!gratuit) s.prixAnnonce = PLIE.prix;
      P.appeler(gratuit ? 'produit:plierReprendre' : 'produit:plier', s).then(function(r){
        if (cle !== cleStudio()) return;
        PLIE.occ = false; PLIE.deb = 0;
        if (r && r.motif === 'prix_change' && r.prixReel != null) PLIE.prix = Number(r.prixReel);
        if (!r || !r.ok || !r.decoupe) { dessinerPlie(); dire((r && r.detail) || expliquer(r), r && r.motif === 'prix_change' ? 'att' : 'err'); return; }
        PLIE.decoupe = r.decoupe; dessinerPlie(); if (!gratuit) chargerCouts(); dire(''); ouvrirPlie(r.couleurMotif);
      });
    };
    stmSource(photoVetement(), lancer);
  }
  function ouvrirPlie(alerte){
    var v = document.createElement('div'), n = 0; v.className = 'voile';
    v.innerHTML = '<div class="boite plie-b" role="dialog" aria-modal="true" aria-label="${T("Vêtement plié")}"><h3>${T("Vêtement plié")}</h3><div class="plie-l"><div class="plie-im" id="plie-im"></div><div class="plie-r">'
      + '<label for="plie-c">${T("Fond")}</label><select id="plie-c">' + PLIE_CADRES.map(function(c){ return '<option value="' + c[0] + '"' + (c[0] === PLIE.cadre ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select>'
      + '<label class="plie-o"><input type="checkbox" id="plie-p"' + (PLIE.past ? ' checked' : '') + '> ${T("Pastilles de couleur")}</label>'
      + '<label class="plie-o"><input type="checkbox" id="plie-f"' + (PLIE.fibre && FIBRE ? ' checked' : '') + (FIBRE ? '' : ' disabled') + '> ${T("Fibre agrandie")}</label>'
      + (alerte ? '<p class="aide">⚠ ${T("Couleur à vérifier")}</p>' : '') + '</div></div>'
      + '<div class="pied2"><button type="button" id="plie-x">${T("Fermer")}</button><button type="button" class="prim" id="plie-ok" disabled>${T("Placer dans la fiche")}</button></div></div>';
    document.body.appendChild(v);
    var $ = function(id){ return document.getElementById(id); }, clore = function(){ document.removeEventListener('keydown', ech, true); v.remove(); };
    var ech = function(ev){ if (ev.key === 'Escape' && !$('plie-x').disabled) { ev.stopPropagation(); clore(); } };
    document.addEventListener('keydown', ech, true);
    var refaire = function(){
      var moi = ++n; PLIE.cadre = $('plie-c').value; PLIE.past = $('plie-p').checked; PLIE.fibre = $('plie-f').checked; $('plie-ok').disabled = true;
      P.appeler('produit:plierCadre', { decoupe: PLIE.decoupe, cadre: PLIE.cadre, pastilles: PLIE.past, fibre: PLIE.fibre ? FIBRE : '' }).then(function(r){
        if (moi !== n || !v.isConnected) return;
        if (!r || !r.ok) { $('plie-im').textContent = expliquer(r); return; }
        PLIE.image = r.image; $('plie-im').innerHTML = '<img src="' + r.image + '" alt="">'; $('plie-ok').disabled = false;
      });
    };
    $('plie-c').onchange = $('plie-p').onchange = $('plie-f').onchange = refaire; $('plie-x').onclick = clore;
    $('plie-ok').onclick = function(){
      var place = plieEnFiche() ? Object.keys(VUES).filter(function(k){ return VUES[k] === PLIE.url; })[0] : caseLibre();
      if (!place) { clore(); dire('${T("Aucune case libre. Retirez une photo, puis réessayez.")}', 'att'); return; }
      var cle = cleStudio(); $('plie-ok').disabled = $('plie-x').disabled = true;
      P.appeler('produit:plierPoser', { image: PLIE.image, decoupe: PLIE.decoupe, cadre: PLIE.cadre, pastilles: PLIE.past, fibre: PLIE.fibre && !!FIBRE, produit: ID ? String(ID) : '', nom: val('p-nom').trim(), sku: val('p-sku') }).then(function(r){
        if (cle !== cleStudio()) { clore(); return; }
        if (!r || !r.ok) { $('plie-ok').disabled = $('plie-x').disabled = false; dire(expliquer(r), 'err'); return; }
        clore(); VUES[place] = r.url; PLIE.url = r.url; dessinerVues(); dessinerPlie(); majFicheBientot();
        dire('${T("Photo pliée placée. Enregistrez la fiche.")}', 'bon');
      });
    };
    refaire();
  }
  /* L'ENSEMBLE (2026-12-04) : ENS = null (fiche ordinaire) ou { pieces: [{ nom, type, face, dos }] } (2 ou 3). */
  var ENS = null;
  var ENS_TYPES = [['haut', '${T("Haut")}'], ['bas', '${T("Bas")}'], ['robe', '${T("Robe")}'], ['jupe', '${T("Jupe")}'],
    ['pantalon', '${T("Pantalon")}'], ['veste', '${T("Veste")}'], ['manteau', '${T("Manteau")}'], ['accessoire', '${T("Accessoire")}']];
  function ensPieceVide(){ return { nom: '', type: '', face: '', dos: '' }; }
  function ensDepuisFiche(e){
    if (!e || typeof e !== 'object' || !Array.isArray(e.pieces) || !e.pieces.length) return null;
    return { pieces: e.pieces.slice(0, 3).map(function(x){ x = x || {}; return { nom: String(x.nom || ''), type: String(x.type || ''), face: String(x.face || ''), dos: String(x.dos || '') }; }),
      cabine: String(e.cabine || ''), portee: String(e.portee || ''), montage: String(e.montage || '') };
  }
  // (2026-12-04, lot 2) les photos de FACE des pièces, dans l'ordre — le mannequin virtuel du Studio les porte toutes.
  function ensFaces(){ return ENS ? ENS.pieces.map(function(x){ return x.face; }).filter(Boolean) : []; }
  function majBoutonCorr(){ var c = document.getElementById('p-corr'); if (c) c.disabled = !rfxListe().length; }
  function majBoutonStudio(){ majBoutonCorr(); var bs = document.getElementById('p-studio'); if (bs) bs.disabled = !IMAGE && !photoDos() && ensFaces().length < 2; }
  function ensPourEnvoi(){
    if (!ENS) return null;
    return { pieces: ENS.pieces.map(function(x){ return { nom: String(x.nom || '').trim(), type: x.type, face: x.face, dos: x.dos || '' }; }), cabine: ENS.cabine || '', portee: ENS.portee || '', montage: ENS.montage || '' };
  }
  function dessinerEns(){
    var z = document.getElementById('p-ens-bloc'); if (!z) return;
    function cadre(i, cote, src, lib){
      return '<button type="button" class="cadre-ens' + (src ? ' pleine' : '') + '" data-ens-ph="' + i + ':' + cote + '" title="' + lib + (cote === 'dos' && src ? ' — ${T("Maj+clic pour retirer")}' : '') + '">'
        + (src ? '<img src="' + esc(src) + '" alt="">' : '<span>' + lib + '</span>') + '</button>';
    }
    var h = '<div class="pv-t">${T("Ensemble")} <span class="pv-opt">${T("facultatif")}</span></div>'
      + '<label class="pv-ens-on"><input type="checkbox" id="p-ens-on"' + (ENS ? ' checked' : '') + '> ${T("Cette fiche vend un ensemble de 2 ou 3 pièces")}</label>';
    if (ENS) {
      h += '<div class="pv-ens-l">';
      ENS.pieces.forEach(function(pc, i){
        h += '<div class="pv-ens-p">' + cadre(i, 'face', pc.face, '${T("face")}') + cadre(i, 'dos', pc.dos, '${T("dos")}')
          + '<div class="pv-ens-c"><input type="text" maxlength="60" aria-label="${T("Nom de la pièce")}" data-ens-nom="' + i + '" value="' + esc(pc.nom) + '" placeholder="${T("Nom de la pièce")}">'
          + '<select aria-label="${T("Type de la pièce")}" data-ens-type="' + i + '"><option value="">${T("Type…")}</option>'
          + ENS_TYPES.map(function(t){ return '<option value="' + t[0] + '"' + (pc.type === t[0] ? ' selected' : '') + '>' + t[1] + '</option>'; }).join('')
          + '</select></div>'
          + (ENS.pieces.length > 2 ? '<button type="button" data-ens-x="' + i + '" title="${T("Retirer la pièce")}">×</button>' : '')
          + '</div>';
      });
      if (ENS.pieces.length < 3) h += '<div><button type="button" id="p-ens-plus">${T("Ajouter une troisième pièce")}</button></div>';
      h += '<div><button type="button" id="p-ens-img"' + (!IMAGE && ensFaces().length < ENS.pieces.length ? ' disabled' : '') + '>' + (ENS.montage && IMAGE === ENS.montage ? '${T("Refaire l’image de l’ensemble")}' : '${T("Créer l’image de l’ensemble")}') + '</button></div>';
      h += '<span class="pv-etat">${T("Vendu en ensemble seulement · une taille pour tout l’ensemble · stock propre")}</span></div>';
    }
    z.innerHTML = h;
    majBoutonStudio();
  }
  function gesteEns(ev){
    var t = ev.target;
    if (t.closest('#p-ens-img')) { ouvrirEnsImage(); return true; }
    if (t.closest('#p-ens-plus')) { if (ENS && ENS.pieces.length < 3) { ENS.pieces.push(ensPieceVide()); dessinerEns(); ajusterPhotos(); } return true; }
    var bx = t.closest('[data-ens-x]');
    if (bx) { if (ENS && ENS.pieces.length > 2) { ENS.pieces.splice(parseInt(bx.getAttribute('data-ens-x'), 10), 1); dessinerEns(); ajusterPhotos(); } return true; }
    var ph = t.closest('[data-ens-ph]');
    if (ph && ENS) {
      var pr = ph.getAttribute('data-ens-ph').split(':'), pc = ENS.pieces[parseInt(pr[0], 10)];
      if (!pc) return true;
      // Le DOS est facultatif : une case pleine se vide d'un clic avec Maj (sinon on remplace la photo).
      if (pr[1] === 'dos' && pc.dos && ev.shiftKey) { pc.dos = ''; dessinerEns(); return true; }
      choisirPhoto(function(ds){ if (ds && ds[0]) { pc[pr[1]] = ds[0]; dessinerEns(); if (pr[1] === 'face' && ENS && ENS.montage) dire('${T("Les pièces ont changé : refaites l’image de l’ensemble.")}', 'att'); } }, false);
      return true;
    }
    return false;
  }
  document.addEventListener('change', function(ev){
    var t = ev.target;
    if (t && t.id === 'p-ens-on') { ENS = t.checked ? (ENS || { pieces: [ensPieceVide(), ensPieceVide()] }) : null; dessinerEns(); dessinerCabine(); majFicheBientot(); ajusterPhotos(); return; }
    if (t && t.hasAttribute && t.hasAttribute('data-ens-type') && ENS) { var pc = ENS.pieces[parseInt(t.getAttribute('data-ens-type'), 10)]; if (pc) pc.type = t.value; }
  });
  document.addEventListener('input', function(ev){
    var t = ev.target;
    if (t && t.hasAttribute && t.hasAttribute('data-ens-nom') && ENS) { var pc = ENS.pieces[parseInt(t.getAttribute('data-ens-nom'), 10)]; if (pc) pc.nom = t.value; }
  });
  /* ══ L'IMAGE PRINCIPALE DE L'ENSEMBLE (2026-12-28, son modèle : la personne dans un beau décor, les pièces séparées à côté) ══ Ce qui manque
     est fait dans l ordre, au prix affiché : chaque pièce isolée, puis la photo portée. Le montage se compose au poste, gratuit. La cabine
     reçoit les pièces seules (ENS.cabine), jamais le montage. */
  function photoVetement(){ return ENS && ENS.montage && IMAGE === ENS.montage ? (ENS.portee || ENS.pieces[0].face || IMAGE) : IMAGE; }
  function cabFace(){ return (ENS && ENS.cabine) || IMAGE || ''; }
  function ouvrirEnsImage(){
    if (!ENS || !P || !P.appeler) return;
    if (ENS.pieces.some(function(x){ return !String(x.nom || '').trim() || !x.type; })) { dire('${T("Donnez un nom et un type à chaque pièce.")}', 'att'); return; }
    var moi = ENS, cle = cleStudio(), occ = false, etape = '', erreur = '', alerte = '', R = null, cx = 0.5, n = 0;
    var source = photoVetement(), E = { nettes: null, choix: ENS.pieces.map(function(){ return false; }), portee: ENS.portee || '', neuve: false, decor: '', pxP: null, pxM: null };
    // les photos d origine : la personne porte les vraies pièces, pas leur version isolée
    var faces0 = ENS.pieces.map(function(x){ return x.face; });
    var v = document.createElement('div'); v.className = 'voile';
    v.innerHTML = '<div class="boite plie-b" role="dialog" aria-modal="true" aria-label="${T("Image de l’ensemble")}"></div>';
    document.body.appendChild(v);
    var b = v.firstChild, $ = function(q){ return b.querySelector(q); };
    var ech = function(ev){ if (ev.key === 'Escape' && !occ) { ev.stopPropagation(); clore(); } };
    var clore = function(){ document.removeEventListener('keydown', ech, true); v.remove(); };
    document.addEventListener('keydown', ech, true);
    var prix = function(){ return E.choix.filter(Boolean).length * (E.pxP || 0) + (E.neuve ? (E.pxM || 0) : 0); };
    var dollars = function(x){ return szArgentSymbole(szArgentNombre(x, 2)) + ' US'; };
    var vig = function(u){ return '<span class="v">' + (u ? '<img src="' + esc(u) + '" alt="">' : '') + '</span>'; };
    var dessiner = function(){
      if (!v.isConnected) return;
      var h = '<h3>${T("Image de l’ensemble")}</h3>';
      if (R) {
        h += '<div class="plie-l"><div class="plie-im"><img src="' + R.image + '" alt=""></div><div class="plie-r"><label for="ens-cx">${T("Cadrage de la personne")}</label>'
          + '<input type="range" id="ens-cx" min="0" max="100" value="' + Math.round(cx * 100) + '"' + (occ ? ' disabled' : '') + '>' + (alerte ? '<p class="aide">⚠ ' + esc(alerte) + '</p>' : '') + (erreur ? '<p class="aide">✗ ' + esc(erreur) + '</p>' : '') + '</div></div>';
      } else {
        h += '<div class="ens-l">' + moi.pieces.map(function(x, i){
          return '<div class="ens-r">' + vig(x.face || source) + '<b>' + esc(x.nom) + '</b>' + (E.nettes ? '<label><input type="checkbox" data-ei="' + i + '"' + (E.choix[i] ? ' checked' : '') + (occ || !E.nettes[i] ? ' disabled' : '') + '> ' + (E.choix[i] ? '${T("À isoler")}' : '${T("Prête")}') + '</label>' : '') + '</div>';
        }).join('') + '<div class="ens-r">' + vig(E.neuve ? '' : E.portee) + '<b>${T("Photo portée")}</b>'
          + (E.neuve ? '<select id="ens-d" aria-label="${T("Décor")}"' + (occ ? ' disabled' : '') + '>' + szDecorsOptions(E.decor || 'ville_auto') + '</select><select id="ens-c" aria-label="${T("Cadrage")}"' + (occ ? ' disabled' : '') + '>' + cadragesOptions(E.cadrage) + '</select>' : '')
          + '<label><input type="checkbox" id="ens-n"' + (E.neuve ? ' checked' : '') + (occ || !E.portee ? ' disabled' : '') + '> ${T("Générer une nouvelle photo")}</label></div></div>'
          + (etape ? '<p class="aide">' + esc(etape) + '</p>' : '') + (erreur ? '<p class="aide">✗ ' + esc(erreur) + '</p>' : '');
      }
      var pret = E.nettes && (!E.choix.some(Boolean) || E.pxP != null) && (!E.neuve || E.pxM != null);
      h += '<div class="pied2"><button type="button" id="ens-x"' + (occ ? ' disabled' : '') + '>${T("Fermer")}</button><button type="button" class="prim" id="ens-ok"' + (occ || !(R || pret) ? ' disabled' : '') + '>'
        + (R ? '${T("Placer en photo principale")}' : '${T("Créer l’image")}' + (prix() ? ' · ' + dollars(prix()) : '')) + '</button></div>';
      b.innerHTML = h;
      $('#ens-x').onclick = clore; $('#ens-ok').onclick = R ? placer : lancer;
      b.querySelectorAll('[data-ei]').forEach(function(c){ c.onchange = function(){ E.choix[Number(c.getAttribute('data-ei'))] = c.checked; dessiner(); }; });
      if ($('#ens-n')) $('#ens-n').onchange = function(){ E.neuve = this.checked; dessiner(); };
      if ($('#ens-c')) $('#ens-c').onchange = function(){ E.cadrage = this.value; };
      if ($('#ens-d')) $('#ens-d').onchange = function(){ E.decor = this.value; };
      if ($('#ens-cx')) $('#ens-cx').onchange = function(){ cx = Number(this.value) / 100; composer(); };
    };
    var rate = function(r){ occ = false; etape = ''; erreur = (r && r.detail) || expliquer(r); if (r && r.motif === 'prix_change') tarifs(); dessiner(); };
    var tarifs = function(){
      P.appeler('studio:estimer', { geste: 'fantome', palier: 'standard', defroisser: true, preset: '', nb: 1, finition: {}, options: {} }).then(function(r){ E.pxP = r && r.ok && r.coutMax != null ? Number(r.coutMax) : null; dessiner(); });
      P.appeler('studio:estimer', { geste: 'humain', palier: '', preset: 'pro', nb: 1, finition: {}, options: { pose: 'hasard', sourire: 1 } }).then(function(r){ E.pxM = r && r.ok && r.coutMax != null ? Number(r.coutMax) : null; dessiner(); });
    };
    var composer = function(){
      var k = ++n; occ = true; erreur = ''; etape = '${T("Composition…")}'; dessiner();
      P.appeler('produit:ensMontage', { portee: E.portee, pieces: moi.pieces.map(function(x){ return { face: x.face, type: x.type }; }), cx: cx }).then(function(r){
        if (k !== n) return;
        if (!r || !r.ok) { rate(r); return; }
        occ = false; etape = ''; R = r; dessiner();
      });
    };
    var porter = function(){
      if (!E.neuve) { composer(); return; }
      etape = '${T("Photo portée en cours…")}'; dessiner();
      var toutes = faces0.every(Boolean), src = toutes ? faces0 : [source], L = [];
      var lire = function(i){
        if (i < src.length) { stmSource(src[i], function(d){ L.push(d); lire(i + 1); }); return; }
        var noms = moi.pieces.map(function(x){ return { nom: String(x.nom).trim(), type: x.type }; });
        P.appeler('studio:traiter', { geste: 'humain', preset: 'pro', apercu: false, image: L[0], imagesEnsemble: L.slice(1), pieces: noms, produit: ID ? String(ID) : '', produitNom: val('p-nom').trim(), produitSku: val('p-sku'), role: 'devant',
          options: { pose: 'hasard', sourire: 1, extra: '', cadrage: E.cadrage || 'entier', decor: E.decor || 'ville_auto' }, prixAnnonce: E.pxM }).then(function(r){
          if (!r || !r.ok || !r.image) { rate(r); return; }
          chargerCouts();
          P.appeler('studio:enregistrer', { image: r.image, nom: (val('p-sku') || 'ensemble') + '-porte', cadrer: false, produit: ID ? String(ID) : '', produitNom: val('p-nom').trim(), role: 'autre', parentTnb: r.empreinte || '', decor: r.decor || '' }).then(function(e){
            E.portee = (e && e.ok && e.url) || r.image; E.neuve = false; if (cle === cleStudio() && ENS === moi) moi.portee = E.portee;
            P.appeler('studio:verifierEnsemble', { image: r.image, sources: L, pieces: noms, cadrage: E.cadrage || '' }).then(function(q){
              alerte = q && q.ok && !q.bon ? '${T("Pièces à vérifier : {n} sur {t} reconnues.")}'.replace('{n}', q.n).replace('{t}', q.total) + (q.resume ? ' ' + q.resume : '') : '';
              composer();
            });
          });
        });
      };
      lire(0);
    };
    var lancer = function(){
      occ = true; erreur = '';
      var suite = function(i){
        if (i >= moi.pieces.length) { porter(); return; }
        if (!E.choix[i]) { suite(i + 1); return; }
        var x = moi.pieces[i]; etape = '${T("Isolement : {n}")}'.replace('{n}', x.nom); dessiner();
        P.appeler('produit:ensPiece', { image: x.face || source, i: i, deLEnsemble: !x.face, pieces: moi.pieces.map(function(q){ return { nom: String(q.nom).trim(), type: q.type }; }),
          prixAnnonce: E.pxP, produit: ID ? String(ID) : '', cle: cle, nom: val('p-nom').trim(), sku: val('p-sku') }).then(function(r){
          if (!r || !r.ok || !r.url) { rate(r); return; }
          x.face = r.url; E.choix[i] = false; E.nettes[i] = true; chargerCouts(); if (ENS === moi) dessinerEns();
          suite(i + 1);
        });
      };
      suite(0);
    };
    var placer = function(){
      if (cle !== cleStudio() || ENS !== moi) { clore(); return; }
      occ = true; erreur = ''; dessiner();
      P.appeler('produit:ensPoser', { image: R.image, planche: R.planche, produit: ID ? String(ID) : '', nom: val('p-nom').trim(), sku: val('p-sku') }).then(function(r){
        if (cle !== cleStudio() || ENS !== moi) { clore(); return; }
        if (!r || !r.ok) { rate(r); return; }
        var avant = IMAGE, reste = true, la = function(u){ return Object.keys(VUES).some(function(k){ return VUES[k] === u; }); };
        moi.portee = E.portee; moi.cabine = r.cabine;
        if (E.portee && E.portee !== avant && !la(E.portee)) ajouterLibre(E.portee);
        if (avant && avant !== moi.montage && !la(avant)) reste = !!ajouterLibre(avant);
        moi.montage = r.url; IMAGE = r.url; clore();
        dessinerEns(); dessinerVues(); montrerImage(IMAGE); majIa(); dessiner3d(); dessinerPlie(); dessinerFibre();
        dire(reste ? '${T("Image de l’ensemble placée. Enregistrez la fiche.")}' : '${T("Aucune case libre : l’ancienne photo principale reste dans la Photothèque.")}', reste ? 'bon' : 'att');
      });
    };
    etape = '${T("Analyse des photos…")}'; dessiner(); tarifs();
    P.appeler('produit:ensEtat', faces0).then(function(r){
      E.nettes = r && r.ok ? r.nettes : faces0.map(function(){ return false; }); E.choix = E.nettes.map(function(q){ return !q; });
      var fin = function(){ E.neuve = !E.portee; etape = ''; dessiner(); };
      if (E.portee || !ID) { fin(); return; }
      P.appeler('studio:decorDe', String(ID)).then(function(q){ if (q && q.ok) { E.portee = q.photo || ''; E.decor = q.decor || ''; } fin(); });
    });
  }
  function genererFibre(){
    if (!IMAGE || FIBRE_OCC) return;
    FIBRE_OCC = true; dessinerFibre(); dire('${T("Gros plan de la fibre : recherche de la zone de tissu…")}');
    P.appeler('produit:grosPlanZone', photoVetement()).then(function(rz){
      if (!rz || !rz.ok) {
        FIBRE_OCC = false; dessinerFibre();
        dire(rz && rz.motif === 'zone_introuvable' ? '${T("Aucune zone de tissu assez grande et unie dans la photo principale.")}' : expliquer(rz), 'err');
        return;
      }
      dire('${T("Gros plan de la fibre : rendu par l’IA… (environ 20 s)")}');
      P.appeler('produit:grosPlan', photoVetement(), rz.zone, 'pro', cleCouts(), PRIX_FIBRE).then(function(r){
        FIBRE_OCC = false;
        if (r && r.motif === 'prix_change' && r.prixReel != null) {
          PRIX_FIBRE = Number(r.prixReel); dessinerFibre();
          dire('${T("Le prix a changé. Confirmez de nouveau.")}', 'att');
          return;
        }
        if (!r || !r.ok || !r.image) { dessinerFibre(); dire((r && r.detail) || expliquer(r), 'err'); return; }
        FIBRE = r.image; dessinerFibre(); chargerCouts(); majFicheBientot();
        dire('${T("Gros plan de la fibre prêt — il sera enregistré avec la fiche.")}', 'bon');
      });
    });
  }
  function montrerImage(src){
    dessiner3d();   // le devant de l'aperçu 3D est la photo principale
    /* (2026-10-26, sa remarque « la description IA ne marche pas ») Le bouton « Rédiger avec l'IA » suit la photo
       principale ICI, à chaque affichage : à l'ouverture d'une fiche existante, il restait grisé — remplir() posait la
       photo sans le réévaluer. */
    majIa();
    dessinerFibre();
    dessinerPlie();
    dessinerEns();
    var v = document.getElementById('p-vign'); if (!v) return;
    v.classList.toggle('pleine', !!src);
    v.setAttribute('draggable', src ? 'true' : 'false');
    var bd = document.getElementById('p-detourer');
    if (bd) bd.disabled = !src;
    var bf = document.getElementById('p-fibre');
    if (bf) bf.disabled = !src;
    var bs = document.getElementById('p-studio');
    if (bs) bs.disabled = !src && !photoDos() && ensFaces().length < 2;
    v.innerHTML = src
      ? '<img src="' + esc(src) + '" alt="" draggable="false">'
        + '<button type="button" class="x" id="p-vider" title="${T("Retirer la photo")}">×</button>'
      : '${T("choisir une photo")}';
  }

  /* ── GLISSER-DEPOSER DES PHOTOS (demande le 2026-08-08, refait le 2026-10-18) ──
     ⚠ UNE SEULE REGLE, DANS LES DEUX MODES (photos simples et angles) : déposer une photo sur une case
     PLEINE les ÉCHANGE ; sur une case VIDE, elle s y DÉPLACE. La principale suit la même règle : une
     secondaire déposée sur elle prend sa place et l ancienne descend dans la case quittée — rien ne se perd.
     Avant (2026-10-18, sa capture) : les cases libres se « réordonnaient » en se tassant, si bien que glisser
     la photo 1 sur la case 2 vide la remettait… en 1 — rien ne bougeait, le geste semblait mort.
     ⚠ LE RÔLE « DOS » SUIT LA PHOTO, pas la case : DOS_SRC retient son adresse. Il ne tombe que si la photo
     devient la principale (le devant et le dos ne peuvent pas être la même photo). En mode angles, le dos
     est la case « Derrière » : c est une place, et la photo qu on y dépose devient le dos.
     Tout vit dans IMAGE et VUES, jamais dans l écran : le redessin repart de l état. */
  function libresOrdonnees(){
    return Object.keys(VUES).filter(function(k){ return k.indexOf('libre') === 0 && VUES[k]; })
      .sort(function(a, b){ return parseInt(a.slice(5), 10) - parseInt(b.slice(5), 10); })
      .map(function(k){ return VUES[k]; });
  }
  function valeurCase(k){ return k === 'principale' ? IMAGE : (VUES[k] || ''); }
  function poserCase(k, v){
    if (k === 'principale') { IMAGE = v || ''; return; }
    if (v) VUES[k] = v; else delete VUES[k];
  }
  function nomCase(k){ return k === 'principale' ? '${T("Photo principale")}' : nomVue(k); }
  // Déplace (case vide) ou échange (case pleine). Rend true si quelque chose a bougé.
  function deplacer(src, cible){
    if (!src || !cible || src === cible) return false;
    var a = valeurCase(src), b = valeurCase(cible);
    if (!a) return false;
    poserCase(cible, a);
    poserCase(src, b);
    var dosPerdu = false;
    if (DOS_SRC && IMAGE && IMAGE === DOS_SRC) { DOS_SRC = ''; dosPerdu = true; }
    montrerImage(IMAGE); dessinerVues(); majIa();
    var m;
    if (cible === 'principale' || src === 'principale') {
      m = (cible === 'principale' && b) || (src === 'principale' && b)
        ? '${T("Photo principale remplacée — l’ancienne a pris la case quittée.")}'
        : '${T("Photo déplacée dans « {0} ».")}'.split('{0}').join(nomCase(cible));
    } else {
      m = b ? '${T("Photos échangées : « {0} » et « {1} ».")}'.split('{0}').join(nomCase(src)).split('{1}').join(nomCase(cible))
        : '${T("Photo déplacée dans « {0} ».")}'.split('{0}').join(nomCase(cible));
    }
    if (dosPerdu) m += ' ${T("Elle ne peut plus servir de dos : la marque « Dos » est retirée.")}';
    dire(m, dosPerdu ? 'att' : 'bon');
    return true;
  }
  // Le clavier : ‹ › vers la case voisine, ⇤ avec la principale. Le foyer suit la photo dans sa nouvelle case.
  // Les cases de la GRILLE des photos supplémentaires (sans la case Dos) — la même liste au dessin et au clavier.
  function clesGrille(){
    var kd = modeStandard() ? cleDos() : 'derriere';
    return clesVues().filter(function(k){ return k !== 'derriere' && k !== kd; });
  }
  function deplacerAuClavier(cle, sens){
    var cles = clesGrille();
    var i = cles.indexOf(cle);
    if (i < 0) return;
    var cible = sens === 'p' ? 'principale' : cles[i + (sens === 'g' ? -1 : 1)];
    if (!cible) return;
    if (!deplacer(cle, cible)) return;
    var vers = sens === 'p' ? cle : cible;   // après ⇤, la case garde le foyer (elle porte l ancienne principale)
    var bt = document.querySelector('#p-vues [data-depl="' + sens + '"][data-cle="' + vers + '"]');
    if (bt && !bt.disabled) bt.focus();
    else { var autre = document.querySelector('#p-vues [data-cle="' + vers + '"]:not([disabled])'); if (autre) autre.focus(); }
  }
  var GLISSE = null; // 'principale' | cle de la vue tiree
  function nettoyerSurvol(){
    Array.prototype.forEach.call(document.querySelectorAll('.survol'), function(el){
      el.classList.remove('survol'); el.removeAttribute('data-geste');
    });
  }
  function finGlisser(){
    GLISSE = null;
    nettoyerSurvol();
    Array.prototype.forEach.call(document.querySelectorAll('.tire'), function(el){ el.classList.remove('tire'); });
  }
  // La case visée : la principale, un cadre, ou n importe quoi DANS la case (pastille, boutons, légende).
  function caseVisee(el){
    if (!el || !el.closest) return null;
    var v = el.closest('#p-vign'); if (v) return v;
    var c = el.closest('#p-vues [data-vue]'); if (c) return c;
    var w = el.closest('#p-vues .vue');
    return w ? w.querySelector('[data-vue]') : null;
  }
  function cleDe(el){ return el.id === 'p-vign' ? 'principale' : el.getAttribute('data-vue'); }
  document.getElementById('corps').addEventListener('dragstart', function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;
    var el = null;
    if (t.closest('#p-vign')) {
      if (!IMAGE) return;
      el = t.closest('#p-vign'); GLISSE = 'principale';
    } else {
      var c = t.closest('#p-vues [data-vue]');
      if (!c || !c.classList.contains('pleine')) return;
      el = c; GLISSE = c.getAttribute('data-vue');
    }
    try { ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', GLISSE); } catch (e) {}
    // La case qu on tire s estompe : on voit d où part la photo pendant tout le geste.
    setTimeout(function(){ if (GLISSE) el.classList.add('tire'); }, 0);
  });
  document.getElementById('corps').addEventListener('dragover', function(ev){
    if (!GLISSE) return;
    var t = caseVisee(ev.target);
    if (!t) { nettoyerSurvol(); return; }
    var k = cleDe(t);
    if (k === GLISSE) { nettoyerSurvol(); return; }
    ev.preventDefault();
    try { ev.dataTransfer.dropEffect = 'move'; } catch (e) {}
    if (t.classList.contains('survol')) return;
    nettoyerSurvol();
    t.classList.add('survol');
    // Ce que le dépôt va faire, écrit sur la case visée.
    t.setAttribute('data-geste', valeurCase(k) ? '${T("⇄ Échanger")}' : '${T("Déposer ici")}');
  });
  document.getElementById('corps').addEventListener('dragend', finGlisser);
  document.getElementById('corps').addEventListener('drop', function(ev){
    if (!GLISSE) return;
    var src = GLISSE;
    var t = caseVisee(ev.target);
    finGlisser();
    if (!t) return;
    ev.preventDefault();
    var cib = cleDe(t);
    if (cib === '__dos__' || (modeStandard() && cib === cleDos() && src !== 'principale')) {
      var vs = valeurCase(src);
      if (src === 'principale' || !vs) { dire('${T("La photo principale est le devant : glissez une photo supplémentaire dans la case Dos.")}', 'att'); return; }
      DOS_SRC = vs; dessinerVues(); dire('${T("Photo marquée comme dos.")}', 'bon'); return;
    }
    deplacer(src, cib);
  });
  var MAX_MO = 8;

  /* ══ LES MÉDIAS DE LA FICHE (2026-10-07) ══════════════════════════════════
     Trois champs facultatifs : mannequin { prenom, tailleCm, taillePortee },
     video (une adresse) et vue360 (8 à 36 adresses). La fenêtre ne garde que
     des data URL NEUVES ou des adresses déjà en ligne ; c est le site
     (_pfDoSave) qui dépose les neuves dans R2, par le même chemin que les
     photos — la fiche ne porte JAMAIS de data URL.
     ⚠ LE PLAFOND DE LA VIDÉO EST 5,5 Mo, ET IL NE SE DÉCIDE PAS ICI : le dépôt
     voyage en base64 (+33 %) dans une requête que PHP borne à 8 Mo
     (post_max_size, php.ini-production du Dockerfile). Au-delà, le serveur jette
     le corps sans un mot — d où le refus AVANT la lecture du fichier. */
  var VIDEO = '', VIDEO_OCTETS = 0, VUE360 = [], MQ_TAILLE = '';

  /* ══ L'APERÇU 3D GÉNÉRÉ ET LES COÛTS DE L'ARTICLE (2026-10-18 ; les coûts : 7.16.0) ═════════════════════════
     Sa décision : un VRAI modèle 3D par « Image to 3D » de The New Black (la vue 360° en images est retirée ; les vues
     déjà posées restent). Le poste y projette les VRAIES photos du devant et du dos, puis en contrôle la conformité.
     MOD3D : le modèle posé sur la fiche (adresse) ; un ancien aperçu Hunyuan reste tel quel, retirable.
     CLE_COUTS : la clé sous laquelle le journal des appels payants range ce qu'on dépense ICI —
     l'identifiant du produit, ou « brouillon:… » pendant une création (rattaché au vrai produit à
     l'enregistrement). COUTS : ce que le journal dit avoir dépensé pour cet article.
     G3D : la génération en cours, suivie dans la FILE DES GÉNÉRATIONS de la page principale. */
  var MOD3D = '', CLE_COUTS = '', COUTS = null;
  /* LE MODÈLE 3D NE PART QUE S IL A ÉTÉ CHANGÉ ICI (2026-10-21) : sinon une fiche ouverte avant qu une génération pose
     un nouveau modèle renvoyait l ancien (ou aucun) et l écrasait — et le nouveau fichier quittait le stockage. */
  var MOD3D0 = '';
  function sansModele3d(o){ if (MOD3D === MOD3D0) delete o.modele3d; return o; }
  var G3D = { conf: false, forcer: false, enCours: false, genId: '', etapes: null, minuterie: 0, verrou: null, vu: '', attente: null };
  /* LES DIX ÉTAPES viennent de la FILE (generations:etat) — sa condition : « aucune étape silencieuse ». Les libellés
     sont traduits ICI, par rang. The New Black met ~2 min 30 s à rendre le modèle ; le travail au poste, ~15 s. */
  var ETAPES_3D = ['${T("Envoi des photos")}', '${T("Génération 3D chez The New Black")}', '${T("Téléchargement du modèle")}',
    '${T("Détourage et recalage des photos devant/dos")}', '${T("Projection des photos sur le modèle")}', '${T("Relief inventé effacé sous les photos")}',
    '${T("Couleur fidèle")}', '${T("Compression")}', '${T("Contrôle de conformité")}', '${T("Dépôt (R2 et photothèque)")}', '${T("Posé sur la fiche")}'];
  /* (2026-10-19, sa demande) PLUS DE LONGUE BARRE D ÉTAPES ICI : le suivi détaillé passe par la NOTIFICATION (une petite
     fenêtre à part, en bas à droite de l écran) et la fenêtre Générations. La fiche garde UNE ligne d état discrète. */
  function dessinerEtapes3d(){
    var z = document.getElementById('p-3dg-etapes'); if (!z) return;
    var e = G3D.etapes || [], att = e.some(function(x){ return x.etat === 'attente'; }), err = e.some(function(x){ return x.etat === 'err'; });
    // En cours : tout est dans la bande du haut (bande3d) ; ici, seulement ce qui demande un geste.
    var t = att ? '${T("Aperçu 3D en attente de votre confirmation")}' : (err ? '${T("Aperçu 3D : échec")}' : '');
    z.style.display = t ? '' : 'none';
    z.innerHTML = t ? '<li class="' + (att ? 'attente' : 'err') + '">' + esc(t) + '</li>' : '';
  }
  /* LA GÉNÉRATION SE SUIT DANS LA FICHE (2026-12-31, sa capture : « la génération doit être dans la fiche et non externe ») : étape, temps restant, montant
     engagé, « Tout le détail » et « Annuler », sur UNE ligne, dans la bande au-dessus des photos (les outils, eux, sont grisés pendant ce temps). La carte
     en bas de l écran se tait tant que cette fiche est visible (fiche, plus bas ; src/taches.js) et reprend dès qu on la ferme ou la réduit.
     L avancement est calculé par la même règle que la carte (REGLE_JS). */
  var avancement3d = (function(){ ${REGLE_JS}
    return avancement; })();
  function duree3d(s){ s = Math.max(0, Math.round(s)); var m = Math.floor(s / 60), r = s % 60;
    return m ? '${T("{m} min {s} s")}'.replace('{m}', String(m)).replace('{s}', (r < 10 ? '0' : '') + r) : '${T("{s} s")}'.replace('{s}', String(s)); }
  function etat3d(garder){ return P.appeler('generations:etat', ID && document.visibilityState === 'visible' ? { fiche: String(ID), garder: garder || 0 } : {}); }
  function bande3d(g){
    var b = document.querySelector('.pf-photos > .p-verrou-photos'); if (!b) return;
    if (!g) { b.classList.remove('b3d'); b.removeAttribute('data-g'); return; }
    if (b.getAttribute('data-g') !== g.id) {   // bâtie une fois par génération : un clic n est jamais perdu entre deux lectures
      b.setAttribute('data-g', g.id); b.classList.add('b3d');
      b.innerHTML = '<div class="b3d-l"><span class="b3d-t"></span><button type="button" class="b3d-d">${T("Tout le détail")}</button><button type="button" class="b3d-a">${T("Annuler")}</button></div><div class="b3d-j"><i></i></div>';
      b.querySelector('.b3d-d').onclick = function(){
        var repli = function(){ P.appeler('generations:ouvrir'); };
        try { var r = P.ouvrirModule ? P.ouvrirModule('generations') : null; if (r && r.then) r.then(function(ok){ if (!ok) repli(); }, repli); else repli(); } catch (e) { repli(); }
      };
      b.querySelector('.b3d-a').onclick = function(){
        var x = G3D.g || g, ici = this;
        szConfirmer({ prudent: true, danger: true, titre: '${T("Arrêter la génération")}',
          texte: x.cout ? '${T("{m} engagés, non remboursables. Arrêter la génération ?")}'.replace('{m}', prixUS(x.cout).replace('≈ ', '')) : '${T("Arrêter la génération ?")}',
          oui: '${T("Arrêter la génération")}', non: '${T("Continuer")}' }).then(function(ok){
          if (!ok) return; ici.disabled = true;
          P.appeler('generations:agir', x.id, 'interrompre').then(function(r){ if (!r || !r.ok) { ici.disabled = false; dire(expliquer(r), 'err'); } });
        });
      };
    }
    G3D.g = g;
    var a = avancement3d(g, Date.now()), n = (g.etapeCourante || 0) + 1;
    var t = ['${T("Aperçu 3D")} ' + a.pct + ' %', '${T("étape {n}/{N}")}'.replace('{n}', String(n)).replace('{N}', String(g.etapes.length)) + ' : ' + (ETAPES_3D[g.etapeCourante] || '')];
    if (a.reste) t.push('${T("environ {t} restantes")}'.replace('{t}', duree3d(a.reste)));
    if (g.cout) t.push('${T("{m} engagés")}'.replace('{m}', prixUS(g.cout).replace('≈ ', '')));
    var z = b.querySelector('.b3d-t'); z.textContent = t.join(' · '); z.title = z.textContent + '. ${T("Photos verrouillées.")}';
    b.querySelector('.b3d-j i').style.width = a.pct + '%';
  }
  // Le verrou des photos : posé par une génération de CE produit (ici ou sur un autre poste), levé à sa fin.
  function verrouPhotos(v, g){
    G3D.verrou = v || null;
    document.documentElement.classList.toggle('photos-verrou', !!v);
    var txt = v ? ('${T("Aperçu 3D en cours ({p}, étape {e}). Photos verrouillées.")}'
      .replace('{p}', v.par || '—').replace('{e}', v.etape || '…')) : '';
    Array.prototype.forEach.call(document.querySelectorAll('.p-verrou-photos'), function(b){ if (g && b.parentNode.classList.contains('pf-photos')) return; b.textContent = txt; });
    bande3d(g || null);
  }
  // La conformité, dite en clair : « Conforme au devant : 98 % · au dos : 93 % ».
  function texteConformite(c){
    if (!c || c.devant == null) return '';
    return '${T("Conforme au devant : {d} % · au dos : {o} %")}'.replace('{d}', String(c.devant)).replace('{o}', String(c.dos))
      + (c.reliefEfface != null ? ' · ' + '${T("relief inventé effacé à {r} %")}'.replace('{r}', String(c.reliefEfface)) : '')
      + (c.teinteUniformite != null ? ' · ' + '${T("teinte uniforme à ΔE {u} (face/photo ΔE {p})")}'.replace('{u}', String(c.teinteUniformite)).replace('{p}', String(c.teinteEcartPhoto)) : '')
      + (c.structureDos != null ? ' · ' + '${T("structure du dos {s}")}'.replace('{s}', szNombre(c.structureDos, 2)) : '');
  }
  /* LE SUIVI : toutes les 2 s tant qu'une génération concerne cette fiche. ⚠ À la fin, le modèle posé par la
     génération REMPLACE celui de la fenêtre : sans cela, enregistrer la fiche ensuite remettrait l'ancien. */
  function suivre3d(){
    clearInterval(G3D.minuterie);
    var tour = function(){
      if (!ID) return;
      etat3d().then(function(r){
        var l = (r && r.ok && r.liste) ? r.liste.filter(function(x){ return x.produit === String(ID) && x.genre === '3d'; }) : [];
        var g = l.filter(function(x){ return x.id === G3D.genId; })[0]
          || l.filter(function(x){ return x.etat === 'cours' || x.etat === 'attente'; })[0]
          // À l ouverture : la plus récente des dernières 24 h, pour DIRE ce qu il est advenu (échec, interrompue…).
          || (!G3D.vu ? l.filter(function(x){ return Date.now() - (x.fin || x.debut || 0) < 24 * 3600000; })
               .sort(function(a, b){ return (b.fin || b.debut || 0) - (a.fin || a.debut || 0); })[0] : null) || null;
        if (!g) {
          // rien ici : peut-être sur un autre poste (le serveur le sait)
          P.appeler('produit:photosVerrou', ID).then(function(v){
            verrouPhotos(v && v.ok ? v.verrou : null);
            if (!(v && v.ok && v.verrou)) { G3D.enCours = false; clearInterval(G3D.minuterie); dessiner3d(); }
          });
          return;
        }
        G3D.genId = g.id; G3D.etapes = g.etapes; G3D.duree = g.dureeEstimee; G3D.attente = g.etat === 'attente' ? g : null;
        dessinerEtapes3d();
        var e = document.getElementById('p-3dg-etat');
        if (g.etat === 'cours') {
          G3D.enCours = true;
          verrouPhotos({ par: g.par, etape: (g.etapeCourante + 1) + '/' + g.etapes.length + ' · ' + (ETAPES_3D[g.etapeCourante] || '') }, g);
          if (e) e.textContent = '';
        } else {
          G3D.enCours = false; verrouPhotos(null);
          if (g.etat !== 'attente') clearInterval(G3D.minuterie);
          if (G3D.vu !== g.id + g.etat) {
            G3D.vu = g.id + g.etat;
            etat3d(12);   // la fin est dite ici : la carte ne la redit pas
            if (g.etat === 'echec' && document.visibilityState === 'visible') P.appeler('generations:agir', g.id, 'vu');
            if (g.etat === 'fini' && g.modele3d) {
              MOD3D = g.modele3d; MOD3D0 = g.modele3d; dessinerMedias();
              dire('${T("Aperçu 3D posé sur la fiche.")} ' + texteConformite(g.conformite), 'bon');
            } else if (g.etat === 'attente') dire('${T("Le modèle 3D ne correspond pas bien aux photos : il attend votre confirmation.")} ' + texteConformite(g.conformite), 'att');
            else if (g.etat === 'echec') dire('${T("L’aperçu 3D a échoué :")} ' + (g.message || ''), 'err');
            else if (g.etat === 'interrompu') dire('${T("Aperçu 3D interrompu.")} ' + (g.message || ''), 'att');
            else if (g.etat === 'rejete') dire('${T("Modèle 3D rejeté — rien n’a été posé sur la fiche.")}', 'att');
          }
          if (e) e.textContent = g.etat === 'attente' ? texteConformite(g.conformite) : '';
        }
        dessiner3d();
      });
    };
    tour();
    G3D.minuterie = setInterval(tour, 2000);
  }
  /* LE PRIX ANNONCÉ : 10 crédits × 0,065 $ (forfait Business) = 0,65 $ US. Il part avec la demande (prixAnnonce) :
     si le relais lit un autre barème chez The New Black, rien ne part et la fenêtre affiche le vrai montant. */
  var PRIX_3D = 0.65;
  function prixUS(x){ return '${T("≈ {n} $ US")}'.replace('{n}', szNombre(Math.round(x * 100) / 100, 2)); }
  function prix3d(){ return prixUS(PRIX_3D); }
  // La photo du dos : la vue « Derrière » (mode angles) ou la photo marquée « Dos » (mode simple).
  function photoDos(){
    if (!modeStandard()) return VUES.derriere || '';
    return (DOS_SRC && libresOrdonnees().indexOf(DOS_SRC) >= 0) ? DOS_SRC : '';
  }
  // Le brouillon retient la CASE de la photo du dos, pas l'image une seconde fois.
  function cleDos(){
    if (!DOS_SRC) return '';
    var k = Object.keys(VUES).filter(function(x){ return VUES[x] === DOS_SRC; })[0];
    return k || '';
  }
  /* (2026-12-28, sa demande : « une indication plus discrète qui ne déforme pas la zone ») CE QUI MANQUE, en deux mots, SUR le bouton
     grisé (dans l'en-tête, la pastille était coupée : « Dos re… ») ; la phrase entière au survol. */
  function raisonCourte3d(){
    if (!ID) return '${T("À enregistrer")}';
    if (G3D.verrou && !G3D.enCours) return '${T("En cours")}';
    if (G3D.attente) return '${T("À confirmer")}';
    if (!IMAGE) return '${T("Photo requise")}';
    if (ficheAcc() && !photoDos()) return '';
    return photoDos() ? '${T("Dos à changer")}' : '${T("Dos requis")}';
  }
  function raison3d(){
    if (!ID) return '${T("Enregistrez d’abord la fiche : l’aperçu 3D se pose directement sur elle, même si vous la fermez.")}';
    if (G3D.verrou && !G3D.enCours) return '${T("Un aperçu 3D est déjà en cours pour cet article.")}';
    if (G3D.attente) return '${T("Un modèle 3D attend votre confirmation pour cet article.")}';
    if (!IMAGE) return '${T("Choisissez d’abord la photo principale.")}';
    var d = photoDos();
    if (!d && ficheAcc()) return '';   // (2026-12-31) un bijou ou un accessoire n a pas besoin de dos
    if (!d) return '${T("Ajoutez une photo du dos pour générer l’aperçu 3D.")}' + ' '
      + (modeStandard() ? '${T("Marquez-la « Dos » parmi les photos.")}' : '${T("Déposez-la dans la case « Derrière ».")}');
    if (d === IMAGE) return '${T("La photo du dos est la même que celle du devant : choisissez une vraie photo du dos.")}';
    return '';
  }
  function cleCouts(){
    if (ID) return String(ID);
    if (!CLE_COUTS) CLE_COUTS = 'brouillon:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    return CLE_COUTS;
  }
  function chargerCouts(){
    P.appeler('produit:couts', [cleCouts()]).then(function(r){
      COUTS = (r && r.ok) ? ((r.couts || {})[cleCouts()] || { total: 0, n: 0, detail: [] }) : null;
      majFicheBientot();
    });
  }
  function dessiner3d(){
    var b = document.getElementById('p-3d-gen'), e = document.getElementById('p-3dg-etat');
    if (!b || !G3D) return;
    var raison = raison3d(), pv = document.getElementById('p-3d-vues');
    b.disabled = G3D.enCours || !!raison;
    b.innerHTML = G3D.enCours ? '<span class="ic">⏳</span> ${T("Génération en cours…")}'
      : (raison ? raisonCourte3d() : G3D.forcer ? '<span class="ic">⚠</span> ${T("Regénérer quand même")}'
        : (MOD3D ? '${T("Regénérer")}' : '${T("Générer")}'));
    document.getElementById('p-3d-px').textContent = prix3d();
    b.title = (!G3D.enCours && raison) || '${T("Aperçu 3D par The New Black")}';
    var pu = document.getElementById('p-3d-puce');
    if (pu) { var enL = MOD3D && !G3D.enCours; pu.textContent = enL ? '✓' : ''; pu.title = enL ? '${T("en ligne")}' : ''; pu.className = 'pf3-puce' + (enL ? ' ok' : ''); }
    // Ce qui sert, dit en clair : le devant part chez The New Black, le dos est projeté au poste.
    if (pv) pv.textContent = '${T("Devant")} ' + (IMAGE ? '✓' : '—') + (ficheAcc() && !photoDos() ? '' : ' · ${T("Dos")} ' + (photoDos() ? '✓' : '—'));
    if (e && !G3D.enCours && !G3D.attente) e.textContent = '';
    b.onclick = lancer3d;
    // un modèle en attente de confirmation : Publier quand même / Rejeter
    var at = document.getElementById('p-3d-attente');
    if (at) {
      at.style.display = G3D.attente ? '' : 'none';
      var pq = document.getElementById('p-3d-publier'), rj = document.getElementById('p-3d-rejeter');
      if (pq) pq.onclick = function(){ agirAttente('confirmer'); };
      if (rj) rj.onclick = function(){ agirAttente('rejeter'); };
    }
    // le modèle posé : en ligne, retirable
    var l3 = document.getElementById('p-3d-l'), e3 = document.getElementById('p-3d-etat'), rt = document.getElementById('p-3d-retirer');
    if (l3) l3.style.display = MOD3D ? '' : 'none';
    if (e3) e3.textContent = '';   // (2026-11-25) l'état est dans la pastille du titre ; le texte ne revient que pour une raison d'agir
    if (rt) rt.onclick = function(){ MOD3D = ''; dessiner3d(); dire('${T("Aperçu 3D retiré — enregistrez pour l’enlever de la boutique.")}', 'att'); };
    var rf = document.getElementById('p-3d-refaire');
    if (rf) {
      /* ⚠ L'ORIGINAL, GARDÉ 30 JOURS (2026-10-19, sa décision) : « Refaire le rendu » ne repart que de l'original de
         The New Black. Supprimé (30 jours) ou jamais conservé : le bouton est GRISÉ, avec la raison, jusqu'à une
         nouvelle génération. L'état se demande au pont (sans rien lancer) ; une génération en cours le fait redemander. */
      if (G3D.enCours) BRUT3D = null;
      if (!BRUT3D && ID && !G3D.enCours && !BRUT3D_DEMANDE) {
        BRUT3D_DEMANDE = true;
        P.appeler('generations:refaireCouleur', String(ID), { verifier: true }).then(function(r){
          BRUT3D = r || { ok: false, motif: 'echec' }; BRUT3D_DEMANDE = false; dessiner3d();
        }, function(){ BRUT3D = { ok: false, motif: 'echec' }; BRUT3D_DEMANDE = false; dessiner3d(); });
      }
      var rr = raisonRefaire3d();
      rf.disabled = G3D.enCours || !!G3D.attente || !ID || !BRUT3D || !!rr;
      rf.title = rr || (BRUT3D && BRUT3D.expireLe ? '${T("Nouveau rendu sans frais. Original conservé jusqu’au")} ' + dateCourte3d(BRUT3D.expireLe) + '.' : '');
      // (2026-11-25) la raison reste au survol du bouton grisé : plus de phrase coupée sous la rangée
      rf.onclick = refaireCouleur3d;
    }
  }
  var BRUT3D = null, BRUT3D_DEMANDE = false;
  /* (2026-10-22, sa demande) Le lien TEMPORAIRE « Rattacher un original… » (2026-10-19) est retiré : les aperçus 3D
     d'avant la conservation des originaux sont réparés (la Walla a son original). Passé 30 jours, l'original part
     (cron-maintenance 5d) et « Refaire le rendu » se grise en le disant : on génère alors un nouvel aperçu 3D. */
  function dateCourte3d(ms){ try { return new Date(ms).toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } }
  function raisonRefaire3d(){
    if (!BRUT3D || BRUT3D.ok) return '';
    if (BRUT3D.motif === 'original_supprime') return '${T("Original expiré (30 jours) : regénérez pour refaire le rendu.")}';
    if (BRUT3D.motif === 'original_absent') return '${T("Original non disponible. Générez un nouvel aperçu 3D.")}';
    return expliquer(BRUT3D);
  }
  /* « REFAIRE LE RENDU » (2026-10-19) : l'aperçu est RETRAITÉ au poste depuis l'ORIGINAL de The New Black, conservé
     30 jours — jamais depuis le modèle posé ; aucun nouvel appel payant. Suivi comme une génération. */
  function refaireCouleur3d(){
    if (!ID || G3D.enCours) return;
    szConfirmer({ prudent: true, titre: '${T("Refaire le rendu de l’aperçu 3D")}',
      texte: '${T("Refaire le rendu à partir de l’original, sans frais")}',
      details: [['${T("Coût")}', '${T("0 $ — sans nouvel appel")}'], ['${T("Durée")}', '${T("environ 1 minute au poste")}'],
        ['${T("Source")}', '${T("l’original de The New Black, conservé 30 jours après la génération")}' + (BRUT3D && BRUT3D.expireLe ? ' (${T("jusqu’au")} ' + dateCourte3d(BRUT3D.expireLe) + ')' : '')]],
      oui: '${T("Refaire le rendu")}' }).then(function(ok){
        if (!ok) return;
        P.appeler('generations:refaireCouleur', String(ID)).then(function(r){
          if (!r || !r.ok) { BRUT3D = r || null; dessiner3d(); dire(r && (r.motif === 'original_supprime' || r.motif === 'original_absent') ? raisonRefaire3d() : expliquer(r), 'err'); return; }
          G3D.genId = r.id; G3D.enCours = true; dessiner3d();
          dire('${T("Rendu en cours de retraitement — suivi dans la fenêtre Générations.")}', 'bon');
          suivre3d();
        });
      });
  }
  function agirAttente(geste){
    var g = G3D.attente; if (!g) return;
    szConfirmer({ prudent: geste !== 'rejeter', danger: geste === 'rejeter',
      titre: geste === 'rejeter' ? '${T("Rejeter le modèle 3D")}' : '${T("Publier le modèle 3D")}',
      texte: (geste === 'rejeter' ? '${T("Le modèle sera supprimé. Frais non remboursables.")}'
        : '${T("Conformité faible. Appliquer quand même le modèle ?")}') + ' ' + texteConformite(g.conformite),
      oui: geste === 'rejeter' ? '${T("Rejeter le modèle")}' : '${T("Publier quand même")}' }).then(function(ok){
        if (!ok) return;
        P.appeler('generations:agir', g.id, geste).then(function(r){ if (!r || !r.ok) dire(expliquer(r), 'err'); suivre3d(); });
      });
  }
  function lancer3d(){
    if (G3D.enCours) return;
    var raison = raison3d();
    if (raison) { dire(raison, 'att'); dessiner3d(); return; }
    if (IMAGE.indexOf('data:') === 0 || String(photoDos()).indexOf('data:') === 0) {
      dire('${T("Enregistrez d’abord la fiche : une photo neuve doit être déposée avant la génération.")}', 'att'); return;
    }
    if (!G3D.conf) {
      szConfirmer({ prudent: true,
        titre: (MOD3D || G3D.forcer) ? '${T("Regénérer l’aperçu 3D")}' : '${T("Générer l’aperçu 3D")}',
        texte: '${T("Modèle 3D construit par The New Black à partir des photos. Traitement facturé.")}'
          + ((MOD3D || G3D.forcer) ? ' ${T("Il remplacera l’aperçu 3D actuel.")}' : ''),
        details: [['${T("Coût estimé")}', prix3d()], ['${T("Photos")}', photoDos() ? '${T("devant (envoyée) + dos (projetée au poste)")}' : '${T("devant seulement : le dos est déduit par l’IA, à vérifier")}'],
          ['${T("Durée")}', '${T("environ 2 minutes 30 chez The New Black, puis 15 secondes au poste")}'],
          ['${T("Poids en boutique")}', '${T("environ 1 à 2 Mo, chargés seulement si le client ouvre l’aperçu 3D")}']],
        oui: (MOD3D || G3D.forcer) ? '${T("Regénérer l’aperçu 3D")}' : '${T("Générer l’aperçu 3D")}' }).then(function(ok){ if (ok) { G3D.conf = true; lancer3d(); } });
      return;
    }
    G3D.conf = false; G3D.enCours = true; dessiner3d(); etat3d(60);   // la carte se tait dès le départ
    var e = document.getElementById('p-3dg-etat'); if (e) e.textContent = '${T("Envoi de la photo à The New Black…")}';
    P.appeler('generations:lancer3d', { produit: String(ID), image: photoVetement(), dos: photoDos(), forcer: G3D.forcer, prix: PRIX_3D }).then(function(r){
      if (!r || !r.ok) {
        G3D.enCours = false;
        if (e) e.textContent = '';
        if (r && r.motif === 'prix_change' && r.prixReel != null) {
          // ⚠ LE CONTRÔLE DES COÛTS : le relais a un autre prix que celui affiché — RIEN n'est parti.
          var avant = PRIX_3D; PRIX_3D = Number(r.prixReel); dessiner3d();
          dire('${T("Le prix a changé : ")}' + prix3d() + '${T(" au lieu de ")}' + prixUS(avant)
            + '${T(". Rien n’a été lancé — cliquez de nouveau pour confirmer au nouveau prix.")}', 'att');
          return;
        }
        if (r && r.motif === 'avertir') {
          // ⚠ LE GARDE-FOU ANTI-BOUCLE : le serveur a déjà des aperçus 3D générés pour cet article.
          G3D.forcer = true; dessiner3d();
          dire('${T("Cet article a déjà ")}' + r.deja + '${T(" aperçu(s) 3D généré(s) (")}' + szArgent(r.dejaCout || 0) + '${T("). Un autre coûtera ")}' + prix3d()
            + '${T(". Régénérer quand même ?")}', 'att');
          return;
        }
        if (r && r.motif === 'deja_en_cours') {
          dire('${T("Un aperçu 3D est déjà en cours pour cet article, par {p} (étape {e}).")}'.replace('{p}', r.par || '—').replace('{e}', String(r.etape || '…')), 'att');
          suivre3d(); return;
        }
        dessiner3d(); dire(expliquer(r), 'err'); return;
      }
      G3D.forcer = false; G3D.genId = r.id; chargerCouts();
      dire('${T("Génération lancée.")}', 'bon');
      suivre3d();
    });
  }
  var MAX_VIDEO_MO = 5.5;

  // La phrase de la boutique, montrée telle qu elle paraîtra : c est le moyen le
  // plus sûr de voir une taille en pouces au lieu de centimètres.
  function lireMannequin(){
    var prenom = val('p-mq-prenom').trim();
    var brut = val('p-mq-cm').trim();
    var cm = Math.round(Number(brut));
    var t = val('p-mq-taille') || '';
    if (!prenom && !brut && !t) return null;
    if (!prenom || !(cm >= 120 && cm <= 220) || !t) return false;
    return { prenom: prenom, tailleCm: cm, taillePortee: t };
  }
  function apercuMannequin(){
    var z = document.getElementById('p-mq-apercu');
    if (!z) return;
    var m = lireMannequin();
    if (m === null) { z.textContent = '${T("Facultatif — les trois champs ensemble, ou aucun.")}'; z.style.color = ''; return; }
    if (m === false) { z.textContent = '${T("Incomplet : prénom, taille de 120 à 220 cm et taille portée.")}'; z.style.color = 'var(--tx-att)'; return; }
    z.style.color = '';
    // Le modèle de phrase suit la langue du poste, comme la boutique : mètres
    // en français, pieds et pouces en anglais.
    var po = Math.round(m.tailleCm / 2.54);
    z.textContent = '${T("En boutique :")} « ' + '${T("{p} mesure {m} m et porte un {t}")}'
      .replace('{p}', m.prenom).replace('{t}', m.taillePortee).replace('{cm}', String(m.tailleCm))
      .replace('{m}', szNombre(m.tailleCm / 100, 2))
      .replace('{pi}', Math.floor(po / 12) + '′' + (po % 12) + '″') + ' »';
  }

  /* ══ LA VIDÉO PAR L'IA (2026-11-22) ══ État lu dans la page principale (produit:videoEtat) ; sondé toutes les 8 s tant
     qu'une génération est en cours. */
  var VIDIA = { etat: 'aucune', prix: 0.42 }, VIDIA_T = null, VIDIA_LU = false;
  function vidiaCharger(){
    VIDIA_LU = true;
    if (!ID) { dessinerVidia(); return; }
    P.appeler('produit:videoEtat', [String(ID)]).then(function(r){
      if (r && r.ok) VIDIA = r;
      dessinerVidia();
      clearTimeout(VIDIA_T);
      if (VIDIA.etat === 'en_cours') VIDIA_T = setTimeout(vidiaCharger, 8000);
    });
  }
  function dessinerVidia(){
    var b = document.getElementById('p-vidia-gen'), e = document.getElementById('p-vidia-etat'), l = document.getElementById('p-vidia-l');
    if (!b || !e || !l) return;
    var prix = prixUS(VIDIA.prix || 0.42);
    b.textContent = !ID ? '${T("À enregistrer")}' : (!IMAGE ? '${T("Photo requise")}' : (VIDEO ? '${T("Regénérer")}' : '${T("Générer")}')); b.setAttribute('aria-label', (VIDEO ? '${T("Regénérer la vidéo")}' : '${T("Générer une vidéo")}') + ' ' + prix);
    document.getElementById('p-vidia-px').textContent = prix;
    b.disabled = !ID || !IMAGE || VIDIA.etat === 'en_cours';
    l.style.display = 'none'; l.innerHTML = '';
    var manque = !ID ? '${T("Enregistrez d’abord la fiche.")}' : (!IMAGE ? '${T("Ajoutez une photo principale : la vidéo part d’elle.")}' : '');
    b.title = manque;
    if (manque) { e.textContent = ''; return; }
    if (VIDIA.etat === 'en_cours') {
      e.textContent = '${T("Vidéo en préparation (1 à 3 minutes).")}'
        + (VIDIA.position ? ' ' + '${T("Rang dans la file : {0}.")}'.split('{0}').join(String(VIDIA.position)) : '');
      return;
    }
    if (VIDIA.etat === 'prete' && VIDEO && VIDEO === VIDIA.url) {
      e.textContent = '${T("Vidéo ajoutée : enregistrez la fiche pour la publier.")}';
      l.style.display = '';
      l.innerHTML = '<video src="' + esc(VIDEO) + '" muted loop playsinline controls preload="metadata"></video>'
        + '<button type="button" id="p-vidia-retirer">${T("Retirer la vidéo")}</button>';
      return;
    }
    if (VIDIA.etat === 'prete') {
      e.textContent = '${T("La vidéo est prête. Regardez-la avant de l’ajouter.")}';
      l.style.display = '';
      l.innerHTML = '<video src="' + esc(VIDIA.url) + '" muted loop playsinline autoplay controls preload="metadata"></video>'
        + '<button type="button" class="prim" id="p-vidia-ajouter">${T("Ajouter à la fiche")}</button>'
        + '<button type="button" id="p-vidia-ignorer">${T("Ignorer")}</button>';
      return;
    }
    if (VIDIA.etat === 'echec') {
      e.textContent = '${T("La vidéo n’a pas pu être produite :")} ' + (VIDIA.erreur || '');
      l.style.display = ''; l.innerHTML = (VIDIA.rapatriable ? '<button type="button" class="prim" id="p-vidia-reessayer">${T("Réessayer le rapatriement")}</button>' : '')
        + '<button type="button" id="p-vidia-ignorer">${T("Fermer")}</button>';
      return;
    }
    if (VIDEO) {
      e.textContent = '${T("Une vidéo est sur la fiche : la boutique la montre dans la galerie.")}';
      l.style.display = '';
      l.innerHTML = '<video src="' + esc(VIDEO) + '" muted loop playsinline controls preload="metadata"></video>'
        + '<button type="button" id="p-vidia-retirer">${T("Retirer la vidéo")}</button>';
      return;
    }
    e.textContent = '';   // durée, son et délai sont dans la confirmation, avant de lancer
  }
  function vidiaLancer(forcer){
    var prix = VIDIA.prix || 0.42;
    szConfirmer({ titre: '${T("Générer une vidéo du produit")}',
      texte: '${T("Vidéo de 5 secondes par fal.ai. Facturation au lancement.")}',
      details: [['${T("Coût")}', prixUS(prix)], ['${T("Durée")}', '${T("5 secondes, sans son")}'], ['${T("Délai")}', '${T("1 à 3 minutes")}']],
      oui: '${T("Générer la vidéo")}' }).then(function(ok){
      if (!ok) return;
      var e = document.getElementById('p-vidia-etat'); if (e) e.textContent = '${T("Envoi de la photo…")}';
      P.appeler('produit:videoLancer', [String(ID), photoVetement(), prix, !!forcer]).then(function(r){
        if (r && r.ok) { vidiaCharger(); return; }
        if (r && r.motif === 'avertir') {
          szConfirmer({ titre: '${T("Une vidéo existe déjà pour cet article")}', prudent: true,
            texte: '${T("{0} vidéo(s) déjà générée(s) ({1}). Nouveau coût : {2}.")}'
              .split('{0}').join(String(r.deja)).split('{1}').join(prixUS(r.dejaCout || 0)).split('{2}').join(prixUS(prix)),
            oui: '${T("Générer quand même")}' }).then(function(ok2){ if (ok2) vidiaLancer(true); else dessinerVidia(); });
          return;
        }
        if (r && r.motif === 'prix_change' && r.prixReel != null) {
          VIDIA.prix = Number(r.prixReel); dessinerVidia();
          dire('${T("Le prix a changé : ")}' + prixUS(VIDIA.prix) + '${T(". Rien n’a été lancé — cliquez de nouveau pour confirmer au nouveau prix.")}', 'att');
          return;
        }
        dessinerVidia();
        dire(r && r.motif === 'limite' ? '${T("Limite atteinte : 3 vidéos par article en 24 heures.")}'
          : (r && r.motif === 'deja_en_cours' ? '${T("Une vidéo est déjà en préparation pour cet article.")}'
          : '${T("La vidéo n’a pas pu être lancée")}' + (r && r.detail ? ' : ' + r.detail : '.')), 'err');
      });
    });
  }
  document.addEventListener('click', function(ev){
    var t = ev.target && ev.target.closest ? ev.target.closest('button') : null; if (!t) return;
    if (t.id === 'p-vidia-gen') { vidiaLancer(false); return; }
    if (t.id === 'p-vidia-ajouter') {
      /* (relecture du 2026-11-22) La vidéo en attente n'est oubliée qu'APRÈS l'enregistrement réussi de la fiche : fermée
         sans enregistrer, la vidéo payée attend toujours ici. */
      VIDEO = VIDIA.url; VIDEO_OCTETS = 0;
      dessinerMedias(); majFicheBientot();
      dire('${T("Vidéo ajoutée : enregistrez la fiche pour la publier.")}', 'bon');
      return;
    }
    if (t.id === 'p-vidia-reessayer') { P.appeler('produit:videoReessayer', [String(ID)]).then(function(){ vidiaCharger(); }); return; }
    if (t.id === 'p-vidia-ignorer') { P.appeler('produit:videoOublier', [String(ID)]).then(function(){ VIDIA = { etat: 'aucune', prix: VIDIA.prix }; dessinerVidia(); }); return; }
    if (t.id === 'p-vidia-retirer') { VIDEO = ''; VIDEO_OCTETS = 0; dessinerMedias(); majFicheBientot(); return; }
  });

  function dessinerMedias(){
    dessiner3d();
    if (!VIDIA_LU) vidiaCharger(); else dessinerVidia();
    // La taille portée suit les tailles COCHÉES à l étape 2 ; une taille retirée
    // depuis vide le choix plutôt que d annoncer une taille que la fiche ne vend pas.
    var s = document.getElementById('p-mq-taille');
    if (s) {
      var ts = tailles();
      s.innerHTML = '<option value="">—</option>' + ts.map(function(t){
        return '<option value="' + esc(t) + '">' + esc(t) + '</option>'; }).join('');
      s.value = (ts.indexOf(MQ_TAILLE) >= 0) ? MQ_TAILLE : '';
    }
    apercuMannequin();
    var ve = document.getElementById('p-vid-etat'), va = document.getElementById('p-vid-apercu');
    var vr = document.getElementById('p-vid-retirer');
    if (va) va.innerHTML = VIDEO ? '<video src="' + esc(VIDEO) + '" muted loop playsinline controls preload="metadata"></video>' : '';
    if (ve) {
      ve.textContent = !VIDEO ? '${T("Aucune vidéo.")}'
        : (VIDEO.indexOf('data:') === 0
            ? szOctets(VIDEO_OCTETS) + ' — ${T("déposée à l’enregistrement.")}'
            : '${T("Vidéo en ligne.")}');
      var v = va && va.querySelector('video');
      if (v) v.addEventListener('loadedmetadata', function(){
        if (v.duration && isFinite(v.duration)) ve.textContent += ' ' + szNombre(Math.round(v.duration * 10) / 10, 1) + ' s.';
      });
    }
    if (vr) vr.style.display = VIDEO ? '' : 'none';
    var e3 = document.getElementById('p-360-etat'), b3 = document.getElementById('p-360-bande');
    var r3 = document.getElementById('p-360-retirer');
    if (e3) e3.textContent = VUE360.length ? (VUE360.length + ' ${T("vues, dans l’ordre des noms de fichier.")}') : '${T("Aucune vue 360°.")}';
    if (b3) b3.innerHTML = VUE360.map(function(src, i){
      return '<img src="' + esc(src) + '" alt="" title="' + (i + 1) + '">'; }).join('');
    if (r3) r3.style.display = VUE360.length ? '' : 'none';
  }

  function choisirVideo(){
    var e = document.createElement('input');
    e.type = 'file'; e.accept = 'video/mp4,video/webm';
    e.onchange = function(){
      var f = e.files && e.files[0];
      if (!f) return;
      if (['video/mp4', 'video/webm'].indexOf(String(f.type || '').toLowerCase()) < 0) { dire('${T("Format refusé — MP4 ou WebM seulement.")}', 'err'); return; }
      if (f.size > MAX_VIDEO_MO * 1024 * 1024) {
        dire('${T("Vidéo trop lourde :")} ' + szOctets(f.size) + ' (${T("maximum 5,5 Mo — raccourcissez-la ou réduisez sa résolution")}).', 'err');
        return;
      }
      var l = new FileReader();
      l.onload = function(){ VIDEO = String(l.result || ''); VIDEO_OCTETS = f.size; dessinerMedias(); dire(''); majFicheBientot(); };
      l.onerror = function(){ dire('${T("Lecture de la vidéo impossible.")}', 'err'); };
      l.readAsDataURL(f);
    };
    e.click();
  }

  // ⚠ LES VUES SONT RÉDUITES ICI (1000 px, WebP) AVANT DE PASSER LE PONT : 36
  // photos d appareil de 5 Mo chacune feraient 180 Mo à traverser, pour une
  // image que la boutique montre en 600 px. Le site recompresse de toute façon.
  function reduireVue(src, fini){
    var im = new Image();
    im.onload = function(){
      var w = im.naturalWidth, h = im.naturalHeight;
      if (!w || !h) { fini(src); return; }
      var r = Math.min(1, 1000 / Math.max(w, h));
      var c = document.createElement('canvas');
      c.width = Math.round(w * r); c.height = Math.round(h * r);
      var o = '';
      try { c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); o = c.toDataURL('image/webp', 0.85); } catch (er) { o = ''; }
      fini((o && o.indexOf('data:image/webp') === 0 && o.length < src.length) ? o : src);
    };
    im.onerror = function(){ fini(''); };
    im.src = src;
  }
  function choisir360(){
    var e = document.createElement('input');
    e.type = 'file'; e.accept = 'image/*'; e.multiple = true;
    e.onchange = function(){
      // L ORDRE EST CELUI DES NOMS DE FICHIER (vue-01, vue-02… ou IMG_0001…),
      // en comparant les nombres comme des nombres : « vue-10 » vient après
      // « vue-9 », pas après « vue-1 ».
      var fs = Array.prototype.slice.call(e.files || []).sort(function(a, b){
        return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }); });
      if (!fs.length) return;
      if (fs.length < 8 || fs.length > 36) {
        dire('${T("La vue 360° demande de 8 à 36 images —")} ' + fs.length + ' ${T("choisie(s).")}', 'err');
        return;
      }
      var trop = fs.filter(function(f){ return f.size > MAX_MO * 1024 * 1024; });
      if (trop.length) { dire(trop.length + ' ${T("image(s) de plus de")} ' + szOctets(MAX_MO * 1048576) + ' — ${T("rien n’a été ajouté.")}', 'err'); return; }
      var lues = new Array(fs.length), reste = fs.length, rates = 0;
      dire('${T("Préparation des vues 360°…")}');
      fs.forEach(function(f, i){
        var l = new FileReader();
        var fin = function(r){
          if (r) lues[i] = r; else rates++;
          if (--reste === 0) {
            if (rates) { dire(rates + ' ${T("image(s) illisible(s) — rien n’a été ajouté.")}', 'err'); return; }
            VUE360 = lues; dessinerMedias(); dire(''); majFicheBientot();
          }
        };
        l.onload = function(){ reduireVue(String(l.result || ''), fin); };
        l.onerror = function(){ fin(''); };
        l.readAsDataURL(f);
      });
    };
    e.click();
  }

  function brancherMedias(){
    ['p-mq-prenom', 'p-mq-cm'].forEach(function(i){
      var e = document.getElementById(i); if (e) e.addEventListener('input', apercuMannequin);
    });
    var pr = document.getElementById('p-mq-prenom'); if (pr) pr.setAttribute('maxlength', '40');
    var s = document.getElementById('p-mq-taille');
    if (s) s.addEventListener('change', function(){ MQ_TAILLE = s.value; apercuMannequin(); });
    var a = document.getElementById('p-vid-choisir'); if (a) a.onclick = choisirVideo;
    var b = document.getElementById('p-vid-retirer');
    if (b) b.onclick = function(){ VIDEO = ''; VIDEO_OCTETS = 0; dessinerMedias(); };
    var c = document.getElementById('p-360-choisir'); if (c) c.onclick = choisir360;
    var d = document.getElementById('p-360-retirer');
    if (d) d.onclick = function(){ VUE360 = []; dessinerMedias(); };
  }

  function majTaillesSection(){
    var z = document.getElementById('p-tailles'), b = document.getElementById('p-tailles-tout'); if (!z || !CTX) return;
    var l = (CTX.parSection || {})[val('p-cat')], n = 0;
    z.querySelectorAll('.jeton').forEach(function(j){ var h = !!l && l.indexOf(j.getAttribute('data-t')) < 0; j.classList.toggle('hors', h); if (h) n++; });
    if (!b) return;
    b.style.display = n ? '' : 'none';
    b.textContent = z.classList.contains('tout') ? '${T("Voir seulement celles de la section")}' : '${T("Voir toutes les tailles")}';
    b.onclick = function(){ z.classList.toggle('tout'); majTaillesSection(); };
  }
  function tailles(){
    return Array.prototype.filter.call(document.querySelectorAll('#p-tailles .jeton'), function(j){
      return j.classList.contains('on'); }).map(function(j){ return j.getAttribute('data-t'); });
  }
  function couleurs(){ return CHOIX.slice(); }

  // ⚠ LA CLE DE STOCK EST « taille-couleur », exactement comme dans le site. Une
  // autre convention aurait produit un stock que l inventaire ne sait pas lire :
  // invisible, et donc jamais commande.
  // ⚠ LES QUANTITES VIVENT DANS "STOCK", PAS DANS LES CHAMPS. La liste est
  // paginee et redessinee : lire les champs a l enregistrement n aurait rendu
  // que la page affichee, et le reste aurait ete perdu sans un mot.
  // ⚠ LE SEUIL A ZERO VEUT DIRE « NE JAMAIS ALERTER », c est la regle du projet
  // (cascade variante -> produit -> general). Le traiter comme un seuil ordinaire
  // aurait fait crier une alerte sur toutes les variantes vides d un produit dont
  // on a justement decide qu il ne devait pas en declencher.
  // ⚠ ET RIEN SUR UNE QUANTITE DE ZERO : une variante a zero sur une fiche neuve
  // n est pas « sous le seuil », elle n est pas encore approvisionnee. Avertir
  // partout a la creation, c est n avertir nulle part — on apprend a ne plus voir
  // le symbole.
  // ⚠ ATTEINDRE LE SEUIL SUFFIT — il n y a pas a le depasser. Le seuil est le
  // plancher a partir duquel on reappprovisionne : y etre, c est etre au minimum
  // voulu, pas en dessous. J exigeais une unite de plus, ce qui faisait persister
  // l avertissement sur une variante pourtant conforme.
  function alerteSeuil(q){
    // (8.27.0) Sous zéro : des pièces PROMISES en précommande — on le dit sur la ligne, sans alerte de seuil.
    // Un pictogramme (la colonne est étroite) ; le nombre est dans le champ, et la carte Précommande en fait le total.
    if (q < 0) return '<span class="al pf-promis" title="${T("Précommandes servies en priorité à la réception.")}">'
      + '⧗</span>';
    var s = parseInt(val('p-seuil'), 10);
    if (!(s > 0) || !(q > 0) || q >= s) return '';
    return '<span class="al" title="${T("Sous le seuil d’alerte")} (' + s + '). '
      + '${T("Il en manque {n} pour l’atteindre.")}'.replace('{n}', s - q) + '"><span class="ic">⚠</span></span>';
  }

  // (2026-12-28) Les totaux ne comptent que les variantes affichées : une taille ou une couleur retirée n y est plus.
  function clesStock(){
    var v = {};
    tailles().forEach(function(t){ couleurs().forEach(function(c){ v[t + '-' + c] = true; }); });
    return Object.keys(STOCK).filter(function(k){ return v[k]; });
  }

  function majStock(){
    var t = tailles(), c = couleurs();
    var lignes = [];
    t.forEach(function(ta){ c.forEach(function(co){
      lignes.push({ cle: ta + '-' + co, taille: ta, couleur: co, nom: ta + ' ' + co });
    }); });
    var zone = document.getElementById('p-zone');
    if (!PAGI) {
      PAGI = new Pagi(zone, {
        // ⚠ UN VRAI TABLEAU, avec ses en-tetes. Sans eux, on voyait quatre
        // colonnes sans savoir laquelle se saisit et laquelle se choisit — et la
        // quantite ressemblait a un identifiant.
        ligne: function(x){
          var q = STOCK[x.cle] || 0, lo = LOCS[x.cle] || '';
          // Une variante SANS emplacement alors qu elle porte du stock est
          // signalee des le dessin, pas seulement quand on y touche : une liste
          // paginee se rouvre a la page 2 et le rappel doit y etre deja.
          var manque = (q > 0 && CTX.entrepots.length && !lo);
          return '<div class="lgstk' + (q > 0 ? ' enstock' : '') + '">'
            + '<span class="c1">' + esc(x.taille) + '</span>'
            + '<span class="c2">' + esc(couleurLue(x.couleur)) + '</span>'
            + '<span class="c3"><input class="q" type="number" min="0" step="1" placeholder="0"'
      + ' aria-label="' + esc('${T("Quantité —")} ' + x.taille + ' / ' + couleurLue(x.couleur)) + '"'
            + ' data-cle="' + esc(x.cle) + '" value="' + esc(q) + '">' + alerteSeuil(q) + '</span>'
            + (CTX.entrepots.length
                ? '<span class="c4"><select class="loc' + (manque ? ' manque' : '') + '" data-cle="' + esc(x.cle) + '"'
                  + ' aria-label="' + esc('${T("Emplacement —")} ' + x.taille + ' / ' + couleurLue(x.couleur)) + '">'
                  + '<option value="">${T("Choisir l’emplacement")}</option>'
                  + CTX.entrepots.map(function(w){
                      return '<option value="' + esc(w.id) + '"' + (lo === w.id ? ' selected' : '') + '>' + esc(w.nom) + '</option>';
                    }).join('') + '</select></span>'
                : '')
            + '</div>';
        },
        surMaj: function(){
          var n = 0;
          clesStock().forEach(function(k){ n += Math.max(0, STOCK[k] || 0); });   // (8.27.0) sous zéro = précommandes
          var s = document.getElementById('p-somme');
          if (s) s.textContent = n + (n > 1 ? ' ${T("unités au total")}' : ' ${T("unité au total")}');
        }
      });
      PAGI.brancher();
      // ⚠ ON REPEINT LA LIGNE, ON NE REDESSINE PAS LA LISTE. Un redessin
      // remplacerait le champ pendant la frappe : le curseur repartirait au
      // debut et l on perdrait le deuxieme chiffre d une quantite a deux
      // chiffres. La ligne existe deja — on ne fait que changer son etat.
      var peindre = function(el, cle){
        if (!el) return;
        var q = STOCK[cle] || 0;
        el.classList.toggle('enstock', q > 0);
        var s = el.querySelector('.loc');
        if (s) s.classList.toggle('manque', q > 0 && !s.value);
        // L avertissement de seuil suit la frappe : on remplace le seul marqueur,
        // jamais la cellule — reecrire la cellule emporterait le champ en cours
        // de saisie et le curseur avec lui.
        var c3 = el.querySelector('.c3');
        if (c3) {
          var vieux = c3.querySelector('.al');
          if (vieux) vieux.remove();
          var neuf = alerteSeuil(q);
          if (neuf) c3.insertAdjacentHTML('beforeend', neuf);
        }
      };
      zone.querySelector('.liste').addEventListener('input', function(ev){
        var q = ev.target.closest('.q');
        if (q) {
          STOCK[q.dataset.cle] = parseInt(q.value, 10) || 0;
          peindre(q.closest('.lgstk'), q.dataset.cle);
          PAGI.surMaj();
          if (window.__pfMajPreco) window.__pfMajPreco();
          return;
        }
      });
      zone.querySelector('.liste').addEventListener('change', function(ev){
        var l = ev.target.closest('.loc');
        if (l) { LOCS[l.dataset.cle] = l.value; peindre(l.closest('.lgstk'), l.dataset.cle); }
      });
    }
    PAGI.tout = lignes;
    if (!lignes.length) {
      zone.querySelector('.liste').innerHTML =
        '<div class="aide">${T("Choisissez au moins une taille et une couleur à l’étape « Tailles et couleurs ».")}</div>';
      zone.querySelector('.pagi').innerHTML = '';
      return;
    }
    PAGI.dessiner();
  }

  function remplir(p){
    poser('p-nom', p.name); poser('p-cat', p.category); majTaillesSection(); poser('p-sku', p.sku);
    poser('p-marque', p.brand); poser('p-desc', p.description);
    poser('p-genre', p.genre || ''); poser('p-age', p.ageGroup || '');
    poser('p-style', p.style || ''); poser('p-guide', p.sizeGuideId || '');
    poser('p-etiq', p.tag || ''); poser('p-fourn', p.supplierId || '');
    poser('p-ajust', (p.ajustement === 'petit' || p.ajustement === 'grand') ? p.ajustement : '');
    var _ent = (p.entretien && typeof p.entretien === 'object') ? p.entretien : {};
    ENT = new Set(Array.isArray(_ent.codes) ? _ent.codes.map(String) : []);
    poser('p-compo', _ent.composition || ''); poser('p-ent-autre', _ent.autre || ''); majCompo();
    poser('p-prix', p.price != null ? szArgentChamp(p.price) : '');
    poser('p-solde', p.salePrice != null ? szArgentChamp(p.salePrice) : '');
    poser('p-cout', p.acquisitionCost != null ? szArgentChamp(p.acquisitionCost) : '');
    // Le poids est conserve en KILOGRAMMES : on l affiche en grammes, l unite la
    // plus lisible pour un vetement.
    poser('p-poids', p.weight ? String(Math.round(p.weight * 1000 * 10) / 10) : '');
    poser('p-unite', 'g');
    poser('p-seuil', p.lowStock != null ? String(p.lowStock) : String(CTX.seuilDefaut));
    poser('p-limclient', (Number(p.buyMaxClient) >= 1) ? String(Math.floor(Number(p.buyMaxClient))) : '');
    document.getElementById('p-actif').checked = p.active !== false;
    // L acces anticipe (2026-10-07) : absent d une fiche ancienne = non marque.
    document.getElementById('p-anticipe').checked = !!p.accesAnticipe;
    var pdi = document.getElementById('p-direct'); if (pdi) pdi.checked = !!p.anticipeExclu && !p.accesAnticipe;
    poser('p-publie', /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(String(p.publieLe || '')) ? String(p.publieLe) : '');
    // (8.27.0) La précommande : éteinte si la fiche ne la porte pas.
    var pcF = (p.precommande && typeof p.precommande === 'object') ? p.precommande : null;
    var pcB = document.getElementById('p-preco'); if (pcB) pcB.checked = !!(pcF && pcF.actif);
    poser('p-preco-date', (pcF && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(String(pcF.date || ''))) ? String(pcF.date) : '');
    poser('p-preco-max', (pcF && Number(pcF.max) >= 1) ? String(Math.floor(Number(pcF.max))) : '');
    var p23 = document.getElementById('p-preco-23'); if (p23) p23.checked = !!(pcF && pcF.delai === '2-3');
    // (8.29.0) La seconde main : éteinte si la fiche ne la porte pas.
    var smB = document.getElementById('p-sm'); if (smB) smB.checked = !!(p.secondeMain && p.secondeMain.etat);
    poser('p-sm-etat', (p.secondeMain && p.secondeMain.etat) || 'tresbon');
    if (window.__pfMajSm) window.__pfMajSm();
    if (window.__pfMajPreco) window.__pfMajPreco();
    // ⚠ LES DEUX AXES SE LISENT SEPAREMENT, comme dans l editeur du site : la
    // liquidation et la vente finale sont des REGIMES, noReturn est la politique
    // de retour d un article par ailleurs normal. Les confondre ferait perdre
    // l un des deux a chaque ouverture.
    poser('p-regime', p.liquidation ? 'liq' : (p.finalSale ? 'final' : 'normal'));
    // ⚠ « aucun » est la VALEUR de l option, pas un texte affiché : la passer par
    // T() donnait « none » en anglais, aucune option ne correspondait, et
    // enregistrer remettait l article en « retours acceptés » (2026-10-25, audit).
    poser('p-retours', p.noReturn ? 'aucun' : 'ok');
    // Le régime impose « Aucun retour » et vide l étiquette : majRegime() a tourné
    // dans brancher(), AVANT que la fiche soit posée — on le rappelle ici, comme
    // la reprise du brouillon (2026-10-25, audit).
    majRegime();
    (p.sizes || []).forEach(function(t){
      var j = document.querySelector('#p-tailles .jeton[data-t="' + String(t).replace(/"/g, '') + '"]');
      if (j) j.classList.add('on');
    });
    CHOIX = (p.colors || []).map(String);
    dessinerJetons();
    STOCK = Object.assign({}, p.stock || {});
    STOCK0 = Object.assign({}, STOCK);   // (2026-10-19) ce que la fiche avait à l ouverture : on n envoie que ce qui a changé
    if (window.__pfMajPreco) window.__pfMajPreco();   // (8.27.0) le compte des pièces promises lit STOCK : après lui
    // ⚠ LE CHAMP DU PRODUIT EST warehouseLocations. Cette fenêtre lisait
    // « stockLoc », un nom qu'elle avait inventé : les emplacements existants
    // ne s'affichaient JAMAIS (tout restait à « Choisir l'emplacement »), et
    // ceux qu'on choisissait n'étaient jamais écrits — le pont traduit
    // désormais l'envoi (la fenêtre continue d'expédier « stockLoc » sur le
    // fil, c'est le contrat des coquilles déjà installées).
    LOCS = Object.assign({}, p.warehouseLocations || p.stockLoc || {});
    if (p.image) { IMAGE = p.image; montrerImage(IMAGE); }
    VUES = vuesDepuisFiche(p.additionalImages);
    /* (2026-12-03, sa capture : la 2e photo d'une fiche importée disparaissait) les vues viennent d'être rangées dans le
       mode de la catégorie POSÉE : le mode retenu doit le savoir, sinon suivreModePhotos « convertit » une seconde fois
       (des angles vers le simple) une liste déjà simple — et la vide. */
    MODE_PH = modeStandard();
    // La photo du dos (mode simple) : retenue telle quelle ; photoDos() vérifie qu'elle est encore une des photos.
    DOS_SRC = (typeof p.photoDos === 'string' && p.photoDos) ? p.photoDos : '';
    FIBRE = (typeof p.photoFibre === 'string' && p.photoFibre) ? p.photoFibre : '';
    ENS = ensDepuisFiche(p.ensemble); dessinerEns();   // (2026-12-04) fiches d'ensemble
    CAB.vues = p.cabineVues === '6' ? '6' : 'fd';   // la case « Vue 6 angles » de la cabine
    CAB.type = typeof p.cabineType === 'string' ? p.cabineType : '';   // le type de haut (superpositions en boutique)
    try { CAB.orig = { i: cabFace(), d: photoDos() || '', c: String(p.category || ''), n: String(p.name || '').trim(), v: CAB.vues }; } catch (e) { CAB.orig = null; }   // (2026-11-25) la fiche ouverte (cabInchangee)
    // ⚠ COPIE PROFONDE : chaque couleur porte son propre objet. Une copie de
    // surface les partagerait avec la fiche d origine, et retirer une photo ici
    // la retirerait aussi de la reference qui sert a detecter les conflits.
    PARCOUL = parcoulDepuisFiche(p.colorVariants);
    MESV = mvDepuisFiche(p.mesuresVetement);
    // Les médias : la taille portée attend que la liste des tailles soit posée,
    // elle est donc gardée de côté (MQ_TAILLE) et choisie au dessin.
    var mq = (p.mannequin && typeof p.mannequin === 'object') ? p.mannequin : {};
    poser('p-mq-prenom', mq.prenom || '');
    poser('p-mq-cm', mq.tailleCm ? String(mq.tailleCm) : '');
    MQ_TAILLE = String(mq.taillePortee || '');
    VIDEO = (typeof p.video === 'string') ? p.video : '';
    MOD3D = (typeof p.modele3d === 'string') ? p.modele3d : ''; MOD3D0 = MOD3D;
    VIDEO_OCTETS = 0;
    VUE360 = Array.isArray(p.vue360) ? p.vue360.filter(Boolean).map(String) : [];
    dessinerMedias();
    // Une génération en cours pour cette fiche (ici ou ailleurs) : ses étapes, et le verrou des photos.
    if (ID) suivre3d();
    // Des photos du Studio l attendent peut-être (étiquetées pour elle, ou déposées pendant qu elle était fermée).
    if (ID) proposerPrevues();
  }

  // ⚠ LA FICHE PEUT PORTER TROIS FORMES de photos supplémentaires : un TABLEAU
  // (la forme que le pont écrit depuis le 2026-08-08), des clés d’ANGLE
  // (l’éditeur du site), ou des clés libre1..5 (cette fenêtre, 1.15.0 à
  // 1.43.0). On traduit vers ce que le MODE de la catégorie attend — sans ça,
  // les photos existaient dans la fiche mais les cases restaient vides ici.
  // La catégorie est déjà posée quand remplir nous appelle.
  /* ══ LE MODE DES PHOTOS SUIT LA CATÉGORIE (2026-10-26, relecture) ══ Les Photos passent AVANT la catégorie : sur
     une fiche neuve, on dépose ses photos en mode « angles » (catégorie vide), puis la catégorie choisie peut être en
     mode « simple ». Sans cette bascule, les photos des clés d'angle n'étaient plus dessinées NULLE PART (ni voyables
     ni retirables) et partaient quand même à l'enregistrement. On les transporte d'un mode à l'autre, dos compris. */
  var MODE_PH = null;
  function suivreModePhotos(){
    var std = modeStandard();
    if (MODE_PH === null) { MODE_PH = std; return; }
    if (std === MODE_PH) return;
    var ANG = ['devant', 'coteG', 'coteD', 'autres'];
    if (std) {
      // angles → simple : les vues dans l'ordre, le dos à la suite, marqué
      var dos = VUES.derriere || '';
      var l = ANG.map(function(k){ return VUES[k]; }).filter(Boolean);
      if (dos) l.push(dos);
      VUES = {}; l.slice(0, MAX_PHOTOS).forEach(function(u, i){ VUES['libre' + (i + 1)] = u; });
      DOS_SRC = dos && l.slice(0, MAX_PHOTOS).indexOf(dos) >= 0 ? dos : '';
    } else {
      // simple → angles : le dos dans « Derrière », les autres dans les angles libres
      var d2 = photoDosStd();
      var libres = Object.keys(VUES).filter(function(k){ return k.indexOf('libre') === 0 && VUES[k]; })
        .sort(function(a, b){ return (parseInt(a.slice(5), 10) || 0) - (parseInt(b.slice(5), 10) || 0); })
        .map(function(k){ return VUES[k]; }).filter(function(u){ return u !== d2; });
      VUES = {}; if (d2) VUES.derriere = d2;
      ANG.forEach(function(k, i){ if (libres[i]) VUES[k] = libres[i]; });
      if (libres.length > ANG.length) dire('${T("Cette catégorie prend 4 vues en plus du dos : la photo en trop a été retirée.")}', 'att');
      DOS_SRC = '';
    }
    MODE_PH = std;
  }
  function photoDosStd(){ return (DOS_SRC && Object.keys(VUES).some(function(k){ return k.indexOf('libre') === 0 && VUES[k] === DOS_SRC; })) ? DOS_SRC : ''; }
  function vuesDepuisFiche(brut){
    var angles = ['devant', 'derriere', 'coteG', 'coteD', 'autres'];
    var liste = [];
    if (Array.isArray(brut)) {
      liste = brut.filter(Boolean);
    } else if (brut && typeof brut === 'object') {
      if (!modeStandard()) {
        // Mode angles : les clés d’angle se gardent telles quelles ; des clés
        // libres héritées s’ajoutent à la suite, dans les angles encore vides.
        var v = {};
        angles.forEach(function(k){ if (brut[k]) v[k] = brut[k]; });
        Object.keys(brut).filter(function(k){ return k.indexOf('libre') === 0 && brut[k]; })
          .sort(function(a, b){ return (parseInt(a.slice(5), 10) || 0) - (parseInt(b.slice(5), 10) || 0); })
          .forEach(function(k){
            for (var i = 0; i < angles.length; i++) {
              if (!v[angles[i]]) { v[angles[i]] = brut[k]; return; }
            }
          });
        return v;
      }
      // Mode standard : angles puis libres, dans l’ordre, vers libre1..N.
      liste = angles.map(function(k){ return brut[k]; }).filter(Boolean)
        .concat(Object.keys(brut).filter(function(k){ return k.indexOf('libre') === 0 && brut[k]; })
          .sort(function(a, b){ return (parseInt(a.slice(5), 10) || 0) - (parseInt(b.slice(5), 10) || 0); })
          .map(function(k){ return brut[k]; }));
    } else { return {}; }
    var res = {};
    if (modeStandard()) {
      liste.slice(0, MAX_PHOTOS).forEach(function(src, i){ res['libre' + (i + 1)] = src; });
    } else {
      /* (2026-12-27) une simple liste ne dit pas laquelle est le dos (fiche importée) : « Derrière » se remplit en dernier.
         Avant, la 2e photo y tombait, et enregistrer la fiche exigeait la cabine d'essayage sur une photo quelconque. */
      liste.slice(0, angles.length).forEach(function(src, i){ res[['devant', 'coteG', 'coteD', 'autres', 'derriere'][i]] = src; });
    }
    return res;
  }
  // « principale » était la clé de cette fenêtre ; la boutique lit « main ».
  function parcoulDepuisFiche(brut){
    var g = {};
    Object.keys(brut || {}).forEach(function(c){
      var v = Object.assign({}, brut[c] || {});
      if (v.principale && !v.main) v.main = v.principale;
      delete v.principale;
      g[c] = v;
    });
    return g;
  }

  function enKg(v, u){
    var n = parseFloat(v) || 0;
    if (u === 'kg') return n;
    if (u === 'lb') return n * 0.45359237;
    return n / 1000;
  }

  // ══ PLEIN ÉCRAN — RETIRÉ D'ICI (3.11.0) ═══════════════════════════════════
  // ⚠ SON BOUTON ÉCRIT À LA MAIN A ÉTÉ SUPPRIMÉ, ET CE N'EST PAS UNE PERTE :
  // l'installateur du socle (JS_FENPLEIN) le pose maintenant dans les 83
  // fenêtres, celle-ci comprise. Garder les deux, c'était deux mécanismes pour
  // un geste, et le nôtre était le moins bon : il ne se mettait à jour QUE sur
  // ses propres clics, donc il annonçait encore « Plein écran » après une sortie
  // par la touche du système. Mesuré : 9 verdicts sur 10, celui-là en échec.
  // Celui du socle observe la classe « sz-zoom-fen » et ne peut pas mentir.
  // ⚠ Il reste ici la seule chose qui soit propre à cette fenêtre : l'aperçu.
  /* ── APERCU BOUTIQUE ── Le SITE dessine (produit:apercu → Shop.renderProductCard
     et la vue page produit de _pfApercuHtml, avec ses regles vivantes) ; ici on
     ne fait que poser le document sur fond clair. Deux onglets, comme l editeur
     du site. La saisie part TELLE QUELLE : l apercu montre ce qu on est en
     train d ecrire, pas la fiche enregistree. */
  var APERCU_ONGLET = 'card';
  function saisieApercu(){
    return {
      name: val('p-nom').trim(), category: val('p-cat'),
      price: argentNombre(val('p-prix')) || 0, salePrice: argentNombre(val('p-solde')) || null,
      description: val('p-desc'), brand: val('p-marque'), tag: val('p-etiq'),
      active: coché('p-actif'), image: IMAGE || null,
      sizes: tailles(), colors: couleurs(),
      ensemble: ensPourEnvoi()   // (2026-12-07) la page produit montre le volet « L'ensemble »
    };
  }
  function ouvrirApercu(){
    var v = document.createElement('div');
    v.className = 'voile';
    /* ══ L APERCU BOUTIQUE, REFAIT (2026-09-26) ══════════════════════════════
       Sa capture : « ameliore cela et retire le fond beige, c est affreux ».
       • Grille : la carte de la boutique (blanche, telle que la cliente la verra)
         se pose sur la SURFACE DE LA FENETRE, plus sur du beige ; les quatre
         chiffres prennent les tuiles de la refonte.
       • Page produit : c est une page ENTIERE de la boutique, ecrite en encre
         foncee — elle garde un fond, mais blanc et net.
       • Le titre dans la police de l ecran, les onglets en pastilles. */
    v.innerHTML = '<div class="boite ap" style="max-width:44rem">'
      + '<style>'
      + '.boite.ap h3{font-family:inherit;font-size:1.1rem;font-weight:800;color:var(--tx)}'
      + '.ap .ongs{display:flex;gap:.4rem;margin:.5rem 0 .75rem}'
      + '.ap .ongs button{height:2.3rem;padding:0 .9rem;border-radius:99px;border:1px solid var(--v10);'
      +   'background:var(--f-0f1826);color:var(--tx-gris2);font-size:.82rem;cursor:pointer}'
      + '.ap .ongs button.on{background:rgba(var(--or-rgb),.14);border-color:rgba(var(--or-rgb),.55);color:var(--tx-or2);font-weight:700}'
      + '#ap-zone{border:1px solid var(--v08);border-radius:12px;padding:1rem;max-height:64vh;overflow-y:auto;'
      +   'background:var(--f-0f1826);color:var(--tx)}'
      + '#ap-zone.page{background:#fff;color:#1a1a1a}'
      + '#ap-zone .pf-prev-card-bg,#ap-zone .pf-prev-detail-bg{background:transparent!important;padding:0;min-height:0}'
      + '#ap-zone .pf-prev-card-label{text-transform:none;letter-spacing:0;font-size:.8rem;font-weight:700;color:var(--tx2);margin:0 0 .6rem}'
      + '#ap-zone .pf-prev-card-wrap{max-width:280px;border-radius:12px;overflow:hidden;box-shadow:0 6px 24px rgba(0,0,0,.28)}'
      + '#ap-zone:not(.page) .pf-prev-stats{grid-template-columns:repeat(4,minmax(0,1fr));gap:.6rem;margin-top:1rem}'
      + '#ap-zone:not(.page) .pf-stat{background:var(--f-carte);border:1px solid var(--v07);border-radius:13px;padding:.7rem .85rem;'
      +   'flex-direction:column-reverse;gap:.15rem;color:var(--tx)}'
      + '#ap-zone:not(.page) .pf-stat span{font-size:1.15rem;font-weight:800}'
      + '#ap-zone:not(.page) .pf-stat small{font-size:.76rem;font-weight:600;color:var(--tx2)}'
      /* Les couleurs de reussite et d erreur que le site pose en ligne (ses
         variables c-success et c-error) n existent pas dans cette fenetre : on
         les ramene aux siennes. */
      + '#ap-zone:not(.page) .pf-stat span[style*="c-success"]{color:var(--tx-ok)!important}'
      + '#ap-zone:not(.page) .pf-stat span[style*="c-error"]{color:var(--tx-err)!important}'
      + '</style>'
      + '<h3><span class="ic">👁</span> ${T("Aperçu boutique")}</h3>'
      + '<div class="ongs">'
      + '<button type="button" id="ap-card">${T("Grille boutique")}</button>'
      + '<button type="button" id="ap-detail">${T("Page produit")}</button></div>'
      + '<div id="ap-zone"></div>'
      + '<div class="pied2"><button type="button" id="ap-non">${T("Fermer")}</button></div></div>';
    document.body.appendChild(v);
    function peindre(){
      var c = document.getElementById('ap-card'), d = document.getElementById('ap-detail');
      if (c) c.className = APERCU_ONGLET === 'card' ? 'on' : '';
      if (d) d.className = APERCU_ONGLET === 'detail' ? 'on' : '';
      var z0 = document.getElementById('ap-zone');
      if (z0) z0.className = APERCU_ONGLET === 'detail' ? 'page' : '';
    }
    function chargerApercu(){
      var z = document.getElementById('ap-zone');
      if (z) z.innerHTML = '<div style="padding:2rem;text-align:center;opacity:.7">${T("Chargement…")}</div>';
      P.appeler('produit:apercu', saisieApercu(), APERCU_ONGLET).then(function(r){
        var z2 = document.getElementById('ap-zone');
        if (!z2) return;
        if (!r || !r.ok) {
          z2.innerHTML = '<div style="padding:1.5rem;text-align:center;color:#b91c1c">' + esc(expliquer(r)) + '</div>';
          return;
        }
        z2.innerHTML = '<style>' + (r.css || '') + '</style>' + (r.html || '');
      });
    }
    document.getElementById('ap-card').onclick = function(){ APERCU_ONGLET = 'card'; peindre(); chargerApercu(); };
    document.getElementById('ap-detail').onclick = function(){ APERCU_ONGLET = 'detail'; peindre(); chargerApercu(); };
    document.getElementById('ap-non').onclick = function(){ v.remove(); };
    peindre();
    chargerApercu();
  }

  /* ── DETOURAGE ── Le SITE fait le travail (produit:detourer : retrait local
     du fond au canevas + decor compose), et il CACHE la transparente : changer
     de decor est instantane. Le resultat ne REMPLACE la photo principale que
     sur << Utiliser cette photo >> — jamais a l aveugle. */
  var FOND_CHOISI = 'studio';
  function ouvrirDetourage(){
    if (!IMAGE) return;
    var v = document.createElement('div');
    v.className = 'voile';
    v.innerHTML = '<div class="boite" style="max-width:32rem">'
      + '<h3><span class="ic">✂</span> ${T("Détourer et changer le décor")}</h3>'
      + '<div class="fonds" id="dt-fonds"></div>'
      + '<div id="dt-zone" style="background:var(--f-0f1826);border-radius:10px;min-height:14rem;'
      + 'display:flex;align-items:center;justify-content:center;overflow:hidden"></div>'
      + '<div class="pied2"><button type="button" id="dt-non">${T("Annuler")}</button>'
      + '<button type="button" class="prim" id="dt-oui" disabled>${T("✓ Utiliser cette photo")}</button></div></div>';
    document.body.appendChild(v);
    var RESULTAT = '';
    function zone(html){ var z = document.getElementById('dt-zone'); if (z) z.innerHTML = html; }
    function lancer(){
      zone('<div style="padding:2rem;text-align:center;color:var(--tx2)">${T("Détourage…")}</div>');
      var oui = document.getElementById('dt-oui');
      if (oui) oui.disabled = true;
      P.appeler('produit:detourer', IMAGE, FOND_CHOISI).then(function(r){
        if (!r || !r.ok) {
          zone('<div style="padding:1.5rem;text-align:center;color:var(--tx-err)">'
            + esc((r && r.detail) || expliquer(r)) + '</div>');
          return;
        }
        RESULTAT = r.image || '';
        zone('<img src="' + esc(RESULTAT) + '" style="max-width:100%;max-height:20rem;object-fit:contain" alt="">');
        var oui2 = document.getElementById('dt-oui');
        if (oui2) oui2.disabled = !RESULTAT;
      });
    }
    function peindreFonds(fonds){
      var z = document.getElementById('dt-fonds');
      if (!z) return;
      z.innerHTML = fonds.map(function(f){
        return '<button type="button" data-fond="' + esc(f.cle) + '"'
          + (f.cle === FOND_CHOISI ? ' class="on"' : '') + '>'
          + '<span class="past" style="background:' + esc(f.couleur) + '"></span>'
          + esc(f.libelle) + '</button>'; }).join('');
      z.onclick = function(ev){
        var b = ev.target && ev.target.closest ? ev.target.closest('[data-fond]') : null;
        if (!b) return;
        FOND_CHOISI = b.getAttribute('data-fond');
        peindreFonds(fonds);
        lancer();
      };
    }
    P.appeler('produit:fonds').then(function(r){
      if (!r || !r.ok) { zone('<div style="padding:1.5rem;text-align:center;color:var(--tx-err)">' + esc(expliquer(r)) + '</div>'); return; }
      peindreFonds(r.fonds || []);
      lancer();
    });
    document.getElementById('dt-non').onclick = function(){ v.remove(); };
    document.getElementById('dt-oui').onclick = function(){
      if (!RESULTAT) return;
      IMAGE = RESULTAT;
      montrerImage(IMAGE); majIa();
      v.remove();
      dire('${T("Photo principale remplacée par la version détourée.")}', 'bon');
    };
  }

  /* ── LE GROS PLAN SUR LA FIBRE (2026-10-17) ── Sa demande : « à partir de la photo
     principale, une photo en GROS PLAN sur la FIBRE, ajoutée aux photos du produit ».
     Le SITE trouve la zone de tissu (produit:grosPlanZone : dans le vêtement, loin des
     coutures, boutons, imprimés — gratuit), puis fabrique le gros plan (produit:grosPlan :
     recadré, agrandi ×4 par Real-ESRGAN chez fal.ai, FIDÈLE à la matière ; ou recadré
     seulement, sans IA). Un clic sur la photo déplace la zone. Rien ne s ajoute aux photos
     sans « Ajouter aux photos », et rien ne s enregistre avant la fiche. */
  function ouvrirGrosPlan(){
    if (!IMAGE) return;
    var v = document.createElement('div');
    v.className = 'voile';
    v.innerHTML = '<div class="boite" style="max-width:46rem">'
      + '<h3><span class="ic">🔍</span> ${T("Gros plan sur la fibre")}</h3>'
      + '<div class="gp-deux"><div><div class="gp-photo" id="gp-photo"><img id="gp-img" src="' + esc(IMAGE) + '" alt=""><div class="gp-cadre" id="gp-cadre" style="display:none"></div></div>'
      + '<div class="gp-lgd">${T("Photo principale")}</div></div>'
      + '<div><div class="gp-res" id="gp-res">${T("Recherche de la zone de tissu…")}</div><div class="gp-lgd" id="gp-lgd">${T("Aperçu du recadrage")}</div></div></div>'
      // (2026-10-17, sa remarque : « l agrandissement n est pas de haute qualité… que l on voie les mailles ») : le rendu PRO
      // refait une macro du même tissu ; l agrandissement fidèle et le simple recadrage restent au choix
      + '<div class="gp-modes" role="radiogroup" aria-label="${T("Qualité du gros plan")}">'
      + '<label class="gp-ia"><input type="radio" name="gp-mode" value="pro" checked> ${T("Macro IA (FLUX) · environ 0,04 $ US")}</label>'
      + '<label class="gp-ia"><input type="radio" name="gp-mode" value="fidele"> ${T("Agrandissement IA (Real-ESRGAN) · environ 0,005 $ US")}</label>'
      + '<label class="gp-ia"><input type="radio" name="gp-mode" value="non"> ${T("Recadrer seulement, sans IA")}</label></div>'
      + '<div class="pied2"><button type="button" id="gp-non">${T("Annuler")}</button>'
      + '<button type="button" id="gp-lancer" disabled>${T("Fabriquer le gros plan")}</button>'
      + '<button type="button" class="prim" id="gp-oui" disabled>${T("✓ Ajouter aux photos")}</button></div></div>';
    document.body.appendChild(v);
    var ZONE = null, SRC = null, RESULTAT = '', OCC = false;
    // les montants AFFICHÉS ci-dessus, envoyés avec la demande : le relais les vérifie avant tout appel (contrôle des coûts)
    var PRIX_GP = { pro: 0.04, fidele: 0.005 };
    function el(id){ return document.getElementById(id); }
    function peindreZone(){
      var c = el('gp-cadre'), r = el('gp-res'); if (!c || !ZONE || !SRC) return;
      c.style.display = 'block';
      c.style.left = (ZONE.x / SRC.l * 100) + '%'; c.style.top = (ZONE.y / SRC.h * 100) + '%';
      c.style.width = (ZONE.c / SRC.l * 100) + '%'; c.style.height = (ZONE.c / SRC.h * 100) + '%';
      // l aperçu du recadrage : la photo en fond, agrandie et décalée (pas de canevas : une photo R2 le « teinterait »)
      if (!RESULTAT && r) r.innerHTML = '<div class="vu" style="background-image:url(&quot;' + esc(IMAGE) + '&quot;);background-size:' + (SRC.l / ZONE.c * 100) + '% ' + (SRC.h / ZONE.c * 100) + '%;background-position:'
        + (SRC.l === ZONE.c ? 0 : ZONE.x / (SRC.l - ZONE.c) * 100) + '% ' + (SRC.h === ZONE.c ? 0 : ZONE.y / (SRC.h - ZONE.c) * 100) + '%"></div>';
    }
    P.appeler('produit:grosPlanZone', IMAGE).then(function(r){
      if (!r || !r.ok) {
        el('gp-res').innerHTML = '<div style="padding:1rem;color:var(--tx-err)">' + esc(r && r.motif === 'zone_introuvable'
          ? '${T("Aucune zone de tissu assez grande et unie dans cette photo. Cliquez la photo pour choisir la zone vous-même.")}' : expliquer(r)) + '</div>';
        var im = el('gp-img');
        SRC = { l: (im && im.naturalWidth) || 1000, h: (im && im.naturalHeight) || 1000 };
        el('gp-lancer').disabled = true;
        return;
      }
      ZONE = r.zone; SRC = r.source; peindreZone(); el('gp-lancer').disabled = false;
    });
    el('gp-photo').onclick = function(ev){
      if (OCC) return;
      var im = el('gp-img'); if (!im) return;
      if (!SRC) SRC = { l: im.naturalWidth || 1000, h: im.naturalHeight || 1000 };
      var b = im.getBoundingClientRect(), fx = (ev.clientX - b.left) / b.width, fy = (ev.clientY - b.top) / b.height;
      var c = ZONE ? ZONE.c : Math.round(Math.min(SRC.l, SRC.h) * 0.2);
      ZONE = { c: c, x: Math.round(Math.max(0, Math.min(SRC.l - c, fx * SRC.l - c / 2))), y: Math.round(Math.max(0, Math.min(SRC.h - c, fy * SRC.h - c / 2))) };
      RESULTAT = ''; el('gp-oui').disabled = true; el('gp-lancer').disabled = false;
      el('gp-lgd').textContent = '${T("Aperçu du recadrage")}';
      peindreZone();
    };
    el('gp-lancer').onclick = function(){
      if (OCC || !ZONE) return;
      OCC = true; el('gp-lancer').disabled = true;
      var mc = v.querySelector('input[name="gp-mode"]:checked'), mode = mc ? mc.value : 'pro', ia = mode === 'pro' ? 'pro' : mode === 'fidele';
      el('gp-res').innerHTML = mode === 'pro' ? '${T("Rendu professionnel par l’IA… (environ 20 s)")}' : ia ? '${T("Agrandissement par l’IA…")}' : '${T("Recadrage…")}';
      P.appeler('produit:grosPlan', IMAGE, ZONE, ia, cleCouts(), ia ? PRIX_GP[mode] : null).then(function(r){
        OCC = false; el('gp-lancer').disabled = false;
        if (r && r.motif === 'prix_change' && r.prixReel != null) {
          var avant = PRIX_GP[mode]; PRIX_GP[mode] = Number(r.prixReel);
          var fmt = function(n){ return szArgentSymbole(szArgentNombre(Number(n), n < 0.01 ? 3 : 2)); };
          el('gp-res').innerHTML = '<div style="padding:1rem;color:var(--tx-att)">' + esc('${T("Le prix a changé : {0} au lieu de {1}. Confirmez de nouveau.")}'.split('{0}').join(fmt(r.prixReel)).split('{1}').join(fmt(avant))) + '</div>';
          return;
        }
        if (!r || !r.ok) { el('gp-res').innerHTML = '<div style="padding:1rem;color:var(--tx-err)">' + esc((r && r.detail) || expliquer(r)) + '</div>'; return; }
        RESULTAT = r.image || '';
        el('gp-res').innerHTML = '<img src="' + esc(RESULTAT) + '" alt="">';
        el('gp-lgd').textContent = r.pro ? '${T("Macro professionnelle reconstituée par l’IA (1200 × 1200 px)")}' : r.agrandi ? '${T("Gros plan agrandi ×4 par l’IA (1200 × 1200 px)")}' : '${T("Gros plan recadré, sans IA (1200 × 1200 px)")}';
        el('gp-oui').disabled = !RESULTAT;
        if (r.agrandi) chargerCouts();
      });
    };
    el('gp-non').onclick = function(){ v.remove(); };
    el('gp-oui').onclick = function(){
      if (!RESULTAT) return;
      // ⚠ caseLibre() connaît les DEUX modes (2026-10-25, audit) : en mode
      // « angles », une clé libreN n était dessinée par aucune case — le gros plan
      // était « ajouté » sans que personne puisse le voir ni le retirer.
      var k = caseLibre();
      if (!k) { dire('${T("Les photos supplémentaires sont toutes prises : retirez-en une, puis recommencez.")}', 'att'); return; }
      VUES[k] = RESULTAT; dessinerVues();
      v.remove();
      dire('${T("Gros plan ajouté aux photos du produit. Il sera enregistré avec la fiche.")}', 'bon');
    };
  }

  /* ── VARIANTES PAR COULEUR ── ⚠ PAS FAL.AI : le site TEINTE au canevas, en
     local, sans clé ni crédit (produit:teinter — la même mécanique que « Tout
     générer » de l’éditeur du site). La boucle vit ICI : une image et une
     couleur par appel, le canal du pont porte les images une à la fois. La
     1ʳᵉ couleur est sautée (ses photos SONT celles du produit), une couleur
     sans teinte attribuée est sautée EN LE DISANT. Et comme l’éditeur du
     site, tout se REGÉNÈRE à l’enregistrement en mode auto. */
  var GEN_ENCOURS = false;
  /* ⚠ LA PHOTO PRINCIPALE SEULEMENT (2026-10-09) : les photos supplémentaires ne changent plus
     de couleur — elles restent celles du produit, quelle que soit la couleur choisie. Teinter
     chaque vue coûtait du temps pour des images que la boutique n’affiche plus. */
  function slotsSources(){
    var l = [];
    if (IMAGE) l.push({ cle: 'main', src: IMAGE });
    return l;
  }
  // seulementVides (à l’enregistrement) : une photo déposée ou déjà générée n’est pas refaite.
  function genererVariantes(fini, seulementVides){
    if (GEN_ENCOURS) { if (fini) fini(); return; }
    var cibles = couleurs().slice(1).filter(function(c){ return !seulementVides || !(PARCOUL[c] && PARCOUL[c].main); });
    var slots = slotsSources();
    if (!cibles.length || !slots.length) { if (fini) fini(); return; }
    GEN_ENCOURS = true;
    var b = document.getElementById('p-cv-gen');
    if (b) { b.disabled = true; b.textContent = '${T("⏳ Génération…")}'; }
    var total = cibles.length * slots.length, fait = 0;
    var sautees = [], iC = 0, iS = 0, arret = '';
    function conclure(){
      GEN_ENCOURS = false;
      if (b) { b.disabled = false; b.textContent = '${T("Tout générer")}'; }
      dessinerVues();
      if (arret) { dire('${T("Variantes de couleur :")} ' + arret, 'err'); }
      else {
        dire('${T("Variantes de couleur générées")}'
          + (sautees.length ? ' ${T("— sans teinte attribuée pour :")} ' + sautees.join(', ')
            + ' ${T("(Inventaire → Références)")}' : '') + '.', sautees.length ? 'att' : 'bon');
      }
      if (fini) fini(arret || null);
    }
    function suivant(){
      if (iC >= cibles.length) { conclure(); return; }
      if (iS >= slots.length) { iC++; iS = 0; suivant(); return; }
      var coul = cibles[iC], slot = slots[iS];
      fait++;
      dire('${T("Variantes de couleur :")} ' + coul + ' (' + fait + '/' + total + ')…');
      P.appeler('produit:teinter', slot.src, coul).then(function(r){
        if (!r || !r.ok) {
          if (r && r.motif === 'couleur_non_mappee') {
            // Inutile d’essayer les autres vues de cette couleur.
            if (sautees.indexOf(coul) < 0) sautees.push(coul);
            iC++; iS = 0; suivant(); return;
          }
          if (r && (r.motif === 'operation_inconnue' || r.motif === 'session' || r.motif === 'droit')) {
            // Un refus qui frappera CHAQUE appel : on s’arrête au premier au
            // lieu de le collectionner N fois.
            arret = expliquer(r); conclure(); return;
          }
          // Échec d’une seule image : on continue, la photo principale de la
          // couleur peut réussir même si une vue échoue.
          iS++; suivant(); return;
        }
        PARCOUL[coul] = PARCOUL[coul] || {};
        PARCOUL[coul][slot.cle] = r.image;
        delete PARCOUL[coul].principale;
        iS++; suivant();
      });
    }
    suivant();
  }

  function brancherApercu(){
    var ba = document.getElementById('btn-apercu');
    if (ba) ba.onclick = ouvrirApercu;
  }

  // ══ JOURNAL DES MODIFICATIONS ═════════════════════════════════════════════
  // Reprise du « Résumé des changements » de l'éditeur du site : les mêmes champs
  // suivis, dans le même ordre, avec les mêmes mises en forme.
  // ⚠ DEUX PARTIES DE NATURES DIFFÉRENTES, et il faut les garder distinctes :
  //   — NON ENREGISTRÉES : écart entre l'état courant et celui pris à l'ouverture.
  //     Purement local, aucune question au serveur.
  //   — ENREGISTRÉES depuis moins de 24 h : c'est la BASE qui décide de la
  //     fenêtre de 24 h (colonne summary_until), pas l'horloge de ce poste. Un
  //     cache vidé ou une horloge décalée ne doivent pas changer ce qui est récent.
  var BASE = null;      // instantané pris à l'ouverture (modification seulement)
  var RECENT = null;    // { etat: 'attente'|'pret'|'erreur', entrees, motif }
  var OUVERT = {};      // horodatages dont l'auteur est révélé
  var JRN_T = null;

  function libCat(c){
    var x = (CTX.categories || []).find(function(y){ return y.cle === c; });
    return (x && x.libelle) || c || '';
  }
  function libEtiq(t){
    if (!t) return '';
    var x = (CTX.etiquettes || []).find(function(y){ return y.cle === t; });
    return (x && x.libelle) || String(t).replace(/^lbl:/, '');
  }
  /* ⚠⚠ szArgentChamp ET NON szArgent — LA DIFFERENCE EST LE GROUPEMENT DES
     MILLIERS. Ces montants-la sont RELUS : argentNombre retire tout ce qui n est
     pas un chiffre puis remplace la virgule par un point. Sur << $1,234.50 >> ca
     donnerait << 1.234.50 >>, donc 1,234 $ — un prix divise par mille, sans
     message d erreur. La forme sans groupement se relit dans les deux langues. */
  function argentTxt(v){
    var n = argentNombre(v);
    return (n === null) ? '' : szArgentChamp(n);
  }
  // ⚠ LA MÊME LISTE QUE _PF_CHG_FIELDS DE L'ÉDITEUR DU SITE, VOLONTAIREMENT.
  // Le site n'y résout PAS les libellés du genre, du groupe d'âge, du style ni du
  // guide des tailles : il affiche la valeur brute. Je le reproduis tel quel — si
  // cet écran montrait « Chic décontracté » là où l'éditeur web montre
  // « chic_decontracte », les deux écrans ne diraient plus la même chose de la
  // même modification. À corriger DES DEUX CÔTÉS, pas d'un seul.
  var SUIVIS = [
    { c: 'nom',      l: '${T("Nom")}' },
    { c: 'cat',      l: '${T("Catégorie")}',            f: libCat },
    { c: 'marque',   l: '${T("Marque")}' },
    { c: 'etiq',     l: '${T("Étiquette")}',            f: libEtiq },
    { c: 'actif',    l: '${T("Visible en boutique")}',  f: function(x){ return x === '1' ? '${T("Oui")}' : '${T("Non")}'; } },
    { c: 'prix',     l: '${T("Prix régulier")}',        f: argentTxt },
    { c: 'solde',    l: '${T("Prix soldé")}',           f: argentTxt },
    { c: 'cout',     l: '${T("Coût d’acquisition")}',   f: argentTxt },
    { c: 'genre',    l: '${T("Genre")}' },
    { c: 'age',      l: '${T("Groupe d’âge")}' },
    { c: 'style',    l: '${T("Style")}' },
    { c: 'guide',    l: '${T("Guide des tailles")}' },
    { c: 'desc',     l: '${T("Description")}' },
    { c: 'tailles',  l: '${T("Tailles")}',   f: function(x){ return String(x).split(',').filter(Boolean).join(', '); } },
    { c: 'couleurs', l: '${T("Couleurs")}',  f: function(x){ return String(x).split(',').filter(Boolean).join(', '); } },
    { c: 'poids',    l: '${T("Poids unitaire")}' },
    { c: 'photo',    l: '${T("Photo principale")}',    f: ouiPhoto },
    { c: 'photos',   l: '${T("Photos supplémentaires")}', f: function(x){ return String(x) === '' ? '' : String(String(x).split('|').length); } },
    { c: 'dos',      l: '${T("Photo du dos")}',        f: ouiPhoto },
    { c: 'fibre',    l: '${T("Photo de la fibre")}',   f: ouiPhoto },
    { c: 'stock',    l: '${T("Stock")}',               f: function(x){ var n = 0; try { var o = JSON.parse(x || '{}'); Object.keys(o).forEach(function(k){ n += parseInt(o[k], 10) || 0; }); } catch (e) {} return String(n); } }
  ];
  function ouiPhoto(x){ return x ? '${T("présente")}' : ''; }
  function instantane(){
    return {
      nom: val('p-nom').trim(), cat: val('p-cat'), marque: val('p-marque').trim(),
      etiq: val('p-etiq'), actif: coché('p-actif') ? '1' : '0',
      prix: val('p-prix'), solde: val('p-solde'), cout: val('p-cout'),
      genre: val('p-genre'), age: val('p-age'), style: val('p-style'),
      guide: val('p-guide'), desc: val('p-desc').trim(),
      tailles: tailles().join(','), couleurs: couleurs().join(','),
      poids: val('p-poids'), photo: IMAGE || '', photos: Object.keys(VUES || {}).map(function(k){ return VUES[k]; }).filter(Boolean).join('|'),
      dos: photoDos() || '', fibre: FIBRE || '', stock: JSON.stringify(STOCK || {})
    };
  }
  function enAttente(){
    if (!BASE) return [];
    var m = instantane(), l = [];
    SUIVIS.forEach(function(s){
      var a = BASE[s.c] == null ? '' : BASE[s.c];
      var b = m[s.c] == null ? '' : m[s.c];
      if (String(a) === String(b)) return;
      l.push({ l: s.l, av: (s.f ? s.f(a) : a) || '—', ap: (s.f ? s.f(b) : b) || '—' });
    });
    return l;
  }
  // Reprise de _pfAgo : « à l’instant », « il y a 12 min », « il y a 3 h 20 min ».
  function ilYa(ts){
    var m = Math.max(0, Math.round((Date.now() - ts) / 60000));
    if (m < 1) return '${T("à l’instant")}';
    if (m < 60) return '${T("il y a {m} min")}'.replace('{m}', m);
    var h = Math.floor(m / 60);
    return (m % 60 ? '${T("il y a {h} h {m} min")}' : '${T("il y a {h} h")}').replace('{h}', h).replace('{m}', m % 60);
  }
  function dateLongue(ts){
    try { return new Date(ts).toLocaleString('${LIEU()}', { dateStyle: 'long', timeStyle: 'short' }); }
    catch (e) { return String(ts); }
  }
  function dateCourte(ts){
    try { return new Date(ts).toLocaleString('${LIEU()}', { dateStyle: 'medium', timeStyle: 'short' }); }
    catch (e) { return String(ts); }
  }

  function chargerRecent(){
    if (!ID) return;
    RECENT = { etat: 'attente', entrees: (RECENT && RECENT.entrees) || [], motif: '' };
    P.appeler('produit:changements', ID).then(function(r){
      if (!r || !r.ok) {
        RECENT = { etat: 'erreur', entrees: [], motif: expliquer(r) };
      } else {
        RECENT = { etat: 'pret', entrees: r.entrees || [], motif: '' };
      }
      majPastille();
      if (document.getElementById('jrn-corps')) dessinerJournal();
    });
  }
  /* L ÉTAT DES ÉTAPES ET LES SECTIONS MODIFIÉES (2026-10-20, sa demande : « enregistre le statut dans le produit
     si c est rempli : à la réouverture, ça devrait rester complété, sauf si on retire les obligatoires ; et si une
     section se fait mettre à jour, un petit signe dans l onglet, temporairement »).
     · Une fiche ENREGISTRÉE a été remplie : toutes ses étapes comptent comme vues ; le crochet vert ne tombe que si
       une étape cesse d être complète (un obligatoire vidé).
     · Une section touchée depuis l ouverture porte un point or dans son onglet jusqu à l enregistrement : une saisie
       dans l étape, ou ses photos, mesures ou consignes qui diffèrent de l ouverture. */
  var MODIF = {}, SIG0 = null;
  function etapeSigs(){
    return { 0: (IMAGE || '') + '|' + JSON.stringify(VUES || {}) + '|' + (DOS_SRC || '') + '|' + (FIBRE || ''), 4: JSON.stringify(MESV || {}),
      5: JSON.stringify(entPourEnvoi()) };
  }
  function etapesSuivre(){
    for (var k = 0; k < (Assist.etapes || []).length; k++) Assist.vus[k] = true;
    SIG0 = etapeSigs(); MODIF = {};
    var corps = document.getElementById('corps');
    var noter = function(ev){
      var e = ev.target && ev.target.closest && ev.target.closest('.etape'); if (!e) return;
      var k = Array.prototype.indexOf.call(document.querySelectorAll('.etape'), e);
      if (k >= 0 && !MODIF[k]) { MODIF[k] = 1; Assist.fil(); }
    };
    corps.addEventListener('input', noter); corps.addEventListener('change', noter);
    var filOrig = Assist.fil;
    Assist.fil = function(){ filOrig.apply(this, arguments); marquerModifs(); };
    Assist.fil();
  }
  function marquerModifs(){
    if (!SIG0) return;
    var sig = etapeSigs();
    document.querySelectorAll('#pas [data-etape]').forEach(function(b){
      var k = +b.getAttribute('data-etape');
      var m = !!MODIF[k] || (sig[k] != null && sig[k] !== SIG0[k]);
      b.classList.toggle('modif', m);
    });
    Assist.ajusterFil();   // les points élargissent la barre : remesurer après eux (2026-12-27, « les étapes en haut sont coupées »)
    if (!document.getElementById('pas').classList.contains('court')) document.querySelectorAll('#pas [data-etape]').forEach(function(b){ b.removeAttribute('title'); });
  }
  function majPastille(){
    var b = document.getElementById('btn-jrn'), n = document.getElementById('jrn-n');
    if (!b || !n) return;
    if (!ID) { b.style.display = 'none'; return; }
    b.style.display = '';
    var enr = 0;
    if (RECENT && RECENT.etat === 'pret') {
      (RECENT.entrees || []).forEach(function(e){ enr += (e.changements || []).length; });
    }
    n.textContent = String(enAttente().length + enr);
  }

  function dif(av, ap){
    return '<div class="dif"><span class="av">' + esc(av) + '</span>'
      + '<span class="fl">→</span><span class="ap">' + esc(ap) + '</span></div>';
  }
  function sec(t){ return '<div class="sec"><span class="t">' + esc(t) + '</span><span class="tr"></span></div>'; }

  function dessinerJournal(){
    var z = document.getElementById('jrn-corps');
    if (!z) return;
    var att = enAttente();
    var h = '';
    if (att.length) {
      h += sec('${T("Non enregistrées")}')
        + att.map(function(r){
            return '<div class="bl"><div class="et">' + esc(r.l) + '</div>' + dif(r.av, r.ap) + '</div>';
          }).join('');
    }
    if (RECENT && RECENT.etat === 'attente' && !(RECENT.entrees || []).length) {
      h += '<div class="fin">${T("Lecture des modifications enregistrées…")}</div>';
    } else if (RECENT && RECENT.etat === 'erreur') {
      // ⚠ « INDISPONIBLE » N EST PAS « AUCUNE MODIFICATION ». Afficher une fiche
      // vierge sur une panne de réseau ferait croire qu’elle n’a jamais été
      // touchée — exactement l’inverse de ce qu’un journal doit garantir.
      h += '<div class="fin" style="color:var(--tx-att)">${T("Modifications enregistrées indisponibles (")}'
        + esc(RECENT.motif) + ') — <span class="lien" id="jrn-retry">${T("réessayer")}</span>.</div>';
    } else if (RECENT && (RECENT.entrees || []).length) {
      h += sec('${T("Enregistrées — dernières 24 h")}')
        + RECENT.entrees.map(function(e){
            var k = String(e.ts), vu = !!OUVERT[k];
            return '<div class="bl cliq" data-qui="' + esc(k) + '" title="${T("Cliquer pour voir qui a fait cette modification")}">'
              + '<div class="qd"><span title="' + esc(dateCourte(e.ts)) + '">' + esc(ilYa(e.ts)) + '</span>'
              + '<span style="opacity:.7">' + (vu ? '▴' : '▾') + '</span></div>'
              + (e.changements || []).map(function(c){
                  return '<div style="margin-bottom:.3rem"><div class="et">' + esc(c.libelle) + '</div>'
                    + dif(c.avant || '—', c.apres || '—') + '</div>';
                }).join('')
              + (vu ? '<div class="qui"><span class="ic">👤</span> <strong style="color:var(--tx)">'
                  + esc(e.par || '${T("Auteur non enregistré")}') + '</strong><br><span class="ic">🕘</span> '
                  + esc(dateLongue(e.ts)) + '</div>' : '')
              + '</div>';
          }).join('')
        + '<div class="fin">${T("Après 24 h, ces modifications ne s’affichent plus ici — elles restent")} '
        + '${T("consultables dans ")}<span class="lien" id="jrn-tout"><span class="ic">🕘</span> ${T("tout l’historique")}</span>.</div>';
    } else if (RECENT && RECENT.etat === 'pret' && !att.length) {
      h += '<div class="fin">${T("Aucune modification depuis l’ouverture, et aucune enregistrée")} '
        + '${T("dans les dernières 24 h. ")}<span class="lien" id="jrn-tout"><span class="ic">🕘</span> ${T("Tout l’historique")}</span></div>';
    }
    if (!h) h = '<div class="fin">${T("Aucune modification.")}</div>';
    z.innerHTML = h;
  }

  function ouvrirJournal(){
    var v = document.createElement('div');
    v.className = 'voile';
    v.innerHTML = '<div class="boite" style="max-width:640px">'
      + '<h3 style="color:var(--tx-creme)"><span class="ic">🕘</span> ${T("Modifications de cette fiche")}</h3>'
      + '<div class="jrn" id="jrn-corps"></div>'
      + '<div class="pied2"><button type="button" id="jrn-non">${T("Fermer")}</button></div></div>';
    document.body.appendChild(v);
    dessinerJournal();
    document.getElementById('jrn-non').onclick = function(){ v.remove(); };
    v.addEventListener('click', function(ev){
      if (ev.target === v) return;   // le voile ne ferme plus (2026-10-07) : seulement Fermer
      if (ev.target.closest('#jrn-retry')) { chargerRecent(); dessinerJournal(); return; }
      if (ev.target.closest('#jrn-tout')) { v.remove(); ouvrirHistorique(); return; }
      // L'auteur n'est PAS montré d'office : on le révèle au clic sur le bloc
      // concerné, comme dans l'éditeur du site. L'état ouvert survit aux redessins.
      var b = ev.target.closest('[data-qui]');
      if (b) {
        var k = b.getAttribute('data-qui');
        OUVERT[k] = !OUVERT[k];
        dessinerJournal();
      }
    });
  }

  // L'historique COMPLET, groupé par année — le pendant de _pfShowHistory.
  function ouvrirHistorique(){
    var v = document.createElement('div');
    v.className = 'voile';
    v.innerHTML = '<div class="boite" style="max-width:640px">'
      + '<h3 style="color:var(--tx-creme)"><span class="ic">🕘</span> ${T("Historique complet")}</h3>'
      + '<div class="jrn" id="hist-corps"><div class="fin">${T("Lecture…")}</div></div>'
      + '<div class="pied2"><button type="button" id="hist-non">${T("Fermer")}</button></div></div>';
    document.body.appendChild(v);
    document.getElementById('hist-non').onclick = function(){ v.remove(); };
    P.appeler('produit:historique', ID).then(function(r){
      var z = document.getElementById('hist-corps');
      if (!z) return;
      if (!r || !r.ok) {
        z.innerHTML = '<div class="fin" style="color:var(--tx-att)">${T("Historique indisponible :")} '
          + esc(expliquer(r)) + '.<br>${T("Rouvrez pour réessayer.")}</div>';
        return;
      }
      var e2 = r.entrees || [];
      if (!e2.length) { z.innerHTML = '<div class="fin">${T("Aucune modification enregistrée pour cet article.")}</div>'; return; }
      var parAn = {};
      e2.forEach(function(e){
        var a;
        try { a = new Date(e.ts).getFullYear(); } catch (x) { a = '?'; }
        (parAn[a] = parAn[a] || []).push(e);
      });
      var ans = Object.keys(parAn).sort(function(a, b){ return b - a; });
      z.innerHTML = '<div class="fin" style="text-align:left;margin:0 0 .6rem">${T("Modifications conservées")} '
        + '${T("jusqu’au retrait de l’article, archivées par année, purgées au-delà de 5 ans.")}</div>'
        + ans.map(function(a){
            var l = parAn[a];
            return '<div class="an">' + esc(a) + ' · ' + l.length + ' '
              + (l.length > 1 ? '${T("modifications")}' : '${T("modification")}') + '</div>'
              + l.map(function(e){
                  return '<div class="bl"><div class="qd"><span>' + esc(dateCourte(e.ts)) + '</span>'
                    + (e.par ? '<span>${T("par")} ' + esc(e.par) + '</span>' : '') + '</div>'
                    + (e.changements || []).map(function(c){
                        return '<div style="margin-bottom:.3rem"><div class="et">' + esc(c.libelle) + '</div>'
                          + dif(c.avant || '—', c.apres || '—') + '</div>';
                      }).join('') + '</div>';
                }).join('');
          }).join('');
    });
  }

  // ══ BROUILLON AUTOMATIQUE ═════════════════════════════════════════════════
  // ⚠ IL NE PEUT PAS VIVRE ICI. Cette fenêtre est chargée en data:text/html :
  // son origine est nulle et localStorage y lève SecurityError — mesuré, pas
  // supposé. Le brouillon passe donc par le pont, dans le stockage du site, sous
  // une sous-clé qui lui est propre (voir pont.js).
  // ⚠ EN CRÉATION SEULEMENT, comme l'éditeur du site : sur une fiche existante, un
  // brouillon ferait concurrence à la fiche enregistrée sans qu'on sache laquelle
  // fait foi.
  var BR_DERNIER = '', BR_T = null, BR_FINI = false;
  function brCapturer(){
    return {
      ts: Date.now(),
      etape: Assist.i, ordre: 'photos-d-abord',
      f: {
        nom: val('p-nom'), cat: val('p-cat'), sku: val('p-sku'), marque: val('p-marque'),
        desc: val('p-desc'), genre: val('p-genre'), age: val('p-age'), style: val('p-style'),
        guide: val('p-guide'), etiq: val('p-etiq'), fourn: val('p-fourn'), ajust: val('p-ajust'),
        prix: val('p-prix'), solde: val('p-solde'), cout: val('p-cout'),
        poids: val('p-poids'), unite: val('p-unite'), seuil: val('p-seuil'), seuilAuto: seuilAuto(),
        limclient: val('p-limclient'), compo: val('p-compo'), entAutre: val('p-ent-autre'),
        regime: val('p-regime'), retours: val('p-retours'), actif: coché('p-actif'),
        direct: coché('p-direct'), anticipe: coché('p-anticipe'), publie: val('p-publie'),
        preco: coché('p-preco'), precoDate: val('p-preco-date'), precoMax: val('p-preco-max'), preco23: coché('p-preco-23'),
        sm: coché('p-sm'), smEtat: val('p-sm-etat')
      },
      tailles: tailles(), couleurs: couleurs(),
      image: IMAGE || '', vues: VUES, dosCle: cleDos(), fibre: FIBRE || '', ens: ENS, parcoul: PARCOUL, stock: STOCK, locs: LOCS, mesv: MESV,
      ent: Array.from(ENT)
    };
  }
  // « Utile » = la personne a réellement saisi quelque chose. On EXCLUT les
  // tailles, comme le site : sur une fiche neuve elles peuvent être cochées par
  // défaut, et l'on garderait un brouillon d'un formulaire vierge.
  function brUtile(d){
    return !!(d && d.f && (d.f.nom || d.f.prix || d.f.cout || d.image || d.f.desc
      || d.f.marque || (d.couleurs && d.couleurs.length)));
  }
  function brEnregistrer(){
    if (ID || BR_FINI) return;
    var d = brCapturer();
    if (!brUtile(d)) return;
    var s = JSON.stringify(d);
    // ⚠ ON N ENVOIE QUE SI QUELQUE CHOSE A CHANGÉ. Un brouillon porte des photos
    // en base64 : le repousser toutes les cinq secondes sans raison ferait voyager
    // plusieurs mégaoctets pour rien, à travers le pont, en continu.
    if (s === BR_DERNIER) return;
    BR_DERNIER = s;
    P.appeler('produit:brouillonEcrire', d).then(function(r){
      if (r && r.ok) return;
      // ⚠ UN BROUILLON QUI N EST PAS GARDÉ DOIT LE DIRE. Le site avale l'échec de
      // quota en silence ; ici on l'annonce, parce que se croire à l'abri est pire
      // que de savoir qu'on ne l'est pas.
      BR_DERNIER = '';
      dire('${T("Brouillon non conservé —")} ' + expliquer(r), 'att');
    });
  }
  function brArreter(){ if (BR_T) { clearInterval(BR_T); BR_T = null; } }

  function brReprendre(d){
    var f = d.f || {};
    poser('p-nom', f.nom); poser('p-cat', f.cat); majTaillesSection(); poser('p-sku', f.sku);
    poser('p-marque', f.marque); poser('p-desc', f.desc);
    poser('p-genre', f.genre); poser('p-age', f.age); poser('p-style', f.style);
    poser('p-guide', f.guide); poser('p-etiq', f.etiq); poser('p-fourn', f.fourn);
    poser('p-ajust', f.ajust || '');
    poser('p-prix', f.prix); poser('p-solde', f.solde); poser('p-cout', f.cout);
    poser('p-poids', f.poids); poser('p-seuil', f.seuil); SEUIL_DIT = f.seuilAuto ? String(f.seuil) : null;
    poser('p-limclient', f.limclient || '');
    poser('p-compo', f.compo || ''); poser('p-ent-autre', f.entAutre || ''); majCompo();
    ENT = new Set(Array.isArray(d.ent) ? d.ent.map(String) : []);
    // ⚠ UN BROUILLON ECRIT PAR LA VERSION PRECEDENTE ne porte que l ancien code
    // ('0' | '1' | '3' | '4'). On le traduit : sans cela la reprise reposerait
    // << Normal >> sur une fiche mise en vente finale, a l endroit precis ou l on
    // croit tout retrouver.
    poser('p-regime', f.regime === 'liq' || f.regime === '3' ? 'liq'
      : (f.regime === 'final' || f.regime === '1' ? 'final' : 'normal'));
    poser('p-retours', f.retours === 'aucun' || f.regime === '4' ? 'aucun' : 'ok');   // la valeur, pas le texte (2026-10-25, audit)
    majRegime();
    // ⚠ L UNITÉ ET SA MÉMOIRE VONT ENSEMBLE. dataset.prec sert à convertir le
    // poids au changement d'unité ; le laisser sur « g » après avoir restauré
    // « kg » ferait multiplier le poids par mille au premier changement.
    var uni = document.getElementById('p-unite');
    if (uni) { uni.value = f.unite || 'g'; uni.dataset.prec = uni.value; }
    var a = document.getElementById('p-actif'); if (a) a.checked = f.actif !== false;
    var dr = document.getElementById('p-direct'); if (dr) dr.checked = !!f.direct;
    var an = document.getElementById('p-anticipe'); if (an) an.checked = !!f.anticipe && !f.direct;
    if (f.publie) poser('p-publie', f.publie);
    var pcb = document.getElementById('p-preco'); if (pcb && 'preco' in f) pcb.checked = !!f.preco;
    if (f.precoDate) poser('p-preco-date', f.precoDate);
    if (f.precoMax) poser('p-preco-max', f.precoMax);
    var p23b = document.getElementById('p-preco-23'); if (p23b && 'preco23' in f) p23b.checked = !!f.preco23;
    var smb = document.getElementById('p-sm'); if (smb && 'sm' in f) smb.checked = !!f.sm;
    if (f.smEtat) poser('p-sm-etat', f.smEtat);
    if (window.__pfMajSm) window.__pfMajSm();
    if (window.__pfMajPreco) window.__pfMajPreco();
    if (window.__pfMajDirect) window.__pfMajDirect();
    Array.prototype.forEach.call(document.querySelectorAll('#p-tailles .jeton'), function(j){
      j.classList.toggle('on', (d.tailles || []).indexOf(j.getAttribute('data-t')) >= 0);
    });
    CHOIX = (d.couleurs || []).map(String);
    IMAGE = d.image || '';
    VUES = Object.assign({}, d.vues || {});
    DOS_SRC = (d.dosCle && VUES[d.dosCle]) ? VUES[d.dosCle] : '';
    FIBRE = typeof d.fibre === 'string' ? d.fibre : '';
    ENS = ensDepuisFiche(d.ens); dessinerEns();
    MODE_PH = modeStandard();   // les photos reprises sont dans le mode de la catégorie reprise
    // Un brouillon d’une version antérieure porte encore la clé « principale ».
    PARCOUL = parcoulDepuisFiche(d.parcoul);
    MESV = mvDepuisFiche(d.mesv);
    if (d.mesv && d.mesv.type === 'aucun') MESV.type = 'aucun';
    STOCK = Object.assign({}, d.stock || {});
    LOCS = Object.assign({}, d.locs || {});
    montrerImage(IMAGE);
    dessinerJetons(); majMarge(); majIa(); majNom();
    // On repart de l'étape où la personne s'était arrêtée : la ramener à la
    // première l'obligerait à retraverser ce qu'elle avait déjà rempli.
    if (typeof d.etape === 'number') Assist.aller(Math.max(0, Math.min(7, d.ordre === 'photos-d-abord' ? d.etape : ([1, 2, 0, 3, 4, 5, 6, 7][d.etape] || 0))));
    else Assist.fil();
    // Le brouillon restauré est déjà celui du stockage : sans cette ligne, le
    // premier tic le réécrirait à l'identique.
    BR_DERNIER = JSON.stringify(brCapturer());
    dire('${T("Brouillon repris.")}', 'bon');
  }

  // ⚠ UNE BOÎTE, PAS UN BANDEAU. L'éditeur du site pose un bandeau au-dessus du
  // formulaire parce que sa page défile ; ici une étape doit tenir dans la
  // fenêtre, et un bandeau permanent volerait la place d'une carte. La question
  // se pose une fois, à l'ouverture, et disparaît.
  /* ══ LA FICHE IMPORTÉE D'UN FOURNISSEUR (8.33.0) ══════════════════════════════════════════════════════════
     Le pont rend la fiche à NOTRE format (nos tailles, nos couleurs, la composition en français) ; les photos sont
     encore des adresses du fournisseur : la coquille les télécharge (le site ne le peut pas), et elles partent en
     données à l'enregistrement — des COPIES dans notre stockage, jamais un lien vers son site. */
  function appliquerImport(){
    return P.appeler('import:prefill', IMPORT).then(function(r){
      if (!r || !r.ok) { vide('${T("Fiche d’import indisponible")}', expliquer(r)); return; }
      var p = r.fiche || {};
      IMP_SRC = { ref: p.refFournisseur || '', url: p.sourceFournisseur || '', fournisseur: p.fournisseurNom || '' };
      document.getElementById('titre').textContent = '${T("Nouveau produit — importé de")} ' + (p.fournisseurNom || '${T("un fournisseur")}');
      var photos = Array.isArray(p.photos) ? p.photos.slice(0, MAX_PHOTOS + 1) : [];
      /* (2026-12-03, sa demande) la photo de chaque couleur, prise chez le fournisseur : téléchargée avec les autres
         (12 adresses au plus par envoi), posée dans « Photo par couleur ». */
      var pc = (p.photosCouleur && typeof p.photosCouleur === 'object') ? p.photosCouleur : {};
      var pcCles = Object.keys(pc).filter(function(k){ return !!pc[k]; }).slice(0, Math.max(0, 12 - photos.length));
      var tout = photos.concat(pcCles.map(function(k){ return pc[k]; }).filter(function(u){ return photos.indexOf(u) < 0; }));
      var suite = function(datas, parUrl){
        var ok = datas.filter(Boolean);
        p.image = ok[0] || '';
        p.additionalImages = ok.slice(1, 1 + MAX_PHOTOS);
        var cv = {};
        pcCles.forEach(function(k){ var d = parUrl && parUrl[pc[k]]; if (d) cv[k] = { main: d }; });
        if (Object.keys(cv).length) p.colorVariants = cv;
        remplir(p);
        try { majSku(); } catch (e) {}   // (2026-12-03, sa capture : « où est le code SKU ») la catégorie posée sans changement : le code n était jamais calculé
        try { majNom(); } catch (e) {}   // (2026-12-03) le compteur « n/70 » restait à 0 sur un nom prérempli
        /* (2026-12-03, sa capture : « où sont les autres photos ») la fiche arrive APRÈS le premier dessin, et la grille
           des photos (comme l entretien, les mesures et le stock) ne se redessinait qu en changeant d étape : les photos
           étaient posées dans VUES sans être montrées. */
        try { dessinerVues(); dessinerMedias(); setTimeout(ajusterPhotos, 30); } catch (e) {}
        try { dessinerEntretien(); } catch (e) {}
        try { dessinerMesures(); } catch (e) {}
        try { majStock(); } catch (e) {}
        if (typeof majFicheBientot === 'function') { try { majFicheBientot(); } catch (e) {} }
        montrerAvisImport(p.avis || [], photos.length - ok.length);
        /* (2026-12-31, sa demande : « l automatisation lors de l importation des bijoux et accessoires ») la photo HD est PROPOSÉE d elle-même, prix
           affiché ; rien ne part sans le bouton. Une boîte déjà ouverte passe d abord. */
        if (IMAGE && ficheBijou()) { var essais = 0, att = setInterval(function(){
          if (++essais > 600 || RFX) { clearInterval(att); return; }
          if (document.querySelector('.voile')) return;
          clearInterval(att); ouvrirRefaire(); }, 500); }
      };
      if (!tout.length) { suite([]); return; }
      if (!P.importFournisseur) { suite([]); dire('${T("Mise à jour de l’application requise.")}', 'err'); return; }
      dire('${T("Téléchargement des photos du fournisseur…")}');
      return P.importFournisseur.images(tout).then(function(x){
        var l = (x && x.ok && Array.isArray(x.images)) ? x.images : [];
        dire('');
        var parUrl = {};
        l.forEach(function(i){ if (i && i.ok && i.data) parUrl[i.url] = i.data; });
        suite(photos.map(function(u){ return parUrl[u] || ''; }), parUrl);
      });
    });
  }
  /* Ce que l'import n'a pas pu décider seul : dit UNE fois, à l'ouverture, dans une boîte qui se ferme. */
  function montrerAvisImport(avis, photosRatees){
    var l = [];
    avis.forEach(function(a){
      var v = (a.valeurs || []).map(function(x){ return '« ' + esc(x) + ' »'; }).join(', ');
      if (a.cle === 'tailles') l.push('${T("Tailles du fournisseur absentes de votre référentiel :")} ' + v + '. ${T("Ajoutez-les dans Inventaire › Attributs, ou cochez les tailles équivalentes (étape Tailles et couleurs).")}');
      else if (a.cle === 'couleurs') l.push('${T("Couleurs à associer à l’une des vôtres :")} ' + v + '.');
      else if (a.cle === 'devise') l.push('${T("Prix du fournisseur dans une autre devise :")} ' + v + '. ${T("Saisissez le coût en dollars canadiens.")}');
      else if (a.cle === 'composition') l.push('${T("Composition à vérifier (fibre non reconnue ou total différent de 100 %) :")} ' + v + '.');
      else if (a.cle === 'poidsEstime') l.push('${T("Poids estimé :")} ' + esc((a.valeurs || [])[0] || '') + ' g. ${T("Vérifiez-le : il sert au calcul de la livraison.")}');
      else if (a.cle === 'anglais') l.push('${T("La description est en anglais : la rédaction IA de la fiche peut la refaire en français.")}');
      /* (8.33.2) le coût converti, le palier moins cher, le minimum de commande, la traduction */
      else if (a.cle === 'deviseConvertie') {
        var w = a.valeurs || [];
        l.push('${T("Coût converti au taux de la Banque du Canada :")} ' + esc(szArgentNombre(w[0], 2) + ' ' + (w[1] || '')) + ' × ' + esc(szArgentNombre(w[2], 4))
          + ' = ' + esc(szArgent(w[4])) + (w[3] ? ' (' + esc(w[3]) + ')' : '') + '. ${T("Ajoutez-y le transport et les droits si vous voulez un coût complet.")}');
      }
      else if (a.cle === 'palier') {
        var q = a.valeurs || [];
        var mt = (q[2] && q[2] !== 'CAD') ? szArgentNombre(q[1], 2) + ' ' + q[2] : szArgent(q[1]);
        l.push('${T("Moins cher en quantité : {0} l’unité dès {1} pièces (−{2} %). Le prix proposé suit le prix à l’unité.")}'
          .replace('{0}', esc(mt)).replace('{1}', esc(q[0])).replace('{2}', esc(String(Math.round(Number(q[3]) || 0)))));
      }
      else if (a.cle === 'qteMin') l.push('${T("Minimum de commande chez le fournisseur :")} ' + esc((a.valeurs || [])[0]) + ' ${T("pièces.")}');
      else if (a.cle === 'traduit') l.push('${T("Le nom et la description ont été traduits en français depuis la langue du fournisseur : relisez-les.")}');
    });
    if (photosRatees > 0) l.push(photosRatees + ' ${T("photo(s) du fournisseur n’ont pas pu être téléchargées.")}');
    l.push('${T("Poids, stock et emplacements à compléter.")}');
    var v = document.createElement('div');
    v.className = 'voile';
    v.innerHTML = '<div class="boite"><h3 style="color:var(--tx-creme)"><span class="ic">📦</span> ${T("Fiche préremplie depuis le fournisseur")}</h3>'
      + '<ul style="margin:.3rem 0 .6rem;padding-left:1.1rem;font-size:.84rem;line-height:1.5">' + l.map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul>'
      + '<p style="font-size:.78rem;color:var(--tx2)">${T("Copie des photos dans la photothèque à l’enregistrement")}</p>'
      + '<div class="pied2"><button type="button" class="prim" id="imp-ok">${T("Compris")}</button></div></div>';
    document.body.appendChild(v);
    var b = document.getElementById('imp-ok'); if (b) { b.focus(); b.onclick = function(){ v.remove(); }; }
  }

  function brProposer(){
    if (ID || IMPORT) return Promise.resolve();
    return P.appeler('produit:brouillonLire').then(function(r){
      if (!r || !r.ok || !r.brouillon || !brUtile(r.brouillon)) return;
      return new Promise(function(resoudre){
        var v = document.createElement('div');
        v.className = 'voile';
        v.innerHTML = '<div class="boite"><h3 style="color:var(--tx-creme)"><span class="ic">📝</span> ${T("Un brouillon non terminé")}</h3>'
          + '<p>${T("Une saisie a été laissée en cours")} <strong>' + esc(ilYa(r.brouillon.ts))
          + '</strong>${T(". La reprendre, ou repartir d’une fiche vierge ?")}</p>'
          + '<p style="font-size:.78rem;color:var(--tx2)">${T("Un brouillon est gardé 15 minutes,")} '
          + '${T("puis il disparaît de lui-même.")}</p>'
          + '<div class="pied2"><button type="button" id="br-non">${T("Repartir à neuf")}</button>'
          + '<button type="button" class="prim" id="br-oui">${T("Reprendre")}</button></div></div>';
        document.body.appendChild(v);
        document.getElementById('br-oui').onclick = function(){
          v.remove(); brReprendre(r.brouillon); resoudre();
        };
        document.getElementById('br-non').onclick = function(){
          v.remove(); P.appeler('produit:brouillonJeter'); BR_DERNIER = ''; resoudre();
        };
      });
    });
  }

  /* (2026-10-19, audit — lot S1) LE VERROU EST RENDU À LA FERMETURE. Il ne l'était jamais : la fiche restait
     « ouverte par vous » chez les collègues tant que le site renouvelait — et, un poste tenant désormais un
     verrou PAR fiche, il ne tombait plus en ouvrant la suivante. On rend CETTE fiche ([portée, id]). */
  var VERROU_PRIS = '';
  function rendreVerrou(){
    if (!VERROU_PRIS) return;
    var id = VERROU_PRIS; VERROU_PRIS = '';
    try { P.appeler('verrou:rendre', 'products', id); } catch (e) {}
  }
  window.addEventListener('beforeunload', function(){ rendreVerrou(); });
  function verrou(){
    if (!ID) return Promise.resolve();
    return P.appeler('verrou:prendre', 'products', ID).then(function(v){
      if (!v || !v.ok) { sous.textContent = ''; return; }
      if (v.obtenu) VERROU_PRIS = String(ID);
      if (v.obtenu) { sous.textContent = v.horsLigne ? '${T("hors ligne")}' : '${T("Section verrouillée en modification par :")} ' + (v.par || '${T("vous")}'); return; }
      sous.textContent = '${T("ouverte par ")}' + (v.parQui || '${T("un autre utilisateur")}');
      bEnr.disabled = true;
      dire('${T("Enregistrement bloqué : cette fiche est ouverte ailleurs.")}', 'err');
    });
  }

  /* La proposition << Auto d apres les retours >> sous le choix de l ajustement.
     Une fiche neuve n a aucun retour : la ligne le dit, sans appel. Un echec du
     pont n est pas grave ici — la ligne se tait, le choix manuel reste. */
  function chargerAjustement(){
    var z = document.getElementById('p-ajust-sug');
    if (!z) return;
    if (!ID) { z.textContent = '${T("Auto d’après les retours : aucune donnée pour une fiche neuve.")}'; return; }
    P.appeler('produit:ajustement', ID).then(function(r){
      if (!r || !r.ok) { z.textContent = ''; return; }
      var lib = { petit: '${T("taille petit")}', grand: '${T("taille grand")}' };
      var dec = szNombre(r.petit) + ' ' + '${T("vers une taille au-dessus")}' + ', ' + szNombre(r.grand) + ' ' + '${T("vers une taille au-dessous")}';
      if (!r.total) { z.textContent = '${T("Auto d’après les retours : aucun retour « taille incorrecte » pour ce produit.")}'; return; }
      if (!r.suggestion) {
        z.textContent = '${T("Auto d’après les retours : aucune tendance nette")}' + ' (' + szNombre(r.total) + ' ' + szPl(r.total, '${T("retour « taille incorrecte »")}', '${T("retours « taille incorrecte »")}') + ' — ' + dec
          + ' ; ' + '${T("seuil")}' + ' ' + szNombre(r.seuil) + ', 60 %).';
        return;
      }
      z.innerHTML = '';
      z.appendChild(document.createTextNode('${T("Auto d’après les retours :")}' + ' ' + lib[r.suggestion] + ' (' + szNombre(r.total)
        + ' ' + szPl(r.total, '${T("retour « taille incorrecte »")}', '${T("retours « taille incorrecte »")}') + ' — ' + dec + '). '));
      if (val('p-ajust') !== r.suggestion) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'mini'; b.textContent = '${T("Appliquer")}';
        b.onclick = function(){
          poser('p-ajust', r.suggestion);
          b.remove();
          try { document.getElementById('p-ajust').dispatchEvent(new Event('change', { bubbles: true })); } catch (e) {}
        };
        z.appendChild(b);
      }
    });
  }

  function charger(){
    P.appeler('produit:contexte').then(function(c){
      if (!c || !c.ok) { vide('${T("Formulaire indisponible")}', expliquer(c)); return; }
      CTX = c;
      P.appeler('produit:taillesSections').then(function(r){ if (r && r.ok) { CTX.parSection = r.sections; majTaillesSection(); } }, function(){});
      return P.appeler('produit:lire', ID).then(function(r){
        if (!r || !r.ok) { vide('${T("Fiche indisponible")}', expliquer(r)); return; }
        FICHE = r.fiche;
        if (ID) majTitre(String(FICHE.name || '')); else document.getElementById('titre').textContent = '${T("Nouveau produit")}';
        dessiner();
        brancherApercu();
        chargerAjustement();
        if (ID) {
          // ⚠ L INSTANTANÉ SE PREND APRÈS remplir, jamais avant : pris trop tôt
          // il serait vide, et la fiche entière passerait pour « modifiée » dès
          // l'ouverture — un journal qui crie au loup ne se lit plus.
          BASE = instantane();
          chargerRecent();
          // La fenêtre des 24 h expire côté serveur pendant qu'on travaille : on
          // redemande chaque minute, comme l'éditeur du site, plutôt que de
          // recalculer une échéance ici avec l'horloge de ce poste.
          JRN_T = setInterval(chargerRecent, 60000);
          var bj = document.getElementById('btn-jrn');
          if (bj) bj.onclick = ouvrirJournal;
          // La pastille suit la saisie : un écart apparaît dès qu'on touche un champ.
          document.getElementById('corps').addEventListener('input', majPastille);
          document.getElementById('corps').addEventListener('change', majPastille);
          majPastille();
          etapesSuivre();
          /* UN APERÇU 3D PAYÉ DONT LE SUIVI S EST PERDU (2026-10-21) : la fiche demande au site de le reprendre, puis
             montre l état de la génération de cet article (en cours, en attente de confirmation, échouée). */
          if (P.appeler) P.appeler('generations:rattraper').then(function(){ suivre3d(); }, function(){ suivre3d(); });
        } else if (IMPORT) {
          /* (8.33.0) Une fiche d'import : pas de brouillon « nouveau produit » (la fiche d'import, elle, reste en
             attente dans la liste tant que le produit n'est pas enregistré). */
          BR_FINI = true;
          return appliquerImport();
        } else {
          // Autosauvegarde toutes les 5 secondes, comme l'éditeur du site.
          BR_T = setInterval(brEnregistrer, 5000);
        }
        return verrou().then(function(){ return brProposer(); });
      });
    });
  }

  // ⚠ VENDRE SOUS LE COUT RESTE POSSIBLE — c est parfois voulu (ecoulement, fin
  // de serie) — mais jamais SANS TRACE ni sans autorisation. La raison est
  // ecrite dans la fiche, et un code est exige s il en existe un.
  var SOUSCOUT = null;   // { raison, nip } une fois accorde
  var VAR_FAITES = false; // variantes de couleur regenerees pour CET envoi
  function demanderSousCout(eff, cout){
    return P.appeler('produit:nipExige').then(function(x){
      var exige = !!(x && x.exige);
      return new Promise(function(resoudre){
        var v = document.createElement('div');
        v.className = 'voile';
        v.innerHTML = '<div class="boite alerte"><h3><span class="ic">⚠</span> ${T("Prix inférieur au coût d’acquisition")}</h3>'
          + '<p>${T("Le prix de vente effectif (")}<strong>' + szArgent(eff) + '</strong>${T(") est inférieur au coût d’acquisition (")}<strong>' + szArgent(cout) + '</strong>).</p>'
          + '<div class="ch"><label for="bc-raison">${T("Raison ")}<span class="req">*</span></label>'
          + '<textarea id="bc-raison" rows="3" placeholder="${T("Écoulement de fin de série, article abîmé…")}"></textarea></div>'
          + (exige ? '<div class="ch" style="margin-top:.5rem"><label for="bc-nip">${T("Code d’autorisation ")}<span class="req">*</span></label>'
              + '<input id="bc-nip" type="password" autocomplete="off"></div>' : '')
          + '<div class="msg err" id="bc-err" style="min-height:1.1em;margin-top:.4rem"></div>'
          + '<div class="pied2"><button type="button" id="bc-non">${T("Annuler")}</button>'
          + '<button type="button" class="prim" id="bc-oui">${T("Autoriser et enregistrer")}</button></div></div>';
        document.body.appendChild(v);
        var r = document.getElementById('bc-raison'); if (r) r.focus();
        document.getElementById('bc-non').onclick = function(){ v.remove(); resoudre(null); };
        document.getElementById('bc-oui').onclick = function(){
          var raison = (document.getElementById('bc-raison').value || '').trim();
          var err = document.getElementById('bc-err');
          if (!raison) { err.textContent = '${T("La raison est obligatoire.")}'; return; }
          var nip = exige ? (document.getElementById('bc-nip').value || '') : '';
          P.appeler('produit:nip', nip).then(function(z){
            if (!z || !z.ok) { err.textContent = expliquer(z); return; }
            if (!z.valide) { err.textContent = '${T("Code incorrect — réessayez.")}'; return; }
            v.remove(); resoudre({ raison: raison });
          });
        };
      });
    });
  }

  /* nipPhotos (2026-10-19) : le NIP des photos, quand le serveur le réclame parce que la fiche RETIRE une photo de
     l'article. La fenêtre ne le compare pas ; il part avec l'envoi, et seulement pour cet envoi. */
  var NIP_PHOTOS = '';
  function enregistrer(nipPhotos){
    NIP_PHOTOS = (typeof nipPhotos === 'string') ? nipPhotos : '';
    var _occ = attenteEnr(); if (_occ) { dire(_occ, 'att'); return; }
    if (!Assist.toutValide()) return;
    /* (2026-11-04) La composition, quand le texte nomme une fibre : on ramène à sa carte (étape 5). */
    var _exC = exigenceCompo();
    if (_exC.requise && (_exC.vide || _exC.manquantes.length)) {
      Assist.aller(5); majCompo();
      dire(_exC.vide ? '${T("La composition est obligatoire : le nom ou la description nomme")} ' + guillemets(_exC.mots) + '.'
        : '${T("Le texte annonce")} ' + guillemets(_exC.manquantes) + ' ${T("mais la composition ne le contient pas.")}', 'err',
        function(){ Assist.aller(5); return 'p-compo'; });
      var _eC = document.getElementById('p-compo'); if (_eC) _eC.focus();
      return;
    }
    /* (2026-10-25, audit) LA QUESTION « Effacer les photos originales ? » EST RETIRÉE : ORIG_A_EFFACER n était
       plus jamais rempli depuis que le retour du Studio RETIRE lui-même l originale (poserDuStudio, 2026-10-20).
       Le bloc ne pouvait plus s exécuter et laissait croire à une question qui ne venait jamais. */
    if (!tailles().length || !couleurs().length) {
      Assist.aller(2);
      dire('${T("Choisissez au moins une taille ET une couleur avant d’enregistrer.")}', 'err',
        function(){ Assist.aller(2); return tailles().length ? 'p-couleurs' : 'p-tailles'; });
      return;
    }
    if (!IMAGE) {
      Assist.aller(0);
      dire('${T("La photo principale est obligatoire.")}', 'err', function(){ Assist.aller(0); return 'p-vign'; });
      return;
    }
    // LA CABINE D ESSAYAGE (2026-10-30) : le pont refait la même vérification au serveur (double filet)
    if (cabExigee() && !CAB.t.pret) {
      Assist.aller(0);
      dire(raisonCabine(), 'err', function(){ Assist.aller(0); return 'p-cab-carte'; });
      return;
    }
    // Les médias sont facultatifs, mais un mannequin à moitié décrit ou une
    // vue 360 trop courte se refusent ICI, l étape sous les yeux.
    /* (2026-10-26) Le mannequin n'est plus à l'écran (sa demande) : une fiche ancienne au mannequin incomplet ne
       doit pas bloquer l'enregistrement sur des champs qu'on ne voit plus — on n'envoie alors aucun mannequin. */
    var MQ = lireMannequin();
    if (MQ === false) MQ = null;
    /* (2026-10-26, relecture) Le 360° n'est plus à l'écran : une ancienne vue au mauvais nombre d'images ne doit pas
       bloquer l'enregistrement sur un champ invisible — elle n'est simplement plus envoyée (retirée de la fiche). */
    if (VUE360.length && (VUE360.length < 8 || VUE360.length > 36)) VUE360 = [];
    // ⚠ REGLE ARRETEE le 2026-08-08 (2e passe, a sa demande) : l emplacement
    // suit la QUANTITE — une variante a zero n en exige pas — mais une
    // CREATION doit porter du stock : au moins une variante avec une
    // quantite. La fiche << tout a zero >> se creait sans un mot. En
    // MODIFICATION, pas d exigence : un produit vendu a zero reste modifiable.
    var enStock = [];
    tailles().forEach(function(t){ couleurs().forEach(function(c){
      if ((STOCK[t + '-' + c] || 0) > 0) enStock.push(t + '-' + c);
    }); });
    if (!ID && !enStock.length) {
      Assist.aller(7);
      dire('${T("Saisissez une quantité pour au moins une variante avant d’enregistrer.")}', 'err', function(){ Assist.aller(7); return 'p-zone'; });
      return;
    }
    if (CTX && (CTX.entrepots || []).length) {
      var sansLieu = enStock.filter(function(k){ return !LOCS[k]; });
      if (sansLieu.length) {
        Assist.aller(7);
        dire('${T("Sélectionnez un emplacement d’entrepôt pour :")} '
          + sansLieu.slice(0, 3).join(', ')
          + (sansLieu.length > 3 ? '… (' + sansLieu.length + ' variantes)' : '') + '.', 'err');
        return;
      }
    }
    // On regarde AVANT d envoyer : le refus doit arriver pendant qu on a encore
    // le formulaire sous les yeux.
    var pr = argentNombre(val('p-prix')) || 0;
    var so = argentNombre(val('p-solde')) || 0;
    var co = argentNombre(val('p-cout')) || 0;
    var eff = (so > 0 && so < pr) ? so : pr;
    if (co > 0 && eff > 0 && eff < co && !SOUSCOUT) {
      demanderSousCout(eff, co).then(function(a){
        if (!a) { dire('${T("Enregistrement annulé.")}', 'att'); return; }
        SOUSCOUT = a; enregistrer();
      });
      return;
    }
    // ⚠ COMME L’ÉDITEUR DU SITE : en mode auto, les variantes de couleur se
    // RÉGÉNÈRENT à l’enregistrement (le bouton de l’éditeur affiche le même
    // « ⏳ Génération… » avant d’écrire). Après la question du sous-coût, pour
    // ne pas faire attendre la personne avant de l’interroger. Un échec de
    // teinte n’empêche PAS d’enregistrer : générer est un plus, pas une porte.
    if (!VAR_FAITES && modeAutoCouleur() && !modeStandard() && IMAGE && couleurs().length > 1) {
      bEnr.disabled = true;
      genererVariantes(function(){
        bEnr.disabled = false;
        VAR_FAITES = true;
        enregistrer();
      }, true);
      return;
    }
    // ⚠ CHAQUE COULEUR SECONDAIRE A SA PHOTO — sinon on ne part pas (sa règle du 2026-10-09).
    // Après la teinte automatique : ce qu’elle n’a pas su faire se dit ici, couleur par couleur.
    var sansPhoto = couleurs().slice(1).filter(function(c){ return !(PARCOUL[c] && (PARCOUL[c].main || PARCOUL[c].principale)); });
    if (sansPhoto.length) {
      VAR_FAITES = false;
      Assist.aller(3); dessinerVues();
      dire('${T("Photo obligatoire pour chaque couleur secondaire — manquante :")} ' + sansPhoto.join(', ') + '.', 'err',
        function(){ Assist.aller(3); return 'p-parcoul-carte'; });
      return;
    }
    // Le stock est purge des variantes qui n existent plus : garder une quantite
    // sur une couleur retiree la ferait compter dans l inventaire sans qu aucun
    // ecran ne la montre.
    var valides = {};
    tailles().forEach(function(t){ couleurs().forEach(function(c){ valides[t + '-' + c] = true; }); });
    var stock = {}, locs = {};
    /* (2026-10-19, audit — lot S1) Une variante à 0 RESTE (0 est une quantité : la retirer effaçait la variante
       de la fiche, et le site la croyait disparue). Seules les variantes qui n existent plus partent. */
    /* (8.27.0) UN STOCK NÉGATIF = DES PRÉCOMMANDES. Laissé tel quel, il repart tel quel (aucune différence) : le
       ramener à 0 ici effaçait les pièces promises. Une saisie, elle, n'est jamais négative. */
    Object.keys(STOCK).forEach(function(k){
      if (!valides[k]) return;
      var n = parseInt(STOCK[k], 10) || 0, n0 = STOCK0 ? (parseInt(STOCK0[k], 10) || 0) : 0;
      stock[k] = (n < 0 && n === n0) ? n : Math.max(0, n);
    });
    /* Et le stock n est ENVOYÉ que s il a changé depuis l ouverture : le site en tire des DIFFÉRENCES par variante
       (stock_ajuster), et une vente faite pendant la saisie reste comptée. Fiche neuve : toujours envoyé. */
    var stockChange = !ID || !STOCK0 || Object.keys(stock).some(function(k){ return (parseInt(STOCK0[k], 10) || 0) !== stock[k]; });
    Object.keys(LOCS).forEach(function(k){ if (valides[k] && LOCS[k]) locs[k] = LOCS[k]; });

    bEnr.disabled = true;
    var medNeufs = VIDEO.indexOf('data:') === 0 || VUE360.some(function(x){ return String(x).indexOf('data:') === 0; });
    dire(medNeufs ? '${T("Dépôt des médias et enregistrement…")}'
      : (IMAGE && IMAGE.indexOf('data:') === 0 ? '${T("Dépôt de la photo et enregistrement…")}' : '${T("Enregistrement…")}'));
    P.appeler('produit:enregistrer', ID, sansModele3d({
      name: val('p-nom').trim(), category: val('p-cat'), sku: val('p-sku'),
      brand: val('p-marque'), description: val('p-desc'),
      genre: val('p-genre'), ageGroup: val('p-age'), style: val('p-style'),
      sizeGuideId: val('p-guide'), tag: val('p-etiq'), supplierId: val('p-fourn'),
      ajustement: val('p-ajust') || null,
      entretien: entPourEnvoi(),
      price: argentNombre(val('p-prix')),
      salePrice: argentNombre(val('p-solde')),
      acquisitionCost: argentNombre(val('p-cout')),
      weight: enKg(val('p-poids'), val('p-unite')),
      lowStock: parseInt(val('p-seuil'), 10), seuilAuto: seuilAuto(),
      buyMaxClient: (parseInt(val('p-limclient'), 10) >= 1) ? parseInt(val('p-limclient'), 10) : null,
      active: coché('p-actif'), regime: val('p-regime'), retours: val('p-retours'),
      // L acces anticipe des paliers (2026-10-07) : le pont exige la date quand il est coche.
      accesAnticipe: coché('p-direct') ? false : coché('p-anticipe'), publieLe: coché('p-direct') ? null : (val('p-publie') || null),
      anticipeExclu: coché('p-direct'),
      // (8.27.0) La précommande : null = éteinte. Le pont valide la date et le plafond.
      precommande: coché('p-preco') ? { actif: true, date: val('p-preco-date') || '', max: parseInt(val('p-preco-max'), 10) || 0, delai: coché('p-preco-23') ? '2-3' : '' } : null,
      // (8.29.0) La seconde main : null = article neuf.
      secondeMain: coché('p-sm') ? { etat: val('p-sm-etat') || 'tresbon' } : null,
      sizes: tailles(), colors: couleurs(),
      image: IMAGE,
      belowCost: !!SOUSCOUT,
      belowCostReason: SOUSCOUT ? SOUSCOUT.raison : '',
      additionalImages: VUES,
      // La photo du dos en mode simple (l'aperçu 3D) ; en mode angles, c'est la vue « Derrière » — null.
      photoDos: (modeStandard() && photoDos()) ? photoDos() : null,
      ensemble: ensPourEnvoi(),   // (2026-12-04) null = fiche ordinaire ; le pont exige 2-3 pièces, nom, type et face
      photoFibre: FIBRE || null,   // (2026-10-26) le gros plan de la fibre, dernière photo de la galerie en boutique
      cabineVues: CAB.vues === '6' ? '6' : null,
      cabineType: cabType() || null,   // vide = déduit de la catégorie et du nom
      // Les mesures du vêtement (7.13.0) : null = aucune. Le pont ne les écrit que si la clé est envoyée.
      mesuresVetement: mvPourEnvoi(),
      // Les photos des couleurs RETIREES ne partent pas : le site les
      // televerserait puis les garderait dans le stockage sans que rien ne les
      // affiche jamais.
      colorVariants: (function(){
        var g = {}, cs = couleurs();
        cs.forEach(function(c){ if (PARCOUL[c]) g[c] = PARCOUL[c]; });
        return g;
      })(),
      stock: stockChange ? stock : undefined, stockLoc: locs,
      // Les médias : null = aucun (ou retiré). Le pont ne les écrit que parce
      // que la clé est envoyée — une coquille plus ancienne ne les efface pas.
      mannequin: MQ || null,
      video: VIDEO || null,
      vue360: VUE360.length ? VUE360.slice() : null,
      // L'aperçu 3D (gardé, ou retiré), et la clé des coûts engagés pendant la création (rattachés au produit).
      modele3d: MOD3D || null,
      brouillonCouts: (!ID && CLE_COUTS) ? CLE_COUTS : '',
      photosNip: NIP_PHOTOS,
      // (8.33.0) la fiche d'import et la source chez le fournisseur (champs privés du produit)
      importId: (IMPORT && IMP_SRC) ? IMPORT : undefined,
      refFournisseur: (IMPORT && IMP_SRC) ? IMP_SRC.ref : undefined,
      sourceFournisseur: (IMPORT && IMP_SRC) ? IMP_SRC.url : undefined
    })).then(function(r){
      // Le prochain envoi repart de zéro : les photos ont pu changer entre-temps.
      VAR_FAITES = false;
      if (!r || !r.ok) {
        bEnr.disabled = false;
        if (r && r.motif === 'delai') {
          // ⚠ Le plafond du pont a sonne mais le SITE continue le depot de la
          // photo : la fiche est souvent enregistree quand meme. Recommencer
          // tout de suite fabriquerait un DOUBLON.
          dire('${T("L’enregistrement prend du temps (dépôt de la photo) et se poursuit")} '
            + '${T("peut-être — vérifiez la liste des produits avant de recommencer.")}', 'att');
          return;
        }
        // Le DOUBLE FILET du pont : on RAMÈNE à l’étape fautive, exactement
        // comme les gardes locales — un refus sans l’écran concerné sous les
        // yeux oblige à chercher ce qui manque.
        if (r && r.motif === 'tailles_couleurs_requises') Assist.aller(2);
        if (r && r.motif === 'photo_requise') Assist.aller(0);
        if (r && /^(mannequin_|video_|vue360_)/.test(String(r.motif || ''))) Assist.aller(0);
        if (r && r.motif === 'stock_requis') Assist.aller(7);
        if (r && r.motif === 'nom_pris') {
          Assist.aller(1);
          var pnp = document.getElementById('p-nom'); if (pnp) { pnp.classList.add('manque'); try { pnp.focus(); pnp.select(); } catch (e) {} }
          dire(MOTIFS.nom_pris + ' ' + guillemets([r.nom + (r.sku ? ' (' + r.sku + ')' : '')]), 'err');
          return;
        }
        if (r && (r.motif === 'composition_requise' || r.motif === 'composition_contredite')) {
          Assist.aller(5); majCompo();
          dire(expliquer(r) + (r.mots && r.mots.length ? ' ' + guillemets(r.mots) : ''), 'err');
          return;
        }
        // LE NIP DES PHOTOS : demandé (et redemandé s'il est faux) ; annuler laisse la fiche telle qu'à l'écran.
        if (r && (r.motif === 'photos_nip_requis' || r.motif === 'photos_nip_faux')) {
          dire('');
          szDemanderNip({ titre: '${T("Retirer une photo de l’article")}',
            texte: '${T("Cet enregistrement retire une photo de la fiche. Entrez le NIP des photos pour l’enregistrer.")}',
            oui: '${T("Enregistrer")}',
            erreur: r.motif === 'photos_nip_faux' ? ((r.restant > 0) ? '${T("NIP incorrect — essais restants :")} ' + r.restant
              : '${T("NIP incorrect — retraits de photos bloqués 15 minutes.")}') : '' })
            .then(function(n){ if (n) enregistrer(n); else dire('${T("Non enregistré — la fiche est restée à l’écran.")}', 'att'); });
          return;
        }
        if (r && r.motif === 'emplacement_requis') {
          Assist.aller(7);
          dire('${T("Sélectionnez un emplacement d’entrepôt pour :")} '
            + (r.manquants || []).join(', ') + '.', 'err');
          return;
        }
        /* (2026-11-29, sa capture : « La fiche n'a PAS été enregistrée… un collègue vient de modifier la même fiche » —
           « je suis le seul dans la fiche ») Le pont rend la VRAIE raison dans « detail » (le verdict de l'enregistrement :
           cabine exigée, téléversement raté, création refusée par le serveur…) ; la fenêtre la jetait et devinait un
           collègue. Elle la dit maintenant, traduite quand c'est un motif connu. */
        if (r && r.motif === 'non_enregistre' && r.detail) {
          var dd = String(r.detail), dm = MOTIFS[dd] || MOTIFS[dd.replace(/^.*(cabine_requise|photos_non_studio|photos_manquantes|dos_identique|essayages_manquants).*$/, '$1')];
          if (/cabine_requise|photos_non_studio|photos_manquantes|essayages_manquants|dos_identique/.test(dd)) dm = MOTIFS.cabine_requise;
          if (/stock non enregistré$/.test(dd)) dire('${T("Fiche enregistrée. Le stock ne l’a pas été : réessayez.")}', 'err');
          else dire('${T("La fiche n’a PAS été enregistrée :")} ' + esc(dm || dd), 'err');
          return;
        }
        dire(expliquer(r), 'err');
        return;
      }
      // La vidéo par l'IA ajoutée à la fiche est maintenant enregistrée : sa copie en attente s'oublie (relecture du 2026-11-22).
      try { if (VIDIA && VIDIA.etat === 'prete' && VIDEO && VIDEO === VIDIA.url && ID) P.appeler('produit:videoOublier', [String(ID)]).then(function(){ VIDIA = { etat: 'aucune', prix: VIDIA.prix }; }); } catch (e) {}
      // ⚠ LE BROUILLON SE JETTE SEULEMENT MAINTENANT, et l'autosauvegarde s'arrête
      // AVANT : sans cela, un dernier tic le réécrirait juste après l'avoir jeté,
      // et la prochaine ouverture proposerait de reprendre une fiche déjà créée.
      BR_FINI = true; brArreter();
      if (!ID) P.appeler('produit:brouillonJeter');
      // l article provisoire du Studio prend son vrai identifiant : ses photos étiquetées et sa boîte aux lettres suivent
      if (!ID && r.id) P.appeler('studio:lierProvisoire', PROV, String(r.id), val('p-nom').trim());
      // (8.33.0) Le produit importé : dire combien de photos sont rangées dans la photothèque.
      if (IMPORT && r.import) {
        var im = r.import;
        dire(im.ok && im.photosCopiees === im.photosVoulues
          ? '${T("Enregistré — photos copiées dans la photothèque, liées au produit :")} ' + im.photosCopiees + '.'
          : (im.sansDroitPhotos ? '${T("Enregistré. Photos non ajoutées à la photothèque (droit requis).")}'
            : '${T("Enregistré, mais la copie dans la photothèque est incomplète :")} ' + (im.photosCopiees || 0) + ' / ' + (im.photosVoulues || 0) + '.'), im.ok && im.photosCopiees === im.photosVoulues ? 'bon' : 'att');
        setTimeout(function(){ rendreVerrou(); P.fermer(); }, 2600);
        return;
      }
      dire('${T("Enregistré.")}', 'bon');
      setTimeout(function(){ rendreVerrou(); P.fermer(); }, 700);
    });
  }

  // ⚠ ON NE FERME PAS SANS AVOIR GARDÉ LA SAISIE. Fermer par mégarde après dix
  // minutes de travail est exactement le cas où un brouillon sert à quelque chose.
  // On attend la réponse du pont avant de fermer : la fenêtre disparue, plus
  // personne ne porte l'écriture.
  function fermerProprement(){
    brArreter();
    rendreVerrou();
    if (ID || BR_FINI) { P.fermer(); return; }
    var d = brCapturer();
    if (!brUtile(d)) { P.fermer(); return; }
    dire('${T("Brouillon conservé…")}');
    P.appeler('produit:brouillonEcrire', d).then(function(){ P.fermer(); });
  }

  /* ⚠⚠ AUCUNE GLISSIERE, A AUCUNE ETAPE — ET QUE CA LE RESTE MALGRE LES AJOUTS.
     Le corps ne defile pas (regle du socle) : quand une etape est plus haute que
     la fenetre, elle etait COUPEE en bas (vu sur << Identite, prix et poids >>,
     2026-08-07). La fenetre se met donc A LA TAILLE DE SON CONTENU :
     - a chaque etape et a CHAQUE changement du contenu (MutationObserver — un
       jeton de couleur ajoute, une ligne de stock de plus, tout est vu, y
       compris ce qu on ajoutera plus tard), la hauteur necessaire est mesuree
       et demandee au processus principal ;
     - << garder >> : la fenetre reste ou la personne l a posee (juste ramenee dans
       l ecran si le bas sort), au lieu d etre recentree a chaque etape ;
     - le principal PLAFONNE a la hauteur de l ecran ; si malgre tout ca ne
       tient pas (petit ecran), on REDUIT LE RENDU (zoom) plutot que de couper
       ou de faire apparaitre une glissiere. */
  var calT = null, calDern = 0;
  // ⚠ JAMAIS DE REDIMENSIONNEMENT PENDANT QU UNE LISTE EST OUVERTE (2026-10-04) :
  // la liste native se refermerait sous le doigt. On attend le choix (ou la sortie).
  function listeActive(){
    var a = document.activeElement;
    if (!a || a.tagName !== 'SELECT') return false;
    if (!a._szCaler) {
      a._szCaler = true;
      var apres = function(){ a._szCaler = false; a.removeEventListener('change', apres); a.removeEventListener('blur', apres); calerBientot(); };
      a.addEventListener('change', apres); a.addEventListener('blur', apres);
    }
    return true;
  }
  function caler(){
    if (!P || !P.ajusterHauteur) return;
    if (listeActive()) return;
    var corps = document.getElementById('corps');
    if (!corps || !corps.style) return;
    corps.style.zoom = '';
    var besoin = document.body.scrollHeight - corps.clientHeight + corps.scrollHeight;
    if (!(besoin > 0)) return;
    // On ne redemande pas la meme hauteur en boucle : l observateur voit aussi
    // nos propres retouches de style.
    if (Math.abs(besoin - calDern) < 3) { secours(); return; }
    calDern = besoin;
    P.ajusterHauteur(besoin + 2, true);
  }
  function secours(){
    if (listeActive()) return;
    var corps = document.getElementById('corps');
    if (!corps || !corps.style) return;
    corps.style.zoom = '';
    var deb = corps.scrollHeight, vu = corps.clientHeight;
    if (deb > 0 && vu > 0 && deb > vu + 4) corps.style.zoom = String(Math.max(0.7, vu / deb));
  }
  function calerBientot(){ clearTimeout(calT); calT = setTimeout(caler, 120); }
  window.addEventListener('resize', function(){ clearTimeout(calT); calT = setTimeout(secours, 150); });
  if (typeof MutationObserver !== 'undefined') {
    // childList + subtree SEULEMENT : observer les attributs verrait nos propres
    // changements de style (zoom) et tournerait en rond.
    new MutationObserver(calerBientot).observe(document.getElementById('corps'), { childList: true, subtree: true });
  }
  document.getElementById('pas').addEventListener('click', calerBientot);
  calerBientot();

  bEnr.onclick = enregistrer;
  document.getElementById('btn-annuler').onclick = fermerProprement;
  document.addEventListener('keydown', function(ev){
    if ((ev.ctrlKey || ev.metaKey) && (ev.key === 's' || ev.key === 'S')) {
      ev.preventDefault(); if (!bEnr.disabled) enregistrer();
    }
    if (ev.key === 'Escape') {
      ev.preventDefault();
      // ⚠ ÉCHAP FERME D ABORD CE QUI EST PAR-DESSUS. Sans ce test, fermer une
      // boîte de dialogue fermait LA FENÊTRE : on demandait à quitter un journal
      // et l'on perdait la fiche en cours de saisie.
      // (2026-10-25, audit) Pendant une génération du Studio, Échap ne retire
      // RIEN : le traitement continue derrière, et le voile ôté laissait STM
      // pointer une boîte disparue.
      if (STM && STM.enCours) return;
      var voiles = document.querySelectorAll('.voile');
      if (voiles.length) { voiles[voiles.length - 1].remove(); return; }
      fermerProprement();
    }
  });
  charger();
})();
</script></body></html>`;
}

module.exports = { pageProduit };
