'use strict';

/*
 * FENÊTRE « JOURNAUX » — NATIVE (#7, Lot 7a)
 * =============================================================================
 * Réunit les 4 journaux existants en une fenêtre ancrable : Accès (connexions,
 * MFA, géo, actions), Automatisations (crons), Impressions (agent / navigateur /
 * Bluetooth), SMS, Accès aux liens, Recherches sans résultat.
 * ⚠ Les journaux de RÉVISIONS et d'impressions promo vivent encore dans leurs
 * modules — ils sont attachés à une fiche, pas à l'entreprise.
 *
 * ⚠ LES VERROUS NE SONT PLUS ICI (#35). Ils ont eu leur onglet jusqu'au
 * 3.39.0 : c'était une erreur de rangement. Un journal est une ARCHIVE — on le
 * consulte après coup ; un verrou est un ÉTAT VIVANT — qui travaille sur quoi
 * MAINTENANT. Rangé parmi les archives, l'écran restait figé : un verrou libéré
 * s'affichait encore comme s'il bloquait. Ils vivent désormais dans
 * `verrous.js`, qui se rafraîchit tout seul — le bouton en tête y mène.
 *
 * Lecture par `journal:donnees` (local, rapide). Les EXPORTS CSV suivent le patron « fenêtre pilote » : c'est la PAGE
 * qui télécharge (createObjectURL + suivi des téléchargements), pas la fenêtre.
 *
 * ⚠ ANCRÉE = PLEINE PAGE. ⚠ Aucun caractère accent grave dans la portion script.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, LIEU } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la langue du
   poste. ⚠⚠ On ne traduit QUE ce qui se lit — les adresses IP, les noms
   d'imprimante, les termes cherchés et le détail d'une entrée viennent du
   journal lui-même, et ne passent jamais par le dictionnaire. */
