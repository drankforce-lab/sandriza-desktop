'use strict';

/*
 * FENÊTRE « TABLEAU DE BORD » — NATIVE, EN DIRECT
 * =============================================================================
 * Refaite le 2026-10-12 d'après sa démo approuvée (« 100 % dynamique », sur le
 * modèle d'un tableau de bord d'inventaire) : trois rangées qui TIENNENT dans la
 * fenêtre, sans aucune barre de défilement (sa règle du même jour) :
 *   1. l'activité des commandes (à confirmer, à préparer, à expédier, en
 *      livraison) avec le parcours du jour, et l'inventaire ;
 *   2. la courbe des arrivées (aujourd'hui contre hier, ou la semaine / le mois
 *      contre la période d'avant) et le fil « En direct » des dernières commandes ;
 *   3. les produits (jauge des variantes en stock), les meilleures ventes avec
 *      leurs photos, et les commandes par canal.
 *
 * ⚠⚠ PLUS DE TUILES (sa décision du même jour : « il n'y a plus lieu de garder
 * aucune tuile de ce genre »). Ce qui attend un geste se lit dans le bouton
 * « À traiter » de la barre (2026-10-27 : les puces, une par sujet, passaient sur
 * deux lignes) : il porte le total, et sa liste donne une ligne cliquable par
 * sujet, ce qui presse en tête et ce qui est à zéro en gris, en bas.
 *
 * ⚠⚠ IL SE RELIT TOUT SEUL (toutes les 12 s), même quand on travaille dans un
 * autre module — mais il N'ENVOIE AUCUNE NOTIFICATION : les annonces sont le
 * métier du veilleur (sa demande). Une commande neuve se signale ici en glissant
 * dans le fil, rien de plus.
 *
 * ⚠ LE CALCUL VIT DANS LE SITE (Admin._tableauVivant, sans DOM) : cette fenêtre
 * ne fait que dessiner. Dupliquer les sommes ici, c'était garantir deux chiffres
 * qui ne s'accordent plus au premier ajustement.
 *
 * ⚠ GARDÉS : le Mode exclusif (super-administrateur), la dernière sauvegarde
 * (lue à part, réseau), l'avis de taux de change, les cadenas en direct et
 * l'éclair « Lancer la préparation » (verrou relu au clic).
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, LIEU, SEP_DEC } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('tableau');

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
.corps{flex:1 1 auto;min-height:0;padding:.75rem 1rem;overflow:hidden;
  display:flex;flex-direction:column;gap:.65rem}
.corps>*{flex:0 0 auto}
select,button{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.3rem .55rem;cursor:pointer}
select:focus,button:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.mini{padding:.12rem .45rem;font-size:.74rem}
.avis{font-size:.78rem;line-height:1.45;border-radius:9px;padding:.4rem .7rem;
  background:rgba(245,158,11,.11);border:1px solid rgba(245,158,11,.42);color:var(--tx-or2)}
.avis.err{background:rgba(248,113,113,.1);border-color:rgba(248,113,113,.5);color:var(--tx-err2)}

/* ── LA BARRE : période, en direct, puces à faire, pastille des zéros ── */
.barre{display:flex;align-items:center;gap:.45rem .6rem;flex-wrap:wrap}
.soldes{display:inline-flex;gap:.35rem;flex-wrap:wrap}
.solde{display:inline-flex;align-items:center;gap:.3rem;font-size:.74rem;padding:.18rem .55rem;border-radius:99px;border:1px solid var(--v10);color:var(--tx2);white-space:nowrap}
.solde b{color:var(--tx);font-weight:600}
button.solde.lien{font:inherit;font-size:.74rem;background:none;cursor:pointer;transition:border-color .13s ease,background-color .13s ease}
button.solde.lien:hover{border-color:var(--or);background:var(--v05)}
button.solde.lien:focus-visible{outline:2px solid var(--or);outline-offset:2px}
.solde.bas{border-color:var(--tx-err);color:var(--tx-err)}
.solde.muet{border-style:dashed}   /* (pas d opacité : le texte gris passait sous le seuil de contraste) */
.direct{display:inline-flex;align-items:center;gap:.4rem;font-size:.72rem;font-weight:700;color:var(--tx-ok);
  background:rgba(34,197,94,.12);padding:.16rem .6rem;border-radius:99px;white-space:nowrap}
.direct i{width:7px;height:7px;border-radius:99px;background:currentColor;animation:tb-pouls 1.8s ease-out infinite}
html.jour .direct{color:#22663a}
@keyframes tb-pouls{0%{box-shadow:0 0 0 0 rgba(34,197,94,.55)}100%{box-shadow:0 0 0 8px rgba(34,197,94,0)}}
.periode{display:inline-flex;gap:3px;padding:3px;border-radius:9px;background:var(--v04);border:1px solid var(--v10)}
.periode button{border:0;background:transparent;border-radius:6px;padding:.18rem .65rem;font-size:.76rem;font-weight:600;color:var(--tx2)}
.periode button.on{background:var(--or);color:#1a1208}
.zeros{position:relative}
.zero-pop{position:absolute;top:130%;left:0;z-index:20;min-width:15rem;background:var(--f-carte);border:1px solid var(--v12);
  border-radius:10px;padding:.5rem .7rem;box-shadow:0 12px 28px rgba(0,0,0,.35);font-size:.78rem;color:var(--tx2)}
.zero-pop div{display:flex;justify-content:space-between;gap:1rem;padding:.16rem 0}
/* « À TRAITER » (2026-10-27, sa demande : la rangée de puces passait sur deux lignes). UN bouton ; la liste s ouvre
   dessous, une ligne par sujet, cliquable. Les sujets à zéro restent en bas, en gris. */
.afaire{display:inline-flex;align-items:center;gap:.4rem;font-size:.76rem;font-weight:600;padding:.18rem .65rem;border-radius:99px;
  background:var(--v06);border:1px solid var(--v14);white-space:nowrap}
.afaire b{font-size:.68rem;font-weight:800;min-width:1.2rem;padding:0 .35rem;border-radius:99px;background:var(--tx-att);color:#1a1208;text-align:center}
html.jour .afaire b{color:var(--tx-sur-accent)}
.afaire.urgent{border-color:rgba(248,113,113,.55);color:var(--tx-err2)}
.afaire.urgent b{background:transparent;color:inherit;box-shadow:inset 0 0 0 1px currentColor}
html.jour .afaire.urgent b{color:inherit}
.afaire.rien{color:var(--tx2);font-weight:500;border-style:dashed}
.zero-pop.af{min-width:19rem;padding:.4rem}
.zero-pop.af button{display:flex;width:100%;justify-content:space-between;gap:1rem;border:0;background:transparent;border-radius:7px;
  padding:.34rem .5rem;font-size:.8rem;color:var(--tx);text-align:left}
.zero-pop.af button:hover{background:var(--v08)}
.zero-pop.af button.urgent{color:var(--tx-err2)}
.zero-pop.af button b{font-variant-numeric:tabular-nums}
.zero-pop.af button span::first-letter{text-transform:uppercase}
.zero-pop.af .sep{height:1px;background:var(--v10);margin:.35rem .3rem;padding:0}
.zero-pop.af .z{padding:.14rem .5rem;color:var(--tx3);font-size:.74rem}
.kpi.obj{margin-left:auto;min-width:10.5rem}
.kpi.obj .v small{font-size:.7rem;font-weight:500;color:var(--tx2)}
.obj-barre{position:relative;height:6px;border-radius:99px;background:var(--v08);margin:.2rem 0 .15rem}
.obj-barre i{position:absolute;left:0;top:0;bottom:0;border-radius:99px;background:var(--tx-or)}
.obj-barre b{position:absolute;top:-3px;width:2px;height:12px;background:var(--tx2);transform:translateX(-1px)}
.szc-boite.bilan{max-width:30rem;width:100%}
.bl-tete{display:flex;align-items:center;gap:.8rem;margin-bottom:1rem}
.bl-tete h3{margin:0}.bl-tete p{margin:.1rem 0 0;font-size:.8rem;color:var(--tx2);text-transform:capitalize}
.bl-ic{width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;flex:0 0 auto;
  background:rgba(var(--or-rgb),.14);color:var(--or)}
.bilan .bl-hero{display:flex;align-items:baseline;justify-content:space-between;gap:1rem;padding:.85rem 1rem;border-radius:12px;
  border:1px solid rgba(var(--or-rgb),.3);background:linear-gradient(135deg,rgba(var(--or-rgb),.12),rgba(var(--or-rgb),.03));margin-bottom:.9rem}
.bilan .bl-hero span{font-size:.72rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--tx2)}
.bilan .bl-hero b{font-size:1.7rem;font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:-.01em}
.bilan h4{margin:.2rem 0 .45rem;font-size:.66rem;text-transform:uppercase;letter-spacing:.08em;color:var(--tx2)}
.bl-tuiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem;margin-bottom:.8rem}
.bl-tuiles.deux{grid-template-columns:repeat(2,minmax(0,1fr))}
.bl-t{display:flex;flex-direction:column;gap:.15rem;padding:.65rem .75rem;border-radius:10px;border:1px solid var(--v08);background:var(--v03)}
.bl-t b{font-size:1.35rem;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.1}
.bl-t span{font-size:.74rem;color:var(--tx2);line-height:1.25}
.bl-t.fort{border-color:rgba(var(--or-rgb),.45)}.bl-t.fort b{color:var(--or)}
.bl-obj{padding:.65rem .75rem;border-radius:10px;border:1px solid var(--v08);background:var(--v03);margin-bottom:.2rem}
.bl-obj-l{display:flex;justify-content:space-between;font-size:.8rem;color:var(--tx2);margin-bottom:.4rem}
.bl-obj-l b{color:var(--tx);font-variant-numeric:tabular-nums}
.bl-barre{height:6px;border-radius:99px;background:var(--v08);overflow:hidden}
.bl-barre i{display:block;height:100%;border-radius:99px;background:var(--or)}
.bl-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1.2rem;margin:.4rem 0 .2rem}
.bl-g h4{margin:0 0 .35rem;font-size:.66rem;text-transform:uppercase;letter-spacing:.08em;color:var(--tx2)}
.bl-l{display:flex;justify-content:space-between;gap:1rem;padding:.22rem 0;border-bottom:1px solid var(--v07);font-size:.86rem}
.bl-l b{font-variant-numeric:tabular-nums}
.zero-pop.af .tit{padding:.1rem .5rem .25rem;font-size:.64rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--tx3)}
.barre .droite{margin-left:auto;display:flex;align-items:center;gap:.5rem;font-size:.76rem;color:var(--tx2);white-space:nowrap}

/* ── LA GRILLE : trois rangées, celle du milieu prend ce qui reste ── */
.grille{flex:1 1 auto;min-height:0;display:grid;gap:.65rem;grid-template-columns:repeat(12,minmax(0,1fr));
  grid-template-rows:auto minmax(0,1fr) auto}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:12px;padding:.65rem .85rem;min-width:0;min-height:0;overflow:hidden}
.carte h2{margin:0 0 .5rem;font-size:.68rem;text-transform:uppercase;letter-spacing:.09em;color:var(--tx2);font-weight:700;
  display:flex;align-items:center;gap:.5rem}
.carte h2 .aside{margin-left:auto;text-transform:none;letter-spacing:0;font-weight:500;color:var(--tx3);font-size:.72rem}
.c8{grid-column:span 8}.c4{grid-column:span 4}.c3{grid-column:span 3}.c5{grid-column:span 5}
@media (max-width:1240px){.r1a,.r2a{grid-column:span 7}.r1b,.r2b{grid-column:span 5}}

/* rangée 1 : l activité et l inventaire */
.flux{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.5rem}
.etape{position:relative;text-align:center;padding:.45rem .3rem .55rem;border-radius:10px;border:1px solid var(--v07);
  background:var(--v03);cursor:pointer;transition:border-color .2s}
.etape:hover{border-color:var(--or)}
.etape .n{font-size:1.75rem;font-weight:300;line-height:1.1;color:inherit;font-variant-numeric:tabular-nums}
.etape .lib{font-size:.66rem;font-weight:700;color:var(--tx2);text-transform:uppercase;letter-spacing:.05em;white-space:nowrap}
.etape::after{content:"";position:absolute;left:26%;right:26%;bottom:0;height:3px;border-radius:3px 3px 0 0;background:currentColor;opacity:.8}
.parcours{margin-top:.55rem;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:.7rem;align-items:center;font-size:.73rem;color:var(--tx2)}
.parcours b{color:var(--tx)}
.p-barre{display:flex;gap:3px;height:9px;border-radius:5px;overflow:hidden;background:var(--v05)}
.p-barre i{transition:flex .6s ease}
.inv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45rem}
.inv>div{background:var(--v03);border:1px solid var(--v07);border-radius:10px;padding:.4rem .6rem;cursor:pointer}
.inv .k{font-size:.62rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2)}
.inv .v{font-size:1.3rem;font-weight:300;font-variant-numeric:tabular-nums;white-space:nowrap}
.inv .v.err{color:var(--tx-err)}.inv .v.att{color:var(--tx-att)}
.valeur{display:flex;justify-content:space-between;align-items:baseline;margin-top:.5rem;font-size:.74rem;color:var(--tx2)}
.valeur b{font-size:.98rem;color:var(--tx);font-variant-numeric:tabular-nums}
.valeur.v2{margin-top:.2rem}

/* rangée 2 : la courbe et le fil */
.courbe{display:flex;flex-direction:column}
.kpis{display:flex;gap:1.5rem;margin-bottom:.1rem}
.kpi .k{font-size:.62rem;font-weight:700;color:var(--tx2);text-transform:uppercase;letter-spacing:.07em}
.kpi .v{font-size:1.2rem;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.2}
.kpi .d{font-size:.68rem;font-weight:700;color:var(--tx3)}
.kpi .d.haut{color:var(--tx-ok)}.kpi .d.bas{color:var(--tx-err)}
.zone{flex:1 1 auto;min-height:0;position:relative}
.zone svg{position:absolute;inset:0;width:100%;height:100%}
.legende{display:flex;gap:1rem;font-size:.68rem;color:var(--tx2)}
.legende span::before{content:"";display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:.35rem;vertical-align:middle;background:var(--tx-or)}
.legende span.avant::before{background:repeating-linear-gradient(90deg,var(--tx3) 0 4px,transparent 4px 7px)}
.direct-carte{display:flex;flex-direction:column}
.fil{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:6px;overflow:hidden}
/* Les onglets Commandes | Retours de la carte En direct, et le parcours des retours (2026-10-12). */
.dir-ong{margin-left:auto;display:inline-flex;gap:2px;padding:2px;border-radius:9px;background:var(--v04);border:1px solid var(--v10)}
.dir-ong button{border:0!important;background:transparent!important;color:var(--tx2);font-size:.72rem;font-weight:600;padding:.22rem .6rem;border-radius:7px;min-height:0;
  display:inline-flex;align-items:center;gap:.35rem;transition:background .2s,color .2s}
