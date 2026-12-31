'use strict';

/*
 * FENÊTRE « PUBLICATION » — LE MODULE DE SYNCHRONISATION (2026-11-25)
 * =============================================================================
 * SA DEMANDE, mot pour mot : « un vrai module pour la synchronisation, bien complet, pas juste cela, et surtout pas
 * fusionné avec Base de données » ; « le bouton doit être en évidence, et non caché dans un menu » ; « il doit être
 * très épuré, et vraiment à la fine pointe ».
 *
 * CE QU'IL FAIT. Depuis le lot 6, l'application de production prépare la boutique (catalogue, réglages) dans la base
 * de TEST. Ce module est le seul passage vers la boutique EN LIGNE :
 *   · À PUBLIER : tout ce qui diffère, champ par champ (analyse à trois voies du serveur, lib-boutique-test.php),
 *     filtres, recherche, détail avant / après, photos côte à côte, conflits à trancher, sélection, publication suivie
 *     élément par élément ; « Abandonner » remet un changement préparé à la version en ligne.
 *   · HISTORIQUE : les publications (un geste = un lot), qui, quand, quoi ; chaque envoi s'annule, ou toute la
 *     publication d'un coup (la production retrouve sa version d'avant ; le stock du moment est gardé).
 * Ouvert par le bouton « Publier » de la barre (appbar.js), toujours visible pour un administrateur général.
 *
 * ⚠ Tout passe par le pont : config:bt:sync (analyser, appliquer, debut, fin, historique, annuler).
 * ⚠ AUCUN CARACTÈRE ACCENT GRAVE dans la portion de script, COMMENTAIRES COMPRIS : elle vit dans un littéral de gabarit.
 * ⚠ Les textes du script passent par le traducteur, entre guillemets DOUBLES (c'est ce que lit verifier-appels-fenetres) ;
 *   ni le français ni l'anglais n'y portent d'apostrophe droite ni de guillemet droit (src/langue/synchro.js).
 */

const { JS_ACTIVITE, JS_DIRE, JS_MESURES, CSS_JOUR, TETE, SEP_DEC, LIEU } = require('./socle.js');
const T = require('../langue').tr('synchro');
/* (2026-11-25) Sa remarque : « c'est pas beau ça, je ne veux pas voir de code » (le détail montrait le JSON de
   l'entretien). Les valeurs se LISENT désormais : consignes en mots, listes en pastilles, objets en lignes
   « libellé — valeur », et seulement ce qui diffère. Les consignes : la même liste que le site (shop.js, SZ_ENTRETIEN). */
