'use strict';

/*
 * FENÊTRE « PUBLICITÉ CIBLÉE & ANALYTIQUE » — NATIVE (3.16.0, #30)
 * =============================================================================
 * LE DERNIER écran du portage. SIX onglets : Vue d'ensemble, Segments clients,
 * Performance des promotions, Attribution sociale, Campagnes, Satisfaction chat.
 *
 * ⚠ Cinq onglets sont de la LECTURE : les cœurs (`_analytics*Coeur`,
 * analytics.js) calculent depuis les ventes/clients/promos/réseaux/chat et
 * renvoient du JSON ; la fenêtre ne fait que dessiner. Seul « Campagnes » écrit
 * (créer / lancer / supprimer, revérifié `analytics:edit`). L'export CSV d'un
 * segment part de la page principale (comme la sauvegarde). Le générateur de
 * liens UTM se construit dans la fenêtre à partir de l'URL du site (fournie par
 * le cœur — `window.location` de la fenêtre est un file:// inutile ici).
 *
 * ⚠ CLÉ DE FENÊTRE `publicite`, pas `analytics` : ce nom sert déjà à la config
 * Google Analytics (`config-analytics`).
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, commentaires
 * compris : tout ce script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la langue du
   poste. ⚠⚠ Le MESSAGE d'une campagne est PUBLIÉ sur les réseaux et envoyé par
   infolettre : c'est de la donnée, et son exemple reste en français. Le NOM de
   la campagne ne sort pas de l'administration — voir src/langue/publicite.js. */
