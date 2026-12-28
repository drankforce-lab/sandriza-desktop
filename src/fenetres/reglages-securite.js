'use strict';

/*
 * FENÊTRE « RÉGLAGES DE SÉCURITÉ » — NATIVE (#29)
 * =============================================================================
 * Politique des mots de passe, comptes dormants, verrouillage de session à
 * l'écran, restriction géographique.
 *
 * ⚠ SORTIE D'« ACCÈS UTILISATEURS » LE 2026-08-14, À SA DEMANDE. Les deux
 * cohabitaient en onglets : d'un côté la GESTION des comptes (un geste
 * quotidien, sur une personne précise), de l'autre des RÉGLAGES qui valent pour
 * toute l'entreprise et qu'on touche deux fois par an. Les mêler faisait passer
 * devant des réglages structurants à chaque fois qu'on créait un compte — et
 * obligeait à traverser la gestion pour atteindre un réglage.
 *
 * ⚠ AUCUN CŒUR N'A BOUGÉ : cette fenêtre appelle les MÊMES opérations
 * (securite:donnees / pwpolicy / inactivite / geo / verif). La séparation est
 * une affaire de présentation, pas de calcul — sans quoi deux écrans auraient
 * fini par ne plus dire la même chose.
 *
 * ⚠ ANCRÉE = PLEINE PAGE. ⚠ Aucun accent grave dans la portion de script.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('reglages-securite');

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
.corps{flex:1 1 auto;min-height:0;padding:1rem 1.1rem;overflow-y:auto}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
.carte{background:var(--v03);border:1px solid var(--v08);border-radius:12px;padding:1.1rem 1.2rem;margin:0 0 1.1rem}
.carte h3{margin:0 0 .2rem;font:700 1rem/1.2 Georgia,serif}
.entete{display:flex;justify-content:space-between;align-items:center;gap:1rem;margin-bottom:1rem;flex-wrap:wrap}
.hint{font-size:.78rem;color:var(--tx2);margin:0 0 .9rem;line-height:1.5}
.grpH{font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.07em;color:var(--tx2);margin:0 0 .55rem}
/* (2026-11-26) Épuré : un vrai titre de groupe, au-dessus des libellés (plus fort qu'eux, et séparé d'un filet). */
html[data-sz-theme="epure"] .grpH{font-size:.86rem!important;font-weight:750!important;color:var(--tx)!important;text-transform:none!important;
  letter-spacing:0!important;padding:0 0 .45rem;margin:0 0 .75rem!important;border-bottom:1px solid var(--v08)}
.cols3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1.25rem}
.cols2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1.1rem}
@media(max-width:760px){.cols3,.cols2{grid-template-columns:minmax(0,1fr)}}
label.champ{display:block;margin:0 0 .75rem}
label.champ .lbl{display:block;font-size:.74rem;text-transform:uppercase;letter-spacing:.05em;color:var(--tx2);margin:0 0 .25rem}
label.champ .sub{display:block;font-size:.72rem;color:var(--tx-gris);margin:.2rem 0 0}
input.t,textarea.t{width:100%;background:var(--f-champ);border:1px solid var(--v12);border-radius:8px;color:var(--tx);font:inherit;padding:.5rem .65rem}
input.n{width:120px}
textarea.t{resize:vertical;min-height:3.4rem;line-height:1.5}
input.t:focus,textarea.t:focus{outline:none;border-color:var(--or)}
label.case{display:flex;align-items:center;gap:.45rem;font-size:.84rem;cursor:pointer;margin:0 0 .45rem}
label.case input{width:16px;height:16px;accent-color:var(--or)}
.prim{font:inherit;font-size:.84rem;font-weight:700;border:0;border-radius:8px;padding:.5rem 1rem;background:var(--or);color:#1a1408;cursor:pointer}
.prim:disabled{opacity:.5;cursor:default}
.b{font:inherit;font-size:.8rem;border:1px solid var(--v16);border-radius:8px;padding:.42rem .8rem;background:var(--v05);color:var(--tx);cursor:pointer}
.b:hover{background:var(--v09)}
/* (2026-10-25, audit) Plus de glissiere : la liste des comptes exemptes va en PAGES mesurees
   (data-pages) dans la meme hauteur bornee. Les cases cachees gardent leur etat a l enregistrement. */
.exempts{display:flex;flex-direction:column;gap:.35rem;max-height:240px;overflow:hidden;
  border:1px solid var(--v08);border-radius:9px;padding:.6rem .7rem}
.vide{padding:1rem;text-align:center;color:var(--tx2);font-size:.82rem}
.mini{font:inherit;font-size:.74rem;padding:.14rem .5rem;border:1px solid var(--v16);border-radius:7px;background:var(--v05);color:var(--tx);cursor:pointer;-webkit-user-select:none;user-select:none}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.5rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}

