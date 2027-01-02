'use strict';

/*
 * FENÊTRE « IMPORTATION DE PHOTOS » — NATIVE (2026-12-07, sa demande)
 * =============================================================================
 * « Un module complet pour l'importation de photos : qui analyse mes photos, me
 *   demande de choisir — photo 1 et 2 c'est une pièce face/dos, photo 3 c'est un
 *   bijou —, ensuite une création de fiche automatisée… un game changer. »
 * Maquettes validées : artefact 8cc14373 (« oui c'est parfait, construis le module »).
 *
 * LE PARCOURS, EN 7 ÉTAPES — LOT 1 (cette version) : l'étape 1.
 *   1 Analyse et regroupement  — déposer une séance entière (photos ou dossier) ;
 *     chaque photo est LUE et gardée sur le poste (pas encore dans la Photothèque), est
 *     regardée par l'IA (genre, catégorie, rôle face/dos/détail/portée/étiquette,
 *     mannequin, couleurs, étiquette lue), puis les photos sont REGROUPÉES par
 *     pièce. Elle corrige : rôle, pièce d'une photo, fusion, nom, catégorie ; puis
 *     elle CONFIRME le regroupement.
 *   2 à 7 (Studio, contrôle de qualité, fiche, rendu, vérification, résumé) :
 *     les lots suivants. Montrées « à venir », jamais cliquables.
 *
 * LOT 3 (2026-12-07) : l'étape 4, LA FICHE CONSTRUITE — les questions du lot (tailles,
 *   stock, prix, coût, marque, entrepôt) posées une fois, une fiche par pièce rédigée
 *   d'après ses photos, la composition et l'entretien LUS sur l'étiquette (jamais
 *   devinés), et les contrôles « Avant de créer ». Rien n'est encore créé (lot 4).
 *
 * LOT 4 (2026-12-07) : les étapes 5 à 7 — le RENDU dessiné par la boutique (ordinateur,
 *   téléphone, carte), la VÉRIFICATION finale (huit colonnes, double approbation
 *   facultative), la CRÉATION par produit:enregistrer, la page EN LIGNE relue sur .com
 *   et .ca, et le RÉSUMÉ du lot.
 *
 * ⚠ LA FENÊTRE NE DÉCIDE RIEN : tout est dans le moteur (src/moteur/domaines/import-photos.js).
 * ⚠ LE TRI AVANT L'IMPORT (2026-12-07, sa demande) : rien n'entre dans la Photothèque avant la confirmation du
 *   regroupement ; alors seulement les photos CHOISIES y sont importées (deposerListe), les écartées jamais.
 * ⚠ LISTES EN PAGES MESURÉES (data-pages), jamais de glissière.
 * ⚠ AUCUN CARACTÈRE accent grave NI ANTISLASH dans la portion de script.
 */

