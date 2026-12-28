'use strict';

/*
 * FENÊTRE « ACCÈS UTILISATEURS » — NATIVE
 * =============================================================================
 * LA GESTION DES COMPTES DU PERSONNEL, ET RIEN D'AUTRE : liste, création,
 * modification, permissions, questions de sécurité, MFA, invitation, suppression.
 *
 * ══ REFONTE DU 2026-09-13 (sa demande #103) ════════════════════════════════
 * Ses mots : « refait l'interface de cela […] une belle liste d'usager avec des
 * filtres […] pour la création des comptes un bel assistant étape par étape et
 * avec infobulle pour la description des différentes sécurités […] le plus
 * granulaire possible […] avec à la limite un mode simple et avancé ».
 *
 * ⚠⚠⚠ CE QUI A CHANGÉ DANS LE MODÈLE, ET POURQUOI L'ÉCRAN EN DÉPEND. Le même
 * jour, `config` a été découpé en cinq droits (clés de paiement et base de
 * données passent à l’administrateur général) et les modules portent désormais une
 * DESCRIPTION et un drapeau SENSIBLE. Sans eux, cet écran ne pourrait afficher
 * qu'un nom de module et une rangée de cases — et une case qu'on coche sans
 * savoir ce qu'elle ouvre est la façon la plus ordinaire d'accorder trop.
 *
 * ⚠⚠ LE MODE SIMPLE N'EST PAS UNE VERSION AMOINDRIE. Il pose la seule question
 * qui compte neuf fois sur dix — « quel métier fait cette personne ? » — et
 * laisse le rôle répondre pour les cent quarante-trois droits. Le mode avancé
 * ajoute la matrice, pour le dixième cas. Mettre la matrice devant tout le monde
 * ne rend personne plus prudent : ça fait cliquer « Administrateur » pour en
 * finir, ce qui est exactement la faute qu'on essaie d'éviter.
 *
 * ⚠⚠ L'ASSISTANT NE SERT QU'À LA CRÉATION. Modifier, c'est revenir sur UN point
 * précis ; imposer cinq étapes pour changer une case serait une punition. La
 * modification garde donc ses onglets, enrichis des mêmes descriptions.
 *
 * ⚠ LES RÉGLAGES DE SÉCURITÉ SONT PARTIS (2026-08-14, à sa demande) dans leur
 * propre fenêtre — `reglages-securite.js`, entrée de menu séparée. Ils vivaient
 * ici en onglet : d'un côté la GESTION (un geste quotidien, sur une personne
 * précise), de l'autre des RÉGLAGES qui valent pour toute l'entreprise et qu'on
 * touche deux fois par an.
 *
 * ⚠ AUCUN CŒUR N'A BOUGÉ : mêmes opérations `securite:*`. Ce qui protège est
 * DERRIÈRE (voir #79 — le rôle se relit dans `staff_users`) ; cet écran ne fait
 * que rendre lisible ce qu'on accorde.
 *
 * ⚠ LE RÔLE N'EST PAS COLORÉ EN LISTE (sa demande) : une couleur y faisait
 * croire à une alerte alors qu'un rôle est un simple fait. Seuls l'état du
 * compte et le MFA gardent une couleur — eux appellent une décision. Dans
 * l'ASSISTANT, en revanche, la pastille du rôle est colorée : on y CHOISIT, et
 * la couleur aide à distinguer neuf cartes d'un coup d'oeil.
 *
 * ⚠ ANCRÉE = PLEINE PAGE. ⚠ Aucun accent grave dans la portion de script.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('securite');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;padding:.55rem 1.1rem;
  border-bottom:1px solid var(--v08);background:linear-gradient(180deg,#131c2b,#0e1522)}
.ro{flex:0 0 auto;margin:.55rem 1.05rem 0;border:1px solid rgba(240,180,80,.35);
  background:rgba(200,140,40,.1);color:var(--tx-or2);border-radius:9px;padding:.45rem .7rem;font-size:.78rem}
/* Aucune glissiere (2026-10-12) : le corps est une colonne bornee ; les comptes
   (liste OU fiches) se paginent dans la hauteur qui reste (data-pages, JS_PAGES
   du socle). Les fiches se paginent par RANGEES de la grille. */
.corps{flex:1 1 auto;min-height:0;padding:1rem 1.1rem;overflow:hidden;
  display:flex;flex-direction:column}
