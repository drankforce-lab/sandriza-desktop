'use strict';

/*
 * FENÊTRE « MODE LANCEMENT » — NATIVE (Configuration, palier 5 — DERNIER onglet)
 * =============================================================================
 * ⚠⚠ GARDE ABSOLUE : « rien indexé avant le vrai feu vert ». Cette fenêtre ne fait
 * que LIRE l'état réel du serveur (launch_toggle.php) et, sur action EXPLICITE avec
 * CONFIRMATION EN DEUX TEMPS, basculer le drapeau. Elle ne change aucun défaut et
 * n'affaiblit aucune garde noindex. L'état durable reste la variable Render
 * ELG_LAUNCHED (un fichier posé ici saute au prochain déploiement).
 *
 * ⚠ ANCRÉE = PLEINE PAGE. ⚠ Aucun caractère ` dans la portion de script.
 */

const { JS_ACTIVITE, JS_DIRE, CSS_JOUR, ICO, TETE } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('lancement');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;padding:.6rem 1.1rem;
  border-bottom:1px solid var(--v08);background:linear-gradient(180deg,#131c2b,#0e1522)}
.ro{flex:0 0 auto;margin:.7rem 1.05rem 0;border:1px solid rgba(240,180,80,.35);
  background:rgba(200,140,40,.1);color:var(--tx-or2);border-radius:9px;padding:.5rem .7rem;font-size:.78rem}
.corps{flex:1 1 auto;min-height:0;padding:1rem 1.1rem;overflow:hidden}
/* DEUX COLONNES SOUS L ETAT (2026-10-12, sa regle : << aucun scroll bar >>) : empilees, les protections,
   l explication et la Liste VIP depassaient de 137 px a 1400 x 833. A gauche ce qui se lit, a droite ce
   qui se regle. */
.deux-col{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:1.1rem;align-items:start}
.deux-col>.vip{margin:0}
.deux-col .prot{margin-bottom:.9rem}
/* (2026-11-25) La colonne de gauche flottait sans cadre à côté de la carte VIP : elle devient une carte. */
.deux-col>.gauche{background:var(--v02);border:1px solid var(--v07);border-radius:16px;padding:1.15rem 1.25rem}
.deux-col>.gauche>.h4{font-size:.95rem;font-weight:650;letter-spacing:0;text-transform:none;color:var(--tx);margin:0 0 .8rem}
.deux-col>.gauche>.info{margin:0}
.deux-col>.vip>.h4{font-size:.95rem;font-weight:650;letter-spacing:0;text-transform:none;color:var(--tx);margin:0 0 .8rem}
.deux-col>.vip{border-radius:16px;padding:1.15rem 1.25rem}
.etat{border-radius:12px;padding:1.25rem 1.4rem;margin:0 0 1.2rem;border:2px solid}
.etat .lg{font-size:1.05rem;font-weight:700;margin:0 0 .2rem}
.etat .ds{font-size:.82rem;color:var(--tx2)}
.etat .rangee{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}
.etat .rangee .g{flex:1;min-width:180px}
.src{font-size:.8rem;margin:.7rem 0 0}
.src.ok{color:var(--tx2)}.src.warn{color:var(--tx-jaune)}.src.err{color:var(--tx-err)}
.src code{background:var(--f-champ);border:1px solid var(--v12);border-radius:5px;padding:1px 6px;font-size:.74rem}
.h4{font-size:.78rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--tx2);margin:0 0 .6rem}
.prot{display:flex;flex-direction:column;gap:.5rem;margin:0 0 1.2rem}
.prot .l{display:flex;align-items:center;gap:.7rem;font-size:.85rem}
.prot .l .em{width:1.4em;text-align:center;filter:grayscale(1) brightness(1.7);opacity:.9}
.info{background:var(--v04);border:1px solid var(--v08);border-radius:9px;
  padding:.85rem 1rem;font-size:.8rem;color:var(--tx2);line-height:1.6}
.info b{color:var(--tx)}.info code{background:var(--f-champ);border:1px solid var(--v12);border-radius:5px;padding:1px 6px;font-size:.74rem}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;padding:.55rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
button.bsc{font:inherit;border:none;border-radius:8px;padding:.65rem 1.25rem;font-size:.88rem;font-weight:700;cursor:pointer;color:var(--tx-sur-accent);white-space:nowrap}
/* ⚠ BLANC FIXE, et des fonds assez sombres pour lui (2026-09-26) : --tx-blanc
   devient FONCE en jour, et le bouton qui met le site en ligne tombait a 1,68:1. */
