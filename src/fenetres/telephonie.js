'use strict';

/*
 * FENÊTRE « TÉLÉPHONIE » — NATIVE (Communications, palier 5)
 * =============================================================================
 * Le standard téléphonique Twilio : identifiants, accueil et routage, robot de
 * réception (menu IVR), redirection d'appel, messagerie vocale, SMS et file
 * d'attente. Plus un bandeau vivant (solde Twilio, file en direct) et deux boîtes
 * de réception (messages vocaux + SMS) relues à l'ouverture.
 *
 * ⚠⚠ LES SECRETS NE TRAVERSENT PAS EN CLAIR : Account SID et Auth Token ne sont
 * rendus que par un indicateur « configuré » (booléen). Un champ secret laissé
 * VIDE veut dire « garde celui qui est enregistré » — la conservation est faite
 * PAR LE SERVEUR (turso-proxy « phone_save »), donc pas de filet « non chargé »
 * comme les transporteurs : le reste de la config (non secret) est toujours là.
 *
 * ⚠ LE BANDEAU ET LES BOÎTES sont relus à travers le pont (ops « tel:* »), car la
 * fenêtre native n'a ni origine ni session pour appeler « twilio-api.php » elle-
 * même : c'est la fenêtre principale qui relaie.
 *
 * ⚠ AUCUN CARACTÈRE ` (accent grave) dans la portion de script, COMMENTAIRES
 * COMPRIS : le script vit dans un littéral de gabarit.
 */

const { JS_ACTIVITE, JS_DIRE, JS_TUILES, CSS_JOUR, ICO, TETE, SEP_DEC } = require('./socle.js');
/* ⚠ LES DEUX LANGUES. Résolu À LA GÉNÉRATION : la page naît dans la
   langue du poste. ⚠⚠ On ne traduit QUE ce qui se lit — jamais une valeur
   enregistrable (voir src/langue/index.js). */
const T = require('../langue').tr('telephonie');

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
html,body{margin:0;height:100%}
body{background:var(--f-page);color:var(--tx);
  font:14px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
  display:flex;flex-direction:column;overflow:hidden}
