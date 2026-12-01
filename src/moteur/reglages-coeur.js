'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/reglages.js) depuis admin.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, document, location, fetch, FormData, navigator, crypto, Date, Math, Intl, console, setTimeout } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const phoneSave = (cfg, attendu) => call('phone_save', attendu === undefined ? { cfg } : { cfg, attendu });
const setConfig = (key, value) => _reliableCall('set_config', { key, value }, 'configuration : ' + key);
const configListRemove = async (key, id, extra) => {
    try { await _reliableCall('config_list_remove', Object.assign({ key, id }, extra || {}), 'liste : ' + key); _lastListError = ''; _lastListErrorData = null; return true; }
    catch (e) { _lastListError = String((e && e.message) || e || 'inconnu').slice(0, 200); _lastListErrorData = (e && e.data) || null; return false; }
  };
let _lastListError = '', _lastListErrorData = null;
const lastListError = () => _lastListError;
const configListUpsert = async (key, item, position) => {
    try { await _reliableCall('config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const marketing = async (action, params) => {
    try { const j = await call('mk', Object.assign({ action }, params || {})); return Object.assign({ ok: true }, j || {}); }
    catch (e) { return Object.assign({}, (e && e.data) || {}, { ok: false, status: (e && e.status) || 0, error: ((e && e.data && e.data.error) || (e && e.message) || 'echec') }); }
  };
const phoneBloquer   = (numero, note) => call('phone_bloquer', { numero, note: note || '' });
const phoneDebloquer = (numero) => call('phone_debloquer', { numero });
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, phoneBloquer, phoneDebloquer, phoneSave });
})();
const DB = (() => {
const getPhoneConfig = () => { try { const r = localStorage.getItem('elg_phone_cfg'); return r ? JSON.parse(r) : {}; } catch { return {}; } };
const savePhoneConfig = (cfg) => {
    // Les secrets (accountSid/authToken) sont envoyés au serveur (op phone_save,
    // qui conserve l'existant si vide) ; le cache local ne garde JAMAIS les secrets,
    // seulement des indicateurs « configuré ».
    const prev = getPhoneConfig();
    const cache = { ...cfg };
    cache.hasAccountSid = !!cfg.accountSid || !!prev.hasAccountSid;
    cache.hasAuthToken  = !!cfg.authToken  || !!prev.hasAuthToken;
    delete cache.accountSid; delete cache.authToken;
    // Les numéros bloqués ne passent pas par phone_save (le serveur les garde) : le cache les garde aussi.
    if (!Array.isArray(cache.bloques) && Array.isArray(prev.bloques)) cache.bloques = prev.bloques;
    /* (2026-10-19, lot M) VERSION OPTIMISTE : `attendu` = le rev chargé. Refus 409 → la copie locale prend la
       version du serveur et l'appelant reçoit { ok:false, stale:true } ; succès → le nouveau rev est gardé.
       La copie locale n'est écrite qu'APRÈS le verdict. */
    const attendu = Number.isFinite(+prev.rev) ? +prev.rev : 0;
    return TursoDB.phoneSave(cfg, attendu).then((r) => {
      cache.rev = (r && r.rev) || attendu + 1;
      _lsSetOrig('elg_phone_cfg', JSON.stringify(cache));
      return r;
    }).catch((e) => {
      if (e && e.status === 409 && e.data && e.data.current) {
        _lsSetOrig('elg_phone_cfg', JSON.stringify(e.data.current));
        return { ok: false, stale: true, error: 'config_stale' };
      }
      throw e;
    });
  };
const setPhoneBloques = (liste) => {
    const c = getPhoneConfig();
    c.bloques = Array.isArray(liste) ? liste : [];
    _lsSetOrig('elg_phone_cfg', JSON.stringify(c));
  };
return Object.assign({}, env.db, { getPhoneConfig, savePhoneConfig, setPhoneBloques });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Admin = (() => {
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _majMetaRobots = (launched) => {
    const garde = document.getElementById('elg-noindex');
    if (launched) { if (garde) garde.remove(); return; }
    if (garde) return;
    const m = document.createElement('meta');
    m.id = 'elg-noindex'; m.name = 'robots'; m.content = 'noindex, nofollow';
    document.head.appendChild(m);
  };
const _lancementDonnees = async () => {
    let d = null;
    try {
      const fd = new FormData(); fd.append('action', 'status');
      const r = await fetch('/launch_toggle.php', { method: 'POST', body: fd });
      d = await r.json().catch(() => null);
    } catch (e) { d = null; }
    if (!d || !d.ok) return { ok: false, motif: 'indisponible' };
    /* ⚠⚠ ALIGNEMENT SUR LA VÉRITÉ DU SERVEUR — repris de `_launchSonde`, l'ancienne
       sonde de l'écran web, retirée le 2026-08-20 avec la passe de code mort.
       C'ÉTAIT LA SEULE ÉCRITURE QUI CORRIGEAIT UN DRAPEAU LOCAL PÉRIMÉ sans qu'on
       touche à rien. `elg_launched` vit PAR NAVIGATEUR, et `index.html` s'en sert
       pour poser `noindex` dès la première ligne : un poste qui avait gardé « en
       ligne » d'un ancien essai ne remettait donc plus jamais sa balise, et la
       fenêtre montrait la vérité du serveur pendant que le poste, lui, mentait.
       C'est exactement la leçon 3.66.0 — l'écran condamné est parfois le SEUL
       ÉCRIVAIN d'un réglage que le pont ne fait que LIRE. Ici il l'était, et cette
       fois le réglage garde la porte du référencement.
       Le serveur fait loi : l'alignement ne fait que SUIVRE ce qu'il dit, il ne
       lève aucune protection de lui-même (même geste que `_lancementBasculerCoeur`).
       ⚠ Et il pose la balise, pas seulement le drapeau : corriger l'un sans l'autre
       laissait la page en cours sans son noindex jusqu'au prochain chargement. */
    try {
      if ((localStorage.getItem('elg_launched') === '1') !== !!d.launched) {
        localStorage.setItem('elg_launched', d.launched ? '1' : '0');
        _majMetaRobots(!!d.launched);
      }
    } catch (e) {}
    return {
      ok: true,
      /* ⚠⚠⚠ BASCULER LE MODE LANCEMENT OUVRE OU FERME LA BOUTIQUE AU PUBLIC.
         Le geste le plus visible de toute l'administration, et il était derrière
         le même droit que le pied de page. */
      peutModifier: !!_hp('config-system:edit'),
      enLigne: !!d.launched,
      envPresente: !!d.env_presente,
      envValeur: (d.env_valeur != null ? String(d.env_valeur) : ''),
      coherent: d.coherent !== false,
    };
  };
const _lancementBasculerCoeur = async (action) => {
    if (!_hp('config-system:edit')) return { ok: false, motif: 'lecture_seule' };
    const a = (action === 'launch' || action === 'prelaunch') ? action : '';
    if (!a) return { ok: false, motif: 'echec', detail: 'action invalide' };
    let d = null;
    try {
      const fd = new FormData(); fd.append('action', a);
      const r = await fetch('/launch_toggle.php', { method: 'POST', body: fd });
      d = await r.json().catch(() => null);
    } catch (e) { return { ok: false, motif: 'reseau', detail: String((e && e.message) || e) }; }
    if (!d || !d.ok) return { ok: false, motif: 'refus', detail: (d && d.msg) || '' };
    try { localStorage.setItem('elg_launched', d.launched ? '1' : '0'); } catch (e) {}
    _majMetaRobots(!!d.launched);
    return Object.assign({ ok: true, msg: d.msg || '' }, await _lancementDonnees());
  };
const _telephonieDonnees = () => {
    const c = DB.getPhoneConfig() || {};
    const org = (location.origin || 'https://www.sandriza.com');
    const forward = c.forward || {};
    const q = c.queue || {};
    const hr = c.hoursRouting || {};
    return {
      ok: true,
      peutModifier: !!_hp('config-comms:edit'),
      webhookVoice: org + '/twilio-voice.php',
      webhookSms:   org + '/twilio-sms.php',
      cfg: {
        enabled: !!c.enabled,
        twilioNumber: c.twilioNumber || '',
        langMode: c.langMode || 'fr',
        voiceFr: c.voiceFr || 'Polly.Gabrielle-Neural',
        voiceEn: c.voiceEn || 'Polly.Joanna-Neural',
        hasAccountSid: !!c.hasAccountSid,
        hasAuthToken:  !!c.hasAuthToken,
        bloques: Array.isArray(c.bloques) ? c.bloques : [],   // numéros bloqués (2026-10-09)
        greeting: { fr: (c.greeting || {}).fr || '', en: (c.greeting || {}).en || '' },
        greetingPause: (c.greetingPause != null ? c.greetingPause : 5),
        menuTimeout:   (c.menuTimeout != null ? c.menuTimeout : 10),
        noInputMessage: { fr: (c.noInputMessage || {}).fr || '', en: (c.noInputMessage || {}).en || '' },
        defaultAction: c.defaultAction || 'menu',
        menu: (Array.isArray(c.menu) ? c.menu : []).map((m) => ({
          digit: m.digit || '', label: m.label || '', labelEN: m.labelEN || '',
          action: m.action || 'forward', number: m.number || '',
          message: { fr: (m.message || {}).fr || '', en: (m.message || {}).en || '' } })),
        forward: {
          numbers: Array.isArray(forward.numbers) ? forward.numbers : [],
          timeout: (forward.timeout != null ? forward.timeout : 20),
          strategy: forward.strategy || 'simul',
          callerIdMode: forward.callerIdMode || 'business',
          noForwardAck: !!forward.noForwardAck },
        hoursRouting: {
          useHours: !!hr.useHours,
          closedMessage: { fr: (hr.closedMessage || {}).fr || '', en: (hr.closedMessage || {}).en || '' } },
        voicemailEmail: c.voicemailEmail || '',
        voicemailPrompt: { fr: (c.voicemailPrompt || {}).fr || '', en: (c.voicemailPrompt || {}).en || '' },
        voicemailPromptClosed: { fr: (c.voicemailPromptClosed || {}).fr || '', en: (c.voicemailPromptClosed || {}).en || '' },
        sms: {
          enabled: !!(c.sms || {}).enabled,
          autoReply: { fr: ((c.sms || {}).autoReply || {}).fr || '', en: ((c.sms || {}).autoReply || {}).en || '' },
          notifyEmail: (c.sms || {}).notifyEmail || '' },
        queue: {
          enabled: !!q.enabled,
          maxWaitSec: (q.maxWaitSec != null ? q.maxWaitSec : 180),
          firstRingDelaySec: (q.firstRingDelaySec != null ? q.firstRingDelaySec : 30),
          dialTimeout: (q.dialTimeout != null ? q.dialTimeout : 15),
          holdMusicUrl: q.holdMusicUrl || '',
          announcePosition: q.announcePosition !== false,
          vmDigit: q.vmDigit || '9',
          waitMessage: { fr: (q.waitMessage || {}).fr || '', en: (q.waitMessage || {}).en || '' } },
      },
    };
  };
const _telephonieEcrireCoeur = async (saisie) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const T = (v) => String(v == null ? '' : v).trim();
    const S = (o) => (o && typeof o === 'object') ? o : {};
    const iDef = (v, def, min) => { const n = parseInt(v, 10); if (!Number.isFinite(n)) return def; return (min != null && n < min) ? min : n; };
    const f = S(s.forward), q = S(s.queue), g = S(s.greeting), ni = S(s.noInputMessage),
          hr = S(s.hoursRouting), cm = S(hr.closedMessage), vp = S(s.voicemailPrompt),
          vpc = S(s.voicemailPromptClosed), sms = S(s.sms), ar = S(sms.autoReply), wm = S(q.waitMessage),
          ia = S(s.assistant);
    const numbers = Array.isArray(f.numbers)
      ? f.numbers.map(T).filter(Boolean)
      : T(f.numbers).split(',').map((x) => x.trim()).filter(Boolean);
    const menu = (Array.isArray(s.menu) ? s.menu : []).map((m) => ({
      digit: T(m.digit), label: T(m.label), labelEN: T(m.labelEN),
      action: T(m.action) || 'forward', number: T(m.number),
      message: { fr: T((m.message || {}).fr), en: T((m.message || {}).en) },
    })).filter((m) => m.digit || m.label);
    const cfg = {
      enabled: !!s.enabled,
      twilioNumber: T(s.twilioNumber),
      langMode: T(s.langMode) || 'fr',
      voiceFr: T(s.voiceFr) || 'Polly.Gabrielle-Neural',
      voiceEn: T(s.voiceEn) || 'Polly.Joanna-Neural',
      greeting: { fr: T(g.fr), en: T(g.en) },
      greetingPause: (T(s.greetingPause) === '' ? 5 : Math.max(0, iDef(s.greetingPause, 0))),
      menuTimeout:   (T(s.menuTimeout) === '' ? 10 : Math.max(3, iDef(s.menuTimeout, 10))),
      noInputMessage: { fr: T(ni.fr), en: T(ni.en) },
      defaultAction: T(s.defaultAction) || 'menu',
      menu: menu,
      forward: { numbers: numbers, timeout: iDef(f.timeout, 20), strategy: T(f.strategy) || 'simul',
        callerIdMode: T(f.callerIdMode) || 'business', noForwardAck: !!f.noForwardAck },
      hoursRouting: { useHours: !!hr.useHours, closedMessage: { fr: T(cm.fr), en: T(cm.en) } },
      voicemailEmail: T(s.voicemailEmail),
      voicemailPrompt: { fr: T(vp.fr), en: T(vp.en) },
      voicemailPromptClosed: { fr: T(vpc.fr), en: T(vpc.en) },
      sms: { enabled: !!sms.enabled, autoReply: { fr: T(ar.fr), en: T(ar.en) }, notifyEmail: T(sms.notifyEmail) },
      // La réceptionniste vocale IA (2026-11-22, twilio-assistante.php) : hors heures, son prénom, ce qu'elle doit savoir.
      assistant: { horsHeures: !!ia.horsHeures, nom: T(ia.nom).slice(0, 30), consignes: T(ia.consignes).slice(0, 2000) },
      queue: {
        enabled: !!q.enabled,
        maxWaitSec: iDef(q.maxWaitMin, 3, 1) * 60,
        firstRingDelaySec: (T(q.firstRingDelaySec) === '' ? 30 : Math.max(0, iDef(q.firstRingDelaySec, 0))),
        dialTimeout: iDef(q.dialTimeout, 15),
        holdMusicUrl: T(q.holdMusicUrl),
        announcePosition: q.announcePosition !== false,
        vmDigit: T(q.vmDigit) || '9',
        waitMessage: { fr: T(wm.fr), en: T(wm.en) },
      },
    };
    // Secrets : seulement s'ils ont été saisis (vide = le serveur conserve l'existant).
    if (T(s.accountSid)) cfg.accountSid = T(s.accountSid);
    if (T(s.authToken))  cfg.authToken  = T(s.authToken);
    try {
      const res = await DB.savePhoneConfig(cfg);
      // (2026-10-19, lot M) Version périmée : refus NOMMÉ, la version du serveur est rechargée.
      if (res && res.stale) return { ok: false, motif: 'perime', detail: 'Les réglages de téléphonie ont été modifiés ailleurs : la version actuelle est rechargée — refaites vos changements.' };
      if (res && res.ok === false) return { ok: false, motif: 'nuage', detail: (res && res.error) || '' };
    } catch (e) { return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; }
    return Object.assign({ ok: true }, _telephonieDonnees());
  };
const _telBloquesCoeur = async (op, numero, note) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const n = String(numero || '').trim();
    if (!n) return { ok: false, motif: 'numero_invalide' };
    try {
      const r = op === 'bloquer' ? await TursoDB.phoneBloquer(n, String(note || '').slice(0, 120)) : await TursoDB.phoneDebloquer(n);
      if (!r || r.ok === false) return { ok: false, motif: 'nuage', detail: (r && r.error) || '' };
      DB.setPhoneBloques(r.bloques);
      return Object.assign({ ok: true }, _telephonieDonnees());
    } catch (e) {
      const m = String((e && e.message) || e);
      return { ok: false, motif: /numero_invalide/.test(m) ? 'numero_invalide' : 'nuage', detail: m };
    }
  };
const _telBloquerCoeur   = (numero, note) => _telBloquesCoeur('bloquer', numero, note);
const _telDebloquerCoeur = (numero) => _telBloquesCoeur('debloquer', numero);
return { _lancementBasculerCoeur, _lancementDonnees, _telBloquerCoeur, _telDebloquerCoeur, _telephonieDonnees, _telephonieEcrireCoeur };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const _cfgComms     = () => _droit('config-comms');
const _cfgSysteme   = () => _droit('config-system');
const _taxeGarde = (nom) => (typeof Admin === 'undefined' || !Admin[nom]);
const _cfgAppel = async (garde, nom, ...args) => {
    if (!_session()) return _non('session');
    if (!garde()) return _non('droit');
    if (_taxeGarde(nom)) return _non('indisponible');
    try { return await Admin[nom](...args); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configTelephonieDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgComms()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._telephonieDonnees) return _non('indisponible');
    try { return Admin._telephonieDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configTelephonieEcrire = (saisie) => _cfgAppel(_cfgComms, '_telephonieEcrireCoeur', saisie || {});
const configTelephonieBloquer   = (numero, note) => _cfgAppel(_cfgComms, '_telBloquerCoeur', numero, note);
const configTelephonieDebloquer = (numero) => _cfgAppel(_cfgComms, '_telDebloquerCoeur', numero);
const configLancementDonnees = async () => {
    if (!_session()) return _non('session');
    if (!_cfgSysteme()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._lancementDonnees) return _non('indisponible');
    try { return await Admin._lancementDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configLancementBasculer = (action) => _cfgAppel(_cfgSysteme, '_lancementBasculerCoeur', String(action || ''));
return { configTelephonieDonnees, configTelephonieEcrire, configTelephonieBloquer, configTelephonieDebloquer, configLancementDonnees, configLancementBasculer };
})();
return { Admin, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["config-comms","config-comms:edit","config-system","config-system:edit"] };
};