.corps>*{flex:0 0 auto}
.corps>[data-pages]{flex:1 1 0;min-height:7rem}
.corps>.fiches[data-pages]{align-content:start}
.prim{font:inherit;font-size:.84rem;font-weight:700;border:0;border-radius:8px;padding:.5rem 1rem;background:var(--or);color:#1a1408;cursor:pointer}
.prim:disabled{opacity:.5;cursor:default}
.b{font:inherit;font-size:.8rem;border:1px solid var(--v16);border-radius:8px;padding:.42rem .8rem;background:var(--v05);color:var(--tx);cursor:pointer}
.b:hover:not(:disabled){background:var(--v09)}
.b:disabled{opacity:.45;cursor:default}
.b.dgr{color:var(--tx-f6a6a6);border-color:rgba(248,113,113,.35)}
.b.dgr:hover:not(:disabled){background:rgba(248,113,113,.16)}
.mini{font:inherit;font-size:.74rem;padding:.14rem .5rem;border:1px solid var(--v16);border-radius:7px;background:var(--v05);color:var(--tx);cursor:pointer;-webkit-user-select:none;user-select:none}

/* ══ LA BARRE DE FILTRES ════════════════════════════════════════════════════
   ⚠ ELLE EST AU-DESSUS DES COMPTEURS, ET C'EST VOULU : les compteurs suivent le
   filtre. Les mettre avant laisserait croire qu'ils comptent tout le parc alors
   qu'ils comptent ce qui est montré — un chiffre qui ment par sa place. */
.entete{display:flex;justify-content:space-between;align-items:center;gap:.8rem;margin-bottom:.7rem;flex-wrap:wrap}
.entete h2{margin:0;font:700 1.02rem/1.2 Georgia,serif}
.outils{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap}
.filtres{display:flex;gap:.5rem;align-items:center;flex-wrap:wrap;margin:0 0 .9rem;
  background:var(--v03);border:1px solid var(--v08);border-radius:11px;padding:.6rem .7rem}
.recherche{flex:1 1 15rem;min-width:11rem;max-width:26rem;background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;
  color:var(--tx);font:inherit;font-size:.84rem;padding:.45rem .7rem}
.recherche:focus{outline:none;border-color:var(--or)}
.filtres select{font:inherit;font-size:.79rem;background:var(--f-champ);border:1px solid var(--v12);
  border-radius:8px;color:var(--tx);padding:.4rem .55rem;max-width:14rem}
/* Une seule hauteur pour la rangee des filtres (2026-10-16, banc-champs : 37 px a cote de 34). */
.filtres .recherche,.filtres select{height:2.15rem;box-sizing:border-box}
.filtres select:focus{outline:none;border-color:var(--or)}
.fgr{display:flex;gap:.25rem;align-items:center}
.fgr .lbl{font-size:.72rem;color:var(--tx2);text-transform:uppercase;letter-spacing:.05em;margin-right:.15rem}
.jeton{font:inherit;font-size:.75rem;border:1px solid var(--v14);border-radius:99px;padding:.25rem .65rem;
  background:var(--v04);color:var(--tx2);cursor:pointer;white-space:nowrap}
.jeton:hover{background:var(--v08);color:var(--tx)}
.jeton.on{background:rgba(var(--or-rgb),.18);border-color:rgba(var(--or-rgb),.55);color:var(--tx-or);font-weight:700}
.vues{display:flex;gap:.2rem;border:1px solid var(--v14);border-radius:8px;padding:2px;background:var(--v04)}
.vues button{font:inherit;font-size:.75rem;border:0;border-radius:6px;padding:.26rem .6rem;background:none;color:var(--tx2);cursor:pointer}
.vues button.on{background:var(--v12);color:var(--tx);font-weight:700}

/* ⚠ Les regles de la bande de compteurs (stat-grid, stat) sont parties avec elle
   le 2026-09-14, a sa demande. Une feuille qui garde le dessin d un bloc retire
   fait croire, a la relecture, que le bloc existe encore quelque part. */

/* La pastille a point de la refonte (2026-09-25) : meme forme que rf-pill.
   Un compte DESACTIVE est gris, plus rouge : ce n est pas une erreur, c est
   un etat voulu. Une couleur = un sens. */
.pill{display:inline-flex;align-items:center;gap:.4rem;font-size:.72rem;font-weight:600;padding:.22rem .65rem;
  border-radius:99px;white-space:nowrap}
.pill::before{content:"";width:6px;height:6px;border-radius:99px;background:currentColor;flex:0 0 auto}
.pill.on{background:rgba(22,163,74,.2);color:var(--tx-ok2)}
.pill.off{background:rgba(148,163,184,.16);color:var(--tx-gris2)}
.pill.mfa{background:rgba(99,102,241,.18);color:var(--tx-bleu)}
.pill.warn{background:rgba(234,179,8,.18);color:var(--tx-att)}
.pill.moi{background:rgba(59,130,246,.18);color:var(--tx-bleu)}
/* ⚠ LE RÔLE EN PASTILLE NEUTRE DANS LA LISTE — jamais coloré. */
.pill.role{background:rgba(148,163,184,.16);color:var(--tx-c3cfdd);font-weight:600}
/* « Épuré » (phase 5) : trois tons — actif, MFA, « vous », rôle et désactivé en neutre ; « à surveiller » en ambre ; fiches blanches. */
html[data-sz-theme="epure"] .pill.on,html[data-sz-theme="epure"] .pill.off,html[data-sz-theme="epure"] .pill.mfa,html[data-sz-theme="epure"] .pill.moi,html[data-sz-theme="epure"] .pill.role{background:var(--ep-neutre-f);color:var(--ep-neutre-t)}
html[data-sz-theme="epure"] .pill.warn{background:var(--ep-ambre-f);color:var(--ep-ambre-t)}
html[data-sz-theme="epure"] .fiche{background:var(--f-carte);border-color:var(--v08);border-radius:16px}
/* (2026-11-26) Les boutons des fiches et le titre des boîtes MFA : le mot suffit. */
html[data-sz-theme="epure"] :is(button.b,.boite .tt h3) > .ic{display:none}

/* ── LES COMPTES EN FICHES ────────────────────────────────────────────────
   Le tableau dense convenait à des transactions ; ici chaque ligne est une
   PERSONNE — un nom, un rôle, un état, des choses qu'on lit, pas qu'on compare
   colonne par colonne. La fiche laisse respirer l'essentiel et met les actions
   à portée sans les entasser au bout d'une rangée.
   ⚠ LA VUE COMPACTE EXISTE QUAND MÊME (2026-09-13) : à vingt comptes, la fiche
   devient un mur et l'on cherche un nom. Les deux vues lisent les MÊMES données
   filtrées — c'est la présentation qui change, jamais le contenu. */
.fiches{display:grid;grid-template-columns:repeat(auto-fill,minmax(24rem,1fr));gap:.8rem}
.fiche{background:var(--v03);border:1px solid var(--v09);border-radius:13px;
  padding:.9rem 1rem;display:flex;flex-direction:column;gap:.65rem;transition:border-color .13s}
.fiche:hover{border-color:rgba(var(--or-rgb),.45)}
.fiche.inactif{opacity:.72}
.fiche .haut{display:flex;align-items:center;gap:.75rem;min-width:0}
.init{flex:0 0 auto;width:40px;height:40px;border-radius:50%;display:flex;align-items:center;
  justify-content:center;font-weight:800;font-size:.9rem;line-height:1;background:rgba(var(--or-rgb),.16);
  color:#e2c79b;border:1px solid rgba(var(--or-rgb),.3);text-transform:uppercase}
.fiche .qui{min-width:0;flex:1 1 auto}
.fiche .nom{font-weight:700;font-size:.95rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fiche .coord{font-size:.75rem;color:var(--tx2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fiche .etats{display:flex;gap:.32rem;flex-wrap:wrap;align-items:center}
.fiche .quand{font-size:.74rem;color:var(--tx-gris)}
/* ⚠ Meme geste dans la vue en fiches : .35rem serrait trop, et c est la meme
   barre d actions avec le meme bouton rouge au bout. */
.fiche .barre{display:flex;gap:.5rem;flex-wrap:wrap;border-top:1px solid var(--v07);padding-top:.65rem;margin-top:auto}
.fiche .barre .b{font-size:.76rem;padding:.3rem .62rem}

/* La liste en CARTES du socle (refonte du 2026-09-25) : plus de collapse ni
   de trait sous chaque cellule. ⚠ Plus d opacite sur un compte desactive :
   elle rendait ses pastilles illisibles (vu a Remboursements) — la pastille
   grise << Desactive >> le dit. */
.tbl{width:100%;font-size:.84rem}
.tbl th{font-weight:700;text-transform:uppercase;text-align:left;white-space:nowrap}
.tbl td{vertical-align:middle}
.tbl tr.inactif .nm b{color:var(--tx2)}
.tbl .init{width:28px;height:28px;font-size:.74rem}
.tbl .nm{display:flex;align-items:center;gap:.55rem;min-width:0}
.tbl .nm b{font-weight:700}
.tbl .dt{color:var(--tx2);font-size:.78rem;white-space:nowrap}
/* ══ RELOOKING DU 2026-12-03 ══ en-tete avec sa phrase, filtres sans cadre, fiche a avatar d etat. */
.au-titre{display:flex;flex-direction:column;gap:.15rem;min-width:0}
.entete .au-titre h2{font:750 1.3rem/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:-.01em}
.au-titre p{margin:0;font-size:.8rem;color:var(--tx2)}
.filtres{background:transparent;border:0;padding:0;gap:.6rem}
.au-rch{flex:1 1 16rem;max-width:24rem;min-width:11rem;position:relative;display:flex;align-items:center}
.au-rch svg{position:absolute;left:.65rem;width:15px;height:15px;color:var(--tx3);pointer-events:none}
.au-rch .recherche{flex:1 1 auto;max-width:none;padding-left:2rem}
.fgr{gap:2px;padding:2px;border:1px solid var(--v12);border-radius:10px;background:var(--v03)}
.fgr .lbl{padding:0 .4rem 0 .45rem;margin:0;font-size:.68rem}
.fgr .jeton{border:0;border-radius:8px;background:transparent;padding:.28rem .65rem}
.fgr .jeton.on{background:var(--f-carte);color:var(--tx);box-shadow:0 1px 2px rgba(0,0,0,.25)}
.fiches{grid-template-columns:repeat(auto-fill,minmax(21rem,1fr));gap:.9rem}
.fiche{background:var(--f-carte);border:1px solid var(--v08);border-radius:16px;padding:1rem 1.05rem .85rem;gap:.8rem}
.fiche .haut{gap:.8rem}
.fiche .init{position:relative;width:46px;height:46px;font-size:.95rem;background:var(--v08);color:var(--tx);border:0}
.fiche .init i{position:absolute;right:0;bottom:0;width:12px;height:12px;border-radius:50%;background:var(--tx3);border:2px solid var(--f-carte)}
.fiche .init.on i{background:#22c55e}
.fiche .nom{font-size:1rem;display:flex;align-items:center;gap:.45rem}
.fiche .nom .pill{font-size:.66rem;padding:.12rem .5rem}
.fiche .coord{font-size:.78rem;margin-top:.1rem}
.fiche .faits{margin:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.6rem;padding:.65rem .75rem;border-radius:11px;background:var(--v03)}
.fiche .faits dt{font-size:.68rem;color:var(--tx3);margin:0 0 .1rem}
.fiche .faits dd{margin:0;font-size:.8rem;color:var(--tx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fiche .faits dd small{display:block;font-size:.72rem;color:var(--tx2);margin-top:.05rem}
/* Les titres des boites (assistant, editeur, MFA) : la meme police que le reste, plus de Georgia. */
.sur .tt h3{font:700 1.05rem/1.25 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:-.01em}
.fiche .barre{border-top:0;padding-top:0;gap:.4rem;align-items:center}
.fiche .barre .b{border-radius:9px}
html.jour .fiche .init{background:var(--v10)}
/* ══ LA FICHE DE CREATION D UNE SEULE PAGE (2026-12-03, sa demande) ══ */
.sur .boite.fa{max-width:1180px;height:min(92vh,880px);overflow:hidden}
html.sz-boite-seule .sur .boite.fa{height:100vh}
.fa-tete{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:1rem 1.3rem .9rem;border-bottom:1px solid var(--v08)}
.fa-t h3{margin:0;font:750 1.25rem/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:-.01em}
.fa-t p{margin:.2rem 0 0;font-size:.8rem;color:var(--tx2)}
.fa-outils{display:flex;gap:.5rem;align-items:center}
html.sz-boite-seule .fa-x{display:none}
.fa-corps{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 20rem}
@media(max-width:900px){.fa-corps{grid-template-columns:minmax(0,1fr)}.fa-cote{display:none}}
.fa-form{min-height:0;overflow-y:auto;padding:1.1rem 1.3rem 1.4rem;display:flex;flex-direction:column;gap:1rem}
/* (2026-12-03, sa demande : « ya un scroll bar je n en veux pas ») AUCUNE BARRE DE DEFILEMENT visible, ni dans la
   fiche ni dans le recapitulatif : la molette et le clavier font toujours defiler. */
.fa-form,.fa-cote,#sur-a .boite.fa{scrollbar-width:none}
.fa-form::-webkit-scrollbar,.fa-cote::-webkit-scrollbar,#sur-a .boite.fa::-webkit-scrollbar{display:none;width:0;height:0}
.fa-sec{background:var(--f-carte);border:1px solid var(--v08);border-radius:14px;padding:1rem 1.1rem 1.1rem;transition:border-color .2s}
.fa-sec.fa-faute{border-color:var(--tx-err)}
.fa-sh{display:flex;gap:.75rem;align-items:flex-start;margin-bottom:.9rem}
.fa-n{flex:0 0 auto;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font-size:.8rem;font-weight:700;background:rgba(var(--or-rgb),.14);color:var(--tx-or)}
.fa-sh h4{margin:0;font:700 .98rem/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.fa-sh p{margin:.15rem 0 0;font-size:.77rem;color:var(--tx2);line-height:1.5}
.fa-sb .note:first-child{margin-top:0}
.fa-cote{min-height:0;overflow-y:auto;border-left:1px solid var(--v08);padding:1.1rem 1.1rem 1.2rem;background:var(--v02)}
.fa-rt{font-size:.68rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--tx2);margin-bottom:.7rem}
/* (2026-12-03, 2e reprise de la hauteur) libelle a gauche, valeur a droite : moitie moins haut */
#fa-recap .recap{grid-template-columns:5.2rem minmax(0,1fr);gap:.45rem .7rem;align-items:baseline}
#fa-recap .recap dt{font-size:.72rem;color:var(--tx3);margin:0}
#fa-recap .recap dd{margin:0;font-size:.82rem;line-height:1.35}
/* (2026-12-03, sa demande : « ajuste la hauteur ici ») LES DROITS SENSIBLES EN PASTILLES qui se suivent sur la
   ligne, au lieu d une liste d une ligne chacun : le cadre tient dans le recapitulatif sans etre coupe. */
#fa-recap .sens{margin-top:.75rem;padding:.6rem .7rem;line-height:1.4}
#fa-recap .sens ul{list-style:none;margin:.45rem 0 0;padding:0;display:flex;flex-wrap:wrap;gap:.3rem}
#fa-recap .sens li{margin:0;padding:.1rem .5rem;border-radius:99px;font-size:.72rem;
  border:1px solid color-mix(in srgb,currentColor 35%,transparent);background:color-mix(in srgb,currentColor 8%,transparent)}
#fa-recap .sens:not(.tout) li.sup{display:none}
#fa-recap .sens li.sens-plus{border:0;background:none;padding:0}
#fa-recap .sens-plus button{font:inherit;font-size:.72rem;font-weight:700;color:inherit;background:none;border:0;
  padding:.1rem .3rem;cursor:pointer;text-decoration:underline;text-underline-offset:2px}
.fa-pied{display:flex;align-items:center;gap:.6rem;padding:.8rem 1.3rem;border-top:1px solid var(--v08)}
.fa-note{margin-right:auto;font-size:.75rem;color:var(--tx3)}
/* ══ LE MENU DU CLIC DROIT (#110, 2026-09-14) ══════════════════════════════
   Sa demande : agir sur un compte sans traverser la ligne jusqu au bout. Il est
   POSE EN ABSOLU dans la page — pas dans la ligne — pour ne pas etre rogne par
   le debordement du tableau, qui est la faute classique de ce genre de menu.
   ⚠ Il se ferme au clic ailleurs, a la molette et a Echap : un menu qui reste
   ouvert pendant qu on fait autre chose finit par recevoir un clic qu on ne lui
   destinait pas — et une de ses entrees SUPPRIME. */
.ctx{position:fixed;z-index:60;min-width:13rem;background:var(--f-carte);
  border:1px solid var(--v16);border-radius:10px;padding:.3rem;
  box-shadow:0 10px 28px rgba(0,0,0,.45)}
.ctx .tt{font-size:.7rem;color:var(--tx2);padding:.3rem .55rem .35rem;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ctx button{display:block;width:100%;text-align:left;font:inherit;font-size:.82rem;
  border:0;border-radius:7px;padding:.4rem .55rem;background:none;color:var(--tx);cursor:pointer}
.ctx button:hover{background:var(--v09)}
.ctx button.dgr{color:var(--tx-f6a6a6)}
.ctx button.dgr:hover{background:rgba(248,113,113,.16)}
html.jour .ctx button.dgr{color:#b91c1c}
.ctx .trait{height:1px;background:var(--v08);margin:.25rem .3rem}
.tbl .act{text-align:right;white-space:nowrap}
.tbl td.act{width:1%;padding-left:.2rem;padding-right:.2rem;text-align:left}
.tbl td.act.a1{padding-left:.6rem}
.tbl td.act.a4{padding-right:.8rem;min-width:2.4rem}
.tbl .act .mini{margin-left:.2rem}
/* ⚠ LES BOUTONS DE LA LIGNE SE TOUCHAIENT — sa demande du 2026-09-14. Seul
   la classe mini portait un ecart ; les boutons d action sont des b, donc ils
   n en avaient AUCUN et se collaient les uns aux autres. Trois cibles
   cliquables sans separation, dont une qui SUPPRIME, c est une erreur de clic
   qui attend. L ecart se pose ENTRE eux (selecteur de fratrie) et non sur
   chacun, pour ne pas decaler la colonne vers la gauche. */
.tbl .act .b + .b{margin-left:.45rem}

.vide{padding:2.2rem 1rem;text-align:center;color:var(--tx2);font-size:.84rem;line-height:1.7}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}

/* ── Surcouche (assistant et éditeur) ─────────────────────────────── */
.sur{position:fixed;inset:0;background:rgba(4,8,15,.72);display:flex;align-items:center;justify-content:center;z-index:60;padding:1.4rem}
.sur .boite{background:var(--f-131c2b);border:1px solid var(--v12);border-radius:14px;max-width:900px;width:100%;max-height:92vh;display:flex;flex-direction:column}
.sur .boite.large{max-width:1060px}
.sur .tt{display:flex;justify-content:space-between;align-items:center;padding:.85rem 1.1rem;border-bottom:1px solid var(--v08)}
.sur .tt h3{margin:0;font:700 1rem/1.2 Georgia,serif}
.sur .liste{padding:1rem 1.1rem;overflow-y:auto}
.sur .liste::-webkit-scrollbar{width:8px}
.sur .liste::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}

/* ══ LE CHEMIN DE L'ASSISTANT ═══════════════════════════════════════════════
   ⚠ IL MONTRE OÙ L'ON EN EST *ET* CE QUI RESTE. Un assistant qui n'annonce pas
   sa longueur fait abandonner à la deuxième étape : on ne sait pas si l'on
   signe pour deux minutes ou pour vingt. */
.chemin{display:flex;align-items:center;gap:.1rem;padding:.7rem 1.1rem;border-bottom:1px solid var(--v08);
  flex-wrap:wrap;background:var(--v02)}
.chemin .pas{display:flex;align-items:center;gap:.4rem;padding:.2rem .5rem;border-radius:8px}
.chemin .pas .n{width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;
  font:700 .72rem/1 system-ui;background:var(--v10);color:var(--tx2);flex:0 0 auto}
.chemin .pas .t{font-size:.78rem;color:var(--tx2);white-space:nowrap}
.chemin .pas.on .n{background:var(--or);color:#1a1408}
.chemin .pas.on .t{color:var(--tx);font-weight:700}
.chemin .pas.faite .n{background:rgba(22,163,74,.25);color:var(--tx-ok2)}
.chemin .fleche{color:var(--tx3);font-size:.8rem;margin:0 .1rem}

/* ══ LE SÉLECTEUR SIMPLE / AVANCÉ ═══════════════════════════════════════════
   ⚠ IL EST DANS L'EN-TÊTE, PAS DANS UNE ÉTAPE : changer de mode change le
   NOMBRE d'étapes. Le poser au milieu du chemin ferait bouger le chemin sous
   les pieds de celui qui le parcourt. */
/* ── LES ONGLETS DE L'ÉDITEUR (sa demande, 2026-08-14) ────────────────────
   Modifier un accès, ce sont QUATRE questions distinctes — qui est cette
   personne, avec quel accès, quelles réponses de secours, quels droits — et
   les empiler sur une même colonne obligeait à faire défiler un formulaire
   pour trouver la case cherchée. Chacune a son onglet, et l'onglet courant se
   voit d'un coup d'oeil.
   ⚠ LA CRÉATION, ELLE, PASSE PAR L'ASSISTANT depuis le 2026-09-13 : quatre
   onglets conviennent à qui revient sur un point précis, pas à qui découvre
   l'écran et doit répondre à tout. */
.ongEd{display:flex;gap:.15rem;flex-wrap:wrap;padding:0 1.1rem;border-bottom:1px solid var(--v08)}
.ongEd button{font:inherit;font-size:.82rem;white-space:nowrap;background:none;border:none;
  color:var(--tx2);padding:.55rem .9rem;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px}
.ongEd button:hover{color:var(--tx)}
.ongEd button.on{color:var(--tx-or);border-bottom-color:var(--or);font-weight:700}

.mode{display:flex;gap:.2rem;border:1px solid var(--v14);border-radius:8px;padding:2px;background:var(--v04)}
.mode button{font:inherit;font-size:.75rem;border:0;border-radius:6px;padding:.26rem .66rem;background:none;color:var(--tx2);cursor:pointer}
.mode button.on{background:var(--v12);color:var(--tx);font-weight:700}

.vol{display:none}
.vol.on{display:block}
.aideOng{font-size:.78rem;color:var(--tx2);line-height:1.55;margin:0 0 1rem}
.cols2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
@media(max-width:760px){.cols2{grid-template-columns:minmax(0,1fr)}}
label.champ{display:block;margin:0 0 .9rem}
label.champ .lbl{display:block;font-size:.74rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tx2);margin:0 0 .25rem}
label.champ .sub{display:block;font-size:.72rem;color:var(--tx-gris);margin:.25rem 0 0;line-height:1.5}
label.champ .req{color:var(--tx-err2)}
input.t,select.t,textarea.t{width:100%;background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;color:var(--tx);font:inherit;padding:.5rem .65rem}
input.t:focus,select.t:focus,textarea.t:focus{outline:none;border-color:var(--or)}
label.case{display:flex;align-items:flex-start;gap:.5rem;font-size:.84rem;cursor:pointer;margin:0 0 .55rem;line-height:1.45}
label.case input{width:16px;height:16px;accent-color:var(--or);margin-top:.15rem;flex:0 0 auto}
label.case .quoi{color:var(--tx2);font-size:.75rem;display:block}
.sess{display:flex;align-items:center;justify-content:space-between;gap:.8rem;margin:.35rem 0 .2rem;padding:.6rem .7rem;
  border:1px solid var(--v12);border-radius:9px;font-size:.84rem;line-height:1.45}
.sess .quoi{color:var(--tx2);font-size:.75rem;display:block}
.sess .b{flex:0 0 auto}
.note{background:var(--v04);border:1px solid var(--v10);border-radius:9px;padding:.8rem .95rem;font-size:.81rem;color:var(--tx2);line-height:1.6;margin:0 0 1rem}
.note b{color:var(--tx)}
.note.att{background:rgba(200,140,40,.1);border-color:rgba(240,180,80,.35);color:var(--tx-or2)}
.ferr{display:none;color:var(--tx-err2);font-size:.82rem;padding:.5rem .7rem;background:rgba(248,113,113,.1);border:1px solid rgba(248,113,113,.3);border-radius:8px;margin:0 0 .8rem}

/* ══ LES CARTES DE RÔLE ═════════════════════════════════════════════════════
   ⚠ CHACUNE PORTE SA DESCRIPTION EN ENTIER, PAS UNE INFOBULLE. Choisir un rôle
   est le geste qui décide de tout le reste : cacher ce qu'il accorde derrière un
   survol, c'est demander de choisir à l'aveugle et espérer que la personne
   survole. Les descriptions du modèle disent aussi ce que le rôle NE PEUT PAS —
   c'est cette moitié-là qui évite d'accorder trop par précaution. */
.roles{display:grid;grid-template-columns:repeat(auto-fill,minmax(17rem,1fr));gap:.7rem}
.rcarte{text-align:left;background:var(--v03);border:1px solid var(--v10);border-radius:12px;padding:.8rem .9rem;
  cursor:pointer;font:inherit;color:var(--tx);display:flex;flex-direction:column;gap:.4rem;transition:border-color .13s,background .13s}
.rcarte:hover{background:var(--v06);border-color:var(--v16)}
.rcarte.on{border-color:var(--or);background:rgba(var(--or-rgb),.09)}
.rcarte .rh{display:flex;align-items:center;gap:.5rem}
.rcarte .rico{width:30px;height:30px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:1rem;flex:0 0 auto;color:var(--tx)}
.rcarte .rnom{font-weight:700;font-size:.88rem;line-height:1.25}
.rcarte .rdesc{font-size:.76rem;color:var(--tx2);line-height:1.55}
.rcarte .rdesc b{color:var(--tx)}
.rcarte .rn{font-size:.71rem;color:var(--tx-gris);margin-top:auto}
/* ⚠ LA COCHE PREND LE JETON, PAS UNE COULEUR CRUE. Un hexadecimal ecrit ici
   echappe a la palette du mode jour — c est exactement ce que
   banc-contraste-jour refuse, et il l a refuse sur cette ligne. */
.rcarte .coche{margin-left:auto;color:var(--tx-or);font-weight:700;opacity:0}
.rcarte.on .coche{opacity:1}

/* ══ LA MATRICE DES DROITS ══════════════════════════════════════════════════ */
.permtb{width:100%;border-collapse:collapse}
.permtb th{font-size:.6875rem;color:var(--tx2);font-weight:600;padding:.3rem .5rem;text-align:center;white-space:nowrap}
.permtb th.mod{text-align:left}
.permtb td{padding:.24rem .5rem;text-align:center;font-size:.8rem}
.permtb td.mod{text-align:left}
.permtb tr.grp td{font-size:.6875rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--tx-or);background:var(--v03);padding:.5rem .5rem .3rem;border-top:1px solid var(--v10);text-align:left}
.permtb tbody tr:not(.grp):hover{background:var(--v03)}
.permtb input{accent-color:var(--or)}
.permtb .mnom{display:flex;align-items:center;gap:.4rem}
/* ⚠ LE POINT D'INTERROGATION EST UN BOUTON, PAS UN attribut title. Une infobulle du
   système n'apparaît qu'au survol, disparaît au clavier, et ne tient pas trois
   lignes de texte. Ici on DÉPLIE : ça se lit, ça se relit, et ça marche à la
   tabulation comme à la souris. */
.expl{font:inherit;font-size:.7rem;width:17px;height:17px;line-height:1;border-radius:50%;
  border:1px solid var(--v16);background:var(--v05);color:var(--tx2);cursor:pointer;flex:0 0 auto;padding:0}
.expl:hover{background:var(--v12);color:var(--tx)}
.expl.on{background:rgba(var(--or-rgb),.25);border-color:rgba(var(--or-rgb),.5);color:var(--tx-or)}
.permtb tr.horsgrp{display:none}
/* (2026-10-25, audit) La matrice se lit PAR GROUPE de modules (sous-onglets) : les ~143 droits
   d un coup faisaient defiler la boite. Les lignes cachees restent dans la page : la lecture
   des cases (data-perm) les voit toutes. */
.ongEd.pgrp{padding:0;margin:0 0 .5rem}
.permtb tr.aide td{padding:.1rem .5rem .6rem 1.4rem;text-align:left;font-size:.75rem;color:var(--tx2);line-height:1.6}
.permtb tr.aide b{color:var(--tx)}
.chaud{color:var(--tx-or2);font-size:.72rem;margin-left:.15rem}

/* ══ LE RÉCAPITULATIF ═══════════════════════════════════════════════════════
   ⚠ IL EXISTE PARCE QUE LA DERNIÈRE ÉTAPE EST LA SEULE OÙ L'ON RELIT. Un
   assistant sans récapitulatif fait créer un compte dont personne ne sait ce
   qu'il ouvre — on se souvient d'avoir cliqué, pas de ce qu'on a coché. */
.recap{display:grid;grid-template-columns:auto minmax(0,1fr);gap:.4rem .9rem;font-size:.84rem;align-items:baseline}
.recap dt{color:var(--tx2);font-size:.74rem;text-transform:uppercase;letter-spacing:.05em;white-space:nowrap}
.recap dd{margin:0}
.sens{margin:.9rem 0 0;padding:.7rem .85rem;border-radius:9px;font-size:.79rem;line-height:1.6;
  background:rgba(200,140,40,.1);border:1px solid rgba(240,180,80,.35);color:var(--tx-or2)}
.sens ul{margin:.35rem 0 0;padding-left:1.1rem}

/* ══ LA REPRISE DU MODE JOUR ════════════════════════════════════════════════
 * ⚠⚠ QUATRE COUPLES SONT PASSES SOUS 4.5 EN MODE JOUR, et c est
 * banc-texte-sur-fond qui les a nommes, pas l oeil : sur mon ecran sombre
 * tout allait bien. Les fonds de ces quatre pastilles restent clairs dans les
 * deux modes (ils portent une couleur d accent, pas une surface), donc leur
 * TEXTE doit s assombrir quand la page s eclaircit.
 * ⚠ LA TEINTE EST CONSERVEE, seule la clarte descend — le minimum necessaire.
 * Changer la teinte ferait un ecran qui ne se ressemble plus d un mode a
 * l autre, et l on ne saurait plus lequel est le bon. */
html.jour .init{color:#5c4620}
/* ⚠ 2026-09-14 : #3f4855 donnait 4.17 sur l or var(--or) de l etape EN COURS, sous
   le seuil de 4.5. Le banc au rendu le disait depuis la premiere construction du
   2026-09-12 (#103) — et CINQ versions sont parties par-dessus ce rouge, parce
   que -SansRendu ne regarde pas ce terrain et que personne n a ouvert le travail
   des contrastes. Teinte conservee, clarte descendue : 5.02. */
html.jour .chemin .pas .n{color:#343c47}
html.jour .chemin .pas.faite .n{color:#25563a}
html.jour .expl.on{color:#5c4620}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

/* ⚠ Identifiant d'ouverture pour le banc (son DOM est factice, un clic n'y
   navigue nulle part) : 'user-new', 'user-<id>', 'mfa-<id>'.
   ⚠ 'securite' est encore ACCEPTÉ et mène à la liste : une coquille récente
   pourrait le passer par habitude, et tomber sur un écran vide serait pire que
   d'arriver sur la gestion. */
function pageSecurite(onglet) {
  var brut = String(onglet || '');
  var UOUV0 = '', MOUV0 = '';
  if (brut.indexOf('user-') === 0) UOUV0 = brut.slice(5).replace(/[^A-Za-z0-9_-]/g, '');
  else if (brut.indexOf('mfa-') === 0) MOUV0 = brut.slice(4).replace(/[^A-Za-z0-9_-]/g, '');
  return `${TETE()}
<title>${T("Accès Utilisateurs — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.acces}</span><h1>${T("Accès Utilisateurs")}</h1></div>
<div class="ro" id="ro" hidden>${T("Lecture seule : vous pouvez consulter les comptes, pas les modifier.")}</div>
<div class="corps"><div id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;

  window.szModeAncre = function(actif){
    var t = document.querySelector('.tete'); if (!t) return;
    var b = document.getElementById('sz-detacher');
    if (!b) { b = document.createElement('button'); b.id='sz-detacher'; b.type='button'; b.className='mini'; b.style.marginLeft='auto'; t.appendChild(b); }
    if (actif) { b.textContent='${T("⧉ Détacher")}'; b.title='${T("Ouvrir cet écran dans sa propre fenêtre")}'; b.onclick=function(){ if(P&&P.detacher)P.detacher(); }; }
    else { b.textContent='${T("⚓ Ancrer")}'; b.title='${T("Ramener cet écran dans la fenêtre principale")}'; b.onclick=function(){ if(P&&P.ancrer)P.ancrer(); }; }
  };
${JS_ACTIVITE()}${JS_DIRE()}
  var corps = document.getElementById('corps');
  var D = null, RO = false, OCCUPE = false;
  var UOUV = '${UOUV0}';   // ouverture directe de l editeur (banc) : 'new' ou '<id>'
  var MOUV = '${MOUV0}';   // ouverture directe de la modale MFA (banc) : '<id>'
  var DELU = '';           // compte en attente de confirmation de suppression (2 clics)
  var ONGED = 'identite';  // onglet courant de l editeur

  /* ── L ETAT DE LA LISTE ────────────────────────────────────────────────
     ⚠ IL VIT HORS DU DESSIN : redessiner ne doit pas reinitialiser un filtre.
     C est la faute qui rend une liste inutilisable — on tape trois lettres, la
     liste se rafraichit, et le filtre est parti. */
  var F = { q: '', role: '', etat: '', mfa: '', tri: 'nom' };
  var VUE = 'fiches';      // 'fiches' | 'table'

  /* ⚠ LE MODE SIMPLE EST LE DEFAUT, et il le reste entre deux ouvertures :
     quelqu un qui a besoin du mode avance le sait, quelqu un qui ne l a jamais
     demande n a aucune raison de voir cent quarante-trois cases. */
  var MODE = 'simple';     // 'simple' | 'avance'

  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  /* ⚠⚠ LES DESCRIPTIONS PORTENT DU GRAS, ET RIEN D AUTRE. Elles sont ecrites
     dans le modele (assets/js/staff.js), pas saisies par quelqu un — mais elles
     traversent le pont, et poser sans echapper ce qui vient d ailleurs est la
     facon dont ce genre de trou s ouvre. On echappe donc TOUT, puis on rend
     leurs chevrons aux SEULES balises de gras. Un modele qui essaierait de
     poser autre chose s afficherait en clair, visible, au lieu de s executer. */
  function riche(s){
    return esc(s).replace(/&lt;b&gt;/g, '<b>').replace(/&lt;\\/b&gt;/g, '</b>');
  }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  function chkv(id){ var e=document.getElementById(id); return !!(e&&e.checked); }
  function txv(id){ var e=document.getElementById(id); return e?String(e.value||''):''; }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:'${T("Aucune session ouverte. Connectez-vous dans la fenêtre principale.")}',
    droit:'${T("Votre rôle ne donne pas accès aux comptes du personnel.")}',
    lecture_seule:'${T("Votre rôle est en lecture seule.")}',
    invalide:'${T("Formulaire invalide.")}',
    introuvable:'${T("Compte introuvable.")}',
    soi:'${T("Pas sur votre propre compte.")}',
    super:'${T("Réservé à l’administrateur général.")}',
    indisponible:'${T("Service injoignable.")}',
    refus:'${T("Action refusée par le serveur.")}',
    pont_indisponible:'${T("La fenêtre principale ne répond pas.")}',
    delai:'${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue:'${T("Cette version de l’application ne connaît pas cette opération.")}',
    echec:'${T("L’opération a échoué.")}'
  };
  // (2026-10-25, audit) Sans esc() : le texte part vers dire() (textContent) ; « & » s affichait « &amp; ».
  function expliquer(r){ var m=r&&r.motif; return (MOTIFS[m]||('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}'+(m||'?')+'.'))+(r&&r.detail?' — '+r.detail:''); }
  function appeler(op, args){
    var p; try { p = P.appeler.apply(P, [op].concat(args||[])); } catch(e){ return Promise.resolve({ok:false,motif:'pont_indisponible'}); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ok:false,motif:'pont_indisponible'});
    return p.then(function(r){ return r||{ok:false,motif:'echec'}; }).catch(function(e){ return {ok:false,motif:'echec',detail:(e&&e.message)||e}; });
  }

  function fmtTs(iso){ if (!iso) return '${T("Jamais connecté")}'; try { return new Date(iso).toLocaleString('${LIEU()}', { dateStyle: 'medium', timeStyle: 'short' }); } catch(e){ return '—'; } }
  // Les initiales : deux lettres au plus, prises sur le nom, sinon le courriel.
  function initiales(s){
    var src = String(s.nom || s.email || '?').trim();
    var m = src.split(/[\\s._-]+/).filter(Boolean);
    if (m.length >= 2) return (m[0].charAt(0) + m[1].charAt(0));
    return src.slice(0, 2);
  }

  /* ══ LE FILTRE ════════════════════════════════════════════════════════════
     ⚠ LES QUATRE CRITERES SE CUMULENT (ET). Un filtre absent ne restreint rien :
     c est ce qui permet de partir du parc entier et de le reduire question par
     question, au lieu de deviner la bonne combinaison du premier coup. */
  function filtrer(){
    var q = F.q.trim().toLowerCase();
    return (D.comptes||[]).filter(function(s){
      if (q && [s.nom, s.email, s.username, s.roleLabel, s.role].join(' ').toLowerCase().indexOf(q) < 0) return false;
      if (F.role && s.role !== F.role) return false;
      if (F.etat === 'actif' && !s.active) return false;
      if (F.etat === 'inactif' && s.active) return false;
      if (F.mfa === 'on' && !s.mfaEnabled) return false;
      if (F.mfa === 'off' && s.mfaEnabled) return false;
      if (F.mfa === 'exempt' && !s.mfaExempt) return false;
      return true;
    }).sort(function(a,b){
      if (F.tri === 'recent') return String(b.derniereConnexion||'').localeCompare(String(a.derniereConnexion||''));
      if (F.tri === 'connexions') return (b.nbConnexions||0) - (a.nbConnexions||0);
      if (F.tri === 'role') return String(a.roleLabel||a.role||'').localeCompare(String(b.roleLabel||b.role||''));
      return String(a.nom||a.email||'').localeCompare(String(b.nom||b.email||''));
    });
  }
  function filtreActif(){ return !!(F.q.trim() || F.role || F.etat || F.mfa); }

  /* ⚠⚠ UN COMPTE DÉSACTIVÉ NE PARLE PLUS DE CONNEXION — sa demande du
     2026-09-14, capture à l'appui : « si un compte est désactivé les options MFA
     ne doivent plus vivre... et les boutons aussi ».
     Il a raison, et c'est plus qu'une question d'encombrement : un compte
     désactivé NE PEUT PAS SE CONNECTER. Tout ce qui décrit ou règle sa façon de
     se connecter décrit donc quelque chose qui n'arrivera pas.
       · « MFA ✓ » sur un compte éteint fait croire qu'il est protégé — il n'est
         pas protégé, il est ABSENT, et ce sont deux états très différents ;
       · « MFA exempté » annonce une dérogation à une porte qui ne s'ouvre pas ;
       · le bouton MFA règle une authentification qui ne sera jamais demandée ;
       · « Renvoyer » envoie un mot de passe temporaire à quelqu'un qui ne pourra
         pas s'en servir. Celui-là n'est pas seulement inutile : il fait partir un
         vrai courriel, avec un vrai secret dedans, vers un compte fermé.
     ⚠ CE QUI RESTE : « Modifier » (c'est par là qu'on le réactive) et
     « Supprimer ». Ce sont les deux seuls gestes qui aient un sens sur un compte
     éteint — et les retirer enfermerait le compte dans son état. */
  function etatsFiche(s){
    return (s.active ? '<span class="pill on">${T("Actif")}</span>' : '<span class="pill off">${T("Désactivé")}</span>')
      + (!s.active ? ''
         : (s.mfaReinit && !s.mfaExempt ? '<span class="pill warn">${T("MFA à refaire")}</span>'
         : s.mfaEnabled ? '<span class="pill mfa">${T("MFA activé")}</span>'
         : (s.requireMfaSetup ? '<span class="pill warn">${T("MFA à configurer")}</span>'
         : (s.mfaExempt ? '<span class="pill warn">${T("MFA exempté")}</span>' : '<span class="pill warn">${T("Sans MFA")}</span>'))));
  }
  function etatsDe(s){
    return '<span class="pill role">'+esc(s.roleLabel||s.role||'—')+'</span>'
      + (s.active ? '<span class="pill on">${T("Actif")}</span>' : '<span class="pill off">${T("Désactivé")}</span>')
      + (!s.active ? ''
         : (s.mfaReinit && !s.mfaExempt ? '<span class="pill warn">${T("MFA à refaire")}</span>'
         : s.mfaEnabled ? '<span class="pill mfa">MFA ✓</span>'
         : (s.requireMfaSetup ? '<span class="pill warn">${T("MFA à configurer")}</span>'
         : (s.mfaExempt ? '<span class="pill warn">${T("MFA exempté")}</span>' : ''))))
      + (s.estMoi ? '<span class="pill moi">${T("vous")}</span>' : '');
  }

  /* ══ BASCULER L'ÉTAT D'UN COMPTE (#110) ═══════════════════════════════════
     ⚠ IL PASSE PAR UN CŒUR DÉDIÉ, securite:compte:actif, et surtout PAS par
     l'écriture de compte : celle-ci reconstruit la fiche depuis sa charge utile,
     et la ligne de la liste ne porte ni les noms séparés ni les permissions —
     un « Désactiver » câblé dessus aurait effacé les droits personnalisés.
     ⚠ LES REFUS SONT TRADUITS ICI, pas au cœur : le cœur rend un motif nommé
     (soi, dernier_super) justement pour que la phrase naisse du côté qui
     connaît la langue de la page. */
  function basculerActif(id, vise){
    if (OCCUPE) return;
    OCCUPE = true;
    dire(vise ? '${T("Activation…")}' : '${T("Désactivation…")}');
    appeler('securite:compte:actif', [id, !!vise]).then(function(r){
      OCCUPE = false;
      if (r && r.ok) { recharger(vise ? '${T("Compte activé.")}' : '${T("Compte désactivé.")}', 'bon'); return; }
      var m = r && r.motif;
      if (m === 'soi') { dire('${T("Vous ne pouvez pas désactiver votre propre compte.")}', 'err'); return; }
      if (m === 'dernier_super') { dire('${T("Impossible de désactiver le dernier administrateur général actif.")}', 'err'); return; }
      dire('${T("Échec : ")}' + expliquer(r), 'err');
    });
  }

  function gestesDe(s, superActifs){
    var peutSuppr = !s.estMoi && (!s.estSuper || superActifs > 1);
    return '<button class="b" data-edit="'+esc(s.id)+'"><span class="ic">✎</span> ${T("Modifier")}</button>'
      + (s.active ? '<button class="b" data-mfa="'+esc(s.id)+'" title="${T("Gérer l’authentification à deux facteurs")}"><span class="ic">🔐</span> MFA</button>' : '')
      + (s.active && !s.estSuper ? '<button class="b" data-invite="'+esc(s.id)+'" title="${T("Renvoyer un mot de passe temporaire par courriel")}"><span class="ic">📧</span> ${T("Renvoyer")}</button>' : '')
      + (peutSuppr ? '<button class="b dgr" data-del="'+esc(s.id)+'">'+'${T("Supprimer")}'+'</button>' : '');
  }

  /* (2026-12-03, sa demande : « aligner les options ») EN LISTE, UNE CELLULE PAR GESTE. Les gestes dans une
     seule cellule alignee a droite glissaient d une rangee a l autre (« MFA » absent sur un compte desactive,
     « ⋯ » absent sur le sien) : « Modifier » n etait jamais au meme endroit. Une colonne par geste, une
     cellule vide quand il manque : la table aligne d elle-meme. Le « ⋯ » du socle se pose dans la derniere
     cellule, devant le « Supprimer » qu il range. Memes boutons, memes ecouteurs (gestesDe). */
  function gestesCellules(s, superActifs, avecRenvoi){
    var peutSuppr = !s.estMoi && (!s.estSuper || superActifs > 1);
    return '<td class="act a1"><button class="b" data-edit="'+esc(s.id)+'"><span class="ic">✎</span> ${T("Modifier")}</button></td>'
      + '<td class="act a2">'+(s.active ? '<button class="b" data-mfa="'+esc(s.id)+'" title="${T("Gérer l’authentification à deux facteurs")}"><span class="ic">🔐</span> MFA</button>' : '')+'</td>'
      + (avecRenvoi ? '<td class="act a3">'+(s.active && !s.estSuper ? '<button class="b" data-invite="'+esc(s.id)+'" title="${T("Renvoyer un mot de passe temporaire par courriel")}"><span class="ic">📧</span> ${T("Renvoyer")}</button>' : '')+'</td>' : '')
      + '<td class="act a4">'+(peutSuppr ? '<button class="b dgr" data-del="'+esc(s.id)+'">'+'${T("Supprimer")}'+'</button>' : '')+'</td>';
  }

  // ── LA LISTE ─────────────────────────────────────────────────────
  function vueUsers(){
    var comptes = D.comptes||[], roles = D.roles||[];
    var superActifs = 0; for (var k=0;k<comptes.length;k++) if (comptes[k].estSuper && comptes[k].active) superActifs++;
    var vus = filtrer();

    var roleOpts = '<option value="">${T("Tous les rôles")}</option>';
    for (var r=0;r<roles.length;r++) roleOpts += '<option value="'+esc(roles[r].key)+'"'+(F.role===roles[r].key?' selected':'')+'>'
      + esc(roles[r].icon||'')+' '+esc(roles[r].label)+'</option>';

    /* (2026-12-03, relooking) Un titre et la phrase qui dit a quoi sert l ecran — pas de compteurs : la bande de
       compteurs est partie a sa demande le 2026-09-14 et ne revient pas. */
    var h = '<div class="entete"><div class="au-titre"><h2>${T("Comptes du personnel")}</h2>'
      + '<p>${T("Qui peut entrer dans l’administration, avec quel rôle et quelle protection.")}</p></div><div class="outils">'
      + '<div class="vues">'
      + '<button data-vue="fiches" class="'+(VUE==='fiches'?'on':'')+'">${T("Fiches")}</button>'
      + '<button data-vue="table" class="'+(VUE==='table'?'on':'')+'">${T("Liste")}</button></div>'
      + (D.peutModifier ? '<button class="prim" id="u-nouveau">${T("＋ Créer un accès")}</button>' : '')
      + '</div></div>';

    h += '<div class="filtres">'
      + '<label class="au-rch">${ICO.loupe}<input aria-label="${T("Rechercher un nom, un courriel, un rôle")}" class="recherche" id="u-q" placeholder="${T("Rechercher un nom, un courriel, un rôle…")}" value="'+esc(F.q)+'"></label>'
      + '<select id="f-role" aria-label="${T("Filtrer par rôle")}">'+roleOpts+'</select>'
      + '<span class="fgr"><span class="lbl">${T("État")}</span>'
      + '<button class="jeton'+(F.etat==='actif'?' on':'')+'" data-etat="actif">${T("Actifs")}</button>'
      + '<button class="jeton'+(F.etat==='inactif'?' on':'')+'" data-etat="inactif">${T("Désactivés")}</button></span>'
      + '<span class="fgr"><span class="lbl">MFA</span>'
      + '<button class="jeton'+(F.mfa==='on'?' on':'')+'" data-mfa-f="on">${T("Activé")}</button>'
      + '<button class="jeton'+(F.mfa==='off'?' on':'')+'" data-mfa-f="off">${T("Absent")}</button>'
      + '<button class="jeton'+(F.mfa==='exempt'?' on':'')+'" data-mfa-f="exempt">${T("Exempté")}</button></span>'
      + '<select id="f-tri" aria-label="${T("Ordre de tri")}">'
      + '<option value="nom"'+(F.tri==='nom'?' selected':'')+'>${T("Par nom")}</option>'
      + '<option value="role"'+(F.tri==='role'?' selected':'')+'>${T("Par rôle")}</option>'
      + '<option value="recent"'+(F.tri==='recent'?' selected':'')+'>${T("Connexion la plus récente")}</option>'
      + '<option value="connexions"'+(F.tri==='connexions'?' selected':'')+'>${T("Nombre de connexions")}</option>'
      + '</select>'
      + (filtreActif() ? '<button class="jeton" id="f-vider">${T("✕ Tout effacer")}</button>' : '')
      + '</div>';

    /* ⚠ LA BANDE DE COMPTEURS EST RETIREE — SA DEMANDE DU 2026-09-14, capture a
       l appui (<< retire ca ici dans acces utilisateur >>). Elle affichait
       Comptes affiches / Actifs / MFA active / Administrateurs généraux.
       ⚠ CE QU ELLE PORTAIT ET QUI N EST PAS PERDU : l avertissement
       << un seul actif — aucune marge >>. Le garde-fou ne tenait PAS a ce texte
       mais au bouton lui-meme — gestesDe() n affiche << Supprimer >> sur un
       administrateur général que si superActifs > 1. Retirer la bande ne retire
       donc aucune protection ; elle ne faisait que la commenter.
       ⚠ superActifs reste calcule plus haut : il sert a gestesDe(). */

    if (!comptes.length) {
      h += '<div class="vide">${T("Aucun compte du personnel.")}</div>';
    } else if (!vus.length) {
      h += '<div class="vide">${T("Aucun compte ne correspond à ces filtres.")}</div>';
    } else if (VUE === 'table') {
      var avecRenvoi = vus.some(function(x){ return x.active && !x.estSuper; });
      // La liste en PAGES mesurees, jamais de glissiere (JS_PAGES du socle, 2026-10-12).
      h += '<div data-pages="securite-comptes" data-ctx-plus><table class="tbl"><thead><tr>'
        + '<th>${T("Personne")}</th><th>${T("Rôle")}</th><th>${T("État")}</th>'
        + '<th>${T("Dernière connexion")}</th>'
        + (D.peutModifier ? '<th colspan="'+(avecRenvoi?4:3)+'" class="act"></th>' : '<th></th>')+'</tr></thead><tbody>';
      for (var t=0;t<vus.length;t++){ var u=vus[t];
        h += '<tr class="'+(u.active?'':'inactif')+'" data-ligne="'+esc(u.id)+'">'
          + '<td><div class="nm"><span class="init">'+esc(initiales(u))+'</span>'
          + '<span style="min-width:0"><b>'+esc(u.nom||'—')+'</b>'
          + '<div class="dt">'+(u.username?'@'+esc(u.username)+' · ':'')+esc(u.email||'')+'</div></span></div></td>'
          + '<td><span class="pill role">'+esc(u.roleLabel||u.role||'—')+'</span></td>'
          + '<td>'+(u.active ? '<span class="pill on">${T("Actif")}</span>' : '<span class="pill off">${T("Désactivé")}</span>')
          + (u.mfaReinit && !u.mfaExempt ? ' <span class="pill warn">${T("MFA à refaire")}</span>' : u.mfaEnabled ? ' <span class="pill mfa">MFA ✓</span>' : (u.mfaExempt ? ' <span class="pill warn">${T("MFA exempté")}</span>' : ''))
          + (u.estMoi ? ' <span class="pill moi">${T("vous")}</span>' : '') + '</td>'
          + '<td class="dt">'+esc(fmtTs(u.derniereConnexion))+'</td>'
          + (D.peutModifier ? gestesCellules(u, superActifs, avecRenvoi) : '<td></td>')+'</tr>';
      }
      h += '</tbody></table></div>';
    } else {
      /* (2026-12-03, relooking) LA FICHE : l avatar porte l etat (point vert = actif), le role se lit sous le
         nom, puis deux faits (courriel, derniere connexion), la protection (MFA) et les gestes. « Supprimer »
         passe dans le menu « ⋯ » (data-ctx-plus du socle, comme Coupons et Factures) : le bouton reste dans la
         page, meme ecouteur data-del, meme garde du dernier administrateur général (gestesDe). */
      h += '<div class="fiches" data-pages="securite-fiches" data-ctx-plus>';
      for (var i=0;i<vus.length;i++){ var s=vus[i];
        var n = s.nbConnexions||0;
        h += '<div class="fiche'+(s.active?'':' inactif')+'" data-ligne="'+esc(s.id)+'">'
          + '<div class="haut"><div class="init'+(s.active?' on':'')+'">'+esc(initiales(s))+'<i aria-hidden="true"></i></div>'
          + '<div class="qui"><div class="nom">'+esc(s.nom||'—')+(s.estMoi?' <span class="pill moi">${T("vous")}</span>':'')+'</div>'
          + '<div class="coord">'+esc(s.roleLabel||s.role||'—')+(s.username?' · @'+esc(s.username):'')+'</div></div></div>'
          + '<dl class="faits"><div><dt>${T("Courriel")}</dt><dd>'+esc(s.email||'—')+'</dd></div>'
          + '<div><dt>${T("Dernière connexion")}</dt><dd>'+esc(fmtTs(s.derniereConnexion))+'<small>'+n
          + (n>1?'${T(" connexions")}':'${T(" connexion")}')+'</small></dd></div></dl>'
          + '<div class="etats">'+etatsFiche(s)+'</div>'
          + (D.peutModifier ? '<div class="barre">'+gestesDe(s, superActifs)+'</div>' : '')
          + '</div>';
      }
      h += '</div>';
    }

    corps.innerHTML = h;

    /* ⚠ LE CHAMP GARDE LE CURSEUR. Redessiner la liste a chaque frappe remet le
       curseur au debut : on tape << marie >> et l on obtient << eiram >>. */
    var q2=document.getElementById('u-q');
    if (q2) {
      q2.oninput=function(){ F.q=this.value; var pos=this.selectionStart; vueUsers();
        var n=document.getElementById('u-q'); if (n){ n.focus(); try { n.setSelectionRange(pos,pos); } catch(e){} } };
    }
    var fr=document.getElementById('f-role'); if (fr) fr.onchange=function(){ F.role=this.value; vueUsers(); };
    var ft=document.getElementById('f-tri'); if (ft) ft.onchange=function(){ F.tri=this.value; vueUsers(); };
    var fv=document.getElementById('f-vider'); if (fv) fv.onclick=function(){ F.q=''; F.role=''; F.etat=''; F.mfa=''; vueUsers(); };
    /* ⚠ UN JETON DEJA ACTIF SE RETIRE EN LE RECLIQUANT — sinon il n y a aucun
       moyen de revenir au parc entier sans vider tous les filtres. */
    var je=corps.querySelectorAll('[data-etat]');
    for (var e1=0;e1<je.length;e1++) je[e1].onclick=function(){ var v=this.getAttribute('data-etat'); F.etat=(F.etat===v?'':v); vueUsers(); };
    var jm=corps.querySelectorAll('[data-mfa-f]');
    for (var m1=0;m1<jm.length;m1++) jm[m1].onclick=function(){ var v=this.getAttribute('data-mfa-f'); F.mfa=(F.mfa===v?'':v); vueUsers(); };
    var jv=corps.querySelectorAll('[data-vue]');
    for (var v1=0;v1<jv.length;v1++) jv[v1].onclick=function(){ VUE=this.getAttribute('data-vue'); vueUsers(); };

    var nv=document.getElementById('u-nouveau'); if (nv) nv.onclick=function(){ ouvrirAssistantNatif(); };
    var eds=corps.querySelectorAll('[data-edit]'); for (var e=0;e<eds.length;e++) eds[e].onclick=function(){ ouvrirEditeurNatif(this.getAttribute('data-edit')); };
    var mfas=corps.querySelectorAll('[data-mfa]'); for (var mm=0;mm<mfas.length;mm++) mfas[mm].onclick=function(){ ouvrirMfa(this.getAttribute('data-mfa')); };
    var invs=corps.querySelectorAll('[data-invite]'); for (var v=0;v<invs.length;v++) invs[v].onclick=function(){ inviterCompte(this.getAttribute('data-invite')); };
    var dels=corps.querySelectorAll('[data-del]'); for (var d=0;d<dels.length;d++) dels[d].onclick=function(){ var id=this.getAttribute('data-del');
      if (DELU===id){ DELU=''; supprimerCompte(id); } else { var bDel=this; confirmerSuppression(id).then(function(ok){ if (ok) { DELU=id; bDel.onclick(); } }); } };

    /* ══ LE CLIC DROIT SUR UNE LIGNE (#110) ═══════════════════════════════════
       ⚠ IL N OFFRE QUE CE QUE LA LIGNE OFFRE DEJA, aux memes conditions : un
       menu contextuel qui pourrait faire ce que les boutons refusent serait une
       porte derobee. Un compte eteint n y montre donc ni MFA ni invitation, et
       << Supprimer >> n y parait que si le bouton parait — memes gardes, meme
       calcul du nombre d’administrateurs généraux actifs.
       ⚠ IL NE SE POSE QUE SI L ON PEUT MODIFIER : sans ce droit, la liste est en
       lecture, et un menu d actions sur une lecture ne promet que des refus. */
    if (D.peutModifier) {
      var lignes = corps.querySelectorAll('[data-ligne]');
      for (var L=0; L<lignes.length; L++) {
        lignes[L].addEventListener('contextmenu', function(ev){
          ev.preventDefault();
          ouvrirCtx(this.getAttribute('data-ligne'), ev.clientX, ev.clientY);
        });
      }
    }
  }

  /* Le menu du clic droit. Un seul a la fois — on retire le precedent avant d en
     poser un autre, sinon deux menus se superposent sur deux clics rapides. */
  function fermerCtx(){
    var v = document.getElementById('sz-ctx');
    if (v && v.parentNode) v.parentNode.removeChild(v);
  }

  function ouvrirCtx(id, x, y){
    fermerCtx();
    var comptes = (D && D.comptes) || [];
    var s = null;
    for (var i=0;i<comptes.length;i++) if (comptes[i].id === id) { s = comptes[i]; break; }
    if (!s) return;
    var superActifs = 0;
    for (var k=0;k<comptes.length;k++) if (comptes[k].estSuper && comptes[k].active) superActifs++;
    var peutSuppr = !s.estMoi && (!s.estSuper || superActifs > 1);
    /* ⚠ MEME REGLE QUE LE COEUR, pour ne pas proposer un geste qu il refusera :
       on ne s eteint pas soi-meme, et pas le dernier administrateur général actif.
       Une entree qui promet puis se dedit est pire qu une entree absente. */
    var peutEteindre = s.active && !s.estMoi && (!s.estSuper || superActifs > 1);

    var h = '<div class="tt">' + esc(s.nom || s.email || '') + '</div>'
      + '<button data-c="edit">${T("Modifier le compte…")}</button>'
      + '<button data-c="perms">${T("Gérer ses accès…")}</button>';
    if (s.active) {
      h += '<button data-c="mfa">${T("Gérer le MFA…")}</button>';
      if (!s.estMoi) h += '<button data-c="sess">${T("Fermer ses sessions")}</button>';
      if (!s.estSuper) h += '<button data-c="invite">${T("Renvoyer l’invitation")}</button>';
    }
    h += '<div class="trait"></div>';
    if (s.active) {
      h += '<button data-c="off"' + (peutEteindre ? '' : ' disabled style="opacity:.45;cursor:default"')
        + '>${T("Désactiver le compte")}</button>';
    } else {
      h += '<button data-c="on">${T("Activer le compte")}</button>';
    }
    if (peutSuppr) h += '<button class="dgr" data-c="del">${T("Supprimer le compte…")}</button>';

    var m = document.createElement('div');
    m.className = 'ctx'; m.id = 'sz-ctx'; m.innerHTML = h;
    document.body.appendChild(m);

    /* ⚠ ON LE REPLIE DANS L ECRAN APRES L AVOIR POSE : sa hauteur depend de ses
       entrees, qui dependent du compte. Calculer avant de mesurer donnerait un
       menu a moitie hors de la fenetre sur la derniere ligne de la liste. */
    var r = m.getBoundingClientRect();
    var gx = Math.min(x, window.innerWidth  - r.width  - 8);
    var gy = Math.min(y, window.innerHeight - r.height - 8);
    m.style.left = Math.max(8, gx) + 'px';
    m.style.top  = Math.max(8, gy) + 'px';

    var bs = m.querySelectorAll('button');
    for (var b=0;b<bs.length;b++) bs[b].onclick = function(){
      if (this.disabled) return;
      var quoi = this.getAttribute('data-c');
      fermerCtx();
      if (quoi === 'edit')   { ouvrirEditeurNatif(id); return; }
      if (quoi === 'perms')  { ouvrirEditeurNatif(id, 'droits'); return; }
      if (quoi === 'mfa')    { ouvrirMfa(id); return; }
      if (quoi === 'sess')   { fermerSessions(id); return; }
      if (quoi === 'invite') { inviterCompte(id); return; }
      if (quoi === 'on')     { basculerActif(id, true); return; }
      if (quoi === 'off')    { basculerActif(id, false); return; }
      /* ⚠ LA SUPPRESSION GARDE SA CONFIRMATION EN DEUX TEMPS, celle du bouton :
         un menu contextuel rend le geste plus rapide, pas plus definitif. */
      if (quoi === 'del')    { confirmerSuppression(id).then(function(ok){ if (ok) { DELU=''; supprimerCompte(id); } }); }
    };
  }

  /* 2026-10-15 : la confirmation de suppression d un compte, en boite a part
     (le bouton de la ligne et le clic droit passent par la meme). */
  function confirmerSuppression(id){
    var cS = ((D && D.comptes) || []).filter(function(x){ return x.id === id; })[0] || {};
    return szConfirmer({ danger: true, titre: '${T("Supprimer le compte")}',
      texte: '${T("Le compte")}' + ' « ' + (cS.nom || cS.email || id) + ' » ' + '${T("sera supprimé. Cette personne ne pourra plus se connecter à l’administration. Cette action est irréversible.")}',
      details: [['${T("Courriel")}', String(cS.email || '—')], ['${T("Rôle")}', String(cS.roleLabel || cS.role || '—')]],
      oui: '${T("Supprimer le compte")}' });
  }

  /* ⚠ TROIS FACONS DE LE REFERMER, et c est deliberé : un menu qui reste ouvert
     pendant qu on fait autre chose finit par recevoir un clic qu on ne lui
     destinait pas — et une de ses entrees supprime un compte. */
  document.addEventListener('click', function(e){
    var v = document.getElementById('sz-ctx');
    if (v && !v.contains(e.target)) fermerCtx();
  });
  document.addEventListener('keydown', function(e){ if (e.key === 'Escape') fermerCtx(); });
  window.addEventListener('wheel', fermerCtx, { passive: true });

  /* ══ LA MATRICE DES DROITS, AVEC SES EXPLICATIONS ══════════════════════════
     ⚠⚠ CHAQUE MODULE PORTE UN BOUTON QUI DEPLIE SA DESCRIPTION. Le modele la
     fournit dans permModel, et banc-permissions refuse un module qui n en
     aurait pas : une case a cocher sans rien qui dise ce qu elle ouvre est la
     facon la plus ordinaire d accorder trop.
     ⚠ LES MODULES SENSIBLES PORTENT UN SIGNE. Ce n est pas une garde — c est un
     avertissement, et il est a cote de la case, pas dans une note en bas. */
  var PGRP = 0;   // le groupe de modules affiche dans la matrice (2026-10-25, audit)
  function permMatrice(F2, cochees){
    var acts = F2.actions||[], lbls = F2.actionLabels||{}, model = F2.permModel||[];
    var eff = cochees || [];
    if (PGRP >= model.length) PGRP = 0;
    var h = '';
    if (model.length > 1) {
      h += '<div class="ongEd pgrp" role="group" aria-label="${T("Groupes de modules")}">';
      for (var gb=0;gb<model.length;gb++) h += '<button type="button" data-pgrp="'+gb+'" class="'+(gb===PGRP?'on':'')+'">'+esc(model[gb].label)+'</button>';
      h += '</div>';
    }
    h += '<table class="permtb"><thead><tr><th class="mod">${T("Module")}</th>';
    for (var a=0;a<acts.length;a++) h += '<th>'+esc(lbls[acts[a]]||acts[a])+'</th>';
    h += '</tr></thead><tbody>';
    for (var g=0;g<model.length;g++){ var grp=model[g];
      var hg = (model.length > 1 && g !== PGRP) ? ' horsgrp' : '';
      h += '<tr class="grp'+hg+'" data-g="'+g+'"><td colspan="'+(acts.length+1)+'">'+esc(grp.label)+'</td></tr>';
      for (var m=0;m<grp.modules.length;m++){ var mod=grp.modules[m];
        h += '<tr data-g="'+g+'" class="'+hg.trim()+'"><td class="mod"><span class="mnom">'
          + (mod.desc ? '<button type="button" class="expl" data-expl="'+esc(mod.key)+'" aria-expanded="false" title="${T("Ce que ce droit ouvre")}">?</button>' : '')
          /* ⚠ LE SIGNE PASSE PAR LA CLASSE ic — la regle du depot : un
             pictogramme nu reste sombre sur fond sombre et blanc sur fond
             clair. La classe chaud ne porte que la teinte ; ic porte la
             correction de luminosite. */
          + '<span>'+esc(mod.label)+(mod.sensible?'<span class="chaud" title="${T("Droit sensible")}"><span class="ic">⚠</span></span>':'')+'</span></span></td>';
        for (var a2=0;a2<acts.length;a2++){ var act=acts[a2];
          if (mod.actions.indexOf(act)<0){ h += '<td style="color:var(--tx3)">—</td>'; continue; }
          var key = mod.key+':'+act;
          /* ⚠ LA MATRICE DES DROITS EST LE PIRE ENDROIT POUR UNE CASE SANS NOM.
             Le module est dans la premiere cellule, l action dans l en-tete de
             colonne : a l oeil, tout est dit. En tabulant, le lecteur d ecran
             annonce << case a cocher, cochee >> et rien d autre — on accorde ou
             on retire un droit SANS SAVOIR LEQUEL. Le nom se compose des deux. */
          h += '<td><input type="checkbox" data-perm="'+esc(key)+'" '
            + 'aria-label="'+esc((mod.label||mod.key)+' — '+(lbls[act]||act))+'" '
            + (eff.indexOf(key)>=0?'checked':'')+'></td>';
        }
        h += '</tr>';
        if (mod.desc) h += '<tr class="aide'+hg+'" data-g="'+g+'" data-aide="'+esc(mod.key)+'" hidden><td colspan="'+(acts.length+1)+'">'+riche(mod.desc)+'</td></tr>';
      }
    }
    return h + '</tbody></table>';
  }

  function cablerExpl(racine){
    // Les sous-onglets de groupe : on montre et on cache, sans redessiner (les cases restent).
    var gs = racine.querySelectorAll('[data-pgrp]');
    for (var k=0;k<gs.length;k++) gs[k].onclick=function(){
      PGRP = Number(this.getAttribute('data-pgrp')) || 0;
      var tb = racine.querySelectorAll('[data-pgrp]');
      for (var i3=0;i3<tb.length;i3++) tb[i3].className = (Number(tb[i3].getAttribute('data-pgrp'))===PGRP)?'on':'';
      var rs = racine.querySelectorAll('.permtb tr[data-g]');
      for (var j3=0;j3<rs.length;j3++) rs[j3].classList.toggle('horsgrp', Number(rs[j3].getAttribute('data-g'))!==PGRP);
    };
    var bs = racine.querySelectorAll('[data-expl]');
    for (var i=0;i<bs.length;i++) bs[i].onclick=function(){
      var k=this.getAttribute('data-expl');
      var l=racine.querySelector('[data-aide="'+k+'"]');
      if (!l) return;
      var ouvert = !l.hidden;
      l.hidden = ouvert;
      this.className = 'expl' + (ouvert?'':' on');
      this.setAttribute('aria-expanded', ouvert?'false':'true');
    };
  }

  /* ══ LES CARTES DE ROLE ═══════════════════════════════════════════════════ */
  function cartesRoles(roles, choisi){
    var h = '<div class="roles">';
    for (var i=0;i<roles.length;i++){ var r=roles[i];
      var n = (r.permissions||[]).length;
      h += '<button type="button" class="rcarte'+(choisi===r.key?' on':'')+'" data-role="'+esc(r.key)+'">'
        + '<span class="rh"><span class="rico" style="background:'+esc(r.color||'#334155')+'22;color:'+esc(r.color||'var(--tx2)')+'">'+esc(r.icon||'•')+'</span>'
        + '<span class="rnom">'+esc(r.label)+'</span><span class="coche">✓</span></span>'
        + '<span class="rdesc">'+riche(r.desc||'')+'</span>'
        + '<span class="rn">'+n+'${T(" droits accordés par défaut")}</span>'
        + '</button>';
    }
    return h + '</div>';
  }

  /* ══════════════════════════════════════════════════════════════════════════
   * L ASSISTANT DE CREATION (2026-09-13)
   * ══════════════════════════════════════════════════════════════════════════
   * ⚠⚠ IL NE SERT QU A LA CREATION. Modifier, c est revenir sur UN point precis :
   * imposer cinq etapes pour changer une case serait une punition. La
   * modification garde ses onglets.
   * ⚠ L ETAT DE LA SAISIE VIT DANS UNE VARIABLE, PAS DANS LE DOM. On passe d une etape a
   * l autre en redessinant ; si la saisie vivait dans les champs, chaque pas en
   * arriere effacerait ce qu on vient d ecrire.
   */
  var A = null;

  function etapesAssistant(){
    /* ⚠ LE MODE SIMPLE SAUTE L ETAPE DES DROITS — pas parce qu elle serait trop
       difficile, mais parce que le ROLE y a deja repondu. La montrer quand meme,
       vide de decision, apprendrait a la survoler. */
    var e = [
      ['qui',   '${T("Identité")}'],
      ['role',  '${T("Rôle")}'],
      ['acces', '${T("Sécurité")}']
    ];
    if (MODE === 'avance') e.push(['droits', '${T("Droits")}']);
    e.push(['fin', '${T("Récapitulatif")}']);
    return e;
  }

  /* (2026-12-03, sa demande : « refait cela en natif ») L ASSISTANT « CREER UN ACCES » ET L EDITEUR DE COMPTE
     S OUVRENT DANS UNE VRAIE FENETRE (szBoite, socle — src/boite-native.js) au lieu d une boite dessinee par-dessus
     la liste. La fenetre fille est cette meme page, en mode « boite seule » : l assistant garde TOUT son code
     (etapes, droits, recapitulatif, mot de passe temporaire). Ses calques portent alors aussi « voile » : c est
     la marque que la fille surveille ; quand le dernier se ferme (y compris le mot de passe temporaire), la
     fenetre se ferme et la liste se relit. Sans pont natif (bancs, site), la boite s ouvre ici comme avant. */
  function ouvrirAssistantNatif(){
    szBoite('creer', null, ouvrirAssistant, '${T("Créer un accès")}').then(function(r){ if (r) recharger(); });
  }
  function ouvrirEditeurNatif(id, onglet){
    szBoite('compte', { id: String(id||''), onglet: onglet||'' }, function(){ ouvrirEditeurCompte(id, onglet); }, '${T("Compte du personnel")}')
      .then(function(r){ if (r) recharger(); });
  }
  function ouvrirAssistant(){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Ouverture…")}');
    appeler('securite:form',['']).then(function(r){ OCCUPE=false;
      if (!r||!r.ok){ dire('${T("Échec : ")}'+expliquer(r), 'err'); return; }
      dire('');
      var roles = r.roles||[];
      var defaut = 'admin';
      for (var i=0;i<roles.length;i++) if (roles[i].key==='lecture') defaut = 'lecture';
      /* ⚠⚠ LE ROLE PROPOSE EST LE PLUS ETROIT DISPONIBLE, jamais << Administrateur >>.
         Un assistant qui pre-coche le role le plus puissant fait passer tout le
         monde par la : on clique << Suivant >> trois fois et l on vient d ouvrir
         la boutique entiere a un stagiaire. Le defaut doit couter a elargir, pas
         a restreindre. */
      A = { F: r, etape: 0, role: defaut, perms: null,
            first:'', last:'', username:'', email:'', pw:'',
            active:true, reqmfa:true, exempt:false, employe:false, q1:'', a1:'', q2:'', a2:'' };
      dessinerAssistant();
    });
  }
  function fermerAssistant(){ szPleinReinit(); A=null; var s=document.getElementById('sur-a'); if (s) s.remove(); }

  function permsDuRole(cle){
    var roles = (A.F.roles)||[];
    for (var i=0;i<roles.length;i++) if (roles[i].key===cle) return (roles[i].permissions||[]).slice();
    return [];
  }
  function permsCourantes(){ return A.perms ? A.perms.slice() : permsDuRole(A.role); }
  function roleCourant(){
    var roles=(A.F.roles)||[];
    for (var i=0;i<roles.length;i++) if (roles[i].key===A.role) return roles[i];
    return null;
  }

  /* ⚠ LES DROITS SENSIBLES SE COMPTENT ET SE NOMMENT AU RECAPITULATIF. C est la
     seule etape ou l on relit, et la seule occasion de voir qu un << Commis >>
     vient d heriter des cles de paiement. */
  function sensiblesDe(perms){
    var out=[], model=(A.F.permModel)||[];
    for (var g=0;g<model.length;g++) for (var m=0;m<model[g].modules.length;m++){
      var mod=model[g].modules[m];
      if (!mod.sensible) continue;
      for (var p=0;p<perms.length;p++) if (perms[p].indexOf(mod.key+':')===0){ out.push(mod.label); break; }
    }
    return out;
  }

  /* (2026-12-03, sa demande : « me refaire completement la fiche de creation plus beau … le mode assistant
     c est pas trop pratique ») LA FICHE D UNE SEULE PAGE. Plus d etapes a franchir : les sections (Identite,
     Role, Securite, et Droits en mode avance) sont toutes visibles, numerotees, dans une colonne ; a droite, le
     RECAPITULATIF suit la saisie en direct (droits sensibles compris) et porte « Creer le compte », toujours a
     portee. Rien n est retire : memes champs, memes identifiants, meme validation (validerEtape), meme creation
     (creerDepuisAssistant), meme matrice et memes questions de secours en mode avance.
     ⚠ volDe(cle) est l ANCIEN contenu de chaque etape, tel quel : une section = un ancien pas. */
  function volDe(cle){
    var perms = permsCourantes();
    var vol = '';
    if (cle === 'qui') {
      vol = '<p class="aideOng">${T("Qui est cette personne. Le <b>nom d’utilisateur</b> lui sert à se connecter ; le courriel reçoit l’invitation et les avis de sécurité.")}</p>'
        + '<div class="cols2">'
        + '<label class="champ"><span class="lbl">${T("Prénom")} <span class="req">*</span></span><input class="t" id="a-first" maxlength="60" autocomplete="off" required aria-required="true" value="'+esc(A.first)+'"></label>'
        + '<label class="champ"><span class="lbl">${T("Nom")} <span class="req">*</span></span><input class="t" id="a-last" maxlength="60" autocomplete="off" required aria-required="true" value="'+esc(A.last)+'"></label>'
        + '<label class="champ"><span class="lbl">${T("Nom d’utilisateur")} <span class="req">*</span></span><input class="t" id="a-username" value="'+esc(A.username)+'" placeholder="${T("ex : marie_b")}">'
        + '<span class="sub">${T("Minuscules, chiffres, tiret et soulignement.")}</span></label>'
        + '<label class="champ"><span class="lbl">${T("Courriel")} <span class="req">*</span></span>'
        + '<input class="t" type="email" id="a-email" value="'+esc(A.email)+'">'
        + '<span class="sub">${T("Il ne pourra plus être modifié après la création.")}</span></label>'
        + '</div>';
    } else if (cle === 'role') {
      var rc = roleCourant();
      vol = '<p class="aideOng">${T("Le rôle décrit le <b>métier</b> de la personne et coche les droits qui vont avec. C’est la seule question à laquelle il faut répondre neuf fois sur dix.")}</p>'
        + cartesRoles(A.F.roles||[], A.role)
        + (rc ? '<div class="note" style="margin-top:1rem"><b>'+esc(rc.label)+'</b> — '+riche(rc.desc||'')+'</div>' : '')
        + (MODE==='simple'
            ? '<div class="note">${T("En mode <b>simple</b>, le rôle décide seul. Passez en <b>avancé</b> (en haut à droite) pour ajouter ou retirer un droit précis.")}</div>'
            : '');
    } else if (cle === 'acces') {
      vol = '<p class="aideOng">${T("Comment cette personne prouve son identité, et si son compte est utilisable dès maintenant.")}</p>'
        + '<label class="champ"><span class="lbl">${T("Mot de passe")}</span>'
        + '<input class="t" type="password" id="a-pw" autocomplete="new-password" value="'+esc(A.pw)+'" placeholder="${T("laisser vide = généré et envoyé par courriel")}">'
        + '<span class="sub">${T("Vide : un mot de passe temporaire est créé et envoyé au courriel indiqué.")}</span></label>'
        + '<label class="case"><input type="checkbox" id="a-active" '+(A.active?'checked':'')+'>'
        + '<span>${T("Compte actif")}<span class="quoi">${T("Décoché, la personne ne peut plus se connecter — sans que le compte ni son historique soient supprimés.")}</span></span></label>'
        + '<label class="case"><input type="checkbox" id="a-reqmfa" '+(A.reqmfa?'checked':'')+'>'
        + '<span>${T("Exiger la configuration MFA à la 1<sup>re</sup> connexion")}<span class="quoi">${T("Elle devra lier une application d’authentification avant d’accéder à l’administration.")}</span></span></label>'
        + '<label class="case"><input type="checkbox" id="a-employe" '+(A.employe?'checked':'')+'>'
        + '<span>${T("Donner accès au portail des employés")}<span class="quoi">${T("Coché, la personne devient un employé : horaire, paie et portail RH. Décoché, c’est un compte de l’administration seulement ; le module Employés peut l’ajouter plus tard.")}</span></span></label>'
        + '<label class="case"><input type="checkbox" id="a-exempt" '+(A.exempt?'checked':'')+'>'
        + '<span>${T("Exempté de MFA")}<span class="quoi">${T("À réserver aux cas où le second facteur est impossible : c’est un rempart en moins.")}</span></span></label>'
        + (MODE==='avance' ? questionsHtml('a') : '');
    } else if (cle === 'droits') {
      var rc2 = roleCourant();
      vol = '<p class="aideOng">${T("Les droits cochés par le rôle, et ce que vous en changez. Le <b>?</b> devant un module explique ce qu’il ouvre.")}</p>'
        + '<div class="note"><b>'+esc(rc2?rc2.label:'')+'</b> — '
        + perms.length+'${T(" droits cochés")}'
        + ' <button type="button" class="mini" id="a-replacer">${T("Replacer sur le rôle")}</button></div>'
        + '<div id="a-perms">'+permMatrice(A.F, perms)+'</div>';
    } else {
      var rc3 = roleCourant();
      var sens = sensiblesDe(perms);
      var nomComplet = ((A.first||'')+' '+(A.last||'')).trim();
      vol = '<p class="aideOng">${T("Relisez avant de créer. C’est la seule étape où l’on voit d’un coup ce que ce compte pourra faire.")}</p>'
        + '<dl class="recap">'
        + '<dt>${T("Personne")}</dt><dd>'+esc(nomComplet||'—')+(A.username?' <span class="pill role">@'+esc(A.username)+'</span>':'')+'</dd>'
        + '<dt>${T("Courriel")}</dt><dd>'+esc(A.email||'—')+'</dd>'
        + '<dt>${T("Rôle")}</dt><dd>'+esc(rc3?((rc3.icon||'')+' '+rc3.label):'—')+'</dd>'
        + '<dt>${T("Droits")}</dt><dd>'+perms.length+'${T(" droits")}'
        + (A.perms ? '${T(" (modifiés à la main)")}' : '${T(" (ceux du rôle)")}')+'</dd>'
        + '<dt>${T("Mot de passe")}</dt><dd>'+(A.pw?'${T("Choisi ici")}':'${T("Généré et envoyé par courriel")}')+'</dd>'
        + '<dt>${T("État")}</dt><dd>'+(A.active?'${T("Actif dès la création")}':'${T("Créé désactivé")}')+'</dd>'
        + '<dt>${T("Employé")}</dt><dd>'+(A.employe?'${T("Oui — horaire, paie et portail des employés")}':'${T("Non — administration seulement")}')+'</dd>'
        + '<dt>MFA</dt><dd>'+(A.exempt?'${T("Exempté — un rempart en moins")}':(A.reqmfa?'${T("Exigé à la 1re connexion")}':'${T("Facultatif")}'))+'</dd>'
        + '</dl>'
        + (sens.length ? '<div class="sens"><b>${T("Ce compte recevra des droits sensibles :")}</b><ul><li>'
            + sens.map(esc).join('</li><li>')+'</li></ul></div>' : '');
    }

    return vol;
  }
  function sectionsFiche(){
    return etapesAssistant().filter(function(e){ return e[0] !== 'fin'; });
  }
  function lireTout(){
    if (!A) return;
    lireEtape('qui'); lireEtape('acces');
    // la matrice n existe qu en mode avance : sans elle, ne rien lire (sinon « aucun droit » serait retenu)
    if (document.getElementById('a-perms')) lireEtape('droits');
  }
  /* (2026-12-03, sa demande : « ajuste la hauteur ici », 2e fois) LE CADRE DES DROITS SENSIBLES NE PEUT PLUS
     DEBORDER : au-dela de RECAP_MAX pastilles, les autres se replient derriere « + N autres » (un clic les montre,
     « Reduire » les replie). La liste complete reste dans le DOM : rien n est perdu. */
  var RECAP_MAX = 8, RECAP_TOUT = false;
  function recapHtml(){
    var r = volDe('fin');
    r = r.replace(/^<p class="aideOng">[\\s\\S]*?<\\/p>/, '');
    var n = (r.match(/<li>/g) || []).length, k = 0;
    if (n > RECAP_MAX) {
      r = r.replace(/<li>/g, function(){ k++; return k > RECAP_MAX ? '<li class="sup">' : '<li>'; });
      r = r.replace('<div class="sens">', '<div class="sens' + (RECAP_TOUT ? ' tout' : '') + '">');
      r = r.replace('</ul></div>', '<li class="sens-plus"><button type="button" data-sens-tout>'
        + (RECAP_TOUT ? '${T("Réduire")}' : '+ ' + (n - RECAP_MAX) + '${T(" autres")}') + '</button></li></ul></div>');
    }
    return r;
  }
  function majRecap(){
    var z = document.getElementById('fa-recap'); if (!z || !A) return;
    lireTout(); z.innerHTML = recapHtml();
  }

  function dessinerAssistant(){
    var secs = sectionsFiche();
    var sur=document.getElementById('sur-a');
    var neuf = !sur;
    var defile = 0;
    if (!neuf){ var vieux = sur.querySelector('.fa-form'); if (vieux) defile = vieux.scrollTop; }
    if (neuf){ sur=document.createElement('div'); sur.className='sur'+(window.__szBoite?' voile':''); sur.id='sur-a'; }
    var h = '<div class="boite fa">'
      + '<div class="fa-tete"><div class="fa-t"><h3>${T("Nouvel accès")}</h3>'
      + '<p>${T("Remplissez la fiche : le récapitulatif à droite se met à jour à mesure.")}</p></div>'
      + '<div class="fa-outils">'
      + '<div class="mode">'
      + '<button data-mode="simple" class="'+(MODE==='simple'?'on':'')+'" title="${T("Le rôle décide seul")}">${T("Simple")}</button>'
      + '<button data-mode="avance" class="'+(MODE==='avance'?'on':'')+'" title="${T("Ajouter la matrice des droits et les questions de secours")}">${T("Avancé")}</button></div>'
      + '<button class="sz-btnplein" id="a-plein" title="${T("Occuper toute la fenêtre")}">${T("⛶ Plein écran")}</button>'
      + '<button class="mini fa-x" id="a-x">${T("Fermer")}</button></div></div>'
      + '<div class="fa-corps"><div class="fa-form"><div class="ferr" id="a-err"></div>';
    for (var i=0;i<secs.length;i++){
      var v = volDe(secs[i][0]);
      var aide = '', m = /^<p class="aideOng">([\\s\\S]*?)<\\/p>/.exec(v);
      if (m){ aide = m[1]; v = v.slice(m[0].length); }
      h += '<section class="fa-sec" id="fa-'+secs[i][0]+'"><div class="fa-sh"><span class="fa-n">'+(i+1)+'</span>'
        + '<div><h4>'+esc(secs[i][1])+'</h4>'+(aide?'<p>'+aide+'</p>':'')+'</div></div>'
        + '<div class="fa-sb">'+v+'</div></section>';
    }
    h += '</div><aside class="fa-cote"><div class="fa-rt">${T("Récapitulatif")}</div>'
      + '<div id="fa-recap">'+recapHtml()+'</div></aside></div>'
      + '<div class="fa-pied"><span class="fa-note">${T("Les champs marqués * sont obligatoires.")}</span>'
      + '<button class="b" id="a-annuler">${T("Annuler")}</button>'
      + '<button class="prim" id="a-suiv">${T("Créer le compte")}</button></div></div>';
    sur.innerHTML = h;
    if (neuf) document.body.appendChild(sur);
    /* Une vraie fenetre : elle prend la place d une fiche, pas d une boite de dialogue (sa demande : « plus grande »). */
    if (window.__szBoite){
      var bx = sur.querySelector('.boite.fa');
      try { bx.style.minWidth = Math.max(760, Math.min(1180, (screen.availWidth||1280) - 80)) + 'px';
            bx.style.minHeight = Math.max(560, Math.min(880, Math.round((screen.availHeight||900) * 0.88))) + 'px'; } catch (e) {}
    }
    var fz = sur.querySelector('.fa-form'); if (fz && defile) fz.scrollTop = defile;

    document.getElementById('a-x').onclick=fermerAssistant;
    document.getElementById('a-annuler').onclick=fermerAssistant;
    var bp=document.getElementById('a-plein');
    if (bp) bp.onclick=function(){ szPleinBasculer(sur.querySelector('.boite'), bp); };

    var bm=sur.querySelectorAll('[data-mode]');
    for (var m2=0;m2<bm.length;m2++) bm[m2].onclick=function(){
      lireTout(); MODE=this.getAttribute('data-mode');
      /* ⚠ REVENIR EN MODE SIMPLE NE JETTE PAS LES DROITS MODIFIES A LA MAIN (le recapitulatif le dit). */
      dessinerAssistant();
    };

    document.getElementById('a-suiv').onclick=function(){
      lireTout();
      var err = validerEtape('qui'), ou = 'qui';
      if (!err){ err = validerEtape('role'); ou = 'role'; }
      if (err){
        aerr(err);
        var sec = document.getElementById('fa-'+ou);
        if (sec){ sec.classList.add('fa-faute'); setTimeout(function(){ sec.classList.remove('fa-faute'); }, 1600); }
        var e0 = document.getElementById('a-err'); if (e0 && e0.scrollIntoView) e0.scrollIntoView({ block: 'nearest' });
        return;
      }
      aerr('');
      creerDepuisAssistant();
    };

    var un=document.getElementById('a-username');
    if (un) un.oninput=function(){ un.value=un.value.toLowerCase().replace(/[^a-z0-9_-]/g,''); };
    var rcs=sur.querySelectorAll('[data-role]');
    for (var r2=0;r2<rcs.length;r2++) rcs[r2].onclick=function(){
      lireTout();
      A.role=this.getAttribute('data-role');
      /* ⚠⚠ CHANGER DE ROLE REPLACE LES DROITS SUR CEUX DU ROLE (voir l ancien assistant). */
      A.perms=null;
      dessinerAssistant();
    };
    if (document.getElementById('a-perms')) {
      cablerExpl(sur);
      var rp=document.getElementById('a-replacer');
      if (rp) rp.onclick=function(){ lireTout(); A.perms=null; dessinerAssistant(); dire('${T("Droits replacés sur ceux du rôle.")}', 'att'); };
    }
    // le recapitulatif suit la saisie
    var fo = sur.querySelector('.fa-form');
    if (fo){ fo.addEventListener('input', majRecap); fo.addEventListener('change', majRecap); }
    var rz = document.getElementById('fa-recap');
    if (rz) rz.addEventListener('click', function(ev){
      if (ev.target.closest && ev.target.closest('[data-sens-tout]')) { RECAP_TOUT = !RECAP_TOUT; majRecap(); }
    });
  }

  function questionsHtml(p){
    var qs = (A ? A.F.questions : []) || [];
    var opts=function(sel){ var o='<option value="">${T("— Choisir —")}</option>';
      for (var i=0;i<qs.length;i++) o+='<option value="'+esc(qs[i])+'"'+(sel===qs[i]?' selected':'')+'>'+esc(qs[i])+'</option>'; return o; };
    return '<div class="note" style="margin-top:1.1rem">${T("<b>Questions de secours</b> — elles servent à rouvrir le compte si le mot de passe est perdu. Facultatives, mais sans elles la seule issue est de recréer le compte.")}</div>'
      + '<div class="cols2">'
      + '<label class="champ"><span class="lbl">${T("Question 1")}</span><select class="t" id="'+p+'-q1">'+opts(A.q1)+'</select></label>'
      + '<label class="champ"><span class="lbl">${T("Réponse 1")}</span><input class="t" id="'+p+'-a1" autocomplete="off" value="'+esc(A.a1)+'"></label>'
      + '<label class="champ"><span class="lbl">${T("Question 2")}</span><select class="t" id="'+p+'-q2">'+opts(A.q2)+'</select></label>'
      + '<label class="champ"><span class="lbl">${T("Réponse 2")}</span><input class="t" id="'+p+'-a2" autocomplete="off" value="'+esc(A.a2)+'"></label>'
      + '</div>';
  }

  /* ⚠ ON LIT LES CHAMPS AVANT CHAQUE PAS, dans les DEUX sens. Ne lire qu en
     avancant perdrait la saisie de celui qui recule pour corriger une faute de
     frappe — c est le geste le plus frequent d un assistant. */
  function lireEtape(cle){
    if (!A) return;
    if (cle === 'qui'){
      A.first=txv('a-first'); A.last=txv('a-last');
      A.username=txv('a-username'); A.email=txv('a-email');
    } else if (cle === 'acces'){
      A.pw=txv('a-pw'); A.active=chkv('a-active');
      A.reqmfa=chkv('a-reqmfa'); A.exempt=chkv('a-exempt'); A.employe=chkv('a-employe');
      if (document.getElementById('a-q1')){ A.q1=txv('a-q1'); A.a1=txv('a-a1'); A.q2=txv('a-q2'); A.a2=txv('a-a2'); }
    } else if (cle === 'droits'){
      var p=[], cbs=document.querySelectorAll('#a-perms [data-perm]');
      for (var i=0;i<cbs.length;i++) if (cbs[i].checked) p.push(cbs[i].getAttribute('data-perm'));
      /* ⚠ ON NE RETIENT << MODIFIE A LA MAIN >> QUE SI CA DIFFERE VRAIMENT du
         role. Sinon le recapitulatif annoncerait une personnalisation a
         quelqu un qui n a fait que regarder la matrice. */
      var base = permsDuRole(A.role);
      var pareil = (p.length === base.length);
      if (pareil) for (var j=0;j<p.length;j++) if (base.indexOf(p[j])<0){ pareil=false; break; }
      A.perms = pareil ? null : p;
    }
  }

  function validerEtape(cle){
    if (cle === 'qui'){
      /* (2026-10-25, audit) Les memes exigences que le serveur (Staff.secCompteEcrireCoeur) :
         sinon l echec n arrivait qu a « Créer le compte », trois etapes plus loin. */
      if (!String(A.first||'').trim()) return '${T("Le prénom est obligatoire.")}';
      if (!String(A.last||'').trim()) return '${T("Le nom est obligatoire.")}';
      if (!/^[a-z0-9_-]{2,30}$/.test(String(A.username||'').trim().toLowerCase())) return '${T("Nom d’utilisateur invalide : de 2 à 30 caractères (minuscules, chiffres, tiret ou soulignement).")}';
      if (!A.email.trim()) return '${T("Le courriel est obligatoire.")}';
      if (A.email.indexOf('@') < 1) return '${T("Ce courriel ne ressemble pas à une adresse.")}';
    }
    if (cle === 'role' && !A.role) return '${T("Choisissez un rôle.")}';
    return '';
  }
  function aerr(msg){
    var e=document.getElementById('a-err');
    if (e){ e.textContent=msg||''; e.style.display=msg?'block':'none'; }
    if (msg) dire('');
  }

  function creerDepuisAssistant(){
    if (OCCUPE) return;
    var d = {
      firstName: A.first.trim(), lastName: A.last.trim(),
      username: A.username.trim(), email: A.email.trim(),
      password: A.pw, role: A.role,
      active: A.active, requireMfaSetup: A.reqmfa, mfaExempt: A.exempt, employe: !!A.employe,
      perms: permsCourantes(),
      securityQ1: A.q1.trim(), securityA1: A.a1.trim(),
      securityQ2: A.q2.trim(), securityA2: A.a2.trim()
    };
    OCCUPE=true; dire('${T("Création du compte…")}');
    appeler('securite:compte:ecrire',['', d]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){
        fermerAssistant();
        var msg = '${T("Compte créé.")}' + (r.courrielEnvoye
          ? '${T(" Courriel d’accueil envoyé à ")}'+(r.courriel||'')+'.'
          : '${T(" (courriel non envoyé).")}')
          + (r.employeEchec ? '${T(" La fiche d’employé n’a pas pu être créée : ajoutez la personne dans le module Employés.")}' : '');
        recharger(msg, 'bon');
        if (r.tempPassword) montrerMdp(r.tempPassword, r.courriel||'', !!r.courrielEnvoye, false);
      } else aerr(expliquer(r));
    });
  }

  // ── ÉDITEUR DE COMPTE (à onglets) ────────────────────────────────
  /* ⚠ UN SECOND ARGUMENT, AJOUTE LE 2026-09-14 (#110) : le clic droit propose << Gerer ses
     acces >>, qui doit ouvrir l editeur DIRECTEMENT sur les droits — sinon
     l entree ne fait pas ce qu elle annonce, elle ouvre juste une fiche.
     ⚠ ON REPLIE SUR L IDENTITE SI L ONGLET N EXISTE PAS. << Droits >> ne parait
     qu en mode AVANCE (voir la barre d onglets) : demande en mode simple, il
     laisserait un editeur sans onglet actif, donc un corps vide. Un repli vaut
     mieux qu un ecran blanc. */
  function ouvrirEditeurCompte(id, onglet){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Ouverture…")}');
    appeler('securite:form',[id||'']).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ dire('');
        // (2026-10-25, audit) L onglet s appelle « perms » (et existe dans les deux modes) :
        // « droits » ouvrait un editeur VIDE en mode avance.
        ONGED = (onglet === 'droits') ? 'perms' : 'identite';
        dessinerEditeurCompte(r); } else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }
  function fermerEditeurCompte(){ szPleinReinit(); var s=document.getElementById('sur-u'); if (s) s.remove(); }

  function dessinerEditeurCompte(F2){
    var nouv = (F2.mode!=='edit');
    var c = F2.compte||{};
    var roles = F2.roles||[];
    var roleOpts=''; for (var i=0;i<roles.length;i++) roleOpts += '<option value="'+esc(roles[i].key)+'"'+((c.role||'admin')===roles[i].key?' selected':'')+'>'+esc(roles[i].icon||'')+' '+esc(roles[i].label)+'</option>';
    var qs = F2.questions||[];
    var qOpts=function(sel){ var o='<option value="">${T("— Choisir —")}</option>'; for (var i=0;i<qs.length;i++) o+='<option value="'+esc(qs[i])+'"'+(sel===qs[i]?' selected':'')+'>'+esc(qs[i])+'</option>'; return o; };
    var ansSet = !!c.securityAnswersSet;
    var roleAct=null; for (var ra=0;ra<roles.length;ra++) if (roles[ra].key===(c.role||'admin')) roleAct=roles[ra];

    var ONG = [
      ['identite', '${T("Identité")}'],
      ['acces', '${T("Accès")}'],
      ['questions', '${T("Questions")}' + (nouv ? '' : (ansSet ? ' ✓' : ''))],
      ['perms', '${T("⚙ Permissions")}']
    ];
    var tabs = '';
    for (var t=0;t<ONG.length;t++) tabs += '<button data-ong="'+ONG[t][0]+'" class="'+(ONGED===ONG[t][0]?'on':'')+'">'+esc(ONG[t][1])+'</button>';

    var volIdentite = '<p class="aideOng">${T("Qui est cette personne. Le <b>nom d’utilisateur</b> lui sert à se connecter ; le courriel reçoit l’invitation et les avis de sécurité.")}</p>'
      + '<div class="cols2">'
      /* (2026-11-28) Le prenom et le nom sont REQUIS, a la creation comme a la modification (le serveur refuse un nom vide, nom_requis) ;
         60 caracteres chacun, le plafond du serveur (SZ_STAFF_NOM_MAX). */
      + '<label class="champ"><span class="lbl">${T("Prénom")} <span class="req">*</span></span><input class="t" id="u-first" maxlength="60" autocomplete="off" required aria-required="true" value="'+esc(c.firstName||'')+'"></label>'
      + '<label class="champ"><span class="lbl">${T("Nom")} <span class="req">*</span></span><input class="t" id="u-last" maxlength="60" autocomplete="off" required aria-required="true" value="'+esc(c.lastName||'')+'"></label>'
      + '<label class="champ"><span class="lbl">${T("Nom d’utilisateur")}</span><input class="t" id="u-username" value="'+esc(c.username||'')+'" placeholder="${T("ex : marie_b")}">'
      + '<span class="sub">${T("Minuscules, chiffres, tiret et soulignement.")}</span></label>'
      + '<label class="champ"><span class="lbl">${T("Courriel")}'+(nouv?' <span class="req">*</span>':'${T(" (non modifiable)")}')+'</span>'
      + '<input class="t" type="email" id="u-email" value="'+esc(c.email||'')+'"'+(nouv?'':' readonly style="opacity:.7"')+'></label>'
      + '</div>';

    var volAcces = '<p class="aideOng">${T("Ce que cette personne peut faire, et comment elle prouve son identité.")}</p>'
      + '<div class="cols2">'
      + '<label class="champ"><span class="lbl">${T("Rôle")}</span><select class="t" id="u-role">'+roleOpts+'</select>'
      + '<span class="sub">${T("Le rôle coche les permissions par défaut. L’onglet <b>Permissions</b> permet de s’en écarter.")}</span></label>'
      + '<label class="champ"><span class="lbl">'+(nouv?'${T("Mot de passe")}':'${T("Nouveau mot de passe")}')+'</span>'
      + '<input class="t" type="password" id="u-pw" autocomplete="new-password" placeholder="'+(nouv?'${T("laisser vide = généré et envoyé par courriel")}':'${T("laisser vide = inchangé")}')+'">'
      + '<span class="sub">'+(nouv?'${T("Vide : un mot de passe temporaire est créé et envoyé.")}':'${T("Vide : le mot de passe actuel est conservé.")}')+'</span></label>'
      + '</div>'
      /* ⚠ LA DESCRIPTION DU ROLE EST SOUS LE SELECTEUR, ET ELLE SUIT LE CHOIX.
         Un nom de role ne dit pas ce qu il ouvre — c est toute la lecon du
         decoupage du 2026-09-13. */
      + '<div class="note" id="u-roledesc">'+(roleAct?('<b>'+esc(roleAct.label)+'</b> — '+riche(roleAct.desc||'')):'')+'</div>'
      + '<label class="case"><input type="checkbox" id="u-active" '+(c.active!==false?'checked':'')+'>'
      + '<span>${T("Compte actif")}<span class="quoi">${T("Décoché, la personne ne peut plus se connecter — sans que le compte ni son historique soient supprimés.")}</span></span></label>'
      + '<label class="case"><input type="checkbox" id="u-reqmfa" '+(c.requireMfaSetup&&!c.mfaEnabled?'checked':'')+'>'
      + '<span>${T("Exiger la configuration MFA à la 1<sup>re</sup> connexion")}<span class="quoi">${T("Elle devra lier une application d’authentification avant d’accéder à l’administration.")}</span></span></label>'
      + '<label class="case"><input type="checkbox" id="u-exempt" '+(c.mfaExempt?'checked':'')+'>'
      + '<span>${T("Exempté de MFA")}<span class="quoi">${T("À réserver aux cas où le second facteur est impossible : c’est un rempart en moins.")}</span></span></label>'
      // (2026-11-28) À la CRÉATION seulement : un compte n'est employé (horaire, paie, portail RH) que sur choix.
      + (nouv ? '<label class="case"><input type="checkbox" id="u-employe">'
        + '<span>${T("Donner accès au portail des employés")}<span class="quoi">${T("Coché, la personne devient un employé : horaire, paie et portail RH. Décoché, c’est un compte de l’administration seulement ; le module Employés peut l’ajouter plus tard.")}</span></span></label>' : '');

    var volQuestions = '<div class="note">${T("<b>Questions de secours</b> — elles servent à rouvrir le compte si le mot de passe est perdu. Facultatives, mais sans elles la seule issue est de recréer le compte.")}</div>'
      + '<div class="cols2">'
      + '<label class="champ"><span class="lbl">${T("Question 1")}</span><select class="t" id="u-q1">'+qOpts(c.securityQ1||'')+'</select></label>'
      + '<label class="champ"><span class="lbl">${T("Réponse 1")}</span><input class="t" id="u-a1" autocomplete="off" placeholder="'+(ansSet?'${T("Inchangée")}':'${T("Réponse")}')+'"></label>'
      + '<label class="champ"><span class="lbl">${T("Question 2")}</span><select class="t" id="u-q2">'+qOpts(c.securityQ2||'')+'</select></label>'
      + '<label class="champ"><span class="lbl">${T("Réponse 2")}</span><input class="t" id="u-a2" autocomplete="off" placeholder="'+(ansSet?'${T("Inchangée")}':'${T("Réponse")}')+'"></label>'
      + '</div>';

    /* ⚠ LE SIGNE EST POSE DANS UN TROU, pas ecrit dans la phrase. Il doit
       passer par la classe ic (sans quoi il reste sombre sur fond sombre), et
       la phrase doit rester ENTIERE pour la traduction — la couper en deux
       fragments donnerait deux morceaux qui ne veulent rien dire seuls. */
    var volPerms = '<p class="aideOng">'
      + '${T("Le <b>?</b> devant un module explique ce que le droit ouvre. Le signe {0} marque ce qui coûte cher si on se trompe.")}'
        .split('{0}').join('<span class="ic">⚠</span>') + '</p>'
      + '<div id="u-perms">'+permMatrice(F2, (c&&c.effectivePerms)||[])+'</div>';

    var sur=document.createElement('div'); sur.className='sur'+(window.__szBoite?' voile':''); sur.id='sur-u';
    sur.innerHTML = '<div class="boite large">'
      + '<div class="tt"><h3>'+(nouv?'${T("＋ Créer un accès")}':esc(((c.firstName||'')+' '+(c.lastName||'')).trim()||c.email||'${T("Compte")}'))+'</h3>'
      + '<div><button class="sz-btnplein" id="u-plein" title="${T("Occuper toute la fenêtre")}">${T("⛶ Plein écran")}</button>'
      + '<button class="mini" id="u-x">${T("Fermer")}</button></div></div>'
      + '<div class="ongEd" id="u-ong">'+tabs+'</div>'
      + '<div class="liste">'
      + '<div class="ferr" id="u-err"></div>'
      + '<div class="vol'+(ONGED==='identite'?' on':'')+'" data-vol="identite">'+volIdentite+'</div>'
      + '<div class="vol'+(ONGED==='acces'?' on':'')+'" data-vol="acces">'+volAcces+'</div>'
      + '<div class="vol'+(ONGED==='questions'?' on':'')+'" data-vol="questions">'+volQuestions+'</div>'
      + '<div class="vol'+(ONGED==='perms'?' on':'')+'" data-vol="perms">'+volPerms+'</div>'
      + '</div>'
      + '<div class="tt" style="justify-content:flex-end;gap:.5rem;border-bottom:0;border-top:1px solid var(--v08)">'
      + '<button class="b" id="u-annuler">${T("Annuler")}</button>'
      + '<button class="prim" id="u-enr">'+(nouv?'${T("Créer le compte")}':'${T("Enregistrer")}')+'</button></div></div>';
    document.body.appendChild(sur);

    document.getElementById('u-x').onclick=fermerEditeurCompte;
    document.getElementById('u-annuler').onclick=fermerEditeurCompte;
    document.getElementById('u-enr').onclick=function(){ enregistrerCompte(nouv?'':(c.id||'')); };
    var bp=document.getElementById('u-plein');
    if (bp) bp.onclick=function(){ szPleinBasculer(sur.querySelector('.boite'), bp); };
    cablerExpl(sur);

    /* ⚠ ON NE REDESSINE PAS L EDITEUR EN CHANGEANT D ONGLET : on montre et on
       cache. Le redessiner perdrait tout ce qui est saisi et non encore
       enregistre — quatre onglets, donc quatre occasions de tout perdre. */
    var bs=sur.querySelectorAll('#u-ong button');
    for (var b2=0;b2<bs.length;b2++) bs[b2].onclick=function(){
      ONGED=this.getAttribute('data-ong');
      var tous=sur.querySelectorAll('#u-ong button');
      for (var i2=0;i2<tous.length;i2++) tous[i2].className = (tous[i2].getAttribute('data-ong')===ONGED)?'on':'';
      var vols=sur.querySelectorAll('[data-vol]');
      for (var j2=0;j2<vols.length;j2++) vols[j2].className = 'vol' + (vols[j2].getAttribute('data-vol')===ONGED?' on':'');
    };

    var un=document.getElementById('u-username'); if (un) un.oninput=function(){ un.value=un.value.toLowerCase().replace(/[^a-z0-9_-]/g,''); };
    var rs=document.getElementById('u-role'); if (rs) rs.onchange=function(){
      var role=rs.value, def=null; for (var i3=0;i3<roles.length;i3++) if (roles[i3].key===role) def=roles[i3];
      var perms=(def&&def.permissions)||[];
      var cbs=document.querySelectorAll('#u-perms [data-perm]');
      for (var j3=0;j3<cbs.length;j3++) cbs[j3].checked = perms.indexOf(cbs[j3].getAttribute('data-perm'))>=0;
      var zd=document.getElementById('u-roledesc');
      if (zd) zd.innerHTML = def ? ('<b>'+esc(def.label)+'</b> — '+riche(def.desc||'')) : '';
      dire('${T("Permissions replacées sur celles du rôle.")}', 'att');
    };
  }

  /* ⚠ L ERREUR RAMENE SUR L ONGLET CONCERNE. Afficher « courriel invalide »
     pendant que l on regarde les permissions laisse chercher le champ fautif. */
  /* ⚠ ET L ENCADRE EFFACE LA LIGNE DU PIED — voir profil.js, meme defaut :
     le meme texte etait ecrit dans l encadre ET dans le pied, donc lu deux
     fois. Ici il paraissait meme TROIS fois : l editeur est une surcouche, et
     szDire y recopie aussi son message. */
  function ferr(msg, ong){
    var e=document.getElementById('u-err');
    if (e){ e.textContent=msg||''; e.style.display=msg?'block':'none'; }
    if (msg) dire('');
    if (!ong) return;
    var b=document.querySelector('#u-ong button[data-ong="'+ong+'"]'); if (b) b.click();
  }

  function enregistrerCompte(id){
    if (OCCUPE) return;
    var perms=[]; var cbs=document.querySelectorAll('#u-perms [data-perm]');
    for (var i=0;i<cbs.length;i++) if (cbs[i].checked) perms.push(cbs[i].getAttribute('data-perm'));
    var d = {
      firstName: txv('u-first').trim(), lastName: txv('u-last').trim(),
      username: txv('u-username').trim(), email: txv('u-email').trim(),
      password: txv('u-pw'), role: txv('u-role'),
      active: chkv('u-active'), requireMfaSetup: chkv('u-reqmfa'), mfaExempt: chkv('u-exempt'), employe: !id && chkv('u-employe'),
      perms: perms,
      securityQ1: txv('u-q1').trim(), securityA1: txv('u-a1').trim(),
      securityQ2: txv('u-q2').trim(), securityA2: txv('u-a2').trim()
    };
    if (!d.firstName) { ferr('${T("Le prénom est obligatoire.")}', 'identite'); return; }
    if (!d.lastName) { ferr('${T("Le nom est obligatoire.")}', 'identite'); return; }
    if (!d.email) { ferr('${T("Le courriel est obligatoire.")}', 'identite'); return; }
    OCCUPE=true; dire('${T("Enregistrement…")}');
    appeler('securite:compte:ecrire',[id||'', d]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){
        fermerEditeurCompte();
        var msg = (r.mode==='create')
          ? ('${T("Compte créé.")}' + (r.courrielEnvoye ? '${T(" Courriel d’accueil envoyé à ")}'+(r.courriel||'')+'.' : '${T(" (courriel non envoyé).")}')
            + (r.employeEchec ? '${T(" La fiche d’employé n’a pas pu être créée : ajoutez la personne dans le module Employés.")}' : ''))
          : '${T("Compte modifié.")}';
        recharger(msg, 'bon');
        if (r.mode==='create' && r.tempPassword) montrerMdp(r.tempPassword, r.courriel||'', !!r.courrielEnvoye, false);
      } else ferr(expliquer(r), 'identite');
    });
  }
  function supprimerCompte(id){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Suppression…")}');
    appeler('securite:compte:supprimer',[id]).then(function(r){ OCCUPE=false;
      if (r&&r.ok) recharger('${T("Compte supprimé.")}', 'bon'); else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }
  function inviterCompte(id){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Envoi de l’invitation…")}');
    appeler('securite:compte:invitation',[id]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){
        dire('${T("Invitation renvoyée à ")}'+(r.email||'')+'.', 'bon');
        if (r.tempPassword) montrerMdp(r.tempPassword, r.email||'', true, true);
      } else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }

  /* ⚠ LE MOT DE PASSE TEMPORAIRE N'EST PLUS DANS LE COURRIEL (sa demande du 2026-10-06).
     Un courriel se transfère, se relit sur un téléphone perdu, dort dans une boîte des
     années : il ne portait plus que le nom d'utilisateur. Le mot de passe se lit ICI,
     une seule fois, et se remet de vive voix ou par texto. Avant, cette fenêtre ne le
     montrait que si le courriel avait échoué — il fallait donc la changer en même temps
     que le courriel, sinon plus personne ne l'aurait connu. */
  function montrerMdp(mdp, courriel, envoye, renvoi){
    var vieux=document.getElementById('sur-mdp'); if (vieux) vieux.remove();
    var sur=document.createElement('div'); sur.className='sur'+(window.__szBoite?' voile':''); sur.id='sur-mdp';
    sur.innerHTML='<div class="boite" style="max-width:500px"><div class="tt"><h3><span class="ic">🔑</span> '
      + (renvoi?'${T("Nouveau mot de passe temporaire")}':'${T("Mot de passe temporaire")}')+'</h3><button class="mini" id="mdp-x">${T("Fermer")}</button></div>'
      + '<div class="liste">'
      + '<div class="note">'+(envoye
          ? '${T("Le courriel envoyé à ")}'+esc(courriel)+'${T(" contient un lien sécurisé vers ce mot de passe (chiffré, une seule lecture, 24 heures, après confirmation de son adresse). Il s’affiche aussi ici.")}'
          : '${T("Aucun courriel n’est parti : remettez ce mot de passe en personne, par téléphone ou par texto.")}')+'</div>'
      + '<label for="mdp-val" style="display:block;margin:12px 0 6px;color:var(--tx2)">${T("Mot de passe temporaire :")}</label>'
      + '<div style="display:flex;gap:8px"><input id="mdp-val" readonly value="'+esc(mdp)+'" style="flex:1;font-family:Consolas,monospace;font-size:18px;letter-spacing:.06em" aria-label="${T("Mot de passe temporaire")}">'
      + '<button class="b" id="mdp-copier">${T("Copier")}</button></div>'
      + '<p style="margin:10px 0 0;color:var(--tx2);font-size:12.5px">${T("Valide 24 heures. Il devra être changé à la première connexion. Il ne sera plus affiché après la fermeture de cette boîte.")}</p>'
      + '</div></div>';
    document.body.appendChild(sur);
    var fermer=function(){ var x=document.getElementById('sur-mdp'); if (x) x.remove(); };
    document.getElementById('mdp-x').onclick=fermer;
    var cp=document.getElementById('mdp-copier');
    cp.onclick=function(){
      var i=document.getElementById('mdp-val'); i.focus(); i.select();
      // execCommand ET NON navigator.clipboard : la fenêtre est chargée en data:, pas un contexte sécurisé.
      var fait=false; try { fait=document.execCommand('copy'); } catch (e) { fait=false; }
      cp.textContent = fait ? '${T("✓ Copié")}' : '${T("Ctrl+C pour copier")}';
    };
    cp.focus();
  }

  // ── MFA — activation TOTP / exemption / désactivation ────────────
  function ouvrirMfa(id){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Lecture MFA…")}');
    appeler('securite:mfa:etat',[id]).then(function(r){ OCCUPE=false;
      if (!r||!r.ok){ dire('${T("Échec : ")}'+expliquer(r), 'err'); return; }
      if (r.mfaEnabled){ dire(''); dessinerMfaGerer(id, r); }
      else { OCCUPE=true; dire('${T("Préparation de la liaison…")}');
        appeler('securite:mfa:init',[id]).then(function(r2){ OCCUPE=false;
          if (r2&&r2.ok){ dire(''); dessinerMfaSetup(id, r2); } else dire('${T("Échec : ")}'+expliquer(r2), 'err'); }); }
    });
  }
  function fermerMfa(){ szPleinReinit(); var s=document.getElementById('sur-mfa'); if (s) s.remove(); }
  function dessinerMfaGerer(id, e){
    var sur=document.createElement('div'); sur.className='sur'+(window.__szBoite?' voile':''); sur.id='sur-mfa';
    sur.innerHTML='<div class="boite" style="max-width:520px"><div class="tt"><h3><span class="ic">🔐</span> MFA — '+esc(e.nom||'')+'</h3><button class="mini" id="m-x">${T("Fermer")}</button></div>'
      + '<div class="liste">'
      + '<div class="note" style="background:rgba(22,163,74,.12);border-color:rgba(22,163,74,.3);color:var(--tx-ok2)">${T("Authentification à deux facteurs activée pour ce compte.")}</div>'
      + '<label class="case"><input type="checkbox" id="m-exempt" '+(e.mfaExempt?'checked':'')+'> <span><b>${T("Exempter ce compte")}</b><span class="quoi">${T("Connexion autorisée sans code — un rempart en moins.")}</span></span></label>'
      /* 2026-09-29 — sa demande : « si j active cette option la personne a sa
         prochaine connexion doit refaire le processus d enrolement MFA
         obligatoirement sauf si il est exempte ». Un DRAPEAU : rien n est
         efface avant sa reconnexion, la case se decoche sans degat. */
      + '<label class="case"><input type="checkbox" id="m-reinit" '+(e.mfaReinit?'checked':'')+'> <span><b>${T("Refaire l’enrôlement à la prochaine connexion")}</b><span class="quoi">${T("Son code actuel reste valide jusque-là ; elle liera ensuite une nouvelle application. Sans effet tant que le compte est exempté.")}</span></span></label>'
      + cleSectionHtml(e)
      + (e.soi ? '' : '<div class="sess"><span><b>${T("Sessions ouvertes")}</b><span class="quoi">${T("Les fermer la déconnecte partout : mot de passe et code redemandés.")}</span></span>'
          + '<button class="b" id="m-sess">${T("Fermer ses sessions")}</button></div>')
      + '</div>'
      + '<div class="tt" style="justify-content:flex-end;gap:.5rem;border-bottom:0;border-top:1px solid var(--v08)">'
      + '<button class="b" id="m-annuler">${T("Annuler")}</button><button class="b dgr" id="m-off">${T("Désactiver MFA")}</button><button class="prim" id="m-save">${T("Enregistrer")}</button></div></div>';
    document.body.appendChild(sur);
    var bs=document.getElementById('m-sess'); if (bs) bs.onclick=function(){ fermerSessions(id); };
    var krs=document.querySelectorAll('[data-cle-ret]');
    for (var ki=0; ki<krs.length; ki++) krs[ki].onclick=function(){ cleRetirerUne(id, e, this.getAttribute('data-cle-ret')); };
    var kp=document.getElementById('m-cle-rep'); if (kp) kp.onclick=function(){ cleGeste(id, 'securite:mfa:cleReproposer', '${T("La clé lui sera proposée à sa prochaine connexion.")}'); };
    document.getElementById('m-x').onclick=fermerMfa;
    document.getElementById('m-annuler').onclick=fermerMfa;
    document.getElementById('m-save').onclick=function(){ mfaEnregistrer(id, e, chkv('m-exempt'), chkv('m-reinit')); };
    document.getElementById('m-off').onclick=function(){ mfaDesactiver(id); };
  }
  function dessinerMfaSetup(id, s){
    var sur=document.createElement('div'); sur.className='sur'+(window.__szBoite?' voile':''); sur.id='sur-mfa';
    sur.innerHTML='<div class="boite" style="max-width:520px"><div class="tt"><h3><span class="ic">🔐</span> ${T("Activer MFA — ")}'+esc(s.nom||'')+'</h3><button class="mini" id="m-x">${T("Fermer")}</button></div>'
      + '<div class="liste">'
      + '<p class="aideOng">${T("<b>Étape 1</b> — Scannez le QR avec Google Authenticator, Authy ou une application TOTP compatible, ou entrez la clé manuellement.")}</p>'
      + '<div style="text-align:center;background:var(--f-pied);padding:1rem;border-radius:9px;margin:.6rem 0">'
      /* ⚠⚠ LE DESSIN, PLUS L ADRESSE (2026-09-11). Cette image venait de
         api.qrserver.com avec l URI otpauth COMPLETE dans son adresse — donc le
         secret TOTP en clair chez un tiers, a chaque configuration. Il est
         maintenant encode sur le poste (assets/js/qr.js) et arrive tout dessine.
         ⚠ PAS d esc() sur du SVG : esc echapperait les chevrons et afficherait le
         code source au lieu du dessin. Ce SVG n est pas une saisie — il est
         ENGENDRE chez nous a partir d une URI que nous construisons. */
      + '<div id="m-qr" style="width:190px;height:190px;border-radius:8px;background:#fff;overflow:hidden">'
      + (s.qrSvg || '') + '</div></div>'
      + '<div style="text-align:center;background:var(--f-champ);border:1px solid var(--v12);border-radius:9px;padding:.6rem">'
      + '<div class="sub" style="color:var(--tx2);text-transform:uppercase;letter-spacing:.05em;font-size:.72rem">${T("Clé secrète (saisie manuelle)")}</div>'
      + '<code style="font-size:.9rem;letter-spacing:.12em;word-break:break-all;color:var(--tx)">'+esc(s.secretGroupe||s.secret||'')+'</code>'
      + '<div style="font-size:.72rem;color:var(--tx-gris)">${T("Base32 · SHA-1 · 6 chiffres · 30 s")}</div></div>'
      + '<label class="champ" style="margin-top:.9rem"><span class="lbl">${T("Étape 2 — Code à 6 chiffres")}</span>'
      + '<input class="t" id="m-code" inputmode="numeric" maxlength="6" placeholder="000000" style="font-family:monospace;letter-spacing:.3em;text-align:center;font-size:1.2rem"></label>'
      + '<div class="ferr" id="m-err"></div>'
      + '<label class="case"><input type="checkbox" id="m-exempt" '+(s.mfaExempt?'checked':'')+'> <span>${T("Exempter ce compte")}<span class="quoi">${T("Activer sans l’exiger à la connexion.")}</span></span></label>'
      + '</div>'
      + '<div class="tt" style="justify-content:flex-end;gap:.5rem;border-bottom:0;border-top:1px solid var(--v08)">'
      + '<button class="b" id="m-annuler">${T("Annuler")}</button><button class="prim" id="m-activer">${T("✓ Activer MFA")}</button></div></div>';
    document.body.appendChild(sur);
    document.getElementById('m-x').onclick=fermerMfa;
    document.getElementById('m-annuler').onclick=fermerMfa;
    document.getElementById('m-activer').onclick=function(){ mfaConfirmer(id); };
    var cc=document.getElementById('m-code'); if (cc) cc.oninput=function(){ cc.value=cc.value.replace(/[^0-9]/g,''); };
    // Repli du QR câblé en JS : un guillemet imbriqué dans un attribut serait
    // avalé par le littéral de gabarit de cette fenêtre (piège vécu, Lot B2).
    /* ⚠ PLUS RIEN A GUETTER : il n y a plus d image distante, donc plus d echec
       de chargement. Si la case est vide, la cle a recopier reste au-dessus —
       c est elle la voie sure, et elle ne sort pas du poste. */
  }
  function mfaExempter(id, exempt){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Enregistrement…")}');
    appeler('securite:mfa:exempter',[id, exempt]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ fermerMfa(); recharger(exempt?'${T("Compte exempté de MFA.")}':'${T("Exemption retirée.")}', 'bon'); } else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }
  /* Les deux cases s enregistrent ensemble, et seule celle qui a bouge part :
     re-ecrire l exemption a l identique ferait une ligne de journal pour rien. */
  /* ══ LA CLÉ D IDENTIFICATION (2026-09-29) ══════════════════════════════
     « retirable ou réamorçable directement de la gestion du personnel ».
     Retirer : UNE clé a la fois (2026-10-19), le code reste. Reproposer : la
     proposition revient a sa prochaine connexion. */
  /* 2026-10-19 — plusieurs cles, une par poste (sa demande : << je me connecte
     sur deux postes differents, je veux pouvoir utiliser plus d une cle >>).
     Une LIGNE PAR CLE : son nom, creee le, derniere utilisation, et << Retirer >>
     pour CELLE-LA seulement, apres confirmation. Ajouter une cle pour quelqu un
     d autre n existe pas : elle se cree sur son poste, par elle (Mon profil). */
  function cleSectionHtml(e){
    var cles = e.cles || [];
    var h = '<div class="sess"><span><b>${T("Clés d’identification")}</b><span class="quoi">'
      + (cles.length ? cles.length + ' ' + szPl(cles.length, '${T("clé enregistrée")}', '${T("clés enregistrées")}') + ' — ${T("une par poste ou par appareil.")}'
                     : (e.cleProposee ? '${T("Aucune — la proposition a été déclinée ou ses clés retirées.")}' : '${T("Aucune — elle lui sera proposée à sa prochaine connexion.")}'))
      + '</span></span><span style="display:flex;gap:.4rem;flex:0 0 auto">'
      + (e.cleProposee ? '<button class="b" id="m-cle-rep">${T("Reproposer")}</button>' : '')
      + '</span></div>';
    for (var i = 0; i < cles.length; i++) {
      var c = cles[i];
      h += '<div class="sess" style="padding-left:1.1rem"><span><b>' + esc(c.nom || '${T("Clé")}') + '</b><span class="quoi">'
        + (c.creeLe ? '${T("créée le ")}' + esc(szJour(c.creeLe)) : '')
        + (c.creeLe ? ' · ' : '') + (c.vuLe ? '${T("vue le ")}' + esc(szJour(c.vuLe)) : '${T("jamais utilisée")}')
        + '</span></span><button class="b" data-cle-ret="' + esc(c.id) + '">${T("Retirer")}</button></div>';
    }
    return h;
  }
  function cleRetirerUne(id, e, cleId){
    if (OCCUPE) return;
    var c = ((e && e.cles) || []).filter(function(x){ return x.id === cleId; })[0] || {};
    var reste = ((e && e.cles) || []).length - 1;
    szConfirmer({ danger: true, titre: '${T("Retirer la clé d’identification")}',
      texte: '${T("La clé")}' + ' « ' + (c.nom || '${T("Clé")}') + ' » ' + '${T("ne permettra plus d’entrer dans ce compte. Les autres clés et le code de l’application restent valides.")}'
        + (reste > 0 ? '' : ' ${T("C’était sa dernière clé : la connexion se fera par le code.")}'),
      details: [['${T("Compte")}', String((e && e.nom) || '—')], ['${T("Dernière utilisation")}', c.vuLe ? szJour(c.vuLe) : '${T("jamais utilisée")}']],
      oui: '${T("Retirer la clé")}' }).then(function(ok){
        if (!ok) return;
        OCCUPE=true; dire('${T("Enregistrement…")}');
        appeler('securite:mfa:clesRetirer',[id, cleId]).then(function(r){ OCCUPE=false;
          if (r&&r.ok){ fermerMfa(); recharger('${T("Clé d’identification retirée.")}', 'bon'); } else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
      });
  }
  function cleGeste(id, op, msg){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Enregistrement…")}');
    appeler(op,[id]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ fermerMfa(); recharger(msg, 'bon'); } else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }
  function mfaEnregistrer(id, e, exempt, reinit){
    if (OCCUPE) return;
    var chEx = (!!exempt !== !!e.mfaExempt), chRe = (!!reinit !== !!e.mfaReinit);
    if (!chEx && !chRe){ fermerMfa(); return; }
    OCCUPE=true; dire('${T("Enregistrement…")}');
    var p1 = chEx ? appeler('securite:mfa:exempter',[id, exempt]) : Promise.resolve({ ok:true });
    p1.then(function(r){
      if (!r||!r.ok){ OCCUPE=false; dire('${T("Échec : ")}'+expliquer(r), 'err'); return; }
      var p2 = chRe ? appeler('securite:mfa:reinit',[id, reinit]) : Promise.resolve({ ok:true });
      p2.then(function(r2){ OCCUPE=false;
        if (!r2||!r2.ok){ dire('${T("Échec : ")}'+expliquer(r2), 'err'); return; }
        fermerMfa();
        var msg = chRe
          ? (reinit
              ? (exempt ? '${T("Enrôlement à refaire noté — sans effet tant que le compte reste exempté.")}'
                        : '${T("Enrôlement à refaire à sa prochaine connexion.")}')
              : '${T("Réinitialisation du MFA annulée.")}')
          : (exempt ? '${T("Compte exempté de MFA.")}' : '${T("Exemption retirée.")}');
        recharger(msg, 'bon');
      });
    });
  }
  /* Fermer TOUTES ses sessions : il n y a pas de « session MFA » a part, le
     code verifie ouvre une session ordinaire. En deux temps, comme la
     suppression : le clic d a cote coupe le travail d un collegue. */
  var SESSU = '';
  function fermerSessions(id){
    if (OCCUPE) return;
    if (SESSU !== id){
      var cF = ((D && D.comptes) || []).filter(function(x){ return x.id === id; })[0] || {};
      szConfirmer({ danger: true, titre: '${T("Fermer les sessions")}',
        texte: '${T("Toutes les sessions ouvertes du compte")}' + ' « ' + (cF.nom || cF.email || id) + ' » ' + '${T("seront fermées et une reconnexion sera exigée. Son travail non enregistré sera perdu.")}',
        oui: '${T("Fermer les sessions")}' }).then(function(ok){ if (ok) { SESSU = id; fermerSessions(id); } });
      return; }
    SESSU = ''; OCCUPE=true; dire('${T("Fermeture des sessions…")}');
    appeler('securite:mfa:sessions',[id]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ fermerMfa(); recharger('${T("Sessions fermées — reconnexion exigée pour ")}'+(r.nom||'')+'.', 'bon'); }
      else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }
  function mfaDesactiver(id){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Désactivation…")}');
    appeler('securite:mfa:desactiver',[id]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ fermerMfa(); recharger('${T("MFA désactivé.")}', 'bon'); } else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }
  function mfaConfirmer(id){
    if (OCCUPE) return;
    var code=txv('m-code'), exempt=chkv('m-exempt');
    OCCUPE=true; dire('${T("Vérification du code…")}');
    appeler('securite:mfa:confirmer',[id, code, exempt]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ fermerMfa(); recharger('${T("MFA activé.")}', 'bon'); }
      else { var e=document.getElementById('m-err'); if (e){ e.textContent=expliquer(r); e.style.display='block'; } dire('${T("Échec : ")}'+expliquer(r), 'err'); } });
  }

  function recharger(msg, cl){
    appeler('securite:donnees',[]).then(function(r){
      if (r&&r.ok){ D=r; RO=!r.peutModifier; DELU=''; rendre(); if (msg) dire(msg, cl); }
      else if (msg) dire(msg, cl); });
  }

  function rendre(){
    var av=document.getElementById('ro'); if (av) av.hidden=!RO;
    vueUsers();
  }

  function charger(){
    dire('${T("Chargement…")}');
    appeler('securite:donnees',[]).then(function(r){
      if (!r||!r.ok){ corps.innerHTML='<div class="vide m-'+((r&&r.motif)||'echec')+'">'+expliquer(r)+'</div>'; dire(expliquer(r), 'err'); return; }
      D=r; RO=!r.peutModifier; rendre(); dire('');
      if (szBoiteSiDemandee({ creer: function(){ ouvrirAssistant(); },
          compte: function(a){ ouvrirEditeurCompte(a && a.id, a && a.onglet); } })) return;
      if (UOUV){ var u=UOUV; UOUV=''; if (u==='new') ouvrirAssistant(); else ouvrirEditeurCompte(u); }
      else if (MOUV){ var m=MOUV; MOUV=''; ouvrirMfa(m); }
    });
  }

  charger();
})();
</script></body></html>`;
}

module.exports = { pageSecurite };
