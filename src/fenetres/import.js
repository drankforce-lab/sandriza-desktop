'use strict';

/*
 * FENÊTRE « IMPORT DE PRODUITS FOURNISSEURS » — NATIVE (8.33.0, sa demande du 2026-11-17)
 * =============================================================================
 * « Un vrai module où j'ai d'un côté tous mes fournisseurs, et ensuite une option
 *   facilitante pour l'ajout des produits par simple recherche de nom de produit. »
 *
 * LA DISPOSITION
 *   · À GAUCHE, LES FOURNISSEURS — tous les fournisseurs actifs, avec leur famille
 *     (vêtements, accessoires…), l'état de leur site (prêt / à configurer) et le
 *     nombre de fiches qui attendent. « + Nouveau fournisseur » en bas.
 *   · À DROITE, LE FOURNISSEUR CHOISI, en trois onglets :
 *       Rechercher   — une barre : le nom du produit, Entrée. Les résultats du site
 *                      arrivent en cartes ; « Préparer la fiche » sur le bon. Pour
 *                      une liste de noms, « Plusieurs noms à la fois ».
 *       À compléter  — les fiches préparées : photos à garder, catégorie, mise en
 *                      ligne, ce qui manque ; « Compléter et créer le produit ».
 *       Créés        — ce qui est devenu un produit (photos dans la photothèque).
 *
 * ⚠ LA FENÊTRE NE DÉCIDE RIEN : la lecture du site est dans la coquille
 *   (src/import-fournisseur.js), la traduction vers nos tailles et couleurs et la
 *   liste des fiches sont dans le site (assets/js/importfournisseur.js, ops import:*).
 * ⚠ UNE RECHERCHE SIMPLE NE CRÉE RIEN : les résultats ne sont que regardés ; seule
 *   « Préparer la fiche » écrit (une fiche d'import, jamais un produit).
 * ⚠ LISTES EN PAGES MESURÉES (data-pages), jamais de glissière.
 * ⚠ AUCUN CARACTÈRE accent grave NI ANTISLASH dans la portion de script.
 * ⚠ LES IMAGES DU FOURNISSEUR s'affichent par leur adresse, sans référent
 *   (referrerpolicy=no-referrer) ; ses TEXTES passent tous par esc().
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, LIEU, SEP_DEC, JS_FONDS_BIJOU } = require('./socle.js');
const T = require('../langue').tr('import');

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
.tete .ico{display:inline-flex;width:19px;height:19px;color:var(--or)}
.tete .ico svg{width:100%;height:100%}
.tete .sous{font-size:.73rem;color:var(--tx2);margin-left:auto}
.corps{flex:1 1 auto;min-height:0;padding:.8rem 1.05rem;overflow:hidden;display:flex}
button,select,input,textarea{font:inherit;color:var(--tx);background:var(--v05);border:1px solid var(--v16);border-radius:8px}
button{padding:.3rem .65rem;cursor:pointer}
select,input{padding:.25rem .45rem}
textarea{padding:.45rem .55rem;resize:none;width:100%}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.45;cursor:default}
button:focus,select:focus,input:focus,textarea:focus{outline:none;border-color:var(--or)}
button.prim{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:700}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.lien{background:transparent;border-color:transparent;color:var(--or);padding:.2rem .3rem;font-size:.8rem;font-weight:600}
button.lien:hover:not(:disabled){background:transparent;text-decoration:underline}
.module{flex:1 1 auto;min-width:0;min-height:0;display:grid;grid-template-columns:17.5rem minmax(0,1fr);gap:.9rem}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:12px;padding:.75rem .85rem;display:flex;flex-direction:column;gap:.5rem;min-height:0;min-width:0}
.carte h2{margin:0;font:700 .74rem/1.3 system-ui;color:var(--tx2);text-transform:uppercase;letter-spacing:.06em}
.aide{font-size:.75rem;color:var(--tx2);line-height:1.45}
.vide{padding:1.2rem .6rem;text-align:center;color:var(--tx2);font-size:.84rem}
.accueil-vide{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.7rem;text-align:center;padding:2rem}
.accueil-vide .av-ic{width:64px;height:64px;border-radius:18px;display:inline-flex;align-items:center;justify-content:center;
  background:color-mix(in srgb,var(--vv,#5fd4a4) 16%,transparent);color:var(--vv,#5fd4a4);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--vv,#5fd4a4) 40%,transparent)}
.accueil-vide .av-ic svg{width:32px;height:32px}
.accueil-vide h2{margin:.4rem 0 0;font-size:1.25rem;color:var(--tx)}
.accueil-vide p{margin:0;max-width:30rem;color:var(--tx2);font-size:.9rem;line-height:1.5}
.accueil-vide .prim{margin-top:.6rem;padding:.65rem 1.4rem;border-radius:11px;font-size:.92rem}

/* ── LES FOURNISSEURS (colonne de gauche) ── */
.cote input.filtre{width:100%}
.fos{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:.25rem;overflow:hidden}
.fo{display:grid;grid-template-columns:2.2rem minmax(0,1fr) auto;gap:.6rem;align-items:center;padding:.45rem .45rem;border-radius:10px;border:1px solid transparent;cursor:pointer}
.fo:hover{background:var(--v05)}
.fo.sel{background:var(--v08);border-color:var(--or)}
.mono{width:2.2rem;height:2.2rem;border-radius:9px;display:flex;align-items:center;justify-content:center;font:700 .78rem/1 system-ui;background:var(--v10);color:var(--tx)}
.fo.sel .mono{background:var(--or);color:#1a1208}
.fo .t{min-width:0}
.fo .t b{display:block;font-size:.84rem;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fo .t small{display:flex;align-items:center;gap:.35rem;font-size:.7rem;color:var(--tx2);white-space:nowrap;overflow:hidden}
.point{width:.45rem;height:.45rem;border-radius:99px;flex:0 0 auto;background:var(--tx-ok)}
.point.off{background:var(--tx-att)}
.cpt{min-width:1.4rem;height:1.4rem;padding:0 .4rem;border-radius:99px;background:var(--or);color:#1a1208;font:700 .7rem/1.4rem system-ui;text-align:center}
.cote .bas{display:flex;flex-direction:column;gap:.3rem}

/* ── LE FOURNISSEUR CHOISI ── */
.princ{display:flex;flex-direction:column;gap:.7rem;min-width:0;min-height:0}
.entete{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap}
.entete .mono{width:2.8rem;height:2.8rem;font-size:.95rem;background:var(--or);color:#1a1208;border-radius:12px}
.entete .nom{min-width:0;flex:1 1 auto}
.entete h2{margin:0;font:700 1.15rem/1.25 system-ui;color:var(--tx)}
.entete .site{font-size:.76rem;color:var(--tx2);display:flex;gap:.45rem;align-items:center;flex-wrap:wrap}
.badge{display:inline-block;font-size:.68rem;font-weight:700;padding:.1rem .5rem;border-radius:99px;background:var(--v08);color:var(--tx2);white-space:nowrap}
.onglets{display:flex;gap:.3rem;border-bottom:1px solid var(--v08);padding-bottom:.45rem;flex-wrap:wrap}
.onglets button{background:transparent;border:1px solid transparent;color:var(--tx2);padding:.35rem .75rem;font-weight:650;font-size:.83rem;display:flex;align-items:center;gap:.4rem}
.onglets button:hover:not(:disabled){background:var(--v05);color:var(--tx)}
.onglets button.actif{border-color:var(--or);color:var(--tx);background:var(--v05)}
.onglets .n{font-size:.68rem;padding:0 .4rem;border-radius:99px;background:var(--v10);color:var(--tx2);line-height:1.3rem}
.onglets button.actif .n{background:var(--or);color:#1a1208}
.zone{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:.65rem}

/* la barre de recherche */
.barre{display:grid;grid-template-columns:minmax(0,1fr) 13rem auto;gap:.5rem;align-items:stretch}
.barre .q{position:relative;display:flex}
.barre .q svg{position:absolute;left:.75rem;top:50%;transform:translateY(-50%);width:18px;height:18px;color:var(--tx2);pointer-events:none}
.barre input#o-nom{width:100%;padding:.65rem .8rem .65rem 2.4rem;font-size:1rem;border-radius:10px}
.barre select{border-radius:10px}
.barre .prim{padding:.55rem 1.3rem;border-radius:10px;font-size:.92rem}
.options{display:flex;gap:1rem;align-items:center;flex-wrap:wrap;font-size:.8rem;color:var(--tx2)}
.options label{display:flex;align-items:center;gap:.4rem}
.multi{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.6rem;align-items:start}
.avance{font-size:.8rem;color:var(--tx2);min-height:1.2em}
.res-t{display:flex;align-items:baseline;gap:.6rem;flex-wrap:wrap;font-size:.84rem;color:var(--tx2)}
.res-t b{color:var(--tx)}
/* (8.33.3, sa capture : « c'est bien trop pogné, ça doit être plus professionnel ») Des cartes plus larges et aérées :
   photo carrée sur fond blanc (les photos de grossiste sont détourées sur blanc), titre sur deux lignes, puis UN
   chiffre qui se lit de loin — la vente proposée — et dessous, en petit, le prix du fournisseur et notre coût,
   alignés en colonnes. L alerte de quantité tient sur une ligne ; la phrase entière reste au survol. */
.res{flex:1 1 0;min-height:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(13.5rem,1fr));gap:1rem;overflow:hidden;align-content:start}
.rc{display:flex;flex-direction:column;border:1px solid var(--v10);border-radius:14px;overflow:hidden;background:var(--v03,transparent);box-shadow:0 6px 18px -12px rgba(0,0,0,.45);transition:border-color .15s ease}
.rc:hover{border-color:var(--v20,var(--v10))}
.rc .im{position:relative;aspect-ratio:1/1;background:#fff}
.rc .im img{width:100%;height:100%;object-fit:cover;display:block}
.rc .sc{position:absolute;left:.4rem;top:.4rem;font:700 .66rem/1 system-ui;padding:.22rem .45rem;border-radius:99px;background:rgba(10,14,22,.78);color:var(--tx)}
.rc .sc.haut{background:var(--or);color:#1a1208}
.rc .bd{padding:.8rem .9rem .9rem;display:flex;flex-direction:column;gap:.6rem;flex:1 1 auto}
.rc [data-ti] b{font-size:.8rem;font-weight:600;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.7em}
.rc [data-ti]{display:block}
/* (8.33.3) le titre est limité à deux lignes plus haut : pas de display:block ici, il annulerait la limite */
.rc .px{display:flex;flex-direction:column;gap:.5rem;padding-top:.6rem;border-top:1px solid var(--v08);font-size:.72rem;color:var(--tx2);line-height:1.35}
.rc .px .pf{color:var(--tx);font-weight:600}
.rc .px .lec{font-style:italic}
.rc .pv{display:flex;align-items:baseline;justify-content:space-between;gap:.5rem}
.rc .pv-l{font-size:.62rem;font-weight:600;text-transform:uppercase;letter-spacing:.07em;color:var(--tx2)}
.rc .pv-v{font:700 1.2rem/1 system-ui;color:var(--tx);font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.rc .kv{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.25rem .75rem}
.rc .kv span:nth-child(even){color:var(--tx);text-align:right;font-weight:550;font-variant-numeric:tabular-nums;white-space:nowrap}
.rc .qte{font-size:.7rem;font-weight:650;color:var(--tx-ok);background:rgba(34,197,94,.10);border-radius:7px;padding:.32rem .55rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html.jour .rc .qte{color:#1d5e33}
.rc .orig{font-size:.64rem;color:var(--tx2)}
.alerte-q{display:inline-block;font-size:.68rem;font-weight:700;padding:.12rem .45rem;border-radius:7px;background:rgba(34,197,94,.14);color:var(--tx-ok);line-height:1.35}
html.jour .alerte-q{color:#1d5e33;background:rgba(34,197,94,.12)}
.rc button{margin-top:auto;width:100%;padding:.5rem .7rem;font-size:.78rem;font-weight:650}
.rc.fait{border-color:var(--tx-ok)}
.rc.fait button{color:var(--tx-ok)}
.config{max-width:34rem;margin:1.5rem auto;display:flex;flex-direction:column;gap:.7rem;align-items:flex-start;padding:1.2rem 1.3rem;border:1px dashed var(--v16);border-radius:14px}
.config h3{margin:0;font:700 1rem/1.3 system-ui}

/* À compléter / Créés : liste + volet */
.duo{flex:1 1 0;min-height:0;display:grid;grid-template-columns:minmax(14rem,17.5rem) minmax(0,1fr);gap:.9rem}
.liste{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:.3rem;overflow:hidden}
.fi{display:grid;grid-template-columns:2.6rem minmax(0,1fr) auto;gap:.55rem;align-items:center;padding:.35rem .4rem;border:1px solid transparent;border-radius:9px;cursor:pointer}
.fi:hover{background:var(--v05)}
.fi.sel{border-color:var(--or);background:var(--v05)}
.fi .vg{width:2.6rem;height:2.6rem;border-radius:7px;background:var(--v08);object-fit:cover;display:block}
.fi .t{min-width:0}
.fi .t b{display:block;font-size:.8rem;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fi .t small{display:block;font-size:.7rem;color:var(--tx2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pill{display:inline-block;font-size:.64rem;font-weight:700;padding:.06rem .45rem;border-radius:99px;white-space:nowrap}
.pill.a_verifier{background:rgba(212,175,55,.16);color:var(--tx-att)}
.pill.plusieurs{background:rgba(96,165,250,.16);color:var(--tx-info,#93c5fd)}
.pill.introuvable,.pill.erreur{background:rgba(239,68,68,.16);color:var(--tx-err2)}
.pill.creee{background:rgba(34,197,94,.16);color:var(--tx-ok)}
/* (2026-11-18, relooking phase 2) Épuré : TROIS tons — le vert (configuré, fait, créé) devient NEUTRE. */
html[data-sz-theme="epure"] .point:not(.off),html[data-sz-theme="epure"].jour .point:not(.off){background:var(--tx2)}
html[data-sz-theme="epure"] .rc .qte,html[data-sz-theme="epure"].jour .rc .qte,html[data-sz-theme="epure"] .alerte-q,html[data-sz-theme="epure"].jour .alerte-q,html[data-sz-theme="epure"] .pill.creee,html[data-sz-theme="epure"].jour .pill.creee{background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] .rc.fait,html[data-sz-theme="epure"].jour .rc.fait{border-color:var(--v16)}
html[data-sz-theme="epure"] .rc.fait button,html[data-sz-theme="epure"].jour .rc.fait button{color:var(--tx)}
html.jour .pill.a_verifier{color:#7a5a00}
html.jour .pill.plusieurs{color:#1e4f8f}
html.jour .pill.introuvable,html.jour .pill.erreur{color:#7a2e2e}
html.jour .pill.creee{color:#1d5e33}
html.jour .badge{color:#2f3845;background:rgba(0,0,0,.07)}
html.jour .rc .sc{background:rgba(255,255,255,.92)}
html.jour .onglets .n{color:#2f3845;background:rgba(0,0,0,.08)}
html.jour .rc .sc.haut{background:var(--or);color:#1a1208}
.detail{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:.55rem;overflow:hidden}
.detail h2{margin:0;font:700 .95rem/1.3 system-ui;color:var(--tx)}
.d-tete input{width:100%;font-weight:650}
.d-src{font-size:.72rem;color:var(--tx2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.galerie{display:grid;grid-template-columns:repeat(auto-fill,3.6rem);gap:.35rem;flex:0 0 auto}
/* (2026-12-07) Couleurs et photos : une ligne par couleur du fournisseur */
.cph{display:flex;flex-direction:column;gap:.3rem}
.cph-l{display:grid;grid-template-columns:2.6rem minmax(0,1fr) minmax(7rem,9rem);align-items:center;gap:.5rem}
.cph-l.hors .cph-f{opacity:.55;text-decoration:line-through}
.cph-ph{width:2.6rem;height:2.6rem;padding:0;border:1px solid var(--bord,rgba(128,128,128,.35));border-radius:.4rem;overflow:hidden;background:#fff;cursor:pointer}
.cph-ph.on{outline:2px solid var(--or,#c9a227);outline-offset:1px}
.cph-ph img{width:100%;height:100%;object-fit:contain;display:block}
.cph-vide{display:grid;place-items:center;height:100%;color:#5c6470;font-weight:600}
.cph-f{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cph-f small{opacity:.65;font-size:.78em}
.cph-choix{margin-top:.35rem;display:flex;flex-direction:column;gap:.3rem}
.plein .galerie{grid-template-columns:repeat(auto-fill,5.4rem);gap:.5rem}
.ph{position:relative;aspect-ratio:4/5;border-radius:8px;overflow:hidden;border:2px solid transparent;background:var(--v08);cursor:pointer;padding:0}
.ph img{width:100%;height:100%;object-fit:cover;display:block}
.ph.on{border-color:var(--or)}
.ph .n{position:absolute;top:.2rem;left:.2rem;min-width:1.25rem;height:1.25rem;border-radius:99px;background:var(--or);color:#1a1208;font:700 .68rem/1.25rem system-ui;text-align:center;padding:0 .25rem}
.ph:not(.on) img{opacity:.45}
.lignes{display:grid;grid-template-columns:8.5rem minmax(0,1fr);gap:.25rem .8rem;font-size:.8rem}
.lignes .k{color:var(--tx2)}
.lignes .v{min-width:0;overflow:hidden;text-overflow:ellipsis}
.lignes .v.une{white-space:nowrap}
.jet{display:inline-block;font-size:.7rem;padding:.04rem .4rem;border-radius:6px;background:var(--v08);margin:0 .2rem .15rem 0}
.jet.inc{background:rgba(245,158,11,.16);color:var(--tx-att)}
/* (2026-12-03) la page « Vérifier et créer » */
.d-num{width:5.2rem;padding:.26rem .45rem;text-align:right;font-variant-numeric:tabular-nums}
.d-corps > .a-deux{flex:1 1 0;min-height:0}
/* (2026-12-03, sa réponse « A est parfait ») LA FICHE ATELIER : photos | cartes, barre de contrôle en bas. */
.a-deux{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:1.1rem}
.a-photos{min-height:0;display:flex;flex-direction:column;gap:.5rem}
.a-grande{position:relative;flex:1 1 0;min-height:6rem;border-radius:12px;overflow:hidden;background:#f4f1ec}
.a-grande img{width:100%;height:100%;object-fit:contain;display:block}
.a-badge{position:absolute;top:.55rem;left:.55rem;background:var(--or);color:#1a1208;font-weight:700;font-size:.68rem;border-radius:99px;padding:.15rem .55rem}
.galerie.a-vign{grid-template-columns:repeat(6,minmax(0,1fr));gap:.4rem}
.a-infos{min-height:0;display:flex;flex-direction:column;gap:.6rem}
.a-infos > *{flex-shrink:0}
.a-puces{display:flex;gap:.45rem;flex-wrap:wrap;align-items:center}
.a-pu{display:inline-flex;align-items:center;gap:.35rem;border:1px dashed var(--v16);border-radius:8px;padding:.3rem .6rem;color:var(--tx2);font-size:.78rem;cursor:pointer}
.a-pu.on{border-style:solid;border-color:rgba(74,222,128,.45);color:var(--tx-ok)}
.a-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}
.a-grille{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.5rem}
.a-carte{background:var(--v05);border:1px solid var(--v10);border-radius:10px;padding:.5rem .7rem;display:flex;flex-direction:column;gap:.2rem;min-width:0}
.a-large{grid-column:1 / -1}
.a-k{flex-shrink:0;color:var(--tx2);font-size:.7rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.a-s{color:var(--tx2);font-size:.68rem;font-weight:400}
.a-k .a-s{margin-left:.4rem}
.a-s.att,.a-carte .att{color:var(--tx-att)}
.a-v{display:flex;align-items:baseline;gap:.3rem;font-size:1.05rem;font-weight:700}
.a-v.bon{color:var(--tx-ok)}
.a-num{width:5.2rem;background:transparent;border:0;border-bottom:1px dashed var(--v16);border-radius:0;padding:.05rem 0;font-size:1.05rem;font-weight:700;text-align:left;font-variant-numeric:tabular-nums}
.a-num:focus{border-bottom-color:var(--or)}
.a-jets{display:flex;flex-wrap:wrap;gap:.3rem;align-items:center}
.a-jets .jet{margin:0}
.a-paliers{display:flex;flex-wrap:wrap;gap:.3rem;align-items:center;font-size:.75rem}
.a-stock{flex-direction:row;align-items:center;gap:.8rem;flex-wrap:wrap}
.a-st{display:flex;flex-direction:column;flex:1 1 auto;min-width:0}
.a-stock select{max-width:16rem}
.a-infos > .a-desc{flex:1 1 0;min-height:4.5rem}
.a-desc textarea{flex:1 1 auto;min-height:3.2em;resize:none;background:transparent;border:0;padding:0;line-height:1.5;font-size:.8rem}
.d-tete input#d-nom{background:transparent;border:0;border-bottom:1px solid var(--v10);border-radius:0;font-size:1.15rem;font-weight:700;padding:.2rem 0 .45rem}
.d-src .a-url{color:var(--tx2)}
.barre-a{gap:.5rem}
.a-pts{display:flex;gap:.7rem;flex-wrap:wrap;font-size:.76rem;font-weight:600;min-width:0}
.a-pts .ok{color:var(--tx-ok)}
.a-pts .att{color:var(--tx-att)}
.barre-a .esp{flex:1 1 auto}
.barre-a .discret{background:transparent;border-color:transparent;color:var(--tx2)}
.barre-a .nav{margin-left:.6rem}
.d-sep{color:var(--tx2);font-size:.78rem;margin-left:.3rem}
#d-desc{width:100%;min-height:5rem;resize:vertical;font:inherit;font-size:.82rem;line-height:1.45}
.pret{margin:.5rem 0 .2rem;font-size:.8rem}
.pret .att{color:var(--tx-att)}
.pret .bon{color:var(--tx-ok,#4ade80);font-weight:600}
/* (2026-12-03) L HISTORIQUE */
.hist{display:flex;flex-direction:column;gap:.55rem;min-height:0;flex:1 1 auto}
.h-barre{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}
.h-barre .prim{margin-left:auto}
.h-seg,.h-filtres{display:inline-flex;gap:.3rem;flex-wrap:wrap}
.h-seg button,.h-filtres button{font-size:.75rem;padding:.25rem .6rem;border-radius:8px}
.h-seg button.on,.h-filtres button.on{border-color:var(--or);background:rgba(var(--or-rgb),.14);color:var(--tx)}
.h-tous{font-size:.78rem;display:inline-flex;align-items:center;gap:.3rem}
.h-liste{display:grid;grid-template-columns:minmax(0,1fr);gap:.35rem}
.hl{display:grid;grid-template-columns:3rem minmax(0,1fr) 15rem 13rem;gap:.7rem;align-items:center;padding:.4rem .7rem;border:1px solid var(--v08);border-radius:11px;background:var(--f-carte)}
.hl .hl-im img,.hl .hl-im .vide-img{width:3rem;height:3rem;border-radius:7px;object-fit:cover;display:block;background:#fff}
.hl .hl-t{min-width:0;display:flex;flex-direction:column;gap:.15rem}
.hl .hl-t b{font-size:.82rem;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.hl .hl-t small{font-size:.7rem;color:var(--tx2)}
.hl .hl-n{font-size:.78rem;font-variant-numeric:tabular-nums}
.hl .hl-b{display:flex;gap:.35rem;align-items:center;justify-content:flex-end;flex-wrap:wrap}
.h-bas{color:var(--tx-ok,#4ade80);font-weight:600}
.h-haut{color:var(--tx-err,#f87171);font-weight:600}
.jet.h-ret{background:rgba(248,113,113,.16);color:var(--tx-err,#f87171)}
html.jour .jet.h-ret{color:#8a3030}
button.jet.bas{border:1px solid var(--v16);color:var(--tx);cursor:pointer;font:inherit;font-size:.72rem;line-height:1.3}
button.jet.bas:hover:not(:disabled){border-color:var(--or)}
button.jet.bas.off{opacity:.55;text-decoration:line-through;background:transparent;border-style:dashed}
html.jour .jet.inc{color:#7a5a00}
.desc{flex:0 0 auto;font-size:.76rem;color:var(--tx2);line-height:1.45;max-height:2.9em;white-space:normal;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.detail > *{flex-shrink:0}
.manque{display:flex;flex-wrap:wrap;gap:.3rem}
.manque span{font-size:.7rem;padding:.08rem .45rem;border-radius:99px;border:1px solid var(--v16);color:var(--tx2)}
.cands{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem}
.cand{display:flex;flex-direction:column;gap:.25rem;padding:.4rem;border:1px solid var(--v10);border-radius:10px;cursor:pointer;text-align:left;background:var(--v03,transparent)}
.cand:hover{border-color:var(--or)}
.cand img,.cand .vide-img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:7px;background:var(--v08);display:block}
.cand b{font-size:.74rem;font-weight:650;line-height:1.3;max-height:2.6em;overflow:hidden}
.cand small{font-size:.68rem;color:var(--tx2)}
.actions-d{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:auto}
/* (2026-12-03, sa capture : « comment je peux créer la fiche, aucun bouton ») La galerie poussait le bouton SOUS le
   bas du volet, où rien ne défile. Le corps du détail prend ce qui reste ; les gestes restent TOUJOURS posés en bas. */
.d-corps{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:.55rem;overflow:hidden}
.d-corps > *{flex-shrink:0}
.detail > .actions-d{flex:0 0 auto;margin-top:0;padding-top:.6rem;border-top:1px solid var(--v08);align-items:center}
.actions-d .nav{margin-left:auto;display:flex;align-items:center;gap:.35rem;font-size:.74rem;color:var(--tx2)}
.actions-d .nav button{padding:.25rem .55rem}

/* (2026-12-03, sa demande) LA COLONNE DES FOURNISSEURS SE REPLIE en un rail de pastilles ; LA VUE EN LISTE des
   résultats ; LE PLEIN ÉCRAN de travail (sans la colonne ni l en-tête, la fenêtre en plein écran). */
.cote-t{display:flex;align-items:center;gap:.4rem}
.cote-t h2{flex:1 1 auto}
button.ic{padding:.2rem .45rem;line-height:1.2;font-size:.85rem;background:transparent;border-color:var(--v10);color:var(--tx2)}
button.ic:hover:not(:disabled){color:var(--tx);background:var(--v05)}
.module.replie{grid-template-columns:3.6rem minmax(0,1fr)}
.cote.rail{align-items:center;padding:.6rem .35rem}
.cote.rail .fos{align-items:center}
.cote.rail .fo{grid-template-columns:auto;padding:.3rem;position:relative}
.cote.rail .fo{display:flex;flex-direction:column;align-items:center;gap:.2rem;width:3rem}
.cote.rail .fo .rn{font-size:.58rem;line-height:1.1;color:var(--tx2);max-width:3rem;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.cote.rail .fo.sel .rn{color:var(--tx)}
.cote.rail .fo .cpt{position:absolute;top:.05rem;right:.05rem;min-width:.95rem;height:.95rem;font-size:.55rem;line-height:.95rem;padding:0 .2rem;box-shadow:0 0 0 2px var(--fond,#151922)}
.mono.a-logo{background:#f6f3ee;padding:3px;overflow:hidden}
.mono.a-logo img{width:100%;height:100%;object-fit:contain;border-radius:6px;display:block}
.fo.sel .mono.a-logo{background:#f6f3ee;box-shadow:0 0 0 2px var(--or)}
.module.plein{grid-template-columns:minmax(0,1fr)}
.module.plein > .cote{display:none}
.module.plein .entete{display:none}
.ong-l{display:flex;align-items:center;gap:.45rem;border-bottom:1px solid var(--v08);padding-bottom:.45rem;flex-wrap:wrap}
.ong-l .onglets{border-bottom:0;padding-bottom:0;flex:1 1 auto}
.ong-l .outils{display:flex;align-items:center;gap:.35rem;margin-left:auto}
.ong-l .fnom{font-weight:700;font-size:.9rem;margin-right:.3rem}
/* (2026-12-03) maquette A : une seule ligne d en-tête */
.tete-a{display:flex;align-items:center;gap:.9rem;border-bottom:1px solid var(--v08);padding-bottom:.55rem;min-width:0;flex:0 0 auto}
.tete-a .entete{flex:0 0 auto;flex-wrap:nowrap;gap:.6rem}
.tete-a .entete .mono{width:2.2rem;height:2.2rem;border-radius:9px;font-size:.85rem}
.tete-a .entete h2{font-size:.98rem}
.tete-a .ong-l{flex:1 1 auto;min-width:0;border-bottom:0;padding-bottom:0;flex-wrap:nowrap;gap:.7rem}
.tete-a .ong-l .onglets{flex:0 0 auto;flex-wrap:nowrap;background:var(--v05);border:1px solid var(--v10);border-radius:10px;padding:3px;gap:2px}
.tete-a .onglets button.actif{border-color:transparent;background:var(--v10);color:var(--tx)}
.tete-a .promos > span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.tete-a .promos{flex-wrap:nowrap;white-space:nowrap}
.tete-a .ong-l .promos{flex:1 1 auto;min-width:0;justify-content:flex-end}
.tete-a .ong-l .outils{flex:0 0 auto;margin-left:0}
.bascule{display:inline-flex;border:1px solid var(--v10);border-radius:8px;overflow:hidden}
.bascule button{border:0;border-radius:0;background:transparent;color:var(--tx2);padding:.25rem .6rem;font-size:.78rem;font-weight:650}
.bascule button.on{background:var(--v10);color:var(--tx)}
.module.plein .duo{grid-template-columns:minmax(14rem,17.5rem) minmax(0,1fr)}
/* La vue en liste : une rangée par produit, les chiffres en colonnes. */
.res-l{flex:0 0 auto;display:grid;grid-template-columns:3rem minmax(0,1fr) 7rem 6.5rem 7rem 9.5rem;gap:.7rem;padding:0 .7rem;
  font-size:.64rem;font-weight:650;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2)}
.res.liste-v{grid-template-columns:minmax(0,1fr);gap:.35rem}
.rl{display:grid;grid-template-columns:3rem minmax(0,1fr) 7rem 6.5rem 7rem 9.5rem;gap:.7rem;align-items:center;padding:.4rem .7rem;
  border:1px solid var(--v08);border-radius:11px;background:var(--f-carte)}
.rl.fait{border-color:var(--v16)}
.rl .rl-im img,.rl .rl-im .vide-img{width:3rem;height:3rem;border-radius:7px;object-fit:cover;display:block;background:#fff}
.rl .rl-t{min-width:0;display:flex;flex-direction:column;gap:.2rem}
.rl .rl-t b{font-size:.8rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rl .rl-t small{display:flex;gap:.35rem;align-items:center;font-size:.66rem;color:var(--tx2);min-width:0}
.rl .rl-t .sc{font:700 .62rem/1 system-ui;padding:.15rem .4rem;border-radius:99px;background:var(--v08);color:var(--tx)}
.rl .rl-n{text-align:right;font-size:.78rem;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--tx2)}
.rl .rl-pv{font:700 .95rem/1 system-ui;color:var(--tx)}
.rl .lec{font-style:italic}
.rl button{width:100%;padding:.35rem .5rem;font-size:.74rem;font-weight:650}
.rl .alerte-q{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
/* (2026-12-03, sa demande) LES CASES À COCHER : marquer des produits au fil de plusieurs recherches, chez plusieurs
   fournisseurs, puis tout préparer d un geste. La bande des marqués reste visible sur tous les onglets. */
.mk{position:absolute;right:.45rem;top:.45rem;width:1.6rem;height:1.6rem;border-radius:8px;display:flex;align-items:center;justify-content:center;
  background:rgba(10,14,22,.72);cursor:pointer}
.mk input,.rl-c input{width:1.05rem;height:1.05rem;margin:0;accent-color:var(--or);cursor:pointer}
html.jour .mk{background:rgba(255,255,255,.9)}
.rc.marque,html[data-sz-theme="epure"] .rc.marque{border-color:var(--or);box-shadow:0 0 0 1px var(--or)}
/* (2026-12-03) La carte entière doit tenir dans sa rangée (bouton compris) : la photo prend la hauteur qui reste,
   détourée sur blanc (contain), au lieu d un carré qui poussait le bouton sous le bas de la fenêtre. */
.rc .im{aspect-ratio:auto;height:clamp(6.5rem,calc(100vh - 690px),17rem)}
.rc .im img{object-fit:contain}
.rl.marque{border-color:var(--or)}
.rl-c{display:flex;align-items:center;justify-content:center}
.res-l,.rl{grid-template-columns:1.4rem 3rem minmax(0,1fr) 7rem 6.5rem 7rem 9.5rem}
.res-l span:nth-child(n+4):not(:last-child){text-align:right}
.marques{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;padding:.5rem .75rem;border:1px solid var(--or);border-radius:12px;
  background:color-mix(in srgb,var(--or) 9%,transparent);font-size:.82rem}
.marques b{font-weight:700}
.marques .qui{color:var(--tx2);font-size:.76rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 auto}
.marques .avm{color:var(--tx2);font-size:.76rem}
.lot-dem #lot-iso-z:not(:empty){flex:1 1 100%;display:flex;flex-wrap:wrap;gap:.4rem 1rem}
.lot-dem .qui{flex:1 1 12rem}
.lot-dem .ld-ch{display:inline-flex;align-items:center;gap:.4rem;font-size:.8rem;white-space:nowrap}
.lot-dem #lot-q{width:5.5rem}
.bilan{flex:0 0 auto;display:flex;flex-direction:column;gap:.4rem;padding:.55rem .75rem;border:1px solid var(--v16);border-radius:12px;background:var(--f-carte);font-size:.8rem}
.bilan .bl-t{display:flex;align-items:center;gap:.8rem}
.bilan .bl-t span{color:var(--tx2)}
.bilan .esp{flex:1 1 auto}
.bilan .bl-c{overflow:hidden}
.bilan table.bl{width:100%;table-layout:fixed;border-collapse:collapse}
.bilan .bl th{text-align:left;font-weight:600;color:var(--tx2);padding:.3rem .5rem;border-bottom:1px solid var(--v16);position:sticky;top:0;background:var(--f-carte)}
.bilan .bl td{padding:.35rem .5rem;border-bottom:1px solid var(--v16);vertical-align:top}
.bilan .bl th:nth-child(1){width:25%}.bilan .bl th:nth-child(2){width:17%}.bilan .bl th:nth-child(3){width:8.5rem}
.bilan .bl td{overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
.bilan .bl-n,.bilan .bl td:nth-child(2){white-space:nowrap}
.bilan .bl-n button{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-left:0;text-align:left}
.bilan .bl td.bl-d{color:var(--tx2);white-space:normal;overflow-wrap:anywhere}
.bilan .bl-e{display:inline-block;padding:.05rem .5rem;border-radius:999px;font-weight:600;white-space:nowrap}
.bilan .bl-e{background:var(--v05);border:1px solid var(--v10)}
.bilan .bl-e.bon{color:var(--tx-ok)}
.bilan .bl-e.att{color:var(--tx-att)}
.bilan .bl-e.err{color:var(--tx-err)}
.res-t .lien{margin-left:auto}
/* (2026-12-03, sa demande) LES PROMOTIONS DU FOURNISSEUR — une ligne sous son en-tête. */
.promos{flex:0 0 auto;display:flex;align-items:center;gap:.4rem;flex-wrap:nowrap;overflow:hidden;font-size:.76rem;color:var(--tx2);min-height:1.7rem}
.promos .pr{white-space:nowrap;padding:.14rem .55rem;border-radius:99px;border:1px solid var(--v10);background:var(--v05);color:var(--tx)}
.promos .pr b{font-weight:700}
.promos .pr.code b{letter-spacing:.04em;color:var(--or)}
.promos .pr-lec{font-style:italic}
.promos button{flex:0 0 auto}
/* LES QUANTITÉS (le volet « Quantités » du détail) */
.d-onglets{display:flex;gap:.3rem}
.d-onglets button{background:transparent;border-color:transparent;color:var(--tx2);font-size:.78rem;font-weight:650;padding:.22rem .6rem}
.d-onglets button.on{border-color:var(--or);color:var(--tx);background:var(--v05)}
.d-onglets .n{font-size:.66rem;padding:0 .35rem;border-radius:99px;background:var(--v10);margin-left:.25rem}
.q-outils{display:flex;align-items:center;gap:.45rem;font-size:.76rem;color:var(--tx2);flex-wrap:wrap}
.q-outils input{width:4.2rem}
.q-resume{display:flex;flex-direction:column;gap:.25rem;padding:.55rem .7rem;border:1px solid var(--v10);border-radius:10px;font-size:.8rem}
.q-resume .l1{display:flex;gap:.9rem;flex-wrap:wrap;align-items:baseline}
.q-resume b{font-variant-numeric:tabular-nums}
.q-resume .tot{font:700 1rem/1 system-ui}
.q-resume .conseil{color:var(--tx-ok);font-size:.75rem}
.q-resume .att{color:var(--tx-att);font-size:.75rem}
html[data-sz-theme="epure"] .q-resume .conseil{color:var(--tx)}
/* LE PANIER CHEZ LE FOURNISSEUR (fiches cochées) */
.fi{grid-template-columns:1.2rem 2.6rem minmax(0,1fr) auto}
.fi .pc{width:1rem;height:1rem;margin:0;accent-color:var(--or);cursor:pointer}
.l-tete{flex:0 0 auto;display:flex;align-items:center;gap:.4rem;font-size:.72rem;color:var(--tx2);padding:0 .4rem .3rem;border-bottom:1px solid var(--v08)}
.l-tete input{accent-color:var(--or);margin:0}
.fi .qn{font-size:.64rem;color:var(--tx2)}
.panier{flex:0 0 auto;display:flex;align-items:center;gap:.8rem;flex-wrap:nowrap;padding:.3rem .35rem .3rem .75rem;border:1px solid var(--v16);border-radius:12px;background:var(--f-carte);font-size:.8rem}
.panier .t{font-weight:700}
.panier b{font-variant-numeric:tabular-nums}
.panier .ok{color:var(--tx-ok)}
.panier .att{color:var(--tx-att)}
.panier .p-info{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:.9rem;white-space:nowrap;overflow:hidden}
.panier .p-info > span{flex:0 0 auto}
.panier .p-info > span:last-child{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.panier .p-jauge{flex:0 0 7rem;height:6px;border-radius:99px;background:var(--v10);overflow:hidden}
.panier .p-jauge i{display:block;height:100%;background:var(--or);border-radius:99px}
.q-cartes{flex:1 1 0;min-height:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(15rem,1fr));gap:.6rem;align-content:start;overflow:hidden}
.q-carte{display:flex;gap:.7rem;align-items:center;padding:.5rem;border:1px solid var(--v10);border-radius:12px;background:var(--v05)}
.q-carte.on{border-color:var(--or)}
.q-carte.ep{opacity:.45}
.q-carte .q-ph{width:3.6rem;height:4.4rem;flex:none;border-radius:8px;object-fit:cover;background:#f4f1ec;display:block}
.q-t{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:.25rem}
.q-t b{font-size:.82rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.q-t small{font-size:.7rem;color:var(--tx2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.q-pm{display:flex;align-items:center;gap:.3rem}
.q-pm button{width:1.9rem;height:1.9rem;padding:0;font-weight:700}
.q-pm input{width:3.2rem;text-align:center;font-weight:700;padding:.25rem}
.panier .prim{flex:0 0 auto;margin-left:auto;padding:.3rem .8rem;font-size:.76rem}
html[data-sz-theme="epure"] .panier .ok{color:var(--tx)}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media (max-width:1240px){.module{grid-template-columns:15.5rem minmax(0,1fr)}.barre{grid-template-columns:minmax(0,1fr) 10.5rem auto}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
/* ══ « ÉPURÉ » (8.44.0, fidèle à Import.dc.html) : la colonne des fournisseurs pleine hauteur, blanche,
   à filet ; des fournisseurs en rangées bordées ; un en-tête plus grand ; la recherche de 48 px. Pastilles
   et carrés à lettre NEUTRES ; trois tons. ══ */
html[data-sz-theme="epure"] .module{gap:0}
html[data-sz-theme="epure"] .module>.cote{border-radius:0;border:0;border-right:1px solid var(--v08);padding:24px 16px;gap:14px;margin:-.75rem 0 -.75rem -1.05rem}
html[data-sz-theme="epure"] .cote h2{font-size:16px;font-weight:800;letter-spacing:0;text-transform:none;color:var(--tx)}
html[data-sz-theme="epure"] .fos{gap:8px}
html[data-sz-theme="epure"] .fo{grid-template-columns:40px minmax(0,1fr) auto;gap:12px;padding:12px;border-radius:12px;border:1px solid var(--v08);background:var(--f-carte)}
html[data-sz-theme="epure"] .fo.sel{background:var(--ep-ambre-f);border-color:var(--v20)}
html[data-sz-theme="epure"] .mono,html[data-sz-theme="epure"] .fo.sel .mono{width:40px;height:40px;border-radius:10px;background:var(--ep-neutre-f);color:var(--ep-neutre-t);font-weight:800;font-size:14px}
html[data-sz-theme="epure"] .fo .t b{font-size:14px;font-weight:700}
html[data-sz-theme="epure"] .princ{padding:0 0 0 32px;gap:18px}
html[data-sz-theme="epure"] .entete .mono{width:48px;height:48px;border-radius:12px;font-size:17px;background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] .entete h2{font-size:26px;font-weight:800;letter-spacing:-.02em}
html[data-sz-theme="epure"] .onglets button.actif .n{background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] .barre .q,html[data-sz-theme="epure"] .barre select,html[data-sz-theme="epure"] .barre .prim{height:48px;border-radius:12px}
html[data-sz-theme="epure"] .barre input#o-nom{height:48px;border-radius:12px;font-size:15px}
html[data-sz-theme="epure"] .barre .prim{padding:0 22px;font-size:14px;font-weight:700}
html[data-sz-theme="epure"] .rc{border-radius:16px;border-color:var(--v08);background:var(--f-carte);box-shadow:none}
html[data-sz-theme="epure"] .rc .sc,html[data-sz-theme="epure"] .rc .sc.haut{background:var(--f-carte);color:var(--tx);border-radius:8px;font-size:12px;padding:4px 8px}
html[data-sz-theme="epure"] .module>.cote.rail{padding:18px 8px;gap:10px}
html[data-sz-theme="epure"] .cote.rail .fo{grid-template-columns:40px;padding:3px;border:0;background:transparent}
html[data-sz-theme="epure"] .cote.rail .fo.sel .mono{box-shadow:0 0 0 2px var(--or)}
html[data-sz-theme="epure"] .cote.rail .fo{display:flex;width:52px;padding:3px 0}
html[data-sz-theme="epure"] .mono.a-logo,html[data-sz-theme="epure"] .fo.sel .mono.a-logo{background:#f6f3ee;padding:4px}
html[data-sz-theme="epure"] .module.plein .princ{padding-left:0}

/* ══ LE TABLEAU DE TRAVAIL (2026-12-04, sa réponse « va avec C » aux maquettes : « tout est déformé, ce n est pas
   beau ») Plus de colonne de fournisseurs ni de volet tassé : en haut le fournisseur (liste déroulante) et la
   recherche toujours visible, dessous UNE RANGÉE PAR FICHE (prix, coût, poids saisis dans la rangée), la rangée
   choisie se DÉPLIE pour ce qui ne tient pas dans une cellule ; en bas les fiches cochées. ══ */
.princ.c{flex:1 1 auto;gap:.6rem}
html[data-sz-theme="epure"] .princ.c{padding:0;gap:.6rem}
.c-tete{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;min-width:0}
.c-tete .mono{flex:0 0 auto}
.c-tete select#o-four{flex:0 0 auto;min-width:12rem;font-weight:700;max-width:18rem;padding:.35rem .5rem;border-radius:9px}
.c-tete .site{font-size:.74rem;color:var(--tx2);white-space:nowrap}
.c-tete .promos{flex:1 1 0;min-width:0;justify-content:flex-start}
.c-tete .promos{position:relative;overflow:visible}
.c-tete .promos .pr-l{flex:0 1 auto;min-width:0;display:flex;align-items:center;gap:.4rem;overflow:hidden}
.c-tete .promos .pr-l .pr{flex:0 0 auto;max-width:20rem;overflow:hidden;text-overflow:ellipsis}
.c-tete .promos .plus{flex:0 0 auto;cursor:pointer;font-weight:700;font-size:.76rem;line-height:1.3;color:var(--tx)}
.pr-pop{position:absolute;top:calc(100% + .45rem);left:0;z-index:30;width:min(34rem,90vw);display:flex;flex-wrap:wrap;gap:.4rem;padding:.75rem;border:1px solid var(--v16);border-radius:12px;background:var(--f-carte);box-shadow:0 10px 28px rgba(0,0,0,.35)}
.pr-pop .pr{white-space:normal;max-width:none}
.c-tete .site{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.pan-w{position:relative;flex:0 0 auto;display:flex}
.pan-b{position:relative;display:flex;align-items:center;justify-content:center;width:2.3rem;height:2.1rem;padding:0;font-size:1.05rem;line-height:1}
.pan-pop{position:absolute;top:calc(100% + .45rem);right:0;z-index:30;width:23rem;display:flex;flex-direction:column;gap:.45rem;padding:.8rem .9rem;border:1px solid var(--v16);border-radius:12px;background:var(--f-carte);box-shadow:0 10px 28px rgba(0,0,0,.35);font-size:.8rem}
.pan-pop .t{font-weight:750;font-size:.86rem}
.pan-pop b{font-variant-numeric:tabular-nums}
.pan-pop .ok{color:var(--tx-ok)}
.pan-pop .att{color:var(--tx-att)}
.pan-pop .p-jauge{height:6px;border-radius:99px;background:var(--v10);overflow:hidden}
.pan-pop .p-jauge i{display:block;height:100%;background:var(--or);border-radius:99px}
.pan-pop .prim{align-self:stretch;margin-top:.2rem}
html[data-sz-theme="epure"] .pan-pop .ok{color:var(--tx)}
.c-tete .esp{flex:1 1 auto}
.c-tete .outils{display:flex;gap:.35rem;flex:0 0 auto}
.c-barre{flex:0 0 auto;display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}
.c-barre .q{position:relative;display:flex;flex:1 1 18rem;min-width:12rem}
.c-barre .q svg{position:absolute;left:.7rem;top:50%;transform:translateY(-50%);width:16px;height:16px;color:var(--tx2);pointer-events:none}
.c-barre input#o-nom{width:100%;height:2.5rem;box-sizing:border-box;padding:0 .7rem 0 2.2rem;border-radius:10px}
.c-barre select#o-cat{max-width:11rem;height:2.5rem;box-sizing:border-box;padding-top:0;padding-bottom:0;border-radius:10px;align-self:center}
.c-barre .prim{height:2.5rem;box-sizing:border-box;border-radius:10px;padding:0 1.1rem;display:flex;align-items:center;margin:0;box-shadow:none}
.c-opts{flex:0 0 auto;display:flex;align-items:center;gap:1rem;flex-wrap:wrap;font-size:.8rem;color:var(--tx2)}
.c-opts label{display:flex;align-items:center;gap:.4rem}
.c-opts .bascule{margin-left:auto}
.tbw{flex:1 1 0;min-height:0;display:flex;flex-direction:column}
.tbh,.tr-l{display:grid;grid-template-columns:1.5rem 2.8rem minmax(0,1fr) 6.8rem 6.3rem 3.8rem 5.4rem 7.5rem 5rem 8.6rem 2rem;gap:.7rem;align-items:center;padding:0 .7rem}
.tbh{flex:0 0 auto;font-size:.64rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2);padding-bottom:.4rem;border-bottom:1px solid var(--v08)}
.tb{flex:1 1 0;min-height:0;display:flex;flex-direction:column}
.tr{border-bottom:1px solid var(--v08)}
.tr-l{padding-top:.45rem;padding-bottom:.45rem;cursor:pointer;min-height:3.5rem}
.tr-l:hover{background:var(--v05)}
.tr-l:focus-visible{outline:2px solid var(--or);outline-offset:-2px}
.tr.ouv{background:var(--v05)}
.tr.ouv .tr-l{background:var(--v08)}
.tr-l .vg{width:2.6rem;height:3rem;border-radius:6px;object-fit:cover;display:block;background:#fff}
.tr-l .t{min-width:0}
.tr-l .t b{font-size:.82rem;font-weight:650;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tr-l .t small{display:block;font-size:.7rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pc{width:1rem;height:1rem;margin:0;accent-color:var(--or);cursor:pointer}
.c-num{display:flex;align-items:center;gap:.25rem;border:1px solid var(--v16);border-radius:8px;background:var(--v05);padding:0 .45rem;height:2rem;min-width:0;cursor:text}
.c-num input{flex:1 1 auto;min-width:0;width:100%;border:0;background:transparent;padding:0;font-weight:700;font-variant-numeric:tabular-nums}
.c-num:focus-within{border-color:var(--or)}
.c-num span{color:var(--tx2);font-size:.78rem}
.c-v{font-size:.8rem;font-variant-numeric:tabular-nums;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.c-v.mute{color:var(--tx2)}
.c-v.marge{font-weight:800;color:var(--tx-or)}
.pill.pret{background:var(--or);color:#1a1208}
.pill.points{background:rgba(212,175,55,.16);color:var(--tx-att)}
html.jour .pill.points{color:#7a5a00}
html[data-sz-theme="epure"] .pill.pret{background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
.tr-x{padding:.8rem .9rem .9rem 2.9rem;display:flex;flex-direction:column;gap:.7rem}
.x-trois{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1.15fr) minmax(0,.8fr);gap:1.6rem}
.x-col{display:flex;flex-direction:column;gap:.5rem;min-width:0}
.x-k{font-size:.74rem;font-weight:650;color:var(--tx2)}
.x-col .galerie{grid-template-columns:repeat(6,minmax(0,1fr));gap:.35rem}
.x-nom{grid-column:1/-1;min-width:0}
.x-nom #d-nom{width:100%;font-weight:650;font-size:.95rem}
.x-nom .d-src{margin-top:.3rem}
.x-col #d-desc{min-height:4.6rem;max-height:9rem;resize:vertical}
.x-col select{max-width:100%}
.x-st{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;font-size:.82rem}
.tr-x .actions-d{margin-top:0;padding-top:.55rem;border-top:1px solid var(--v08);align-items:center}
.tr-x .d-corps,.tr-x .detail{flex:none;overflow:visible}
.tr-x .q-cartes{flex:none;height:15rem}
.tb.seul .tr{flex:1 1 0;min-height:0;display:flex;flex-direction:column;border-bottom:0}
.tb.seul .tr-x{flex:1 1 0;min-height:0}
.tb.seul .x-trois{flex:1 1 0;min-height:0;grid-template-rows:auto minmax(0,1fr);row-gap:.9rem}
.tb.seul .x-col{min-height:0;overflow:hidden}
.x-col #d-desc{scrollbar-width:none}
.x-col #d-desc::-webkit-scrollbar{display:none}
.tb.seul .x-col{gap:.7rem}
.tb.seul .x-col #d-desc{flex:1 1 0;max-height:none;resize:none}
.tb.seul .tr-x .detail{flex:1 1 0;min-height:0;display:flex;flex-direction:column}
.tb.seul .tr-x .q-cartes{flex:1 1 0;height:auto;min-height:0}
.c-bas{flex:0 0 auto;display:flex;flex-direction:column;gap:.45rem}
.c-lot{display:flex;align-items:center;gap:.8rem;padding:.4rem .4rem .4rem .8rem;border:1px solid var(--v16);border-radius:12px;background:var(--f-carte);font-size:.82rem}
.c-lot .esp{flex:1 1 auto}
.c-lot .mute{color:var(--tx2)}
/* ══ (2026-12-13, sa capture : « corrige l'alignement ici, c'est pas beau ») LA BARRE DE RECHERCHE SUR UNE SEULE LIGNE DROITE.
   En Épuré, les règles COMMUNES des onglets (socle : .onglets{padding-bottom:0!important}, boutons de 36 px tirés de -1 px
   vers le bas, bordures en !important) gagnaient sur celles d'ici : le bloc d'onglets ne se centrait plus sur le champ et
   la catégorie. Ici, tout mesure 2,5 rem, centré ; les onglets sont un sélecteur segmenté dans TOUS les thèmes ; le bouton
   Chercher perd son halo (il débordait sous la ligne et la faisait paraître de travers). ══ */
.c-barre{align-items:center}
.c-barre>.q,.c-barre>select,.c-barre>button{margin-top:0!important;margin-bottom:0!important;align-self:center}
html .c-barre button.prim:not(:disabled){box-shadow:none!important}
/* L'en-tête du tableau : la case et les intitulés sur le même axe ; un intitulé trop long se coupe au lieu de toucher le voisin. */
.tbh>span{display:flex;align-items:center;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2}
.tbh .pc,.tr-l .pc{display:block}
/* (2027-01-02, sa demande : « permets-moi de supprimer ici ») la corbeille au bout de chaque rangée */
html .tr-l .b-sup{width:2rem;height:2rem;min-height:0!important;padding:0!important;margin:0!important;display:flex;align-items:center;justify-content:center;border:1px solid transparent!important;background:transparent!important;color:var(--tx2);border-radius:8px;box-shadow:none!important}
html .tr-l .b-sup svg{width:16px;height:16px;display:block}
html .tr-l .b-sup:hover:not(:disabled),html .tr-l .b-sup:focus-visible{color:var(--tx);background:var(--v10)!important;border-color:var(--v16)!important}
@media (max-width:1180px){.tbh,.tr-l{grid-template-columns:1.5rem 2.8rem minmax(0,1fr) 6.4rem 6rem 3.6rem 5.2rem 5rem 8rem 2rem}.c-coul,.tbh>.c-coul{display:none}.c-tete .site{display:none}}
/* ══ DEUX NIVEAUX (2027-01-02, maquette A : « le A est parfait ») ══ Les onglets ne portent que l avancement des fiches ;
   chercher, la photo et le fichier vivent sur la page « Importer des produits », ouverte par UN bouton. Le fournisseur
   tient sur une ligne calme, et seulement là où il compte. */
.princ.c{gap:.9rem}
.i-nav{flex:0 0 auto;display:flex;align-items:flex-end;gap:1rem;border-bottom:1px solid var(--v08)}
html .i-nav .onglets{flex:1 1 auto;min-width:0;margin:0!important;border-bottom:0!important}
.i-nav>.prim{flex:0 0 auto;margin:0 0 .5rem;height:2.5rem;padding:0 1.1rem}
.i-tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem}
.i-tete h2{margin:0;font-size:1.15rem;line-height:1.2}
.i-tete button{width:2.3rem;height:2.3rem;padding:0;display:flex;align-items:center;justify-content:center}
.i-tete button svg{width:18px;height:18px}
.i-voies{flex:0 0 auto;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.8rem}
html .i-voies button{display:flex;align-items:center;justify-content:flex-start;gap:.8rem;height:auto;min-height:0;padding:.85rem 1rem;text-align:left;border:1px solid var(--v16)!important;border-radius:13px;background:transparent!important;color:var(--tx)!important;box-shadow:none}
html .i-voies button:hover{background:var(--v05)!important}
html .i-voies button.actif{border-color:var(--or)!important;background:var(--f-carte)!important;box-shadow:inset 0 0 0 1px var(--or)}
.i-voies svg{flex:0 0 auto;width:24px;height:24px;color:var(--tx2)}
.i-voies .actif svg{color:var(--or)}
.i-voies span{display:flex;flex-direction:column;min-width:0;line-height:1.35}
.i-voies b{font-size:.9rem}
.i-voies small{font-size:.76rem;font-weight:400;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.i-voies.mince small{display:none}
html .i-voies.mince button{padding:.45rem .8rem}
.i-voies.mince svg{width:18px;height:18px}
html .c-tete .promos .pr-l .pr{border:0;background:none;padding:0;max-width:24rem;color:var(--tx2);font-size:.8rem}
html .c-tete .promos .plus{border:0!important;background:none!important;box-shadow:none!important;padding:0 .3rem;color:var(--tx-or)}
html .c-tete .pan-b{width:auto;padding:0 .8rem;gap:.5rem;font-size:.84rem;white-space:nowrap}
html .c-tete .b-reg{width:2.3rem;height:2.1rem;padding:0;display:flex;align-items:center;justify-content:center}
.b-reg svg{width:18px;height:18px}
/* (2026-12-13) PAR PHOTO et DEPUIS UN FICHIER */
.ph-haut{flex:0 0 auto;display:flex;gap:1rem;align-items:stretch;flex-wrap:wrap}
.ph-zone{flex:0 0 12rem;height:12rem;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.35rem;border:1.5px dashed var(--v16);border-radius:14px;cursor:pointer;text-align:center;padding:.8rem;color:var(--tx2);font-size:.76rem;overflow:hidden}
.ph-zone:hover{border-color:var(--or)}
.ph-zone.plein{padding:0;background:#fff;border-style:solid}
.ph-zone img{width:100%;height:100%;object-fit:contain;display:block}
.ph-zone b{color:var(--tx);font-size:.86rem}
.ph-ic{font-size:1.8rem;line-height:1}
.ph-reg{flex:1 1 20rem;display:flex;flex-direction:column;gap:.55rem;min-width:0}
.ph-desc{font-size:.8rem;color:var(--tx2)}
.ph-desc b{color:var(--tx)}
.ph-ch{display:flex;flex-direction:column;gap:.25rem;font-size:.72rem;font-weight:600;color:var(--tx2)}
.ph-ch input,.ph-ch select{padding:.45rem .6rem;font-size:.84rem;font-weight:400}
.ph-fos{display:flex;flex-wrap:wrap;gap:.35rem .9rem;font-size:.8rem}
.ph-fo{display:flex;align-items:center;gap:.35rem}
.ph-act{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}
.ph-four{font-size:.66rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--or)}
/* (2026-12-20, « toute pognée ») UNE barre : le fichier, puis les trois choix sur la même ligne, à la même hauteur ;
   la case en dessous. Le texte d aide ne se répète plus une fois le fichier choisi (infobulle). */
.fi-haut{flex:0 0 auto;display:grid;grid-template-columns:minmax(15rem,1.5fr) repeat(3,minmax(9rem,1fr));gap:.5rem .8rem;align-items:end}
.fi-haut.vierge{grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem}
.fi-haut.vierge .fi-zone{grid-column:1/-1;min-height:11rem;flex-direction:column;justify-content:center;text-align:center;gap:.6rem;border-radius:15px;background:var(--f-carte);font-size:.82rem}
.fi-haut.vierge .fi-zone b{font-size:1.05rem}
.fi-haut.vierge .fi-zone small{white-space:normal}
.fi-haut.vierge .fi-zone svg{width:34px;height:34px;color:var(--or)}
.fi-zone{display:flex;align-items:center;gap:.65rem;min-width:0;min-height:2.55rem;padding:.4rem .8rem;border:1.5px dashed var(--v16);border-radius:10px;cursor:pointer;font-size:.72rem;color:var(--tx2)}
.fi-zone.plein{border-style:solid;border-width:1px}
.fi-zone:hover{border-color:var(--or)}
.fi-zt{display:flex;flex-direction:column;min-width:0;gap:.05rem}
.fi-zt b{color:var(--tx);font-size:.84rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fi-zt small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fi-ext{flex:0 0 auto;padding:.2rem .42rem;border-radius:6px;background:var(--v08);color:var(--tx);font-size:.64rem;font-weight:700;letter-spacing:.05em}
@media (max-width:980px){.fi-haut:not(.vierge){grid-template-columns:repeat(2,minmax(0,1fr))}}
.fi-t{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;flex-wrap:wrap;font-size:.8rem;color:var(--tx2)}
.fi-t b{color:var(--tx)}
.fi-inf{display:flex;align-items:center;gap:.7rem;flex-wrap:wrap;min-width:0;flex:1 1 0}
.fi-act{display:flex;align-items:center;justify-content:flex-end;gap:.55rem;flex:0 0 auto;max-width:100%}
.fi-t.pause .fi-act{flex-wrap:wrap;flex:1 1 100%}
.fi-t.pause .fi-inf{flex:1 1 calc(100% - 3rem)}
.fi-t.plie:not(.pause){flex-wrap:nowrap}
.fi-t.plie .fi-inf{flex-wrap:nowrap;overflow:hidden;white-space:nowrap}
.fi-t.plie .fi-inf>*{flex:0 0 auto}
.fi-t.plie .fi-inf>.avance{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}
.fi-t .fi-nomf{max-width:13rem;overflow:hidden;text-overflow:ellipsis;font-size:.9rem}
.fi-ret{flex:0 0 auto;width:2.1rem;height:2.1rem;padding:0;display:flex;align-items:center;justify-content:center}
.fi-ret svg{width:17px;height:17px}
.fi-tb{flex:1 1 0;min-height:0;overflow:hidden}
/* ⚠ (2026-12-20) PAS « .fi » : c est la carte de fiche (display:grid, 4 colonnes) — le tableau devenait une grille,
   l en-tête tombait au milieu des lignes. */
table.fi-tab{width:100%;border-collapse:collapse;font-size:.8rem}
table.fi-tab th{text-align:left;font-weight:600;color:var(--tx2);padding:.35rem .45rem;border-bottom:1px solid var(--v16);font-size:.72rem}
table.fi-tab td{padding:.4rem .45rem;border-bottom:1px solid var(--v08);vertical-align:middle}
table.fi-tab tr.off td{opacity:.5}
.fi-im img,.fi-im .vide-img{width:3rem;height:3rem;border-radius:8px;object-fit:cover;background:var(--v08);display:block}
.fi-n input{width:100%;min-width:12rem;padding:.3rem .45rem}
.fi-n small{display:block;margin-top:.2rem;color:var(--tx2);font-size:.68rem}
.fi-enr{margin:.2rem 0 .9rem;font-size:.8rem}
.fi-er{display:flex;align-items:center;gap:.6rem;padding:.5rem .1rem;border-bottom:1px solid var(--v08)}
.fi-en{flex:1;min-width:0}
.fi-en small{display:block;color:var(--tx2);font-size:.72rem;margin-top:.15rem}
.fi-p{white-space:nowrap;font-variant-numeric:tabular-nums}
.fi-r{min-width:16rem}
.fi-cands{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center}
/* (2026-12-20, « on ne voit pas les photos correctement, ça doit être vraiment précis ») Une proposition se JUGE à la
   photo : la sienne et celle du fichier à la même taille (5,5 rem), le score de la photo et celui du nom séparés. */
.fi-c{display:flex;align-items:center;gap:.6rem;padding:.3rem .55rem .3rem .3rem;width:19rem;max-width:100%;text-align:left;font-size:.74rem}
.fi-c.on{border-color:var(--or)}
.fi-cim{width:5.5rem;height:5.5rem;border-radius:8px;object-fit:contain;background:#fff;flex:0 0 auto}
.fi-ct b{white-space:normal!important;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.25}
.fi-sc{color:var(--tx2);font-size:.7rem}
.fi-sc strong{color:var(--tx);font-weight:650}
.fi-img{margin-top:.3rem;font-size:.74rem}
tr.cmp .fi-im img,tr.cmp .fi-im .vide-img{width:5.5rem;height:5.5rem;object-fit:contain}
/* (2026-12-20, 2ᵉ capture : photos toujours minuscules) Au-delà de 40 lignes, la pagination passe en « très serrée » et le
   socle plafonne TOUTE image de tableau à 1,9 rem : ici les photos sont ce qu on compare → data-densite-fixe sur la liste,
   et le plafond est levé pour les vignettes de comparaison même si une autre règle le reposait. */
table.fi-tab td img.fi-cim,table.fi-tab tr.cmp .fi-im img{max-width:none;max-height:none}
.fi-ct{display:flex;flex-direction:column;min-width:0;white-space:normal}
/* (2026-12-20, « l image est floue et je ne peux pas l agrandir, le texte déborde ») La carte passe à la ligne ;
   un clic sur une photo ouvre la COMPARAISON EN GRAND : le fichier et le fournisseur côte à côte, la photo du
   fournisseur en pleine résolution (Alibaba sert une vignette de 350 px par défaut). */
.fi-c,.fi-sc{white-space:normal}
img[data-fzoom]{cursor:zoom-in}
#fi-cmp.voile{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:1.2rem;background:rgba(6,9,15,.78)}
#fi-cmp .fc-boite{width:min(1240px,96vw);max-height:94vh;display:flex;flex-direction:column;gap:.75rem;padding:1rem 1.1rem;border-radius:14px;border:1px solid var(--v16);overflow:hidden}
#fi-cmp .fc-deux{display:grid;grid-template-columns:1fr 1fr;gap:1rem;min-height:0}
#fi-cmp figure{margin:0;display:flex;flex-direction:column;gap:.35rem;min-width:0}
#fi-cmp figure img{width:100%;height:min(64vh,600px);object-fit:contain;background:#fff;border-radius:10px;display:block}
#fi-cmp figcaption{font-size:.78rem;color:var(--tx2)}
#fi-cmp figcaption b{display:block;color:var(--tx);font-size:.86rem;font-weight:650}
#fi-cmp .fc-autres{display:flex;gap:.45rem;flex-wrap:wrap;align-items:center}
#fi-cmp .fc-autres button{padding:2px;border-radius:8px;line-height:0}
#fi-cmp .fc-autres button.on{border-color:var(--or)}
#fi-cmp .fc-autres img{width:3.6rem;height:3.6rem;object-fit:contain;background:#fff;border-radius:6px}
#fi-cmp .fc-act{display:flex;gap:.6rem;justify-content:flex-end;align-items:center}
#fi-cmp .fc-act .esp{flex:1 1 auto;font-size:.76rem;color:var(--tx2)}
.fi-ct b{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fi-ct small{color:var(--tx2)}
.fi-non{color:var(--tx-att);font-size:.76rem}
.fi-ok{color:var(--tx-ok);font-size:.74rem;font-weight:600}
.fi-seul{grid-column:1/-1;display:flex;align-items:center;gap:.45rem;font-size:.78rem;color:var(--tx2)}
.fi-im .bas{display:inline-block;vertical-align:middle}
`;

/** Page de la fenêtre. */
function pageImport() {
  return `${TETE()}
<title>${T("Import de produits fournisseurs — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}
/* (2027-01-02) la place du bandeau de message (plat, bord à bord : sa décision du 2026-12-29) reste libre en bas : posé par-dessus,
   il recouvrait « page précédente / suivante ». Réservée en permanence : rien ne bouge quand un message passe. */
.corps{padding-bottom:2.35rem!important}
</style></head><body>
<div class="tete"><span class="ico">${ICO.suppliers}</span><h1>${T("Import de produits fournisseurs")}</h1>
  <span class="sous" id="sous"></span></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}
  var corps = document.getElementById('corps');
  var CTX = null, FICHES = [], FID = '', ONGLET = 'chercher', SEL = '', FILTRE_F = '';
  var CAT = {}, EN_LIGNE = false, MULTI = false, NOMS = '', NOM = '';
  var RES = {};      /* par fournisseur : { nom, candidats, motif } — la dernière recherche, regardée seulement */
  var PREP = {};     /* adresse d un résultat → id de la fiche préparée */
  var OCCUPE = false, ARRET = false;
  /* (8.33.2) LES PRIX AU MOMENT DE LA RECHERCHE (sa demande : « je dois voir les prix au scan, avoir une idée de
     mon prix de vente, et être alertée si le prix en quantité est moins cher »). Les cartes s affichent tout de
     suite ; puis chaque produit est lu chez le fournisseur, UN À LA FOIS, et sa carte se complète : prix du
     fournisseur, coût chez nous (taux de la Banque du Canada), prix de vente proposé, alerte palier.
     EST : adresse → { etat: lecture | ok | echec, e: estimation }. GEN : une nouvelle recherche arrête la lecture
     de la précédente. La coquille garde ce qu elle a lu : « Préparer la fiche » ne relit pas la page. */
  var EST = {}, GEN = 0;
  /* (2026-12-03, sa demande) Trois réglages d affichage, retenus d une ouverture à l autre : la vue des résultats
     (grille | liste), la colonne des fournisseurs repliée, et le plein écran de travail (lui, jamais retenu). */
  function lu(k, d){ try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function ecrit(k, v){ try { localStorage.setItem(k, v); } catch (e) {} }
  var VUE = lu('sz-import-vue', 'grille') === 'liste' ? 'liste' : 'grille';
  var REPLIE = lu('sz-import-cote', '') === 'replie';
  var PLEIN = false, PLEIN_FEN = false;
  /* (2026-12-03, sa demande) PRÉCOMMANDE à la création (« la livraison peut prendre 2 à 3 semaines »), et LES
     MARQUÉS : adresse → { fid, nom (la recherche), cat, c (le résultat) }, gardés d une recherche, d un fournisseur
     et d une ouverture à l autre, jusqu à « Préparer les N fiches ». */
  var PRECO = false;
  var MARQ = (function(){ try { var o = JSON.parse(lu('sz-import-marques', '{}')); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } })();
  var PREP_LOT = null;   /* { i, n, faits, rates, arret } pendant « Préparer les fiches marquées » */
  /* (2026-12-07, sa demande : « un résumé de tout ce qui a été fait par fiche à la fin, mais que tout soit automatisé »)
     LOT_DEM : le petit formulaire posé AVANT l import (sa règle : « tu dois me demander de le spécifier avant l import »)
     — la quantité par variante et, s il y a des entrepôts, l emplacement. BILAN : une ligne par produit, à la fin. */
  var LOT_DEM = null, BILAN = null, BIL_P = 0;
  function garderMarques(){ ecrit('sz-import-marques', JSON.stringify(MARQ)); }
  /* (2026-12-03, sa demande) DVUE : le volet du détail (fiche | quantités). SELC : les fiches cochées pour le panier
     chez le fournisseur. PROMOS : ce que son site affiche (lu par la coquille, chiffré par le pont), gardé 6 h. */
  var DVUE = 'fiche', SELC = {}, PROMO_EN = {}, T_QTE = 0;
  /* (2026-12-04, maquette C) OUVERT : la rangée choisie (SEL) est dépliée. PREMIER : au premier chargement, on
     ouvre « À compléter » s il y a des fiches qui attendent, sinon la recherche. */
  var OUVERT = false, PREMIER = true, PAN_OUV = false, PROMO_OUV = false;
  var PROMOS = (function(){ try { var o = JSON.parse(lu('sz-import-promos', '{}')); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } })();
  function garderPromos(){ ecrit('sz-import-promos', JSON.stringify(PROMOS)); }
  /* (2026-12-13) MARQ_F : les lignes d un fichier à créer avec LE FICHIER SEUL (introuvables en ligne) — clé → { fid, cat, q,
     ligne, fichier, x }. En mémoire seulement : leur photo est en data: (le pont la dépose dans R2 à la préparation). */
  var MARQ_F = {};
  function nMarq(){ return Object.keys(MARQ).length + Object.keys(MARQ_F).length; }

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  var MOTIFS = {
  maj_en_cours: '${T("Mise à jour en cours. Opération suspendue.")}',
    session:           '${T("Session requise. Connectez-vous dans la fenêtre principale.")}',
    droit:             '${T("Votre rôle ne permet pas d’ajouter des produits.")}',
    indisponible:      '${T("Module indisponible. Actualisez la fenêtre principale (Ctrl+R).")}',
    pont_indisponible: '${T("La fenêtre principale ne répond pas.")}',
    pont:              '${T("L’application n’a pas répondu.")}',
    delai:             '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue:'${T("Mise à jour de l’application requise.")}',
    nuage:             '${T("La base n’a pas confirmé l’enregistrement : réessayez.")}',
    liste_pleine:      '${T("500 fiches d’import en attente : retirez celles qui ne servent plus.")}',
    introuvable:       '${T("Cette fiche n’existe plus.")}',
    deja_creee:        '${T("Ce produit a déjà été créé depuis cette fiche.")}',
    fournisseur_introuvable: '${T("Fournisseur introuvable.")}',
    fournisseur_sans_site:   '${T("Ce fournisseur n’a pas de site configuré.")}',
    categorie_invalide:      '${T("Catégorie inconnue.")}',
    categorie_hors_famille:  '${T("Cette catégorie ne correspond pas à ce que vend ce fournisseur.")}',
    import_sans_fiche:       '${T("Choisissez d’abord le bon produit parmi les résultats.")}',
    import_sans_categorie:   '${T("Choisissez d’abord la catégorie.")}',
    photos_trop:             '${T("Six photos au plus : 1 principale et 5 supplémentaires, comme la boutique.")}',
    couleur_inconnue:        '${T("Cette couleur n’existe pas dans votre référentiel ou chez le fournisseur : rechargez la fiche.")}',
    photo_inconnue:          '${T("Cette photo ne vient pas de ce produit chez le fournisseur.")}',
    site_invalide:     '${T("L’adresse du site du fournisseur est invalide.")}',
    recherche_invalide:'${T("L’adresse de recherche du fournisseur est invalide.")}',
    site_injoignable:  '${T("Le site du fournisseur ne répond pas.")}',
    page_illisible:    '${T("La page du produit n’a pas pu être lue.")}',
    adresse:           '${T("Adresse refusée (locale ou invalide).")}',
    hors_site:         '${T("Ce lien sort du site du fournisseur.")}',
    nom_requis:        '${T("Nom trop court.")}',
    nom_pris:          '${T("Ce nom est déjà utilisé par un autre article, ou presque identique. Choisissez-en un autre.")}',
    panier_vide:       '${T("Aucune quantité à commander : remplissez l’onglet Quantités des fiches cochées.")}',
    panier_impossible: '${T("Le panier de ce site ne se remplit pas par un lien.")}',
    echec:             '${T("L’opération a échoué.")}',
    photo_envoi:       '${T("La photo du fichier n’a pas pu être déposée dans le stockage : réessayez.")}',
    photo_invalide:    '${T("Cette photo n’a pas pu être lue.")}',
    catalogue_illisible: '${T("Le catalogue de ce fournisseur n’a pas pu être lu.")}',
    ferme:             '${T("Le volet a été fermé.")}',
    tailles_couleurs_requises: '${T("Ce produit n’a pas de couleur : ouvrez sa fiche et choisissez-en une, puis créez-le.")}',
    bloque:            '${T("Alibaba demande une vérification : réessayez dans quelques minutes.")}',
    ia_refus:          '${T("Le service d’analyse des photos a refusé la demande.")}',
    ia_reseau:         '${T("Le service d’analyse des photos ne répond pas.")}',
    ia_illisible:      '${T("L’analyse de la photo n’a rien donné d’utilisable.")}',
    fichier_illisible: '${T("Ce fichier n’a pas pu être lu : Excel (.xlsx), CSV ou PDF.")}',
    fichier_trop_lourd:'${T("Fichier trop lourd : 25 Mo au plus.")}',
    ia: '${T("Le service d’analyse des photos a refusé la demande.")}',
    ia_injoignable: '${T("Le service d’analyse des photos ne répond pas.")}',
    budget: '${T("Budget mensuel de l’IA atteint.")}',
    cle_absente: '${T("La clé du service d’IA n’est pas configurée.")}',
    plafond: '${T("Plafond de dépense des images atteint.")}',
    prix_change: '${T("Le prix a changé : rien n’a été dépensé.")}',
    fal: '${T("Le service d’images n’a pas rendu la photo.")}',
    photo_absente: '${T("Cette photo n’a pas pu être lue.")}',
    bijou_indisponible: '${T("Le serveur ne propose pas encore ce traitement.")}',
    estimation: '${T("Le prix n’a pas pu être lu : rien n’a été dépensé.")}',
    fichier_vide:      '${T("Ce classeur ne contient aucune feuille.")}',
    xls_ancien:        '${T("Ancien format Excel (.xls) : ouvrez-le dans Excel et enregistrez-le en .xlsx.")}',
    pdf_indisponible:  '${T("Le lecteur de PDF n’a pas pu se charger : une connexion Internet est nécessaire.")}'
  };
  function expliquer(r){ var m = r && r.motif; return MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.'); }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(){ return { ok: false, motif: 'echec' }; });
  }
  var STATUT = { a_verifier: '${T("À vérifier")}', plusieurs: '${T("À choisir")}', introuvable: '${T("Introuvable")}', erreur: '${T("Erreur")}', creee: '${T("Créée")}' };
  var LOUPE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';

  function fournisseur(id){ return (CTX && CTX.fournisseurs || []).filter(function(f){ return f.id === (id || FID); })[0] || null; }
  function familleLib(cle){ var l = ''; (CTX.familles || []).forEach(function(f){ if (f.cle === cle) l = f.libelle; }); return l; }
  function categoriesDe(f){
    if (!f || !f.configure) return [];
    return (CTX.categories || []).filter(function(c){ return f.type === 'mixte' || c.famille === f.type; });
  }
  function catLib(cle){ var l = ''; (CTX.categories || []).forEach(function(c){ if (c.cle === cle) l = c.libelle; }); return l; }
  function argent(n){ return (n == null) ? '—' : szArgent(n); }
  function img(u, cl){ return u ? '<img class="' + (cl || '') + '" src="' + esc(u) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span class="' + (cl || '') + ' vide-img"></span>'; }
  function fiche(id){ return FICHES.filter(function(x){ return x.id === id; })[0] || null; }
  /* (2026-12-03, sa capture du rail replié : « mets le logo du fournisseur si possible, ou quelque chose pour que ce
     soit visible et discret ») LE LOGO : l icône de son site, lue par la coquille (import:logo), gardée 7 jours (un
     échec : 1 jour). Sans logo, les initiales. */
  var LOGOS = (function(){ try { var o = JSON.parse(lu('sz-import-logos', '{}')); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } })();
  var LOGO_EN = {};
  // (2026-12-20) les échecs gardés avant le repli sur le domaine de la plateforme (vitrine Alibaba) sont réessayés
  Object.keys(LOGOS).forEach(function(k){ if (LOGOS[k] && !LOGOS[k].src && LOGOS[k].t < 1797800000000) delete LOGOS[k]; });
  function logoSur(x){
    var m = /^data:image.([a-z.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(String(x || ''));
    return (m && ['png', 'jpeg', 'gif', 'webp', 'x-icon', 'vnd.microsoft.icon', 'svg+xml'].indexOf(m[1]) >= 0) ? String(x) : '';
  }
  function pastille(f){
    var l = LOGOS[f.id];
    if (!l || Date.now() - l.t > (l.src ? 7 : 1) * 86400000) chargerLogo(f);
    var src = l && l.src ? logoSur(l.src) : '';
    return '<span class="mono' + (src ? ' a-logo' : '') + '" data-logo="' + esc(f.id) + '">'
      + (src ? '<img src="' + src + '" alt="">' : esc(initiales(f.nom))) + '</span>';
  }
  function chargerLogo(f){
    if (!f || !f.site || LOGO_EN[f.id]) return;
    LOGO_EN[f.id] = true;
    appeler('import:logo', [{ site: f.site }]).then(function(r){
      LOGOS[f.id] = { t: Date.now(), src: (r && r.ok && r.src) ? String(r.src) : '' };
      try { ecrit('sz-import-logos', JSON.stringify(LOGOS)); } catch (e) {}
      if (LOGOS[f.id].src) Array.prototype.forEach.call(document.querySelectorAll('[data-logo]'), function(el){
        if (el.getAttribute('data-logo') === f.id) el.outerHTML = pastille(f);
      });
    }, function(){ LOGOS[f.id] = { t: Date.now(), src: '' }; });
  }
  function nomCourt(n){ var m = String(n || '').trim().split(' ')[0] || ''; return m.length > 9 ? m.slice(0, 8) + '…' : m; }
  function initiales(n){
    /* (2026-12-20) « Liberty Gifts (Alibaba) » donnait « L( » : la parenthèse et la ponctuation ne font pas des initiales. */
    var m = String(n || '').replace(/[(][^)]*[)]/g, ' ').replace(/[^0-9A-Za-zÀ-ÿ]+/g, ' ').trim().split(' ').filter(Boolean);
    return ((m[0] || '').charAt(0) + (m.length > 1 ? m[m.length - 1].charAt(0) : (m[0] || '').charAt(1))).toUpperCase() || '?';
  }
  function domaine(u){ return String(u || '').replace('https://', '').replace('http://', '').replace('www.', '').split('/')[0]; }
  function fichesDe(fid, quoi){
    return FICHES.filter(function(x){ return x.fournisseurId === fid && (quoi === 'creees' ? x.statut === 'creee' : x.statut !== 'creee'); });
  }

  /* ══ LE DESSIN ═════════════════════════════════════════════════════════ */
  function dessiner(){
    garderSaisies();
    /* (2026-12-04) LE CURSEUR RESTE OÙ IL ÉTAIT : un prix saisi dans une rangée part au changement de champ et la
       fenêtre se redessine — sans ceci, la case suivante (Tab) perdait le curseur. */
    var ae = document.activeElement, fId = '', fFid = null, fCh = null, pos = null, fVal = null;
    if (ae && ae !== document.body && corps.contains(ae)) {
      fId = ae.id || ''; fFid = ae.getAttribute('data-fid'); fCh = ae.getAttribute('data-champ');
      try { pos = typeof ae.selectionStart === 'number' ? ae.selectionStart : null; } catch (e) { pos = null; }
      if ((ae.tagName === 'INPUT' && ae.type !== 'checkbox' && ae.type !== 'radio') || ae.tagName === 'TEXTAREA') fVal = ae.value;
    }
    corps.innerHTML = '<div class="princ c">' + vuePrincipale() + '</div>';
    var on = document.getElementById('o-nom'); if (on) on.value = NOM;
    var ta = document.getElementById('o-noms'); if (ta) ta.value = NOMS;
    var cible = fId ? document.getElementById(fId) : ((fFid && fCh) ? corps.querySelector('[data-fid="' + CSS.escape(fFid) + '"][data-champ="' + fCh + '"]') : null);
    if (cible && cible !== document.activeElement && !cible.disabled) { try { if (fVal != null && cible.value !== fVal) cible.value = fVal; cible.focus(); if (pos != null && cible.setSelectionRange) cible.setSelectionRange(pos, pos); } catch (e) {} }
    var att = FICHES.filter(function(x){ return x.statut !== 'creee'; }).length;
    document.getElementById('sous').textContent = '${T("{0} fiches en attente")}'.replace('{0}', String(att));
    ajusterPromos();
    var fc = fournisseur(); if (fc && fc.configure) setTimeout(function(){ chargerPromos(fc, false); }, 0);
    fiGarder();
  }
  function garderSaisies(){
    var on = document.getElementById('o-nom'); if (on) NOM = on.value;
    var ta = document.getElementById('o-noms'); if (ta) NOMS = ta.value;
    var ff = document.getElementById('o-ffiltre'); if (ff) FILTRE_F = ff.value;
  }

  function vueFournisseurs(){
    if (REPLIE && !PLEIN) {
      return '<div class="carte cote rail"><button type="button" class="ic" data-a="deplier" title="${T("Afficher la liste des fournisseurs")}" aria-label="${T("Afficher la liste des fournisseurs")}">»</button>'
        + '<div class="fos" data-pages="import-fournisseurs-rail">' + (CTX.fournisseurs || []).map(function(f){
          var n = fichesDe(f.id, 'attente').length;
          return '<div class="fo' + (f.id === FID ? ' sel' : '') + '" data-f="' + esc(f.id) + '" tabindex="0" role="button" title="' + esc(f.nom) + '" aria-label="' + esc(f.nom) + '" aria-pressed="' + (f.id === FID) + '">'
            + pastille(f) + '<span class="rn">' + esc(nomCourt(f.nom)) + '</span>' + (n ? '<span class="cpt" title="${T("Fiches à compléter")}">' + n + '</span>' : '') + '</div>';
        }).join('') + '</div></div>';
    }
    var q = String(FILTRE_F || '').trim().toLowerCase();
    var l = (CTX.fournisseurs || []).filter(function(f){ return !q || f.nom.toLowerCase().indexOf(q) >= 0; });
    var h = '<div class="carte cote"><div class="cote-t"><h2>${T("Mes fournisseurs")}</h2>'
      + '<button type="button" class="ic" data-a="replier" title="${T("Masquer la liste des fournisseurs")}" aria-label="${T("Masquer la liste des fournisseurs")}">«</button></div>'
      + '<input class="filtre" id="o-ffiltre" placeholder="${T("Filtrer…")}" aria-label="${T("Filtrer les fournisseurs")}" value="' + esc(FILTRE_F) + '">';
    if (!(CTX.fournisseurs || []).length) h += '<div class="vide">${T("Aucun fournisseur pour l’instant.")}</div>';
    else if (!l.length) h += '<div class="vide">${T("Aucun fournisseur ne correspond.")}</div>';
    else h += '<div class="fos" data-pages="import-fournisseurs">' + l.map(function(f){
      var n = fichesDe(f.id, 'attente').length;
      return '<div class="fo' + (f.id === FID ? ' sel' : '') + '" data-f="' + esc(f.id) + '" tabindex="0" role="button" aria-pressed="' + (f.id === FID) + '">'
        + pastille(f)
        + '<span class="t"><b>' + esc(f.nom) + '</b><small><span class="point' + (f.configure ? '' : ' off') + '"></span>'
        + (f.configure ? esc(familleLib(f.type)) : '${T("site à configurer")}') + '</small></span>'
        + (n ? '<span class="cpt" title="${T("Fiches à compléter")}">' + n + '</span>' : '<span></span>') + '</div>';
    }).join('') + '</div>';
    // (2026-11-20, sa capture : « deux boutons Nouveau fournisseur ») Liste vide : le bouton vit au centre, dans l'accueil.
    h += '<div class="bas">' + (CTX.peutAjouterFournisseur && (CTX.fournisseurs || []).length ? '<button type="button" data-a="nouveauF">${T("+ Nouveau fournisseur")}</button>' : '') + '</div></div>';
    return h;
  }

  var VOIE = 'chercher';   // la dernière façon d importer choisie : le bouton y revient
  var TR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var I_RET = TR + '<path d="M15 5l-7 7 7 7"/></svg>', I_PHO = TR + '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    I_FIC = TR + '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 13h6M9 17h6"/></svg>',
    I_REG = TR + '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>';
  function vuePrincipale(){
    var f = fournisseur();
    // (2026-11-20, sa capture : une immense carte vide et une phrase grise) Un accueil, pas un cadre vide : sans
    // aucun fournisseur, on invite à créer le premier ; sinon, on montre où choisir.
    if (!f) {
      var aucun = !(CTX.fournisseurs || []).length;
      return '<div class="accueil-vide"><span class="av-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg></span>'
        + (aucun
          ? '<h2>${T("Ajoutez votre premier fournisseur")}</h2><p>${T("Ajoutez le site d’un fournisseur pour rechercher ses produits.")}</p>'
            + (CTX.peutAjouterFournisseur ? '<button type="button" class="prim" data-a="nouveauF">${T("+ Nouveau fournisseur")}</button>' : '')
          : '<h2>${T("Choisissez un fournisseur")}</h2><p>${T("Choisissez un fournisseur à gauche.")}</p>')
        + '</div>';
    }
    var nA = fichesDe(f.id, 'attente').length, nC = fichesDe(f.id, 'creees').length;
    /* (2027-01-02, maquette A) Les fiches : onglets + « Importer des produits », puis la ligne du fournisseur. La page
       d import : retour, trois façons, et le fournisseur seulement pour la recherche par nom. */
    var imp = ONGLET === 'chercher' || ONGLET === 'photo' || ONGLET === 'fichier'; if (imp) VOIE = ONGLET;
    var four = '<div class="c-tete">' + pastille(f)
      + '<select id="o-four" aria-label="${T("Fournisseur")}">' + (CTX.fournisseurs || []).map(function(y){
          var n = fichesDe(y.id, 'attente').length;
          return '<option value="' + esc(y.id) + '"' + (y.id === FID ? ' selected' : '') + '>' + esc(y.nom) + (n ? ' (' + n + ')' : '') + (y.configure ? '' : ' — ${T("site à configurer")}') + '</option>';
        }).join('') + (CTX.peutAjouterFournisseur ? '<option value="+neuf">${T("+ Nouveau fournisseur")}</option>' : '') + '</select>'
      + (f.configure ? '' : '<span class="site">${T("Aucun site configuré")}</span>')
      + (f.configure ? vuePromos(f) : '<span class="esp"></span>')
      + '<span class="outils">' + vuePanier(f)
      + (CTX.peutConfigurer ? (f.configure
          ? '<button type="button" class="b-reg" data-a="config" title="${T("Réglages du fournisseur")}" aria-label="${T("Réglages du fournisseur")}">' + I_REG + '</button>'
          : '<button type="button" data-a="config">${T("Configurer son site")}</button>') : '') + '</span></div>';
    var cats = categoriesDe(f), cat = CAT[f.id] || '';
    if (!cat && cats.length === 1) { cat = cats[0].cle; CAT[f.id] = cat; }
    var off = !f.configure || OCCUPE || MULTI;
    var ong = function(cle, lib, n){ return '<button type="button" role="tab" data-onglet="' + cle + '" class="' + (ONGLET === cle ? 'actif' : '') + '" aria-selected="' + (ONGLET === cle) + '">' + lib + (n != null ? ' <span class="n">' + n + '</span>' : '') + '</button>'; };
    var barre = '<div class="c-barre"><div class="q">' + LOUPE + '<input id="o-nom" placeholder="${T("Nom ou référence du produit chez ce fournisseur")}" aria-label="${T("Nom du produit à chercher")}" autocomplete="off"' + (off ? ' disabled' : '') + '></div>'
      + '<select id="o-cat" aria-label="${T("Catégorie")}"' + (f.configure ? '' : ' disabled') + '><option value="">${T("Catégorie…")}</option>'
      + cats.map(function(c){ return '<option value="' + esc(c.cle) + '"' + (c.cle === cat ? ' selected' : '') + '>' + esc(c.libelle) + '</option>'; }).join('') + '</select>'
      + '<button type="button" class="prim" data-a="chercher"' + (off ? ' disabled' : '') + '>${T("Chercher")}</button></div>';
    var h;
    if (imp) {
      var plein = ONGLET === 'fichier' ? !!FI.nom : ONGLET === 'photo' ? !!PH.res.length : !!RES[f.id];
      var voie = function(cle, ico, lib, aide){ return '<button type="button" data-onglet="' + cle + '" class="' + (ONGLET === cle ? 'actif' : '') + '" aria-pressed="' + (ONGLET === cle) + '">' + ico + '<span><b>' + lib + '</b><small>' + aide + '</small></span></button>'; };
      h = ONGLET === 'fichier' && fiPlie() ? '' : '<div class="i-tete"><button type="button" data-onglet="attente" title="${T("Retour aux fiches")}" aria-label="${T("Retour aux fiches")}">' + I_RET + '</button><h2>${T("Importer des produits")}</h2></div>'
        + '<div class="i-voies' + (plein ? ' mince' : '') + '" role="group" aria-label="${T("Façon d’importer")}">'
        + voie('chercher', LOUPE, '${T("Par nom")}', '${T("Un nom ou une référence")}')
        + voie('photo', I_PHO, '${T("Par photo")}', '${T("Une image à retrouver")}')
        + voie('fichier', I_FIC, '${T("Depuis un fichier")}', '${T("Une liste de prix complète")}') + '</div>'
        + (ONGLET === 'chercher' ? four + barre : '');
    } else {
      h = '<div class="i-nav"><div class="onglets" role="tablist">' + ong('attente', '${T("À compléter")}', nA) + ong('creees', '${T("Créés")}', nC)
        + ong('historique', '${T("Historique")}', null) + '</div><button type="button" class="prim" data-onglet="' + VOIE + '">${T("Importer des produits")}</button></div>' + four;
    }
    h += bandeMarques() + vueBilan();
    h += '<div class="zone">' + (ONGLET === 'chercher' ? vueChercher(f) : ONGLET === 'historique' ? vueHistorique(f)
      : ONGLET === 'photo' ? vuePhoto() : ONGLET === 'fichier' ? vueFichier() : vueFiches(f, ONGLET)) + '</div>';
    return h;
  }

  function vueChercher(f){
    if (!f.configure) {
      return '<div class="config"><h3>${T("Ce fournisseur n’a pas encore de site")}</h3>'
        + '<div class="aide">${T("Ajoutez le site d’un fournisseur pour rechercher ses produits.")}</div>'
        + (CTX.peutConfigurer ? '<button type="button" class="prim" data-a="config">${T("Configurer son site")}</button>' : '') + '</div>';
    }
    // (2026-12-04, maquette C) la barre de recherche est au-dessus ; ici, les réglages des fiches préparées
    var h = '<div class="c-opts"><label title="${T("Le produit est mis en vente dès qu’il est créé ; sinon il reste retiré de la vente.")}"><input type="checkbox" id="o-ligne"' + (EN_LIGNE ? ' checked' : '') + '> ${T("Mettre en ligne à la création")}</label>'
      + '<label title="${T("Le produit accepte les précommandes ; la boutique indique que la livraison peut prendre 2 à 3 semaines.")}"><input type="checkbox" id="o-preco"' + (PRECO ? ' checked' : '') + '> ${T("Précommande (livraison 2 à 3 semaines)")}</label>'
      + '<button type="button" class="lien" data-a="multi">' + (MULTI ? '${T("Un seul nom")}' : '${T("Plusieurs noms à la fois")}') + '</button>'
      + (!MULTI ? '<span class="bascule" role="group" aria-label="${T("Affichage des résultats")}">'
          + '<button type="button" data-vue="grille" class="' + (VUE === 'grille' ? 'on' : '') + '" aria-pressed="' + (VUE === 'grille') + '">${T("Grille")}</button>'
          + '<button type="button" data-vue="liste" class="' + (VUE === 'liste' ? 'on' : '') + '" aria-pressed="' + (VUE === 'liste') + '">${T("Liste")}</button></span>' : '') + '</div>';
    if (MULTI) {
      h += '<div class="multi"><textarea id="o-noms" rows="5" placeholder="${T("Un nom par ligne (25 au plus)")}" aria-label="${T("Noms des produits, un par ligne")}"' + (OCCUPE ? ' disabled' : '') + '></textarea>'
        + (OCCUPE ? '<button type="button" data-a="arreter">${T("Arrêter après celui-ci")}</button>'
          : '<button type="button" class="prim" data-a="chercherTous">${T("Préparer les fiches")}</button>') + '</div>'
        + '<div class="aide">${T("Résultats uniques convertis en fiches. Les autres sont à choisir dans « À compléter ».")}</div>'
        + '<div class="avance" id="avance"></div>';
      return h;
    }
    var r = RES[f.id];
    if (OCCUPE && r && r.enCours) return h + '<div class="avance">' + '${T("Recherche de « {0} » chez {1}…")}'.replace('{0}', esc(r.nom)).replace('{1}', esc(f.nom)) + '</div>';
    if (!r) return h;
    if (r.motif) return h + '<div class="vide">' + esc(expliquer({ motif: r.motif })) + '</div>';
    if (!r.candidats.length) return h + '<div class="vide">' + '${T("Aucun produit trouvé pour « {0} ». Essayez un autre mot ou la référence du fournisseur.")}'.replace('{0}', esc(r.nom)) + '</div>';
    h += '<div class="res-t">' + '${T("{0} résultats pour « {1} »")}'.replace('{0}', '<b>' + r.candidats.length + '</b>').replace('{1}', esc(r.nom))
      + (r.en ? '<span>' + '${T("— cherché en anglais : « {0} »")}'.replace('{0}', esc(r.en)) + '</span>' : '')
      + '<span>${T("— le plus ressemblant d’abord")}</span>'
      + '<button type="button" class="lien" data-a="toutMarquer">' + (r.candidats.every(function(c){ return PREP[c.url] || MARQ[c.url]; }) ? '${T("Tout démarquer")}' : '${T("Tout marquer")}') + '</button></div>';
    if (VUE === 'liste') {
      return h + '<div class="res-l" aria-hidden="true"><span></span><span></span><span>${T("Produit")}</span><span>${T("Fournisseur")}</span><span>${T("Coût chez nous")}</span><span>${T("Vente proposée")}</span><span></span></div>'
        + '<div class="res liste-v" data-pages="import-resultats-liste">' + r.candidats.map(function(c, i){
          return '<div class="rl' + (PREP[c.url] ? ' fait' : '') + (MARQ[c.url] ? ' marque' : '') + '" data-rl="' + i + '">' + ligneRes(c, i) + '</div>';
        }).join('') + '</div>';
    }
    h += '<div class="res" data-pages="import-resultats">' + r.candidats.map(function(c, i){
      var fid = PREP[c.url]; c._i = i;
      return '<div class="rc' + (fid ? ' fait' : '') + (MARQ[c.url] ? ' marque' : '') + '"><div class="im" data-im="' + i + '">' + imCarte(c) + '</div>'
        + '<div class="bd"><span data-ti="' + i + '">' + tiCarte(c) + '</span><div class="px" data-px="' + i + '">' + pxCarte(c) + '</div>'
        + (fid ? '<button type="button" data-voir="' + esc(fid) + '">${T("✓ Fiche prête — compléter")}</button>'
               : '<button type="button" data-prep="' + i + '"' + (OCCUPE ? ' disabled' : '') + '>${T("Préparer la fiche")}</button>') + '</div></div>';
    }).join('') + '</div>';
    return h;
  }

  /* ══ LE TABLEAU DE TRAVAIL (2026-12-04, maquette C, sa réponse « va avec C ») ══════════════════════════════════
     Une rangée par fiche : prix, coût et poids se saisissent DANS la rangée, la marge et l état suivent. Un clic sur
     la rangée la déplie et elle prend toute la hauteur (rien ne défile) ; un autre clic la replie et rend le tableau.
     Les cases cochées servent au panier chez le fournisseur ET à la création en lot. */
  function vueFiches(f, quoi){
    var l = fichesDe(f.id, quoi);
    if (!l.length) {
      return '<div class="carte" style="flex:1 1 0"><div class="vide">' + (quoi === 'creees' ? '${T("Aucun produit créé depuis ce fournisseur.")}'
        : '${T("Aucune fiche à compléter : cherchez un produit dans l’onglet Rechercher.")}') + '</div></div>';
    }
    chargerEntrepots();
    if (!SEL || !l.some(function(x){ return x.id === SEL; })) { SEL = l[0].id; OUVERT = false; }
    var tous = l.filter(function(x){ return x.fiche; }), nSel = tous.filter(function(x){ return SELC[x.id]; }).length;
    var seul = OUVERT ? fiche(SEL) : null;
    var h = '<div class="tbw"><div class="tbh"><span>' + (tous.length ? '<input type="checkbox" class="pc" data-a="pcTout"' + (nSel && nSel === tous.length ? ' checked' : '')
        + ' aria-label="${T("Cocher pour le panier chez le fournisseur")}" title="${T("Cocher pour le panier chez le fournisseur")}">' : '') + '</span><span></span>'
      + '<span>${T("Produit")}</span><span>${T("Prix de vente")}</span><span>${T("Coût")}</span><span>${T("Marge")}</span><span>${T("Poids")}</span>'
      + '<span class="c-coul">${T("Couleurs")}</span><span>${T("Stock")}</span><span>${T("État")}</span><span></span></div>';
    if (seul) h += '<div class="tb seul">' + rangee(seul) + '</div>';
    else h += '<div class="tb" data-pages="import-tableau-' + quoi + '">' + l.map(rangee).join('') + '</div>';
    h += '</div>';
    if (quoi !== 'creees') h += '<div class="c-bas">' + vueLot(f) + '</div>';
    return h;
  }
  var SUP_EN = false, CORB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg>';
  function rangee(x){
    var fi = x.fiche || {}, ouv = OUVERT && SEL === x.id;
    var qx = x.fiche ? calculQte(x) : null;
    var vg = (fi.photos && fi.photos[0]) || (fi.images && fi.images[0]) || ((x.candidats || [])[0] || {}).image || '';
    var edit = x.statut === 'a_verifier' && !!x.fiche;
    var num = function(ch, v, u){
      if (!edit) return '<span class="c-v mute">' + (v > 0 ? esc(enChamp(v)) + ' ' + u : '—') + '</span>';
      var lib = ch === 'prix' ? '${T("Prix de vente")}' : (ch === 'cout' ? '${T("Coût")}' : '${T("Poids")}');
      return '<label class="c-num"><input inputmode="decimal" data-fid="' + esc(x.id) + '" data-champ="' + ch + '" value="' + esc(enChamp(v)) + '" aria-label="' + lib + '"><span>' + u + '</span></label>';
    };
    var marge = (fi.prix > 0 && fi.cout > 0) ? Math.round((fi.prix - fi.cout) / fi.prix * 100) : null;
    var coul = (x.couleursNotres || fi.couleurs || []).filter(function(c){ return (x.sansCouleurs || []).indexOf(c) < 0; });
    var etat;
    if (edit) {
      var l = aRegler(x, qx);
      etat = l.length ? '<span class="pill points" title="' + esc('${T("À régler avant de créer :")} ' + l.join(', ')) + '">'
          + (l.length === 1 ? '${T("1 point à régler")}' : '${T("{0} points à régler")}'.replace('{0}', String(l.length))) + '</span>'
        : '<span class="pill pret">${T("Prête à créer")}</span>';
    } else etat = '<span class="pill ' + esc(x.statut) + '">' + STATUT[x.statut] + '</span>';
    var h = '<div class="tr' + (ouv ? ' ouv' : '') + '" data-tid="' + esc(x.id) + '"><div class="tr-l" tabindex="0" role="button" aria-expanded="' + ouv + '" title="${T("Ouvrir ou fermer la fiche")}">'
      + (x.fiche && x.statut !== 'creee' ? '<input type="checkbox" class="pc" data-pc="' + esc(x.id) + '"' + (SELC[x.id] ? ' checked' : '') + ' aria-label="${T("Ajouter au panier chez le fournisseur")}" title="${T("Ajouter au panier chez le fournisseur")}">' : '<span></span>')
      + img(vg, 'vg')
      + '<span class="t"><b>' + esc(fi.nom || x.recherche) + '</b><small>' + esc([fi.ref ? '${T("réf.")} ' + fi.ref : '', catLib(x.categorie) || '${T("sans catégorie")}'].filter(Boolean).join(' · ')) + '</small></span>'
      + num('prix', fi.prix, '$') + num('cout', fi.cout, '$')
      + '<span class="c-v' + (marge != null ? ' marge' : ' mute') + '">' + (marge != null ? marge + ' %' : '—') + '</span>'
      + num('poidsG', fi.poidsG, 'g')
      + '<span class="c-v c-coul" title="' + esc(coul.join(', ')) + '">' + (coul.length ? esc(coul.join(', ')) : '—') + '</span>'
      + '<span class="c-v' + (qx && qx.q ? '' : ' mute') + '">' + (qx && qx.q ? '${T("{0} pièces")}'.replace('{0}', String(qx.q)) : '—') + '</span>'
      + etat
      + '<button type="button" class="b-sup" data-sup="' + esc(x.id) + '"' + (CREE_EN || SUP_EN ? ' disabled' : '') + ' aria-label="' + (x.statut === 'creee' ? '${T("Retirer de la liste")}' : '${T("Supprimer la fiche")}') + '" title="' + (x.statut === 'creee' ? '${T("Retirer de la liste")}' : '${T("Supprimer la fiche")}') + '">' + CORB + '</button></div>';
    if (ouv) h += '<div class="tr-x">' + vueDetailC(x) + '</div>';
    return h + '</div>';
  }
  function vueDetailC(x){
    if (x.statut !== 'a_verifier' || !x.fiche) return vueDetail();
    var fi = x.fiche, qx0 = calculQte(x);
    if (DVUE === 'qte') return '<div class="detail">' + vueQte(x) + barreA(x, qx0, '<button type="button" class="discret" data-dv="fiche">${T("← Retour à la fiche")}</button>') + '</div>';
    return corpsC(x, fi, qx0, categoriesDe(fournisseur(x.fournisseurId)), fi.photos || [])
      + barreA(x, qx0, '<button type="button" class="discret" data-a="retirer">${T("Retirer")}</button>');
  }
  function corpsC(x, fi, qx, cats, photos){
    var dv = fi.devise && fi.devise !== 'CAD' ? fi.devise : '';
    var src = [fi.ref ? '${T("réf.")} ' + esc(fi.ref) : '', '<span class="a-url" title="' + esc(fi.url) + '">' + esc(String(fi.url || '').replace(/^https?:..(www[.])?/, '')) + '</span>',
      fi.traduit ? '<span title="' + esc(fi.nomOriginal || '') + '">' + '${T("traduit {0}")}'.replace('{0}', LG_TRAD[fi.traduit] || '') + '</span>' : ''].filter(Boolean).join(' · ');
    var acc = x.categorie === 'accessoires', me = fi.mesures;
    // 1. les photos
    var h = '<div class="x-trois"><div class="x-nom"><input id="d-nom" maxlength="160" value="' + esc(fi.nom) + '" aria-label="${T("Nom du produit")}"><div class="d-src">' + src + '</div></div><div class="x-col"><span class="x-k">${T("Photos")}</span><div class="galerie">' + (fi.images || []).slice(0, 12).map(function(u){
        var n = photos.indexOf(u);
        return '<button type="button" class="ph' + (n >= 0 ? ' on' : '') + '" data-ph="' + esc(u) + '" aria-pressed="' + (n >= 0) + '">' + img(u) + (n >= 0 ? '<span class="n">' + (n + 1) + '</span>' : '') + '</button>';
      }).join('') + '</div><div class="aide">${T("Cliquez les photos à garder, dans l’ordre (1 = principale, 6 au plus).")}</div>'
      + '<span class="x-k">${T("Description")}</span><textarea id="d-desc" maxlength="4000" aria-label="${T("Description")}">' + esc(fi.description || '') + '</textarea></div>';
    // 2. le nom, la catégorie, les tailles et couleurs
    h += '<div class="x-col"><div class="a-puces"><select id="d-cat" aria-label="${T("Catégorie")}"><option value="">${T("Catégorie…")}</option>'
      + cats.map(function(c){ return '<option value="' + esc(c.cle) + '"' + (c.cle === x.categorie ? ' selected' : '') + '>' + esc(c.libelle) + '</option>'; }).join('') + '</select>'
      + '<label class="a-pu' + (x.enLigne ? ' on' : '') + '"><input type="checkbox" id="d-ligne"' + (x.enLigne ? ' checked' : '') + '> ${T("En ligne")}</label>'
      + '<label class="a-pu' + (x.precommande ? ' on' : '') + '" title="${T("Le produit accepte les précommandes ; la boutique indique que la livraison peut prendre 2 à 3 semaines.")}"><input type="checkbox" id="d-preco"' + (x.precommande ? ' checked' : '') + '> ${T("Précommande (2 à 3 semaines)")}</label></div>';
    if (acc && me && me.type) {
      var mk = Object.keys(me.v || {});
      h += '<span class="x-k">${T("Mesures")}</span><span class="a-jets">' + (mk.length ? mk.map(function(k){ return '<span class="jet">' + libMesure(k) + ' ' + String(me.v[k]).replace('.', '${SEP_DEC()}') + ' cm</span>'; }).join('')
        : '<span class="a-s">${T("aucune lue : à saisir dans la fiche complète")}</span>') + '</span>';
      if ((fi.tailles || []).length) h += '<span class="x-k">${T("Tailles")}</span><span class="a-jets">' + jetons(fi.tailles, fi.taillesInconnues, x.sansTailles, 't') + '</span>';
    } else if ((fi.tailles || []).length || (fi.taillesInconnues || []).length) {
      h += '<span class="x-k">${T("Tailles")}</span><span class="a-jets">' + jetons(fi.tailles, fi.taillesInconnues, x.sansTailles, 't') + '</span>';
    }
    h += '<span class="x-k">${T("Couleurs et photos")} <span class="a-s">${T("chez le fournisseur → chez nous")}</span></span>' + couleursPhotos(x, fi);
    if (fi.composition && !acc) h += '<span class="x-k">${T("Composition")}</span><span>' + esc(fi.composition) + (fi.compositionSure ? '' : ' <span class="jet inc">${T("à vérifier")}</span>') + '</span>';
    if (fi.paliers && fi.paliers.length) h += '<span class="x-k">${T("Prix en quantité")}</span><span class="a-jets">' + fi.paliers.map(function(p){
        return '<span class="jet">' + esc(p.max ? p.min + '–' + p.max : '≥ ' + p.min) + ' : ' + esc(montant(p.prix, dv)) + '</span>';
      }).join('') + (fi.alerte ? ' <span class="alerte-q">' + alerteTexte(fi.alerte, dv) + '</span>' : '') + '</span>';
    h += '</div>';
    // 3. le stock, l emplacement, le coût expliqué, la description
    h += '<div class="x-col"><div class="x-st"><span class="x-k">${T("Stock à la création")}</span>'
      + (qx.q ? '<b>' + '${T("{0} pièces")}'.replace('{0}', String(qx.q)) + '</b>' : '<b class="a-s att">${T("aucune quantité")}</b>')
      + '<button type="button" class="lien" data-dv="qte">${T("Choisir les quantités →")}</button></div>';
    if ((ENTREPOTS || []).length) {
      h += '<select id="d-loc" aria-label="${T("Emplacement du stock")}"><option value="">${T("Emplacement…")}</option>'
        + ENTREPOTS.map(function(w){ return '<option value="' + esc(w.id) + '"' + ((x.emplacement || locDefaut()) === w.id ? ' selected' : '') + '>' + esc(w.nom) + '</option>'; }).join('') + '</select>';
    }
    if (dv && fi.taux) h += '<span class="a-s" title="' + (fi.tauxDate ? esc('${T("Banque du Canada, {0}")}'.replace('{0}', fi.tauxDate)) : '') + '">'
      + '${T("Coût ({0} × {1})")}'.replace('{0}', esc(montant(fi.prixFournisseur, dv))).replace('{1}', esc(szArgentNombre(fi.taux, 4))) + '</span>';
    else if (dv && fi.prixFournisseur != null) h += '<span class="a-s att">${T("taux indisponible : coût à saisir")}</span>';
    if (fi.poidsSource === 'estime') h += '<span class="a-s att">${T("Poids d’une pièce")} : ${T("estimé : à vérifier")}</span>';
    h += '</div></div>';
    return h;
  }
  function pretsLot(f){
    return fichesDe(f.id, 'attente').filter(function(x){ return SELC[x.id] && x.statut === 'a_verifier' && x.fiche && !aRegler(x, calculQte(x)).length; });
  }
  function vueLot(f){
    var n = fichesDe(f.id, 'attente').filter(function(x){ return SELC[x.id] && x.fiche; }).length;
    if (!n) return '<div id="c-lot" hidden></div>';
    var p = pretsLot(f).length;
    return '<div class="c-lot" id="c-lot"><b>' + (n === 1 ? '${T("1 fiche cochée")}' : '${T("{0} fiches cochées")}'.replace('{0}', String(n))) + '</b>'
      + (n > p ? '<span class="mute">' + '${T("{0} à compléter avant de créer")}'.replace('{0}', String(n - p)) + '</span>' : '')
      + '<span class="esp"></span><button type="button" data-a="supLot"' + (CREE_EN || SUP_EN ? ' disabled' : '') + '>' + (n === 1 ? '${T("Supprimer la fiche")}' : '${T("Supprimer les {0} fiches")}'.replace('{0}', String(n))) + '</button>'
      + '<button type="button" class="prim" data-a="creerLot"' + (p && CTX.peutCreer && !CREE_EN && !SUP_EN ? '' : ' disabled') + '>'
      + (CREE_EN ? '${T("Création…")}' : (p === 1 || !p ? '${T("Créer le produit prêt")}' : '${T("Créer les {0} produits prêts")}'.replace('{0}', String(p)))) + '</button></div>';
  }

  function vueDetail(){
    var x = fiche(SEL);
    var h = '<div class="detail">';
    if (!x) return h + '<div class="vide">${T("Choisissez une fiche dans la liste.")}</div></div>';
    var fi = x.fiche || {};
    if (x.statut === 'creee') {
      h += '<h2>${T("Produit créé")}</h2><div class="lignes">'
        + '<span class="k">${T("Produit")}</span><span class="v">' + esc(x.produitNom) + '</span>'
        + '<span class="k">${T("Photothèque")}</span><span class="v">' + '${T("{0} photos copiées, liées au produit")}'.replace('{0}', String(x.photosCopiees || 0)) + '</span></div>'
        + '<div class="actions-d"><button type="button" class="prim" data-a="ouvrirProduit">${T("Ouvrir le produit")}</button>'
        + '<button type="button" data-a="retirer">${T("Retirer de la liste")}</button></div>';
      return h + '</div>';
    }
    if (x.statut === 'plusieurs') {
      h += '<h2>${T("Plusieurs produits correspondent")}</h2><div class="aide">' + '${T("Recherche : « {0} ». Choisissez le bon produit.")}'.replace('{0}', esc(x.recherche)) + '</div>'
        + '<div class="cands">' + (x.candidats || []).slice(0, 6).map(function(c, i){
            return '<button type="button" class="cand" data-cand="' + i + '">' + img(c.image) + '<b>' + esc(c.titre) + '</b><small>'
              + (c.prix != null ? esc(argent(c.prix)) + ' · ' : '') + Math.round((c.score || 0) * 100) + ' %</small></button>'; }).join('') + '</div>'
        + '<div class="actions-d"><button type="button" data-a="retirer">${T("Retirer")}</button></div>';
      return h + '</div>';
    }
    if (x.statut === 'introuvable' || x.statut === 'erreur') {
      h += '<h2>' + (x.statut === 'erreur' ? '${T("La recherche a échoué")}' : '${T("Aucun produit trouvé")}') + '</h2>'
        + '<div class="aide">' + '${T("Recherche : « {0} ».")}'.replace('{0}', esc(x.recherche)) + (x.motif ? ' ' + esc(expliquer({ motif: x.motif })) : '') + '</div>'
        + '<label class="aide" for="d-autre">${T("Chercher autrement (un autre nom, la référence du fournisseur) :")}</label>'
        + '<input id="d-autre" value="' + esc(x.recherche) + '">'
        + '<div class="actions-d"><button type="button" class="prim" data-a="rechercher"' + (OCCUPE ? ' disabled' : '') + '>${T("Chercher de nouveau")}</button>'
        + '<button type="button" data-a="retirer">${T("Retirer")}</button></div>';
      return h + '</div>';
    }
    var photos = fi.photos || [];
    var cats = categoriesDe(fournisseur(x.fournisseurId));
    var qx0 = calculQte(x);
    h += '<div class="d-onglets" role="tablist"><button type="button" data-dv="fiche" class="' + (DVUE === 'fiche' ? 'on' : '') + '">${T("Fiche")}</button>'
      + '<button type="button" data-dv="qte" class="' + (DVUE === 'qte' ? 'on' : '') + '">${T("Quantités à commander")}<span class="n" id="q-n">' + qx0.q + '</span></button></div>';
    if (DVUE === 'qte') return h + vueQte(x) + barreA(x, qx0, '<button type="button" class="discret" data-dv="fiche">${T("← Retour à la fiche")}</button>') + '</div>';
    h += corpsA(x, fi, qx0, cats, photos) + barreA(x, qx0, '<button type="button" class="discret" data-a="retirer">${T("Retirer")}</button>');
    return h + '</div>';
  }
  /* ══ LES PROMOTIONS DU FOURNISSEUR (2026-12-03) ═════════════════════════════════════════════════════════
     Lues une fois par fournisseur et gardées 6 h : la coquille lit sa page d accueil, le pont en tire des chiffres
     (seuil de livraison gratuite, codes, soldes). La bande se redessine SEULE : la saisie en cours ne bouge pas. */
  // une phrase n est pas un code (pont.js importPromos) : les promotions déjà retenues au poste sont triées ici aussi
  function estCode(s){ s = String(s || ''); return /^[A-Za-z0-9][A-Za-z0-9_-]{2,24}$/.test(s) && (/[0-9]/.test(s) || s === s.toUpperCase()); }
  function promosDe(fid){
    var p = PROMOS[fid]; if (!p || !p.r || Date.now() - p.t >= 6 * 3600000) return null;
    return p.r.codes ? Object.assign({}, p.r, { codes: p.r.codes.filter(function(c){ return c && estCode(c.code); }) }) : p.r;
  }
  function devF(fid){ var d = ''; FICHES.forEach(function(x){ if (!d && x.fournisseurId === fid && x.fiche && x.fiche.devise) d = x.fiche.devise; }); return d || 'CAD'; }
  function chargerPromos(f, force){
    if (!f || !f.configure) return;
    if (PROMO_EN[f.id] || (!force && PROMOS[f.id] && Date.now() - PROMOS[f.id].t < 6 * 3600000)) return;
    PROMO_EN[f.id] = true; redessinerBandes();
    var fin = function(r){ PROMO_EN[f.id] = false; PROMOS[f.id] = { t: Date.now(), r: r }; garderPromos(); redessinerBandes(); };
    appeler('import:lirePromotions', [{ site: f.site }]).then(function(b){
      if (!b || !b.ok) { fin({ echec: (b && b.motif) || 'echec' }); return; }
      return appeler('import:promos', [{ fournisseurId: f.id, brut: b }]).then(function(r){ fin((r && r.ok) ? r : { echec: (r && r.motif) || 'echec' }); });
    }, function(){ fin({ echec: 'echec' }); });
  }
  function libCode(c, dv){
    return (c.pct ? '−' + c.pct + ' %' : (c.montant ? '−' + esc(montant(c.montant, dv)) : ''))
      + (c.minimum ? ' ' + '${T("dès {0}")}'.replace('{0}', esc(montant(c.minimum, dv))) : '') + (c.premiere ? ' ${T("(1re commande)")}' : '');
  }
  function vuePromos(f){
    var r = promosDe(f.id), dv = devF(f.id);
    var h = '<div class="promos" id="promos">';
    if (PROMO_EN[f.id]) h += '<span class="pr-lec">' + '${T("Recherche des promotions chez {0}…")}'.replace('{0}', esc(f.nom)) + '</span>';
    else if (!r) h += '<button type="button" class="lien" data-a="promos">${T("Chercher les promotions du fournisseur")}</button>';
    else if (r.echec) h += '<span>${T("Les promotions de son site n’ont pas pu être lues.")}</span><button type="button" class="lien" data-a="promos">${T("Réessayer")}</button>';
    else {
      var l = [];
      if (r.livraison) l.push('<span class="pr" title="' + esc(r.livraison.texte || '') + '">${T("Livraison gratuite dès")} <b>' + esc(montant(r.livraison.seuil, r.livraison.devise || dv)) + '</b></span>');
      (r.codes || []).forEach(function(c){ l.push('<span class="pr code" title="' + esc(c.texte || '') + '">${T("Code")} <b>' + esc(c.code) + '</b> ' + libCode(c, dv) + '</span>'); });
      if (r.soldes && r.soldes.n) l.push('<span class="pr">' + '${T("Soldes : {0} articles, jusqu’à −{1} %")}'.replace('{0}', String(r.soldes.n)).replace('{1}', String(r.soldes.maxPct || 0)) + '</span>');
      (r.offres || []).forEach(function(o){ l.push('<span class="pr" title="' + esc(o) + '">' + esc(o) + '</span>'); });
      /* (2026-12-04, sa capture : « on ne voit pas bien ») Les promotions qui tiennent s affichent EN ENTIER ; les
         autres partent dans « +N », qui les montre toutes au clic (ajusterPromos mesure après le dessin). */
      h += '<button type="button" class="ic" data-a="promos" title="${T("Relire les promotions")}" aria-label="${T("Relire les promotions")}">↻</button>'
        + (l.length ? '<span class="pr-l">' + l.join('') + '</span><button type="button" class="pr plus" data-a="promosTout" aria-expanded="' + PROMO_OUV + '" hidden></button>'
            + (PROMO_OUV ? '<div class="pr-pop">' + l.join('') + '</div>' : '')
          : '<span>${T("Aucune promotion affichée sur son site.")}</span>');
    }
    return h + '</div>';
  }
  function redessinerBandes(){
    var f = fournisseur(); if (!f) return;
    var a = document.getElementById('promos'); if (a && f.configure) a.outerHTML = vuePromos(f);
    var b = document.getElementById('panier'); if (b) b.outerHTML = vuePanier(f);
    var c = document.getElementById('c-lot'); if (c) c.outerHTML = vueLot(f);
    ajusterPromos();
  }
  function ajusterPromos(){
    var l = corps.querySelector('#promos .pr-l'), b = corps.querySelector('#promos .plus'); if (!l || !b) return;
    var cs = l.querySelectorAll('.pr'), i;
    for (i = 0; i < cs.length; i++) cs[i].style.display = '';
    b.hidden = true;
    if (l.scrollWidth <= l.clientWidth + 1) return;
    b.hidden = false; b.textContent = '${T("{0} autres offres")}'.replace('{0}', String(cs.length));
    var droite = l.getBoundingClientRect().right, cach = [];
    for (i = 0; i < cs.length; i++) if (cs[i].getBoundingClientRect().right > droite + 0.5) cach.push(cs[i]);
    // au moins une promotion reste visible, sinon le « +N » seul
    cach.forEach(function(c){ c.style.display = 'none'; });
    b.textContent = cach.length === 1 ? '${T("1 autre offre")}' : '${T("{0} autres offres")}'.replace('{0}', String(cach.length));
    b.title = cach.map(function(c){ return c.textContent; }).join(' · ');
    if (!cach.length) b.hidden = true;
  }

  /* ══ LES QUANTITÉS À COMMANDER (2026-12-03) ══════════════════════════════════════════════════════════════
     Par variante du fournisseur (taille × couleur), les épuisées grisées. Le prix suit le PALIER atteint par le
     total de la fiche ; sinon le prix de chaque variante. Rien n est arrondi avant le total. */
  function calculQte(x){
    var fi = (x && x.fiche) || {}, V = fi.variantes || [], c = (x && x.commande) || {}, q = 0, base = 0;
    V.forEach(function(v){ var n = parseInt(c[v.id], 10) || 0; if (n > 0) { q += n; base += n * (v.prix != null ? v.prix : (fi.prixFournisseur || 0)); } });
    var pal = fi.paliers || [], cur = null, next = null;
    pal.forEach(function(p){ if (q >= p.min && (!p.max || q <= p.max)) cur = p; });
    pal.forEach(function(p){ if (p.min > q && (!next || p.min < next.min)) next = p; });
    var total = (cur && q) ? q * cur.prix : base;
    var dv = fi.devise || 'CAD';
    return { q: q, total: Math.round(total * 100) / 100, unite: q ? total / q : null, cur: cur, next: next, dv: dv,
      cad: dv === 'CAD' ? total : (fi.taux ? total * fi.taux : null), qteMin: fi.qteMin || 1 };
  }
  function vueQte(x){
    var fi = x.fiche || {}, V = fi.variantes || [], c = x.commande || {};
    if (!V.length) return '<div class="d-corps"><div class="vide">${T("Variantes non publiées par ce fournisseur. Quantités à choisir sur son site.")}</div></div>';
    var h = '<div class="d-corps"><div class="aide">${T("Les quantités à commander chez le fournisseur. Les tailles et couleurs commandées seront celles du produit créé.")}</div>'
      + '<div class="q-outils">${T("Partout (disponibles) :")} <input type="number" min="0" max="9999" id="q-tout" placeholder="0" aria-label="${T("Quantité pour toutes les variantes disponibles")}"> <button type="button" data-a="qTout">${T("Appliquer")}</button>'
      + '<button type="button" class="lien" data-a="qVider">${T("Tout remettre à zéro")}</button></div>'
      + '<div class="q-cartes" data-pages="import-qte">' + V.map(function(v){
          /* (2026-12-03, maquette A) une CARTE par variante : sa photo, son nom, son prix, et − / + */
          var lc = (x.lignesCouleurs || []).filter(function(l){ return l.cle === (v.couleurF || v.couleur); })[0];
          var n = parseInt(c[v.id], 10) || 0, ph = (lc && lc.photo) || (fi.photosCouleur && fi.photosCouleur[v.couleur]) || (fi.photos || [])[0] || (fi.images || [])[0] || '';
          var nom = [lc ? (lc.notre || lc.cle) : v.couleur, v.taille].filter(Boolean).join(' · ') || '${T("Article")}';
          var eux = [v.couleurF, v.tailleF].filter(Boolean).join(' · ');
          return '<div class="q-carte' + (n > 0 ? ' on' : '') + (v.dispo ? '' : ' ep') + '">' + img(ph, 'q-ph')
            + '<div class="q-t"><b title="' + esc(eux) + '">' + esc(nom) + '</b><small>' + (v.dispo ? esc(montant(v.prix != null ? v.prix : fi.prixFournisseur, fi.devise)) + (eux && eux !== nom ? ' · ' + esc(eux) : '') : '${T("épuisé chez le fournisseur")}') + '</small>'
            + '<span class="q-pm"><button type="button" data-qd="' + esc(v.id) + '" data-qs="-1" aria-label="${T("Moins")}"' + (v.dispo ? '' : ' disabled') + '>−</button>'
            + '<input type="number" min="0" max="9999" step="1" inputmode="numeric" data-q="' + esc(v.id) + '" value="' + (n || '') + '" placeholder="0"' + (v.dispo ? '' : ' disabled') + ' aria-label="' + esc(nom) + '">'
            + '<button type="button" data-qd="' + esc(v.id) + '" data-qs="1" aria-label="${T("Plus")}"' + (v.dispo ? '' : ' disabled') + '>+</button></span></div></div>';
        }).join('') + '</div>';
    h += '<div class="q-resume" id="q-resume">' + resumeQte(x) + '</div></div>';
    return h;
  }
  function resumeQte(x){
    var k = calculQte(x), fi = x.fiche || {};
    if (!k.q) return '<span class="aide">${T("Aucune quantité pour l’instant.")}</span>';
    var h = '<div class="l1"><span>' + '${T("{0} pièces")}'.replace('{0}', '<b>' + k.q + '</b>') + '</span>'
      + '<span>${T("à l’unité :")} <b>' + esc(montant(Math.round(k.unite * 100) / 100, k.dv)) + '</b>' + (k.cur && k.cur.economie ? ' (−' + pct(k.cur.economie) + ' %)' : '') + '</span>'
      + '<span class="tot">' + esc(montant(k.total, k.dv)) + '</span>'
      + (k.dv !== 'CAD' && k.cad != null ? '<span>≈ ' + esc(argent(Math.round(k.cad * 100) / 100)) + '</span>' : '') + '</div>';
    if (k.q < k.qteMin) h += '<span class="att">' + '${T("Minimum de commande chez le fournisseur : {0} pièces.")}'.replace('{0}', String(k.qteMin)) + '</span>';
    if (k.next) {
      var gain = k.unite ? Math.round((1 - k.next.prix / k.unite) * 100) : 0;
      h += '<span class="conseil">' + '${T("À {0} pièces : {1} l’unité ({2} % de moins) — encore {3} pièces.")}'.replace('{0}', String(k.next.min))
        .replace('{1}', esc(montant(k.next.prix, k.dv))).replace('{2}', String(Math.max(0, gain))).replace('{3}', String(k.next.min - k.q)) + '</span>';
    }
    return h;
  }
  /* Une quantité tapée : le résumé, le compteur et le panier suivent tout de suite ; le nuage suit 0,6 s après la
     dernière frappe (sans redessiner la fenêtre : le curseur reste dans la case). */
  function saisirQte(id, n){
    var x = fiche(SEL); if (!x) return;
    var c = Object.assign({}, x.commande || {});
    if (n > 0) c[id] = Math.min(9999, n); else delete c[id];
    x.commande = c;
    var r = document.getElementById('q-resume'); if (r) r.innerHTML = resumeQte(x);
    var nn = document.getElementById('q-n'); if (nn) nn.textContent = String(calculQte(x).q);
    if (x.commande && Object.keys(x.commande).length) SELC[x.id] = 1;
    redessinerBandes();
    clearTimeout(T_QTE);
    var id0 = x.id;
    T_QTE = setTimeout(function(){
      var y = fiche(id0); if (!y) return;
      appeler('import:modifier', [id0, { commande: y.commande || {} }]).then(function(rr){
        if (!rr || !rr.ok) { dire(expliquer(rr), 'err'); return; }
        var loc = fiche(id0); rr.fiche.commande = (loc && loc.commande) || rr.fiche.commande;
        remplacer(rr.fiche);
      });
    }, 600);
  }
  function qteToutes(n){
    var x = fiche(SEL); if (!x || !x.fiche) return;
    var c = {};
    if (n > 0) (x.fiche.variantes || []).forEach(function(v){ if (v.dispo) c[v.id] = Math.min(9999, n); });
    x.commande = c; if (n > 0) SELC[x.id] = 1;
    dessiner();
    appeler('import:modifier', [x.id, { commande: c }]).then(function(rr){ if (rr && rr.ok) remplacer(rr.fiche); else dire(expliquer(rr), 'err'); });
  }

  /* ══ LE PANIER CHEZ LE FOURNISSEUR (2026-12-03) ═════════════════════════════════════════════════════════
     Les fiches cochées de CE fournisseur, avec leurs quantités. Le meilleur code affiché sur son site (celui qui fait
     gagner le plus, minimum atteint), l écart pour la livraison gratuite, puis le panier ouvert chez lui. */
  function panierDe(f){
    var l = FICHES.filter(function(x){ return x.fournisseurId === f.id && SELC[x.id] && x.fiche; });
    var lignes = [], sub = 0, q = 0, sans = 0, dv = '', cad = 0, cadOk = true, plate = '';
    l.forEach(function(x){
      var k = calculQte(x);
      if (!k.q) { sans++; return; }
      q += k.q; sub += k.total; dv = dv || k.dv; plate = plate || (x.fiche.plateforme || '');
      if (k.cad != null) cad += k.cad; else cadOk = false;
      // (2026-12-03) l adresse du produit et ses options voyagent avec la ligne : le robot de panier en a besoin
      var V = x.fiche.variantes || [];
      Object.keys(x.commande || {}).forEach(function(id){
        var v = V.filter(function(y){ return y.id === id; })[0] || {}, vals = [];
        [v.tailleF || v.taille].concat(String(v.couleurF || v.couleur || '').split(' / '), String(v.titre || '').split(' / ')).forEach(function(t){ t = String(t || '').trim(); if (t && vals.indexOf(t) < 0) vals.push(t); });
        lignes.push({ id: id, qte: x.commande[id], url: x.fiche.url || '', valeurs: vals, nom: x.fiche.nom || x.fiche.titre || '' });
      });
    });
    var r = promosDe(f.id), best = null;
    ((r && !r.echec && r.codes) || []).forEach(function(c){
      if (c.minimum && sub < c.minimum) return;
      var e = c.pct ? sub * c.pct / 100 : (c.montant ? Math.min(c.montant, sub) : 0);
      if (e > 0 && (!best || e > best.e)) best = { c: c, e: Math.round(e * 100) / 100 };
    });
    var apres = Math.round((sub - (best ? best.e : 0)) * 100) / 100;
    var liv = (r && !r.echec && r.livraison) ? r.livraison : null;
    return { fiches: l.length, sans: sans, lignes: lignes, q: q, sub: Math.round(sub * 100) / 100, apres: apres, dv: dv || devF(f.id),
      cad: cadOk && q ? cad : null, best: best, liv: liv, manque: liv ? Math.max(0, Math.round((liv.seuil - apres) * 100) / 100) : null, plate: plate };
  }
  /* (2026-12-04, sa capture : « mets plutôt un petit emoji de panier avec le nombre d articles dedans, ce serait moins
     lourd, et place-le ailleurs ») Un 🛒 dans l en-tête, le nombre de pièces en pastille ; un clic ouvre le détail. */
  function vuePanier(f){
    var k = panierDe(f);
    if (!k.fiches) { PAN_OUV = false; return '<span id="panier" hidden></span>'; }
    var resume = (k.fiches === 1 ? '${T("1 fiche · {1} pièces")}' : '${T("{0} fiches · {1} pièces")}').replace('{0}', String(k.fiches)).replace('{1}', String(k.q));
    var lib = '${T("Panier chez {0}")}'.replace('{0}', f.nom) + ' — ' + resume;
    var h = '<span class="pan-w" id="panier"><button type="button" class="pan-b" data-a="panTog" aria-expanded="' + PAN_OUV + '" title="' + esc(lib) + '" aria-label="' + esc(lib) + '">'
      + '<span class="ic" aria-hidden="true">🛒</span><span>' + (k.q === 1 ? '${T("Panier, 1 pièce")}' : '${T("Panier, {0} pièces")}'.replace('{0}', String(k.q))) + '</span></button>';
    if (!PAN_OUV) return h + '</span>';
    h += '<div class="pan-pop" role="dialog" aria-label="' + esc('${T("Panier chez {0}")}'.replace('{0}', f.nom)) + '"><span class="t">' + '${T("Panier chez {0}")}'.replace('{0}', esc(f.nom)) + '</span>'
      + '<span>' + resume + ' · <b>' + esc(montant(k.apres, k.dv)) + '</b>' + (k.cad != null && k.dv !== 'CAD' ? ' (≈ ' + esc(argent(Math.round(k.cad * (k.sub ? k.apres / k.sub : 1) * 100) / 100)) + ')' : '') + '</span>';
    if (k.best) h += '<span class="ok">' + '${T("Code {0} : −{1}")}'.replace('{0}', esc(k.best.c.code)).replace('{1}', esc(montant(k.best.e, k.dv))) + (k.best.c.premiere ? ' ${T("(1re commande)")}' : '') + '</span>';
    if (k.liv && k.liv.seuil > 0) h += '<span class="p-jauge" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(k.apres / k.liv.seuil * 100)) + '%"></i></span>';
    if (k.liv) h += k.manque > 0
      ? '<span class="att">' + '${T("Encore {0} pour la livraison gratuite (dès {1})")}'.replace('{0}', esc(montant(k.manque, k.dv))).replace('{1}', esc(montant(k.liv.seuil, k.liv.devise || k.dv))) + '</span>'
      : '<span class="ok">${T("Livraison gratuite atteinte")}</span>';
    if (k.sans) h += '<span class="att">' + '${T("{0} fiche(s) cochée(s) sans quantité")}'.replace('{0}', String(k.sans)) + '</span>';
    h += '<button type="button" class="prim" data-a="ouvrirPanier"' + (k.lignes.length ? '' : ' disabled') + '>' + '${T("Ouvrir le panier chez {0}")}'.replace('{0}', esc(f.nom)) + '</button>'
      + '<button type="button" data-a="viderPanier" title="${T("Décoche toutes les fiches ; leurs quantités sont gardées.")}">${T("Vider le panier")}</button></div>';
    return h + '</span>';
  }
  /* (2027-01-02, sa demande) VIDER : toutes les fiches de CE fournisseur sont décochées. Les quantités restent dans les fiches : elles
     servent aussi de stock à la création. Recocher une fiche la remet au panier telle quelle. */
  function viderPanier(){
    var f = fournisseur(); if (!f) return;
    FICHES.forEach(function(x){ if (x.fournisseurId === f.id) delete SELC[x.id]; });
    PAN_OUV = false; dessiner();
    dire('${T("Panier vidé. Les quantités restent dans les fiches.")}', 'bon');
  }
  function ouvrirPanier(){
    var f = fournisseur(); if (!f) return;
    var k = panierDe(f); if (!k.lignes.length) return;
    appeler('import:panierFournisseur', [{ site: f.site, nom: f.nom, plateforme: k.plate, lignes: k.lignes, code: k.best ? k.best.c.code : '' }]).then(function(r){
      if (r && r.ok && r.robot) { dire('${T("Remplissage du panier en cours chez {0}. Au besoin, cliquez le bouton d’ajout du site.")}'.replace('{0}', f.nom), 'bon'); return; }
      if (r && r.motif === 'robot_occupe') { dire('${T("Le robot remplit déjà un panier : sa fenêtre est ramenée devant.")}', 'att'); return; }
      if (r && r.ok) { dire('${T("Le panier s’ouvre dans votre navigateur, chez {0} : vérifiez-le, puis passez la commande.")}'.replace('{0}', f.nom), 'bon'); return; }
      if (r && r.motif === 'panier_impossible') {
        // Son site ne se remplit pas par un lien : la liste part dans le presse-papiers, à recopier dans son panier.
        var txt = FICHES.filter(function(x){ return x.fournisseurId === f.id && SELC[x.id] && x.fiche; }).map(function(x){
          var V = x.fiche.variantes || [], c = x.commande || {};
          return x.fiche.nom + ' (' + (x.fiche.url || '') + ')' + String.fromCharCode(10) + V.filter(function(v){ return c[v.id] > 0; })
            .map(function(v){ return '  ' + [v.tailleF || v.taille, v.couleurF || v.couleur].filter(Boolean).join(' / ') + ' × ' + c[v.id]; }).join(String.fromCharCode(10));
        }).join(String.fromCharCode(10) + String.fromCharCode(10));
        try { navigator.clipboard.writeText(txt); } catch (e) {}
        dire('${T("Liste copiée. À reporter dans le panier du fournisseur.")}', 'att');
        return;
      }
      dire(expliquer(r), 'err');
    });
  }
  /* (2026-12-03) Passer d une fiche à l autre sans revenir à la liste (utile surtout en plein écran). */
  function voisines(x){ return fichesDe(x.fournisseurId, ONGLET === 'creees' ? 'creees' : 'attente'); }
  function navFiches(x){
    var l = voisines(x), i = -1;
    l.forEach(function(y, k){ if (y.id === x.id) i = k; });
    if (l.length < 2 || i < 0) return '';
    return '<span class="nav"><button type="button" data-a="prec"' + (i > 0 ? '' : ' disabled') + ' aria-label="${T("Fiche précédente")}">‹</button>'
      + '${T("{0} sur {1}")}'.replace('{0}', String(i + 1)).replace('{1}', String(l.length))
      + '<button type="button" data-a="suiv"' + (i < l.length - 1 ? '' : ' disabled') + ' aria-label="${T("Fiche suivante")}">›</button></span>';
  }
  function allerFiche(d){
    var x = fiche(SEL); if (!x) return;
    var l = voisines(x), i = -1;
    l.forEach(function(y, k){ if (y.id === x.id) i = k; });
    var y = l[i + d]; if (!y) return;
    garderNom(x); SEL = y.id; dessiner();
  }
  /* Un nom retouché puis quitté par ‹ › : il part comme au changement de champ. */
  function garderNom(x){
    var n = document.getElementById('d-nom'); if (!n || !x || !x.fiche) return;
    var v = String(n.value || '').trim(); if (v && v !== x.fiche.nom) modifier({ nom: v });
  }
  /* (2026-12-03, sa demande : « un mode plein écran pour consulter les fiches et les créer ») La colonne des
     fournisseurs et l en-tête s effacent, et la FENÊTRE passe en plein écran si elle ne l est pas déjà — elle en
     ressort au retour, seulement si c est nous qui l y avions mise. */
  function basculerPlein(){
    PLEIN = !PLEIN;
    /* (2026-12-03, « ce n est pas un vrai plein écran, le menu doit disparaître sur le côté ») La coquille met la
       fenêtre en plein écran ET, pour une vue ancrée, la pose par-dessus la barre latérale. Déjà en plein écran
       (fenêtre détachée) : rien ne change, et on ne l en sortira pas en quittant. */
    if (P.pleinEcran) {
      if (PLEIN && !document.documentElement.classList.contains('sz-zoom-fen')) { PLEIN_FEN = true; P.pleinEcran(); }
      // Sortie par Échap côté fenêtre : la classe est déjà partie, ne pas la relancer.
      else if (PLEIN_FEN) { PLEIN_FEN = false; if (document.documentElement.classList.contains('sz-zoom-fen')) P.pleinEcran(); }
    }
    dessiner();
  }
  /* (8.33.2) Le prix du fournisseur dans sa devise, le taux appliqué (et sa date : un coût se vérifie), le coût
     chez nous et le prix proposé, puis les paliers de quantité — le plus bas signalé. Et la traduction. */
  /* (2026-12-03, sa demande : « me permettre de choisir les couleurs que je veux, ou en retirer, avant la création ; même
     chose pour les tailles ») Avec « genre », chaque taille ou couleur est un bouton : un clic la retire (barrée), un
     autre la remet. La fiche produit ne reçoit que celles qui restent. */
  /* ══ COULEURS ET PHOTOS (2026-12-07, sa demande : « Associer + choisir » — le collier Ason, Steel et Gold devenus vert
     et noir, « noir » sans photo) ══ Une ligne par couleur DU FOURNISSEUR : sa photo (proposée d office : celle de sa
     variante chez lui), son nom chez lui, et la NÔTRE dans une liste (ou « Non gardée »). Un clic sur la photo ouvre le
     choix parmi ses photos. La photo suit la couleur jusqu au produit créé (Photo par couleur). */
  var PCF = '';
  function couleursPhotos(x, fi){
    var L = x.lignesCouleurs || [];
    if (!L.length) return '<span class="a-jets">' + jetons(fi.couleurs, fi.couleursInconnues, x.sansCouleurs, 'c') + '</span>';
    var nos = (CTX && CTX.couleurs) || [];
    var h = '<div class="cph">' + L.map(function(l){
      var opts = nos.slice(); if (l.notre && opts.indexOf(l.notre) < 0) opts.unshift(l.notre);
      return '<div class="cph-l' + (l.notre ? '' : ' hors') + '">'
        + '<button type="button" class="cph-ph' + (PCF === l.cle ? ' on' : '') + '" data-pcf="' + esc(l.cle) + '" title="${T("Changer la photo de cette couleur")}" aria-expanded="' + (PCF === l.cle) + '">' + (l.photo ? img(l.photo) : '<span class="cph-vide">?</span>') + '</button>'
        + '<span class="cph-f" title="${T("Couleur chez le fournisseur")}">' + esc(l.cle) + (l.choisie ? ' <small>${T("photo choisie")}</small>' : '') + '</span>'
        + '<select data-assoc="' + esc(l.cle) + '" aria-label="' + esc('${T("Notre couleur pour")} ' + l.cle) + '"><option value=""' + (l.notre ? '' : ' selected') + '>${T("Non gardée")}</option>'
        + opts.map(function(c){ return '<option value="' + esc(c) + '"' + (c === l.notre ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select></div>';
    }).join('') + '</div>';
    var ouv = L.filter(function(l){ return l.cle === PCF; })[0];
    if (ouv) {
      var choix = [];
      (fi.images || []).concat(Object.keys(fi.photosCouleurF || {}).map(function(k){ return fi.photosCouleurF[k]; })).forEach(function(u){ if (u && choix.indexOf(u) < 0) choix.push(u); });
      h += '<div class="cph-choix"><span class="a-s">' + esc('${T("Photo de la couleur")} « ' + ouv.cle + ' »') + '</span><div class="galerie">'
        + choix.slice(0, 16).map(function(u){ return '<button type="button" class="ph' + (u === ouv.photo ? ' on' : '') + '" data-pcfu="' + esc(u) + '" aria-pressed="' + (u === ouv.photo) + '">' + img(u) + '</button>'; }).join('') + '</div>'
        + (ouv.choisie ? '<button type="button" class="lien" data-pcfu="">${T("Revenir à la photo du fournisseur")}</button>' : '') + '</div>';
    }
    return h;
  }
  function associerCouleur(cle, notre){
    var ch = { couleursAssoc: {} }; ch.couleursAssoc[cle] = notre;
    modifier(ch);
  }
  function choisirPhotoCouleur(u){
    if (!PCF) return;
    var ch = { photoCouleur: {} }; ch.photoCouleur[PCF] = u;
    PCF = ''; modifier(ch);
  }
  function jetons(ok, inc, sans, genre){
    var h = (ok || []).map(function(t){
      if (!genre) return '<span class="jet">' + esc(t) + '</span>';
      var off = (sans || []).indexOf(t) >= 0;
      return '<button type="button" class="jet bas' + (off ? ' off' : '') + '" data-bas="' + genre + '" data-v="' + esc(t) + '" aria-pressed="' + !off + '" title="'
        + (off ? '${T("Retirée : cliquez pour la remettre")}' : '${T("Cliquez pour la retirer de la fiche")}') + '">' + esc(t) + '</button>';
    }).join('')
      + (inc || []).map(function(t){ return '<span class="jet inc" title="${T("Absente de votre référentiel")}">' + esc(t) + ' ?</span>'; }).join('');
    return h || '—';
  }

  /* ══ LES CARTES DE RÉSULTAT ET LEURS PRIX (8.33.2) ═════════════════════ */
  /* Un montant dans la devise du fournisseur : « 6,92 USD » ; le nôtre garde son symbole (szArgent). */
  function montant(n, dv){
    if (n == null) return '—';
    return (!dv || dv === 'CAD') ? szArgent(n) : szArgentNombre(n, 2) + ' ' + dv;
  }
  function pct(n){ return String(Math.round(Number(n) || 0)); }
  function imCarte(c){
    var p = Math.round((c.score || 0) * 100);
    return img(c.image) + '<span class="sc' + (p >= 75 ? ' haut' : '') + '">' + p + ' %</span>' + caseMarque(c, c._i);
  }
  /* Le titre traduit (chinois, anglais… → français) ; l original reste lisible au survol et en petit dessous. */
  function tiCarte(c){
    if (c.titreFr) return '<b title="' + esc(c.titre) + '">' + esc(c.titreFr) + '</b>';
    return '<b title="' + esc(c.titre) + '">' + esc(c.titre) + '</b>';
  }
  function alerteTexte(a, dv){
    return '${T("Moins cher en quantité : {0} dès {1} pièces (−{2} %)")}'.replace('{0}', esc(montant(a.prix, dv))).replace('{1}', String(a.min)).replace('{2}', pct(a.economie));
  }
  function pxCarte(c){
    var x = EST[c.url];
    var brut = (c.prix != null) ? '<span class="pf">' + esc(argent(c.prix)) + '</span>' : '';
    if (!x || x.etat === 'lecture') return brut + '<span class="lec">${T("Lecture des prix…")}</span>';
    if (x.etat !== 'ok' || !x.e || x.e.prixFournisseur == null) return brut || '${T("Prix non affiché")}';
    var e = x.e, h = '';
    if (e.prix != null) h += '<div class="pv"><span class="pv-l">${T("Vente proposée")}</span><span class="pv-v">' + esc(argent(e.prix)) + '</span></div>';
    h += '<div class="kv"><span>${T("Fournisseur")}</span><span>' + esc(montant(e.prixFournisseur, e.devise)) + '</span>';
    if (e.devise !== 'CAD') h += '<span>${T("Coût chez nous")}</span><span>' + (e.cout != null ? '≈ ' + esc(argent(e.cout)) : '${T("à saisir")}') + '</span>';
    if (e.qteMin > 1) h += '<span>${T("Minimum")}</span><span>' + '${T("{0} pièces")}'.replace('{0}', String(e.qteMin)) + '</span>';
    h += '</div>';
    if (e.devise !== 'CAD' && e.cout == null) h += '<span class="lec">${T("Taux de change indisponible : coût à saisir")}</span>';
    if (e.alerte) h += '<div class="qte" title="' + esc(alerteTexte(e.alerte, e.devise)) + '">'
      + '${T("−{0} % dès {1} pièces · {2}")}'.replace('{0}', pct(e.alerte.economie)).replace('{1}', String(e.alerte.min)).replace('{2}', esc(montant(e.alerte.prix, e.devise))) + '</div>';
    return h;
  }
  function caseMarque(c, i){
    if (PREP[c.url] || i == null) return '';
    var on = !!MARQ[c.url];
    return '<label class="' + (VUE === 'liste' ? '' : 'mk') + '" title="${T("Marquer pour la préparation")}"><input type="checkbox" data-mq="' + i + '"' + (on ? ' checked' : '') + (PREP_LOT ? ' disabled' : '') + ' aria-label="${T("Marquer pour la préparation")}"></label>';
  }
  function bandeMarques(){
    var n = nMarq(); if (!n && !PREP_LOT) return '';
    var fs = {}; Object.keys(MARQ).forEach(function(u){ fs[MARQ[u].fid] = 1; }); Object.keys(MARQ_F).forEach(function(u){ fs[MARQ_F[u].fid] = 1; });
    var noms = Object.keys(fs).map(function(id){ var f = fournisseur(id); return f ? f.nom : '?'; });
    if (PREP_LOT) {
      return '<div class="marques" role="status"><b>' + '${T("Import : {0} sur {1}")}'.replace('{0}', String(Math.min(PREP_LOT.i, PREP_LOT.n))).replace('{1}', String(PREP_LOT.n)) + '</b>'
        + '<span class="qui" id="mq-avance">' + esc(PREP_LOT.texte || '') + '</span>'
        + '<button type="button" data-a="arreterLot"' + (PREP_LOT.arret ? ' disabled' : '') + '>${T("Arrêter après celui-ci")}</button></div>';
    }
    if (LOT_DEM) {
      var ents = ENTREPOTS || [], qf = qtesFichier(), locD = locDefaut();
      return '<div class="marques lot-dem" role="group" aria-label="${T("Avant l’import")}"><b>' + (n === 1 ? '${T("Importer 1 produit")}' : '${T("Importer {0} produits")}'.replace('{0}', String(n))) + '</b>'
        /* (2026-12-20, « tu as déjà les quantités dans le Excel ») Toutes les quantités viennent du fichier : on ne les
           redemande pas. Une partie seulement : le champ ne vaut que pour les autres, et le dit. */
        + (qf.toutes ? '<span class="ld-ch">${T("Quantités : celles du fichier")}</span>'
          : '<label class="ld-ch">' + (qf.aucune ? '${T("Quantité par variante")}' : '${T("Quantité (produits sans quantité dans le fichier)")}')
            + ' <input type="number" id="lot-q" min="1" max="9999" step="1" inputmode="numeric" value="' + esc(LOT_DEM.q || '') + '" placeholder="0"></label>')
        /* (2026-12-20, « pour l emplacement, mets par défaut la maison ») Choisi d office : celui retenu la dernière fois,
           sinon « Maison », sinon le seul qui existe. On l ajuste ensuite dans les fiches au besoin. */
        + (ents.length ? '<label class="ld-ch">${T("Emplacement")} <select id="lot-loc"><option value="">${T("Choisir…")}</option>'
          + ents.map(function(w){ return '<option value="' + esc(w.id) + '"' + (locD === w.id ? ' selected' : '') + '>' + esc(w.nom) + '</option>'; }).join('') + '</select></label>' : '')
        + '<span id="lot-iso-z">' + vueIso() + '</span>'
        + '<span class="qui">${T("Création automatique, avec résumé.")}'
        + (Object.keys(MARQ).some(function(u){ return MARQ[u].q > 0; }) || Object.keys(MARQ_F).some(function(u){ return MARQ_F[u].q > 0; }) ? ' ${T("Les quantités lues dans le fichier sont gardées pour leurs produits.")}' : '') + '</span>'
        + '<button type="button" data-a="lotAnnuler">${T("Annuler")}</button>'
        + '<button type="button" class="prim" data-a="lotLancer">${T("Lancer l’import")}</button></div>';
    }
    return '<div class="marques"><b>' + (n === 1 ? '${T("1 produit marqué")}' : '${T("{0} produits marqués")}'.replace('{0}', String(n))) + '</b>'
      + '<span class="qui" title="' + esc(noms.join(', ')) + '">' + esc(noms.join(' · ')) + '</span>'
      + '<button type="button" data-a="viderMarques">${T("Tout démarquer")}</button>'
      + '<button type="button" class="prim" data-a="preparerMarques"' + (OCCUPE ? ' disabled' : '') + '>'
      + (n === 1 ? '${T("Importer le produit")}' : '${T("Importer les {0} produits")}'.replace('{0}', String(n))) + '</button></div>';
  }
  function marquer(i, on){
    var f = fournisseur(); var r = RES[f && f.id]; if (!f || !r) return;
    var c = r.candidats[i]; if (!c) return;
    if (!on) { delete MARQ[c.url]; garderMarques(); dessiner(); return; }
    var cat = catChoisie(f); if (!cat) { dessiner(); return; }
    MARQ[c.url] = { fid: f.id, nom: r.nom, cat: cat, c: { url: c.url, titre: c.titre, image: c.image, prix: c.prix, score: c.score } };
    garderMarques(); dessiner();
  }
  function toutMarquer(){
    var f = fournisseur(); var r = RES[f && f.id]; if (!f || !r) return;
    var libres = r.candidats.filter(function(c){ return !PREP[c.url]; });
    if (libres.every(function(c){ return MARQ[c.url]; })) { libres.forEach(function(c){ delete MARQ[c.url]; }); garderMarques(); dessiner(); return; }
    var cat = catChoisie(f); if (!cat) return;
    libres.forEach(function(c){ if (!MARQ[c.url]) MARQ[c.url] = { fid: f.id, nom: r.nom, cat: cat, c: { url: c.url, titre: c.titre, image: c.image, prix: c.prix, score: c.score } }; });
    garderMarques(); dessiner();
  }
  /* Les marqués, un après l autre (le site du fournisseur n est pas pressé) : chacun est lu chez SON fournisseur et
     devient une fiche, dans la catégorie choisie au moment de le marquer.
     (2026-12-07, sa demande) TOUT S ENCHAÎNE : la quantité demandée avant l import est posée sur chaque variante
     disponible, l emplacement aussi ; une fiche complète est CRÉÉE aussitôt (photos, photothèque, produit). Ce qui
     manque à une fiche la laisse « À compléter », et le résumé dit quoi. */
  function demanderLot(){
    if (OCCUPE || PREP_LOT || !nMarq()) return;
    chargerEntrepots();
    var LD = LOT_DEM = { q: lu('sz-import-lot-q', ''), loc: lu('sz-import-lot-loc', ''), iso: true, prix: 0 };
    dessiner();
    // le prix d une photo refaite, annoncé AVANT de lancer ; sans prix, rien de payant ne part
    if (nIso()) appeler('studio:estimer', [{ geste: 'bijou', nb: 1 }]).then(function(r){
      if (LOT_DEM !== LD || !r || !r.ok || r.geste !== 'bijou' || r.depasse || !(r.coutMax > 0)) return;
      LD.prix = r.coutMax; var z = document.getElementById('lot-iso-z'); if (z) z.innerHTML = vueIso();
    });
    var q = document.getElementById('lot-q'); if (q) { q.focus(); q.select(); }
    else { var bl = document.querySelector('[data-a="lotLancer"]'); if (bl) bl.focus(); }
  }
  // les bijoux du fichier qui pourraient avoir besoin de leur photo refaite
  function nIso(){
    return Object.keys(MARQ).filter(function(u){ return REFS[u] && MARQ[u].cat === 'accessoires'; }).length
      + Object.keys(MARQ_F).filter(function(u){ var m = MARQ_F[u]; return m.cat === 'accessoires' && m.x && (m.x.image || m.x.imageUrl); }).length;
  }
  function vueIso(){
    if (!LOT_DEM || !LOT_DEM.prix) return '';
    return '<label class="ld-ch"><input type="checkbox" id="lot-iso"' + (LOT_DEM.iso ? ' checked' : '') + '> '
      + '${T("Sans photo exacte, refaire le bijou de votre photo sur son présentoir ({0} chacune, {1} au plus : {2})")}'.replace('{0}', esc(montant(LOT_DEM.prix, 'USD'))).replace('{1}', String(nIso())).replace('{2}', esc(montant(Math.round(LOT_DEM.prix * nIso() * 100) / 100, 'USD'))) + '</label>'
      + ' <label class="ld-ch">${T("Présentoir")} <select id="lot-fond"' + (LOT_DEM.iso ? '' : ' disabled') + '>' + szFondsBijou(lu('sz-import-fond', 'auto')) + '</select></label>';
  }
  function qtesFichier(){
    var l = Object.keys(MARQ).map(function(u){ return MARQ[u].q; }).concat(Object.keys(MARQ_F).map(function(u){ return MARQ_F[u].q; }));
    var n = l.filter(function(q){ return q > 0; }).length;
    return { toutes: l.length > 0 && n === l.length, aucune: n === 0 };
  }
  function locDefaut(){
    var ents = ENTREPOTS || [];
    var der = (LOT_DEM && LOT_DEM.loc) || lu('sz-import-lot-loc', '');
    if (der && ents.some(function(w){ return w.id === der; })) return der;
    var m = ents.filter(function(w){ return /maison/i.test(String(w.nom || '')); })[0];
    return m ? m.id : (ents.length === 1 ? ents[0].id : '');
  }
  function lancerLot(){
    var qi = document.getElementById('lot-q'), li = document.getElementById('lot-loc');
    var q = Math.min(9999, parseInt(qi && qi.value, 10) || 0), loc = (li && li.value) || '';
    if (!qi && qtesFichier().toutes) q = 1;   // chaque produit garde la quantité de sa ligne (mf.q / m.q)
    if (!(q > 0)) { dire('${T("Indiquez la quantité à commander par variante avant de lancer l’import.")}', 'att'); if (qi) qi.focus(); return; }
    if (li && !loc) { dire('${T("Choisissez l’emplacement des produits avant de lancer l’import.")}', 'att'); li.focus(); return; }
    if (qi) ecrit('sz-import-lot-q', String(q)); if (loc) ecrit('sz-import-lot-loc', loc);
    var iso = !!(LOT_DEM && LOT_DEM.iso && LOT_DEM.prix), prix = iso ? LOT_DEM.prix : 0;
    LOT_DEM = null;
    preparerMarques({ q: q, loc: loc, iso: iso, prix: prix, fond: lu('sz-import-fond', 'auto') });
  }
  function preparerMarques(reg){
    if (OCCUPE || PREP_LOT) return;
    if (!reg) { demanderLot(); return; }
    if (!P.importFournisseur) { dire('${T("Mise à jour de l’application requise.")}', 'err'); return; }
    var l = Object.keys(MARQ).concat(Object.keys(MARQ_F)); if (!l.length) return;
    OCCUPE = true; BILAN = null; PREP_LOT = { i: 0, n: l.length, faits: 0, rates: 0, arret: false, texte: '' }; dessiner();
    var bil = [];
    function fin(){
      var lot = PREP_LOT; OCCUPE = false; PREP_LOT = null; garderMarques();
      var reste = l.length - bil.length;
      if (reste > 0) bil.push({ etat: 'arret', nom: szPl(reste, '${T("{0} produit")}', '${T("{0} produits")}').split('{0}').join(reste), four: '', texte: '${T("Pas importés : l’import a été arrêté. Ils restent marqués.")}' });
      BILAN = bil; BIL_P = 0; dessiner(); charger();
      var nC = bil.filter(function(b){ return b.etat === 'cree'; }).length, nA = bil.filter(function(b){ return b.etat === 'completer'; }).length,
        nE = bil.filter(function(b){ return b.etat === 'echec'; }).length;
      dire('${T("Import terminé : {0} créés, {1} à compléter, {2} non importés.")}'.replace('{0}', String(nC)).replace('{1}', String(nA)).replace('{2}', String(nE)), (nA || nE) ? 'att' : 'bon');
    }
    function echec(m, f, u, texte){ PREP_LOT.rates++; bil.push({ etat: 'echec', nom: (m && m.c && m.c.titre) || u, four: f ? f.nom : '', url: u, texte: texte }); }
    function suivant(){
      if (!PREP_LOT || PREP_LOT.arret || PREP_LOT.i >= l.length) { fin(); return; }
      var u = l[PREP_LOT.i++];
      /* (2026-12-13) une ligne du fichier, introuvable en ligne : la fiche est faite avec le fichier seul */
      if (MARQ_F[u]) {
        var mf = MARQ_F[u], ff = fournisseur(mf.fid), nmf = mf.ligne.nom || mf.ligne.ref || '';
        var etf = function(t){ PREP_LOT.texte = (ff ? ff.nom + ' — ' : '') + nmf + ' · ' + t; var e = document.getElementById('mq-avance'); if (e) e.textContent = PREP_LOT.texte; };
        PREP_LOT.texte = (ff ? ff.nom + ' — ' : '') + nmf; dessiner();
        etf('${T("fiche faite avec le fichier…")}');
        var vu = null, garde0 = mf.cat === 'accessoires' && !!(mf.ligne.image || mf.ligne.imageUrl);
        (garde0 ? (etf('${T("photo de votre fichier regardée…")}'), lireRef(mf.ligne)).then(function(d){
          return d ? appeler('import:trierPhotos', [{ reference: d, photos: [], nom: nmf }]) : null;
        }).then(function(t){ vu = t || { ok: false }; if (vu.ok) mf.ligne = Object.assign({}, mf.ligne, { metal: vu.metal || '', vue: vu.vue || '' }); }, function(){ vu = { ok: false }; }) : Promise.resolve()).then(function(){
        etf('${T("fiche et description rédigées…")}');
        return appeler('import:depuisFichier', [{ fournisseurId: mf.fid, categorie: mf.cat, enLigne: EN_LIGNE, precommande: PRECO, ligne: mf.ligne, fichier: mf.fichier }]); }).then(function(pf){
          if (!pf || !pf.ok) { PREP_LOT.rates++; bil.push({ etat: 'echec', nom: nmf, four: ff ? ff.nom : '', texte: expliquer(pf) }); suivant(); return; }
          remplacer(pf.fiche); delete MARQ_F[u]; if (mf.x) mf.x.prepId = pf.fiche.id; PREP_LOT.faits++;
          return photosJustes(pf.fiche, mf.x, reg, etf, !mf.ligne.image || mf.ligne.image === (mf.x && mf.x.image), vu).then(function(pj){
            var nt = [pj.note, vu && !vu.metal && !mf.ligne.composition ? '${T("Métal à indiquer : la photo n’a pas permis de le voir.")}' : ''].filter(Boolean).join(' ');
            return completerEtCreer(pj.x, (mf.q > 0 ? Object.assign({}, reg, { q: mf.q }) : reg), etf, nt); }).then(function(b){
            b.four = (ff ? ff.nom : '') + ' · ${T("depuis le fichier")}'; bil.push(b); suivant();
          });
        }, function(){ PREP_LOT.rates++; bil.push({ etat: 'echec', nom: nmf, four: ff ? ff.nom : '', texte: '${T("La préparation a échoué.")}' }); suivant(); });
        return;
      }
      var m = MARQ[u], f = m && fournisseur(m.fid);
      PREP_LOT.texte = (f ? f.nom + ' — ' : '') + ((m && m.c && m.c.titre) || '');
      dessiner();
      if (!m || !f || !f.configure) { echec(m, f, u, '${T("Le site du fournisseur n’est pas configuré.")}'); suivant(); return; }
      var r = RES[f.id], cands = (r && r.nom === m.nom) ? liste(r.candidats) : [m.c];
      var etape = function(t){ PREP_LOT.texte = (f.nom + ' — ') + ((m.c && m.c.titre) || '') + ' · ' + t; var e = document.getElementById('mq-avance'); if (e) e.textContent = PREP_LOT.texte; };
      // la ligne du fichier : en mémoire, sinon retrouvée dans la recherche ouverte (même adresse retenue)
      var lx = REFS[u] || (m.fic ? FI.lignes.filter(function(y){ var k = y.choix != null && y.cands[y.choix]; return k && k.url === u; })[0] : null) || null;
      etape('${T("lecture chez le fournisseur…")}');
      lireFiche(f, m.c).then(function(e){
        if (!e || !e.ok) { echec(m, f, u, expliquer(e)); suivant(); return; }
        etape('${T("préparation de la fiche…")}');
        return appeler('import:preparer', [{ fournisseurId: f.id, recherche: m.nom, categorie: m.cat || CAT[f.id] || '', enLigne: EN_LIGNE, precommande: PRECO, brut: e.fiche, candidats: cands, ligne: lx ? { nom: lx.nom || '' } : m.fic ? { nom: m.nom } : null }]).then(function(p){
          if (!p || !p.ok) { echec(m, f, u, expliquer(p)); suivant(); return; }
          remplacer(p.fiche); PREP[u] = p.fiche.id; delete MARQ[u]; PREP_LOT.faits++; garderMarques();
          delete REFS[u]; if (!lx && m.fic) lx = 'perdue';
          var rg = m.q > 0 ? Object.assign({}, reg, { q: m.q, fic: !!m.fic }) : reg, cf = ((p.fiche.fiche || {}).couleurs || [])[0];
          if (cf && !((e.fiche || {}).couleurs || []).length) rg = Object.assign({}, rg, { info: '${T("Couleur déduite : {0}.")}'.replace('{0}', cf) });
          return photosJustes(p.fiche, lx, reg, etape, false).then(function(pj){ return completerEtCreer(pj.x, rg, etape, pj.note); }).then(function(b){ b.four = f.nom; b.url = u; bil.push(b); suivant(); });
        });
      }, function(){ echec(m, f, u, '${T("La lecture a échoué.")}'); suivant(); });
    }
    suivant();
  }
  /* ══ LA PHOTO DE NOTRE PIÈCE, ET ELLE SEULE (2027-01-02, sa demande) ══ La page d un fournisseur regroupe souvent plusieurs modèles :
     chaque photo est comparée à celle de la LIGNE du fichier, et seules restent celles où la pièce est seule. Aucune ? La photo du
     fichier, refaite sans son numéro. Une photo refaite, ou une comparaison impossible, laisse la fiche « À compléter » : on regarde
     avant de vendre. REFS : adresse → la ligne du fichier (en mémoire seulement : ses photos ne vont jamais dans localStorage). */
  ${JS_FONDS_BIJOU()}
  var REFS = {}, METAL_VU = {};   // METAL_VU : id de la fiche → la ligne « Métal », rédigée par le moteur (contenu de boutique, toujours en français)
  function lireRef(l){
    if (/^data:/.test(l.image || '')) return Promise.resolve(l.image);
    if (!(l.image || l.imageUrl)) return Promise.resolve('');
    return P.importFournisseur.images([l.image || l.imageUrl]).then(function(r){ var y = r && r.ok && (r.images || [])[0]; return (y && y.ok && y.data) || ''; });
  }
  function photosJustes(x0, ligne, reg, etape, duFichier, vu){
    var rien = { x: x0, note: '' }, fi = x0.fiche || {}, urls = duFichier ? [] : (fi.images || []).slice(0, 12), ref = '';
    var rate = { x: x0, note: '${T("Photos à vérifier : la comparaison avec votre fichier n’a pas pu se faire.")}' };
    // marqué depuis un fichier, mais la fenêtre a été rouverte depuis : sa photo n est plus en mémoire
    if (ligne === 'perdue') return Promise.resolve(rate);
    if (!ligne || !(ligne.image || ligne.imageUrl)) return Promise.resolve(rien);
    etape('${T("photos comparées à celle de votre fichier…")}');
    return lireRef(ligne).then(function(d){
      ref = d; if (!ref) return rate;
      return (urls.length ? P.importFournisseur.images(urls) : Promise.resolve({ ok: true, images: [] })).then(function(r){
        var l = []; ((r && r.ok && r.images) || []).forEach(function(y, i){ if (y && y.ok && y.data) l.push({ u: urls[i], d: y.data }); });
        return (duFichier && vu ? Promise.resolve(vu) : appeler('import:trierPhotos', [{ reference: ref, photos: l.map(function(y){ return y.d; }), nom: ligne.nom || fi.nom || '' }])).then(function(t){
          if (duFichier && (!t || !t.ok)) t = { ok: true, gardees: [], propre: false };   // rien à comparer : sa photo est la bonne de toute façon
          if (!t || !t.ok) return { x: x0, note: rate.note + (t && t.motif ? ' ' + expliquer(t) : '') };
          if (!duFichier && t.metal) METAL_VU[x0.id] = t.metalLigne || '';
          var g = (t.gardees || []).map(function(i){ return l[i] && l[i].u; }).filter(Boolean).slice(0, 6);
          if (g.length) return poser(x0.id, { photos: g, photosSeules: true }).then(function(m){ if (!m || !m.ok) return rate; remplacer(m.fiche); return { x: m.fiche, note: '' }; });
          if (duFichier && t.propre && !reg.iso) return rien;
          etape(!reg.iso ? '${T("photo de votre fichier reprise…")}' : '${T("bijou refait sur son présentoir…")}');
          return appeler('import:photoFichier', [x0.id, { image: ref, propre: !!t.propre, isoler: !!reg.iso, prixAnnonce: reg.prix || 0, fond: reg.fond || 'auto', collier: !!t.collier, bracelet: !!t.bracelet }]).then(function(p){
            if (!p || !p.ok) return { x: x0, note: '${T("Aucune photo du fournisseur ne montre ce produit seul, et celle du fichier n’a pas pu être reprise.")} ' + expliquer(p) };
            remplacer(p.fiche);
            return { x: p.fiche, note: !p.refaite && p.propre && !(p.iso && ['non_demande', 'pas_un_bijou'].indexOf(p.iso) < 0) ? '' : p.iso === 'fond_non_pose' ? '${T("Bijou refait, mais resté sur fond blanc : choisissez son fond dans le Studio.")}' : p.refaite ? '${T("Photo de votre fichier refaite, numéro retiré : comparez-la avant la mise en vente.")}' : '${T("Photo de votre fichier reprise telle quelle : numéro à retirer avant la mise en vente.")}' + (p.iso && ['non_demande', 'pas_un_bijou'].indexOf(p.iso) < 0 ? ' ' + expliquer({ motif: p.iso }) : '') };
          });
        });
      });
    }).then(null, function(){ return rate; });
  }
  /* Une fiche préparée : quantités et emplacement posés, puis créée si rien ne manque. Rend la ligne du résumé. */
  /* (2027-01-02) un réglage refusé par une panne passagère (base ou délai) : l emplacement ET les quantités se perdaient. Trois essais. */
  function poser(id, ch, k){
    return appeler('import:modifier', [id, ch]).then(function(r){
      if ((r && r.ok) || (k || 0) >= 2 || ['nuage', 'delai', 'echec', 'pont', 'pont_indisponible'].indexOf(r && r.motif) < 0) return r;
      return new Promise(function(ok){ setTimeout(ok, 1500); }).then(function(){ return poser(id, ch, (k || 0) + 1); });
    });
  }
  function completerEtCreer(x0, reg, etape, note){
    var V = ((x0.fiche || {}).variantes) || [], c = {};
    V.forEach(function(v){ if (v.dispo) c[v.id] = reg.q; });   // comme « Partout (disponibles) »
    // une seule variante, dite épuisée chez lui : la quantité du fichier est celle qu on a commandée
    if (reg.fic && V.length === 1) c[V[0].id] = reg.q;
    /* (2027-01-02) Une photo à comparer ne retient plus le produit hors de l inventaire : il est créé, mais PAS en vente. */
    var ch = { commande: c }; if (note) ch.enLigne = false;
    // le métal vu sur la photo du fichier, quand la fiche du fournisseur n en dit rien
    var desc = String((x0.fiche || {}).description || ''), met = METAL_VU[x0.id];
    if (met && x0.categorie === 'accessoires' && !/m[ée]tal|acier|argent|laiton|alliage|composition/i.test(desc)) ch.description = (desc + String.fromCharCode(10) + met).trim();
    return Promise.resolve(reg.loc || chargerEntrepots()).then(function(){
      var loc = reg.loc || x0.emplacement || locDefaut(); if (loc) ch.emplacement = loc;
      return poser(x0.id, ch);
    }).then(function(rr){
      // un réglage refusé se dit ; et sans lui, rien ne se crée (le produit pourrait partir en vente)
      if (!rr || !rr.ok) return { etat: 'completer', nom: (x0.fiche && x0.fiche.nom) || '', id: x0.id, texte: [note || '', expliquer(rr)].filter(Boolean).join(' ') };
      remplacer(rr.fiche);
      var x = fiche(x0.id) || x0, k = calculQte(x), nom = (x.fiche && x.fiche.nom) || '';
      var manque = aRegler(x, k);
      if (!V.length) manque = manque.filter(function(t){ return t !== '${T("les quantités (le stock)")}'; }).concat(['${T("les quantités (ce fournisseur ne publie pas ses variantes)")}']);
      if (manque.length) return { etat: 'completer', nom: nom, id: x.id, texte: [note || '', manque.length ? '${T("Il manque :")} ' + manque.join(', ') + '.' : ''].filter(Boolean).join(' ') };
      if (!CTX.peutCreer) return { etat: 'completer', nom: nom, id: x.id, texte: '${T("Fiche prête. Droit de création requis.")}' };
      etape('${T("création du produit…")}');
      return creerProduit(x, etape).then(function(o){
        if (!o.ok) return { etat: o.complete ? 'completer' : 'echec', nom: nom, id: x.id, texte: o.m };
        delete SELC[x.id];
        return { etat: 'cree', nom: nom, id: x.id, pid: o.pid, texte: [note ? '${T("Hors ligne.")} ' + note : '', reg.info || '', o.d ? detailCree(o.d, k) : o.m].filter(Boolean).join(' '), att: o.ton === 'att' || !!note };
      });
    }).then(null, function(){ return { etat: 'echec', nom: (x0.fiche && x0.fiche.nom) || '', id: x0.id, texte: '${T("La création a échoué.")}' }; });
  }
  function detailCree(d, k){
    var t = [argent(d.prix)];
    if (d.couleurs) t.push(szPl(d.couleurs, '${T("{0} couleur")}', '${T("{0} couleurs")}').split('{0}').join(d.couleurs));
    if (d.tailles) t.push(szPl(d.tailles, '${T("{0} taille")}', '${T("{0} tailles")}').split('{0}').join(d.tailles));
    t.push('${T("{0} en stock")}'.replace('{0}', String(k.q)));
    if (d.voulues) t.push('${T("photothèque {0}/{1}")}'.replace('{0}', String(d.copiees || 0)).replace('{1}', String(d.voulues)));
    if (k.q < k.qteMin) t.push('${T("sous le minimum du fournisseur ({0})")}'.replace('{0}', String(k.qteMin)));
    return t.join(' · ');
  }
  /* LE RÉSUMÉ, une ligne par produit : créé (et ce qui a été posé), à compléter (et ce qui manque), non importé
     (et pourquoi). Il reste affiché jusqu à « Fermer ». */
  function vueBilan(){
    if (!BILAN || !BILAN.length) return '';
    var n = function(e){ return BILAN.filter(function(b){ return b.etat === e; }).length; };
    var mot = function(k, un, pl){ return (k < 2 ? un : pl).replace('{0}', String(k)); };
    // cinq par page : la liste du dessous garde sa place, et rien ne défile
    var PAR = 5, np = Math.ceil(BILAN.length / PAR); BIL_P = Math.max(0, Math.min(BIL_P, np - 1));
    var LIB = { cree: '${T("Créé")}', completer: '${T("À compléter")}', echec: '${T("Non importé")}', arret: '${T("Arrêté")}' };
    var TON = { cree: 'bon', completer: 'att', echec: 'err', arret: 'att' };
    return '<div class="bilan" role="region" aria-label="${T("Résumé de l’import")}"><div class="bl-t"><b>${T("Résumé de l’import")}</b>'
      + '<span>' + [mot(n('cree'), '${T("{0} créé")}', '${T("{0} créés")}'), mot(n('completer'), '${T("{0} à compléter")}', '${T("{0} à compléter")}'), mot(n('echec'), '${T("{0} non importé")}', '${T("{0} non importés")}')].join(' · ') + '</span>'
      + (n('completer') ? '<span>${T("Une fiche à compléter n’est pas encore dans l’inventaire.")}</span>' : '') + '<span class="esp"></span>'
      + (np > 1 ? '<button type="button" data-a="bilPrec"' + (BIL_P ? '' : ' disabled') + ' aria-label="${T("Page précédente")}">‹</button><span>' + (BIL_P + 1) + ' / ' + np + '</span><button type="button" data-a="bilSuiv"' + (BIL_P < np - 1 ? '' : ' disabled') + ' aria-label="${T("Page suivante")}">›</button>' : '')
      + '<button type="button" data-a="bilanFermer">${T("Fermer")}</button></div>'
      + '<div class="bl-c"><table class="bl"><thead><tr><th>${T("Produit")}</th><th>${T("Fournisseur")}</th><th>${T("Résultat")}</th><th>${T("Détail")}</th></tr></thead><tbody>'
      + BILAN.slice(BIL_P * PAR, (BIL_P + 1) * PAR).map(function(b){
          var x = b.id ? fiche(b.id) : null;
          var lien = (b.etat === 'completer' && x) ? '<button type="button" class="lien" data-bl="' + esc(b.id) + '">' + esc(b.nom || '—') + '</button>'
            : (b.etat === 'cree' && b.pid) ? '<button type="button" class="lien" data-blp="' + esc(b.pid) + '">' + esc(b.nom || '—') + '</button>' : esc(b.nom || '—');
          return '<tr><td class="bl-n" title="' + esc(b.nom || '') + '">' + lien + '</td><td>' + esc(b.four || '') + '</td><td><span class="bl-e ' + TON[b.etat] + (b.att ? ' att' : '') + '">' + LIB[b.etat] + '</span></td><td class="bl-d">' + esc(b.texte || '') + '</td></tr>';
        }).join('') + '</tbody></table></div></div>';
  }
  /* (2026-12-03) La même carte, en RANGÉE : photo, titre, ressemblance (et l alerte de quantité), puis les trois
     chiffres en colonnes et le geste. */
  function ligneRes(c, i){
    var x = EST[c.url];
    var e = (x && x.etat === 'ok' && x.e && x.e.prixFournisseur != null) ? x.e : null;
    var vide = (!x || x.etat === 'lecture') ? '<span class="lec">…</span>' : '—';
    var p = Math.round((c.score || 0) * 100), fid = PREP[c.url];
    var cout = vide;
    if (e) cout = e.cout != null ? (e.devise !== 'CAD' ? '≈ ' : '') + esc(argent(e.cout)) : '${T("à saisir")}';
    return '<span class="rl-c">' + caseMarque(c, i) + '</span><span class="rl-im">' + img(c.image) + '</span>'
      + '<span class="rl-t" data-ti="' + i + '">' + tiCarte(c) + '<small><span class="sc">' + p + ' %</span>'
      + (e && e.alerte ? '<span class="alerte-q" title="' + esc(alerteTexte(e.alerte, e.devise)) + '">'
          + '${T("−{0} % dès {1} pièces · {2}")}'.replace('{0}', pct(e.alerte.economie)).replace('{1}', String(e.alerte.min)).replace('{2}', esc(montant(e.alerte.prix, e.devise))) + '</span>' : '')
      + (e && e.qteMin > 1 ? '<span>' + '${T("Minimum")} ' + '${T("{0} pièces")}'.replace('{0}', String(e.qteMin)) + '</span>' : '')
      + '</small></span>'
      + '<span class="rl-n">' + (e ? esc(montant(e.prixFournisseur, e.devise)) : (c.prix != null ? esc(argent(c.prix)) : vide)) + '</span>'
      + '<span class="rl-n">' + cout + '</span>'
      + '<span class="rl-n rl-pv">' + (e && e.prix != null ? esc(argent(e.prix)) : vide) + '</span>'
      + '<span class="rl-b">' + (fid ? '<button type="button" data-voir="' + esc(fid) + '">${T("✓ Fiche prête — compléter")}</button>'
          : '<button type="button" data-prep="' + i + '"' + (OCCUPE ? ' disabled' : '') + '>${T("Préparer la fiche")}</button>') + '</span>';
  }
  /* Une carte se complète SANS redessiner la fenêtre (la saisie en cours et la page affichée ne bougent pas). */
  function majCarte(r, i){
    var c = r.candidats[i]; if (!c) return;
    var rl = corps.querySelector('[data-rl="' + i + '"]'); if (rl) { rl.innerHTML = ligneRes(c, i); return; }
    var a = corps.querySelector('[data-px="' + i + '"]'); if (a) a.innerHTML = pxCarte(c);
    var b = corps.querySelector('[data-ti="' + i + '"]'); if (b) b.innerHTML = tiCarte(c);
    var m = corps.querySelector('[data-im="' + i + '"]'); if (m && c.image && !m.querySelector('img')) m.innerHTML = imCarte(c);
  }
  function enrichir(f, r){
    var gen = ++GEN;
    var l = r.candidats.slice(0, 8);
    if (!l.length) return;
    // Les titres qui ne sont pas en français : traduits en un seul appel (le site ne traduit que ceux-là).
    appeler('import:traduire', [{ textes: l.map(function(c){ return c.titre; }), vers: 'fr', siEtranger: true }]).then(function(t){
      if (gen !== GEN || !t || !t.ok) return;
      (t.traductions || []).forEach(function(tr, i){ if (tr && l[i]) { l[i].titreFr = tr; majCarte(r, i); } });
    });
    var i = 0;
    function suivant(){
      if (gen !== GEN || i >= l.length) return;
      var k = i++, c = l[k];
      if (EST[c.url] && EST[c.url].etat === 'ok') { majCarte(r, k); suivant(); return; }
      EST[c.url] = { etat: 'lecture' };
      lireFiche(f, c).then(function(e){
        if (gen !== GEN) return;
        if (!e || !e.ok || !e.fiche) { EST[c.url] = { etat: 'echec' }; majCarte(r, k); suivant(); return; }
        var b = e.fiche;
        if (!c.image && b.images && b.images[0]) c.image = b.images[0];
        noterReleve(f.id, c.url, { titre: b.titre, image: c.image, prix: b.prix, devise: b.devise, dispo: dispoDe(b) }); garderHist();
        return appeler('import:estimer', [{ fournisseurId: f.id, items: [{ prix: b.prix, devise: b.devise || 'CAD', paliers: b.paliers || [] }] }]).then(function(s){
          EST[c.url] = (s && s.ok && s.estimations && s.estimations[0]) ? { etat: 'ok', e: s.estimations[0] } : { etat: 'echec' };
          if (gen === GEN) { majCarte(r, k); suivant(); }
        });
      }, function(){ EST[c.url] = { etat: 'echec' }; majCarte(r, k); suivant(); });
    }
    suivant();
  }
  /* Chercher sur le site ; RIEN trouvé avec le nom tapé (souvent en français, sur un site anglais) : le nom est
     traduit en anglais et cherché une seconde fois. Rend { r, en } — en : le nom anglais, s il a servi. */
  function chercherSite(f, nom){
    return P.importFournisseur.chercher({ site: f.site, recherche: f.recherche, nom: nom }).then(function(r){
      if (!r || !r.ok || (r.candidats || []).length) return { r: r, en: '' };
      return appeler('import:traduire', [{ textes: [nom], vers: 'en' }]).then(function(t){
        var en = (t && t.ok && t.traductions && t.traductions[0]) ? String(t.traductions[0]).trim() : '';
        if (!en || en.length < 2 || en.toLowerCase() === nom.toLowerCase()) return { r: r, en: '' };
        return P.importFournisseur.chercher({ site: f.site, recherche: f.recherche, nom: en.slice(0, 120) }).then(function(r2){
          return (r2 && r2.ok && (r2.candidats || []).length) ? { r: r2, en: en } : { r: r, en: '' };
        });
      });
    });
  }

  /* ══ PAR PHOTO ET DEPUIS UN FICHIER (2026-12-13, sa demande : « une fonction qui rechercherait par photo à travers
     tous les fournisseurs enregistrés dans l importateur, et une fonction pour lire les informations photo et nom de
     produit à partir d un fichier Excel ou PDF, qui ferait un résumé des fiches à créer et les générerait automatiquement »)
     PH : la photo est décrite par l IA de vision du site (import:decrirePhoto → des mots), cherchée chez CHAQUE fournisseur
     coché, puis chaque résultat est comparé à la photo par la coquille (import:comparerPhotos : couleurs et forme — une
     page ne lit pas les pixels d une image d un autre site). Le classement mêle la photo (65 %) et le nom (35 %).
     FI : le fichier du fournisseur lu en LIGNES par la coquille (import:lireFichier ; un PDF est d abord lu ici par
     pdf.js : textes, positions, photos découpées). C est le RÉSUMÉ des fiches à créer : chaque ligne est cherchée chez
     les fournisseurs (référence, puis nom, puis photo) ; « Générer les fiches » passe les lignes trouvées à l import
     automatique (MARQ → quantités demandées avant → créées → résumé). Une quantité lue dans le fichier est gardée. */
  var PH = { image: '', desc: null, mots: '', cat: '', fids: null, res: [], etat: '', enCours: false, fait: false, gen: 0 };
  var FI = { nom: '', lignes: [], fid: '', cat: '', etat: '', enCours: false, arret: false, lecture: false, gen: 0, src: '', seul: true };
  /* Une ligne sans produit trouvé en ligne, qui sera faite avec le fichier seul (si on l a demandé). */
  function parFichier(x){ return FI.seul && !!FI.src && x.sel && !x.prepId && x.choix == null && ['', 'introuvable', 'erreur'].indexOf(x.etat) >= 0 && (x.nom || x.ref); }
  function catFichier(f, cat){ return (f && f.configure) ? catPour(f, cat) : String(cat || ''); }
  function configures(){ return ((CTX && CTX.fournisseurs) || []).filter(function(f){ return f.configure; }); }
  /* La catégorie, si elle va avec ce que vend ce fournisseur (sinon la seule qu il ait, sinon rien). */
  function catPour(f, cat){
    var l = categoriesDe(f);
    if (cat && l.some(function(c){ return c.cle === cat; })) return cat;
    return l.length === 1 ? l[0].cle : '';
  }
  var MOTS_CAT = [
    ['robes', ['robe', 'dress', 'gown']],
    ['jupes', ['jupe', 'skirt']],
    ['pantalons', ['pantalon', 'pants', 'trouser', 'jean', 'legging', 'short']],
    ['manteaux', ['manteau', 'coat', 'jacket', 'veste', 'blazer', 'parka', 'trench']],
    ['chaussures', ['chaussure', 'shoe', 'boot', 'botte', 'sandal', 'heel', 'sneaker', 'escarpin', 'mocassin', 'loafer']],
    ['accessoires', ['collier', 'necklace', 'pendant', 'pendentif', 'bracelet', 'earring', 'boucle', 'bague', 'ring', 'chaine', 'chain', 'parure', 'jonc', 'anneau', 'broche', 'pince', 'barrette', 'sac', 'bag', 'purse', 'handbag', 'ceinture', 'belt', 'chapeau', 'hat', 'beanie', 'tuque', 'foulard', 'scarf', 'echarpe', 'bijou', 'jewel', 'gant', 'glove', 'lunette', 'sunglass']],
    ['hauts', ['haut', 'top', 'shirt', 't-shirt', 'blouse', 'chemis', 'tee', 'sweater', 'chandail', 'cardigan', 'pull', 'camisole', 'tank', 'hoodie', 'tunique', 'tunic', 'bodysuit', 'cami']]
  ];
  /* Une catégorie devinée par un mot du nom (au début d un mot) ; seulement parmi celles de la boutique. */
  function devinerCat(nom){
    /* sans accents (« écharpe » → « echarpe ») : les caractères combinants 768–879 sont retirés après NFD */
    var n = ' ' + String(nom || '').toLowerCase().normalize('NFD').split('').filter(function(ch){ var c = ch.charCodeAt(0); return c < 768 || c > 879; }).join('').replace(/[^a-z0-9-]+/g, ' ') + ' ';
    var cles = ((CTX && CTX.categories) || []).map(function(c){ return c.cle; });
    for (var i = 0; i < MOTS_CAT.length; i++) {
      if (cles.indexOf(MOTS_CAT[i][0]) < 0) continue;
      if (MOTS_CAT[i][1].some(function(m){ return n.indexOf(' ' + m) >= 0; })) return MOTS_CAT[i][0];
    }
    return '';
  }
  function fournisseurDeUrl(u){
    var d = domaine(u); if (!d) return null;
    return configures().filter(function(f){ return domaine(f.site) === d; })[0] || null;
  }
  function lireDataUrl(fichier){
    return new Promise(function(ok, non){
      var r = new FileReader();
      r.onload = function(){ ok(String(r.result || '')); };
      r.onerror = function(){ non({ motif: 'fichier_illisible' }); };
      r.readAsDataURL(fichier);
    });
  }
  /* Une photo réduite (côté ≤ 640 px, JPEG, fond blanc sous la transparence) : assez pour l analyse et la comparaison. */
  function reduireImage(fichier, cote){
    return lireDataUrl(fichier).then(function(src){
      return new Promise(function(ok){
        var im = new Image();
        im.onload = function(){
          var k = Math.min(1, (cote || 640) / Math.max(im.naturalWidth || 1, im.naturalHeight || 1));
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          try { ok(c.toDataURL('image/jpeg', 0.88)); } catch (e) { ok(''); }
        };
        im.onerror = function(){ ok(''); };
        im.src = src;
      });
    }, function(){ return ''; });
  }
  function scoreTitre(x){
    return (x.vis != null ? '${T("photo {0} %")}'.replace('{0}', String(Math.round(x.vis * 100))) + ' · ' : '')
      + '${T("nom {0} %")}'.replace('{0}', String(Math.round((x.txt || 0) * 100)));
  }
  /* Chercher des mots sur un site : les premiers, puis les suivants s ils ne donnent rien (anglais, puis français). */
  function chercherMots(f, essais){
    var l = (essais || []).map(function(s){ return String(s || '').trim(); }).filter(function(s, i, a){ return s.length >= 2 && a.indexOf(s) === i; });
    var i = 0;
    function un(){
      if (i >= l.length) return Promise.resolve([]);
      var q = l[i++];
      return P.importFournisseur.chercher({ site: f.site, recherche: f.recherche, nom: q.slice(0, 120) }).then(function(r){
        var c = (r && r.ok) ? (r.candidats || []) : [];
        return c.length ? c : un();
      }, function(){ return un(); });
    }
    return un();
  }
  /* La ressemblance des photos, mesurée par la coquille ; posée sur chaque résultat (c.vis, 0 à 1). */
  function comparer(photo, cands){
    var urls = (cands || []).filter(function(c){ return c.image; }).map(function(c){ return c.image; });
    if (!photo || !urls.length) return Promise.resolve();
    return appeler('import:comparerPhotos', [{ photo: photo, urls: urls }]).then(function(r){
      if (!r || !r.ok) return;
      var m = {}; (r.scores || []).forEach(function(s){ m[s.url] = s.score; });
      cands.forEach(function(c){ if (c.image && m[c.image] != null) c.vis = m[c.image]; });
    });
  }

  /* ── PAR PHOTO ── */
  function vuePhoto(){
    var fs = configures();
    if (!PH.fids) { PH.fids = {}; fs.forEach(function(f){ PH.fids[f.id] = 1; }); }
    var nF = fs.filter(function(f){ return PH.fids[f.id]; }).length;
    var h = '<div class="ph-haut"><label class="ph-zone' + (PH.image ? ' plein' : '') + '" id="ph-zone" title="${T("Choisir une photo")}">'
      + (PH.image ? '<img src="' + esc(PH.image) + '" alt="${T("La photo cherchée")}">'
        : '<span class="ph-ic" aria-hidden="true"><span class="ic">📷</span></span><b>${T("Glissez une photo ici")}</b><small>${T("ou collez-la (Ctrl+V), ou cliquez pour la choisir")}</small>')
      + '<input type="file" id="ph-fic" accept="image/*" hidden' + (PH.enCours ? ' disabled' : '') + '></label><div class="ph-reg">'
      + (PH.desc && PH.desc.produit ? '<div class="ph-desc">${T("Vu sur la photo :")} <b>' + esc(PH.desc.produit) + '</b>'
          + (PH.desc.couleurs && PH.desc.couleurs.length ? ' · ' + esc(PH.desc.couleurs.join(', ')) : '') + '</div>' : '')
      + '<label class="ph-ch">${T("Mots cherchés")}<input id="ph-mots" value="' + esc(PH.mots) + '" placeholder="${T("Remplis par l’analyse de la photo — vous pouvez les changer")}" autocomplete="off"' + (PH.enCours ? ' disabled' : '') + '></label>'
      + '<label class="ph-ch">${T("Catégorie des fiches")}<select id="ph-cat"' + (PH.enCours ? ' disabled' : '') + '><option value="">${T("Catégorie…")}</option>'
      + ((CTX && CTX.categories) || []).map(function(c){ return '<option value="' + esc(c.cle) + '"' + (c.cle === PH.cat ? ' selected' : '') + '>' + esc(c.libelle) + '</option>'; }).join('') + '</select></label>'
      + '<div class="ph-fos" role="group" aria-label="${T("Fournisseurs où chercher")}">' + fs.map(function(f){
          return '<label class="ph-fo"><input type="checkbox" data-phf="' + esc(f.id) + '"' + (PH.fids[f.id] ? ' checked' : '') + (PH.enCours ? ' disabled' : '') + '> ' + esc(f.nom) + '</label>';
        }).join('') + '</div>'
      + '<div class="ph-act">' + (PH.enCours ? '<button type="button" data-a="phArret">${T("Arrêter")}</button>'
          : '<button type="button" class="prim" data-a="phChercher"' + (PH.image && nF ? '' : ' disabled') + '>'
            + (nF === 1 ? '${T("Chercher chez 1 fournisseur")}' : '${T("Chercher chez {0} fournisseurs")}'.replace('{0}', String(nF))) + '</button>'
            + (PH.image ? '<button type="button" data-a="phVider">${T("Autre photo")}</button>' : ''))
      + '<span class="avance" id="ph-avance">' + esc(PH.etat) + '</span></div></div></div>';
    if (!fs.length) return h + '<div class="vide">${T("Aucun fournisseur avec site configuré.")}</div>';
    if (!PH.res.length) return h + (PH.fait ? '<div class="vide">${T("Aucun produit trouvé. Changez les mots cherchés ou la catégorie, puis relancez.")}</div>' : '');
    h += '<div class="res-t">' + '${T("{0} produits trouvés")}'.replace('{0}', '<b>' + PH.res.length + '</b>') + '<span>${T("— le plus ressemblant d’abord ; cochez ceux à importer")}</span></div>';
    return h + '<div class="res" data-pages="import-photo">' + PH.res.map(function(x, i){
      var c = x.c, f = fournisseur(x.fid), fid = PREP[c.url], p = Math.round((x.score || 0) * 100);
      return '<div class="rc' + (fid ? ' fait' : '') + (MARQ[c.url] ? ' marque' : '') + '"><div class="im">' + img(c.image)
        + '<span class="sc' + (p >= 70 ? ' haut' : '') + '" title="' + esc(scoreTitre(x)) + '">' + p + ' %</span>'
        + (fid ? '' : '<label class="mk" title="${T("Marquer pour l’import")}"><input type="checkbox" data-pmq="' + i + '"' + (MARQ[c.url] ? ' checked' : '') + (PREP_LOT ? ' disabled' : '') + ' aria-label="${T("Marquer pour l’import")}"></label>')
        + '</div><div class="bd"><span class="ph-four">' + esc(f ? f.nom : '') + '</span><span data-ti><b title="' + esc(c.titre) + '">' + esc(c.titre) + '</b></span>'
        + '<div class="px">' + (c.prix != null ? '<span class="pf">' + esc(argent(c.prix)) + '</span>' : '') + '<span class="lec">' + esc(scoreTitre(x)) + '</span></div>'
        + (fid ? '<button type="button" data-bl="' + esc(fid) + '">${T("✓ Fiche prête — compléter")}</button>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  function phEtat(t){ PH.etat = t || ''; var a = document.getElementById('ph-avance'); if (a) a.textContent = PH.etat; }
  function phPoser(fichier){
    if (PH.enCours) return;
    if (!fichier || !/^image[/]/.test(fichier.type || '')) { dire('${T("Ce fichier n’est pas une image.")}', 'att'); return; }
    reduireImage(fichier, 640).then(function(d){
      if (!d) { dire(MOTIFS.photo_invalide, 'err'); return; }
      PH.gen++; PH.image = d; PH.desc = null; PH.mots = ''; PH.res = []; PH.etat = ''; PH.fait = false; PH.enCours = false;
      ONGLET = 'photo'; dessiner();
      phChercher();
    });
  }
  function phChercher(){
    if (PH.enCours || !PH.image) return;
    if (!P.importFournisseur) { dire('${T("Mise à jour de l’application requise.")}', 'err'); return; }
    var fs = configures().filter(function(f){ return PH.fids && PH.fids[f.id]; });
    if (!fs.length) { dire('${T("Cochez au moins un fournisseur.")}', 'att'); return; }
    var gen = ++PH.gen;
    PH.enCours = true; PH.res = []; PH.fait = false; PH.etat = PH.mots ? '' : '${T("Analyse de la photo…")}'; dessiner();
    var d0 = PH.mots ? Promise.resolve(null) : appeler('import:decrirePhoto', [{ image: PH.image }]);
    d0.then(function(d){
      if (gen !== PH.gen) return;
      if (d) {
        if (!d.ok) {
          PH.enCours = false; PH.etat = ''; dessiner();
          dire(expliquer(d) + ' ${T("Précisez la recherche par quelques mots.")}', 'att');
          var m = document.getElementById('ph-mots'); if (m) m.focus();
          return;
        }
        PH.desc = d; PH.mots = d.motsEn || d.motsFr || ''; if (!PH.cat && d.categorie) PH.cat = d.categorie;
        dessiner();
      }
      var k = 0;
      function suivant(){
        if (gen !== PH.gen) return;
        if (k >= fs.length) {
          PH.enCours = false; PH.fait = true; PH.etat = ''; dessiner();
          dire(PH.res.length ? '${T("Recherche par photo terminée : {0} produits, le plus ressemblant d’abord.")}'.replace('{0}', String(PH.res.length))
            : '${T("Aucun produit trouvé chez vos fournisseurs.")}', PH.res.length ? 'bon' : 'att');
          return;
        }
        var f = fs[k++];
        phEtat('${T("Recherche chez {0} ({1} sur {2})…")}'.replace('{0}', f.nom).replace('{1}', String(k)).replace('{2}', String(fs.length)));
        chercherMots(f, [PH.mots, PH.desc && PH.desc.motsFr, PH.desc && PH.desc.motsEn]).then(function(cands){
          if (gen !== PH.gen) return;
          cands = (cands || []).slice(0, 8);
          if (!cands.length) { suivant(); return; }
          phEtat('${T("Comparaison des photos chez {0}…")}'.replace('{0}', f.nom));
          return comparer(PH.image, cands).then(function(){
            if (gen !== PH.gen) return;
            cands.forEach(function(c){
              var txt = c.score || 0;
              PH.res.push({ fid: f.id, c: c, txt: txt, vis: c.vis, score: c.vis != null ? Math.round((0.65 * c.vis + 0.35 * txt) * 100) / 100 : Math.round(txt * 80) / 100 });
            });
            PH.res.sort(function(a, b){ return b.score - a.score; });
            if (PH.res.length > 48) PH.res.length = 48;
            dessiner(); suivant();
          });
        }).then(null, function(){ suivant(); });
      }
      suivant();
    });
  }
  function marquerPhoto(i, on){
    var x = PH.res[i]; if (!x) return;
    var c = x.c, f = fournisseur(x.fid); if (!f) return;
    if (!on) { delete MARQ[c.url]; garderMarques(); dessiner(); return; }
    var cat = catPour(f, PH.cat || (PH.desc && PH.desc.categorie) || '');
    if (!cat) {
      dessiner(); dire('${T("Choisissez d’abord la catégorie.")}', 'att');
      var s = document.getElementById('ph-cat'); if (s) s.focus(); return;
    }
    MARQ[c.url] = { fid: f.id, nom: PH.mots, cat: cat, c: { url: c.url, titre: c.titre, image: c.image, prix: c.prix, score: c.score } };
    garderMarques(); dessiner();
  }

  /* ── DEPUIS UN FICHIER ── */
  /* (2027-01-02, sa demande : « réduire la zone du haut pour une meilleure vue de la liste quand on est dans une recherche ») Dès qu une
     recherche a commencé, le titre, les trois façons et les réglages se replient en UNE ligne ; « Réglages » les rend. Le choix fait
     à la main tient pour ce fichier. */
  var FI_REG = null;
  function fiPlie(){
    if (!FI.nom || FI.lecture || !FI.lignes.length) return false;
    if (FI.seul && !FI.src) return false;   // le fournisseur du fichier est requis : son champ reste en vue
    return FI_REG && FI_REG.nom === FI.nom ? !FI_REG.ouvert : FI.lignes.some(function(x){ return !!x.etat; });
  }
  function vueFichier(){
    var plie = fiPlie();
    var fs = configures(), cats = (CTX && CTX.categories) || [];
    var aide = '${T("Excel (.xlsx), CSV ou PDF : le nom, la référence, le prix, la quantité et la photo de chaque produit")}';
    var ext = (/[.]([a-z0-9]{2,4})$/i.exec(FI.nom || '') || [])[1];
    var h = '<div class="fi-haut' + (FI.nom ? '' : ' vierge') + '"><label class="fi-zone' + (FI.nom ? ' plein' : '') + '" id="fi-zone"' + (FI.nom ? ' title="' + esc(aide) + '"' : '') + '>'
      + (ext ? '<span class="fi-ext">' + esc(ext.toUpperCase()) + '</span>' : FI.nom ? '' : I_FIC)
      + '<span class="fi-zt"><b>' + (FI.nom ? esc(FI.nom) : '${T("Choisir le fichier du fournisseur")}') + '</b>'
      + '<small>' + (FI.nom ? '${T("Cliquez ou glissez un autre fichier")}' : aide) + '</small></span>'
      + '<input type="file" id="fi-fic" accept=".xlsx,.xlsm,.csv,.txt,.pdf" hidden' + (FI.enCours || FI.lecture ? ' disabled' : '') + '></label>'
      + '<label class="ph-ch">${T("Fournisseur de ce fichier")}<select id="fi-src"' + (FI.enCours ? ' disabled' : '') + '><option value="">${T("Choisir…")}</option>'
      + ((CTX && CTX.fournisseurs) || []).map(function(f){ return '<option value="' + esc(f.id) + '"' + (f.id === FI.src ? ' selected' : '') + '>' + esc(f.nom) + '</option>'; }).join('') + '</select></label>'
      + '<label class="ph-ch">${T("Chercher chez")}<select id="fi-four"' + (FI.enCours ? ' disabled' : '') + '><option value="">${T("Tous les fournisseurs")}</option>'
      + fs.map(function(f){ return '<option value="' + esc(f.id) + '"' + (f.id === FI.fid ? ' selected' : '') + '>' + esc(f.nom) + '</option>'; }).join('') + '</select></label>'
      + '<label class="ph-ch">${T("Catégorie par défaut")}<select id="fi-cat"' + (FI.enCours ? ' disabled' : '') + '><option value="">${T("Devinée par le nom")}</option>'
      + cats.map(function(c){ return '<option value="' + esc(c.cle) + '"' + (c.cle === FI.cat ? ' selected' : '') + '>' + esc(c.libelle) + '</option>'; }).join('') + '</select></label>'
      + '<label class="fi-seul" title="${T("Produits introuvables : fiche créée à partir du fichier.")}"><input type="checkbox" id="fi-seul"' + (FI.seul ? ' checked' : '') + (FI.enCours ? ' disabled' : '') + '> ${T("Sans correspondance exacte, créer le produit avec la photo du fichier")}</label></div>';
    if (FI.lecture) return h + '<div class="avance" id="fi-avance">' + esc(FI.etat || '${T("Lecture du fichier…")}') + '</div>';
    if (!FI.lignes.length) {
      if (FI.nom) return h + '<div class="vide">${T("Aucun produit reconnu. Colonne de noms ou de références requise ; PDF numérisés non pris en charge.")}</div>';
      return h + vueRecherches();
    }
    var nb = function(k, un, pl){ return (k < 2 ? un : pl).replace('{0}', String(k)); };
    var L = FI.lignes, n = function(e){ return L.filter(function(x){ return x.sel && x.etat === e; }).length; };
    var nSel = L.filter(function(x){ return x.sel; }).length, nReste = L.filter(function(x){ return x.sel && !x.etat && !x.prepId; }).length;
    var nPret = L.filter(function(x){ return (x.sel && x.choix != null && x.cands[x.choix] && !PREP[x.cands[x.choix].url]) || parFichier(x); }).length;
    var nDbl = L.filter(function(x){ return x.doublon && !x.sel; }).length, nDispo = L.filter(function(x){ return !x.doublon || x.sel; }).length;
    var nBas = L.filter(function(x){ return x.image && x.photoPx && x.photoPx < 400; }).length;
    if (plie) h = '';
    h += '<div class="fi-t' + (plie ? ' plie' : '') + (FI.pause ? ' pause' : '') + '">' + (plie ? '<button type="button" class="fi-ret" data-onglet="attente" title="${T("Retour aux fiches")}" aria-label="${T("Retour aux fiches")}">' + I_RET + '</button>' : '')
      + '<span class="fi-inf">' + (plie ? (ext ? '<span class="fi-ext">' + esc(ext.toUpperCase()) + '</span>' : '') + '<b class="fi-nomf" title="' + esc(FI.nom) + '">' + esc(FI.nom) + '</b>' : '') + '<b>' + (plie ? nb(L.length, '${T("{0} produit")}', '${T("{0} produits")}') : L.length === 1 ? '${T("Résumé : 1 produit lu")}' : '${T("Résumé : {0} produits lus")}'.replace('{0}', String(L.length))) + '</b>'
      + '<span>' + [nb(nSel, '${T("{0} coché")}', '${T("{0} cochés")}'), nb(n('trouve'), '${T("{0} trouvé")}', '${T("{0} trouvés")}'), nb(n('choisir'), '${T("{0} à choisir")}', '${T("{0} à choisir")}'),
        nb(n('introuvable'), '${T("{0} introuvable")}', '${T("{0} introuvables")}')].filter(function(t, i){ return !plie || !i || t.charAt(0) !== '0'; }).join(' · ') + '</span>'
      + (nDbl ? '<span class="fi-ok">' + (nDbl === 1 ? '${T("1 ignorée (déjà créée)")}' : '${T("{0} ignorées (déjà créées)")}'.replace('{0}', String(nDbl))) + '</span>' : '')
      + (nBas && !plie ? '<span class="fi-non" title="${T("Photo du fichier de faible résolution.")}">' + '${T("{0} photos en basse résolution")}'.replace('{0}', String(nBas)) + '</span>' : '')
      + '<span class="avance" id="fi-avance">' + esc(FI.etat) + '</span></span><span class="fi-act">'
      + (!FI.enCours && FI.pause ? '<span class="fi-non">' + (FI.pause.motif === 'photos' ? '${T("En pause : Alibaba refuse les photos (reprise automatique dans 3 minutes).")}'
          : FI.pause.enCours ? '${T("Vérification ouverte : faites glisser le curseur dans la fenêtre d’Alibaba.")}' : '${T("En pause : Alibaba demande une vérification.")}') + '</span>'
          + (FI.pause.motif === 'verification' && !FI.pause.enCours ? '<button type="button" class="prim" data-a="fiVerifier">${T("Faire la vérification")}</button>' : '')
          + (FI.pause.motif === 'photos' ? '<button type="button" data-a="fiReprendre">${T("Reprendre maintenant")}</button>' : '') : '')
      + '<button type="button" data-a="fiReglages" aria-expanded="' + !plie + '" title="${T("Fichier, fournisseurs, catégorie et façon d’importer")}">' + (plie ? '${T("Réglages")}' : '${T("Réduire")}') + '</button>'
      + (FI.enCours ? '<button type="button" data-a="fiArret"' + (FI.arret ? ' disabled' : '') + '>${T("Arrêter après celui-ci")}</button>'
        : '<button type="button" data-a="fiFermer">${T("Autres recherches")}</button>'
          + (!FI.pause && nReste && L.some(function(x){ return x.etat; }) ? '<button type="button" data-a="fiReprendre">' + '${T("Continuer la recherche ({0} restants)")}'.replace('{0}', String(nReste)) + '</button>' : '')
          + '<button type="button" data-a="fiChercher"' + (nSel ? '' : ' disabled') + ' title="${T("Chercher chez les fournisseurs")}">' + (plie ? '${T("Chercher")}' : '${T("Chercher chez les fournisseurs")}') + '</button>'
          + '<button type="button"' + (LOT_DEM ? '' : ' class="prim"') + ' data-a="fiGenerer"' + (nPret && !PREP_LOT && !OCCUPE && !LOT_DEM ? '' : ' disabled') + '>'
          + (!nPret ? '${T("Générer les fiches")}' : nPret === 1 ? '${T("Générer 1 fiche")}' : '${T("Générer les {0} fiches")}'.replace('{0}', String(nPret))) + '</button>') + '</span></div>';
    return h + '<div class="fi-tb" data-pages="import-fichier" data-densite-fixe><table class="fi-tab"><thead><tr><th><input type="checkbox" data-a="fiTout"' + (nSel && nSel === nDispo ? ' checked' : '') + (FI.enCours ? ' disabled' : '') + ' aria-label="${T("Tout cocher")}"></th>'
      + '<th></th><th>${T("Produit dans le fichier")}</th><th>${T("Prix")}</th><th>${T("Qté")}</th><th>${T("Catégorie")}</th><th>${T("Trouvé chez le fournisseur")}</th></tr></thead><tbody>'
      + L.map(ligneFichier).join('') + '</tbody></table></div>';
  }
  function optionF(x, i, c, k){
    var f = fournisseur(c.fid), p = Math.round((c.final || 0) * 100), on = x.choix === k;
    return '<button type="button" class="fi-c' + (on ? ' on' : '') + '" data-fch="' + i + ':' + k + '"' + (FI.enCours ? ' disabled' : '')
      + ' title="' + esc(c.titre + ' — ' + (f ? f.nom : '') + ' · ' + scoreTitre({ vis: c.vis, txt: c.score })) + '">'
      + img(c.image, 'fi-cim').replace('<img ', '<img data-fzoom="' + i + ':' + k + '" title="${T("Comparer en grand")}" ') + '<span class="fi-ct"><b>' + esc(c.titre) + '</b><small>' + esc(f ? f.nom : '') + (c.prix ? ' · ' + esc(szArgentNombre(c.prix, 2)) : '') + '</small>'
      + '<small class="fi-sc">' + (c.manuel || c.parRef ? '' : '<strong>' + p + ' %</strong>') + (c.vis != null && !c.cat ? ' · ' + '${T("photo {0} %")}'.replace('{0}', String(Math.round(c.vis * 100))) : '')
      + (c.manuel || c.parRef ? '' : ' · ') + (c.parRef ? '${T("même référence chez le fournisseur")}' : c.manuel ? '${T("choisi sur Alibaba")}' : c.cat ? '${T("photo, catalogue")}'
        : '${T("nom {0} %")}'.replace('{0}', String(Math.round((c.score || 0) * 100)))) + (on ? ' · ${T("retenu")}' : '') + '</small></span></button>';
  }
  function ligneFichier(x, i){
    var res = '', ch = x.choix != null ? x.cands[x.choix] : null;
    if (x.prepId) res = '<span class="fi-ok">${T("✓ Fiche préparée avec le fichier")}</span> <button type="button" class="lien" data-bl="' + esc(x.prepId) + '">${T("voir")}</button>';
    else if (x.doublon && !x.sel) res = '<span class="fi-ok">' + (x.doublon.type === 'attente' ? '${T("Ignorée : fiche déjà en attente")}' : '${T("Ignorée : fiche déjà créée")}') + '</span> <small>' + esc([x.doublon.sku, x.doublon.nom].filter(Boolean).join(' · ')) + '</small>'
      + (x.doublon.type === 'attente' ? ' <button type="button" class="lien" data-bl="' + esc(x.doublon.id) + '">${T("voir")}</button>' : '');
    else if (parFichier(x) && x.etat) res = '<span class="fi-ok">' + (x.image || x.imageUrl ? '${T("Sera faite avec votre photo")}' : '${T("Sera faite avec les données du fichier")}') + '</span>' + pistes();
    else if (parFichier(x)) res = '<span class="fi-ok">${T("Sera faite avec les données du fichier")}</span>';
    else if (ch && PREP[ch.url]) res = '<span class="fi-ok">${T("✓ Fiche préparée")}</span> <button type="button" class="lien" data-bl="' + esc(PREP[ch.url]) + '">${T("voir")}</button>';
    else if (x.etat === 'cherche') res = '<span class="lec">${T("Recherche…")}</span>';
    else if (x.etat === 'introuvable') res = '<span class="fi-non">' + (x.faibles && x.faibles.length ? '${T("Aucune correspondance sûre")}' : '${T("Introuvable chez vos fournisseurs")}') + '</span>' + pistes();
    function pistes(){ return (x.faibles && x.faibles.length ? ' <button type="button" class="lien" data-fpist="' + i + '"' + (FI.enCours ? ' disabled' : '') + '>'
        + (x.voirF ? '${T("masquer")}' : x.faibles.length === 1 ? '${T("voir 1 piste peu sûre")}' : '${T("voir {0} pistes peu sûres")}'.replace('{0}', String(x.faibles.length))) + '</button>'
        + (x.voirF ? '<div class="fi-cands">' + x.faibles.slice(0, 4).map(function(c, k){ return optionF(x, i, c, 'f' + k); }).join('') + '</div>' : '') : ''); }
    if (res) { /* dit plus haut */ }
    else if (x.etat === 'erreur') res = '<span class="fi-non">' + esc(x.motif || '') + '</span>';
    else if (ch) res = '<div class="fi-cands">' + optionF(x, i, ch, x.choix) + (x.cands.length > 1 ? '<button type="button" class="lien" data-fchg="' + i + '"' + (FI.enCours ? ' disabled' : '') + '>${T("changer")}</button>' : '') + '</div>';
    else if (x.cands && x.cands.length) res = '<div class="fi-cands">' + x.cands.slice(0, 4).map(function(c, k){ return optionF(x, i, c, k); }).join('') + '</div>';
    else res = '<span class="lec">—</span>';
    /* (2026-12-20) Une ligne incertaine : la recherche par image d Alibaba, dans un volet (elle choisit à l œil). */
    if (!x.prepId && x.image && !FI.enCours && (x.etat === 'choisir' || x.etat === 'introuvable' || x.etat === 'erreur' || (ch && ch.manuel && !PREP[ch.url]))) {
      res += '<div class="fi-img">' + (FI.imgLigne === i ? '<span class="lec">${T("Volet Alibaba ouvert : ouvrez le bon produit, puis « C’est celui-ci ».")}</span>'
        : '<button type="button" class="lien" data-fimg="' + i + '">${T("Chercher par image sur Alibaba")}</button>') + '</div>';
    }
    var lieu = x.page ? '${T("page {0}")}'.replace('{0}', String(x.page)) : '${T("ligne {0}")}'.replace('{0}', String(x.ligne || x.n));
    var cmp = (x.cands && x.cands.length && x.etat !== 'cherche') || (x.voirF && x.faibles && x.faibles.length);
    return '<tr class="' + (x.sel ? '' : 'off') + (cmp ? ' cmp' : '') + '"><td><input type="checkbox" data-fsel="' + i + '"' + (x.sel ? ' checked' : '') + (FI.enCours ? ' disabled' : '') + ' aria-label="${T("Retenir cette ligne")}"></td>'
      + '<td class="fi-im">' + ((x.image || x.imageUrl) ? (x.image && x.photoPx && x.photoPx < 400
          ? '<span class="bas" title="' + esc('${T("photo basse résolution ({0} px)")}'.replace('{0}', String(x.photoPx))) + '">' + img(x.image) + '</span>'
          : img(x.image || x.imageUrl)) : '<span class="vide-img"></span>').replace('<img ', '<img data-fzoom="' + i + ':" title="${T("Comparer en grand")}" ') + '</td>'
      + '<td class="fi-n"><input data-fnom="' + i + '" value="' + esc(x.nom) + '" aria-label="${T("Nom du produit")}"' + (FI.enCours ? ' disabled' : '') + '>'
      + '<small>' + (x.ref ? '${T("Réf.")} ' + esc(x.ref) + ' · ' : '') + lieu + (x.couleur ? ' · ' + esc(x.couleur) : '') + (x.taille ? ' · ' + esc(x.taille) : '') + '</small></td>'
      + '<td class="fi-p">' + (x.prix != null ? esc(szArgentNombre(x.prix, 2)) + (x.devise ? ' ' + esc(x.devise) : '') : '—') + '</td>'
      + '<td class="fi-p">' + (x.qte != null ? String(x.qte) : '—') + '</td>'
      + '<td><select data-fcat="' + i + '" aria-label="${T("Catégorie")}"' + (FI.enCours ? ' disabled' : '') + '><option value="">' + (FI.cat ? esc(catLib(FI.cat)) : '—') + '</option>'
      + ((CTX && CTX.categories) || []).map(function(c){ return '<option value="' + esc(c.cle) + '"' + (c.cle === x.cat ? ' selected' : '') + '>' + esc(c.libelle) + '</option>'; }).join('') + '</select></td>'
      + '<td class="fi-r">' + res + '</td></tr>';
  }
  function fiEtat(t){ FI.etat = t || ''; var a = document.getElementById('fi-avance'); if (a) a.textContent = FI.etat; }
  /* LES DOUBLONS (2026-12-31, sa demande) : une ligne dont la fiche existe déjà est IGNORÉE (décochée, et dite). Revu quand le fournisseur du fichier
     change, avant de chercher et avant de générer. Une ligne recochée à la main (force) reste retenue : c est son choix. */
  function fiDoublons(){
    var L = FI.lignes.filter(function(x){ return !x.prepId; }), gen = FI.gen;
    if (!L.length) return Promise.resolve(0);
    return appeler('import:doublons', [{ fournisseurId: FI.src || '', lignes: L.map(function(x){ var c = x.choix != null ? x.cands[x.choix] : null; return { ref: x.ref || '', url: c && !c.parRef ? c.url : (x.url || '') }; }) }]).then(function(r){
      if (gen !== FI.gen) return 0;
      if (!r || !r.ok) { FI.dbl = 'non'; return 0; }
      FI.dbl = r.incomplet ? 'partiel' : 'ok';
      var n = 0;
      L.forEach(function(x, i){
        var d = r.lignes[i] || null, avant = x.doublon; x.doublon = d;
        if (d && !x.force) { if (x.sel) n++; x.sel = false; }
        else if (!d && avant && !x.force) x.sel = true;   // plus un doublon (fournisseur changé, article supprimé)
      });
      return n;
    }, function(){ FI.dbl = 'non'; return 0; });
  }
  function fiDitDoublons(){
    var n = FI.lignes.filter(function(x){ return x.doublon && !x.sel; }).length;
    return (n ? ' ' + (n === 1 ? '${T("1 ligne ignorée : sa fiche existe déjà.")}' : '${T("{0} lignes ignorées : leur fiche existe déjà.")}'.replace('{0}', String(n))) : '')
      + (FI.dbl === 'non' || FI.dbl === 'partiel' ? ' ${T("Les doublons n’ont pas pu être tous vérifiés.")}' : '');
  }
  /* LA RECHERCHE EST ENREGISTRÉE (2027-01-01, « pour ne pas avoir à les relancer à chaque fois ») — toute seule, au serveur, dès
     qu une ligne a été cherchée : lignes, propositions, choix, photos. FI.g = { id, version, photos (data: → adresse), dernier }. */
  var G_T = null, G_EN = false, G_LISTE = null, G_LIT = null, G_ERR = false;
  function gData(v){ return typeof v === 'string' && v.slice(0, 11) === 'data:image/'; }
  function gParcourir(v, f){
    if (Array.isArray(v)) return v.map(function(y){ return gParcourir(y, f); });
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).forEach(function(k){ o[k] = gParcourir(v[k], f); }); return o; }
    return f(v);
  }
  function gPropre(x){
    var o = Object.assign({}, x); delete o.doublon;
    if (o.etat === 'cherche') { o.etat = ''; o.cands = []; o.choix = null; }
    return o;
  }
  function fiGarder(attente){
    if (G_T || G_EN || FI.lecture || !FI.lignes.length || (FI.g && FI.g.stop)) return;
    if (!FI.g && !FI.lignes.some(function(x){ return (x.etat && x.etat !== 'cherche') && !x.url || x.prepId; })) return;
    var F = FI; G_T = setTimeout(function(){ G_T = null; if (FI === F) fiEnvoyer(); else fiGarder(); }, attente || 2500);
  }
  function fiEnvoyer(){
    if (G_EN || FI.lecture || !FI.lignes.length) return Promise.resolve(false);
    if (!FI.g) FI.g = { id: 'if_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), version: 0, photos: new Map(), dernier: '' };
    var g = FI.g, F = FI;
    if (g.stop) return Promise.resolve(false);
    G_EN = true;
    var manque = [], vu = new Set();
    gParcourir(F.lignes, function(v){ if (gData(v) && !g.photos.has(v) && !vu.has(v)) { vu.add(v); manque.push(v); } return v; });
    function deposer(){
      if (!manque.length) return Promise.resolve();
      var lot = manque.splice(0, 4);
      return appeler('import:recherchePhotos', [lot]).then(function(r){
        if (!r || !r.ok) throw r || {};
        lot.forEach(function(v, i){ g.photos.set(v, r.photos[i] || ''); });
        return deposer();
      });
    }
    return deposer().then(function(){
      var L = F.lignes.map(gPropre);
      var don = JSON.stringify({ nom: F.nom, src: F.src, fid: F.fid, cat: F.cat, seul: F.seul, regle: 2,
        lignes: gParcourir(L, function(v){ if (!gData(v)) return v; var u = g.photos.get(v); return u ? '@@' + u : ''; }) });
      if (don === g.dernier) return true;
      var n = function(e){ return L.filter(function(x){ return x.etat === e; }).length; };
      var res = JSON.stringify({ nom: String(F.nom).slice(0, 200), taille: F.taille || 0, n: L.length, trouves: n('trouve'), choisir: n('choisir'),
        reste: L.filter(function(x){ return x.sel && !x.etat && !x.prepId; }).length, faites: L.filter(function(x){ return x.prepId; }).length });
      return appeler('import:rechercheGarder', [{ id: g.id, version: g.version, resume: res, donnees: don }]).then(function(r){
        if (!r || !r.ok) throw r || {};
        if (r.conflit) { g.stop = true; dire('${T("Cette recherche a changé sur un autre poste ou a été retirée : vos derniers changements ne sont pas enregistrés.")}', 'err'); return false; }
        g.version = r.version; g.dernier = don; g.echec = false; G_LISTE = null;
        return true;
      });
    }).then(function(ok){ G_EN = false; return ok; }, function(r){
      G_EN = false;
      if (!g.echec) { g.echec = true; dire('${T("La recherche n’est pas encore enregistrée au serveur ; nouvel essai dans 30 secondes.")}', 'att'); }
      if (FI === F) fiGarder(30000);
      return false;
    });
  }
  /* Tout est au serveur (true), ou pas (false : c est déjà dit). Un envoi en route est attendu, puis le reste part. */
  function fiSauver(){
    if (!FI.g || FI.g.stop) return Promise.resolve(true);
    if (G_EN) return new Promise(function(ok){ setTimeout(ok, 400); }).then(fiSauver);
    var g = FI.g; return fiEnvoyer().then(function(fait){ return fait || !!g.stop; });
  }
  function fiListe(){
    if (G_LISTE) return Promise.resolve(G_LISTE);
    if (G_LIT) return G_LIT;
    G_LIT = appeler('import:recherches').then(function(r){
      G_LIT = null; G_ERR = !(r && r.ok);
      G_LISTE = (r && r.ok && r.recherches || []).map(function(x){ var o = {}; try { o = JSON.parse(x.resume) || {}; } catch (e) { o = {}; } return Object.assign(o, { id: x.id, maj: x.maj }); });
      return r && r.ok ? G_LISTE : null;
    }, function(){ G_LIT = null; G_ERR = true; G_LISTE = []; return null; });
    return G_LIT;
  }
  function vueRecherches(){
    if (!G_LISTE) { fiListe().then(function(){ if (ONGLET === 'fichier' && !FI.nom) dessiner(); }); return ''; }
    if (G_ERR) return '<div class="fi-enr"><span class="fi-non">${T("Les recherches enregistrées n’ont pas pu être lues.")}</span> <button type="button" class="lien" data-a="fiRelire">${T("Réessayer")}</button></div>';
    if (!G_LISTE.length) return '';
    return '<div class="fi-enr"><b>${T("Recherches enregistrées")}</b>' + G_LISTE.map(function(x){
      return '<div class="fi-er"><span class="fi-en"><b>' + esc(x.nom || '') + '</b><small>' + esc(quandH(x.maj)) + ' · '
        + '${T("{0} produits · {1} trouvés · {2} à choisir")}'.replace('{0}', String(x.n || 0)).replace('{1}', String(x.trouves || 0)).replace('{2}', String(x.choisir || 0))
        + (x.reste ? ' · ' + '${T("{0} pas encore cherchés")}'.replace('{0}', String(x.reste)) : '') + (x.faites ? ' · ' + '${T("{0} fiches préparées")}'.replace('{0}', String(x.faites)) : '') + '</small></span>'
        + '<button type="button" data-frep="' + esc(x.id) + '">${T("Reprendre")}</button><button type="button" class="lien" data-fret="' + esc(x.id) + '">${T("Retirer")}</button></div>';
    }).join('') + '</div>';
  }
  function fiVide(){
    return Object.assign({}, FI, { nom: '', taille: 0, lignes: [], etat: '', enCours: false, arret: false, lecture: false, gen: FI.gen + 1, pause: null, imgLigne: null, verif: false, dbl: '', g: null });
  }
  /* Revenir à la liste : seulement une fois la recherche vraiment au serveur. */
  function fiFermer(){
    if (FI.enCours || FI.lecture || FI.verif) return;
    if (PAUSE_T) { clearTimeout(PAUSE_T); PAUSE_T = null; }
    var F = FI, ok = function(){ if (FI !== F) return; FI = fiVide(); G_LISTE = null; dessiner(); };
    if (G_EN) dire('${T("Enregistrement en cours…")}', 'att');
    F.verif = true;
    fiSauver().then(function(fait){ F.verif = false; if (fait) ok(); });
  }
  function fiRetirer(id){
    var x = (G_LISTE || []).filter(function(y){ return y.id === id; })[0]; if (!x) return;
    szConfirmer({ titre: '${T("Retirer la recherche")}', texte: '${T("« {0} » quitte la liste. Les fiches déjà préparées ne bougent pas.")}'.replace('{0}', x.nom || ''), oui: '${T("Retirer")}' }).then(function(ok){
      if (!ok) return;
      appeler('import:rechercheRetirer', [id]).then(function(r){
        if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
        G_LISTE = (G_LISTE || []).filter(function(y){ return y.id !== id; }); dessiner();
      });
    });
  }
  function fiReprise(id, taille){
    if (FI.enCours || FI.lecture) return;
    if (PAUSE_T) { clearTimeout(PAUSE_T); PAUSE_T = null; }
    FI = fiVide(); FI.lecture = true; FI.etat = '${T("Reprise de la recherche…")}'; ONGLET = 'fichier';
    var F = FI, g = { id: id, version: 0, photos: new Map(), dernier: '' };
    dessiner();
    function echec(r){ if (FI !== F) return; FI = fiVide(); dessiner(); dire(expliquer(r), 'err'); }
    appeler('import:rechercheLire', [id]).then(function(r){
      if (FI !== F) return;
      if (!r || !r.ok || r.retire) { G_LISTE = null; echec(r && r.ok ? { motif: 'introuvable' } : r); return; }
      var d = JSON.parse(r.donnees), urls = [], lu = {}, total = 0;
      gParcourir(d.lignes, function(v){ if (typeof v === 'string' && v.slice(0, 2) === '@@' && !lu[v]) { lu[v] = 'x'; urls.push(v); } return v; });
      total = urls.length;
      function photos(essai){
        if (!urls.length || FI !== F) return Promise.resolve();
        var lot = urls.slice(0, 6);
        return appeler('import:recherchePhotos', [lot.map(function(u){ return u.slice(2); })]).then(function(q){
          var ok = q && q.ok;
          if (!ok && essai < 2) return photos(essai + 1);
          // Sans réponse du serveur, on n ouvre pas une recherche amputée de ses photos : elle se réenregistrerait ainsi.
          if (!ok) throw q || {};
          lot.forEach(function(u, i){ lu[u] = q.photos[i] || ''; if (q.photos[i]) g.photos.set(q.photos[i], u.slice(2)); });
          urls.splice(0, 6); fiEtat('${T("Reprise de la recherche…")} ' + (total - urls.length) + ' / ' + total);
          return photos(0);
        });
      }
      return photos(0).then(function(){
        if (FI !== F) return;
        F.lignes = gParcourir(d.lignes, function(v){ return (typeof v === 'string' && v.slice(0, 2) === '@@') ? lu[v] : v; });
        F.nom = d.nom || ''; F.src = d.src || ''; F.fid = d.fid || ''; F.cat = d.cat || ''; F.seul = d.regle === 2 ? !!d.seul : true;
        // une recherche d avant cette règle : ses correspondances incertaines redeviennent des pistes
        if (d.regle !== 2) F.lignes.forEach(function(x){
          var k = x.choix != null && x.cands ? x.cands[x.choix] : null;
          if (x.prepId || (k && (k.parRef || k.manuel || PREP[k.url] || k.final >= 0.9 || x.choix > 0 || !autoAvant(k, x.cands[1]))) || (x.etat !== 'choisir' && x.etat !== 'trouve')) return;
          x.faibles = x.cands || []; x.cands = []; x.choix = null; x.etat = 'introuvable';
        });
        if (!F.src) F.src = F.fid || (configures().length === 1 ? configures()[0].id : '');
        F.taille = taille || (((G_LISTE || []).filter(function(y){ return y.id === id; })[0]) || {}).taille || 0;
        g.version = r.version; F.g = g; F.lecture = false; F.etat = '';
        return fiDoublons().then(function(){
          if (FI !== F) return;
          dessiner();
          dire('${T("Recherche reprise : {0} produits, {1} déjà trouvés.")}'.replace('{0}', String(F.lignes.length)).replace('{1}', String(F.lignes.filter(function(x){ return x.etat === 'trouve'; }).length)) + fiDitDoublons(), 'bon');
        });
      });
    }).catch(echec);
  }
  /* Le MÊME fichier déposé de nouveau : sa recherche enregistrée reprend, rien n est relancé. */
  function fiLire(fichier){
    if (!fichier || FI.enCours || FI.lecture || FI.verif) return;
    FI.verif = true;
    var F = FI;
    fiSauver().then(function(fait){ if (!fait) return false; G_LISTE = null; return fiListe(); }).then(function(l){
      F.verif = false; if (l === false) return;
      var x = (l || []).filter(function(y){ return y.nom === String(fichier.name || '') && y.taille === fichier.size; })[0];
      if (x) fiReprise(x.id, fichier.size); else { FI = fiVide(); fiLireNeuf(fichier); }
    });
  }
  function fiLireNeuf(fichier){
    if (!fichier || FI.enCours || FI.lecture) return;
    var nom = String(fichier.name || '');
    if (fichier.size > 25 * 1024 * 1024) { dire(MOTIFS.fichier_trop_lourd, 'err'); return; }
    var gen = ++FI.gen;
    FI.nom = nom; FI.taille = fichier.size; FI.lignes = []; FI.lecture = true; FI.etat = ''; FI.pause = null; if (PAUSE_T) { clearTimeout(PAUSE_T); PAUSE_T = null; } ONGLET = 'fichier'; dessiner();
    var pdf = /[.]pdf$/i.test(nom) || fichier.type === 'application/pdf';
    var p = pdf ? lirePdf(fichier).then(function(pages){ fiEtat('${T("Regroupement des produits…")}'); return appeler('import:lireFichier', [{ nom: nom, pages: pages }]); })
      : lireDataUrl(fichier).then(function(d){ return appeler('import:lireFichier', [{ nom: nom, data: d }]); });
    p.then(function(r){
      if (gen !== FI.gen) return;
      FI.lecture = false; FI.etat = '';
      if (!r || !r.ok) { FI.lignes = []; dessiner(); dire(expliquer(r), 'err'); return; }
      if (!FI.src) FI.src = FI.fid || (configures().length === 1 ? configures()[0].id : '');
      FI.lignes = (r.lignes || []).map(function(l){ return Object.assign(l, { sel: true, cat: devinerCat((l.categorie ? l.categorie + ' ' : '') + l.nom), etat: '', cands: [], choix: null }); });
      // Une ligne qui donne l adresse du produit chez un fournisseur configuré : trouvée d office.
      FI.lignes.forEach(function(l){
        var f = l.url ? fournisseurDeUrl(l.url) : null; if (!f) return;
        l.cands = [{ url: l.url, titre: l.nom || l.ref || l.url, image: l.imageUrl || '', prix: null, score: 1, final: 1, fid: f.id }];
        l.choix = 0; l.etat = 'trouve';
      });
      return fiDoublons().then(function(){
      if (gen !== FI.gen) return;
      dessiner();
      dire('${T("{0} produits lus dans « {1} » ({2} avec photo). Vérifiez le résumé, puis cherchez-les chez vos fournisseurs.")}'.replace('{0}', String(FI.lignes.length))
        .replace('{1}', nom).replace('{2}', String(r.avecPhotos || 0)) + fiDitDoublons(), FI.lignes.length && FI.dbl !== 'non' ? 'bon' : 'att');
      });
    }, function(e){ if (gen !== FI.gen) return; FI.lecture = false; FI.etat = ''; dessiner(); dire(expliquer({ motif: (e && e.motif) || 'fichier_illisible' }), 'err'); });
  }
  /* LE PDF, lu ici par pdf.js (le même que la lecture des factures) : par page, les textes avec leur position, et les
     images à leur place — la page est dessinée, puis chaque image découpée. La coquille fait le regroupement. */
  var _pdfP = null;
  function pdfJs(){
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (_pdfP) return _pdfP;
    _pdfP = new Promise(function(ok, non){
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      s.onload = function(){
        if (!window.pdfjsLib) { _pdfP = null; non({ motif: 'pdf_indisponible' }); return; }
        try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; } catch (e) {}
        ok(window.pdfjsLib);
      };
      s.onerror = function(){ _pdfP = null; non({ motif: 'pdf_indisponible' }); };
      document.head.appendChild(s);
    });
    return _pdfP;
  }
  function mult(m, n){
    return [m[0] * n[0] + m[1] * n[2], m[0] * n[1] + m[1] * n[3], m[2] * n[0] + m[3] * n[2], m[2] * n[1] + m[3] * n[3],
      m[4] * n[0] + m[5] * n[2] + n[4], m[4] * n[1] + m[5] * n[3] + n[5]];
  }
  function lirePdf(fichier){
    return Promise.all([pdfJs(), fichier.arrayBuffer()]).then(function(a){
      var lib = a[0], O = lib.OPS;
      return lib.getDocument({ data: new Uint8Array(a[1]) }).promise.then(function(doc){
        var pages = [], n = Math.min(doc.numPages, 40), k = 0;
        function page(){
          if (k >= n) return pages;
          k++;
          fiEtat('${T("Lecture du PDF : page {0} sur {1}…")}'.replace('{0}', String(k)).replace('{1}', String(n)));
          return doc.getPage(k).then(function(pg){
            var vp = pg.getViewport({ scale: 1 });
            return Promise.all([pg.getTextContent(), pg.getOperatorList()]).then(function(r){
              var textes = r[0].items.filter(function(it){ return it && it.str && it.str.trim(); }).map(function(it){
                var t = it.transform, pt = vp.convertToViewportPoint(t[4], t[5]);
                return { t: it.str, x: pt[0], y: pt[1], h: Math.hypot(t[2], t[3]) || it.height || 10, l: it.width || 0 };
              });
              var ims = [], pile = [], ctm = [1, 0, 0, 1, 0, 0], ops = r[1];
              for (var i = 0; i < ops.fnArray.length; i++) {
                var fn = ops.fnArray[i], ar = ops.argsArray[i];
                if (fn === O.save) pile.push(ctm.slice());
                else if (fn === O.restore) { if (pile.length) ctm = pile.pop(); }
                else if (fn === O.transform) ctm = mult(ar, ctm);
                else if (fn === O.paintFormXObjectBegin) { pile.push(ctm.slice()); if (ar && ar[0] && ar[0].length === 6) ctm = mult(ar[0], ctm); }
                else if (fn === O.paintFormXObjectEnd) { if (pile.length) ctm = pile.pop(); }
                else if (fn === O.paintImageXObject || fn === O.paintInlineImageXObject || fn === O.paintJpegXObject || fn === O.paintImageXObjectRepeat) {
                  var pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(function(q){ return vp.convertToViewportPoint(q[0] * ctm[0] + q[1] * ctm[2] + ctm[4], q[0] * ctm[1] + q[1] * ctm[3] + ctm[5]); });
                  var xs = pts.map(function(q){ return q[0]; }), ys = pts.map(function(q){ return q[1]; });
                  var bx = { x: Math.max(0, Math.min.apply(null, xs)), y: Math.max(0, Math.min.apply(null, ys)) };
                  bx.l = Math.min(vp.width, Math.max.apply(null, xs)) - bx.x; bx.h = Math.min(vp.height, Math.max.apply(null, ys)) - bx.y;
                  if (bx.l >= 40 && bx.h >= 40 && ims.length < 60) ims.push(bx);
                }
              }
              var fin = function(){ pages.push({ l: vp.width, h: vp.height, textes: textes.slice(0, 4000), images: ims }); return page(); };
              if (!ims.length) return fin();
              var s = Math.min(2, 1600 / Math.max(vp.width, 1)), v2 = pg.getViewport({ scale: s });
              var cv = document.createElement('canvas'); cv.width = Math.ceil(v2.width); cv.height = Math.ceil(v2.height);
              return pg.render({ canvasContext: cv.getContext('2d'), viewport: v2 }).promise.then(function(){
                ims.forEach(function(b){
                  var w = Math.max(1, Math.round(b.l * s)), hh = Math.max(1, Math.round(b.h * s)), k2 = Math.min(1, 700 / Math.max(w, hh));
                  var c2 = document.createElement('canvas'); c2.width = Math.max(1, Math.round(w * k2)); c2.height = Math.max(1, Math.round(hh * k2));
                  var x2 = c2.getContext('2d'); x2.fillStyle = '#fff'; x2.fillRect(0, 0, c2.width, c2.height);
                  x2.drawImage(cv, Math.round(b.x * s), Math.round(b.y * s), w, hh, 0, 0, c2.width, c2.height);
                  try { b.data = c2.toDataURL('image/jpeg', 0.85); } catch (e) { b.data = ''; }
                });
                cv.width = 1; cv.height = 1;
                return fin();
              }, fin);
            });
          });
        }
        return page();
      });
    });
  }
  /* Chercher les lignes cochées qui ne sont pas encore trouvées, une à la fois (les sites ne sont pas pressés). */
  function fiFournisseurs(x){
    var fs = configures();
    if (FI.fid) return fs.filter(function(f){ return f.id === FI.fid; });
    var cat = x.cat || FI.cat;
    var l = cat ? fs.filter(function(f){ return catPour(f, cat) === cat; }) : fs;
    l = l.length ? l : fs;
    /* (2026-12-20) Le fournisseur DU FICHIER est cherché en premier : ses références sont les siennes. */
    var src = FI.src ? fs.filter(function(f){ return f.id === FI.src; })[0] : null;
    return src ? [src].concat(l.filter(function(f){ return f.id !== src.id; })) : l;
  }
  function chercherLigneChez(f, x, essais){
    var parUrl = {}, k = 0;
    function un(){
      if (k >= essais.length) return Promise.resolve(Object.keys(parUrl).map(function(u){ return parUrl[u]; }).sort(function(a, b){ return b.score - a.score; }).slice(0, 6));
      var q = essais[k++], estRef = q === x.ref;
      var p = estRef ? P.importFournisseur.chercher({ site: f.site, recherche: f.recherche, nom: q.slice(0, 120) }).then(function(r){ return { r: r }; })
        : chercherSite(f, q.slice(0, 120));
      return p.then(function(o){
        var c = (o && o.r && o.r.ok) ? (o.r.candidats || []) : [];
        c.forEach(function(y){
          // une référence que le site du fournisseur reconnaît (peu de résultats) vaut beaucoup, même si le titre ne la porte pas
          var s = y.score || 0; if (estRef && c.length <= 3) s = Math.max(s, 0.7);
          var z = parUrl[y.url];
          if (!z || s > z.score) parUrl[y.url] = { url: y.url, titre: y.titre, image: y.image, prix: y.prix, score: s, fid: f.id };
        });
        if (estRef && c.some(function(y){ return (y.score || 0) >= 1; })) k = essais.length;   // retrouvée telle quelle
        return un();
      }, function(){ return un(); });
    }
    return un();
  }
  /* (2026-12-20, « construis la comparaison au catalogue ») LE FOURNISSEUR DU FICHIER d abord, par la PHOTO, contre tout
     son catalogue (la coquille le lit une fois : import:comparerCatalogue) et seulement les produits du même type (bague ↔
     ring). Ses références de catalogue papier et un nom écrit en français ne servent à rien sur sa vitrine : la recherche
     par nom ne va qu aux AUTRES fournisseurs. Un catalogue illisible (site sans liste) : la recherche par nom, comme avant. */
  var CAT_LUS = {}, CAT_DIT = {}, PAUSE_T = null;
  var MOTS_TYPE = [
    [['bague', 'anneau', 'ring'], ['ring', 'rings', 'bague']],
    [['boucle', 'creole', 'clou', 'puce', 'earring', 'hoop', 'stud'], ['earring', 'earrings', 'hoop', 'hoops', 'stud', 'studs', 'boucle', 'creole']],
    [['collier', 'pendentif', 'sautoir', 'necklace', 'pendant'], ['necklace', 'necklaces', 'pendant', 'collier']],
    [['bracelet', 'jonc', 'bangle', 'cuff'], ['bracelet', 'bracelets', 'bangle', 'cuff']],
    [['chaine', 'chain'], ['chain', 'chains', 'necklace']],
    [['parure', 'ensemble'], ['set', 'sets', 'parure']],
    [['broche', 'brooch'], ['brooch']],
    [['cheville', 'anklet'], ['anklet']]
  ];
  /* La COLONNE du fichier (« Boucles ») tranche ; le nom ne sert que si elle ne dit rien : « Anneaux dorés », en boucles, n est pas une bague. */
  function motsType(x){
    function lire(t){
      var n = ' ' + String(t || '').toLowerCase().normalize('NFD').split('').filter(function(ch){ var c = ch.charCodeAt(0); return c < 768 || c > 879; }).join('').replace(/[^a-z0-9]+/g, ' ') + ' ';
      var out = [];
      MOTS_TYPE.forEach(function(m){ if (m[0].some(function(w){ return n.indexOf(' ' + w) >= 0; })) out = out.concat(m[1]); });
      return out;
    }
    var cat = lire(x.categorie);
    return cat.length ? cat : lire(x.nom);
  }
  function chercherLigne(x, gen){
    var tous = [], src = FI.src ? fournisseur(FI.src) : null, parCat = false;
    function trier(){ x.cands = tous.slice().sort(function(p, q){ return q.final - p.final; }).slice(0, 6); }
    /* (2026-12-20, « j ai le bon numéro de référence, pourquoi ne la trouve-t-il pas ») LA RÉFÉRENCE D ABORD : chez Alibaba,
       elle est souvent le nom d une VARIANTE d une fiche qui en regroupe douze (import:chercherRef lit les fiches, garde
       l index). Trouvée : c est elle, sans comparer de photo. */
    var pRef = Promise.resolve(null);
    if (src && src.site && x.ref && String(x.ref).replace(/[^A-Za-z0-9]/g, '').length >= 4 && /(^|[.])alibaba[.]com$/.test(domaine(src.site))) {
      fiEtat('${T("Réf. {0} : recherche chez {1} en cours.")}'.replace('{0}', x.ref).replace('{1}', src.nom));
      /* L avancement, relu toutes les 4 s dans la mémoire du poste (aucune page demandée à Alibaba). */
      var suivi = setInterval(function(){ appeler('import:chercherRef', [{ site: src.site, refs: [] }]).then(function(s){
        if (gen === FI.gen && suivi && s && s.ok && s.lues) fiEtat('${T("Réf. {0} : recherche chez {1}, {2} fiches lues.")}'.replace('{0}', x.ref).replace('{1}', src.nom).replace('{2}', String(s.lues))); }, function(){}); }, 4000);
      var finSuivi = function(){ clearInterval(suivi); suivi = null; };
      pRef = appeler('import:chercherRef', [{ site: src.site, ref: String(x.ref), mots: motsType(x) }]).then(function(r){
        finSuivi();
        if (r && r.ok && r.suite) return 'suite';
        if (r && r.ok && r.trouve) return r;
        // (2026-12-20, « même si Alibaba bloque, tu n arrêtes pas ») Une vérification demandée : PAUSE, jamais de repli.
        if (r && r.motif === 'verification') { FI.pause = { motif: 'verification', url: r.url || '', lues: r.lues || 0, total: r.total || 0 }; return 'pause'; }
        return null;
      }, function(){ finSuivi(); return null; });
    }
    var pCat = pRef.then(function(r){
      if (r === 'pause' || r === 'suite') return r;
      if (!r) return 'photo';
      tous = [{ url: r.url, titre: r.titre + (r.variante ? ' — ' + r.variante : ''), image: r.photo || r.image, photo: r.photo || '', prix: r.prix, vis: null, score: 1, final: 1, fid: src.id, parRef: true, variante: r.variante || '',
        titreF: r.titre, carac: r.carac || null }];
      trier(); return 'ref';
    });
    pCat = pCat.then(function(quoi){
    if (quoi === 'ref' || quoi === 'pause' || quoi === 'suite') return quoi;
    if (src && src.site && x.image) {
      fiEtat(CAT_LUS[src.id] ? '${T("{0} — comparée au catalogue de {1}…")}'.replace('{0}', x.nom || x.ref).replace('{1}', src.nom)
        : '${T("Lecture du catalogue de {0} — la première fois prend quelques minutes…")}'.replace('{0}', src.nom));
      return appeler('import:comparerCatalogue', [{ photo: x.image, site: src.site, mots: motsType(x) }]).then(function(r){
        if (r && r.motif === 'photos_refusees') { FI.pause = { motif: 'photos' }; return; }
        if (!r || !r.ok) {
          if (!CAT_DIT[src.id]) { CAT_DIT[src.id] = true; dire('${T("Le catalogue de {0} n’a pas pu être lu : recherche par nom.")}'.replace('{0}', src.nom), 'att'); }
          return;
        }
        CAT_LUS[src.id] = r.total || 1; parCat = true;
        (r.candidats || []).forEach(function(c){ tous.push({ url: c.url, titre: c.titre, image: c.image, prix: c.prix, vis: c.vis, score: 0, final: c.vis, fid: src.id, cat: true }); });
        trier();
      }, function(){});
    }
    });
    return pCat.then(function(quoi){
      if (gen !== FI.gen || FI.pause) return;
      if (quoi === 'suite') return quoi;
      if (x.cands && x.cands[0] && x.cands[0].parRef) return;   // trouvée par sa référence
      if (x.cands && x.cands[0] && x.cands[0].cat && x.cands[0].final >= 0.85) return;   // sûr dans son catalogue
      var fs = fiFournisseurs(x).filter(function(f){ return !(parCat && f.id === src.id); }), i = 0;
      var essais = []; if (x.ref && x.ref.length >= 3) essais.push(x.ref); if (x.nom && x.nom.length >= 2) essais.push(x.nom);
      function un(){
        if (gen !== FI.gen || i >= fs.length) return Promise.resolve();
        var f = fs[i++];
        fiEtat('${T("{0} — chez {1}…")}'.replace('{0}', x.nom || x.ref).replace('{1}', f.nom));
        return chercherLigneChez(f, x, essais).then(function(c){
          return comparer(x.image, c).then(function(){
            c.forEach(function(y){ y.final = y.vis != null ? Math.round((0.5 * y.vis + 0.5 * (y.score || 0)) * 100) / 100 : (y.score || 0); });
            tous = tous.concat(c); trier();
            if (x.cands[0] && x.cands[0].final >= 0.9) return;   // certain : inutile de chercher ailleurs
            return un();
          });
        });
      }
      return essais.length ? un() : null;
    });
  }
  /* (2026-12-20, sa capture : quatre « Ason Jewelry » à 32–35 % proposés pour une bague du fichier) Sous 45 %, ce n est
     pas un choix, c est du bruit : la ligne est « Aucune correspondance sûre » (et peut être faite avec le fichier) ;
     les pistes restent visibles sur demande, jamais proposées. */
  // ce que l ancienne règle retenait d office ; un choix qu elle n aurait pas fait vient de la personne : on le garde
  function autoAvant(a, b){ return a.final >= (a.cat ? 0.85 : 0.62) && (!b || b.final <= a.final - (a.cat ? 0.1 : 0.06)); }
  function deciderLigne(x){
    var c = x.cands || [];
    x.faibles = []; x.voirF = false;
    /* (2027-01-02, sa demande : « si tu ne trouves pas exactement le produit, au lieu de me faire sélectionner, reprends la photo du
       fichier ») EXACT = la même référence, ou 90 % et nettement devant le suivant. Tout le reste n est qu une piste : la ligne se fait
       avec le fichier, et les pistes restent à un clic. */
    if (c.length && !c[0].parRef && !(c[0].final >= 0.9 && (!c[1] || c[1].final <= c[0].final - 0.06))) { x.faibles = c; x.cands = []; c = []; }
    if (!c.length) { x.etat = 'introuvable'; x.choix = null; return; }
    x.etat = 'trouve'; x.choix = 0;
  }
  function fiChercher(reprise){
    if (FI.enCours || FI.lecture) return;
    if (PAUSE_T) { clearTimeout(PAUSE_T); PAUSE_T = null; }
    FI.pause = null;
    if (!P.importFournisseur) { dire('${T("Mise à jour de l’application requise.")}', 'err'); return; }
    if (!configures().length) { dire('${T("Aucun fournisseur n’a de site configuré.")}', 'att'); return; }
    // La reprise après une pause : seulement les lignes pas encore cherchées (les autres gardent leur résultat).
    var a = []; FI.lignes.forEach(function(x, i){ if (x.sel && (reprise ? (!x.etat || x.etat === 'cherche') : x.etat !== 'trouve')) a.push(i); });
    if (!a.length) { dire('${T("Toutes les lignes cochées sont déjà trouvées.")}', 'bon'); return; }
    var gen = ++FI.gen; FI.enCours = true; FI.arret = false; dessiner();
    var k = 0, src = FI.src ? fournisseur(FI.src) : null, ali = !!(src && src.site && /(^|[.])alibaba[.]com$/.test(domaine(src.site)));
    /* (2026-12-31, sa capture : 2 trouvées sur 144, puis la vérification) LES RÉFÉRENCES DÉJÀ CONNUES D ABORD, sans rien demander à Alibaba ;
       relu après chaque ligne : une fiche lue pour l une porte souvent les références de plusieurs autres. */
    function connues(){
      var reste = a.slice(k), refs = reste.map(function(i){ return String(FI.lignes[i].ref || ''); }).filter(Boolean);
      if (!ali || refs.length < 2) return Promise.resolve();
      return appeler('import:chercherRef', [{ site: src.site, refs: refs }]).then(function(r){
        if (!r || !r.ok || !r.connues || !r.connues.length) return;
        var la = {}; r.connues.forEach(function(x){ la[x] = 1; });
        var oui = function(i){ return !!la[String(FI.lignes[i].ref || '')]; };
        a = a.slice(0, k).concat(reste.filter(oui), reste.filter(function(i){ return !oui(i); }));
      }, function(){});
    }
    function suivant(){ if (gen === FI.gen) connues().then(une); }
    function une(){
      if (gen !== FI.gen) return;
      if (k >= a.length || FI.arret) {
        FI.enCours = false; FI.arret = false; FI.etat = ''; dessiner();
        var nT = FI.lignes.filter(function(x){ return x.sel && x.etat === 'trouve'; }).length, nC = FI.lignes.filter(function(x){ return x.sel && x.etat === 'choisir'; }).length;
        dire('${T("Recherche terminée : {0} trouvés, {1} à choisir. Vérifiez, puis « Générer les fiches ».")}'.replace('{0}', String(nT)).replace('{1}', String(nC)), nC ? 'att' : 'bon');
        return;
      }
      var x = FI.lignes[a[k++]];
      x.etat = 'cherche'; x.cands = []; x.choix = null; dessiner();
      chercherLigne(x, gen).then(function(quoi){
        if (gen !== FI.gen) return;
        /* Pas fini de lire : la ligne garde sa place, après celles que cette lecture vient de trouver. */
        if (quoi === 'suite' && !FI.pause) { x.etat = ''; k--; suivant(); return; }
        if (FI.pause) { x.etat = ''; x.cands = []; x.choix = null; mettreEnPause(); return; }
        deciderLigne(x); dessiner(); suivant(); },
        function(){ x.etat = 'erreur'; x.motif = '${T("La recherche a échoué.")}'; dessiner(); suivant(); });
    }
    suivant();
  }
  function mettreEnPause(){
    FI.enCours = false; FI.arret = false; FI.etat = ''; dessiner();
    var nR = FI.lignes.filter(function(x){ return x.sel && !x.etat; }).length;
    if (FI.pause && FI.pause.motif === 'photos') {
      dire('${T("Recherche suspendue par Alibaba ({0} lignes). Reprise dans 3 minutes.")}'.replace('{0}', String(nR)), 'att');
      PAUSE_T = setTimeout(function(){ PAUSE_T = null; if (FI.pause && !FI.enCours) fiChercher(true); }, 3 * 60000);
    } else dire('${T("Vérification Alibaba requise ({0} lignes restantes).")}'.replace('{0}', String(nR)) + (FI.pause && FI.pause.total ? ' ' + '${T("{0} fiches du fournisseur lues sur {1} : elles ne seront pas relues.")}'.replace('{0}', String(FI.pause.lues)).replace('{1}', String(FI.pause.total)) : ''), 'att');
  }
  function fiVerifier(){
    if (!FI.pause || FI.pause.enCours) return;
    FI.pause.enCours = true; dessiner();
    appeler('import:verifierAlibaba', [{ url: FI.pause.url || 'https://www.alibaba.com/' }]).then(function(r){
      if (!FI.pause) return;
      FI.pause.enCours = false;
      if (r && r.ok) { dire('${T("Vérification faite : la recherche reprend.")}', 'bon'); fiChercher(true); }
      else { dessiner(); dire('${T("La vérification n’a pas abouti : réessayez.")}', 'att'); }
    });
  }
  /* (2026-12-20) LA COMPARAISON EN GRAND : la photo du fichier et celle d une proposition côte à côte, presque plein écran.
     Hors de #corps (les redessins ne la ferment pas) ; Échap, le fond ou « Fermer » la ferment. */
  var ZOOM = null;
  function grande(u){ return /alicdn[.]com/i.test(String(u || '')) ? String(u).replace(/_[0-9]+x[0-9]+[.](jpe?g|png|webp)$/i, '') : String(u || ''); }
  function zoomListe(x){ return (x.cands && x.cands.length) ? x.cands.map(function(c, k){ return { c: c, k: String(k) }; })
    : (x.faibles || []).map(function(c, k){ return { c: c, k: 'f' + k }; }); }
  function zoomOuvrir(i, k){
    var x = FI.lignes[i]; if (!x) return;
    var l = zoomListe(x);
    ZOOM = { i: i, k: (k && l.some(function(e){ return e.k === k; })) ? k : (x.choix != null ? String(x.choix) : (l[0] ? l[0].k : '')) };
    zoomDessiner();
  }
  function zoomFermer(){ ZOOM = null; var v = document.getElementById('fi-cmp'); if (v) v.remove(); }
  function zoomDessiner(){
    if (!ZOOM) return;
    var x = FI.lignes[ZOOM.i]; if (!x) { zoomFermer(); return; }
    var l = zoomListe(x), e = l.filter(function(y){ return y.k === ZOOM.k; })[0], c = e && e.c, f = c ? fournisseur(c.fid) : null;
    var v = document.getElementById('fi-cmp');
    if (!v) { v = document.createElement('div'); v.id = 'fi-cmp'; v.className = 'voile';
      v.setAttribute('data-szplein', '1');   // déjà presque plein écran : pas de bouton « Plein écran » du socle par-dessus la photo
      document.body.appendChild(v);
      v.addEventListener('click', function(ev){
        var t = ev.target;
        if (t === v || t.closest('[data-zfer]')) { zoomFermer(); return; }
        var zk = t.closest('[data-zk]'); if (zk) { ZOOM.k = zk.getAttribute('data-zk'); zoomDessiner(); return; }
        if (t.closest('[data-zret]') && ZOOM) {
          var xx = FI.lignes[ZOOM.i], kk = ZOOM.k;
          if (/^f[0-9]+$/.test(kk)) { var fw = xx.faibles && xx.faibles[parseInt(kk.slice(1), 10)]; if (fw) { xx.cands = [fw]; xx.faibles = xx.faibles.filter(function(y){ return y !== fw; }); xx.voirF = false; xx.choix = 0; xx.etat = 'trouve'; } }
          else if (xx.cands[parseInt(kk, 10)]) { xx.choix = parseInt(kk, 10); xx.etat = 'trouve'; }
          zoomFermer(); dessiner();
        }
      });
    }
    var p = c ? Math.round((c.final || 0) * 100) : 0;
    v.innerHTML = '<div class="boite fc-boite" role="dialog" aria-label="${T("Comparer en grand")}"><div class="fc-deux">'
      + '<figure><img src="' + esc(x.image || x.imageUrl || '') + '" alt=""><figcaption><b>' + esc(x.nom || x.ref || '') + '</b>${T("Dans le fichier")}'
        + (x.ref ? ' · ${T("Réf.")} ' + esc(x.ref) : '') + (x.photoPx ? ' · ' + x.photoPx + ' px' : '') + '</figcaption></figure>'
      + '<figure>' + (c ? '<img src="' + esc(grande(c.image)) + '" alt=""><figcaption><b>' + esc(c.titre || '') + '</b>' + esc(f ? f.nom : '')
        + (c.prix ? ' · ' + esc(szArgentNombre(c.prix, 2)) : '') + (c.manuel ? '' : ' · ' + p + ' %') + '</figcaption>' : '<span class="vide-img"></span>') + '</figure></div>'
      + (l.length > 1 ? '<div class="fc-autres">' + l.slice(0, 8).map(function(y){
          return '<button type="button" class="' + (y.k === ZOOM.k ? 'on' : '') + '" data-zk="' + y.k + '" title="' + esc(y.c.titre || '') + '"><img src="' + esc(y.c.image || '') + '" alt=""></button>'; }).join('') + '</div>' : '')
      + '<div class="fc-act"><span class="esp">' + (x.photoPx && x.photoPx < 400 ? '${T("Photo du fichier de faible résolution.")}' : '') + '</span>'
      + (c && !c.manuel ? '<button type="button" class="prim" data-zret>${T("Retenir celui-ci")}</button>' : '')
      + '<button type="button" data-zfer>${T("Fermer")}</button></div></div>';
  }
  document.addEventListener('keydown', function(ev){ if (ev.key === 'Escape' && ZOOM) { ev.preventDefault(); ev.stopPropagation(); zoomFermer(); } }, true);
  /* (2026-12-20) LE VOLET DE RECHERCHE PAR IMAGE D ALIBABA : la coquille l ouvre (sa connexion Alibaba reste), y dépose ou
     copie la photo de la ligne ; elle ouvre le bon produit et clique « C’est celui-ci » ; on relève son choix toutes les
     1,5 s tant que le volet est ouvert. */
  var IMG_T = null;
  function fiImage(i){
    var x = FI.lignes[i]; if (!x || !x.image) return;
    FI.imgLigne = i; dessiner();
    appeler('import:rechercheImage', [{ photo: x.image, textes: {
      attente: '${T("Photo de « {0} » à coller dans la recherche Alibaba. Ouvrez ensuite le produit, puis « Sélectionner ».")}'.replace('{0}', x.nom || x.ref || ''),
      pasProduit: '${T("Ouvrez d’abord la page du produit, puis « C’est celui-ci ».")}',
      retenu: '${T("Retenu : {0}. Revenez à l’import, ou cherchez le suivant.")}',
      bouton: '${T("C’est celui-ci")}' } }]).then(function(r){
      if (!r || !r.ok) { FI.imgLigne = null; dessiner(); dire(expliquer(r), 'err'); return; }
      if (!r.depose) dire('${T("Photo copiée. Dans Alibaba : appareil photo, puis Ctrl+V.")}', 'att');
      surveillerImage();
    }, function(){ FI.imgLigne = null; dessiner(); });
  }
  function surveillerImage(){
    if (IMG_T) clearInterval(IMG_T);
    IMG_T = setInterval(function(){
      appeler('import:rechercheImageChoix').then(function(r){
        if (!r || !r.ok) return;
        if (r.choix && FI.imgLigne != null) retenirImage(FI.lignes[FI.imgLigne], r.choix);
        if (!r.ouvert) { clearInterval(IMG_T); IMG_T = null; FI.imgLigne = null; dessiner(); }
      });
    }, 1500);
  }
  function fournisseurAlibaba(){
    var src = FI.src ? fournisseur(FI.src) : null;
    if (src && /(^|[.])alibaba[.]com$/.test(domaine(src.site))) return src;
    return configures().filter(function(f){ return /(^|[.])alibaba[.]com$/.test(domaine(f.site)); })[0] || null;
  }
  function retenirImage(x, c){
    if (!x || !c || !c.url) return;
    var f = fournisseurAlibaba();
    if (!f) { dire('${T("Aucun fournisseur Alibaba n’est configuré : ajoutez-le pour préparer cette fiche.")}', 'err'); return; }
    x.cands = [{ url: c.url, titre: c.titre || x.nom, image: c.image || '', prix: null, score: 1, final: 1, vis: null, fid: f.id, manuel: true }];
    x.faibles = []; x.voirF = false; x.choix = 0; x.etat = 'trouve'; x.sel = true;
    dire('${T("« {0} » : produit retenu sur Alibaba.")}'.replace('{0}', x.nom || x.ref || ''), 'bon');
    dessiner();
  }
  /* « Générer les fiches » : les lignes trouvées deviennent des MARQUÉS (catégorie et quantité du fichier comprises),
     puis l import automatique demande la quantité par défaut et l emplacement, crée, et fait son résumé. */
  function fiGenerer(){
    if (FI.enCours || PREP_LOT || OCCUPE) return;
    var nAj = 0, sansCat = 0;
    FI.lignes.forEach(function(x){
      if (!x.sel || x.choix == null) return;
      var c = x.cands[x.choix], f = c && fournisseur(c.fid);
      if (!c || !f || x.prepId) return;
      /* Trouvée par sa RÉFÉRENCE (une variante d une fiche qui en regroupe plusieurs) : SA fiche à elle, avec la photo de sa
         variante en grand et le lien du fournisseur — la voie « données du fichier », pas l extraction de la page entière. */
      if (c.parRef) {
        var catR = catFichier(f, x.cat || FI.cat || '');
        if (!catR) { sansCat++; return; }
        MARQ_F['ref:' + FI.gen + ':' + x.n] = { fid: f.id, cat: catR, q: x.qte || 0, fichier: FI.nom, x: x,
          ligne: { nom: x.nom || c.titre, ref: x.ref, prix: x.prix != null ? x.prix : c.prix, devise: x.prix != null ? x.devise : 'USD', couleur: x.couleur, taille: x.taille,
            /* La photo de sa variante TÉLÉCHARGÉE (data:) : déposée dans le stockage de la boutique, jamais un lien vers le CDN
               d Alibaba (qui répond « No Photo » quand on lui en demande trop). Faute de mieux, celle du fichier. */
            image: c.photo || x.image || '', imageUrl: (c.photo || x.image) ? '' : (x.imageUrl || ''), url: c.url,
            /* (2026-12-20, « compose une belle description… respecte la composition ») Le texte de départ de la rédaction :
               le titre et les caractéristiques de SA fiche chez le fournisseur ; la composition déclarée, telle quelle. */
            description: [c.titreF || '', (c.carac && c.carac.composition) ? 'Composition : ' + c.carac.composition : ''].concat((c.carac && c.carac.lignes) || []).filter(Boolean).join(String.fromCharCode(10)),
            composition: (c.carac && c.carac.composition) || '', compositionSure: !!(c.carac && c.carac.compositionSure) } };
        nAj++; return;
      }
      if (PREP[c.url]) return;
      if (x.image || x.imageUrl) REFS[c.url] = x;
      var cat = catPour(f, x.cat || FI.cat || '');
      if (!cat) { sansCat++; return; }
      MARQ[c.url] = { fid: f.id, nom: x.nom || x.ref, cat: cat, q: x.qte || 0, fic: !!(x.image || x.imageUrl), c: { url: c.url, titre: c.titre, image: c.image, prix: c.prix, score: c.score } };
      nAj++;
    });
    var nF = 0, ffs = FI.src ? fournisseur(FI.src) : null;
    if (FI.seul && !ffs && FI.lignes.some(function(x){ return x.sel && x.choix == null; })) { FI_REG = { nom: FI.nom, ouvert: true }; dessiner(); dire('${T("Choisissez le fournisseur de ce fichier pour créer les lignes introuvables.")}', 'att'); }
    FI.lignes.forEach(function(x){
      if (!ffs || !parFichier(x)) return;
      var cat = catFichier(ffs, x.cat || FI.cat || '');
      if (!cat) { sansCat++; return; }
      MARQ_F['fichier:' + FI.gen + ':' + x.n] = { fid: ffs.id, cat: cat, q: x.qte || 0, fichier: FI.nom, x: x,
        ligne: { nom: x.nom, ref: x.ref, prix: x.prix, devise: x.devise, couleur: x.couleur, taille: x.taille, image: x.image || '', imageUrl: x.imageUrl || '' } };
      nF++;
    });
    nAj += nF;
    garderMarques();
    if (sansCat) dire('${T("{0} lignes sans catégorie valide.")}'.replace('{0}', String(sansCat)), 'att');
    if (nAj) demanderLot(); else dessiner();
  }

  /* ══ LES DONNÉES ═══════════════════════════════════════════════════════ */
  function charger(){
    appeler('import:contexte').then(function(c){
      if (!c || !c.ok) { corps.innerHTML = '<div class="vide">' + esc(expliquer(c)) + '</div>'; dire(expliquer(c), 'err'); return; }
      CTX = c;
      if (!FID || !fournisseur()) { var pf = (c.fournisseurs || []).filter(function(f){ return f.configure; })[0] || (c.fournisseurs || [])[0]; FID = pf ? pf.id : ''; }
      chargerFiches();
    });
  }
  function chargerFiches(){
    return appeler('import:fiches', ['']).then(function(r){
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      FICHES = r.fiches || [];
      if (SEL && !fiche(SEL)) { SEL = ''; OUVERT = false; }
      if (PREMIER) { PREMIER = false; if (FID) ONGLET = ongletDe(FID); }
      dessiner();
    });
  }
  function basculerJeton(genre, v){
    var x = fiche(SEL); if (!x || !x.fiche) return;
    var cle = genre === 't' ? 'sansTailles' : 'sansCouleurs';
    var l = (x[cle] || []).slice(), i = l.indexOf(v);
    if (i >= 0) l.splice(i, 1); else l.push(v);
    var tous = (genre === 't' ? x.fiche.tailles : x.fiche.couleurs) || [];
    if (l.length >= tous.length && tous.length) { dire('${T("Gardez-en au moins une.")}', 'att'); return; }
    x[cle] = l; dessiner();
    var ch = {}; ch[cle] = l;
    appeler('import:modifier', [x.id, ch]).then(function(r){ if (r && r.ok) { remplacer(r.fiche); dessiner(); } else dire(expliquer(r), 'err'); });
  }
  /* ══ L HISTORIQUE DES RECHERCHES ET DES PRIX (2026-12-03, sa demande : « un historique des recherches, avec une
     comparaison pour voir si le produit est retiré, si le prix a diminué ou augmenté, et des options pour voir
     rapidement combien de produits nous avons commandés sur une période, ou ceux qui ont baissé, ou ne sont plus
     disponibles ») ══ Chaque recherche est notée ; chaque prix LU chez le fournisseur (vignette, lecture de la fiche,
     vérification) devient un RELEVÉ daté du produit. La comparaison se fait entre le dernier relevé et celui d avant la
     période choisie (sinon le plus ancien de la période). « Vérifier maintenant » relit les produits listés, un à un.
     Gardé dans ce poste (localStorage sz-import-hist) : 300 recherches, 1500 produits, 30 relevés chacun. */
  var HIST = (function(){ try { var o = JSON.parse(lu('sz-import-hist', '{}')); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } })();
  if (!Array.isArray(HIST.r)) HIST.r = [];
  if (!HIST.p || typeof HIST.p !== 'object') HIST.p = {};
  var H_PER = 30, H_FIL = 'tous', H_TOUS = false, H_EN = null;
  function garderHist(){
    HIST.r = HIST.r.slice(0, 300);
    var cles = Object.keys(HIST.p);
    if (cles.length > 1500) {
      cles.sort(function(a, b){ return derRel(HIST.p[a]).t - derRel(HIST.p[b]).t; });
      cles.slice(0, cles.length - 1500).forEach(function(k){ delete HIST.p[k]; });
    }
    try { ecrit('sz-import-hist', JSON.stringify(HIST)); } catch (e) {}
  }
  function derRel(p){ var r = (p && p.r) || []; return r[r.length - 1] || { t: 0 }; }
  function noterReleve(fid, url, o){
    if (!url || !fid) return;
    var p = HIST.p[url] || (HIST.p[url] = { f: fid, ti: '', im: '', dv: '', r: [] });
    if (o.titre) p.ti = String(o.titre).slice(0, 160);
    if (o.image) p.im = String(o.image).slice(0, 600);
    if (o.devise) p.dv = String(o.devise).slice(0, 3);
    var n = Number(o.prix), maint = Date.now(), d = p.r[p.r.length - 1];
    var rel = { t: maint, p: (o.retire || !(n > 0)) ? null : Math.round(n * 100) / 100, d: o.dispo === false ? 0 : 1, x: o.retire ? 1 : 0 };
    if (rel.p === null && !rel.x && d) rel.p = d.p;   // une vignette sans prix ne fait pas « disparaître » le prix
    if (d && d.p === rel.p && d.d === rel.d && d.x === rel.x && maint - d.t < 6 * 3600000) { d.t = maint; return; }
    p.r.push(rel);
    if (p.r.length > 30) p.r = p.r.slice(-30);
  }
  function noterRecherche(f, nom, cands){
    HIST.r.unshift({ t: Date.now(), f: f.id, n: String(nom).slice(0, 120), c: (cands || []).length });
    (cands || []).slice(0, 60).forEach(function(c){ noterReleve(f.id, c.url, { titre: c.titre, image: c.image, prix: c.prix }); });
    garderHist();
  }
  function dispoDe(b){ var v = (b && b.variantes) || []; return !v.length || v.some(function(x){ return x.dispo !== false; }); }
  function debutPer(){ return H_PER ? Date.now() - H_PER * 86400000 : 0; }
  function compareH(p){
    var r = p.r || [], der = r[r.length - 1];
    if (!der) return null;
    var deb = debutPer(), ref = null, i;
    for (i = r.length - 2; i >= 0; i--) { if (r[i].p != null && r[i].t <= deb) { ref = r[i]; break; } }
    if (!ref) for (i = 0; i < r.length - 1; i++) { if (r[i].p != null) { ref = r[i]; break; } }
    var etat = der.x ? 'retire' : (der.d ? 'dispo' : 'epuise');
    var delta = (ref && der.p != null && ref.p != null && ref.p > 0) ? Math.round((der.p - ref.p) * 100) / 100 : null;
    return { der: der, ref: ref, etat: etat, delta: delta, pct: delta != null ? Math.round(delta / ref.p * 1000) / 10 : null };
  }
  function produitsH(){
    var f = fournisseur(), deb = debutPer();
    return Object.keys(HIST.p).map(function(u){ var p = HIST.p[u]; return { url: u, p: p, c: compareH(p) }; }).filter(function(x){
      if (!x.c || (!H_TOUS && (!f || x.p.f !== f.id))) return false;
      if (x.c.der.t < deb && !x.p.r.some(function(r){ return r.t >= deb; })) return false;
      if (H_FIL === 'baisse') return x.c.delta != null && x.c.delta < 0;
      if (H_FIL === 'hausse') return x.c.delta != null && x.c.delta > 0;
      if (H_FIL === 'retire') return x.c.etat !== 'dispo';
      return true;
    }).sort(function(a, b){ return b.c.der.t - a.c.der.t; });
  }
  function commandesH(){
    var f = fournisseur(), deb = debutPer();
    return FICHES.filter(function(x){
      var q = 0; Object.keys(x.commande || {}).forEach(function(k){ q += parseInt(x.commande[k], 10) || 0; });
      x._q = q;
      return q > 0 && (H_TOUS || (f && x.fournisseurId === f.id)) && (!deb || Date.parse(x.cree || '') >= deb);
    });
  }
  function nomF(id){ var f = (CTX.fournisseurs || []).filter(function(y){ return y.id === id; })[0]; return f ? f.nom : ''; }
  function quandH(t){ try { return new Date(t).toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short' }); } catch (e) { return ''; } }
  function vueHistorique(f){
    var tous = produitsH(), cmd = commandesH(), deb = debutPer();
    var nb = 0, nh = 0, nr = 0, ne = 0, pieces = 0;
    var base = H_FIL === 'tous' ? tous : (function(){ var s = H_FIL; H_FIL = 'tous'; var l = produitsH(); H_FIL = s; return l; })();
    base.forEach(function(x){ if (x.c.delta < 0) nb++; else if (x.c.delta > 0) nh++; if (x.c.etat === 'retire') nr++; else if (x.c.etat === 'epuise') ne++; });
    cmd.forEach(function(x){ pieces += x._q; });
    var rech = HIST.r.filter(function(r){ return r.t >= deb && (H_TOUS || (f && r.f === f.id)); });
    var seg = function(attr, val, cur, lib){ return '<button type="button" ' + attr + '="' + val + '" class="' + (String(cur) === String(val) ? 'on' : '') + '" aria-pressed="' + (String(cur) === String(val)) + '">' + lib + '</button>'; };
    var h = '<div class="hist"><div class="h-barre"><span class="h-seg" role="group" aria-label="${T("Période")}">'
      + seg('data-hper', 7, H_PER, '${T("7 jours")}') + seg('data-hper', 30, H_PER, '${T("30 jours")}') + seg('data-hper', 90, H_PER, '${T("90 jours")}')
      + seg('data-hper', 365, H_PER, '${T("1 an")}') + seg('data-hper', 0, H_PER, '${T("Tout")}') + '</span>'
      + '<label class="h-tous"><input type="checkbox" data-a="hTous"' + (H_TOUS ? ' checked' : '') + '> ${T("Tous les fournisseurs")}</label>'
      + (H_EN ? '<button type="button" data-a="hArret">${T("Arrêter")}</button>'
        : '<button type="button" class="prim" data-a="hVerifier"' + (tous.length ? '' : ' disabled') + '>${T("Vérifier les prix maintenant")}</button>') + '</div>'
      + '<div class="h-filtres" role="group" aria-label="${T("Afficher")}">'
      + seg('data-hfil', 'tous', H_FIL, '${T("Produits suivis")} <b>' + base.length + '</b>')
      + seg('data-hfil', 'baisse', H_FIL, '↓ ${T("Baisses")} <b>' + nb + '</b>')
      + seg('data-hfil', 'hausse', H_FIL, '↑ ${T("Hausses")} <b>' + nh + '</b>')
      + seg('data-hfil', 'retire', H_FIL, '${T("Retirés ou épuisés")} <b>' + (nr + ne) + '</b>')
      + seg('data-hfil', 'commandes', H_FIL, '${T("Commandés")} <b>' + cmd.length + '</b> · ' + pieces + ' ${T("pièces")}')
      + seg('data-hfil', 'recherches', H_FIL, '${T("Recherches")} <b>' + rech.length + '</b>') + '</div>'
      + '<div class="avance" id="avance" aria-live="polite"></div>';
    if (H_FIL === 'recherches') {
      if (!rech.length) return h + '<div class="vide">${T("Aucune recherche dans cette période.")}</div></div>';
      return h + '<div class="h-liste" data-pages="import-historique-recherches">' + rech.map(function(r, i){
        return '<div class="hl"><span class="hl-t"><b>' + esc(r.n) + '</b><small>' + esc(nomF(r.f)) + ' · ' + esc(quandH(r.t)) + '</small></span>'
          + '<span class="hl-n">' + ('${T("{0} résultat(s)")}').replace('{0}', String(r.c)) + '</span>'
          + '<span class="hl-b"><button type="button" data-hcherche="' + esc(r.f) + '" data-hnom="' + esc(r.n) + '">${T("Relancer")}</button></span></div>';
      }).join('') + '</div></div>';
    }
    if (H_FIL === 'commandes') {
      if (!cmd.length) return h + '<div class="vide">${T("Aucune quantité commandée dans cette période.")}</div></div>';
      return h + '<div class="h-liste" data-pages="import-historique-commandes">' + cmd.map(function(x){
        var fi = x.fiche || {};
        return '<div class="hl"><span class="hl-im">' + img((fi.photos || [])[0] || (fi.images || [])[0]) + '</span>'
          + '<span class="hl-t"><b>' + esc(fi.nom || x.recherche || '') + '</b><small>' + esc(nomF(x.fournisseurId)) + ' · ' + esc(quandH(Date.parse(x.cree || ''))) + '</small></span>'
          + '<span class="hl-n"><b>' + x._q + '</b> ${T("pièces")}</span>'
          + '<span class="hl-b"><span class="jet">' + (x.statut === 'creee' ? '${T("Produit créé")}' : '${T("À compléter")}') + '</span></span></div>';
      }).join('') + '</div></div>';
    }
    if (!tous.length) return h + '<div class="vide">' + (Object.keys(HIST.p).length ? '${T("Rien à montrer pour ce choix.")}' : '${T("Historique des prix relevés.")}') + '</div></div>';
    return h + '<div class="h-liste" data-pages="import-historique">' + tous.map(function(x){
      var c = x.c, dv = x.p.dv || '', ev = '';
      if (c.delta != null && c.delta !== 0) ev = '<span class="' + (c.delta < 0 ? 'h-bas' : 'h-haut') + '">' + (c.delta < 0 ? '↓ ' : '↑ ') + esc(montant(c.ref.p, dv)) + ' → ' + esc(montant(c.der.p, dv)) + ' (' + (c.pct > 0 ? '+' : '') + String(c.pct).replace('.', '${SEP_DEC()}') + ' %)</span>';
      else ev = c.der.p != null ? esc(montant(c.der.p, dv)) : '—';
      var et = c.etat === 'retire' ? '<span class="jet h-ret">${T("Retiré du site")}</span>' : (c.etat === 'epuise' ? '<span class="jet inc">${T("Épuisé")}</span>' : '<span class="jet">${T("Disponible")}</span>');
      return '<div class="hl"><span class="hl-im">' + img(x.p.im) + '</span>'
        + '<span class="hl-t"><b>' + esc(x.p.ti || x.url) + '</b><small>' + esc(nomF(x.p.f)) + ' · ' + ('${T("relevé le {0}")}').replace('{0}', esc(quandH(c.der.t))) + ' · ' + x.p.r.length + ' ${T("relevé(s)")}</small></span>'
        + '<span class="hl-n">' + ev + '</span><span class="hl-b">' + et
        + (c.etat !== 'retire' ? ' <button type="button" data-hcherche="' + esc(x.p.f) + '" data-hnom="' + esc(x.p.ti || '') + '">${T("Chercher")}</button>' : '') + '</span></div>';
    }).join('') + '</div></div>';
  }
  function verifierHist(){
    if (H_EN || !P.importFournisseur) return;
    var l = produitsH().filter(function(x){ return x.c.etat !== 'retire'; }).slice(0, 40);
    if (!l.length) return;
    H_EN = { i: 0, n: l.length, arret: false, b: 0, hh: 0, r: 0 };
    dessiner();
    function suivant(){
      if (!H_EN) return;
      if (H_EN.arret || H_EN.i >= l.length) {
        var fin = H_EN; H_EN = null; garderHist(); dessiner();
        dire(('${T("Vérification terminée : {0} baisse(s), {1} hausse(s), {2} retiré(s) ou épuisé(s).")}').replace('{0}', fin.b).replace('{1}', fin.hh).replace('{2}', fin.r), 'bon');
        return;
      }
      var x = l[H_EN.i++], f = (CTX.fournisseurs || []).filter(function(y){ return y.id === x.p.f; })[0];
      avance(('${T("{0} sur {1} — {2}…")}').replace('{0}', H_EN.i).replace('{1}', l.length).replace('{2}', x.p.ti || x.url));
      if (!f) { suivant(); return; }
      var avant = derRel(x.p).p;
      P.importFournisseur.extraire({ url: x.url, site: f.site }).then(function(e){
        if (e && e.ok && e.fiche) {
          noterReleve(f.id, x.url, { titre: e.fiche.titre, image: (e.fiche.images || [])[0], prix: e.fiche.prix, devise: e.fiche.devise, dispo: dispoDe(e.fiche) });
          var apres = derRel(x.p).p;
          if (avant != null && apres != null && apres < avant) H_EN.b++; else if (avant != null && apres != null && apres > avant) H_EN.hh++;
          if (!dispoDe(e.fiche)) H_EN.r++;
        } else if (e && (e.statut === 404 || e.statut === 410)) { noterReleve(f.id, x.url, { retire: true }); H_EN.r++; }
        suivant();
      }, function(){ suivant(); });
    }
    suivant();
  }
  function remplacer(x){
    var i = -1; FICHES.forEach(function(y, k){ if (y.id === x.id) i = k; });
    if (i >= 0) FICHES[i] = x; else FICHES.unshift(x);
  }
  function avance(t){ var a = document.getElementById('avance'); if (a) a.textContent = t || ''; }
  function catChoisie(f){
    var c = CAT[f.id] || '';
    if (!c) { dire('${T("Choisissez d’abord la catégorie : elle sera celle des fiches préparées.")}', 'att'); var s = document.getElementById('o-cat'); if (s) s.focus(); }
    return c;
  }
  function liste(cands){ return (cands || []).map(function(c){ return { url: c.url, titre: c.titre, image: c.image, prix: c.prix, score: c.score }; }); }

  /* ══ RECHERCHER (un nom) : on REGARDE les résultats, rien n est écrit ══ */
  function chercher(){
    var f = fournisseur(); if (!f || !f.configure || OCCUPE) return;
    if (!P.importFournisseur) { dire('${T("Mise à jour de l’application requise.")}', 'err'); return; }
    garderSaisies();
    var nom = String(NOM || '').trim();
    if (nom.length < 2) { dire('${T("Tapez le nom du produit à chercher.")}', 'att'); var o = document.getElementById('o-nom'); if (o) o.focus(); return; }
    OCCUPE = true; GEN++; ONGLET = 'chercher'; RES[f.id] = { nom: nom, candidats: [], enCours: true }; dessiner();
    chercherSite(f, nom).then(function(o){
      var r = o.r;
      OCCUPE = false;
      RES[f.id] = (r && r.ok) ? { nom: nom, en: o.en, candidats: r.candidats || [] } : { nom: nom, candidats: [], motif: (r && r.motif) || 'echec' };
      if (r && r.ok) noterRecherche(f, nom, RES[f.id].candidats);   // (2026-12-03) l historique
      dessiner();
      var on = document.getElementById('o-nom'); if (on) { on.focus(); on.select(); }
      if (RES[f.id].candidats.length) enrichir(f, RES[f.id]);
    }, function(){ OCCUPE = false; RES[f.id] = { nom: nom, candidats: [], motif: 'echec' }; dessiner(); });
  }
  /* « Préparer la fiche » sur un résultat : la fiche est lue chez le fournisseur et devient une fiche d import. */
  function preparer(i){
    var f = fournisseur(); var r = RES[f && f.id]; if (!f || !r || OCCUPE) return;
    var c = r.candidats[i]; if (!c) return;
    var cat = catChoisie(f); if (!cat) return;
    OCCUPE = true; dessiner(); dire('${T("Lecture de la fiche du fournisseur…")}');
    lireFiche(f, c).then(function(e){
      if (!e || !e.ok) { OCCUPE = false; dessiner(); dire(expliquer(e), 'err'); return; }
      return appeler('import:preparer', [{ fournisseurId: f.id, recherche: r.nom, categorie: cat, enLigne: EN_LIGNE, precommande: PRECO, brut: e.fiche, candidats: liste(r.candidats) }]).then(function(p){
        OCCUPE = false;
        if (!p || !p.ok) { dessiner(); dire(expliquer(p), 'err'); return; }
        remplacer(p.fiche); PREP[c.url] = p.fiche.id; if (MARQ[c.url]) { delete MARQ[c.url]; garderMarques(); } dessiner();
        dire('${T("Fiche prête : complétez-la dans l’onglet À compléter.")}', 'bon');
      });
    });
  }
  function lireFiche(f, c){
    if (c.brut) return Promise.resolve({ ok: true, fiche: c.brut });
    return P.importFournisseur.extraire({ url: c.url, site: f.site });
  }

  /* ══ PLUSIEURS NOMS : un nom après l autre (le site du fournisseur n est pas pressé) ══ */
  function decider(cands){
    if (!cands.length) return null;
    var a = cands[0], b = cands[1];
    if (a.score >= 0.75 && (!b || b.score <= a.score - 0.08)) return a;
    return null;
  }
  function chercherUn(f, nom, idExistant, cat){
    return chercherSite(f, nom).then(function(o){
      var r = o.r;
      var base = { id: idExistant || '', fournisseurId: f.id, recherche: nom, categorie: cat || (fiche(idExistant) || {}).categorie || '', enLigne: EN_LIGNE };
      if (!idExistant) base.precommande = PRECO;
      if (!r || !r.ok) return appeler('import:preparer', [Object.assign(base, { statut: 'erreur', motif: (r && r.motif) || 'echec' })]);
      var cands = r.candidats || [];
      if (!cands.length) return appeler('import:preparer', [Object.assign(base, { statut: 'introuvable', candidats: [] })]);
      var net = decider(cands);
      if (!net) return appeler('import:preparer', [Object.assign(base, { statut: 'plusieurs', candidats: liste(cands) })]);
      return lireFiche(f, net).then(function(e){
        if (!e.ok) return appeler('import:preparer', [Object.assign(base, { statut: 'erreur', motif: e.motif, candidats: liste(cands) })]);
        return appeler('import:preparer', [Object.assign(base, { brut: e.fiche, candidats: liste(cands) })]);
      });
    });
  }
  function chercherTous(){
    var f = fournisseur(); if (!f || !f.configure || OCCUPE) return;
    if (!P.importFournisseur) { dire('${T("Mise à jour de l’application requise.")}', 'err'); return; }
    var cat = catChoisie(f); if (!cat) return;
    garderSaisies();
    var noms = String(NOMS || '').split(String.fromCharCode(10)).map(function(s){ return s.trim(); }).filter(function(s){ return s.length >= 2; });
    var vus = {}; noms = noms.filter(function(n){ var k = n.toLowerCase(); if (vus[k]) return false; vus[k] = 1; return true; });
    if (!noms.length) { dire('${T("Tapez au moins un nom de produit.")}', 'att'); return; }
    if (noms.length > 25) { dire('${T("25 noms au plus par recherche.")}', 'att'); return; }
    OCCUPE = true; ARRET = false; dessiner();
    var i = 0, nets = 0, choix = 0, rates = 0;
    function suivant(){
      if (ARRET || i >= noms.length) {
        OCCUPE = false;
        if (!ARRET) NOMS = '';
        dessiner();
        dire('${T("Recherche terminée : {0} à vérifier, {1} à choisir, {2} sans résultat.")}'.replace('{0}', nets).replace('{1}', choix).replace('{2}', rates), rates ? 'att' : 'bon');
        return;
      }
      var nom = noms[i++];
      var txt = '${T("{0} sur {1} — {2}…")}'.replace('{0}', i).replace('{1}', noms.length).replace('{2}', nom);
      avance(txt);
      chercherUn(f, nom, '', cat).then(function(r){
        if (r && r.ok && r.fiche) {
          remplacer(r.fiche);
          if (r.fiche.statut === 'a_verifier') nets++; else if (r.fiche.statut === 'plusieurs') choix++; else rates++;
        } else { rates++; dire(expliquer(r), 'err'); }
        dessiner(); avance(txt);
        suivant();
      }, function(){ rates++; suivant(); });
    }
    suivant();
  }

  /* ══ LES FICHES ════════════════════════════════════════════════════════ */
  function rechercher(){
    var x = fiche(SEL); if (!x || OCCUPE) return;
    var f = fournisseur(x.fournisseurId);
    if (!f || !f.configure) { dire(MOTIFS.fournisseur_sans_site, 'err'); return; }
    var nom = String((document.getElementById('d-autre') || {}).value || '').trim();
    if (nom.length < 2) { dire(MOTIFS.nom_requis, 'att'); return; }
    OCCUPE = true; dire('${T("Recherche…")}');
    chercherUn(f, nom, x.id, x.categorie).then(function(r){
      OCCUPE = false;
      if (r && r.ok && r.fiche) { remplacer(r.fiche); dire(''); } else dire(expliquer(r), 'err');
      dessiner();
    });
  }
  function choisirCandidat(i){
    var x = fiche(SEL); if (!x || OCCUPE) return;
    var c = (x.candidats || [])[i]; if (!c) return;
    var f = fournisseur(x.fournisseurId); if (!f) return;
    OCCUPE = true; dire('${T("Lecture de la fiche du fournisseur…")}');
    P.importFournisseur.extraire({ url: c.url, site: f.site }).then(function(e){
      if (!e || !e.ok) { OCCUPE = false; dire(expliquer(e), 'err'); return; }
      return appeler('import:preparer', [{ id: x.id, fournisseurId: x.fournisseurId, recherche: x.recherche, brut: e.fiche, candidats: x.candidats }]).then(function(r){
        OCCUPE = false;
        if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
        remplacer(r.fiche); dire(''); dessiner();
      });
    });
  }
  function modifier(ch){ return modifierId(SEL, ch); }
  function modifierId(id, ch){
    var x = fiche(id); if (!x) return Promise.resolve();
    return appeler('import:modifier', [x.id, ch]).then(function(r){
      if (!r || !r.ok) { dire(expliquer(r), 'err'); dessiner(); return; }
      remplacer(r.fiche); dessiner();
    });
  }
  function basculerPhoto(u){
    var x = fiche(SEL); if (!x || !x.fiche) return;
    var l = (x.fiche.photos || []).slice();
    var i = l.indexOf(u);
    if (i >= 0) l.splice(i, 1);
    else { if (l.length >= 6) { dire(MOTIFS.photos_trop, 'att'); return; } l.push(u); }
    x.fiche.photos = l; dessiner();   // tout de suite à l écran ; le nuage suit
    modifier({ photos: l });
  }
  /* (2027-01-02) SUPPRIMER LES FICHES COCHÉES : une confirmation pour le lot, puis une fiche à la fois ; une fiche refusée
     par le serveur reste dans la liste, cochée, et le compte le dit. */
  function supprimerLot(){
    var f = fournisseur(); if (!f || CREE_EN || SUP_EN) return;
    var l = fichesDe(f.id, 'attente').filter(function(x){ return SELC[x.id] && x.fiche; }); if (!l.length) return;
    if (l.length === 1) { retirer(l[0].id); return; }
    szConfirmer({ titre: '${T("Supprimer les fiches d’import")}', danger: true,
      texte: '${T("Supprimer les {0} fiches cochées et leurs données ?")}'.replace('{0}', String(l.length)),
      oui: '${T("Supprimer les {0} fiches")}'.replace('{0}', String(l.length)) }).then(function(ok){
      if (!ok || CREE_EN || SUP_EN) return;
      SUP_EN = true; dessiner();
      var i = 0, faits = 0, rate = null;
      var suivant = function(){
        if (i >= l.length) {
          SUP_EN = false; dessiner();
          dire('${T("Fiches supprimées : {0} sur {1}.")}'.replace('{0}', String(faits)).replace('{1}', String(l.length)) + (rate ? ' ' + expliquer(rate) : ''), rate ? 'err' : 'bon');
          return;
        }
        var x = l[i++];
        appeler('import:retirer', [x.id]).then(function(r){
          if (r && r.ok) { faits++; oublierFiche(x.id); } else rate = r || {};
        }, function(){ rate = {}; }).then(suivant);
      };
      suivant();
    });
  }
  function oublierFiche(id){
    FICHES = FICHES.filter(function(y){ return y.id !== id; });
    Object.keys(PREP).forEach(function(k){ if (PREP[k] === id) delete PREP[k]; });
    delete SELC[id];
    if (SEL === id) { SEL = ''; OUVERT = false; }
  }
  function retirer(id){
    var x = fiche(id || SEL); if (!x || CREE_EN || SUP_EN) return;
    szConfirmer({ titre: '${T("Retirer la fiche d’import")}',
      texte: x.statut === 'creee' ? '${T("La fiche quitte la liste. Le produit créé et ses photos ne bougent pas.")}' : '« ' + ((x.fiche && x.fiche.nom) || x.recherche || '') + ' » : ' + '${T("Supprimer cette fiche et ses données ?")}',
      danger: x.statut !== 'creee', oui: x.statut === 'creee' ? '${T("Retirer")}' : '${T("Supprimer la fiche")}' }).then(function(ok){
      if (!ok) return;
      appeler('import:retirer', [x.id]).then(function(r){
        if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
        oublierFiche(x.id); dessiner();
      });
    });
  }
  /* ══ VÉRIFIER ET CRÉER, SUR UNE SEULE PAGE (2026-12-03, sa réponse « 2 » : « au lieu de la fenêtre à étapes, une
     seule page à vérifier puis Enregistrer ») ══ Le détail de la fiche porte tout ce que la création exige : photos,
     nom, catégorie, prix, coût, poids, tailles et couleurs, stock (les quantités commandées), emplacement, description.
     « Créer le produit » télécharge les photos, demande le code (SKU) et enregistre le produit SANS ouvrir la fiche à
     étapes. Ce que la boutique exige en plus (la cabine d un vêtement, une composition) renvoie à la fiche complète. */
  var ENTREPOTS = null, SEUIL = 2, CREE_EN = false;
  function chargerEntrepots(){
    if (ENTREPOTS !== null) return Promise.resolve();
    ENTREPOTS = [];
    return appeler('produit:contexte', []).then(function(c){
      if (!c || !c.ok) ENTREPOTS = null;   // pas lus : on redemandera, l emplacement ne reste pas vide en silence
      if (c && c.ok) { ENTREPOTS = Array.isArray(c.entrepots) ? c.entrepots : []; if (c.seuilDefaut != null) SEUIL = c.seuilDefaut; }
      if (ENTREPOTS.length) dessiner();
    });
  }
  function chiffre(s){ var n = parseFloat(String(s == null ? '' : s).replace(/ /g, '').replace(',', '.')); return n > 0 ? Math.round(n * 100) / 100 : null; }
  function enChamp(n){ return n != null && n > 0 ? String(n).replace('.', '${SEP_DEC()}') : ''; }
  function aRegler(x, qx){
    var fi = x.fiche || {}, l = [];
    var tl = (fi.tailles || []).filter(function(t){ return (x.sansTailles || []).indexOf(t) < 0; });
    var cl = (x.couleursNotres || fi.couleurs || []).filter(function(t){ return (x.sansCouleurs || []).indexOf(t) < 0; });
    if (!(fi.photos || []).length) l.push('${T("une photo")}');
    if (!x.categorie) l.push('${T("la catégorie")}');
    if (!(fi.prix > 0)) l.push('${T("le prix de vente")}');
    if (!(fi.cout > 0)) l.push('${T("le coût")}');
    if (!(fi.poidsG > 0)) l.push('${T("le poids")}');
    if (!cl.length && ((x.couleursNotres || fi.couleurs || []).length || (x.lignesCouleurs || []).length)) l.push('${T("une couleur")}');
    if (!tl.length && (fi.tailles || []).length) l.push('${T("une taille")}');
    if (!qx.q) l.push('${T("les quantités (le stock)")}');
    if (qx.q && (ENTREPOTS || []).length && !x.emplacement && !locDefaut()) l.push('${T("l’emplacement")}');
    return l;
  }
  /* ══ LA FICHE « ATELIER » (2026-12-03, sa réponse « A est parfait » aux maquettes) ══════════════════════════════
     À gauche la grande photo et ses vignettes ; à droite des CARTES (prix, coût, marge, poids, mesures, couleurs,
     stock, description) ; en bas une barre qui coche ce qui est prêt. Rien ne défile : la description prend le reste. */
  var LG_TRAD = { zh: '${T("du chinois")}', ja: '${T("du japonais")}', ko: '${T("du coréen")}', en: '${T("de l’anglais")}' };
  var ML_ACC = null;
  function libMesure(k){
    if (!ML_ACC) ML_ACC = { longueur: '${T("longueur")}', rallonge: '${T("rallonge")}', pendentif: '${T("pendentif")}', pendentifL: '${T("pendentif (largeur)")}',
      largeur: '${T("largeur")}', hauteur: '${T("hauteur")}', diametre: '${T("diamètre intérieur")}', profondeur: '${T("profondeur")}', anse: '${T("anse")}',
      tour: '${T("tour de tête")}', bord: '${T("bord")}',
      boitier: '${T("boîtier")}', verre: '${T("verre")}', pont: '${T("pont")}', branche: '${T("branche")}' };   // (n° 58)
    return ML_ACC[k] || esc(k);
  }
  function corpsA(x, fi, qx, cats, photos){
    chargerEntrepots();
    var dv = fi.devise && fi.devise !== 'CAD' ? fi.devise : '';
    var src = [fi.ref ? '${T("réf.")} ' + esc(fi.ref) : '', '<span class="a-url" title="' + esc(fi.url) + '">' + esc(String(fi.url || '').replace(/^https?:..(www[.])?/, '')) + '</span>',
      fi.traduit ? '<span title="' + esc(fi.nomOriginal || '') + '">' + '${T("traduit {0}")}'.replace('{0}', LG_TRAD[fi.traduit] || '') + '</span>' : ''].filter(Boolean).join(' · ');
    var grande = photos[0] || (fi.images || [])[0] || '';
    var h = '<div class="d-corps"><div class="d-tete"><input id="d-nom" maxlength="160" value="' + esc(fi.nom) + '" aria-label="${T("Nom du produit")}"></div>'
      + '<div class="d-src">' + src + '</div>'
      + '<div class="a-deux"><div class="a-photos"><div class="a-grande">' + img(grande) + (photos.length ? '<span class="a-badge">${T("Photo principale")}</span>' : '') + '</div>'
      + '<div class="galerie a-vign">' + (fi.images || []).slice(0, 12).map(function(u){
          var n = photos.indexOf(u);
          return '<button type="button" class="ph' + (n >= 0 ? ' on' : '') + '" data-ph="' + esc(u) + '" aria-pressed="' + (n >= 0) + '">' + img(u) + (n >= 0 ? '<span class="n">' + (n + 1) + '</span>' : '') + '</button>';
        }).join('') + '</div>'
      + '<div class="aide">${T("Cliquez les photos à garder, dans l’ordre (1 = principale, 6 au plus).")}</div></div>';
    // la colonne des renseignements
    h += '<div class="a-infos"><div class="a-puces"><select id="d-cat" aria-label="${T("Catégorie")}"><option value="">${T("Catégorie…")}</option>'
      + cats.map(function(c){ return '<option value="' + esc(c.cle) + '"' + (c.cle === x.categorie ? ' selected' : '') + '>' + esc(c.libelle) + '</option>'; }).join('') + '</select>'
      + '<label class="a-pu' + (x.enLigne ? ' on' : '') + '"><input type="checkbox" id="d-ligne"' + (x.enLigne ? ' checked' : '') + '> ${T("En ligne")}</label>'
      + '<label class="a-pu' + (x.precommande ? ' on' : '') + '" title="${T("Le produit accepte les précommandes ; la boutique indique que la livraison peut prendre 2 à 3 semaines.")}"><input type="checkbox" id="d-preco"' + (x.precommande ? ' checked' : '') + '> ${T("Précommande (2 à 3 semaines)")}</label></div>';
    var coutK = (dv && fi.taux) ? '${T("Coût ({0} × {1})")}'.replace('{0}', esc(montant(fi.prixFournisseur, dv))).replace('{1}', esc(szArgentNombre(fi.taux, 4))) : '${T("Coût")}';
    var marge = (fi.prix > 0 && fi.cout > 0) ? Math.round((fi.prix - fi.cout) / fi.prix * 100) : null;
    h += '<div class="a-stats"><label class="a-carte"><span class="a-k">${T("Prix de vente")}</span><span class="a-v"><input id="d-prix" class="a-num" inputmode="decimal" value="' + esc(enChamp(fi.prix)) + '"> $</span></label>'
      + '<label class="a-carte"><span class="a-k" title="' + (dv && fi.tauxDate ? esc('${T("Banque du Canada, {0}")}'.replace('{0}', fi.tauxDate)) : '') + '">' + coutK + '</span><span class="a-v"><input id="d-cout" class="a-num" inputmode="decimal" value="' + esc(enChamp(fi.cout)) + '"> $</span>'
      + (dv && !fi.taux && fi.prixFournisseur != null ? '<span class="a-s att">${T("taux indisponible : coût à saisir")}</span>' : '') + '</label>'
      + '<div class="a-carte"><span class="a-k">${T("Marge")}</span><span class="a-v' + (marge != null && marge >= 50 ? ' bon' : '') + '">' + (marge != null ? marge + ' %' : '—') + '</span></div></div>';
    if (fi.paliers && fi.paliers.length) h += '<div class="a-paliers"><span class="a-k">${T("Prix en quantité")}</span>' + fi.paliers.map(function(p){
        return '<span class="jet">' + esc(p.max ? p.min + '–' + p.max : '≥ ' + p.min) + ' : ' + esc(montant(p.prix, dv)) + '</span>';
      }).join('') + (fi.alerte ? ' <span class="alerte-q">' + alerteTexte(fi.alerte, dv) + '</span>' : '') + '</div>';
    var acc = x.categorie === 'accessoires', me = fi.mesures;
    h += '<div class="a-grille"><label class="a-carte"><span class="a-k">${T("Poids d’une pièce")}</span><span class="a-v"><input id="d-poids" class="a-num" inputmode="decimal" value="' + esc(enChamp(fi.poidsG)) + '"> g</span>'
      + (fi.poidsSource === 'estime' ? '<span class="a-s att">${T("estimé : à vérifier")}</span>' : (fi.poidsSource === 'description' ? '<span class="a-s">${T("lu dans la description")}</span>' : '')) + '</label>';
    if (acc && me && me.type) {
      var mk = Object.keys(me.v || {});
      h += '<div class="a-carte"><span class="a-k">${T("Mesures")}</span><span class="a-jets">' + (mk.length ? mk.map(function(k){ return '<span class="jet">' + libMesure(k) + ' ' + String(me.v[k]).replace('.', '${SEP_DEC()}') + ' cm</span>'; }).join('')
        : '<span class="a-s">${T("aucune lue : à saisir dans la fiche complète")}</span>') + '</span></div>';
    } else {
      h += '<div class="a-carte"><span class="a-k">${T("Tailles")}</span><span class="a-jets">' + jetons(fi.tailles, fi.taillesInconnues, x.sansTailles, 't') + '</span></div>';
    }
    h += '<div class="a-carte a-large"><span class="a-k">${T("Couleurs et photos")} <span class="a-s">${T("chez le fournisseur → chez nous")}</span></span>' + couleursPhotos(x, fi) + '</div>';
    if (acc && (fi.tailles || []).length) h += '<div class="a-carte a-large"><span class="a-k">${T("Tailles")}</span><span class="a-jets">' + jetons(fi.tailles, fi.taillesInconnues, x.sansTailles, 't') + '</span></div>';
    if (fi.composition && !acc) h += '<div class="a-carte a-large"><span class="a-k">${T("Composition")}</span><span>' + esc(fi.composition) + (fi.compositionSure ? '' : ' <span class="jet inc">${T("à vérifier")}</span>') + '</span></div>';
    h += '<div class="a-carte a-large a-stock"><span class="a-st"><span class="a-k">${T("Stock à la création")}</span>'
      + (qx.q ? '<b>' + '${T("{0} pièces")}'.replace('{0}', String(qx.q)) + '</b>' : '<b class="att">${T("aucune quantité")}</b>') + '</span>'
      + '<button type="button" class="lien" data-dv="qte">${T("Choisir les quantités →")}</button>';
    if ((ENTREPOTS || []).length) {
      h += '<select id="d-loc" aria-label="${T("Emplacement du stock")}"><option value="">${T("Emplacement…")}</option>'
        + ENTREPOTS.map(function(w){ return '<option value="' + esc(w.id) + '"' + (x.emplacement === w.id ? ' selected' : '') + '>' + esc(w.nom) + '</option>'; }).join('') + '</select>';
    }
    h += '</div></div>'
      + '<label class="a-carte a-desc"><span class="a-k">${T("Description")}</span><textarea id="d-desc" maxlength="4000">' + esc(fi.description || '') + '</textarea></label>'
      + '</div></div></div>';
    return h;
  }
  function barreA(x, qx, gauche){
    var l = aRegler(x, qx);
    var base = [['${T("une photo")}', '${T("Photos")}'], ['${T("le prix de vente")}', '${T("Prix")}'], ['${T("le poids")}', '${T("Poids")}'], ['${T("les quantités (le stock)")}', '${T("Quantités")}']];
    var cles = base.map(function(b){ return b[0]; });
    var pts = base.map(function(b){ var ok = l.indexOf(b[0]) < 0; return '<span class="' + (ok ? 'ok' : 'att') + '">' + (ok ? '✓ ' : '○ ') + b[1] + '</span>'; }).join('')
      + l.filter(function(m){ return cles.indexOf(m) < 0; }).map(function(m){ return '<span class="att">○ ' + m + '</span>'; }).join('');
    return '<div class="actions-d barre-a"><span class="a-pts" title="' + (l.length ? esc('${T("À régler avant de créer :")} ' + l.join(', ')) : '') + '">' + pts + '</span><span class="esp"></span>'
      + gauche
      + '<button type="button" data-a="creer"' + (CTX.peutCreer && !CREE_EN ? '' : ' disabled') + ' title="${T("La fiche produit à étapes : mesures, cabine, vidéo, aperçu 3D…")}">${T("Fiche complète")}</button>'
      + '<button type="button" class="prim" data-a="creerDirect"' + (CTX.peutCreer && !l.length && !CREE_EN ? '' : ' disabled') + '>' + (CREE_EN ? '${T("Création…")}' : '${T("Créer le produit")}') + '</button>'
      + navFiches(x) + '</div>';
  }
  /* (2026-12-04) La création d UN produit, sans rien dessiner : creerDirect (la fiche ouverte) et creerLot (les fiches
     cochées et prêtes, l une après l autre) s en servent. Rend { ok, m, ton, complete }. */
  function creerProduit(x, etape){
    var id = x.id;
    var loc = x.emplacement ? '' : locDefaut();
    return (loc ? poser(id, { emplacement: loc }) : Promise.resolve({ ok: true })).then(function(m){ return m && m.ok ? appeler('import:prefill', [id]) : m; }).then(function(r){
      if (!r || !r.ok) return { m: expliquer(r), ton: 'err' };
      var p = r.fiche || {};
      var photos = (p.photos || []).slice(0, 6), pc = p.photosCouleur || {};
      var pcK = Object.keys(pc).filter(function(k){ return !!pc[k]; }).slice(0, Math.max(0, 12 - photos.length));
      var tout = photos.concat(pcK.map(function(k){ return pc[k]; }).filter(function(u){ return photos.indexOf(u) < 0; }));
      etape('${T("Création du produit : téléchargement des photos du fournisseur…")}');
      return P.importFournisseur.images(tout).then(function(xx){
        var l = (xx && xx.ok && Array.isArray(xx.images)) ? xx.images : [], par = {};
        tout.forEach(function(u, i){ var y = l[i]; if (y && y.ok && y.data) par[u] = y.data; });
        var ims = photos.map(function(u){ return par[u]; }).filter(Boolean);
        if (!ims.length) return { m: '${T("Les photos du fournisseur n’ont pas pu être téléchargées : réessayez, ou ouvrez la fiche complète.")}', ton: 'err' };
        var cv = {}; pcK.forEach(function(k){ if (par[pc[k]]) cv[k] = { main: par[pc[k]] }; });
        return appeler('produit:sku', [p.category]).then(function(s){
          etape('${T("Création du produit : enregistrement…")}');
          return appeler('produit:enregistrer', [null, {
            name: p.name, category: p.category, sku: (s && s.ok && s.sku) || '', brand: p.brand || '', description: p.description || '',
            style: p.style || '', sizeGuideId: p.sizeGuideId || '', tag: p.tag || '', supplierId: p.supplierId || '',
            entretien: p.entretien || null, price: p.price, acquisitionCost: p.acquisitionCost, weight: p.weight,
            lowStock: SEUIL, seuilAuto: true, active: p.active !== false, regime: 'normal', retours: 'ok', precommande: p.precommande || null,
            sizes: p.sizes || [], colors: p.colors || [], image: ims[0], additionalImages: ims.slice(1, 6), colorVariants: cv,
            stock: p.stock || {}, stockLoc: p.stockLoc || {}, mesuresVetement: p.mesuresVetement || null,
            importId: id, refFournisseur: p.refFournisseur || '', sourceFournisseur: p.sourceFournisseur || ''
          }]).then(function(rr){
            if (!rr || !rr.ok) {
              var m = expliquer(rr);
              if (rr && /cabine|composition|mannequin|nip/.test(String(rr.motif || '') + String(rr.detail || '')))
                m += ' ${T("Ce produit demande la fiche complète : cliquez « Ouvrir la fiche complète ».")}';
              return { m: m, ton: 'err', complete: true };
            }
            // ses photos gardent le fond de la fiche : les suivantes le reprendront
            if (x.fondBijou && rr.id) appeler('studio:fondLier', [{ fond: x.fondBijou, produit: rr.id }]);
            var im = rr.import || {};
            var ok = !im.photosVoulues || im.photosCopiees === im.photosVoulues;
            return { ok: true, ton: ok ? 'bon' : 'att', pid: rr.id || '',
              d: { prix: p.price, couleurs: (p.colors || []).length, tailles: (p.sizes || []).length, voulues: im.photosVoulues || 0, copiees: im.photosCopiees || 0 },
              m: ('${T("Produit créé : « {0} ».")}').replace('{0}', p.name)
              + (ok ? '' : ' ' + ('${T("Photothèque incomplète : {0} sur {1}.")}').replace('{0}', String(im.photosCopiees || 0)).replace('{1}', String(im.photosVoulues || 0))) };
          });
        });
      });
    }).then(null, function(){ return { m: '${T("La création a échoué.")}', ton: 'err' }; });
  }
  function creerDirect(){
    var x = fiche(SEL); if (!x || CREE_EN || SUP_EN || !P.importFournisseur) return;
    if (aRegler(x, calculQte(x)).length) return;
    CREE_EN = true; dessiner(); dire('${T("Création du produit : lecture de la fiche…")}');
    creerProduit(x, function(t){ dire(t); }).then(function(o){
      CREE_EN = false; dessiner();
      if (o.m) dire(o.m, o.ton);
      if (o.complete) { var b = document.querySelector('[data-a="creer"]'); if (b) b.focus(); }
      if (o.ok) { delete SELC[x.id]; charger(); }
    });
  }
  function creerLot(){
    var f = fournisseur(); if (!f || CREE_EN || SUP_EN || !P.importFournisseur) return;
    var l = pretsLot(f); if (!l.length) return;
    CREE_EN = true; BILAN = null; dessiner();
    var i = 0, faits = 0, rates = 0, bil = [];
    var suivant = function(){
      if (i >= l.length) {
        CREE_EN = false; BILAN = bil; BIL_P = 0;
        dire('${T("Produits créés : {0}. Non créés : {1}.")}'.replace('{0}', String(faits)).replace('{1}', String(rates)), rates ? 'att' : 'bon');
        charger(); return;
      }
      var x = l[i++], k = calculQte(x), nom = (x.fiche && x.fiche.nom) || '';
      dire('${T("Création {0} sur {1}…")}'.replace('{0}', String(i)).replace('{1}', String(l.length)));
      creerProduit(x, function(){}).then(function(o){
        if (o.ok) { faits++; delete SELC[x.id]; bil.push({ etat: 'cree', nom: nom, four: f.nom, id: x.id, pid: o.pid, texte: o.d ? detailCree(o.d, k) : o.m, att: o.ton === 'att' }); }
        else { rates++; bil.push({ etat: o.complete ? 'completer' : 'echec', nom: nom, four: f.nom, id: x.id, texte: o.m }); }
        suivant();
      });
    };
    suivant();
  }
  function creer(){
    var x = fiche(SEL); if (!x) return;
    if (!x.categorie) { dire(MOTIFS.import_sans_categorie, 'att'); var dc = document.getElementById('d-cat'); if (dc) dc.focus(); return; }
    if (!(x.fiche && x.fiche.photos && x.fiche.photos.length)) { dire('${T("Gardez au moins une photo (la photo principale est obligatoire).")}', 'att'); return; }
    var nom = String((document.getElementById('d-nom') || {}).value || '').trim();
    var avant = (nom && nom !== x.fiche.nom) ? modifier({ nom: nom }) : Promise.resolve();
    avant.then(function(){
      appeler('import:ouvrir', [x.id]).then(function(r){
        if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
        dire('${T("Mise à jour automatique au retour.")}', 'bon');
      });
    });
  }

  /* ══ LES GESTES ════════════════════════════════════════════════════════ */
  function basculerRangee(trl){
    var tr = trl.closest('[data-tid]'); if (!tr) return;
    var id = tr.getAttribute('data-tid');
    if (OUVERT && SEL === id) { garderNom(fiche(SEL)); OUVERT = false; }
    else { if (OUVERT) garderNom(fiche(SEL)); SEL = id; OUVERT = true; DVUE = 'fiche'; }
    dessiner();
    var n = corps.querySelector('[data-tid="' + CSS.escape(id) + '"]'); n = n && n.querySelector('.tr-l'); if (n) { try { n.focus(); } catch (e) {} }
  }
  /* (2026-12-04, maquette C) Un fournisseur qui a des fiches en attente s ouvre sur « À compléter » ; sinon sur la recherche. */
  function ongletDe(id){ return fichesDe(id, 'attente').length ? 'attente' : 'chercher'; }
  function nouveauFournisseur(){
    appeler('import:ouvrirFournisseur', ['']).then(function(r){ if (!r || !r.ok) dire(expliquer(r), 'err'); else dire('${T("Enregistrez le fournisseur et son site.")}'); });
  }
  function choisirFournisseur(id){ if (!id || id === FID) return; FID = id; ONGLET = (ONGLET === 'photo' || ONGLET === 'fichier') ? ONGLET : ongletDe(id); SEL = ''; OUVERT = false; NOM = ''; dessiner(); }
  corps.onclick = function(ev){
    var t = ev.target; if (!t || !t.closest) return;
    if (PAN_OUV && !t.closest('#panier')) { PAN_OUV = false; redessinerBandes(); }
    if (PROMO_OUV && !t.closest('#promos')) { PROMO_OUV = false; redessinerBandes(); }
    var hp = t.closest('[data-hper]'); if (hp) { H_PER = parseInt(hp.getAttribute('data-hper'), 10) || 0; dessiner(); return; }
    var hf = t.closest('[data-hfil]'); if (hf) { H_FIL = hf.getAttribute('data-hfil'); dessiner(); return; }
    var hc = t.closest('[data-hcherche]'); if (hc) { FID = hc.getAttribute('data-hcherche'); NOM = hc.getAttribute('data-hnom') || ''; MULTI = false; ONGLET = 'chercher'; SEL = ''; dessiner(); if (NOM) chercher(); return; }
    var bas = t.closest('[data-bas]'); if (bas) { basculerJeton(bas.getAttribute('data-bas'), bas.getAttribute('data-v')); return; }
    var pcb = t.closest('[data-pc]'); if (pcb) { var pid = pcb.getAttribute('data-pc'); if (pcb.checked) SELC[pid] = 1; else delete SELC[pid]; redessinerBandes(); return; }
    var bsu = t.closest('[data-sup]'); if (bsu) { if (!bsu.disabled) retirer(bsu.getAttribute('data-sup')); return; }
    var trl = t.closest('.tr-l'); if (trl && !t.closest('button,input,select,textarea,label,a')) { basculerRangee(trl); return; }
    var fo = t.closest('[data-f]'); if (fo) { choisirFournisseur(fo.getAttribute('data-f')); return; }
    var vu = t.closest('[data-vue]'); if (vu) { VUE = vu.getAttribute('data-vue') === 'liste' ? 'liste' : 'grille'; ecrit('sz-import-vue', VUE); dessiner(); return; }
    var og = t.closest('[data-onglet]'); if (og) { ONGLET = og.getAttribute('data-onglet'); SEL = ''; OUVERT = false; dessiner(); return; }
    var li = t.closest('.fi[data-id]'); if (li) { SEL = li.getAttribute('data-id'); dessiner(); return; }
    var ph = t.closest('[data-ph]'); if (ph) { basculerPhoto(ph.getAttribute('data-ph')); return; }
    var pcf = t.closest('[data-pcf]'); if (pcf) { var kc = pcf.getAttribute('data-pcf'); PCF = PCF === kc ? '' : kc; dessiner(); return; }
    var pcfu = t.closest('[data-pcfu]'); if (pcfu) { choisirPhotoCouleur(pcfu.getAttribute('data-pcfu')); return; }
    var cd = t.closest('[data-cand]'); if (cd) { choisirCandidat(parseInt(cd.getAttribute('data-cand'), 10) || 0); return; }
    var qd = t.closest('[data-qd]');
    if (qd) {
      var qid = qd.getAttribute('data-qd'), qin = document.querySelector('input[data-q="' + CSS.escape(qid) + '"]');
      var qn = Math.max(0, Math.min(9999, ((qin && parseInt(qin.value, 10)) || 0) + (parseInt(qd.getAttribute('data-qs'), 10) || 0)));
      if (qin) { qin.value = qn ? String(qn) : ''; var qc = qin.closest('.q-carte'); if (qc) qc.classList.toggle('on', qn > 0); }
      saisirQte(qid, qn); return;
    }
    var dvb = t.closest('[data-dv]'); if (dvb) { DVUE = dvb.getAttribute('data-dv') === 'qte' ? 'qte' : 'fiche'; garderNom(fiche(SEL)); dessiner(); return; }
    var pmq = t.closest('[data-pmq]'); if (pmq) { if (!pmq.disabled) marquerPhoto(parseInt(pmq.getAttribute('data-pmq'), 10) || 0, !!pmq.checked); return; }
    var phf = t.closest('[data-phf]'); if (phf) { if (PH.fids) PH.fids[phf.getAttribute('data-phf')] = phf.checked ? 1 : 0; dessiner(); return; }
    var fsel = t.closest('[data-fsel]'); if (fsel) { var fx = FI.lignes[parseInt(fsel.getAttribute('data-fsel'), 10)]; if (fx) { fx.sel = !!fsel.checked; fx.force = fx.sel && !!fx.doublon; dessiner(); } return; }
    var fchg = t.closest('[data-fchg]'); if (fchg) { var fg = FI.lignes[parseInt(fchg.getAttribute('data-fchg'), 10)]; if (fg) { fg.faibles = (fg.cands || []).concat(fg.faibles || []); fg.cands = []; fg.choix = null; fg.etat = 'introuvable'; fg.voirF = true; dessiner(); } return; }
    var fzo = t.closest('[data-fzoom]'); if (fzo) { ev.preventDefault(); ev.stopPropagation(); var zp = fzo.getAttribute('data-fzoom').split(':'); zoomOuvrir(parseInt(zp[0], 10), zp[1]); return; }
    var fre = t.closest('[data-frep]'); if (fre) { fiReprise(fre.getAttribute('data-frep')); return; }
    var frt = t.closest('[data-fret]'); if (frt) { fiRetirer(frt.getAttribute('data-fret')); return; }
    var fim = t.closest('[data-fimg]'); if (fim) { if (!fim.disabled) fiImage(parseInt(fim.getAttribute('data-fimg'), 10)); return; }
    var fpi = t.closest('[data-fpist]'); if (fpi) { var fx = FI.lignes[parseInt(fpi.getAttribute('data-fpist'), 10)]; if (fx) { fx.voirF = !fx.voirF; dessiner(); } return; }
    var fch0 = t.closest('[data-fch]'); if (fch0 && /:f[0-9]+$/.test(fch0.getAttribute('data-fch'))) {
      var fq = fch0.getAttribute('data-fch').split(':'), fz = FI.lignes[parseInt(fq[0], 10)], fw = fz && fz.faibles && fz.faibles[parseInt(fq[1].slice(1), 10)];
      if (fz && fw) { fz.cands = [fw]; fz.faibles = []; fz.voirF = false; fz.choix = 0; fz.etat = 'trouve'; dessiner(); } return; }
    var fch = t.closest('[data-fch]'); if (fch) { var fp = fch.getAttribute('data-fch').split(':'), fy = FI.lignes[parseInt(fp[0], 10)], fk = parseInt(fp[1], 10);
      if (fy && fy.cands[fk]) { fy.choix = fk; fy.etat = 'trouve'; dessiner(); } return; }
    var mq = t.closest('[data-mq]'); if (mq) { if (!mq.disabled) marquer(parseInt(mq.getAttribute('data-mq'), 10) || 0, !!mq.checked); return; }
    var pr = t.closest('[data-prep]'); if (pr && !pr.disabled) { preparer(parseInt(pr.getAttribute('data-prep'), 10) || 0); return; }
    var bl = t.closest('[data-bl]'); if (bl) { var bx = fiche(bl.getAttribute('data-bl')); if (bx) { FID = bx.fournisseurId; SEL = bx.id; ONGLET = 'attente'; OUVERT = true; DVUE = 'fiche'; dessiner(); } return; }
    var blp = t.closest('[data-blp]'); if (blp) { appeler('produits:ouvrir', [blp.getAttribute('data-blp')]).then(function(r){ if (!r || !r.ok) dire(expliquer(r), 'err'); }); return; }
    var vo = t.closest('[data-voir]'); if (vo) { SEL = vo.getAttribute('data-voir'); ONGLET = 'attente'; OUVERT = true; DVUE = 'fiche'; dessiner(); return; }
    var a = t.closest('[data-a]'); if (!a || a.disabled) return;
    var k = a.getAttribute('data-a');
    if (k === 'chercher') chercher();
    else if (k === 'chercherTous') chercherTous();
    else if (k === 'phChercher') phChercher();
    else if (k === 'phArret') { PH.gen++; PH.enCours = false; PH.fait = true; PH.etat = ''; dessiner(); }
    else if (k === 'phVider') { PH.gen++; PH.image = ''; PH.desc = null; PH.mots = ''; PH.res = []; PH.etat = ''; PH.fait = false; dessiner(); }
    else if (k === 'fiChercher') { if (!FI.enCours && !FI.verif) { FI.verif = true; fiDoublons().then(function(){ FI.verif = false; fiChercher(); }); } }
    else if (k === 'fiVerifier') fiVerifier();
    else if (k === 'fiReprendre') fiChercher(true);
    else if (k === 'fiReglages') { FI_REG = { nom: FI.nom, ouvert: fiPlie() }; dessiner(); var br = document.querySelector('[data-a="fiReglages"]'); if (br) br.focus(); }
    else if (k === 'fiFermer') fiFermer();
    else if (k === 'fiRelire') { G_LISTE = null; dessiner(); }
    else if (k === 'fiArret') { FI.arret = true; dessiner(); }
    else if (k === 'fiGenerer') { if (!FI.enCours && !FI.verif) { FI.verif = true; fiDoublons().then(function(n){ FI.verif = false; dessiner(); if (n) { dire(fiDitDoublons().trim() + ' ${T("Vérifiez, puis générez de nouveau.")}', 'att'); return; } fiGenerer(); }); } }
    else if (k === 'fiTout') { var tf = !!a.checked; FI.lignes.forEach(function(x){ x.sel = tf && (!x.doublon || !!x.force); if (!tf) x.force = false; }); dessiner(); }
    else if (k === 'multi') { MULTI = !MULTI; dessiner(); }
    else if (k === 'arreter') { ARRET = true; dire('${T("Arrêt après le produit en cours…")}', 'att'); }
    else if (k === 'rechercher') rechercher();
    else if (k === 'retirer') retirer();
    else if (k === 'creer') creer();
    else if (k === 'replier' || k === 'deplier') { REPLIE = k === 'replier'; ecrit('sz-import-cote', REPLIE ? 'replie' : ''); dessiner(); }
    else if (k === 'plein') basculerPlein();
    else if (k === 'toutMarquer') toutMarquer();
    else if (k === 'promos') chargerPromos(fournisseur(), true);
    else if (k === 'ouvrirPanier') ouvrirPanier();
    else if (k === 'qTout') qteToutes(parseInt((document.getElementById('q-tout') || {}).value, 10) || 0);
    else if (k === 'qVider') qteToutes(0);
    else if (k === 'pcTout') { var fq = fournisseur(); var on = !!a.checked; FICHES.forEach(function(x){ if (fq && x.fournisseurId === fq.id && x.fiche && x.statut !== 'creee' === (ONGLET !== 'creees')) { if (on) SELC[x.id] = 1; else delete SELC[x.id]; } }); dessiner(); }
    else if (k === 'viderMarques') { MARQ = {}; MARQ_F = {}; garderMarques(); dessiner(); }
    else if (k === 'preparerMarques') preparerMarques();
    else if (k === 'lotLancer') lancerLot();
    else if (k === 'lotAnnuler') { LOT_DEM = null; dessiner(); }
    else if (k === 'bilPrec' || k === 'bilSuiv') { BIL_P += k === 'bilSuiv' ? 1 : -1; dessiner(); }
    else if (k === 'bilanFermer') { BILAN = null; dessiner(); }
    else if (k === 'creerDirect') creerDirect();
    else if (k === 'creerLot') creerLot();
    else if (k === 'supLot') supprimerLot();
    else if (k === 'promosTout') { PROMO_OUV = !PROMO_OUV; redessinerBandes(); }
    else if (k === 'viderPanier') viderPanier();
    else if (k === 'panTog') { PAN_OUV = !PAN_OUV; redessinerBandes(); var pb = document.querySelector('[data-a="panTog"]'); if (pb) pb.focus(); }
    else if (k === 'hTous') { H_TOUS = !!a.checked; dessiner(); }
    else if (k === 'hVerifier') verifierHist();
    else if (k === 'hArret') { if (H_EN) H_EN.arret = true; }
    else if (k === 'arreterLot') { if (PREP_LOT) { PREP_LOT.arret = true; dessiner(); } }
    else if (k === 'prec') allerFiche(-1);
    else if (k === 'suiv') allerFiche(1);
    else if (k === 'config') appeler('import:ouvrirFournisseur', [FID]).then(function(r){ if (!r || !r.ok) dire(expliquer(r), 'err'); else dire('${T("Mise à jour automatique au retour.")}'); });
    else if (k === 'nouveauF') nouveauFournisseur();
    else if (k === 'ouvrirProduit') { var x = fiche(SEL); if (x) appeler('produits:ouvrir', [x.produitId]).then(function(r){ if (!r || !r.ok) dire(expliquer(r), 'err'); }); }
  };
  corps.addEventListener('keydown', function(ev){
    var t = ev.target; if (!t) return;
    if (t.id === 'o-nom' && ev.key === 'Enter') { ev.preventDefault(); chercher(); return; }
    if (t.id === 'lot-q' && ev.key === 'Enter') { ev.preventDefault(); lancerLot(); return; }
    if (t.id === 'ph-mots' && ev.key === 'Enter') { ev.preventDefault(); PH.mots = String(t.value || '').trim(); phChercher(); return; }
    if (LOT_DEM && ev.key === 'Escape') { LOT_DEM = null; dessiner(); return; }
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    var fo = t.closest && t.closest('[data-f]'); if (fo) { ev.preventDefault(); choisirFournisseur(fo.getAttribute('data-f')); return; }
    if (t.classList && t.classList.contains('tr-l')) { ev.preventDefault(); basculerRangee(t); return; }
    var li = t.closest && t.closest('.fi[data-id]');
    if (li) { ev.preventDefault(); SEL = li.getAttribute('data-id'); dessiner(); }
  });
  corps.addEventListener('input', function(ev){
    var t = ev.target; if (!t) return;
    if (t.id === 'ph-mots') { PH.mots = String(t.value || ''); return; }
    if (t.hasAttribute && t.hasAttribute('data-q')) { saisirQte(t.getAttribute('data-q'), Math.max(0, parseInt(t.value, 10) || 0)); return; }
    if (t.id !== 'o-ffiltre') return;
    FILTRE_F = t.value;
    var pos = t.selectionStart; dessiner();
    var n = document.getElementById('o-ffiltre'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} }
  });
  corps.addEventListener('change', function(ev){
    var t = ev.target; if (!t) return;
    if (t.hasAttribute && t.hasAttribute('data-champ')) { var ch = {}; ch[t.getAttribute('data-champ')] = chiffre(t.value); modifierId(t.getAttribute('data-fid'), ch); return; }
    if (t.id === 'lot-iso') { if (LOT_DEM) LOT_DEM.iso = !!t.checked; var lf = document.getElementById('lot-fond'); if (lf) lf.disabled = !t.checked; return; }
    if (t.id === 'lot-fond') { ecrit('sz-import-fond', t.value); return; }
    if (t.id === 'o-four') { if (t.value === '+neuf') { t.value = FID; nouveauFournisseur(); } else choisirFournisseur(t.value); return; }
    if (t.id === 'ph-fic') { var pf0 = t.files && t.files[0]; if (pf0 && t.__szPris !== pf0) { t.__szPris = pf0; t.value = ''; phPoser(pf0); } return; }
    if (t.id === 'fi-fic') { var ff0 = t.files && t.files[0]; if (ff0 && t.__szPris !== ff0) { t.__szPris = ff0; t.value = ''; fiLire(ff0); } return; }
    if (t.id === 'ph-mots') { PH.mots = String(t.value || '').trim(); return; }
    if (t.id === 'ph-cat') { PH.cat = t.value; return; }
    if (t.id === 'fi-four') { FI.fid = t.value; if (t.value && !FI.src) { FI.src = t.value; if (FI.lignes.length) fiDoublons().then(function(){ dessiner(); }); } dessiner(); return; }
    if (t.id === 'fi-cat') { FI.cat = t.value; dessiner(); return; }
    if (t.id === 'fi-src') { FI.src = t.value; dessiner(); if (FI.lignes.length) fiDoublons().then(function(){ dessiner(); dire(fiDitDoublons().trim(), 'att'); }); return; }
    if (t.id === 'fi-seul') { FI.seul = !!t.checked; dessiner(); return; }
    if (t.hasAttribute && t.hasAttribute('data-fcat')) { var fz = FI.lignes[parseInt(t.getAttribute('data-fcat'), 10)]; if (fz) fz.cat = t.value; return; }
    if (t.hasAttribute && t.hasAttribute('data-fnom')) {
      var fw = FI.lignes[parseInt(t.getAttribute('data-fnom'), 10)], nv = String(t.value || '').trim();
      if (fw && nv && nv !== fw.nom) { fw.nom = nv; if (fw.etat !== 'trouve') { fw.etat = ''; fw.cands = []; fw.choix = null; dessiner(); } }
      return;
    }
    if (t.hasAttribute && t.hasAttribute('data-assoc')) { associerCouleur(t.getAttribute('data-assoc'), t.value); return; }
    if (t.id === 'o-cat') CAT[FID] = t.value;
    else if (t.id === 'o-ligne') EN_LIGNE = !!t.checked;
    else if (t.id === 'o-preco') PRECO = !!t.checked;
    else if (t.id === 'd-preco') modifier({ precommande: !!t.checked });
    else if (t.id === 'd-cat') modifier({ categorie: t.value });
    else if (t.id === 'd-ligne') modifier({ enLigne: !!t.checked });
    else if (t.id === 'd-nom') { var v = String(t.value || '').trim(); if (v) modifier({ nom: v }); }
    else if (t.id === 'd-prix') modifier({ prix: chiffre(t.value) });
    else if (t.id === 'd-cout') modifier({ cout: chiffre(t.value) });
    else if (t.id === 'd-poids') modifier({ poidsG: chiffre(t.value) });
    else if (t.id === 'd-desc') modifier({ description: String(t.value || '') });
    else if (t.id === 'd-loc') modifier({ emplacement: t.value });
  });
  // Au retour (une fiche produit vient d être créée, un fournisseur réglé) : on relit.
  window.addEventListener('resize', function(){ ajusterPromos(); });
  window.szRevenir = function(){ if (!OCCUPE) charger(); };
  /* (2026-12-13) Une image COLLÉE (Ctrl+V) lance la recherche par photo — sauf dans un champ de texte d un autre onglet. */
  document.addEventListener('paste', function(ev){
    if (!CTX || PH.enCours) return;
    var cible = ev.target, champ = cible && (cible.tagName === 'INPUT' || cible.tagName === 'TEXTAREA');
    if (champ && ONGLET !== 'photo') return;
    var it = (ev.clipboardData && ev.clipboardData.items) || [];
    for (var i = 0; i < it.length; i++) {
      if (it[i].kind === 'file' && /^image[/]/.test(it[i].type || '')) { ev.preventDefault(); phPoser(it[i].getAsFile()); return; }
    }
  });
  /* Un fichier GLISSÉ : sur la zone de la photo ou du fichier ; ailleurs, il ne doit jamais ouvrir le fichier dans la fenêtre. */
  document.addEventListener('dragover', function(ev){ if (ev.dataTransfer && Array.prototype.indexOf.call(ev.dataTransfer.types || [], 'Files') >= 0) ev.preventDefault(); });
  document.addEventListener('drop', function(ev){
    var fl = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0]; if (!fl) return;
    ev.preventDefault();
    if (!CTX) return;
    var z = ev.target && ev.target.closest ? ev.target.closest('#ph-zone,#fi-zone') : null;
    if ((z && z.id === 'fi-zone') || (!z && ONGLET === 'fichier')) { fiLire(fl); return; }
    if (/^image[/]/.test(fl.type || '')) phPoser(fl);
    else if (/[.](xlsx|xlsm|csv|pdf)$/i.test(fl.name || '')) fiLire(fl);
  });
  /* (2026-12-20, « quand on sélectionne dans la zone ça ne marche pas, glissé ça marche ») La boîte « Ouvrir » de Windows
     fait perdre puis reprendre le focus : le rechargement au retour redessinait la page AVANT l événement change, qui
     partait d un champ déjà retiré — le fichier choisi était perdu. Au retour d une boîte de fichier : pas de rechargement,
     et le champ est aussi écouté directement (sans passer par la page). */
  var BOITE_FIC = 0;
  corps.addEventListener('click', function(ev){
    var z = ev.target && ev.target.closest ? ev.target.closest('#fi-zone,#ph-zone') : null;
    if (!z) return;
    BOITE_FIC = Date.now();
    var inp = z.querySelector('input[type=file]');
    if (inp && !inp.__szEcoute) { inp.__szEcoute = true; inp.addEventListener('change', function(){ var f0 = inp.files && inp.files[0]; if (!f0 || inp.__szPris === f0) return; inp.__szPris = f0; BOITE_FIC = 0; try { inp.value = ''; } catch (e) {} if (inp.id === 'fi-fic') fiLire(f0); else phPoser(f0); }); }
  }, true);
  window.addEventListener('focus', function(){
    if (BOITE_FIC && Date.now() - BOITE_FIC < 10 * 60 * 1000) { BOITE_FIC = 0; return; }
    if (!OCCUPE && CTX) { garderSaisies(); charger(); }
  });
  document.addEventListener('keydown', function(ev){
    if (ev.key !== 'Escape' || document.querySelector('.voile')) return;
    ev.preventDefault();
    if (PAN_OUV || PROMO_OUV) { PAN_OUV = false; PROMO_OUV = false; redessinerBandes(); return; }
    // En plein écran de travail, Échap en sort d abord ; la fenêtre ne se ferme qu au second.
    if (PLEIN) { basculerPlein(); return; }
    P.fermer();
  });
  charger();
})();
</script>
</body></html>`;
}

module.exports = { pageImport };