/* La barre d onglets commune (refonte fine, 2026-09-26). */
.onglets{display:flex;gap:.25rem;flex-wrap:wrap;align-items:center;border-bottom:1px solid var(--v08);padding:0 0 .5rem;margin:0 0 .7rem}
.onglets > button{background:transparent;border:1px solid transparent;color:var(--tx2);padding:.38rem .7rem;
  font:inherit;font-weight:600;font-size:.82rem;cursor:pointer}
.onglets > button:hover{background:var(--v05);color:var(--tx)}
[data-panneau][hidden]{display:none}
/* ══ RELOOKING DU 2026-12-03 ══ navigation a gauche (bilan + trois sections), rangees de reglage a droite. */
.corps{overflow:hidden;display:flex;flex-direction:column;padding:1rem 1.1rem}
#corps{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.rs{flex:1 1 auto;min-height:0;display:grid;grid-template-columns:17.5rem minmax(0,1fr);gap:1rem}
.rs-nav{display:flex;flex-direction:column;gap:.4rem;min-height:0}
.rs-bilan{background:var(--f-carte);border:1px solid var(--v08);border-radius:14px;padding:.85rem .95rem .7rem;margin-bottom:.35rem}
.rs-bh{display:flex;align-items:baseline;gap:.5rem}
.rs-bh b{font-size:1.6rem;font-weight:750;line-height:1;font-variant-numeric:tabular-nums}
.rs-bh b small{font-size:.85rem;font-weight:600;color:var(--tx2)}
.rs-bh span{font-size:.78rem;color:var(--tx2)}
.rs-jauge{height:6px;border-radius:99px;background:var(--v10);margin:.6rem 0 .65rem;overflow:hidden}
.rs-jauge i{display:block;height:100%;border-radius:99px;background:var(--or)}
.rs-bilan ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.28rem}
.rs-bilan li{display:flex;gap:.45rem;font-size:.74rem;line-height:1.35;color:var(--tx2)}
.rs-bilan li span{flex:0 0 .9rem;text-align:center;color:var(--tx3)}
.rs-bilan li.on{color:var(--tx)}
.rs-bilan li.on span{color:var(--tx-ok2)}
.rs-item{display:flex;align-items:flex-start;gap:.65rem;text-align:left;font:inherit;color:var(--tx);cursor:pointer;
  background:transparent;border:1px solid transparent;border-radius:12px;padding:.6rem .7rem}
