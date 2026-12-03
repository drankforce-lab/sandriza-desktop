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
  function dessiner(){
    var p = D.pwPolicy||{}, c = D.inactivity||{}, g = D.geo||{};
    var comptes = D.comptes||[];
    /* ⚠ TROIS ONGLETS, PAS TROIS ETAGES (sa demande : aucune barre de defilement).
       Empilees, les trois sections faisaient ~1 400 px pour 726 visibles. Elles
       restent TOUTES dans la page — l enregistrement lit ses champs par
       identifiant — et seule celle de l onglet choisi est montree : changer
       d onglet ne redessine rien, une saisie en cours n est jamais perdue. */
    var cache = function(k){ return SEC === k ? '' : ' hidden'; };
    var ong = function(k, lbl){ return '<button type="button" data-sec="' + k + '" class="' + (SEC === k ? 'actif' : '') + '">' + lbl + '</button>'; };
    var h = '<div class="onglets">' + ong('pw', '${T("Mots de passe")}') + ong('inact', '${T("Inactivité et session")}')
      + ong('geo', '${T("Restriction géographique")}') + '</div>';

    h += '<div class="carte" data-panneau="pw"' + cache('pw') + '><div class="entete"><h3><span class="ic">🔑</span> ${T("Politique des mots de passe")}</h3>'
      + (RO?'':'<button class="prim" id="s-pw">${T("Enregistrer la politique")}</button>')+'</div>'
      + '<div class="hint">${T("Ne s’applique pas au super-administrateur.")}</div>'
      + '<div class="cols3">'
      + '<div><div class="grpH">${T("Expiration")}</div>'
      + caseAC('pw-exp-on', '${T("Activer l’expiration")}', p.expiryEnabled)
      + champNum('pw-exp-days', '${T("Expiration après (jours)")}', p.expiryDays, '${T("Ex. : 60 = tous les 2 mois.")}')
      + '</div>'
      + '<div><div class="grpH">${T("Complexité")}</div>'
      + champNum('pw-min', '${T("Longueur minimale")}', p.minLength)
      + caseAC('pw-up', '${T("Exiger une majuscule")}', p.requireUpper)
      + caseAC('pw-nb', '${T("Exiger un chiffre")}', p.requireNumber)
      + caseAC('pw-sp', '${T("Exiger un caractère spécial")}', p.requireSpecial)
      + champNum('pw-hist', '${T("Historique (mdp interdits)")}', p.historyCount, '${T("0 = aucun historique.")}')
      + '</div>'
      + '<div><div class="grpH">${T("Fréquence &amp; verrouillage")}</div>'
      + caseAC('pw-rate-on', '${T("Activer la limite de fréquence")}', p.changeRateEnabled)
      + champNum('pw-rate-n', '${T("Max. de changements…")}', p.changeRateCount)
      + champNum('pw-rate-h', '${T("… dans cette fenêtre (heures)")}', p.changeRateHours)
      + champNum('pw-lock-h', '${T("Durée du verrouillage (heures)")}', p.changeLockHours)
      + '<label class="champ"><span class="lbl">${T("Notifier (courriel, optionnel)")}</span>'
      + '<input class="t" type="email" id="pw-notify" value="'+esc(p.changeLockNotifyEmail||'')+'" placeholder="${T("responsable@exemple.com")}"'+(RO?' disabled':'')+'></label>'
      + '</div>'
      + '</div></div>';

    h += '<div class="carte" data-panneau="inact"' + cache('inact') + '><div class="entete"><h3>${T("⏳ Inactivité &amp; verrouillage de session")}</h3>'
      + (RO?'':'<button class="prim" id="s-inact">${T("Enregistrer")}</button>')+'</div>'
      + '<div class="cols2">'
      + '<div><div class="grpH">${T("Portail administration — comptes dormants")}</div>'
      + caseAC('in-staff-on', '${T("Désactiver les comptes inactifs (sauf superadmin)")}', c.staffEnabled)
      + champNum('in-staff-d', '${T("Seuil (jours)")}', c.staffDays, '${T("Avertissement 14 jours avant.")}')
      + (RO?'':'<button class="b" id="in-staff-run">${T("▶ Vérifier maintenant")}</button>')
      + '</div>'
      + '<div><div class="grpH">${T("Portail client — comptes dormants")}</div>'
      + caseAC('in-cust-on', '${T("Désactiver les comptes clients inactifs")}', c.custEnabled)
      + champNum('in-cust-d', '${T("Seuil (jours)")}', c.custDays, '${T("Avertissement 30 jours avant.")}')
      + (RO?'':'<button class="b" id="in-cust-run">${T("▶ Vérifier maintenant")}</button>')
      + '</div>'
      + '</div>'
      + '<div class="grpH" style="margin-top:1rem">${T("Verrouillage de session à l’écran")}</div>'
      + ''
      + '<div class="cols3">'
      + champNum('idle-warn', '${T("Avertir après (minutes)")}', c.idleWarnMin||120, '${T("Défaut : 120 (2 heures).")}')
      + champNum('idle-out', '${T("Décompte avant fermeture (secondes)")}', c.idleLogoutSec||60, '${T("Défaut : 60.")}')
      + champNum('idle-max', '${T("Plafond absolu (minutes)")}', c.idleMaxMin||120, '${T("Même si un éditeur est ouvert. Défaut : 120.")}')
      + '</div></div>';

    var exempts = '';
    if (comptes.length) {
      for (var i=0;i<comptes.length;i++){ var s=comptes[i];
        var coche = (g.exemptStaffIds||[]).indexOf(s.id) >= 0;
        exempts += '<label class="case"><input type="checkbox" data-geoex="'+esc(s.id)+'" '+(coche?'checked':'')+(RO?' disabled':'')+'> '
          + esc(s.nom||s.email) + ' <span style="color:var(--tx-gris)">('+esc(s.email)+')</span></label>';
      }
    } else exempts = '<div class="vide">${T("Aucun compte.")}</div>';

    h += '<div class="carte" data-panneau="geo"' + cache('geo') + '><div class="entete"><h3><span class="ic">🌍</span> ${T("Restriction géographique — administration")}</h3>'
      + (RO?'':'<button class="prim" id="s-geo">${T("Enregistrer la restriction")}</button>')+'</div>'
      + '<div class="hint">${T("N’autorise la connexion au portail d’administration que depuis les pays listés (géolocalisation de l’IP publique). La boutique cliente n’est jamais touchée.")}</div>'
      + caseAC('geo-on', '${T("Activer la restriction géographique")}', g.enabled)
      + '<div class="cols2" style="margin-top:.6rem">'
      + '<div>'
      + '<label class="champ"><span class="lbl">${T("Pays autorisés (codes ISO, séparés par des virgules)")}</span>'
      + '<input class="t" id="geo-pays" value="'+esc((g.allowedCountries||['CA']).join(', '))+'" placeholder="CA"'+(RO?' disabled':'')+'>'
      + '<span class="sub">${T("Ex. : CA ou CA, US.")}</span></label>'
      + '<label class="champ"><span class="lbl">${T("Adresses IP exclues (une par ligne)")}</span>'
      + '<textarea class="t" id="geo-ip" rows="3"'+(RO?' disabled':'')+'>'+esc((g.ipExceptions||[]).join('\\n'))+'</textarea>'
      + '<span class="sub">${T("Ces IP restent autorisées peu importe le pays.")}</span></label>'
      + (RO?'':'<button class="b" id="geo-loc"><span class="ic">🔍</span> ${T("Détecter ma localisation actuelle")}</button>')
      + '</div>'
      + '<div><div class="grpH">${T("Comptes exclus de cette restriction")}</div>'
      + '<div class="exempts" data-pages="securite-exempts">'+exempts+'</div>'
      + '<div class="sub" style="margin-top:.4rem;color:var(--tx-gris)">${T("Ces comptes peuvent se connecter depuis n’importe quel pays.")}</div>'
      + '</div>'
      + '</div></div>';

    corps.innerHTML = h;
    var obs = corps.querySelectorAll('[data-sec]');
    for (var i = 0; i < obs.length; i++) obs[i].onclick = function(){
      SEC = this.getAttribute('data-sec');
      var bs = corps.querySelectorAll('[data-sec]'), ps = corps.querySelectorAll('[data-panneau]'), k;
      for (k = 0; k < bs.length; k++) bs[k].className = bs[k].getAttribute('data-sec') === SEC ? 'actif' : '';
      for (k = 0; k < ps.length; k++) ps[k].hidden = ps[k].getAttribute('data-panneau') !== SEC;
    };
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
      if (r&&r.ok){ if (r.pwPolicy) D.pwPolicy=r.pwPolicy; dire('${T("Politique enregistrée.")}', 'bon'); }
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
      if (r&&r.ok){ if (r.inactivity) D.inactivity=r.inactivity; dire('${T("Paramètres enregistrés.")}', 'bon'); }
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
      if (r&&r.ok){ if (r.geo) D.geo=r.geo; dire('${T("Restriction enregistrée.")}', 'bon'); }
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