const T = require('../langue').tr('journaux');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;padding:.55rem 1.1rem;
  border-bottom:1px solid var(--v08);background:linear-gradient(180deg,#131c2b,#0e1522)}
.onglets{flex:0 0 auto;display:flex;gap:.1rem;flex-wrap:wrap;padding:.35rem 1rem 0;border-bottom:1px solid var(--v08)}
.onglets button{font:inherit;font-size:.82rem;white-space:nowrap;background:none;border:none;color:var(--tx2);padding:.5rem .85rem;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px}
.onglets button.on{color:var(--tx-or);border-bottom-color:var(--or);font-weight:700}
/* (2026-12-03, relooking) le titre de l onglet et sa phrase */
.jo-ent{flex:0 0 auto;margin:0 0 .8rem}
.jo-ent h2{margin:0 0 .15rem;font:750 1.2rem/1.2 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:-.01em}
.jo-ent p{margin:0;font-size:.8rem;color:var(--tx2)}
/* Aucune glissiere (2026-10-12) : le corps ne defile plus, il se dispose en colonne et la
   carte de chaque onglet (sz-pagee) prend la hauteur qui reste ; sa liste va en PAGES
   mesurees (JS_PAGES du socle). */
.corps{flex:1 1 auto;min-height:0;padding:1rem 1.1rem;overflow:hidden;display:flex;flex-direction:column}
.carte{background:var(--v03);border:1px solid var(--v08);border-radius:12px;padding:1rem 1.1rem;margin:0 0 1.1rem}
.barre{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin:0 0 .9rem}
.barre .pousse{flex:1}
.stat-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.8rem;margin:0 0 1rem}
@media(max-width:820px){.stat-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
/* ══ LA REFONTE DE L INVENTAIRE, APPLIQUEE AUX JOURNAUX (2026-09-25) ════════
   Dix vues, trois pieces communes : on refait les PIECES, pas les dix
   gabarits — les compteurs (.stat, .kpi) prennent les mesures des tuiles, le
   tableau (.tb) quitte border-collapse pour les cartes du socle, la pastille
   (.pill) prend le point et les mesures de rf-pill. Aucun geste, aucun
   crochet, aucun texte ne change. */
.stat{background:var(--f-carte);border:1px solid var(--v07);border-radius:14px;padding:.85rem 1rem;min-width:0}
.stat .l{font-size:.76rem;font-weight:600;color:var(--tx2)}
.stat .v{font-size:1.75rem;font-weight:800;line-height:1.15;margin-top:.2rem}
select.t{background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;color:var(--tx);font:inherit;font-size:.82rem;padding:.4rem .6rem}
.b{font:inherit;font-size:.8rem;border:1px solid var(--v16);border-radius:8px;padding:.42rem .8rem;background:var(--v05);color:var(--tx);cursor:pointer;white-space:nowrap}
.b:hover{background:var(--v09)}
.b.dgr{color:var(--tx-f6a6a6);border-color:rgba(248,113,113,.35)}
.b.dgr:hover{background:rgba(248,113,113,.16)}
table.tb{width:100%}
table.tb th{text-align:left;text-transform:uppercase;font-weight:700;white-space:nowrap}
table.tb td{font-size:.82rem;vertical-align:top}
.pill{display:inline-flex;align-items:center;gap:.4rem;font-size:.72rem;font-weight:600;padding:.22rem .65rem;
  border-radius:99px;white-space:nowrap}
.pill::before{content:"";width:6px;height:6px;border-radius:99px;background:currentColor;flex:0 0 auto}
.mono{font-family:ui-monospace,Consolas,monospace;font-size:.78rem}
.mut{color:var(--tx2)}.sub{font-size:.72rem;color:var(--tx-gris)}
.kpis{display:flex;gap:.6rem;flex-wrap:wrap;margin:0 0 1rem}
.kpi{background:var(--f-carte);border:1px solid var(--v07);border-radius:14px;padding:.7rem .95rem;min-width:120px}
.kpi .v{font-size:1.45rem;font-weight:800;line-height:1.1}.kpi .l{font-size:.74rem;font-weight:600;color:var(--tx2)}
.note{background:var(--v04);border:1px solid var(--v10);border-radius:9px;padding:.8rem 1rem;font-size:.82rem;color:var(--tx2);line-height:1.55;margin:0 0 1rem}
.note b{color:var(--tx)}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
.vide{padding:1.5rem;text-align:center;color:var(--tx2);font-size:.82rem}
.mini{font:inherit;font-size:.74rem;padding:.14rem .5rem;border:1px solid var(--v16);border-radius:7px;background:var(--v05);color:var(--tx);cursor:pointer}
/* La zone mesurable de la pagination auto (#31) : une hauteur REELLE. Elle ne vient plus
   d un max-height a glissiere (2026-10-12) : la carte sz-pagee la borne, rien ne defile. */
.liste{flex:1 1 auto;min-height:0;overflow:hidden}
/* La recherche inter-journaux : un seul tableau, chaque journal ouvre par sa ligne de titre. */
tr.r-grp td{background:none!important;border:0!important;padding:.9rem 0 .3rem!important}
tr.r-grp .barre{margin:0}
.pagi{display:flex;align-items:center;justify-content:flex-end;gap:.5rem;
  padding-top:.45rem;font-size:.75rem;color:var(--tx2)}
.barre select{font:inherit;font-size:.76rem;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:7px;padding:.12rem .4rem}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

function pageJournaux(onglet) {
  var brut = String(onglet||'');
  // Ouverture directe sur une RECHERCHE (pour le banc, qui ne clique pas) :
  // 'q-<terme>' ouvre l'onglet Recherche et lance la recherche du terme.
  var RQINIT0 = '';
  if (brut.indexOf('q-') === 0) { RQINIT0 = brut.slice(2).replace(/[^A-Za-z0-9._@-]/g, ''); brut = 'recherche'; }
  /* ⚠ 'journal' EST ENCORE ACCEPTÉ ET MÈNE À L'ONGLET DES ENVOIS. C'était le
     nom de la fenêtre qui a été repliée ici le 2026-09-13 : un raccourci, un
     signet ou une coquille plus ancienne peut encore le passer, et tomber sur
     l'onglet « Accès » sans explication serait pire que d'arriver au bon
     endroit. Même égard que pour 'securite' dans la fenêtre des accès. */
  if (brut === 'journal') brut = 'envois';
  const ONGLET0 = (['recherche','acces','automatisations','envois','impressions','sms','appels','comptable','recherches','jserreurs'].indexOf(brut) >= 0) ? brut : 'acces';
  return `${TETE()}
<title>${T("Journaux — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.journaux}</span><h1>${T("Journaux")}</h1></div>
<div class="onglets" id="onglets"></div>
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
  // Aller directement à un onglet quand la fenêtre est DÉJÀ ouverte (lien de
  // retour depuis une autre fenêtre — #7 7b-2c).
  window.szAllerOnglet = function(t){
    if (['recherche','acces','automatisations','envois','impressions','sms','appels','comptable','recherches','jserreurs'].indexOf(String(t||'')) < 0) return;
    ONGLET = String(t); rendre();
  };
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('journaux')}
  var corps = document.getElementById('corps');
  /* ⚠⚠ IL Y AVAIT ICI UN cpt(n, tot) QUI DISAIT EXACTEMENT << 300 sur 5 000 >>,
     ET PERSONNE NE L APPELAIT. Ecrit avec la bonne intention, jamais branche :
     les cinq listes de cette fenetre affichaient a cote un total NU, au-dessus
     d un tableau coupe a 300. La regle etait donc ecrite TROIS fois dans le
     depot — ici, dans fidelisation.js, et dans l en-tete d un coeur — et
     appliquee UNE seule.
     Elle vit maintenant dans JS_COMPTE (socle.js) sous le nom szCompte, joint a
     JS_DIRE : une seule definition, 78 fenetres. Ce commentaire reste pour qu on
     n en reecrive pas une quatrieme.
     ⚠ Une fonction utilitaire sans appelant ne se voit pas a la relecture : elle
     ressemble a du soin. C est le banc des plafonds, cote site, qui a mene ici. */
  var ongletsEl = document.getElementById('onglets');
  var D = null, OCCUPE = false;
  // Bouton « Vider » du journal des erreurs : arme au premier clic, agit au
  // second. Desarme en changeant d onglet (voir la fonction rendre).
  var JS_ARME = false;
  var ONGLET = '${ONGLET0}';
  var PF_TYPE = 'all', PF_VIA = 'all';   // filtres de l'onglet Impressions
  var RQ = '', RRES = null;   // recherche inter-journaux : terme + résultats
  var RQINIT = '${RQINIT0}';  // terme à lancer automatiquement à l'ouverture (banc)

  /* ⚠⚠ « JOURNAL D'ENVOI » A REJOINT CETTE FENÊTRE LE 2026-09-13, à sa demande :
     « cela devrait aller dans les journaux et avoir sa propre onglet aussi et
     disparaître de marketing ». Il avait un écran à lui sous Marketing — et
     c'était bien un JOURNAL : qui a reçu quoi, quand, et si c'est parti. Le
     chercher ailleurs que dans les journaux était une devinette de plus.
     ⚠ IL EST PLACÉ APRÈS « Automatisations » et non en fin de liste : les deux
     racontent la même histoire (ce que la boutique a envoyé toute seule), et
     on passe de l'un à l'autre en enquêtant. */
  var ONGLETS = [ ['recherche','${T("Recherche")}'], ['acces','${T("Accès")}'], ['automatisations','${T("Automatisations")}'], ['envois','${T("Journal d’envoi")}'], ['impressions','${T("Impressions")}'], ['sms','SMS'], ['appels','${T("Appels")}'], ['comptable','${T("Accès aux liens")}'], ['recherches','${T("Sans résultat")}'], ['jserreurs','${T("Erreurs des clients")}'] ];
  var SMS_D = null, COMPTA_D = null, APP_D = null;   /* APP_D : appels Twilio (2026-10-03) */   // journaux SERVEUR (chargés à la visite de l'onglet)
  /* ⚠ L'ÉTAT DU JOURNAL D'ENVOI, chargé à la visite de l'onglet comme les deux
     ci-dessus : le coeur journal:liste exige le droit newsletter, qui n'est
     pas celui qui ouvre cette fenêtre. On ne va donc pas le chercher tant que
     personne ne l'a demandé — sinon chaque ouverture des Journaux commencerait
     par un refus inscrit nulle part. */
  var ENV_D = null;
  var ENV_Q = '', ENV_ECHECS = false, ENV_ARME = false;

  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  /* « 13 août 2026, 08:00:12 » plutôt que « 2026-08-13 08 h 00 min 12 s » (le format
     par defaut de fr-CA) : un journal garde ses secondes, mais se lit d un coup d oeil. */
  function fdate(ts){ if (!ts) return '—'; try { var d = new Date(ts); if (isNaN(d)) return '—';
    var p = function(n){ return (n < 10 ? '0' : '') + n; };
    return d.toLocaleDateString('${LIEU()}', { dateStyle: 'medium' }) + ', ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()); } catch(e){ return '—'; } }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:'${T("Aucune session ouverte. Connectez-vous dans la fenêtre principale.")}',
    droit:'${T("Votre rôle ne donne pas accès aux journaux.")}',
    pont_indisponible:'${T("La fenêtre principale ne répond pas.")}',
    delai:"${T('La fenêtre principale n\'a pas répondu à temps.')}",
    operation_inconnue:'${T("Cette version de l’application ne connaît pas cette opération.")}',
    echec:'${T("L’opération a échoué.")}'
  };
  function expliquer(r){ var m=r&&r.motif; return (MOTIFS[m]||('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}'+esc(m||'?')+'.'))+(r&&r.detail?' — '+esc(r.detail):''); }
  function appeler(op, args){
    var p; try { p = P.appeler.apply(P, [op].concat(args||[])); } catch(e){ return Promise.resolve({ok:false,motif:'pont_indisponible'}); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ok:false,motif:'pont_indisponible'});
    return p.then(function(r){ return r||{ok:false,motif:'echec'}; }).catch(function(e){ return {ok:false,motif:'echec',detail:(e&&e.message)||e}; });
  }

  /* ⚠ LE CHEMIN VERS LES VERROUS RESTE VISIBLE (#35). On a deplace un ecran,
     pas supprime une fonction : sans ce bouton, un administrateur général qui
     connaissait l onglet le chercherait indefiniment. Il n apparait que pour
     ceux qui y ont droit — le COEUR refuse les autres de toute facon. */
  function boutonVerrous(){
    var t = document.querySelector('.tete'); if (!t) return;
    var b = document.getElementById('j-verrous');
    if (!(D && D.isSuper)) { if (b && b.parentNode) b.parentNode.removeChild(b); return; }
    if (b) return;
    b = document.createElement('button');
    b.id = 'j-verrous'; b.type = 'button'; b.className = 'mini';
    b.style.marginLeft = '.6rem';
    b.textContent = '${T("Verrous")}';
    b.title = '${T("Qui tient une fiche en ce moment (écran à part, en direct)")}';
    b.onclick = function(){ if (P && P.ouvrirModule) P.ouvrirModule('verrous'); };
    var d = document.getElementById('sz-detacher');
    if (d) t.insertBefore(b, d); else t.appendChild(b);
  }

  function tabs(){
    var h='';
    for (var i=0;i<ONGLETS.length;i++){ var o=ONGLETS[i];
      h+='<button data-k="'+o[0]+'" class="'+(ONGLET===o[0]?'on':'')+'">'+esc(o[1])+'</button>'; }
    ongletsEl.innerHTML=h;
    var bs=ongletsEl.querySelectorAll('button');
    for (var j=0;j<bs.length;j++) bs[j].onclick=function(){ ONGLET=this.getAttribute('data-k'); rendre(); };
  }

  // ── Recherche inter-journaux ─────────────────────────────────────
  function vueRecherche(){
    var h = '<div class="carte sz-pagee"><div class="barre">'
      + '<input aria-label="${T("Rechercher dans TOUS les journaux (IP, nom, courriel, no de commande, imprimante…)")}" class="t" id="r-q" placeholder="${T("Rechercher dans TOUS les journaux (IP, nom, courriel, no de commande, imprimante…)")}" value="'+esc(RQ)+'" style="flex:1;min-width:220px">'
      + '<button class="b" id="r-go"><span class="ic">🔎</span> ${T("Rechercher")}</button></div>'
      + '<div class="sub">${T("Le terme est cherché dans tous les champs de chaque journal (accès, automatisations, impressions). Minimum 2 caractères.")}</div>'
      + '<div id="r-res" data-pages="journaux-recherche">'+(RRES ? resultatsHtml() : '<div class="vide">${T("Tapez un terme puis « Rechercher ».")}</div>')+'</div></div>';
    corps.innerHTML = h;
    var q=document.getElementById('r-q');
    var go=document.getElementById('r-go');
    if (go) go.onclick=lancerRecherche;
    if (q){ q.focus(); q.onkeydown=function(e){ if (e.key==='Enter'){ e.preventDefault(); lancerRecherche(); } }; }
    if (RQINIT && RRES===null){ RQ=RQINIT; RQINIT=''; if (q) q.value=RQ; lancerRecherche(); }
  }
  function matchAny(ql, vals){ for (var i=0;i<vals.length;i++){ if (String(vals[i]==null?'':vals[i]).toLowerCase().indexOf(ql) >= 0) return true; } return false; }
  function lancerRecherche(){
    var q=document.getElementById('r-q'); RQ=q?String(q.value||''):RQ;
    var ql = RQ.trim().toLowerCase();
    if (ql.length < 2){ RRES={ tropCourt:true, groupes:[], total:0 }; peindreResultats(); return; }
    if (OCCUPE) return; OCCUPE=true; dire('${T("Recherche dans tous les journaux…")}');
    // Journaux LOCAUX (accès, automatisations, impressions, sans résultat) par le
    // cœur ; journaux SERVEUR (SMS, comptable) récupérés puis filtrés ici — pour
    // que « une IP » ressorte VRAIMENT de tous les journaux.
    appeler('journal:recherche',[RQ]).then(function(r){
      var groupes = (r && r.ok && r.groupes) ? r.groupes.slice() : [];
      var total = (r && r.ok) ? (r.total||0) : 0;
      return Promise.all([ appeler('journal:sms',[]), appeler('liens:journal',[{canal:''}]) ]).then(function(res){
        var smsR=res[0], cpR=res[1];
        if (smsR && smsR.ok){
          var sm=(smsR.sms||[]).filter(function(s){ return matchAny(ql,[s.from,s.to,s.body,s.direction,s.date]); })
            .map(function(s){ return { date:s.date, direction:s.direction, from:s.from, to:s.to, body:s.body }; });
          if (sm.length){ groupes.push({ cle:'sms', label:'SMS', onglet:'sms', total:sm.length, entrees:sm.slice(0,200) }); total+=sm.length; }
        }
        if (cpR && cpR.ok){
          var cp=(cpR.journal||[]).filter(function(e){ return matchAny(ql,[e.canal,e.genre,e.ip,e.lienId,e.detail,e.qui,e.au]); })
            .map(function(e){ return { au:e.au, canal:e.canal, genre:e.genre, ip:e.ip, lienId:e.lienId, detail:e.detail, qui:e.qui }; });
          if (cp.length){ groupes.push({ cle:'comptable', label:'${T("Accès comptables")}', onglet:'comptable', total:cp.length, entrees:cp.slice(0,200) }); total+=cp.length; }
        }
        OCCUPE=false; RRES={ ok:true, q:RQ, total:total, groupes:groupes }; peindreResultats();
        dire(total?(total+' '+szPl(total,'${T("résultat dans tous les journaux.")}','${T("résultats dans tous les journaux.")}')):'${T("Aucun résultat.")}', 'bon');
      });
    }).catch(function(){ OCCUPE=false; dire('${T("Échec de la recherche.")}', 'err'); });
  }
  function peindreResultats(){ var el=document.getElementById('r-res'); if (el) el.innerHTML=resultatsHtml(); brancherResultats(); }
  function resultatsHtml(){
    if (RRES && RRES.tropCourt) return '<div class="vide">${T("Entrez au moins 2 caractères.")}</div>';
    var groupes = (RRES&&RRES.groupes)||[];
    if (!groupes.length) return '<div class="vide">${T("Aucun résultat pour «")} '+esc(RRES?RRES.q:'')+' ».</div>';
    /* UN SEUL tableau pour tous les journaux (2026-10-12) : le socle pagine les lignes du
       premier tbody ; chaque journal y ouvre par une ligne de titre (tr.r-grp). */
    var h='<table class="tb"><tbody>';
    for (var g=0;g<groupes.length;g++){ var grp=groupes[g], e=grp.entrees||[];
      h += '<tr class="r-grp"><td colspan="6"><div class="barre"><strong>'+esc(szTd(grp.label))+' <span class="mut">('+(grp.total||e.length)+')</span></strong>'
        + '<span class="pousse"></span><button class="b" data-goto="'+esc(grp.onglet)+'">${T("Ouvrir cet onglet")}</button></div></td></tr>';
      for (var i=0;i<e.length;i++){ var x=e[i];
        if (grp.cle==='acces'){
          var t=TYPE[x.type]||{bg:'var(--v06)',c:'var(--tx2)',l:x.type};
          h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(x.ts))+'</td>'
            + '<td><span class="pill '+(t.k||'')+'">'+esc(t.l)+'</span></td>'
            + '<td>'+esc(x.nom||'—')+'<div class="sub">'+esc(x.email)+'</div></td>'
            + '<td class="mono">'+esc(x.ip||'—')+'</td><td>'+esc(x.pays||'')+'</td><td>'+esc(szTd(x.action||''))+'</td></tr>';
        } else if (grp.cle==='automatisations'){
          h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(x.ts))+'</td><td><span class="pill" style="background:var(--v06);color:var(--tx-c3cede)">'+esc(SECT[x.section]||x.section||'—')+'</span></td><td>'+esc(x.action||'')+'</td></tr>';
        } else if (grp.cle==='recherches'){
          h += '<tr><td><strong>'+esc(x.q)+'</strong></td><td style="text-align:center">'+esc(x.fois||0)+'${T(" fois")}</td><td class="mut">'+esc(szJour(x.derniere)||'—')+'</td></tr>';
        } else if (grp.cle==='sms'){
          var ent=(x.direction==='inbound');
          h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(x.date))+'</td><td>'+(ent?'${T("⬇ Reçu")}':'${T("⬆ Envoyé")}')+'</td><td class="mono">'+esc(x.from||'')+'</td><td class="mono">'+esc(x.to||'')+'</td><td>'+esc(x.body||'')+'</td></tr>';
        } else if (grp.cle==='comptable'){
          h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(x.au))+'</td><td>'+esc(CANAUX[x.canal]||x.canal||'')+'</td><td>'+esc(EVEN[x.genre]||x.genre||'')+'</td><td class="mono">'+esc(x.ip||'—')+'</td><td>'+esc(x.detail||'')+'</td></tr>';
        } else {
          h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(x.at))+'</td><td><span class="pill" style="background:var(--v06);color:var(--tx-c3cede)">'+esc(szTd(x.kindLabel||x.kind))+'</span></td><td>'+esc(x.label||'—')+'</td><td>'+esc(x.printer||'')+'</td><td class="sub">'+esc(x.who||'')+'</td><td>'+(x.ok===false?'<span class="pill err">${T("Échec")}</span>':'<span class="pill bon">${T("Imprimé")}</span>')+'</td></tr>';
        }
      }
    }
    return h + '</tbody></table>';
  }
  function brancherResultats(){
    var gs=corps.querySelectorAll('[data-goto]');
    for (var i=0;i<gs.length;i++) gs[i].onclick=function(){ ONGLET=this.getAttribute('data-goto'); rendre(); };
  }

  // ── Accès ────────────────────────────────────────────────────────
  /* ⚠⚠ UNE CLASSE, PLUS UNE COULEUR. Cette table portait bg et c, posés en
     STYLE EN LIGNE — et un style en ligne bat toute regle CSS, y compris les
     reprises de mode jour. Ces pastilles ne pouvaient donc pas suivre le theme :
     « ✗ Echec » sortait a 1.43 de contraste en mode clair, c est-a-dire
     illisible. Et aucun banc qui LIT le CSS ne pouvait le voir, puisque la
     couleur vit dans une chaine JavaScript.
     Les classes .pill.bon/.att/.err/.info sont definies dans le socle pour les
     DEUX modes : la pastille n a plus qu a dire ce qu elle EST. */
  var TYPE = {
    login_ok:{k:'bon',l:'${T("✓ Connexion")}'},
    login_fail:{k:'err',l:'${T("✗ Échec")}'},
    logout:{k:'info',l:'${T("⏻ Déconnexion")}'},
    mfa_fail:{k:'att',l:'${T("MFA échoué")}'},
    mfa_timeout:{k:'att',l:'${T("⏱ MFA expiré")}'},
    action:{k:'info',l:'${T("⚙ Action")}'},
    login_blocked_geo:{k:'err',l:'${T("Bloqué (géo)")}'}
  };
  function drapeau(cc){ if (!cc||cc.length!==2) return ''; try { return String.fromCodePoint.apply(null,cc.toUpperCase().split('').map(function(x){return 127397+x.charCodeAt(0);})); } catch(e){ return ''; } }
  function vueAcces(){
    var st = D.stats||{}, rows = D.acces||[];
    var h = '';
    /* ⚠⚠ LE BANDEAU PASSE PAR LA PIÈCE COMMUNE (#119, 2026-09-17). Il avait son
       repli à lui : un bouton << Masquer les stats >>, un aller-retour par le
       pont, et un réglage enregistré PAR PERSONNE. C était le seul des
       vingt-huit à faire autrement, et une exception qu on ne peut pas
       expliquer se lit comme un oubli.
       ⚠ CE QUE ÇA CHANGE, ET IL FAUT LE DIRE : le réglage suit désormais LE
       POSTE, plus la personne. C est le choix de la pièce commune (#114), et il
       se défend — la question que règle un repli de tuiles est LA HAUTEUR DE
       L ÉCRAN, qui appartient à la machine. Le réglage enregistré se perd une
       fois ; le bandeau reparaît, et se replie d un clic. */
    /* Une tuile a ZERO ne s allume pas (2026-09-29) : « 0 echec » en rouge se lit
       comme une alerte. */
    h += szTuiles('<div class="stat-grid">'
      + '<div class="stat"><div class="l">${T("Connexions auj.")}</div><div class="v"'+((st.loginOk||0)>0?' style="color:var(--tx-ok2)"':'')+'>'+(st.loginOk||0)+'</div></div>'
      + '<div class="stat"><div class="l">${T("Échecs auj.")}</div><div class="v"'+((st.loginFail||0)>0?' style="color:var(--tx-err2)"':'')+'>'+(st.loginFail||0)+'</div></div>'
      + '<div class="stat"><div class="l">${T("Échecs MFA")}</div><div class="v"'+((st.mfaFail||0)>0?' style="color:var(--tx-att)"':'')+'>'+(st.mfaFail||0)+'</div></div>'
      + '<div class="stat"><div class="l">${T("Bloqués géo")}</div><div class="v"'+((st.geoBlocked||0)>0?' style="color:var(--tx-fda4af)"':'')+'>'+(st.geoBlocked||0)+'</div></div>'
      + '<div class="stat"><div class="l">${T("IPs uniques")}</div><div class="v">'+(st.ips||0)+'</div></div>'
      + '</div>');
    h += '<div class="carte sz-pagee"><div class="barre"><span class="sub">'+szCompte(rows.length, D.accesTotal, '${T("entrée")}', '${T("entrées")}')+'${T(" · conservation 30 jours")}</span><span class="pousse"></span>'
      /* ⚠ LE BOUTON << Masquer les stats >> EST PARTI D ICI : la pièce commune
         dessine le sien, sur le bandeau lui-même, comme dans les vingt-sept
         autres fenêtres. En garder un second aurait fait DEUX boutons pour un
         seul repli, dont un qui ne se serait plus mis à jour. */
      + (D.peutModifier?'<button class="b" id="a-purge">${T("Purger anciens")}</button>':'')
      + '<button class="b" id="a-csv">${T("Exporter CSV")}</button></div>'
      + '<div class="liste"><table class="tb"><thead><tr><th>${T("Date")}</th><th>${T("Type")}</th><th>${T("Utilisateur")}</th><th>IP</th><th>${T("Pays")}</th><th>${T("Action")}</th></tr></thead><tbody>';
    /* ── PAGINATION AUTO (#31) ────────────────────────────────────────────
       Le journal des accès déversait ses trente jours d'un coup. Le nombre de
       lignes se MESURE maintenant sur la hauteur réelle de la fenêtre. */
    var apages = Math.max(1, Math.ceil(rows.length / AC_PARPAGE));
    if (AC_PAGE >= apages) AC_PAGE = apages - 1;
    if (AC_PAGE < 0) AC_PAGE = 0;
    var avue = rows.slice(AC_PAGE * AC_PARPAGE, AC_PAGE * AC_PARPAGE + AC_PARPAGE);
    if (!avue.length) h += '<tr><td colspan="6" class="vide">${T("Aucun journal.")}</td></tr>';
    for (var i=0;i<avue.length;i++){ var l=avue[i]; var t=TYPE[l.type]||{bg:'var(--v06)',c:'var(--tx2)',l:l.type};
      h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(l.ts))+'</td>'
        + '<td><span class="pill '+(t.k||'')+'">'+esc(t.l)+'</span></td>'
        + '<td>'+esc(l.nom||'—')+'<div class="sub">'+esc(l.email)+'</div></td>'
        + '<td class="mono">'+esc(l.ip||'—')+'</td>'
        + '<td style="white-space:nowrap">'+esc(drapeau(l.cc))+' '+esc(l.pays||'—')+(l.ville?'<div class="sub">'+esc(l.ville)+'</div>':'')+'</td>'
        + '<td>'+esc(szTd(l.action)||'—')+'</td></tr>';
    }
    h += '</tbody></table></div>';
    if (apages > 1) {
      h += '<div class="pagi"><button class="mini" id="ac-prec"'+(AC_PAGE<=0?' disabled':'')+'>${T("‹ Précédent")}</button>'
        + '<span>'+'${T("Page {0} sur {1}")}'.split('{0}').join(AC_PAGE+1).split('{1}').join(apages)+'</span>'
        + '<button class="mini" id="ac-suiv"'+(AC_PAGE>=apages-1?' disabled':'')+'>${T("Suivant ›")}</button></div>';
    }
    h += '</div>';
    corps.innerHTML = h;
    /* ⚠ Plus d écouteur pour le repli : la pièce commune DÉLÈGUE sur
       << document >>, précisément parce que cet écran se redessine en entier à
       chaque filtre et qu un écouteur posé sur le bouton mourrait au premier
       redessin. C est écrit dans << JS_TUILES >>, et c est vrai ici. */
    var bp=document.getElementById('a-purge'); if (bp) bp.onclick=function(){ purger('journal:purger:acces'); };
    var bc=document.getElementById('a-csv'); if (bc) bc.onclick=function(){ exporter('journal:export:acces'); };
    var ap=document.getElementById('ac-prec'); if (ap) ap.onclick=function(){ AC_PAGE=Math.max(0,AC_PAGE-1); vueAcces(); };
    var as=document.getElementById('ac-suiv'); if (as) as.onclick=function(){ AC_PAGE=AC_PAGE+1; vueAcces(); };
    szAutoPagination('.liste', function(n){ AC_PARPAGE=n; AC_PAGE=0; vueAcces(); });
  }

  // ── Automatisations ──────────────────────────────────────────────
  var SECT = { orders:'${T("Livraison")}', stats:'${T("Statistiques")}', marketing:'${T("Marketing")}', staff:'${T("Mot de passe")}',
    'returns-mgmt':'${T("↩ Retours")}', sociaux:'${T("Réseaux sociaux")}', newsletter:'${T("Infolettre")}', systeme:'${T("Entretien")}', app:'${T("Application")}' };
  function vueAuto(){
    var rows = D.automations||[];
    var h = '<div class="carte sz-pagee"><div class="barre"><span class="sub">'+szCompte(rows.length, D.autoTotal, '${T("entrée")}', '${T("entrées")}')+'${T(" · conservation 30 jours")}</span><span class="pousse"></span>'
      + (D.peutModifier?'<button class="b" id="au-purge">${T("Purger anciens")}</button>':'')
      + '<button class="b" id="au-csv">${T("Exporter CSV")}</button></div>'
      + '<div data-pages="journaux-automatisations"><table class="tb"><thead><tr><th>${T("Date")}</th><th>${T("Automatisation")}</th><th>${T("Action / Détail")}</th></tr></thead><tbody>';
    if (!rows.length) h += '<tr><td colspan="3" class="vide">${T("Aucune action automatisée.")}</td></tr>';
    for (var i=0;i<rows.length;i++){ var l=rows[i];
      h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(l.ts))+'</td>'
        + '<td><span class="pill" style="background:var(--v06);color:var(--tx-c3cede)">'+esc(SECT[l.section]||l.section||'—')+'</span></td>'
        + '<td>'+esc(l.action||'—')+'</td></tr>';
    }
    h += '</tbody></table></div></div>';
    corps.innerHTML = h;
    /* ⚠⚠ CES DEUX BOUTONS APPELAIENT LES OPS << ACCES >>, ET RIEN NE LE DISAIT.
       << Exporter CSV >> rendait exportLogsCSV : TOUT le journal, colonnes
       Nom / Courriel / IP / Pays / Ville comprises. On demandait la liste des
       actions automatiques et on recevait les connexions du personnel — un
       fichier telecharge, pas un message d erreur. Et << Purger anciens >>
       annoncait << N conservee(s) >> avec le total de TOUT le journal, sur un
       onglet qui montre les seules automatisations.
       Les ops journal:purger:auto et journal:export:auto (4.58.0) comptent
       et exportent CE QUE CET ONGLET MONTRE. */
    var bp=document.getElementById('au-purge'); if (bp) bp.onclick=function(){ purger('journal:purger:auto'); };
    var bc=document.getElementById('au-csv'); if (bc) bc.onclick=function(){ exporter('journal:export:auto'); };
  }

  // ── Impressions ──────────────────────────────────────────────────
  var VIA = { agent:'${T("Agent (sans dialogue)")}', navigateur:'${T("Navigateur")}', bluetooth:'${T("Bluetooth")}' };
  function vuePrints(){
    var all = D.prints||[], kinds = D.printKinds||[];
    var rows = all;
    if (PF_TYPE!=='all') rows = rows.filter(function(r){ return (r.kind||'autre')===PF_TYPE; });
    if (PF_VIA!=='all') rows = rows.filter(function(r){ return (r.via||'agent')===PF_VIA; });
    var counts = {}, totalDocs = 0;
    for (var a=0;a<all.length;a++){ var k=all[a].kind||'autre'; counts[k]=(counts[k]||0)+(parseInt(all[a].qty,10)||1); if (all[a].ok!==false) totalDocs+=(parseInt(all[a].qty,10)||1); }
    /* ⚠ printsTotal VOYAGEAIT DEPUIS TOUJOURS ET N'ÉTAIT AFFICHÉ NULLE PART.
       La tuile disait « 512 travaux » en comptant les lignes reçues — c'est-à-dire
       le plafond de 500 dès qu'il mord, jamais le vrai nombre des trente jours.
       ⚠ Les DOCUMENTS, eux, restent comptés sur ce qui est là : on ne peut pas
       additionner les copies d'un travail qu'on n'a pas reçu. Un nombre qu'on ne
       peut pas connaître ne s'invente pas — il se laisse tel quel. */
    var kpis = '<div class="kpis"><div class="kpi"><div class="v">'+(D.printsTotal||all.length)+'</div><div class="l">${T("travaux (30 j)")}</div></div>'
      + '<div class="kpi"><div class="v">'+totalDocs+'</div><div class="l">${T("documents imprimés")}</div></div></div>';
    var kLbl = {}; for (var z=0;z<kinds.length;z++) kLbl[kinds[z].key]=kinds[z].label;
    var typeOpts = '<option value="all"'+(PF_TYPE==='all'?' selected':'')+'>${T("Tous les types")}</option>';
    for (var t=0;t<kinds.length;t++) typeOpts += '<option value="'+esc(kinds[t].key)+'"'+(PF_TYPE===kinds[t].key?' selected':'')+'>'+esc(szTd(kinds[t].label))+'</option>';
    var viaKeys = ['all','agent','navigateur','bluetooth'];
    var viaOpts = ''; for (var v=0;v<viaKeys.length;v++) viaOpts += '<option value="'+viaKeys[v]+'"'+(PF_VIA===viaKeys[v]?' selected':'')+'>'+(viaKeys[v]==='all'?'${T("Toutes les voies")}':VIA[viaKeys[v]])+'</option>';

    var h = kpis + '<div class="carte sz-pagee"><div class="barre">'
      + '<select class="t" id="p-type" aria-label="${T("Filtrer par type de document")}">'+typeOpts+'</select>'
      + '<select class="t" id="p-via" aria-label="${T("Filtrer par voie d’impression")}">'+viaOpts+'</select><span class="pousse"></span>'
      + '<span class="sub">${T("Rétention 30 jours")}</span>'
      + (D.peutModifier?'<button class="b" id="p-purge">${T("Appliquer la purge")}</button>':'')
      + '<button class="b" id="p-csv">${T("Exporter CSV")}</button></div>'
      + '<div data-pages="journaux-impressions"><table class="tb"><thead><tr><th>${T("Date")}</th><th>${T("Type")}</th><th>${T("Document")}</th><th>${T("Qté")}</th><th>${T("Imprimante")}</th><th>${T("Par")}</th><th>${T("État")}</th></tr></thead><tbody>';
    if (!rows.length) h += '<tr><td colspan="7" class="vide">'+(all.length?'${T("Aucune impression ne correspond à ces filtres.")}':'${T("Aucune impression depuis 30 jours.")}')+'</td></tr>';
    for (var i=0;i<rows.length;i++){ var r=rows[i];
      h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(r.at))+'</td>'
        + '<td><span class="pill" style="background:var(--v06);color:var(--tx-c3cede)">'+esc(szTd(r.kindLabel||r.kind))+'</span></td>'
        + '<td>'+esc(r.label||'—')+(r.size?'<div class="sub">'+esc(r.size)+(r.dpi?' · '+esc(r.dpi)+' dpi':'')+'</div>':'')+'</td>'
        + '<td style="text-align:center"><strong>'+esc(r.qty||1)+'</strong></td>'
        + '<td>'+esc(r.printer||'—')+'<div class="sub">'+esc(VIA[r.via]||r.via||'')+'</div></td>'
        + '<td class="sub">'+esc(r.who||'—')+(r.poste?'<div class="sub">${T("poste")} '+esc(r.poste)+'</div>':'')+'</td>'
        + '<td>'+(r.ok===false?'<span class="pill err" title="'+esc(r.note||'')+'">${T("Échec")}</span>':'<span class="pill bon">${T("Imprimé")}</span>')+'</td></tr>';
    }
    h += '</tbody></table></div></div>';
    corps.innerHTML = h;
    var pt=document.getElementById('p-type'); if (pt) pt.onchange=function(){ PF_TYPE=this.value; vuePrints(); };
    var pv=document.getElementById('p-via'); if (pv) pv.onchange=function(){ PF_VIA=this.value; vuePrints(); };
    var pp=document.getElementById('p-purge'); if (pp) pp.onclick=function(){ purger('journal:purger:prints'); };
    var pc=document.getElementById('p-csv'); if (pc) pc.onclick=function(){ exporter('journal:export:prints'); };
  }

  // ── SMS (#7 Lot 7b-2 — lecture serveur) ──────────────────────────
  function vueSms(){
    if (SMS_D===null){
      corps.innerHTML='<div class="vide charge">${T("Lecture des SMS…")}</div>'; OCCUPE=true;
      appeler('journal:sms',[]).then(function(r){ OCCUPE=false;
        if (r&&r.ok){ SMS_D=r.sms||[]; if (ONGLET==='sms') vueSms(); }
        else { SMS_D=[]; if (ONGLET==='sms') corps.innerHTML='<div class="carte"><div class="vide m-'+((r&&r.motif)||'echec')+'">'+expliquer(r)+'</div></div>'; dire('${T("Échec : ")}'+expliquer(r), 'err'); } });
      return;
    }
    var rows = SMS_D;
    var h = '<div class="note">ℹ ${T("Les SMS reçus et envoyés (Twilio). Leur gestion complète (répondre, marquer lu, supprimer) reste dans ")}<b>${T("Communications → Téléphonie")}</b>.</div>'
      + '<div class="carte sz-pagee"><div class="barre"><span class="sub">'+rows.length+' '+szPl(rows.length,'${T("message")}','${T("messages")}')+'</span><span class="pousse"></span><button class="b" id="sms-reload"><span class="ic">🔄</span> ${T("Actualiser")}</button></div>'
      + '<div data-pages="journaux-sms"><table class="tb"><thead><tr><th>${T("Date")}</th><th>${T("Sens")}</th><th>${T("De")}</th><th>${T("À")}</th><th>${T("Message")}</th></tr></thead><tbody>';
    if (!rows.length) h += '<tr><td colspan="5" class="vide">${T("Aucun SMS.")}</td></tr>';
    for (var i=0;i<rows.length;i++){ var s=rows[i]; var ent=(s.direction==='inbound');
      h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(s.date))+'</td>'
        + '<td><span class="pill" style="background:'+(ent?'rgba(14,165,233,.18)':'rgba(22,163,74,.2)')+';color:'+(ent?'var(--tx-bleu)':'var(--tx-ok2)')+'">'+(ent?'${T("⬇ Reçu")}':'${T("⬆ Envoyé")}')+'</span></td>'
        + '<td class="mono">'+esc(s.from||'—')+'</td><td class="mono">'+esc(s.to||'—')+'</td>'
        + '<td>'+esc(s.body||'')+'</td></tr>';
    }
    h += '</tbody></table></div></div>';
    corps.innerHTML = h;
    var rl=document.getElementById('sms-reload'); if (rl) rl.onclick=function(){ SMS_D=null; vueSms(); };
  }

  /* ══ APPELS (Twilio) — sa demande du 2026-10-03 ══════════════════════════
     « Je ne trouve pas les journaux de mes appels Twilio. » L'historique des
     90 derniers jours, lu chez Twilio par le serveur (action calllog) : sens,
     numéros, issue, durée, coût. Un appel renvoyé vers un cellulaire le DIT
     (la jambe de renvoi n'est pas montrée deux fois). La gestion — rappeler,
     messagerie vocale — reste dans Communications → Téléphonie. */
  var APP_ISSUE = { 'completed':'${T("Répondu")}', 'no-answer':'${T("Sans réponse")}', 'busy':'${T("Occupé")}',
    'failed':'${T("Échoué")}', 'canceled':'${T("Annulé")}', 'in-progress':'${T("En cours")}', 'ringing':'${T("Sonne")}', 'queued':'${T("En attente")}' };
  /* Plus de pages fixes de 8 (2026-10-12) : tous les appels sont ecrits, le socle les met en
     pages a la hauteur reelle de la fenetre (data-pages="journaux-appels"). */
  /* (2026-10-25, audit) Twilio rend le cout en NEGATIF (un debit) et toFixed ignorait la langue :
     on lisait « -0.42 USD ». Valeur absolue, nombre a la mode du poste, symbole a sa place. */
  function appCout(v, dec, unite){
    var u = String(unite || '').toUpperCase();
    return szArgentSymbole(szArgentNombre(Math.abs(Number(v) || 0), dec)) + (u === 'USD' ? ' US' : (u && u !== 'CAD' ? ' ' + esc(u) : ''));
  }
  function appDuree(s){ s = parseInt(s, 10) || 0; var m = Math.floor(s / 60), r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }
  function vueAppels(){
    if (APP_D===null){
      corps.innerHTML='<div class="vide charge">${T("Lecture des appels…")}</div>'; OCCUPE=true;
      appeler('journal:appels',[90]).then(function(r){ OCCUPE=false;
        if (r&&r.ok){ APP_D=r; if (ONGLET==='appels') vueAppels(); }
        else { APP_D={ appels: [] }; if (ONGLET==='appels') corps.innerHTML='<div class="carte"><div class="vide m-'+((r&&r.motif)||'echec')+'">'+expliquer(r)+'</div></div>'; dire('${T("Échec : ")}'+expliquer(r), 'err'); } });
      return;
    }
    var rows = APP_D.appels || [];
    var sec = 0, cout = 0, unite = '', manques = 0;
    for (var k=0;k<rows.length;k++){ var a=rows[k];
      if (a.status==='completed') sec += (parseInt(a.duration,10)||0);
      if (a.status==='no-answer'||a.status==='busy'||a.status==='failed'||a.status==='canceled') manques++;
      if (a.price!=null){ cout += +a.price; if (!unite) unite = a.priceUnit||''; } }
    var h = '<div class="note">ℹ ${T("Les appels reçus et émis (Twilio) des 90 derniers jours. Rappeler ou écouter la messagerie se fait dans ")}<b>${T("Communications → Téléphonie")}</b>.</div>'
      + '<div class="carte sz-pagee"><div class="barre"><span class="sub">'+rows.length+' '+szPl(rows.length,'${T("appel")}','${T("appels")}')
      + ' · '+manques+' '+szPl(manques,'${T("manqué")}','${T("manqués")}')+' · '+Math.round(sec/60)+' min'
      + (cout ? ' · '+appCout(cout, 2, unite) : '')
      + (APP_D.tronque ? ' · <b>${T("liste coupée à 5 000 appels")}</b>' : '')
      + '</span><span class="pousse"></span>'
      + '<button class="b" id="app-reload"><span class="ic">🔄</span> ${T("Actualiser")}</button></div>'
      + '<div data-pages="journaux-appels"><table class="tb"><thead><tr><th>${T("Date")}</th><th>${T("Sens")}</th><th>${T("De")}</th><th>${T("À")}</th><th>${T("Issue")}</th><th>${T("Durée")}</th><th>${T("Coût")}</th></tr></thead><tbody>';
    if (!rows.length) h += '<tr><td colspan="7" class="vide">${T("Aucun appel.")}</td></tr>';
    for (var i=0;i<rows.length;i++){ var c=rows[i]; var ent=String(c.direction||'').indexOf('inbound')===0;
      var issue = APP_ISSUE[c.status] || esc(c.status||'—');
      var rate = (c.status==='no-answer'||c.status==='busy'||c.status==='failed'||c.status==='canceled');
      h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(c.startTime))+'</td>'
        + '<td><span class="pill" style="background:'+(ent?'rgba(14,165,233,.18)':'rgba(22,163,74,.2)')+';color:'+(ent?'var(--tx-bleu)':'var(--tx-ok2)')+'">'+(ent?'${T("⬇ Reçu")}':'${T("⬆ Émis")}')+'</span></td>'
        + '<td class="mono">'+esc(c.from||'—')+'</td><td class="mono">'+esc(c.to||'—')+(c.renvoyeA?'<div class="mut" style="font-size:.72rem">${T("renvoyé à ")}'+esc(c.renvoyeA)+'</div>':'')+'</td>'
        + '<td'+(rate?' style="color:var(--tx-err2)"':'')+'>'+issue+'</td>'
        + '<td class="mono">'+appDuree(c.duration)+'</td>'
        + '<td class="mono mut">'+(c.price!=null ? appCout(c.price, 4, c.priceUnit) : '—')+'</td></tr>';
    }
    h += '</tbody></table></div></div>';
    corps.innerHTML = h;
    var rl=document.getElementById('app-reload'); if (rl) rl.onclick=function(){ APP_D=null; vueAppels(); };
  }

  /* ══ LES ACTIONS DU PERSONNEL (2026-12-28) — administrateur general seulement ; le serveur revérifie le role.
     Lues au serveur (lib-suivi.php) : la personne vient de sa session, les valeurs protegees n arrivent jamais ici. */
  var ACT_D = null, ACT_F = { staff:'', genre:'', objet:'', jours:'30', q:'' }, ACT_OUVERT = {}, ACT_N = 0;
  var ACT_OBJ = { products:'${T("Produits")}', orders:'${T("Commandes")}', users:'${T("Clients")}', invoices:'${T("Factures")}', refunds:'${T("Remboursements")}', store_credits:'${T("Crédits boutique")}', staff_users:'${T("Comptes du personnel")}', coupons:'${T("Codes promo")}', promos:'${T("Promotions")}', giftcards:'${T("Cartes-cadeaux")}', expenses:'${T("Dépenses")}', expense_vendors:'${T("Fournisseurs de dépenses")}', ecritures:'${T("Écritures comptables")}', return_reqs:'${T("Retours")}', photo_lib:'${T("Photothèque")}', bons_commande:'${T("Bons de commande")}', stock_transferts:'${T("Transferts de stock")}', product_reviews:'${T("Avis clients")}', product_questions:'${T("Questions sur les produits")}', reprises:'${T("Seconde vie")}', rappels:'${T("Rappels")}', objectifs:'${T("Objectifs")}', vehicules:'${T("Véhicules")}', deplacements:'${T("Déplacements")}', emp_fiches:'${T("Fiches d’employés")}', emp_horaires:'${T("Horaires")}', emp_pointages:'${T("Pointages")}', nl_subs:'${T("Abonnés à l’infolettre")}', nl_camps:'${T("Campagnes")}', atelier_modeles:'${T("Modèles de l’atelier")}', fibres_analyses:'${T("Analyses de fibres")}', import_fiches:'${T("Importation de photos")}', encan_seances:'${T("Encans")}', privacy_incidents:'${T("Incidents de confidentialité")}', budgets:'${T("Budget")}', fermetures:'${T("Fermetures de journée")}', relances:'${T("Relances")}', lieux:'${T("Entrepôts")}', chat_conv:'${T("Conversations")}', staff_msgs:'${T("Messages au personnel")}' };
  var ACT_CH = { name:'${T("Nom")}', nom:'${T("Nom")}', price:'${T("Prix")}', salePrice:'${T("Prix soldé")}', cost:'${T("Coût")}', stock:'${T("Stock")}', status:'${T("Statut")}', active:'${T("Actif")}', category:'${T("Catégorie")}', description:'${T("Description")}', images:'${T("Photos")}', sizes:'${T("Tailles")}', colors:'${T("Couleurs")}', role:'${T("Rôle")}', permAdd:'${T("Droits ajoutés")}', permRemove:'${T("Droits retirés")}', notes:'${T("Notes")}', trackingNumber:'${T("Numéro de suivi")}', amount:'${T("Montant")}', montant:'${T("Montant")}', date:'${T("Date")}', title:'${T("Titre")}', titre:'${T("Titre")}', valeur:'${T("Valeur")}', weight:'${T("Poids")}', sku:'${T("UGS")}', code:'${T("Code")}', total:'${T("Total")}' };
  var ACT_GENRE = { ajout:['${T("Ajout")}','rgba(22,163,74,.2)','var(--tx-ok2)'], modif:['${T("Modification")}','rgba(14,165,233,.18)','var(--tx-bleu)'], retrait:['${T("Retrait")}','rgba(248,113,113,.16)','var(--tx-err2)'] };
  function actObjet(k){ return ACT_OBJ[k] || String(k||'').replace(/_/g,' '); }
  function actChamp(k){ var p = String(k||'').split(' › '); return [ACT_CH[p[0]] || p[0]].concat(p.slice(1)).join(' › '); }
  function actValeur(v){ return v===null ? '' : (v==='' ? '${T("vide")}' : v); }
  function actCharger(suite){
    var n = ++ACT_N, f = Object.assign({}, ACT_F);
    if (suite && ACT_D && ACT_D.actions.length) f.avant = ACT_D.actions[ACT_D.actions.length-1].id;
    appeler('journal:actions',[f]).then(function(r){
      if (n !== ACT_N) return;
      if (!r || !r.ok) { if (!ACT_D) ACT_D = { ko:r, actions:[], personnes:[], objets:[], total:0 }; dire(expliquer(r), 'err'); }
      else { if (suite && ACT_D) r.actions = ACT_D.actions.concat(r.actions); else ACT_OUVERT = {}; ACT_D = r; }
      if (ONGLET==='actions') vueActions();
    });
  }
  function actOptions(l, v){ return l.map(function(o){ return '<option value="'+esc(o[0])+'"'+(o[0]===v?' selected':'')+'>'+esc(o[1])+'</option>'; }).join(''); }
  function vueActions(){
    if (ACT_D===null){ corps.innerHTML='<div class="vide charge">${T("Chargement en cours")}</div>'; actCharger(); return; }
    var d = ACT_D, objets = (d.objets||[]).map(function(o){ return [o, actObjet(o)]; }).sort(function(a,b){ return a[1].localeCompare(b[1]); });
    var h = '<div class="carte sz-pagee"><div class="barre">'
      + '<select class="t" id="ac-staff" aria-label="${T("Utilisateur")}"><option value="">${T("Tous les utilisateurs")}</option>'+actOptions((d.personnes||[]).map(function(p){ return [p.id, p.nom||p.id]; }), ACT_F.staff)+'</select>'
      + '<select class="t" id="ac-genre" aria-label="${T("Type")}"><option value="">${T("Tous les types")}</option>'+actOptions(['ajout','modif','retrait'].map(function(g){ return [g, ACT_GENRE[g][0]]; }), ACT_F.genre)+'</select>'
      + '<select class="t" id="ac-objet" aria-label="${T("Élément")}"><option value="">${T("Tous les éléments")}</option>'+actOptions(objets, ACT_F.objet)+'</select>'
      + '<select class="t" id="ac-jours" aria-label="${T("Période")}">'+actOptions([['1','${T("24 heures")}'],['7','${T("7 jours")}'],['30','${T("30 jours")}'],['90','${T("90 jours")}'],['365','${T("1 an")}']], ACT_F.jours)+'</select>'
      + '<input class="t" id="ac-q" type="search" placeholder="${T("Nom, numéro ou valeur")}" aria-label="${T("Nom, numéro ou valeur")}" value="'+esc(ACT_F.q)+'">'
      + '<span class="pousse"></span><span class="sub">'+(d.total||0)+' '+szPl(d.total||0,'${T("action")}','${T("actions")}')+'</span>'
      + '<button class="b" id="ac-reload">${T("Actualiser")}</button></div>'
      + '<div data-pages="journaux-actions"><table class="tb"><thead><tr><th>${T("Date")}</th><th>${T("Utilisateur")}</th><th>${T("Type")}</th><th>${T("Élément")}</th><th>${T("Changements")}</th></tr></thead><tbody>';
    if (!d.actions.length) h += '<tr><td colspan="5" class="vide">'+(d.ko?expliquer(d.ko):'${T("Aucune action.")}')+'</td></tr>';
    for (var i=0;i<d.actions.length;i++){ var a=d.actions[i], g=ACT_GENRE[a.genre]||ACT_GENRE.modif, c=a.champs||[], tout=!!ACT_OUVERT[a.id], l='';
      for (var j=0;j<c.length && (tout || j<3);j++)
        l += '<div><span class="mut">'+esc(actChamp(c[j][0]))+'</span>'+(c[j][1]===null && c[j][2]===null ? '' : ' : '+esc(actValeur(c[j][1]))+' → <b>'+esc(actValeur(c[j][2]))+'</b>')+'</div>';
      if (c.length>3) l += '<button class="mini" data-act="'+a.id+'">'+(tout ? '${T("Réduire")}' : '+ '+(c.length-3))+'</button>';
      h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(a.ts*1000))+'</td><td>'+esc(a.qui||a.staffId)+'<div class="sub mono">'+esc(a.ip||'')+'</div></td>'
        + '<td><span class="pill" style="background:'+g[1]+';color:'+g[2]+'">'+g[0]+'</span></td>'
        + '<td>'+esc(actObjet(a.objet))+((a.libelle||a.recId)?'<div class="sub">'+esc(a.libelle||a.recId)+(a.libelle&&a.recId?' · '+esc(a.recId):'')+'</div>':'')+'</td>'
        + '<td style="overflow-wrap:anywhere">'+(l||'—')+'</td></tr>'; }
    h += '</tbody></table></div>' + (d.suite ? '<div class="pagi"><button class="b" id="ac-suite">${T("Actions plus anciennes")}</button></div>' : '') + '</div>';
    corps.innerHTML = h;
    [['ac-staff','staff'],['ac-genre','genre'],['ac-objet','objet'],['ac-jours','jours'],['ac-q','q']].forEach(function(p){ var e=document.getElementById(p[0]);
      if (e) e.onchange=function(){ ACT_F[p[1]]=this.value.trim(); actCharger(); }; });
    document.getElementById('ac-reload').onclick=function(){ actCharger(); };
    var s=document.getElementById('ac-suite'); if (s) s.onclick=function(){ this.disabled=true; actCharger(true); };
    var bs=corps.querySelectorAll('[data-act]'); for (var k=0;k<bs.length;k++) bs[k].onclick=function(){ var id=this.getAttribute('data-act'); ACT_OUVERT[id]=!ACT_OUVERT[id]; vueActions(); };
  }

  /* ══ JOURNAL D'ENVOI (venu de sa fenêtre propre, 2026-09-13) ═══════════════
     ⚠⚠ C'EST LA SEULE PIÈCE qui permette de répondre à « je n'ai jamais reçu
     votre courriel ». Les échecs sont donc comptés à part et gardent leur
     message d'erreur : un journal qui ne montrerait que les succès ne servirait
     à rien le jour où ça rate. */
  function vueEnvois(){
    if (ENV_D===null){
      corps.innerHTML='<div class="vide charge">${T("Lecture du journal d’envoi…")}</div>'; OCCUPE=true;
      appeler('journal:liste',[]).then(function(r){ OCCUPE=false;
        if (r&&r.ok){ ENV_D=r; if (ONGLET==='envois') vueEnvois(); }
        else {
          ENV_D=false;
          /* ⚠ LE REFUS EST EXPLIQUE, PAS AVALE. Ce journal exige le droit
             newsletter, que quelqu un qui ouvre les Journaux peut ne pas
             avoir : un onglet vide sans raison ferait croire a une panne. */
          if (ONGLET==='envois') corps.innerHTML='<div class="carte"><div class="vide m-'+((r&&r.motif)||'echec')+'">'+expliquer(r)+'</div></div>';
          dire('${T("Échec : ")}'+expliquer(r), 'err');
        } });
      return;
    }
    if (ENV_D===false){ corps.innerHTML='<div class="carte"><div class="vide">${T("Journal d’envoi indisponible.")}</div></div>'; return; }

    var q = ENV_Q.trim().toLowerCase();
    var rows = (ENV_D.lignes || []).filter(function(l){
      if (ENV_ECHECS && l.envoye) return false;
      if (!q) return true;
      return (String(l.courriel) + ' ' + String(l.reference)).toLowerCase().indexOf(q) !== -1;
    });

    var h = '<div class="kpis">'
      + '<div class="kpi"><div class="l">${T("Envois enregistrés")}</div><div class="v">'+(ENV_D.total||0)+'</div></div>'
      + '<div class="kpi"><div class="l">${T("Partis")}</div><div class="v" style="color:var(--tx-ok2)">'+(ENV_D.envoyes||0)+'</div></div>'
      + '<div class="kpi"><div class="l">${T("Échecs")}</div><div class="v" style="color:var(--tx-err2)">'+(ENV_D.echecs||0)+'</div></div>'
      + '</div>'
      + '<div class="carte sz-pagee"><div class="barre">'
      + '<input aria-label="${T("Adresse ou campagne")}" class="t" type="search" id="env-q" placeholder="${T("Adresse ou campagne…")}" value="'+esc(ENV_Q)+'" style="flex:1;min-width:200px">'
      + '<button class="mini'+(ENV_ECHECS?' actif':'')+'" id="env-echecs">${T("Échecs seulement")}</button>'
      + '<span class="pousse"></span>'
      + '<span class="sub">'+rows.length+' '+(rows.length>1?'${T("lignes")}':'${T("ligne")}')+'</span>'
      + (ENV_D.peutModifier && (ENV_D.total||0)
          ? '<button class="b dgr" id="env-vider">${T("Effacer le journal")}</button>' : '')
      + '<button class="b" id="env-reload"><span class="ic">🔄</span> ${T("Actualiser")}</button></div>';

    if (!rows.length) {
      h += '<div class="vide">'+((ENV_Q||ENV_ECHECS)?'${T("Rien ne correspond.")}':'${T("Aucun envoi enregistré.")}')+'</div>';
    } else {
      h += '<div data-pages="journaux-envois"><table class="tb"><thead><tr><th>${T("Date")}</th><th>${T("Genre")}</th><th>${T("Référence")}</th>'
        + '<th>${T("Destinataire")}</th><th>${T("Résultat")}</th><th>${T("Détail")}</th></tr></thead><tbody>';
      for (var i=0;i<rows.length;i++){ var l=rows[i];
        h += '<tr><td class="mut" style="white-space:nowrap">'+esc(szQuand(l.date, true))+'</td>'
          + '<td><span class="pill" style="background:var(--v10);color:var(--tx2)">'+esc(l.genre)+'</span></td>'
          + '<td>'+esc(l.reference || '—')+'</td>'
          + '<td>'+esc(l.courriel)+'</td>'
          + '<td><span class="pill" style="background:'+(l.envoye?'rgba(22,163,74,.2)':'rgba(220,38,38,.18)')
          +   ';color:'+(l.envoye?'var(--tx-ok2)':'var(--tx-err2)')+'">'
          + (l.envoye ? '${T("Parti")}' : '${T("Échec")}')+'</span>'
          + (l.test ? ' <span class="pill" style="background:rgba(234,179,8,.18);color:var(--tx-att)">test</span>' : '')+'</td>'
          /* Le detail porte l identifiant Resend (preuve d envoi) OU le message
             d erreur : c est ce qui permet de repondre a << je n ai rien recu >>. */
          + '<td class="sub" title="'+esc(l.detail || '')+'">'+esc(l.detail || '—')+'</td></tr>';
      }
      h += '</tbody></table></div>';
    }
    h += '</div>';
    corps.innerHTML = h;

    /* ⚠ LE CHAMP GARDE LE CURSEUR : redessiner a chaque frappe le remettrait au
       debut, et l on taperait << marie >> pour obtenir << eiram >>. */
    var qe=document.getElementById('env-q');
    if (qe) qe.oninput=function(){
      ENV_Q=this.value; var pos=this.selectionStart; ENV_ARME=false; vueEnvois();
      var n=document.getElementById('env-q'); if (n){ n.focus({preventScroll:true}); try { n.setSelectionRange(pos,pos); } catch(e){} }
    };
    var be=document.getElementById('env-echecs'); if (be) be.onclick=function(){ ENV_ECHECS=!ENV_ECHECS; ENV_ARME=false; vueEnvois(); };
    var rl=document.getElementById('env-reload'); if (rl) rl.onclick=function(){ ENV_D=null; ENV_ARME=false; vueEnvois(); };
    var bv=document.getElementById('env-vider');
    if (bv) bv.onclick=function(){
      if (!ENV_ARME){
        /* Une phrase ENTIERE dans un seul litteral. */
        szConfirmer({ danger: true, titre: '${T("Effacer le journal des envois")}',
          texte: '${T("Toutes les entrées du journal des envois seront effacées définitivement, et avec elles la preuve de ce qui a été expédié. Les courriels déjà envoyés ne sont pas annulés. Cette action est irréversible.")}',
          details: [['${T("Entrées")}', String((ENV_D && ENV_D.total) || 0)]],
          oui: '${T("Effacer le journal")}' }).then(function(ok){ if (ok) { ENV_ARME=true; bv.onclick(); } });
        return;
      }
      ENV_ARME=false;
      appeler('journal:vider',[]).then(function(r){
        if (!r.ok){ dire(expliquer(r), 'err'); vueEnvois(); return; }
        /* Deux formes ENTIERES : un fragment recolle ne se traduit pas. */
        dire(r.efface + (r.efface > 1 ? '${T(" entrées effacées.")}' : '${T(" entrée effacée.")}'), 'bon');
        ENV_D=null; vueEnvois();
      });
    };
  }

  // ── Accès comptables (#7 Lot 7b-2 — reutilise liens:journal) ─────
  var CANAUX = { telechargement:'${T("Installation")}', comptable:'${T("Comptable")}', courriel:'${T("Courriel")}' };
  var EVEN = { visite:'${T("Visite")}', refuse:'${T("Refusé")}', ouvert:'${T("Ouvert")}', classeur:'${T("Classeur ouvert")}', cree:'${T("Créé")}', revoque:'${T("Révoqué")}', telecharge:'${T("Téléchargé")}', envoye:'${T("Courriel envoyé")}',
    /* (2026-10-25, audit) Les genres que le serveur ecrit VRAIMENT (adm-invite.php, accountant.php,
       cron-maintenance.php, liens-commun) : sans eux, la colonne montrait des codes bruts. */
    comptable_ouvert:'${T("Ouvert (comptable)")}', comptable_classeur:'${T("Classeur ouvert (comptable)")}',
    comptable_refuse:'${T("Mot de passe refusé (comptable)")}', comptable_bloque:'${T("Bloqué : trop d’essais")}',
    mdp_renouvele:'${T("Mot de passe renouvelé")}', mdp_refuse:'${T("Mot de passe refusé")}', supprime:'${T("Supprimé")}',
    etrangle:'${T("Freiné : trop de demandes")}', expire:'${T("Expiré")}', relais_refuse:'${T("Relais refusé")}' };
  /* ══ ACCÈS AUX LIENS — LE JOURNAL UNIFIÉ (#31) ═══════════════════════════
     Sa demande : « les journaux des accès lien devraient aussi être unifiés
     sur journal ». Ils l'étaient déjà à moitié — cet onglet lisait bien TOUS
     les canaux — mais il portait le nom « Accès comptables », qui n'en
     désigne qu'un tiers, et la fenêtre Liens gardait son propre onglet.

     🔎 ET IL NE MONTRAIT RIEN. Le serveur répond « evenements » ; on lisait
     « r.journal », une clé qui n'existe pas. Cet onglet affichait donc
     « Aucun événement » DEPUIS TOUJOURS, sans la moindre erreur. Le même
     genre de faute qu'au sélecteur de photothèque : un nom de clé, et l'écran
     est mort en silence. */
  var CP_CANAL = '', CP_PAGE = 0, CP_PARPAGE = 25;
  var AC_PAGE = 0, AC_PARPAGE = 25;   // onglet Accès

  function vueComptable(){
    if (COMPTA_D===null){
      corps.innerHTML='<div class="vide charge">${T("Lecture du journal des accès…")}</div>'; OCCUPE=true;
      appeler('liens:journal',[{canal:CP_CANAL}]).then(function(r){ OCCUPE=false;
        if (r&&r.ok){ COMPTA_D=r.evenements||[]; if (ONGLET==='comptable') vueComptable(); }
        else { COMPTA_D=[]; if (ONGLET==='comptable') corps.innerHTML='<div class="carte"><div class="vide m-'+((r&&r.motif)||'echec')+'">'+expliquer(r)+'</div></div>'; dire('${T("Échec : ")}'+expliquer(r), 'err'); } });
      return;
    }
    var rows = COMPTA_D;
    var pages = Math.max(1, Math.ceil(rows.length / CP_PARPAGE));
    if (CP_PAGE >= pages) CP_PAGE = pages - 1;
    if (CP_PAGE < 0) CP_PAGE = 0;
    var vue = rows.slice(CP_PAGE * CP_PARPAGE, CP_PAGE * CP_PARPAGE + CP_PARPAGE);
    var h = ''
      + '<div class="carte sz-pagee"><div class="barre">'
      + '<select id="cp-canal"><option value="">${T("Tous les canaux")}</option>'
      + '<option value="telechargement"' + (CP_CANAL==='telechargement'?' selected':'') + '>${T("Installation")}</option>'
      + '<option value="comptable"' + (CP_CANAL==='comptable'?' selected':'') + '>${T("Comptable")}</option>'
      + '<option value="courriel"' + (CP_CANAL==='courriel'?' selected':'') + '>${T("Courriel")}</option>'
      + '</select>'
      + '<span class="sub">'+rows.length+' '+szPl(rows.length,'${T("événement")}','${T("événements")}')+'</span><span class="pousse"></span>'
      + '<button class="b" id="cp-reload"><span class="ic">🔄</span> ${T("Actualiser")}</button></div>'
      + '<div class="liste"><table class="tb"><thead><tr><th>${T("Quand")}</th><th>${T("Canal")}</th><th>${T("Événement")}</th><th>IP</th><th>${T("Lien")}</th><th>${T("Détail")}</th></tr></thead><tbody>';
    if (!vue.length) h += '<tr><td colspan="6" class="vide">${T("Aucun événement.")}</td></tr>';
    for (var i=0;i<vue.length;i++){ var e=vue[i];
      h += '<tr><td class="mut" style="white-space:nowrap">'+esc(fdate(e.au))+'</td>'
        + '<td>'+esc(CANAUX[e.canal]||e.canal||'—')+'</td><td>'+esc(EVEN[e.genre]||e.genre||'—')+'</td>'
        + '<td class="mono">'+esc(e.ip||'—')+'</td><td class="mono">'+esc((e.lienId||'').slice(0,8))+'</td>'
        + '<td>'+esc(e.detail||'')+(e.qui?' · '+esc(e.qui):'')+'</td></tr>';
    }
    h += '</tbody></table></div>';
    if (pages > 1) {
      h += '<div class="pagi"><button class="mini" id="cp-prec"'+(CP_PAGE<=0?' disabled':'')+'>${T("‹ Précédent")}</button>'
        + '<span>'+'${T("Page {0} sur {1}")}'.split('{0}').join(CP_PAGE+1).split('{1}').join(pages)+'</span>'
        + '<button class="mini" id="cp-suiv"'+(CP_PAGE>=pages-1?' disabled':'')+'>${T("Suivant ›")}</button></div>';
    }
    h += '</div>';
    corps.innerHTML = h;
    var rl=document.getElementById('cp-reload'); if (rl) rl.onclick=function(){ COMPTA_D=null; vueComptable(); };
    var cc=document.getElementById('cp-canal');
    if (cc) cc.onchange=function(){ CP_CANAL=cc.value; CP_PAGE=0; COMPTA_D=null; vueComptable(); };
    var cpp=document.getElementById('cp-prec');
    if (cpp) cpp.onclick=function(){ CP_PAGE=Math.max(0,CP_PAGE-1); vueComptable(); };
    var cps=document.getElementById('cp-suiv');
    if (cps) cps.onclick=function(){ CP_PAGE=CP_PAGE+1; vueComptable(); };
    // ⚠ Mesure APRES le dessin : la hauteur reelle n existe qu une fois le
    // tableau dans la page. Le socle ne rappelle que si le compte a change.
    szAutoPagination('.liste', function(n){ CP_PARPAGE=n; CP_PAGE=0; vueComptable(); });
  }

  // ── Recherches sans résultat (#7 Lot 7b) ─────────────────────────
  function vueRecherchesRatees(){
    var rows = D.recherches||[];
    var h = ''
      + '<div class="carte sz-pagee"><div class="barre"><span class="sub">'+szCompte(rows.length, D.recherchesTotal, '${T("terme distinct")}', '${T("termes distincts")}')+'</span></div>'
      + '<div data-pages="journaux-recherches"><table class="tb"><thead><tr><th>${T("Terme cherché")}</th><th style="text-align:center">${T("Fois")}</th><th>${T("Dernière fois")}</th></tr></thead><tbody>';
    if (!rows.length) h += '<tr><td colspan="3" class="vide">${T("Aucune recherche sans résultat.")}</td></tr>';
    for (var i=0;i<rows.length;i++){ var x=rows[i];
      h += '<tr><td><strong>'+esc(x.q)+'</strong></td><td style="text-align:center">'+esc(x.fois||0)+'</td><td class="mut">'+esc(szJour(x.derniere)||'—')+'</td></tr>';
    }
    h += '</tbody></table></div></div>';
    corps.innerHTML = h;
  }

  /* ── ERREURS JAVASCRIPT DES CLIENTES ───────────────────────────────
     Ses mots : « Quand une erreur JavaScript survient chez une cliente,
     personne ne l apprend — vous le decouvrez si elle vous ecrit. »

     ⚠ REGROUPEES, ET C EST LA CONDITION POUR QUE CA SERVE. Sa consigne :
     « mille fois la meme erreur = une ligne + compteur, sinon on cesse de le
     lire ». Un journal non regroupe se remplit en une apres-midi, devient
     illisible, donc inutile — c est-a-dire PIRE qu absent, parce qu on croit
     l avoir. Le regroupement se fait au serveur ; ici on affiche le compteur.

     ⚠ LA VERSION DU FICHIER EST MONTREE (le ?v=). Sa demande explicite : sans
     elle, on cherche un defaut dans du code qui n est plus servi. */
  function vueJsErreurs(){
    var rows = D.jsErreurs || [];
    var neuves = D.jsErreursNeuves || 0;
    var h = ''
      + '<div class="carte sz-pagee"><div class="barre">'
      /* ⚠ jsErreursTotal N'ÉTAIT AFFICHÉ NULLE PART, et la liste est coupée à
         300 : on lisait « 300 défauts distincts » sur un site qui en avait mille.
         La pastille des non vus, elle, se compte désormais sur TOUT — sinon elle
         cessait de monter au moment exact où la situation empirait. */
      +   '<span class="sub">' + szCompte(rows.length, D.jsErreursTotal, '${T("défaut distinct")}', '${T("défauts distincts")}')
      +     (neuves ? ' · <b style="color:var(--tx-att)">' + neuves + ' ' + szPl(neuves, '${T("non vu")}', '${T("non vus")}') + '</b>' : '') + '</span>'
      +   (D.peutModifier && neuves ? '<button class="mini" id="js-vues">${T("Tout marquer comme vu")}</button>' : '')
      +   (D.peutModifier && rows.length
            ? '<button class="mini" id="js-purge">${T("Vider")}</button>'
            : '')
      + '</div>'
      + '<div data-pages="journaux-jserreurs"><table class="tb"><thead><tr>'
      +   '<th>${T("Erreur")}</th><th>${T("Fichier")}</th><th style="text-align:center">${T("Fois")}</th>'
      +   '<th>${T("Où")}</th><th>${T("Dernière fois")}</th>'
      + '</tr></thead><tbody>';
    if (!rows.length) {
      h += '<tr><td colspan="5" class="vide">${T("Aucune erreur rapportée.")} '
        + '${T("C’est la bonne nouvelle — mais elle ne vaut que depuis la mise en place de ce journal.")}</td></tr>';
    }
    for (var i = 0; i < rows.length; i++) {
      var x = rows[i];
      var genre = x.genre === 'ressource' ? '${T("chargement")}'
                : x.genre === 'promesse' ? '${T("⏳ promesse")}' : '${T("erreur")}';
      h += '<tr' + (x.vu ? ' style="opacity:.62"' : '') + '>'
        + '<td><strong>' + esc(x.message) + '</strong>'
        +   '<div class="mut" style="font-size:.72rem">' + genre
        +     (x.pile ? ' · <span title="' + esc(x.pile) + '">${T("pile disponible (survolez)")}</span>' : '') + '</div></td>'
        /* ⚠ LE FICHIER PORTE SON ?v= : c est la VERSION servie au moment du
           plantage. Sans elle, on relit un fichier qui a change depuis. */
        + '<td class="mut" style="font-size:.76rem;word-break:break-all">' + (x.fichier ? esc(x.fichier) : '—')
        +   (x.ligne ? '<br>${T("ligne")} ' + esc(x.ligne) + (x.colonne ? ':' + esc(x.colonne) : '') : '') + '</td>'
        + '<td style="text-align:center"><b>' + esc(x.n || 1) + '</b></td>'
        + '<td class="mut" style="font-size:.76rem">'
        +   ((x.routes && x.routes.length) ? x.routes.map(esc).join('<br>') : '—') + '</td>'
        + '<td class="mut" style="font-size:.76rem;white-space:nowrap">' + esc(szQuand(x.dernier))
        +   (x.premier && x.premier !== x.dernier
                ? '<br><span style="font-size:.7rem">${T("depuis ")}' + esc(szJour(String(x.premier).slice(0, 10))) + '</span>' : '')
        +   (x.agent ? '<br><span style="font-size:.7rem" title="' + esc(x.agent) + '">${T("navigateur")}</span>' : '') + '</td>'
        + '</tr>';
    }
    h += '</tbody></table></div></div>';
    corps.innerHTML = h;
    var bv = document.getElementById('js-vues');
    if (bv) bv.onclick = function(){ jsVues(); };
    var bp = document.getElementById('js-purge');
    if (bp) bp.onclick = function(){ jsPurger(); };
  }

  function jsVues(){
    if (OCCUPE) return; OCCUPE = true; dire('${T("Marquage…")}');
    appeler('journal:jsErreursVues', [null]).then(function(r){
      OCCUPE = false;
      if (r && r.ok) recharger((r.n || 0) + ' ' + szPl(r.n || 0, '${T("erreur marquée comme vue.")}', '${T("erreurs marquées comme vues.")}'), 'bon');
      else dire('${T("Échec : ")}' + expliquer(r), 'err');
    });
  }
  /* ⚠⚠ VIDER EFFACE POUR TOUT LE MONDE, ET LES COMPTEURS AVEC — c est pour ca
     que le bouton s ARME au lieu d agir tout de suite. Les autres purges de
     cette fenetre partent au premier clic, et c est juste : elles ne font
     qu appliquer une retention deja ecrite. Ici, le compteur d une erreur
     ancienne est justement ce qui dit qu elle n a pas cesse, et il ne se
     reconstitue pas. Un clic de trop coute une information qu on ne peut pas
     retrouver.
     ⚠ Le bouton arme se DESARME en changeant d onglet (JS_ARME est remis a faux
     par la fonction rendre), sinon il resterait charge sans qu on s en
     souvienne.
     ⚠ AUCUN ACCENT GRAVE ICI : ce commentaire vit dans un gabarit. */
  function jsPurger(){
    if (OCCUPE) return;
    if (!JS_ARME) {
      szConfirmer({ danger: true, titre: '${T("Vider le journal des erreurs")}',
        texte: '${T("Toutes les erreurs rapportées seront effacées pour l’ensemble des utilisateurs, ainsi que leurs compteurs, qui ne pourront pas être reconstitués. Cette action est irréversible.")}',
        details: [['${T("Défauts distincts")}', String((D && (D.jsErreursTotal || (D.jsErreurs || []).length)) || 0)]],
        oui: '${T("Vider le journal")}' }).then(function(ok){ if (ok) { JS_ARME = true; jsPurger(); } });
      return;
    }
    JS_ARME = false; OCCUPE = true; dire('${T("Vidage…")}');
    appeler('journal:jsErreursPurger', []).then(function(r){
      OCCUPE = false;
      if (r && r.ok) recharger('${T("Journal vidé — ")}' + (r.efface || 0) + ' ' + szPl(r.efface || 0, '${T("effacée.")}', '${T("effacées.")}'), 'bon');
      else dire('${T("Échec : ")}' + expliquer(r), 'err');
    });
  }

  // ── Actions ──────────────────────────────────────────────────────
  /* ⚠ << basculerStats >> EST PARTIE (#119) : la pièce commune fait le repli, et
     elle l enregistre AU POSTE, sans aller-retour par le pont. Un verbe que
     plus rien n appelle se lit comme une fonction, et on bâtit dessus.
     ⚠⚠ L OP << journal:stats >> DU SITE, ELLE, RESTE — et ce n est pas un oubli :
     une coquille ≤ 6.2.0 l appelle encore, et le site se déploie AVANT que les
     postes se mettent à jour. La retirer aujourd hui ferait répondre
     << opération inconnue >> à un bouton qui existe toujours chez lui. Elle
     partira quand la 6.3.0 sera partout. */
  function purger(op){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Purge…")}');
    appeler(op,[]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ recharger('${T("Purge faite — ")}'+(r.conserves||0)+' '+szPl(r.conserves||0,'${T("conservée.")}','${T("conservées.")}'), 'bon'); } else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }
  function exporter(op){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Préparation du document…")}');
    appeler(op,[]).then(function(r){ OCCUPE=false;
      dire(r&&r.ok ? '${T("Document téléchargé depuis la fenêtre principale.")}' : '${T("Échec : ")}'+expliquer(r), r&&r.ok?'bon':'err'); });
  }
  /* (2026-12-03, relooking, comme Acces utilisateurs) CHAQUE ONGLET DIT CE QU IL CONTIENT : son nom en titre
     et une phrase. Pose en tete du corps apres le dessin de la vue — les vues ne changent pas. */
  var PHRASES = {
    recherche: '${T("Chercher dans tous les journaux à la fois.")}',
    acces: '${T("Les connexions à l’administration, réussies ou refusées, avec l’adresse et le pays.")}',
    automatisations: '${T("Ce que les tâches automatiques ont fait, et quand.")}',
    envois: '${T("Chaque courriel envoyé par la boutique, et ce qu’il est devenu.")}',
    impressions: '${T("Les documents imprimés : étiquettes, factures, bordereaux.")}',
    actions: '${T("Ajouts, modifications et retraits par utilisateur. Conservation : 365 jours.")}',
    sms: '${T("Les textos envoyés et reçus.")}',
    appels: '${T("Les appels reçus et passés.")}',
    comptable: '${T("Qui a ouvert les liens partagés avec le comptable, et quand.")}',
    recherches: '${T("Ce que les clients ont cherché dans la boutique sans rien trouver.")}',
    jserreurs: '${T("Les erreurs survenues dans le navigateur des clients.")}'
  };
  function poserEntete(){
    var lib = ''; for (var i=0;i<ONGLETS.length;i++) if (ONGLETS[i][0]===ONGLET) lib = ONGLETS[i][1];
    if (!lib || !corps || corps.querySelector('.jo-ent')) return;
    corps.insertAdjacentHTML('afterbegin', '<div class="jo-ent"><h2>' + lib + '</h2>'
      + (PHRASES[ONGLET] ? '<p>' + PHRASES[ONGLET] + '</p>' : '') + '</div>');
  }
  // les vues se redessinent aussi seules (pages, filtres, recharges) : l en-tete se repose apres chacune
  try { new MutationObserver(function(){ poserEntete(); }).observe(corps, { childList: true }); } catch (e) {}
  function rendre(){
    if (D && D.isSuper && ONGLETS[0][0]!=='actions') ONGLETS.unshift(['actions','${T("Actions")}']);
    tabs();
    boutonVerrous();
    rendreVue();
    poserEntete();
  }
  function rendreVue(){
    if (ONGLET==='recherche') vueRecherche();
    else if (ONGLET==='actions') vueActions();
    else if (ONGLET==='automatisations') vueAuto();
    else if (ONGLET==='envois') vueEnvois();
    else if (ONGLET==='impressions') vuePrints();
    else if (ONGLET==='sms') vueSms();
    else if (ONGLET==='appels') vueAppels();
    else if (ONGLET==='comptable') vueComptable();
    else if (ONGLET==='recherches') vueRecherchesRatees();
    else if (ONGLET==='jserreurs') vueJsErreurs();
    else { JS_ARME = false; vueAcces(); }
  }
  function recharger(msg, cl){
    appeler('journal:donnees',[]).then(function(r){ if (r&&r.ok){ D=r; rendre(); } if (msg) dire(msg, cl); });
  }
  /* ⚠⚠ LE REPLI DU MARKETING — 2026-09-14, #106b, ET SANS LUI L'ENTREE EST MORTE.
     Depuis que le menu ouvre les Journaux a << newsletter >> autant qu a
     << staff >>, quelqu un qui ne fait QUE du marketing arrive ici. Or
     journal:donnees exige la lecture de securite : il lui repond << droit >>,
     et la ligne d avant sortait SANS jamais appeler rendre() — donc sans
     tabs(). Cette personne voyait une fenetre vide, pas meme un onglet, et son
     PROPRE journal d envoi restait inatteignable. Une entree de menu qui ouvre
     le vide est pire que pas d entree du tout.
     ⚠ ON NE MONTRE QUE << Journal d envoi >>, et c est sa regle : invisible
     plutot que grise. Les huit autres onglets sont gardes par _secLire() ou
     staff ; les afficher pour qu ils refusent un a un apprendrait a l equipe
     qu un pouvoir existe et qu elle ne l a pas.
     ⚠ vueEnvois() NE LIT PAS D — elle ne depend que de journal:liste, qui exige
     newsletter. Le repli tient donc debout sans D.
     ⚠ SEUL LE MOTIF << droit >> replie. Une panne de reseau ou une session
     perdue doit se dire telle quelle : la deguiser en question de permission
     enverrait chercher un droit qui n a jamais manque. */
  function replierSurEnvois(){
    ONGLETS = [ ['envois','${T("Journal d’envoi")}'] ];
    ONGLET = 'envois';
    rendre();
    dire('');
  }
  function charger(){
    dire('${T("Chargement…")}');
    appeler('journal:donnees',[]).then(function(r){
      if (!r||!r.ok){
        if (r && r.motif === 'droit') { replierSurEnvois(); return; }
        corps.innerHTML='<div class="vide m-'+((r&&r.motif)||'echec')+'">'+expliquer(r)+'</div>'; dire(expliquer(r), 'err'); return; }
      D=r; rendre(); dire('');
    });
  }

  charger();
})();
</script></body></html>`;
}

module.exports = { pageJournaux };