.rs-item:hover{background:var(--v05)}
.rs-item.actif{background:var(--f-carte);border-color:rgba(var(--or-rgb),.55)}
.rs-ico{flex:0 0 auto;width:1.9rem;height:1.9rem;border-radius:9px;background:var(--v08);display:flex;align-items:center;justify-content:center;font-size:.9rem}
.rs-item.actif .rs-ico{background:rgba(var(--or-rgb),.18)}
.rs-it{display:flex;flex-direction:column;gap:.1rem;min-width:0}
.rs-it b{font-size:.86rem;font-weight:650}
.rs-it span{font-size:.73rem;color:var(--tx2);line-height:1.35}
.rs-pans{min-height:0;min-width:0;display:flex;flex-direction:column}
.rs-pan{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:.9rem;overflow:auto}
.rs-pt{display:flex;align-items:flex-start;justify-content:space-between;gap:1rem}
.rs-pt h2{margin:0 0 .2rem;font-size:1.25rem;font-weight:750;letter-spacing:-.01em}
.rs-pt p{margin:0;font-size:.8rem;color:var(--tx2);line-height:1.5;max-width:46rem}
.rs-pt .prim{flex:0 0 auto}
.rs-grps{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.9rem;align-items:start}
@media(max-width:980px){.rs-grps{grid-template-columns:minmax(0,1fr)}.rs{grid-template-columns:14rem minmax(0,1fr)}}
.rs-grp{background:var(--f-carte);border:1px solid var(--v08);border-radius:14px;padding:.75rem .95rem .55rem}
.rs-grp h3{margin:0 0 .2rem;font-size:.9rem;font-weight:700}
.rs-grp h3.rs-h3b{margin-top:.85rem;padding-top:.75rem;border-top:1px solid var(--v08)}
.rs-p{margin:0 0 .6rem;font-size:.76rem;color:var(--tx2)}
.rs-l{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:.5rem 0;border-bottom:1px solid var(--v06)}
.rs-l:last-child{border-bottom:0}
.rs-l.rs-col{flex-direction:column;align-items:stretch;gap:.4rem}
.rs-t{display:flex;flex-direction:column;gap:.1rem;min-width:0}
.rs-t label{font-size:.84rem;font-weight:600;color:var(--tx)}
.rs-t span{font-size:.72rem;color:var(--tx3);line-height:1.4}
.rs-v{flex:0 0 auto;display:flex;align-items:center;gap:.45rem}
.rs-v input.n{width:5.2rem;text-align:right;font-variant-numeric:tabular-nums}
.rs-v .u{font-size:.76rem;color:var(--tx2);min-width:3.6rem}
.rs-li{padding:0}
.rs-li .sz-inter{border:0;background:transparent;padding:.5rem 0;border-radius:0}
.rs-li .sz-inter{flex:1 1 auto;min-width:0}
.rs-v input.n{height:2.1rem;padding:.3rem .55rem}
.rs-act{padding:.45rem 0 .2rem}
.rs-grp .exempts{max-height:none;border:0;padding:0;gap:.15rem}
label.case.rs-ex{align-items:center;gap:.6rem;padding:.4rem .5rem;border-radius:9px;margin:0}
label.case.rs-ex:hover{background:var(--v05)}
label.case.rs-ex span{display:flex;flex-direction:column;min-width:0}
label.case.rs-ex b{font-size:.82rem;font-weight:600}
label.case.rs-ex small{font-size:.72rem;color:var(--tx2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
`;

function pageReglagesSecurite() {
  return `${TETE()}
<title>${T("Réglages de sécurité — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.securite}</span><h1>${T("Réglages de sécurité")}</h1></div>
<div class="ro" id="ro" hidden>${T("Lecture seule : vous pouvez consulter ces réglages, pas les modifier.")}</div>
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

  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  function numv(id, def){ var e=document.getElementById(id); var n=e?parseInt(e.value,10):NaN; return Number.isFinite(n)?n:def; }
  function chkv(id){ var e=document.getElementById(id); return !!(e&&e.checked); }
  function txv(id){ var e=document.getElementById(id); return e?String(e.value||''):''; }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:'${T("Aucune session ouverte. Connectez-vous dans la fenêtre principale.")}',
    droit:'${T("Votre rôle ne donne pas accès aux réglages de sécurité.")}',
    lecture_seule:'${T("Votre rôle est en lecture seule.")}',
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

  /* ⚠ LES BORNES DU SERVEUR, AFFICHEES (2026-10-16, banc-champs). Le cœur du site
     (staff.js, _secBorne) ramenait deja chaque valeur dans sa plage, mais EN SILENCE :
     on tapait 2 caracteres minimum, il en enregistrait 6, et la fenetre ne le disait
     pas. Memes chiffres qu'au serveur — a changer DES DEUX COTES. */
  var BORNES = {
    'pw-exp-days': [7, 365], 'pw-min': [6, 32], 'pw-hist': [0, 24], 'pw-rate-n': [1, 20],
    'pw-rate-h': [1, 168], 'pw-lock-h': [1, 168], 'in-staff-d': [30, 730], 'in-cust-d': [30, 1460],
    'idle-warn': [1, 240], 'idle-out': [10, 600], 'idle-max': [5, 480]
  };
  function champNum(id, lbl, val, sub){
    var b = BORNES[id];
    return '<label class="champ"><span class="lbl">'+esc(lbl)+'</span>'
      + '<input class="t n" type="number" step="1" id="'+id+'" value="'+esc(val)+'"'
      + (b ? ' min="'+b[0]+'" max="'+b[1]+'"' : '')+(RO?' disabled':'')+'>'
      + (sub?'<span class="sub">'+esc(sub)+'</span>':'')+'</label>';
  }
  // Hors plage : la valeur est RAMENEE sous les yeux, au moment ou l on quitte le champ.
  document.addEventListener('change', function(ev){
    var el = ev.target;
    if (!el || el.tagName !== 'INPUT' || el.type !== 'number' || !BORNES[el.id]) return;
    var b = BORNES[el.id], v = parseInt(el.value, 10);
    if (isNaN(v)) return;
    var w = Math.min(b[1], Math.max(b[0], v));
    if (w !== v) { el.value = String(w); szDire('${T("Valeur ramenée dans sa plage :")} ' + b[0] + ' – ' + b[1] + '.', 'att'); }
  });
  function caseAC(id, lbl, coche){
    // Un reglage oui/non : la classe bascule le fait passer en interrupteur (socle, 2026-10-04).
    return '<label class="case bascule"><input type="checkbox" id="'+id+'" '+(coche?'checked':'')+(RO?' disabled':'')+'> <span>'+esc(lbl)+'</span></label>';
  }

  var SEC = 'pw';   // l onglet montre (Mots de passe, Inactivite et session, Restriction)
  /* ══ RELOOKING DU 2026-12-03 (sa demande : « relooking de la gestion des comptes et des sécurité en
     reprenant tout ce qui est en place ») ═══════════════════════════════════════════════════════════
     Les TROIS sections restent (Mots de passe, Inactivite et session, Restriction geographique), avec
     TOUS leurs champs et leurs identifiants : l enregistrement (enrPw, enrInact, enrGeo) les lit tels
     quels. Ce qui change : une colonne de navigation a gauche qui dit, pour chaque section, ce qui est
     en place (un resume, relu apres chaque enregistrement), un bilan des protections actives, et des
     RANGEES de reglage — le libelle et sa phrase a gauche, l interrupteur ou la valeur a droite — au
     lieu de trois colonnes de champs empiles. Toujours aucune glissiere de page : une section a la fois. */
  function rangNum(id, titre, aide, val, unite){
    var b = BORNES[id];
    return '<div class="rs-l"><div class="rs-t"><label for="'+id+'">'+esc(titre)+'</label>'
      + (aide ? '<span>'+esc(aide)+'</span>' : '') + '</div>'
      + '<div class="rs-v"><input class="t n" type="number" step="1" id="'+id+'" value="'+esc(val)+'"'
      + (b ? ' min="'+b[0]+'" max="'+b[1]+'"' : '')+(RO?' disabled':'')+'>'
      + '<span class="u">'+esc(unite||'')+'</span>' + '</div></div>';
  }
  function rangInter(id, titre, aide, on){
    return '<div class="rs-l rs-li">' + szInter(id, esc(titre), aide ? esc(aide) : '', !!on, RO ? 'disabled' : '') + '</div>';
  }
  function resumes(){
    var p = D.pwPolicy||{}, c = D.inactivity||{}, g = D.geo||{};
    var cplx = (p.requireUpper?1:0) + (p.requireNumber?1:0) + (p.requireSpecial?1:0);
    return {
      pw: (p.expiryEnabled ? '${T("Expire après")} ' + (p.expiryDays||60) + ' ${T("j")}' : '${T("Sans expiration")}')
        + ' · ' + (p.minLength||8) + ' ${T("caractères min.")}',
      inact: '${T("Session :")} ' + (c.idleWarnMin||120) + ' ${T("min")}' + ' · '
        + (c.staffEnabled ? '${T("dormants après")} ' + (c.staffDays||180) + ' ${T("j")}' : '${T("comptes dormants gardés")}'),
      geo: g.enabled ? '${T("Pays permis :")} ' + (g.allowedCountries||['CA']).join(', ') : '${T("Désactivée — tous les pays")}',
      points: [
        ['${T("Expiration des mots de passe")}', !!p.expiryEnabled],
        ['${T("Complexité complète (majuscule, chiffre, caractère spécial)")}', cplx === 3],
        ['${T("Limite des changements de mot de passe")}', !!p.changeRateEnabled],
        ['${T("Comptes du personnel dormants désactivés")}', !!c.staffEnabled],
        ['${T("Comptes clients dormants désactivés")}', !!c.custEnabled],
        ['${T("Restriction géographique")}', !!g.enabled]
      ]
    };
  }
  function dessinerNav(){
    var nav = document.getElementById('rs-nav'); if (!nav) return;
    var R = resumes(), n = R.points.filter(function(x){ return x[1]; }).length, tot = R.points.length;
    var item = function(k, ico, lbl, res){
      return '<button type="button" data-sec="' + k + '" class="rs-item' + (SEC === k ? ' actif' : '') + '"'
        + (SEC === k ? ' aria-current="true"' : '') + '><span class="rs-ico" aria-hidden="true">' + ico + '</span>'
        + '<span class="rs-it"><b>' + lbl + '</b><span>' + esc(res) + '</span></span></button>';
    };
    nav.innerHTML = '<div class="rs-bilan"><div class="rs-bh"><b>' + n + '<small> / ' + tot + '</small></b>'
      + '<span>${T("protections en place")}</span></div>'
      + '<div class="rs-jauge" role="img" aria-label="' + n + ' / ' + tot + '"><i style="width:' + Math.round(100 * n / tot) + '%"></i></div>'
      + '<ul>' + R.points.map(function(x){ return '<li class="' + (x[1] ? 'on' : '') + '"><span class="ic" aria-hidden="true">' + (x[1] ? '✓' : '○') + '</span>' + x[0] + '</li>'; }).join('') + '</ul></div>'
      + item('pw', '<span class="ic">🔑</span>', '${T("Mots de passe")}', R.pw)
      + item('inact', '<span class="ic">⏳</span>', '${T("Inactivité et session")}', R.inact)
      + item('geo', '<span class="ic">🌍</span>', '${T("Restriction géographique")}', R.geo);
    var obs = nav.querySelectorAll('[data-sec]');
    for (var i = 0; i < obs.length; i++) obs[i].onclick = function(){
      SEC = this.getAttribute('data-sec');
      var ps = corps.querySelectorAll('[data-panneau]');
      for (var k = 0; k < ps.length; k++) ps[k].hidden = ps[k].getAttribute('data-panneau') !== SEC;
      dessinerNav();
    };
  }
  function dessiner(){
    var p = D.pwPolicy||{}, c = D.inactivity||{}, g = D.geo||{};
    var comptes = D.comptes||[];
    var cache = function(k){ return SEC === k ? '' : ' hidden'; };
    var tetePan = function(titre, phrase, idBouton, libBouton){
      return '<div class="rs-pt"><div><h2>' + titre + '</h2><p>' + phrase + '</p></div>'
        + (RO ? '' : '<button class="prim" id="' + idBouton + '">' + libBouton + '</button>') + '</div>';
    };
    var h = '<div class="rs"><nav class="rs-nav" id="rs-nav" aria-label="${T("Sections")}"></nav><div class="rs-pans">';

    h += '<section class="rs-pan" data-panneau="pw"' + cache('pw') + '>'
      + tetePan('${T("Politique des mots de passe")}', '${T("Ce que doit respecter un mot de passe du personnel. Ne s’applique pas à l’administrateur général.")}', 's-pw', '${T("Enregistrer la politique")}')
      + '<div class="rs-grps">'
      + '<div class="rs-grp"><h3>${T("Complexité")}</h3>'
      + rangNum('pw-min', '${T("Longueur minimale")}', '', p.minLength, '${T("caractères")}')
      + rangInter('pw-up', '${T("Exiger une majuscule")}', '', p.requireUpper)
      + rangInter('pw-nb', '${T("Exiger un chiffre")}', '', p.requireNumber)
      + rangInter('pw-sp', '${T("Exiger un caractère spécial")}', '', p.requireSpecial)
      + rangNum('pw-hist', '${T("Historique")}', '${T("Mots de passe récents qu’on ne peut pas reprendre. 0 = aucun historique.")}', p.historyCount, '')
      + '</div>'
      + '<div class="rs-grp"><h3>${T("Expiration")}</h3>'
      + rangInter('pw-exp-on', '${T("Activer l’expiration")}', '${T("Le mot de passe doit être changé à intervalle régulier.")}', p.expiryEnabled)
      + rangNum('pw-exp-days', '${T("Expiration après")}', '${T("Ex. : 60 = tous les 2 mois.")}', p.expiryDays, '${T("jours")}')
      + '<h3 class="rs-h3b">${T("Fréquence &amp; verrouillage")}</h3>'
      + rangInter('pw-rate-on', '${T("Activer la limite de fréquence")}', '${T("Trop de changements rapprochés verrouillent le compte.")}', p.changeRateEnabled)
      + rangNum('pw-rate-n', '${T("Changements permis")}', '', p.changeRateCount, '')
      + rangNum('pw-rate-h', '${T("… dans cette fenêtre")}', '', p.changeRateHours, '${T("heures")}')
      + rangNum('pw-lock-h', '${T("Durée du verrouillage")}', '', p.changeLockHours, '${T("heures")}')
      + '<div class="rs-l rs-col"><div class="rs-t"><label for="pw-notify">${T("Notifier (courriel, optionnel)")}</label><span>${T("Reçoit un avis quand un compte se verrouille.")}</span></div>'
      + '<input class="t" type="email" id="pw-notify" value="'+esc(p.changeLockNotifyEmail||'')+'" placeholder="${T("responsable@exemple.com")}"'+(RO?' disabled':'')+'></div>'
      + '</div>'
      + '</div></section>';

    h += '<section class="rs-pan" data-panneau="inact"' + cache('inact') + '>'
      + tetePan('${T("Inactivité et session")}', '${T("Les comptes qu’on n’utilise plus, et la session laissée ouverte à l’écran.")}', 's-inact', '${T("Enregistrer")}')
      + '<div class="rs-grps">'
      + '<div class="rs-grp"><h3>${T("Portail administration — comptes dormants")}</h3>'
      + rangInter('in-staff-on', '${T("Désactiver les comptes inactifs (sauf superadmin)")}', '${T("Avertissement 14 jours avant.")}', c.staffEnabled)
      + rangNum('in-staff-d', '${T("Seuil")}', '', c.staffDays, '${T("jours")}')
      + (RO?'':'<div class="rs-act"><button class="b" id="in-staff-run">${T("▶ Vérifier maintenant")}</button></div>')
      + '<h3 class="rs-h3b">${T("Portail client — comptes dormants")}</h3>'
      + rangInter('in-cust-on', '${T("Désactiver les comptes clients inactifs")}', '${T("Avertissement 30 jours avant.")}', c.custEnabled)
      + rangNum('in-cust-d', '${T("Seuil")}', '', c.custDays, '${T("jours")}')
      + (RO?'':'<div class="rs-act"><button class="b" id="in-cust-run">${T("▶ Vérifier maintenant")}</button></div>')
      + '</div>'
      + '<div class="rs-grp"><h3>${T("Verrouillage de session à l’écran")}</h3>'
      + rangNum('idle-warn', '${T("Avertir après")}', '${T("Défaut : 120 (2 heures).")}', c.idleWarnMin||120, '${T("minutes")}')
      + rangNum('idle-out', '${T("Décompte avant fermeture")}', '${T("Défaut : 60.")}', c.idleLogoutSec||60, '${T("secondes")}')
      + rangNum('idle-max', '${T("Plafond absolu")}', '${T("Même si un éditeur est ouvert. Défaut : 120.")}', c.idleMaxMin||120, '${T("minutes")}')
      + '</div>'
      + '</div></section>';

    var exempts = '';
    if (comptes.length) {
      for (var i=0;i<comptes.length;i++){ var s=comptes[i];
        var coche = (g.exemptStaffIds||[]).indexOf(s.id) >= 0;
        exempts += '<label class="case rs-ex"><input type="checkbox" data-geoex="'+esc(s.id)+'" '+(coche?'checked':'')+(RO?' disabled':'')+'> '
          + '<span><b>' + esc(s.nom||s.email) + '</b><small>'+esc(s.email)+'</small></span></label>';
      }
    } else exempts = '<div class="vide">${T("Aucun compte.")}</div>';

    h += '<section class="rs-pan" data-panneau="geo"' + cache('geo') + '>'
      + tetePan('${T("Restriction géographique — administration")}', '${T("N’autorise la connexion au portail d’administration que depuis les pays listés (géolocalisation de l’IP publique). La boutique cliente n’est jamais touchée.")}', 's-geo', '${T("Enregistrer la restriction")}')
      + '<div class="rs-grps">'
      + '<div class="rs-grp"><h3>${T("Pays et adresses")}</h3>'
      + rangInter('geo-on', '${T("Activer la restriction géographique")}', '', g.enabled)
      + '<div class="rs-l rs-col"><div class="rs-t"><label for="geo-pays">${T("Pays autorisés (codes ISO, séparés par des virgules)")}</label><span>${T("Ex. : CA ou CA, US.")}</span></div>'
      + '<input class="t" id="geo-pays" value="'+esc((g.allowedCountries||['CA']).join(', '))+'" placeholder="CA"'+(RO?' disabled':'')+'></div>'
      + '<div class="rs-l rs-col"><div class="rs-t"><label for="geo-ip">${T("Adresses IP exclues (une par ligne)")}</label><span>${T("Ces IP restent autorisées peu importe le pays.")}</span></div>'
      + '<textarea class="t" id="geo-ip" rows="3"'+(RO?' disabled':'')+'>'+esc((g.ipExceptions||[]).join('\\n'))+'</textarea></div>'
      + (RO?'':'<div class="rs-act"><button class="b" id="geo-loc">${T("Détecter ma localisation actuelle")}</button></div>')
      + '</div>'
      + '<div class="rs-grp"><h3>${T("Comptes exclus de cette restriction")}</h3>'
      + '<p class="rs-p">${T("Ces comptes peuvent se connecter depuis n’importe quel pays.")}</p>'
      + '<div class="exempts" data-pages="securite-exempts">'+exempts+'</div>'
      + '</div>'
      + '</div></section>';

    h += '</div></div>';
    corps.innerHTML = h;
    dessinerNav();
    lier();
  }

  function lier(){
    var b;
    b=document.getElementById('s-pw');    if (b) b.onclick=enrPw;
    b=document.getElementById('s-inact'); if (b) b.onclick=enrInact;
    b=document.getElementById('s-geo');   if (b) b.onclick=enrGeo;
    b=document.getElementById('in-staff-run'); if (b) b.onclick=function(){ verif('securite:verif:staff','${T("Vérification du personnel…")}'); };
    b=document.getElementById('in-cust-run');  if (b) b.onclick=function(){ verif('securite:verif:client','${T("Vérification des clients…")}'); };
    b=document.getElementById('geo-loc'); if (b) b.onclick=localiser;
  }

  function enrPw(){
    if (RO||OCCUPE) return; OCCUPE=true; dire('${T("Enregistrement…")}');
    var d = {
      expiryEnabled: chkv('pw-exp-on'), expiryDays: numv('pw-exp-days',60),
      minLength: numv('pw-min',8), requireUpper: chkv('pw-up'), requireNumber: chkv('pw-nb'),
      requireSpecial: chkv('pw-sp'), historyCount: numv('pw-hist',5),
      changeRateEnabled: chkv('pw-rate-on'), changeRateCount: numv('pw-rate-n',3),
      changeRateHours: numv('pw-rate-h',24), changeLockHours: numv('pw-lock-h',24),
      changeLockNotifyEmail: txv('pw-notify').trim()
    };
    appeler('securite:pwpolicy:ecrire',[d]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ if (r.pwPolicy) D.pwPolicy=r.pwPolicy; dessinerNav(); dire('${T("Politique enregistrée.")}', 'bon'); }
      else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }
  function enrInact(){
    if (RO||OCCUPE) return; OCCUPE=true; dire('${T("Enregistrement…")}');
    var d = {
      staffEnabled: chkv('in-staff-on'), staffDays: numv('in-staff-d',180),
      custEnabled: chkv('in-cust-on'), custDays: numv('in-cust-d',730),
      idleWarnMin: numv('idle-warn',120), idleLogoutSec: numv('idle-out',60), idleMaxMin: numv('idle-max',120)
    };
    appeler('securite:inactivite:ecrire',[d]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ if (r.inactivity) D.inactivity=r.inactivity; dessinerNav(); dire('${T("Paramètres enregistrés.")}', 'bon'); }
      else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }
  function enrGeo(){
    if (RO||OCCUPE) return; OCCUPE=true; dire('${T("Enregistrement…")}');
    var pays = txv('geo-pays').split(',').map(function(s){ return s.trim().toUpperCase(); }).filter(Boolean);
    var ips = txv('geo-ip').split('\\n').map(function(s){ return s.trim(); }).filter(Boolean);
    var ex = [];
    var cbs = corps.querySelectorAll('[data-geoex]');
    for (var i=0;i<cbs.length;i++) if (cbs[i].checked) ex.push(cbs[i].getAttribute('data-geoex'));
    var d = { enabled: chkv('geo-on'), allowedCountries: pays, ipExceptions: ips, exemptStaffIds: ex };
    appeler('securite:geo:ecrire',[d]).then(function(r){ OCCUPE=false;
      if (r&&r.ok){ if (r.geo) D.geo=r.geo; dessinerNav(); dire('${T("Restriction enregistrée.")}', 'bon'); }
      else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }
  function verif(op, msg){
    if (RO||OCCUPE) return; OCCUPE=true; dire(msg);
    appeler(op,[]).then(function(r){ OCCUPE=false;
      if (r&&r.ok) dire('${T("Vérification effectuée.")}', 'bon'); else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }
  function localiser(){
    if (OCCUPE) return; OCCUPE=true; dire('${T("Localisation…")}');
    appeler('securite:geo:malocalisation',[]).then(function(r){ OCCUPE=false;
      if (r&&r.ok) dire('${T("Votre IP : ")}'+r.ip+' — '+(r.drapeau||'')+' '+(r.pays||'${T("emplacement inconnu")}'), 'bon');
      else dire('${T("Échec : ")}'+expliquer(r), 'err'); });
  }

  function charger(){
    dire('${T("Chargement…")}');
    appeler('securite:donnees',[]).then(function(r){
      if (!r||!r.ok){ corps.innerHTML='<div class="vide m-'+((r&&r.motif)||'echec')+'">'+expliquer(r)+'</div>'; dire(expliquer(r), 'err'); return; }
      D=r; RO=!r.peutModifier;
      var av=document.getElementById('ro'); if (av) av.hidden=!RO;
      dessiner(); dire('');
    });
  }

  charger();
})();
</script></body></html>`;
}

module.exports = { pageReglagesSecurite };