.tete{flex:0 0 auto;display:flex;align-items:center;gap:.7rem;
  padding:.55rem 1.1rem;border-bottom:1px solid var(--v08);
  background:linear-gradient(180deg,#131c2b,#0e1522);flex-wrap:wrap}
.tete .solde{display:flex;align-items:center;gap:.35rem;font-size:.8rem;color:var(--tx2)}
.tete .solde b{color:var(--tx-or);font-size:.95rem}
.tete .qlive{font-size:.76rem;color:var(--tx-jaune);background:rgba(250,204,21,.12);
  border:1px solid rgba(250,204,21,.35);border-radius:99px;padding:1px 9px}
.tete .actif{margin-left:auto;display:inline-flex;align-items:center;gap:.45rem;
  cursor:pointer;font-weight:600;font-size:.82rem;-webkit-user-select:none;user-select:none}
.tete .actif input{accent-color:var(--or);cursor:pointer}
.tete button.mini{font:inherit;font-size:.74rem;padding:.16rem .55rem;
  border:1px solid var(--v16);border-radius:7px;background:var(--v05);
  color:var(--tx);cursor:pointer;flex:0 0 auto;-webkit-user-select:none;user-select:none}
.tete button.mini:hover:not(:disabled){background:var(--v10)}
.tete a.credit{font:inherit;font-size:.74rem;padding:.16rem .55rem;border-radius:7px;
  background:var(--or);border:1px solid var(--or);color:#1a1208;font-weight:700;text-decoration:none;flex:0 0 auto}
html[data-sz-theme="epure"] .tete a.credit{background:var(--v05);border-color:var(--v12);color:var(--tx);font-weight:600}
html[data-sz-theme="epure"] .tete a.credit:hover{background:var(--v10)}
html[data-sz-theme="epure"].jour .tete a.credit{background:#ffffff;border-color:#d4d8e0;color:#1d2433}
.ro{flex:0 0 auto;margin:.45rem 1.05rem 0;border:1px solid rgba(240,180,80,.35);
  background:rgba(200,140,40,.1);color:var(--tx-or2);border-radius:9px;padding:.28rem .7rem;font-size:.76rem}
.onglets{flex:0 0 auto;display:flex;gap:.1rem;flex-wrap:wrap;overflow-x:auto;
  padding:.5rem 1rem 0;border-bottom:1px solid var(--v08)}
.onglets button{font:inherit;font-size:.82rem;white-space:nowrap;background:none;
  border:0;border-bottom:2px solid transparent;color:var(--tx2);padding:.5rem .7rem;cursor:pointer}
.onglets button.on{color:var(--tx-or);border-bottom-color:var(--or);font-weight:700}
.corps{flex:1 1 auto;min-height:0;padding:.7rem 1.05rem;overflow-y:auto}
.corps::-webkit-scrollbar{width:8px}
.corps::-webkit-scrollbar-thumb{background:var(--v12);border-radius:8px}
/* ⚠ ANCRÉE = PLEINE PAGE : pas de cap ; les champs (gr2) s'étendent sur la largeur. */
.panneau{width:100%}
.carte{background:var(--f-carte);border:1px solid var(--v07);border-radius:11px;
  padding:.9rem 1rem;margin:0 0 .9rem;min-width:0}
/* Le solde et la file vivent dans les tuiles : l en-tete ne les repete plus
   (les elements restent, le code les met toujours a jour). */
.tete .solde,#t-qlive{display:none}
.stitre{font-size:.86rem;font-weight:700;color:var(--tx-bleute);margin:0 0 .6rem}
/* Refonte fine (2026-09-26) : les tuiles de l Inventaire en tete, et chaque
   section de reglages dans sa carte, titree et expliquee en une phrase. */
.tuiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.55rem;margin:0 0 .8rem}
.tuile{background:var(--f-carte);border:1px solid var(--v07);border-radius:13px;padding:.7rem .9rem;min-width:0}
.tuile .lbl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tuile .val.bon{color:var(--tx-ok)}.tuile .val.att{color:var(--tx-att)}.tuile .val.err{color:var(--tx-err)}
.tuile .sub{font-size:.72rem;color:var(--tx3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.carte + .carte,.duo + .carte{margin-top:.8rem}
.duo{display:grid;grid-template-columns:1.5fr minmax(0,1fr);gap:.8rem;align-items:stretch}
.trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.8rem;align-items:stretch}
.trio > .carte{margin:0}
@media (max-width:1100px){.trio{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}
/* Tuiles COMPACTES : le bandeau est repete sur chaque onglet, il ne doit pas
   manger la hauteur des reglages (sa demande : pas de barre de defilement). */
.tuiles .tuile{padding:.45rem .75rem}
.tuiles .tuile .val{font-size:1.2rem;margin:.05rem 0 0}
.tuiles .tuile .sub{margin-top:0}
.duo > .carte{margin:0}
@media (max-width:900px){.duo{grid-template-columns:minmax(0,1fr)}}
.carte > h2{margin:0 0 .2rem}
.carte > h2 + .aide{margin:0 0 .8rem}
.ch .etat{display:flex;align-items:center;gap:.45rem;flex-wrap:wrap;margin-top:.35rem}
.info{background:rgba(80,120,190,.1);border:1px solid rgba(120,160,220,.28);color:#bcd2f0;
  border-radius:8px;padding:.55rem .7rem;font-size:.75rem;line-height:1.5;margin:0 0 .8rem}
.info code{background:var(--f-champ);border:1px solid var(--v12);border-radius:5px;padding:1px 6px;font-size:.72rem}
.note{background:var(--v03);border:1px solid var(--v07);color:var(--tx2);
  border-radius:8px;padding:.45rem .7rem;font-size:.73rem;line-height:1.5;margin:0 0 .7rem}
.gr2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.6rem}
@media (max-width:640px){.gr2{grid-template-columns:minmax(0,1fr)}}
.ch{margin:0 0 .6rem}
.ch:last-child{margin-bottom:0}
.ch label{display:block;margin-bottom:.22rem;font-size:.75rem;color:var(--tx2)}
.ch input,.ch select,.ch textarea{width:100%;font:inherit;font-size:.83rem;color:var(--tx);background:var(--f-champ);
  border:1px solid var(--v12);border-radius:8px;padding:.4rem .5rem}
.ch textarea{resize:vertical;min-height:2.4rem}
.ch input.mono{font-family:ui-monospace,Consolas,monospace}
.ch input:focus,.ch select:focus,.ch textarea:focus{outline:none;border-color:var(--or)}
.ch input:disabled,.ch select:disabled,.ch textarea:disabled{opacity:.55}
.ch .etat{font-size:.72rem;color:var(--tx2);margin-top:.2rem}
.ch .etat b{color:var(--tx-ok)}
.ch .etat.non b{color:var(--tx-jaune)}
.ch .aide{font-size:.7rem;color:var(--tx3);margin-top:.18rem}
.bascule{display:inline-flex;align-items:center;gap:.5rem;cursor:pointer;font-size:.82rem;
  -webkit-user-select:none;user-select:none;margin:0 0 .6rem}
.bascule input{accent-color:var(--or);cursor:pointer}
.mrow{background:var(--f-champ);border:1px solid var(--v12);border-radius:9px;padding:.6rem .7rem;margin:0 0 .55rem}
.mrow .l1{display:flex;gap:.5rem;flex-wrap:wrap;align-items:flex-end}
.mrow .l2{display:flex;gap:.5rem;flex-wrap:wrap;margin-top:.45rem}
.mrow .l2 .ch{flex:1;min-width:12rem;margin:0}
.smsbox{display:flex;gap:.4rem;flex-wrap:wrap;margin:0 0 .6rem}
.smsbox input.to{width:11rem}.smsbox input.body{flex:1;min-width:14rem}
.liste{margin-top:.3rem}
/* Refonte (2026-09-26) : la carte des listes de l Inventaire — pastille ronde,
   nom, sous-ligne, etat en pastille. Le liseré doré des non-lus est parti :
   le « Non lu » se DIT, dans une pastille bleue. */
.item{display:flex;align-items:flex-start;gap:.75rem;background:var(--f-carte);border:1px solid var(--v07);
  border-radius:12px;padding:.6rem .75rem;margin:0 0 .45rem}
.item .gauche{flex:1 1 auto;min-width:0}
.item .rf-av .ic{font-size:1rem}
.item .haut{display:flex;justify-content:space-between;align-items:center;gap:.6rem;flex-wrap:wrap}
.item .haut .qui{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;min-width:0}
.item .qui{font-size:.83rem}
.item .meta{font-size:.72rem;color:var(--tx2)}
.item .corpsmsg{font-size:.82rem;margin-top:.2rem}
.item .actes{display:flex;gap:.3rem;flex-wrap:wrap}
.sep{border:0;border-top:1px solid var(--v08);margin:.8rem 0 .6rem}
/* Adresse de rappel Twilio : selectionnable a la souris, copiable en un clic. */
.crochet{display:flex;align-items:center;gap:.45rem}
.crochet code{flex:1 1 auto;min-width:0;overflow-x:auto;white-space:nowrap;
  font-family:Consolas,"Courier New",monospace;font-size:.78rem;color:#dcc39b;
  background:var(--v05);border:1px solid var(--v14);
  border-radius:7px;padding:.28rem .5rem;user-select:text}
.crochet button{flex:0 0 auto}
.tbl{width:100%;border-collapse:collapse;font-size:.78rem}
.tbl th{text-align:left;color:var(--tx2);font-weight:600;padding:.35rem .5rem;border-bottom:1px solid var(--v08)}
.tbl td{padding:.35rem .5rem;border-bottom:1px solid var(--v05)}
.vide{padding:.8rem;text-align:center;color:var(--tx2);font-size:.82rem}
/* La transcription d un appel de la réceptionniste IA (2026-11-22) : un voile, comme les autres fenêtres. */
.voile{position:fixed;inset:0;background:rgba(8,12,20,.82);display:flex;align-items:center;justify-content:center;padding:1.5rem;z-index:50}
.voile .boite{background:var(--f-carte);border:1px solid var(--v12);border-radius:16px;padding:1.1rem 1.3rem;max-width:40rem;width:100%;max-height:calc(100vh - 3rem);display:flex;flex-direction:column}
.voile .tt{display:flex;align-items:center;gap:.6rem;margin-bottom:.4rem}
.voile .tt h3{margin:0;font-size:1.05rem;font-weight:700}
.voile .ia-trans{flex:1 1 auto;min-height:0;overflow:hidden}
.ia-trans{margin-top:.6rem}
.ia-tour{margin:.35rem 0;font-size:.86rem;line-height:1.45}
.ia-tour b{color:var(--tx2);font-weight:700;margin-right:.35rem}
.ia-tour.systeme{color:var(--tx2);font-style:italic}
.pied{flex:0 0 auto;display:flex;align-items:center;gap:.6rem;
  padding:.55rem 1.05rem;border-top:1px solid var(--v08);background:transparent}
.msg{font-size:.79rem;color:var(--tx2);flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msg.err{color:var(--tx-err)}.msg.bon{color:var(--tx-ok)}.msg.att{color:var(--tx-jaune)}
button.b{font:inherit;color:var(--tx);background:var(--v05);
  border:1px solid var(--v16);border-radius:8px;padding:.32rem .7rem;cursor:pointer;font-size:.78rem}
button.b:hover:not(:disabled){background:var(--v10)}
button.b:disabled{opacity:.5;cursor:default}
button.b.dgr{color:var(--tx-err2);border-color:rgba(248,113,113,.4)}
button.prim{font:inherit;background:var(--or);border:1px solid var(--or);color:#1a1208;font-weight:700;
  border-radius:8px;padding:.42rem .9rem;cursor:pointer}
button.prim:hover:not(:disabled){background:var(--or-clair)}
button.prim:disabled{opacity:.5;cursor:default}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
`;

function pageTelephonie() {
  return `${TETE()}
<title>${T("Téléphonie — Administration Sandriza")}</title>
<style>${CSS}${CSS_JOUR}</style></head><body>
<div class="tete"><span class="ico">${ICO.telephone}</span><h1>${T("Téléphonie")}</h1>
  <span class="solde">${T("Solde&nbsp;:")} <b id="t-solde">…</b></span>
  <span id="t-qlive"></span>
  <a class="credit" href="https://console.twilio.com/us1/billing/manage-billing/billing-overview" target="_blank" rel="noopener">${T("Crédits")}</a>
  <button class="mini" id="t-refresh" title="${T("Actualiser le solde, la file et les messages")}">↻</button>
  <label class="actif"><input type="checkbox" id="t-enabled"> ${T("Active")}</label>
</div>
<div class="ro" id="ro" hidden>${T("Lecture seule : vous pouvez consulter, pas modifier.")}</div>
<div class="onglets" id="onglets"></div>
<div class="corps"><div id="t-tuiles"></div><div class="panneau" id="corps"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div></div>
<div class="pied"><span class="msg" id="msg"></span>
  <button class="prim" id="b-save" disabled>${T("Enregistrer")}</button></div>
<script>
(function(){
  'use strict';
  var P = window.szPont;

  /* ── MODE ANCRE ── meme bouton d'ancrage/detachement que les autres ecrans. */
  window.szModeAncre = function(actif){
    var t = document.querySelector('.tete');
    if (!t) return;
    var b = document.getElementById('sz-detacher');
    if (!b) {
      b = document.createElement('button');
      b.id = 'sz-detacher'; b.type = 'button'; b.className = 'mini';
      b.style.marginLeft = '.2rem';
      t.appendChild(b);
    }
    if (actif) { b.textContent = '${T("⧉ Détacher")}'; b.title = '${T("Ouvrir cet écran dans sa propre fenêtre")}';
      b.onclick = function(){ if (P && P.detacher) P.detacher(); }; }
    else { b.textContent = '${T("⚓ Ancrer")}'; b.title = '${T("Ramener cet écran dans la fenêtre principale")}';
      b.onclick = function(){ if (P && P.ancrer) P.ancrer(); }; }
  };
${JS_ACTIVITE()}${JS_DIRE()}${JS_TUILES('telephonie')}
  var corps = document.getElementById('corps');
  var ongletsEl = document.getElementById('onglets');
  var bsave = document.getElementById('b-save');
  var soldeEl = document.getElementById('t-solde');
  var qliveEl = document.getElementById('t-qlive');
  var enabledEl = document.getElementById('t-enabled');
  var D = null, C = null, RO = false, OCCUPE = false;
  var ONGLET = 'general';
  var MENU = [];   // options du menu IVR, tenues en memoire entre les redessins
  var RESUME = null; // dernier retour de tel:resume (solde, appels, vm, sms)
  /* (2026-10-19, lot VOLUME 2) LE JOURNAL DES SMS SE PAGINE AU SERVEUR : tel:sms:page { page, parPage }
     → sms, total (COUNT), pages, nonLus. La page 1 vient de tel:resume (ses 30) ; le total se demande
     une fois quand elle est pleine. Un ancien site refuse l op : on garde les 30, comme avant. */
  var SMS_PAGE = 0, SMS_PG = null, SMS_PAR_PAGE = 30, SMS_OCC = false;
  function chargerSmsPage(pg){
    if (SMS_OCC) return; SMS_OCC = true;
    appeler('tel:sms:page', [{ page: pg, parPage: SMS_PAR_PAGE }]).then(function(r){
      SMS_OCC = false;
      if (!r || !r.ok || !r.pagine) { if (!SMS_PG) SMS_PG = { refuse: true }; return; }
      SMS_PG = r; SMS_PAGE = r.page || 0;
      if (ONGLET === 'sms') rendreSms();
    });
  }
  window.szPagesCoeur = window.szPagesCoeur || {};
  window.szPagesCoeur['tel-sms'] = function(pg){ chargerSmsPage(Math.max(0, pg | 0)); };

  var ONGLETS = [
    ['general', '${T("Général")}'], ['accueil', '${T("Accueil & routage")}'], ['menu', '${T("Menu IVR")}'],
    ['redirection', '${T("Redirection")}'], ['messagerie', '${T("Messagerie")}'], ['sms', 'SMS'], ['file', '${T("File d’attente")}'],
    ['bloques', '${T("Numéros bloqués")}'], ['ia', '${T("Réceptionniste IA")}'],
  ];
  var VOIX_FR = [
    ['Polly.Gabrielle-Neural', '${T("Gabrielle — femme, naturelle (neuronale)")}'],
    ['Polly.Liam-Neural', '${T("Liam — homme, naturel (neuronale)")}'],
    ['Polly.Chantal', '${T("Chantal — femme (standard)")}'],
    ['default', '${T("Voix de base Twilio (robotique)")}'],
  ];
  var VOIX_EN = [
    ['Polly.Joanna-Neural', '${T("Joanna — female, natural (neural)")}'],
    ['Polly.Matthew-Neural', '${T("Matthew — male, natural (neural)")}'],
    ['Polly.Joanna', '${T("Joanna — female (standard)")}'],
    ['default', '${T("Basic Twilio voice")}'],
  ];
  var MUSIQUES = [
    ['', '${T("Guitare douce élégante (~1½ min) — défaut")}'],
    ['http://com.twilio.music.electronica.s3.amazonaws.com/teru_-_110_Downtempo_Electronic_4.mp3', '${T("Électro downtempo (~1½ min)")}'],
    ['http://com.twilio.music.electronica.s3.amazonaws.com/Kaer_Trouz_-_Seawall_Stepper.mp3', '${T("Lounge électro (~1½ min)")}'],
    ['http://com.twilio.music.guitars.s3.amazonaws.com/Pitx_-_Long_Winter.mp3', '${T("Guitare feutrée (~2½ min)")}'],
    ['http://com.twilio.music.classical.s3.amazonaws.com/ith_chopin-15-2.mp3', '${T("Chopin — élégance (~6 min · sonneries espacées)")}'],
    ['http://com.twilio.music.ambient.s3.amazonaws.com/aerosolspray_-_Living_Taciturn.mp3', '${T("Ambiance zen / spa (~6 min · espacées)")}'],
  ];

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
    return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]; }); }
  function dire(t, cl, ci){ szDire(t, cl, ci); }
  function val(id){ var e = document.getElementById(id); return e ? String(e.value).trim() : ''; }
  function chk(id){ var e = document.getElementById(id); return !!(e && e.checked); }

  // Taux de change indicatif USD -> CAD pour l'affichage du solde et des couts
  // Twilio (facturés en USD). Approximatif (marqué « ≈ ») ; à ajuster au besoin.
  var USD_CAD = 1.37;
  function soldeCadUsd(usdStr){
    var usd = Number(usdStr);
    if (!isFinite(usd)) return String(usdStr || '');
    /* ⚠ DEUX FAUTES CORRIGEES LE 2026-09-14 (#102) : le montant etait recompose
       a la main, donc SANS groupement des milliers ; et le « $ » etait colle
       APRES meme en anglais, ou il se pose DEVANT. Les deux pieces communes
       repondent chacune a une question — le nombre, puis le cote du symbole. */
    var cad = szArgentSymbole(szArgentNombre(usd * USD_CAD, 2));
    return '≈ ' + cad + ' CA (' + String(usdStr) + ' USD)';
  }

  // Masque de numéro NANP : chiffres seulement, affiché (418) 858-0455 ; stocké en
  // E.164 (+1XXXXXXXXXX) pour que Twilio compose correctement.
  function fmtTel(v){
    var d = String(v == null ? '' : v).replace(/[^0-9]/g, '');
    if (d.length === 11 && d.charAt(0) === '1') d = d.slice(1);
    d = d.slice(0, 10);
    if (!d) return '';
    if (d.length <= 3) return '(' + d;
    if (d.length <= 6) return '(' + d.slice(0, 3) + ') ' + d.slice(3);
    return '(' + d.slice(0, 3) + ') ' + d.slice(3, 6) + '-' + d.slice(6);
  }
  function telE164(v){
    var d = String(v == null ? '' : v).replace(/[^0-9]/g, '');
    if (!d) return '';
    if (d.length === 11 && d.charAt(0) === '1') return '+' + d;
    if (d.length === 10) return '+1' + d;
    return '+' + d;
  }
  function brancherTels(){
    var sels = corps.querySelectorAll('[data-mf="number"], #t-number, #t-sms-to, #t-bl-num');
    for (var i = 0; i < sels.length; i++) {
      (function(el){
        el.value = fmtTel(el.value);
        el.setAttribute('inputmode', 'tel');
        el.addEventListener('input', function(){ el.value = fmtTel(el.value); });
      })(sels[i]);
    }
  }

  var MOTIFS = {
  maj_en_cours: '${T("Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.")}',
    session:            '${T("Aucune session ouverte. Connectez-vous dans la fenêtre principale.")}',
    droit:              '${T("Votre rôle ne donne pas accès à la configuration.")}',
    lecture_seule:      '${T("Votre rôle est en lecture seule.")}',
    perime:             '${T("Ces réglages ont été modifiés depuis un autre poste. La version actuelle est rechargée : refaites vos changements.")}',
    indisponible:       '${T("L’administration n’est pas encore chargée dans la fenêtre principale.")}',
    pont_indisponible:  '${T("La fenêtre principale ne répond pas.")}',
    delai:              '${T("La fenêtre principale n’a pas répondu à temps.")}',
    operation_inconnue: '${T("Cette version de l’application ne connaît pas cette opération.")}',
    nuage:              '${T("L’enregistrement dans le nuage a échoué. Réessayez.")}',
    tel_desactive:      '${T("La téléphonie est désactivée.")}',
    numero_invalide:    '${T("Numéro invalide.")}',
    tel_sans_compte:    '${T("Aucun identifiant Twilio enregistré (onglet Général).")}',
    refus:              '${T("Twilio a refusé la requête. Vérifiez les identifiants.")}',
    reseau:             '${T("Erreur réseau en joignant Twilio.")}',
    echec:              '${T("L’opération a échoué.")}',
  };
  /* (2026-10-25, audit) SANS esc : ce texte part vers dire() (textContent) ; ce qui le pose en HTML l echappe. */
  function expliquer(r){
    var m = r && r.motif;
    return (MOTIFS[m] || ('${T("Erreur inattendue (")}' + (m || '?') + ').'))
      + (r && r.detail ? ' (' + r.detail + ')' : '');
  }
  function appeler(op, args){
    var p;
    try { p = P.appeler.apply(P, [op].concat(args || [])); }
    catch (e) { return Promise.resolve({ ok: false, motif: 'pont_indisponible' }); }
    if (!p || typeof p.then !== 'function') return Promise.resolve({ ok: false, motif: 'pont_indisponible' });
    return p.then(function(r){ return r || { ok: false, motif: 'echec' }; })
            .catch(function(e){ return { ok: false, motif: 'echec', detail: (e && e.message) || e }; });
  }

  // ── FABRIQUES DE CHAMPS ────────────────────────────────────────────────────
  /* ⚠ LE for= EST CALCULE, ET C EST SAIN : l identifiant et le libelle arrivent
     dans LA MEME fabrique, donc les deux cotes portent la MEME expression et ne
     peuvent pas diverger. Quatre fabriques, un for= chacune, et ce sont des
     dizaines de champs de cette fenetre qui prennent leur nom d un coup. */
  function texteHtml(id, label, v, place, mono, aide, type){
    return '<div class="ch"><label for="' + id + '">' + esc(label) + '</label>'
      + '<input' + (mono ? ' class="mono"' : '') + ' id="' + id + '"' + (type ? ' type="' + type + '"' : '')
      + ' value="' + esc(v == null ? '' : v) + '" placeholder="' + esc(place || '') + '"'
      + (RO ? ' disabled' : '') + '>'
      + (aide ? '<div class="aide">' + esc(aide) + '</div>' : '') + '</div>';
  }
  function secretHtml(id, label, defini, place){
    return '<div class="ch"><label for="' + id + '">' + esc(label) + '</label>'
      + '<input class="mono" id="' + id + '" type="password" value="" placeholder="'
      + (defini ? '${T("inchangé (laisser vide pour conserver)")}' : esc(place || '')) + '" autocomplete="off"'
      + (RO ? ' disabled' : '') + '>'
      + '<div class="etat">'
      + (defini ? '<span class="rf-pill vert">${T("Enregistré")}</span>'
                : '<span class="rf-pill ambre">${T("Aucun secret enregistré")}</span>') + '</div></div>';
  }
  function selectHtml(id, label, cur, opts, aide){
    var h = '<div class="ch"><label for="' + id + '">' + esc(label) + '</label><select id="' + id + '"' + (RO ? ' disabled' : '') + '>';
    for (var i = 0; i < opts.length; i++) {
      h += '<option value="' + esc(opts[i][0]) + '"' + (String(cur) === String(opts[i][0]) ? ' selected' : '') + '>'
        + esc(opts[i][1]) + '</option>';
    }
    return h + '</select>' + (aide ? '<div class="aide">' + esc(aide) + '</div>' : '') + '</div>';
  }
  function taHtml(id, label, v, place){
    return '<div class="ch"><label for="' + id + '">' + esc(label) + '</label>'
      + '<textarea id="' + id + '" rows="2" placeholder="' + esc(place || '') + '"' + (RO ? ' disabled' : '') + '>'
      + esc(v == null ? '' : v) + '</textarea></div>';
  }
  function checkHtml(id, texte, actif){
    return '<label class="bascule"><input type="checkbox" id="' + id + '"' + (actif ? ' checked' : '')
      + (RO ? ' disabled' : '') + '> ' + esc(texte) + '</label>';
  }

  // ── PANNEAUX ────────────────────────────────────────────────────────────────
  function panGeneral(){
    /* ⚠ SANS BARRE DE DEFILEMENT (sa demande du 2026-09-26, capture a l appui).
       Empilees, les trois cartes depassaient de 148 px a 1400 x 833 : les deux
       premieres se posent COTE A COTE, les adresses de rappel dessous, en pleine
       largeur. Mesure par la sonde des debordements, pas a l oeil. */
    var h = '<div class="duo"><div class="carte"><h2>${T("Numéro et voix")}</h2>'
      + '<div class="aide">${T("Le numéro que vos clients composent, et les voix qui leur répondent.")}</div>';
    h += '<div class="gr2">'
      + texteHtml('t-number', '${T("Numéro Twilio")}', C.twilioNumber, '+1 514 555 0123', true)
      + selectHtml('t-langmode', '${T("Mode de langue")}', C.langMode || 'fr', [
          // ⚠ LA CLE RESTE 'fr'/'en' — elle part chez Twilio. Seul le LIBELLE
          // suit la langue du poste : ici on ne choisit pas la langue de
          // l application, on decrit celle que le TELEPHONE parlera, et cette
          // description se lit dans la langue de celui qui la regle.
          ['fr', '${T("Français")}'], ['en', '${T("Anglais")}'],
          ['bilingual', '${T("Bilingue (FR + EN)")}'], ['select', '${T("Français d’abord, anglais sur le #")}']]) + '</div>';
    h += '<div class="gr2">'
      + selectHtml('t-voice-fr', '${T("Voix française (fr-CA)")}', C.voiceFr || 'Polly.Gabrielle-Neural', VOIX_FR)
      + selectHtml('t-voice-en', '${T("Voix anglaise (en-US)")}', C.voiceEn || 'Polly.Joanna-Neural', VOIX_EN) + '</div>';
    h += '</div><div class="carte"><h2>${T("Identifiants Twilio")}</h2>'
      + '<div class="aide">${T("Dans la console Twilio, rubrique Account Info.")}</div>'
      + secretHtml('t-sid', '${T("Account SID")}', !!C.hasAccountSid, 'ACxxxxxxxx')
      + secretHtml('t-token', '${T("Auth Token")}', !!C.hasAuthToken, '${T("votre Auth Token")}') + '</div></div>';

    /* ⚠ LES DEUX URL DE RAPPEL — SANS ELLES, RIEN NE FONCTIONNE, ET LA
       CONFIGURATION ETAIT IMPOSSIBLE DEPUIS L APPLICATION. Twilio ne devine
       pas ou joindre le site : ces adresses se collent dans la fiche du
       NUMERO, chez Twilio. Le coeur du site les fournissait deja (webhookVoice
       / webhookSms) — cette fenetre ne les affichait simplement pas.
       ⚠ Elles se collent sur le NUMERO, pas dans Monitor > Errors : c est
       l erreur qui a fait perdre du temps la premiere fois. */
    h += '<div class="carte"><h2>${T("Adresses de rappel (webhooks)")}</h2>'
      + '<div class="aide">${T("À coller dans la fiche de votre numéro, chez Twilio — sans elles, aucun appel ni message n’arrive ici.")}</div>';
    h += crochetHtml('${T("A CALL COMES IN (Voice)")}', D.webhookVoice || '', 't-wh-voice');
    h += crochetHtml('${T("A MESSAGE COMES IN (Messaging)")}', D.webhookSms || '', 't-wh-sms');
    return h + '</div>';
  }

  // Une adresse de rappel : lisible, selectionnable, et copiable en un clic.
  function crochetHtml(titre, url, id){
    if (!url) {
      return '<div class="ch"><label>' + esc(titre) + '</label>'
        + '<div class="aide">${T("Adresse indisponible — la fenêtre principale ne l’a pas fournie.")}</div></div>';
    }
    return '<div class="ch"><label>' + esc(titre) + '</label>'
      + '<div class="crochet"><code id="' + id + '">' + esc(url) + '</code>'
      + '<button type="button" class="mini" data-copier="' + id + '">${T("Copier")}</button></div></div>';
  }

  function panAccueil(){
    var hr = C.hoursRouting || {};
    var cm = hr.closedMessage || {};
    var g = C.greeting || {};
    var ni = C.noInputMessage || {};
    /* ⚠ TROIS COLONNES, PAS TROIS ETAGES (sa demande : aucune barre de defilement).
       Empilees, les trois cartes depassaient de 232 px a 1400 x 833 ; cote a cote,
       chacune garde ses deux langues l une sous l autre. */
    var h = '<div class="trio"><div class="carte"><div class="stitre">${T("Message d’accueil")}</div>';
    h += ''
      + taHtml('t-greet-fr', '${T("Accueil (FR)")}', g.fr, '${T("Bonjour et merci d’avoir appelé…")}')
      + taHtml('t-greet-en', '${T("Accueil (EN)")}', g.en, '${T("Hello and thank you for calling…")}');
    h += ''
      + texteHtml('t-greet-pause', '${T("Délai après l’accueil (secondes)")}', (C.greetingPause != null ? C.greetingPause : 5), '5', false, '', 'number')
      + texteHtml('t-menu-timeout', '${T("Attente au menu avant de raccrocher (secondes)")}', (C.menuTimeout != null ? C.menuTimeout : 10), '10', false, '', 'number');
    h += '</div><div class="carte"><div class="stitre">${T("Aucun choix au menu")}</div>'
      + '<div class="aide" style="margin:0 0 .6rem">${T("Si l’appelant ne fait aucun choix après le délai, on joue ce message (FR + EN) puis on raccroche.")}</div>';
    h += ''
      + taHtml('t-noinput-fr', '${T("Message « aucun choix » (FR)")}', ni.fr, '${T("Merci d’avoir contacté SANDRIZA. Au revoir !")}')
      + taHtml('t-noinput-en', '${T("Message « aucun choix » (EN)")}', ni.en, '${T("Thank you for contacting SANDRIZA. Goodbye!")}');
    h += selectHtml('t-default', '${T("Action par défaut (à l’ouverture)")}', C.defaultAction || 'menu', [
        ['menu', '${T("Robot / menu (IVR)")}'], ['forward', '${T("Rediriger directement")}'], ['voicemail', '${T("Messagerie vocale")}'],
        ['assistant', '${T("Réceptionniste IA")}']]);
    h += '</div><div class="carte"><div class="stitre">${T("Heures d’ouverture")}</div>';
    h += checkHtml('t-usehours', '${T("Utiliser les heures d’ouverture — hors heures, message + messagerie")}', !!hr.useHours);
    h += ''
      + taHtml('t-closed-fr', '${T("Message « fermé » (FR)")}', cm.fr, '${T("Nos bureaux sont fermés…")}')
      + taHtml('t-closed-en', '${T("Message « fermé » (EN)")}', cm.en, '${T("Our offices are closed…")}');
    return h + '</div></div>';
  }

  function menuRowHtml(o, i){
    o = o || {};
    var m = o.message || {};
    var h = '<div class="mrow" data-mrow="' + i + '"><div class="l1">'
      + '<div class="ch" style="margin:0"><label>${T("Touche")}</label><input aria-label="${T("Touche")}" data-mf="digit" style="width:4rem" value="' + esc(o.digit || '') + '"' + (RO ? ' disabled' : '') + '></div>'
      + '<div class="ch" style="margin:0"><label>${T("Libellé FR")}</label><input aria-label="${T("Libellé FR")}" data-mf="label" style="width:9rem" value="' + esc(o.label || '') + '"' + (RO ? ' disabled' : '') + '></div>'
      + '<div class="ch" style="margin:0"><label>${T("Libellé EN")}</label><input aria-label="${T("Libellé EN")}" data-mf="labelEN" style="width:9rem" value="' + esc(o.labelEN || '') + '"' + (RO ? ' disabled' : '') + '></div>'
      + '<div class="ch" style="margin:0"><label>Action</label><select aria-label="Action" data-mf="action"' + (RO ? ' disabled' : '') + '>'
        + '<option value="forward"' + (o.action === 'forward' ? ' selected' : '') + '>${T("Rediriger")}</option>'
        + '<option value="queue"' + (o.action === 'queue' ? ' selected' : '') + '>${T("File d’attente")}</option>'
        + '<option value="voicemail"' + (o.action === 'voicemail' ? ' selected' : '') + '>${T("Messagerie")}</option>'
        + '<option value="message"' + (o.action === 'message' ? ' selected' : '') + '>${T("Message vocal")}</option>'
        + '<option value="repeat"' + (o.action === 'repeat' ? ' selected' : '') + '>${T("Répéter l’accueil")}</option>'
        + '<option value="assistant"' + (o.action === 'assistant' ? ' selected' : '') + '>${T("Réceptionniste IA")}</option></select></div>'
      + '<div class="ch" style="margin:0"><label>${T("Numéro (Rediriger / File)")}</label><input aria-label="${T("Numéro (Rediriger / File)")}" data-mf="number" style="width:10rem" value="' + esc(o.number || '') + '" placeholder="+1…"' + (RO ? ' disabled' : '') + '></div>'
      + (RO ? '' : '<button class="b dgr" type="button" data-mdel="' + i + '" title="${T("Retirer")}"><span class="ic">🗑</span></button>')
      + '</div><div class="l2">'
      + '<div class="ch"><textarea aria-label="${T("Message vocal FR (si action = Message)")}" data-mf="messageFr" rows="1" placeholder="${T("Message vocal FR (si action = Message)")}"' + (RO ? ' disabled' : '') + '>' + esc(m.fr || '') + '</textarea></div>'
      + '<div class="ch"><textarea aria-label="${T("Message vocal")} EN" data-mf="messageEn" rows="1" placeholder="${T("Message vocal")} EN"' + (RO ? ' disabled' : '') + '>' + esc(m.en || '') + '</textarea></div>'
      + '</div></div>';
    return h;
  }
  function panMenu(){
    var h = '<div class="carte"><div class="stitre"><span class="ic">🤖</span> ${T("Robot de réception (menu IVR)")}</div>';
    if (!MENU.length) h += '<div class="note">${T("Aucune option — ajoutez-en pour activer le robot de réception.")}</div>';
    else { for (var i = 0; i < MENU.length; i++) h += menuRowHtml(MENU[i], i); }
    if (!RO) h += '<button class="b" type="button" id="t-menu-add">${T("+ Ajouter une option de menu")}</button>';
    return h + '</div>';
  }

  function panRedirection(){
    var f = C.forward || {};
    var h = '<div class="carte"><div class="stitre">${T("Redirection (transfert d’appel direct)")}</div>';
    h += '<div class="gr2">'
      + texteHtml('t-forward', '${T("Numéros (séparés par des virgules)")}', (f.numbers || []).join(', '), '+1 514 555 0100, +1 514 555 0101', true)
      + texteHtml('t-timeout', '${T("Délai de sonnerie (secondes)")}', (f.timeout != null ? f.timeout : 20), '20', false, '', 'number') + '</div>';
    h += selectHtml('t-strategy', '${T("Stratégie (si plusieurs numéros)")}', f.strategy || 'simul', [
        ['simul', '${T("Simultané — tous sonnent en même temps")}'], ['cascade', '${T("Cascade — l’un après l’autre")}']]);
    h += selectHtml('t-callerid', '${T("Afficheur lors des transferts")}', f.callerIdMode || 'business', [
        ['business', '${T("Numéro SANDRIZA (recommandé)")}'], ['caller', '${T("Numéro réel de l’appelant")}']],
        '${T("Numéro SANDRIZA : enregistrez votre numéro Twilio comme contact « SANDRIZA » pour voir le nom.")}');
    h += checkHtml('t-no-forward', '${T("Pas de numéro de renvoi pour l’instant — messagerie directe (ne plus avertir)")}', !!f.noForwardAck);
    return h + '</div>';
  }

  function panMessagerie(){
    var vp = C.voicemailPrompt || {};
    var vpc = C.voicemailPromptClosed || {};
    /* Reglages a gauche, boite de reception a droite : empilees, elles
       depassaient la fenetre (sonde des debordements, 2026-09-26). */
    var h = '<div class="duo"><div class="carte"><div class="stitre">${T("Messagerie vocale")}</div>'
      + '<div class="note"><span class="ic">🎧</span> ${T("Chaque message vocal est joint en MP3 au courriel ci-dessous, puis supprimé de Twilio. Un courriel valide est requis.")}</div>';
    h += texteHtml('t-vm-email', '${T("Courriel de notification (reçoit le MP3)")}', C.voicemailEmail, '${T("vous@exemple.com")}');
    h += '<div class="gr2">'
      + taHtml('t-vm-fr', '${T("Invite — heures ouverture (FR)")}', vp.fr, '${T("Laissez votre message après le bip…")}')
      + taHtml('t-vm-en', '${T("Invite — heures ouverture (EN)")}', vp.en, '${T("Leave your message after the tone…")}') + '</div>';
    h += '<div class="note"><span class="ic">🌙</span> ${T("Invite hors heures (laisser vide pour reprendre celle du dessus).")}</div>';
    h += '<div class="gr2">'
      + taHtml('t-vm-closed-fr', '${T("Invite — hors heures (FR)")}', vpc.fr, '${T("Nos bureaux sont fermés. Laissez un message…")}')
      + taHtml('t-vm-closed-en', '${T("Invite — hors heures (EN)")}', vpc.en, "${T("Our offices are closed. Leave a message…")}") + '</div>';
    h += '</div><div class="carte"><div class="stitre"><span class="ic">🎙️</span> ${T("Boîte de réception vocale")} <span id="t-vm-badge"></span></div>'
      + '<div class="liste" id="t-vm-inbox"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div></div></div>';
    return h;
  }

  function panSms(){
    var sms = C.sms || {};
    var ar = sms.autoReply || {};
    var h = '<div class="carte"><div class="stitre">${T("Réglages SMS")}</div>';
    h += checkHtml('t-sms-enabled', '${T("Activer les SMS (réponse automatique aux entrants)")}', !!sms.enabled);
    h += '<div class="gr2">'
      + taHtml('t-sms-fr', '${T("Réponse automatique (FR)")}', ar.fr, '${T("Merci pour votre message, nous vous répondrons bientôt.")}')
      + taHtml('t-sms-en', '${T("Réponse automatique (EN)")}', ar.en, '${T("Thanks for your message, we’ll reply soon.")}') + '</div>';
    h += texteHtml('t-sms-email', '${T("Courriel de notification des SMS reçus")}', sms.notifyEmail, '${T("vous@exemple.com")}');
    h += '</div><div class="carte"><div class="stitre"><span class="ic">💬</span> ${T("Messages SMS")} <span id="t-sms-badge"></span> <button class="b" type="button" id="t-sms-journaux" title="${T("Voir les SMS dans le module Journaux")}" style="float:right;font-size:.76rem"><span class="ic">🔎</span> ${T("Dans Journaux")}</button></div>';
    h += '<div class="smsbox">'
      + '<input aria-label="+1" class="to" id="t-sms-to" placeholder="+1…"' + (RO ? ' disabled' : '') + '>'
      + '<input aria-label="${T("Votre message")}" class="body" id="t-sms-body" placeholder="${T("Votre message…")}"' + (RO ? ' disabled' : '') + '>'
      + '<button class="b" type="button" id="t-sms-send"' + (RO ? ' disabled' : '') + '>${T("Envoyer")}</button></div>';
    h += '<div class="liste" id="t-sms-inbox"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div></div>';
    return h;
  }

  function panFile(){
    var q = C.queue || {};
    var curMus = q.holdMusicUrl || '';
    var estPreset = false; for (var i = 0; i < MUSIQUES.length; i++) if (MUSIQUES[i][0] === curMus) estPreset = true;
    var selMus = estPreset ? curMus : (curMus ? 'custom' : '');
    var h = '<div class="carte"><div class="stitre">${T("⏳ File d’attente d’appels")}</div>';
    h += checkHtml('t-q-enabled', '${T("Activer la file (faire patienter avec musique quand la ligne est occupée)")}', !!q.enabled);
    h += '';
    h += '<div class="gr2">'
      + texteHtml('t-q-maxwait', '${T("Attente max avant messagerie (minutes)")}', Math.round((q.maxWaitSec || 180) / 60), '3', false, '', 'number')
      + texteHtml('t-q-firstdelay', '${T("Délai avant la 1re sonnerie (secondes)")}', (q.firstRingDelaySec != null ? q.firstRingDelaySec : 30), '30', false, '', 'number') + '</div>';
    h += '<div class="gr2">'
      + texteHtml('t-q-dialto', '${T("Durée de sonnerie de l’agent (secondes)")}', (q.dialTimeout || 15), '15', false, '', 'number')
      + texteHtml('t-q-vmdigit', '${T("Touche pour laisser un message pendant l’attente")}', (q.vmDigit || '9'), '9') + '</div>';
    var opts = MUSIQUES.slice(); opts.push(['custom', '${T("URL personnalisée…")}']);
    h += selectHtml('t-q-music-preset', '${T("Musique d’attente")}', selMus, opts);
    h += '<div class="ch" id="t-q-music-wrap"' + (selMus === 'custom' ? '' : ' style="display:none"') + '>'
      + '<label for="t-q-music">${T("URL personnalisée (MP3)")}</label><input class="mono" id="t-q-music" value="' + esc(selMus === 'custom' ? curMus : '') + '" placeholder="https://…/musique.mp3"' + (RO ? ' disabled' : '') + '></div>';
    h += checkHtml('t-q-pos', '${T("Annoncer la position dans la file (« vous êtes en position 2… »)")}', q.announcePosition !== false);
    h += '<div class="gr2">'
      + taHtml('t-q-msg-fr', '${T("Message d’attente (FR)")}', (q.waitMessage || {}).fr, '${T("Merci de patienter, toutes nos lignes sont occupées…")}')
      + taHtml('t-q-msg-en', '${T("Message d’attente (EN)")}', (q.waitMessage || {}).en, '${T("Please hold, all our lines are busy…")}') + '</div>';
    return h + '</div>';
  }

  /* NUMÉROS BLOQUÉS (2026-10-09, sa demande) : Twilio refuse les appels de ces numéros sans sonner
     et ignore leurs textos (site : twilio-voice.php / twilio-sms.php). La liste s'écrit par
     config:telephonie:bloquer / debloquer — effet immédiat, sans le bouton Enregistrer. */
  function estBloque(num){
    var n = telE164(num); if (!n) return false;
    var l = Array.isArray(C.bloques) ? C.bloques : [];
    for (var i = 0; i < l.length; i++) if (telE164(l[i].numero) === n) return true;
    return false;
  }
  function panBloques(){
    var l = Array.isArray(C.bloques) ? C.bloques : [];
    var h = '<div class="carte"><div class="stitre">${T("Bloquer un numéro")}</div>'
      + '<div class="aide" style="margin:0 0 .7rem">${T("Twilio refuse les appels de ces numéros sans faire sonner (l’appelant entend « occupé ») et ignore leurs textos : aucune messagerie, aucune réponse automatique.")}</div>';
    if (!RO) {
      h += '<div class="gr2">'
        + texteHtml('t-bl-num', '${T("Numéro de téléphone")}', '', '(514) 555-1234', false, '', 'tel')
        + texteHtml('t-bl-note', '${T("Note (facultatif)")}', '', '${T("ex. démarcheur, harcèlement")}')
        + '</div><button class="b" type="button" id="t-bl-add">${T("Bloquer")}</button>';
    }
    h += '</div><div class="carte"><div class="stitre">${T("Numéros bloqués")} <span class="rf-pill">' + l.length + '</span></div>';
    if (!l.length) h += '<div class="vide">${T("Aucun numéro bloqué.")}</div>';
    else {
      h += '<div class="liste">';
      for (var i = 0; i < l.length; i++) {
        var b = l[i];
        h += '<div class="item"><span class="rf-av" aria-hidden="true"><span class="ic">⛔</span></span><div class="gauche"><div class="haut">'
          + '<div class="qui"><span class="rf-nom mono">' + esc(fmtTel(b.numero) || b.numero) + '</span>'
          + (b.note ? '<span class="rf-pill">' + esc(b.note) + '</span>' : '') + '</div>'
          + '<div class="actes">' + (RO ? '' : '<button class="b" type="button" data-bldel="' + esc(b.numero) + '">${T("Débloquer")}</button>') + '</div></div>'
          + (b.le ? '<div class="rf-sous"><span>${T("Bloqué le")} ' + esc(szQuand(b.le)) + '</span></div>' : '')
          + '</div></div>';
      }
      h += '</div>';
    }
    return h + '</div>';
  }
  function bloquesAppel(op, args, msgBon){
    occuper(true);
    return appeler(op, args).then(function(r){
      occuper(false);
      /* ⚠ ON NE REPREND QUE LA LISTE (2026-10-25, audit) : adopter(r) remplacait C et MENU par la
         configuration du serveur, et les reglages modifies mais pas encore enregistres (accueil, menu,
         SID…) disparaissaient sans un mot — « Enregistrer » renvoyait ensuite l ancienne. L onglet ouvert
         est relu avant le redessin, pour la meme raison. */
      if (r && r.ok) {
        fusionnerOngletActif();
        C.bloques = (r.cfg && Array.isArray(r.cfg.bloques)) ? r.cfg.bloques : [];
        dessinerOnglets(); dessinerCorps(); dire(msgBon, 'bon');
      }
      else dire(expliquer(r), 'err');
      return r;
    });
  }
  function bloquer(num, note){ return bloquesAppel('config:telephonie:bloquer', [num, note || ''], '${T("Numéro bloqué.")}'); }
  function debloquer(num){ return bloquesAppel('config:telephonie:debloquer', [num], '${T("Numéro débloqué.")}'); }
  // Un bouton « Bloquer » (textos, messages vocaux) : il demande confirmation dans une boîte à part.
  function boutonBloquer(num){
    if (RO || !num) return '';
    if (estBloque(num)) return '<span class="rf-pill rouge">${T("Bloqué")}</span>';
    return '<button class="b" type="button" data-bloquer="' + esc(num) + '" title="${T("Bloquer ce numéro")}"><span class="ic">⛔</span> ${T("Bloquer")}</button>';
  }
  function brancherBloquer(box){
    var bs = box.querySelectorAll('[data-bloquer]');
    for (var i = 0; i < bs.length; i++) bs[i].onclick = function(){
      var el = this, nB = el.getAttribute('data-bloquer');
      /* 2026-10-15 : le blocage se confirme dans une boite a part (szConfirmer). */
      szConfirmer({ titre: '${T("Bloquer le numéro")}',
        texte: '${T("Le numéro")}' + ' ' + nB + ' ' + '${T("sera bloqué : ses appels et ses textos ne seront plus acceptés. Vous pourrez le débloquer en tout temps dans l’onglet « Numéros bloqués ».")}',
        oui: '${T("Bloquer le numéro")}' }).then(function(ok){
        if (ok) bloquer(nB, '').then(function(){ rendreVm(); rendreSms(); });
      });
    };
  }

  /* ══ LA RÉCEPTIONNISTE VOCALE IA (2026-11-22) ══ Elle répond au téléphone (heures, livraison, retours, état d une
     commande) et passe la main. On l active en choisissant « Réceptionniste IA » sur une touche du menu, comme action
     par défaut, ou hors des heures (case ci-dessous). À droite : les derniers appels, avec leur transcription. */
  var IAJ = null, IAJ_OCC = false;
  function panIa(){
    var a = C.assistant || {};
    var h = '<div class="duo"><div class="carte"><div class="stitre">${T("Réceptionniste vocale IA")}</div>'
      + '<div class="aide" style="margin:0 0 .6rem">${T("Elle répond aux questions sur vos heures, la livraison et les retours, et donne l’état d’une commande. Pour une plainte, un remboursement ou une demande délicate, elle passe la main : un conseiller aux heures d’ouverture, sinon la messagerie.")}</div>'
      + '<div class="note">${T("Pour l’activer : choisissez « Réceptionniste IA » sur une touche du menu (onglet Menu IVR), ou comme action par défaut (Accueil & routage).")}</div>';
    h += checkHtml('t-ia-hh', '${T("Hors des heures d’ouverture, elle répond à la place du message « fermé »")}', !!a.horsHeures);
    h += texteHtml('t-ia-nom', '${T("Son prénom (facultatif)")}', a.nom || '', '${T("ex. : Sofia")}');
    h += taHtml('t-ia-consignes', '${T("Ce qu’elle doit savoir en plus")}', a.consignes || '', '${T("Adresse, stationnement, cabines d’essayage, rendez-vous…")}');
    h += '<div class="aide">${T("Elle connaît déjà vos heures d’ouverture et vos politiques de retour et de livraison. Elle n’invente ni prix, ni stock, ni promotion.")}</div>'
      + '<div class="note">${T("Confidentialité : les paroles de l’appelant partent au fournisseur d’IA pour être comprises, jamais son numéro. L’état d’une commande est lu par le serveur et donné seulement au numéro de téléphone inscrit sur la commande ; l’IA ne le voit pas.")}</div>'
      + '<div class="note">${T("Coût : quelques sous par appel (reconnaissance vocale chez Twilio, réponses de l’IA sous le plafond mensuel). Au plus 12 échanges par appel.")}</div>';
    h += '</div><div class="carte"><div class="stitre">${T("Derniers appels")} <span id="t-ia-mois" class="aide"></span></div>'
      + '<div class="liste" id="t-ia-journal" data-pages="tel-ia"><div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div></div></div></div>';
    return h;
  }
  var IA_ISSUES = { repondu: '${T("Répondu")}', conseiller: '${T("Passé à un conseiller")}', message: '${T("Message laissé")}',
    silence: '${T("Aucune parole")}', plafond: '${T("Plafond atteint")}' };
  function iaIssue(x){ return x ? (IA_ISSUES[x] || (x.indexOf('panne') === 0 ? '${T("IA indisponible")}' : x)) : '${T("En cours ou raccroché")}'; }
  function chargerIa(){
    if (IAJ_OCC) return; IAJ_OCC = true;
    appeler('tel:ia:journal').then(function(r){ IAJ_OCC = false; IAJ = r || { ok: false }; if (ONGLET === 'ia') rendreIa(); });
  }
  function rendreIa(){
    var box = document.getElementById('t-ia-journal'); if (!box) return;
    if (!IAJ) { chargerIa(); return; }
    if (!IAJ.ok) { box.innerHTML = '<div class="vide">${T("Le journal des appels n’a pas pu être lu.")}</div>'; return; }
    var m = document.getElementById('t-ia-mois');
    if (m && IAJ.mois) m.textContent = '· ${T("ce mois-ci : {0} appel(s), {1} $ US d’IA")}'.split('{0}').join(String(IAJ.mois.appels || 0)).split('{1}').join((+IAJ.mois.cout || 0).toFixed(2));
    var l = IAJ.appels || [];
    if (!l.length) { box.innerHTML = '<div class="vide">${T("Aucun appel pour l’instant.")}</div>'; return; }
    var h = '';
    for (var i = 0; i < l.length; i++) {
      var a = l[i], q = '';
      for (var k = 0; k < (a.tours || []).length; k++) { if (a.tours[k].qui === 'appelant') { q = a.tours[k].texte; break; } }
      h += '<div class="item"><div class="gauche"><div class="haut"><div class="qui"><span class="rf-nom">' + esc(a.appelant || '') + '</span>'
        + '<span class="rf-pill' + (a.issue === 'repondu' ? '' : ' bleu') + '">' + esc(iaIssue(a.issue)) + '</span></div>'
        + '<div class="actes"><button class="b" type="button" data-iaj="' + i + '">${T("Lire")}</button></div></div>'
        + '<div class="rf-sous"><span>' + esc(szQuand(a.debut)) + '</span><span>·</span><span>' + (a.nb || 0) + ' ${T("échange(s)")}</span><span>·</span><span>' + (+a.cout || 0).toFixed(3) + ' $</span>'
        + (q ? '<span>·</span><span>« ' + esc(q.slice(0, 80)) + ' »</span>' : '') + '</div></div></div>';
    }
    box.innerHTML = h;
    var bs = box.querySelectorAll('[data-iaj]');
    // (2026-11-28) la transcription dans une vraie fenetre de l application (szBoite) ; sans pont, ici comme avant
    for (var j = 0; j < bs.length; j++) bs[j].onclick = function(){ var x = l[parseInt(this.getAttribute('data-iaj'), 10)]; if (x) szBoite('iaAppel', JSON.parse(JSON.stringify(x)), function(){ lireAppelIa(x); }); };
  }
  function lireAppelIa(a){
    if (!a) return;
    var QUI = { appelant: '${T("Appelant")}', assistante: '${T("Réceptionniste")}', systeme: '${T("Note")}' };
    var t = '';
    for (var i = 0; i < (a.tours || []).length; i++) {
      var x = a.tours[i];
      t += '<div class="ia-tour ' + esc(x.qui) + '"><b>' + esc(QUI[x.qui] || x.qui) + '</b> ' + esc(x.texte) + '</div>';
    }
    var v = document.createElement('div');
    v.className = 'voile';
    v.innerHTML = '<div class="boite" role="dialog" aria-label="${T("Transcription de l’appel")}"><div class="tt"><h3>${T("Transcription de l’appel")}</h3>'
      + '<button type="button" class="b" id="ia-fermer">${T("Fermer")}</button></div>'
      + '<div class="aide">' + esc(a.appelant || '') + ' · ' + esc(szQuand(a.debut)) + ' · ' + esc(iaIssue(a.issue)) + '</div>'
      + '<div class="ia-trans" data-pages="tel-ia-trans">' + (t || '<div class="vide">${T("Aucune parole enregistrée.")}</div>') + '</div></div>';
    document.body.appendChild(v);
    document.getElementById('ia-fermer').onclick = function(){ v.remove(); };
    v.addEventListener('keydown', function(e){ if (e.key === 'Escape') v.remove(); });
  }
  window.szPagesCoeur = window.szPagesCoeur || {};

  var PANNEAUX = { general: panGeneral, accueil: panAccueil, menu: panMenu,
    redirection: panRedirection, messagerie: panMessagerie, sms: panSms, file: panFile, bloques: panBloques, ia: panIa };

  // ── LECTURE DES CHAMPS DU PANNEAU ACTIF vers la config en memoire ────────────
  function lireMenuDom(){
    var rows = corps.querySelectorAll('[data-mrow]');
    if (!rows.length) return; // panneau menu pas affiche : ne pas ecraser MENU
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], o = { message: {} };
      var champs = r.querySelectorAll('[data-mf]');
      for (var j = 0; j < champs.length; j++) {
        var f = champs[j].getAttribute('data-mf'), v = String(champs[j].value).trim();
        if (f === 'messageFr') o.message.fr = v;
        else if (f === 'messageEn') o.message.en = v;
        else if (f === 'number') o.number = telE164(v);   // stocké en E.164
        else o[f] = v;
      }
      out.push(o);
    }
    MENU = out;
  }
  // Fusionne les champs de l'onglet couramment affiche dans C (les autres onglets
  // gardent leur valeur d'origine dans C, non redessinee).
  function fusionnerOngletActif(){
    if (RO) return;
    if (ONGLET === 'menu') { lireMenuDom(); return; }
    if (ONGLET === 'general') {
      C.twilioNumber = telE164(val('t-number')); C.langMode = val('t-langmode');
      C.voiceFr = val('t-voice-fr'); C.voiceEn = val('t-voice-en');
      C._sid = val('t-sid'); C._token = val('t-token');
    } else if (ONGLET === 'accueil') {
      C.greeting = { fr: val('t-greet-fr'), en: val('t-greet-en') };
      C.greetingPause = val('t-greet-pause'); C.menuTimeout = val('t-menu-timeout');
      C.noInputMessage = { fr: val('t-noinput-fr'), en: val('t-noinput-en') };
      C.defaultAction = val('t-default');
      C.hoursRouting = { useHours: chk('t-usehours'), closedMessage: { fr: val('t-closed-fr'), en: val('t-closed-en') } };
    } else if (ONGLET === 'redirection') {
      C.forward = { numbers: val('t-forward'), timeout: val('t-timeout'),
        strategy: val('t-strategy'), callerIdMode: val('t-callerid'), noForwardAck: chk('t-no-forward') };
    } else if (ONGLET === 'messagerie') {
      C.voicemailEmail = val('t-vm-email');
      C.voicemailPrompt = { fr: val('t-vm-fr'), en: val('t-vm-en') };
      C.voicemailPromptClosed = { fr: val('t-vm-closed-fr'), en: val('t-vm-closed-en') };
    } else if (ONGLET === 'ia') {
      C.assistant = { horsHeures: chk('t-ia-hh'), nom: val('t-ia-nom'), consignes: val('t-ia-consignes') };
    } else if (ONGLET === 'sms') {
      C.sms = { enabled: chk('t-sms-enabled'), autoReply: { fr: val('t-sms-fr'), en: val('t-sms-en') }, notifyEmail: val('t-sms-email') };
    } else if (ONGLET === 'file') {
      var preset = val('t-q-music-preset');
      C.queue = { enabled: chk('t-q-enabled'), maxWaitMin: val('t-q-maxwait'),
        firstRingDelaySec: val('t-q-firstdelay'), dialTimeout: val('t-q-dialto'),
        holdMusicUrl: (preset === 'custom' ? val('t-q-music') : preset),
        announcePosition: chk('t-q-pos'), vmDigit: val('t-q-vmdigit'),
        waitMessage: { fr: val('t-q-msg-fr'), en: val('t-q-msg-en') } };
    }
  }

  // ── DESSIN ────────────────────────────────────────────────────────────────
  function dessinerOnglets(){
    var h = '';
    for (var i = 0; i < ONGLETS.length; i++) {
      h += '<button type="button" data-ong="' + ONGLETS[i][0] + '" class="' + (ONGLET === ONGLETS[i][0] ? 'on' : '') + '">'
        + esc(ONGLETS[i][1]) + '</button>';
    }
    ongletsEl.innerHTML = h;
    var bs = ongletsEl.querySelectorAll('[data-ong]');
    for (var j = 0; j < bs.length; j++) bs[j].onclick = function(){ changerOnglet(this.getAttribute('data-ong')); };
  }
  // Les zones de texte grandissent a la hauteur de leur contenu (voir tout d'un
  // coup, sans barre de defilement interne). Rejoue a chaque saisie.
  function autogrow(t){ t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight, 40) + 'px'; t.style.overflowY = 'hidden'; }
  function autogrowTous(){ var ts = corps.querySelectorAll('textarea'); for (var i = 0; i < ts.length; i++) { (function(t){ autogrow(t); t.addEventListener('input', function(){ autogrow(t); }); })(ts[i]); } }
  function dessinerCorps(){
    corps.innerHTML = (PANNEAUX[ONGLET] || panGeneral)();
    brancherCorps();
    autogrowTous();
    brancherTels();
    if (ONGLET === 'messagerie') rendreVm();
    if (ONGLET === 'sms') rendreSms();
    if (ONGLET === 'ia') rendreIa();
  }
  function dessiner(){
    var av = document.getElementById('ro'); if (av) av.hidden = !RO;
    enabledEl.checked = !!C.enabled; enabledEl.disabled = RO;
    dessinerOnglets(); dessinerCorps();
    bsave.disabled = RO || OCCUPE;
  }
  function changerOnglet(id){
    fusionnerOngletActif();
    ONGLET = id;
    dessinerOnglets(); dessinerCorps();
  }
  function brancherCorps(){
    if (ONGLET === 'menu') {
      var add = document.getElementById('t-menu-add');
      if (add) add.onclick = function(){ lireMenuDom(); MENU.push({ digit: '', label: '', labelEN: '', action: 'forward', number: '', message: {} }); dessinerCorps(); };
      var dels = corps.querySelectorAll('[data-mdel]');
      for (var i = 0; i < dels.length; i++) dels[i].onclick = function(){ lireMenuDom(); MENU.splice(parseInt(this.getAttribute('data-mdel'), 10), 1); dessinerCorps(); };
    }
    if (ONGLET === 'file') {
      var sel = document.getElementById('t-q-music-preset');
      if (sel) sel.onchange = function(){ var w = document.getElementById('t-q-music-wrap'); if (w) w.style.display = (this.value === 'custom' ? 'block' : 'none'); };
    }
    if (ONGLET === 'bloques') {
      var ba = document.getElementById('t-bl-add');
      if (ba) ba.onclick = function(){
        var n = telE164(val('t-bl-num'));
        if (!n || n.replace(/[^0-9]/g, '').length < 8) { dire('${T("Numéro invalide.")}', 'err'); return; }
        bloquer(n, val('t-bl-note'));
      };
      var bd = corps.querySelectorAll('[data-bldel]');
      for (var j = 0; j < bd.length; j++) bd[j].onclick = function(){ debloquer(this.getAttribute('data-bldel')); };
    }
    if (ONGLET === 'sms') {
      var sb = document.getElementById('t-sms-send'); if (sb) sb.onclick = smsEnvoyer;
      var sj = document.getElementById('t-sms-journaux'); if (sj) sj.onclick = function(){ if (P && P.ouvrirJournaux) P.ouvrirJournaux('sms'); };
    }
    // Copier une adresse de rappel. ⚠ On SELECTIONNE aussi le texte : si le
    // presse-papiers est refuse, il reste le Ctrl+C, plutot qu un bouton mort.
    var cps = corps.querySelectorAll('[data-copier]');
    for (var k = 0; k < cps.length; k++) {
      cps[k].onclick = function(){
        var el = document.getElementById(this.getAttribute('data-copier'));
        if (!el) return;
        var txt = el.textContent || '';
        try {
          var s = window.getSelection(), r = document.createRange();
          r.selectNodeContents(el); s.removeAllRanges(); s.addRange(r);
        } catch (e) {}
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(txt).then(function(){ dire('${T("Adresse copiée.")}', 'bon'); },
            function(){ dire('${T("Copie refusée — l’adresse est sélectionnée, faites Ctrl+C.")}', 'att'); });
        } else {
          dire('${T("L’adresse est sélectionnée, faites Ctrl+C.")}', 'att');
        }
      };
    }
  }

  // ── BOÎTES VIVANTES (messagerie + SMS) ──────────────────────────────────────
  function rendreVm(){
    var box = document.getElementById('t-vm-inbox'); if (!box) return;
    var badge = document.getElementById('t-vm-badge');
    if (!RESUME) { box.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    if (RESUME.erreur) { box.innerHTML = '<div class="vide">' + esc(RESUME.erreur) + '</div>'; return; }
    var vms = RESUME.voicemails || [];
    var nonlus = 0; for (var k = 0; k < vms.length; k++) if (!vms[k].read) nonlus++;
    if (badge) badge.innerHTML = nonlus ? '<span class="qlive">' + nonlus + ' ' + (nonlus > 1 ? '${T("non lus")}' : '${T("non lu")}') + '</span>' : '';
    if (!vms.length) { box.innerHTML = '<div class="vide">${T("Aucun message vocal.")}</div>'; return; }
    var h = '';
    for (var i = 0; i < vms.length; i++) {
      var v = vms[i];
      h += '<div class="item' + (v.read ? '' : ' neuf') + '">'
        + '<span class="rf-av" aria-hidden="true"><span class="ic">🎧</span></span><div class="gauche"><div class="haut">'
        + '<div class="qui"><span class="rf-nom">' + esc(v.from || '${T("Inconnu")}') + '</span>'
        + (v.read ? '' : '<span class="rf-pill bleu">${T("Non lu")}</span>') + '</div>'
        + '<div class="actes">'
        + boutonBloquer(v.from)
        + (v.read || RO ? '' : '<button class="b" type="button" data-vmlu="' + esc(v.id) + '">${T("✓ Marquer lu")}</button>')
        + (RO ? '' : '<button class="b dgr" type="button" data-vmdel="' + esc(v.id) + '" title="${T("Supprimer")}" aria-label="${T("Supprimer")}"><span class="ic">🗑</span></button>')
        + '</div></div>'
        + '<div class="rf-sous"><span>' + esc(v.duration || '?') + ' s</span><span>·</span><span>' + esc(szQuand(v.date)) + '</span><span>·</span>'
        + (v.emailed === false ? '<span class="rf-pill rouge">${T("Échec de l’envoi courriel")}</span>' : '<span>${T("Audio envoyé par courriel (MP3), non conservé")}</span>') + '</div></div></div>';
    }
    box.innerHTML = h;
    var lus = box.querySelectorAll('[data-vmlu]'); for (var a = 0; a < lus.length; a++) lus[a].onclick = function(){ vmAction('vm:lu', this.getAttribute('data-vmlu')); };
    var dels = box.querySelectorAll('[data-vmdel]'); for (var b = 0; b < dels.length; b++) dels[b].onclick = function(){ vmAction('vm:suppr', this.getAttribute('data-vmdel')); };
    brancherBloquer(box);
  }
  function rendreSms(){
    var box = document.getElementById('t-sms-inbox'); if (!box) return;
    var badge = document.getElementById('t-sms-badge');
    if (!RESUME) { box.innerHTML = '<div class="sz-squel" role="status" aria-label="${T("Chargement en cours")}"><i></i><i></i><i></i></div>'; return; }
    if (RESUME.erreur) { box.innerHTML = '<div class="vide">' + esc(RESUME.erreur) + '</div>'; return; }
    var sms = RESUME.sms || [];
    var pagine = !!(SMS_PG && SMS_PG.pagine);
    if (pagine && SMS_PAGE > 0) sms = SMS_PG.sms || [];
    // Page 1 pleine et total pas encore connu : on le demande (une fois).
    if (!SMS_PG && sms.length >= SMS_PAR_PAGE) chargerSmsPage(0);
    // (2026-10-19, lot M) Les non-lus COMPTÉS PAR LE SERVEUR (tout le journal) ; repli : les 30 affichés.
    var nonlus = 0; for (var k = 0; k < sms.length; k++) if (sms[k].direction === 'inbound' && !sms[k].read) nonlus++;
    if (typeof RESUME.nonLus === 'number') nonlus = RESUME.nonLus;
    if (badge) badge.innerHTML = nonlus ? '<span class="qlive">' + nonlus + ' ' + (nonlus > 1 ? '${T("non lus")}' : '${T("non lu")}') + '</span>' : '';
    if (!sms.length) { box.innerHTML = '<div class="vide">${T("Aucun SMS.")}</div>'; return; }
    var h = '';
    for (var i = 0; i < sms.length; i++) {
      var m = sms[i], entrant = (m.direction === 'inbound');
      h += '<div class="item' + (entrant && !m.read ? ' neuf' : '') + '">'
        + '<span class="rf-av" aria-hidden="true"><span class="ic">💬</span></span><div class="gauche"><div class="haut">'
        + '<div class="qui"><span class="rf-nom">' + esc(entrant ? m.from : m.to) + '</span>'
        + (entrant ? (m.read ? '<span class="rf-pill">${T("Reçu")}</span>' : '<span class="rf-pill bleu">${T("Non lu")}</span>') : '<span class="rf-pill vert">${T("Envoyé")}</span>')
        + '</div><span class="meta">' + esc(szQuand(m.date)) + '</span></div>'
        + '<div class="corpsmsg">' + esc(m.body || '') + '</div>'
        + '<div class="actes" style="margin-top:.35rem">'
        + (entrant ? '<button class="b" type="button" data-smsrep="' + esc(m.from) + '">${T("↩ Répondre")}</button>' + boutonBloquer(m.from) : '')
        + (entrant && !m.read ? '<button class="b" type="button" data-smslu="' + esc(m.id) + '">✓</button>' : '')
        + (RO ? '' : '<button class="b dgr" type="button" data-smsdel="' + esc(m.id) + '" title="${T("Supprimer")}" aria-label="${T("Supprimer")}"><span class="ic">🗑</span></button>')
        + '</div></div></div>';
    }
    box.innerHTML = h;
    if (pagine && SMS_PG.pages > 1) {
      box.setAttribute('data-pages', 'tel-sms');
      box.setAttribute('data-pages-coeur', szPagesCoeurAttr(SMS_PG).replace(/^ data-pages-coeur="|"$/g, ''));
    } else box.removeAttribute('data-pages-coeur');
    var reps = box.querySelectorAll('[data-smsrep]'); for (var a = 0; a < reps.length; a++) reps[a].onclick = function(){ var t = document.getElementById('t-sms-to'); if (t) { t.value = this.getAttribute('data-smsrep'); var bd = document.getElementById('t-sms-body'); if (bd) bd.focus(); } };
    var lus = box.querySelectorAll('[data-smslu]'); for (var b = 0; b < lus.length; b++) lus[b].onclick = function(){ smsAction('sms:lu', this.getAttribute('data-smslu')); };
    var dels = box.querySelectorAll('[data-smsdel]'); for (var c = 0; c < dels.length; c++) dels[c].onclick = function(){ smsAction('sms:suppr', this.getAttribute('data-smsdel')); };
    brancherBloquer(box);
  }

  /* Les tuiles : ce que tel:resume sait deja — rien n est invente. Avant la
     reponse, des points de suspension plutot qu un zero qui mentirait. */
  function majTuiles(){
    var z = document.getElementById('t-tuiles'); if (!z) return;
    function tu(lbl, val, ton, sous){
      return '<div class="tuile"><div class="lbl">' + lbl + '</div><div class="val' + (ton ? ' ' + ton : '') + '">' + val + '</div>'
        + '<div class="sub">' + (sous || '&nbsp;') + '</div></div>';
    }
    if (!RESUME || RESUME.erreur) {
      z.innerHTML = szTuiles('<div class="tuiles">' + tu('${T("Solde")}', '…') + tu('${T("File d’attente")}', '…')
        + tu('${T("Messages vocaux")}', '…') + tu('SMS', '…') + tu('${T("Appels récents")}', '…') + '</div>');
      return;
    }
    /* Le montant en CAD dans la tuile, l USD en sous-ligne : la chaine entiere
       (≈ 25,24 $ CA (18.42 USD)) passait sur trois lignes. */
    var b = RESUME.balance, solde = '—', soldeSous = '${T("compte Twilio")}';
    if (b && b.balance != null && b.balance !== '') {
      var usd = Number(b.balance);
      if (String(b.currency || 'USD') === 'USD' && isFinite(usd)) {
        solde = szArgentSymbole(szArgentNombre(usd * USD_CAD, 2));
        soldeSous = '${T("≈ en CAD · ")}' + szArgentNombre(b.balance, 2) + ' USD';
      } else solde = String(b.balance) + ' ' + (b.currency || '');
    }
    var qw = (typeof RESUME.queueWaiting === 'number') ? RESUME.queueWaiting : 0;
    var vms = RESUME.voicemails || [], sms = RESUME.sms || [], calls = RESUME.calls || [];
    var vmN = 0, smsN = 0, k;
    for (k = 0; k < vms.length; k++) if (!vms[k].read) vmN++;
    for (k = 0; k < sms.length; k++) if (sms[k].direction === 'inbound' && !sms[k].read) smsN++;
    z.innerHTML = szTuiles('<div class="tuiles">'
      + tu('${T("Solde")}', esc(solde), '', esc(soldeSous))
      + tu('${T("File d’attente")}', String(qw), qw ? 'att' : '', qw ? szPl(qw, '${T("appel en attente")}', '${T("appels en attente")}') : '${T("personne n’attend")}')
      + tu('${T("Messages vocaux")}', String(vmN), vmN ? 'att' : '', vmN ? '${T("non lus")}' : '${T("tout est lu")}')
      + tu('SMS', String(smsN), smsN ? 'att' : '', smsN ? '${T("non lus")}' : '${T("tout est lu")}')
      + tu('${T("Appels récents")}', String(calls.length), '', '${T("entrants et sortants")}')
      + '</div>');
  }
  function majBandeau(){
    majTuiles();
    if (!RESUME) { soldeEl.textContent = '…'; return; }
    if (RESUME.erreur) { soldeEl.innerHTML = '<span style="color:var(--tx-err);font-size:.8rem">${T("indisponible")}</span>'; qliveEl.innerHTML = ''; return; }
    var b = RESUME.balance;
    if (b && b.balance != null && b.balance !== '') {
      var cur = String(b.currency || 'USD');
      soldeEl.textContent = (cur === 'USD') ? soldeCadUsd(b.balance) : (String(b.balance) + ' ' + cur);
    } else soldeEl.textContent = '—';
    var qw = (typeof RESUME.queueWaiting === 'number') ? RESUME.queueWaiting : 0;
    qliveEl.innerHTML = (qw > 0) ? '<span class="qlive">⏳ ' + qw + ' ${T("en attente")}</span>' : '';
  }
  function chargerResume(){
    soldeEl.textContent = '…';
    majTuiles();
    appeler('tel:resume').then(function(r){
      if (!r || !r.ok) { RESUME = { erreur: expliquer(r) }; }
      else { RESUME = r; }
      majBandeau();
      if (ONGLET === 'messagerie') rendreVm();
      if (ONGLET === 'sms') rendreSms();
    });
  }
  // ⚠ On VÉRIFIE le résultat : sans ça, un échec (session, réseau, Twilio) était
  // avalé en silence et le message restait — « la suppression ne marche pas ».
  function vmAction(op, id){
    dire('…');
    appeler('tel:' + op, [{ id: id }]).then(function(r){
      if (r && r.ok) { chargerResume(); dire(op === 'vm:suppr' ? '${T("Message supprimé.")}' : '${T("Marqué lu.")}', 'bon'); }
      else dire('${T("Échec :")} ' + expliquer(r), 'err');
    });
  }
  function smsAction(op, id){
    dire('…');
    appeler('tel:' + op, [{ id: id }]).then(function(r){
      if (r && r.ok) { chargerResume(); if (SMS_PG && SMS_PG.pagine) { SMS_PG = null; chargerSmsPage(SMS_PAGE); } dire(op === 'sms:suppr' ? '${T("SMS supprimé.")}' : '${T("Marqué lu.")}', 'bon'); }
      else dire('${T("Échec :")} ' + expliquer(r), 'err');
    });
  }
  /* (2026-10-19, lot M) LE BOUTON ATTEND LE VERDICT, ET LE MESSAGE PORTE UNE CLÉ D'IDEMPOTENCE : la même
     clé tant que le numéro et le texte ne changent pas — un second clic (ou un réessai après une réponse
     perdue) est refusé par le serveur (« déjà envoyé ») au lieu de partir deux fois. */
  var SMS_CLE = null, SMS_SIG = '';
  function smsEnvoyer(){
    var to = telE164(val('t-sms-to')), body = val('t-sms-body');
    if (!to || !body) { dire('${T("Numéro et message requis.")}', 'err'); return; }
    var sb = document.getElementById('t-sms-send');
    if (sb && sb.disabled) return;
    var sig = to + '|' + body;
    if (!SMS_CLE || SMS_SIG !== sig) { SMS_CLE = 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10); SMS_SIG = sig; }
    if (sb) sb.disabled = true;
    dire('${T("Envoi du SMS…")}');
    appeler('tel:sms:envoyer', [{ to: to, body: body, cle: SMS_CLE }]).then(function(r){
      if (sb) sb.disabled = RO;
      if (r && r.ok) { SMS_CLE = null; dire('${T("SMS envoyé.")}', 'bon'); var bd = document.getElementById('t-sms-body'); if (bd) bd.value = ''; chargerResume(); }
      else if (r && (r.motif === 'deja_envoye' || r.error === 'deja_envoye' || /deja_envoye/.test(String(r.detail || '')))) { SMS_CLE = null; dire('${T("Ce SMS est déjà parti : il n’a pas été renvoyé.")}', 'att'); chargerResume(); }
      else dire('${T("Échec SMS :")} ' + expliquer(r), 'err');
    });
  }

  // ── ENREGISTREMENT ──────────────────────────────────────────────────────────
  function occuper(o){ OCCUPE = o; bsave.disabled = o || RO; }
  function saisie(){
    fusionnerOngletActif();
    var f = C.forward || {};
    var q = C.queue || {};
    var s = {
      enabled: !!enabledEl.checked,
      twilioNumber: C.twilioNumber || '', langMode: C.langMode || 'fr',
      voiceFr: C.voiceFr || 'Polly.Gabrielle-Neural', voiceEn: C.voiceEn || 'Polly.Joanna-Neural',
      greeting: C.greeting || {}, greetingPause: C.greetingPause,
      menuTimeout: C.menuTimeout, noInputMessage: C.noInputMessage || {},
      defaultAction: C.defaultAction || 'menu', hoursRouting: C.hoursRouting || {},
      menu: MENU,
      forward: { numbers: f.numbers, timeout: f.timeout, strategy: f.strategy,
        callerIdMode: f.callerIdMode, noForwardAck: !!f.noForwardAck },
      voicemailEmail: C.voicemailEmail || '', voicemailPrompt: C.voicemailPrompt || {},
      voicemailPromptClosed: C.voicemailPromptClosed || {},
      sms: C.sms || {}, queue: q,
    };
    // Secrets : seulement s'ils ont ete saisis (vide = conserver cote serveur).
    if (C._sid) s.accountSid = C._sid;
    if (C._token) s.authToken = C._token;
    return s;
  }
  function enregistrer(){
    if (RO || OCCUPE) return;
    occuper(true); dire('${T("Enregistrement…")}');
    appeler('config:telephonie:ecrire', [saisie()]).then(function(r){
      occuper(false);
      if (r && r.ok) { adopter(r); dessiner(); dire('${T("Téléphonie enregistrée.")}', 'bon'); avertirRedirection(); }
      // (2026-10-19, lot M) Version périmée : on recharge celle du serveur, et on le dit.
      else if (r && r.motif === 'perime') {
        appeler('config:telephonie:donnees', []).then(function(d){ if (d && d.ok) { adopter(d); dessiner(); } dire(expliquer({ motif: 'perime' }), 'err'); });
      }
      else dire(expliquer(r), 'err');
    });
  }
  bsave.onclick = enregistrer;
  enabledEl.onchange = function(){ if (!RO) C.enabled = enabledEl.checked; };

  function avertirRedirection(){
    var hasGeneral = !!(C.forward && String(C.forward.numbers || '').trim());
    var optNeedsNum = false; for (var i = 0; i < MENU.length; i++) { var a = MENU[i].action; if ((a === 'queue' || a === 'forward') && !String(MENU[i].number || '').trim()) optNeedsNum = true; }
    var defNeedsNum = (C.defaultAction === 'forward') || !!(C.queue && C.queue.enabled);
    var ack = !!(C.forward && C.forward.noForwardAck);
    if (!hasGeneral && (optNeedsNum || defNeedsNum) && !ack) {
      setTimeout(function(){ dire('${T("Aucun numéro à composer (onglet Redirection) — les appels iront en messagerie.")}', 'att'); }, 900);
    }
  }

  // Adopte un retour de config:telephonie:donnees / ecrire dans l'etat local.
  function adopter(r){
    D = r; RO = !r.peutModifier;
    C = r.cfg || {};
    MENU = Array.isArray(C.menu) ? C.menu.slice() : [];
  }

  function charger(){
    dire('${T("Lecture…")}');
    appeler('config:telephonie:donnees').then(function(r){
      if (!r || !r.ok) {
        corps.innerHTML = '<div class="carte"><div class="vide m-' + ((r && r.motif) || 'echec') + '">' + esc(expliquer(r)) + '</div></div>';
        dire(expliquer(r), 'err'); return;
      }
      adopter(r); dessiner(); dire('');
      szBoiteSiDemandee({ iaAppel: lireAppelIa });
      chargerResume();
    });
  }

  document.getElementById('t-refresh').onclick = function(){ chargerResume(); };

  charger();
})();
</script></body></html>`;
}

module.exports = { pageTelephonie };