const ENTRETIEN = {
  lav_froid: ['Laver à la machine à l’eau froide', 'Machine wash cold'], lav_30: ['Laver à la machine à 30 °C au plus', 'Machine wash at 30 °C max'],
  lav_delicat: ['Cycle délicat', 'Gentle cycle'], lav_main: ['Laver à la main à l’eau froide', 'Hand wash cold'],
  lav_couleurs: ['Laver avec des couleurs semblables', 'Wash with similar colours'], lav_envers: ['Laver à l’envers', 'Wash inside out'],
  lav_sac: ['Laver dans un sac à lessive en filet', 'Wash in a mesh laundry bag'], lav_separe: ['Laver séparément les premières fois', 'Wash separately the first few times'],
  pas_lavage: ['Ne pas laver', 'Do not wash'], pas_javel: ['Ne pas utiliser de javellisant', 'Do not bleach'],
  javel_sans_cl: ['Javellisant sans chlore seulement', 'Non-chlorine bleach only'], sech_bas: ['Sécher par culbutage à basse température', 'Tumble dry low'],
  pas_sech: ['Ne pas sécher par culbutage', 'Do not tumble dry'], sech_plat: ['Sécher à plat', 'Dry flat'], sech_suspendu: ['Suspendre pour sécher', 'Line dry'],
  sech_ombre: ['Sécher à l’ombre', 'Dry in the shade'], pas_tordre: ['Ne pas tordre', 'Do not wring'],
  rep_bas: ['Repasser à basse température au besoin', 'Low iron if needed'], rep_moyen: ['Repasser à température moyenne', 'Iron on medium heat'],
  rep_envers: ['Repasser à l’envers', 'Iron inside out'], pas_rep_deco: ['Ne pas repasser les imprimés ni les ornements', 'Do not iron prints or embellishments'],
  vapeur: ['Défroisser à la vapeur', 'Steam to remove wrinkles'], pas_rep: ['Ne pas repasser', 'Do not iron'],
  sec_ok: ['Nettoyage à sec permis', 'Dry clean'], sec_seul: ['Nettoyage à sec seulement', 'Dry clean only'], pas_sec: ['Ne pas nettoyer à sec', 'Do not dry clean'],
  pas_assoupl: ['Ne pas utiliser d’assouplissant', 'Do not use fabric softener'], detacher: ['Détacher localement au besoin', 'Spot clean as needed'],
  ranger_plie: ['Ranger plié pour garder la forme', 'Store folded to keep its shape'],
};
const entretienLib = () => { const en = require('../langue').langueCourante() === 'en'; const o = {}; Object.keys(ENTRETIEN).forEach((k) => { o[k] = ENTRETIEN[k][en ? 1 : 0]; }); return o; };
const H = (s) => String(T(s)).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden;-webkit-font-smoothing:antialiased}
button{font:inherit;color:inherit}
.h{flex:0 0 auto;display:flex;align-items:center;gap:1.2rem;padding:1.05rem 1.5rem .95rem}
.h .ti{min-width:0}
.h h1{margin:0;font-size:1.18rem;font-weight:650;letter-spacing:-.01em}
.h .sous{margin:.1rem 0 0;font-size:.78rem;color:var(--tx3)}
.seg{margin-left:auto;display:inline-flex;padding:3px;border-radius:10px;background:var(--v04);border:1px solid var(--v07)}
.seg button{border:0;background:transparent;padding:.38rem .9rem;border-radius:7px;cursor:pointer;font-size:.8rem;color:var(--tx2);display:inline-flex;align-items:center;gap:.45rem}
.seg button.on{background:var(--f-carte);color:var(--tx);box-shadow:0 1px 2px rgba(0,0,0,.25)}
.seg .nb{min-width:1.25rem;padding:0 .35rem;border-radius:99px;background:var(--or);color:#1a1208;font-size:.68rem;font-weight:700;line-height:1.25rem;text-align:center}
.seg .nb:empty{display:none}
.ico{width:34px;height:34px;display:inline-grid;place-items:center;border-radius:9px;border:1px solid var(--v08);background:transparent;cursor:pointer;color:var(--tx2)}
.ico:hover{background:var(--v05);color:var(--tx)}
.ico.tourne svg{animation:tour 1s linear infinite}
@keyframes tour{to{transform:rotate(360deg)}}
.vue{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.vue[hidden]{display:none}
/* Barre d'outils : recherche + filtres */
.outils{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:0 1.5rem .85rem;flex-wrap:wrap}
.rech{position:relative;flex:0 1 17rem}
.rech input{width:100%;font:inherit;font-size:.8rem;color:var(--tx);background:var(--v04);border:1px solid var(--v07);border-radius:9px;padding:.45rem .7rem .45rem 2rem;outline:none}
.rech input:focus{border-color:var(--or);background:var(--v05)}
.rech svg{position:absolute;left:.65rem;top:50%;transform:translateY(-50%);color:var(--tx3)}
.puce{border:1px solid var(--v08);background:transparent;border-radius:99px;padding:.3rem .75rem;font-size:.76rem;color:var(--tx2);cursor:pointer;display:inline-flex;gap:.4rem;align-items:center}
.puce:hover{background:var(--v04)}
.puce.on{background:var(--tx);color:var(--f-page);border-color:var(--tx)}
.puce b{font-weight:700}   /* (2026-11-26) plus d opacite .7 : 4,01 de contraste la nuit (banc contrastes) */
.puce .pt{width:6px;height:6px;border-radius:50%;background:var(--tx-err)}
.tout{margin-left:auto;font-size:.76rem;color:var(--tx2);display:inline-flex;align-items:center;gap:.45rem;cursor:pointer;user-select:none}
/* Liste + détail */
.split{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(19rem,25rem) minmax(0,1fr);border-top:1px solid var(--v06)}
.liste{overflow-y:auto;border-right:1px solid var(--v06);padding:.35rem 0}
.liste::-webkit-scrollbar,.detail::-webkit-scrollbar,.hist::-webkit-scrollbar{width:8px}
.liste::-webkit-scrollbar-thumb,.detail::-webkit-scrollbar-thumb,.hist::-webkit-scrollbar-thumb{background:var(--v10);border-radius:8px}
.ligne{display:grid;grid-template-columns:auto 42px minmax(0,1fr) auto;gap:.75rem;align-items:center;padding:.55rem 1rem .55rem 1.5rem;cursor:pointer;position:relative}
.ligne:hover{background:var(--v03)}
.ligne.sel{background:var(--v05)}
.ligne.sel::before{content:'';position:absolute;left:0;top:.45rem;bottom:.45rem;width:3px;border-radius:0 3px 3px 0;background:var(--or)}
.vig{width:42px;height:42px;border-radius:9px;background:var(--v05) center/cover no-repeat;display:grid;place-items:center;color:var(--tx3);border:1px solid var(--v06)}
.ligne .tx{min-width:0}
.ligne .t{font-size:.84rem;font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ligne .s{font-size:.72rem;color:var(--tx3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.et{font-size:.66rem;font-weight:650;letter-spacing:.02em;padding:.14rem .5rem;border-radius:99px;white-space:nowrap}
.et.nouveau{background:rgba(74,222,128,.12);color:var(--tx-ok)}
.et.modifie{background:rgba(147,197,253,.12);color:var(--tx-bleu)}
.et.supprime{background:rgba(248,113,113,.12);color:var(--tx-err)}
.et.conflit{background:rgba(251,191,36,.14);color:var(--tx-att)}
.et.enligne{background:var(--v06);color:var(--tx2)}
.case{width:17px;height:17px;border-radius:5px;border:1.5px solid var(--v22);display:grid;place-items:center;background:transparent;cursor:pointer;padding:0}
.case.on{background:var(--or);border-color:var(--or);color:#1a1208}
.case svg{display:none}.case.on svg{display:block}
.case.mi{background:var(--or);border-color:var(--or)}
.case.mi{color:#1a1208}
.case.mi::after{content:'';width:8px;height:2px;background:currentColor;border-radius:2px}
/* (2026-11-25) Le flux : cartes (option A) ou liste compacte. */
.sy-aff{margin-left:auto;display:inline-flex;padding:2px;border-radius:9px;border:1px solid var(--v07);background:var(--v04)}
.sy-aff button{border:0;background:transparent;width:30px;height:26px;border-radius:7px;display:grid;place-items:center;color:var(--tx3);cursor:pointer}
.sy-aff button:hover{color:var(--tx)}
.sy-aff button.on{background:var(--f-carte);color:var(--tx);box-shadow:0 1px 2px rgba(0,0,0,.25)}
.sy-aff + .tout{margin-left:0}
.sy-flux{flex:1 1 auto;min-height:0;overflow:hidden;padding:1rem 1.5rem 1.5rem;display:flex;flex-direction:column;gap:.8rem;border-top:1px solid var(--v06)}
.sy-flux::-webkit-scrollbar{width:8px}.sy-flux::-webkit-scrollbar-thumb{background:var(--v10);border-radius:8px}
.sy-carte{border:1px solid var(--v08);border-radius:16px;background:var(--v02);padding:1rem 1.1rem;display:flex;flex-direction:column;gap:.85rem;transition:opacity .15s}
.sy-carte.conflit{border-color:rgba(251,191,36,.45)}
.sy-carte.sy-exclue,.sy-rang.sy-exclue .sy-tete{opacity:.5}
.sy-tete{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto auto auto;gap:.8rem;align-items:center}
.sy-carte .vig{width:48px;height:48px;border-radius:11px}
.sy-tete .tx{min-width:0}
.sy-tete .t{font-size:.9rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sy-tete .s{font-size:.74rem;color:var(--tx3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sy-case-vide{width:17px}
.sy-corps{display:flex;flex-direction:column;gap:.75rem}
.sy-tuiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(15rem,1fr));gap:.55rem}
.sy-tuile{border-radius:11px;background:var(--f-page);border:1px solid var(--v05);padding:.65rem .8rem;display:flex;flex-direction:column;gap:.35rem;min-width:0}
.sy-tuile.sy-large{grid-column:1/-1}
.sy-tuile.sy-tconf{border-color:rgba(251,191,36,.4)}
.sy-tuile.sy-trouve{border-color:var(--or);box-shadow:0 0 0 1px var(--or)}
.sy-tuile .n{font-size:.66rem;font-weight:650;color:var(--tx3);text-transform:uppercase;letter-spacing:.06em;display:flex;gap:.5rem;align-items:center}
.sy-tuile .v{font-size:.84rem;line-height:1.5;word-break:break-word;min-width:0}
.sy-avt{color:var(--tx3);text-decoration:line-through;text-decoration-color:var(--v30)}
.sy-avt .nul,.sy-avt .sy-pas,.sy-avt .kvs{display:inline-block;text-decoration:none}
.sy-apt{color:var(--tx);font-weight:550}
.sy-fl{color:var(--tx3);margin:0 .45rem}
.sy-long{white-space:pre-wrap}
.sy-long > div + div{margin-top:.35rem}
.sy-long del{color:var(--tx3);text-decoration:line-through;background:rgba(248,113,113,.10);border-radius:3px}
.sy-long ins{text-decoration:none;color:var(--tx);background:rgba(74,222,128,.16);border-radius:3px;padding:0 1px}
.sy-corps .choix{margin:0;display:flex;align-items:center;gap:.6rem 1rem;flex-wrap:wrap;padding:.7rem .85rem}
.sy-corps .choix .q{margin:0;font-size:.78rem}
.sy-corps .opts{display:flex;gap:.4rem;flex-wrap:wrap}
.sy-corps .opt{padding:.4rem .8rem;border-radius:99px;font-size:.78rem}
.sy-corps .opt.on{font-weight:600}
.sy-corps .actions-d{margin:0;justify-content:flex-end}
.sy-flux.sy-compact{gap:0;padding-top:.3rem}
.sy-rang{border-bottom:1px solid var(--v05)}
.sy-rang .sy-tete{padding:.45rem .5rem;cursor:pointer;border-radius:10px;gap:.7rem}
.sy-rang .sy-tete:hover{background:var(--v03)}
.sy-rang .vig{width:30px;height:30px;border-radius:8px}
.sy-rang .vig svg{width:14px;height:14px}
.sy-rang .sy-tete .t{font-size:.84rem}
.sy-rang .sy-tete .s{color:var(--tx2)}
.sy-rang .sy-tete .s b{font-weight:600;color:var(--tx2)}
.sy-mut{color:var(--tx3)}
.sy-rang .sy-corps{padding:.25rem .5rem 1rem 3.4rem}
.sy-chev{color:var(--tx3);transition:transform .2s;display:grid}
.sy-rang.sy-ouvert .sy-chev{transform:rotate(90deg)}
html.jour .sy-tuile{background:#ffffff}
.sy-foc{outline:2px solid var(--or);outline-offset:2px}
.sy-rang.sy-foc{outline-offset:-2px;border-radius:10px}
.sy-al{min-width:1.3rem;height:1.3rem;padding:0 .35rem;border-radius:99px;display:inline-grid;place-items:center;font-size:.66rem;font-weight:700;background:rgba(251,191,36,.16);color:var(--tx-att)}
html.jour .sy-al{color:#6e4f0c}
.sy-ctrl{display:flex;flex-wrap:wrap;gap:.35rem;align-items:center;font-size:.76rem;color:var(--tx2)}
.sy-ctrl b{font-weight:600;padding:.15rem .55rem;border-radius:99px;background:rgba(251,191,36,.12);color:var(--tx-att)}
html.jour .sy-ctrl b{color:#6e4f0c}
.sy-kbd{font-size:.68rem;color:var(--tx3);display:inline-flex;gap:.2rem;align-items:center;white-space:nowrap}
.sy-kbd kbd{font:inherit;font-size:.64rem;padding:.05rem .32rem;border-radius:5px;border:1px solid var(--v12);background:var(--v04);color:var(--tx2)}
.sy-f{display:flex;flex-direction:column;gap:.3rem;margin-top:.9rem;font-size:.78rem;color:var(--tx2)}
.sy-f i{font-style:normal;color:var(--tx3)}
.sy-f input{font:inherit;font-size:.84rem;color:var(--tx);background:var(--v04);border:1px solid var(--v10);border-radius:9px;padding:.5rem .7rem;outline:none}
.sy-f input:focus{border-color:var(--or)}
.sy-f small{font-size:.72rem;color:var(--tx3)}
.sy-f small[hidden],.sy-f input[hidden]{display:none}
.sy-quand{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap}
.sy-quand button{border:1px solid var(--v10);background:transparent;border-radius:99px;padding:.35rem .85rem;font-size:.78rem;cursor:pointer;color:var(--tx2)}
.sy-quand button.on{background:var(--tx);color:var(--f-page);border-color:var(--tx);font-weight:600}
.sy-quand input{flex:1 1 12rem;color-scheme:dark}
html.jour .sy-quand input{color-scheme:light}
.sy-ctl{margin-top:.9rem;padding:.7rem .8rem;border-radius:11px;background:rgba(251,191,36,.07);border:1px solid rgba(251,191,36,.25);font-size:.78rem;display:grid;gap:.3rem}
.sy-ctl b{color:var(--tx-att);font-weight:650}
html.jour .sy-ctl b{color:#6e4f0c}
.sy-ctl div{display:flex;gap:.6rem;justify-content:space-between}
.sy-ctl span{color:var(--tx);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sy-ctl em{font-style:normal;color:var(--tx2);text-align:right}
.sy-ok{margin-top:.9rem;font-size:.78rem;color:var(--tx-ok);display:flex;gap:.4rem;align-items:center}
.sy-fin{width:48px;height:48px;border-radius:50%;display:grid;place-items:center;margin-bottom:.8rem;background:rgba(74,222,128,.12);color:var(--tx-ok)}
.sy-fin svg{width:20px;height:20px}
html.jour .sy-fin{color:#1f6b3d}
.sy-pl-t{font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--tx3);margin:1.1rem 0 .1rem}
.sy-pl{display:flex;gap:.9rem;align-items:center;border:1px solid rgba(147,197,253,.28);border-radius:14px;margin:.6rem 0 0;padding:.8rem 1rem;background:rgba(147,197,253,.05)}
.sy-pl-i{flex:0 0 auto;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:rgba(147,197,253,.12);color:var(--tx-bleu)}
html.jour .sy-pl-i{color:#2a5794}
.sy-pl-x{flex:1 1 auto;min-width:0}
.sy-pl-x .q{font-size:.86rem;font-weight:600}
.sy-pl-x .w{font-size:.74rem;color:var(--tx3)}
.sy-hd{padding:.1rem 1rem .9rem}
.sy-ctx{display:flex;flex-wrap:wrap;gap:.25rem .9rem;margin-top:.45rem;padding-top:.45rem;border-top:1px dashed var(--v08);font-size:.74rem;color:var(--tx2)}
.sy-ctx em{font-style:normal;color:var(--tx3)}
.sy-ctx b{color:var(--tx);font-weight:600}
.sy-tuile.sy-ctxw{grid-column:span 2}
@media (max-width:760px){.sy-tuile.sy-ctxw{grid-column:1 / -1}}
.sy-plus{display:flex;justify-content:flex-start;margin-top:.2rem}
.sy-plus .btn{display:inline-flex;align-items:center;gap:.45rem;font-size:.76rem;padding:.4rem .8rem}
.sy-corps .sy-plus{margin-top:-.2rem}
.feuille.sy-large{width:min(60rem,94vw)}
.sy-fc-t .sy-quand{margin-top:.7rem}
.sy-fc{flex:1 1 auto;min-height:0;overflow-y:auto;padding:0 1.4rem 1rem;border-top:1px solid var(--v06)}
.sy-fc-l{display:grid;grid-template-columns:minmax(8rem,.7fr) minmax(0,1fr) minmax(0,1fr);gap:1rem;padding:.6rem 0;border-bottom:1px solid var(--v04);font-size:.8rem;align-items:start}
.sy-fc-l .n{font-size:.72rem;font-weight:650;color:var(--tx3);text-transform:uppercase;letter-spacing:.05em}
.sy-fc-l .n i{font-style:normal;text-transform:none;letter-spacing:0;font-weight:500;color:var(--tx3);border:1px solid var(--v10);border-radius:99px;padding:0 .4rem;margin-left:.3rem}
.sy-fc-l .a{color:var(--tx2);min-width:0;word-break:break-word;white-space:pre-wrap}
.sy-fc-l .b{color:var(--tx);min-width:0;word-break:break-word;white-space:pre-wrap}
.sy-fc-l.ch{background:rgba(var(--or-rgb),.06);margin:0 -.6rem;padding-left:.6rem;padding-right:.6rem;border-radius:8px}
.sy-fc-l.ch .n{color:var(--tx-or,var(--or))}
.sy-fc-l.ch .b{font-weight:600}
.sy-fc-h{position:sticky;top:0;background:var(--f-carte);z-index:1;font-size:.66rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx3);font-weight:650}
.sy-fc-l .pas,.sy-fc-l .kvs,.sy-fc-l .obs,.sy-fc-l .sy-pas{white-space:normal}
.sy-fc-k{display:block;font-size:.64rem;font-weight:500;text-transform:none;letter-spacing:0;color:var(--tx3);font-family:ui-monospace,Consolas,monospace}
.sy-brut{display:block;white-space:pre-wrap;font:.72rem/1.45 ui-monospace,Consolas,monospace;color:var(--tx2);max-height:16rem;overflow:auto}
.sy-hd .sy-tuiles{grid-template-columns:repeat(auto-fill,minmax(13rem,1fr))}
.sy-hd-att{font-size:.76rem;color:var(--tx3)}
.lot .el.annule + .sy-hd{opacity:.55}
/* (2026-12-28, sa capture : « la publication est à refaire, regarde l'espace perdu ») Une carte par page, 29 pages : les changements
   tiennent maintenant en VIGNETTES à gauche (ou en lignes), et celui qu'on choisit se lit en grand à droite. */
.sy-vol{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(0,1.35fr) minmax(21rem,1fr);border-top:1px solid var(--v06)}
.sy-vol.sy-seul{grid-template-columns:minmax(0,1fr)}
.sy-vg{min-width:0;min-height:0;display:flex;flex-direction:column}
.sy-vg .sy-flux{border-top:0;padding:.9rem 1.1rem .6rem 1.5rem}
.sy-vg .sy-flux.sy-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(9.2rem,1fr));gap:.7rem;align-content:start}
.sy-vg .sy-flux.sy-compact{padding-top:.5rem}
.sy-vg>.sz-pages{margin:0;padding:.45rem 1.1rem .5rem 1.5rem}
.sy-vc{position:relative;min-width:0;border:1px solid var(--v08);border-radius:13px;background:var(--v02);overflow:hidden;cursor:pointer}
.sy-vc:hover{border-color:var(--v22)}
.sy-vc.conflit{border-color:rgba(251,191,36,.45)}
.sy-vc .vig{width:100%;height:var(--sy-ph,7.2rem);border:0;border-radius:0}
.sy-vc .vig.sy-img-p{background-color:#fff;background-size:contain}
.sy-vc .vig svg{width:26px;height:26px}
.sy-vc .case{position:absolute;left:.5rem;top:.5rem;width:20px;height:20px;z-index:1}
.sy-vc .case:not(.on){background:var(--f-carte)}
.sy-vc .sy-vt{padding:.5rem .65rem .6rem}
.sy-vc .t{font-size:.82rem;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sy-vc .s{font-size:.74rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sy-vc .sy-vb{display:flex;align-items:center;gap:.35rem;margin-top:.35rem}
.sy-vc.sy-exclue .vig,.sy-vc.sy-exclue .sy-vt{opacity:.5}
.sy-vc.sy-foc{outline-offset:0}
.sy-rang.sy-foc .sy-tete{background:var(--v05)}
.sy-vd{min-width:0;min-height:0;display:flex;flex-direction:column;border-left:1px solid var(--v06);background:var(--v02)}
.sy-dh{flex:0 0 auto;display:flex;align-items:flex-start;gap:.7rem;padding:1rem 1.5rem .8rem 1.2rem}
.sy-dh .tx{flex:1 1 auto;min-width:0}
.sy-dh h2{margin:0;font-size:1.05rem;font-weight:650;line-height:1.3;color:var(--tx);overflow-wrap:anywhere}
.sy-dh .s{font-size:.78rem;color:var(--tx2);margin-top:.1rem}
.sy-dc{flex:1 1 auto;min-height:0;overflow-y:auto;padding:0 1.5rem 1rem 1.2rem}
.sy-dc::-webkit-scrollbar{width:8px}.sy-dc::-webkit-scrollbar-thumb{background:var(--v10);border-radius:8px}
.sy-dc .avert{margin:0}
.sy-dp{flex:0 0 auto;display:flex;align-items:center;justify-content:space-between;gap:.8rem;flex-wrap:wrap;padding:.65rem 1.5rem .65rem 1.2rem;border-top:1px solid var(--v06)}
.sy-dp .btn{display:inline-flex;align-items:center;gap:.45rem;font-size:.78rem;padding:.42rem .8rem}
.sy-faits{display:flex;flex-wrap:wrap;gap:.5rem 1.6rem}
.sy-faits span{display:flex;flex-direction:column;font-size:.95rem;font-weight:600}
.sy-faits em{font-style:normal;font-weight:500;font-size:.72rem;color:var(--tx2)}
.sy-gp{display:grid;grid-template-columns:repeat(auto-fill,minmax(8.5rem,1fr));gap:.6rem}
.sy-gp .ph{width:auto;height:auto;aspect-ratio:3/4;background-color:#fff;background-size:contain;border-radius:12px}
.sy-gp .ph:only-child{max-width:15rem}
/* Détail */
.detail{overflow-y:auto;padding:1.4rem 1.8rem 2rem}
.dt{display:flex;gap:1rem;align-items:center;margin-bottom:1.3rem}
.dt .vig{width:64px;height:64px;border-radius:12px}
.dt h2{margin:0;font-size:1.05rem;font-weight:650;letter-spacing:-.01em;color:var(--tx)}
.dt .k{font-size:.74rem;color:var(--tx3);margin-top:.15rem;display:flex;gap:.5rem;align-items:center}
.champ{padding:.9rem 0;border-top:1px solid var(--v06)}
.champ .n{font-size:.72rem;font-weight:650;color:var(--tx3);text-transform:uppercase;letter-spacing:.06em;margin-bottom:.5rem;display:flex;gap:.5rem;align-items:center}
.duo{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1rem}
.duo .c{font-size:.83rem;line-height:1.55;word-break:break-word;white-space:pre-wrap;min-width:0}
.duo .c small{display:block;font-size:.66rem;color:var(--tx3);margin-bottom:.25rem;text-transform:uppercase;letter-spacing:.06em;white-space:normal}
.duo .av{color:var(--tx2)}
.duo .ap{color:var(--tx)}
.duo .vide{color:var(--tx3);font-style:italic}
.nul{color:var(--tx3);font-style:italic}
.sy-pas{display:flex;flex-wrap:wrap;gap:.3rem;white-space:normal}
.sy-pa{display:inline-flex;align-items:center;gap:.35rem;font-size:.76rem;line-height:1.3;padding:.22rem .6rem;border-radius:999px;background:var(--v05);border:1px solid var(--v08)}
.sy-pa.plus,.ob.plus{border-color:var(--tx-ok);color:var(--tx)}
.sy-pa.moins,.ob.moins{opacity:.45;text-decoration:line-through}
.kvs{display:grid;gap:.45rem;white-space:normal}
.kv{display:grid;gap:.1rem}
.kk{font-size:.68rem;color:var(--tx3);letter-spacing:.02em}
.obs{display:grid;gap:.3rem;white-space:normal}
.ob{font-size:.8rem;padding:.3rem .55rem;border-radius:8px;background:var(--v05);border:1px solid var(--v06)}
.ph.mini{width:40px;height:40px;display:inline-block;vertical-align:middle}
.pastille{display:inline-block;width:.8rem;height:.8rem;border-radius:50%;margin-right:.35rem;vertical-align:-1px;border:1px solid var(--v08)}
.photos{display:flex;flex-wrap:wrap;gap:.45rem}
.ph{width:68px;height:68px;border-radius:9px;background:var(--v05) center/cover no-repeat;border:1px solid var(--v08);position:relative}
.ph.plus{box-shadow:0 0 0 2px var(--tx-ok)}
.sy-imgs{display:flex;flex-direction:column;gap:.45rem}
.sy-img{display:flex;align-items:center;gap:.55rem;min-width:0}
.sy-img .lib{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;font-weight:600;font-size:.82rem}
.sy-img .lib small{font-weight:500;color:var(--tx2)}
.sy-img .ph{width:112px;height:48px;flex:none}
.sy-ph-site{display:inline-grid;place-items:center;font-size:.68rem;color:var(--tx2);text-align:center}
.ph.moins{opacity:.35;filter:grayscale(1)}
/* (2026-11-28) Une LISTE se lit en éléments nommés : ajoutés, retirés, modifiés (champ par champ). */
.sy-dl{display:flex;flex-direction:column;gap:.55rem}
.sy-dl-n{font-weight:600;font-size:.84rem}
.sy-dl-g{display:flex;flex-direction:column;gap:.3rem}
.sy-dl-t{font-size:.66rem;font-weight:650;text-transform:uppercase;letter-spacing:.06em;color:var(--tx3)}
.sy-dl-its{display:flex;flex-wrap:wrap;gap:.3rem}
.sy-dl-it{display:inline-flex;align-items:center;gap:.4rem;font-size:.78rem;line-height:1.3;padding:.22rem .6rem;border-radius:999px;background:var(--v05);border:1px solid var(--v08);max-width:100%}
.sy-dl-it small{color:var(--tx2);font-size:.72rem}
.sy-dl-it .ph.mini{width:22px;height:22px;border-radius:5px}
.sy-dl-it.plus{border-color:var(--tx-ok)}
.sy-dl-it.moins{text-decoration:line-through;text-decoration-color:var(--v30);color:var(--tx2)}
.sy-dl-m{border-left:2px solid var(--v10);padding:.1rem 0 .1rem .6rem;display:flex;flex-direction:column;gap:.2rem;font-size:.8rem}
.sy-dl-m > b{font-weight:600}
.sy-dl-c{display:flex;flex-wrap:wrap;gap:.1rem .4rem;align-items:baseline}
.sy-dl-c .kk{min-width:6rem}
.sy-tech{color:var(--tx3);font-style:italic;font-size:.8rem}
.sy-ctrl-a{display:flex;flex-direction:column;gap:.2rem;font-size:.76rem;color:var(--tx2);margin-top:.2rem;flex-basis:100%}
.avert{margin:0 0 1rem;padding:.65rem .85rem;border-radius:10px;background:rgba(251,191,36,.08);border:1px solid rgba(251,191,36,.22);color:var(--tx-att);font-size:.78rem}
.choix{margin:1.2rem 0 0;padding:1rem;border-radius:12px;background:var(--v03);border:1px solid var(--v07)}
.choix .q{font-size:.8rem;font-weight:600;margin-bottom:.6rem}
.opts{display:grid;gap:.4rem}
.opt{display:flex;gap:.65rem;align-items:flex-start;text-align:left;border:1px solid var(--v08);background:transparent;border-radius:10px;padding:.6rem .75rem;cursor:pointer;font-size:.8rem;color:var(--tx2)}
.opt:hover{background:var(--v03)}
.opt.on{border-color:var(--or);color:var(--tx);background:rgba(var(--or-rgb),.08)}
.opt .r{flex:0 0 auto;width:15px;height:15px;border-radius:50%;border:1.5px solid var(--v30);margin-top:.15rem}
.opt.on .r{border:4.5px solid var(--or)}
.opt b{display:block;color:var(--tx);font-weight:600;font-size:.8rem}
.lien{border:0;background:transparent;color:var(--tx3);font-size:.76rem;cursor:pointer;padding:.3rem 0;text-decoration:underline;text-underline-offset:3px}
.lien:hover{color:var(--tx-err2)}
.actions-d{margin-top:1.4rem;display:flex;gap:1rem;align-items:center}
/* Pied : la publication */
.pied{flex:0 0 auto;display:flex;align-items:center;gap:1rem;padding:.8rem 1.5rem;border-top:1px solid var(--v06);background:var(--f-pied)}
.pied .r{font-size:.8rem;color:var(--tx2);flex:1 1 auto;min-width:0}
.pied .r b{color:var(--tx)}
.msg{font-size:.76rem;color:var(--tx3)}
#msg{position:fixed;left:50%;bottom:4.7rem;transform:translateX(-50%);z-index:30;max-width:min(36rem,90vw);padding:.55rem .95rem;border-radius:10px;
  background:var(--f-carte);border:1px solid var(--v10);box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:.8rem;color:var(--tx)}
#msg:empty{display:none}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
/* (2026-12-02, sa capture : « je n'aime pas ce genre de loading en jaune ») l'analyse en cours : un petit anneau et un texte sobre */
.charge{display:inline-flex;align-items:center;gap:.6rem;font-size:.8rem;color:var(--tx3)}
.charge .rd{width:14px;height:14px;border-radius:50%;border:2px solid var(--v08);border-top-color:var(--or);animation:tour .9s linear infinite;flex:0 0 auto}
.charge #chrono{opacity:.65;font-variant-numeric:tabular-nums}
.btn{border:1px solid var(--v12);background:var(--v04);border-radius:10px;padding:.55rem 1rem;font-size:.82rem;cursor:pointer}
.btn:hover:not(:disabled){background:var(--v08)}
.btn.pri{background:var(--or);border-color:var(--or);color:#1a1208;font-weight:650;padding:.62rem 1.3rem;display:inline-flex;gap:.5rem;align-items:center}
.btn.pri:hover:not(:disabled){background:var(--or-clair)}
.btn:disabled{opacity:.4;cursor:default}
.btn.dgr{color:var(--tx-err2);border-color:rgba(248,113,113,.35);background:transparent}
/* États */
.etat{flex:1 1 auto;display:grid;place-items:center;text-align:center;padding:2rem}
.etat .in{max-width:26rem}
.etat .rond{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;margin:0 auto 1.1rem;background:var(--v05);color:var(--tx2)}
.etat .rond.ok{background:rgba(74,222,128,.1);color:var(--tx-ok)}
.etat .rond.err{background:var(--v05);color:var(--tx-err)}
html.jour .etat .rond.err{color:#8f2f2f}
html.jour .etat .rond.ok{color:#226b3c}
/* Les étiquettes en mode jour : la teinte gardée, assombrie juste assez sur leur fond pâle. */
html.jour .et.nouveau{color:#226b3c}html.jour .et.modifie{color:#2a5794}html.jour .et.supprime{color:#8f2f2f}html.jour .et.conflit{color:#6e4f0c}html.jour .avert{color:#6e4f0c}
.etat h3{margin:0 0 .35rem;font-size:1rem;font-weight:650}
.etat p{margin:0 0 1rem;font-size:.82rem;color:var(--tx2);line-height:1.6}
.squel{padding:.6rem 1.5rem}
.squel i{display:block;height:44px;border-radius:10px;margin:.5rem 0;background:linear-gradient(90deg,var(--v04),var(--v07),var(--v04));background-size:200% 100%;animation:luit 1.4s ease-in-out infinite}
@keyframes luit{to{background-position:-200% 0}}
/* Publication en cours */
.voile{position:fixed;inset:0;background:rgba(5,9,16,.62);backdrop-filter:blur(3px);display:grid;place-items:center;z-index:20}
.voile[hidden]{display:none}
.feuille{width:min(34rem,92vw);max-height:84vh;display:flex;flex-direction:column;background:var(--f-carte);border:1px solid var(--v10);border-radius:16px;box-shadow:0 24px 60px rgba(0,0,0,.45);overflow:hidden}
.feuille .fh{padding:1.3rem 1.4rem .9rem}
.feuille h3{margin:0 0 .25rem;font-size:1.02rem;font-weight:650}
.feuille p{margin:0;font-size:.8rem;color:var(--tx2);line-height:1.6}
.prog{height:6px;border-radius:99px;background:var(--v06);overflow:hidden;margin:1rem 0 0}
.prog i{display:block;height:100%;width:0;background:var(--or);border-radius:99px;transition:width .35s ease}
/* (2026-12-31, sa capture : « tu dois retirer le scroll ici ») Dix lignes au plus, qui montent d elles-memes avec l article en cours. */
.suivi{position:relative;flex:0 0 auto;overflow:hidden;max-height:288px;margin:.35rem 1.4rem .9rem}
.fh:has(+ .suivi){border-bottom:1px solid var(--v06)}
.suivi[hidden]{display:none}
.suivi:not(.bilan)>div{height:28px;box-sizing:border-box;white-space:nowrap}
.suivi:not(.bilan)>div>span:last-child{min-width:0;overflow:hidden;text-overflow:ellipsis}
.suivi.bilan{max-height:none}
.suivi div{display:flex;gap:.6rem;align-items:center;font-size:.78rem;padding:.35rem 0;color:var(--tx2)}
.suivi .st{width:16px;flex:0 0 auto;display:grid;place-items:center}
.suivi .ok .st{color:var(--tx-ok)}.suivi .ko .st{color:var(--tx-err)}.suivi .ko{color:var(--tx-err2)}
.suivi .en .st i{width:10px;height:10px;border-radius:50%;border:2px solid var(--v22);border-top-color:var(--or);animation:tour .8s linear infinite}
.feuille .ff{padding:.9rem 1.4rem;border-top:1px solid var(--v06);display:flex;gap:.6rem;justify-content:flex-end}
/* Historique */
.hist{flex:1 1 auto;overflow-y:auto;padding:.2rem 1.5rem 1.5rem;border-top:1px solid var(--v06)}
.lot{border:1px solid var(--v07);border-radius:14px;margin:.9rem 0 0;overflow:hidden;background:var(--v02)}
.lot .lt{display:flex;gap:1rem;align-items:center;padding:.85rem 1rem;cursor:pointer}
.lot .lt:hover{background:var(--v03)}
.lot .lt .q{font-size:.86rem;font-weight:600}
.lot .lt .w{font-size:.74rem;color:var(--tx3)}
.lot .lt .chev{margin-left:auto;color:var(--tx3);transition:transform .2s}
.lot.ouvert .chev{transform:rotate(90deg)}
.lot .li{display:none;border-top:1px solid var(--v06)}
.lot.ouvert .li{display:block}
.lot .el{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:.8rem;align-items:center;padding:.5rem 1rem;font-size:.8rem}
.lot .el + .el{border-top:1px solid var(--v04)}
.lot .el .x{color:var(--tx3);font-size:.72rem}
.lot .el.annule .t{text-decoration:line-through;color:var(--tx3)}
.lot .bas{display:flex;justify-content:flex-end;padding:.6rem 1rem;border-top:1px solid var(--v06)}
.mini{border:1px solid var(--v10);background:transparent;border-radius:8px;padding:.25rem .6rem;font-size:.72rem;cursor:pointer;color:var(--tx2)}
.mini:hover:not(:disabled){background:var(--v06);color:var(--tx)}
`;

function pageSynchro() {
  const ENT_LIB = entretienLib();
  return `${TETE()}
<title>${H('Publication — Administration Sandriza')}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<header class="h">
  <div class="ti"><h1>${H('Publication')}</h1><p class="sous" id="sous">${H('Boutique préparée → boutique en ligne')}</p></div>
  <div class="seg" role="tablist" aria-label="${H('Vues')}">
    <button type="button" class="on" data-vue="pub" role="tab" aria-selected="true">${H('À publier')}<span class="nb" id="nb"></span></button>
    <button type="button" data-vue="hist" role="tab" aria-selected="false">${H('Historique')}</button>
  </div>
  <button type="button" class="ico" id="rafr" title="${H('Relancer l’analyse')}" aria-label="${H('Relancer l’analyse')}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg></button>
</header>
<section class="vue" id="v-pub"></section>
<section class="vue" id="v-hist" hidden></section>
<div class="msg" id="msg" role="status" aria-live="polite"></div>
<div class="voile" id="voile" hidden><div class="feuille" role="dialog" aria-modal="true" id="feuille"></div></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_MESURES()}
  var vPub = document.getElementById('v-pub'), vHist = document.getElementById('v-hist');
  var R = null, ERR = null, LECTURE = false, T0 = 0, MINUT = null;
  var SEL = {}, CHOIX = {}, ACTIF = null, FILTRE = 'tout', RECH = '', HI = null, OUVERTS = {};
  /* (2026-11-25) Sa demande : l'option A de la maquette (« A est parfait ») + « un affichage liste plus compacte »
     + « une recherche intégrée dans les changements ». AFF : 'cartes' (une carte par élément, l'avant → après de chaque
     champ) ou 'liste' (une ligne par élément, qui se déplie). Le choix est retenu sur ce poste. */
  var AFF = 'cartes', FOC = null, PL = null, NOMS = {}, DET = {}, FINI = false;
  try { if (localStorage.getItem('sz-synchro-aff') === 'liste') AFF = 'liste'; } catch (e) {}

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function appeler(op, args){
    var p; try { p = P.appeler.apply(P, [op].concat(args || [])); } catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; }).catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }
  /* (2026-11-28, sa demande : chaque message dit CE QUI S EST PASSE et QUOI FAIRE) Chaque code que le serveur ou le
     pont peut rendre a sa phrase ; un code inconnu reste lisible et se signale. */
  var MOTIFS = {
    depuis_la_production: '${T("Publication offerte dans l’application de production seulement.")}',
    session: '${T("Aucune session ouverte : connectez-vous dans la fenêtre principale, puis relancez l’analyse.")}',
    droit: '${T("La publication est réservée aux administrateurs généraux : demandez à l’un d’eux de publier ces changements.")}',
    jamais_copie: '${T("Copie initiale requise (Configuration › Base de données).")}',
    jeton_test_absent: '${T("Accès à la boutique préparée non configuré.")}',
    change_depuis_analyse: '${T("Élément modifié depuis l’analyse. Relancez-la.")}',
    modifie_depuis: '${T("Annulation impossible : élément modifié depuis cette publication.")}',
    production_occupee: '${T("Boutique en cours de modification. Réessayez.")}',
    deja_annule: '${T("Cet envoi est déjà annulé : il n’y a rien d’autre à faire.")}',
    quand_passe: '${T("Choisissez une date et une heure à venir (dans plus d’une minute).")}',
    quand_loin: '${T("Une publication se planifie au plus 90 jours à l’avance : choisissez une date plus proche.")}',
    deja_partie: '${T("Publication déjà effectuée ou annulée.")}',
    limite: '${T("Limite de requêtes atteinte. Réessayez dans une minute.")}',
    delai: '${T("Fenêtre principale indisponible. Actualisez-la (Ctrl+R).")}',
    pont_indisponible: '${T("Fenêtre principale indisponible. Actualisez-la (Ctrl+R).")}',
    indisponible: '${T("Chargement en cours. Réessayez.")}',
    echec: '${T("Échec de la connexion. Réessayez.")}',
    bad_params: '${T("Échec de l’opération. Relancez l’analyse.")}',
    base_test_injoignable: '${T("Boutique indisponible. Réessayez plus tard.")}',
    production_illisible: '${T("Boutique indisponible. Réessayez plus tard.")}',
    lecture_impossible: '${T("Boutique en cours de modification. Réessayez.")}',
    choix_refuse: '${T("Choisissez la version en ligne ou la version préparée.")}',
    cle_refusee: '${T("Réglage enregistré directement en ligne, sans publication.")}',
    ecriture_prod_refusee: '${T("Échec de l’opération. Relancez l’analyse.")}',
    ecriture_test_refusee: '${T("Échec de l’opération. Relancez l’analyse.")}',
    ugs_double: '${T("UGS déjà utilisée en ligne. Modifiez-la, puis publiez.")}',
    introuvable: '${T("Cet envoi n’existe plus dans l’historique : rechargez l’historique.")}',
    etape_inconnue: '${T("Mise à jour de l’application requise.")}'
  };
  function motif(r){ var m = r && r.motif; return MOTIFS[m] || ('${T("Erreur inattendue")}' + (m ? ' (' + esc(m) + ')' : '') + ' : ' + '${T("réessayez ; si cela se répète, notez ce code et signalez-le.")}'); }

  /* ── Les mots ── */
  var CHAMPS = { name: '${T("Nom")}', price: '${T("Prix")}', salePrice: '${T("Prix soldé")}', compareAtPrice: '${T("Prix barré")}', cost: '${T("Coût")}',
    description: '${T("Description")}', images: '${T("Photos")}', image: '${T("Photo principale")}', additionalImages: '${T("Autres photos")}', photoDos: '${T("Photo du dos")}',
    category: '${T("Catégorie")}', sizes: '${T("Tailles")}', colors: '${T("Couleurs")}', tags: '${T("Étiquettes")}', sku: '${T("UGS")}', active: '${T("Active")}',
    actif: '${T("Activée")}', paliers: '${T("Paliers")}', envois: '${T("Dates d’envoi")}', entente: '${T("Entente")}', livraisonIncluse: '${T("Livraison incluse")}',
    delaiInscriptionJ: '${T("Délai d’inscription (jours)")}', renouvAvantJ: '${T("Renouvellement (jours avant)")}', graceJ: '${T("Grâce (jours)")}',
    reflexionJ: '${T("Réflexion (jours)")}', avisPrelevementJ: '${T("Avis avant prélèvement (jours)")}', avisRenouvJ: '${T("Avis de renouvellement (jours)")}',
    reportsParAn: '${T("Reports par année")}',
    visible: '${T("Visible")}', featured: '${T("En vedette")}', brand: '${T("Marque")}', material: '${T("Matière")}', '(fiche)': '${T("Fiche entière")}', '(valeur)': '${T("Ancienne → nouvelle valeur")}',
    entretien: '${T("Entretien")}', genre: '${T("Genre")}', ageGroup: '${T("Groupe d’âge")}', style: '${T("Style")}', sizeGuideId: '${T("Guide des tailles")}',
    tag: '${T("Étiquette")}', supplierId: '${T("Fournisseur")}', ajustement: '${T("Ajustement")}', acquisitionCost: '${T("Coût d’acquisition")}', weight: '${T("Poids")}',
    lowStock: '${T("Seuil de stock bas")}', buyMaxClient: '${T("Achat maximal par client")}', regime: '${T("Régime fiscal")}', retours: '${T("Retours")}',
    accesAnticipe: '${T("Accès anticipé")}', publieLe: '${T("Publié le")}', anticipeExclu: '${T("Publication directe")}', precommande: '${T("Précommande")}',
    secondeMain: '${T("Seconde main")}', belowCost: '${T("Sous le coût")}', belowCostReason: '${T("Raison du prix sous le coût")}', photoFibre: '${T("Photo de la fibre")}',
    cabineVues: '${T("Vues de la cabine")}', cabineType: '${T("Type de haut (cabine)")}', mesuresVetement: '${T("Mesures du vêtement")}', ensemble: '${T("Ensemble")}', colorVariants: '${T("Photos par couleur")}',
    stock: '${T("Stock")}', stockLoc: '${T("Emplacements")}', mannequin: '${T("Mannequin")}', video: '${T("Vidéo")}', vue360: '${T("Vue 360°")}', composition: '${T("Composition")}' };
  /* Les sous-clés des valeurs structurées ; une clé absente d'ici s'écrit en mots (« buyMax » donne « Buy max »). */
  var SOUS = { autre: '${T("Autre consigne")}', codes: '${T("Consignes")}', composition: '${T("Composition")}', actif: '${T("Active")}', date: '${T("Date")}',
    max: '${T("Plafond")}', etat: '${T("État")}', texte: '${T("Texte")}', titre: '${T("Titre")}', lien: '${T("Lien")}', couleur: '${T("Couleur")}',
    accent: '${T("Accent")}', fibre: '${T("Fibre")}', pct: '%', nom: '${T("Nom")}', name: '${T("Nom")}', prix: '${T("Prix")}', debut: '${T("Début")}', fin: '${T("Fin")}',
    coupees: '${T("Occasions coupées")}', decalages: '${T("Dates déplacées")}', du: '${T("Début")}', au: '${T("Fin")}',
    occ: '${T("Occasions")}', produits: '${T("Pièces")}', categories: '${T("Catégories")}', offres: '${T("Offres")}', on: '${T("Active")}' };
  /* (2026-11-28) LES CHAMPS DES RÉGLAGES DE LA BOUTIQUE, en mots (un nom de champ absent d ici s écrit en mots par motCle). */
  var CHAMPS_CFG = { tagline: '${T("Slogan")}', address: '${T("Adresse")}', addressEN: '${T("Adresse (anglais)")}', email: '${T("Courriel")}', phone: '${T("Téléphone")}', tps: '${T("Numéro de TPS")}', tvq: '${T("Numéro de TVQ")}', templates: '${T("Modèles")}', assignments: '${T("Modèle utilisé par chaque courriel")}', headerBgFrom: '${T("Dégradé de l’en-tête (début)")}', headerBgTo: '${T("Dégradé de l’en-tête (fin)")}', footerBg: '${T("Fond du pied du courriel")}', footerTextColor: '${T("Texte du pied du courriel")}', headerSubtitle: '${T("Sous-titre de l’en-tête")}', animated: '${T("Animation")}', gifBanner: '${T("Bannière animée")}', logoSz: '${T("Logo Sz")}', orderConfirmation: '${T("Confirmation de commande")}', shipping: '${T("Avis d’expédition")}', delivery: '${T("Avis de livraison")}', welcomeOffer: '${T("Offre de bienvenue")}', giftCard: '${T("Carte-cadeau")}', chatOffline: '${T("Clavardage hors ligne")}', passwordReset: '${T("Réinitialisation du mot de passe")}', chains: '${T("Chaînes automatiques")}', supportTicket: '${T("Demande de soutien")}', freeThreshold: '${T("Livraison gratuite dès (Canada)")}', freeThresholdIntl: '${T("Livraison gratuite dès (international)")}', shippingCost: '${T("Frais de livraison")}', priorityCost: '${T("Livraison prioritaire")}', international: '${T("Livraison internationale")}', exclus: '${T("Pays et États exclus")}', kg: '${T("Poids de référence")}', canada: '${T("Taxes par province")}', lastReviewed: '${T("Dernière révision")}', rate: '${T("Taux")}', remitTo: '${T("Versée à")}', code: '${T("Code")}', intervalSec: '${T("Délai entre les messages")}', street: '${T("Rue")}', city: '${T("Ville")}', province: '${T("Province")}', postal: '${T("Code postal")}', country: '${T("Pays")}', windowDays: '${T("Délai de retour")}', splitRefundEnabled: '${T("Remboursement partagé")}', ajustementSeuil: '${T("Seuil d’ajustement")}', bonusCreditPct: '${T("Bonus en crédit")}', reprise: '${T("Reprise des vêtements")}', pctMax: '${T("Pourcentage maximal")}', conditions: '${T("Conditions")}', conditionsEN: '${T("Conditions (anglais)")}', titreEN: '${T("Titre (anglais)")}', texteEN: '${T("Texte (anglais)")}', anticipeAuto: '${T("Accès anticipé automatique")}', anticipeHeures: '${T("Durée de l’accès anticipé")}', seuil: '${T("Seuil de dépenses (12 mois)")}', avantages: '${T("Avantages")}', livraisonGratuite: '${T("Livraison gratuite")}', bonusPointsPct: '${T("Bonus de points")}', nomEN: '${T("Nom (anglais)")}', montantAmie: '${T("Montant offert à l’amie")}', montantMarraine: '${T("Montant offert à la marraine")}', minimumCommande: '${T("Commande minimale")}', delaiJours: '${T("Délai")}', rabaisPct: '${T("Rabais")}', validiteJours: '${T("Validité")}', types: '${T("Types de vêtements")}', superpositions: '${T("Superpositions permises")}', fond: '${T("Fond")}', fonds: '${T("Fonds programmés")}', textes: '${T("Textes")}', titreFr: '${T("Titre (français)")}', titreEn: '${T("Titre (anglais)")}', sousFr: '${T("Sous-titre (français)")}', sousEn: '${T("Sous-titre (anglais)")}', promo: '${T("Promotion")}', angles: '${T("Vues du mannequin")}', prixSaison: '${T("Prix par saison")}', prixAnnuel: '${T("Prix annuel")}', valeurVisee: '${T("Valeur visée")}', morceaux: '${T("Morceaux")}', vedette: '${T("En vedette")}', catKey: '${T("Clé de catégorie")}', color: '${T("Couleur")}', aiColorGen: '${T("Couleurs par IA")}', photoMode: '${T("Mode photo")}', nameEN: '${T("Nom (anglais)")}', genres: '${T("Genres")}', ageGroups: '${T("Groupes d’âge")}', styles: '${T("Styles")}', customColors: '${T("Couleurs personnalisées")}', colorCodes: '${T("Codes de couleur")}', labels: '${T("Étiquettes")}', lowStockDefault: '${T("Seuil de stock bas")}', lowStockShow: '${T("Afficher le stock bas dès")}', buyMax: '${T("Achat maximal")}', hotMinSales: '${T("Ventes pour être « populaire »")}', ref: '${T("Référence")}', categorie: '${T("Catégorie")}', base: '${T("Base")}', tailleBase: '${T("Taille de base")}', tailles: '${T("Tailles")}', options: '${T("Options")}', tableau: '${T("Tableau des mesures")}', aisances: '${T("Aisances")}', notes: '${T("Notes")}', produitId: '${T("Produit lié")}', pieces: '${T("Pièces du patron")}', assemblages: '${T("Assemblages")}', motif: '${T("Motif")}', design3d: '${T("Modèle 3D")}', photo3d: '${T("Photo 3D")}', planche: '${T("Planche")}', collection: '${T("Collection")}', saisons: '${T("Vidéos des saisons")}', budgetJour: '${T("Budget par jour")}', quotaMembre: '${T("Recherches par membre")}', quotaVisiteur: '${T("Recherches par visiteuse")}', season: '${T("Saison")}', year: '${T("Année")}', coverImage: '${T("Image de couverture")}', productIds: '${T("Produits")}', lancement: '${T("Lancement")}', anticipe: '${T("Accès anticipé")}', descriptionEN: '${T("Description (anglais)")}', title: '${T("Titre")}', titleEN: '${T("Titre (anglais)")}', subtitle: '${T("Sous-titre")}', subtitleEN: '${T("Sous-titre (anglais)")}', footerLabel: '${T("Libellé dans le pied de page")}', footerVisible: '${T("Visible dans le pied de page")}', content: '${T("Contenu")}', contentEN: '${T("Contenu (anglais)")}', publie: '${T("Publiée")}', slug: '${T("Adresse de la page")}', label: '${T("Libellé")}', labelEN: '${T("Libellé (anglais)")}', order: '${T("Position")}', href: '${T("Lien")}', fixed: '${T("Fixe")}', mega: '${T("Méga-menu")}', children: '${T("Sous-menus")}', columns: '${T("Colonnes")}', items: '${T("Liens")}', eyebrow: '${T("Surtitre")}', ctaText: '${T("Texte du bouton")}', ctaHref: '${T("Lien du bouton")}', slides: '${T("Diapositives")}', sliderEffect: '${T("Effet du diaporama")}', sliderInterval: '${T("Délai du diaporama")}', sliderAutoplay: '${T("Défilement automatique")}', gradient: '${T("Dégradé")}', overlay: '${T("Voile")}', cta1Text: '${T("Texte du 1er bouton")}', cta1Href: '${T("Lien du 1er bouton")}', cta2Text: '${T("Texte du 2e bouton")}', cta2Href: '${T("Lien du 2e bouton")}', enabled: '${T("Activation")}', maxItems: '${T("Nombre maximal")}', priority: '${T("Priorité")}', displayOn: '${T("Affiché sur")}', config: '${T("Paramètres")}', r: '${T("Réglages de la recette")}', voie: '${T("Voie")}', preset: '${T("Préréglage")}', modele: '${T("Modèle")}', pose: '${T("Pose")}', retentionMonths: '${T("Conservation des demandes")}', mode: '${T("Mode")}', jeux: '${T("Jeux d’identifiants")}', apiKey: '${T("Clé d’API")}', fromEmail: '${T("Adresse d’envoi")}', fromName: '${T("Nom d’envoi")}', replyTo: '${T("Adresse de réponse")}', companyName: '${T("Entreprise")}', companyAddress: '${T("Adresse de l’entreprise")}', websiteUrl: '${T("Site web")}', fromEmailTransactional: '${T("Adresse d’envoi (transactionnel)")}', fromNameTransactional: '${T("Nom d’envoi (transactionnel)")}', testEmail: '${T("Courriel d’essai")}', testTel: '${T("Téléphone d’essai")}', testMode: '${T("Mode essai")}', cta: '${T("Texte du bouton")}', legal: '${T("Mentions légales")}', imageUrl: '${T("Image")}', discountValue: '${T("Valeur du rabais")}', mensuel: '${T("Plafond mensuel")}', reference: '${T("Référence")}', lieuId: '${T("Lieu")}', casier: '${T("Casier")}', section: '${T("Section")}', discountType: '${T("Type de rabais")}', startDate: '${T("Début")}', endDate: '${T("Fin")}', bogoBuyQty: '${T("Quantité achetée")}', bogoFreeQty: '${T("Quantité offerte")}', tiers: '${T("Paliers de rabais")}', percent: '${T("Pourcentage")}', appliesTo: '${T("S’applique à")}', categories: '${T("Catégories")}', perCustomer: '${T("Une fois par client")}', bannerMessage: '${T("Message de la bannière")}', bannerMessageEN: '${T("Message de la bannière (anglais)")}', bannerBgColor: '${T("Fond de la bannière")}', bannerTextColor: '${T("Texte de la bannière")}', bannerCtaText: '${T("Bouton de la bannière")}', bannerCtaUrl: '${T("Lien de la bannière")}', showBanner: '${T("Bannière affichée")}', pageTitre: '${T("Titre de la page promo")}', pageSous: '${T("Sous-titre de la page promo")}', message: '${T("Message")}', messageEN: '${T("Message (anglais)")}', bgColor: '${T("Couleur de fond")}', textColor: '${T("Couleur du texte")}', ctaUrl: '${T("Lien du bouton")}', badgeText: '${T("Texte de la pastille")}', badgeColor: '${T("Couleur de la pastille")}', autoExpirePerProduct: '${T("Expiration par produit")}', autoExpireDays: '${T("Expiration après")}', headers: '${T("En-têtes")}', rows: '${T("Lignes")}', type: '${T("Type")}', version: '${T("Version")}', m: '${T("Mois")}', j: '${T("Jour")}', qty: '${T("Quantité")}', nameFr: '${T("Nom (français)")}', lienEN: '${T("Lien (anglais)")}', video: '${T("Vidéo")}', poster: '${T("Image d’attente")}', cx: '${T("Cadrage")}', misEnVenteLe: '${T("Mis en vente le")}', finalSale: '${T("Vente finale")}', liquidation: '${T("Liquidation")}', noReturn: '${T("Non retournable")}', emoji: '${T("Émoji")}', colorHex: '${T("Couleur (code)")}', lowStockVar: '${T("Seuil de stock bas par variante")}', intl: '${T("International")}' };
  Object.keys(CHAMPS_CFG).forEach(function(c){ if (!CHAMPS[c]) CHAMPS[c] = CHAMPS_CFG[c]; });
  var SOUS_CFG = { QC: '${T("Québec")}', ON: '${T("Ontario")}', BC: '${T("Colombie-Britannique")}', AB: '${T("Alberta")}', MB: '${T("Manitoba")}', SK: '${T("Saskatchewan")}', NS: '${T("Nouvelle-Écosse")}', NB: '${T("Nouveau-Brunswick")}', NL: '${T("Terre-Neuve-et-Labrador")}', PE: '${T("Île-du-Prince-Édouard")}', NT: '${T("Territoires du Nord-Ouest")}', NU: '${T("Nunavut")}', YT: '${T("Yukon")}', CA: '${T("Canada")}', US: '${T("États-Unis")}', _: '${T("Ailleurs (prix de repli)")}', 'postes-canada': '${T("Postes Canada")}', order_confirm: '${T("Confirmation de commande")}', return: '${T("Retour")}', back_in_stock: '${T("Retour en stock")}', gift_card: '${T("Carte-cadeau")}', noel: '${T("Noël")}', apres: '${T("Après-Fêtes")}', valentin: '${T("Saint-Valentin")}', paques: '${T("Pâques")}', fete: '${T("Fête nationale")}', halloween: '${T("Halloween")}', black: '${T("Vendredi fou")}', cyber: '${T("Cyberlundi")}', printemps: '${T("Printemps")}', ete: '${T("Été")}', automne: '${T("Automne")}', hiver: '${T("Hiver")}', fedex: 'FedEx', purolator: 'Purolator', intelcom: 'Intelcom', eshipper: 'eShipper', ups: 'UPS', canpar: 'Canpar' };
  Object.keys(SOUS_CFG).forEach(function(c){ if (!SOUS[c]) SOUS[c] = SOUS_CFG[c]; });
  /* Les VALEURS codées, en mots : par nom de champ (VALEURS), et par réglage quand la valeur est le réglage entier (FMT, plus bas). */
  var VALEURS = { type: { discount: '${T("Rabais")}', announcement: '${T("Annonce")}', badge: '${T("Pastille")}' }, discountType: { percent: '${T("Pourcentage")}', fixed: '${T("Montant fixe")}', bogo: '${T("Achetez-en, obtenez-en")}', tiered: '${T("Par paliers")}', ensemble: '${T("Prix d’ensemble")}' }, appliesTo: { all: '${T("Toute la boutique")}', category: '${T("Catégories choisies")}', products: '${T("Produits choisis")}' }, mode: { sandbox: '${T("Bac à sable (essai)")}', production: '${T("Production")}' }, displayOn: { product: '${T("Fiche produit")}', cart: '${T("Panier")}', home: '${T("Accueil")}' }, coupees: { noel: '${T("Noël")}', apres: '${T("Après-Fêtes")}', valentin: '${T("Saint-Valentin")}', paques: '${T("Pâques")}', fete: '${T("Fête nationale")}', halloween: '${T("Halloween")}', black: '${T("Vendredi fou")}', cyber: '${T("Cyberlundi")}', hiver: '${T("Hiver")}', printemps: '${T("Printemps")}', proches: '${T("Fêtes des mères et des pères")}', ete: '${T("Été")}', rentree: '${T("Rentrée")}', automne: '${T("Automne")}' } };
  /* La lecture propre à un réglage : argent partout (liv_minimums), taux en fraction (tax_rules), pourcentage (nl_offer)… */
  var FMT = { liv_minimums: { '*': 'argent', kg: 'kg' }, tax_rules: { rate: 'fraction' }, nl_offer: { discountValue: 'pct' }, promo_bar_cfg: { intervalSec: 's' },
    paliers_cfg: { anticipeHeures: 'h' }, support_cfg: { retentionMonths: 'mois' }, cabine_reglages: { debut: 'date', fin: 'date' }, bs_reglages: { delaiInscriptionJ: 'j', renouvAvantJ: 'j', graceJ: 'j', reflexionJ: 'j', avisPrelevementJ: 'j' },
    marque_jeu: { '(valeur)': { 'nouveau': '${T("Nouveaux logos")}', 'ancien': '${T("Anciens logos")}' } }, cabine_mannequin: { '(valeur)': { 'ferme': '${T("Cabine fermée")}', '': '${T("Mannequin par défaut")}' } }, launched: { '(valeur)': { '1': '${T("Boutique lancée")}', '0': '${T("Pas encore lancée")}' } } };
  /* Les consignes d entretien : déjà dans la langue de la page (entretienLib), donc une DONNÉE — pas une phrase à traduire. */
  var SZ_DONNEES = ${JSON.stringify(ENT_LIB)};
  var ENT = SZ_DONNEES;
  var CLES = { promo_bar_cfg: '${T("Barre promotionnelle")}', promos: '${T("Promotions")}', theme: '${T("Thème")}', apparence: '${T("Apparence")}', store_theme: '${T("Thème de la boutique")}',
    footer_cfg: '${T("Pied de page")}', nav_cfg: '${T("Navigation")}', hp_blocks_v2: '${T("Page d’accueil")}', homepage: '${T("Page d’accueil")}', custom_pages: '${T("Pages")}',
    collections: '${T("Collections")}', ship_cfg: '${T("Livraison")}', intl_ship: '${T("Livraison internationale")}', tax_rules: '${T("Taxes")}', seo: '${T("Référencement")}',
    email_tpl: '${T("Modèles de courriel")}', brand_name: '${T("Nom de la marque")}', banner: '${T("Bannière")}', annonce: '${T("Annonce")}', launch: '${T("Lancement de la boutique")}', launched: '${T("Lancement de la boutique")}',
    size_guides: '${T("Guides des tailles")}', grandes_occasions: '${T("Grandes occasions")}',
    /* (2026-11-28, sa capture : « bs_reglages », « ça a besoin d'être plus clair ») chaque réglage de la boutique a son nom */
    bs_reglages: '${T("Boîte de style — réglages")}', images_cfg: '${T("Images de la boutique")}', occasions_cfg: '${T("Thèmes d’occasion")}', grandes_occasions: '${T("Grandes occasions")}', vip_cfg: '${T("Liste VIP")}', paliers_cfg: '${T("Paliers de fidélité")}', parrainage_cfg: '${T("Parrainage")}',
    seconde_vie_cfg: '${T("Seconde vie")}', cabine_reglages: '${T("Cabine d’essayage")}', cabine_mannequin: '${T("Mannequin de la cabine")}', email_ctrl: '${T("Envois de courriels")}',
    liv_minimums: '${T("Minimums de livraison")}', return_address: '${T("Retours (adresse et politique)")}', marque_jeu: '${T("Logos de la marque")}', inv_cats: '${T("Catégories")}',
    inv_meta: '${T("Attributs des produits")}', photo_lib: '${T("Photothèque")}', atelier_modeles: '${T("Modèles de l’atelier")}', conseillere_cfg: '${T("Conseillère")}',
    recherche_photo_cfg: '${T("Recherche par photo")}', rec_rules: '${T("Règles des recommandations")}', rec_manual: '${T("Recommandations choisies")}',
    rec_deleted: '${T("Recommandations retirées")}', studio_modeles: '${T("Modèles du studio")}', studio_recettes: '${T("Recettes du studio")}', support_cfg: '${T("Soutien à la clientèle")}',
    carriers_cfg: '${T("Transporteurs")}', nl_cfg: '${T("Infolettre")}', nl_offer: '${T("Offre de l’infolettre")}', img_plafond: '${T("Plafond des images générées")}', warehouses: '${T("Entrepôts")}' };
  var PHOTO = /^(image|images|additionalImages|photoDos|photos)$/;
  /* (2026-11-25) LE CONTRÔLE AVANT DÉPART (calculé au serveur, bt_controles) : rien n'est bloqué, tout est montré. */
  var CTRL = { sans_nom: '${T("Sans nom")}', sans_photo: '${T("Sans photo")}', prix_nul: '${T("Prix à zéro")}', solde_invalide: '${T("Prix soldé au-dessus du prix")}',
    sous_cout: '${T("Vendu sous le coût")}', stock_vide: '${T("Aucun stock")}', ugs_double: '${T("UGS déjà prise en ligne")}' };
  /* (2026-11-28) La même alerte, en phrase : ce qui cloche et quoi faire (montrée dans la carte, sous les étiquettes). */
  var CTRL_AIDE = { sans_nom: '${T("Nom du produit manquant.")}',
    sans_photo: '${T("Photo du produit manquante.")}',
    prix_nul: '${T("Le prix est à zéro : le produit serait offert gratuitement. Vérifiez le prix.")}',
    solde_invalide: '${T("Prix soldé supérieur au prix courant.")}',
    sous_cout: '${T("Prix de vente inférieur au coût.")}',
    stock_vide: '${T("Stock épuisé, sans précommande.")}',
    ugs_double: '${T("UGS déjà utilisée en ligne. Modifiez-la avant de publier.")}' };
  function alertes(e){ var a = (e.controles || []).slice(); if (e.avert === 'ugs_double') a.push('ugs_double'); return a; }
  // une clé encore inconnue s'écrit en mots (« gift_cfg » → « Gift ») plutôt qu'en nom de base de données
  function nomCle(e){
    if (e.tbl === 'products') return e.titre || e.cle;
    if (CLES[e.cle]) return CLES[e.cle];
    var pre = Object.keys(CLES).filter(function(k){ return String(e.cle).indexOf(k) === 0; }).sort(function(a, b){ return b.length - a.length; })[0];
    if (pre) return CLES[pre];
    return (e.titre && e.titre !== e.cle) ? e.titre : motCle(String(e.cle).replace(/(?:_cfg|_reglages)$/, ''));
  }
  function etiquette(e){
    if (e.sens === 'conflit') return ['conflit', '${T("Conflit")}'];
    if (e.sens === 'prod') return ['enligne', '${T("Changé en ligne")}'];
    if (e.type === 'ajout') return ['nouveau', '${T("Nouveau")}'];
    if (e.type === 'suppression') return ['supprime', '${T("Supprimé")}'];
    return ['modifie', '${T("Modifié")}'];
  }
  function cle(e){ return e.tbl + ':' + e.cle; }
  function aPublier(e){ return e.sens !== 'prod'; }
  function choixDe(e){ return CHOIX[cle(e)] != null ? CHOIX[cle(e)] : (e.sens === 'conflit' ? '' : 'test'); }

  /* ── L'analyse ── */
  function analyser(){
    LECTURE = true; ERR = null; T0 = Date.now(); dessiner();
    var b = document.getElementById('rafr'); b.classList.add('tourne');
    clearInterval(MINUT); MINUT = setInterval(function(){ var s = document.getElementById('chrono'); if (s) s.textContent = Math.round((Date.now() - T0) / 1000) + ' s'; }, 1000);
    appeler('config:bt:sync', ['analyser']).then(function(r){
      LECTURE = false; clearInterval(MINUT); b.classList.remove('tourne');
      if (!r || !r.ok) { ERR = motif(r); R = null; dessiner(); return; }
      if (!Array.isArray(r.elements)) r.elements = [];
      R = r;
      var garde = {}, avant = SEL; SEL = {};
      r.elements.forEach(function(e){ var k = cle(e); if (aPublier(e)) SEL[k] = Object.prototype.hasOwnProperty.call(avant, k) ? avant[k] : e.sens !== 'conflit'; garde[k] = true; });
      Object.keys(CHOIX).forEach(function(k){ if (!garde[k]) delete CHOIX[k]; });
      if (!ACTIF || !garde[ACTIF]) ACTIF = visibles()[0] ? cle(visibles()[0]) : null;
      dessiner();
    });
  }
  function visibles(){
    if (!R) return [];
    var q = RECH.trim().toLowerCase();
    return R.elements.filter(function(e){
      if (FILTRE === 'produits' && (e.tbl !== 'products' || !aPublier(e))) return false;
      if (FILTRE === 'reglages' && (e.tbl !== 'config' || !aPublier(e))) return false;
      if (FILTRE === 'conflits' && e.sens !== 'conflit') return false;
      if (FILTRE === 'enligne' && e.sens !== 'prod') return false;
      if (FILTRE === 'tout' && !aPublier(e)) return false;
      if (q && (nomCle(e) + ' ' + e.cle).toLowerCase().indexOf(q) < 0 && !trouveDans(e, q).length) return false;
      return true;
    });
  }
  /* Le texte cherchable d'un champ : son nom, et ses deux valeurs telles qu'on les LIT (consignes en mots, Oui/Non). */
  function texteDe(x){
    x = lire(x);
    if (x == null) return '';
    if (typeof x !== 'object') { var s0 = String(x); return s0 + (ENT[s0] ? ' ' + ENT[s0] : '') + (x === true ? ' ' + ACTIVE + ' ' + '${T("Oui")}' : (x === false ? ' ' + DESACTIVE + ' ' + '${T("Non")}' : '')); }
    if (Array.isArray(x)) return x.map(texteDe).join(' ');
    return Object.keys(x).map(function(k){ return motCle(k) + ' ' + texteDe(x[k]); }).join(' ');
  }
  /* Les champs d'un élément où la recherche apparaît (leurs noms techniques). */
  function trouveDans(e, q){
    if (!q) return [];
    return (e.champs || []).filter(function(c){
      var libs = c.delta ? ['ajoutes', 'retires', 'modifies'].map(function(g){ return (c.delta[g] || []).map(function(it){ it = it.it || it; return (it.lib || '') + ' ' + (it.sous || ''); }).join(' '); }).join(' ') : '';
      return (nomChamp(c.champ) + ' ' + texteDe(c.prod) + ' ' + texteDe(c.test) + ' ' + libs).toLowerCase().indexOf(q) >= 0;
    }).map(function(c){ return c.champ; });
  }
  function selection(){ return R ? R.elements.filter(function(e){ return aPublier(e) && SEL[cle(e)] && (e.sens !== 'conflit' || choixDe(e)); }) : []; }

  /* ── Le dessin ── */
  var SVG_OK = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
  var SVG_REG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>';
  var SVG_FICHE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>';
  var SVG_CARTES = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="14" width="18" height="7" rx="2"/></svg>';
  var SVG_LISTE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>';
  var SVG_CHEV = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>';
  function vig(e, cl){
    if (e.tbl === 'products' && e.vignette) return '<span class="' + (cl || 'vig') + '" style="background-image:url(&quot;' + esc(e.vignette) + '&quot;)"></span>';
    return '<span class="' + (cl || 'vig') + '">' + SVG_REG + '</span>';
  }
  function sousTitre(e){
    var n = visiblesDe(e).map(function(c){ return nomChamp(c.champ); });
    if (e.type === 'ajout') return '${T("Nouveau dans la boutique préparée")}';
    if (e.type === 'suppression') return '${T("Retiré de la boutique préparée")}';
    return n.slice(0, 4).join(' · ') + (n.length > 4 ? ' · +' + (n.length - 4) : '');
  }
  function dessiner(){ document.getElementById('nb').textContent = R ? String(R.elements.filter(aPublier).length || '') : ''; dessinerPub(); }
  function dessinerPub(){
    if (LECTURE && !R) {
      vPub.innerHTML = '<div class="outils"><span class="charge" role="status"><span class="rd" aria-hidden="true"></span>' + '${T("Analyse de la boutique préparée et de la boutique en ligne…")}' + ' <span id="chrono">0 s</span></span></div>'
        + '<div class="squel"><i></i><i></i><i></i><i></i><i></i></div>';
      return;
    }
    if (ERR) {
      vPub.innerHTML = '<div class="etat"><div class="in"><div class="rond err"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.01"/></svg></div>'
        + '<h3>' + '${T("L’analyse n’a pas abouti")}' + '</h3><p>' + ERR + '</p><button type="button" class="btn" id="reess">' + '${T("Réessayer")}' + '</button></div></div>';
      document.getElementById('reess').onclick = analyser;
      return;
    }
    if (!R) { vPub.innerHTML = ''; return; }
    var nPub = R.elements.filter(aPublier).length, nEnLigne = R.elements.length - nPub;
    if (!nPub && FILTRE !== 'enligne') {
      vPub.innerHTML = '<div class="etat"><div class="in"><div class="rond ok"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></div>'
        + '<h3>' + '${T("Tout est publié")}' + '</h3><p>' + '${T("Aucun changement à publier.")}' + '</p>'
        + (nEnLigne ? '<button type="button" class="btn" id="voirEnLigne">' + nEnLigne + ' ' + '${T("changement(s) faits directement en ligne")}' + '</button>' : '') + '</div></div>';
      var v = document.getElementById('voirEnLigne'); if (v) v.onclick = function(){ FILTRE = 'enligne'; dessiner(); };
      return;
    }
    var n = { tout: nPub, produits: 0, reglages: 0, conflits: 0, enligne: nEnLigne };
    R.elements.forEach(function(e){ if (!aPublier(e)) return; if (e.tbl === 'products') n.produits++; else n.reglages++; if (e.sens === 'conflit') n.conflits++; });
    var puce = function(id, lib, pt){ return (id !== 'tout' && !n[id]) ? '' : '<button type="button" class="puce' + (FILTRE === id ? ' on' : '') + '" data-f="' + id + '">' + (pt ? '<span class="pt"></span>' : '') + lib + ' <b>' + n[id] + '</b></button>'; };
    var vis = visibles();
    if (!vis.some(function(e){ return cle(e) === FOC; })) FOC = vis.length ? cle(vis[0]) : null;
    var actif = vis.filter(function(e){ return cle(e) === FOC; })[0];
    var pubVis = vis.filter(aPublier), tousSel = pubVis.length && pubVis.every(function(e){ return SEL[cle(e)]; }), certains = pubVis.some(function(e){ return SEL[cle(e)]; });
    var h = '<div class="outils"><label class="rech"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
      + '<input id="rech" type="search" placeholder="' + esc('${T("Rechercher")}') + '" aria-label="' + esc('${T("Rechercher dans les changements")}') + '" value="' + esc(RECH) + '"></label>'
      + puce('tout', '${T("Tout")}') + puce('produits', '${T("Produits")}') + puce('reglages', '${T("Réglages")}') + puce('conflits', '${T("Conflits")}', true) + puce('enligne', '${T("Changés en ligne")}')
      + '<div class="sy-aff" role="group" aria-label="' + esc('${T("Affichage")}') + '">'
      + '<button type="button" data-aff="cartes" class="' + (AFF === 'cartes' ? 'on' : '') + '" title="' + esc('${T("Cartes")}') + '" aria-label="' + esc('${T("Cartes")}') + '" aria-pressed="' + (AFF === 'cartes') + '">' + SVG_CARTES + '</button>'
      + '<button type="button" data-aff="liste" class="' + (AFF === 'liste' ? 'on' : '') + '" title="' + esc('${T("Liste compacte")}') + '" aria-label="' + esc('${T("Liste compacte")}') + '" aria-pressed="' + (AFF === 'liste') + '">' + SVG_LISTE + '</button></div>'
      + (pubVis.length ? '<span class="tout" id="toutSel"><button type="button" class="case' + (tousSel ? ' on' : (certains ? ' mi' : '')) + '" aria-label="' + esc('${T("Tout sélectionner")}') + '">' + SVG_OK + '</button>' + '${T("Tout sélectionner")}' + '</span>' : '')
      + '</div>';
    h += '<div class="sy-vol' + (actif ? '' : ' sy-seul') + '"><div class="sy-vg"><div class="sy-flux' + (AFF === 'liste' ? ' sy-compact' : (actif ? ' sy-gal' : '')) + '" id="flux" data-pages="publication">';   // (2026-11-28) paginée : jamais de glissière (banc-debordement)
    h += vis.map(AFF === 'liste' ? ligneHtml : carteHtml).join('') || '<div class="etat"><div class="in"><p>' + '${T("Aucun résultat.")}' + '</p></div></div>';
    h += '</div></div>' + (actif ? '<aside class="sy-vd" id="sy-detail">' + detailHtml(actif) + '</aside>' : '') + '</div>';
    var sel = selection(), sansChoix = R.elements.filter(function(e){ return e.sens === 'conflit' && SEL[cle(e)] && !choixDe(e); }).length;
    h += '<div class="pied"><div class="r">' + (sel.length ? '<b>' + sel.length + '</b> ' + '${T("changement(s) sélectionné(s)")}' : '${T("Rien de sélectionné")}')
      + (sansChoix ? ' · <span style="color:var(--tx-att)">' + sansChoix + ' ' + '${T("conflit(s) à résoudre.")}' + '</span>' : '')
      + (R.ms ? ' <span class="msg">· ' + '${T("analysé en")}' + ' ' + (R.ms / 1000).toFixed(1) + ' s</span>' : '') + '</div>'
      + '<span class="sy-kbd" title="' + esc('${T("↑ ↓ naviguer · Espace inclure · / chercher · V affichage · Ctrl + Entrée publier")}') + '"><kbd>↑</kbd><kbd>↓</kbd> <kbd>' + '${T("Espace")}' + '</kbd> <kbd>Ctrl</kbd>+<kbd>↵</kbd></span>'
      + '<button type="button" class="btn pri" id="publier"' + (sel.length && !LECTURE ? '' : ' disabled') + '><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>'
      + (LECTURE ? '${T("Mise à jour de la liste…")}' : sel.length ? '${T("Publier")}' + ' ' + sel.length + ' ' + (sel.length > 1 ? '${T("changements")}' : '${T("changement")}') : '${T("Publier")}') + '</button></div>';
    var dc = vPub.querySelector('.sy-dc'), haut = dc && dc.getAttribute('data-pour') === FOC ? dc.scrollTop : 0;
    var focus = document.activeElement && document.activeElement.id === 'rech', pos = focus ? document.activeElement.selectionStart : 0;
    vPub.innerHTML = h;
    var dc2 = vPub.querySelector('.sy-dc'); if (dc2) dc2.scrollTop = haut;
    brancherPub();
    if (focus) { var ri = document.getElementById('rech'); ri.focus(); try { ri.setSelectionRange(pos, pos); } catch (e) {} }
  }
  var VIDE = '<span class="nul">' + '${T("(vide)")}' + '</span>';
  var ACTIVE = '${T("Activé")}', DESACTIVE = '${T("Désactivé")}';
  /* (2026-11-28) LES CHAMPS TECHNIQUES : le serveur les marque (tech) ; à l intérieur d une valeur, on les reconnaît à leur nom.
     Ils ne s affichent pas — sauf s ils sont seuls à changer, et alors on le DIT (« changement technique sans effet visible »). */
  var TECH = /^(_.*|id|empreinte|hash|ts|maj|lotTs|lotId|bgKey|seq|createdAt|created_at|creeLe|cree|updatedAt|updated_at|modifiedAt|lastModified|updatedBy|modifiePar|creePar|rev|etag|r2Key|cacheKey|uid|majPar|majLe)$/;
  var TECH_TXT = '${T("Changement technique sans effet visible.")}';
  function nomChamp(k){ return CHAMPS[k] || motCle(k); }
  function lire(v){
    if (typeof v !== 'string') return v;
    var t = v.trim();
    if (t.charAt(0) === '{' || t.charAt(0) === '[') { try { return JSON.parse(t); } catch (e) {} }
    if (t === 'true') return true; if (t === 'false') return false; if (t === 'null') return null;
    return v;
  }
  function estVide(x){ return x == null || x === '' || (Array.isArray(x) && !x.length) || (typeof x === 'object' && !Array.isArray(x) && !Object.keys(x).length); }
  function estPrim(x){ return x == null || typeof x !== 'object'; }
  function motCle(k){ return SOUS[k] || String(k).replace(/_/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, function(c){ return c.toUpperCase(); }).replace(/ [A-Z](?=[a-z])/g, function(c){ return c.toLowerCase(); }); }
  function prim(x){
    if (x === true) return ACTIVE; if (x === false) return DESACTIVE;
    if (x == null || x === '') return VIDE;
    var s = String(x);
    if (ENT[s]) return esc(ENT[s]);
    if (s.indexOf('data:image') === 0 || /^https?:[^ ]+[.](jpe?g|png|webp|avif|gif)([?]|$)/i.test(s)) return '<span class="ph mini" style="background-image:url(&quot;' + esc(s) + '&quot;)"></span>';
    if (/^#[0-9a-f]{3,8}$/i.test(s)) return '<span class="pastille" style="background:' + esc(s) + '"></span>' + esc(s);
    return esc(s);
  }
  function resume(o, champ){
    if (estPrim(o)) return primC(o, champ);
    if (Array.isArray(o)) return o.map(function(x){ return resume(x, champ); }).join(', ');
    var n = o.name || o.nom || o.label || o.titre || o.title;
    if (n != null && typeof n === 'object') n = n.fr || n.en || null;
    if (n != null && typeof n !== 'object') return esc(n);
    if (o.fibre != null && o.pct != null) return esc(o.pct + ' % ' + o.fibre);
    if (o._lourd) return esc('${T("contenu détaillé")}');
    if (Object.keys(o).length === 2 && o.m != null && o.j != null) { var mj = enDate('du', (o.m < 10 ? '0' : '') + o.m + '-' + (o.j < 10 ? '0' : '') + o.j); if (mj) return esc(mj); }
    return Object.keys(o).filter(function(k){ return !estVide(o[k]) && !TECH.test(k); }).map(function(k){ return '<span class="kk">' + esc(nomChamp(k)) + '</span> ' + resume(o[k], k); }).join(' · ') || VIDE;
  }
  function egal(a, b){ return JSON.stringify(a) === JSON.stringify(b); }
  /* cote : 'av' (en ligne) ou 'ap' (préparée) ; autre : la valeur d'en face, pour marquer ce qui part et ce qui arrive. */
  function rendre(x, autre, cote, champ){
    if (estVide(x)) return VIDE;
    if (Array.isArray(x)) {
      var ao = Array.isArray(autre) ? autre.map(function(i){ return JSON.stringify(i); }) : null;
      var marque = function(i){ return ao && ao.indexOf(JSON.stringify(i)) < 0 ? (cote === 'ap' ? ' plus' : ' moins') : ''; };
      if (x.every(estPrim)) return '<div class="sy-pas">' + x.map(function(i){ return '<span class="sy-pa' + marque(i) + '">' + primC(i, champ) + '</span>'; }).join('') + '</div>';
      return '<div class="obs">' + x.map(function(i){ return '<div class="ob' + marque(i) + '">' + resume(i, champ) + '</div>'; }).join('') + '</div>';
    }
    if (typeof x === 'object') {
      var face = (autre && typeof autre === 'object' && !Array.isArray(autre)) ? autre : null;
      var cles = Object.keys(x).filter(function(k){ return !TECH.test(k); }); if (face) Object.keys(face).forEach(function(k){ if (cles.indexOf(k) < 0 && !TECH.test(k)) cles.push(k); });
      var dif = face ? cles.filter(function(k){ return !egal(x[k], face[k]) && !(estVide(x[k]) && estVide(face[k])); }) : cles.filter(function(k){ return !estVide(x[k]); });
      if (!dif.length) dif = cles;
      if (!dif.length) return '<span class="sy-tech">' + TECH_TXT + '</span>';
      return '<div class="kvs">' + dif.map(function(k){ return '<div class="kv"><span class="kk">' + esc(nomChamp(k)) + '</span><span class="vv">' + rendre(x[k], face ? face[k] : undefined, cote, k) + '</span></div>'; }).join('') + '</div>';
    }
    return primC(x, champ);
  }
  function valeur(v, autre, cote){ return rendre(lire(v), lire(autre), cote); }
  /* ── L'avant → après d'un champ, lisible (option A) ── */
  /* (2026-11-25) L'ARGENT se lit en dollars (« 67,50 $ », pas « 67.5 ») ; le rabais et la marge se calculent du contexte. */
  var ARGENT = /^(price|salePrice|compareAtPrice|cost|acquisitionCost|prix|solde|cout|freeThreshold|freeThresholdIntl|shippingCost|priorityCost|montantAmie|montantMarraine|minimumCommande|seuil|prixSaison|prixAnnuel|valeurVisee|budgetJour|mensuel)$/;
  // la mise en forme du socle (szArgent, JS_MESURES) : le symbole suit la langue de la page
  function argent(v){ if (v === null || v === '' || v === undefined || !isFinite(Number(v))) return v; return szArgent(v); }
  function pct(n){ return Math.round(n) + ' %'; }
  function prixCtx(x){
    if (!x || !(x.prix > 0)) return null;
    var so = x.solde > 0 && x.solde < x.prix ? x.solde : 0, eff = so || x.prix, m = x.cout > 0 ? eff - x.cout : null;
    return { rabais: so ? (1 - so / x.prix) * 100 : 0, marge: m, margePct: m != null && eff > 0 ? m / eff * 100 : null, prix: x.prix };
  }
  function ligneCtx(e, champ){
    if (!e.ctx || !/^(price|salePrice|cost|acquisitionCost)$/.test(champ)) return '';
    var a = prixCtx(e.ctx.prod), b = prixCtx(e.ctx.test); if (!a && !b) return '';
    var dl = function(lib, x, y){ return x === y ? '' : '<span><em>' + lib + '</em> ' + (x == null ? '—' : x) + ' <span class="sy-fl">→</span> <b>' + (y == null ? '—' : y) + '</b></span>'; };
    var h = dl('${T("Rabais")}', a ? (a.rabais ? '−' + pct(a.rabais) : '${T("aucun")}') : null, b ? (b.rabais ? '−' + pct(b.rabais) : '${T("aucun")}') : null)
      + dl('${T("Marge")}', a && a.marge != null ? esc(argent(a.marge)) + ' (' + pct(a.margePct) + ')' : null, b && b.marge != null ? esc(argent(b.marge)) + ' (' + pct(b.margePct) + ')' : null);
    if (champ === 'salePrice' && b && b.prix) h += '<span><em>' + '${T("sur un prix de vente de")}' + '</em> ' + esc(argent(b.prix)) + '</span>';
    return h ? '<div class="sy-ctx">' + h + '</div>' : '';
  }
  function court(x, champ){ x = lire(x); if (x == null || x === '') return '—'; if (x === true) return ACTIVE; if (x === false) return DESACTIVE; var s0 = String(x); return ENT[s0] ? esc(ENT[s0]) : primC(x, champ).replace(/<span class="(pastille|ph mini)"[^>]*><[/]span>/g, ''); }
  function motsDiff(x, y){
    var A = x.split(' '), B = y.split(' '), n = A.length, m = B.length, i, j;
    if (n * m > 250000) return null;
    var Lc = []; for (i = 0; i <= n; i++) Lc.push(new Array(m + 1).fill(0));
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) Lc[i][j] = A[i] === B[j] ? Lc[i + 1][j + 1] + 1 : Math.max(Lc[i + 1][j], Lc[i][j + 1]);
    var o = []; i = 0; j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { o.push(esc(A[i])); i++; j++; }
      else if (Lc[i + 1][j] >= Lc[i][j + 1]) { o.push('<del>' + esc(A[i]) + '</del>'); i++; }
      else { o.push('<ins>' + esc(B[j]) + '</ins>'); j++; }
    }
    while (i < n) o.push('<del>' + esc(A[i++]) + '</del>');
    while (j < m) o.push('<ins>' + esc(B[j++]) + '</ins>');
    return o.join(' ');
  }
  function listeDelta(A, B, champ){
    var jA = A.map(function(x){ return JSON.stringify(x); }), jB = B.map(function(x){ return JSON.stringify(x); });
    var prims = A.concat(B).every(estPrim);
    var bloc = function(x, cl){ return prims ? '<span class="sy-pa' + cl + '">' + primC(x, champ) + '</span>' : '<div class="ob' + cl + '">' + resume(x, champ) + '</div>'; };
    var h = B.map(function(x, i){ return bloc(x, jA.indexOf(jB[i]) < 0 ? ' plus' : ''); })
      .concat(A.filter(function(x, i){ return jB.indexOf(jA[i]) < 0; }).map(function(x){ return bloc(x, ' moins'); }));
    return h.length ? (prims ? '<div class="sy-pas">' : '<div class="obs">') + h.join('') + '</div>' : VIDE;
  }
  function sansBalises(t){ return /<[a-z][^>]*>/i.test(t) ? t.replace(/<(br|p|div|li|h[1-6])[^>]*>/gi, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/ +/g, ' ').trim() : t; }
  function deltaVal(a, b, champ){
    if (estVide(a) && estVide(b)) return VIDE;
    if ((a && a._lourd) || (b && b._lourd)) return '<span class="sy-tech">' + '${T("Contenu détaillé modifié — le détail est dans les données techniques.")}' + '</span>';
    if (champ && /Ids$/.test(champ) && (Array.isArray(a) || estVide(a)) && (Array.isArray(b) || estVide(b))) {
      var iA = (Array.isArray(a) ? a : []).map(String), iB = (Array.isArray(b) ? b : []).map(String);
      var nP = iB.filter(function(x){ return iA.indexOf(x) < 0; }).length, nM = iA.filter(function(x){ return iB.indexOf(x) < 0; }).length;
      var pr = []; if (nP) pr.push(nbMots(nP, '${T("ajouté")}', '${T("ajoutés")}')); if (nM) pr.push(nbMots(nM, '${T("retiré")}', '${T("retirés")}'));
      return esc((pr.join(' · ') || '${T("ordre changé")}') + ' — ' + nbMots(iB.length, '${T("élément")}', '${T("éléments")}') + ' ' + '${T("en tout")}');
    }
    if (estPrim(a) && estPrim(b)) {
      var sa = a == null ? '' : sansBalises(String(a)), sb = b == null ? '' : sansBalises(String(b));
      if (sa.length > 60 || sb.length > 60) {
        var d = (sa && sb) ? motsDiff(sa, sb) : null;
        if (d) return '<div class="sy-long">' + d + '</div>';
        return '<div class="sy-long"><div class="sy-avt">' + (sa ? esc(sa) : VIDE) + '</div><div class="sy-apt">' + (sb ? esc(sb) : VIDE) + '</div></div>';
      }
      return '<span class="sy-avt">' + primC(a, champ) + '</span><span class="sy-fl">→</span><span class="sy-apt">' + primC(b, champ) + '</span>';
    }
    var la = Array.isArray(a) || estVide(a), lb = Array.isArray(b) || estVide(b);
    if (la && lb) return listeDelta(Array.isArray(a) ? a : [], Array.isArray(b) ? b : [], champ);
    var oa = (a && typeof a === 'object' && !Array.isArray(a)) ? a : (estVide(a) ? {} : null);
    var ob = (b && typeof b === 'object' && !Array.isArray(b)) ? b : (estVide(b) ? {} : null);
    if (oa && ob) {
      var cles = Object.keys(ob); Object.keys(oa).forEach(function(k){ if (cles.indexOf(k) < 0) cles.push(k); });
      var dif = cles.filter(function(k){ return !egal(oa[k], ob[k]) && !(estVide(oa[k]) && estVide(ob[k])); });
      if (!dif.length) return VIDE;
      var difV = dif.filter(function(k){ return !TECH.test(k); });
      if (!difV.length) return '<span class="sy-tech">' + TECH_TXT + '</span>';
      return '<div class="kvs">' + difV.map(function(k){ return '<div class="kv"><span class="kk">' + esc(nomChamp(k)) + '</span><span class="vv">' + deltaVal(oa[k], ob[k], k) + '</span></div>'; }).join('') + '</div>';
    }
    return '<div class="sy-long"><div class="sy-avt">' + rendre(a, b, 'av', champ) + '</div><div class="sy-apt">' + rendre(b, a, 'ap', champ) + '</div></div>';
  }
  /* ── (2026-11-28, sa demande : « revois chaque code que la Publication peut recevoir ») LES VALEURS EN MOTS ──
     Une valeur simple se lit selon son CHAMP : l argent en dollars, une date en toutes lettres, un pourcentage avec
     son signe, un interrupteur en Activé / Désactivé, une couleur en pastille. Une LISTE (promotions, pages, menus,
     transporteurs…) arrive du serveur déjà comparée (delta) : on dit combien d éléments sont ajoutés, retirés,
     modifiés, on les NOMME, et pour chaque élément modifié on dit chaque champ qui change. Jamais de JSON. */
  var LANG = '${LIEU()}';   // la langue de la fenêtre (fr-CA / en-CA), pas celle du système
  var ARGENT_X = /[a-z](Price|Prix|Montant|Amount|Cost|Cout|Total|Minimum|Seuil|Frais|Fee|Tarif)$/;
  var POURCENT = /^(pct|pourcent|pourcentage|percent|percentage|taux|pctMax)$|Pct$/;
  var DATE_CHAMP = /^(date|du|au|debut|fin|start|end|quand|expire|expires|expiry|depuis|jusqua|launch|le|jour)$|[a-z](Date|Le|At|Quand|Depuis|Jusqu|Until|Expire|Expires|Debut|Fin|Start|End|Du|Au)$/;
  var ISO = /^([0-9]{4})-([0-9]{2})-([0-9]{2})(?:[T ]([0-9]{2}):([0-9]{2})(?::[0-9]{2}(?:[.][0-9]+)?)?(Z|[+-][0-9]{2}:?[0-9]{2})?)?$/;
  function dateMots(d, heure){
    try { var t = d.toLocaleDateString(LANG, { day: 'numeric', month: 'long', year: 'numeric' }); if (heure) t += ' · ' + d.toLocaleTimeString(LANG, { hour: '2-digit', minute: '2-digit' }); return t; }
    catch (e) { return d.toISOString().slice(0, 10); }
  }
  function enDate(champ, x){
    if (typeof x === 'string') {
      var t = x.trim(), m = ISO.exec(t);
      if (m) {
        if (!m[4]) return dateMots(new Date(+m[1], +m[2] - 1, +m[3]), false);
        var d = new Date(t); if (!isNaN(d.getTime())) return dateMots(d, !(d.getHours() === 0 && d.getMinutes() === 0));
      }
      if (/^[0-9][0-9]-[0-9][0-9]$/.test(t) && DATE_CHAMP.test(champ || '')) {
        var mm = +t.slice(0, 2), jj = +t.slice(3);
        if (mm >= 1 && mm <= 12 && jj >= 1 && jj <= 31) { try { return new Date(2000, mm - 1, jj).toLocaleDateString(LANG, { day: 'numeric', month: 'long' }); } catch (e) { return t; } }
      }
      return null;
    }
    if (typeof x === 'number' && DATE_CHAMP.test(champ || '')) {
      if (x > 1e11 && x < 1e14) return dateMots(new Date(x), true);
      if (x > 1e9 && x < 1e10) return dateMots(new Date(x * 1000), true);
    }
    return null;
  }
  function estArgent(champ){ return !!champ && (ARGENT.test(champ) || ARGENT_X.test(champ) || /Cents$/.test(champ)); }
  var CTX = {};
  function primC(x, champ){
    var f = champ ? (CTX[champ] || (champ !== '(valeur)' ? CTX['*'] : null)) : null;
    if (f && typeof f === 'object' && Object.prototype.hasOwnProperty.call(f, String(x == null ? '' : x))) return esc(f[String(x == null ? '' : x)]);
    if (champ && VALEURS[champ] && x != null && VALEURS[champ][String(x)]) return esc(VALEURS[champ][String(x)]);
    if (x === true) return ACTIVE; if (x === false) return DESACTIVE;
    if (x == null || x === '') return VIDE;
    var nb = String(x).trim() !== '' && isFinite(Number(x)) ? Number(x) : null;
    if (f && nb != null) {
      if (f === 'argent') return esc(argent(nb));
      if (f === 'pct') return esc(String(nb).replace('.', '${SEP_DEC()}') + ' %');
      if (f === 'fraction') return esc(String(Math.round(nb * 100000) / 1000).replace('.', '${SEP_DEC()}') + ' %');
      if (f === 'kg') return esc(String(nb).replace('.', '${SEP_DEC()}') + ' kg');
      if (f === 's') return esc(nb + ' s');
      if (f === 'h') return esc(nb + ' h');
      if (f === 'j') return esc(nbMots(nb, '${T("jour")}', '${T("jours")}'));
      if (f === 'mois') return esc(nb + ' ' + '${T("mois")}');
    }
    if (f === 'date' && typeof x === 'string' && /^[0-9][0-9]-[0-9][0-9]$/.test(x.trim())) { var dd = enDate('du', x); if (dd) return esc(dd); }
    if (champ && nb != null && /(Jours|Days)$/.test(champ)) return esc(nbMots(nb, '${T("jour")}', '${T("jours")}'));
    var dt = enDate(champ || '', x); if (dt) return esc(dt);
    if (champ && estArgent(champ) && String(x).trim() !== '' && isFinite(Number(x))) return esc(argent(/Cents$/.test(champ) ? Number(x) / 100 : Number(x)));
    if (champ && POURCENT.test(champ) && String(x).trim() !== '' && isFinite(Number(x))) return esc(String(x).replace('.', '${SEP_DEC()}') + ' %');
    return prim(x);
  }
  function nbMots(n, un, plusieurs){ return n + ' ' + (n > 1 ? plusieurs : un); }
  function deltaResume(d){
    if (!d || !d.n) return '';
    var p = [];
    if (d.n.ajoutes) p.push(nbMots(d.n.ajoutes, '${T("ajouté")}', '${T("ajoutés")}'));
    if (d.n.retires) p.push(nbMots(d.n.retires, '${T("retiré")}', '${T("retirés")}'));
    if (d.n.modifies) p.push(nbMots(d.n.modifies, '${T("modifié")}', '${T("modifiés")}'));
    if (!p.length && d.ordre) p.push('${T("ordre changé")}');
    if (!p.length) p.push('${T("changement technique sans effet visible")}');
    return p.join(' · ');
  }
  // Un changement fait EN LIGNE se lit dans son sens : de la version préparée (l ancienne) à la version en ligne (la nouvelle).
  function inverser(d){
    return { n: { ajoutes: d.n.retires, retires: d.n.ajoutes, modifies: d.n.modifies }, ajoutes: d.retires || [], retires: d.ajoutes || [], tech: d.tech, ordre: d.ordre,
      modifies: (d.modifies || []).map(function(m){ return { it: m.it, champs: (m.champs || []).map(function(c){ return { champ: c.champ, avant: c.apres, apres: c.avant }; }) }; }) };
  }
  function deltaDe(c, e){ return c && c.delta ? ((e && e.sens === 'prod') ? inverser(c.delta) : c.delta) : null; }
  function itemHtml(it, cl){
    it = it || {};
    return '<span class="sy-dl-it' + cl + '">' + (it.img ? '<span class="ph mini" style="background-image:url(&quot;' + esc(it.img) + '&quot;)"></span>' : '')
      + esc(it.lib || '${T("Élément sans nom")}') + (it.sous ? ' <small>' + esc(it.sous) + '</small>' : '') + '</span>';
  }
  function deltaListe(d){
    if (!d || !d.n) return VIDE;
    var n = d.n, tot = (n.ajoutes || 0) + (n.retires || 0) + (n.modifies || 0);
    if (!tot) return '<span class="sy-tech">' + (d.ordre ? '${T("Seul l’ordre des éléments a changé.")}' : TECH_TXT) + '</span>';
    var reste = function(k, montres){ var r = (n[k] || 0) - montres; return r > 0 ? '<span class="sy-mut">+ ' + r + ' ' + '${T("autre(s)")}' + '</span>' : ''; };
    var h = '<div class="sy-dl"><div class="sy-dl-n">' + esc(deltaResume(d)) + '</div>';
    if (n.ajoutes) h += '<div class="sy-dl-g"><span class="sy-dl-t">' + '${T("Ajoutés")}' + '</span><div class="sy-dl-its">' + (d.ajoutes || []).map(function(it){ return itemHtml(it, ' plus'); }).join('') + reste('ajoutes', (d.ajoutes || []).length) + '</div></div>';
    if (n.retires) h += '<div class="sy-dl-g"><span class="sy-dl-t">' + '${T("Retirés")}' + '</span><div class="sy-dl-its">' + (d.retires || []).map(function(it){ return itemHtml(it, ' moins'); }).join('') + reste('retires', (d.retires || []).length) + '</div></div>';
    if (n.modifies) h += '<div class="sy-dl-g"><span class="sy-dl-t">' + '${T("Modifiés")}' + '</span>' + (d.modifies || []).map(function(m){
      return '<div class="sy-dl-m"><b>' + esc((m.it && m.it.lib) || '${T("Élément sans nom")}') + '</b>' + (m.champs || []).map(function(c){
        return '<div class="sy-dl-c"><span class="kk">' + esc(nomChamp(c.champ)) + '</span>' + deltaVal(lire(c.avant), lire(c.apres), c.champ) + '</div>';
      }).join('') + '</div>';
    }).join('') + reste('modifies', (d.modifies || []).length) + '</div>';
    if (d.ordre) h += '<div class="sy-mut">' + '${T("L’ordre des éléments a aussi changé.")}' + '</div>';
    return h + '</div>';
  }
  function visiblesDe(e){ return (e.champs || []).filter(function(c){ return !c.tech; }); }
  function photosDelta(av, ap){
    var h = ap.map(function(u){ return '<span class="ph' + (av.indexOf(u) < 0 ? ' plus' : '') + '" style="background-image:url(&quot;' + esc(u) + '&quot;)"></span>'; })
      .concat(av.filter(function(u){ return ap.indexOf(u) < 0; }).map(function(u){ return '<span class="ph moins" style="background-image:url(&quot;' + esc(u) + '&quot;)"></span>'; }));
    return h.length ? '<div class="photos">' + h.join('') + '</div>' : VIDE;
  }
  /* (2026-11-28, sa demande : Publication « vraiment bien détaillée ») LES IMAGES DE LA BOUTIQUE, UNE PAR UNE : le champ
     « images » du manifeste images_cfg (chemin d'origine → adresse R2) ne se lit plus en bloc. Chaque image changée a sa
     ligne : son nom lisible (« Bannière Robes · Printemps »), la vignette d'avant et celle d'après, et ce qui arrive. */
  var BAN_NOMS = { robes: '${T("Robes")}', hauts: '${T("Hauts et blouses")}', pantalons: '${T("Pantalons")}', jupes: '${T("Jupes")}', manteaux: '${T("Manteaux")}',
    chaussures: '${T("Chaussures")}', accessoires: '${T("Accessoires")}', tout: '${T("Toute la collection")}', nouveautes: '${T("Nouveautés")}', soldes: '${T("Soldes")}', promo: '${T("Promotions")}' };
  var SAI_NOMS = { printemps: '${T("Printemps")}', ete: '${T("Été")}', automne: '${T("Automne")}', hiver: '${T("Hiver")}' };
  function nomImage(chemin){
    var f = String(chemin).split('/').pop(), base = f.slice(0, f.lastIndexOf('.') > 0 ? f.lastIndexOf('.') : f.length);
    if (String(chemin).indexOf('assets/img/pages/ban-') === 0) {
      var p = base.slice(4).split('-'), sa = SAI_NOMS[p[p.length - 1]] ? p.pop() : 'hiver', k = p.join('-');
      return '${T("Bannière")}' + ' ' + (BAN_NOMS[k] || k) + ' · ' + SAI_NOMS[sa];
    }
    return base;
  }
  function imagesDelta(a, b){
    a = (a && typeof a === 'object') ? a : {}; b = (b && typeof b === 'object') ? b : {};
    var cles = Object.keys(b); Object.keys(a).forEach(function(k){ if (cles.indexOf(k) < 0) cles.push(k); });
    cles = cles.filter(function(k){ return a[k] !== b[k]; }).sort(function(x, y){ return nomImage(x).localeCompare(nomImage(y)); });
    if (!cles.length) return VIDE;
    var ph = function(u, cl){ return u ? '<span class="ph' + cl + '" style="background-image:url(&quot;' + esc(u) + '&quot;)"></span>' : '<span class="ph sy-ph-site">' + '${T("image du site")}' + '</span>'; };
    return '<div class="sy-imgs">' + cles.map(function(k){
      var et = !a[k] ? '${T("nouvelle image")}' : (!b[k] ? '${T("retour à l’image du site")}' : '${T("image remplacée")}');
      return '<div class="sy-img"><span class="lib">' + esc(nomImage(k)) + '<small>' + esc(et) + '</small></span>' + ph(a[k], '') + '<span class="sy-fl">→</span>' + ph(b[k], ' plus') + '</div>';
    }).join('') + '</div>';
  }
  function tuile(e, c, trouves){
    CTX = (e.tbl === 'config' && FMT[e.cle]) || {};
    var dl = deltaDe(c, e), entier = /^(ajout|ajout_prod|suppression|suppression_prod)$/.test(e.type);
    var nom = c.champ === '(valeur)' ? (dl ? '${T("Éléments de la liste")}' : (entier ? '${T("Valeur")}' : '${T("Ancienne → nouvelle valeur")}')) : nomChamp(c.champ), v;
    var conf = c.sens === 'conflit' ? '<span class="et conflit">' + '${T("Conflit")}' + '</span>' : '';
    if (e.cle === 'images_cfg' && c.champ === 'images') {
      v = e.sens === 'prod' ? imagesDelta(lire(c.test), lire(c.prod)) : imagesDelta(lire(c.prod), lire(c.test));
      return '<div class="sy-tuile sy-large"><span class="n">' + esc('${T("Images")}') + '</span><div class="v">' + v + '</div></div>';
    }
    if (dl) return '<div class="sy-tuile sy-large' + (conf ? ' sy-tconf' : '') + (trouves.indexOf(c.champ) >= 0 ? ' sy-trouve' : '') + '"><span class="n">' + esc(nom) + conf + '</span><div class="v">' + deltaListe(dl) + '</div></div>';
    if (entier && c.champ !== '(fiche)') {
      v = rendre(lire(c.test != null ? c.test : c.prod), undefined, undefined, c.champ);
      return '<div class="sy-tuile' + (/class="(kvs|obs|sy-pas)"/.test(v) || v.length > 420 ? ' sy-large' : '') + '"><span class="n">' + esc(nom) + '</span><div class="v">' + v + '</div></div>';
    }
    var av = e.sens === 'prod' ? c.test : c.prod, ap = e.sens === 'prod' ? c.prod : c.test;
    if (e.tbl === 'products' && PHOTO.test(c.champ) && e.photos && ((e.photos.test || []).length || (e.photos.prod || []).length)) v = e.sens === 'prod' ? photosDelta(e.photos.test || [], e.photos.prod || []) : photosDelta(e.photos.prod || [], e.photos.test || []);
    else v = deltaVal(lire(av), lire(ap), c.champ);
    var lc = ligneCtx(e, c.champ); v += lc;
    var large = v.length > 420 || /class="(sy-long|kvs|obs|photos)"/.test(v);
    return '<div class="sy-tuile' + (large ? ' sy-large' : (lc ? ' sy-ctxw' : '')) + (c.sens === 'conflit' ? ' sy-tconf' : '') + (trouves.indexOf(c.champ) >= 0 ? ' sy-trouve' : '') + '">'
      + '<span class="n">' + esc(nom) + conf + '</span><div class="v">' + v + '</div></div>';
  }
  function sousCarte(e){
    if (e.type === 'ajout') return '${T("Nouveau dans la boutique préparée")}';
    if (e.type === 'suppression') return '${T("Retiré de la boutique préparée")}';
    if (e.type === 'ajout_prod') return '${T("Créé directement en ligne — absent de la boutique préparée")}';
    if (e.type === 'suppression_prod') return '${T("Retiré directement en ligne")}';
    if (e.sens === 'prod') return '${T("Changé directement en ligne")}';
    if (e.sens === 'conflit') return '${T("Changé aussi en ligne depuis la préparation")}';
    var vis = visiblesDe(e);
    if (!vis.length) return '${T("Changement technique sans effet visible")}';
    if (vis.length === 1 && vis[0].delta) return deltaResume(deltaDe(vis[0], e));
    if (e.cle === 'rec_manual') return nbMots(vis.length, '${T("produit concerné")}', '${T("produits concernés")}');
    var n = vis.length;
    return n + ' ' + (n > 1 ? '${T("champs modifiés")}' : '${T("champ modifié")}');
  }
  /* Le résumé d'une ligne compacte : « Prix soldé 89 → 69 · Tailles +XS · Entretien ». */
  function resumeLigne(e){
    if (e.type === 'ajout' || e.type === 'suppression') return esc(sousTitre(e));
    var vis = visiblesDe(e);
    if (!vis.length) return esc('${T("Changement technique sans effet visible")}');
    if (e.cle === 'rec_manual') return esc(nbMots(vis.length, '${T("produit concerné")}', '${T("produits concernés")}'));
    CTX = (e.tbl === 'config' && FMT[e.cle]) || {};
    return vis.map(function(c){
      var nom = c.champ === '(valeur)' ? '' : '<b>' + esc(nomChamp(c.champ)) + '</b>', a = lire(e.sens === 'prod' ? c.test : c.prod), b = lire(e.sens === 'prod' ? c.prod : c.test);
      if (c.delta) return nom + (nom ? ' ' : '') + esc(deltaResume(deltaDe(c, e)));
      if (/Ids$/.test(c.champ)) return nom + ' ' + deltaVal(a, b, c.champ);
      if (estPrim(a) && estPrim(b)) {
        var ca = court(a, c.champ), cb = court(b, c.champ);
        if (ca.length <= 32 && cb.length <= 32) return nom + (nom ? ' ' : '') + '<span class="sy-mut">' + ca + ' →</span> ' + cb;
        return nom || esc('${T("Valeur modifiée")}');
      }
      if ((Array.isArray(a) || estVide(a)) && (Array.isArray(b) || estVide(b))) {
        var A = Array.isArray(a) ? a : [], B = Array.isArray(b) ? b : [];
        if (A.concat(B).every(estPrim)) {
          var sA = A.map(String), sB = B.map(String);
          var pl = sB.filter(function(x){ return sA.indexOf(x) < 0; }).map(function(x){ return '+' + court(x, c.champ); });
          var mo = sA.filter(function(x){ return sB.indexOf(x) < 0; }).map(function(x){ return '−' + court(x, c.champ); });
          var t = pl.concat(mo); if (t.length) return nom + ' ' + t.slice(0, 3).join(' ') + (t.length > 3 ? ' …' : '');
        }
      }
      return nom || esc('${T("Valeur modifiée")}');
    }).join('<span class="sy-mut"> · </span>');
  }
  function teteHtml(e, compact){
    var k = cle(e), et = etiquette(e);
    return (aPublier(e) ? '<button type="button" class="case' + (SEL[k] ? ' on' : '') + '" data-c="' + esc(k) + '" aria-label="' + esc('${T("Inclure dans la publication")}') + '">' + SVG_OK + '</button>' : '<span class="sy-case-vide"></span>')
      + vig(e) + '<div class="tx"><div class="t">' + esc(nomCle(e)) + '</div><div class="s">' + (compact ? resumeLigne(e) : esc(sousCarte(e))) + '</div></div>'
      + (alertes(e).length ? '<span class="sy-al" title="' + esc(alertes(e).map(function(a){ return CTRL[a] || a; }).join(' · ')) + '">' + alertes(e).length + '</span>' : '')
      + '<span class="et ' + et[0] + '">' + esc(et[1]) + '</span>';
  }
  function corpsHtml(e){
    var k = cle(e), h = '<div class="sy-corps">', q = RECH.trim().toLowerCase(), tr = trouveDans(e, q);
    if (e.avert === 'ugs_double') h += '<div class="avert">' + '${T("UGS déjà utilisée en ligne. Modifiez-la avant de publier.")}' + '</div>';
    if (e.sens === 'prod') h += '<div class="avert">' + (e.type === 'ajout_prod'
      ? '${T("Modifié directement en ligne. « Reprendre » met à jour la boutique préparée.")}'
      : '${T("Modifié directement en ligne. « Reprendre » met à jour la boutique préparée.")}') + '</div>';
    var ctl = (e.controles || []);
    if (ctl.length) h += '<div class="sy-ctrl"><span>' + '${T("Contrôle avant départ :")}' + '</span>' + ctl.map(function(a){ return '<b>' + esc(CTRL[a] || a) + '</b>'; }).join('')
      + '<div class="sy-ctrl-a">' + ctl.map(function(a){ return '<span>' + esc(CTRL_AIDE[a] || CTRL[a] || a) + '</span>'; }).join('') + '</div></div>';
    if ((e.type === 'ajout' || e.type === 'suppression') && e.tbl === 'products') {   // un réglage neuf ou retiré montre son contenu (tuiles)
      var ph = e.photos ? (e.type === 'ajout' ? (e.photos.test || []) : (e.photos.prod || [])) : [];
      h += faitsHtml(e.ctx && (e.type === 'ajout' ? e.ctx.test : e.ctx.prod))
        + (ph.length ? '<div class="sy-gp">' + ph.map(function(u){ return '<span class="ph" style="background-image:url(&quot;' + esc(u) + '&quot;)"></span>'; }).join('') + '</div>' : '');
    } else {
      var vis = visiblesDe(e);
      if (e.cle === 'rec_manual' && vis.length) h += '<div class="sy-tuiles"><div class="sy-tuile sy-large"><div class="v">' + esc(nbMots(vis.length, '${T("produit aux recommandations modifiées")}', '${T("produits aux recommandations modifiées")}')) + '</div></div></div>';
      else h += '<div class="sy-tuiles">' + (vis.length ? vis.map(function(c){ return tuile(e, c, tr); }).join('')
        : '<div class="sy-tuile sy-large"><div class="v"><span class="sy-tech">' + '${T("Changement technique, sans effet visible.")}' + '</span></div></div>') + '</div>';
    }
    if (e.sens === 'conflit') {
      var ch = choixDe(e), entier = /^(ajout|suppression|ajout_prod|suppression_prod)$/.test(e.type);
      var opt = function(v, t, ti){ return '<button type="button" class="opt' + (ch === v ? ' on' : '') + '" data-o="' + v + '" data-k="' + esc(k) + '"' + (ti ? ' title="' + esc(ti) + '"' : '') + '>' + t + '</button>'; };
      h += '<div class="choix"><span class="q">' + '${T("Modifié en ligne et dans la boutique préparée. Version à conserver :")}' + '</span><div class="opts">'
        + opt('prod', '${T("La version en ligne")}', '${T("La boutique préparée reprend la version en ligne.")}')
        + (entier ? '' : opt('fusion', '${T("Fusionner")}', '${T("Les champs en conflit conservent leur valeur en ligne.")}'))
        + opt('test', '${T("La version préparée")}', '${T("Elle remplace la version en ligne.")}') + '</div></div>';
    }
    return h + '</div>';
  }
  /* La ligne sous le nom : le prix d une fiche neuve, sinon ce qui change. */
  function sousVignette(e){
    if (e.tbl === 'products' && e.type === 'ajout' && e.ctx && e.ctx.test && e.ctx.test.prix > 0) {
      var x = e.ctx.test; return esc(argent(x.solde > 0 && x.solde < x.prix ? x.solde : x.prix));
    }
    return resumeLigne(e);
  }
  function classesDe(e){ var k = cle(e); return (k === FOC ? ' sy-foc' : '') + (e.sens === 'conflit' ? ' conflit' : '') + (aPublier(e) && !SEL[k] && e.sens !== 'conflit' ? ' sy-exclue' : ''); }
  function carteHtml(e){
    var k = cle(e), et = etiquette(e), al = alertes(e);
    return '<article class="sy-vc' + classesDe(e) + '" data-v="' + esc(k) + '" title="' + esc(nomCle(e)) + '">'
      + (aPublier(e) ? '<button type="button" class="case' + (SEL[k] ? ' on' : '') + '" data-c="' + esc(k) + '" aria-label="' + esc('${T("Inclure dans la publication")}') + '">' + SVG_OK + '</button>' : '')
      + vig(e, 'vig' + (e.tbl === 'products' && e.vignette ? ' sy-img-p' : ''))
      + '<div class="sy-vt"><div class="t">' + esc(nomCle(e)) + '</div><div class="s">' + sousVignette(e) + '</div>'
      + '<div class="sy-vb"><span class="et ' + et[0] + '">' + esc(et[1]) + '</span>'
      + (al.length ? '<span class="sy-al" title="' + esc(al.map(function(a){ return CTRL[a] || a; }).join(' · ')) + '">' + al.length + '</span>' : '') + '</div></div></article>';
  }
  /* LE DÉTAIL : l élément choisi, en grand ; ses gestes restent au bas du volet. */
  function detailHtml(e){
    if (!e) return '';
    var et = etiquette(e), sous = e.type === 'ajout' ? '${T("Elle sera ajoutée à la boutique en ligne.")}' : (e.type === 'suppression' ? '${T("Elle sera retirée de la boutique en ligne.")}' : '');
    return '<div class="sy-dh"><div class="tx"><h2>' + esc(nomCle(e)) + '</h2><div class="s">' + esc(e.tbl === 'products' && sous ? sous : sousCarte(e)) + '</div></div><span class="et ' + et[0] + '">' + esc(et[1]) + '</span></div>'
      + '<div class="sy-dc" data-pour="' + esc(cle(e)) + '">' + corpsHtml(e) + '</div><div class="sy-dp">' + gestesHtml(e) + '</div>';
  }
  function gestesHtml(e){
    var k = cle(e);
    var g = (e.type !== 'ajout_prod' && e.type !== 'suppression_prod') ? '<button type="button" class="btn" data-fc="' + esc(k) + '" title="' + esc('${T("Les valeurs telles qu’elles sont enregistrées, champ par champ")}') + '">' + SVG_FICHE + ' ' + '${T("Données techniques")}' + '</button>' : '<span></span>';
    if (e.sens === 'prod') return g + '<button type="button" class="btn" data-rp="' + esc(k) + '">' + '${T("Reprendre dans la boutique préparée")}' + '</button>';
    return e.sens === 'conflit' ? g : g + '<button type="button" class="lien" data-ab="' + esc(k) + '">' + '${T("Abandonner ce changement")}' + '</button>';
  }
  function faitsHtml(x){
    if (!x || !(x.prix > 0)) return '';
    var c = prixCtx(x), l = [['${T("Prix")}', argent(x.prix)]];
    if (c && c.rabais) l.push(['${T("Prix soldé")}', argent(x.solde) + ' (−' + pct(c.rabais) + ')']);
    if (c && c.marge != null) l.push(['${T("Marge")}', argent(c.marge) + ' (' + pct(c.margePct) + ')']);
    return '<div class="sy-faits">' + l.map(function(p){ return '<span><em>' + esc(p[0]) + '</em>' + esc(p[1]) + '</span>'; }).join('') + '</div>';
  }
  /* Choisir un changement ne redessine que le volet de droite : la page de la liste ne bouge pas. */
  function choisir(k){
    FOC = k;
    vPub.querySelectorAll('[data-v]').forEach(function(x){ x.classList.toggle('sy-foc', x.getAttribute('data-v') === k); });
    var d = document.getElementById('sy-detail'), e = R.elements.filter(function(x){ return cle(x) === k; })[0];
    if (d) { d.innerHTML = detailHtml(e); brancherDetail(); }
  }
  function ligneHtml(e){
    var k = cle(e);
    return '<article class="sy-rang' + classesDe(e) + '" data-v="' + esc(k) + '"><div class="sy-tete">' + teteHtml(e, true) + '</div></article>';
  }
  function brancherPub(){
    var ri = document.getElementById('rech');
    if (ri) ri.oninput = function(){ RECH = ri.value; dessinerPub(); };
    vPub.querySelectorAll('.puce').forEach(function(b){ b.onclick = function(){ FILTRE = b.getAttribute('data-f'); dessinerPub(); }; });
    vPub.querySelectorAll('[data-aff]').forEach(function(b){ b.onclick = function(){
      AFF = b.getAttribute('data-aff'); try { localStorage.setItem('sz-synchro-aff', AFF); } catch (e) {} dessinerPub();
    }; });
    var ts = document.getElementById('toutSel');
    if (ts) ts.onclick = function(){ var vis = visibles().filter(aPublier), tous = vis.every(function(e){ return SEL[cle(e)]; }); vis.forEach(function(e){ SEL[cle(e)] = !tous; }); dessinerPub(); };
    vPub.querySelectorAll('[data-c]').forEach(function(c){ c.onclick = function(ev){ ev.stopPropagation(); var k = c.getAttribute('data-c'); SEL[k] = !SEL[k]; dessinerPub(); }; });
    vPub.querySelectorAll('[data-v]').forEach(function(t){ t.onclick = function(){ choisir(t.getAttribute('data-v')); }; });
    var pb = document.getElementById('publier'); if (pb) pb.onclick = confirmer;
    brancherDetail();
  }
  function brancherDetail(){
    vPub.querySelectorAll('.opt[data-k]').forEach(function(o){ o.onclick = function(){ var k = o.getAttribute('data-k'); CHOIX[k] = o.getAttribute('data-o'); SEL[k] = true; dessinerPub(); }; });
    vPub.querySelectorAll('[data-ab]').forEach(function(b){ b.onclick = function(){
      var k = b.getAttribute('data-ab'), e = R.elements.filter(function(x){ return cle(x) === k; })[0]; if (!e) return;
      szConfirmer({ danger: true, titre: '${T("Abandonner ce changement")}', texte: '« ' + nomCle(e) + ' » — ' + '${T("La boutique préparée reprendra la version en ligne. Confirmer ?")}', oui: '${T("Abandonner")}' })
        .then(function(ok){ if (ok) unSeul(k, 'prod', '${T("Changement abandonné : la boutique préparée a repris la version en ligne.")}'); });
    }; });
    vPub.querySelectorAll('[data-rp]').forEach(function(b){ b.onclick = function(){ unSeul(b.getAttribute('data-rp'), 'prod', '${T("Repris dans la boutique préparée.")}'); }; });
    vPub.querySelectorAll('[data-fc]').forEach(function(b){ b.onclick = function(){
      var k = b.getAttribute('data-fc'), e = R.elements.filter(function(x){ return cle(x) === k; })[0]; if (!e) return;
      var a = { tbl: e.tbl, cle: e.cle, titre: nomCle(e) };
      szBoite('fiche', a, function(){ ficheEnLigne(a); });
    }; });
  }
  /* (2026-11-27, phase 2) LA FICHE COMPLETE S OUVRE DANS UNE VRAIE FENETRE (szBoite) : une visionneuse, rien a
     relire a sa fermeture. La fenetre fille lit la fiche elle-meme ; sans pont, la feuille d avant, ici. */
  function ficheEnLigne(a){
    ficheComplete(a.titre, '${T("En ligne")}', '${T("Préparée")}', null);
    appeler('config:bt:sync', ['fiche', { tbl: a.tbl, cle: a.cle }]).then(function(r){
      if (!r || !r.ok) { ficheComplete(a.titre, '', '', { err: motif(r) }); return; }
      ficheComplete(a.titre, '${T("En ligne")}', '${T("Préparée")}', { a: r.prod, b: r.test, vivants: r.vivants || [] });
    });
  }
  /* (2026-11-25, sa demande : « un bouton du style afficher les détails complets des changements ») LA FICHE COMPLÈTE :
     chaque champ de la fiche, les deux versions côte à côte ; ce qui change est mis en avant, le reste se replie
     (« Seulement les changements » / « Tout »). Le stock est marqué « vivant » : il ne part jamais. */
  var FC_TOUT = false, FC_DERN = null;
  function ficheComplete(titre, libA, libB, d){
    FC_DERN = [titre, libA, libB, d];
    var h = '<div class="fh sy-fc-t"><h3>' + esc(titre) + '</h3>';
    if (!d) { feuille.innerHTML = h + '<p>' + '${T("Lecture de la fiche…")}' + '</p></div><div class="squel"><i></i><i></i><i></i></div>'; feuille.classList.add('sy-large'); voile.hidden = false; return; }
    if (d.err) { feuille.innerHTML = h + '<p>' + esc(d.err) + '</p></div><div class="ff"><button type="button" class="btn pri" id="fcok">' + '${T("Fermer")}' + '</button></div>'; document.getElementById('fcok').onclick = fermerFiche; return; }
    var A = lire(d.a), Bv = lire(d.b), oa = (A && typeof A === 'object' && !Array.isArray(A)) ? A : { '(valeur)': A }, ob = (Bv && typeof Bv === 'object' && !Array.isArray(Bv)) ? Bv : { '(valeur)': Bv };
    if (A == null) oa = {}; if (Bv == null) ob = {};
    var cles = Object.keys(ob); Object.keys(oa).forEach(function(k){ if (cles.indexOf(k) < 0) cles.push(k); });
    var conn = Object.keys(CHAMPS);
    cles.sort(function(x, y){ var i = conn.indexOf(x), j = conn.indexOf(y); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j) || (x < y ? -1 : 1); });
    var lignes = cles.map(function(k){
      var va = oa[k], vb = ob[k], ch = !egal(va, vb), viv = (d.vivants || []).indexOf(k) >= 0;
      return { k: k, ch: ch && !viv, viv: viv, va: va, vb: vb };
    }).filter(function(l){ return !(estVide(l.va) && estVide(l.vb)); });
    var n = lignes.filter(function(l){ return l.ch; }).length;
    /* (2026-11-28) LA SEULE VUE BRUTE de la Publication, et elle le dit : « Données techniques ». Les valeurs simples
       gardent leur lecture (argent, dates) ; une liste ou un objet s affiche tel qu enregistré. */
    var aff = function(v, k){
      if (PHOTO.test(k)) return photosDelta([], [].concat(v || []).filter(function(u){ return typeof u === 'string'; }));
      var x = lire(v);
      if (estPrim(x)) return primC(x, k);
      var j = JSON.stringify(x, null, 1); return '<code class="sy-brut">' + esc(j.length > 6000 ? j.slice(0, 6000) + ' …' : j) + '</code>';
    };
    h += '<p><b>' + '${T("Données techniques")}' + '</b> · ' + '${T("valeurs enregistrées.")}' + '</p>'
      + '<p>' + n + ' ' + (n > 1 ? '${T("champs modifiés")}' : '${T("champ modifié")}') + ' ' + '${T("sur")}' + ' ' + lignes.length + '</p>'
      + '<div class="sy-quand" role="group"><button type="button" data-fct="0" class="' + (FC_TOUT ? '' : 'on') + '">' + '${T("Seulement les changements")}' + '</button><button type="button" data-fct="1" class="' + (FC_TOUT ? 'on' : '') + '">' + '${T("Toute la fiche")}' + '</button></div></div>'
      + '<div class="sy-fc"><div class="sy-fc-l sy-fc-h"><span></span><span>' + esc(libA) + '</span><span>' + esc(libB) + '</span></div>'
      + lignes.filter(function(l){ return FC_TOUT || l.ch; }).map(function(l){
        return '<div class="sy-fc-l' + (l.ch ? ' ch' : '') + '"><span class="n">' + esc(nomChamp(l.k)) + (l.viv ? ' <i>' + '${T("vivant")}' + '</i>' : '') + (nomChamp(l.k) !== l.k ? '<small class="sy-fc-k">' + esc(l.k) + '</small>' : '') + '</span>'
          + '<span class="a">' + (estVide(l.va) ? VIDE : aff(l.va, l.k)) + '</span><span class="b">' + (estVide(l.vb) ? VIDE : aff(l.vb, l.k)) + '</span></div>';
      }).join('') + '</div>'
      + '<div class="ff"><button type="button" class="btn pri" id="fcok">' + '${T("Fermer")}' + '</button></div>';
    feuille.innerHTML = h; feuille.classList.add('sy-large'); voile.hidden = false;
    document.getElementById('fcok').onclick = fermerFiche;
    feuille.querySelectorAll('[data-fct]').forEach(function(b){ b.onclick = function(){ FC_TOUT = b.getAttribute('data-fct') === '1'; ficheComplete.apply(null, FC_DERN); }; });
  }
  function fermerFiche(){ voile.hidden = true; feuille.classList.remove('sy-large'); }
  function unSeul(k, choix, ok){
    var e = R.elements.filter(function(x){ return cle(x) === k; })[0]; if (!e) return;
    szDire('${T("Un instant…")}', 'att');
    appeler('config:bt:sync', ['appliquer', { tbl: e.tbl, cle: e.cle, choix: choix, jeton: e.jeton }]).then(function(r){
      if (r && r.ok) { szDire(ok, 'bon'); analyser(); } else { szDire(motif(r), 'err'); dessinerPub(); }
    });
  }

  /* La hauteur des photos suit la place RÉELLE : des rangées entières, sans bande vide au bas (appelé avant la mesure des pages). */
  window.szPagesAvant = window.szPagesAvant || {};
  window.szPagesAvant.publication = function(fx, els){
    if (!fx.classList.contains('sy-gal') || !els.length) return;
    var im = els[0].querySelector('.vig'); if (!im) return;
    var st = getComputedStyle(fx), ec = parseFloat(st.rowGap) || 0, h = fx.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom);
    var texte = els[0].offsetHeight - im.offsetHeight;
    if (!(h > 0) || !(texte > 0)) return;
    var n = Math.max(1, Math.floor((h + ec) / (texte + ec + 84)));
    fx.style.setProperty('--sy-ph', Math.max(60, Math.min(170, Math.floor((h + ec) / n - ec - texte) - 1)) + 'px');
  };

  /* ── La publication ── */
  var voile = document.getElementById('voile'), feuille = document.getElementById('feuille');
  var QUAND = 'maintenant';
  function dateLocale(d){ var z = function(n){ return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); }
  /* (2026-11-27, phase 2) LA PUBLICATION S OUVRE DANS UNE VRAIE FENETRE (szBoite 'publier') : formulaire, progression
     et ecran de fin tournent dans la fenetre fille, qui fait elle-meme les appels au pont. Elle recoit des elements
     PLATS (JSON) : tbl, cle, jeton, choix, nom et les libelles d alerte deja traduits (al). Les gestes de l ecran de
     fin qui touchent la page mere (Voir l historique, Annuler cette publication) lui sont RENDUS (szBoiteRendre) :
     c est la mere qui change de vue ou annule, sinon la fenetre fille se fermerait au milieu de l annulation.
     Sans pont, la feuille d avant, ici, sur les memes elements plats. */
  function nomDe(e){ return e.nom != null ? e.nom : nomCle(e); }
  function choixEl(e){ return e.choix != null ? e.choix : choixDe(e); }
  function alDe(e){ return Array.isArray(e.al) ? e.al : alertes(e).map(function(a){ return CTRL[a] || a; }); }
  /* (2026-12-07, sa demande : « une fois publié, la page met ~30 s à se recharger ; on pourrait recliquer et republier »)
     Les éléments publiés QUITTENT la liste à l'instant, sans attendre la nouvelle analyse (≈ 30 s) ; et tant que
     celle-ci tourne, « Publier » reste grisé (voir dessinerPub et confirmer). */
  var FAITS_CLES = [];
  function retirerPublies(cles){
    if (!R || !Array.isArray(cles) || !cles.length) return;
    var k = {}; cles.forEach(function(c){ k[c] = true; });
    R.elements = R.elements.filter(function(e){ return !(aPublier(e) && k[cle(e)]); });
    cles.forEach(function(c){ delete SEL[c]; delete CHOIX[c]; });
    if (ACTIF && k[ACTIF]) ACTIF = visibles()[0] ? cle(visibles()[0]) : null;
    dessiner();
  }
  function confirmer(){
    if (LECTURE) return;
    var l = selection(); if (!l.length) return;
    var plats = l.map(function(e){ return { tbl: e.tbl, cle: e.cle, jeton: e.jeton, choix: choixDe(e), nom: nomCle(e), al: alertes(e).map(function(a){ return CTRL[a] || a; }) }; });
    szBoite('publier', { l: plats }, function(){ ouvrirPublier(plats); }).then(function(r){
      if (!r) return;
      var v = (r && r.valeur) || {};
      if (v.vue === 'hist') vue('hist');
      if (!(Array.isArray(v.annuler) && v.annuler.length)) retirerPublies(v.faits);
      analyser(); historique();
      if (Array.isArray(v.annuler) && v.annuler.length) annuler(v.annuler, null);
    });
  }
  /* Rend a la page mere le geste de l ecran de fin (en fenetre fille), ou le fait ici (sans pont). */
  function geste(v){
    if (window.__szBoite) { v.faits = FAITS_CLES; szBoiteRendre(v); FINI = false; voile.hidden = true; return; }
    FINI = false; voile.hidden = true;
    if (v.vue) vue(v.vue);
  }
  function ouvrirPublier(l){
    if (!l || !l.length) return;
    feuille.classList.remove('sy-large');
    var nP = l.filter(function(e){ return e.tbl === 'products'; }).length, nR = l.length - nP;
    var al = l.filter(function(e){ return alDe(e).length; });
    var demain = new Date(Date.now() + 86400000); demain.setMinutes(0, 0, 0);
    feuille.innerHTML = '<div class="fh"><h3>' + '${T("Publier dans la boutique en ligne ?")}' + '</h3><p>'
      + (nP ? nP + ' ' + '${T("produit(s)")}' : '') + (nP && nR ? ' · ' : '') + (nR ? nR + ' ' + '${T("réglage(s)")}' : '')
      + '. ' + '${T("Mise en ligne immédiate, annulable depuis l’historique.")}' + '</p>'
      + '<label class="sy-f"><span>' + '${T("Nom de la publication")}' + ' <i>' + '${T("(facultatif)")}' + '</i></span><input id="pnom" maxlength="80" placeholder="' + esc('${T("Ex : Collection hiver")}') + '"></label>'
      + '<div class="sy-f"><span>' + '${T("Quand")}' + '</span><div class="sy-quand" role="group">'
      + '<button type="button" data-q="maintenant" class="' + (QUAND === 'maintenant' ? 'on' : '') + '">' + '${T("Maintenant")}' + '</button>'
      + '<button type="button" data-q="plus" class="' + (QUAND === 'plus' ? 'on' : '') + '">' + '${T("Planifier")}' + '</button>'
      + '<input type="datetime-local" id="pquand" value="' + dateLocale(demain) + '"' + (QUAND === 'plus' ? '' : ' hidden') + '></div>'
      + '<small id="pq-aide"' + (QUAND === 'plus' ? '' : ' hidden') + '>' + '${T("À l’heure dite, la version préparée DU MOMENT part (à 10 minutes près).")}' + '</small></div>'
      + (al.length ? '<div class="sy-ctl"><b>' + al.length + ' ' + '${T("élément(s) à vérifier avant le départ")}' + '</b>'
        + al.slice(0, 6).map(function(e){ return '<div><span>' + esc(nomDe(e)) + '</span><em>' + esc(alDe(e).join(' · ')) + '</em></div>'; }).join('')
        + (al.length > 6 ? '<div><em>+ ' + (al.length - 6) + '</em></div>' : '') + '</div>' : '<div class="sy-ok">' + SVG_OK + ' ' + '${T("Contrôle avant départ : rien à signaler.")}' + '</div>')
      + '</div><div class="ff"><button type="button" class="btn" id="non">' + '${T("Annuler")}' + '</button><button type="button" class="btn pri" id="oui"></button></div>';
    voile.hidden = false;
    var oui = document.getElementById('oui'), pq = document.getElementById('pquand');
    var peindre = function(){
      oui.textContent = QUAND === 'plus' ? '${T("Planifier")}' : (al.length ? '${T("Publier quand même")}' : '${T("Publier")}');
      feuille.querySelectorAll('[data-q]').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-q') === QUAND); });
      pq.hidden = QUAND !== 'plus'; document.getElementById('pq-aide').hidden = QUAND !== 'plus';
      var tq = new Date(pq.value).getTime();
      if (tq > 0) document.getElementById('pq-aide').textContent = '${T("Publication prévue {0}, dans la version alors préparée.")}'.split('{0}').join(fenetre(Math.floor(tq / 1000)));
    };
    feuille.querySelectorAll('[data-q]').forEach(function(b){ b.onclick = function(){ QUAND = b.getAttribute('data-q'); peindre(); if (QUAND === 'plus') pq.focus(); }; });
    pq.addEventListener('input', peindre); pq.addEventListener('change', peindre);
    peindre(); document.getElementById('pnom').focus();
    document.getElementById('non').onclick = function(){ voile.hidden = true; };
    oui.onclick = function(){
      var nom = document.getElementById('pnom').value.trim();
      if (QUAND !== 'plus') { publier(l, nom); return; }
      var t = new Date(pq.value).getTime();
      if (!(t > Date.now() + 60000)) { szDire(MOTIFS.quand_passe, 'err', pq); return; }
      planifier(l, nom, Math.floor(t / 1000));
    };
  }
  function planifier(l, nom, quand){
    var oui = document.getElementById('oui'); oui.disabled = true;
    appeler('config:bt:sync', ['planifier', { quand: quand, nom: nom, elements: l.map(function(e){ return { tbl: e.tbl, cle: e.cle, choix: choixEl(e), titre: nomDe(e) }; }) }]).then(function(r){
      if (!r || !r.ok) { oui.disabled = false; szDire(motif(r), 'err'); return; }
      feuille.innerHTML = '<div class="fh"><div class="sy-fin ok">' + SVG_OK + '</div><h3>' + '${T("Publication planifiée")}' + '</h3><p>'
        + (nom ? '« ' + esc(nom) + ' » · ' : '') + l.length + ' ' + '${T("changement(s)")}' + ' · ' + esc(quand_(quand)) + '</p><p>' + '${T("Elle partira {0}, même si l’application est fermée.")}'.split('{0}').join(esc(fenetre(quand))) + ' ' + '${T("Vous pouvez l’annuler depuis l’historique tant qu’elle n’est pas partie.")}' + '</p></div>'
        + '<div class="ff"><button type="button" class="btn" id="vh">' + '${T("Voir l’historique")}' + '</button><button type="button" class="btn pri" id="ok">' + '${T("Terminé")}' + '</button></div>';
      document.getElementById('ok').onclick = function(){ voile.hidden = true; };
      document.getElementById('vh').onclick = function(){ geste({ vue: 'hist' }); };
      if (!window.__szBoite) historique();   // en fenetre fille : la mere relit a la fermeture
    });
  }
  function publier(l, nom){
    var lot = 'p' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8), i = 0, err = 0, faits = [], rates = [];
    feuille.innerHTML = '<div class="fh"><h3 id="ph">' + '${T("Publication en cours…")}' + '</h3><p id="pc">0 / ' + l.length + '</p><div class="prog"><i id="pg"></i></div></div>'
      + '<div class="suivi" id="suivi">' + l.map(function(e, j){ return '<div id="s' + j + '"><span class="st"></span><span>' + esc(nomDe(e)) + '</span></div>'; }).join('') + '</div>'
      + '<div class="ff" id="pf" hidden></div>';
    appeler('config:bt:sync', ['debut', { n: l.length, lot: lot, nom: nom || '' }]).then(suivant);
    function suivant(){
      if (i >= l.length) return fin();
      var e = l[i], ligne = document.getElementById('s' + i);
      ligne.className = 'en'; ligne.firstChild.innerHTML = '<i></i>';
      var sv = document.getElementById('suivi'); sv.scrollTop = Math.max(0, ligne.offsetTop - 4 * 28);   // l article en cours reste au milieu, sans glissiere
      appeler('config:bt:sync', ['appliquer', { tbl: e.tbl, cle: e.cle, choix: choixEl(e), jeton: e.jeton, lot: lot }]).then(function(r){
        if (r && r.ok) { ligne.className = 'ok'; ligne.firstChild.innerHTML = SVG_OK; faits.push(e); }
        else { err++; rates.push(ligne); ligne.className = 'ko'; ligne.firstChild.innerHTML = '✕'; ligne.lastChild.textContent = nomDe(e) + ' — ' + motif(r).replace(/<[^>]+>/g, ''); }
        i++;
        document.getElementById('pg').style.width = Math.round(i * 100 / l.length) + '%';
        document.getElementById('pc').textContent = i + ' / ' + l.length;
        suivant();
      });
    }
    function fin(){
      FINI = true;
      FAITS_CLES = faits.map(cle);
      if (window.__szBoite) szBoiteRendre({ faits: FAITS_CLES });   // remis a la mere meme si la fenetre est fermee par sa croix
      appeler('config:bt:sync', ['fin', { n: l.length, erreurs: err }]);
      document.getElementById('ph').textContent = err ? ('${T("Publication terminée avec")}' + ' ' + err + ' ' + '${T("échec(s)")}') : (nom ? '« ' + nom + ' » ' + '${T("est en ligne")}' : '${T("La publication est en ligne")}');
      document.getElementById('pc').textContent = (l.length - err) + ' ' + '${T("changement(s) en ligne.")}' + (err ? ' ' + '${T("Les éléments en échec restent dans « À publier ».")}' : '');
      /* La fin : les echecs seulement, avec leur raison (six au plus, le reste est compte) ; rien a relire si tout est parti. */
      var sv = document.getElementById('suivi'); sv.className = 'suivi bilan'; sv.scrollTop = 0; sv.hidden = !rates.length; sv.innerHTML = '';
      rates.slice(0, 6).forEach(function(d){ sv.appendChild(d); });
      if (rates.length > 6) { var pl = document.createElement('div'); pl.textContent = '+ ' + (rates.length - 6); sv.appendChild(pl); }
      var pf = document.getElementById('pf'); pf.hidden = false;
      /* (2026-11-25) L'ÉCRAN DE FIN : « Annuler cette publication » tout de suite, sans aller chercher dans l'historique. */
      pf.innerHTML = (faits.length ? '<button type="button" class="btn dgr" id="annl">' + '${T("Annuler cette publication")}' + '</button><span style="flex:1"></span>' : '')
        + '<button type="button" class="btn" id="vh">' + '${T("Voir l’historique")}' + '</button><button type="button" class="btn pri" id="ok">' + '${T("Terminé")}' + '</button>';
      document.getElementById('ok').onclick = function(){ FINI = false; voile.hidden = true; };
      var an = document.getElementById('annl');
      if (an) an.onclick = function(){
        szConfirmer({ danger: true, titre: '${T("Annuler cette publication")}', texte: faits.length + ' ' + '${T("changement(s). La version précédente sera rétablie. Le stock est conservé.")}', oui: '${T("Annuler cette publication")}' })
          .then(function(ok){
            if (!ok) return;
            an.disabled = true;
            appeler('config:bt:sync', ['historique']).then(function(h){
              var ids = (h && h.ok ? (h.envois || []) : []).filter(function(x){ return x.lot === lot && !x.annule; }).map(function(x){ return x.id; });
              if (!ids.length) { szDire('${T("Rien à annuler pour cette publication.")}', 'att'); return; }
              if (window.__szBoite) { geste({ annuler: ids }); return; }
              voile.hidden = true; annuler(ids, an);
            });
          });
      };
      document.getElementById('vh').onclick = function(){ geste({ vue: 'hist' }); };
      if (!window.__szBoite) { retirerPublies(FAITS_CLES); analyser(); historique(); }   // en fenetre fille : la mere relit a la fermeture
    }
  }

  /* ── L'historique ── */
  function historique(){
    appeler('config:bt:sync', ['historique']).then(function(r){ HI = r && r.ok ? (r.envois || []) : { err: motif(r) }; NOMS = (r && r.noms) || {}; dessinerHist(); });
    appeler('config:bt:sync', ['planifs']).then(function(r){ PL = r && r.ok ? (r.planifs || []) : []; dessinerHist(); });
  }
  function quand_(t){ return quand(t); }
  /* (2026-11-26, l'essai de la Chemise Walla) LA FENÊTRE DE DÉPART : le réveil du serveur passe toutes les 10 minutes,
     donc une publication planifiée part entre l'heure dite et 10 minutes plus tard (plus tôt si l'application est
     ouverte : son compteur la fait partir à la minute). On le DIT au lieu de laisser deviner. */
  function hm(s){ var d = new Date(s * 1000); try { return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); } catch (e) { return d.toTimeString().slice(0, 5); } }
  function fenetre(s){ return '${T("entre {0} et {1}")}'.split('{0}').join(hm(s)).split('{1}').join(hm(s + 600)); }
  function lots(){
    var out = [], par = {};
    (HI || []).forEach(function(x){
      var k = x.lot || ('m' + Math.floor(x.le / 120));   // avant les publications : les envois d'une même minute
      if (!par[k]) { par[k] = { k: k, le: x.le, par: x.par, el: [] }; out.push(par[k]); }
      par[k].el.push(x);
    });
    return out;
  }
  function quand(s){
    var d = new Date(s * 1000);
    try { return d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }); } catch (e) { return d.toLocaleString(); }
  }
  function dessinerHist(){
    if (HI === null) { vHist.innerHTML = '<div class="squel"><i></i><i></i><i></i></div>'; return; }
    if (HI.err) { vHist.innerHTML = '<div class="etat"><div class="in"><p>' + HI.err + '</p></div></div>'; return; }
    var L = lots();
    /* (2026-11-25) Les publications PLANIFIÉES, en tête : celles qui attendent (annulables), et celles parties avec des échecs. */
    var pl = (PL || []).filter(function(p){ return p.etat === 'attente' || p.etat === 'cours' || (p.etat === 'fait' && p.bilan && p.bilan.erreurs && p.bilan.erreurs.length); });
    var hp = pl.length ? '<div class="sy-pl-t">' + '${T("Planifiées")}' + '</div>' + pl.map(function(p){
      var et = p.etat === 'attente' ? '${T("partira {0}")}'.split('{0}').join(fenetre(p.quand)) : (p.etat === 'cours' ? '${T("en cours")}' : (p.bilan.ok + ' ' + '${T("en ligne")}' + ', ' + p.bilan.erreurs.length + ' ' + '${T("en échec")}'));
      return '<div class="sy-pl"><div class="sy-pl-i"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></div>'
        + '<div class="sy-pl-x"><div class="q">' + (p.nom ? '« ' + esc(p.nom) + ' » · ' : '') + esc(quand(p.quand)) + '</div><div class="w">' + p.elements.length + ' ' + '${T("changement(s)")}' + (p.par ? ' · ' + '${T("par")}' + ' ' + esc(p.par) : '') + ' · ' + esc(et) + '</div>'
        + (p.etat === 'fait' ? '<div class="w">' + p.bilan.erreurs.slice(0, 4).map(function(x){ return esc((x.titre || x.cle) + ' — ' + motif({ motif: x.motif })); }).join('<br>') + '</div>' : '') + '</div>'
        + (p.etat === 'attente' ? '<button type="button" class="mini" data-dp="' + p.id + '">' + '${T("Annuler la planification")}' + '</button>' : '') + '</div>';
    }).join('') : '';
    if (!L.length && hp) { vHist.innerHTML = '<div class="hist">' + hp + '</div>'; brancherPl(); return; }
    if (!L.length) { vHist.innerHTML = '<div class="etat"><div class="in"><div class="rond"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></div><h3>' + '${T("Aucune publication")}' + '</h3><p>' + '${T("Aucune publication.")}' + '</p></div></div>'; return; }
    vHist.innerHTML = '<div class="hist">' + hp + (hp ? '<div class="sy-pl-t">' + '${T("Publiées")}' + '</div>' : '') + L.map(function(g){
      var actifs = g.el.filter(function(x){ return !x.annule; }).length;
      return '<div class="lot' + (OUVERTS[g.k] ? ' ouvert' : '') + '" data-l="' + esc(g.k) + '"><div class="lt"><div><div class="q">' + (NOMS[g.k] ? '« ' + esc(NOMS[g.k]) + ' » · ' : '') + esc(quand(g.le)) + '</div>'
        + '<div class="w">' + g.el.length + ' ' + (g.el.length > 1 ? '${T("changements")}' : '${T("changement")}') + (g.par ? ' · ' + '${T("par")}' + ' ' + esc(g.par) : '')
        + (actifs < g.el.length ? ' · ' + (g.el.length - actifs) + ' ' + '${T("annulé(s)")}' : '') + '</div></div>'
        + '<svg class="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></div>'
        + '<div class="li">' + g.el.map(function(x){
          return '<div class="el' + (x.annule ? ' annule' : '') + '"><span class="t">' + esc(x.tbl === 'products' ? (x.titre || x.cle) : (CLES[x.cle] || x.titre || x.cle)) + '</span>'
            + '<span class="x">' + (x.creation ? '${T("créé")}' : x.suppression ? '${T("retiré")}' : '${T("modifié")}') + '</span>'
            + (x.annule ? '<span class="x">' + '${T("annulé")}' + '</span>' : '<button type="button" class="mini" data-a="' + x.id + '">' + '${T("Annuler l’envoi")}' + '</button>') + '</div>'
            + (OUVERTS[g.k] ? detailEnvoi(x) : '');
        }).join('') + (actifs > 1 ? '<div class="bas"><button type="button" class="mini" data-al="' + esc(g.k) + '">' + '${T("Annuler toute la publication")}' + '</button></div>' : '') + '</div></div>';
    }).join('') + '</div>';
    brancherPl(); brancherFc();
    vHist.querySelectorAll('.lot .lt').forEach(function(t){ t.onclick = function(){ var k = t.parentNode.getAttribute('data-l'); OUVERTS[k] = !OUVERTS[k]; if (OUVERTS[k]) chargerDetails(k); dessinerHist(); }; });
    vHist.querySelectorAll('[data-a]').forEach(function(b){ b.onclick = function(){
      var id = +b.getAttribute('data-a'), x = (HI || []).filter(function(y){ return y.id === id; })[0]; if (!x) return;
      szConfirmer({ danger: true, titre: '${T("Annuler l’envoi")}', texte: '« ' + (x.tbl === 'products' ? (x.titre || x.cle) : (CLES[x.cle] || x.titre || x.cle)) + ' » — ' + '${T("La version précédente sera rétablie. Le stock est conservé.")}', oui: '${T("Annuler l’envoi")}' })
        .then(function(ok){ if (ok) annuler([id], b); });
    }; });
    vHist.querySelectorAll('[data-al]').forEach(function(b){ b.onclick = function(){
      var g = lots().filter(function(x){ return x.k === b.getAttribute('data-al'); })[0]; if (!g) return;
      var ids = g.el.filter(function(x){ return !x.annule; }).map(function(x){ return x.id; });
      szConfirmer({ danger: true, titre: '${T("Annuler toute la publication")}', texte: ids.length + ' ' + '${T("changement(s). La version précédente sera rétablie. Le stock est conservé.")}', oui: '${T("Annuler toute la publication")}' })
        .then(function(ok){ if (ok) annuler(ids, b); });
    }; });
  }
  /* (2026-11-25) Le détail d'un envoi : les mêmes tuiles « avant → après » que la Publication, lues à l'ouverture du lot. */
  function detailEnvoi(x){
    var d = DET[x.id];
    if (!d) return '<div class="sy-hd"><span class="sy-hd-att">' + '${T("Lecture du détail…")}' + '</span></div>';
    if (!d.ok) return '<div class="sy-hd"><span class="sy-hd-att">' + esc(motif(d)) + '</span></div>';
    var visH = (d.champs || []).filter(function(c){ return !c.tech; });
    if (!visH.length) return '<div class="sy-hd"><span class="sy-hd-att">' + '${T("Changement technique, sans effet visible.")}' + '</span></div>';
    var e = { tbl: x.tbl, cle: x.cle, type: 'modif', photos: d.photos ? { prod: d.photos.avant || [], test: d.photos.apres || [] } : null, ctx: d.ctx || null };
    return '<div class="sy-hd"><div class="sy-tuiles">' + visH.map(function(c){ return tuile(e, { champ: c.champ, prod: c.avant, test: c.apres, delta: c.delta }, []); }).join('') + '</div>'
      + '<div class="sy-plus"><button type="button" class="btn" data-hfc="' + x.id + '">' + SVG_FICHE + ' ' + '${T("Afficher la fiche complète")}' + ' <span class="sy-mut">· ' + '${T("Données techniques")}' + '</span></button></div></div>';
  }
  function chargerDetails(k){
    var g = lots().filter(function(y){ return y.k === k; })[0]; if (!g) return;
    g.el.filter(function(x){ return !DET[x.id]; }).slice(0, 25).forEach(function(x){
      DET[x.id] = null;
      appeler('config:bt:sync', ['detail', { id: x.id }]).then(function(r){ DET[x.id] = r && r.ok ? r : (r || { ok: false, motif: 'echec' }); dessinerHist(); });
    });
  }
  function brancherFc(){
    vHist.querySelectorAll('[data-hfc]').forEach(function(b){ b.onclick = function(){
      var id = +b.getAttribute('data-hfc'), d = DET[id], x = (HI || []).filter(function(y){ return y.id === id; })[0]; if (!d || !x) return;
      var aH = { titre: x.tbl === 'products' ? (x.titre || x.cle) : (CLES[x.cle] || x.titre || x.cle), d: { a: d.avant, b: d.apres, vivants: x.tbl === 'products' ? ['stock', 'warehouseLocations', 'stockReserve', 'reserved'] : [] } };
      szBoite('ficheHist', aH, function(){ ficheComplete(aH.titre, '${T("Avant")}', '${T("Après")}', aH.d); });
    }; });
  }
  function brancherPl(){
    vHist.querySelectorAll('[data-dp]').forEach(function(b){ b.onclick = function(){
      var id = +b.getAttribute('data-dp');
      szConfirmer({ danger: true, titre: '${T("Annuler la planification")}', texte: '${T("La publication planifiée sera annulée.")}', oui: '${T("Annuler la planification")}' })
        .then(function(ok){ if (!ok) return; b.disabled = true;
          appeler('config:bt:sync', ['deplanifier', { id: id }]).then(function(r){ if (r && r.ok) szDire('${T("Planification annulée.")}', 'bon'); else szDire(motif(r), 'err'); historique(); }); });
    }; });
  }
  function annuler(ids, bouton){
    if (bouton) bouton.disabled = true;   // null : annulation rendue par la fenetre fille de la publication
    var i = 0, err = 0, dernier = null;
    (function suivant(){
      if (i >= ids.length) {
        szDire(err ? (err + ' ' + '${T("annulation(s) impossible(s) :")}' + ' ' + dernier) : '${T("Annulé : la boutique en ligne a retrouvé sa version d’avant.")}', err ? 'err' : 'bon');
          historique(); analyser(); return;
      }
      appeler('config:bt:sync', ['annuler', { id: ids[i] }]).then(function(r){ if (!r || !r.ok) { err++; dernier = motif(r); } i++; suivant(); });
    })();
  }

  /* ── Les vues ── */
  function vue(v){
    document.querySelectorAll('.seg button').forEach(function(b){ var on = b.getAttribute('data-vue') === v; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    vPub.hidden = v !== 'pub'; vHist.hidden = v !== 'hist';
    if (v === 'hist' && HI === null) historique();
  }
  document.querySelectorAll('.seg button').forEach(function(b){ b.onclick = function(){ vue(b.getAttribute('data-vue')); }; });
  document.getElementById('rafr').onclick = function(){ if (!LECTURE) { analyser(); if (!vHist.hidden) historique(); } };
  document.addEventListener('keydown', function(ev){ if (ev.key === 'Escape' && !voile.hidden && !document.getElementById('pf')) fermerFiche(); });
  /* (2026-11-25, sa demande) LES RACCOURCIS — vue « À publier », hors d'un champ de saisie et hors d'une feuille ouverte :
     ↑ ↓ (ou J K) passent d'un changement à l'autre ; Espace l'inclut ou l'exclut ;
     / cherche ; Échap vide la recherche ; V change d'affichage ; Ctrl + Entrée publie. */
  document.addEventListener('keydown', function(ev){
    if (vPub.hidden || !voile.hidden || !R) return;
    var t = ev.target, saisie = t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); if (selection().length) confirmer(); return; }
    if (saisie) { if (ev.key === 'Escape' && t.id === 'rech') { RECH = ''; t.value = ''; dessinerPub(); t.blur(); } if (ev.key === 'ArrowDown' && t.id === 'rech') { ev.preventDefault(); t.blur(); bouger(1); } return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var k = ev.key;
    if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'j' || k === 'J') { ev.preventDefault(); bouger(1); }
    else if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'k' || k === 'K') { ev.preventDefault(); bouger(-1); }
    else if (k === ' ' && FOC) { ev.preventDefault(); var e = R.elements.filter(function(x){ return cle(x) === FOC; })[0]; if (e && aPublier(e)) { SEL[FOC] = !SEL[FOC]; dessinerPub(); } }
    else if (k === '/') { ev.preventDefault(); var ri = document.getElementById('rech'); if (ri) ri.focus(); }
    else if (k === 'v' || k === 'V') { AFF = AFF === 'liste' ? 'cartes' : 'liste'; try { localStorage.setItem('sz-synchro-aff', AFF); } catch (e2) {} dessinerPub(); }
  });
  function bouger(d){
    var v = visibles(); if (!v.length) return;
    var i = -1; v.forEach(function(e, j){ if (cle(e) === FOC) i = j; });
    i = Math.max(0, Math.min(v.length - 1, i < 0 ? 0 : i + d));
    choisir(cle(v[i]));
    // sur une autre page de la liste : on y va
    var fx = document.getElementById('flux'), el = fx && fx.querySelector('.sy-foc'), st = _szPg.pages.publication;
    for (var n = 0; el && st && el.style.display === 'none' && n < (st.nbVis || 1); n++) { st.page = Math.max(0, st.page + d); szPagesAjuster(fx); }
  }
  /* (2026-11-25, sa capture : « on clique Publier, il n'y avait rien ; on fait un changement, on reclique : ça ne se recharge
     pas ») La fenêtre déjà ouverte revenait au premier plan avec l'analyse d'avant. Elle se RELANCE maintenant chaque fois
     qu'elle revient devant (clic sur « Publier », Alt+Tab…) — sauf pendant une lecture ou une publication, et pas plus
     d'une fois toutes les 3 secondes. Les cases cochées et les conflits tranchés sont gardés (voir analyser). */
  var DERNIERE = Date.now();
  /* (2026-11-25, sa capture en 9.2.38 : de retour sur « Publier » (« À jour »), l'écran de fin de la publication d'avant
     était encore là) Un retour sur la fenêtre FERME ce qui appartient au passé — l'écran de fin, la fiche complète, la
     planification confirmée — puis relit. Seule une publication EN COURS (ou une confirmation pas encore répondue) reste. */
  function relancer(force){
    if (window.__szBoite) return;   // la fenetre fille (szBoite) ne montre que sa fiche : rien a relire ni a fermer
    if (!voile.hidden && (FINI || feuille.classList.contains('sy-large') || document.getElementById('vh'))) { FINI = false; fermerFiche(); }
    if (LECTURE || !voile.hidden) return;
    if (force !== true && Date.now() - DERNIERE < 3000) return;
    DERNIERE = Date.now(); analyser(); if (!vHist.hidden) historique();
  }
  // La fenêtre ANCRÉE dans la fenêtre principale ne reçoit pas « focus » : la coquille appelle szRevenir (main.js).
  window.szRevenir = function(){ relancer(true); };
  window.addEventListener('focus', relancer);
  document.addEventListener('visibilitychange', function(){ if (!document.hidden) relancer(); });
  /* (2026-11-27, phase 2) En fenetre fille (szBoite) : la fiche demandee, seule a l ecran — sans relancer
     l analyse entiere de la boutique, dont elle n a pas besoin. */
  if (!szBoiteSiDemandee({
    fiche: function(a){ if (a && a.tbl) ficheEnLigne(a); },
    ficheHist: function(a){ if (a && a.d) ficheComplete(a.titre, '${T("Avant")}', '${T("Après")}', a.d); },
    publier: function(a){ if (a && Array.isArray(a.l) && a.l.length) ouvrirPublier(a.l); }
  })) analyser();
})();
</script></body></html>`;
}

module.exports = { pageSynchro };