.dir-ong button:hover{color:var(--tx)}
.dir-ong button[aria-selected="true"]{background:rgba(var(--or-rgb),.18)!important;color:var(--tx);box-shadow:inset 0 -2px 0 var(--or)}
.dir-ong button b{font-size:.66rem;padding:0 .38rem;border-radius:99px;background:var(--tx-att);color:#1a1208}
html.jour .dir-ong button b{color:var(--tx-sur-accent)}
.courbe h2 .dir-ong{margin-left:.7rem}
.r-parcours{display:flex;align-items:flex-start;margin:4px 0 10px}
/* LES ÉTAPES D UN RETOUR EN LIGNE, PAS EN TUILES (2026-10-13, sa demande : « je n aime pas les tuiles ») : des
   pastilles reliées par un trait, comme le suivi d un colis. Le trait se colore jusqu aux étapes occupées. */
.r-et{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;position:relative}
.r-et::before{content:"";position:absolute;top:13px;right:50%;width:100%;height:2px;background:var(--v10)}
.r-et:first-child::before{display:none}
.r-et.plein::before{background:linear-gradient(90deg,var(--v10),rgba(var(--or-rgb),.55))}
.r-et b{position:relative;display:grid;place-items:center;min-width:28px;height:28px;padding:0 7px;border-radius:99px;box-sizing:border-box;
  background:var(--f-carte);border:2px solid var(--v10);font-size:.8rem;font-weight:800;color:var(--tx3);font-variant-numeric:tabular-nums;
  transition:box-shadow .2s,border-color .2s}
.r-et.plein b{border-color:var(--tx-or);color:var(--tx)}
.r-et.chaud b{background:var(--tx-att);border-color:var(--tx-att);color:#1a1208}
.r-et span{font-size:.64rem;color:var(--tx2);text-transform:uppercase;letter-spacing:.05em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.r-et:hover b{box-shadow:0 0 0 4px rgba(var(--or-rgb),.18);border-color:var(--tx-or)}
.r-et:hover span{color:var(--tx)}
.r-alerte{font-size:.72rem;color:var(--tx-att);margin:-2px 0 6px;cursor:pointer}
.r-alerte:hover{text-decoration:underline}
.cmd.ret .a .motif{color:var(--tx3);overflow:hidden;text-overflow:ellipsis}
.cmd{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.4rem .55rem;border-radius:10px;background:var(--v03);
  border:1px solid var(--v07);cursor:pointer}
.cmd:hover{border-color:rgba(var(--or-rgb),.45);background:linear-gradient(90deg,rgba(var(--or-rgb),.12),var(--v03) 65%)}
.cmd.neuve{animation:tb-arrive .7s cubic-bezier(.2,.8,.2,1);border-color:rgba(34,197,94,.55)}
@keyframes tb-arrive{from{opacity:0;transform:translateY(-12px)}to{opacity:1;transform:none}}
.cmd.prio{box-shadow:inset 3px 0 0 var(--tx-att)}
.cmd.cache{display:none}
.ph{width:32px;height:40px;border-radius:7px;flex:0 0 auto;overflow:hidden;background:#fff;display:grid;place-items:center;
  font-size:.7rem;font-weight:800;color:#5a6574;border:1px solid var(--v08)}
.ph img{width:100%;height:100%;object-fit:cover}
.cmd .t{min-width:0;flex:1 1 auto}
.cmd .t b{display:flex;align-items:center;gap:.3rem;font-size:.8rem;white-space:nowrap;overflow:hidden}
.cmd .a .rf-pill{font-size:.66rem;padding:.08rem .45rem}
/* Un nom trop long se COUPE avec « … » (2026-10-12, sa demande) : le montant et l éclair gardent leur place. */
.cmd .t b span.nm{min-width:0;flex:0 1 auto;overflow:hidden;text-overflow:ellipsis}
.cmd .t .a{font-size:.7rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmd .m{text-align:right;flex:0 0 auto}
.cmd .m b{font-size:.84rem;font-variant-numeric:tabular-nums;white-space:nowrap}
.cmd .m div{font-size:.66rem;color:var(--tx3);white-space:nowrap}
/* Prioritaire : un « ! » dans un cercle jaune (2026-10-12, sa demande) — dessine en CSS, pas un emoji : il garde sa couleur. */
.prio-pill{flex:0 0 auto;display:inline-grid;place-items:center;width:1.05rem;height:1.05rem;border-radius:50%;
  background:#fbbf24;color:#1a1208;font-size:.72rem;font-weight:900;line-height:1;box-shadow:0 0 0 2px rgba(251,191,36,.22)}
.cadslot{display:inline}
button.eclair{flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:1.9rem;height:1.9rem;padding:0;
  border-radius:8px;border:1px solid rgba(var(--or-rgb),.6);background:rgba(var(--or-rgb),.2);color:var(--tx-or)}
button.eclair svg{width:15px;height:15px;fill:currentColor}
button.eclair:hover:not(:disabled){background:var(--or);color:#1a1208;border-color:var(--or)}
html.jour button.eclair{color:#6b5940}
button.eclair:disabled{opacity:.35;cursor:not-allowed;filter:grayscale(1)}
.fil-pied{flex:0 0 auto;display:flex;justify-content:space-between;align-items:center;font-size:.7rem;color:var(--tx3);
  padding-top:.4rem;margin-top:.4rem;border-top:1px solid var(--v07)}
.vide{padding:1rem .6rem;text-align:center;color:var(--tx2);font-size:.82rem}

/* LE TOP 100 : une boite au-dessus du tableau de bord, le classement en pages (socle), aucune glissiere. */
.voile{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:1.2rem;background:rgba(4,8,14,.66)}
html.jour .voile{background:rgba(20,24,30,.35)}
.boite{width:100%;max-width:58rem;height:min(46rem,94vh);display:flex;flex-direction:column;gap:.6rem;
  background:var(--f-carte);border:1px solid var(--v12);border-radius:13px;padding:1rem 1.1rem}
.boite h3{margin:0;font-size:1.05rem;display:flex;align-items:center;gap:.6rem}
.boite h3 .aside{margin-left:auto;font-size:.76rem;font-weight:500;color:var(--tx3)}
.boite .classement{flex:1 1 auto;min-height:0;overflow:hidden}
.boite table{width:100%;border-collapse:collapse;font-size:.86rem}
.boite thead th{text-align:left;font-size:.66rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2);padding:.3rem .5rem;border-bottom:1px solid var(--v10)}
.boite th.d,.boite td.d{text-align:right}
.boite tbody td{padding:.42rem .5rem;border-top:1px solid var(--v05);vertical-align:middle;font-variant-numeric:tabular-nums}
.boite .rg{width:2.6rem;font-weight:800;color:var(--tx2)}
.boite tr.podium .rg{color:var(--tx-or)}
.boite .prd{display:flex;align-items:center;gap:.6rem;min-width:0}
.boite .prd .rf-av{width:2rem;height:2rem}
.boite .pied-boite{display:flex;justify-content:flex-end}
/* rangée 3 : produits, meilleures ventes, canaux */
.details{display:grid;grid-template-columns:minmax(0,1fr) 110px;gap:.5rem;align-items:center}
/* Chaque ligne est un LIEN vers l endroit ou ces elements sont listes (2026-10-12, sa demande). */
.details .r{display:flex;justify-content:space-between;align-items:center;gap:.4rem;padding:.24rem .3rem;margin:0 -.3rem;border-bottom:1px solid var(--v07);
  font-size:.82rem;cursor:pointer;border-radius:6px}
.details .r b::after{content:"›";display:inline-block;margin-left:.4rem;color:var(--tx3);font-weight:400;transition:transform .25s ease,color .25s ease}
/* LES SURVOLS DU THEME (2026-10-12, sa demande : « sans soulignement, plus stylés, avec fondu ») : un voile
   dans l accent du jeu de couleurs qui s estompe vers la droite, un filet a gauche, la fleche qui glisse. */
.details .r,.inv>div,.cmd{transition:background .28s ease,box-shadow .28s ease,border-color .28s ease}
.details .r:hover{background:linear-gradient(90deg,rgba(var(--or-rgb),.18),rgba(var(--or-rgb),.03) 70%,transparent);
  box-shadow:inset 3px 0 0 var(--or)}
.details .r:hover b::after{transform:translateX(3px);color:var(--or)}
.inv>div:hover{border-color:rgba(var(--or-rgb),.55);background:linear-gradient(160deg,rgba(var(--or-rgb),.14),rgba(var(--or-rgb),.02) 75%)}
.details .r:last-child{border-bottom:0}
.details .r b{font-variant-numeric:tabular-nums}
.details .r.alerte,.details .r.alerte b{color:var(--tx-err)}
.jauge{text-align:center}
.jauge svg{width:110px;height:66px;display:block;margin:0 auto}
.jauge .lib{font-size:.64rem;color:var(--tx2)}
.top{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45rem}
.top .p{text-align:center;padding:.35rem .3rem .4rem;border-radius:10px;background:var(--v03);border:1px solid var(--v07);position:relative;min-width:0}
.top .rang{position:absolute;top:5px;left:5px;width:18px;height:18px;border-radius:99px;display:grid;place-items:center;
  font-size:.62rem;font-weight:800;background:var(--or);color:#1a1208}
.top .im{height:64px;display:grid;place-items:center;margin-bottom:.15rem}
.top .im img{max-height:64px;max-width:100%;object-fit:contain;border-radius:5px;background:#fff}
.top .im span{width:46px;height:46px;border-radius:99px;display:grid;place-items:center;background:var(--v06);color:var(--tx2);font-weight:800}
.top .nom{font-size:.7rem;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.top .q{font-size:1rem;font-weight:800;font-variant-numeric:tabular-nums;line-height:1.2}
.top .q small{font-size:.64rem;color:var(--tx2);font-weight:500}
.canaux{display:grid;gap:.45rem}
.canal .nm{display:flex;justify-content:space-between;font-size:.76rem;margin-bottom:.16rem}
.canal .nm b{font-variant-numeric:tabular-nums}
.pile{display:flex;height:8px;border-radius:5px;overflow:hidden;background:var(--v05);gap:2px}

.cles{display:flex;flex-wrap:wrap;gap:.2rem .65rem;font-size:.62rem;color:var(--tx2);margin-top:.15rem}
.cles i{display:inline-block;width:7px;height:7px;border-radius:2px;margin-right:.28rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.pied:has(.msg:empty){padding:0;border-top:0}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;
  text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}.cmd.neuve{animation-duration:.01s}}

/* ══ LE TABLEAU DE BORD DE LA MAQUETTE (Épuré, 2026-11-18, Tableau.dc.html) ══════════════════════════════
   En-tête (date, « Bonjour, voici le bilan du jour », Lancer la préparation), 4 tuiles, « À préparer maintenant »
   et l'activité sur 7 jours, puis 4 cartes d'alerte. Tout tient sur l'écran : la liste est MESURÉE. */
.tm{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:16px;overflow:hidden}
.tm-tete{display:flex;flex-wrap:wrap;align-items:center;gap:12px}
.tm-tete .g{display:flex;flex-direction:column;gap:2px;margin-right:auto}
.tm-tete .d{font-size:12px;font-weight:600;color:var(--tx2)}
.tm-tete h1{margin:0;font-size:26px;font-weight:800;letter-spacing:-.02em;color:var(--tx)}
.tm-tete .prim{height:38px;padding:0 16px;display:flex;align-items:center;gap:8px}
.tm-kpi{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tm-k{background:var(--f-carte);border:1px solid var(--v08);border-radius:12px;padding:8px 12px;display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-areas:'l l' 'v s';align-items:end;column-gap:12px;row-gap:1px;min-width:0;cursor:pointer;text-align:left;font:inherit;color:inherit}
/* (2026-11-22, sa capture : « on perd beaucoup d espace pour nos affichages de commande ») Tuiles compactes : le chiffre et son sous-titre (ou la mini-courbe) sur UNE ligne. */
.tm-k .l{grid-area:l}.tm-k .v{grid-area:v}.tm-k .s,.tm-k .tm-courbe{grid-area:s;justify-self:end;text-align:right}
.tm-k .l{font-size:12px;font-weight:600;color:var(--tx2)}
.tm-k .v{font-size:20px;line-height:1.15;font-weight:800;letter-spacing:-.02em;color:var(--tx)}
.tm-k .s{font-size:12px;font-weight:600;color:var(--tx2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm-obj{display:flex;flex-direction:column;gap:5px;width:100%;text-align:left;font:inherit;color:inherit;cursor:pointer;margin:0;
  background:var(--f-carte);border:1px solid rgba(var(--or-rgb),.35);border-radius:12px;padding:8px 14px}
/* (2026-11-22, sa capture : « mets ça un peu plus petit ») Bande d'objectif resserrée : marges, chiffres et piste réduits. */
.tm-obj .h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.tm-obj .h b{font-size:13px}
.tm-obj .h .v{margin-left:auto;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums}
.tm-obj .h .v small{font-size:11px;color:var(--tx2);font-weight:600}
.tm-obj .h .p{font-size:13px;font-weight:800;font-variant-numeric:tabular-nums;min-width:44px;text-align:right}
/* (2026-11-22, sa capture : « la barre ne se remplit pas, je suis à 15 % ») Les morceaux du bouton S'ÉTIRENT : rétrécis à leur
   contenu (alignement du look Épuré), la piste n'avait plus de largeur et la barre ne montrait que le repère du jour. */
.tm-obj>span{align-self:stretch;width:100%}
/* (2026-11-22, le tableau de bord du matin) « À FAIRE AUJOURD'HUI » : une pastille par geste qui attend — elle ouvre
   l'écran qui le règle. Rien à faire : une seule ligne calme. */
.tm-att{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--f-carte);border:1px solid var(--v08);border-radius:14px;padding:10px 14px}
.tm-att .tt{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--tx2);margin-right:4px}
.tm-att button{display:inline-flex;align-items:center;gap:7px;font:inherit;font-size:13px;font-weight:600;color:var(--tx);cursor:pointer;
  background:var(--v04);border:1px solid var(--v12);border-radius:99px;padding:5px 12px 5px 6px}
.tm-att button:hover{background:var(--v08)}
.tm-att button small{font-size:12px;font-weight:500;color:var(--tx2)}
.tm-att button b{min-width:22px;height:22px;border-radius:99px;display:inline-flex;align-items:center;justify-content:center;padding:0 6px;
  font-size:12px;font-weight:800;background:var(--v10);color:var(--tx)}
.tm-att button.r b{background:rgba(239,68,68,.18);color:var(--tx-err)}
.tm-att button.a b{background:rgba(217,119,6,.18);color:var(--tx-att)}
.tm-att .calme{font-size:13px;color:var(--tx2)}
html.jour .tm-att button.a b{color:#8a4b06}
html.jour .tm-att button.r b{color:#a11d1d}
.tm-obj .j{display:block;position:relative;height:6px;border-radius:99px;background:var(--v08)}
.tm-obj .j i{display:block;height:100%;border-radius:99px;background:var(--or);max-width:100%}
.tm-obj.atteint .j i{background:var(--vv,#5fd4a4)} .tm-obj.enretard .j i{background:#f2c26b} .tm-obj.enavance .j i{background:var(--vv-2,#7cb4f5)}
.tm-obj .j em{position:absolute;top:-2px;bottom:-2px;width:2px;border-radius:2px;background:var(--tx)}
.tm-obj .t{font-size:11.5px;color:var(--tx2)}
.tm-tend{display:inline-flex;align-items:center;margin-left:8px;vertical-align:middle;font-size:11.5px;font-weight:800;letter-spacing:0;padding:2px 8px;border-radius:999px}
.tm-tend.h{color:var(--ep-vert-t,#86e0a8);background:var(--ep-vert-f,#173326)}
.tm-tend.b{color:var(--tx-err2);background:rgba(248,113,113,.14)}
.tm-courbe{display:block;width:100%;max-width:150px;height:20px;margin-top:0;overflow:visible}
.tm-courbe .a{fill:color-mix(in srgb,var(--vv,#5fd4a4) 20%,transparent)}
.tm-courbe .l{fill:none;stroke:var(--vv,#5fd4a4);stroke-width:2;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.tm-courbe circle{fill:var(--vv,#5fd4a4)}
.tm-anneau{display:flex;align-items:center;gap:10px;margin-left:auto;margin-right:12px;position:relative}
.tm-anneau svg{width:52px;height:52px;flex:0 0 auto}
.tm-anneau .fd{fill:none;stroke:var(--v10);stroke-width:4}
.tm-anneau .pl{fill:none;stroke:var(--or);stroke-width:4;stroke-linecap:round;transition:stroke-dashoffset .8s cubic-bezier(.2,.7,.2,1)}
.tm-anneau .n{position:absolute;left:0;width:52px;text-align:center;font-size:13px;font-weight:800;color:var(--tx)}
.tm-anneau .n small{font-size:10px;color:var(--tx2);font-weight:700}
.tm-anneau .t{display:flex;flex-direction:column;font-size:12px;color:var(--tx2);line-height:1.3}
.tm-anneau .t b{color:var(--tx);font-size:13px}
html[data-sz-theme="epure"] .tm-tete{border-radius:16px;padding:14px 16px;border:1px solid rgba(var(--or-rgb),.28);
  background:linear-gradient(120deg,rgba(var(--or-rgb),.20),color-mix(in srgb,var(--vv-2,#7cb4f5) 12%,transparent) 55%,transparent),var(--f-carte)}
@media (prefers-reduced-motion:reduce){.tm-anneau .pl{transition:none}}
.tm-mil{flex:1 1 0;min-height:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.tm-c{background:var(--f-carte);border:1px solid var(--v08);border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:12px;min-height:0;min-width:0;overflow:hidden}
.tm-c.l2{grid-column:span 2}
.tm-c h2{margin:0;font-size:15px;font-weight:800;color:var(--tx);letter-spacing:0;text-transform:none}
.tm-c .st{font-size:12px;color:var(--tx2)}
.tm-ct{display:flex;align-items:center;gap:10px}
.tm-ct h2{margin-right:auto}
.tm-pill{font-size:12px;font-weight:700;padding:3px 10px;border-radius:99px;background:var(--ep-neutre-f,var(--v08));color:var(--ep-neutre-t,var(--tx));white-space:nowrap}
.tm-tout{flex:none;height:30px;padding:0 10px;border:0!important;border-radius:8px;background:transparent!important;color:var(--sz-btn-prim,#8a5a2b);font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer}
.tm-tout:hover{background:var(--v05)!important}
.tm-pill.a{background:var(--ep-ambre-f,rgba(245,158,11,.16));color:var(--ep-ambre-t,var(--tx-att))}
.tm-pill.r{background:var(--ep-rouge-f,rgba(239,68,68,.16));color:var(--ep-rouge-t,var(--tx-err))}
.tm-liste{flex:1 1 0;min-height:0;overflow:hidden;display:flex;flex-direction:column}
.tm-l{flex:none;display:grid;grid-template-columns:140px minmax(0,1fr) 150px 100px 120px;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--v06);font-size:13px}
.tm-l[hidden]{display:none}
.tm-l b{font-weight:700;white-space:nowrap}
.tm-l .cl{display:flex;flex-direction:column;min-width:0}
.tm-l .cl span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm-l .cl span:first-child{font-weight:600}
.tm-l .cl span+span{font-size:12px;color:var(--tx2)}
.tm-l .stt{font-size:12px;font-weight:700;padding:4px 10px;border-radius:6px;text-align:center;background:var(--ep-neutre-f,var(--v08));color:var(--ep-neutre-t,var(--tx));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm-l .stt.a{background:var(--ep-ambre-f,rgba(245,158,11,.16));color:var(--ep-ambre-t,var(--tx-att))}
.tm-l .mt{font-weight:700;text-align:right;font-variant-numeric:tabular-nums}
.tm-l button{height:34px;border-radius:9px;font-weight:700}
.tm-l button.prep{background:var(--sz-btn-prim,#8a5a2b);border:0;color:var(--sz-btn-prim-txt,#fff)}
.tm-plus{flex:none;font-size:12px;color:var(--tx2);padding-top:6px}
.tm-barres{flex:1 1 0;min-height:110px;display:flex;align-items:flex-end;gap:10px;padding-top:6px}
.tm-per{display:inline-flex;gap:2px;margin-left:auto}
.tm-per button{height:1.6rem;padding:0 .55rem;border-radius:7px;border:0;background:transparent;color:var(--tx2);font:inherit;font-size:.72rem;font-weight:700;cursor:pointer}
.tm-per button.on{background:var(--v08);color:var(--tx)}
.tm-barres.l90{gap:1px;position:relative}
.tm-barres.l90 .tm-b{flex:1 1 0;min-width:0;position:relative}
.tm-barres.l90 .tm-b .j{position:absolute;bottom:-1.2rem;left:0;white-space:nowrap;font-size:.62rem}
.tm-barres.l90 .tm-b:hover i{filter:brightness(.85)}
.tm-barres.l90{padding-bottom:1.2rem}
.tm-barres.l90 .tm-b.auj .j{left:auto;right:0}
.tm-b{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end;min-width:0}
.tm-b .v{font-size:11px;font-weight:700;color:var(--tx)}
.tm-b i{display:block;width:100%;border-radius:6px 6px 2px 2px;background:#4a3c2c;min-height:2px}
.tm-b.auj i{background:var(--sz-btn-prim,#c9a27a)}
.tm-b .j{font-size:11px;color:var(--tx2)}
html.jour .tm-b i{background:#e3d3c1}
html.jour .tm-b.auj i{background:var(--sz-btn-prim,#8a5a2b)}
.tm-al{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tm-a{background:var(--f-carte);border:1px solid var(--v08);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:8px;text-align:left;font:inherit;color:var(--tx);cursor:pointer;min-width:0}
.tm-a .h{display:flex;align-items:center;gap:8px}
.tm-a .pt{width:8px;height:8px;border-radius:50%;background:#c9ced8;flex:none}
.tm-a .pt.a{background:#e8a35b}.tm-a .pt.r{background:#e07a78}
.tm-a b{font-size:14px;font-weight:700}
.tm-a .tm-pill{margin-left:auto}
/* (2026-11-22, sa capture : « il manque de l'espacement entre le nombre et le mot commande ») Le nombre dans sa propre
   pastille ronde, le mot à côté — même langage que « À faire aujourd'hui ». */
.tm-pill.tm-cpt{display:inline-flex;align-items:center;gap:7px;padding:3px 11px 3px 4px}
.tm-pill.tm-cpt b{min-width:20px;height:20px;padding:0 6px;border-radius:99px;display:inline-flex;align-items:center;justify-content:center;
  font-size:11.5px;font-weight:800;background:var(--v10);color:inherit;font-variant-numeric:tabular-nums}
.tm-pill.tm-cpt.a b{background:rgba(245,158,11,.22)}
.tm-a .t{font-size:12px;color:var(--tx2);line-height:1.45}
/* ══ LE TABLEAU VIVANT (2026-12-07, sa demande : « le tableau de bord manque d'animation », maquette validée : la MÊME
   page, cinq mouvements). Les chiffres défilent et brillent quand ils changent ; un témoin dit quand il s'est relu ; une
   commande neuve glisse dans « À préparer maintenant » ; l'anneau et les barres se remplissent. Rien ne bouge pour
   qui a demandé à Windows de réduire les animations. */
.tb-relu{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--tx2);margin-left:auto;margin-right:12px;white-space:nowrap}
.tb-relu[hidden]{display:none}
.tb-relu svg{width:15px;height:15px;flex:none}
.tb-relu .fd{fill:none;stroke:var(--v10);stroke-width:3}
.tb-relu .pl{fill:none;stroke:var(--tx-ok);stroke-width:3;stroke-linecap:round;stroke-dasharray:47.1;transition:stroke-dashoffset 1s linear}
.tb-relu:not([hidden])+.sous{margin-left:0}
@keyframes tm-eclat{0%{color:var(--or);text-shadow:0 0 14px rgba(var(--or-rgb),.85);transform:scale(1.08)}100%{text-shadow:0 0 0 rgba(var(--or-rgb),0);transform:none}}
.tm-n{display:inline-block}
.tm-n.tm-eclat{animation:tm-eclat 1.5s ease-out}
@keyframes tm-arrive{0%{opacity:0;transform:translateY(-10px);background:rgba(var(--or-rgb),.26)}55%{opacity:1;transform:none;background:rgba(var(--or-rgb),.14)}100%{background:transparent}}
.tm-l.neuve{animation:tm-arrive 1.6s ease-out}
@keyframes tm-pop{0%{transform:scale(.6);opacity:0}70%{transform:scale(1.1);opacity:1}100%{transform:none}}
.tm-att button.neuve{animation:tm-pop .55s ease-out}
.tm-b i{transition:height .9s cubic-bezier(.2,.7,.2,1)}
@keyframes tm-lueur{0%,100%{box-shadow:0 0 0 0 rgba(var(--or-rgb),0)}50%{box-shadow:0 0 14px 2px rgba(var(--or-rgb),.45)}}
.tm-b.auj.hausse i{animation:tm-lueur 1.6s ease-out}
@media (prefers-reduced-motion:reduce){.tm-n.tm-eclat,.tm-l.neuve,.tm-att button.neuve,.tm-b.auj.hausse i{animation:none}.tm-b i,.tb-relu .pl{transition:none}}
`;

/** Page complète de la fenêtre native « Tableau de bord ». */
function pageTableau() {
  return `${TETE()}
<title>${T("Tableau de bord — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.tableau}</span><h1>${T("Tableau de bord")}</h1>
  <span class="tb-relu" id="tb-relu" hidden title="${T("Le tableau de bord se relit seul toutes les 12 secondes")}"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" class="fd"></circle><circle cx="10" cy="10" r="7.5" class="pl" transform="rotate(-90 10 10)"></circle></svg><span></span></span>
  <span class="sous" id="sous"></span><span id="tb-mx-slot"></span></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}
  var corps = document.getElementById('corps');

  var D = null;              // les donnees du site (tableau:lire)
  // La derniere lecture reussie, gardee sur le poste pour l ouverture suivante (voir plus bas, au demarrage).
  /* (2026-11-29) GARDEE PAR LA COQUILLE (tableau:cache), plus dans localStorage : cette page est en data:text/html, ou
     localStorage leve SecurityError — la copie n etait JAMAIS ecrite, et le tableau s ouvrait toujours sur un squelette.
     Une ecriture par minute au plus (la relecture revient toutes les 12 s). */
  var GARDE_T = 0;
  function garderTableau(r, force){
    if (PERIODE !== 'jour' || !P || !P.tableauCacheEcrire) return;
    if (!force && Date.now() - GARDE_T < 60000) return;
    GARDE_T = Date.now();
    try { P.tableauCacheEcrire({ le: Date.now(), periode: PERIODE, r: r, soldes: (SOLDES && SOLDES.ok) ? SOLDES : null }); } catch (e) {}
  }
  var PERIODE = 'jour';      // jour | 7j | mois — la courbe et ses chiffres
  var ZEROS = false;         // la pastille des zeros est ouverte
  var VUS = null;            // les commandes deja montrees dans le fil (pour signaler les neuves)
  var NEUVES = {};
  /* Le mode usage exclusif : « MX » reste nul tant que le serveur n a pas repondu, et il refuse
     (superadmin_required) a qui n a pas le droit — le bouton ne parait donc QUE pour un
     super-administrateur. Sa regle du 2026-09-09 : masquer, pas griser. */
  var MX = null;
  /* La derniere sauvegarde : lue A PART, apres le premier dessin — c est le seul chiffre qui passe
     par le RESEAU (backup.php interroge R2). Fraicheur de quinze secondes. */
  var SAUV = null, SAUV_QUAND = 0, SAUV_EN_COURS = false;
  var VERROUS = {};          // #38 : { <idCommande>: { par, mine } } — sonde toutes les ~3 s
  var VERROU_TIMER = null, VIF_TIMER = null;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  function fmt(n){ return szArgent(n); }
  function pl(n, un, plus){ return n + ' ' + szPl(n, un, plus); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès au tableau de bord.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    echec:              '${T("L’opération a échoué.")}'
  };
  function expliquer(r){
    var m = r && r.motif;
    return MOTIFS[m] || ('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}' + esc(m || '?') + '.');
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }
  /* (2026-11-27, sa demande) SUPPRIMER UNE COMMANDE SANS OUVRIR SA FICHE : la question est une vraie fenetre
     (szConfirmer), la cascade est annoncee avant le bouton — meme geste que la liste des commandes. */
  /* (2026-11-28) une suppression a la fois par commande ; sa ligne du fil est grisee et sans gestes jusqu a la relecture */
  var EN_SUPP = {};
  function marquerSupp(id, on){
    if (on) EN_SUPP[id] = 1; else delete EN_SUPP[id];
    var l = document.querySelectorAll('.cmd[data-ligne]');
    for (var i = 0; i < l.length; i++) if (l[i].getAttribute('data-ligne') === id) l[i].classList.toggle('sz-supp', !!on);
  }
  function supprimerCommande(id){
    if (EN_SUPP[id]) { dire('${T("Suppression déjà en cours pour cette commande.")}', 'att'); return; }
    appeler('commandes:supprimerApercu', [id]).then(function(ap){
      if (!ap || !ap.ok) { dire(expliquer(ap), 'err'); return; }
      var quand = ap.date ? new Date(ap.date).toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
      szConfirmer({
        titre: '${T("Supprimer la commande")}',
        texte: [ap.numero, ap.client].join(' — '),
        details: [['${T("Date")}', quand || '—'], ['${T("Total")}', szArgent(ap.total)], ['${T("Statut")}', szTd(ap.statutLibelle)]],
        listeTitre: '${T("Éléments qui seront supprimés :")}',
        liste: (ap.elements || []).map(function(x){ return String(x).replace(/^[^0-9A-Za-zÀ-ÿ]+/, ''); }),
        note: '${T("Cette action est irréversible.")}',
        oui: '${T("Supprimer définitivement")}',
        danger: true
      }).then(function(oui){
        if (!oui || EN_SUPP[id]) return;
        marquerSupp(id, true);
        dire('${T("Suppression en cours…")}');
        appeler('commandes:supprimerEcrire', [id]).then(function(r){
          if (!r || !r.ok) { marquerSupp(id, false); dire('${T("Suppression non confirmée par le serveur — réessayez.")}', 'err'); return; }
          dire('${T("Commande supprimée — inventaire rétabli.")}', 'bon');
          setTimeout(function(){ delete EN_SUPP[id]; }, 120000);
          charger();
        });
      });
    });
  }
  function vide(titre, detail){
    corps.innerHTML = '<div class="vide"><strong>' + esc(titre)
      + '</strong><div style="margin-top:.4rem">' + esc(detail || '') + '</div></div>';
  }
  function initiales(nom){
    var m = String(nom || '').trim().split(' ').filter(Boolean);
    if (!m.length) return '?';
    return ((m[0][0] || '') + (m.length > 1 ? (m[m.length - 1][0] || '') : '')).toUpperCase();
  }
  function ilYa(d){
    var s = Math.max(0, (Date.now() - new Date(d).getTime()) / 1000);
    if (!(s >= 0) || !isFinite(s)) return '';
    if (s < 60) return '${T("à l’instant")}';
    if (s < 3600) return '${T("il y a {0} min")}'.split('{0}').join(Math.floor(s / 60));
    if (s < 86400) return '${T("il y a {0} h")}'.split('{0}').join(Math.floor(s / 3600));
    return szJour(d);
  }
  function image(url, alt){
    return /^https:[/][/]/i.test(String(url || ''))
      ? '<img src="' + esc(url) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-i="' + esc(initiales(alt)) + '" onerror="this.parentNode.textContent=this.dataset.i">'
      : '<span>' + esc(initiales(alt)) + '</span>';
  }

  /* ══ LES PUCES « A FAIRE » ET LA PASTILLE DES ZEROS ═══════════════════════
     Ce qui attend un geste et n est pas a zero devient une puce ; le reste est range dans la
     pastille. Les ruptures n en sont pas : elles se commandent, elles ne se « traitent » pas en un
     clic (elles sont dans la carte Inventaire). */
  function files(){
    var t = D.tuiles || {}, f = D.aFaire || {};
    var l = [
      ['support-mgmt', t.messagerie, '${T("message sans réponse")}', '${T("messages sans réponse")}', false, '${T("Messagerie")}'],
      ['chat', t.clavardage, '${T("conversation en attente de réponse")}', '${T("conversations en attente de réponse")}', false, '${T("Clavardage")}'],
      ['returns-pending', t.retoursNouveaux, '${T("retour à traiter")}', '${T("retours à traiter")}', false, '${T("Retours à traiter")}'],
      ['returns-expiring', t.retoursExpirent, '${T("retour sur le point d’expirer")}', '${T("retours sur le point d’expirer")}', true, '${T("Retours qui expirent")}'],
      ['reviews', f.avis, '${T("avis à modérer")}', '${T("avis à modérer")}', false, '${T("Avis à modérer")}'],
      ['billing', f.facturesRetard, '${T("facture en retard")}', '${T("factures en retard")}', true, '${T("Factures en retard")}'],
      ['security-incidents', f.incidentsCai, '${T("avis à la CAI à transmettre")}', '${T("avis à la CAI à transmettre")}', true, '${T("Avis à la CAI")}']
    ];
    return l.map(function(x){ return { cible: x[0], n: x[1] || 0, un: x[2], plus: x[3], urgent: x[4], nom: x[5] }; });
  }
  /* La sauvegarde : une puce SEULEMENT si elle est vieille (plus de 7 jours) ou absente — une base
     non protegee ne doit pas se lire comme une ligne d information parmi d autres. */
  function sauvegardeTexte(){
    if (!SAUV || SAUV.interdite) return null;
    if (SAUV.erreur) return { urgent: false, texte: '${T("Dernière sauvegarde : illisible")}' };
    if (SAUV.aucune) return { urgent: true, texte: '${T("Aucune sauvegarde : la base n’est pas protégée")}' };
    var j = SAUV.jours;
    var quand = (j === 0) ? '${T("aujourd’hui")}' : (j === 1 ? '${T("hier")}' : '${T("il y a {0} jours")}'.split('{0}').join(j));
    return { urgent: j > 7, texte: '${T("Dernière sauvegarde :")} ' + quand };
  }

  /* ══ LES SOLDES DES SERVICES PAYANTS (2026-10-17, sa demande : « un suivi de nos soldes des différentes API :
     Twilio, Fal.ai, Photoroom ») ══ Trois pastilles dans la barre, relues au démarrage puis toutes les 5 minutes
     (jamais à chaque relecture de 12 s : ce sont des appels aux services). Une pastille BASSE passe en alerte.
     Fal.ai n a pas d API de solde : c est le solde saisi moins la consommation mesurée — « ≈ », et l info-bulle
     le dit. Un service muet garde sa pastille grise, sans éteindre les deux autres. */
  /* ⚠ DÈS L OUVERTURE (2026-10-18, sa capture : « Soldes indisponibles » au chargement — « j aimerais que les soldes
     soient déjà disponibles »). Les derniers soldes lus sont GARDÉS sur ce poste et affichés tout de suite ; la relecture
     se fait derrière et les remplace. Un échec n efface jamais des soldes déjà connus : il se réessaie (4 s, 10 s, puis
     20 s) et l info-bulle dit l heure de la dernière lecture. */
  var SOLDES = null;   // (2026-11-29) repris de la derniere image gardee par la coquille (voir le demarrage)
  var SOLDES_TIMER = null, SOLDES_ESSAIS = 0;
  function chargerSoldes(){
    appeler('tableau:soldes', []).then(function(r){
      if (r && r.ok) {
        SOLDES = r; SOLDES.lu = Date.now(); SOLDES_ESSAIS = 0;
        if (D) garderTableau(D, true);
      } else {
        // ⚠ un échec SE VOIT (2026-10-17) — mais seulement s il n y a rien de connu à montrer
        if (!SOLDES || SOLDES.echec) SOLDES = { echec: expliquer(r) };
        if (SOLDES_ESSAIS < 8) { setTimeout(chargerSoldes, [4000, 10000][SOLDES_ESSAIS] || 20000); SOLDES_ESSAIS++; }
      }
      var b = document.getElementById('tb-soldes'); if (b) b.outerHTML = soldesHtml();
    });
  }
  /* LE NOUVEAU LOGO, POSÉ D OFFICE (2026-10-18, sa demande : « je pensais que c était toi qui le faisais partout »).
     Une seule fois : tant que personne n a choisi de jeu (config marque_jeu vide), la première ouverture par un compte
     qui a le droit de modifier l apparence pose le nouveau jeu. Choisir ensuite « Ancien logo » dans Logos et marque
     écrit le choix : il n est plus jamais touché d ici. */
  function logoDOffice(){
    appeler('config:marque:donnees', []).then(function(r){
      if (!r || !r.ok || !r.peutModifier) return;
      // ⚠ les premiers fichiers du nouveau logo (trop de marge) ont été remplacés sous d autres noms : un jeu déjà
      // « nouveau » est reposé UNE fois pour que la base porte les nouvelles adresses (la boutique les lit déjà)
      var reposer = r.jeuPose && r.jeu === 'nouveau' && (function(){ try { return localStorage.getItem('sz-logo-v2') !== '1'; } catch (e) { return false; } })();
      if (r.jeuPose !== false && !reposer) return;
      try { localStorage.setItem('sz-logo-v2', '1'); } catch (e) {}
      appeler('config:marque:jeu', ['nouveau']).then(function(w){ if (w && w.ok) dire('${T("Nouveau logo posé sur la boutique, les factures et les courriels.")}', 'bon'); });
    });
  }
  function soldesHtml(){
    if (!SOLDES) return '<span id="tb-soldes" class="soldes"><span class="solde muet">${T("Soldes…")}</span></span>';
    if (SOLDES.echec) return '<span id="tb-soldes" class="soldes"><span class="solde muet" title="' + esc(SOLDES.echec) + '">${T("Soldes indisponibles")}</span></span>';
    var vu = SOLDES.lu ? ' — ' + '${T("lu à {0}")}'.split('{0}').join(new Date(SOLDES.lu).toLocaleTimeString('${LIEU()}', { hour: '2-digit', minute: '2-digit' })) : '';
    /* (2026-10-18, sa demande) une pastille qui a un DÉTAIL est un bouton : Fal.ai et Photoroom ouvrent les traitements
       d'image (l'entrée de menu « Traitements d'image (Fal.ai) » est retirée) */
    var puce = function(nom, txt, bas, titre, ouvre){
      var cl = 'solde' + (bas ? ' bas' : '') + (txt ? '' : ' muet');
      return ouvre ? '<button type="button" class="' + cl + ' lien" data-ouvre="' + ouvre + '" title="' + esc(titre + ' — ' + '${T("voir le détail")}') + '"><b>' + nom + '</b> ' + esc(txt || '—') + '</button>'
        : '<span class="' + cl + '" title="' + esc(titre) + '"><b>' + nom + '</b> ' + esc(txt || '—') + '</span>'; };
    var t = SOLDES.twilio || {}, f = SOLDES.fal || {}, nb = SOLDES.tnb || {};   // (2026-11-22) Photoroom retiré (plus utilisé depuis 7.70.6)
    var tw = t.erreur ? '' : szArgentSymbole(szArgentNombre(t.solde, 2)) + (t.devise && t.devise !== 'USD' ? ' ' + t.devise : ' US');
    // le vrai solde (api.fal.ai) quand Fal.ai le donne ; sinon l estimation, précédée de « ≈ »
    var fa = f.erreur ? '' : (f.estime ? '≈ ' : '') + szArgentSymbole(szArgentNombre(f.restant, 2)) + ' US';
    /* (2026-10-18) THE NEW BLACK : le VRAI solde en crédits, et son équivalent en $ d après le forfait (prix du mois ÷
       crédits du mois, lu au serveur) — le détail (forfait, cumul, dépenses par génération) s ouvre au clic. */
    var fo = nb.forfait || {};
    var tn = nb.erreur ? '' : '${T("{0} crédits")}'.split('{0}').join(szArgentNombre(nb.credits, 0)) + ' ≈ ' + szArgentSymbole(szArgentNombre(nb.dollars, 2)) + ' US';
    return '<span id="tb-soldes" class="soldes" aria-label="${T("Soldes des services")}" title="${T("Soldes des services")}' + esc(vu) + '">'
      + puce('Twilio', tw, !t.erreur && t.solde < 5, t.erreur ? '${T("Solde Twilio indisponible :")} ' + t.erreur : '${T("Solde du compte Twilio (appels et textos)")}', 'journaux-appels')
      + puce('Fal.ai', fa, !f.erreur && f.restant < 3, f.erreur ? '${T("Solde Fal.ai indisponible :")} ' + f.erreur
          : !f.estime ? '${T("Solde du compte Fal.ai, lu chez Fal.ai")}'
          : (f.motifReel === 'cle_admin_requise' ? '${T("Pour le vrai solde : une clé de lecture du solde dans Configuration › Clés (Fal.ai). En attendant : ")}' : '')
            + '${T("Estimation : solde saisi le {0} ({1}) moins la consommation mesurée depuis ({2}).")}'
              .split('{0}').join(String(f.date || '').slice(0, 10)).split('{1}').join(szArgentSymbole(szArgentNombre(f.saisi, 2))).split('{2}').join(szArgentSymbole(szArgentNombre(f.conso, 2))), 'fal-suivi')
      + puce('The New Black', tn, !nb.erreur && nb.credits < 20, nb.erreur
          ? (nb.motif === 'cle_absente' ? '${T("Aucune clé The New Black : Configuration › Sécurité › Clé et plafond de dépense IA.")}' : '${T("Solde The New Black indisponible :")} ' + nb.erreur)
          : '${T("Crédits du compte The New Black, lus chez The New Black — forfait {0} : {1} crédits par mois, cumul de {2} au plus")}'
              .split('{0}').join(String(fo.nom || '')).split('{1}').join(szArgentNombre(fo.creditsMois || 0, 0)).split('{2}').join(szArgentNombre(fo.cumulMax || 0, 0)), 'tnb-suivi')
      + '</span>';
  }
  function barre(){
    var fs = files(), actifs = fs.filter(function(x){ return x.n > 0; }), zeros = fs.filter(function(x){ return !(x.n > 0); });
    var sv = sauvegardeTexte();
    var h = '<div class="barre"><span class="direct" title="${T("Les chiffres se mettent à jour d’eux-mêmes")}"><i></i>${T("En direct")}</span>'
      + '<span class="periode" role="group" aria-label="${T("Période")}">'
      + [['jour', '${T("Aujourd’hui")}'], ['7j', '${T("7 jours")}'], ['mois', '${T("Ce mois")}']].map(function(p){
          return '<button type="button" data-periode="' + p[0] + '" class="' + (PERIODE === p[0] ? 'on' : '') + '" aria-pressed="' + (PERIODE === p[0]) + '">' + p[1] + '</button>';
        }).join('') + '</span>'
      + '</span>';
    /* « À TRAITER » (2026-10-27) : les puces d avant (une par sujet) passaient sur deux lignes. Le bouton porte le total ;
       sa liste, une ligne cliquable par sujet — ce qui presse en rouge, en tête. La sauvegarde trop vieille en fait partie. */
    var total = actifs.reduce(function(s, x){ return s + x.n; }, 0) + (sv && sv.urgent ? 1 : 0);
    var presse = actifs.some(function(x){ return x.urgent; }) || !!(sv && sv.urgent);
    var ordre = actifs.slice().sort(function(a, b){ return (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0); });
    h += '<span class="zeros"><button type="button" class="afaire' + (presse ? ' urgent' : '') + (total ? '' : ' rien') + '" id="tb-zeros" aria-expanded="' + ZEROS + '" aria-haspopup="true">'
      + (total ? '${T("À traiter")} <b>' + total + '</b>' : '${T("Rien à traiter")}') + '</button>'
      + (ZEROS ? '<span class="zero-pop af" role="menu">'
          + (sv && sv.urgent ? '<button type="button" role="menuitem" class="urgent" data-ouvre="sauvegarde"><span>' + esc(sv.texte) + '</span></button>' : '')
          + ordre.map(function(x){
              return '<button type="button" role="menuitem" class="' + (x.urgent ? 'urgent' : '') + '" data-ouvre="' + x.cible + '"><span>' + esc(x.n > 1 ? x.plus : x.un) + '</span><b>' + x.n + '</b></button>';
            }).join('')
          + ((zeros.length || (sv && !sv.urgent)) ? ((total ? '<div class="sep"></div>' : '') + '<div class="tit">${T("À zéro")}</div>'
              + zeros.map(function(x){ return '<div class="z"><span>' + esc(x.nom) + '</span><b>0</b></div>'; }).join('')
              + (sv && !sv.urgent ? '<div class="z"><span>' + esc(sv.texte) + '</span></div>' : '')) : '')
          + '</span>' : '')
      + '</span>';
    h += soldesHtml() + tauxPuce();
    h += '</div>';
    // Le Mode exclusif vit dans l en-tete, a cote de la date : la barre garde sa ligne pour les puces.
    var slot = document.getElementById('tb-mx-slot');
    var mxH = (D && D.bilan ? '<button class="mini" id="tb-bilan" title="${T("Ce qui s’est passé aujourd’hui, et ce qui reste pour demain")}">${T("Bilan du jour")}</button> ' : '')
      + ((MX && MX.ok) ? '<button class="mini" id="tb-mx" title="${T("Empêcher toute autre connexion pendant une maintenance")}">'
      + (MX.actif ? '\u{1F512} ${T("Mode exclusif : ACTIF")}' : '\u{1F512} ${T("Mode exclusif")}') + '</button>' : '');
    if (slot && slot._src !== mxH) { slot.innerHTML = mxH; slot._src = mxH; }   // (même règle : rien ne se repeint sans changement)
    return h;
  }

  /* (2026-10-19) LE PRIX D UNE ÉTIQUETTE A CHANGÉ APRÈS COUP chez le transporteur (re-pesée, correction
     d adresse…) : relevé par cron-surveiller-etiquettes.php, dit ici en rouge, jusqu à « Vu ». */
  function alertesEtiquettes(){
    var l = D && D.alertesEtiquettes;
    if (!l || !l.length) return '';
    var arg = function(c){ return szArgent((c || 0) / 100); };
    return '<div class="avis err" role="alert"><span class="ic">⚠</span> <strong>' + l.length + ' '
      + szPl(l.length, '${T("étiquette dont le prix a changé chez le transporteur")}', '${T("étiquettes dont le prix a changé chez le transporteur")}') + '</strong> — '
      + l.slice(0, 3).map(function(a){ return esc(a.numero || a.commande) + ' : ' + arg(a.avant) + ' → ' + arg(a.apres) + ' (' + esc(a.raison || '') + ')'; }).join(' · ')
      + (l.length > 3 ? ' · …' : '')
      + ' <button type="button" class="mini" id="tb-etiq-vu" data-ids="' + esc(l.map(function(a){ return a.id; }).join(',')) + '">${T("Vu")}</button></div>';
  }

  /* LE TAUX DE CHANGE EN PASTILLE (2026-10-27) : le bandeau prenait toute une rangée pour une information qui ne
     demande aucun geste. La pastille (pointillée, comme un service muet) garde l explication entière au survol. */
  function tauxPuce(){
    if (!D || !D.taux) return '';
    var titre = D.taux.genre === 'secours'
      ? '${T("Taux de change indisponible.")} ${T("Les prix affichés en USD utilisent un taux ")}${T("de secours (1 USD =")} ' + szNombre(D.taux.rate, 4)
        + ' ${T("CAD), donc approximatif.")} ${T("Les commandes, elles, sont toujours facturées en dollars canadiens.")}'
      : '${T("Taux de change vieux de")} ' + D.taux.ageHeures + ' h ${T("(relevé du ")}' + (szQuand(D.taux.quand) || '') + ', 1 USD = ' + szNombre(D.taux.rate, 4) + ' CAD). '
        + '${T("Les prix en USD peuvent s’écarter du marché.")}';
    return '<span class="solde muet" title="' + esc(titre) + '">' + (D.taux.genre === 'secours' ? '${T("USD : taux approximatif")}' : '${T("USD : taux ancien")}') + '</span>';
  }
  /* ══ L OBJECTIF DU MOIS (2026-10-27, sa demande) ══ Le poste « Revenu » du budget de l année (Rapports et
     budget), contre le revenu du mois en cours calculé comme les Rapports (pont.js, tableau:lire). « En avance /
     en retard » se lit contre le RYTHME : la part du mois écoulée. Toujours le MOIS, quelle que soit la période
     choisie à gauche — d où son libellé. */
  function objectifHtml(){
    var o = D && D.objectif;
    if (!o) return '';
    if (!(o.cible > 0)) {
      return o.peutFixer ? '<div class="kpi obj"><div class="k">${T("Objectif du mois")}</div>'
        + '<button type="button" class="mini" data-ouvre="compta-rapports" title="${T("Le revenu prévu de chaque mois se fixe dans Rapports et budget, onglet Budget")}">${T("Fixer un objectif")}</button></div>' : '';
    }
    var pc = Math.max(0, Math.min(100, Math.round(100 * o.fait / o.cible)));
    var av = Math.round((o.fait - o.attendu) * 100) / 100;
    return '<div class="kpi obj" title="${T("Revenu du mois (comme les Rapports) contre le revenu prévu au budget")}">'
      + '<div class="k">${T("Objectif du mois")}</div>'
      + '<div class="v">' + pc + ' %<small> ${T("de")} ' + fmt(o.cible) + '</small></div>'
      + '<div class="obj-barre"><i style="width:' + pc + '%"></i><b style="left:' + Math.max(0, Math.min(100, Math.round(100 * o.attendu / o.cible))) + '%"></b></div>'
      + '<div class="d ' + (av >= 0 ? 'haut' : 'bas') + '">' + (av >= 0 ? '${T("en avance de")} ' : '${T("en retard de")} ') + fmt(Math.abs(av)) + '</div></div>';
  }

  /* ══ LE BILAN DU JOUR (2026-10-27, sa demande) ══ Ce qui s est passé aujourd hui et ce qui reste pour demain.
     Il se montre de lui-même UNE fois par jour, à partir de 18 h, quand le tableau de bord est à l écran ; le bouton
     « Bilan du jour » de l en-tête le rouvre à toute heure. Une boîte à part, fermée par Échap ou « Fermer ». */
  var BILAN_OUVERT = false;
  function bilanMontrer(){
    var b = D && D.bilan;
    if (!b || BILAN_OUVERT) return;
    BILAN_OUVERT = true;
    /* (2026-12-02, sa capture : « à refaire plus professionnel ») LES VENTES EN GRAND, le reste en TUILES chiffrées
       (une valeur non nulle « à préparer / à expédier » prend l'accent), l'objectif du mois en barre de progression. */
    var tuile = function(lib, val, fort){ return '<div class="bl-t' + (fort ? ' fort' : '') + '"><b>' + esc(val) + '</b><span>' + lib + '</span></div>'; };
    var obj = D.objectif && D.objectif.cible > 0 ? Math.max(0, Math.min(100, Math.round(100 * D.objectif.fait / D.objectif.cible))) : null;
    var v = document.createElement('div');
    v.className = 'szc-voile';
    v.innerHTML = '<div class="szc-boite bilan" role="dialog" aria-modal="true" aria-labelledby="bl-t">'
      + '<div class="bl-tete"><span class="bl-ic" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/></svg></span>'
      + '<div><h3 id="bl-t">${T("Bilan de la journée")}</h3>'
      + '<p>' + esc(new Date().toLocaleDateString('${LIEU()}', { weekday: 'long', day: 'numeric', month: 'long' })) + '</p></div></div>'
      + '<div class="bl-hero"><span>${T("Ventes")}</span><b>' + esc(fmt(b.ventes)) + '</b></div>'
      + '<h4>${T("Aujourd’hui")}</h4><div class="bl-tuiles">'
      + tuile('${T("Commandes reçues")}', b.recues) + tuile('${T("Commandes expédiées")}', b.expediees) + tuile('${T("Commandes livrées")}', b.livrees)
      + '</div>'
      + '<h4>${T("Pour demain")}</h4><div class="bl-tuiles deux">'
      + tuile('${T("À préparer")}', b.aPreparer, b.aPreparer > 0) + tuile('${T("À expédier")}', b.aExpedier, b.aExpedier > 0)
      + '</div>'
      + (obj != null ? '<div class="bl-obj"><div class="bl-obj-l"><span>${T("Objectif du mois")}</span><b>' + obj + ' %</b></div>'
          + '<div class="bl-barre"><i style="width:' + obj + '%"></i></div></div>' : '')
      + '<div class="szc-pied"><button type="button" class="szc-oui" id="bl-ok">${T("Fermer")}</button></div></div>';
    document.body.appendChild(v);
    var fin = function(){ if (v.parentNode) v.parentNode.removeChild(v); document.removeEventListener('keydown', cl, true); BILAN_OUVERT = false; };
    var cl = function(ev){ if (ev.key === 'Escape' || ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); fin(); } };
    document.addEventListener('keydown', cl, true);
    v.addEventListener('mousedown', function(ev){ if (ev.target === v) fin(); });
    document.getElementById('bl-ok').onclick = fin;
    try { document.getElementById('bl-ok').focus(); } catch (e) {}
  }
  // Une fois par jour et par poste, à partir de 18 h, si personne ne l a encore vu aujourd hui.
  function bilanDuSoir(){
    if (!D || !D.bilan || document.hidden) return;
    var n = new Date(); if (n.getHours() < 18) return;
    var cle = n.getFullYear() + '-' + (n.getMonth() + 1) + '-' + n.getDate();
    try { if (localStorage.getItem('sz-tb-bilan') === cle) return; localStorage.setItem('sz-tb-bilan', cle); } catch (e) { return; }
    bilanMontrer();
  }

  /* inverse : une hausse est une MAUVAISE nouvelle (les retours) ; points : l écart est en points de pourcentage. */
  function ecart(v, inverse, points){
    if (v == null) return '<div class="d">&nbsp;</div>';
    var c = v > 0 ? (inverse ? 'bas' : 'haut') : (v < 0 ? (inverse ? 'haut' : 'bas') : '');
    return '<div class="d ' + c + '">' + (v > 0 ? '+' : '') + String(v).replace('.', '${SEP_DEC()}') + (points ? ' ${T("pts")}' : ' %') + ' ${T("vs période d’avant")}</div>';
  }

  /* ══ LE DESSIN ═════════════════════════════════════════════════════════ */

  /* ══ LA VUE DE LA MAQUETTE (Épuré) ════════════════════════════════════════════════════════════════════ */
  function MAQ(){ return document.documentElement.getAttribute('data-sz-theme') === 'epure'; }
  var D7 = null;   // la même lecture, sur 7 jours : l'histogramme de l'activité
  /* (2026-11-22, sa demande : « voir l'historique des 90 derniers jours en appuyant sur un bouton ») */
  var D90 = null, ACT90 = false;
  /* (2026-11-20) L'objectif épinglé (ou en cours) : une bande sous les tuiles, qui ouvre la fenêtre Objectifs.
     Une coquille sans le module des objectifs répond operation_inconnue : la bande ne s'affiche simplement pas. */
  var OBJ = null;
  function chargerObjectif(){
    if (!MAQ()) return;
    appeler('objectifs:etat').then(function(r){ var n = (r && r.ok) ? r : null; var avant = JSON.stringify(OBJ), apres = JSON.stringify(n); OBJ = n; if (avant !== apres && MAQ()) dessiner(); });
  }
  function bandeObjectif(){
    var o = OBJ && OBJ.principal; if (!o) return '';
    var u = ''; (OBJ.mesures || []).forEach(function(m){ if (m.cle === o.mesure) u = m.unite; });
    var val = function(v){ return u === '$' ? fmt(v) : String(Math.round((Number(v) || 0) * 10) / 10); };
    var pct = Math.max(0, Math.min(100, Number(o.pct) || 0));
    var rep = (o.joursTotal > 0 && o.mesure !== 'panier') ? Math.max(0, Math.min(100, o.joursEcoules / o.joursTotal * 100)) : -1;
    var txt = o.statut === 'atteint' ? '${T("Objectif atteint !")}'
      : (o.rythme > 0 ? '${T("{0} par jour pour y arriver · {1} jours restants")}'.split('{0}').join(val(o.rythme)).split('{1}').join(String(o.joursRestants)) : '');
    return '<button type="button" class="tm-obj ' + esc(o.statut || '') + '" data-ouvre="objectifs"><span class="h"><b>' + esc(szTd(o.titre)) + '</b>'
      + '<span class="v">' + esc(val(o.valeur)) + ' <small>/ ' + esc(val(o.cible)) + '</small></span><span class="p">' + esc(String(Math.round(pct))) + ' %</span></span>'
      + '<span class="j"><i style="width:' + pct + '%"></i>' + (rep >= 0 ? '<em style="left:calc(' + rep.toFixed(1) + '% - 1px)"></em>' : '') + '</span>'
      + (txt ? '<span class="t">' + esc(txt) + '</span>' : '') + '</button>';
  }
  /* ══ « À FAIRE AUJOURD'HUI » (2026-11-22) ══ Lu dans la page principale (tableau:attention) : chaque point a son compte
     et l'écran qui le règle. Une coquille sans ce cœur (ou un site plus ancien) : la bande ne paraît pas. */
  var ATT = null, ATT_T = 0, ATT_NEUFS = {};
  function chargerAttention(){
    if (!MAQ()) return;
    appeler('tableau:attention').then(function(r){ var n = (r && r.ok) ? r : null; var avant = JSON.stringify(ATT), apres = JSON.stringify(n);
      // (2026-12-07) un point qui n était pas là à la lecture précédente entre en rebondissant (une fois)
      var vus = {}; ((ATT && ATT.points) || []).forEach(function(p){ vus[p.cle] = 1; });
      ATT_NEUFS = {}; if (ATT) ((n && n.points) || []).forEach(function(p){ if (!vus[p.cle]) ATT_NEUFS[p.cle] = 1; });
      ATT = n; if (avant !== apres && MAQ()) dessiner(); });
  }
  var ATT_TXT = {
    retard:     ['${T("commande payée en retard d’envoi")}', '${T("commandes payées en retard d’envoi")}'],
    paiement:   ['${T("paiement en attente depuis plus d’un jour")}', '${T("paiements en attente depuis plus d’un jour")}'],
    reassort:   ['${T("article à commander maintenant")}', '${T("articles à commander maintenant")}'],
    brouillons: ['${T("bon de commande en brouillon")}', '${T("bons de commande en brouillon")}'],
    horsligne:  ['${T("vente hors ligne pas encore envoyée")}', '${T("ventes hors ligne pas encore envoyées")}'],
    donnees:    ['${T("écart dans les données")}', '${T("écarts dans les données")}'],
    risque:     ['${T("commande à risque élevé à vérifier")}', '${T("commandes à risque élevé à vérifier")}'],
    vocaux:     ['${T("message vocal non écouté")}', '${T("messages vocaux non écoutés")}'],
    // (2026-12-03, F3) les pièces qui dorment, avec l argent qu elles immobilisent
    demarque:   ['${T("pièce qui dort, à démarquer")}', '${T("pièces qui dorment, à démarquer")}']
  };
  function bandeAttention(){
    if (!ATT) return '';
    var l = ATT.points || [];
    var h = '<div class="tm-att" role="group" aria-label="${T("À faire aujourd’hui")}"><span class="tt">${T("À faire aujourd’hui")}</span>';
    if (!l.length) return h + '<span class="calme">${T("Rien d’urgent : tout est à jour.")}</span></div>';
    return h + l.map(function(p){
      var t = ATT_TXT[p.cle] || [p.cle, p.cle];
      return '<button type="button" class="' + esc(p.ton || '') + (ATT_NEUFS[p.cle] ? ' neuve' : '') + '" data-ouvre="' + esc(p.cible) + '"><b>' + esc(String(p.n)) + '</b>' + esc(p.n > 1 ? t[1] : t[0])
        + (p.montant ? ' <small>· ' + esc(szArgent(p.montant)) + '</small>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function chargerSemaine(){
    if (!MAQ()) return;
    appeler('tableau:lire', ['all', '7j', false]).then(function(r){ if (r && r.ok) { D7 = r; if (MAQ()) dessiner(); } });
  }
  /* (2026-11-20, idées 2 et 9 qu'il a cochées) Le salut suit l'heure ; l'anneau montre la journée de préparation
     (parties aujourd'hui sur parties + à préparer) ; la mini-courbe dessine les 7 derniers jours de commandes reçues. */
  function salut(){
    var hr = new Date().getHours();
    return hr < 12 ? '${T("Bonjour, voici le bilan du jour")}' : (hr < 18 ? '${T("Bon après-midi, voici le bilan du jour")}' : '${T("Bonsoir, voici le bilan du jour")}');
  }
  function anneau(fait, total){
    if (!total) return '';
    var p = Math.max(0, Math.min(1, fait / total)), C = 94.25, reste = total - fait;
    return '<div class="tm-anneau" title="' + esc(fait + ' / ' + total) + '"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15" class="fd"></circle>'
      + '<circle cx="18" cy="18" r="15" class="pl" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - p)).toFixed(2) + '" transform="rotate(-90 18 18)"></circle></svg>'
      + '<span class="n">' + fait + '<small>/' + total + '</small></span>'
      /* (2026-11-22, sa remarque : « ça porte à confusion, c'est quoi parties aujourd'hui ») La ligne dit ce que compte l'anneau. */
      + '<span class="t"><b>' + (reste ? '${T("{0} à préparer")}'.split('{0}').join(reste) : '${T("Tout est parti")}') + '</b><span>'
      + (fait > 1 ? '${T("{0} expédiées sur {1} aujourd’hui")}' : '${T("{0} expédiée sur {1} aujourd’hui")}').split('{0}').join(fait).split('{1}').join(total) + '</span></span></div>';
  }
  function courbe(v){
    var max = Math.max.apply(null, v.concat([1])), n = v.length, pts = v.map(function(x, i){ return [Math.round(i / (n - 1) * 100), Math.round(26 - x / max * 22)]; });
    var ligne = pts.map(function(q){ return q[0] + ' ' + q[1]; }).join(' L');
    var der = pts[n - 1];
    return '<svg class="tm-courbe" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><path class="a" d="M' + ligne + ' L100 28 L0 28Z"></path><path class="l" vector-effect="non-scaling-stroke" d="M' + ligne + '"></path>'
      + '<circle cx="' + Math.min(98, der[0]) + '" cy="' + der[1] + '" r="2.4"></circle></svg>';
  }
  function vueMaquette(){
    var V = D.vivant || {}, pc = V.parcours || {}, af = D.aFaire || {}, iv = V.inventaire || {}, tu = D.tuiles || {}, k = V.kpi || {};
    var langue = document.documentElement.lang || 'fr';
    var date = ''; try { date = new Date().toLocaleDateString('${LIEU()}', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) {}
    date = date.charAt(0).toUpperCase() + date.slice(1);
    var aFaire = af.aTraiter || 0;
    var h = '<div class="tm"><header class="tm-tete"><div class="g"><span class="d">' + esc(date) + ' · ${T("Boutique en ligne")}</span>'
      + '<h1>' + salut() + '</h1></div>' + anneau(pc.parties || 0, (pc.parties || 0) + aFaire)
      + (D.peutPreparer && aFaire ? '<button type="button" class="prim" id="tm-file"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>${T("Lancer la préparation")} (' + aFaire + ')</button>' : '')
      + '</header>';
    var ecartTxt = (typeof k.ecartCommandes === 'number') ? ((k.ecartCommandes >= 0 ? '+' : '') + k.ecartCommandes + ' % ${T("sur hier")}') : '';
    var tuile = function(l, v, sous, cible, extra){ return '<button type="button" class="tm-k" data-ouvre="' + cible + '"><span class="l">' + l + '</span><span class="v"><span class="tm-n" data-n="' + esc(cible + ':' + l) + '">' + v + '</span>' + (extra && extra.tend || '') + '</span>' + (extra && extra.courbe || '<span class="s">' + esc(sous) + '</span>') + '</button>'; };
    // (2026-11-20, idée 2 qu'il a cochée) La tuile « Commandes reçues » : pastille de tendance sur hier + mini-courbe des 7 jours.
    var c7k = D7 && D7.vivant && D7.vivant.courbe, serie = (c7k && c7k.actuel) ? c7k.actuel.slice(-7) : [];
    var tend = (typeof k.ecartCommandes === 'number' && k.ecartCommandes !== 0)
      ? '<span class="tm-tend ' + (k.ecartCommandes > 0 ? 'h' : 'b') + '" title="' + esc(ecartTxt) + '">' + (k.ecartCommandes > 0 ? '▲ ' : '▼ ') + Math.abs(k.ecartCommandes) + ' %</span>' : '';
    h += '<div class="tm-kpi">'
      + tuile('${T("Commandes reçues")}', pc.recues || 0, ecartTxt, 'orders', { tend: tend, courbe: (serie.length > 1 && Math.max.apply(null, serie) > 0) ? courbe(serie) : '' })
      + tuile('${T("En préparation")}', pc.preparation || 0, '${T("en cours")}', 'orders')
      + tuile('${T("Expédiées aujourd’hui")}', pc.parties || 0, '${T("parties aujourd’hui")}', 'orders')
      + tuile('${T("Délai moyen avant envoi")}', (V.delaiMoyenH != null ? delai(V.delaiMoyenH) : '—'), '${T("de la commande au départ")}', 'orders')
      + '</div>' + bandeAttention() + bandeObjectif();
    var fil = (V.fil || []).filter(function(c){ return ['pending', 'confirmed', 'preparing', 'verification'].indexOf(c.statut) >= 0; });
    h += '<div class="tm-mil"><section class="tm-c l2"><div class="tm-ct"><h2>${T("À préparer maintenant")}</h2>'
      + '<span class="tm-pill tm-cpt' + (aFaire ? ' a' : '') + '"><b class="tm-n" data-n="afaire">' + aFaire + '</b>' + (aFaire > 1 ? '${T("commandes")}' : '${T("commande")}') + '</span>'
      // (2026-11-18, sa capture : « il manque un lien pour voir toutes les commandes »)
      + '<button type="button" class="tm-tout" data-ouvre="orders">${T("Voir toutes les commandes")} →</button></div><div class="tm-liste">'
      + (fil.length ? fil.map(function(c){
          var att = c.statut === 'pending';
          // (2026-11-22, sa demande : « pas besoin de me mettre les articles ») Le client seul.
          return '<div class="tm-l' + (NEUVES[c.oid] ? ' neuve' : '') + '" data-cmd="' + esc(c.oid) + '"><b>' + esc(c.numero) + '</b><span class="cl"><span>' + esc(c.client) + '</span></span>'
            + '<span class="stt' + (att ? ' a' : '') + '">' + esc(att ? '${T("Paiement en attente")}' : szTd(c.statutLibelle || '')) + '</span>'
            + '<span class="mt">' + fmt(c.total) + '</span>'
            + (D.peutPreparer && !att ? '<button type="button" class="prep" data-prep="' + esc(c.oid) + '">${T("Préparer")}</button>' : '<span></span>') + '</div>';
        }).join('') + '<div class="tm-plus" hidden></div>' : '<div class="st">${T("Rien à préparer pour le moment.")}</div>')
      + '</div></section>';
    var c7 = ACT90 ? (D90 && D90.vivant && D90.vivant.courbe) : (D7 && D7.vivant && D7.vivant.courbe);
    var nAct = ACT90 ? 90 : 7;
    h += '<section class="tm-c"><div class="tm-ct"><h2>${T("Activité des commandes")}</h2>'
      + '<span class="tm-per"><button type="button" data-act-per="7"' + (ACT90 ? '' : ' class="on"') + '>${T("7 j")}</button>'
      + '<button type="button" data-act-per="90"' + (ACT90 ? ' class="on"' : '') + '>${T("90 j")}</button></span></div>'
      + '<span class="st">' + (ACT90 ? '${T("90 derniers jours · reçues")}' + (D90 && c7 && c7.actuel ? ' · <b>' + c7.actuel.slice(-90).reduce(function(a, b){ return a + b; }, 0) + '</b> ${T("au total")}' : '') : '${T("7 derniers jours · reçues")}') + '</span><div class="tm-barres' + (ACT90 ? ' l90' : '') + '">';
    if (c7 && c7.actuel && c7.actuel.length && ACT90) {
      var v90 = c7.actuel.slice(-90), mx90 = Math.max.apply(null, v90.concat([1])), tot90 = v90.reduce(function(a, b){ return a + b; }, 0);
      var auj90 = new Date();
      h += v90.map(function(v, i){
        var d = new Date(auj90.getTime() - (v90.length - 1 - i) * 864e5);
        var lib = d.toLocaleDateString('${LIEU()}', { day: 'numeric', month: 'short' });
        return '<div class="tm-b' + (i === v90.length - 1 ? ' auj' : '') + '" title="' + esc(lib + ' : ' + v + ' ' + (v > 1 ? '${T("commandes")}' : '${T("commande")}')) + '">'
          + '<i style="height:' + Math.max(2, Math.round(v / mx90 * 100)) + '%"></i>'
          + '<span class="j">' + ((v90.length - 1 - i) % 15 === 0 ? esc(lib) : '') + '</span></div>';
      }).join('');
    } else if (c7 && c7.actuel && c7.actuel.length) {
      var vals = c7.actuel.slice(-7), et = (c7.etiquettes || []).slice(-7), max = Math.max.apply(null, vals.concat([1]));
      h += vals.map(function(v, i){
        return '<div class="tm-b' + (i === vals.length - 1 ? ' auj' : '') + '"><span class="v tm-n" data-n="b7:' + i + '">' + v + '</span><i style="height:' + Math.max(2, Math.round(v / max * 100)) + '%"></i><span class="j">' + esc(String(et[i] == null ? '' : et[i])) + '</span></div>';
      }).join('');
    } else h += '<div class="st">${T("Chargement…")}</div>';
    h += '</div></section></div>';
    var sv = sauvegardeTexte();
    var nMsg = (tu.messagerie || 0) + (af.avis || 0);
    var alerte = function(l, n, ton, txt, cible){
      return '<button type="button" class="tm-a" data-ouvre="' + cible + '"><span class="h"><span class="pt ' + ton + '"></span><b>' + l + '</b><span class="tm-pill ' + ton + '">' + esc(String(n)) + '</span></span><span class="t">' + esc(txt) + '</span></button>';
    };
    h += '<div class="tm-al">'
      + alerte('${T("Inventaire")}', iv.aCommander || 0, (iv.aCommander ? 'a' : ''), (iv.aCommander ? '${T("{0} à réassortir, dont {1} en rupture.")}'.split('{0}').join(iv.aCommander).split('{1}').join(iv.ruptures || 0) : '${T("Rien à réassortir.")}'), 'inventory')
      + alerte('${T("Retours")}', tu.retoursNouveaux || 0, (tu.retoursNouveaux ? 'a' : ''), (tu.retoursNouveaux ? '${T("Retours reçus à inspecter et à rembourser.")}' : '${T("Aucun retour en attente.")}'), 'returns-pending')
      + alerte('${T("Messagerie et avis")}', nMsg, '', '${T("{0} messages et {1} avis à modérer.")}'.split('{0}').join(tu.messagerie || 0).split('{1}').join(af.avis || 0), 'support-mgmt')
      + alerte('${T("Sauvegarde")}', (sv && sv.urgent) ? '!' : '${T("OK")}', (sv && sv.urgent) ? 'r' : '', (sv ? sv.texte : '${T("État de la sauvegarde inconnu.")}'), 'sauvegarde')
      + '</div></div>';
    return h;
  }
  /* « À préparer maintenant » : autant de lignes que la carte en tient — le reste se compte (jamais de glissière). */
  // Le jeu arrive APRÈS le chargement (posé par la coquille) : on redessine dès qu'il change. La liste suit la fenêtre.
  try {
    var _tmJeu = document.documentElement.getAttribute('data-sz-theme');
    new MutationObserver(function(){
      var j = document.documentElement.getAttribute('data-sz-theme');
      if (j !== _tmJeu) { _tmJeu = j; if (D) { dessiner(); chargerSemaine(); chargerObjectif(); chargerAttention(); } }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-sz-theme'] });
    if (window.ResizeObserver) new ResizeObserver(function(){ if (MAQ()) tmAjuste(); }).observe(corps);
  } catch (e) {}
  /* ══ LE TABLEAU VIVANT (2026-12-07) ══ Après chaque dessin : ce qui a CHANGÉ depuis le dessin précédent bouge, le reste
     reste immobile (poser ne remplace que ce qui a changé). Au premier dessin, tout part de zéro. */
  var PREVN = null, PREVB = {}, PREV_ANN = null, LU = 0;
  var CALME = false; try { CALME = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function defiler(el, de, a){
    if (CALME || de === a) { el.textContent = a; return; }
    var t0 = 0, D0 = 900;
    el._anim = (el._anim || 0) + 1; var moi = el._anim;
    function pas(t){
      if (el._anim !== moi) return;
      if (!t0) t0 = t;
      var u = Math.min(1, (t - t0) / D0), e = 1 - Math.pow(1 - u, 3);
      el.textContent = String(Math.round(de + (a - de) * e));
      if (u < 1) requestAnimationFrame(pas);
    }
    el.textContent = String(de); requestAnimationFrame(pas);
  }
  function rejouer(el, de, a, prop){
    // une transition CSS qui part de « de » : l élément neuf est posé sur l ancienne valeur, puis relâché vers la nouvelle
    if (CALME || de == null || de === a) return;
    el.style.transition = 'none'; prop(de); void el.getBoundingClientRect(); el.style.transition = ''; prop(a);
  }
  function animer(){
    var premier = PREVN === null; if (premier) PREVN = {};
    Array.prototype.forEach.call(corps.querySelectorAll('[data-n]'), function(el){
      var k = el.getAttribute('data-n'), t = String(el.textContent || '').trim();
      if (!/^[0-9]+$/.test(t)) { delete PREVN[k]; return; }
      var n = Number(t), avant = PREVN[k]; PREVN[k] = n;
      if (el._n === n) return; el._n = n;
      if (avant == null) { if (premier && n) defiler(el, 0, n); return; }
      if (avant !== n) {
        defiler(el, avant, n);
        if (!CALME) { el.classList.remove('tm-eclat'); void el.offsetWidth; el.classList.add('tm-eclat'); }
      }
    });
    var an = corps.querySelector('.tm-anneau .pl');
    if (an && !an._vu) {
      an._vu = true;
      var cible = an.getAttribute('stroke-dashoffset');
      rejouer(an, PREV_ANN == null ? '94.25' : PREV_ANN, cible, function(v){ an.setAttribute('stroke-dashoffset', v); });
      PREV_ANN = cible;
    }
    var bs = corps.querySelectorAll('.tm-barres .tm-b i');
    Array.prototype.forEach.call(bs, function(el, i){
      if (el._vu) return; el._vu = true;
      var k = (ACT90 ? '90:' : '7:') + i, h = el.style.height, avant = PREVB[k];
      if (avant == null) el.style.transitionDelay = (ACT90 ? i * 6 : i * 60) + 'ms';
      rejouer(el, avant == null ? '0%' : avant, h, function(v){ el.style.height = v; });
      if (avant != null && i === bs.length - 1 && parseFloat(h) > parseFloat(avant) && !CALME) el.parentNode.classList.add('hausse');
      PREVB[k] = h;
    });
  }
  // le témoin « relu il y a N s » : un anneau qui se vide en 12 s, plein à chaque relecture réussie
  function relu(){
    var b = document.getElementById('tb-relu'); if (!b) return;
    if (!LU || !D) { b.hidden = true; return; }
    b.hidden = false;
    var s = Math.max(0, Math.floor((Date.now() - LU) / 1000)), pl = b.querySelector('.pl'), tx = b.querySelector('span');
    if (pl) { pl.style.transition = s === 0 ? 'none' : ''; pl.setAttribute('stroke-dashoffset', (47.1 * Math.min(s, 12) / 12).toFixed(1)); }
    if (tx) tx.textContent = s < 2 ? '${T("à jour à l’instant")}' : (s < 60 ? '${T("relu il y a {0} s")}'.split('{0}').join(s) : '${T("relu il y a {0} min")}'.split('{0}').join(Math.floor(s / 60)));
  }
  setInterval(relu, 1000);
  function tmAjuste(){
    var z = corps.querySelector('.tm-liste'); if (!z) return;
    var ls = z.querySelectorAll('.tm-l'), plus = z.querySelector('.tm-plus');
    Array.prototype.forEach.call(ls, function(l){ l.hidden = false; }); if (plus) plus.hidden = true;
    if (z.scrollHeight <= z.clientHeight + 1) return;
    var k = 0; if (plus) plus.hidden = false;
    for (var i = ls.length - 1; i >= 0 && z.scrollHeight > z.clientHeight + 1; i--) { ls[i].hidden = true; k++; }
    if (plus) plus.textContent = '${T("+ {0} autres — voir les commandes")}'.split('{0}').join(k);
  }

  function dessiner(){
    if (!D) { corps.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    var V = D.vivant;
    if (!V) { vide('${T("Tableau de bord indisponible")}', '${T("Le site n’a pas encore cette version du tableau de bord.")}'); return; }
    if (MAQ()) { barre(); poser(corps, vueMaquette()); animer(); setTimeout(tmAjuste, 0); appliquerVerrous(); return; }
    var e = V.etapes || {}, pc = V.parcours || {}, iv = V.inventaire || {}, pr = V.produits || {}, k = V.kpi || {};
    var h = barre() + alertesEtiquettes() + '<div class="grille">';

    // ── rangée 1 ──
    var etape = function(n, lib, c){ return '<div class="etape" data-ouvre="orders" style="color:' + c + '" title="${T("Ouvrir les commandes")}"><div class="n">' + (n || 0) + '</div><div class="lib">' + lib + '</div></div>'; };
    h += '<section class="carte c8 r1a"><h2>${T("Activité des commandes")}<span class="aside">${T("ce qui attend un geste")}</span></h2>'
      + '<div class="flux">' + etape(e.confirmer, '${T("À confirmer")}', 'var(--tx-bleu)') + etape(e.preparer, '${T("À préparer")}', 'var(--tx-att)')
      + etape(e.expedier, '${T("À expédier")}', 'var(--tx-or)') + etape(e.livraison, '${T("En livraison")}', 'var(--tx-ok)') + '</div>'
      + '<div class="parcours"><span>${T("Parcours du jour")} · <b>' + (pc.total || 0) + '</b></span><div class="p-barre" title="'
      + esc('${T("Reçues")} ' + (pc.recues || 0) + ' · ${T("En préparation")} ' + (pc.preparation || 0) + ' · ${T("Parties")} ' + (pc.parties || 0)) + '">'
      + (pc.recues ? '<i style="background:var(--tx-bleu);flex:' + pc.recues + '"></i>' : '') + (pc.preparation ? '<i style="background:var(--tx-att);flex:' + pc.preparation + '"></i>' : '')
      + (pc.parties ? '<i style="background:var(--tx-ok);flex:' + pc.parties + '"></i>' : '') + '</div>'
      + '<span>' + (V.delaiMoyenH != null ? '${T("Délai moyen avant envoi")} <b>' + delai(V.delaiMoyenH) + '</b>' : '${T("Aucun envoi ces 30 derniers jours")}') + '</span></div></section>';
    h += '<section class="carte c4 r1b"><h2>${T("Inventaire")}</h2><div class="inv">'
      + '<div data-ouvre="inventory" title="${T("Ouvrir l’inventaire")}"><div class="k">${T("En main")}</div><div class="v">' + (iv.enMain || 0) + '</div></div>'
      + '<div data-ouvre="inventory-reappro" title="${T("Voir le réapprovisionnement")}"><div class="k">${T("À commander")}</div><div class="v' + (iv.aCommander ? ' att' : '') + '">' + (iv.aCommander || 0) + '</div></div>'
      + '<div data-ouvre="inventory-rupture" title="${T("Voir les produits en rupture")}"><div class="k">${T("En rupture")}</div><div class="v' + (iv.ruptures ? ' err' : '') + '">' + (iv.ruptures || 0) + '</div></div></div>'
      + '<div class="valeur"><span>${T("Valeur du stock (au coût)")}' + (iv.sansCout ? ' · ' + pl(iv.sansCout, '${T("produit sans coût")}', '${T("produits sans coût")}') : '') + '</span><b>' + fmt(iv.valeur || 0) + '</b></div>'
      /* Et au prix de vente (2026-10-14, sa demande). Absente d'un site qui ne la calcule pas encore : rien plutôt qu'un 0. */
      + (iv.valeurVente != null ? '<div class="valeur v2"><span>${T("Valeur du stock (au prix de vente)")}</span><b>' + fmt(iv.valeurVente) + '</b></div>' : '')
      + '</section>';

    // ── rangée 2 ──
    /* L ARRIVEE DES RETOURS (2026-10-13, sa demande : « un suivi pour les retours au même principe ») : la même
       carte, un onglet Commandes | Retours, retenu sur le poste. Les écarts des retours sont INVERSÉS : plus de
       retours, c est rouge. */
    var RK = (V.retours && V.retours.kpi) || null;
    var avecCourbeR = !!D.peutRetours && !!(V.retours && V.retours.courbe);
    if (!avecCourbeR) COURBE = 'cmd';
    var cR = COURBE === 'ret';
    h += '<section class="carte c8 r2a courbe"><h2>' + (cR ? '${T("Arrivée des retours")}' : '${T("Arrivée des commandes")}') + '<span class="aside">'
      + (PERIODE === 'jour' ? '${T("par heure, aujourd’hui contre hier")}' : (PERIODE === '7j' ? '${T("par jour, 7 derniers jours contre les 7 d’avant")}' : '${T("par jour, ce mois contre le mois dernier")}'))
      + '</span>'
      + (avecCourbeR ? '<span class="dir-ong" role="tablist"><button type="button" role="tab" data-courbe="cmd" aria-selected="' + !cR + '">${T("Commandes")}</button>'
          + '<button type="button" role="tab" data-courbe="ret" aria-selected="' + cR + '">${T("Retours")}</button></span>' : '')
      + '</h2><div class="kpis">'
      + (cR
          ? '<div class="kpi"><div class="k">${T("Retours")}</div><div class="v">' + (RK.retours || 0) + '</div>' + ecart(RK.ecartRetours, true) + '</div>'
            + '<div class="kpi"><div class="k">${T("Valeur retournée")}</div><div class="v">' + fmt(RK.valeur || 0) + '</div>' + ecart(RK.ecartValeur, true) + '</div>'
            + '<div class="kpi"><div class="k">${T("Taux de retour")}</div><div class="v">' + (RK.taux == null ? '—' : String(RK.taux).replace('.', '${SEP_DEC()}') + ' %') + '</div>' + ecart(RK.ecartTaux, true, true) + '</div>'
          : '<div class="kpi"><div class="k">${T("Commandes")}</div><div class="v">' + (k.commandes || 0) + '</div>' + ecart(k.ecartCommandes) + '</div>'
            + '<div class="kpi"><div class="k">${T("Ventes")}</div><div class="v">' + fmt(k.ventes || 0) + '</div>' + ecart(k.ecartVentes) + '</div>'
            + '<div class="kpi"><div class="k">${T("Panier moyen")}</div><div class="v">' + fmt(k.panier || 0) + '</div>' + ecart(k.ecartPanier) + '</div>'
            + objectifHtml())
      + '</div>'
      + '<div class="zone" id="zone"><svg id="graphe" role="img" aria-label="' + (cR ? '${T("Retours par période")}' : '${T("Commandes par période")}') + '"></svg></div>'
      + '<div class="legende"><span>' + (PERIODE === 'jour' ? '${T("Aujourd’hui")}' : '${T("Cette période")}') + '</span><span class="avant">'
      + (PERIODE === 'jour' ? '${T("Hier")}' : '${T("Période d’avant")}') + '</span></div></section>';
    var fil = V.fil || [];
    var geste = !!D.peutPreparer;
    var RET = V.retours || { comptes: {}, liste: [] };
    var rc = RET.comptes || {};
    var aTraiterR = (rc.nouveaux || 0) + (rc.recus || 0) + (rc.analyse || 0);
    var avecRet = !!D.peutRetours;
    if (!avecRet) DIRECT = 'cmd';
    h += '<section class="carte c4 r2b direct-carte"><h2>${T("En direct")}'
      + (avecRet
          ? '<span class="dir-ong" role="tablist"><button type="button" role="tab" data-direct="cmd" aria-selected="' + (DIRECT === 'cmd') + '">${T("Commandes")}</button>'
            + '<button type="button" role="tab" data-direct="ret" aria-selected="' + (DIRECT === 'ret') + '">${T("Retours")}' + (aTraiterR ? '<b>' + aTraiterR + '</b>' : '') + '</button></span>'
          : '<span class="aside">${T("dernières commandes")}</span>')
      + '</h2>';
    if (DIRECT === 'ret') {
      /* LE PARCOURS D UN RETOUR, d un coup d oeil : chaque etape est un lien vers la liste des retours. */
      var etapeR = function(n, lib, cls, cible){ return '<div class="r-et' + (n ? ' plein ' + cls : '') + '" data-ouvre="' + (cible || 'returns') + '"><b>' + (n || 0) + '</b><span>' + lib + '</span></div>'; };
      h += '<div class="r-parcours">' + etapeR(rc.nouveaux, '${T("Nouveaux")}', 'chaud', 'returns-pending') + etapeR(rc.approuves, '${T("Approuvés")}', '')
        + etapeR(rc.transit, '${T("En transit")}', '') + etapeR(rc.recus, '${T("Reçus")}', 'chaud') + '</div>'
        + (rc.expirent ? '<div class="r-alerte" data-ouvre="returns-expiring">' + pl(rc.expirent, '${T("retour arrive à échéance")}', '${T("retours arrivent à échéance")}') + '</div>' : '')
        + '<div class="fil" id="fil">'
        + ((RET.liste || []).length ? RET.liste.map(function(r){
            var tonR = { pending: 'ambre', awaiting_photo: 'ambre', approved: 'bleu', in_transit: 'bleu', received: 'ambre', disputed: 'rouge',
              refunded: 'vert', completed: 'vert', rejected: 'rouge' }[r.statut] || '';
            return '<div class="cmd ret' + (r.expireBientot ? ' prio' : '') + '" data-retour="' + esc(r.id) + '" title="${T("Ouvrir le retour")}">'
              + '<div class="t"><b><span class="nm">' + esc(r.client || '—') + '</span>'
              + (r.expireBientot ? '<span class="prio-pill" role="img" title="${T("Arrive à échéance le")} ' + esc(r.expireLe) + '" aria-label="${T("Arrive à échéance")}">!</span>' : '') + '</b>'
              + '<div class="a"><span class="rf-code">' + esc(r.commande) + '</span> <span class="rf-pill ' + tonR + '">' + esc(szTd(r.statutLibelle || r.statut)) + '</span>'
              + (r.motif ? ' <span class="motif">' + esc(r.motif) + '</span>' : '') + '</div></div>'
              + '<div class="m"><b>' + (r.valeur ? fmt(r.valeur) : pl(r.articles || 0, '${T("article")}', '${T("articles")}')) + '</b><div>' + esc(ilYa(r.maj || r.date)) + '</div></div>'
              + '</div>';
          }).join('') : '<div class="vide">${T("Aucun retour en cours.")}</div>')
        + '</div><div class="fil-pied"><span id="fil-compte"></span><button class="mini" data-ouvre="returns">${T("Tout voir →")}</button></div></section>';
    } else {
      h += '<div class="fil" id="fil">'
      + (fil.length ? fil.map(function(c){
          var preparable = geste && c.oid && !c.comptoir && ['shipped', 'delivered', 'cancelled', 'refunded', 'returned'].indexOf(c.statut) < 0;
          /* PAS DE PHOTO ICI (2026-10-12, sa demande) : le CLIENT, le MONTANT et la priorite d abord ; dessous,
             le numero et le statut de la commande. */
          var ton = { delivered: 'vert', shipped: 'bleu', confirmed: 'bleu', verification: 'bleu', pending: 'ambre', preparing: 'ambre', cancelled: 'rouge' }[c.statut] || '';
          return '<div class="cmd' + (c.prioritaire ? ' prio' : '') + (NEUVES[c.oid] ? ' neuve' : '') + (EN_SUPP[c.oid] ? ' sz-supp' : '') + '" data-ligne="' + esc(c.oid) + '" title="${T("Ouvrir la commande")}">'
            + '<div class="t"><b><span class="nm">' + esc(c.client || c.numero || '—') + '</span>'
            + (c.prioritaire ? '<span class="prio-pill" role="img" title="${T("Prioritaire")} — ${T("Traitement prioritaire demandé par le client")}" aria-label="${T("Prioritaire")}">!</span>' : '')
            + '<span class="cadslot" data-cad="' + esc(c.oid) + '"></span></b>'
            + '<div class="a"><span class="rf-code">' + esc(c.numero) + '</span> <span class="rf-pill ' + ton + '">' + esc(szTd(c.statutLibelle || c.statut)) + '</span></div></div>'
            + '<div class="m"><b>' + fmt(c.total) + '</b><div>' + esc(ilYa(c.date)) + '</div></div>'
            + (preparable ? '<button type="button" class="eclair" data-prep="' + esc(c.oid) + '" data-eclair="' + esc(c.oid) + '" title="${T("Lancer la préparation")}" aria-label="'
                + esc('${T("Lancer la préparation de")} ' + c.numero) + '"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M9.2 1 3 9.1h4.1L6.6 15 13 6.6H8.8z"/></svg></button>' : '')
            + '</div>';
        }).join('') : '<div class="vide">${T("Aucune commande pour l’instant.")}</div>')
      + '</div><div class="fil-pied"><span id="fil-compte"></span><button class="mini" data-ouvre="orders">${T("Tout voir →")}</button></div></section>';
    }

    // ── rangée 3 ──
    var pct = pr.variantes ? Math.round(pr.enStock / pr.variantes * 100) : 0;
    h += '<section class="carte c3"><h2>${T("Produits")}</h2><div class="details"><div>'
      + '<div class="r' + (pr.aCommander ? ' alerte' : '') + '" data-ouvre="inventory-reappro" title="${T("Voir le réapprovisionnement")}"><span>${T("À commander")}</span><b>' + (pr.aCommander || 0) + '</b></div>'
      + '<div class="r" data-ouvre="products" title="${T("Ouvrir les produits en vente")}"><span>${T("En vente")}</span><b>' + (pr.enVente || 0) + '</b></div>'
      + '<div class="r" data-ouvre="inventory" title="${T("Ouvrir l’inventaire")}"><span>${T("Variantes")}</span><b>' + (pr.variantes || 0) + '</b></div>'
      + '<div class="r' + (pr.ruptures ? ' alerte' : '') + '" data-ouvre="inventory-rupture" title="${T("Voir les produits en rupture")}"><span>${T("En rupture")}</span><b>' + (pr.ruptures || 0) + '</b></div></div>'
      + '<div class="jauge"><svg viewBox="0 0 160 96" aria-hidden="true">'
      + '<path d="M14 86 A66 66 0 0 1 146 86" fill="none" stroke="var(--v10)" stroke-width="16" stroke-linecap="round"/>'
      + '<path d="M14 86 A66 66 0 0 1 146 86" fill="none" stroke="var(--tx-ok)" stroke-width="16" stroke-linecap="round" pathLength="100" stroke-dasharray="' + pct + ' 100"/>'
      + '<text x="80" y="80" text-anchor="middle" font-size="26" font-weight="700" fill="var(--tx)">' + pct + ' %</text></svg>'
      + '<div class="lib">${T("variantes en stock")}</div></div></div></section>';
    /* Le PODIUM (les 3 premiers) par defaut ; le bouton ouvre le TOP 100 (2026-10-12, sa demande). */
    var top = (V.top || []).slice(0, 3);
    h += '<section class="carte c5"><h2>${T("Meilleures ventes")}<span class="aside">${T("ce mois-ci")}</span>'
      + ((V.top || []).length ? '<button type="button" class="mini" id="tb-top100">${T("Top 100")} \u2192</button>' : '') + '</h2>'
      + (top.length ? '<div class="top">' + top.map(function(x, i){
          return '<div class="p"><span class="rang">' + (i + 1) + '</span><div class="im">' + image(x.image, x.nom) + '</div>'
            + '<div class="nom" title="' + esc(x.nom) + '">' + esc(x.nom) + '</div><div class="q">' + x.qte + ' <small>' + szPl(x.qte, '${T("vendu")}', '${T("vendus")}') + '</small></div></div>';
        }).join('') + '</div>' : '<div class="vide">${T("Aucune vente ce mois-ci.")}</div>') + '</section>';
    var COUL = [['pending', 'var(--tx-att)', '${T("En attente")}'], ['confirmed', 'var(--tx-bleu)', '${T("Confirmées")}'],
      ['preparing', 'var(--tx-or)', '${T("Préparation")}'], ['shipped', 'var(--tx-gris2)', '${T("Expédiées")}'], ['delivered', 'var(--tx-ok)', '${T("Livrées")}']];
    var NOMS = { enligne: '${T("Boutique en ligne")}', comptoir: '${T("Vente au comptoir")}', telephone: '${T("Téléphone")}' };
    var cx = V.canaux || [];
    h += '<section class="carte c4"><h2>${T("Par canal")}<span class="aside">${T("ce mois-ci")}</span></h2>'
      + (cx.length ? '<div class="canaux">' + cx.map(function(c){
          return '<div class="canal"><div class="nm"><span>' + esc(NOMS[c.cle] || c.nom) + '</span><b>' + c.total + '</b></div><div class="pile">'
            + COUL.map(function(s){ var v = (c.statuts || {})[s[0]] || 0; return v ? '<i style="background:' + s[1] + ';flex:' + v + '" title="' + esc(s[2] + ' : ' + v) + '"></i>' : ''; }).join('') + '</div></div>';
        }).join('') + '</div><div class="cles">' + COUL.map(function(s){ return '<span><i style="background:' + s[1] + '"></i>' + s[2] + '</span>'; }).join('') + '</div>'
        : '<div class="vide">${T("Aucune commande ce mois-ci.")}</div>') + '</section>';

    h += '</div>';
    poser(corps, h);
    graphe();
    ajusterFil();
    appliquerVerrous();
  }
  /* ⚠ ON NE REMPLACE QUE CE QUI A CHANGÉ (2026-10-17, son signalement : « dans le tableau de bord il y a toujours
     un flash comme un chargement ; on voit tous les rafraîchissements »). Toutes les 12 s, tout le contenu était
     reconstruit — les vignettes des produits se rechargeaient, la courbe disparaissait le temps d être redessinée.
     Chaque carte garde le HTML qui l a produite : identique, elle ne bouge pas ; différente, elle seule est remplacée.
     La grille est comparée carte par carte. Les clics passent par corps.onclick (délégation) : rien à rebrancher. */
  function poser(conteneur, html){
    var t = document.createElement('div'); t.innerHTML = html;
    var neufs = Array.prototype.slice.call(t.children), vieux = Array.prototype.slice.call(conteneur.children);
    if (neufs.length !== vieux.length || vieux.some(function(v){ return v._src == null; })) {
      conteneur.innerHTML = ''; neufs.forEach(function(n){ n._src = n.outerHTML; conteneur.appendChild(n); }); return;
    }
    neufs.forEach(function(n, i){
      var src = n.outerHTML, v = vieux[i]; if (v._src === src) return;
      if (n.className === v.className && (' ' + n.className + ' ').indexOf(' grille ') >= 0) { poser(v, n.innerHTML); v._src = src; return; }
      n._src = src; conteneur.replaceChild(n, v);
    });
  }
  function delai(hh){
    var h = Math.floor(hh), m = Math.round((hh - h) * 60);
    return h >= 48 ? '${T("{0} jours")}'.split('{0}').join(Math.round(hh / 24)) : (h + ' h' + (m ? ' ' + (m < 10 ? '0' : '') + m : ''));
  }

  /* La courbe, dessinee a la taille REELLE de sa zone (elle remplit la carte, jamais plus). */
  function graphe(){
    var z = document.getElementById('zone'), svg = document.getElementById('graphe');
    if (!z || !svg || !D || !D.vivant) return;
    var w = z.clientWidth, h = z.clientHeight;
    if (!(w > 40 && h > 40)) return;
    var C = (COURBE === 'ret' && D.vivant.retours && D.vivant.retours.courbe) || D.vivant.courbe || {}, A = C.actuel || [], B = C.precedent || [], E = C.etiquettes || [], n = A.length;
    if (!n) { svg.innerHTML = ''; return; }
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    var g0 = 26, d0 = w - 10, haut = 18, bas = h - 18;
    var max = Math.max(4, Math.max.apply(null, A.concat(B)) + 1);
    var pas = Math.max(1, Math.ceil(max / 4));
    var X = function(i){ return n > 1 ? g0 + i * ((d0 - g0) / (n - 1)) : (g0 + d0) / 2; };
    var Y = function(v){ return bas - (v / max) * (bas - haut); };
    var lisse = function(v, jusqu){
      var d = 'M' + X(0) + ' ' + Y(v[0] || 0);
      for (var i = 1; i <= jusqu; i++) { var cx = (X(i - 1) + X(i)) / 2; d += ' C' + cx + ' ' + Y(v[i - 1] || 0) + ' ' + cx + ' ' + Y(v[i] || 0) + ' ' + X(i) + ' ' + Y(v[i] || 0); }
      return d;
    };
    var s = '';
    for (var y = 0; y <= max; y += pas) s += '<line x1="' + g0 + '" x2="' + d0 + '" y1="' + Y(y) + '" y2="' + Y(y) + '" stroke="var(--v07)"/>'
      + '<text x="' + (g0 - 7) + '" y="' + (Y(y) + 3) + '" font-size="10" fill="var(--tx3)" text-anchor="end">' + y + '</text>';
    var tous = C.mode === 'heure' ? 3 : Math.max(1, Math.ceil(n / 10));
    for (var i = 0; i < n; i += tous) s += '<text x="' + X(i) + '" y="' + (h - 4) + '" font-size="10" fill="var(--tx3)" text-anchor="middle">' + E[i] + (C.mode === 'heure' ? ' h' : '') + '</text>';
    s += '<defs><linearGradient id="tb-aire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--tx-or)" stop-opacity=".35"/><stop offset="1" stop-color="var(--tx-or)" stop-opacity="0"/></linearGradient></defs>';
    s += '<path d="' + lisse(B, n - 1) + '" fill="none" stroke="var(--tx3)" stroke-width="1.5" stroke-dasharray="4 4" opacity=".7"/>';
    var c = Math.min(n - 1, Math.max(0, C.courant || 0)), a = lisse(A, c), xd = X(c), yd = Y(A[c] || 0);
    s += '<path d="' + a + ' L' + xd + ' ' + bas + ' L' + X(0) + ' ' + bas + ' Z" fill="url(#tb-aire)"/>';
    s += '<path d="' + a + '" fill="none" stroke="var(--tx-or)" stroke-width="2.5" stroke-linecap="round"/>';
    s += '<circle cx="' + xd + '" cy="' + yd + '" r="10" fill="var(--tx-or)" opacity=".18"><animate attributeName="r" values="5;12;5" dur="1.8s" repeatCount="indefinite"/></circle>';
    s += '<circle cx="' + xd + '" cy="' + yd + '" r="4.2" fill="var(--tx-or)" stroke="var(--f-carte)" stroke-width="2"/>';
    s += '<text x="' + Math.min(d0 - 20, Math.max(g0 + 20, xd)) + '" y="' + Math.max(12, yd - 12) + '" font-size="11" font-weight="700" fill="var(--tx)" text-anchor="middle">' + (A[c] || 0) + '</text>';
    svg.innerHTML = s;
  }

  /* L ONGLET DE LA CARTE EN DIRECT (2026-10-12, sa demande : « un onglet pour suivre les retours, super important,
     en direct aussi ») : Commandes ou Retours, retenu sur le poste. */
  var DIRECT = 'cmd';
  try { if (localStorage.getItem('sz-tb-direct') === 'ret') DIRECT = 'ret'; } catch (e) {}
  /* L onglet de la courbe : Commandes ou Retours (2026-10-13), retenu sur le poste. */
  var COURBE = 'cmd';
  try { if (localStorage.getItem('sz-tb-courbe') === 'ret') COURBE = 'ret'; } catch (e) {}

  /* Le fil : AUTANT DE COMMANDES QUE LA CARTE EN MONTRE, jamais de defilement (sa regle). */
  function ajusterFil(){
    var f = document.getElementById('fil'); if (!f) return;
    var els = f.querySelectorAll('.cmd'), vus = 0;
    Array.prototype.forEach.call(els, function(e){ e.classList.remove('cache'); });
    var bas = f.getBoundingClientRect().bottom + 0.5;
    Array.prototype.forEach.call(els, function(e){ if (e.getBoundingClientRect().bottom > bas) e.classList.add('cache'); else vus++; });
    var cpt = document.getElementById('fil-compte');
    // Le fil montre les DERNIERES commandes (aujourd hui ou avant) : le compte dit combien sont a l ecran.
    if (cpt) cpt.textContent = els.length ? (DIRECT === 'ret' ? '${T("{0} sur {1} retours")}' : '${T("{0} sur {1} dernières")}').split('{0}').join(vus).split('{1}').join(els.length) : '';
  }
  var _tbRedim = null;
  window.addEventListener('resize', function(){ clearTimeout(_tbRedim); _tbRedim = setTimeout(function(){ graphe(); ajusterFil(); }, 120); });

  /* ══ LES GESTES ══════════════════════════════════════════════════════════ */
  corps.onclick = function(ev){
    var t = ev.target;
    if (!t || !t.closest) return;
    var ev2 = t.closest('#tb-etiq-vu');
    if (ev2) { appeler('tableau:etiquettesVu', [String(ev2.getAttribute('data-ids') || '').split(',').map(Number).filter(Boolean)]).then(function(){ charger(); }); return; }
    // (2026-11-28) le Top 100 dans une vraie fenetre de l application (szBoite) ; sans pont, ici comme avant
    if (t.closest('#tb-top100')) { szBoite('top100', null, top100); return; }
    var dc = t.closest('[data-courbe]');
    if (dc) { COURBE = dc.getAttribute('data-courbe'); try { localStorage.setItem('sz-tb-courbe', COURBE); } catch (e) {} dessiner(); return; }
    var dj = t.closest('[data-direct]');
    if (dj) { DIRECT = dj.getAttribute('data-direct'); try { localStorage.setItem('sz-tb-direct', DIRECT); } catch (e) {} dessiner(); return; }
    var rt = t.closest('[data-retour]');
    if (rt) { appeler('retours:ouvrir', [rt.getAttribute('data-retour')]).then(function(r){ if (!r || !r.ok) dire(expliquer(r), 'err'); else dire(''); }); return; }
    var pe = t.closest('[data-periode]');
    if (pe) { PERIODE = pe.getAttribute('data-periode'); charger(); return; }
    var ap = t.closest('[data-act-per]');
    if (ap) {
      ACT90 = ap.getAttribute('data-act-per') === '90'; PREVB = {}; dessiner();
      if (ACT90 && !D90) appeler('tableau:lire', ['all', '90j', false]).then(function(r){ if (r && r.ok) { D90 = r; if (ACT90) dessiner(); } });
      return;
    }
    if (t.closest('#tb-zeros')) { ZEROS = !ZEROS; dessiner(); return; }
    var ec = t.closest('button[data-prep]');
    if (ec) { if (!ec.disabled) lancerPreparation(ec.getAttribute('data-prep'), ec); return; }
    if (t.closest('#tm-file')) { appeler('commandes:fileSuivante', ['']).then(function(r){ if (r && r.ok && r.vide) dire('${T("Plus rien à préparer — la file est vide.")}', 'bon'); else if (!r || !r.ok) dire(expliquer(r), 'err'); }); return; }
    if (t.closest('.tm-plus')) { ouvrir('orders'); return; }
    var ou = t.closest('[data-ouvre]');
    // La pastille Twilio mène au journal des appels (2026-10-21, sa demande), dans la fenêtre Journaux.
    if (ou && ou.getAttribute('data-ouvre') === 'journaux-appels') { if (P && P.ouvrirJournaux) P.ouvrirJournaux('appels'); return; }
    if (ou) { if (ZEROS) { ZEROS = false; dessiner(); } ouvrir(ou.getAttribute('data-ouvre')); return; }
    var li = t.closest('[data-ligne]');
    if (li && li.getAttribute('data-ligne')) {
      appeler('commandes:ouvrirDetail', [li.getAttribute('data-ligne')]).then(function(r){
        if (!r || !r.ok) dire(expliquer(r), 'err'); else dire('');
      });
    }
  };
  /* ══ LE CLIC DROIT SUR UNE COMMANDE DU FIL (2026-10-13, sa demande : « dans le tableau de bord, par
     exemple supprimer une commande ou encore la traiter ») ══════════════════════════════════════════
     Memes gestes que la fenetre Commandes, memes droits (D.peutPreparer = orders:edit, D.peutSupprimer =
     orders:delete). « Supprimer… » ouvre le DETAIL de la commande avec la suppression lancee : on y voit
     tout ce qui part (articles, paiement, remboursement Square) avant de confirmer — jamais d un clic.
     Un retour du fil : l ouvrir. */
  window.szCtxEntrees = function(ligne){
    var rt = ligne.getAttribute && ligne.getAttribute('data-retour');
    if (rt) return [{ lib: '${T("Ouvrir le retour")}', fn: function(){ ligne.click(); } }];
    var oid = ligne.getAttribute && ligne.classList && ligne.classList.contains('cmd') ? ligne.getAttribute('data-ligne') : '';
    if (!oid) return null;
    if (EN_SUPP[oid]) return null;   // (2026-11-28) en cours de suppression : aucun geste
    var ouvrirAvec = function(suffixe){
      appeler('commandes:ouvrirDetail', [oid + (suffixe || '')]).then(function(r){ if (!r || !r.ok) dire(expliquer(r), 'err'); else dire(''); });
    };
    var l = [{ lib: '${T("Ouvrir la commande")}', fn: function(){ ouvrirAvec(''); } }];
    var ec = ligne.querySelector('button[data-prep]');
    if (ec && !ec.disabled) l.push({ lib: '${T("Traiter — lancer la préparation")}', fn: function(){ lancerPreparation(oid, ec); } });
    l.push({ lib: '${T("Changer le statut…")}', fn: function(){ ouvrirAvec(''); } });
    if (D && D.peutSupprimer) { l.push({ trait: true }); l.push({ lib: '${T("Supprimer la commande…")}', dgr: true, fn: function(){ supprimerCommande(oid); } }); }
    return l;
  };
  var slotMx = document.getElementById('tb-mx-slot');
  if (slotMx) slotMx.onclick = function(ev){
    if (ev.target && ev.target.closest && ev.target.closest('#tb-bilan')) { bilanMontrer(); return; }
    if (ev.target && ev.target.closest && ev.target.closest('#tb-mx'))
      appeler('maintenance:ouvrir', []).then(function(r){ if (!r || !r.ok) dire(expliquer(r), 'err'); });
  };
  /* ══ LE TOP 100 ══════════════════════════════════════════════════════════ */
  var TOP100 = false;
  function top100(){
    var l = (D && D.vivant && D.vivant.top) || [];
    var v = document.createElement('div');
    v.className = 'voile'; v.id = 'tb-voile';
    v.innerHTML = '<div class="boite" role="dialog" aria-modal="true" aria-label="${T("Top 100 des meilleures ventes")}">'
      + '<h3>${T("Top 100 des meilleures ventes")}<span class="aside">${T("ce mois-ci")} · ' + pl(l.length, '${T("produit")}', '${T("produits")}') + '</span></h3>'
      + '<div class="classement" data-pages="tb-top100"><table><thead><tr><th>#</th><th>${T("Produit")}</th><th class="d">${T("Vendus")}</th><th class="d">${T("Ventes")}</th></tr></thead><tbody>'
      + l.map(function(x, i){
          return '<tr class="' + (i < 3 ? 'podium' : '') + '"><td class="rg">' + (i + 1) + '</td>'
            + '<td><div class="prd">' + szVignette(x.image, x.nom, '', x.nom) + '<span>' + esc(x.nom) + '</span></div></td>'
            + '<td class="d"><b>' + x.qte + '</b></td><td class="d">' + fmt(x.ventes || 0) + '</td></tr>';
        }).join('')
      + '</tbody></table></div><div class="pied-boite"><button type="button" class="mini" id="tb-top100-fermer">${T("Fermer")}</button></div></div>';
    document.body.appendChild(v);
    TOP100 = true;
    v.addEventListener('click', function(ev){
      if (ev.target === v || (ev.target.closest && ev.target.closest('#tb-top100-fermer'))) fermerTop100();
    });
  }
  function fermerTop100(){
    var v = document.getElementById('tb-voile'); if (v) v.remove();
    TOP100 = false;
  }
  document.addEventListener('click', function(ev){
    if (ZEROS && ev.target && ev.target.closest && !ev.target.closest('.zeros')) { ZEROS = false; dessiner(); }
  });

  function ouvrir(cible){
    if (!cible) return;
    appeler('tableau:ouvrir', [cible]).then(function(r){
      if (!r || !r.ok) dire(expliquer(r), 'err'); else dire('');
    });
  }

  /* ══ LE CHARGEMENT, ET LE DIRECT ═════════════════════════════════════════
     ⚠ RENVOIE SA PROMESSE : la coquille l attend avant de montrer la vue (dock:ouvrir).
     ⚠ LES COMMANDES NEUVES glissent dans le fil (une fois) — aucune notification ici. */
  var CHARGE_EN_COURS = false;
  /* ⚠ AU DÉMARRAGE, LE SITE N EST PAS ENCORE LÀ (2026-10-17, sa capture : « Tableau de bord
     indisponible — la fenêtre principale n a pas répondu à temps », « ce n est pas normal de voir
     cela après que l écran de chargement a été effectué »). Le tableau de bord demande ses chiffres
     pendant que la fenêtre principale finit de charger l administration : la première réponse
     arrive en retard, et il restait sur l échec — sa relecture de 12 s ne part qu après un succès.
     ➡ Une panne PASSAGÈRE (délai, administration pas encore chargée, pont muet) garde le squelette
     de chargement et RÉESSAIE seule ; l échec ne se dit qu après ~1 minute d essais. */
  var ESSAIS = 0, PASSAGERES = { delai: 1, indisponible: 1, pont_indisponible: 1 };
  /* sonde (lot VOLUME, 2026-10-19) : la relecture des 12 s prend le calcul GARDE par le pont tant que les donnees
     du poste n ont pas change ; tout autre appel (clic, szActualiser, periode, retour) le refait. */
  /* ⚠ UN GESTE PENDANT UNE LECTURE N EST PLUS AVALE (2026-10-25, audit) : un clic sur « Aujourd hui / 7 jours /
     Ce mois » pendant la relecture de 12 s etait ignore, et l ancienne periode restait affichee jusqu a la
     suivante. Il est retenu (RELANCE) et rejoue au retour, dont la reponse — l ancienne periode — est jetee.
     Meme patron que Commandes. La relecture automatique, elle, ne se met pas en file. */
  var RELANCE = false;
  function charger(sonde){
    if (CHARGE_EN_COURS) { if (sonde !== true) RELANCE = true; return Promise.resolve(); }
    CHARGE_EN_COURS = true;
    return appeler('tableau:lire', ['all', PERIODE, sonde !== true]).then(function(r){
      CHARGE_EN_COURS = false;
      if (RELANCE) { RELANCE = false; return charger(); }
      if (!r || !r.ok) {
        /* (2026-11-29, sa remarque : 5 a 8 s apres l ecran de chargement) TANT QUE L ADMINISTRATION SE CHARGE
           (« indisponible », « pont_indisponible »), on reessaie toutes les 0,4 s pendant 30 s : l attente croissante
           (1,5 s, 3 s, 4,5 s…) laissait passer le moment ou le site devenait pret, et le tableau attendait l essai
           suivant. Un « delai » (le site a mis 12 s a repondre) garde l attente croissante : il est occupe. */
        if (!D && r && PASSAGERES[r.motif] && ESSAIS < 85) {
          ESSAIS++;
          var vite = r.motif !== 'delai' && ESSAIS <= 75;
          setTimeout(charger, vite ? 400 : Math.min(8000, 1500 * Math.max(1, ESSAIS - 75)));
          return;
        }
        if (!D) vide('${T("Tableau de bord indisponible")}', expliquer(r));
        return;
      }
      ESSAIS = 0;
      LU = Date.now();
      var fil = (r.vivant && r.vivant.fil) || [];
      NEUVES = {};
      if (VUS) fil.forEach(function(c){ if (c.oid && !VUS[c.oid]) NEUVES[c.oid] = true; });
      VUS = {}; fil.forEach(function(c){ if (c.oid) VUS[c.oid] = true; });
      D = r;
      garderTableau(r);
      dessiner();
      szBoiteSiDemandee({ top100: top100 });
      bilanDuSoir();
      chargerSauvegarde();
      chargerSemaine();
      chargerObjectif();
      // « À faire aujourd'hui » : pas à chaque relecture de 12 s (il lit la santé des données et la messagerie vocale au
      // serveur) — toutes les 2 minutes, ou tout de suite après un retour dans la fenêtre (ATT_T remis à 0).
      if (Date.now() - ATT_T > 120000) { ATT_T = Date.now(); chargerAttention(); }
    });
  }
  /* Il se relit seul toutes les 12 s, meme derriere un autre module (sa demande) — sauf pendant que
     la pastille des zeros est ouverte (on ne redessine pas sous les doigts).
     (lot VOLUME, 2026-10-19) FENETRE CACHEE (reduite, onglet masque) : la relecture se SUSPEND — personne ne
     la regarde — et repart d un coup au retour (visibilitychange), pour qu elle soit fraiche quand on la voit.
     Le calcul lui-meme est garde par le pont tant que les donnees ne changent pas. */
  function demarrerDirect(){
    if (VIF_TIMER) return;
    VIF_TIMER = setInterval(function(){ if (!document.hidden && !ZEROS && !TOP100) charger(true); }, 12000);
  }
  document.addEventListener('visibilitychange', function(){
    if (document.hidden) return;
    if (VIF_TIMER && !ZEROS && !TOP100) charger(true);
    if (VERROU_TIMER) chargerVerrous();
  });

  function chargerSauvegarde(forcer){
    if (SAUV_EN_COURS) return;
    if (!forcer && SAUV !== null && (Date.now() - SAUV_QUAND) < 15000) return;
    SAUV_EN_COURS = true;
    appeler('tableau:sauvegarde', []).then(function(r){
      SAUV_EN_COURS = false; SAUV_QUAND = Date.now();
      if (r && r.ok) SAUV = r;
      else if (r && r.motif === 'droit') SAUV = { interdite: true };
      else SAUV = { erreur: expliquer(r) };
      if (D) dessiner();
    });
  }

  function mxLire(){
    appeler('maintenance:etat', []).then(function(r){
      var avant = MX && MX.ok ? (MX.actif ? 2 : 1) : 0;
      MX = r || { ok: false };
      var apres = MX && MX.ok ? (MX.actif ? 2 : 1) : 0;
      if (avant !== apres) dessiner();
    });
  }
  window.szMaintenanceChangee = function(){ mxLire(); };

  /* ══ CADENAS ET ECLAIR EN DIRECT (#38) ════════════════════════════════════
     Sondage leger des verrous toutes les ~3 s : on pose/retire les cadenas et on eteint l eclair
     d une commande qu un COLLEGUE tient, SANS redessiner. */
  function cadInner(oid){
    if (!oid || !VERROUS[oid]) return '';
    var v = VERROUS[oid];
    var t = v.mine ? '${T("Vous tenez cette fiche en modification")}' : ('${T("En traitement par")} ' + (v.par || '${T("un collègue")}'));
    return '<span class="cad' + (v.mine ? ' mine' : '') + '" title="' + esc(t) + '"><span class="ic">🔒</span></span>';
  }
  function appliquerVerrous(){
    var slots = document.querySelectorAll('.cadslot');
    for (var i = 0; i < slots.length; i++) slots[i].innerHTML = cadInner(slots[i].getAttribute('data-cad'));
    var ecs = document.querySelectorAll('button[data-eclair]');
    for (var j = 0; j < ecs.length; j++){
      var v = VERROUS[ecs[j].getAttribute('data-eclair')];
      var pris = !!(v && !v.mine);
      /* ⚠ LA MÊME GARDE QUE LA FENÊTRE COMMANDES (2026-10-19, sa demande : « on peut relancer le module
         en boucle »). Ce sondage de 3 s RÉARMAIT l'éclair pendant l'ouverture, et notre PROPRE verrou
         (la préparation déjà ouverte) le laissait actif. Désormais : désarmé pendant une ouverture, et
         tant que la préparation est ouverte chez nous — comme « En traitement » dans Commandes. */
      var mien = !!(v && v.mine);
      ecs[j].disabled = pris || mien || PREP_OUVERTURE;
      ecs[j].title = pris ? ('${T("En traitement par")} ' + (v.par || '${T("un collègue")}'))
        : mien ? '${T("Préparation déjà ouverte")}'
        : PREP_OUVERTURE ? '${T("Ouverture en cours…")}' : '${T("Lancer la préparation")}';
    }
  }
  /* ⚠ LE VERROU EST RELU AU CLIC : le sondage a jusqu a trois secondes de retard. */
  /* UNE SEULE OUVERTURE À LA FOIS : tous les éclairs restent désarmés de la demande jusqu'à
     l'ouverture (ou l'échec) — puis le verrou relu dit lequel reste éteint. */
  var PREP_OUVERTURE = false;
  function finOuverture(){
    PREP_OUVERTURE = false;
    appliquerVerrous();
    // La fenêtre prend son verrou à l'ouverture : on le relit pour éteindre SON éclair.
    setTimeout(chargerVerrous, 1200);
  }
  function lancerPreparation(oid, bouton){
    if (PREP_OUVERTURE) { dire('${T("Une préparation est déjà en cours d’ouverture…")}', 'att'); return; }
    PREP_OUVERTURE = true;
    if (bouton) bouton.disabled = true;
    appliquerVerrous();
    appeler('tableau:verrous', []).then(function(r){
      if (r && r.ok && r.orders) { VERROUS = r.orders; }
      var v = VERROUS[oid];
      if (v && !v.mine) {
        finOuverture();
        dire('${T("En traitement par")} ' + (v.par || '${T("un collègue")}') + '${T(" — la préparation reste fermée tant qu’elle n’est pas libérée.")}', 'att');
        return;
      }
      dire('${T("Ouverture…")}');
      return appeler('commandes:preparer', [oid]).then(function(x){
        finOuverture();
        dire(x && x.ok ? '${T("Préparation ouverte dans sa fenêtre.")}' : expliquer(x), x && x.ok ? 'bon' : 'err');
      });
    }).catch(function(){ finOuverture(); dire('${T("L’ouverture a échoué.")}', 'err'); });
  }
  function chargerVerrous(){
    appeler('tableau:verrous', []).then(function(r){
      if (!r || !r.ok || !r.orders) return;
      VERROUS = r.orders;
      appliquerVerrous();
    });
  }
  /* (lot VOLUME) Les verrous : 3 s quand la fenetre a le focus, 12 s sans le focus, RIEN quand elle est cachee. */
  var VERROU_TIC = 0;
  function demarrerVerrous(){
    if (VERROU_TIMER) return;
    chargerVerrous();
    VERROU_TIMER = setInterval(function(){
      if (document.hidden) return;
      VERROU_TIC++;
      if (document.hasFocus && !document.hasFocus() && (VERROU_TIC % 4)) return;
      chargerVerrous();
    }, 3000);
  }
  window.addEventListener('pagehide', function(){
    if (VERROU_TIMER) { clearInterval(VERROU_TIMER); VERROU_TIMER = null; }
    if (VIF_TIMER) { clearInterval(VIF_TIMER); VIF_TIMER = null; }
  });

  /* ⚠ ACTUALISATION POUSSEE PAR LA COQUILLE : une vente, un produit modifie ou un remboursement fait
     relire les chiffres sans attendre le prochain battement. */
  window.szActualiser = function(){ if (!ZEROS) charger(); };
  window.szRevenir = function(){
    SAUV_QUAND = 0; ATT_T = 0;   // au retour, « À faire aujourd'hui » se relit tout de suite
    var p = charger();
    mxLire();
    return p;
  };
  /* ⚠ LE TABLEAU DE BORD NE SE DETACHE PAS (demande du 2026-08-09) : c est l ecran d ouverture de
     session. Pas de bouton ; la coquille refuse aussi (dock:detacher, NON_DETACHABLES). */
  window.szModeAncre = function(){
    var b = document.getElementById('sz-detacher');
    if (b) b.remove();
  };
  document.addEventListener('keydown', function(ev){
    if (ev.key !== 'Escape') return;
    if (TOP100) { fermerTop100(); return; }
    if (ZEROS) { ZEROS = false; dessiner(); return; }
    ev.preventDefault();
    P.fermer();
  });

  // La date vit dans l en-tete : la barre garde sa ligne pour les puces.
  var sous = document.getElementById('sous');
  if (sous) sous.textContent = new Date().toLocaleDateString('${LIEU()}', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  /* (2026-11-25, sa capture : « quand le chargement de démarrage se termine, je n'ai pas ce genre de loading encore… ce n'est
     pas professionnel ») LE TABLEAU S'OUVRE SUR SES DERNIERS CHIFFRES : la dernière lecture réussie est gardée sur le poste
     (comme les soldes) et dessinée AUSSITÔT ; la lecture du serveur la remplace dès qu'elle arrive (12 s plus tard au
     plus, d'ordinaire moins d'une). Le squelette ne paraît plus qu'au tout premier démarrage d'un poste. Rien de vieux de
     plus de 7 jours n'est montré ; la période doit être la même. */
  /* (2026-11-29) la derniere image vient de la coquille (tableau:cache) : localStorage n existe pas ici (data:). */
  try {
    if (P && P.tableauCacheLire) P.tableauCacheLire().then(function(_dern){
      if (!_dern) return;
      if (!SOLDES && _dern.soldes && _dern.soldes.ok) { SOLDES = _dern.soldes; var b = document.getElementById('tb-soldes'); if (b) b.outerHTML = soldesHtml(); }
      if (D) return;   // la vraie lecture est deja arrivee : elle gagne
      if (_dern.r && _dern.r.ok && _dern.periode === PERIODE && Date.now() - (_dern.le || 0) < 7 * 86400000) { D = _dern.r; dessiner(); }
    }).catch(function(){});
  } catch (e) {}
  window.szPret = charger();
  demarrerVerrous();
  demarrerDirect();
  chargerSoldes(); SOLDES_TIMER = setInterval(chargerSoldes, 5 * 60 * 1000);
  setTimeout(logoDOffice, 3000);
  mxLire();
})();
</script>
</body></html>`;
}

module.exports = { pageTableau };