const T = require('../langue').tr('publicite');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;padding:.6rem 1.1rem;
  border-bottom:1px solid var(--v08);background:linear-gradient(180deg,#131c2b,#0e1522)}
.tete .sous{font-size:.73rem;color:var(--tx2);margin-left:auto}
.onglets{flex:0 0 auto;display:flex;gap:.2rem;padding:.5rem 1.05rem 0;flex-wrap:wrap;border-bottom:1px solid var(--v08)}
.onglets button{background:transparent;border:none;border-bottom:2px solid transparent;color:var(--tx2);
  padding:.38rem .6rem;font-weight:600;font-size:.82rem;border-radius:6px 6px 0 0}
.onglets button:hover{background:var(--v05);color:var(--tx)}
.onglets button.actif{color:var(--tx-creme);border-bottom-color:var(--or)}
.corps{flex:1 1 auto;min-height:0;padding:.9rem 1.05rem;overflow:hidden;display:flex;flex-direction:column;gap:.85rem}
/* 2026-10-12 : aucune glissiere (sa regle). Chaque tableau qui grandit est en PAGES mesurees
   (JS_PAGES du socle) dans une carte .sz-pagee qui prend la hauteur qui reste. Pour l onglet
   Social, la grille a deux colonnes est bornee (.borne) : la carte de gauche prend la hauteur
   de la rangee. */
.deuxb.borne{flex:1 1 0;min-height:7rem;align-items:stretch;grid-template-rows:minmax(0,1fr)}
input,button,select,textarea{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.36rem .5rem}
textarea{resize:vertical;min-height:60px;width:100%}
button{cursor:pointer;-webkit-user-select:none;user-select:none}
input:focus,button:focus,select:focus,textarea:focus{outline:none;border-color:var(--or)}
button:hover:not(:disabled){background:var(--v10)}
button:disabled{opacity:.4;cursor:default}
button.prim{background:#8f6f42;border-color:#a3824f;color:var(--tx-sur-accent);font-weight:600;padding:.36rem .7rem}
button.prim:hover:not(:disabled){background:#a3824f}
button.ghost{background:transparent}
button.mini{padding:.14rem .5rem;font-size:.75rem}
button.actif{border-color:var(--or);background:rgba(var(--or-rgb),.14)}
.tuiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:.6rem}
.tuile{background:var(--f-carte);border:1px solid var(--v07);border-radius:12px;padding:.55rem .75rem}
/* La refonte de l Inventaire (2026-09-25) : les tuiles de cette fenetre ont
   leurs propres classes (.k .v .z), que la couche commune ne voit pas — on
   leur donne ici les memes mesures : libelle net, chiffre en grand. */
.tuile{border-radius:13px;padding:.75rem .95rem;min-width:0}
.tuile .k{font-size:.76rem;font-weight:600;color:var(--tx2)}
.tuile .v{font-size:1.6rem;font-weight:800;line-height:1.15;margin:.2rem 0 .1rem;white-space:nowrap}
.tuile .z{font-size:.72rem;color:var(--tx3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:12px;padding:.7rem .8rem}
.carte h2{margin:0 0 .55rem;font-size:.76rem;text-transform:uppercase;letter-spacing:.06em;color:var(--tx2);font-weight:700;display:flex;justify-content:space-between;align-items:center}
.deux{display:grid;grid-template-columns:2fr minmax(0,1fr);gap:1rem;align-items:start}
.deuxb{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:1rem;align-items:start}
@media(max-width:760px){.deux,.deuxb{grid-template-columns:minmax(0,1fr)}}
table{width:100%;border-collapse:collapse;font-size:.82rem}
thead th{text-align:left;padding:.26rem .4rem;font-size:.6875rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tx2);font-weight:700;border-bottom:1px solid var(--v10)}
tbody td{padding:.32rem .4rem;border-top:1px solid var(--v055)}
.num{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.ctr{text-align:center}
code{font:.75rem/1.4 Consolas,monospace;color:var(--tx-bleute)}
/* Refonte (2026-09-26) : .badge prend le dessin de la pastille du socle
   (.rf-pill) — point de couleur, memes teintes de jour et de nuit. Les cinq
   tableaux de cette fenetre la partagent : une regle ici plutot que cinq
   reecritures. */
.badge{display:inline-flex;align-items:center;gap:.4rem;font-size:.72rem;font-weight:600;padding:.22rem .65rem;
  border-radius:99px;white-space:nowrap;background:var(--v06);color:var(--tx2)}
.badge::before{content:"";width:6px;height:6px;border-radius:99px;background:currentColor}
.badge.ok{background:rgba(34,197,94,.14);color:var(--tx-ok)}
.badge.warn{background:rgba(245,158,11,.16);color:var(--tx-att)}
.badge.err{background:rgba(239,68,68,.16);color:var(--tx-err)}
.badge.info{background:rgba(96,165,250,.14);color:var(--tx-bleu)}
.badge.def{background:var(--v06);color:var(--tx2)}
html.jour .badge.ok{color:#326a49}
html.jour .badge.warn{color:#806112}
html.jour .badge.err{color:#984545}
html.jour .badge.info{color:#44607e}
.graph{display:flex;align-items:flex-end;gap:.4rem;height:150px}
.graph .col{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}
.graph .val{font-size:.6875rem;color:var(--tx2);font-weight:600;margin-bottom:2px;white-space:nowrap}
.graph .barz{width:100%;display:flex;gap:2px;align-items:flex-end;height:110px}
.graph .b1{flex:1;background:var(--or);border-radius:3px 3px 0 0}
/* La part PROMO en or clair, pas en rouge (2026-09-29) : le rouge dit un PROBLEME,
   et une vente en promotion n en est pas un. */
.graph .b2{flex:1;background:rgba(var(--or-rgb),.42);border-radius:3px 3px 0 0}
html.jour .graph .b2{background:rgba(168,128,78,.38)}
.graph .lbl{font-size:.6875rem;color:var(--tx2);margin-top:.3rem}
.legend{display:flex;gap:1rem;font-size:.6875rem;color:var(--tx2)}
.legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:middle}
.rang{display:flex;align-items:center;gap:.6rem;padding:.4rem 0;border-bottom:1px solid var(--v055)}
.rang .pos{width:1.3rem;height:1.3rem;border-radius:50%;background:var(--or);color:#1a1a1a;font-size:.6875rem;font-weight:800;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.rang .nm{flex:1;min-width:0;font-size:.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill{display:inline-block;padding:.1rem .55rem;border-radius:99px;font-size:.7rem;font-weight:600;background:rgba(148,163,184,.18);color:var(--tx-gris2)}
.champ{margin-bottom:.65rem}
.champ label{display:block;font-size:.6875rem;text-transform:uppercase;letter-spacing:.04em;color:var(--tx2);margin:0 0 .22rem}
.champ input,.champ select,.champ textarea{width:100%}
.aud{background:rgba(var(--or-rgb),.14);border-radius:8px;padding:.5rem;text-align:center;font-weight:800;font-size:1.05rem;color:var(--tx-creme)}
.chans{display:flex;flex-wrap:wrap;gap:.7rem}
.chans label{display:flex;align-items:center;gap:.35rem;font-size:.85rem;cursor:pointer}
.rec{padding:.45rem 0;border-bottom:1px solid var(--v06);font-size:.82rem;line-height:1.5}
.voile{position:fixed;inset:0;background:rgba(6,10,18,.78);display:flex;align-items:center;justify-content:center;z-index:50;padding:1rem}
.boite{background:var(--f-carte2);border:1px solid var(--v14);border-radius:13px;max-width:34rem;width:100%;max-height:88vh;overflow:hidden;padding:.9rem 1rem}
.boite h3{margin:0 0 .7rem;font:700 .98rem/1.3 Georgia,serif}
.pied-boite{display:flex;gap:.5rem;justify-content:flex-end;margin-top:.85rem;flex-wrap:wrap}
.pied-boite .gauche{margin-right:auto}
.vide{padding:1.5rem;text-align:center;color:var(--tx2);font-size:.84rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-att)}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
/* La tête refaite (2026-10-15, lot F) : les onglets en boutons à choix, le corps aux marges des éditeurs. */
.pub-onglets{flex:0 0 auto;padding:1rem 1.6rem 0}
.corps{padding:1rem 1.6rem .9rem}
/* ══ LOT F (2026-10-26) : LES CARTES A LA HAUTEUR DE CE QU ELLES MONTRENT. Une carte de liste (.sz-pagee) prenait
   TOUTE la hauteur qui restait, meme pour deux lignes : un grand cadre vide jusqu au pied, dans cinq onglets sur
   six. Elle prend maintenant la hauteur de ses lignes, et RETRECIT quand elles ne tiennent plus — les pages
   (JS_PAGES) se mesurent alors sur la place offerte, comme avant. */
.corps>.carte.sz-pagee{flex:0 1 auto;min-height:7rem}
.corps>.carte.sz-pagee>[data-pages]{flex:0 1 auto}
/* ⚠ La grille d Attribution GARDE sa hauteur bornee (ce qui reste du corps) : la carte de gauche s y aligne en
   haut, a la hauteur de ses lignes, et son max-height:100% la ramene aux pages quand elles ne tiennent plus. */
.deuxb.borne{align-items:start}
.deuxb.borne>.carte.sz-pagee{max-height:100%}
/* Les segments : des boutons a choix AU MOT SEUL (sa regle : un filtre ne porte pas de compte) ; le nombre de
   clients et la definition du segment choisi sont dits dans le titre de la liste. */
.pub-segs{flex:0 0 auto}
.pub-segs .ed-seg{flex-wrap:wrap}
/* La satisfaction (lot F) : UNE barre coupee satisfaits / insatisfaits et sa legende — deux longues jauges
   presque vides disaient la meme chose sur deux fois la hauteur. Les commentaires : la pastille d abord. */
.pub-sat{display:flex;align-items:baseline;gap:.6rem;margin-bottom:.7rem}
.pub-sat b{font-size:1.6rem;font-weight:750;line-height:1}
.pub-sat span{font-size:.82rem;color:var(--tx2)}
.pub-barre{display:flex;height:.7rem;border-radius:99px;overflow:hidden;background:var(--v10);gap:2px}
.pub-barre i{display:block;height:100%}
.pub-leg{display:flex;flex-wrap:wrap;gap:.4rem 1.6rem;margin-top:.6rem;font-size:.82rem}
.pub-leg span{display:inline-flex;align-items:center;gap:.45rem}
.pub-leg i{width:.6rem;height:.6rem;border-radius:3px}
.pub-leg b{font-variant-numeric:tabular-nums}
.pub-note{font-size:.74rem;color:var(--tx2);margin-top:.6rem}
.pub-com{display:flex;align-items:flex-start;gap:.8rem;padding:.55rem 0;border-bottom:1px solid var(--v055)}
.pub-com:last-child{border-bottom:none}
.pub-com .badge{min-width:6.6rem;justify-content:center}
.pub-com .tx{flex:1 1 auto;min-width:0}
.pub-com .tx div{font-size:.86rem}
.pub-com .tx small{display:block;font-size:.72rem;color:var(--tx2);margin-top:.15rem}
.carte h2 .pub-def{text-transform:none;letter-spacing:0;font-weight:400;color:var(--tx2);margin-left:.6rem}
`;

/**
 * `ouverture` : '' (Vue d'ensemble) · un id d'onglet (segments, promos, social,
 * campaigns, satisfaction) · 'camp-nouvelle' (Campagnes, formulaire ouvert).
 */
function pagePublicite(ouverture) {
  const ouv = String(ouverture || '');
  const ONGLETS = ['overview', 'segments', 'promos', 'social', 'campaigns', 'satisfaction'];
  const tabDepart = ouv === 'camp-nouvelle' ? 'campaigns' : (ONGLETS.indexOf(ouv) >= 0 ? ouv : 'overview');
  const ouvreForm = (ouv === 'camp-nouvelle');
  return `${TETE()}
<title>${T("Publicité ciblée — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.mktstats}</span><h1>${T("Publicité ciblée &amp; analytique")}</h1><span class="sous" id="sous"></span></div>
<div class="onglets" id="onglets"></div>
<div class="corps" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('publicite')}
  var corps = document.getElementById('corps');
  var sous = document.getElementById('sous');
  var ongletsEl = document.getElementById('onglets');

  var TAB = '${tabDepart}';
  var D = null;
  var PEUT = { vue:true, edit:false };
  var SEGF = 'all';           // filtre de segment
  var FORM = null;            // surcouche nouvelle campagne : { seg0, audienceCount, promos }
  var UTM = { source:'facebook', campaign:'promo-2026', dest:'#shop' };

  var LBL = { overview:'${T("Vue d’ensemble")}', segments:'${T("Segments")}', promos:'${T("Promotions")}',
    social:'${T("Attribution sociale")}', campaigns:'${T("Campagnes")}', satisfaction:'${T("Satisfaction")}' };
  var OP = { overview:'analytics:overview', segments:'analytics:segments', promos:'analytics:promos',
    social:'analytics:social', campaigns:'analytics:campaigns', satisfaction:'analytics:satisfaction' };
  /* Initiales pour la pastille ronde (refonte, 2026-09-26). */
  function ini(n){ var m = String(n || '').trim().split(' ').filter(Boolean); if (!m.length || m[0] === '—') return '?';
    return ((m[0][0] || '') + (m.length > 1 ? (m[m.length - 1][0] || '') : '')).toUpperCase(); }
  var STATUTS = { confirmed:['ok','${T("Confirmée")}'], pending:['warn','${T("En attente")}'], shipped:['info','${T("Expédiée")}'],
    delivered:['ok','${T("Livrée")}'], cancelled:['def','${T("Annulée")}'], preparing:['info','${T("Préparation")}'], verification:['warn','${T("Vérif.")}'] };

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  function plur(n){ return n === 1 ? '' : 's'; }
  /* Deux formes ENTIERES (2026-09-25) : << ' commande' + plur >> ne se
     traduisait jamais. On garde plur pour les mots qui restent a relire. */
  function nb2(n, sing, pl){ return n + ' ' + (n === 1 ? sing : pl); }
  /* ⚠ Le symbole change de COTE en anglais : << $12.50 >>. Voir szArgent (socle). */
  function argent(n){ return szArgent(n); }
  /* Au-dela de mille : le montant ARRONDI au dollar, « 18 400 $ » — et non
     « 18.4k $ » (point decimal et abreviation anglaise, 2026-09-29). */
  function argentK(n){
    n = Number(n)||0;
    if (n < 1000) return argent(n);
    return szArgentSymbole(szArgentNombre(Math.round(n), 0));
  }
  function val(id){ var e = document.getElementById(id); return e ? e.value : ''; }
  function chk(id){ var e = document.getElementById(id); return e ? e.checked : false; }

  var MOTIFS = { maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}', session:'${T("Aucune session ouverte. Connectez-vous dans la fenêtre principale.")}',
    droit:'${T("Votre rôle ne permet pas cette action.")}', indisponible:'${T("L’administration n’est pas chargée.")}',
    nom:'${T("Nom requis.")}', message:'${T("Message requis.")}', introuvable:'${T("Campagne introuvable.")}', echec:'${T("L’opération a échoué.")}' };
  function expliquer(r){ if (!r) return '${T("Aucune réponse de la fenêtre principale.")}'; if (r.detail) return String(r.detail); return MOTIFS[r.motif] || MOTIFS.echec; }
  function appeler(op, arg){ if (!P || !P.appeler) return Promise.resolve({ ok:false, motif:'indisponible' }); return P.appeler(op, arg).catch(function(){ return { ok:false, motif:'echec' }; }); }

  function charger(){
    var arg = TAB === 'segments' ? { filtre:SEGF } : {};
    return appeler(OP[TAB], arg).then(function(r){
      if (!r || !r.ok) { vide('${T("Analytique indisponible")}', expliquer(r)); return false; }
      D = r; if (r.peut) PEUT = r.peut; return true;
    });
  }
  /* (2026-10-25, audit) Un onglet qui ne repond pas ne fait plus disparaitre la
     rangee d onglets : on peut changer d onglet, ou reessayer, sans fermer. */
  function vide(titre, detail){
    dessinerOnglets();
    corps.innerHTML = '<div class="vide"><div style="font:700 1.3rem/1 system-ui,sans-serif;color:var(--tx-creme)">' + esc(titre) + '</div><div style="margin-top:.35rem">' + esc(detail || '') + '</div>'
      + '<div style="margin-top:.8rem"><button type="button" data-act="reessayer">${T("Réessayer")}</button></div></div>';
  }
  function relire(){ return charger().then(function(ok){ if (ok) dessiner(); return ok; }); }

  function dessinerOnglets(){
    ongletsEl.innerHTML = ['overview','segments','promos','social','campaigns','satisfaction']
      .map(function(id){ return '<button type="button" data-tab="' + id + '" class="' + (TAB === id ? 'on' : '') + '">' + LBL[id] + '</button>'; }).join('');
    // La tête refaite (2026-10-15, lot F) : boutons à choix, HORS de .onglets.
    ongletsEl.innerHTML = '<div class="ed-seg ls-onglets">' + ongletsEl.innerHTML + '</div>';
    ongletsEl.className = 'pub-onglets';
  }

  /* ══ VUE D ENSEMBLE ════════════════════════════════════════════════════════ */
  function vueOverview(){
    var maxRev = Math.max.apply(null, D.monthly.map(function(m){ return m.rev; }).concat([1]));
    var graph = D.monthly.map(function(m){
      var h1 = maxRev > 0 ? Math.max(m.rev > 0 ? 4 : 0, Math.round(m.rev / maxRev * 110)) : 0;
      var h2 = maxRev > 0 ? Math.max(m.promoRev > 0 ? 3 : 0, Math.round(m.promoRev / maxRev * 110)) : 0;
      return '<div class="col"><div class="val">' + (m.rev > 0 ? argentK(m.rev) : '') + '</div>'
        + '<div class="barz"><div class="b1" style="height:' + h1 + 'px"></div><div class="b2" style="height:' + h2 + 'px"></div></div>'
        + '<div class="lbl">' + esc(m.label) + '</div></div>';
    }).join('');
    var tops = D.topProds.length ? D.topProds.map(function(p, i){
      return '<div class="rang"><span class="pos">' + (i + 1) + '</span><div class="nm"><div>' + esc(p.name) + '</div>'
        + '<div style="font-size:.6875rem;color:var(--tx2)">' + nb2(p.qty, '${T("vendu")}', '${T("vendus")}') + '</div></div>'
        + '<div class="num" style="color:var(--tx-creme);font-weight:700">' + argent(p.rev) + '</div></div>';
    }).join('') : '<div class="vide">${T("Aucune vente.")}</div>';
    var recent = D.recent.length ? D.recent.map(function(o){
      var st = STATUTS[o.status] || ['def', o.status];
      return '<tr><td><span class="rf-code">' + esc(o.num) + '</span></td><td><div class="rf-prod"><span class="rf-av" aria-hidden="true">' + esc(ini(o.client)) + '</span>'
        + '<span class="rf-nom">' + esc(o.client || '—') + '</span></div></td>'
        + '<td style="color:var(--tx2)">' + esc(szQuand(o.date)) + '</td>'
        + '<td>' + (o.promo ? '<span class="badge">' + esc(o.promo) + '</span>' : '<span style="color:var(--tx2)">—</span>') + '</td>'
        + '<td class="num" style="font-weight:700">' + argent(o.total) + '</td>'
        + '<td><span class="badge ' + st[0] + '">' + esc(st[1]) + '</span></td></tr>';
    }).join('') : '<tr><td colspan="6" class="vide">${T("Aucune commande.")}</td></tr>';
    /* ⚠ szTuiles(...) ENVELOPPE, il ne remplace rien : le bandeau est ecrit tel
       quel, la piece commune y ajoute le bouton de repli et l etat retenu pour
       ce poste. Les TROIS bandeaux de cette fenetre partagent la meme cle et se
       replient ensemble. Voir JS_TUILES dans socle.js. */
    return szTuiles('<div class="tuiles">'
      + '<div class="tuile"><div class="k"><span class="ic">💰</span> ${T("Revenu total")}</div><div class="v">' + argentK(D.totalRev) + '</div><div class="z">' + nb2(D.orderCount, '${T("commande")}', '${T("commandes")}') + '</div></div>'
      + '<div class="tuile"><div class="k"><span class="ic">🎯</span> ${T("Revenu promo")}</div><div class="v">' + argentK(D.promoRev) + '</div><div class="z">' + D.pctPromo + ' ${T("% des commandes")}</div></div>'
      + '<div class="tuile"><div class="k"><span class="ic">👥</span> ${T("Clients actifs")}</div><div class="v">' + D.activeCustomers + '</div><div class="z">' + D.totalCustomers + ' ${T("inscrits")}</div></div>'
      + '<div class="tuile"><div class="k"><span class="ic">🛒</span> ${T("Panier moyen")}</div><div class="v">' + argent(D.avgOrder) + '</div><div class="z">${T("par commande")}</div></div>'
      + (D.loy ? '<div class="tuile"><div class="k"><span class="ic">💌</span> ${T("Réponse sondage")}</div><div class="v">' + D.loy.responseRate + ' %</div><div class="z">' + D.loy.totalResponses + '/' + D.loy.totalInvites + (D.loy.avgRating ? ' · ' + Number(D.loy.avgRating).toLocaleString('${LIEU()}', { maximumFractionDigits: 1 }) + '${T(" sur 5")}' : '') + '</div></div>' : '')
      + '</div>')
      + '<div class="deux">'
      +   '<div class="carte"><h2>${T("Revenu mensuel — 6 mois")}<span class="legend"><span><i style="background:var(--or)"></i>${T("Total")}</span><span><i style="background:rgba(var(--or-rgb),.42)"></i>${T("Promo")}</span></span></h2><div class="graph">' + graph + '</div></div>'
      +   '<div class="carte"><h2><span><span class="ic">🏆</span> ${T("Top 5 produits")}</span></h2>' + tops + '</div>'
      + '</div>'
      + '<div class="carte sz-pagee"><h2>${T("Commandes récentes")}</h2><div data-pages="publicite-recentes"><table><thead><tr><th>${T("Commande")}</th><th>${T("Client")}</th><th>${T("Date")}</th><th>${T("Promo")}</th><th class="num">${T("Total")}</th><th>${T("Statut")}</th></tr></thead><tbody>' + recent + '</tbody></table></div></div>';
  }

  /* ══ SEGMENTS ══════════════════════════════════════════════════════════════ */
  function vueSegments(){
    /* ══ LOT F (2026-10-26) : le bandeau de six cartes chiffrees devient des boutons a choix AU MOT SEUL (sa regle,
       feedback_boutons_filtre_sans_compte) ; « Tous » en tete, pour revenir. Le nombre de clients du segment
       choisi et sa definition sont dits dans le titre de la liste. Crochet garde : data-seg. */
    var segBt = function(k, lib){ return '<button type="button" data-seg="' + k + '" class="' + (SEGF === k ? 'on' : '') + '">' + esc(lib) + '</button>'; };
    var cards = '<div class="pub-segs"><div class="ed-seg ls-onglets">' + segBt('all', '${T("Tous")}')
      + D.segMeta.map(function(m){ return segBt(m.key, m.label); }).join('')
      + segBt('promo', '${T("Acheteurs promo")}') + '</div></div>';
    var mmS = D.segMeta.filter(function(x){ return x.key === SEGF; })[0];
    var defS = SEGF === 'promo' ? '${T("Ont utilisé une offre")}' : (mmS ? mmS.desc : '');
    var titre = SEGF === 'all' ? '${T("Tous les clients")}' : SEGF === 'promo' ? '${T("Acheteurs promo")}' : (mmS ? mmS.label : SEGF);
    var rows = D.clients.length ? D.clients.map(function(c){
      var col = c.daysSince > 60 ? 'var(--tx-err)' : c.daysSince > 30 ? 'var(--tx-att)' : 'var(--tx-ok)';
      return '<tr><td><div class="rf-prod"><span class="rf-av" aria-hidden="true">' + esc(ini(c.nom)) + '</span><span class="rf-nom">' + esc(c.nom || '—') + '</span></div></td><td style="color:var(--tx2)">' + esc(c.email || '—') + '</td>'
        + '<td><span class="badge def">' + esc(c.segLabel) + '</span></td><td class="ctr" style="font-weight:700">' + c.orderCount + '</td>'
        + '<td class="num" style="color:var(--tx-creme);font-weight:600">' + argent(c.totalSpent) + '</td>'
        + '<td style="color:var(--tx2)">' + esc(c.lastO || '—') + (c.daysSince !== null ? ' <span style="color:' + col + ';font-size:.7rem">(' + c.daysSince + ' ${T("j")})</span>' : '') + '</td>'
        + '<td class="ctr">' + (c.isPromo ? '<span style="color:var(--tx-err2);font-weight:700">✓</span>' : '<span style="color:var(--tx2)">—</span>') + '</td></tr>';
    }).join('') : '<tr><td colspan="7" class="vide">${T("Aucun client dans ce segment.")}</td></tr>';
    var reste = (D.filteredTotal > 50) ? '<tr><td colspan="7" class="vide">+' + (D.filteredTotal - 50) + ' ${T("autres — exportez en CSV pour la liste complète")}</td></tr>' : '';
    return cards
      + '<div class="carte sz-pagee"><h2><span>' + esc(titre) + ' — ' + nb2(D.filteredTotal, '${T("client")}', '${T("clients")}') + (defS ? '<span class="pub-def">' + esc(defS) + '</span>' : '') + '</span><span style="display:flex;gap:.5rem">'
      +   '<button class="ghost mini" data-act="export">${T("⬇ Exporter CSV")}</button>'
      +   (D.avecCourriel > 0 && PEUT.edit ? '<button class="prim mini" data-act="cibler"><span class="ic">📢</span> ${T("Cibler ce segment")}</button>' : '')
      + '</span></h2>'
      + '<div data-pages="publicite-segments"><table><thead><tr><th>${T("Client")}</th><th>${T("Courriel")}</th><th>${T("Segment")}</th><th class="ctr">${T("Cmd")}</th><th class="num">${T("Dépense")}</th><th>${T("Dernière cmd")}</th><th class="ctr">${T("Promo")}</th></tr></thead><tbody>' + rows + reste + '</tbody></table></div></div>';
  }

  /* ══ PROMOTIONS ════════════════════════════════════════════════════════════ */
  function vuePromos(){
    var t = D.totaux;
    var rows = D.perfs.length ? D.perfs.map(function(p){
      return '<tr><td><div class="rf-nom">' + esc(p.name) + '</div><div class="rf-sous"><span>' + esc(p.period) + '</span></div></td>'
        + '<td><span class="badge ' + (p.type === 'discount' ? 'err' : 'info') + '">' + (p.type === 'discount' ? '${T("Rabais auto")}' : '${T("Coupon")}') + '</span></td>'
        + '<td><strong style="color:var(--tx-err2)">' + esc(p.badge) + '</strong></td>'
        + '<td style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.76rem">' + esc(p.scope) + '</td>'
        + '<td class="ctr" style="font-weight:700">' + p.orders + '</td>'
        + '<td class="num">' + (p.orders > 0 ? argent(p.revenue) : '—') + '</td>'
        + '<td class="num" style="color:var(--tx-err2)">' + (p.savings > 0 ? '-' + argent(p.savings) : '—') + '</td>'
        + '<td><span class="badge ' + (p.active ? 'ok' : 'def') + '">' + (p.active ? '${T("Actif")}' : '${T("Inactif")}') + '</span></td></tr>';
    }).join('') : '<tr><td colspan="8" class="vide">${T("Aucune promotion.")}</td></tr>';
    return szTuiles('<div class="tuiles">'
      + '<div class="tuile"><div class="k"><span class="ic">📣</span> ${T("Promotions")}</div><div class="v">' + t.count + '</div><div class="z">' + nb2(t.active, '${T("active")}', '${T("actives")}') + '</div></div>'
      + '<div class="tuile"><div class="k"><span class="ic">📦</span> ${T("Cmd sous promo")}</div><div class="v">' + t.promoOrders + '</div><div class="z">' + t.promoConvRate + '${T("% des cmd")}</div></div>'
      + '<div class="tuile"><div class="k"><span class="ic">💰</span> ${T("Revenu (promo)")}</div><div class="v">' + argentK(t.totalPromoRev) + '</div></div>'
      + '<div class="tuile"><div class="k"><span class="ic">🎁</span> ${T("Économies accordées")}</div><div class="v">' + argentK(t.totalSavings) + '</div></div>'
      + '</div>')
      + '<div class="carte sz-pagee"><h2>${T("Toutes les offres")} &amp; ${T("coupons")}</h2><div data-pages="publicite-promos"><table><thead><tr><th>${T("Nom")}</th><th>${T("Type")}</th><th>${T("Rabais")}</th><th>${T("Portée")}</th><th class="ctr">${T("Cmd")}</th><th class="num">${T("Revenu")}</th><th class="num">${T("Économies")}</th><th>${T("Statut")}</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }

  /* ══ ATTRIBUTION SOCIALE + UTM ═════════════════════════════════════════════ */
  function lienUtm(){
    var med = UTM.source === 'email' ? 'email' : 'social';
    return (D.base || '') + '?utm_source=' + encodeURIComponent(UTM.source) + '&utm_medium=' + med + '&utm_campaign=' + encodeURIComponent(UTM.campaign) + UTM.dest;
  }
  function vueSocial(){
    var posts = D.posts.length ? D.posts.map(function(p){
      return '<tr><td style="white-space:nowrap;font-size:.74rem">' + esc(szQuand(p.date)) + '</td><td style="font-size:.74rem">' + esc(p.networks) + '</td>'
        + '<td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:.76rem" title="' + esc(p.content) + '">' + esc(p.content || '—') + '</td>'
        + '<td class="ctr"><strong style="color:' + (p.orders48h > 0 ? 'var(--tx-ok)' : 'var(--tx2)') + '">' + p.orders48h + '</strong></td>'
        + '<td class="num" style="color:' + (p.revenue48h > 0 ? 'var(--tx-creme)' : 'var(--tx2)') + '">' + (p.revenue48h > 0 ? argent(p.revenue48h) : '—') + '</td></tr>';
    }).join('') : '<tr><td colspan="5" class="vide">${T("Aucune publication dans l’historique.")}</td></tr>';
    var recs = D.recs.length ? D.recs.map(function(r){
      return '<div class="rec">' + r.icon + ' ' + esc(r.txt) + ' <button class="ghost mini" data-cibler="' + esc(r.seg) + '">${T("Cibler →")}</button></div>';
    }).join('') : '<div style="color:var(--tx2);font-size:.82rem">${T("Continuez à accumuler des données pour obtenir des recommandations.")}</div>';
    var src = ['facebook','instagram','pinterest','tiktok','email'].map(function(s){ return '<option value="' + s + '"' + (UTM.source === s ? ' selected' : '') + '>' + s.charAt(0).toUpperCase() + s.slice(1) + '</option>'; }).join('');
    var dst = [['#shop','${T("Boutique")}'],['#shop?cat=robes','${T("Robes")}'],['#shop?cat=hauts','${T("Hauts")}'],['#shop?cat=accessoires','${T("Accessoires")}'],['#giftcard','${T("Cartes-cadeaux")}']].map(function(d){ return '<option value="' + d[0] + '"' + (UTM.dest === d[0] ? ' selected' : '') + '>' + d[1] + '</option>'; }).join('');
    return '<div class="deuxb borne">'
      + '<div class="carte sz-pagee"><h2>${T("Publications sociales")} &amp; ${T("impact ventes")}</h2>'
      +   '<div style="font-size:.72rem;color:var(--tx2);margin:-.3rem 0 .4rem">${T("Commandes passées dans les 48 h suivant chaque publication")}</div>'
      +   '<div data-pages="publicite-social"><table><thead><tr><th>${T("Date")}</th><th>${T("Réseaux")}</th><th>${T("Contenu")}</th><th class="ctr">${T("Cmd 48h")}</th><th class="num">${T("Revenu 48h")}</th></tr></thead><tbody>' + posts + '</tbody></table></div></div>'
      + '<div style="display:flex;flex-direction:column;gap:.85rem">'
      +   '<div class="carte"><h2><span><span class="ic">🔗</span> ${T("Liens UTM trackés")}</span></h2>'
      +     '<div class="champ"><label for="utm-source">${T("Source")}</label><select id="utm-source" data-utm="source">' + src + '</select></div>'
      +     '<div class="champ"><label for="utm-campaign">${T("Campagne")}</label><input id="utm-campaign" data-utm="campaign" value="' + esc(UTM.campaign) + '"></div>'
      +     '<div class="champ"><label for="utm-dest">${T("Destination")}</label><select id="utm-dest" data-utm="dest">' + dst + '</select></div>'
      +     '<div class="champ" style="margin-bottom:0"><label for="utm-result">${T("Lien généré")}</label><div style="display:flex;gap:.35rem">'
      +       '<input id="utm-result" readonly class="mono" style="font-size:.6875rem" value="' + esc(lienUtm()) + '"><button class="ghost mini" data-act="copyutm">${T("Copier")}</button></div></div>'
      +   '</div>'
      +   '<div class="carte"><h2><span><span class="ic">💡</span> ${T("Recommandations")}</span></h2>' + recs + '</div>'
      + '</div></div>';
  }

  /* ══ CAMPAGNES ═════════════════════════════════════════════════════════════ */
  function vueCampaigns(){
    var rows = D.camps.length ? D.camps.map(function(c){
      return '<tr><td><div class="rf-nom">' + esc(c.name) + '</div>' + (c.promoLabel ? '<div class="rf-sous"><span class="ic">🎯</span><span>' + esc(c.promoLabel) + '</span></div>' : '') + '</td>'
        + '<td>' + esc(c.segLabel) + '</td><td><strong>' + c.audienceCount + '</strong> ${T("contact")}' + plur(c.audienceCount) + '</td>'
        + '<td style="font-size:.74rem;color:var(--tx2)">' + esc(c.channels || '—') + '</td><td style="font-size:.74rem;color:var(--tx2)">' + esc(szQuand(c.date)) + '</td>'
        + '<td><span class="badge ' + (c.status === 'sent' ? 'ok' : 'warn') + '">' + (c.status === 'sent' ? '${T("Envoyée")}' : '${T("Brouillon")}') + '</span></td>'
        + '<td class="num">' + (PEUT.edit ? ((c.status !== 'sent' ? '<button class="prim mini" data-launch="' + esc(c.id) + '">${T("Lancer")}</button> ' : '') + '<button class="ghost mini" data-del="' + esc(c.id) + '" style="color:var(--tx-err)">✕</button>') : '') + '</td></tr>';
    }).join('') : '<tr><td colspan="7" class="vide">${T("Aucune campagne. Créez la première !")}</td></tr>';
    return '<div style="display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap">'
      + '<div style="font-size:.82rem;color:var(--tx2)">${T("Créez des campagnes ciblées combinant publication sociale et infolettre selon les segments.")}</div>'
      + (PEUT.edit ? '<button class="prim" data-act="newcamp">${T("+ Nouvelle campagne")}</button>' : '') + '</div>'
      + '<div class="carte sz-pagee"><div data-pages="publicite-campagnes"><table><thead><tr><th>${T("Nom")}</th><th>${T("Segment")}</th><th>${T("Audience")}</th><th>${T("Canaux")}</th><th>${T("Date")}</th><th>${T("Statut")}</th><th class="num">${T("Actions")}</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';
  }
  function vueForm(){
    var segs = [['all','${T("Tous les clients")}'],['nouveau','${T("Nouveaux (1 cmd)")}'],['regulier','${T("Réguliers (2-4 cmd)")}'],['vip','${T("VIP (5+ cmd ou 500 $+)")}'],['inactif','${T("Inactifs (90j+)")}'],['promo','${T("Acheteurs promo")}']]
      .map(function(s){ return '<option value="' + s[0] + '"' + (FORM.seg0 === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('');
    var promos = '<option value="">${T("Aucune promotion liée")}</option>' + FORM.promos.map(function(p){ return '<option value="' + esc(p.id) + '">' + esc(p.label) + '</option>'; }).join('');
    /* RELOOKING 2026 (2026-10-04) : la campagne et son audience a gauche, le
       message et les canaux a droite ; chaque canal est un interrupteur (les
       identifiants cf-ch-* et leur .checked ne changent pas). */
    var canal = function(id, nom, aide, on){ return szInter('cf-ch-' + id, nom, aide, on); };
    return '<div class="voile" id="cf-voile"><div class="boite sz-fiche" role="dialog" aria-modal="true">'
      + '<div class="sz-fiche-tete"><h3>${T("Nouvelle campagne ciblée")}</h3>'
      + '<span class="st">${T("Une publication sociale et un courriel pour un segment de clients.")}</span></div>'
      + '<div class="sz-fiche-corps"><div class="sz-fiche-col">'
      + '<section class="sz-sect"><h4>${T("La campagne")}</h4>'
      + '<div class="champ"><label for="cf-name">${T("Nom de la campagne *")}</label><input id="cf-name" placeholder="${T("Promo Été 2026")}"></div>'
      + '<div class="champ"><label for="cf-promo">${T("Promotion associée (optionnel)")}</label><select id="cf-promo">' + promos + '</select></div>'
      + '</section>'
      + '<section class="sz-sect"><h4>${T("Audience")}</h4><div class="sz-g2">'
      +   '<div class="champ"><label for="cf-seg">${T("Segment ciblé")}</label><select id="cf-seg">' + segs + '</select></div>'
      +   '<div class="champ"><label>${T("Audience estimée")}</label><div class="aud" id="cf-aud">' + FORM.audienceCount + ' ${T("contact")}' + plur(FORM.audienceCount) + '</div></div>'
      + '</div></section>'
      + '</div><div class="sz-fiche-col">'
      + '<section class="sz-sect"><h4>${T("Message")}</h4>'
      + '<div class="champ"><label for="cf-msg">${T("Message *")}</label><textarea id="cf-msg" maxlength="2000" rows="4" placeholder="${T("Découvrez nos offres exclusives !")}"></textarea></div>'
      + '</section>'
      + '<section class="sz-sect"><h4>${T("Canaux de diffusion")}</h4>'
      +   canal('facebook', '${T("Facebook")}', '${T("Publication sur la page de la boutique.")}', true)
      +   canal('instagram', '${T("Instagram")}', '${T("Publication sur le compte de la boutique.")}', true)
      +   canal('newsletter', '${T("Infolettre")}', '${T("Courriel aux abonnés du segment.")}', false)
      +   canal('pinterest', '${T("Pinterest")}', '${T("Épingle sur le tableau de la boutique.")}', false)
      + '</section></div></div>'
      + '<div class="pied-boite"><button class="gauche" data-cf="annuler">${T("Annuler")}</button>'
      +   '<button data-cf="brouillon">${T("Sauvegarder brouillon")}</button>'
      +   '<button class="prim" data-cf="lancer">${T("Sauvegarder")} &amp; ${T("Lancer")}</button></div>'
      + '</div></div>';
  }

  /* ══ SATISFACTION ══════════════════════════════════════════════════════════ */
  function vueSatisfaction(){
    if (D.indisponible) return '<div class="vide">${T("Module chat non chargé.")}</div>';
    if (!D.rated) return '<div class="carte"><div class="vide"><div style="font-size:2rem"><span class="ic">💬</span></div>${T("Aucune évaluation chat pour le moment.")}<br><span style="font-size:.8rem">${T("Les données apparaissent après que des clients aient noté leur conversation.")}</span></div></div>';
    /* Lot F (2026-10-26) : une barre coupee, une legende, la couverture en une ligne ; les commentaires en rangs,
       la pastille « satisfait / insatisfait » d abord (la meme que la fenetre Chat). */
    var pc = function(v){ return D.rated ? Math.round(v / D.rated * 100) : 0; };
    var VERT = '#4ade80', ROUGE = '#f87171';
    var comments = D.comments.length ? '<div class="carte sz-pagee"><h2>${T("Commentaires récents")}</h2><div data-pages="publicite-commentaires">' + D.comments.map(function(c){
      return '<div class="pub-com">' + (c.score ? '<span class="badge ok">${T("satisfait")}</span>' : '<span class="badge err">${T("insatisfait")}</span>')
        + '<div class="tx"><div>« ' + esc(c.comment) + ' »</div><small>' + esc(c.name) + ' · ' + esc(szQuand(c.date)) + '</small></div></div>';
    }).join('') + '</div></div>' : '';
    /* ⚠ PLUS DE TUILES (2026-10-25, audit) : le taux et toute la carte de
       repartition etaient dans szTuiles(), qui rend '' depuis la regle du
       2026-10-16 (aucune cellule de chiffres hors du tableau de bord) — l onglet
       n avait plus que ses commentaires, ou rien. Le taux devient UNE LIGNE de la
       carte de repartition, qui sort de l enveloppe. */
    return '<div class="carte"><h2>${T("Répartition des évaluations")}</h2>'
      +   '<div class="pub-sat"><b style="color:' + (D.rate >= 70 ? 'var(--tx-ok)' : 'var(--tx-err)') + '">' + szNombre(D.rate, 1) + ' %</b><span>${T("Taux de satisfaction")}</span></div>'
      +   '<div class="pub-barre"><i style="flex:' + D.satisfied + ' 1 0;background:' + VERT + '"></i><i style="flex:' + D.unsatisfied + ' 1 0;background:' + ROUGE + '"></i></div>'
      +   '<div class="pub-leg"><span><i style="background:' + VERT + '"></i>${T("Satisfaits")} <b>' + D.satisfied + '</b> (' + pc(D.satisfied) + ' %)</span>'
      +   '<span><i style="background:' + ROUGE + '"></i>${T("Insatisfaits")} <b>' + D.unsatisfied + '</b> (' + pc(D.unsatisfied) + ' %)</span></div>'
      +   '<div class="pub-note">' + D.rated + '${T(" éval. sur ")}' + D.total + ' ${T("conversations")} (' + (D.total ? Math.round(D.rated / D.total * 100) : 0) + '${T("% de couverture)")}</div></div>'
      + comments;
  }

  /* ══ DESSIN ════════════════════════════════════════════════════════════════ */
  function dessiner(){
    if (!D) return;
    dessinerOnglets();
    sous.textContent = PEUT.edit ? '' : '${T("Lecture seule")}';
    var h = TAB === 'segments' ? vueSegments() : TAB === 'promos' ? vuePromos()
      : TAB === 'social' ? vueSocial() : TAB === 'campaigns' ? vueCampaigns()
      : TAB === 'satisfaction' ? vueSatisfaction() : vueOverview();
    if (FORM && TAB === 'campaigns') h += vueForm();
    corps.innerHTML = h;
  }

  /* ══ GESTES ════════════════════════════════════════════════════════════════ */
  function exporter(){
    appeler('analytics:segExport', { seg:SEGF }).then(function(r){
      /* Deux phrases entieres (2026-10-25, audit) : un << s >> colle a la traduction donnait << exporteds >>. */
      if (r && r.ok) dire(r.n + ' ' + szPl(r.n, '${T("client exporté dans la fenêtre principale.")}', '${T("clients exportés dans la fenêtre principale.")}'), 'bon');
      else dire(expliquer(r), 'err');
    });
  }
  /* (2026-11-27, phase 2) « Nouvelle campagne ciblée » s ouvre dans une VRAIE FENETRE (szBoite) ; a sa
     fermeture, on montre les campagnes, relues (comme avant, l ouverture menait a cet onglet). */
  function ouvrirForm(seg){
    szBoite('campagne', { seg: seg || 'all' }, function(){ ouvrirFormIci(seg); }).then(function(r){
      if (!r) return;
      TAB = 'campaigns'; relire();
    });
  }
  function ouvrirFormIci(seg){
    appeler('analytics:campForm', { seg: seg || 'all' }).then(function(r){
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      FORM = { seg0:r.seg0, audienceCount:r.audienceCount, promos:r.promos };
      if (TAB !== 'campaigns') { TAB = 'campaigns'; charger().then(function(ok){ if (ok) dessiner(); }); }
      else dessiner();
    });
  }
  function majAudience(){
    var seg = val('cf-seg');
    appeler('analytics:audience', { seg:seg }).then(function(r){
      var el = document.getElementById('cf-aud');
      if (el && r && r.ok) el.textContent = r.count + ' '
        + (r.count !== 1 ? '${T("contacts")}' : '${T("contact")}');
    });
  }
  // (2026-10-19, lot M) Un enregistrement / un lancement à la fois : les boutons attendent le verdict.
  var PUB_OCCUPE = false;
  function enregistrerCamp(launch){
    if (PUB_OCCUPE) return;
    var channels = ['facebook','instagram','newsletter','pinterest'].filter(function(c){ return chk('cf-ch-' + c); });
    var d = { name:val('cf-name'), segment:val('cf-seg'), promoId:val('cf-promo') || null, message:val('cf-msg'), channels:channels, launch:launch };
    dire('${T("Enregistrement…")}');
    PUB_OCCUPE = true; basculerBoutons(true);
    appeler('analytics:campSave', d).then(function(r){
      PUB_OCCUPE = false; basculerBoutons(false);
      if (!r || !r.ok) { dire(expliquer(r), 'err'); return; }
      FORM = null;
      relire().then(function(){
        // ⚠ Le canal infolettre de Publicité n'ENVOIE aucun courriel : on le dit (l'envoi se fait dans Infolettre).
        var m = r.launched ? ('${T("Campagne lancée ! ")}' + r.audienceCount + ' ${T("contact")}' + plur(r.audienceCount)
          + (r.mailCount ? ' · ' + r.mailCount + ' ${T("client(s) avec courriel visé(s) — aucun courriel n’est envoyé d’ici : créez la campagne dans Infolettre.")}' : '')) : '${T("Brouillon enregistré.")}';
        dire(m, 'bon');
      });
    });
  }
  /* La confirmation d un lancement (2026-10-25, audit) : il publie TOUT DE SUITE sur les reseaux. */
  function confirmerLancement(nom, audience, canaux){
    return szConfirmer({ prudent: true, titre: '${T("Lancer la campagne")}',
      texte: '${T("La campagne")} « ' + (nom || '—') + ' » ${T("sera publiée tout de suite sur les canaux choisis.")}',
      details: [['${T("Audience")}', audience], ['${T("Canaux")}', canaux]],
      oui: '${T("Lancer la campagne")}' });
  }
  function basculerBoutons(off){
    var bs = document.querySelectorAll('[data-cf="lancer"],[data-cf="brouillon"],[data-launch]');
    for (var i = 0; i < bs.length; i++) bs[i].disabled = !!off;
  }
  function copierUtm(){
    var el = document.getElementById('utm-result'); if (!el) return;
    try {
      if (navigator.clipboard) navigator.clipboard.writeText(el.value).then(function(){ dire('${T("Lien copié.")}', 'bon'); }).catch(function(){ el.select(); document.execCommand('copy'); dire('${T("Lien copié.")}', 'bon'); });
      else { el.select(); document.execCommand('copy'); dire('${T("Lien copié.")}', 'bon'); }
    } catch(e){ dire('${T("Copie impossible.")}', 'err'); }
  }

  document.addEventListener('click', function(e){
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest('button'); var seg = t.closest('[data-seg]');
    if (FORM) {
      if (!b) return;
      var cf = b.getAttribute('data-cf');
      if (cf === 'annuler') { FORM = null; dessiner(); return; }
      if (cf === 'brouillon') { enregistrerCamp(false); return; }
      /* (2026-10-25, audit) Lancer PUBLIE sur les reseaux : on confirme d abord. */
      if (cf === 'lancer') {
        var chs = ['facebook','instagram','newsletter','pinterest'].filter(function(c){ return chk('cf-ch-' + c); });
        var aud = document.getElementById('cf-aud');
        confirmerLancement(val('cf-name'), aud ? aud.textContent : '—', chs.join(', ') || '—').then(function(ok){ if (ok) enregistrerCamp(true); });
        return;
      }
      return;
    }
    if (seg) { SEGF = seg.getAttribute('data-seg'); charger().then(function(ok){ if (ok) dessiner(); }); return; }
    if (!b) return;
    var g = function(n){ return b.getAttribute(n); };
    if (g('data-tab')) { TAB = g('data-tab'); charger().then(function(ok){ if (ok) dessiner(); }); return; }
    var act = g('data-act');
    if (act === 'export') exporter();
    else if (act === 'cibler') ouvrirForm(SEGF);
    else if (act === 'newcamp') ouvrirForm('all');
    else if (act === 'copyutm') copierUtm();
    else if (act === 'reessayer') relire();
    else if (g('data-cibler')) { SEGF = g('data-cibler'); TAB = 'segments'; charger().then(function(ok){ if (ok) dessiner(); }); }
    else if (g('data-launch')) { if (PUB_OCCUPE) return;
      var cL = (D.camps || []).filter(function(x){ return String(x.id) === g('data-launch'); })[0] || {};
      confirmerLancement(cL.name || '—', String(cL.audienceCount == null ? '—' : cL.audienceCount), cL.channels || '—').then(function(ok){
      if (!ok || PUB_OCCUPE) return; PUB_OCCUPE = true; b.disabled = true;
      appeler('analytics:campLaunch', { id:g('data-launch') }).then(function(r){ PUB_OCCUPE = false; if (!r || !r.ok) { b.disabled = false; dire(r && r.motif === 'deja_lancee' ? '${T("Cette campagne est déjà lancée.")}' : expliquer(r), 'err'); relire(); return; } relire().then(function(){ dire('${T("Campagne lancée.")}', 'bon'); }); }); }); }
    else if (g('data-del')) {
      /* (2026-10-25, audit) Le ✕ supprimait d un clic : on confirme, dans sa boite. */
      var idD = g('data-del'), cD = (D.camps || []).filter(function(x){ return String(x.id) === idD; })[0] || {};
      szConfirmer({ danger: true, titre: '${T("Supprimer la campagne")}',
        texte: '${T("La campagne")} « ' + (cD.name || idD) + ' » ${T("sera supprimée définitivement. Cette action est irréversible.")}',
        oui: '${T("Supprimer la campagne")}' }).then(function(ok){
        if (!ok) return;
        appeler('analytics:campDelete', { id:idD }).then(function(r){ if (!r || !r.ok) { dire(expliquer(r), 'err'); return; } relire().then(function(){ dire('${T("Campagne supprimée.")}', 'att'); }); });
      });
    }
  });

  document.addEventListener('change', function(e){
    var t = e.target; if (!t || !t.getAttribute) return;
    if (t.id === 'cf-seg') { majAudience(); return; }
    var u = t.getAttribute('data-utm');
    if (u) { UTM[u] = t.value; var r = document.getElementById('utm-result'); if (r) r.value = lienUtm(); }
  });
  document.addEventListener('input', function(e){
    var t = e.target; if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-utm') === 'campaign') { UTM.campaign = t.value; var r = document.getElementById('utm-result'); if (r) r.value = lienUtm(); }
  });
  document.addEventListener('keydown', function(e){
    if (e.key !== 'Escape') return;
    /* (2026-10-25, audit) Echap ne jette plus un nom ou un message tapes : on demande. */
    if (FORM) {
      if (!(String(val('cf-name') || '').trim() || String(val('cf-msg') || '').trim())) { FORM = null; dessiner(); return; }
      szConfirmer({ danger: true, titre: '${T("Abandonner la campagne ?")}',
        texte: '${T("Le nom et le message tapés seront perdus.")}',
        oui: '${T("Abandonner")}' }).then(function(ok){ if (ok) { FORM = null; dessiner(); } });
      return;
    }
    if (P && P.fermer) P.fermer();
  });

  window.szModeAncre = function(actif){ document.documentElement.classList.toggle('ancre', !!actif); };

  charger().then(function(ok){
    if (!ok) return;
    dessiner();
    // En fenetre fille (szBoite) : la fiche de campagne demandee, seule a l ecran.
    if (szBoiteSiDemandee({ campagne: function(a){ ouvrirFormIci((a && a.seg) || 'all'); } })) return;
    ${ouvreForm ? 'if (PEUT.edit) ouvrirForm("all");' : ''}
  });
})();
</script></body></html>`;
}

module.exports = { pagePublicite };