const { JS_DECORS, JS_FONDS_BIJOU, JS_ACTIVITE, JS_DIRE, JS_MESURES, CSS_JOUR, ICO, TETE, SEP_DEC, LIEU } = require('./socle.js');
const T = require('../langue').tr('import-photos');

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
.tete h1{margin:0;font:700 .95rem/1.2 system-ui;white-space:nowrap}
.tete .ico{display:inline-flex;width:19px;height:19px;color:var(--or)}
.tete .ico svg{width:100%;height:100%}
.tete .sous{font-size:.78rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tete .esp{flex:1}
.etapes{display:flex;gap:.3rem;font-size:.72rem}
.etapes span{padding:.15rem .55rem;border-radius:999px;background:var(--v05);color:var(--tx2);white-space:nowrap}
.etapes span.fait{background:rgba(74,222,128,.14);color:var(--tx-ok)}
.etapes span.cour{background:var(--or);color:#1a1208;font-weight:700}
.corps{flex:1 1 auto;min-height:0;padding:1rem 1.2rem;overflow:hidden;display:flex;flex-direction:column;gap:.8rem}
button,select,input{font:inherit;color:var(--tx);background:var(--v05);border:1px solid var(--v16);border-radius:8px}
button{padding:.32rem .75rem;cursor:pointer;white-space:nowrap}
select,input{padding:.25rem .45rem}
/* (2026-12-07, sa remarque : « les listes déroulantes, tout est trop petit ou le texte est à moitié effacé ») UNE règle pour
   toutes les listes de la fenêtre : jamais sous 13 px, une hauteur qui loge le texte entier (accents et jambages compris),
   l encre pleine, et la liste ouverte dans les couleurs du thème (sans quoi Windows la peint claire, texte pâle). */
select{font-size:.86rem;line-height:1.35;min-height:2rem;padding:.25rem .5rem;color:var(--tx);text-overflow:ellipsis;color-scheme:dark}
html.jour select{color-scheme:light}
select option{background:var(--f-carte,#1f2735);color:var(--tx);font-size:.9rem}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.45;cursor:default}
button:focus,select:focus,input:focus{outline:none;border-color:var(--or)}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.lien{background:transparent;border-color:transparent;color:var(--or);padding:.2rem .3rem;font-size:.8rem;font-weight:600}
button.lien:hover:not(:disabled){background:transparent;text-decoration:underline}
.pied{flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:.6rem;padding:.55rem 1.1rem;border-top:1px solid var(--v08)}
.pied .msg{flex:1 1 9rem;font-size:.8rem;color:var(--tx2);min-width:0}
.pied button{flex:0 0 auto;white-space:nowrap}
/* (2026-12-29, sa capture : le pied écrasé, le texte en colonne, un bouton hors de l écran) LES CORRECTIONS ont leur place en haut */
.corr{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem;flex:1 1 auto;min-width:0}
.corr button{font-size:.78rem;padding:.25rem .65rem;white-space:nowrap}
.qc-c>.corr{flex:0 0 auto}
/* l accueil */
.acc{flex:1;display:flex;gap:1.4rem;min-height:0}
.acc-g{flex:1 1 0;display:flex;flex-direction:column;gap:.8rem;min-width:0;min-height:0}
.acc-g h2{margin:0;font-size:1.5rem;font-weight:600;letter-spacing:-.01em}
.acc-g p{margin:0;color:var(--tx2);max-width:44rem}
.depot{flex:1 1 auto;min-height:11rem;border:2px dashed rgba(201,169,126,.55);border-radius:16px;background:rgba(201,169,126,.05);
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6rem;text-align:center;padding:1rem}
.depot.sur{background:rgba(201,169,126,.14);border-color:var(--or)}
.depot .gros{font-size:1.1rem;font-weight:600}
.depot .petit{font-size:.8rem;color:var(--tx2)}
.depot .ico-d{width:46px;height:46px;color:var(--or)}
.depot .ico-d svg{width:100%;height:100%}
.depot .btns{display:flex;gap:.5rem;margin-top:.3rem}
.acc-d{flex:0 0 22rem;display:flex;flex-direction:column;gap:.45rem;min-height:0}
.titre-c{font-size:.72rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--tx2)}
.etp{display:flex;gap:.6rem;padding:.5rem .7rem;background:var(--f-carte);border-radius:10px;border:1px solid var(--v05)}
.etp .n{flex:0 0 1.6rem;height:1.6rem;border-radius:50%;background:rgba(201,169,126,.16);color:var(--or);font-weight:700;display:flex;align-items:center;justify-content:center;font-size:.8rem}
.etp .t{font-weight:600;font-size:.84rem}
.etp .d{font-size:.76rem;color:var(--tx2);line-height:1.35}
.etp.avenir{opacity:.55}
.etp .bientot{font-size:.68rem;color:var(--tx-att);margin-left:.3rem;font-weight:600}
/* les lots à reprendre : des cartes sous le dépôt, avec leur avancement (2026-12-07, sa demande) */
.lots{flex:0 1 auto;max-height:9.6rem;min-height:0;display:flex;flex-wrap:wrap;align-content:flex-start;gap:.55rem}
.lot{width:15.5rem;display:flex;flex-direction:column;gap:.35rem;padding:.55rem .7rem .6rem;border-radius:12px;background:var(--f-carte);border:1px solid var(--v08)}
.lot:hover{border-color:rgba(201,169,126,.45)}
.lot-h{display:flex;align-items:center;gap:.3rem}
.lot .ln{flex:1;min-width:0;font-weight:600;font-size:.86rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lot .lx{flex:0 0 auto;width:1.6rem;height:1.6rem;padding:0;border-color:transparent;background:transparent;color:var(--tx2);display:flex;align-items:center;justify-content:center}
.lot .lx:hover:not(:disabled){color:var(--tx-err);background:var(--v08)}
.lot .lx svg{width:.85rem;height:.85rem}
.lot .le{font-size:.74rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lot-av{display:flex;gap:3px}
.lot-av i{flex:1;height:4px;border-radius:2px;background:var(--v10)}
.lot-av i.f{background:var(--or)}
.lot-b{display:flex;align-items:center;gap:.5rem}
.lot-b .lt{flex:1;min-width:0;font-size:.74rem;color:var(--or);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lot-b button{font-size:.78rem;padding:.2rem .7rem}
/* le travail en cours */
.prog{display:flex;align-items:center;gap:.8rem}
.barre{flex:1;height:8px;border-radius:4px;background:var(--v08);overflow:hidden}
.barre i{display:block;height:100%;background:var(--or);transition:width .25s}
.prog .pt{font-size:.85rem;white-space:nowrap}
.grille{flex:1 1 auto;min-height:0;display:flex;flex-wrap:wrap;gap:.55rem;align-content:flex-start}
.vg{width:7.4rem;display:flex;flex-direction:column;gap:.2rem;font-size:.72rem}
.vg .im{width:7.4rem;height:9.6rem;border-radius:8px;background:var(--v05);object-fit:cover;display:block}
.vg .et{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--tx2)}
.vg .et.ok{color:var(--tx-ok)}.vg .et.att{color:var(--tx-att)}.vg .et.err{color:var(--tx-err)}
/* le regroupement — des cartes compactes, côte à côte (2026-12-07, sa demande : plus épuré, moins d espace perdu) */
.pieces{flex:1 1 auto;min-height:0;display:flex;flex-wrap:wrap;align-items:flex-start;align-content:flex-start;gap:.7rem}
.piece{flex:0 1 auto;min-width:17rem;max-width:100%;background:var(--f-carte);border:1px solid var(--v08);border-radius:12px;padding:.55rem .65rem .6rem;display:flex;flex-direction:column;gap:.4rem}
.piece.doute{border-color:rgba(251,191,36,.45);box-shadow:inset 3px 0 0 rgba(251,191,36,.7)}
.fant{background:transparent;border-color:transparent}
.fant:hover:not(:disabled){border-color:var(--v16);background:var(--v05)}
.fant:focus{border-color:var(--or);background:var(--v05)}
.fant:disabled{opacity:1;color:var(--tx)}
select.fant{color:var(--tx)}
.p-tete{display:flex;align-items:center;gap:.35rem}
.p-num{flex:0 0 auto;min-width:1.4rem;height:1.4rem;border-radius:50%;background:rgba(201,169,126,.16);color:var(--or);font-size:.72rem;font-weight:700;display:flex;align-items:center;justify-content:center}
.p-tete input{flex:1 1 0;width:0;min-width:0;font-weight:600;font-size:.95rem;padding:.15rem .35rem}
.p-meta{display:flex;flex-wrap:wrap;gap:.3rem;margin:-.2rem 0 0 1.4rem}
.p-meta select{flex:1 1 8rem;min-width:8rem;font-size:.84rem;color:var(--tx);padding:.2rem .45rem}
.conf{flex:0 0 auto;padding:0 .45rem;border-radius:999px;font-size:.7rem;font-weight:700;white-space:nowrap;background:var(--v05)}
.conf.ok{color:var(--tx-ok)}.conf.att{color:var(--tx-att);background:rgba(251,191,36,.12)}
.raison{font-size:.74rem;line-height:1.35;color:var(--tx-att)}
.p-photos{display:flex;flex-wrap:wrap;gap:.45rem}
.ph{width:7.4rem;display:flex;flex-direction:column;gap:.2rem;font-size:.72rem}
.ph-im{position:relative;width:7.4rem;height:9.4rem}
/* (2026-12-20) La photo en grand : un clic sur une vignette. */
img[data-zph]{cursor:zoom-in}
#ip-zoom.voile{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:1rem;background:rgba(6,9,15,.82)}
#ip-zoom .iz-boite{position:relative;display:flex;flex-direction:column;align-items:center;gap:.6rem;max-width:96vw;max-height:96vh}
#ip-zoom img{max-width:min(92vw,1280px);max-height:84vh;object-fit:contain;border-radius:10px;background:#fff;display:block}
#ip-zoom .iz-deux{display:flex;gap:1rem;align-items:center;justify-content:center}
#ip-zoom .iz-un{position:relative;display:flex}
#ip-zoom .iz-deux img{max-width:43vw}
#ip-zoom .iz-lb{position:absolute;top:.6rem;left:.6rem;padding:.1rem .6rem;border-radius:6px;background:rgba(10,14,22,.8);color:#e8e6e1;font-size:.8rem;font-weight:600}
#ip-zoom .iz-vide{color:#cfd6e0;padding:3rem}
#ip-zoom .iz-nav{position:fixed;top:50%;transform:translateY(-50%);width:2.8rem;height:2.8rem;border-radius:50%;font-size:1.6rem;line-height:1;padding:0;display:flex;align-items:center;justify-content:center}
#ip-zoom .iz-nav.g{left:1rem}
#ip-zoom .iz-nav.d{right:1rem}
#ip-zoom .iz-pied{display:flex;gap:1rem;align-items:center;color:#cfd6e0;font-size:.82rem}
.ph .im{width:7.4rem;height:9.4rem;border-radius:8px;background:var(--v05);object-fit:cover;display:block}
.ph.ecarte .im{opacity:.3}
.ph-n{position:absolute;top:.3rem;left:.3rem;padding:0 .35rem;border-radius:6px;background:rgba(10,14,22,.72);color:#e8e6e1;font-size:.66rem;font-weight:700}
.ph-dep{position:absolute;top:.25rem;right:.25rem;width:1.7rem;height:1.7rem;border-radius:50%;background:rgba(10,14,22,.78);color:#e8e6e1;display:flex;align-items:center;justify-content:center;cursor:pointer}
.ph-dep svg{width:.95rem;height:.95rem;pointer-events:none}
.ph-dep select{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;padding:0}
.ph-dep:hover,.ph-dep:focus-within{background:var(--or);color:#1a1208}
.ph-bd{position:absolute;left:.3rem;right:.3rem;bottom:.3rem;display:flex;flex-wrap:wrap;gap:.2rem}
.ph-bd span{padding:0 .35rem;border-radius:5px;background:rgba(10,14,22,.78);color:#e8e6e1;font-size:.64rem;white-space:nowrap}
.ph-bd span.att{color:#fcd34d}
.ph select[data-role],.ph select[data-piece]{width:100%;font-size:.82rem;min-height:1.9rem;padding:.2rem .35rem;text-align:center}
.p-pied{display:flex;align-items:center;gap:.35rem;margin-top:.05rem}
.p-pied select{flex:1 1 9rem;min-width:9rem;font-size:.84rem;color:var(--tx);padding:.2rem .45rem}
.p-pied{flex-wrap:wrap}
/* LES ENSEMBLES (2026-12-07) : la bande de l ensemble sous le nom, et la pièce montrée par chaque photo */
.p-ens{display:flex;flex-wrap:wrap;align-items:center;gap:.3rem .45rem;margin-left:1.4rem;padding:.35rem .5rem;border-radius:9px;
  width:0;min-width:calc(100% - 1.4rem);box-sizing:border-box;
  background:rgba(201,169,126,.08);border:1px solid rgba(201,169,126,.28)}
.p-ens .ens-t{flex:1 0 100%;font-size:.8rem;font-weight:700;color:var(--or);white-space:nowrap}
.p-ens .ens-p{display:inline-flex;align-items:center;gap:.2rem}
.p-ens .ens-p input{width:11rem;font-size:.86rem;padding:.2rem .4rem;min-height:2rem}
.p-ens .ens-p select{min-width:7rem}
.p-ens .ens-p button.lien{padding:.1rem .3rem;font-size:.9rem;color:var(--tx2)}
.st-ens{margin-left:0;min-width:100%}
.st-ens .ens-t{flex:0 0 auto}
.st-ens .ens-l{font-size:.84rem;color:var(--tx)}
.st-ens .ens-m{flex:1 0 100%;font-size:.8rem;color:var(--tx-att)}
.st-ph .st-rep{position:absolute;right:.35rem;bottom:.35rem;width:2rem;height:2rem;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(15,20,28,.86);color:var(--or);border:1px solid rgba(201,169,126,.55);cursor:pointer}
.st-ph .ph-bd{right:2.7rem}
/* (2026-12-20) l'avancement SUR la photo en cours de génération */
.st-ph .st-pct{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.35rem;background:rgba(10,14,20,.55);border-radius:8px;color:var(--tx-sur-accent);font-weight:700;font-size:1.6rem;text-shadow:0 1px 3px rgba(0,0,0,.6)}
.st-ph .st-pct small{font-size:.72rem;font-weight:600;opacity:.9}
.st-ph .st-pct i{display:block;width:70%;height:5px;border-radius:3px;background:#6d7178;overflow:hidden}
.st-ph .st-pct i b{display:block;height:100%;background:var(--or);transition:width .8s}
.st-ph .st-rep:hover{background:rgba(201,169,126,.95);color:#1a1208}
.st-ph .st-rep svg{width:1.05rem;height:1.05rem}
.st-pc{font-size:.78rem;font-weight:600;color:var(--or);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p-sug{width:0;min-width:calc(100% - 1.4rem);margin-left:1.4rem;font-size:.8rem;color:var(--tx-att);display:flex;align-items:center;gap:.4rem;flex-wrap:wrap}
.p-pied button{font-size:.82rem;padding:.15rem .6rem;border-color:rgba(251,191,36,.5);color:var(--tx-att)}
/* (2026-12-08) LE REGROUPEMENT EN RANGÉES, À GLISSER-DÉPOSER (sa maquette, piste C) — limité à .rg : le Studio garde ses cartes */
.pieces.rg{flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:.6rem}
/* (2026-12-28, sa demande : « retire la scroll bar ») AUCUNE GLISSIÈRE : les photos prennent d abord la place libre à gauche
   (--n photos à pleine taille), puis se resserrent, et passent sur une deuxième ligne seulement s il y en a vraiment beaucoup. */
.rg .piece{min-width:0;flex:0 0 auto;min-height:8.8rem;box-sizing:border-box;display:grid;grid-template-columns:minmax(16rem,30rem) minmax(min(calc(var(--n,1) * 6.15rem),calc(100% - 26rem)),1fr) auto;align-items:center;gap:0 1.2rem;padding:.7rem 1rem;box-shadow:none}
.rg .piece.doute{border-color:rgba(251,191,36,.45);box-shadow:none}
.rg .piece.cible{border-color:var(--or);background:rgba(201,169,126,.08)}
.rg-g{display:flex;flex-direction:column;gap:.15rem;min-width:0}
.rg .p-tete input{font-size:1rem}
.rg .p-meta{margin:0 0 0 1.75rem;gap:.1rem .3rem}
.rg .p-meta select{flex:0 1 auto;min-width:0;width:auto;font-size:.84rem;color:var(--tx2)}
.rg-etat{margin-left:1.75rem;display:flex;align-items:baseline;gap:.45rem;font-size:.8rem;min-width:0}
.rg-etat b{font-weight:700;white-space:nowrap}.rg-etat b.ok{color:var(--tx-ok)}.rg-etat b.att{color:var(--tx-att)}
.rg-etat span{color:var(--tx-att);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.rg-lien{margin-left:1.75rem;font-size:.78rem;color:var(--tx-att)}
.rg-lien button.lien{font-size:.78rem;padding:0}
.rg .p-photos{gap:.55rem;align-items:flex-start;flex-wrap:wrap;min-width:0}
.rg .ph{cursor:grab}
.rg .ph:active{cursor:grabbing}
.rg .ph.tire{opacity:.35}
.rg .ph-im{width:100%;height:7.2rem}
.rg .ph .im{width:100%;height:7.2rem;border-radius:8px;border:1px solid var(--v10);box-sizing:border-box;-webkit-user-drag:element}
.rg .ph.alerte .im{border-color:rgba(251,191,36,.6)}
.rg .ph-n{top:.25rem;left:.25rem}
.rg .ph-al{position:absolute;top:.25rem;right:.25rem;width:1.05rem;height:1.05rem;border-radius:50%;background:rgba(251,191,36,.92);color:#1a1208;font-size:.68rem;font-weight:800;display:flex;align-items:center;justify-content:center}
.rg .ph-dep{opacity:.88;width:1.5rem;height:1.5rem;top:auto;bottom:1.75rem;right:.25rem}
.rg .ph-dep:hover,.rg .ph-dep:focus-within{opacity:1}
.rg .ph select.ph-role{position:absolute;left:.3rem;right:.3rem;bottom:.3rem;width:auto;min-height:0;height:1.35rem;padding:0 .3rem;border:0;border-radius:6px;
  background:rgba(10,14,22,.8);color:#e8e6e1;font-size:.7rem;text-align:center;text-align-last:center;cursor:pointer;appearance:none;-webkit-appearance:none}
.rg .ph select.ph-role:hover:not(:disabled),.rg .ph select.ph-role:focus{background:rgba(201,169,126,.95);color:#1a1208}
.rg .ph select.ph-role:disabled{opacity:1;cursor:default}
.rg .ph{flex:1 1 4.2rem;width:auto;min-width:0;max-width:5.6rem}
.rg .ph select.ph-role.haut{bottom:1.75rem}
/* (2026-12-28, sa capture) deux menus au bas de la photo d un ensemble : le rond de déplacement se pose AU-DESSUS d eux */
.rg .ph .ph-dep.haut{bottom:3.3rem;z-index:2}
.rg .ph select.ph-pc{color:#f3d9ae}
.rg-d{display:flex;align-items:center}
.rg .rg-ok{font-size:.82rem;padding:.25rem .9rem;border-color:rgba(251,191,36,.55);color:var(--tx-att);white-space:nowrap}
.rg-ens{position:relative;display:inline-block;max-width:100%}
.rg-ens summary{cursor:pointer;color:var(--or);font-weight:600;white-space:normal;line-height:1.3;list-style:none;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.rg-ens summary::-webkit-details-marker{display:none}
.rg-ens summary::after{content:' ▾';font-size:.7rem}
.rg-ens[open] summary::after{content:' ▴'}
.rg .rg-ens .p-ens{position:absolute;z-index:6;top:calc(100% + .3rem);left:0;width:30rem;max-width:70vw;margin:0;min-width:0;background:var(--f-carte);box-shadow:0 10px 30px rgba(0,0,0,.45)}
.rg .rg-ens .p-ens .ens-p input{width:10rem}
.rg-zones{display:flex;gap:.6rem;flex:0 0 auto}
.rg-zone{flex:1 1 auto;display:flex;align-items:center;justify-content:center;min-height:3.4rem;border:1.5px dashed var(--v16);border-radius:12px;font-size:.86rem;color:var(--tx2)}
.rg-zone.ec{flex:0 0 16rem;color:var(--tx-err);border-color:rgba(248,113,113,.35)}
.rg-zone.cible{border-color:var(--or);color:var(--or);background:rgba(201,169,126,.08)}
.rg-zone.ec.cible{border-color:var(--tx-err);color:var(--tx-err);background:rgba(248,113,113,.08)}
/* les flèches de pages des pièces : nommées, et visibles (sa remarque : « pas évident ») */
.sz-pages[data-pour^="ip-pieces"]{gap:.4rem}
.sz-pages[data-pour^="ip-pieces"] button.pgf{font-size:.82rem;padding:.3rem .8rem;border-color:rgba(201,169,126,.55);color:var(--or);font-weight:600}
.sz-pages[data-pour^="ip-pieces"] button.pgf:disabled{border-color:var(--v10);color:var(--tx2)}
.sz-pages[data-pour^="ip-pieces"] button.pgf[data-szpg="-1"]::after{content:" ${T("Pièces précédentes")}"}
.sz-pages[data-pour^="ip-pieces"] button.pgf[data-szpg="1"]::before{content:"${T("Pièces suivantes")} "}
/* le Studio (lot 2) */
/* (2026-12-07, sa demande « plus épurée aussi ») : la même langue que le regroupement — une barre d options
   discrète, des cartes compactes, l état et la proposition POSÉS SUR la photo, la raison au survol. */
/* (2026-12-22, son signalement : « en plein écran je devrais avoir encore plus de place ») le socle grossit tout de 12,5 %
   en plein écran ; ici, la place gagnée sert à montrer PLUS de pièces, à taille normale. */
html.sz-zoom-fen:root{font-size:100%}
.st-opts{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem .9rem;font-size:.8rem;color:var(--tx2)}
.st-opts label{display:flex;align-items:center;gap:.35rem}
.st-opts select{font-size:.86rem;padding:.2rem .45rem}
/* (2026-12-07) assez larges pour que « Isoler du mannequin » se lise en entier dans sa liste */
/* (2026-12-21, sa demande : « réduire les vignettes un peu pour avoir 2 sections de hauteur dans chaque page ») */
.st-ph{width:8.8rem;display:flex;flex-direction:column;gap:.15rem;font-size:.74rem}
.st-ph .ph-im{position:relative;width:8.8rem;height:var(--st-h,10.4rem)}
.st-ph .im{width:8.8rem;height:var(--st-h,10.4rem);border-radius:8px;background:var(--v05);object-fit:cover;object-position:50% 0;display:block}
.st-ph.sans .im{opacity:.5}
/* (2026-12-20) L'étape « Mannequin virtuel » : une carte par photo, ses détails. */
.st-ph .mq-r{color:var(--tx2);font-size:.72rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mq-l{display:flex;flex-direction:column;gap:.7rem}
.mq-c{display:flex;gap:.9rem;background:var(--f-carte);border:1px solid var(--v08);border-radius:12px;padding:.7rem}
.mq-c .im{width:8.4rem;height:10.6rem;border-radius:8px;object-fit:cover;background:var(--v05);display:block;flex:none;cursor:zoom-in}
.mq-d{flex:1;min-width:0;display:flex;flex-direction:column;gap:.5rem}
.mq-t{display:flex;align-items:center;gap:.6rem;font-weight:600}
.mq-t span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mq-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(11rem,1fr));gap:.45rem .7rem}
.mq-g label{display:flex;flex-direction:column;gap:.15rem;font-size:.74rem;color:var(--tx2)}
.mq-g select,.mq-g input,.mq-x textarea{font-size:.84rem;padding:.25rem .45rem}
.mq-g .mq-lib{display:flex;flex-direction:row;align-items:center;gap:.35rem;margin-top:.2rem;font-size:.76rem;cursor:pointer}
.mq-g .mq-lib input{width:auto;padding:0;margin:0;flex:none}
.mq-x{display:flex;flex-direction:column;gap:.15rem;font-size:.74rem;color:var(--tx2)}
.mq-x textarea{min-height:2.6rem;resize:vertical;font-family:inherit}
.st-ph select{width:100%;font-size:.74rem;min-height:1.6rem;padding:.1rem 0;text-align:center;letter-spacing:-.02em}
/* (2026-12-22) des cartes un peu plus serrées : trois pièces de front en plein écran */
[data-pages="ip-studio"] .piece,[data-pages="ip-fin"] .piece{padding-left:.5rem;padding-right:.5rem}
[data-pages="ip-studio"] .p-photos,[data-pages="ip-fin"] .p-photos{gap:.35rem}
.fin-t{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1.6rem}
.fin-m{flex:1 1 18rem}
.fin-c{display:flex;align-items:baseline;gap:.35rem;color:var(--tx2);font-size:.8rem;white-space:nowrap}
.fin-c b{font-size:1.15rem;color:var(--tx)}
.fin-n{flex:1;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fin-r{text-align:center;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.st-ph .pr{position:absolute;top:.3rem;right:.3rem;padding:0 .4rem;border-radius:6px;background:rgba(201,169,126,.92);color:#1a1208;font-size:.62rem;font-weight:700}
.st-ph .ph-bd span.ok{color:#86efac}.st-ph .ph-bd span.non{color:#fca5a5}
.piece .p-cpt{flex:0 0 auto;font-size:.72rem;color:var(--tx2);white-space:nowrap}
.etat-st{font-weight:700;font-size:.72rem}
.etat-st.ok{color:var(--tx-ok)}.etat-st.att{color:var(--tx-att)}.etat-st.non{color:var(--tx-err)}
.qc{flex:1;display:flex;min-height:0;gap:0;margin:-1rem -1.2rem}
/* (2026-12-07, « épure aussi le contrôle de qualité ») : une liste mince, l avant/après en grand avec sa navigation
   nommée, et à droite seulement ce qui demande une décision — les contrôles réussis se replient. */
.qc-g{flex:0 0 13.5rem;display:flex;flex-direction:column;border-right:1px solid var(--v08);min-width:0;min-height:0}
.qc-g>.sz-pages{margin:0;padding:.45rem .6rem}
.qc-l{flex:1 1 0;padding:.7rem .6rem;display:flex;flex-direction:column;gap:.25rem;min-width:0;min-height:0}
.qc-it{display:flex;gap:.5rem;align-items:center;padding:.3rem .4rem;border-radius:9px;border:1px solid transparent;background:transparent;width:100%;text-align:left}
.qc-it:hover:not(:disabled){background:var(--v05)}
.qc-it.sel{border-color:rgba(201,169,126,.6);background:rgba(201,169,126,.1)}
.qc-it img,.qc-it .im0{width:1.9rem;height:2.4rem;border-radius:5px;object-fit:cover;background:var(--v05);flex:0 0 auto}
.qc-it .n{flex:1;min-width:0;font-size:.78rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qc-it .pt{flex:0 0 auto;width:.5rem;height:.5rem;border-radius:50%}
.pt.ok{background:var(--tx-ok)}.pt.att{background:var(--tx-att)}.pt.non{background:var(--tx-err)}
.qc-c{flex:1;padding:.8rem 1rem;display:flex;flex-direction:column;gap:.55rem;min-width:0;min-height:0}
.qc-t{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}
.qc-t h2{margin:0;font-size:1.05rem;flex:1 1 12rem;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qc-t .tr{font-size:.78rem;color:var(--tx2)}
.qc-nav{display:flex;align-items:center;gap:.4rem;font-size:.78rem;color:var(--tx2)}
.qc-nav button{font-size:.78rem;padding:.2rem .65rem;border-color:rgba(201,169,126,.5);color:var(--or)}
.qc-av{flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.7rem;min-height:0}
.qc-av .cadre{position:relative;min-height:0;border-radius:12px;background:#8a8f98;display:flex;align-items:center;justify-content:center;overflow:hidden}
.qc-av .cadre.blanc{background:#fff}
.qc-av .lb{position:absolute;top:.5rem;left:.5rem;padding:.05rem .5rem;border-radius:6px;background:rgba(10,14,22,.75);color:#e8e6e1;font-size:.72rem;font-weight:600}
.qc-ens{flex:1;display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:.7rem;min-height:0}
.qc-ens .cadre{position:relative;min-height:0;border-radius:12px;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden}
.qc-ens>.cadre:has(img){background:transparent}
.qc-ens>.cadre img{border-radius:12px}
.qc-ens .pcs{display:flex;flex-direction:column;gap:.7rem;min-height:0}
.qc-ens .pcs .cadre{flex:1}
.qc-ens .lb{position:absolute;top:.5rem;left:.5rem;padding:.05rem .5rem;border-radius:6px;background:rgba(10,14,22,.75);color:#e8e6e1;font-size:.72rem;font-weight:600}
.qc-ens img{max-width:100%;max-height:100%;object-fit:contain;display:block}
.qc-ens .ref,html.jour .qc-ens .ref{position:absolute;right:.5rem;bottom:.5rem;font-size:.76rem;background:#1d2433;border-color:#1d2433;color:#fff}
.qc-av img{max-width:100%;max-height:100%;object-fit:contain;display:block}
.qc-r{flex:0 0 18rem;padding:.8rem;display:flex;flex-direction:column;gap:.55rem;border-left:1px solid var(--v08);background:rgba(0,0,0,.12);min-height:0}
.verdict{display:flex;align-items:center;gap:.5rem;padding:.55rem .7rem;border-radius:10px;background:var(--v05);font-weight:700;font-size:.9rem}
.verdict.ok{color:var(--tx-ok);background:rgba(74,222,128,.1)}.verdict.att{color:var(--tx-att);background:rgba(251,191,36,.1)}.verdict.non{color:var(--tx-err);background:rgba(248,113,113,.1)}
.verdict .cpt{margin-left:auto;font-weight:500;font-size:.76rem;color:var(--tx2)}
.ctl{display:flex;gap:.55rem;font-size:.8rem;line-height:1.35}
.ctl .sg{flex:0 0 1rem;font-weight:800}
.ctl .sg.ok{color:var(--tx-ok)}.ctl .sg.att{color:var(--tx-att)}.ctl .sg.non{color:var(--tx-err)}
.ctl .lbc{font-weight:600}.ctl .ms{color:var(--tx2)}
.qc-ok{font-size:.78rem;color:var(--tx2)}
.qc-ok summary{cursor:pointer;color:var(--tx-ok);padding:.15rem 0}
.qc-ok .ctl{margin-top:.35rem}
.qc-act{display:flex;flex-direction:column;gap:.4rem;margin-top:auto}
.qc-act .ligne{display:flex;gap:.4rem}
.qc-act .ligne button{flex:1}
.qc-act .prim{padding:.5rem .8rem}
/* la fiche construite (lot 3) */
.fi{flex:1;display:flex;min-height:0;margin:-1rem -1.2rem}
.fi-g{flex:0 0 15rem;padding:.8rem;display:flex;flex-direction:column;gap:.45rem;border-right:1px solid var(--v08);min-height:0}
.fi-g .pr{aspect-ratio:3/4;max-height:20rem;border-radius:12px;background:#f4f2ec;overflow:hidden;display:flex;align-items:center;justify-content:center;color:#625d51;font-size:.8rem}
.fi-g .pr img{width:100%;height:100%;object-fit:contain;display:block}
.fi-mini{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.35rem}
.fi-mini button{padding:0;border-radius:6px;overflow:hidden;aspect-ratio:3/4;background:#f4f2ec;border:1px solid var(--v10)}
.fi-mini button.sel{border:2px solid var(--or)}
.fi-mini button.ex{opacity:.3}
.fi-mini img{width:100%;height:100%;object-fit:cover;display:block}
.fi-aide{font-size:.68rem;color:var(--tx3,var(--tx2));line-height:1.3}
.note{padding:.55rem .65rem;border-radius:10px;background:var(--f-carte);font-size:.8rem}
.note .bar{height:7px;border-radius:4px;background:var(--v08);margin-top:.3rem;overflow:hidden}
.note .bar i{display:block;height:100%;border-radius:4px}
.fi-c{flex:1;padding:.7rem 1rem;display:flex;flex-direction:column;gap:.5rem;min-width:0;min-height:0;overflow:hidden}
/* (2026-12-07, « rends-la plus épurée aussi ») : navigation nommée entre les pièces au lieu d une rangée d onglets,
   le nom en titre, des champs plus calmes (fond transparent, bordure qui s éclaire au survol). */
/* un sélecteur segmenté (la vue du rendu) */
.seg{display:inline-flex;border:1px solid var(--v16);border-radius:9px;overflow:hidden}
.fi-top .seg button{border:0;border-radius:0;background:transparent;color:var(--tx2);font-size:.78rem;padding:.25rem .7rem}
.fi-top .seg button+button{border-left:1px solid var(--v16)}
.fi-top .seg button.sel{background:rgba(201,169,126,.18);color:var(--or);font-weight:600}
.fi-top{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}
.fi-top select{flex:0 1 20rem;min-width:12rem;font-size:.88rem}
.fi-top .esp{flex:1}
/* (2026-12-07) L'ENSEMBLE À L'ÉTAPE FICHE : une rangée par pièce — sa photo de face, son nom, son type, ses photos */
.fi-ens{display:flex;flex-direction:column;gap:.35rem;padding:.5rem .6rem;border-radius:10px;background:rgba(201,169,126,.07);border:1px solid rgba(201,169,126,.28)}
.fi-ens .t{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;font-size:.8rem;color:var(--tx2)}
.fi-ens .t b{color:var(--or);font-size:.86rem}
.fi-ens .t .esp{flex:1}
.fi-ens .pc{display:grid;grid-template-columns:2.6rem minmax(8rem,1.3fr) minmax(6.5rem,.8fr) minmax(9rem,1fr) minmax(9rem,1fr);align-items:center;gap:.4rem}
.fi-ens .pc .mi{width:2.6rem;height:3.4rem;border-radius:6px;overflow:hidden;background:var(--v05);display:flex;align-items:center;justify-content:center;font-size:1rem;color:var(--tx-att)}
.fi-ens .pc .mi img{width:100%;height:100%;object-fit:cover;display:block}
.fi-ens .pc input{min-width:0;font-size:.88rem;padding:.25rem .45rem;min-height:2rem}
.fi-ens .pc select{min-width:0;width:100%}
.fi-ens .pc label{display:flex;flex-direction:column;gap:.1rem;font-size:.7rem;color:var(--tx2);min-width:0}
.fi-ens-non{display:flex;align-items:center;gap:.5rem;font-size:.82rem;color:var(--tx2)}
.fi-nom{display:flex;align-items:center;gap:.5rem}
.fi-nom input{flex:1;min-width:0;font-size:1.2rem;font-weight:600;padding:.25rem .4rem}
.fgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.55rem .7rem}
.fc{display:flex;flex-direction:column;gap:.15rem;font-size:.7rem;color:var(--tx2);min-width:0}
.fc-pt{display:inline-block;width:.8rem;height:.8rem;border-radius:50%;border:1px solid var(--v16);box-sizing:border-box;margin-right:.35rem;vertical-align:-.1rem}
.fc input,.fc select,.fc textarea{font-size:.84rem;width:100%;min-width:0;background:transparent;border-color:var(--v10)}
.fc input:hover:not(:disabled),.fc select:hover:not(:disabled),.fc textarea:hover:not(:disabled){border-color:var(--v16)}
/* un libellé sur deux lignes : les cases d une même rangée restent alignées */
.fgrid>.fc{justify-content:flex-end}
.fc.large{grid-column:span 2}
.fc.tout{grid-column:1/-1}
.fs{opacity:.85}.fs.att{color:var(--tx-att);opacity:1}
textarea{font:inherit;color:var(--tx);background:var(--v05);border:1px solid var(--v16);border-radius:8px;padding:.35rem .5rem;resize:none}
textarea:focus{outline:none;border-color:var(--or)}
.chips{display:flex;flex-wrap:wrap;gap:.25rem}
.chip{padding:.08rem .5rem;border-radius:999px;font-size:.74rem}
.chip.on{background:rgba(201,169,126,.18);border-color:var(--or);color:var(--or);font-weight:600}
.stk{display:flex;flex-wrap:wrap;gap:.3rem}
.stk label{display:flex;align-items:center;gap:.2rem;font-size:.74rem}
.stk input{width:3.4rem}
.compo{display:flex;gap:.4rem;align-items:center}
.compo input{flex:1}
.fi-d{flex:0 0 18rem;padding:.8rem;display:flex;flex-direction:column;gap:.45rem;border-left:1px solid var(--v08);background:rgba(0,0,0,.12);min-height:0}
.qs{display:grid;grid-template-columns:repeat(auto-fit,minmax(9.5rem,1fr));gap:.55rem .9rem}
.qs .q.large{grid-column:1/-1}
.qs .q{display:flex;flex-direction:column;gap:.3rem;font-size:.84rem}
.qs .q .t{font-weight:600}
.qs .q .d{font-size:.76rem;color:var(--tx2)}
.qs .q input[type=text],.qs .q select{width:100%;min-width:0}
/* (2026-12-27, sa demande : « on perd de l espace » et « pouvoir réduire ou agrandir les tuiles ») le bloc commun tient en
   deux rangées et se replie ; la liste prend TOUTE la hauteur ; les cartes sont en em : --qz les réduit ou les agrandit d un bloc. */
.qc-com{padding:.5rem .75rem .6rem;border:1px solid var(--v08);border-radius:12px;background:var(--f-carte);display:flex;flex-direction:column;gap:.45rem}
.qc-com .qs{gap:.4rem .8rem}
.qc-com .q{gap:.15rem;font-size:.76rem}
.qc-com .q input[type=text],.qc-com .q select{font-size:.86rem;padding-top:.25rem;padding-bottom:.25rem;min-height:0}
.qc-com .q.large{flex-direction:row;flex-wrap:wrap;align-items:center;gap:.25rem .7rem}
.qc-com.plie{padding-bottom:.5rem}.qc-com.plie .qs,.qc-com:not(.plie) .qc-re{display:none}
.qc-com .lien{margin-left:auto}
.qc-re{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--tx)}
.qp-h{display:flex;flex-wrap:wrap;align-items:center;gap:.2rem .7rem;font-size:.8rem;color:var(--tx2)}
.qp-h b{font-size:.95rem;color:var(--tx)}
#qp-r{margin-left:auto;font-weight:600}
.qp-z{display:flex;align-items:center;gap:.3rem}
.qp-z button{min-width:1.9rem;padding:.1rem .45rem;font-size:1rem;line-height:1.2}
.qp-l{flex:1 1 0;min-height:0;font-size:calc(var(--qz,.9)*1rem);display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,25em),1fr));gap:.6em;align-content:start}
.qp{display:flex;gap:.65em;min-width:0;padding:.55em;border:1px solid var(--v08);border-radius:12px;background:var(--f-carte)}
.qp-p{flex:0 0 5.6em;display:flex;flex-wrap:wrap;gap:.3em;align-content:flex-start}
.qp-p img{width:2.65em;height:3.5em;border-radius:6px;object-fit:cover;background:var(--v05);cursor:zoom-in}
.qp-p img:first-child{width:5.6em;height:7.4em}
.qp-d{flex:1;min-width:0;display:flex;flex-direction:column;gap:.4em}
.qp-t{display:flex;align-items:center;gap:.4em}
.qp-t .fin-n{font-size:.88em}
/* Les fiches prêtes : le prix, les avertissements nommés, les deux gestes de la carte. */
.fp-p{flex:0 0 auto;font-size:.88em}
.fp-a{display:flex;flex-wrap:wrap;gap:.3em}
.fp-a span{font-size:.72em;padding:.1em .55em;border:1px solid var(--v12);border-radius:999px;color:var(--tx-att)}
.fp-a span.ok{color:var(--tx-ok);border-color:transparent;padding-left:0}
.fp-b{display:flex;gap:.4em;margin-top:auto}
.fp-b button{font-size:.76em;padding:.25em .7em;min-height:0}
.qp-h .chips{display:flex;flex-wrap:wrap;gap:.3rem}
.qp-e{flex:0 0 auto;font-size:.74em;color:var(--tx-att)}.qp-e.ok{color:var(--tx-ok)}
.qp-u{font-size:.78em;color:var(--tx2)}
.qp .chips{gap:.25em}
.qp .chip{font-size:.74em;padding:.08em .5em;min-height:0}
.qp-c{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45em;align-items:end;margin-top:auto}
.qp-c label{display:flex;flex-direction:column;gap:.1em;min-width:0}
.qp-c label span{font-size:.72em;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.qp-c input{width:100%;min-width:0;min-height:0;font-size:.86em;padding:.2em .45em}
.qp-s{display:flex;flex-wrap:wrap;align-items:center;gap:.25em .5em;min-height:1.7em}
.qp-s>span{font-size:.72em;color:var(--tx2)}
.qp-s label{display:flex;align-items:center;gap:.25em;font-weight:600;color:var(--tx)}
.qp-s label span{font-size:.74em}
.qp-s input{width:2.9em;min-height:0;font-size:.82em;padding:.12em .2em;text-align:center}
.chip.com{border-style:dashed;border-color:var(--or);color:var(--tx)}
.recap{display:flex;flex-direction:column;gap:.35rem}
.recap .lot{font-size:.84rem}
/* le rendu, la vérification, le résumé (lot 4) */
.rd{flex:1;display:flex;min-height:0;margin:-1rem -1.2rem}
.rd-g{flex:1;display:flex;flex-direction:column;gap:.5rem;padding:.7rem 1rem;min-width:0;min-height:0}
.rd-scene{flex:1;min-height:0;position:relative;overflow:hidden;display:flex;align-items:stretch;justify-content:center;background:#0a101a;border-radius:12px;padding:.8rem}
.rd-scene iframe{border:none;background:#fff;border-radius:8px;height:100%;width:100%;flex:none}
.rd-scene.ordi iframe,.rd-scene.carte iframe{position:absolute;left:.8rem;top:.8rem;width:1280px;transform-origin:0 0}
.rd-scene.tel iframe{width:406px;box-sizing:border-box;border:8px solid #2a3240;border-radius:28px}
/* (2026-12-28) DE JOUR : ces textes sont sur LEUR fond teinté, pas sur la page. L or, le vert et le rouge s y assombrissent. */
html.jour .etp .n{color:var(--tx-or2)}
html.jour .p-num{color:var(--tx-or2)}
html.jour .rg-zone.cible{color:var(--tx-or2)}
html.jour .fi-top .seg button.sel{color:var(--tx-or2)}
html.jour .chip.on{color:var(--tx-or2)}
html.jour .lot .lx:hover:not(:disabled){color:#923e3e}
html.jour .rg-zone.ec.cible{color:#923e3e}
html.jour .verdict.non{color:#923e3e}
html.jour .etapes span.fait{color:var(--tx-ok2)}
html.jour .verdict.ok{color:var(--tx-ok2)}
/* la scène de l aperçu devient claire avec la fenêtre ; le contour du téléphone reste celui d un appareil */
html.jour .rd-scene{background:#dcdfe4}
.rd-d{flex:0 0 21rem;padding:.8rem;display:flex;flex-direction:column;gap:.45rem;border-left:1px solid var(--v08);background:rgba(0,0,0,.12);min-height:0}
.vf{display:flex;flex-direction:column;gap:.15rem;flex:0 1 auto;min-height:0}
.vf-l{display:grid;grid-template-columns:minmax(10rem,1.6fr) repeat(8,minmax(3.2rem,.7fr)) minmax(7rem,1fr);gap:.3rem;align-items:center;font-size:.8rem;padding:.35rem .4rem;border-bottom:1px solid var(--v05)}
.vf-l.t{color:var(--tx2);font-weight:600;font-size:.74rem}
.vf-l .c{text-align:center;font-weight:800}
.vf-l .c.ok{color:var(--tx-ok)}.vf-l .c.att{color:var(--tx-att)}.vf-l .c.non{color:var(--tx-err)}.vf-l .c.na{color:var(--tx2);font-weight:400}
.vf-l .n{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vf-ens{display:inline-block;font-size:.68rem;font-weight:700;color:var(--or,#c9a26a);border:1px solid currentColor;border-radius:.6rem;padding:0 .4rem;margin-right:.35rem;vertical-align:1px}
.verd{display:inline-block;padding:.08rem .55rem;border-radius:999px;font-weight:700;font-size:.74rem;border:1px solid var(--v10);white-space:nowrap}
.verd.ok{color:var(--tx-ok)}.verd.att{color:var(--tx-att)}.verd.non{color:var(--tx-err)}
.vf-p{flex:1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.8rem;min-height:0}
.vf-p>div{background:var(--f-carte);border-radius:12px;padding:.7rem .85rem;display:flex;flex-direction:column;gap:.4rem;font-size:.8rem;min-height:0}
.vf-p .h{font-weight:700;font-size:.86rem}
.vf-p .ln{line-height:1.4}
.tuiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.7rem}
.tuile{background:var(--f-carte);border-radius:12px;padding:.6rem .8rem}
.tuile b{display:block;font-size:1.5rem}
.tuile span{font-size:.78rem;color:var(--tx2)}
.rs-l{display:flex;align-items:center;gap:.7rem;padding:.45rem .5rem;border-bottom:1px solid var(--v05);font-size:.8rem}
.rs-l img,.rs-l .im0{width:2.2rem;height:2.9rem;border-radius:6px;object-fit:cover;background:var(--v05);flex:0 0 auto}
.rs-l .n{flex:0 0 14rem;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rs-l .f{flex:1;color:var(--tx2);line-height:1.35;min-width:0}
.fige{padding:.7rem .9rem;border-radius:10px;background:rgba(74,222,128,.08);border:1px solid rgba(74,222,128,.3);font-size:.86rem}
`;

function pageImportPhotos() {
  return `${TETE()}
<title>${T("Importation de photos — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.image}</span><h1>${T("Importation de photos")}</h1>
  <span class="sous" id="sous"></span><span class="esp"></span><span class="etapes" id="etapes"></span></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied" id="pied"><span class="msg" id="msg"></span></div>
<input type="file" id="f-photos" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" multiple hidden>
<input type="file" id="f-dossier" webkitdirectory multiple hidden>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_MESURES()}
  var corps = document.getElementById('corps'), pied = document.getElementById('pied');
  var LOTS = [], LOT = null, CATS = [], OCCUPE = false, ARRET = false, ENS_OUVERT = {};
  /* (lot 2) VUE_ST : plan | qualite ; ESTIME : la dernière estimation du Studio ; SEL_QC : la photo regardée au contrôle. */
  var VUE_ST = 'plan', ESTIME = null, SEL_QC = '', T_EST = 0;
  /* (lot 3) FI : la dernière réponse des fiches (etat par pièce, référentiel) ; SEL_F : la pièce ouverte ; VUE_F : questions | fiche. */
  var FI = null, SEL_F = '', VUE_F = 'fiche';
  /* (lot 4) PU : la dernière réponse de publication (etat, moi, résumé) ; VUE_P : rendu | verif | resume ; SEL_R, ONG_R : le rendu regardé. */
  var PU = null, VUE_P = '', SEL_R = '', ONG_R = 'ordi';
  var PROG = null;     /* { quoi, i, n } pendant le travail */
  var VIGN = {};       /* photo → vignette de cette session (la photo locale, avant que le stockage ne la serve) */
  var ETAT_PH = {};    /* photo ou fichier → { t: texte, c: ok|att|err } pendant le travail */
  var MAX_OCTETS = 40 * 1024 * 1024;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function dire(t, cl){ szDire(t, cl); }
  var MOTIFS = {
    maj_en_cours:      '${T("Mise à jour en cours. Opération suspendue.")}',
    session:           '${T("Session requise. Connectez-vous dans la fenêtre principale.")}',
    droit:             '${T("Votre rôle ne permet pas d’ajouter des produits.")}',
    droit_photos:      '${T("Votre rôle ne permet pas d’ajouter des photos à la Photothèque.")}',
    pont_indisponible: '${T("La fenêtre principale ne répond pas.")}',
    delai:             '${T("L’application n’a pas répondu à temps.")}',
    operation_inconnue:'${T("Mise à jour de l’application requise.")}',
    lot_introuvable:   '${T("Ce lot n’existe plus.")}',
    lot_fige:          '${T("Le regroupement de ce lot est confirmé : rouvrez-le pour le changer.")}',
    lot_plein:         '${T("300 photos au plus par lot : commencez un nouveau lot pour les suivantes.")}',
    image_absente:     '${T("Cette image n’a pas pu être lue.")}',
    photo_illisible:   '${T("Ces photos n’ont pas pu être relues pour l’analyse.")}',
    rien_a_analyser:   '${T("Aucune photo à analyser.")}',
    rien_a_regrouper:  '${T("Aucune photo analysée à regrouper.")}',
    piece_introuvable: '${T("Cette pièce n’existe plus.")}',
    photo_introuvable: '${T("Cette photo n’est plus dans le lot.")}',
    piece_sans_photo:  '${T("Une pièce n’a plus aucune photo gardée : fusionnez-la ou rendez-lui une photo.")}',
    photo_sans_piece:  '${T("Une photo n’appartient à aucune pièce.")}',
    heic_indisponible: '${T("Le lecteur HEIC n’est pas disponible dans cette version de l’application.")}',
    heic_illisible:    '${T("HEIC illisible")}',
    heic_lourd:        '${T("HEIC de plus de 40 Mo")}',
    lot_pas_confirme:  '${T("Confirmez d’abord le regroupement.")}',
    depot_incomplet:   '${T("Des photos choisies ne sont pas encore importées dans la Photothèque : importez-les d’abord.")}',
    rien_a_importer:   '${T("Toutes les photos sont écartées : gardez-en au moins une.")}',
    photo_ecartee:     '${T("Cette photo est écartée : elle n’est pas importée.")}',
    lecture:           '${T("La photo n’a pas pu être gardée sur ce poste.")}',
    rendu_expire:      '${T("The New Black efface ses images après 48 heures : le rendu payé n’existe plus.")}',
    rendu_introuvable: '${T("Le rendu déjà payé de cette photo n’a pas été retrouvé.")}',
    studio_ferme:      '${T("Le Studio de ce lot est terminé : rouvrez-le d’abord.")}',
    rien_a_faire:      '${T("Aucun traitement choisi pour cette photo.")}',
    studio_en_attente: '${T("Des photos attendent encore le Studio.")}',
    qualite_a_decider: '${T("Des photos attendent votre décision au contrôle de qualité.")}',
    studio_en_cours: '${T("Cette photo est en cours de génération : attendez la fin.")}',
    rien_a_accepter:   '${T("Aucun résultat à accepter.")}',
    lot_pas_fini:      '${T("Le Studio de ce lot n’est pas terminé.")}',
    plafond:           '${T("Le plafond de dépense des images est atteint : Configuration › Clés et plafond de dépense IA.")}',
    prix_change:       '${T("Le prix a changé. Vérifiez-le avant de relancer.")}',
    detourage:         '${T("Le détourage a échoué.")}',
    tnb_delai:         '${T("Le Studio n’a pas rendu l’image à temps.")}',
    tnb_echec:         '${T("Le Studio a refusé ou raté le traitement.")}',
    tnb_injoignable:   '${T("Le Studio est injoignable.")}',
    interrompu:        '${T("Traitement interrompu.")}',
    photo_absente:     '${T("La photo d’origine est introuvable dans la Photothèque.")}',
    ensemble_a_isoler: '${T("Une pièce n’est pas encore isolée de son fond.")}',
    ensemble_sans_portee: '${T("Aucune photo de l’ensemble porté. Lancez d’abord un mannequin virtuel.")}',
    ensemble_piece_photo: '${T("Une pièce de l’ensemble n’a pas de photo de face. Ajoutez-la avant de lancer.")}',
    ensemble_piece_dos: '${T("Une pièce de l’ensemble n’a pas de photo de dos. Ajoutez-la ou choisissez un autre traitement.")}',
    ensemble_piece_illisible: '${T("La photo d’une pièce de l’ensemble est illisible. Rien n’a été lancé.")}',
    photo_format:      '${T("La photo d’origine n’a pas pu être relue.")}',
    estimation:        '${T("Le coût n’a pas pu être estimé.")}',
    depot:             '${T("Le résultat n’a pas pu être rangé dans la Photothèque.")}',
    studio_pas_fini:   '${T("Terminez d’abord le Studio.")}',
    fiches_figees:     '${T("Les fiches de ce lot sont prêtes : rouvrez-les pour les changer.")}',
    fiches_pas_pretes: '${T("Les fiches de ce lot ne sont pas encore prêtes.")}',
    fiche_incomplete:  '${T("Cette fiche a encore un contrôle bloquant.")}',
    fiches_a_valider:  '${T("Des fiches restent à valider.")}',
    aucune_fiche:      '${T("Aucune pièce n’est gardée pour la création.")}',
    composition_vide:  '${T("Aucune composition à confirmer.")}',
    pas_verifie:       '${T("Lancez d’abord la vérification.")}',
    approbation_requise: '${T("La double vérification est demandée : une seconde personne doit approuver avant la publication.")}',
    meme_personne:     '${T("Approbation par une seconde personne requise.")}',
    fiche_bloquee:     '${T("Cette fiche a un contrôle bloquant : corrigez-la avant de la publier.")}',
    deja_creee:        '${T("Cette pièce est déjà créée dans la boutique : modifiez-la depuis Produits.")}',
    pas_publiee:       '${T("Cette pièce n’est pas encore créée.")}',
    produit_introuvable: '${T("Le produit créé est introuvable dans la boutique.")}',
    cabine_requise:    '${T("La cabine d’essayage exige son calque pour un vêtement avec photo de dos.")}',
    cabine_injoignable:'${T("La cabine d’essayage ne répond pas.")}',
    nom_requis:        '${T("Le nom est requis.")}',
    nom_pris:          '${T("Ce nom est déjà utilisé par un autre article, ou presque identique. Choisissez-en un autre.")}',
    prix_invalide:     '${T("Le prix est invalide.")}',
    cout_requis:       '${T("Le coût est requis.")}',
    poids_requis:      '${T("Le poids est requis.")}',
    photo_requise:     '${T("Une photo est requise.")}',
    tailles_couleurs_requises: '${T("Une taille et une couleur sont requises.")}',
    composition_requise: '${T("La fiche nomme une fibre : la composition est exigée.")}',
    composition_contredite: '${T("La fiche nomme une fibre absente de la composition.")}',
    stock_requis:      '${T("Une quantité en stock est requise.")}',
    emplacement_requis:'${T("Un emplacement d’entrepôt est requis.")}',
    non_enregistre:    '${T("La boutique n’a pas enregistré le produit.")}',
    sku_pris:          '${T("Ce SKU est déjà porté par un autre article.")}',
    budget:            '${T("Le plafond mensuel de dépense IA est atteint : Configuration › Clés et plafond de dépense IA.")}',
    cle_absente:       '${T("Clé d’écriture IA absente : Configuration › Clés et plafond de dépense IA.")}',
    ia_injoignable:    '${T("Le service d’analyse IA est injoignable.")}',
    ia:                '${T("L’analyse IA a échoué.")}',
    import:            '${T("Le dépôt de la photo a échoué.")}',
    lot_modifie:       '${T("Lot modifié par un autre utilisateur. Reprenez votre dernière modification.")}',
    serveur_injoignable: '${T("Le serveur n’a pas confirmé l’enregistrement : vérifiez la connexion, puis réessayez.")}',
    echec:             '${T("L’opération a échoué.")}'
  };
  function expliquer(r){ var m = r && r.motif; return (szQui(MOTIFS[m], r) || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.')) + (r && r.detail && (m === 'ia' || m === 'tnb_erreur') ? ' (' + esc(r.detail) + ')' : ''); }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(){ return { ok: false, motif: 'echec' }; });
  }
  var ROLES = [['face', '${T("Face")}'], ['dos', '${T("Dos")}'], ['detail', '${T("Détail")}'], ['porte', '${T("Portée")}'],
    ['plat', '${T("À plat")}'], ['etiquette', '${T("Étiquette")}'], ['ecarter', '${T("Ne pas garder")}']];
  var GENRES = [['vetement', '${T("Vêtement")}'], ['bijou', '${T("Bijou")}'], ['accessoire', '${T("Accessoire")}'],
    ['chaussure', '${T("Chaussure")}'], ['autre', '${T("Autre")}']];
  // le libellé court d une pièce d ensemble sous sa photo : son type (« Haut », « Jupe ») ; deux du même type, leur numéro
  function libPiece(ens, k){
    var t = ens[k].type, lib = t; ENS_T.forEach(function(x){ if (x[0] === t) lib = x[1]; });
    var memes = ens.filter(function(x){ return x.type === t; }).length;
    return memes > 1 ? lib + ' ' + (k + 1) : lib;
  }
  var ENS_T = [['haut', '${T("Haut")}'], ['bas', '${T("Bas")}'], ['robe', '${T("Robe")}'], ['jupe', '${T("Jupe")}'], ['pantalon', '${T("Pantalon")}'],
    ['veste', '${T("Veste")}'], ['manteau', '${T("Manteau")}'], ['accessoire', '${T("Accessoire")}']];
  var ETAPES = [
    ['${T("Analyse et regroupement")}', '${T("Classement des photos par article. Seules les photos choisies sont importées.")}'],
    ['${T("Studio, à votre demande")}', '${T("Isoler du mannequin, fond blanc, mise à plat : coût affiché avant.")}'],
    ['${T("Contrôle de qualité")}', '${T("Restes de mannequin, bords, netteté, fond, couleur : refait si raté.")}'],
    ['${T("Fiche construite")}', '${T("Champs à compléter : prix, coût, tailles, stock.")}'],
    ['${T("Contrôle de rendu")}', '${T("La fiche vue comme le client la verra : ordinateur, téléphone, liste, anglais.")}'],
    ['${T("Vérification")}', '${T("Contrôles avant création")}'],
    ['${T("Création et résumé")}', '${T("Une ligne par produit : ce qui a été fait et ce qui reste.")}']
  ];
  var ETQ_LOT = { confirme: '${T("confirmé")}', studio: '${T("Studio")}', studio_fini: '${T("Studio terminé")}', fiches: '${T("fiches en cours")}', fiches_pretes: '${T("fiches prêtes")}',
    rendu: '${T("rendu")}', verification: '${T("vérification")}', publication: '${T("publication")}', termine: '${T("terminé")}' };
  function etapeNum(et){
    return et === 'termine' ? 7 : (et === 'verification' || et === 'publication') ? 6 : (et === 'rendu' || et === 'fiches_pretes') ? 5
      : (et === 'studio_fini' || et === 'fiches') ? 4 : (et === 'studio' || et === 'confirme') ? 2 : 1;
  }
  function opts(liste, v){ return liste.map(function(x){ return '<option value="' + esc(x[0]) + '"' + (x[0] === v ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
  // Un coût d IA, en dollars AMÉRICAINS : le nombre et le côté du symbole suivent la langue (socle, JS_MESURES).
  function dollars(n){ return szArgentSymbole(szArgentNombre(Number(n) || 0, 2)) + ' US'; }
  function quand(t){ try { return new Date(t).toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } }
  function imgDe(p){ var u = VIGN[p.id] || p.apercu || ''; return u ? '<img class="im" data-zph="' + esc(p.id) + '" src="' + esc(u) + '" alt="" loading="lazy">' : '<span class="im"></span>'; }
  /* (2026-12-20, « à cette étape, on doit pouvoir agrandir les photos pour mieux voir au besoin ») UN CLIC SUR UNE PHOTO
     l ouvre presque plein écran : la vignette d abord, puis le JPEG de 1 280 px (importphotos:grande) dès qu il arrive.
     ← → pour les voisines (dans l ordre du lot), Échap ou un clic à côté pour fermer. Un glisser-déposer ne déclenche
     pas de clic : le tri par glisser reste intact. Hors du corps de la page : les redessins ne la ferment pas. */
  var GRANDE = {}, ZPH = null, ZPH_ETAPE = '';
  /* (2026-12-23, sa demande : « à cette étape aussi je devrais pouvoir agrandir les photos ») AU STUDIO ET AU CONTRÔLE : les
     voisines suivent l ordre de l écran, et une photo déjà traitée montre l original et le résultat côte à côte. */
  function zphToutes(){
    if (LOT && ZPH_ETAPE === 'studio') return ordreEcran().filter(function(p){ return p.role !== 'ecarter'; });
    if (LOT && ZPH_ETAPE === 'qc') return aRegarder();
    return (LOT && LOT.photos ? LOT.photos.slice() : []).sort(function(a, b){ return (a.ordre || 0) - (b.ordre || 0); });
  }
  /* (2026-12-27, sa demande : « quand on ouvre une photo, on doit rester dans le même lot ») les flèches ne quittent plus
     la PIÈCE ouverte ; une photo sans pièce, ou écartée, reste parmi ses semblables. */
  function zphListe(){
    var p = ((LOT && LOT.photos) || []).filter(function(x){ return x.id === ZPH; })[0];
    if (!p) return [];
    return zphToutes().filter(function(x){ return (x.groupe || '') === (p.groupe || '') && (x.role === 'ecarter') === (p.role === 'ecarter'); });
  }
  function zphOuvrir(id, etape){ ZPH = id; ZPH_ETAPE = etape || '';
    Object.keys(GRANDE).forEach(function(k){ if (GRANDE[k] === false) delete GRANDE[k]; });   // rouvrir = réessayer
    zphDessiner(); }
  // la version nette d une image, demandée UNE fois ; un échec garde la vignette, sans « chargement » sans fin
  function zphNette(cle, id, quoi){
    if (GRANDE[cle] != null) return;
    GRANDE[cle] = '';
    appeler('importphotos:grande', [LOT.id, id, quoi]).then(function(r){
      if (r && r.ok && r.image) GRANDE[cle] = r.image; else GRANDE[cle] = false;
      if (ZPH === id) zphDessiner();
    }, function(){ GRANDE[cle] = false; if (ZPH === id) zphDessiner(); });
  }
  function zphFermer(){ ZPH = null; var v = document.getElementById('ip-zoom'); if (v) v.remove(); }
  function zphPas(d){
    var l = zphListe(), i = l.map(function(p){ return p.id; }).indexOf(ZPH);
    if (i < 0 || !l.length) return;
    ZPH = l[(i + d + l.length) % l.length].id; zphDessiner();
  }
  function zphDessiner(){
    if (!ZPH || !LOT) return;
    var p = (LOT.photos || []).filter(function(x){ return x.id === ZPH; })[0];
    if (!p) { zphFermer(); return; }
    var v = document.getElementById('ip-zoom');
    if (!v) {
      v = document.createElement('div'); v.id = 'ip-zoom'; v.className = 'voile'; v.setAttribute('data-szplein', '1');
      document.body.appendChild(v);
      v.addEventListener('click', function(ev){
        var t = ev.target;
        if (t.closest('[data-zav]')) { zphPas(1); return; }
        if (t.closest('[data-zar]')) { zphPas(-1); return; }
        if (t === v || t.closest('[data-zfer]')) zphFermer();
      });
    }
    var a = p.analyse || {}, info = ['n° ' + p.ordre], lz = zphListe(), seule = lz.length < 2;
    var gz = (LOT.groupes || []).filter(function(g){ return g.id === p.groupe; })[0];
    if ((gz && gz.nom) || a.nom) info.push((gz && gz.nom) || a.nom);
    if (!seule) info.push('${T("photo")} ' + (lz.map(function(x){ return x.id; }).indexOf(ZPH) + 1) + ' / ' + lz.length);
    if ((a.couleurs || []).length) info.push(a.couleurs.join(', '));
    var u = GRANDE[p.id] || VIGN[p.id] || p.apercu || '';
    var res = ZPH_ETAPE && p.studio && p.studio.resultat, cR = res ? 'res:' + res.id : '';
    if (cR) zphNette(cR, p.id, 'resultat');
    zphNette(p.id, p.id, '');
    var charge = GRANDE[p.id] === '' || (cR && GRANDE[cR] === ''), uR = cR ? (GRANDE[cR] || res.apercu || '') : '';
    var vue = function(src, lib){ return '<span class="iz-un"><span class="iz-lb">' + lib + '</span>' + (src ? '<img src="' + esc(src) + '" alt="">' : '<span class="iz-vide">${T("Photo illisible")}</span>') + '</span>'; };
    v.innerHTML = '<div class="iz-boite" role="dialog" aria-label="${T("Photo en grand")}">'
      + (seule ? '' : '<button type="button" class="iz-nav g" data-zar aria-label="${T("Photo précédente")}">‹</button>')
      + (res ? '<div class="iz-deux">' + vue(u, '${T("Avant")}') + vue(uR, '${T("Après")}') + '</div>'
        : (u ? '<img src="' + esc(u) + '" alt="">' : '<span class="iz-vide">${T("Photo illisible")}</span>'))
      + (seule ? '' : '<button type="button" class="iz-nav d" data-zav aria-label="${T("Photo suivante")}">›</button>')
      + '<div class="iz-pied"><span>' + esc(info.join(' · ')) + (charge ? ' · ${T("chargement de la version nette…")}' : '') + '</span>'
      + '<button type="button" data-zfer>${T("Fermer")}</button></div></div>';
  }
  document.addEventListener('keydown', function(ev){
    if (!ZPH) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); zphFermer(); }
    else if (ev.key === 'ArrowRight') { ev.preventDefault(); zphPas(1); }
    else if (ev.key === 'ArrowLeft') { ev.preventDefault(); zphPas(-1); }
  }, true);

  // ── la tête : le lot et les 7 étapes ──
  function tete(){
    document.getElementById('sous').textContent = LOT ? (LOT.nom + ' · ' + LOT.photos.length + ' ' + (LOT.photos.length > 1 ? '${T("photos")}' : '${T("photo")}')) : '';
    var et = LOT ? LOT.etape : '';
    var cour = !LOT ? 0 : et === 'termine' ? 7 : (et === 'verification' || et === 'publication') ? (VUE_P === 'resume' ? 7 : (VUE_P === 'rendu' ? 5 : 6)) : et === 'rendu' ? (VUE_P === 'verif' ? 6 : 5) : (et === 'fiches_pretes' ? 5 : (et === 'studio_fini' || et === 'fiches' ? 4 : (et === 'studio' ? (VUE_ST === 'qualite' ? 3 : 2) : (et === 'confirme' ? 2 : 1))));
    var h = '';
    ETAPES.forEach(function(e, i){
      var n = i + 1;
      var cl = n < cour ? 'fait' : (n === cour ? 'cour' : '');
      h += '<span class="' + cl + '" title="' + esc(e[1]) + '' + '">' + n + (n === cour ? ' ' + esc(e[0]) : '') + (n < cour ? ' ✓' : '') + '</span>';
    });
    document.getElementById('etapes').innerHTML = h;
  }

  // ── l accueil : déposer, et les lots précédents ──
  function vueAccueil(){
    var h = '<div class="acc"><div class="acc-g">'
      + '<h2>${T("Déposez vos photos : on s’occupe du reste")}</h2>'
      + '<p>${T("Importez une séance photo complète. Les photos sont regroupées par article, à confirmer.")}</p>'
      + '<div class="depot" id="depot"><span class="ico-d"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg></span>'
      + '<div class="gros">${T("Glissez ici un dossier ou des photos")}</div>'
      + '<div class="petit">${T("JPG, PNG, WebP, HEIC · 300 photos par lot")}</div>'
      + '<div class="btns"><button type="button" class="prim" data-a="photos">${T("Choisir des photos")}</button>'
      + '<button type="button" data-a="dossier">${T("Choisir un dossier")}</button></div></div>'
      + '</div><div class="acc-d"><div class="titre-c">${T("Le parcours, en 7 étapes")}</div>';
    ETAPES.forEach(function(e, i){
      h += '<div class="etp"><span class="n">' + (i + 1) + '</span><div><div class="t">' + esc(e[0])
        + '</div><div class="d">' + esc(e[1]) + '</div></div></div>';
    });
    h += '</div></div>';
    if (LOTS.length) {
      var hl = '<div class="titre-c">${T("Reprendre un lot")}</div><div class="lots" data-pages="ip-lots">';
      LOTS.forEach(function(l){
        var n = etapeNum(l.etape), av = '';
        for (var k = 1; k <= 7; k++) av += '<i class="' + (k <= n ? 'f' : '') + '"></i>';
        hl += '<div class="lot"><div class="lot-h"><span class="ln" title="' + esc(l.nom) + '">' + esc(l.nom) + '</span>'
          + '<button type="button" class="lx" data-oublier="' + esc(l.id) + '" title="${T("Oublier ce lot")}" aria-label="${T("Oublier ce lot")}">'
          + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'
          + '<span class="le">' + quand(l.cree) + ' · ' + l.photos + ' ${T("photos")} · ' + l.pieces + ' ${T("pièces")}</span>'
          + '<div class="lot-av" title="' + esc(ETAPES[n - 1][0]) + '">' + av + '</div>'
          + '<div class="lot-b"><span class="lt">' + (l.etape === 'termine' ? '${T("Terminé")}' : '${T("Étape")} ' + n + ' · ' + esc(ETAPES[n - 1][0])) + '</span>'
          + '<button type="button" data-ouvrir="' + esc(l.id) + '">' + (l.etape === 'termine' ? '${T("Ouvrir")}' : '${T("Reprendre")}') + '</button></div></div>';
      });
      hl += '</div>';
      h = h.replace('</div><div class="acc-d">', function(m){ return hl + m; });
    }
    corps.innerHTML = h;
    pied.innerHTML = '<span class="msg" id="msg">${T("JPG, PNG, WebP, HEIC · 300 photos par lot")}</span>';
  }

  // ── le travail : dépôt, analyse, regroupement ──
  function vueTravail(){
    var n = LOT ? LOT.photos.length : 0, an = LOT ? LOT.photos.filter(function(p){ return p.analyse; }).length : 0;
    var h = '';
    if (PROG) {
      var pc = PROG.n ? Math.round(100 * PROG.i / PROG.n) : 0;
      h += '<div class="prog"><span class="pt">' + esc(PROG.quoi) + ' · ' + PROG.i + ' / ' + PROG.n + '</span><div class="barre"><i style="width:' + pc + '%"></i></div></div>';
    } else {
      h += '<div class="prog"><span class="pt">' + n + ' ${T("photos dans le lot")} · ' + an + ' ${T("analysées")}</span><span style="flex:1"></span></div>';
    }
    h += '<div class="grille" data-pages="ip-grille">';
    (LOT ? LOT.photos : []).forEach(function(p){
      var e = ETAT_PH[p.id] || (p.role === 'ecarter' ? { t: '${T("écartée")}', c: '' } : p.analyse ? { t: (p.analyse.piece || '${T("analysée")}'), c: 'ok' } : { t: p.local ? '${T("lue")}' : '${T("importée")}', c: '' });
      h += '<div class="vg">' + imgDe(p) + '<span class="et ' + (e.c || '') + '" title="' + esc(e.t) + '">' + esc(p.ordre + ' · ' + e.t) + '</span></div>';
    });
    Object.keys(ETAT_PH).forEach(function(k){
      if (k.indexOf('f:') !== 0) return;
      var e = ETAT_PH[k];
      h += '<div class="vg"><span class="im"></span><span class="et ' + (e.c || '') + '" title="' + esc(e.t) + '">' + esc(e.t) + '</span></div>';
    });
    h += '</div>';
    corps.innerHTML = h;
    var b = '<span class="msg" id="msg">' + (LOT && LOT.cout ? '${T("Analyse :")} ' + dollars(LOT.cout) : '') + '</span>';
    if (OCCUPE) b += '<button type="button" data-a="arreter">${T("Arrêter")}</button>';
    else {
      b += '<button type="button" data-a="accueil">${T("Lots")}</button><button type="button" data-a="photos">${T("Ajouter des photos")}</button>';
      if (n) b += '<button type="button" class="prim" data-a="analyser">' + (an < n ? '${T("Analyser et regrouper")}' : '${T("Regrouper")}') + '</button>';
    }
    pied.innerHTML = b;
  }

  function majNom(t){ t = String(t || ''); return t ? t.charAt(0).toUpperCase() + t.slice(1) : t; }
  function nomPiece(g, i){ return '${T("Pièce")} ' + (i + 1) + (g.nom ? ' · ' + majNom(g.nom) : ''); }
  function vueRegroupement(){
    var G = LOT.groupes || [], fige = LOT.etape === 'confirme';
    var parG = {}; LOT.photos.forEach(function(p){ (parG[p.groupe] = parG[p.groupe] || []).push(p); });
    var doutes = G.filter(function(g){ return g.confiance < 80; }).length;
    var h = '';
    var aImp = LOT.photos.filter(function(p){ return p.local && p.role !== 'ecarter'; }).length;
    var ecartees = LOT.photos.filter(function(p){ return p.role === 'ecarter'; }).length;
    if (fige && aImp) h += '<div class="fige">${T("Regroupement confirmé.")} <b>' + aImp + ' ${T("photo(s) choisie(s)")}</b> ${T("à importer dans la Photothèque")}' + (ecartees ? ' · ' + ecartees + ' ${T("écartée(s), qui n’y entreront pas")}' : '') + '.</div>';
    else if (fige) h += '<div class="fige">${T("Regroupement confirmé.")} <b>' + G.length + ' ${T("pièces")}</b> ${T("prêtes pour le Studio.")}</div>';
    else h += '<div style="display:flex;align-items:center;gap:.6rem;font-size:.84rem;color:var(--tx2)"><span style="flex:1">${T("Glissez les photos d’un article à l’autre, vers « Nouvelle pièce » ou « Écarter ».")}</span>'
      + (doutes ? '<span class="conf att">' + doutes + ' ${T("à vérifier")}</span>' : '') + '</div>';
    /* (2026-12-08, sa demande, avec la maquette « piste C ») : des RANGÉES — le nom, la catégorie et la confiance à
       gauche, les photos au centre avec leur rôle POSÉ sur la vignette, « C’est bon » à droite ; on GLISSE une photo
       d’une pièce à l’autre, sur « Nouvelle pièce » ou sur « Écarter ». Le menu de déplacement reste au survol (clavier). */
    h += '<div class="pieces rg" data-pages="ip-pieces-' + esc(LOT.id) + '" data-pages-garde>';
    G.forEach(function(g, i){
      var ph = parG[g.id] || [];
      var doute = g.confiance < 80;
      var fant = ' class="fant"' + (fige ? ' disabled' : '');
      var ens = g.ensemble && g.ensemble.pieces ? g.ensemble.pieces : null;
      var sug = !ens && !fige && ph.some(function(p){ return p.analyse && p.analyse.ensemble === 'coordonne'; });
      var ensOui = !ens && !fige && g.genre === 'vetement';
      var ensH = '';
      if (ens) {
        ensH = '<details class="rg-ens" data-ensouvre="' + esc(g.id) + '"' + (ENS_OUVERT[g.id] ? ' open' : '') + '><summary>${T("Ensemble")} · ' + ens.length + ' ${T("pièces")} : ' + esc(ens.map(function(x){ return x.nom; }).join(' + ')) + '</summary><div class="p-ens">'
          + ens.map(function(x, k){
              var cle = esc(g.id + '|' + k);
              return '<span class="ens-p"><input type="text"' + fant + ' data-ensnom="' + cle + '" value="' + esc(x.nom) + '" maxlength="50" aria-label="${T("Nom de la pièce de l’ensemble")}">'
                + '<select' + fant + ' data-enstype="' + cle + '" aria-label="${T("Type de la pièce de l’ensemble")}">' + opts(ENS_T, x.type) + '</select>'
                + (!fige && ens.length > 2 ? '<button type="button" class="lien" data-ensmoins="' + cle + '" title="${T("Retirer cette pièce de l’ensemble")}" aria-label="${T("Retirer cette pièce de l’ensemble")}">×</button>' : '') + '</span>';
            }).join('')
          + (!fige && ens.length < 3 ? '<button type="button" class="lien" data-ensplus="' + esc(g.id) + '">${T("+ Une pièce")}</button>' : '')
          + (!fige ? '<button type="button" class="lien" data-enssep="' + esc(g.id) + '" title="${T("Chaque pièce devient un article vendu seul, avec les photos qui la montrent")}">${T("Vendre séparément")}</button>' : '')
          + '</div></details>';
      }
      h += '<div class="piece' + (doute && !fige ? ' doute' : '') + '" data-g="' + esc(g.id) + '"' + (fige ? '' : ' data-drop="' + esc(g.id) + '"') + ' style="--n:' + (ph.length || 1) + '">'
        + '<div class="rg-g"><div class="p-tete"><span class="p-num">' + (i + 1) + '</span>'
        + '<input type="text"' + fant + ' data-gnom="' + esc(g.id) + '" value="' + esc(majNom(g.nom)) + '" maxlength="70" title="' + esc(majNom(g.nom)) + '" aria-label="${T("Nom de la pièce")}"></div>'
        + '<div class="p-meta"><select' + fant + ' data-gcat="' + esc(g.id) + '" aria-label="${T("Catégorie")}" title="${T("Catégorie")}"><option value="">${T("Catégorie ?")}</option>'
        + opts(CATS.map(function(c){ return [c.cle, c.libelle]; }), g.categorie || '') + '</select>'
        + '<select' + fant + ' data-ggenre="' + esc(g.id) + '" aria-label="${T("Genre")}" title="${T("Genre")}">' + opts(GENRES, g.genre) + '</select></div>'
        + (ens ? '<div class="rg-lien">' + ensH + '</div>' : '')
        + (sug ? '<div class="rg-lien">${T("Ensemble repéré sur une photo.")} <button type="button" class="lien" data-ensoui="' + esc(g.id) + '">${T("Vendre en ensemble")}</button></div>'
          : (ensOui ? '<div class="rg-lien"><button type="button" class="lien" data-ensoui="' + esc(g.id) + '" title="${T("Deux ou trois pièces assorties, vendues dans une seule fiche")}">${T("Vendre en ensemble")}</button></div>' : ''))
        + '</div>';
      h += '<div class="p-photos">';
      ph.forEach(function(p){
        var a = p.analyse || {};
        var bd = [], info = [];
        if (a.nette === false) bd.push('${T("floue")}');
        if (a.eclairage === 'sombre') bd.push('${T("sombre")}');
        if (a.eclairage === 'surexpose') bd.push('${T("surexposée")}');
        if (a.coupee) bd.push('${T("coupée")}');
        if (a.ensemble === 'tenue') bd.push('${T("plusieurs pièces")}');
        if (a.ensemble === 'coordonne' && !ens) bd.push('${T("ensemble")}');
        if (a.etiquette && (a.etiquette.composition || []).length) info.push('${T("composition lue")}');
        if (p.doublon) info.push('${T("déjà dans la Photothèque")}');
        if ((a.autres || []).length) info.push(a.autres.join(' + '));
        if ((a.couleurs || []).length) info.push(a.couleurs.join(', '));
        if (a.mannequin) info.push('${T("mannequin")}');
        if (a.fond === 'encombre') info.push('${T("fond chargé")}');
        if (a.signature) info.push(a.signature);
        if (a.etiquette && a.etiquette.texte) info.push(a.etiquette.texte);
        var tip = 'n° ' + p.ordre + (bd.length ? ' · ' + bd.join(', ') : '') + (info.length ? ' · ' + info.join(' · ') : '');
        h += '<div class="ph' + (p.role === 'ecarter' ? ' ecarte' : '') + (bd.length ? ' alerte' : '') + '" data-ph="' + esc(p.id) + '"' + (fige ? '' : ' draggable="true"') + '>'
          + '<div class="ph-im" title="' + esc(tip) + '">' + imgDe(p) + '<span class="ph-n">' + p.ordre + '</span>'
          + (bd.length ? '<span class="ph-al" aria-label="' + esc(bd.join(', ')) + '">!</span>' : '');
        if (!fige) {
          h += '<label class="ph-dep' + (ens ? ' haut' : '') + '" title="${T("Déplacer vers une autre pièce")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4 3 8l4 4"/><path d="M3 8h14"/><path d="m17 20 4-4-4-4"/><path d="M21 16H7"/></svg>'
            + '<select data-dep="' + esc(p.id) + '" aria-label="${T("Déplacer vers une autre pièce")}">'
            + G.map(function(x, j){ return '<option value="' + esc(x.id) + '"' + (x.id === g.id ? ' selected' : '') + '>' + esc(nomPiece(x, j)) + '</option>'; }).join('')
            + '<option value="nouveau">${T("+ Nouvelle pièce")}</option></select></label>';
        }
        h += '<select' + (fige ? ' disabled' : '') + ' class="ph-role' + (ens ? ' haut' : '') + '" data-role="' + esc(p.id) + '" aria-label="${T("Rôle de la photo")}">' + opts(ROLES, p.role) + '</select>'
          + (ens ? '<select' + (fige ? ' disabled' : '') + ' class="ph-role ph-pc" data-piece="' + esc(p.id) + '" aria-label="${T("Pièce montrée par la photo")}" title="${T("Pièce montrée par la photo")}">'
              + opts([['0', '${T("Ensemble")}']].concat(ens.map(function(x, k){ return [String(k + 1), libPiece(ens, k)]; })), String(p.piece || 0)) + '</select>' : '')
          + '</div></div>';
      });
      h += '</div><div class="rg-d">' + (doute && !fige ? '<button type="button" class="rg-ok" data-gok="' + esc(g.id) + '">${T("C’est bon")}</button>' : '') + '</div>';
      h += '</div>';
    });
    h += '</div>';
    if (!fige) h += '<div class="rg-zones"><div class="rg-zone" data-drop="nouveau">${T("+ Nouvelle pièce — déposez une photo ici")}</div>'
      + '<div class="rg-zone ec" data-drop="ecarter">${T("Écarter")}</div></div>';
    corps.innerHTML = h;
    var b = '<span class="msg" id="msg">' + G.length + ' ${T("pièces")} · ' + LOT.photos.length + ' ${T("photos")}'
      + (doutes && !fige ? ' · <span style="color:var(--tx-att)">' + doutes + ' ${T("à vérifier")}</span>' : '')
      + (LOT.cout ? ' · ${T("analyse")} ' + dollars(LOT.cout) : '') + '</span>';
    b += '<button type="button" data-a="accueil">${T("Lots")}</button>';
    if (fige && aImp) b += '<button type="button" data-a="rouvrir">${T("Rouvrir le regroupement")}</button><button type="button" class="prim" data-a="deposer">${T("Importer les photos choisies")}</button>';
    else if (fige) b += '<button type="button" data-a="rouvrir">${T("Rouvrir le regroupement")}</button><button type="button" class="prim" data-a="studio">${T("Passer au Studio")}</button>';
    else {
      b += '<button type="button" data-a="photos">${T("Ajouter des photos")}</button><button type="button" data-a="reregrouper">${T("Regrouper de nouveau")}</button>'
        + '<button type="button" class="prim" data-a="confirmer">${T("Confirmer le regroupement")}</button>';
    }
    pied.innerHTML = b;
  }

  // ══ LOT 2 : LE STUDIO, À SA DEMANDE, ET LE CONTRÔLE DE QUALITÉ ══
  var GESTES = [['aucun', '${T("Aucun traitement")}'], ['detourage', '${T("Fond uni")}'], ['fantome', '${T("Isoler du mannequin")}'], ['plat', '${T("Mise à plat")}'], ['humain', '${T("Mannequin virtuel")}'], ['bijou', '${T("Bijou HD")}']];
  /* (2026-12-20) LE MANNEQUIN VIRTUEL — ses détails, une photo à la fois (les codes du moteur, import-photos-studio.js MQ). */
  ${JS_DECORS()}${JS_FONDS_BIJOU()}
  var MQ_L = {
    genre: [['femme', '${T("Femme")}'], ['homme', '${T("Homme")}']],
    silhouette: [['mince', '${T("Mince")}'], ['moyenne', '${T("Moyenne")}'], ['ronde', '${T("Ronde")}'], ['athletique', '${T("Athlétique")}']],
    origine: [['hasard', '${T("Au choix du générateur")}'], ['caucasienne', '${T("Caucasienne")}'], ['africaine', '${T("Africaine")}'], ['asiatique', '${T("Asiatique")}'],
      ['latine', '${T("Latino-américaine")}'], ['moyen_orient', '${T("Moyen-Orient")}'], ['sud_asiatique', '${T("Sud-asiatique")}'], ['metissee', '${T("Métissée")}']],
    pose: [['hasard', '${T("Au hasard, vendeuse")}'], ['34turn', '${T("Trois-quarts")}'], ['hanche', '${T("Main sur la hanche")}'], ['croisee', '${T("Un pied devant l’autre")}'], ['cheveux', '${T("Main près des cheveux")}'], ['appui', '${T("Décontractée")}'], ['regardcote', '${T("Regard de côté")}'], ['standing', '${T("Debout, de face")}'], ['powerstance', '${T("Posture affirmée")}'], ['walkingforward', '${T("En marche")}'],
      ['handinpocket', '${T("Main dans la poche")}'], ['crossedarms', '${T("Bras croisés")}'], ['overtheshoulder', '${T("Regard par-dessus l’épaule")}'],
      ['back', '${T("De dos")}'], ['seated', '${T("Assise")}'], ['adjustingclothing', '${T("Ajuste son vêtement")}']],
    decor: szDecorsPlats().concat([['plage', '${T("Plage")}'], ['hiver', '${T("Rue enneigée")}']]),
    cadrage: [['entier', '${T("En entier")}'], ['rapproche', '${T("Rapproché")}']],
    expression: [['sourire', '${T("Sourire naturel")}'], ['neutre', '${T("Expression neutre")}']]
  };
  // les seuls âges et l ancien réglage d office, comme au moteur (mannequinDe)
  var MQ_AGES = [20, 25, 30, 35, 40, 45, 50, 55, 60];
  function mqAge(a){ return Math.max(20, Math.min(60, Math.round((Number(a) || 30) / 5) * 5)); }
  function mqDe(p){ var m = p.studio && p.studio.mannequin; if (m && m.v !== 2 && m.pose === '34turn' && m.decor === 'studio_gris') m = Object.assign({}, m, { pose: 'hasard', decor: 'pro' }); return m || (p.studio && p.studio.mannequin) || { genre: 'femme', age: 30, silhouette: 'moyenne', origine: 'hasard', cheveux: '', pose: 'hasard', decor: 'pro', expression: 'sourire', extra: '' }; }
  function mqResume(m){ return libDe(MQ_L.genre, m.genre) + ', ' + m.age + ' ${T("ans")} · ' + libDe(MQ_L.decor, m.decor); }
  function mqHumains(){ return aFaire().filter(function(p){ return p.studio.geste === 'humain'; }); }
  function vueMannequin(){
    var L = mqHumains();
    if (!L.length) { VUE_ST = 'plan'; vueStudio(); return; }
    var dis = OCCUPE ? ' disabled' : '';
    var h = '<div class="st-opts"><span style="flex:1;min-width:16rem">${T("La personne vaut pour tout le vêtement. La pose se choisit par photo ; le décor, par vêtement ou par photo.")}</span></div>'
      + '<div class="mq-l" data-pages="ip-mannequin">';
    L.forEach(function(p){
      var m = mqDe(p), id = esc(p.id), u = VIGN[p.id] || p.apercu || '';
      var sel = function(k, lab){ return '<label>' + lab + '<select data-mq="' + id + '" data-k="' + k + '"' + dis + '>' + opts(MQ_L[k], m[k]) + '</select></label>'; };
      h += '<div class="mq-c">' + (u ? '<img class="im" data-zph="' + id + '" src="' + esc(u) + '" alt="">' : '<span class="im"></span>')
        + '<div class="mq-d"><div class="mq-t"><span title="' + esc(nomPhoto(p)) + '">n° ' + p.ordre + ' · ' + esc(nomPhoto(p)) + '</span>'
        + (L.some(function(q){ return q.groupe !== p.groupe; }) ? '<button type="button" class="lien" title="${T("Chaque vêtement garde son décor et ses poses")}" data-a="mq-tous" data-mqtous="' + id + '"' + dis + '>${T("Même personne sur tous les vêtements")}</button>' : '') + '</div>'
        + '<div class="mq-g">' + sel('genre', '${T("Genre")}')
        + '<label>${T("Âge")}<select data-mq="' + id + '" data-k="age"' + dis + '>' + opts(MQ_AGES.map(function(a){ return [a, a + ' ${T("ans")}']; }), mqAge(m.age)) + '</select></label>'
        + sel('silhouette', '${T("Silhouette")}') + sel('origine', '${T("Origine")}')
        + '<label>${T("Cheveux")}<input type="text" maxlength="80" data-mq="' + id + '" data-k="cheveux" value="' + esc(m.cheveux || '') + '" placeholder="${T("ex. : longs, châtains, ondulés")}"' + dis + '></label>'
        + sel('pose', '${T("Pose")}') + sel('cadrage', '${T("Cadrage")}') + '<div><label>${T("Décor")}<select data-mq="' + id + '" data-k="decor"' + dis + '>' + (m.decor === 'plage' || m.decor === 'hiver' ? opts(MQ_L.decor.slice(-2), m.decor) : '') + szDecorsOptions(m.decor === 'plage' || m.decor === 'hiver' ? '' : m.decor) + '</select>'
          + (L.some(function(q){ return q !== p && q.groupe === p.groupe; }) ? '</label><label class="mq-lib"><input type="checkbox" id="mql-' + id + '" data-mqlib="' + id + '"' + (m.decorLibre ? '' : ' checked') + dis + '> ${T("Même décor pour tout le vêtement")}' : '') + '</label></div>' + sel('expression', '${T("Expression")}') + '</div>'
        + '<label class="mq-x">${T("Précisions (facultatif)")}<textarea maxlength="240" data-mq="' + id + '" data-k="extra" placeholder="${T("ex. : bottes noires, jean foncé, cheveux attachés")}"' + dis + '>' + esc(m.extra || '') + '</textarea></label>'
        + '</div></div>';
    });
    h += '</div>';
    corps.innerHTML = h;
    var b = '<span class="msg" id="msg">' + L.length + ' ${T("photo(s) en mannequin virtuel")}'
      + (ESTIME ? ' · ${T("Studio :")} <b>' + dollars(ESTIME.total + dcPrix().total) + '</b>' : ' · ${T("Estimation du coût…")}') + '</span>'
      + '<button type="button" data-a="st-plan">${T("Retour aux traitements")}</button>'
      + '<button type="button" class="prim" data-a="st-lancer"' + (ESTIME ? '' : ' disabled') + '>${T("Lancer le Studio")}' + (ESTIME ? ' · ' + dollars(ESTIME.total + dcPrix().total) : '') + '</button>';
    pied.innerHTML = b;
  }
  /* (2026-12-20) L'ANGLE de la photo : la vue de côté reste de côté (la voie Free Prompt de The New Black). */
  var VUES = [['face', '${T("Vue de face")}'], ['trois_quarts', '${T("Vue de trois-quarts")}'], ['cote', '${T("Vue de côté")}'], ['dos', '${T("Vue de dos")}']];
  var PALIERS = [['standard', '${T("Standard (1K)")}'], ['pro', '${T("Pro (2K)")}'], ['ultra', '${T("Ultra (4K)")}']];
  var RAISONS = {
    mannequin: '${T("Sur mannequin : isoler le vêtement")}', fond_charge: '${T("Fond chargé : le rendre uni")}',
    deja_fond_blanc: '${T("Déjà sur fond blanc")}', fond_uni: '${T("Fond déjà uni")}', deja_plat: '${T("Déjà à plat")}',
    objet_fond: '${T("Fond à uniformiser")}', bijou_hd: '${T("Bijou ou accessoire : photo refaite en HD")}', role_detail: '${T("Photo de détail : gardée telle quelle")}',
    role_porte: '${T("Photo portée : gardée telle quelle")}', role_etiquette: '${T("Étiquette : gardée telle quelle")}',
    role_ecarter: '${T("Écartée")}',
    ensemble_mannequin: '${T("Ensemble sur mannequin : isoler toutes ses pièces")}', ensemble_fond: '${T("Ensemble, fond chargé : le rendre uni")}'
  };
  var CTRL = { resolution: '${T("Résolution")}', fond: '${T("Fond")}', cadrage: '${T("Cadrage")}', nettete: '${T("Netteté")}',
    couleur: '${T("Couleur fidèle")}', mannequin: '${T("Restes du mannequin")}', forme: '${T("Forme conservée")}', silhouette: '${T("Silhouette et proportions")}', bords: '${T("Bords")}',
    details: '${T("Détails")}', couleurVue: '${T("Couleur, au regard")}', vues: '${T("Couleur, d’après la vue de face")}', regard: '${T("Regard de l’IA")}', pixels: '${T("Mesure de l’image")}',
    ensemble: '${T("Pièces de l’ensemble")}', vue: '${T("Angle et nature de la pièce")}', motif: '${T("Motif fidèle")}', droit: '${T("Vêtement droit")}', plis: '${T("Repassage")}', anomalie: '${T("Personne crédible")}', integrite: '${T("Fidélité du bijou")}' };
  var SIGNE = { ok: '✓', att: '!', non: '✕' };
  function libDe(liste, v){ var l = v; liste.forEach(function(x){ if (x[0] === v) l = x[1]; }); return l; }
  function nb(n){ return String(n).replace('.', '${SEP_DEC()}'); }
  function mesure(c){
    var v = c.v || {};
    switch (c.cle) {
      case 'resolution': return v.l + ' × ' + v.h + ' px' + (c.r !== 'ok' ? ' · ${T("1 500 px conseillés pour le zoom")}' : '');
      case 'fond': return v.transparent ? '${T("Transparent")}' : nb(v.pct) + ' % ${T("uniforme")}';
      case 'cadrage': return v.vide ? '${T("Aucune pièce trouvée sur l’image")}' : (v.coupe ? '${T("La pièce touche le bord : elle est coupée")}' : '${T("La pièce occupe")} ' + v.h + ' % ${T("de la hauteur")}');
      case 'nettete': return c.r === 'ok' ? '${T("Aussi nette que l’original")}' : '${T("Moins nette que l’original")} (' + Math.round(v.ratio * 100) + ' %)';
      case 'couleur': if (v.doute) return '${T("Écart mesuré")} ' + v.teinte + '° · ${T("mesure à vérifier")}';
        return v.teinte == null ? '${T("Couleur reprise de l’original")}' : '${T("Écart de teinte")} ' + v.teinte + '°';
      case 'mannequin': return c.r === 'ok' ? '${T("Aucun reste détecté")}' : '${T("Reste visible")}' + (v.ou ? ' : ' + esc(v.ou) : '');
      case 'forme': return v.manque ? '${T("Partie manquante")}' + (v.ou ? ' : ' + esc(v.ou) : '') : (v.invente ? '${T("Élément ajouté qui n’existe pas")}' + (v.ou ? ' : ' + esc(v.ou) : '') : '${T("Silhouette conservée à")} ' + v.pct + ' %');
      case 'silhouette': return c.r === 'ok' ? (v.coupee ? '${T("Même forme, au regard de l’IA (l’original est coupé par le cadre)")}' : '${T("Mêmes proportions que l’original")}') : (v.ecart > 14 ? (v.etroit ? '${T("Plus étroite que l’original")}' : '${T("Plus large que l’original")}') + ' (' + v.ecart + ' %)' : (c.r === 'non' ? '${T("La pièce a été redessinée : côtés, longueur ou ourlet")}' : v.vu ? '${T("L’IA voit une différence de forme : comparez les deux photos")}' : '${T("Non mesurée : comparez les deux photos")}'));
      case 'ensemble': return v.n + ' / ' + v.total + ' ${T("pièces gardées")}' + (c.r === 'non' ? ' — ${T("une pièce a disparu")}' : '');
      case 'vue': return c.r === 'ok' ? '${T("Même angle, même pièce")}' : (v.nature ? '${T("La pièce a changé de nature (ex. : châle devenu gilet ou poncho)")}' : '${T("L’angle a changé : une partie a été inventée")}') + (v.ou ? ' : ' + esc(v.ou) : '');
      case 'motif': return '${T("Le motif a été redessiné (taille, contraste ou forme des motifs)")}' + (v.ou ? ' : ' + esc(v.ou) : '');
      case 'anomalie': return c.r === 'ok' ? '${T("Mains, visage et corps sans défaut")}' : '${T("Défaut sur la personne")}' + (v.ou ? ' : ' + esc(v.ou) : '');
      case 'droit': return c.r === 'ok' ? '${T("Droit, sans la pose du mannequin")}' : (c.r === 'non' ? (v.pose ? '${T("La pose du mannequin est restée")}' : '${T("Le vêtement est de travers")}') : '${T("Les deux côtés sont différents : regardez s’il est droit")}') + (v.ou ? ' : ' + esc(v.ou) : '');
      case 'plis': return c.r === 'ok' ? '${T("Tissu lisse")}' : '${T("Des plis sont restés")}';
      case 'bords': return c.r === 'ok' ? '${T("Nets, sans halo")}' : '${T("Halo ou reste de l’ancien fond")}';
      case 'details': return c.r === 'ok' ? '${T("Détails conservés")}' : '${T("Des détails ont disparu ou sont flous")}';
      case 'vues': return '${T("Accordée à la photo de face : vérifiez que c’est la bonne couleur")}';
      case 'couleurVue': return '${T("La couleur ou le motif paraît changé")}';
      case 'integrite': return '${T("Comparez avec l’original : pierres, contacts, espacements")}';
      case 'regard': return '${T("Non vérifié : l’IA n’a pas répondu")}';
      default: return '${T("Image illisible pour la mesure")}';
    }
  }
  function etatSt(p){
    var s = p.studio || {};
    if (s.etat === 'cours') return ['att', '${T("en cours…")}'];
    if (s.etat === 'echec') return s.choix === 'original' ? ['ok', '${T("original gardé")}'] : ['non', '${T("échec")}'];
    if (s.etat !== 'fait') return null;
    if (s.choix === 'original') return ['ok', '${T("original gardé")}'];
    if (s.choix === 'resultat') return ['ok', s.qc && s.qc.verdict !== 'ok' ? '${T("acceptée")}' : '${T("réussie")}' + (s.repris ? ' · ${T("refaite")}' : '')];
    var v = s.qc ? s.qc.verdict : 'att';
    return v === 'non' ? ['non', '${T("à refaire")}'] : ['att', '${T("à regarder")}'];
  }
  function nomPhoto(p){
    var g = (LOT.groupes || []).filter(function(x){ return x.id === p.groupe; })[0];
    var ens = g && g.ensemble && g.ensemble.pieces;
    return (g ? g.nom : '') + ' · ' + libDe(ROLES, p.role) + (ens ? ' · ' + (p.piece > 0 ? libPiece(ens, p.piece - 1) : '${T("Ensemble")}') : '');
  }
  function traitables(){ return LOT.photos.filter(function(p){ return p.role !== 'ecarter' && p.studio && p.studio.geste !== 'aucun'; }); }
  /* (2026-12-21, sa demande : « que la génération suive l'ordre ») LES PHOTOS DANS L'ORDRE DE L'ÉCRAN : pièce par pièce
     (l'ordre du regroupement), et dans une pièce d'ensemble, l'ensemble complet puis chaque pièce — comme vueStudio les
     dessine. Avant, LOT.photos (l'ordre d'importation) : la génération sautait d'une pièce à l'autre. */
  function ordreEcran(){
    var parG = {}, out = [];
    LOT.photos.forEach(function(p){ (parG[p.groupe] = parG[p.groupe] || []).push(p); });
    (LOT.groupes || []).forEach(function(g){
      var ph = parG[g.id] || [];
      if (g.ensemble && g.ensemble.pieces) ph = ph.slice().sort(function(a, b){ return ((a.piece || 0) - (b.piece || 0)) || (a.ordre - b.ordre); });
      out = out.concat(ph); delete parG[g.id];
    });
    LOT.photos.forEach(function(p){ if (out.indexOf(p) < 0) out.push(p); });   // une photo hors pièce : à la fin
    return out;
  }
  function aFaire(){ return ordreEcran().filter(function(p){ return p.role !== 'ecarter' && p.studio && p.studio.etat === 'a_faire'; }); }
  function aRegarder(){ return LOT.photos.filter(function(p){ return p.studio && (p.studio.etat === 'fait' || p.studio.etat === 'echec'); }); }
  function barreProg(){
    if (!PROG) return '';
    var pc = PROG.n ? Math.round(100 * PROG.i / PROG.n) : 0;
    var cr = PROG.cred ? ' · ' + PROG.cred.fait + ' ${T("crédit(s) utilisé(s)")}' + (PROG.cred.prevu ? ' ${T("sur ~")}' + PROG.cred.prevu + ' ${T("prévus")}' : '') : '';
    return '<div class="prog"><span class="pt">' + esc(PROG.quoi) + ' · ' + PROG.i + ' / ' + PROG.n + esc(cr) + '</span><div class="barre"><i style="width:' + pc + '%"></i></div></div>';
  }

  function vueStudio(){
    var G = LOT.groupes || [], st = LOT.studio || {};
    var parG = {}; LOT.photos.forEach(function(p){ if (p.role !== 'ecarter') (parG[p.groupe] = parG[p.groupe] || []).push(p); });
    var h = barreProg();
    var dis = OCCUPE ? ' disabled' : '';
    var co = OCCUPE ? '' : corrections();
    h += '<div class="st-opts">' + (co ? '<span class="corr">' + co + '</span>' : '<span style="flex:1;min-width:16rem">${T("Choisissez le traitement de chaque photo : le coût s’affiche avant.")}</span>')
      + '<label>${T("Fond :")} <select class="fant" id="st-fond"' + dis + '>' + opts([['blanc', '${T("Blanc")}'], ['clair', '${T("Clair, comme le Studio")}']], st.fond || 'blanc') + '</select></label>'
      + (LOT.photos.some(function(p){ return p.role !== 'ecarter' && p.studio && p.studio.geste === 'bijou'; }) ? '<label title="${T("Les photos d’une même pièce gardent toujours le même fond.")}">${T("Fond des bijoux :")} <select class="fant" id="st-fondbij"' + dis + '>' + szFondsBijou(st.fondBijou) + '</select></label>' : '')
      + ((ESTIME && ESTIME.decompo && ESTIME.decompo.groupes.length) || st.sansDecompo ? '<label title="${T("Chaque pièce isolée, puis réunie avec la photo portée dans l’image principale")}"><input type="checkbox" id="st-decompo"' + (st.sansDecompo ? '' : ' checked') + dis + '> ${T("Décomposer les ensembles")}</label>' : '')
      + '<button type="button" class="lien" data-a="st-propose"' + dis + '>${T("Reprendre les propositions")}</button>'
      + '<button type="button" class="lien" data-a="st-aucun"' + dis + '>${T("Aucun traitement")}</button></div>';
    h += '<div class="pieces" data-pages="ip-studio"' + (OCCUPE && EN_COURS ? ' data-pages-suivre="' + esc(EN_COURS) + '"' : '') + '>';
    G.forEach(function(g, i){
      var ph = parG[g.id] || [];
      if (!ph.length) return;
      /* (2026-12-22) « à traiter » = ce qui reste à payer : une photo déjà réussie n'y compte plus */
      var nEt = function(l){ return ph.filter(function(p){ return p.studio && l.indexOf(p.studio.etat) >= 0; }).length; };
      var nT = nEt(['a_faire']), nG = nEt(['fait', 'cours']), nE = nEt(['echec']);
      /* (2026-12-07) L'ENSEMBLE AU STUDIO : ses photos rangées — l'ensemble complet d'abord, puis chaque pièce —, chacune
         nommée sous l'image ; une pièce sans photo seule est signalée (la fiche d'ensemble en exige une). */
      var ens = g.ensemble && g.ensemble.pieces ? g.ensemble.pieces : null;
      if (ens) ph = ph.slice().sort(function(a, b){ return ((a.piece || 0) - (b.piece || 0)) || (a.ordre - b.ordre); });
      h += '<div class="piece"><div class="p-tete"><span class="p-num">' + (i + 1) + '</span><span class="nom-p" style="flex:1;min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + esc(g.nom) + '">' + esc(g.nom) + '</span>'
        + '<span class="p-cpt">' + (nT ? nT + ' ${T("à traiter")}' : nE ? nE + ' ${T("à reprendre")}' : nG ? nG + ' ${T("générée(s)")}' : '${T("telle quelle")}') + '</span></div>';
      if (ens) {
        /* (2026-12-28) une photo de l'ensemble complet montre toutes ses pièces : rien ne manque */
        var complet = ph.some(function(p){ return !(p.piece > 0) && ['face', 'porte', 'plat'].indexOf(p.role) >= 0; });
        var sansSeule = complet ? [] : ens.filter(function(x, k){ return !ph.some(function(p){ return p.piece === k + 1 && p.role !== 'etiquette'; }); });
        h += '<div class="p-ens st-ens"><span class="ens-t">${T("Ensemble")} · ' + ens.length + ' ${T("pièces")}</span>'
          + '<span class="ens-l">' + esc(ens.map(function(x){ return x.nom; }).join(' + ')) + '</span>'
          + (sansSeule.length ? '<span class="ens-m">' + esc(sansSeule.map(function(x){ return x.nom; }).join(', ')) + ' : ${T("photo manquante pour la fiche d’ensemble.")}</span>' : '')
          + '</div>';
      }
      h += '<div class="p-photos">';
      ph.forEach(function(p){
        var s = p.studio || {}, e = etatSt(p), fige = OCCUPE || s.etat === 'fait' || s.etat === 'cours';
        var u = (s.resultat && s.resultat.apercu) || VIGN[p.id] || p.apercu || '';
        var echec = s.etat === 'echec' && s.choix !== 'original' ? (MOTIFS[s.motif] || s.detail || s.motif || '') : '';
        var titre = 'n° ' + p.ordre + ' · ' + libDe(ROLES, p.role) + (RAISONS[s.raison] ? ' — ' + RAISONS[s.raison] : '') + (echec ? ' — ' + echec : '');
        h += '<div class="st-ph' + (s.geste === 'aucun' ? ' sans' : '') + '"><div class="ph-im" title="' + esc(titre) + '">' + (u ? '<img class="im" data-zph="' + esc(p.id) + '" data-zet="studio" src="' + esc(u) + '" alt="" loading="lazy">' : '<span class="im"></span>')
          + '<span class="ph-n">' + p.ordre + '</span>'
          + (s.geste === s.propose && s.geste !== 'aucun' && !e ? '<span class="pr">${T("Proposé")}</span>' : '')
          + (EN_COURS === p.id || s.etat === 'cours' ? pctHtml(p.id) : (e ? '<span class="ph-bd"><span class="' + e[0] + '">' + esc(e[1]) + '</span></span>' : ''))
          /* (2026-12-20) un résultat existe (ou a échoué) : le reprendre depuis l'original — un bouton rond SUR la photo */
          + ((s.etat === 'fait' || s.etat === 'echec') && !OCCUPE ? '<button type="button" class="st-rep" data-a="st-reprendre" data-strep="' + esc(p.id) + '" title="${T("Reprendre depuis l’original : retirer ce résultat et refaire la génération à partir de la photo d’origine")}" aria-label="${T("Reprendre depuis l’original")}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg></button>' : '') + '</div>'
          + (ens ? '<span class="st-pc">' + esc(p.piece > 0 ? libPiece(ens, p.piece - 1) : '${T("Ensemble complet")}') + '</span>' : '')
          + '<select class="fant" data-stg="' + esc(p.id) + '"' + (fige ? ' disabled' : '') + ' aria-label="${T("Traitement")}">' + opts(GESTES, s.geste) + '</select>'
          + (s.geste === 'humain' && s.mannequin ? '<span class="mq-r" title="' + esc(mqResume(s.mannequin)) + '">' + esc(mqResume(s.mannequin)) + '</span>' : '')
          + (s.geste === 'fantome' ? '<select class="fant" data-stv="' + esc(p.id) + '"' + (fige ? ' disabled' : '') + ' aria-label="${T("Angle de la photo")}" title="${T("L’angle de la photo d’origine : le vêtement isolé le garde")}">' + opts(VUES, s.vue || 'face') + '</select>' : '')
          + (s.geste === 'fantome' ? '<select class="fant" data-stp="' + esc(p.id) + '"' + (fige ? ' disabled' : '') + ' aria-label="${T("Qualité")}">' + opts(PALIERS, s.palier || 'standard') + '</select>' : '')
          + '</div>';
      });
      h += '</div></div>';
    });
    h += '</div>';
    corps.innerHTML = h;
    var n = aFaire().length, b = '<span class="msg" id="msg">';
    if (OCCUPE) b += esc((PROG && PROG.quoi) || '');
    else if (n && ESTIME) {
      b += n + ' ${T("photo(s) à traiter")} · <b>' + dollars(ESTIME.total + dcPrix().total) + '</b>' + (ESTIME.credits + dcPrix().credits ? ' (' + (ESTIME.credits + dcPrix().credits) + ' ${T("crédit(s) The New Black")})' : '') + (ESTIME.max > ESTIME.total + 0.0001 ? ' (${T("jusqu’à")} ' + dollars(ESTIME.max) + ' ${T("avec les reprises")})' : '')
        + ' · ${T("contrôle IA")} ~' + dollars(ESTIME.ia)
        + (ESTIME.budget && ESTIME.budget.actif && ESTIME.budget.restant != null ? ' · ${T("budget images restant")} ' + dollars(ESTIME.budget.restant) : '');
    } else if (n) b += '${T("Estimation du coût…")}';
    else b += aRegarder().length ? '${T("Tout est traité : passez au contrôle de qualité.")}' : '${T("Aucun traitement demandé.")}';
    b += '</span>';
    if (OCCUPE) b += '<button type="button" data-a="arreter">${T("Arrêter")}</button>';
    else {
      b += '<button type="button" data-a="accueil">${T("Lots")}</button><button type="button" data-a="rouvrir">${T("Rouvrir le regroupement")}</button>';
      if (aRegarder().length) b += '<button type="button" data-a="qc">${T("Contrôle de qualité")}</button>';
      if (n) b += '<button type="button" class="prim" data-a="st-lancer"' + (ESTIME ? '' : ' disabled') + '>${T("Lancer le Studio")}' + (ESTIME ? ' · ' + dollars(ESTIME.total + dcPrix().total) : '') + '</button>';
      else b += '<button type="button" class="prim" data-a="st-terminer">' + (traitables().length ? '${T("Terminer le Studio")}' : '${T("Continuer sans Studio")}') + '</button>';
    }
    pied.innerHTML = b;
  }

  /* (2026-12-22, sa demande : « voir deux rangées de vignettes à cette étape ») LA HAUTEUR DES PHOTOS SE MESURE : la plus
     grande qui laisse DEUX rangées de cartes dans la place réelle (écran, pied, barre du haut). Sous 6 rem, une photo ne se
     lit plus : on garde alors la grande taille. */
  window.szPagesAvant = window.szPagesAvant || {};
  window.szPagesAvant['ip-studio'] = function(c, els){
    c.style.removeProperty('--st-h');
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16, reste = 0, resteE = 0, im = 0;
    for (var i = 0; i < els.length; i++) {
      var ph = els[i].querySelectorAll('.st-ph');
      if (!ph.length) continue;
      var h0 = ph[0].getBoundingClientRect(), hz = ph[ph.length - 1].getBoundingClientRect();
      if (Math.abs(hz.top - h0.top) > 2) continue;                                // photos sur plusieurs lignes : carte haute
      im = ph[0].querySelector('.ph-im').getBoundingClientRect().height;
      var re = els[i].getBoundingClientRect().height - im;                         // une carte d ensemble porte une bande de plus
      if (els[i].querySelector('.st-ens')) resteE = Math.max(resteE, re); else reste = Math.max(reste, re);
    }
    if (!im) return;
    var ecart = parseFloat(getComputedStyle(c).rowGap) || 0;
    var cible = Math.floor((c.clientHeight - ecart - (resteE || reste) - (reste || resteE)) / 2 - 1);
    if (cible < im && cible >= 6 * rem) c.style.setProperty('--st-h', cible + 'px');
  };

  window.szPagesAvant['ip-fin'] = window.szPagesAvant['ip-studio'];

  function vueQualite(){
    var L = aRegarder();
    if (!L.length) { VUE_ST = 'plan'; vueStudio(); return; }
    var GE = groupesEns(), gSel = GE.filter(function(g){ return SEL_QC === 'ens:' + g.id; })[0] || null;
    if (!gSel && !L.some(function(p){ return p.id === SEL_QC; })) {
      var att = L.filter(function(p){ return !p.studio.choix; })[0];
      SEL_QC = (att || L[0]).id;
    }
    var sel = L.filter(function(p){ return p.id === SEL_QC; })[0] || L[0], s = sel.studio;
    var h = '<div class="qc"><div class="qc-g"><div class="qc-l" data-pages="ip-qc">';
    L.forEach(function(p){
      var e = etatSt(p) || ['att', ''];
      var u = (p.studio.resultat && p.studio.resultat.apercu) || VIGN[p.id] || p.apercu || '';
      h += '<button type="button" class="qc-it' + (p.id === SEL_QC ? ' sel' : '') + '" data-qcsel="' + esc(p.id) + '" title="' + esc(nomPhoto(p) + ' — ' + e[1]) + '">' + (u ? '<img src="' + esc(u) + '" alt="">' : '<span class="im0"></span>')
        + '<span class="n">' + p.ordre + ' · ' + esc(nomPhoto(p)) + '</span><span class="pt ' + e[0] + '" aria-label="' + esc(e[1]) + '"></span></button>';
    });
    GE.forEach(function(g){ var d = g.decompo || {}, u = (d.montage && d.montage.url) || '';
      h += '<button type="button" class="qc-it' + (g === gSel ? ' sel' : '') + '" data-qcsel="ens:' + esc(g.id) + '">' + (u ? '<img src="' + esc(u) + '" alt="">' : '<span class="im0"></span>') + '<span class="n">${T("Image de l’ensemble")} · ' + esc(g.nom) + '</span></button>'; });
    var co = OCCUPE ? '' : corrections(); if (co) co = '<div class="corr">' + co + '</div>';
    if (gSel) h += '</div></div><div class="qc-c">' + barreProg() + co + vueEnsQc(gSel) + '</div></div>';
    else {
    var iSel = L.indexOf(sel), prec = L[iSel - 1], suiv = L[iSel + 1];
    h += '</div></div><div class="qc-c">' + barreProg() + co + '<div class="qc-t"><h2 title="' + esc(nomPhoto(sel)) + '">' + esc(nomPhoto(sel)) + '</h2>'
      + '<span class="tr">' + esc(libDe(GESTES, s.geste)) + (s.geste === 'fantome' ? ' · ' + esc(libDe(PALIERS, s.palierFait || s.palier)) : '') + (s.repris ? ' · ${T("refaite automatiquement après un premier refus")}' : '') + '</span>'
      + '<span class="qc-nav"><button type="button"' + (prec ? ' data-qcsel="' + esc(prec.id) + '"' : ' disabled') + '>‹ ${T("Précédente")}</button>' + (iSel + 1) + ' / ' + L.length
      + '<button type="button"' + (suiv ? ' data-qcsel="' + esc(suiv.id) + '"' : ' disabled') + '>${T("Suivante")} ›</button></span></div>'
      + '<div class="qc-av"><div class="cadre"><span class="lb">${T("Avant")}</span>' + ((VIGN[sel.id] || sel.apercu) ? '<img data-zph="' + esc(sel.id) + '" data-zet="qc" src="' + esc(VIGN[sel.id] || sel.apercu) + '" alt="${T("Avant (votre photo)")}">' : '') + '</div>'
      + '<div class="cadre blanc"><span class="lb">${T("Après")}</span>' + (s.resultat && s.resultat.apercu ? '<img data-zph="' + esc(sel.id) + '" data-zet="qc" src="' + esc(s.resultat.apercu) + '" alt="${T("Après (Studio)")}">' : '<span style="color:#5a6574;font-size:.85rem">' + (s.choix === 'original' ? '${T("Original gardé")}' : esc(MOTIFS[s.motif] || s.detail || '${T("Aucun résultat")}')) + '</span>') + '</div></div></div>';
    var C = (s.qc && s.qc.controles) || [], eS = etatSt(sel) || ['att', ''];
    var bons = C.filter(function(c){ return c.r === 'ok'; }), autres = C.filter(function(c){ return c.r !== 'ok'; });
    var ctl = function(c){ return '<div class="ctl"><span class="sg ' + c.r + '">' + SIGNE[c.r] + '</span><span><span class="lbc">' + esc(CTRL[c.cle] || c.cle) + '</span><br><span class="ms">' + mesure(c) + '</span></span></div>'; };
    h += '<div class="qc-r"><div class="verdict ' + eS[0] + '">' + esc(eS[1]) + (C.length ? '<span class="cpt">' + bons.length + ' / ' + C.length + ' ${T("contrôles réussis")}</span>' : '') + '</div>';
    autres.forEach(function(c){ h += ctl(c); });
    if (s.qc && s.qc.resume) h += '<div class="ms" style="font-size:.8rem;color:var(--tx2)">« ' + esc(s.qc.resume) + ' »</div>';
    if (s.repriseRatee) h += '<div style="font-size:.78rem;color:var(--tx-att)">${T("La reprise automatique a échoué :")} ' + esc(MOTIFS[s.repriseRatee] || s.repriseRatee) + '</div>';
    if (bons.length) h += '<details class="qc-ok"' + (autres.length ? '' : ' open') + '><summary>✓ ' + bons.map(function(c){ return esc(CTRL[c.cle] || c.cle); }).join(' · ') + '</summary>' + bons.map(ctl).join('') + '</details>';
    h += '<div class="qc-act">';
    if (!OCCUPE) {
      var v = s.qc ? s.qc.verdict : '';
      var i = ['standard', 'pro', 'ultra'].indexOf(s.palierFait || s.palier || 'standard');
      var sup = s.geste === 'fantome' && i < 2 ? ['standard', 'pro', 'ultra'][i + 1] : '';
      if (s.resultat && s.choix !== 'resultat') h += '<button type="button" class="prim" data-qc="accepter">' + (v === 'non' ? '${T("Accepter quand même")}' : '${T("Accepter")}') + '</button>';
      if (s.choix === 'resultat') h += '<button type="button" class="lien" data-qc="annuler">${T("Revenir sur ma décision")}</button>';
      h += '<div class="ligne">';
      if (sup) h += '<button type="button" data-qc="refaire" data-palier="' + sup + '">${T("Refaire en")} ' + esc(libDe(PALIERS, sup).split(' ')[0]) + '</button>';
      else h += '<button type="button" data-qc="refaire">${T("Refaire")}</button>';
      if (s.choix !== 'original') h += '<button type="button" data-qc="original">${T("Garder l’original")}</button>';
      h += '</div>';
    }
    h += '</div></div></div>';
    }
    corps.innerHTML = h;
    var n = L.filter(function(p){ return !p.studio.choix; }).length;
    var b = '<span class="msg" id="msg">' + L.length + ' ${T("photo(s) traitée(s)")} · ' + (n ? '<span style="color:var(--tx-att)">' + n + ' ${T("à décider")}</span>' : '${T("toutes décidées")}')
      + (LOT.coutStudio ? ' · ${T("Studio")} ' + dollars(LOT.coutStudio) : '') + '</span>';
    if (OCCUPE) b += '<button type="button" data-a="arreter">${T("Arrêter")}</button>';
    else {
      var nT = L.filter(function(p){ return !p.studio.choix && p.studio.resultat; }).length;
      b += '<button type="button" data-a="st-plan">${T("Retour au Studio")}</button>';
      if (aFaire().length) b += '<button type="button" data-a="st-plan">${T("Photos encore à traiter")} (' + aFaire().length + ')</button>';
      if (nT) b += '<button type="button" class="prim" data-a="qc-tout" title="${T("Accepter toutes les photos en attente")}">${T("Tout accepter")} (' + nT + ')</button>';
      b += '<button type="button"' + (nT ? '' : ' class="prim"') + ' data-a="st-terminer"' + (n || aFaire().length ? ' disabled' : '') + '>${T("Terminer le Studio")}</button>';
    }
    pied.innerHTML = b;
  }

  /* (2026-12-27, sa demande : « cet écran serait à améliorer ») UNE PHRASE sur un écran vide : le bilan en chiffres, puis chaque
     pièce avec les photos RETENUES, à vérifier d un coup d œil avant les fiches. Un clic agrandit (avant / après). */
  function vueFin(){
    var L = aRegarder(), res = L.filter(function(p){ return p.studio.choix === 'resultat'; }).length, parG = {};
    LOT.photos.forEach(function(p){ if (p.role !== 'ecarter') (parG[p.groupe] = parG[p.groupe] || []).push(p); });
    var G = (LOT.groupes || []).filter(function(g){ return (parG[g.id] || []).length; });
    var chiffre = function(n, l){ return '<span class="fin-c"><b>' + n + '</b>' + l + '</span>'; };
    var h = '<div class="fige fin-t"><span class="fin-m"><b>${T("Studio terminé.")}</b> ${T("Vérifiez vos photos, puis construisez les fiches.")}</span>'
      + chiffre(G.length, '${T("pièce(s)")}') + chiffre(res, '${T("photo(s) traitée(s)")}')
      + (L.length - res ? chiffre(L.length - res, '${T("original(aux) gardé(s)")}') : '')
      + (LOT.coutStudio ? chiffre(dollars(LOT.coutStudio), '${T("coût du Studio")}') : '') + '</div>';
    h += '<div class="pieces" data-pages="ip-fin">';
    G.forEach(function(g, i){
      var ph = parG[g.id].slice().sort(function(x, y){ return ((x.piece || 0) - (y.piece || 0)) || (x.ordre - y.ordre); });
      h += '<div class="piece"><div class="p-tete"><span class="p-num">' + (i + 1) + '</span><span class="fin-n" title="' + esc(g.nom) + '">' + esc(g.nom) + '</span><span class="p-cpt">' + ph.length + ' ' + (ph.length > 1 ? '${T("photos")}' : '${T("photo")}') + '</span></div><div class="p-photos">';
      ph.forEach(function(p){
        var s = p.studio || {}, traite = s.choix === 'resultat' && s.resultat, u = (traite && s.resultat.apercu) || VIGN[p.id] || p.apercu || '';
        h += '<div class="st-ph"><div class="ph-im">' + (u ? '<img class="im" data-zph="' + esc(p.id) + '" data-zet="studio" src="' + esc(u) + '" alt="' + esc(nomPhoto(p)) + '" loading="lazy">' : '<span class="im"></span>')
          + '<span class="ph-n">' + p.ordre + '</span>' + (traite ? '' : '<span class="ph-bd"><span>${T("Original gardé")}</span></span>') + '</div><span class="fin-r">' + esc(libDe(ROLES, p.role)) + '</span></div>';
      });
      h += '</div></div>';
    });
    corps.innerHTML = h + '</div>';
    pied.innerHTML = '<span class="msg" id="msg"></span><button type="button" data-a="accueil">${T("Lots")}</button><button type="button" data-a="st-rouvrir">${T("Rouvrir le Studio")}</button>' + btnFinition() + btnDroites()
      + '<button type="button" class="prim" data-a="fiches">${T("Construire les fiches")}</button>';
  }


  // ══ LOT 3 : LA FICHE CONSTRUITE ══
  var CTRL_F = { photo: '${T("Photo principale")}', rangees: '${T("Photos déposées")}', vues: '${T("Dos et détails")}', nom: '${T("Nom")}',
    categorie: '${T("Catégorie")}', description: '${T("Description")}', composition: '${T("Composition")}', entretien: '${T("Entretien")}',
    prix: '${T("Prix et coût")}', tailles: '${T("Tailles")}', stock: '${T("Stock")}', entrepot: '${T("Entrepôt")}', couleur: '${T("Couleur")}',
    poids: '${T("Poids")}', ensemble: '${T("Ensemble")}', cabine: '${T("Cabine d’essayage")}', doublon: '${T("Doublon")}' };
  var SRC_F = { photos: '${T("d’après les photos")}', etiquette: '${T("lu sur l’étiquette")}', lot: '${T("demandé pour le lot")}',
    taille_unique: '${T("taille unique")}', estime: '${T("estimé, à vérifier")}', categorie: '${T("défaut de la catégorie")}', saisi: '${T("saisi")}',
    defaut: '${T("par défaut")}', tissu: '${T("proposé d’après le tissu")}', composition: '${T("proposé d’après la composition")}', prudent: '${T("proposé, tissu non reconnu")}' };
  var TONS = [['chaleureux', '${T("Chaleureux")}'], ['sobre', '${T("Sobre")}'], ['court', '${T("Court")}']];
  function anglais(){ return document.documentElement.lang === 'en'; }
  function fiches(){ return (LOT && LOT.fiches) || {}; }
  function ordreFiches(){ return (LOT.groupes || []).map(function(g){ return g.id; }).filter(function(id){ return fiches()[id]; }); }
  function nomPieceF(id){ var g = (LOT.groupes || []).filter(function(x){ return x.id === id; })[0]; var f = fiches()[id]; return (f && f.nom) || (g && g.nom) || '${T("Pièce")}'; }
  function etatDe(id){ return (FI && FI.etat && FI.etat[id]) || { controles: [], note: { pct: 0, bloquants: 0, avertissements: 0 }, photos: [], etiquettes: [] }; }
  function famille(cat){ return cat === 'accessoires' ? 'accessoires' : (cat === 'chaussures' ? 'chaussures' : 'vetements'); }
  function aRediger(){ return ordreFiches().filter(function(id){ var f = fiches()[id]; return f.creer !== false && !f.redigee; }); }
  function prixTxt(n){ return n > 0 ? nb((Math.round(n * 100) / 100).toFixed(2)) : ''; }
  function mesureF(c, f){
    var v = c.v || {};
    switch (c.cle) {
      case 'photo':
        if (v.quoi === 'aucune') return '${T("Aucune photo gardée pour cette pièce")}';
        if (v.quoi === 'pas_rangee') return '${T("La photo n’est pas encore déposée dans le stockage : rouvrez la Photothèque, puis revenez.")}';
        if (v.quoi === 'qc_refusee') return '${T("Refusée au contrôle de qualité, acceptée quand même")}';
        return v.studio ? (v.qc === 'att' ? '${T("Traitée au Studio, à regarder")}' : '${T("Traitée au Studio, contrôle de qualité réussi")}') : '${T("Votre photo d’origine")}';
      case 'rangees': return v.n + ' ${T("photo(s) pas encore déposée(s) : laissée(s) de côté")}';
      case 'vues':
        if (v.n <= 1) return '${T("Une seule photo : le client aime voir le dos et un détail")}';
        return v.n + ' ${T("photos")}' + (v.dos ? ' · ${T("dos compris")}' : ' · ${T("sans photo de dos")}');
      case 'ensemble':
        if ((v.sans || []).length) return '${T("Sans photo seule :")} ' + esc(v.sans.join(', ')) + ' — ${T("sera créée comme une pièce simple")}';
        return v.n + ' ${T("pièces vendues ensemble :")} ' + esc((v.noms || []).join(', '));
      case 'nom': return v.quoi === 'vide' ? '${T("À écrire, ou à rédiger d’après les photos")}' : v.n + ' ${T("caractères")}';
      case 'categorie': return c.r === 'ok' ? esc(libCat(v.cat)) : '${T("À choisir")}';
      case 'description':
        if (v.quoi === 'vide') return '${T("À rédiger")}';
        if (v.quoi === 'fibre_sans_composition') return '${T("Nomme une fibre")} (« ' + esc((v.mots || []).join(', ')) + ' ») : ${T("la loi exige alors la composition confirmée")}';
        if (v.quoi === 'fibre_contredite') return '${T("Nomme une fibre absente de la composition :")} ' + esc((v.mots || []).join(', '));
        if (v.quoi === 'anglicismes') return '${T("Anglicisme :")} ' + esc((v.mots || []).join(', '));
        if (v.quoi === 'courte') return v.n + ' ${T("mots : un peu courte")}';
        return v.n + ' ${T("mots")}' + (v.redigee ? ' · ${T("rédigée d’après les photos, à relire")}' : '');
      case 'composition':
        if (v.quoi === 'a_confirmer') return '${T("Lue sur l’étiquette : un clic pour confirmer")}';
        if (v.quoi === 'illisible') return '${T("Étiquette photographiée, mais composition illisible : à saisir")}';
        if (v.quoi === 'sans_etiquette') return '${T("Aucune photo d’étiquette : à saisir si vous la connaissez — jamais devinée")}';
        if (v.source === 'defaut') return '${T("Fibres mixtes par défaut : à préciser si vous connaissez la vraie composition")}';
        return v.source === 'etiquette' ? '${T("Lue sur l’étiquette, confirmée")}' : '${T("Saisie")}';
      case 'entretien': return c.r === 'ok' ? v.n + ' ${T("consigne(s)")}' + (v.source === 'etiquette' ? ' · ${T("lues sur l’étiquette")}' : (v.source !== 'saisi' && SRC_F[v.source] ? ' · ' + SRC_F[v.source] : '')) : '${T("Aucune consigne : ajoutez-les si vous les connaissez")}';
      case 'prix':
        if (c.r === 'non') return '${T("Une photo ne les connaît pas : à saisir")}' + (v.prix ? ' (${T("coût")})' : (v.cout ? ' (${T("prix")})' : ''));
        if (v.quoi === 'sous_cout') return '${T("Le prix ne dépasse pas le coût")}';
        return '${T("Marge")} ' + v.marge + ' %';
      case 'tailles': return c.r === 'ok' ? esc((v.tailles || []).join(', ')) : (v.quoi === 'inconnues' ? '${T("Inconnues de la boutique :")} ' + esc((v.tailles || []).join(', ')) : '${T("À choisir")}');
      case 'stock': return c.r === 'ok' ? v.n + ' ${T("pièce(s)")}' : '${T("Aucune quantité")}';
      case 'entrepot': return c.r === 'ok' ? '' : '${T("À choisir : le stock de la boutique est rangé par entrepôt")}';
      case 'couleur': return c.r === 'non' ? '${T("À choisir")}' : (v.quoi === 'nouvelle' ? '${T("Nouvelle couleur pour la boutique :")} ' + esc(v.couleur) : esc(v.couleur));
      case 'poids': return c.r === 'non' ? '${T("À saisir")}' : v.g + ' g' + (SRC_F[v.source] && v.source !== 'saisi' ? ' · ' + SRC_F[v.source] : '');
      case 'cabine': return '${T("Préparée juste après la création, si la case reste cochée")}';
      case 'doublon': return c.r === 'ok' ? '${T("Aucun produit semblable dans la boutique")}' : '${T("Semblable à")} « ' + esc(v.nom) + ' »' + (v.sku ? ' (' + esc(v.sku) + ')' : '');
      default: return '';
    }
  }
  function libCat(k){ var l = k; ((FI && FI.ref && FI.ref.categories) || []).forEach(function(c){ if (c.cle === k) l = c.libelle; }); return l; }
  function srcF(f, k, vide){
    if (vide) return '<span class="fs att">· ${T("à remplir")}</span>';
    var s = f.sources && f.sources[k];
    return s && SRC_F[s] ? '<span class="fs">· ' + SRC_F[s] + '</span>' : '';
  }
  function champF(lib, f, k, vide, inner, cl){ return '<label class="fc' + (cl ? ' ' + cl : '') + '"><span>' + lib + ' ' + srcF(f, k, vide) + '</span>' + inner + '</label>'; }

  /* (2026-12-27, sa demande : « avec les petites photos et surtout chaque groupe de vêtements peut avoir des tailles
     différentes ») LES RÉPONSES COMMUNES en haut, puis UNE CARTE PAR PIÈCE. Un champ vide d une pièce prend la réponse
     commune (montrée en gris) ; un champ rempli est à elle. QB = la saisie en cours, gardée si l écran se redessine. */
  var QB = null;
  function qBrouillon(){ if (!QB || QB.lot !== LOT.id) QB = { lot: LOT.id, q: Object.assign({}, LOT.questions || {}), p: {} }; return QB; }
  function qPieces(){ return ordreFiches().filter(function(id){ var f = fiches()[id]; return f.creer !== false && !f.produitId; }); }
  function qPropres(f){ return !!f.qteT && Object.keys(f.qteT).length > 0; }
  function qUnie(f){ if (f.qte != null || qPropres(f)) return f.qte; var v = Object.keys(f.stock || {}).map(function(k){ return f.stock[k]; }); return v.length && v.every(function(x){ return x === v[0]; }) ? v[0] : null; }
  // la quantité propre à CHAQUE taille : la saisie en cours, sinon celle de la fiche (« '' » = celle de la pièce)
  function qParTaille(id){
    var f = fiches()[id], base = qPropres(f) ? f.qteT : (f.saisi.stock && qUnie(f) == null ? f.stock || {} : {});
    return Object.assign({}, base, (qBrouillon().p[id] || {}).stockT || {});
  }
  /* (2026-12-27, sa demande : « des vêtements que je dois placer en TU ») la taille unique se choisit pour TOUTE pièce ;
     elle exclut les autres tailles, et inversement. */
  // (2026-12-27) les tailles de la SECTION de la pièce (Configuration › Tailles) ; sans section : toutes
  function taillesSection(ref, cat){ return (cat && ref.taillesPar && ref.taillesPar[cat]) || ref.tailles || []; }
  function taillesFamille(ref, fam){
    var v = {}; ordreFiches().forEach(function(id){ var c = fiches()[id].categorie; if (famille(c) === fam) taillesSection(ref, c).forEach(function(t){ v[t] = 1; }); });
    return Object.keys(v).length ? ref.tailles.filter(function(t){ return v[t]; }) : ref.tailles;
  }
  function estTU(t){ return /^(tu|os|unique|taille unique|one size)$/i.test(String(t || '')); }
  function basculerTaille(l, t){
    var i = l.indexOf(t);
    if (i >= 0) return l.filter(function(x){ return x !== t; });
    return estTU(t) ? [t] : l.filter(function(x){ return !estTU(x); }).concat([t]);
  }
  function qAUne(v){ return v != null && String(v).trim() !== ''; }
  function qTailles(id){ var s = qSien(id, 'tailles'); return s.length ? s : qCommun(id, 'tailles'); }
  function qSien(id, k){
    var d = (qBrouillon().p[id] || {})[k], f = fiches()[id];
    if (d !== undefined) return d;
    if (!f.saisi[k]) return k === 'tailles' ? [] : '';
    if (k === 'tailles') return f.tailles || [];
    if (k === 'stock') { var n = qUnie(f); return n == null ? '' : String(n); }
    return prixTxt(f[k]);
  }
  function qCommun(id, k){
    var q = qBrouillon().q, fam = famille(fiches()[id].categorie);
    if (k === 'tailles') return fam === 'accessoires' ? ['TU'] : (fam === 'chaussures' ? q.taillesChaussures : q.taillesVetements) || [];
    if (k === 'stock') return fam === 'accessoires' && q.stockAccessoires != null && q.stockAccessoires !== '' ? String(q.stockAccessoires) : (q.stock != null ? String(q.stock) : '');
    return typeof q[k] === 'string' ? q[k] : prixTxt(q[k]);
  }
  function qManque(id){
    var m = [];
    if (!qSien(id, 'tailles').length && !qCommun(id, 'tailles').length) m.push('${T("tailles")}');
    var T = qParTaille(id), lt = qTailles(id);
    if (!qSien(id, 'stock') && !qCommun(id, 'stock') && !(lt.length && lt.every(function(x){ return qAUne(T[x]); }))) m.push('${T("quantité")}');
    if (!qSien(id, 'prix') && !qCommun(id, 'prix')) m.push('${T("prix")}');
    if (!qSien(id, 'cout') && !qCommun(id, 'cout')) m.push('${T("coût")}');
    return m;
  }
  // la taille des cartes et le bloc commun replié : gardés sur ce poste
  var QZ = [.75, .82, .9, 1, 1.15, 1.35];
  function qGarde(k, v){ try { if (v === undefined) return localStorage.getItem('sz_ip_' + k); localStorage.setItem('sz_ip_' + k, String(v)); } catch (e) {} return null; }
  function qNiveau(){ var v = qGarde('tuiles'), n = v === null ? 2 : parseInt(v, 10); return n >= 0 && n < QZ.length ? n : 2; }
  function qZoom(pas){
    var n = Math.max(0, Math.min(QZ.length - 1, qNiveau() + pas)); if (pas) qGarde('tuiles', n);
    var c = document.querySelector('.qp-l'); if (c) c.style.setProperty('--qz', QZ[n]);
    [['q-moins', 0], ['q-plus', QZ.length - 1]].forEach(function(x){ var e = document.querySelector('[data-a="' + x[0] + '"]'); if (e) e.disabled = n === x[1]; });
    if (pas && window.szPagesTout) window.szPagesTout();
  }
  function qResume(){
    var q = qBrouillon().q, l = (q.taillesVetements || []).concat(q.taillesChaussures || []), r = [];
    if (l.length) r.push(l.join(', '));
    [['stock', '${T("Quantité")}'], ['prix', '${T("Prix de vente")}'], ['cout', '${T("Coût")}'], ['marque', '${T("Marque")}']].forEach(function(x){ if (q[x[0]] != null && q[x[0]] !== '') r.push(x[1] + ' ' + q[x[0]]); });
    return r.join(' · ') || '${T("Rien de commun pour l’instant.")}';
  }
  function qPlier(){
    var c = document.querySelector('.qc-com'); if (!c) return;
    var p = !c.classList.contains('plie'); c.classList.toggle('plie', p); qGarde('commun', p ? 1 : 0);
    var b = c.querySelector('[data-a="q-plier"]'); b.textContent = p ? '${T("Ouvrir")}' : '${T("Réduire")}'; b.setAttribute('aria-expanded', p ? 'false' : 'true');
    c.querySelector('.qc-re').textContent = qResume();
    if (window.szPagesTout) window.szPagesTout();
  }
  // met à jour les cartes SANS les redessiner : la frappe en cours garde son curseur
  function qMaj(){
    var pretes = 0, L = qPieces();
    L.forEach(function(id){
      var c = document.querySelector('[data-qp="' + id + '"]'); if (!c) return;
      var s = qSien(id, 'tailles'), sien = s.length > 0, l = sien ? s : qCommun(id, 'tailles');
      c.querySelectorAll('[data-qpt]').forEach(function(x){
        var on = l.indexOf(x.getAttribute('data-v')) >= 0;
        x.className = 'chip' + (on ? (sien ? ' on' : ' com') : ''); x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      c.querySelectorAll('[data-qpk]').forEach(function(x){ var k = x.getAttribute('data-qpk'); x.placeholder = qCommun(id, k) || '—'; });
      // une case par taille choisie ; la rangée n est réécrite que si les tailles changent (le curseur reste en place)
      var z = c.querySelector('.qp-s'), T = qParTaille(id), cle = l.join('|');
      if (z && z.getAttribute('data-l') !== cle) {
        z.setAttribute('data-l', cle);
        z.innerHTML = l.length ? '<span>${T("Quantité par taille")}</span>' + l.map(function(x){
          return '<label><span>' + esc(x) + '</span><input type="text" inputmode="numeric" maxlength="4" data-qps="' + esc(x) + '" value="' + (qAUne(T[x]) ? esc(T[x]) : '') + '"></label>';
        }).join('') : '<span>${T("Choisissez les tailles pour entrer la quantité de chacune.")}</span>';
      }
      if (z) z.querySelectorAll('[data-qps]').forEach(function(x){ x.placeholder = qSien(id, 'stock') || qCommun(id, 'stock') || '—'; });
      var m = qManque(id), e = c.querySelector('.qp-e');
      e.className = 'qp-e ' + (m.length ? 'att' : 'ok'); e.textContent = m.length ? m.length + ' ${T("à remplir")}' : '✓ ${T("Complète")}'; e.title = m.length ? '${T("Manque :")} ' + m.join(', ') : '';
      if (!m.length) pretes++;
    });
    var r = document.getElementById('qp-r'); if (r) r.textContent = pretes + ' / ' + L.length + ' ${T("pièce(s) complète(s)")}';
  }

  function vueQuestions(){
    var B = qBrouillon(), q = B.q, ref = (FI && FI.ref) || { tailles: [], genres: [], entrepots: [] }, L = qPieces();
    var fam = {}; ordreFiches().forEach(function(id){ fam[famille(fiches()[id].categorie)] = 1; });
    var val = function(v){ return v == null ? '' : esc(String(v)); }, valP = function(v){ return typeof v === 'string' ? esc(v) : prixTxt(v); };
    var chips = function(attr, on, liste){
      return '<div class="chips">' + liste.map(function(t){
        var o = on.indexOf(t) >= 0;
        return '<button type="button" class="chip' + (o ? ' on' : '') + '" ' + attr + ' data-v="' + esc(t) + '"' + (estTU(t) ? ' title="${T("Taille unique")}"' : '') + ' aria-pressed="' + o + '">' + esc(t) + '</button>';
      }).join('') + '</div>';
    };
    var champ = function(id, lib, v, mode, ex){ return '<label class="q"><span class="t">' + lib + '</span><input type="text"' + (mode ? ' inputmode="' + mode + '"' : ' maxlength="60"') + ' id="' + id + '" value="' + v + '"' + (ex ? ' placeholder="' + ex + '"' : '') + '></label>'; };
    var plie = qGarde('commun') === '1';
    var h = barreProg() + '<div class="qc-com' + (plie ? ' plie' : '') + '"><div class="qp-h"><b>${T("Pour toutes les pièces")}</b><span class="qc-re">' + esc(qResume()) + '</span>' + (plie ? '' : '<span>${T("Seulement ce qui est pareil partout.")}</span>') + '<button type="button" class="lien" data-a="q-plier" aria-expanded="' + !plie + '">' + (plie ? '${T("Ouvrir")}' : '${T("Réduire")}') + '</button></div><div class="qs">';
    if (fam.vetements || !fam.chaussures) h += '<div class="q large"><span class="t">${T("Tailles des vêtements")}</span>' + chips('data-qt="taillesVetements"', q.taillesVetements || [], taillesFamille(ref, 'vetements')) + '</div>';
    if (fam.chaussures) h += '<div class="q large"><span class="t">${T("Tailles des chaussures")}</span>' + chips('data-qt="taillesChaussures"', q.taillesChaussures || [], taillesFamille(ref, 'chaussures')) + '</div>';
    h += champ('q-stock', '${T("Quantité par taille")}', val(q.stock), 'numeric', '${T("ex. 2")}');
    if (fam.accessoires) h += champ('q-stockacc', '${T("Quantité par bijou ou accessoire")}', val(q.stockAccessoires), 'numeric', '${T("ex. 1")}');
    h += champ('q-prix', '${T("Prix de vente")}', valP(q.prix), 'decimal', '${T("ex. 89,00")}') + champ('q-cout', '${T("Coût")}', valP(q.cout), 'decimal', '${T("ex. 32,00")}');
    h += champ('q-marque', '${T("Marque")}', esc(q.marque || ''), '');
    h += '<label class="q"><span class="t">${T("Genre")}</span><select id="q-genre">' + opts(ref.genres.map(function(g){ return [g.cle, g.libelle]; }), q.genre || 'femme') + '</select></label>';
    if (ref.entrepots.length) h += '<label class="q"><span class="t">${T("Entrepôt")}</span><select id="q-entrepot"><option value="">—</option>' + opts(ref.entrepots.map(function(w){ return [w.id, w.nom]; }), q.entrepot || '') + '</select></label>';
    h += '<label class="q"><span class="t">${T("Ton de la description")}</span><select id="q-ton">' + opts(TONS, q.ton || 'chaleureux') + '</select></label></div></div>';
    h += '<div class="qp-h"><b>${T("Pièce par pièce")}</b><span>${T("Un champ vide prend la réponse commune, montrée en gris.")}</span><span id="qp-r"></span><span class="qp-z">${T("Taille des cartes")} <button type="button" data-a="q-moins" title="${T("Réduire les cartes")}" aria-label="${T("Réduire les cartes")}">−</button><button type="button" data-a="q-plus" title="${T("Agrandir les cartes")}" aria-label="${T("Agrandir les cartes")}">+</button></span></div><div class="qp-l" data-pages="ip-questions">';
    L.forEach(function(id){
      var ph = LOT.photos.filter(function(p){ return p.groupe === id && p.role !== 'ecarter'; }).sort(function(x, y){ return x.ordre - y.ordre; });
      h += '<div class="qp" data-qp="' + esc(id) + '"><div class="qp-p">';
      ph.slice(0, 3).forEach(function(p){
        var s = p.studio || {}, u = (s.choix === 'resultat' && s.resultat && s.resultat.apercu) || VIGN[p.id] || p.apercu || '';
        if (u) h += '<img data-zph="' + esc(p.id) + '" data-zet="studio" src="' + esc(u) + '" alt="' + esc(nomPhoto(p)) + '" loading="lazy">';
      });
      h += '</div><div class="qp-d"><div class="qp-t"><span class="p-num">' + (ordreFiches().indexOf(id) + 1) + '</span><span class="fin-n" title="' + esc(nomPieceF(id)) + '">' + esc(nomPieceF(id)) + '</span><span class="qp-e"></span></div>';
      // celles de la section, et celles que la pièce a déjà
      var deja = (fiches()[id].tailles || []), offre = taillesSection(ref, fiches()[id].categorie);
      offre = ref.tailles.filter(function(t){ return offre.indexOf(t) >= 0 || deja.indexOf(t) >= 0; });
      var acc = famille(fiches()[id].categorie) === 'accessoires' && !offre.some(function(t){ return !estTU(t); });
      h += acc ? '<div class="qp-u">${T("Taille unique")}</div>' : chips('data-qpt="1"', [], offre);
      if (!acc) h += '<div class="qp-s"></div>';
      h += '<div class="qp-c">' + [['stock', acc ? '${T("Quantité")}' : '${T("Même quantité partout")}', 'numeric'], ['prix', '${T("Prix de vente")}', 'decimal'], ['cout', '${T("Coût")}', 'decimal']].map(function(c){
        return '<label><span>' + c[1] + '</span><input type="text" inputmode="' + c[2] + '" data-qpk="' + c[0] + '" value="' + esc(qSien(id, c[0])) + '"></label>';
      }).join('') + '</div></div></div>';
    });
    corps.innerHTML = h + '</div>';
    qZoom(0); qMaj();
    var n = aRediger().length, est = n * ((FI && FI.estimeParFiche) || 0.03);
    var b = '<span class="msg" id="msg">' + (OCCUPE ? esc((PROG && PROG.quoi) || '') : (n ? n + ' ${T("fiche(s) à rédiger")} · ~' + dollars(est) : '')) + '</span>';
    if (OCCUPE) b += '<button type="button" data-a="arreter">${T("Arrêter")}</button>';
    else {
      b += '<button type="button" data-a="accueil">${T("Lots")}</button>';
      if ((LOT.questions || {}).repondu) b += '<button type="button" data-a="f-fiche">${T("Retour aux fiches")}</button>';
      b += '<button type="button" data-a="q-garder">${T("Enregistrer sans rédiger")}</button>';
      b += '<button type="button" class="prim" data-a="q-rediger">' + (n ? '${T("Enregistrer et rédiger les fiches")} · ~' + dollars(est) : '${T("Enregistrer")}') + '</button>';
    }
    pied.innerHTML = b;
  }
  function lireQuestions(){
    var q = LOT.questions || {}, val = function(id){ var e = document.getElementById(id); return e ? e.value : null; };
    var tl = function(nom){ var l = []; document.querySelectorAll('[data-qt="' + nom + '"].on').forEach(function(x){ l.push(x.getAttribute('data-v')); }); return l; };
    return { taillesVetements: document.querySelector('[data-qt="taillesVetements"]') ? tl('taillesVetements') : (q.taillesVetements || []),
      taillesChaussures: document.querySelector('[data-qt="taillesChaussures"]') ? tl('taillesChaussures') : (q.taillesChaussures || []),
      stock: val('q-stock'), stockAccessoires: val('q-stockacc'), prix: val('q-prix'), cout: val('q-cout'), marque: val('q-marque') || '',
      genre: val('q-genre') || 'femme', entrepot: val('q-entrepot') || '', ton: val('q-ton') || 'chaleureux' };
  }
  function qSaisie(e){
    if (!LOT || !document.getElementById('q-stock')) return;
    var B = qBrouillon(), k = e.getAttribute('data-qpk'), ks = e.getAttribute('data-qps'), c = e.closest('[data-qp]');
    if (c) {
      var id = c.getAttribute('data-qp'), P = B.p[id] = B.p[id] || {};
      if (k) P[k] = e.value.trim();
      else if (ks) { P.stockT = P.stockT || {}; P.stockT[ks] = e.value.trim(); }
      else {                                                             // une taille : on part de ce qui est montré
        var l = (qSien(id, 'tailles').length ? qSien(id, 'tailles') : qCommun(id, 'tailles')).slice();
        l = basculerTaille(l, e.getAttribute('data-v'));
        P.tailles = ((FI && FI.ref && FI.ref.tailles) || []).filter(function(x){ return l.indexOf(x) >= 0; });
      }
    } else B.q = Object.assign(B.q, lireQuestions());
    qMaj();
  }
  corps.addEventListener('input', function(ev){ if (ev.target.closest('.qc-com, [data-qpk], [data-qps]')) qSaisie(ev.target); });

  function vueFiche(){
    var ids = ordreFiches();
    if (!ids.length) { corps.innerHTML = '<div class="fige">${T("Aucune pièce à construire.")}</div>'; pied.innerHTML = '<span class="msg" id="msg"></span><button type="button" data-a="accueil">${T("Lots")}</button>'; return; }
    if (ids.indexOf(SEL_F) < 0) SEL_F = ids.filter(function(id){ return !fiches()[id].validee && fiches()[id].creer !== false; })[0] || ids[0];
    var f = fiches()[SEL_F], E = etatDe(SEL_F), ref = FI.ref, fige = OCCUPE || f.creer === false;
    var dis = fige ? ' disabled' : '';
    var p0 = E.photos[0];
    // à gauche : les photos et la qualité de la fiche
    var h = '<div class="fi"><div class="fi-g"><div class="pr">' + (p0 && p0.url ? '<img src="' + esc(p0.url) + '" alt="">' : '${T("Aucune photo")}') + '</div>';
    var toutes = LOT.photos.filter(function(p){ return p.groupe === SEL_F && p.role !== 'ecarter' && p.role !== 'etiquette'; });
    var ex = f.exclues || [];
    h += '<div class="fi-mini">';
    var gF = LOT.groupes.filter(function(g){ return g.id === SEL_F; })[0], mF = gF && gF.ensemble && !f.sansEnsemble && gF.decompo && gF.decompo.montage;
    if (mF && mF.url) { var idM = mF.id || 'montage';
      h += '<button type="button" class="' + (p0 && p0.id === idM ? 'sel' : '') + (ex.indexOf(idM) >= 0 ? ' ex' : '') + '" data-fph="' + esc(idM) + '"' + dis + ' title="${T("Image de l’ensemble")}"><img src="' + esc(mF.url) + '" alt=""></button>'; }
    toutes.forEach(function(p){
      var s = p.studio || {}, u = (s.choix === 'resultat' && s.resultat && s.resultat.apercu) || VIGN[p.id] || p.apercu || '';
      var princ = p0 && p0.id === p.id, exclue = ex.indexOf(p.id) >= 0;
      h += '<button type="button" class="' + (princ ? 'sel' : '') + (exclue ? ' ex' : '') + '" data-fph="' + esc(p.id) + '"' + dis + ' title="' + esc(libDe(ROLES, p.role)) + '">' + (u ? '<img src="' + esc(u) + '" alt="">' : '') + '</button>';
    });
    E.etiquettes.forEach(function(p){ h += '<button type="button" disabled title="${T("Étiquette")}">' + (p.url ? '<img src="' + esc(p.url) + '" alt="">' : '') + '</button>'; });
    h += '</div><div class="fi-aide">${T("Clic : photo principale. Second clic : exclure ou rétablir.")}</div>';
    var nt = E.note, coul = nt.bloquants ? 'var(--tx-err)' : (nt.avertissements ? 'var(--tx-att)' : 'var(--tx-ok)');
    h += '<div class="note"><b>${T("Qualité de la fiche :")} <span style="color:' + coul + '">' + (f.creer === false ? '${T("pièce non créée")}' : (nt.bloquants ? nt.bloquants + ' ${T("à compléter")}' : (f.validee ? '${T("validée")}' : '${T("prête à valider")}'))) + '</span></b>'
      + '<div class="bar"><i style="width:' + nt.pct + '%;background:' + coul + '"></i></div></div></div>';
    // au centre : la navigation entre les pièces, puis les champs
    var iF = ids.indexOf(SEL_F), precF = ids[iF - 1], suivF = ids[iF + 1];
    var marque = function(id){ var ff = fiches()[id], ee = etatDe(id); return ff.creer === false ? '${T("non créée")}' : (ff.validee ? '✓' : (ee.note.bloquants ? '${T("à compléter")}' : '${T("à valider")}')); };
    h += '<div class="fi-c">' + barreProg() + '<div class="fi-top qc-nav"><button type="button"' + (precF ? ' data-fsel="' + esc(precF) + '"' : ' disabled') + '>‹ ${T("Précédente")}</button>'
      + '<select class="fant" data-fselliste aria-label="${T("Pièce")}">' + ids.map(function(id, j){ return '<option value="' + esc(id) + '"' + (id === SEL_F ? ' selected' : '') + '>' + (j + 1) + ' · ' + esc(nomPieceF(id)) + ' — ' + marque(id) + '</option>'; }).join('') + '</select>'
      + '<span>' + (iF + 1) + ' / ' + ids.length + '</span>'
      + '<button type="button"' + (suivF ? ' data-fsel="' + esc(suivF) + '"' : ' disabled') + '>${T("Suivante")} ›</button><span class="esp"></span>'
      + '<button type="button" class="lien" data-a="f-questions">${T("Questions du lot")}</button>'
      + (OCCUPE ? '' : '<button type="button" class="lien" data-a="f-creer">' + (f.creer === false ? '${T("Créer cette pièce")}' : '${T("Ne pas créer cette pièce")}') + '</button>') + '</div>';
    h += '<div class="fi-nom"><input type="text" class="fant" data-ff="nom" value="' + esc(f.nom || '') + '" maxlength="70" placeholder="${T("Nom du produit")}" aria-label="${T("Nom du produit")}"' + dis + '>' + srcF(f, 'nom', !f.nom) + '</div>';
    // (2026-12-07) L'ENSEMBLE : vendu en ensemble seulement, une taille pour tout l'ensemble ; chaque pièce, sa photo de face
    if (E.ensembleDispo && E.ensemble) {
      var EP = E.ensemble.pieces, CH = E.choixPhotos || [];
      var optPh = function(sel, vide){
        return (vide ? '<option value="">' + vide + '</option>' : '') + CH.map(function(q){
          var quoi = q.piece > 0 && EP[q.piece - 1] ? libPiece(EP, q.piece - 1) : '${T("Ensemble")}';
          return '<option value="' + esc(q.id) + '"' + (q.id === sel ? ' selected' : '') + '>n° ' + q.ordre + ' · ' + esc(libDe(ROLES, q.role)) + ' · ' + esc(quoi) + '</option>';
        }).join('');
      };
      h += '<div class="fi-ens"><div class="t"><b>${T("Ensemble")} · ' + EP.length + ' ${T("pièces")}</b><span>${T("vendu en ensemble seulement · une taille pour tout l’ensemble")}</span><span class="esp"></span>'
        + (fige ? '' : '<button type="button" class="lien" data-fens="0">${T("Vendre en pièce simple")}</button>') + '</div>';
      EP.forEach(function(x, k){
        var u = ''; CH.forEach(function(q){ if (q.id === x.faceId) u = q.url; });
        h += '<div class="pc"><span class="mi" title="' + (x.faceId ? '' : '${T("Aucune photo seule pour cette pièce")}') + '">' + (u ? '<img src="' + esc(u) + '" alt="">' : '!') + '</span>'
          + '<input type="text" data-fensnom="' + k + '" value="' + esc(x.nom) + '" maxlength="50" aria-label="${T("Nom de la pièce de l’ensemble")}"' + dis + '>'
          + '<select data-fenstype="' + k + '" aria-label="${T("Type de la pièce de l’ensemble")}"' + dis + '>' + opts(ENS_T, x.type) + '</select>'
          + '<label>${T("Photo de face")}<select data-fensface="' + k + '"' + dis + '>' + optPh(x.faceId, x.faceId ? '' : '${T("— à choisir")}') + '</select></label>'
          + '<label>${T("Photo de dos")}<select data-fensdos="' + k + '"' + dis + '>' + optPh(x.dosId, '${T("— aucune")}') + '</select></label></div>';
      });
      h += '</div>';
    } else if (E.ensembleDispo) {
      h += '<div class="fi-ens-non">${T("Repérée comme un ensemble, vendue ici en pièce simple.")}' + (fige ? '' : '<button type="button" class="lien" data-fens="1">${T("Vendre en ensemble")}</button>') + '</div>';
    }
    var couleurs = (ref.couleurs || []).slice(); if (f.couleurs[0] && couleurs.indexOf(f.couleurs[0]) < 0) couleurs.unshift(f.couleurs[0]);
    h += '<div class="fgrid">';
    h += champF('${T("Catégorie")}', f, 'categorie', !f.categorie, '<select data-ff="categorie" aria-label="${T("Catégorie")}"' + dis + '><option value="">—</option>' + opts(ref.categories.map(function(c){ return [c.cle, c.libelle]; }), f.categorie || '') + '</select>');
    var pastC = f.couleurs[0] && FI && FI.teintes && FI.teintes[f.couleurs[0]];
    h += champF((pastC ? '<i class="fc-pt" style="background:' + esc(pastC) + '"></i>' : '') + '${T("Couleur")}', f, 'couleurs', !f.couleurs.length, '<select data-ff="couleur" aria-label="${T("Couleur")}"' + dis + '><option value="">—</option>' + '<option value="@photo">${T("Détecter sur la photo")}</option>' + opts(couleurs.map(function(c){ return [c, c]; }), f.couleurs[0] || '') + '</select>');
    h += champF('${T("Style")}', f, 'style', false, '<select data-ff="style" aria-label="${T("Style")}"' + dis + '><option value="">—</option>' + opts(ref.styles.map(function(x){ return [x.cle, x.libelle]; }), f.style || '') + '</select>');
    h += champF('${T("Genre")}', f, 'genre', false, '<select data-ff="genre" aria-label="${T("Genre")}"' + dis + '>' + opts(ref.genres.map(function(x){ return [x.cle, x.libelle]; }), f.genre || 'femme') + '</select>');
    h += champF('${T("Prix de vente")}', f, 'prix', !(f.prix > 0), '<input type="text" inputmode="decimal" data-ff="prix" aria-label="${T("Prix de vente")}" value="' + prixTxt(f.prix) + '" placeholder="${T("ex. 89,00")}"' + dis + '>');
    h += champF('${T("Coût")}', f, 'cout', !(f.cout > 0), '<input type="text" inputmode="decimal" data-ff="cout" aria-label="${T("Coût")}" value="' + prixTxt(f.cout) + '" placeholder="${T("ex. 32,00")}"' + dis + '>');
    h += champF('${T("Poids (g)")}', f, 'poidsG', !(f.poidsG > 0), '<input type="text" inputmode="decimal" data-ff="poidsG" aria-label="${T("Poids (g)")}" value="' + (f.poidsG > 0 ? nb(f.poidsG) : '') + '"' + dis + '>');
    h += champF('${T("Marque")}', f, 'marque', false, '<input type="text" data-ff="marque" aria-label="${T("Marque")}" value="' + esc(f.marque || '') + '" maxlength="60"' + dis + '>');
    var offreF = taillesSection(ref, f.categorie), tl = ref.tailles.filter(function(t){ return offreF.indexOf(t) >= 0 || f.tailles.indexOf(t) >= 0; });
    if (!tl.length) tl = ['TU'];
    h += champF('${T("Tailles")}', f, 'tailles', !f.tailles.length, '<div class="chips">' + tl.map(function(t){ var on = f.tailles.indexOf(t) >= 0; return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-ftaille="' + esc(t) + '" aria-pressed="' + on + '"' + dis + '>' + esc(t) + '</button>'; }).join('') + '</div>', 'large');
    h += champF('${T("Quantité par taille")}', f, 'stock', !f.tailles.some(function(t){ return Number(f.stock[t]) > 0; }), '<div class="stk">' + f.tailles.map(function(t){ return '<label>' + esc(t) + ' <input type="text" inputmode="numeric" data-fstock="' + esc(t) + '" aria-label="${T("Quantité")} ' + esc(t) + '" value="' + (f.stock[t] != null ? f.stock[t] : '') + '"' + dis + '></label>'; }).join('') + '</div>', 'large');
    if (ref.entrepots.length) h += champF('${T("Entrepôt")}', f, 'entrepot', !f.entrepot, '<select data-ff="entrepot" aria-label="${T("Entrepôt")}"' + dis + '><option value="">—</option>' + opts(ref.entrepots.map(function(w){ return [w.id, w.nom]; }), f.entrepot || '') + '</select>', 'large');
    h += champF('${T("Description")}', f, 'description', !f.description, '<textarea data-ff="description" aria-label="${T("Description")}" rows="4" maxlength="4000"' + dis + '>' + esc(f.description || '') + '</textarea>', 'tout');
    var e = f.entretien || {};
    if (famille(f.categorie) === 'vetements') {
      h += champF('${T("Composition")}', { sources: { c: e.source } }, 'c', !e.composition, '<div class="compo"><input type="text" data-ff="composition" aria-label="${T("Composition")}" value="' + esc(e.composition || '') + '" maxlength="200" placeholder="${T("ex. 95 % viscose, 5 % élasthanne — telle qu’écrite sur l’étiquette")}"' + dis + '>'
        + (e.composition && !e.confirmee ? '<button type="button" data-a="f-confirmer"' + dis + '>${T("Confirmer")}</button>' : (e.confirmee && e.source !== 'defaut' ? '<span class="fs" style="color:var(--tx-ok)">✓ ${T("confirmée")}</span>' : '')) + '</div>', 'tout');
      var codes = e.codes || [];
      var lib = {}; (ref.entretien || []).forEach(function(c){ lib[c.cle] = anglais() ? c.en : c.fr; });
      h += champF('${T("Entretien")}', { sources: { c: e.codesSource || e.source } }, 'c', false, '<div class="chips">' + codes.map(function(k){ return '<button type="button" class="chip on" data-fcode="' + esc(k) + '" title="${T("Retirer")}"' + dis + '>' + esc(lib[k] || k) + ' ✕</button>'; }).join('')
        + '<select data-fcodeplus' + dis + ' aria-label="${T("Ajouter une consigne")}"><option value="">${T("+ Ajouter une consigne")}</option>' + opts((ref.entretien || []).filter(function(c){ return codes.indexOf(c.cle) < 0; }).map(function(c){ return [c.cle, lib[c.cle]]; }), '') + '</select></div>', 'tout');
    }
    h += '</div></div>';
    // à droite : avant de créer
    var okF = E.controles.filter(function(c){ return c.r === 'ok'; }), autresF = E.controles.filter(function(c){ return c.r !== 'ok'; });
    var ctlF = function(c){ return '<div class="ctl"><span class="sg ' + c.r + '">' + SIGNE[c.r] + '</span><span><span class="lbc">' + esc(CTRL_F[c.cle] || c.cle) + '</span><br><span class="ms">' + mesureF(c, f) + '</span></span></div>'; };
    var vF = f.creer === false ? '' : (nt.bloquants ? 'non' : (nt.avertissements ? 'att' : 'ok'));
    h += '<div class="fi-d"><div class="titre-c">${T("Avant de créer")}</div>'
      + (E.controles.length ? '<div class="verdict ' + vF + '">' + (nt.bloquants ? nt.bloquants + ' ${T("à compléter")}' : (nt.avertissements ? nt.avertissements + ' ${T("avertissement(s)")}' : '${T("Tout est en ordre")}')) + '<span class="cpt">' + okF.length + ' / ' + E.controles.length + '</span></div>' : '')
      + '<div data-pages="ip-fctl" style="display:flex;flex-direction:column;gap:.45rem;flex:1;min-height:0">';
    autresF.forEach(function(c){ h += ctlF(c); });
    if (okF.length) h += '<details class="qc-ok"' + (autresF.length ? '' : ' open') + '><summary>✓ ' + okF.map(function(c){ return esc(CTRL_F[c.cle] || c.cle); }).join(' · ') + '</summary>' + okF.map(ctlF).join('') + '</details>';
    h += '</div></div></div>';
    corps.innerHTML = h;
    var toutesOk = ids.every(function(id){ var ff = fiches()[id]; return ff.creer === false || ff.validee; });
    var b = '<span class="msg" id="msg">' + (OCCUPE ? esc((PROG && PROG.quoi) || '') : (LOT.coutFiches ? '${T("Rédaction")} ' + dollars(LOT.coutFiches) : '')) + '</span>';
    if (OCCUPE) b += '<button type="button" data-a="arreter">${T("Arrêter")}</button>';
    else {
      b += '<button type="button" data-a="accueil">${T("Lots")}</button>';
      if (f.creer !== false) b += '<button type="button" data-a="f-rediger">' + (f.redigee ? '${T("Rédiger de nouveau")}' : '${T("Rédiger")}') + ' · ~' + dollars((FI && FI.estimeParFiche) || 0.03) + '</button>';
      if (toutesOk) b += '<button type="button" class="prim" data-a="f-terminer">${T("Terminer les fiches")}</button>';
      else if (f.creer !== false && !f.validee) b += '<button type="button" class="prim" data-a="f-valider"' + (E.note.bloquants ? ' disabled title="${T("Un contrôle bloquant reste à corriger")}"' : '') + '>${T("Valider la fiche")}</button>';
      else b += '<button type="button" class="prim" data-a="f-suivante">${T("Fiche suivante")}</button>';
    }
    pied.innerHTML = b;
  }

  /* (2026-12-27, sa capture : « cet écran aussi est à refaire ») UNE CARTE PAR PIÈCE, sur toute la largeur : ses photos, ce qui
     sera vendu, et QUELS avertissements — plus un simple compte. En haut, chaque avertissement et son nombre : un clic filtre. */
  var FP_F = '';
  function attDe(id){ return etatDe(id).controles.filter(function(c){ return c.r !== 'ok'; }); }
  function vueFichesPretes(){
    var ids = ordreFiches(), crees = ids.filter(function(id){ return fiches()[id].creer !== false; }), n = {}, ordre = [], pieces = 0;
    crees.forEach(function(id){
      fiches()[id].tailles.forEach(function(t){ pieces += Number(fiches()[id].stock[t]) || 0; });
      attDe(id).forEach(function(c){ if (!n[c.cle]) { n[c.cle] = 0; ordre.push(c.cle); } n[c.cle]++; });
    });
    ordre.sort(function(a, b){ return n[b] - n[a]; });
    var nets = crees.filter(function(id){ return !attDe(id).length; }).length;
    if (FP_F && FP_F !== 'ok' && !n[FP_F] || FP_F === 'ok' && !nets) FP_F = '';
    var L = crees.filter(function(id){ return !FP_F || (FP_F === 'ok' ? !attDe(id).length : attDe(id).some(function(c){ return c.cle === FP_F; })); });
    var chiffre = function(v, l){ return '<span class="fin-c"><b>' + v + '</b>' + l + '</span>'; };
    var h = '<div class="fige fin-t"><span class="fin-m"><b>${T("Fiches prêtes.")}</b> ${T("Vérifiez le rendu, puis passez à la vérification finale.")}</span>'
      + chiffre(crees.length, '${T("pièce(s)")}') + chiffre(pieces, '${T("unité(s) en stock")}')
      + (ids.length > crees.length ? chiffre(ids.length - crees.length, '${T("laissée(s) de côté")}') : '')
      + (LOT.coutFiches ? chiffre(dollars(LOT.coutFiches), '${T("rédaction")}') : '') + '</div>';
    var filtre = function(cle, lib, nb0){ return '<button type="button" class="chip' + (FP_F === cle ? ' on' : '') + '" data-fpf="' + cle + '" aria-pressed="' + (FP_F === cle) + '">' + lib + ' · ' + nb0 + '</button>'; };
    h += '<div class="qp-h">' + (ordre.length ? '<b>${T("À regarder")}</b><span class="chips">' + filtre('', '${T("Toutes")}', crees.length)
        + ordre.map(function(k){ return filtre(k, esc(CTRL_F[k] || k), n[k]); }).join('') + (nets ? filtre('ok', '${T("Sans avertissement")}', nets) : '') + '</span>'
      : '<b style="color:var(--tx-ok)">✓ ${T("Aucun avertissement")}</b>')
      + '<span class="qp-z" style="margin-left:auto">${T("Taille des cartes")} <button type="button" data-a="q-moins" title="${T("Réduire les cartes")}" aria-label="${T("Réduire les cartes")}">−</button><button type="button" data-a="q-plus" title="${T("Agrandir les cartes")}" aria-label="${T("Agrandir les cartes")}">+</button></span></div>';
    h += '<div class="qp-l" data-pages="ip-recap">';
    L.forEach(function(id){
      var f = fiches()[id], E = etatDe(id), A = attDe(id), q = 0;
      f.tailles.forEach(function(t){ q += Number(f.stock[t]) || 0; });
      h += '<div class="qp"><div class="qp-p">' + E.photos.slice(0, 3).map(function(p){
          return p.url ? '<img data-zph="' + esc(p.id) + '" data-zet="studio" src="' + esc(p.url) + '" alt="' + esc(f.nom) + '" loading="lazy">' : ''; }).join('') + '</div>'
        + '<div class="qp-d"><div class="qp-t"><span class="p-num">' + (ids.indexOf(id) + 1) + '</span><span class="fin-n" title="' + esc(f.nom) + '">' + esc(f.nom) + '</span>'
        + '<b class="fp-p">' + (f.prix > 0 ? szArgentSymbole(szArgentNombre(f.prix, 2)) : '—') + '</b></div>'
        + '<div class="qp-u">' + [libCat(f.categorie), (f.couleurs || []).join(', ')].filter(Boolean).map(esc).join(' · ') + '</div>'
        + '<div class="qp-u">' + esc(f.tailles.join(', ')) + ' · ${T("Quantité")} ' + q + ' · ' + E.photos.length + ' ' + (E.photos.length > 1 ? '${T("photos")}' : '${T("photo")}') + '</div>'
        + '<div class="fp-a">' + (A.length ? A.map(function(c){ return '<span title="' + esc(mesureF(c, f)) + '">' + esc(CTRL_F[c.cle] || c.cle) + '</span>'; }).join('') : '<span class="ok">✓ ${T("Tout est en ordre")}</span>') + '</div>'
        + '<div class="fp-b"><button type="button" data-corriger="' + esc(id) + '">${T("Corriger")}</button><button type="button" data-fprendu="' + esc(id) + '">${T("Voir le rendu")}</button></div></div></div>';
    });
    corps.innerHTML = h + '</div>';
    qZoom(0);
    pied.innerHTML = '<span class="msg" id="msg"></span><button type="button" data-a="accueil">${T("Lots")}</button><button type="button" data-a="f-rouvrir">${T("Rouvrir les fiches")}</button>'
      + '<button type="button" class="prim" data-a="p-rendu">${T("Voir le rendu des fiches")}</button>';
  }

  function recevoirF(r, sansDessin){
    if (!r || !r.ok) { if (r) dire(r.motif === 'fiche_incomplete' ? MOTIFS.fiche_incomplete + ' (' + (r.controles || []).map(function(c){ return CTRL_F[c.cle] || c.cle; }).join(', ') + ')' : expliquer(r), 'err'); return false; }
    LOT = r.lot; FI = { etat: r.etat, ref: r.ref, estimeParFiche: r.estimeParFiche, teintes: r.teintes || {} };
    if (!sansDessin) dessiner();
    return true;
  }
  function ouvrirFiches(){
    return appeler('importphotos:fichesPlan', [LOT.id]).then(function(r){
      if (recevoirF(r, true)) { VUE_F = (LOT.questions && LOT.questions.repondu) || LOT.etape === 'fiches_pretes' ? 'fiche' : 'questions'; dessiner(); }
    });
  }
  function ficheModifier(ch){
    if (!LOT || !SEL_F) return Promise.resolve();
    return appeler('importphotos:ficheModifier', [LOT.id, SEL_F, ch]).then(function(r){
      if (recevoirF(r) && r.couleurLue === false) dire('${T("Aucune couleur nette sur cette photo.")}', 'att');
    });
  }
  function redigerListe(ids){
    if (!ids.length) { VUE_F = 'fiche'; dessiner(); return; }
    OCCUPE = true; ARRET = false; PROG = { quoi: '${T("Rédaction")}', i: 0, n: ids.length };
    VUE_F = 'fiche'; SEL_F = ids[0]; dessiner();
    var arret = null;
    (function une(k){
      if (k >= ids.length || ARRET || arret) {
        OCCUPE = false; PROG = null; dessiner();
        if (arret) dire(expliquer(arret), 'err'); else if (ARRET) dire('${T("Arrêté : les fiches restantes attendent.")}', 'att');
        else dire('${T("Fiches rédigées : relisez-les, complétez ce qui manque, puis validez.")}', 'bon');
        return;
      }
      SEL_F = ids[k]; PROG.quoi = '${T("Rédaction")} · ' + nomPieceF(ids[k]); dessiner();
      appeler('importphotos:rediger', [LOT.id, ids[k]]).then(function(r){
        if (r.ok) recevoirF(r, true);
        else if (['budget', 'session', 'droit', 'cle_absente', 'maj_en_cours', 'ia_injoignable'].indexOf(r.motif) >= 0) arret = r;
        else dire(nomPieceF(ids[k]) + ' : ' + expliquer(r), 'err');
        PROG.i = k + 1;
        une(k + 1);
      });
    })(0);
  }
  function enregistrerQuestions(rediger){
    var q = Object.assign(lireQuestions(), { pieces: qBrouillon().p });
    return appeler('importphotos:questions', [LOT.id, q]).then(function(r){
      if (!recevoirF(r, true)) return;
      QB = null;
      var ids = aRediger();
      if (!rediger || !ids.length) { VUE_F = 'fiche'; dessiner(); dire('${T("Réponses enregistrées.")}', 'bon'); return; }
      szConfirmer({ titre: '${T("Rédiger les fiches ?")}', texte: ids.length + ' ${T("fiche(s) rédigée(s). Composition et entretien à confirmer.")}',
        note: '${T("Coût estimé :")} ~' + dollars(ids.length * (FI.estimeParFiche || 0.03)) + '.', oui: '${T("Rédiger")}' })
        .then(function(oui){ if (oui) redigerListe(ids); else { VUE_F = 'fiche'; dessiner(); } });
    });
  }

  // ══ LOT 4 : LE RENDU, LA VÉRIFICATION, LA CRÉATION, LE RÉSUMÉ ══
  var COLS = [['photos', '${T("Photos")}'], ['qualite', '${T("Qualité image")}'], ['contenu', '${T("Contenu")}'], ['etiquetage', '${T("Étiquetage")}'],
    ['prix_stock', '${T("Prix et stock")}'], ['rendu', '${T("Rendu")}'], ['doublon', '${T("Doublon")}'], ['cabine', '${T("Cabine")}']];
  var CTRL_R = { carte: '${T("Photo dans la carte")}', photos: '${T("Photos")}', nom: '${T("Nom")}', prix: '${T("Prix")}', couleur: '${T("Couleur")}',
    tailles: '${T("Tailles")}', description: '${T("Description")}', poids: '${T("Poids des images")}', partage: '${T("Partage et Google")}', anglais: '${T("Version anglaise")}', ensemble: '${T("Volet de l’ensemble")}' };
  var ETAT_RS = { creee: ['ok', '${T("Créée")}'], en_ligne_a_voir: ['att', '${T("Créée · à revoir")}'], laissee: ['', '${T("Laissée de côté")}'],
    refusee: ['non', '${T("Refusée à la création")}'], bloquee: ['non', '${T("Bloquée")}'], a_publier: ['att', '${T("À publier")}'] };
  var SIGNE2 = { ok: '✓', att: '!', non: '✕', na: '—' };
  function etatPU(id){ return (PU && PU.etat && PU.etat[id]) || etatDe(id); }
  function gardeesP(){ return ordreFiches().filter(function(id){ return fiches()[id].creer !== false; }); }
  function mesureR(c){
    var v = c.v || {};
    switch (c.cle) {
      case 'carte': return v.quoi === 'illisible' ? '${T("La photo n’a pas pu être relue")}' : v.l + ' × ' + v.h + ' px · ' + (c.r === 'ok' ? '${T("3:4, comme ses voisines")}' : '${T("ne suit pas le 3:4 de la carte : elle sera recadrée")}');
      case 'photos': return v.n + ' ${T("photo(s) illisible(s)")}';
      case 'nom': return c.r === 'non' ? '${T("Aucun nom")}' : v.n + ' ${T("caractères")} · ' + (c.r === 'ok' ? '${T("tient sur 2 lignes")}' : '${T("risque de 3 lignes dans la carte")}');
      case 'prix': return c.r === 'ok' ? szArgentSymbole(szArgentNombre(v.prix, 2)) : '${T("Aucun prix")}';
      case 'couleur': return c.r === 'non' ? '${T("Aucune couleur")}' : (v.quoi === 'sans_teinte' ? '${T("La boutique ne connaît pas la teinte de")} « ' + esc(v.couleur) + ' » : ${T("pastille grise")}' : '${T("Pastille")} « ' + esc(v.couleur) + ' »');
      case 'tailles': return c.r === 'non' ? '${T("Aucune taille")}' : (v.quoi === 'barrees' ? '${T("Affichée(s) épuisée(s) :")} ' + esc((v.tailles || []).join(', ')) : v.n + ' ${T("taille(s) en stock")}');
      case 'description': return c.r === 'non' ? '${T("Aucune description")}' : v.n + ' ${T("caractères")} · ' + (c.r === 'ok' ? '${T("pliée après 3 lignes sur téléphone")}' : '${T("longue sur téléphone")}');
      case 'poids': return v.ko + ' ${T("Ko la principale")} · ' + v.total + ' ${T("Ko en tout")}' + (c.r !== 'ok' ? ' · ${T("lente sur téléphone")}' : '');
      case 'partage': return c.r === 'ok' ? '${T("Titre, prix et photo pour l’aperçu de lien")}' : '${T("La photo n’est pas en ligne : l’aperçu de lien serait vide")}';
      case 'ensemble':
        if ((v.sans || []).length) return '${T("Pas de photo de face pour")} ' + esc(v.sans.join(', ')) + ' : ${T("créée en pièce simple, sans volet")}';
        if ((v.illisibles || []).length) return '${T("Photo de face illisible :")} ' + esc(v.illisibles.join(', '));
        if ((v.recadrees || []).length) return '${T("Recadrée en 3:4 dans le volet :")} ' + esc(v.recadrees.join(', '));
        return v.n + ' ${T("pièces montrées, chacune avec sa photo de face")}';
      case 'anglais': return '${T("Traduction anglaise à vérifier après publication")}';
      default: return '';
    }
  }
  function detailTxt(d, f){
    if (d.cle === 'qualite') return '${T("Une photo traitée a été acceptée malgré le contrôle de qualité")}';
    if (d.cle === 'rendu_pas_vu') return '${T("Rendu pas encore regardé")}';
    if (d.cle.indexOf('rendu_') === 0) { var k = d.cle.slice(6); return esc(CTRL_R[k] || k) + ' · ' + mesureR({ cle: k, r: d.r, v: d.v }); }
    return esc(CTRL_F[d.cle] || d.cle) + ' · ' + mesureF({ cle: d.cle, r: d.r, v: d.v || {} }, f);
  }
  function chargerPU(){
    return appeler('importphotos:publication', [LOT.id]).then(function(r){ recevoirP(r); if (r && r.ok) retablirFiches(LOT.id); });
  }
  function recevoirP(r, sansDessin){
    if (!r || !r.ok) { if (r) dire(r.motif === 'fiche_bloquee' ? MOTIFS.fiche_bloquee : expliquer(r) + (r.detail && MOTIFS[r.motif] ? ' (' + esc(r.detail) + ')' : ''), 'err'); if (r && r.lot) { LOT = r.lot; PU = { etat: r.etat, ref: r.ref, moi: r.moi, resume: r.resume }; } if (!sansDessin) dessiner(); return false; }
    LOT = r.lot; PU = { etat: r.etat, ref: r.ref, moi: r.moi, resume: r.resume };
    FI = { etat: r.etat, ref: r.ref, estimeParFiche: (FI && FI.estimeParFiche) || 0.03 };
    if (!sansDessin) dessiner();
    return true;
  }

  function vueRendu(){
    var ids = gardeesP();
    if (ids.indexOf(SEL_R) < 0) SEL_R = ids[0] || '';
    var f = fiches()[SEL_R];
    /* (2026-12-07, « rends-la plus épurée aussi ») : la même navigation que la fiche et le contrôle de qualité, la vue en
       sélecteur segmenté, et à droite le verdict puis seulement les contrôles à revoir. */
    var iR = ids.indexOf(SEL_R), precR = ids[iR - 1], suivR = ids[iR + 1];
    var vuR = function(id){ var ff = fiches()[id]; return ff.rendu ? (ff.rendu.controles.some(function(c){ return c.r === 'non'; }) ? '${T("à revoir")}' : '✓') : '…'; };
    var h = '<div class="rd"><div class="rd-g"><div class="fi-top qc-nav"><button type="button"' + (precR ? ' data-rsel="' + esc(precR) + '"' : ' disabled') + '>‹ ${T("Précédente")}</button>'
      + '<select class="fant" data-rselliste aria-label="${T("Pièce")}">' + ids.map(function(id, j){ return '<option value="' + esc(id) + '"' + (id === SEL_R ? ' selected' : '') + '>' + (j + 1) + ' · ' + esc(nomPieceF(id)) + ' — ' + vuR(id) + '</option>'; }).join('') + '</select>'
      + '<span>' + (iR + 1) + ' / ' + ids.length + '</span><button type="button"' + (suivR ? ' data-rsel="' + esc(suivR) + '"' : ' disabled') + '>${T("Suivante")} ›</button><span class="esp"></span>'
      + '<span class="seg" role="group" aria-label="${T("Aperçu")}">';
    [['ordi', '${T("Ordinateur")}'], ['tel', '${T("Téléphone")}'], ['carte', '${T("Carte dans la liste")}']].forEach(function(o){
      h += '<button type="button" class="' + (ONG_R === o[0] ? 'sel' : '') + '" data-rong="' + o[0] + '" aria-pressed="' + (ONG_R === o[0]) + '">' + o[1] + '</button>';
    });
    h += '</span></div><div class="rd-scene ' + ONG_R + '"><iframe id="rd-cadre" sandbox="allow-scripts" title="${T("Aperçu de la boutique")}"></iframe></div></div>';
    var CR = (f && f.rendu && f.rendu.controles) || [];
    var okR = CR.filter(function(c){ return c.r === 'ok'; }), autresR = CR.filter(function(c){ return c.r !== 'ok'; });
    var ctlR = function(c){ return '<div class="ctl"><span class="sg ' + c.r + '">' + SIGNE[c.r] + '</span><span><span class="lbc">' + esc(CTRL_R[c.cle] || c.cle) + '</span><br><span class="ms">' + mesureR(c) + '</span></span></div>'; };
    var nonR = autresR.filter(function(c){ return c.r === 'non'; }).length;
    h += '<div class="rd-d"><div class="titre-c">${T("Contrôle de rendu")}</div>';
    if (f && f.rendu) h += '<div class="verdict ' + (nonR ? 'non' : (autresR.length ? 'att' : 'ok')) + '">' + (nonR ? nonR + ' ${T("à revoir")}' : (autresR.length ? autresR.length + ' ${T("avertissement(s)")}' : '${T("Tout est en ordre")}')) + '<span class="cpt">' + okR.length + ' / ' + CR.length + '</span></div>';
    h += '<div data-pages="ip-rctl" style="display:flex;flex-direction:column;gap:.45rem;flex:1;min-height:0">';
    if (f && f.rendu) {
      autresR.forEach(function(c){ h += ctlR(c); });
      if (okR.length) h += '<details class="qc-ok"' + (autresR.length ? '' : ' open') + '><summary>✓ ' + okR.map(function(c){ return esc(CTRL_R[c.cle] || c.cle); }).join(' · ') + '</summary>' + okR.map(ctlR).join('') + '</details>';
    }
    else h += '<div class="ms" style="font-size:.8rem;color:var(--tx2)">${T("Mesure en cours…")}</div>';
    h += '</div></div></div>';
    corps.innerHTML = h;
    var b = '<span class="msg" id="msg">${T("Aperçu de la page produit.")}</span>';
    b += '<button type="button" data-a="accueil">${T("Lots")}</button>';
    if (!gardeesP().some(function(id){ return fiches()[id].produitId; })) b += '<button type="button" data-a="f-rouvrir">${T("Retour aux fiches")}</button>';
    b += '<button type="button" class="prim" data-a="p-verifier">${T("Passer à la vérification")}</button>';
    pied.innerHTML = b;
    if (f) peindreRendu(f);
  }
  /* (2026-12-27) LA VRAIE PAGE de la boutique. Ordinateur et liste : dessinées à 1280 px, réduites à la place offerte ;
     téléphone : 390 px. Les scripts du site sont retirés ; le nôtre ne fait que changer la grande photo. */
  var RD_V = 0, STYLE_SITE = '', RD_OBS = null;
  function habiller(r){
    var d = new DOMParser().parseFromString(r.html || '', 'text/html');
    d.querySelectorAll('script,iframe,link,meta').forEach(function(x){ x.remove(); });
    d.querySelectorAll('*').forEach(function(x){ [].slice.call(x.attributes).forEach(function(a){ if (a.name.indexOf('on') === 0) x.removeAttribute(a.name); }); });
    // shop.js szFond : le cadre de la carte prend la couleur du bord de sa photo
    d.querySelectorAll('.product-card [data-fond-auto]').forEach(function(c){
      var im = c.querySelector('img'), v = im && (r.fonds || {})[im.getAttribute('src')];
      c.classList.add('sz-fond-lu');
      if (v === 't') c.classList.add('sz-fond-detouree');
      else if (v) { c.style.background = v; c.style.setProperty('--pc-uni', v); c.classList.add('sz-fond-uni'); im.style.mixBlendMode = 'normal'; }
    });
    // shop.js _pdpAvisPlacer : sur ordinateur, la description et les avis passent sous la photo
    var gal = d.querySelector('.product-detail .product-gallery'), avis = d.querySelector('.pdp-avis-bloc'), infos = d.querySelector('.pdp-infos-bloc');
    if (ONG_R === 'ordi' && gal && avis) { if (infos) gal.appendChild(infos); gal.appendChild(avis); gal.classList.add('pdp-avec-avis'); }
    return d.body.innerHTML;
  }
  var SCRIPT_R = 'document.addEventListener("click",function(e){var t=e.target;if(t.closest("a,form button"))e.preventDefault();'
    + 'var v=t.closest(".gallery-thumb"),i=v&&v.querySelector("img"),g=document.getElementById("pdp-main-img");if(!i||!g)return;'
    + 'g.src=i.src;document.querySelectorAll(".gallery-thumb").forEach(function(x){x.classList.toggle("active",x===v)})});'
    + 'document.addEventListener("submit",function(e){e.preventDefault()});';
  function echelleR(){
    var fr = document.getElementById('rd-cadre'), sc = fr && fr.parentNode;
    if (!sc) return;
    if (ONG_R === 'tel') { fr.style.transform = fr.style.height = ''; return; }
    var st = getComputedStyle(sc), w = sc.clientWidth - parseFloat(st.paddingLeft) * 2, hh = sc.clientHeight - parseFloat(st.paddingTop) * 2;
    if (!(w > 0)) return;
    var k = w / 1280;
    fr.style.transform = 'scale(' + k + ')'; fr.style.height = Math.round(hh / k) + 'px';
  }
  function peindreRendu(f){
    var v = ++RD_V, id = SEL_R;
    if (RD_OBS) RD_OBS.disconnect();
    RD_OBS = new ResizeObserver(echelleR); RD_OBS.observe(document.getElementById('rd-cadre').parentNode); echelleR();
    appeler('importphotos:rendu', [LOT.id, id, ONG_R === 'carte' ? 'card' : 'detail', !STYLE_SITE]).then(function(r){
      if (r && r.css) STYLE_SITE = r.css;
      if (v !== RD_V) return;
      var fr = document.getElementById('rd-cadre');
      if (!fr) return;
      if (!r || !r.ok) { fr.srcdoc = '<p style="font-family:system-ui;color:#b91c1c;padding:1rem">' + esc(expliquer(r)) + '</p>'; return; }
      fr.srcdoc = '<!doctype html><html lang="fr" class="sz-vitrine"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>' + STYLE_SITE
        + '</style></head><body><main class="main-content" style="padding-top:0;margin-top:0">' + habiller(r) + '</main><scr' + 'ipt>' + SCRIPT_R + '</scr' + 'ipt></body></html>';
    });
    if (!f.rendu) appeler('importphotos:renduControler', [LOT.id, id]).then(function(r){ if (OCCUPE) return; if (v === RD_V && r && r.ok) { recevoirP(r, true); vueRendu(); } else if (r && !r.ok) dire(expliquer(r), 'err'); });
  }
  /* (2026-12-27, sa demande) LA VÉRIFICATION, PIÈCE PAR PIÈCE : la barre avance, chaque ligne se remplit, et on peut
     arrêter. Avant : un seul appel pour toutes les pièces, deux minutes d'écran figé. */
  function verifierLot(){
    if (OCCUPE) return;
    var ids = gardeesP().filter(function(id){ return !fiches()[id].produitId && !fiches()[id].rendu; });
    var avant = VUE_P;
    OCCUPE = true; ARRET = false; VUE_P = 'verif'; RD_V++;
    PROG = { quoi: '${T("Vérification des fiches…")}', i: 0, n: ids.length + 1 }; dessiner();
    var fin = function(){ OCCUPE = false; PROG = null; };
    (function une(k){
      if (ARRET) { fin(); VUE_P = avant; dessiner(); dire('${T("Vérification arrêtée : les pièces déjà lues sont gardées.")}', 'att'); return; }
      if (k >= ids.length) {
        appeler('importphotos:verifier', [LOT.id]).then(function(r){ fin(); if (!r || !r.ok) VUE_P = avant; recevoirP(r); });
        return;
      }
      PROG.quoi = '${T("Vérification")} · ' + nomPieceF(ids[k]); PROG.i = k; dessiner();
      appeler('importphotos:renduControler', [LOT.id, ids[k]]).then(function(r){
        if (!r || !r.ok) { fin(); VUE_P = avant; recevoirP(r); return; }
        recevoirP(r, true); PROG.i = k + 1; une(k + 1);
      });
    })(0);
  }

  /* (2026-12-07) la fiche sera-t-elle VRAIMENT un ensemble ? (chaque pièce a sa photo de face) : son nombre de pièces, sinon 0 */
  function ensVrai(id){
    var e = etatPU(id).ensemble;
    return (e && e.pieces && e.pieces.length >= 2 && e.pieces.every(function(x){ return x.faceId; })) ? e.pieces.length : 0;
  }
  function vueVerif(){
    var ids = gardeesP(), V = LOT.verif || {};
    var h = barreProg() + '<div style="font-size:.84rem;color:var(--tx2)">${T("Un contrôle")} <b style="color:var(--tx-err)">${T("bloquant")}</b> ${T("empêche la publication de sa fiche. Un")} <b style="color:var(--tx-att)">${T("avertissement")}</b> ${T("se lit et s’accepte.")}</div>';
    h += '<div class="vf"><div class="vf-l t"><span>${T("Fiche")}</span>' + COLS.map(function(c){ return '<span class="c" style="font-weight:600">' + c[1] + '</span>'; }).join('') + '<span>${T("Verdict")}</span></div><div data-pages="ip-verif" style="display:flex;flex-direction:column">';
    ids.forEach(function(id){
      var f = fiches()[id], vv = f.verif, pub = f.produitId;
      var en = ensVrai(id);
      h += '<div class="vf-l"><span class="n" title="' + esc(f.nom) + '">' + (en ? '<span class="vf-ens">${T("Ensemble")} · ' + en + '</span>' : '') + esc(f.nom) + '</span>';
      COLS.forEach(function(c){ var r = vv ? vv.cases[c[0]] : ''; h += '<span class="c ' + (r || 'na') + '" title="' + esc(c[1]) + '">' + (r ? SIGNE2[r] : '·') + '</span>'; });
      var vd = pub ? ['ok', '${T("Créée")}'] : (!vv ? ['att', OCCUPE && f.rendu ? '${T("Photos lues")}' : '${T("À vérifier")}'] : (vv.verdict === 'bloquee' ? ['non', '${T("Bloquée")}'] : (f.publication && !f.publication.ok ? ['non', '${T("Refusée")}'] : ['ok', '${T("Prête à publier")}'])));
      h += '<span><span class="verd ' + vd[0] + '">' + vd[1] + '</span></span></div>';
    });
    h += '</div></div><div class="vf-p"><div><span class="h">${T("Ce qui bloque, et comment le régler")}</span><div data-pages="ip-vbloque" style="display:flex;flex-direction:column;gap:.35rem;flex:1;min-height:0">';
    var rien = true;
    ids.forEach(function(id){
      var f = fiches()[id];
      if (f.produitId) return;
      if (f.publication && !f.publication.ok) { rien = false; h += '<div class="ln"><span class="sg non" style="color:var(--tx-err);font-weight:800">✕</span> <b>' + esc(f.nom) + '</b> · ' + esc(MOTIFS[f.publication.motif] || f.publication.motif) + (f.publication.detail ? ' (' + esc(f.publication.detail) + ')' : '') + '</div>'; }
      ((f.verif && f.verif.details) || []).forEach(function(d){
        rien = false;
        h += '<div class="ln"><span style="font-weight:800;color:' + (d.r === 'non' ? 'var(--tx-err)' : 'var(--tx-att)') + '">' + SIGNE[d.r] + '</span> <b>' + esc(f.nom) + '</b> · ' + detailTxt(d, f)
          + (d.r === 'non' ? ' <button type="button" class="lien" data-corriger="' + esc(id) + '">${T("Corriger la fiche")}</button>' : '') + '</div>';
      });
    });
    if (rien) h += '<div class="ln" style="color:var(--tx-ok)">${T("Rien ne bloque.")}</div>';
    h += '</div><label style="display:flex;align-items:center;gap:.45rem"><input type="checkbox" id="v-double"' + (V.double ? ' checked' : '') + (OCCUPE || !LOT.verif ? ' disabled' : '') + '> ${T("Exiger une seconde personne pour approuver (double vérification)")}</label>';
    if (V.double) {
      if (V.approuve) h += '<div class="ln" style="color:var(--tx-ok)">✓ ${T("Approuvé par")} ' + esc(V.approuve.nom) + ' · ' + quand(V.approuve.le) + '</div>';
      else if (PU && PU.moi && V.par && PU.moi.id !== V.par.id) h += '<button type="button" class="prim" data-a="p-approuver">${T("Approuver la publication")}</button>';
      else h += '<div class="ln" style="color:var(--tx-att)">${T("Approbation par une seconde personne requise.")}</div>';
    }
    h += '</div><div><span class="h">${T("Fiches créées : vérifiées sur le site démo")}</span><span class="ln" style="color:var(--tx2)">${T("Fiches créées dans la boutique préparée. Publication requise.")} ${T("Pour un ensemble : la photo de chaque pièce aussi.")}</span><div data-pages="ip-vligne" style="display:flex;flex-direction:column;gap:.3rem;flex:1;min-height:0">';
    ids.forEach(function(id){
      var f = fiches()[id];
      if (!f.produitId) return;
      var e = relueF(f);
      if (!e) { h += '<div class="ln"><b>' + esc(f.nom) + '</b> · <span style="color:var(--tx2)">${T("pas encore relue")}</span></div>'; return; }
      var t = Object.keys(e.domaines || {}).map(function(dm){ var x = e.domaines[dm]; var ok = x.page === 'ok' && x.nom === 'ok' && x.prix === 'ok' && x.partage === 'ok';
        return '<span style="color:' + (ok ? 'var(--tx-ok)' : 'var(--tx-err)') + '">' + (ok ? '✓' : '✕') + ' ' + esc(dm) + '</span>' + (ok ? '' : ' (' + [x.page !== 'ok' ? (x.status === 403 ? '${T("accès refusé au site démo depuis ce poste : Base de données › Boutique de test")}' : (x.status ? '${T("page")} ' + x.status : '${T("le site démo ne répond pas")}')) : '', x.page === 'ok' && x.nom !== 'ok' ? '${T("nom absent")}' : '', x.page === 'ok' && x.prix !== 'ok' ? '${T("prix absent")}' : '', x.page === 'ok' && x.partage !== 'ok' ? '${T("sans image de partage")}' : ''].filter(Boolean).join(', ') + ')'); }).join(' · ');
      var ph = e.photos || { n: 0, rates: 0 };
      var ee = e.ensemble, pe = f.publication && f.publication.ensemble;
      var tE = ee ? ' · <span style="color:' + (ee.r === 'ok' ? 'var(--tx-ok)' : 'var(--tx-err)') + '">' + (ee.r === 'ok' ? '✓' : '✕') + ' ${T("ensemble")} ' + (ee.n - ee.rates) + ' / ' + ee.n + ' ${T("photos des pièces")}'
        + ((ee.sansFace || []).length ? ' (${T("sans photo de face :")} ' + esc(ee.sansFace.join(', ')) + ')' : '') + '</span>' : '';
      if (pe && pe.enregistre < pe.voulu) tE += ' · <span style="color:var(--tx-att)">! ${T("créée en pièce simple : la boutique n’a pas gardé l’ensemble")}</span>';
      h += '<div class="ln"><b>' + esc(f.nom) + '</b> · ' + t + ' · <span style="color:' + (ph.rates ? 'var(--tx-err)' : 'var(--tx-ok)') + '">' + (ph.n - ph.rates) + ' / ' + ph.n + ' ${T("photos")}</span>' + tE
        + ' <button type="button" class="lien" data-relire="' + esc(id) + '">${T("Relire")}</button></div>';
    });
    h += '</div></div></div>';
    corps.innerHTML = h;
    var pretes = ids.filter(function(id){ var f = fiches()[id]; return !f.produitId && f.verif && f.verif.verdict === 'prete'; });
    var creees = ids.filter(function(id){ return fiches()[id].produitId; }).length;
    var b = '<span class="msg" id="msg">' + (OCCUPE ? esc((PROG && PROG.quoi) || '') : (V.par ? '${T("Vérifié par")} ' + esc(V.par.nom) + ' · ' + quand(V.le) : '')) + '</span>';
    if (OCCUPE) b += '<button type="button" data-a="arreter">${T("Arrêter")}</button>';
    else {
      b += '<button type="button" data-a="accueil">${T("Lots")}</button><button type="button" data-a="p-rendu">${T("Rendu")}</button>';
      if (ids.some(function(id){ return !fiches()[id].produitId; })) b += '<button type="button" data-a="p-verifier">${T("Relancer les contrôles")}</button>';
      var aRelire = ids.filter(function(id){ return fiches()[id].produitId && !relueF(fiches()[id]); }).length;
      if (aRelire) b += '<button type="button" data-a="p-demo">${T("Vérifier sur le site démo")} (' + aRelire + ')</button>';
      if (pretes.length) b += '<button type="button" class="prim" data-a="p-publier"' + (V.double && !V.approuve ? ' disabled title="${T("Une seconde personne doit approuver")}"' : '') + '>${T("Créer")} ' + pretes.length + ' ${T("fiche(s) vérifiée(s)")}</button>';
      else if (creees) b += '<button type="button" class="prim" data-a="p-resume">${T("Voir le résumé")}</button>';
    }
    pied.innerHTML = b;
  }

  function vueResume(){
    var R = (PU && PU.resume) || { lignes: [], totaux: { creees: 0, aCompleter: 0, studio: 0, refaites: 0, originaux: 0, couts: {} } }, t = R.totaux;
    var h = '<div class="tuiles"><div class="tuile"><b style="color:var(--tx-ok)">' + t.creees + '</b><span>${T("fiche(s) créée(s)")}' + (t.ensembles ? ', ${T("dont")} ' + t.ensembles + ' ${T("en ensemble")}' : '') + '</span></div>'
      + '<div class="tuile"><b style="color:' + (t.aCompleter ? 'var(--tx-att)' : 'inherit') + '">' + t.aCompleter + '</b><span>${T("fiche(s) à compléter")}</span></div>'
      + '<div class="tuile"><b>' + t.studio + '</b><span>${T("photo(s) passée(s) au Studio")}' + (t.refaites ? ', ' + t.refaites + ' ${T("refaite(s)")}' : '') + '</span></div>'
      + '<div class="tuile"><b>' + t.originaux + '</b><span>${T("originaux gardés dans la Photothèque, sous le lot de cet import")}</span></div></div>';
    h += '<div data-pages="ip-resume" style="display:flex;flex-direction:column;flex:1;min-height:0">';
    R.lignes.forEach(function(l){
      var e = ETAT_RS[l.etat] || ['', l.etat];
      var faits = (l.faits || []).map(function(x){
        if (x.c === 'studio') return x.n + ' ${T("photo(s) passée(s) au Studio")}';
        if (x.c === 'categorie') return esc(libCat(x.v));
        if (x.c === 'couleur') return esc(x.v);
        if (x.c === 'composition') return '${T("composition confirmée sur l’étiquette")}';
        if (x.c === 'tailles') return x.n + ' ${T("taille(s)")} · ' + x.q + ' ${T("en stock")}';
        if (x.c === 'cabine') return '<span style="color:var(--tx-ok)">${T("dos placé, cabine prête")}</span>';
        if (x.c === 'sans_cabine') return '<span style="color:var(--tx-att)">' + (CAB_MOTS[CAB_R[l.groupe]] || '${T("cabine d’essayage à préparer")}') + '</span>';
        if (x.c === 'sku') return esc(x.v);
        if (x.c === 'ensemble') return '<span style="color:var(--tx)">${T("Ensemble :")} ' + esc((x.pieces || []).join(' + ')) + '</span>';
        if (x.c === 'ens_simple') return '<span style="color:var(--tx-att)">' + (x.quoi === 'perdu' ? '${T("créée en pièce simple : la boutique n’a pas gardé l’ensemble")}'
          : '${T("Pas de photo de face pour")} ' + esc((x.sans || []).join(', ')) + ' : ${T("créée en pièce simple, sans volet")}') + '</span>';
        return '';
      }).filter(Boolean).join(' · ');
      if (!l.produitId && l.motif) faits = esc(MOTIFS[l.motif] || l.motif) + (faits ? ' · ' + faits : '');
      if (l.enLigne && l.enLigne.r === 'non') faits = '<span style="color:var(--tx-att)">${T("À revoir sur le site démo : la page ou une photo ne répond pas comme prévu")}</span> · ' + faits;
      h += '<div class="rs-l">' + (l.image ? '<img src="' + esc(l.image) + '" alt="">' : '<span class="im0"></span>') + '<span class="n" title="' + esc(l.nom) + '">' + (l.ensemble ? '<span class="vf-ens">${T("Ensemble")} · ' + l.ensemble + '</span>' : '') + esc(l.nom) + '</span>'
        + '<span><span class="verd ' + e[0] + '">' + e[1] + '</span></span><span class="f">' + l.photos + ' ${T("photo(s)")} · ' + faits + '</span>'
        + (l.produitId ? '<button type="button" data-produit="' + esc(l.produitId) + '">${T("Ouvrir le produit")}</button>' : (l.etat !== 'laissee' ? '<button type="button" data-corriger="' + esc(l.groupe) + '">${T("Compléter la fiche")}</button>' : ''))
        + '</div>';
    });
    h += '</div>';
    corps.innerHTML = h;
    var c = t.couts || {};
    var b = '<span class="msg" id="msg">${T("Coût du lot :")} ' + dollars(c.total || 0) + ' (${T("Studio")} ' + dollars(c.studio || 0) + ' · ${T("analyse")} ' + dollars(c.analyse || 0) + ' · ${T("rédaction")} ' + dollars(c.fiches || 0) + ')</span>';
    var nCab = R.lignes.filter(function(l){ return l.cabine === 'a_faire'; }).length;
    if (nCab) b += '<button type="button" data-a="p-cabine">${T("Placer le dos et préparer la cabine")} (' + nCab + ')</button>';
    b += '<button type="button" data-a="p-copier">${T("Copier le résumé")}</button>';
    if (LOT.etape !== 'termine') b += '<button type="button" data-a="p-verif">${T("Vérification")}</button><button type="button" data-a="p-terminer">${T("Terminer le lot")}</button>';
    b += '<button type="button" class="prim" data-a="accueil">${T("Nouveau lot")}</button>';
    pied.innerHTML = b;
  }
  function texteResume(){
    var R = (PU && PU.resume) || { lignes: [], totaux: {} };
    var l = [LOT.nom];
    R.lignes.forEach(function(x){ var e = ETAT_RS[x.etat] || ['', x.etat]; var en = (x.faits || []).filter(function(y){ return y.c === 'ensemble'; })[0];
      l.push('- ' + x.nom + ' : ' + e[1] + (x.produitId ? ' (' + x.produitId + ')' : '') + ' · ' + x.photos + ' ${T("photo(s)")}' + (en ? ' · ${T("Ensemble :")} ' + (en.pieces || []).join(' + ') : '')); });
    return l.join(String.fromCharCode(10));
  }
  function publierListe(ids){
    OCCUPE = true; ARRET = false; PROG = { quoi: '${T("Création")}', i: 0, n: ids.length };
    dessiner();
    var arret = null;
    (function une(k){
      if (k >= ids.length || ARRET || arret) { finPublication(arret); return; }
      PROG.quoi = '${T("Création")} · ' + nomPieceF(ids[k]); dessiner();
      appeler('importphotos:publierUn', [LOT.id, ids[k], { sansCabine: true }]).then(function(r){
        recevoirP(r, true);
        if (r && !r.ok && ['session', 'droit', 'approbation_requise', 'maj_en_cours', 'pas_verifie'].indexOf(r.motif) >= 0) arret = r;
        else if (r && !r.ok) dire(nomPieceF(ids[k]) + ' : ' + expliquer(r), 'err');
        PROG.i = k + 1;
        une(k + 1);
      });
    })(0);
  }
  function finPublication(arret){
    var creees = gardeesP().filter(function(id){ return fiches()[id].produitId && !relueF(fiches()[id]); });
    if (arret || ARRET || !creees.length) { OCCUPE = false; PROG = null; dessiner(); if (arret) dire(expliquer(arret), 'err'); return; }
    // la boutique de test est à jour aussitôt : relue sans attendre
    relireEnLigne(creees, function(){
      var aCab = CAB_PRIX && !ARRET ? CAB_PRIX.pieces.filter(function(id){ return fiches()[id] && fiches()[id].produitId; }) : [];
      if (aCab.length) { var pr = CAB_PRIX.prix; CAB_PRIX = null; cabineSuite(aCab, pr); return; }
      OCCUPE = false; PROG = null; VUE_P = 'resume'; dessiner(); dire('${T("Fiches créées dans la boutique préparée. Publication requise.")}', 'bon'); });
  }
  /* (2026-12-27, « ça doit être automatisé aussi ») LA CABINE, à la suite de la création : trois pièces à la fois, chacune
     suivie jusqu'au bout, puis son dos désigné. CAB_PRIX : le prix annoncé et accepté avant « Créer » ; null = pas demandé. */
  var CAB_PRIX = null, CAB_R = {}, CAB_DEVIS = false;
  var CAB_MOTS = { cours: '${T("cabine en préparation. Réessayez plus tard.")}', ratee: '${T("un essayage est sorti raté : à reprendre depuis la fiche")}',
    echouee: '${T("un essayage a échoué, sans être facturé : à relancer")}', non_reconnue: '${T("face ou dos non reconnus comme photos du Studio : à confirmer depuis la fiche")}',
    identiques: '${T("la face et le dos viennent de la même photo")}', dos_inconnu: '${T("photos changées depuis l’importation : choisissez le dos dans la fiche")}',
    dos_refuse: '${T("la fiche n’a pas accepté le dos : réessayez")}' };
  function cabTexte(d){ return d.pieces.length + ' ${T("pièce(s), face et dos : au plus")} ' + szNombre(d.credits) + ' ${T("crédits")} (' + dollars(d.dollars) + ')'; }
  function cabineListe(ids, prix, fin){
    var file = ids.slice(), actifs = 0, faits = 0, arret = null, lot = LOT.id;
    var montrer = function(){ PROG = { quoi: '${T("Cabine d’essayage : environ deux minutes par pièce")}', i: faits, n: ids.length }; dessiner(); };
    var fini = function(id, e){ CAB_R[id] = e; actifs--; faits++; montrer(); suite(); };
    var tour = function(id, lancer, k){
      appeler('importphotos:cabinePiece', [lot, id, { lancer: lancer, prix: prix }]).then(function(r){
        var encore = r.ok ? r.etat === 'cours' : (!lancer && ['cabine_injoignable', 'echec', 'serveur_injoignable', 'delai'].indexOf(r.motif) >= 0);
        if (encore && k < 100) { setTimeout(function(){ tour(id, false, k + 1); }, 6000); return; }
        if (!r.ok && r.motif !== 'dos_refuse' && r.motif !== 'produit_introuvable') arret = arret || r;   // prix changé, plafond atteint… : plus rien ne part
        fini(id, r.ok ? r.etat : r.motif);
      });
    };
    var suite = function(){
      while (!arret && !ARRET && actifs < 3 && file.length) { actifs++; tour(file.shift(), true, 0); }
      if (!actifs) fin(arret);
    };
    montrer(); suite();
  }
  function cabineSuite(ids, prix){
    cabineListe(ids, prix, function(arret){
      OCCUPE = false; PROG = null; VUE_P = 'resume';
      chargerPU().then(function(){
        var n = ids.filter(function(id){ return CAB_R[id] === 'faite'; }).length;
        if (arret) dire('${T("Cabine interrompue :")} ' + expliquer(arret) + (arret.detail ? ' (' + arret.detail + ')' : ''), 'err');
        else dire(n + ' / ' + ids.length + ' ${T("pièce(s) : dos placé, cabine prête.")}', n === ids.length ? 'bon' : 'att');
      });
    });
  }
  // coût et entrepôt perdus par des fiches déjà créées : remis depuis le lot, une fois par ouverture, seulement là où c'est vide
  var RETABLI = {};
  function retablirFiches(id){
    if (OCCUPE || RETABLI[id] || !gardeesP().some(function(k){ var f = fiches()[k]; return f && f.produitId; })) return;
    RETABLI[id] = true;
    appeler('importphotos:retablir', [id]).then(function(r){
      if (!r || !r.ok) { RETABLI[id] = false; return; }
      if (r.echecs && r.echecs.length) dire('${T("Coût ou entrepôt non remis, à vérifier :")} ' + r.echecs.join(', '), 'err');
      else if (r.corrigees.length) dire('${T("Coût et entrepôt remis dans :")} ' + r.corrigees.join(', '), 'bon');
    });
  }
  function cabineReprendre(){
    if (OCCUPE || CAB_DEVIS) return;
    CAB_DEVIS = true; dire('${T("Calcul du coût…")}');
    appeler('importphotos:cabineDevis', [LOT.id, true]).then(function(d){
      CAB_DEVIS = false;
      if (!d.ok) { dire(expliquer(d), 'err'); return; }
      if (!d.pieces.length) { dire('${T("Aucun article prêt pour la cabine (face et dos requis).")}', 'att'); return; }
      if (d.ouverte !== false && d.prix == null) { dire(MOTIFS.cabine_injoignable, 'err'); return; }
      szConfirmer({ titre: '${T("Placer le dos et préparer la cabine ?")}', texte: d.ouverte === false ? '${T("La cabine est fermée : le dos est placé, sans aucun essayage.")}' : cabTexte(d) + '. ${T("Ce qui est déjà payé ne l’est pas deux fois.")}',
        note: d.sans.length ? '${T("Laissées de côté, sans photo du Studio :")} ' + d.sans.join(', ') : '', oui: '${T("Lancer")}' }).then(function(oui){
          if (!oui || OCCUPE) return;
          OCCUPE = true; ARRET = false; VUE_P = 'verif'; cabineSuite(d.pieces, d.prix);
        });
    });
  }
  // relue sur le site démo ; une relecture d'avant, faite sur la vraie boutique, ne compte pas
  function relueF(f){ return f && f.enLigne && f.enLigne.demo ? f.enLigne : null; }
  function relireEnLigne(ids, fin){
    (function une(k){
      if (k >= ids.length || ARRET) { fin(); return; }
      PROG = { quoi: '${T("Vérification sur le site démo")} · ' + nomPieceF(ids[k]), i: k, n: ids.length }; dessiner();
      appeler('importphotos:enLigne', [LOT.id, ids[k]]).then(function(r){ recevoirP(r, true); une(k + 1); });
    })(0);
  }
  function corriger(id){
    appeler('importphotos:fichesRouvrir', [LOT.id]).then(function(r){
      if (!recevoirF(r, true)) { dessiner(); return; }
      PU = null; VUE_P = ''; VUE_F = 'fiche'; SEL_F = id; dessiner();
    });
  }

  function estimer(){
    clearTimeout(T_EST);
    T_EST = setTimeout(function(){
      if (!LOT) return;
      if (!aFaire().length) {
        ESTIME = null; if (!(LOT.groupes || []).some(function(g){ return g.ensemble; })) { DECOMPO = null; return; }
        var idL = LOT.id;
        appeler('importphotos:decompoPlan', [idL]).then(function(r){ if (!LOT || LOT.id !== idL) return; DECOMPO = r.ok ? r.decompo : null; if (!OCCUPE && LOT.etape === 'studio') dessiner(); });
        return;
      }
      appeler('importphotos:studioEstimer', [LOT.id]).then(function(r){
        if (r.ok) { ESTIME = r; if (!OCCUPE) LOT = r.lot; DECOMPO = r.decompo || null; } else { ESTIME = null; dire(expliquer(r), 'err'); }
        if (!OCCUPE) dessiner();
      });
    }, 250);
  }
  function studioChoisir(ch){
    return appeler('importphotos:studioChoisir', [LOT.id, ch]).then(function(r){
      if (r.ok) { LOT = r.lot; ESTIME = null; dessiner(); estimer(); } else dire(expliquer(r), 'err');
    });
  }
  function ouvrirStudio(){
    return appeler('importphotos:studioPlan', [LOT.id]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      LOT = r.lot; VUE_ST = aRegarder().some(function(p){ return !p.studio.choix; }) && !aFaire().length ? 'qualite' : 'plan';
      dessiner(); estimer();
    });
  }
  /* (2026-12-20, sa demande : « juste me donner un pourcentage directement sur la photo en cours de génération et
     l'actualiser à la fin ») PCT[photo] : { pct, phase, essai } lu chaque 1,5 s (importphotos:avancement) ; la tuile
     est mise à jour SUR PLACE (pas de redessin de la page). */
  var PCT = {}, T_PCT = 0;
  /* (2026-12-29, son signalement : la progression absente, surtout après un arrêt) LA PHOTO EN COURS se retient par son numéro : le lot peut
     être relu pendant le travail, sa marque « en cours » se perdait avec l ancienne copie. */
  var EN_COURS = '';
  function enLot(id){ return LOT ? LOT.photos.filter(function(x){ return x.id === id; })[0] : null; }
  function finPct(id){ clearInterval(T_PCT); if (id) delete PCT[id]; EN_COURS = ''; }
  function pctTexte(a){
    if (!a || a.phase === 'attente') return ['…', '${T("préparation")}', 3];
    if (a.phase === 'preparation') return [a.pct + ' %', '${T("préparation")}', a.pct];
    if (a.phase === 'couleur') return [a.pct + ' %', '${T("couleur")}', a.pct];
    if (a.phase === 'rangement') return [a.pct + ' %', '${T("enregistrement")}', a.pct];
    if (a.phase === 'controle') return FINITION ? ['✓', '${T("finition")}', 100] : ['✓', '${T("contrôle de qualité…")}', 100];
    if (FINITION) return [a.pct + ' %', '${T("finition")}', a.pct];
    return [a.pct + ' %', a.essai > 1 ? '${T("2ᵉ essai")}' : '${T("génération")}', a.pct];
  }
  function pctHtml(id){
    var t = pctTexte(PCT[id]);
    return '<span class="st-pct" data-stpct="' + esc(id) + '">' + esc(t[0]) + '<small>' + esc(t[1]) + '</small><i><b style="width:' + t[2] + '%"></b></i></span>';
  }
  function suivrePct(id){
    clearInterval(T_PCT);
    PCT[id] = null; EN_COURS = id;
    T_PCT = setInterval(function(){
      if (!LOT) return;
      appeler('importphotos:avancement', [LOT.id, id]).then(function(a){
        if (!a || !a.ok || EN_COURS !== id) return;
        PCT[id] = a;
        var el = document.querySelector('[data-stpct="' + id + '"]');
        if (el) el.outerHTML = pctHtml(id);
      });
    }, 1500);
  }
  function majPhoto(np){ LOT.photos.forEach(function(p, j){ if (p.id === np.id) LOT.photos[j] = np; }); }
  /* (2026-12-27, sa demande : « corrige toutes les photos déjà traitées », sans repayer de crédit) la finition d'avant
     collait les franges : elle est refaite, photo par photo, sur le rendu déjà payé. */
  var FINITION = false;
  // une vue de côté ou de dos pas encore accordée à SA photo de face (le même choix que faceDe, au moteur)
  function vueStP(p){ return p.studio.vue || (p.analyse && p.analyse.vue) || (p.role === 'dos' ? 'dos' : 'face'); }
  function aAccorder(p){ var hors = ['ecarter', 'etiquette'], bon = function(q){ return hors.indexOf(q.role) < 0 && q.studio && q.studio.geste === 'fantome' && q.studio.etat === 'fait' && q.studio.resultat && q.studio.choix !== 'original'; };
    if (!p.groupe || !bon(p) || vueStP(p) === 'face') return false;
    var f = LOT.photos.filter(function(q){ return q.id !== p.id && q.groupe === p.groupe && (q.piece || 0) === (p.piece || 0) && bon(q) && vueStP(q) === 'face'; })[0];
    return !!f && p.studio.vuesDe !== f.studio.resultat.id + ':2'; }
  function aFinir(){ return LOT ? LOT.photos.filter(function(p){ var s = p.studio || {}; return p.role !== 'ecarter' && s.etat === 'fait' && s.resultat && (s.geste === 'fantome' ? s.finition !== 6 || aAccorder(p) : s.geste === 'humain' && s.mqCouleur !== 4); }) : []; }
  function btnFinition(){ var n = aFinir().length; return n ? '<button type="button" data-a="st-finition" title="${T("Couleur, luminosité et contours corrigés, sans crédit The New Black. Un bras plié demande « Refaire droites ».")}">${T("Corriger les photos")} (' + n + ')</button>' : ''; }
  /* (2026-12-29, ses captures : « les vêtements sont toujours croches ») un bras plié demande une NOUVELLE génération : proposée d un coup, avec
     son prix, jamais lancée sans son accord. */
  function croches(){ return LOT ? LOT.photos.filter(function(p){ var s = p.studio || {}; return p.role !== 'ecarter' && s.geste === 'fantome' && s.etat === 'fait' && s.resultat && s.choix !== 'original'
    && (s.consigne !== 2 || ((s.qc && s.qc.controles) || []).some(function(c){ return (c.cle === 'droit' && c.r !== 'ok') || (c.cle === 'plis' && c.r === 'non'); })); }) : []; }
  function btnDroites(){ return croches().length ? '<button type="button" data-a="st-droites" title="${T("Trouver les vêtements de travers ou au bras plié, et les refaire droits. Le prix s’affiche avant.")}">${T("Refaire droites…")}</button>' : ''; }
  function confirmerDroites(){
    if (OCCUPE || !LOT) return;
    dire('${T("Recherche des vêtements de travers…")}');
    appeler('importphotos:droitesPlan', [LOT.id]).then(function(r){
      if (!r.ok) { dire(expliquer(r), 'err'); return; }
      LOT = r.lot; dessiner();
      var L = LOT.photos.filter(function(p){ return r.ids.indexOf(p.id) >= 0; });
      if (!L.length) { dire('${T("Aucun vêtement de travers trouvé. Une vue de côté se vérifie à l’œil : « Refaire » la reprend seule.")}', 'bon'); return; }
      dire('');
      szConfirmer({ titre: '${T("Refaire ces photos droites ?")}', texte: '${T("Le vêtement est de travers ou garde la pose du mannequin. Une nouvelle image est générée à partir de votre photo : droit, manches le long du corps, repassé.")}',
        liste: L.map(function(p){ return p.ordre + ' · ' + nomPhoto(p); }), listeTitre: '${T("Photos")}',
        note: '${T("Coût estimé :")} ' + dollars(r.total) + (r.credits ? ' (' + r.credits + ' ${T("crédit(s) The New Black")})' : '') + '. ${T("Une seule génération par photo. Pour essayer d’abord sur une seule : « Refaire », au contrôle de qualité.")}',
        oui: '${T("Refaire")}' }).then(function(oui){ if (oui) lancerStudio(L, ''); });
    });
  }
  function confirmerFinition(){
    var L = aFinir(); if (!L.length || OCCUPE) return;
    szConfirmer({ titre: '${T("Corriger les photos ?")}', texte: L.length + ' ${T("photo(s) : couleur, luminosité et contours corrigés. Sur un mannequin virtuel, la peau et les cheveux gardent leur vraie couleur.")}',
      note: '${T("Aucun crédit The New Black. Traitement :")} ' + dollars(Math.ceil(L.reduce(function(t, p){ return t + (p.studio.geste === 'humain' ? 1.5 : 0.4); }, 0)) / 100) + ' ${T("environ.")}', oui: '${T("Corriger")}' })
      .then(function(oui){ if (oui) lancerFinition(L); });
  }
  function lancerFinition(L){
    OCCUPE = true; ARRET = false; FINITION = true; VUE_ST = 'plan';
    PROG = { quoi: '${T("Correction des photos")}', i: 0, n: L.length };
    var faites = 0, rates = [], perdues = [], arret = null, tordues = [], accordees = [], laissees = [];
    (function une(k){
      if (k >= L.length || ARRET || arret) {
        OCCUPE = false; FINITION = false; PROG = null; finPct();
        charger(LOT.id).then(function(){
          if (arret) dire(expliquer(arret), 'err');
          else if (perdues.length) dire(faites + ' ${T("photo(s) corrigée(s)")} · ' + perdues.length + ' ${T("image source expirée : à refaire si le résultat ne convient pas. Photos n°")} ' + perdues.join(', ') + (rates.length ? ' · ' + rates.length + ' ${T("non corrigée(s), laissées telles quelles :")} ' + expliquer(rates[0]) : ''), 'att');
          else if (rates.length) dire(faites + ' ${T("photo(s) corrigée(s)")} · ' + rates.length + ' ${T("non corrigée(s), laissées telles quelles :")} ' + expliquer(rates[0]), 'att');
          else if (tordues.length) dire(faites + ' ${T("photo(s) corrigée(s)")} · ${T("encore de travers, « Refaire droites » les reprend. Photos n°")} ' + tordues.join(', '), 'att');
          else if (laissees.length) dire(faites + ' ${T("photo(s) corrigée(s)")} · ${T("couleur différente de la vue de face, non accordée. Photos n°")} ' + laissees.join(', ') + (accordees.length ? ' · ${T("accordées, à vérifier :")} ' + accordees.join(', ') : ''), 'att');
          else if (accordees.length) dire(faites + ' ${T("photo(s) corrigée(s)")} · ${T("couleur accordée à la vue de face, à vérifier. Photos n°")} ' + accordees.join(', '), 'att');
          else dire(faites + ' ${T("photo(s) corrigée(s)")}', 'bon');
        });
        return;
      }
      var id = L[k].id, p = LOT.photos.filter(function(x){ return x.id === id; })[0];
      if (!p) { une(k + 1); return; }
      PROG.quoi = '${T("Correction des photos")} · ' + nomPhoto(p);
      p.studio.etat = 'cours'; suivrePct(id); dessiner();
      appeler('importphotos:refaireFinition', [LOT.id, id]).then(function(r){
        finPct(id); p = enLot(id) || p; p.studio.etat = 'fait'; if (r.accordee) accordees.push(p.ordre); if (r.laissee) laissees.push(p.ordre);
        if (r.ok && r.photo) { majPhoto(r.photo); faites++; if (r.aRedresser) tordues.push(p.ordre); }
        else if (r.motif === 'rendu_expire' || r.motif === 'rendu_introuvable') { if (r.photo) majPhoto(r.photo); if (r.aRedresser) tordues.push(p.ordre); perdues.push(p.ordre); }
        else { rates.push(r); if (rates.length >= 2 && !faites) arret = r; }
        if (!r.ok && ['plafond', 'session', 'droit', 'droit_photos', 'cle_absente', 'maj_en_cours', 'studio_ferme', 'operation_inconnue'].indexOf(r.motif) >= 0) arret = r;
        PROG.i = k + 1; une(k + 1);
      });
    })(0);
  }
  /* mannequin virtuel : le dos après le devant — la première photo du vêtement donne le visage aux suivantes. (2026-12-29, sa
     capture : la photo 3 sautée) ⚠ DANS SON VÊTEMENT SEULEMENT : tous les dos partaient à la fin du LOT entier. */
  function ordreStudio(liste){
    var estDos = function(p){ return p.studio.geste === 'humain' && (p.studio.vue || (p.analyse && p.analyse.vue) || p.role) === 'dos'; };
    var cles = [], par = {};
    liste.forEach(function(p){ var k = p.groupe ? 'g:' + p.groupe : 'p:' + p.id; if (!par[k]) { par[k] = []; cles.push(k); } par[k].push(p); });
    return cles.reduce(function(t, k){ return t.concat(par[k].filter(function(p){ return !estDos(p); }), par[k].filter(estDos)); }, []);
  }
  // confirme : le prix de la décomposition a été montré ; sinon, seule la recomposition (sans frais) suit
  function lancerStudio(liste, palier, confirme){
    liste = ordreStudio(liste);
    OCCUPE = true; ARRET = false; VUE_ST = 'plan'; clearTimeout(T_EST);
    PROG = { quoi: '${T("Studio")}', i: 0, n: liste.length,
      cred: ESTIME && ESTIME.prixCredit > 0 ? { fait: 0, prevu: ESTIME.credits || 0, prix: ESTIME.prixCredit } : null };
    dessiner();
    var arret = null, decompose = false, dcRefus = null, decomposer = !(LOT.studio || {}).sansDecompo && (LOT.groupes || []).some(function(g){ return g.ensemble; }), prevues = {}, prixPiece = (DECOMPO && DECOMPO.unite) || 0;
    if (confirme && dcActif()) DECOMPO.groupes.forEach(function(g){ prevues[g.id] = g.aIsoler; });
    (function une(k){
      if (k >= liste.length && !ARRET && !arret && !decompose && decomposer) {
        decompose = true; finPct();
        appeler('importphotos:decompoPlan', [LOT.id]).then(function(r){
          // au prix annoncé avant le lancement, jamais plus : une pièce de plus attend sa confirmation
          var L2 = r.ok ? r.decompo.groupes.filter(function(g){ return g.prete && g.aIsoler.every(function(i){ return (prevues[g.id] || []).indexOf(i) >= 0; }); }) : [];
          if (!L2.length) { une(k); return; }
          decomposerGroupes(L2, prixPiece, function(refus){ if (refus) dcRefus = refus; une(k); });
        });
        return;
      }
      if (k >= liste.length || ARRET || arret) {
        OCCUPE = false; PROG = null; VUE_ST = aRegarder().length ? 'qualite' : 'plan';
        finPct();
        charger(LOT.id).then(function(){ if (!OCCUPE) estimer(); });
        if (arret) dire(expliquer(arret), 'err'); else if (ARRET) dire('${T("Arrêté : les photos restantes attendent.")}', 'att');
        else if (dcRefus) dire('${T("Ensemble non décomposé :")} ' + expliquer(dcRefus) + (dcRefus.motif === 'depot' && dcRefus.detail ? ' (' + dcRefus.detail + ')' : ''), 'err');
        else dire('${T("Studio terminé : regardez le contrôle de qualité.")}', 'bon');
        return;
      }
      var p = enLot(liste[k].id);
      if (!p) { une(k + 1); return; }
      PROG.quoi = '${T("Studio")} · ' + nomPhoto(p);
      p.studio.etat = 'cours'; SEL_QC = p.id;
      suivrePct(p.id);
      dessiner();
      appeler('importphotos:studioUn', [LOT.id, p.id, palier || '']).then(function(r){
        finPct(p.id);
        if (PROG.cred && r && r.ok && PROG.cred.prix > 0) PROG.cred.fait += Math.round((Number(r.cout) || 0) / PROG.cred.prix);
        if (r.photo) majPhoto(r.photo);
        if (!r.ok && ['budget', 'plafond', 'prix_change', 'session', 'droit', 'droit_photos', 'cle_absente', 'maj_en_cours'].indexOf(r.motif) >= 0) arret = r;
        PROG.i = k + 1;
        une(k + 1);
      });
    })(0);
  }
  /* ══ L ENSEMBLE DÉCOMPOSÉ (2026-12-28, sa question : « où est mon vêtement décomposé ? ») ══ */
  var DECOMPO = null;
  function dcActif(){ return !!(DECOMPO && DECOMPO.actif && !DECOMPO.erreur && DECOMPO.groupes.length); }
  function dcPrix(){ return dcActif() ? { total: DECOMPO.total + (DECOMPO.teinte || 0), credits: DECOMPO.credits } : { total: 0, credits: 0 }; }
  function dcPrets(){ return DECOMPO && !DECOMPO.erreur ? DECOMPO.groupes.filter(function(g){ return g.prete; }) : []; }
  function dcTeinte(L){ return L.reduce(function(t, g){ return t + (g.teinte || 0); }, 0); }
  function corrections(){ return btnFinition() + btnDroites() + btnDecompo(); }
  function btnDecompo(){
    var L = dcPrets(), t0 = dcTeinte(L), n = L.reduce(function(t, g){ return t + g.aIsoler.length; }, 0);
    if (!L.length || aFaire().length) return '';
    return '<button type="button" data-a="st-decompo">' + (n ? '${T("Décomposer l’ensemble")} · ' + dollars(DECOMPO.unite * n + t0) : '${T("Mettre à jour l’image de l’ensemble")}' + (t0 ? ' · ' + dollars(t0) : '')) + '</button>';
  }
  function confirmerDecompo(){
    var L = dcPrets(), n = L.reduce(function(t, g){ return t + g.aIsoler.length; }, 0), prix = DECOMPO && DECOMPO.unite;
    if (!L.length || OCCUPE) return;
    var go = function(){ OCCUPE = true; ARRET = false; decomposerGroupes(L, prix, function(refus){ finDecompo(refus); }); };
    var t0 = dcTeinte(L);
    if (!n && !t0) { go(); return; }
    if (!n) { szConfirmer({ titre: '${T("Mettre à jour l’image de l’ensemble ?")}', texte: '${T("Les vêtements du mannequin prennent la couleur exacte de leurs pièces, puis l’image principale est recomposée.")}', liste: L.map(function(g){ return g.nom; }), listeTitre: '${T("Le détail")}', note: '${T("Coût estimé :")} ' + dollars(t0) + '. ${T("Aucun crédit The New Black.")}', oui: '${T("Mettre à jour")}' }).then(function(oui){ if (oui) go(); }); return; }
    szConfirmer({ titre: '${T("Décomposer l’ensemble ?")}', texte: '${T("Chaque pièce est isolée, puis réunie avec la photo portée dans l’image principale.")}',
      liste: L.map(function(g){ return g.nom + ' — ' + (g.noms.join(', ') || '${T("pièces déjà isolées")}'); }), listeTitre: '${T("Le détail")}',
      note: '${T("Coût estimé :")} ' + dollars(prix * n + t0) + ' (' + Math.round(DECOMPO.credits * n / Math.max(1, DECOMPO.n)) + ' ${T("crédit(s) The New Black")}).', oui: '${T("Décomposer")}' })
      .then(function(oui){ if (oui) go(); });
  }
  var TEINTE_RATEE = 0;
  function finDecompo(refus){
    OCCUPE = false; PROG = null; clearInterval(T_PCT); VUE_ST = 'qualite';
    charger(LOT.id).then(function(){ estimer(); if (refus) dire(expliquer(refus) + (refus.motif === 'depot' && refus.detail ? ' (' + refus.detail + ')' : ''), 'err'); else if (ARRET) dire('${T("Arrêté.")}', 'att'); else if (TEINTE_RATEE) dire('${T("Image de l’ensemble prête. La couleur d’un vêtement du mannequin n’a pas pu être accordée : regardez-le.")}', 'att'); else dire('${T("Image de l’ensemble prête.")}', 'bon'); });
  }
  function decomposerGroupes(L, prix, fin){
    var F = []; L.forEach(function(g){ g.aIsoler.forEach(function(i, k){ F.push({ g: g, i: i, nom: g.noms[k] }); }); F.push({ g: g, i: -1 }); });
    PROG = { quoi: '', i: 0, n: F.length }; var RATE = null; TEINTE_RATEE = 0;   // un montage non rangé n arrête pas les autres ensembles : dit à la fin
    (function un(k){
      if (k >= F.length || ARRET) { clearInterval(T_PCT); fin(RATE); return; }
      var x = F[k];
      PROG.i = k; PROG.quoi = x.i < 0 ? '${T("Image de l’ensemble")} · ' + x.g.nom : '${T("Pièce isolée")} · ' + x.nom;
      VUE_ST = 'qualite'; SEL_QC = 'ens:' + x.g.id; clearInterval(T_PCT); DC_PCT = '';
      if (x.i >= 0) T_PCT = setInterval(function(){
        appeler('importphotos:avancement', [LOT.id, 'ens:' + LOT.id + ':' + x.g.id + ':' + x.i]).then(function(a){ if (!a || !a.ok || a.pct == null) return; DC_PCT = a.pct + ' %'; var el = document.getElementById('dc-pct'); if (el) el.textContent = DC_PCT; }); }, 1500);
      dessiner();
      appeler(x.i < 0 ? 'importphotos:decomposerMontage' : 'importphotos:decomposerPiece', x.i < 0 ? [LOT.id, x.g.id] : [LOT.id, x.g.id, x.i, prix]).then(function(r){
        if (!r.ok && !(x.i < 0 && r.motif === 'depot')) { clearInterval(T_PCT); fin(r); return; }
        if (!r.ok) RATE = r; TEINTE_RATEE += r.teinteRatee || 0;
        if (r.lot) LOT = r.lot;
        un(k + 1);
      });
    })(0);
  }
  var DC_PCT = '';
  function groupesEns(){ return (LOT.groupes || []).filter(function(g){ return g.ensemble && ((g.decompo && (g.decompo.montage || (g.decompo.pieces || []).length)) || SEL_QC === 'ens:' + g.id); }); }
  function vueEnsQc(g){
    var d = g.decompo || {}, P = g.ensemble.pieces || [];
    var h = '<div class="qc-t"><h2 title="' + esc(g.nom) + '">' + esc(g.nom) + '</h2><span class="tr">' + (OCCUPE ? esc((PROG && PROG.quoi) || '') + ' <b id="dc-pct">' + esc(DC_PCT) + '</b>' : '${T("Image principale de l’ensemble")}') + '</span></div>';
    h += '<div class="qc-ens"><div class="cadre">' + (d.montage && d.montage.url ? '<img src="' + esc(d.montage.url) + '" alt="${T("Image principale de l’ensemble")}">' : '<span style="color:#5a6574;font-size:.85rem">${T("À composer")}</span>') + '</div><div class="pcs">';
    P.forEach(function(x, i){
      var iso = d.pieces && d.pieces[i], u = (iso && iso.url) || (d.faces && d.faces[i]) || '';
      h += '<div class="cadre"><span class="lb">' + esc(x.nom) + '</span>' + (u ? '<img src="' + esc(u) + '" alt="">' : '<span style="color:#5a6574;font-size:.85rem">${T("À isoler")}</span>')
        + (iso && !OCCUPE && DECOMPO && LOT.etape === 'studio' ? '<button type="button" class="ref" data-dcref="' + esc(g.id) + ':' + i + '">${T("Refaire")}</button>' : '') + '</div>';
    });
    return h + '</div></div>';
  }
  function refairePiece(cle){
    var c = cle.lastIndexOf(':'), gid = cle.slice(0, c), i = parseInt(cle.slice(c + 1), 10), g = LOT.groupes.filter(function(x){ return x.id === gid; })[0];
    if (!g || OCCUPE) return;
    appeler('importphotos:decompoPlan', [LOT.id, true]).then(function(r){
      if (!r.ok || !(r.decompo.unite > 0)) { dire(expliquer(r.ok ? { motif: r.decompo.erreur || 'estimation' } : r), 'err'); return; }
      szConfirmer({ titre: '${T("Refaire cette pièce ?")}', texte: g.ensemble.pieces[i].nom, note: '${T("Coût estimé :")} ' + dollars(r.decompo.unite) + '.', oui: '${T("Refaire")}' })
        .then(function(oui){ if (!oui) return; OCCUPE = true; ARRET = false; decomposerGroupes([{ id: gid, nom: g.nom, aIsoler: [i], noms: [g.ensemble.pieces[i].nom], prete: true }], r.decompo.unite, finDecompo); });
    });
  }
  function confirmerLancement(){
    var L = aFaire();
    if (!L.length || !ESTIME) return;
    var det = [];
    (ESTIME.lignes || []).forEach(function(l){ det.push(l.n + ' × ' + libDe(GESTES, l.geste) + (l.palier && l.geste === 'fantome' ? ' (' + libDe(PALIERS, l.palier) + ')' : '') + ' — ' + dollars(l.unite) + ' ${T("chacune")}'); });
    if (dcActif()) det.push(DECOMPO.n + ' × ${T("pièce d’ensemble isolée")} — ' + dollars(DECOMPO.unite) + ' ${T("chacune")}');
    szConfirmer({ titre: '${T("Lancer le Studio ?")}', texte: L.length + ' ${T("photo(s) seront traitées, puis contrôlées une à une.")}',
      liste: det, listeTitre: '${T("Le détail")}',
      note: '${T("Coût estimé :")} ' + dollars(ESTIME.total + dcPrix().total) + (ESTIME.credits + dcPrix().credits ? ' (' + (ESTIME.credits + dcPrix().credits) + ' ${T("crédit(s) The New Black")})' : '') + (ESTIME.max > ESTIME.total + 0.0001 ? ' · ${T("jusqu’à")} ' + dollars(ESTIME.max) + ' ${T("si des reprises sont nécessaires")}' : '') + ' · ${T("contrôle IA")} ~' + dollars(ESTIME.ia) + '.',
      oui: '${T("Lancer")}' })
      .then(function(oui){ if (oui) lancerStudio(L, '', true); });
  }

  function dessiner(){
    tete();
    if (!LOT) vueAccueil();
    else if (['rendu', 'verification', 'publication', 'termine'].indexOf(LOT.etape) >= 0 || (LOT.etape === 'fiches_pretes' && VUE_P === 'rendu')) {
      if (!PU) { corps.innerHTML = ''; chargerPU(); return; }
      if (!VUE_P) VUE_P = LOT.etape === 'termine' ? 'resume' : (LOT.etape === 'rendu' || LOT.etape === 'fiches_pretes' ? 'rendu' : 'verif');
      if (VUE_P === 'resume') vueResume(); else if (VUE_P === 'verif') vueVerif(); else vueRendu();
    }
    else if (LOT.etape === 'fiches_pretes' && !OCCUPE) vueFichesPretes();
    else if (LOT.etape === 'fiches' || LOT.etape === 'fiches_pretes') { if (!FI) { corps.innerHTML = ''; ouvrirFiches(); } else if (VUE_F === 'questions') vueQuestions(); else vueFiche(); }
    else if (LOT.etape === 'studio_fini' && !OCCUPE) vueFin();
    else if (LOT.etape === 'studio' || LOT.etape === 'studio_fini') { if (VUE_ST === 'qualite') vueQualite(); else if (VUE_ST === 'mannequin') vueMannequin(); else vueStudio(); }
    else if (OCCUPE || !(LOT.groupes || []).length || LOT.etape === 'depot' || LOT.etape === 'analyse') vueTravail();
    else vueRegroupement();
  }

  function charger(lotId){
    return appeler('importphotos:etat', [lotId || '']).then(function(r){
      if (!r.ok) { corps.innerHTML = ''; dire(expliquer(r), 'err'); return; }
      LOTS = r.lots || []; CATS = r.categories || [];
      if (!r.lot || !LOT || r.lot.id !== LOT.id) { FI = null; SEL_F = ''; VUE_F = 'fiche'; PU = null; VUE_P = ''; SEL_R = ''; }
      else PU = null;
      LOT = r.lot || null;
      if (LOT && (LOT.etape === 'fiches' || LOT.etape === 'fiches_pretes')) FI = null;   // relu par fichesPlan (les contrôles)
      if (LOT && LOT.etape === 'studio' && (VUE_ST === 'plan' || VUE_ST === 'mannequin') && !OCCUPE) estimer();
      dessiner();
      vignettesPoste();
    });
  }
  // les photos gardées sur le poste (pas encore importées) : leurs vignettes, relues par paquets de 60
  function vignettesPoste(){
    if (!LOT) return;
    var ids = LOT.photos.filter(function(p){ return p.local && !VIGN[p.id]; }).map(function(p){ return p.id; }).slice(0, 60);
    if (!ids.length) return;
    var lotId = LOT.id;
    appeler('importphotos:vignettes', [lotId, ids]).then(function(r){
      if (!r || !r.ok || !LOT || LOT.id !== lotId) return;
      var n = 0; Object.keys(r.vignettes || {}).forEach(function(id){ VIGN[id] = r.vignettes[id]; n++; });
      if (n) { if (!OCCUPE) dessiner(); if (n === ids.length) vignettesPoste(); }
    });
  }
  /* APRÈS LE TRI (2026-12-07, sa demande) : les photos CHOISIES entrent dans la Photothèque, une à la fois ;
     chacune y prend son identité (id, adresse). Les écartées restent sur le poste, et partent avec le lot. */
  function deposerListe(suite){
    var L = LOT.photos.filter(function(p){ return p.local && p.role !== 'ecarter'; });
    if (!L.length) { if (suite) suite(); else dessiner(); return; }
    OCCUPE = true; ARRET = false; PROG = { quoi: '${T("Importation des photos choisies dans la Photothèque")}', i: 0, n: L.length };
    dessiner();
    var echecs = 0, arret = null;
    (function une(k){
      if (k >= L.length || ARRET || arret) {
        OCCUPE = false; PROG = null; dessiner();
        if (arret) dire(expliquer(arret), 'err');
        else if (ARRET) dire('${T("Arrêté : relancez « Importer les photos choisies » pour continuer.")}', 'att');
        else if (echecs) dire(echecs + ' ${T("photo(s) n’ont pas pu être importées : relancez « Importer les photos choisies ».")}', 'att');
        else { dire(L.length + ' ${T("photo(s) choisie(s) importée(s) dans la Photothèque.")}', 'bon'); if (suite) suite(); }
        return;
      }
      var id = L[k].id;
      ETAT_PH[id] = { t: '${T("importation…")}', c: 'att' }; dessiner();
      appeler('importphotos:deposer', [LOT.id, id]).then(function(r){
        delete ETAT_PH[id];
        if (r && r.ok && r.photo) {
          if (VIGN[r.ancien]) { VIGN[r.photo.id] = VIGN[r.ancien]; if (r.photo.id !== r.ancien) delete VIGN[r.ancien]; }
          LOT.photos.forEach(function(p, j){ if (p.id === r.ancien) LOT.photos[j] = r.photo; });
        } else {
          echecs++; ETAT_PH[id] = { t: '${T("importation ratée")}', c: 'err' };
          if (r && ['droit', 'droit_photos', 'session', 'lot_pas_confirme'].indexOf(r.motif) >= 0) arret = r;
        }
        PROG.i = k + 1; une(k + 1);
      });
    })(0);
  }

  // ── lire les fichiers : photos ou dossier (glissés ou choisis), dans l ordre des noms ──
  function lireEntree(e, out){
    return new Promise(function(ok){
      if (!e) { ok(); return; }
      if (e.isFile) { e.file(function(f){ out.push(f); ok(); }, function(){ ok(); }); return; }
      if (!e.isDirectory) { ok(); return; }
      var r = e.createReader(), tout = [];
      (function suite(){
        r.readEntries(function(es){
          if (!es.length) { Promise.all(tout.map(function(x){ return lireEntree(x, out); })).then(function(){ ok(); }); return; }
          tout = tout.concat(Array.prototype.slice.call(es)); suite();
        }, function(){ ok(); });
      })();
    });
  }
  function lireFichier(f){
    return new Promise(function(ok){
      var l = new FileReader();
      l.onload = function(){ ok(String(l.result || '')); };
      l.onerror = function(){ ok(''); };
      l.readAsDataURL(f);
    });
  }
  function vignette(d){
    return new Promise(function(ok){
      var i = new Image();
      i.onload = function(){
        try {
          var s = Math.min(1, 360 / Math.max(i.naturalWidth, i.naturalHeight));
          var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(i.naturalWidth * s)); c.height = Math.max(1, Math.round(i.naturalHeight * s));
          c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/jpeg', 0.82));
        } catch (e) { ok(''); }
      };
      i.onerror = function(){ ok(''); };
      i.src = d;
    });
  }
  function triNoms(a, b){ return String(a.name).localeCompare(String(b.name), undefined, { numeric: true, sensitivity: 'base' }); }

  /* (2026-12-07, sa demande) LE HEIC DES IPHONE : Chromium ne le lit pas ; l application le décode (libheif) et rend un
     JPEG, qui suit ensuite le chemin de toutes les photos. Le nom garde sa trace : IMG_0123.heic devient IMG_0123.jpg. */
  function estHeic(f){ return /hei[cf]/i.test(f.type || '') || /[.]hei[cf]$/i.test(f.name || ''); }
  function lirePhoto(f){
    return lireFichier(f).then(function(d){
      if (!d || !estHeic(f)) return { d: d, nom: f.name };
      return appeler('importphotos:heic', [d]).then(function(r){
        if (r && r.ok && r.image) return { d: r.image, nom: String(f.name).replace(/[.]hei[cf]$/i, '') + '.jpg' };
        return { d: '', nom: f.name, motif: (r && r.motif) || 'heic_illisible' };
      });
    });
  }
  function recevoir(fichiers){
    if (OCCUPE) return;
    var lourds = 0;
    var L = fichiers.filter(function(f){
      if (!estHeic(f) && !/^image[/](jpeg|png|webp)$/.test(f.type)) return false;
      if (f.size > MAX_OCTETS) { lourds++; return false; }
      return true;
    }).sort(triNoms);
    if (lourds) dire(lourds + ' ${T("photo(s) de plus de 40 Mo laissée(s) de côté.")}', 'att');
    if (!L.length) { if (!lourds) dire('${T("Aucune photo JPG, PNG, WebP ou HEIC dans ce dépôt.")}', 'att'); return; }
    var place = 300 - (LOT && LOT.etape !== 'confirme' ? LOT.photos.length : 0);
    if (L.length > place) { dire('${T("300 photos au plus par lot : les suivantes sont laissées de côté.")}', 'att'); L = L.slice(0, Math.max(0, place)); }
    if (!L.length) return;
    traiter(L);
  }

  function traiter(L){
    OCCUPE = true; ARRET = false; ETAT_PH = {};
    var depart = (LOT && LOT.etape !== 'confirme') ? Promise.resolve({ ok: true, lot: LOT }) : appeler('importphotos:nouveau', ['']);
    depart.then(function(r){
      if (!r.ok) { OCCUPE = false; dire(expliquer(r), 'err'); dessiner(); return; }
      LOT = r.lot;
      L.forEach(function(f, k){ ETAT_PH['f:' + k] = { t: f.name + ' · ${T("en attente")}', c: '' }; });
      PROG = { quoi: '${T("Lecture des photos")}', i: 0, n: L.length };
      dessiner();
      var echecs = 0;
      (function un(k){
        if (k >= L.length || ARRET) { Object.keys(ETAT_PH).forEach(function(x){ if (x.indexOf('f:') === 0) delete ETAT_PH[x]; }); apresDepot(echecs); return; }
        var f = L[k];
        ETAT_PH['f:' + k] = { t: f.name + ' · ${T("lecture…")}', c: 'att' };
        if (estHeic(f)) ETAT_PH['f:' + k] = { t: f.name + ' · ${T("lecture HEIC…")}', c: 'att' };
        lirePhoto(f).then(function(lu){
          var d = lu.d;
          if (!d) { echecs++; ETAT_PH['f:' + k] = { t: f.name + ' · ' + (lu.motif ? (MOTIFS[lu.motif] || '${T("HEIC illisible")}') : '${T("illisible")}'), c: 'err' }; PROG.i = k + 1; dessiner(); un(k + 1); return; }
          return vignette(d).then(function(v){
            return appeler('importphotos:ajouter', [LOT.id, lu.nom, d, f.size, v]).then(function(r2){
              delete ETAT_PH['f:' + k];
              if (r2.ok && r2.photo) {
                if (v) VIGN[r2.photo.id] = v;
                if (!r2.dejaDansLeLot) LOT.photos.push(r2.photo);
              } else { echecs++; ETAT_PH['f:' + k] = { t: f.name + ' · ' + (MOTIFS[r2.motif] && r2.motif !== 'echec' ? MOTIFS[r2.motif] : '${T("refusée")}'), c: 'err' }; if (r2.motif === 'droit' || r2.motif === 'droit_photos' || r2.motif === 'session') ARRET = true; }
              PROG.i = k + 1; dessiner(); un(k + 1);
            });
          });
        });
      })(0);
    });
  }
  function apresDepot(echecs){
    if (echecs) dire(echecs + ' ${T("photo(s) n’ont pas pu être lues.")}', 'att');
    if (ARRET) { finir('${T("Arrêté.")}'); return; }
    analyser();
  }
  function analyser(){
    OCCUPE = true; ARRET = false;
    var reste = LOT.photos.filter(function(p){ return !p.analyse; });
    var tranches = [];
    for (var i = 0; i < reste.length; i += 4) tranches.push(reste.slice(i, i + 4));
    PROG = { quoi: '${T("Analyse des photos")}', i: 0, n: reste.length };
    dessiner();
    var rate = null;
    (function une(t){
      if (t >= tranches.length || ARRET) { if (ARRET) { finir('${T("Arrêté : relancez « Analyser et regrouper » pour continuer.")}'); return; } regrouper(rate); return; }
      var ids = tranches[t].map(function(p){ return p.id; });
      ids.forEach(function(id){ ETAT_PH[id] = { t: '${T("analyse…")}', c: 'att' }; });
      dessiner();
      appeler('importphotos:analyser', [LOT.id, ids]).then(function(r){
        ids.forEach(function(id){ delete ETAT_PH[id]; });
        if (r.ok) {
          (r.photos || []).forEach(function(np){ LOT.photos.forEach(function(p, j){ if (p.id === np.id) LOT.photos[j] = np; }); });
          if (r.cout) LOT.cout = (LOT.cout || 0) + r.cout;
        } else {
          ids.forEach(function(id){ ETAT_PH[id] = { t: '${T("analyse ratée")}', c: 'err' }; });
          rate = r;
          if (r.motif === 'budget' || r.motif === 'cle_absente' || r.motif === 'session' || r.motif === 'droit') { ARRET = true; dire(expliquer(r), 'err'); }
        }
        PROG.i = Math.min(PROG.n, PROG.i + ids.length);
        dessiner(); une(t + 1);
      });
    })(0);
  }
  function regrouper(rate){
    if (!LOT.photos.some(function(p){ return p.analyse; })) { finir(''); if (rate) dire(expliquer(rate), 'err'); return; }
    PROG = { quoi: '${T("Regroupement par pièce")}', i: 0, n: 1 };
    dessiner();
    appeler('importphotos:regrouper', [LOT.id]).then(function(r){
      if (!r.ok) { finir(''); dire(expliquer(r), 'err'); return; }
      LOT = r.lot;
      finir('');
      if (rate) dire('${T("Certaines photos n’ont pas pu être analysées :")} ' + expliquer(rate), 'att');
      else if (!r.parIa) dire('${T("Regroupement fait sans l’IA (elle n’a pas répondu) : vérifiez chaque pièce.")}', 'att');
      else dire(LOT.groupes.length + ' ${T("pièces reconnues. Vérifiez, puis confirmez.")}', 'bon');
    });
  }
  function finir(t){
    OCCUPE = false; PROG = null;
    dessiner();
    if (t) dire(t, 'att');
  }

  function modifier(ch){
    if (!LOT) return Promise.resolve();
    return appeler('importphotos:modifier', [LOT.id, ch]).then(function(r){
      if (r.ok && r.lot) { LOT = r.lot; dessiner(); return r; }
      if (r.motif === 'piece_sans_photo' && r.pieces) dire(MOTIFS.piece_sans_photo + ' (' + esc(r.pieces.join(', ')) + ')', 'err');
      else dire(expliquer(r), 'err');
      if (r.motif === 'lot_modifie') return charger(LOT.id).then(function(){ dire(expliquer(r), 'att'); return r; });
      dessiner();
      return r;
    });
  }

  // ── les gestes ──
  var fPhotos = document.getElementById('f-photos'), fDossier = document.getElementById('f-dossier');
  fPhotos.addEventListener('change', function(){ var l = Array.prototype.slice.call(fPhotos.files || []); fPhotos.value = ''; recevoir(l); });
  fDossier.addEventListener('change', function(){ var l = Array.prototype.slice.call(fDossier.files || []); fDossier.value = ''; recevoir(l); });
  document.addEventListener('dragover', function(ev){ ev.preventDefault(); var d = document.getElementById('depot'); if (d) d.classList.add('sur'); });
  document.addEventListener('dragleave', function(ev){ if (ev.target && ev.target.id === 'depot') ev.target.classList.remove('sur'); });
  document.addEventListener('drop', function(ev){
    ev.preventDefault();
    var d = document.getElementById('depot'); if (d) d.classList.remove('sur');
    if (OCCUPE) return;
    var it = ev.dataTransfer && ev.dataTransfer.items, out = [], entrees = [];
    if (it && it.length && it[0].webkitGetAsEntry) {
      for (var i = 0; i < it.length; i++) { var e = it[i].webkitGetAsEntry && it[i].webkitGetAsEntry(); if (e) entrees.push(e); }
      Promise.all(entrees.map(function(e){ return lireEntree(e, out); })).then(function(){ recevoir(out); });
    } else recevoir(Array.prototype.slice.call((ev.dataTransfer && ev.dataTransfer.files) || []));
  });
  document.addEventListener('click', function(ev){
    var zi = ev.target && ev.target.closest && ev.target.closest('img[data-zph]');
    if (zi && !document.getElementById('ip-zoom')) { ev.preventDefault(); zphOuvrir(zi.getAttribute('data-zph'), zi.getAttribute('data-zet')); return; }
    var b = ev.target.closest('button'); if (!b || b.disabled) return;
    var a = b.getAttribute('data-a');
    if (a === 'photos') { fPhotos.click(); return; }
    if (a === 'dossier') { fDossier.click(); return; }
    if (a === 'arreter') { ARRET = true; b.disabled = true; dire('${T("Arrêt après la photo en cours…")}', 'att'); return; }
    if (a === 'accueil') { LOT = null; charger(); return; }
    if (a === 'analyser') { if (LOT.photos.some(function(p){ return !p.analyse; })) analyser(); else { OCCUPE = true; regrouper(null); } return; }
    if (a === 'reregrouper') {
      szConfirmer({ titre: '${T("Regrouper de nouveau ?")}', texte: '${T("Vos corrections de ce lot seront remplacées par un nouveau regroupement.")}', oui: '${T("Regrouper")}' })
        .then(function(oui){ if (oui) { OCCUPE = true; regrouper(null); } });
      return;
    }
    if (a === 'confirmer') { modifier({ quoi: 'confirmer' }).then(function(r){ if (r && r.ok) deposerListe(); }); return; }
    if (a === 'deposer') { deposerListe(); return; }
    if (a === 'rouvrir') { modifier({ quoi: 'rouvrir' }); return; }
    if (a === 'studio' || a === 'st-plan') { VUE_ST = 'plan'; if (LOT.etape === 'confirme' && LOT.photos.some(function(p){ return p.local && p.role !== 'ecarter'; })) deposerListe(ouvrirStudio); else if (LOT.etape === 'confirme') ouvrirStudio(); else { dessiner(); estimer(); } return; }
    if (a === 'qc') { VUE_ST = 'qualite'; dessiner(); return; }
    if (a === 'st-reprendre') {
      var rid = b.getAttribute('data-strep');
      szConfirmer({ titre: '${T("Reprendre depuis l’original ?")}', texte: '${T("Le résultat sera retiré et la photo remise à traiter.")}', oui: '${T("Reprendre")}' })
        .then(function(oui){ if (oui) studioChoisir({ reprendre: rid }).then(function(){ dire('${T("La photo repart de l’original.")}', 'bon'); }); });
      return;
    }
    if (a === 'mq-tous') { var mp = LOT.photos.filter(function(x){ return x.id === b.getAttribute('data-mqtous'); })[0]; if (mp) studioChoisir({ mannequinTous: mqDe(mp) }).then(function(){ dire('${T("Personne copiée ; décors et poses inchangés.")}', 'bon'); }); return; }
    if (a === 'st-propose') { studioChoisir({ tous: 'propose' }); return; }
    if (a === 'st-decompo') { confirmerDecompo(); return; }
    if (a === 'st-finition') { confirmerFinition(); return; }
    if (a === 'st-droites') { confirmerDroites(); return; }
    if (a === 'st-aucun') { studioChoisir({ tous: 'aucun' }); return; }
    // (2026-12-20) au moins une photo en mannequin virtuel : l'étape de ses détails AVANT la génération
    if (a === 'st-lancer') { if (VUE_ST !== 'mannequin' && mqHumains().length) { VUE_ST = 'mannequin'; dessiner(); corps.scrollTop = 0; return; } confirmerLancement(); return; }
    if (a === 'qc-tout') {
      b.disabled = true;
      appeler('importphotos:qualiteToutAccepter', [LOT.id]).then(function(r){
        if (!r.ok) { b.disabled = false; dire(expliquer(r), 'err'); return; }
        LOT = r.lot; dessiner();
        dire(r.n + ' ${T("photo(s) acceptée(s)")}' + (r.refusees ? ' · ' + r.refusees + ' ${T("étaient marquées « à refaire »")}' : '') + (r.reste ? ' · ' + r.reste + ' ${T("sans résultat, à décider")}' : ''), r.reste ? 'att' : 'bon');
      });
      return;
    }
    if (a === 'st-terminer') {
      appeler('importphotos:studioTerminer', [LOT.id]).then(function(r){
        if (r.ok) { LOT = r.lot; dessiner(); dire('${T("Studio terminé.")}', 'bon'); }
        else if (r.motif === 'qualite_a_decider') { VUE_ST = 'qualite'; dessiner(); dire(r.n + ' ${T("photo(s) attendent votre décision au contrôle de qualité.")}', 'att'); }
        else dire(expliquer(r), 'err');
      });
      return;
    }
    if (a === 'fiches') { FI = null; ouvrirFiches(); return; }
    if (a === 'p-rendu') { VUE_P = 'rendu'; if (!PU) chargerPU(); else dessiner(); return; }
    if (a === 'p-verif') { VUE_P = 'verif'; dessiner(); return; }
    if (a === 'p-resume') { VUE_P = 'resume'; dessiner(); return; }
    if (a === 'p-verifier') {
      verifierLot(); return;
    }
    if (a === 'p-approuver') { appeler('importphotos:approuver', [LOT.id]).then(function(r){ if (recevoirP(r)) dire('${T("Publication approuvée.")}', 'bon'); }); return; }
    if (a === 'p-publier') {
      var ids = gardeesP().filter(function(id){ var f = fiches()[id]; return !f.produitId && f.verif && f.verif.verdict === 'prete'; });
      var avert = 0; ids.forEach(function(id){ avert += ((fiches()[id].verif.details) || []).filter(function(d){ return d.r === 'att'; }).length; });
      if (CAB_DEVIS) return;
      CAB_DEVIS = true; CAB_PRIX = null; dire('${T("Calcul du coût…")}');
      appeler('importphotos:cabineDevis', [LOT.id]).then(function(d){
      CAB_DEVIS = false; dire('');
      var cab = d.ok && d.pieces.length && (d.prix != null || d.ouverte === false) ? d : null;
      var q = { titre: '${T("Créer les fiches ?")}', texte: ids.length + ' ${T("fiche(s) à créer dans la boutique préparée. Publication requise ensuite.")}',
        note: (avert ? avert + ' ${T("avertissement(s) lu(s) et accepté(s).")}' : '') + (d.ok ? '' : ' ' + MOTIFS.cabine_injoignable), oui: '${T("Créer")}' };
      if (!cab) { szConfirmer(q).then(function(oui){ if (oui) publierListe(ids); }); return; }
      if (cab.ouverte !== false) q.details = [['${T("Cabine d’essayage")}', cabTexte(cab)]];
      q.caseLib = '${T("Placer le dos et préparer la cabine tout de suite")}'; q.caseValeur = true;
      szConfirmerCase(q).then(function(r){ if (!r.oui) return; CAB_PRIX = r.coche ? cab : null; publierListe(ids); });
      });
      return;
    }
    if (a === 'p-demo') { if (OCCUPE) return; OCCUPE = true; ARRET = false; relireEnLigne(gardeesP().filter(function(id){ return fiches()[id].produitId && !relueF(fiches()[id]); }), function(){ OCCUPE = false; PROG = null; dessiner(); }); return; }
    if (a === 'p-cabine') { cabineReprendre(); return; }
    if (a === 'p-terminer') { appeler('importphotos:terminer', [LOT.id]).then(function(r){ if (recevoirP(r)) dire('${T("Lot terminé.")}', 'bon'); }); return; }
    if (a === 'p-copier') {
      try { navigator.clipboard.writeText(texteResume()).then(function(){ dire('${T("Résumé copié.")}', 'bon'); }, function(){ dire('${T("Le résumé n’a pas pu être copié.")}', 'err'); }); }
      catch (e) { dire('${T("Le résumé n’a pas pu être copié.")}', 'err'); }
      return;
    }
    if (a === 'f-questions') { VUE_F = 'questions'; dessiner(); return; }
    if (a === 'f-fiche') { VUE_F = 'fiche'; dessiner(); return; }
    if (a === 'q-moins' || a === 'q-plus') { qZoom(a === 'q-plus' ? 1 : -1); return; }
    if (a === 'q-plier') { qPlier(); return; }
    if (a === 'q-garder') { enregistrerQuestions(false); return; }
    if (a === 'q-rediger') { enregistrerQuestions(true); return; }
    if (a === 'f-rediger') {
      var fr = fiches()[SEL_F];
      if (fr && fr.redigee) szConfirmer({ titre: '${T("Rédiger de nouveau ?")}', texte: '${T("Les champs proposés seront remplacés. Vos saisies sont conservées.")}', oui: '${T("Rédiger")}' })
        .then(function(oui){ if (oui) redigerListe([SEL_F]); });
      else redigerListe([SEL_F]);
      return;
    }
    if (a === 'f-confirmer') { ficheModifier({ confirmerComposition: true }); return; }
    if (a === 'f-creer') { var fc = fiches()[SEL_F]; if (fc) ficheModifier({ creer: fc.creer === false }); return; }
    if (a === 'f-valider') {
      appeler('importphotos:ficheValider', [LOT.id, SEL_F]).then(function(r){
        if (!recevoirF(r, true)) { dessiner(); return; }
        var suivante = ordreFiches().filter(function(id){ var ff = fiches()[id]; return ff.creer !== false && !ff.validee; })[0];
        if (suivante) SEL_F = suivante;
        dessiner(); dire(suivante ? '${T("Fiche validée.")}' : '${T("Toutes les fiches sont validées.")}', 'bon');
      });
      return;
    }
    if (a === 'f-suivante') { var L = ordreFiches(), i = L.indexOf(SEL_F); SEL_F = L[(i + 1) % L.length]; dessiner(); return; }
    if (a === 'f-terminer') {
      appeler('importphotos:fichesTerminer', [LOT.id]).then(function(r){
        if (recevoirF(r)) dire('${T("Fiches prêtes.")}', 'bon');
        else if (r && r.motif === 'fiches_a_valider') dire(r.n + ' ${T("fiche(s) restent à valider.")}', 'att');
      });
      return;
    }
    if (a === 'f-rouvrir') { appeler('importphotos:fichesRouvrir', [LOT.id]).then(function(r){ if (recevoirF(r, true)) { VUE_F = 'fiche'; dessiner(); } }); return; }
    if (a === 'st-rouvrir') { appeler('importphotos:studioRouvrir', [LOT.id]).then(function(r){ if (r.ok) { LOT = r.lot; VUE_ST = 'qualite'; dessiner(); } else dire(expliquer(r), 'err'); }); return; }
    var rs = b.getAttribute('data-rsel');
    if (rs) { SEL_R = rs; dessiner(); return; }
    var ro = b.getAttribute('data-rong');
    if (ro) { ONG_R = ro; dessiner(); return; }
    var co = b.getAttribute('data-corriger');
    if (co) { corriger(co); return; }
    if (b.hasAttribute('data-fpf')) { FP_F = b.getAttribute('data-fpf'); dessiner(); return; }
    var fpr = b.getAttribute('data-fprendu');
    if (fpr) { SEL_R = fpr; VUE_P = 'rendu'; if (!PU) chargerPU(); else dessiner(); return; }
    var rl = b.getAttribute('data-relire');
    if (rl) { if (OCCUPE) return; OCCUPE = true; ARRET = false; relireEnLigne([rl], function(){ OCCUPE = false; PROG = null; dessiner(); }); return; }
    var pr = b.getAttribute('data-produit');
    if (pr) { appeler('produits:ouvrir', [pr]).then(function(r){ if (!r || !r.ok) dire(expliquer(r), 'err'); }); return; }
    var fs = b.getAttribute('data-fsel');
    if (fs) { SEL_F = fs; dessiner(); return; }
    var qt = b.getAttribute('data-qt');
    if (qt) {
      var ql = basculerTaille(lireQuestions()[qt] || [], b.getAttribute('data-v'));
      document.querySelectorAll('[data-qt="' + qt + '"]').forEach(function(x){ var o = ql.indexOf(x.getAttribute('data-v')) >= 0; x.classList.toggle('on', o); x.setAttribute('aria-pressed', o ? 'true' : 'false'); });
      qSaisie(b); return;
    }
    if (b.hasAttribute('data-qpt')) { qSaisie(b); return; }
    var ft = b.getAttribute('data-ftaille');
    if (ft) { var ff = fiches()[SEL_F]; if (!ff) return; ficheModifier({ tailles: basculerTaille(ff.tailles, ft) }); return; }
    var fen = b.getAttribute('data-fens');
    if (fen) { ficheModifier({ ensemble: fen === '1' }); return; }
    var fp = b.getAttribute('data-fph');
    if (fp) { var E0 = etatDe(SEL_F).photos[0]; ficheModifier(E0 && E0.id === fp ? { exclure: fp } : ((fiches()[SEL_F].exclues || []).indexOf(fp) >= 0 ? { exclure: fp } : { principale: fp })); return; }
    var fk = b.getAttribute('data-fcode');
    if (fk) { var fe = fiches()[SEL_F]; ficheModifier({ codes: ((fe && fe.entretien && fe.entretien.codes) || []).filter(function(k){ return k !== fk; }) }); return; }
    var dr = b.getAttribute('data-dcref');
    if (dr) { refairePiece(dr); return; }
    var qs = b.getAttribute('data-qcsel');
    if (qs) { SEL_QC = qs; dessiner(); return; }
    var qd = b.getAttribute('data-qc');
    if (qd && SEL_QC) {
      if (qd === 'refaire') {
        var pr = LOT.photos.filter(function(p){ return p.id === SEL_QC; })[0];
        var pal = b.getAttribute('data-palier') || '';
        szConfirmer({ titre: '${T("Refaire cette photo ?")}', texte: '${T("Le résultat actuel sera remplacé, et la photo traitée de nouveau (payant).")}' + (pal ? ' ${T("Qualité :")} ' + libDe(PALIERS, pal) + '.' : ''), oui: '${T("Refaire")}' })
          .then(function(oui){ if (oui && pr) lancerStudio([pr], pal); });
        return;
      }
      appeler('importphotos:qualiteDecider', [LOT.id, SEL_QC, qd]).then(function(r){
        if (r.ok) {
          majPhoto(r.photo);
          if (qd !== 'annuler') { var suivante = aRegarder().filter(function(p){ return !p.studio.choix; })[0]; if (suivante) SEL_QC = suivante.id; }
          dessiner();
        } else dire(expliquer(r), 'err');
      });
      return;
    }
    var id;
    if ((id = b.getAttribute('data-ouvrir'))) { charger(id); return; }
    if ((id = b.getAttribute('data-oublier'))) {
      szConfirmer({ titre: '${T("Oublier ce lot ?")}', texte: '${T("Retirer ce lot ? Les photos importées restent dans la Photothèque.")}', oui: '${T("Oublier")}' })
        .then(function(oui){ if (!oui) return; appeler('importphotos:retirerLot', [id]).then(function(r){ if (!r.ok) dire(expliquer(r), 'err'); charger(); }); });
      return;
    }
    if ((id = b.getAttribute('data-gok'))) { modifier({ quoi: 'ok', groupe: id }); return; }
    if ((id = b.getAttribute('data-ensoui'))) { modifier({ quoi: 'ensemble', groupe: id, actif: true }); return; }
    if ((id = b.getAttribute('data-enssep'))) { modifier({ quoi: 'separer', groupe: id }); return; }
    if ((id = b.getAttribute('data-ensplus'))) { modifier({ quoi: 'ensemblePiece', groupe: id, ajouter: true }); return; }
    if ((id = b.getAttribute('data-ensmoins'))) { var em = id.split('|'); modifier({ quoi: 'ensemblePiece', groupe: em[0], i: Number(em[1]), retirer: true }); return; }
  });
  /* (2026-12-08) le glisser-déposer du regroupement : une photo (.ph[data-ph]) vers une pièce, « Nouvelle pièce » ou « Écarter ».
     Mêmes ordres que les menus : deplacer (groupe | nouveau) et role = ecarter. */
  var TIRE = null;
  document.addEventListener('toggle', function(ev){ var d = ev.target; if (d && d.getAttribute && d.getAttribute('data-ensouvre')) ENS_OUVERT[d.getAttribute('data-ensouvre')] = d.open; }, true);
  function cibleDe(el){ return el && el.closest ? el.closest('[data-drop]') : null; }
  function sansCible(){ Array.prototype.forEach.call(document.querySelectorAll('[data-drop].cible'), function(x){ x.classList.remove('cible'); }); }
  document.addEventListener('dragstart', function(ev){
    var ph = ev.target && ev.target.closest ? ev.target.closest('.rg .ph[data-ph]') : null;
    if (!ph || OCCUPE) return;
    TIRE = ph.getAttribute('data-ph');
    try { ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', TIRE); } catch (e) {}
    ph.classList.add('tire');
  });
  document.addEventListener('dragend', function(){
    TIRE = null; sansCible();
    Array.prototype.forEach.call(document.querySelectorAll('.ph.tire'), function(x){ x.classList.remove('tire'); });
  });
  document.addEventListener('dragover', function(ev){
    if (!TIRE) return;
    var c = cibleDe(ev.target); if (!c) return;
    ev.preventDefault();
    try { ev.dataTransfer.dropEffect = 'move'; } catch (e) {}
    if (!c.classList.contains('cible')) { sansCible(); c.classList.add('cible'); }
  });
  document.addEventListener('dragleave', function(ev){
    var c = cibleDe(ev.target); if (c && !c.contains(ev.relatedTarget)) c.classList.remove('cible');
  });
  document.addEventListener('drop', function(ev){
    var c = cibleDe(ev.target), id = TIRE;
    if (!c || !id) return;
    ev.preventDefault(); sansCible(); TIRE = null;
    var ou = c.getAttribute('data-drop'), p = LOT && LOT.photos.filter(function(x){ return x.id === id; })[0];
    if (!p) return;
    if (ou === 'ecarter') { if (p.role !== 'ecarter') modifier({ quoi: 'role', photo: id, role: 'ecarter' }); return; }
    if (ou === p.groupe) return;
    modifier({ quoi: 'deplacer', photo: id, groupe: ou });
  });
  document.addEventListener('change', function(ev){
    var t = ev.target, id;
    if (t.hasAttribute && t.hasAttribute('data-fselliste')) { SEL_F = t.value; dessiner(); return; }
    if (t.hasAttribute && t.hasAttribute('data-rselliste')) { SEL_R = t.value; dessiner(); return; }
    if ((id = t.getAttribute('data-ff'))) {
      var ch = {};
      if (id === 'couleur') ch.couleur = t.value; else ch[id] = t.value;
      if ((id === 'prix' || id === 'cout' || id === 'poidsG') && !String(t.value).trim()) ch[id] = null;
      ficheModifier(ch); return;
    }
    if ((id = t.getAttribute('data-fensnom'))) { var nv = String(t.value || '').trim(); if (nv) ficheModifier({ ensPiece: { i: Number(id), nom: nv } }); return; }
    if ((id = t.getAttribute('data-fenstype'))) { ficheModifier({ ensPiece: { i: Number(id), type: t.value } }); return; }
    if ((id = t.getAttribute('data-fensface'))) { ficheModifier({ ensPiece: { i: Number(id), face: t.value } }); return; }
    if ((id = t.getAttribute('data-fensdos'))) { ficheModifier({ ensPiece: { i: Number(id), dos: t.value } }); return; }
    if ((id = t.getAttribute('data-fstock'))) {
      var fs2 = fiches()[SEL_F]; if (!fs2) return;
      var st = {}; fs2.tailles.forEach(function(x){ st[x] = fs2.stock[x] != null ? fs2.stock[x] : ''; });
      st[id] = t.value; ficheModifier({ stock: st }); return;
    }
    if (t.hasAttribute && t.hasAttribute('data-fcodeplus')) {
      if (!t.value) return;
      var fe2 = fiches()[SEL_F];
      ficheModifier({ codes: ((fe2 && fe2.entretien && fe2.entretien.codes) || []).concat([t.value]) }); return;
    }
    if (t.id === 'v-double') { appeler('importphotos:verifReglage', [LOT.id, { double: !!t.checked }]).then(function(r){ recevoirP(r); }); return; }
    if (t.id === 'st-decompo') { studioChoisir({ decomposer: t.checked }); return; }
    if (t.id === 'st-fondbij') { studioChoisir({ fondBijou: t.value }); return; }
    if (t.id === 'st-fond') { studioChoisir({ fond: t.value }); return; }
    if ((id = t.getAttribute('data-stg'))) { studioChoisir({ photo: id, geste: t.value }); return; }
    if ((id = t.getAttribute('data-mqlib'))) { studioChoisir({ photo: id, mannequin: { decorLibre: !t.checked } }); return; }
    if ((id = t.getAttribute('data-mq'))) { var mk = t.getAttribute('data-k'), mo = {}; mo[mk] = mk === 'age' ? Number(t.value) : t.value; studioChoisir({ photo: id, mannequin: mo }); return; }
    if ((id = t.getAttribute('data-stv'))) { studioChoisir({ photo: id, vue: t.value }); return; }
    if ((id = t.getAttribute('data-stp'))) { studioChoisir({ photo: id, palier: t.value }); return; }
    if ((id = t.getAttribute('data-role'))) { modifier({ quoi: 'role', photo: id, role: t.value }); return; }
    if ((id = t.getAttribute('data-piece'))) { modifier({ quoi: 'photoPiece', photo: id, piece: Number(t.value) }); return; }
    if ((id = t.getAttribute('data-enstype'))) { var et = id.split('|'); modifier({ quoi: 'ensemblePiece', groupe: et[0], i: Number(et[1]), type: t.value }); return; }
    if ((id = t.getAttribute('data-ensnom'))) { var en = id.split('|'), ev = String(t.value || '').trim(); if (ev) modifier({ quoi: 'ensemblePiece', groupe: en[0], i: Number(en[1]), nom: ev }); return; }
    if ((id = t.getAttribute('data-dep'))) { modifier({ quoi: 'deplacer', photo: id, groupe: t.value }); return; }
    if ((id = t.getAttribute('data-fus'))) { if (t.value) modifier({ quoi: 'fusionner', dans: t.value, depuis: id }); return; }
    if ((id = t.getAttribute('data-gcat'))) { modifier({ quoi: 'piece', groupe: id, champs: { categorie: t.value || null } }); return; }
    if ((id = t.getAttribute('data-ggenre'))) { modifier({ quoi: 'piece', groupe: id, champs: { genre: t.value } }); return; }
    if ((id = t.getAttribute('data-gnom'))) { var v = String(t.value || '').trim(); if (v) modifier({ quoi: 'piece', groupe: id, champs: { nom: v } }); return; }
  });
  window.szRevenir = function(){ if (!OCCUPE) charger(LOT && LOT.id); };
  document.addEventListener('keydown', function(ev){
    if (ev.key !== 'Escape' || document.querySelector('.voile')) return;
    ev.preventDefault();
    if (OCCUPE) { ARRET = true; dire('${T("Arrêt après la photo en cours…")}', 'att'); return; }
    P.fermer();
  });
  charger();
})();
</script>
</body></html>`;
}

module.exports = { pageImportPhotos };