html.jour button.bsc,html.jour .etat button.bsc{color:var(--tx-sur-accent)}
/* Le titre d etat, une teinte par mode : la couleur de la bordure, posee telle
   quelle sur le fond teinte, tombait a 2,6:1 en jour. */
.lg.pre{color:var(--tx-att)}.lg.on{color:var(--tx-ok)}
html.jour .lg.on{color:#1f6b3a}
button.bsc:disabled{opacity:.5;cursor:default}
.vide{padding:1rem;text-align:center;color:var(--tx2);font-size:.82rem}
/* La carte « Liste VIP » (2026-10-07). */
.vip{margin:1.4rem 0 0;border:1px solid var(--v12);border-radius:12px;padding:1rem 1.1rem;background:var(--v04)}
.vip .bascule{display:flex;align-items:center;gap:.6rem;font-size:.86rem;margin:0 0 .9rem;cursor:pointer}
.vip .bascule input{width:1.05rem;height:1.05rem}
.vip .grille{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.7rem .9rem}
.vip label.ch{display:flex;flex-direction:column;gap:.25rem;font-size:.74rem;color:var(--tx2)}
.vip input[type=text],.vip input[type=number],.vip textarea{font:inherit;font-size:.84rem;color:var(--tx);background:var(--f-champ);
  border:1px solid var(--v12);border-radius:7px;padding:.4rem .55rem}
.vip textarea{min-height:5.2rem;resize:vertical}
.vip .comptes{display:flex;gap:1.2rem;flex-wrap:wrap;font-size:.82rem;margin:.9rem 0 .2rem;color:var(--tx2)}
.vip .comptes b{color:var(--tx)}
.vip .actions{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap;margin:.8rem 0 0}
.vip .pourquoi{font-size:.78rem;color:var(--tx2);margin:.5rem 0 0}
.vip .resultat{font-size:.8rem;margin:.5rem 0 0;color:var(--tx)}
.vip .note{font-size:.76rem;color:var(--tx2);margin:.7rem 0 0;line-height:1.55}
@media (max-width:640px){.vip .grille{grid-template-columns:minmax(0,1fr)}}
.mini{font:inherit;font-size:.74rem;padding:.14rem .5rem;border:1px solid var(--v16);border-radius:7px;background:var(--v05);color:var(--tx);cursor:pointer;-webkit-user-select:none;user-select:none}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
/* « Épuré » : le lancement au public et l'enregistrement de la liste VIP prennent le bouton principal brun (pas de vert, pas de marine) ;
   « Repasser en pré-lancement » garde son rouge (geste qui retire le site). */
html[data-sz-theme="epure"] #b-bascule[style*="15803d"]{background:var(--sz-btn-prim)!important;color:var(--sz-btn-prim-txt)!important}
/* (2026-11-26) « Enregistrer » de la Liste VIP : bouton secondaire — le seul doré de l'écran est « Lancer le site au public ». */
html[data-sz-theme="epure"] #v-ecrire{background:var(--v05)!important;border:1px solid var(--v12)!important;color:var(--tx)!important;box-shadow:none!important}
html[data-sz-theme="epure"] #v-ecrire:hover:not(:disabled){background:var(--v10)!important}
html[data-sz-theme="epure"].jour #v-ecrire{background:#ffffff!important;border-color:#d4d8e0!important;color:#1d2433!important}
`;

function pageLancement() {
  return `${TETE()}
<title>${T("Mode lancement — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.fusee}</span><h1>${T("Mode lancement")}</h1></div>
<div class="ro" id="ro" hidden>${T("Lecture seule : vous pouvez consulter, pas modifier.")}</div>
<div class="corps"><div id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div></div>
<div class="pied"><span class="msg" id="msg"></span></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;

  window.szModeAncre = function(actif){
    var t = document.querySelector('.tete'); if (!t) return;
    var b = document.getElementById('sz-detacher');
    if (!b) { b = document.createElement('button'); b.id='sz-detacher'; b.type='button'; b.className='mini'; b.style.marginLeft='.4rem'; t.appendChild(b); }
    if (actif) { b.textContent='${T("⧉ Détacher")}'; b.title='${T("Ouvrir cet écran dans sa propre fenêtre")}'; b.onclick=function(){ if(P&&P.detacher)P.detacher(); }; }
    else { b.textContent='${T("⚓ Ancrer")}'; b.title='${T("Ramener cet écran dans la fenêtre principale")}'; b.onclick=function(){ if(P&&P.ancrer)P.ancrer(); }; }
  };
${JS_ACTIVITE()}${JS_DIRE()}
  var corps = document.getElementById('corps');
  var D = null, RO = false, OCCUPE = false, CONF = false;
  // La carte « Liste VIP » : ses données, son armement (confirmation), son occupation.
  var V = null, VCONF = false, VOCC = false, VRES = '';

  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:'${T("Aucune session ouverte. Connectez-vous dans la fenêtre principale.")}',
    droit:'${T("Votre rôle ne donne pas accès à la configuration.")}',
    lecture_seule:'${T("Votre rôle est en lecture seule.")}',
    indisponible:'${T("État du serveur indisponible (endpoint injoignable).")}',
    pont_indisponible:'${T("La fenêtre principale ne répond pas.")}',
    delai:'${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue:'${T("Cette version de l’application ne connaît pas cette opération.")}',
    refus:'${T("Le serveur a refusé le changement.")}',
    reseau:'${T("Erreur réseau en joignant le serveur.")}',
    echec:'${T("L’opération a échoué.")}',
    pas_lance:'${T("Le site n’est pas lancé : le serveur refuse l’envoi des codes.")}',
    role:'${T("L’envoi des codes est réservé aux administrateurs.")}',
    resend:'${T("Aucune clé Resend configurée (Infolettre) : aucun courriel ne peut partir.")}',
    essai:'${T("Déploiement d’essai : aucun courriel ne part d’ici.")}',
  };
  function expliquer(r){ var m=r&&r.motif; return (MOTIFS[m]||('${T("Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ")}'+esc(m||'?')+'.'))+(r&&r.detail?' — '+esc(r.detail):''); }
  function appeler(op, args){
    var p; try { p = P.appeler.apply(P, [op].concat(args||[])); } catch(e){ return Promise.resolve({ok:false,motif:'pont_indisponible'}); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ok:false,motif:'pont_indisponible'});
    return p.then(function(r){ return r||{ok:false,motif:'echec'}; }).catch(function(e){ return {ok:false,motif:'echec',detail:(e&&e.message)||e}; });
  }

  function protLigne(titre, txt){ return '<div class="l"><div><strong>' + titre + '</strong> — ' + txt + '</div></div>'; }

  function dessiner(){
    var av = document.getElementById('ro'); if (av) av.hidden = !RO;
    var enLigne = !!D.enLigne;
    var coul = enLigne ? '#16a34a' : '#d97706';
    var fond = enLigne ? 'rgba(22,163,74,.08)' : 'rgba(217,119,6,.08)';
    var lbl = enLigne ? '${T("En ligne")}' : '${T("Pré-lancement")}';
    var ds = enLigne ? '${T("Le site est visible par les moteurs de recherche et les visiteurs.")}'
                     : '${T("Le site est protégé contre l’indexation. Seules les personnes ayant le lien direct peuvent le visiter.")}';
    var btnTxt = enLigne ? '${T("Repasser en pré-lancement")}' : '${T("Lancer le site au public")}';
    var btnCoul = enLigne ? '#dc2626' : '#15803d';

    var src;
    if (!D.coherent && D.envPresente) src = '<div class="src err">${T("✗ Incohérence : la variable Render <code>ELG_LAUNCHED=")}' + esc(D.envValeur) + '${T("</code> dit le contraire de l’état actuel. Le prochain déploiement suivra la variable.")}</div>';
    else if (D.envPresente) src = '<div class="src ok"><span class="ic">🔗</span>${T(" État piloté par la variable Render <code>ELG_LAUNCHED=")}' + esc(D.envValeur) + '${T("</code> — il survit aux déploiements.")}</div>';
    else src = '<div class="src warn"><span class="ic">⚠</span>${T(" Aucune variable <code>ELG_LAUNCHED</code> dans Render : l’état actuel est un simple fichier, effacé au prochain déploiement. Ajoutez-la dans Render pour le rendre durable.")}</div>';

    var h = '<div class="etat" style="border-color:' + coul + ';background:' + fond + '">'
      + '<div class="rangee"><div class="g"><div class="lg ' + (enLigne ? 'on' : 'pre') + '">' + lbl + '</div><div class="ds">' + ds + '</div></div>'
      + (RO ? '' : '<button class="bsc" id="b-bascule" style="background:' + btnCoul + '">' + esc(btnTxt) + '</button>')
      + '</div>' + src + '</div>';

    h += '<div class="deux-col"><div class="gauche"><div class="h4">${T("Mesures de protection")}</div><div class="prot">'
      + protLigne('robots.txt', '${T("servi par Cloudflare, pas par ce site : ce bouton ne le change pas")}')
      + protLigne('${T("X-Robots-Tag HTTP")}', enLigne ? '${T("en-tête retiré")}' : '${T("noindex, nofollow sur toutes les pages")}')
      + protLigne('${T("Meta robots HTML")}', enLigne ? '${T("balise retirée")}' : '${T("noindex dans chaque page")}')
      + protLigne('${T("En-têtes de sécurité")}', '${T("X-Frame-Options, CSP, XSS-Protection (toujours actifs)")}')
      + protLigne('${T("Fichiers sensibles")}', '${T(".env, Dockerfile, CLAUDE.md inaccessibles (toujours actif)")}')
      + '</div>';

    h += '<div class="info"><b><span class="ic">ℹ</span> ${T("Comment fonctionne le bouton.")}</b>${T(" Il crée ou supprime un fichier ")}'
      + '${T("<code>launch.flag</code> sur le serveur, qui pilote l’en-tête <code>X-Robots-Tag</code> et la balise ")}'
      + '${T("<code>meta robots</code> — effet immédiat, sans redéploiement. <b>Mais l’état durable, c’est la variable ")}'
      + '${T("Render <code>ELG_LAUNCHED</code></b> : chaque déploiement reconstruit le serveur et repose le drapeau selon ")}'
      + '${T("elle. Pour lancer <b>pour de bon</b> : <code>ELG_LAUNCHED=1</code> dans Render. Sans elle, le défaut est ")}'
      + '${T("« pré-lancement ».")}</div></div>';

    h += '<div class="vip" id="vip-zone"></div></div>';
    relever();
    corps.innerHTML = h;
    var b = document.getElementById('b-bascule');
    if (b) b.onclick = function(){ cliquer(); };
    dessinerVip();
  }

  /* ── LISTE VIP DU PRELANCEMENT (2026-10-07) ─────────────────────────────────
     Sa decision : 15 % sur la premiere commande, par un code UNIQUE envoye par
     courriel le jour de l ouverture — rien ne part avant. Le bouton d envoi ne
     s allume que si le SERVEUR dit le site lance (launch.flag) ; il refuse de
     toute facon tant que ce n est pas le cas. Confirmation en deux temps, comme
     le lancement : c est un courriel a chaque inscrite. */
  function relever(){
    if (!V || !V.cfg || !document.getElementById('v-titre')) return;
    var g = function(id){ var e = document.getElementById(id); return e ? e.value : ''; };
    var a = document.getElementById('v-actif');
    V.cfg.actif = !!(a && a.checked);
    V.cfg.titre = g('v-titre'); V.cfg.titreEN = g('v-titre-en');
    V.cfg.texte = g('v-texte'); V.cfg.texteEN = g('v-texte-en');
    V.cfg.rabaisPct = g('v-pct'); V.cfg.validiteJours = g('v-jours');
  }
  function dessinerVip(){
    var z = document.getElementById('vip-zone'); if (!z) return;
    var h = '<div class="h4">${T("Liste VIP")}</div>';
    if (!V) { z.innerHTML = h + '<div class="vide">${T("Lecture de la liste VIP…")}</div>'; return; }
    if (!V.ok) { z.innerHTML = h + '<div class="vide">' + expliquer(V) + '</div>'; return; }
    var c = V.cfg || {}, ro = !V.peutModifier, dis = ro ? ' disabled' : '';
    h += '<label class="bascule"><input type="checkbox" id="v-actif"' + (c.actif ? ' checked' : '') + dis + '>'
      + '<span>${T("Page « Liste VIP » active — le lien paraît dans le pied de page de la boutique.")}</span></label>'
      + '<div class="grille">'
      + '<label class="ch">${T("Titre (français)")}<input type="text" id="v-titre" maxlength="120" value="' + esc(c.titre) + '"' + dis + '></label>'
      + '<label class="ch">${T("Titre (anglais)")}<input type="text" id="v-titre-en" maxlength="120" value="' + esc(c.titreEN) + '"' + dis + '></label>'
      + '<label class="ch">${T("Texte (français)")}<textarea id="v-texte" maxlength="1200"' + dis + '>' + esc(c.texte) + '</textarea></label>'
      + '<label class="ch">${T("Texte (anglais)")}<textarea id="v-texte-en" maxlength="1200"' + dis + '>' + esc(c.texteEN) + '</textarea></label>'
      + '<label class="ch">${T("Rabais (%)")}<input type="number" id="v-pct" min="1" max="90" step="1" value="' + esc(c.rabaisPct) + '"' + dis + '></label>'
      + '<label class="ch">${T("Validité du code (jours)")}<input type="number" id="v-jours" min="1" max="365" step="1" value="' + esc(c.validiteJours) + '"' + dis + '></label>'
      + '</div>';
    var k = V.compte;
    if (k) {
      h += '<div class="comptes"><span>${T("Inscrites VIP :")} <b>' + (k.vips || 0) + '</b></span>'
        + '<span>${T("Codes envoyés :")} <b>' + (k.envoyes || 0) + '</b></span>'
        + '<span>${T("À envoyer :")} <b>' + (k.aEnvoyer || 0) + '</b></span></div>';
    } else {
      h += '<div class="comptes">${T("Comptes indisponibles :")} ' + expliquer({ motif: V.compteMotif || 'echec' }) + '</div>';
    }
    var peutEnvoyer = !ro && V.lance && k && k.aEnvoyer > 0 && !VOCC;
    var pourquoi = ro ? '${T("Lecture seule : vous pouvez consulter, pas modifier.")}'
      : !V.lance ? '${T("Le site n’est pas encore lancé : les codes partent le jour de l’ouverture, une fois le site en ligne.")}'
      : (k && !k.aEnvoyer) ? '${T("Aucun code à envoyer : chaque inscrite a déjà reçu le sien.")}'
      : '';
    if (!ro) {
      h += '<div class="actions"><button class="bsc" id="v-ecrire" style="background:#1C2541"' + (VOCC ? ' disabled' : '') + '>${T("Enregistrer")}</button>'
        + '<button class="bsc" id="v-envoyer" style="background:#9B2335"' + (peutEnvoyer ? '' : ' disabled') + '>'
        + '${T("Envoyer les codes VIP")}</button></div>';
    }
    if (pourquoi) h += '<div class="pourquoi">' + pourquoi + '</div>';
    if (VRES) h += '<div class="resultat">' + VRES + '</div>';
    h += '<div class="note">${T("Chaque code est unique, à usage unique et valable sur une commande. Il ne part qu’une fois par adresse, même si vous recliquez.")}</div>';
    z.innerHTML = h;
    var be = document.getElementById('v-ecrire'); if (be) be.onclick = function(){ ecrireVip(); };
    var bv = document.getElementById('v-envoyer'); if (bv) bv.onclick = function(){ envoyerVip(); };
  }
  function ecrireVip(){
    if (!V || !V.peutModifier || VOCC) return;
    relever();
    VOCC = true; VCONF = false; dessinerVip(); dire('${T("Enregistrement de la liste VIP…")}');
    appeler('config:vip:ecrire', [V.cfg]).then(function(r){
      VOCC = false;
      if (r && r.ok) {
        V = r; dessinerVip();
        dire(r.nuage === false ? '${T("Enregistrée sur ce poste, mais pas dans le nuage : réessayez.")}' : '${T("Liste VIP enregistrée.")}', r.nuage === false ? 'att' : 'bon');
      } else { dessinerVip(); dire('${T("Échec : ")}' + expliquer(r), 'err'); }
    });
  }
  function envoyerVip(){
    if (!V || !V.peutModifier || VOCC) return;
    if (!VCONF) {
      /* 2026-10-15 : l envoi se confirme dans une boite a part (szConfirmer). */
      relever();
      var kV = V.compte || {}, nV = kV.aEnvoyer || 0;
      szConfirmer({ prudent: true, titre: '${T("Envoyer les codes VIP")}',
        texte: '${T("Un courriel contenant un code de rabais unique sera envoyé à chaque inscrite VIP qui ne l’a pas encore reçu. Un courriel envoyé ne peut pas être rappelé.")}',
        details: [['${T("Destinataires")}', String(nV)]]
          .concat(V.cfg && V.cfg.rabaisPct ? [['${T("Rabais")}', V.cfg.rabaisPct + ' %']] : [])
          .concat(V.cfg && V.cfg.validiteJours ? [['${T("Validité du code")}', V.cfg.validiteJours + ' ' + szPl(Number(V.cfg.validiteJours) || 0, '${T("jour")}', '${T("jours")}')]] : []),
        oui: '${T("Envoyer à")} ' + nV + ' ' + szPl(nV, '${T("inscrite")}', '${T("inscrites")}') }).then(function(ok){ if (ok) { VCONF = true; envoyerVip(); } });
      return;
    }
    relever(); VCONF = false; VOCC = true; VRES = ''; dessinerVip();
    dire('${T("Envoi des codes VIP… cela peut prendre quelques minutes.")}');
    appeler('config:vip:envoyer').then(function(r){
      VOCC = false;
      if (r && r.ok) {
        var cfg = V.cfg; V = r; V.cfg = cfg;   // la saisie non enregistree reste a l ecran
        var t = r.resultat || {};
        VRES = '${T("Codes envoyés :")} <b>' + (t.envoyes || 0) + '</b> ${T("· déjà reçus :")} <b>' + (t.deja || 0)
          + '</b> ${T("· échecs :")} <b>' + (t.echecs || 0) + '</b> ${T("· restants :")} <b>' + (t.restants || 0) + '</b>';
        dessinerVip();
        dire(t.echecs || t.restants ? '${T("Envoi partiel : cliquez de nouveau pour reprendre ce qui reste.")}' : '${T("Codes VIP envoyés.")}', t.echecs || t.restants ? 'att' : 'bon');
      } else { dessinerVip(); dire('${T("Échec : ")}' + expliquer(r), 'err'); }
    });
  }
  /* << garder >> : la saisie VIP non enregistree (V.cfg, deja relevee) survit a la
     relecture (2026-10-25, audit) — basculer le mode lancement l effacait. */
  function chargerVip(garder){
    var cfg = (garder && V && V.cfg) ? V.cfg : null;
    appeler('config:vip:donnees').then(function(r){
      V = r || { ok: false, motif: 'echec' }; VCONF = false;
      if (cfg && V.ok) V.cfg = cfg;
      dessinerVip();
    });
  }

  function cliquer(){
    if (RO || OCCUPE) return;
    var enLigne = !!D.enLigne;
    if (enLigne) { basculer('prelaunch'); return; }   // revenir en protégé : sûr, immédiat
    // PASSER EN LIGNE : garde absolue → confirmation en deux temps.
    if (!CONF) {
      /* 2026-10-15 : le lancement se confirme dans une boite a part (szConfirmer). */
      szConfirmer({ prudent: true, titre: '${T("Lancer le site au public")}',
        texte: '${T("Le site deviendra public : les protections contre l’indexation seront retirées et les moteurs de recherche pourront le répertorier. Une page déjà indexée ne se retire pas aussitôt, même si vous revenez ensuite en pré-lancement.")}',
        oui: '${T("Lancer le site")}' }).then(function(ok){ if (ok) { CONF = true; cliquer(); } });
      return;
    }
    CONF = false;
    basculer('launch');
  }
  function basculer(action){
    OCCUPE = true; dire(action === 'launch' ? '${T("Lancement…")}' : '${T("Retour en pré-lancement…")}');
    appeler('config:lancement:basculer', [action]).then(function(r){
      OCCUPE = false;
      if (r && r.ok) {
        relever();      // la saisie VIP, avant que dessiner() ne refasse ses champs
        D = r; RO = !r.peutModifier; dessiner();
        chargerVip(true);   // le bouton des codes VIP suit l etat du lancement ; la saisie reste
        dire(r.enLigne ? '${T("Site EN LIGNE au public.")}' : '${T("Mode pré-lancement activé.")}', r.enLigne ? 'att' : 'bon');
      } else dire('${T("Échec : ")}' + expliquer(r), 'err');
    });
  }

  function charger(){
    dire('${T("Lecture de l’état du serveur…")}');
    appeler('config:lancement:donnees').then(function(r){
      if (!r || !r.ok) { corps.innerHTML = '<div class="vide m-' + ((r && r.motif) || 'echec') + '">' + expliquer(r) + '</div>'; dire(expliquer(r), 'err'); return; }
      D = r; RO = !r.peutModifier; CONF = false; dessiner(); dire('');
      chargerVip();
    });
  }

  charger();
})();
</script></body></html>`;
}

module.exports = { pageLancement };
