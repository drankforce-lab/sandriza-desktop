'use strict';
/* GÉNÉRÉ par tools/newsletter-generer.js depuis newsletter.js, promo.js, social.js, admin.js et data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Lang, fetch, location, setTimeout, document, Date, Math, console } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const setConfig = (key, value) => _reliableCall('set_config', { key, value }, 'configuration : ' + key);
const reliableConfigSave = async (tursoKey, value) => {
    const s = (typeof value === 'string') ? value : JSON.stringify(value);
    try { await setConfig(tursoKey, s); return true; }
    catch { return false; }
  };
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
const cfgVersion = async (key, lsKey, value) => {
    let prev = null; try { prev = JSON.parse(localStorage.getItem(lsKey) || 'null'); } catch (e) { prev = null; }
    const r = await marketing('cfg_cas', { key, prev, value });
    if (r.ok) { try { _lsSetOrig(lsKey, typeof value === 'string' ? value : JSON.stringify(value)); } catch (e) {} return { ok: true }; }
    if (r.status === 409 && r.error === 'config_stale') {
      try { if (r.actuel !== undefined) _lsSetOrig(lsKey, JSON.stringify(r.actuel)); } catch (e) {}
      return { stale: true, actuel: r.actuel };
    }
    return { ok: false, error: r.error };
  };
const nlTrigger = (trigger, subId, email, orderId) => call('nl_trigger', { trigger, subId: subId || '', email: email || '', orderId: orderId || '' }).catch(() => null);
return Object.assign({}, env.turso, { setLocalOnly, marketing, cfgVersion, nlTrigger, reliableConfigSave, setConfig, configListRemove, configListUpsert, lastListError });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const DB = (() => {
const productRef = (p) => (p && (p.ref || p.id)) || '';
return Object.assign({}, env.db, { productRef });
})();
const Admin = (() => {
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
return { CAT_LABELS_PONT: () => CAT_LABELS };
})();
const Social = (() => {
const _meilleursMoments = () => {
    const cases = {}; const depuis = Date.now() - 90 * 864e5; let n = 0;
    try {
      (DB.getOrders() || []).forEach((o) => {
        const t = Date.parse(o && o.createdAt); if (!(t > depuis) || o.posSale) return;
        const d = new Date(t); const k = d.getDay() + '-' + d.getHours();
        cases[k] = (cases[k] || 0) + 1; n++;
      });
    } catch (e) {}
    let tri = Object.keys(cases).sort((a, b) => cases[b] - cases[a]).slice(0, 3)
      .map((k) => { const p = k.split('-'); return { jour: +p[0], heure: Math.max(7, (+p[1]) - 1), poids: cases[k] }; });
    // Sans historique, les heures qui marchent d'ordinaire pour la mode (soir de semaine, dimanche matin).
    const parDefaut = !tri.length;
    if (parDefaut) tri = [{ jour: 2, heure: 19 }, { jour: 4, heure: 20 }, { jour: 0, heure: 10 }];
    const maintenant = new Date();
    const out = tri.map((m) => {
      const d = new Date(maintenant); d.setMinutes(0, 0, 0); d.setHours(m.heure);
      let ecart = (m.jour - d.getDay() + 7) % 7; if (ecart === 0 && d <= maintenant) ecart = 7;
      d.setDate(d.getDate() + ecart);
      const z = (x) => String(x).padStart(2, '0');
      return { quand: d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':00',
        jour: m.jour, heure: m.heure, poids: m.poids || 0 };
    }).sort((a, b) => a.quand.localeCompare(b.quand));
    return { moments: out, d_apres_ventes: !parDefaut, commandes: n };
  };
return { _meilleursMoments };
})();
const Promo = (() => {
const initBar = env.initBar;
const KEYS = { promos:'elg_promos', coupons:'elg_coupons', giftcards:'elg_giftcards' };
let _pSeq = parseInt(localStorage.getItem('elg_pr_seq')||'0');
const pid = p => { _pSeq++; localStorage.setItem('elg_pr_seq',_pSeq); return `${p}_${String(_pSeq).padStart(4,'0')}_${Math.random().toString(36).slice(2, 8)}`; };
const getPromos   = () => { try { return JSON.parse(localStorage.getItem(KEYS.promos))||[]; } catch { return []; } };
const _listLocal = (key, v) => {
    const s = JSON.stringify(v);
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(key, s);
      else localStorage.setItem(key, s);
    } catch { try { localStorage.setItem(key, s); } catch {} }
  };
const _putList = (lsKey, cfgKey, v, changed) => {
    _listLocal(lsKey, v);
    if (changed && typeof TursoDB !== 'undefined' && TursoDB.configListUpsert) {
      return TursoDB.configListUpsert(cfgKey, changed);
    }
    // (2026-10-15) Plus de repli EN BLOC : le serveur le refuse (argent_par_entree) — il remettait tous
    // les compteurs d'usage de cette copie. Un appelant qui ne précise pas l'entrée n'écrit rien, et le dit.
    console.error('[' + cfgKey + '] écriture refusée : l\'entrée modifiée n\'a pas été précisée (aucune écriture en bloc).');
    return Promise.resolve(false);
  };
const getCoupons  = () => { try { return JSON.parse(localStorage.getItem(KEYS.coupons))||[]; } catch { return []; } };
const putCoupons  = (v, changed) => _putList(KEYS.coupons, 'coupons', v, changed);
const now = () => new Date().toISOString();
const _jourSeul = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const debutMs = item => !item.startDate ? null : _jourSeul(item.startDate)
    ? new Date(+item.startDate.slice(0,4), +item.startDate.slice(5,7) - 1, +item.startDate.slice(8,10)).getTime()
    : new Date(item.startDate).getTime();
const finMs = item => !item.endDate ? null : _jourSeul(item.endDate)
    ? new Date(+item.endDate.slice(0,4), +item.endDate.slice(5,7) - 1, +item.endDate.slice(8,10), 23, 59, 59, 999).getTime()
    : new Date(item.endDate).getTime();
const isActive = item => {
    if (!item.active) return false;
    const d = Date.now();
    if (item.startDate && debutMs(item) > d) return false;
    if (item.endDate   && finMs(item)   < d) return false;
    return true;
  };
const _couponEcrire = async (id, saisie) => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const s = saisie || {};
    const code = String(s.code || '').trim().toUpperCase();
    const type = ['percent', 'fixed', 'freeshipping'].indexOf(s.type) >= 0 ? s.type : 'percent';
    const val = type === 'freeshipping' ? 0 : parseFloat(s.valeur);
    if (!code || (type !== 'freeshipping' && (isNaN(val) || val <= 0))) return { ok: false, motif: 'valeur' };
    if (type === 'percent' && val > 100) return { ok: false, motif: 'pct_max' };
    if (getCoupons().some((c) => c.code === code && c.id !== id)) return { ok: false, motif: 'doublon' };
    const data = {
      code, name: String(s.nom || '').trim(), type, value: val,
      minOrder: parseFloat(s.minimum) || 0,
      maxUses: parseInt(s.maximum, 10) || null,
      startDate: s.debut || null, endDate: s.fin || null,
      perCustomer: !!s.parClient, allowOnSale: !!s.cumulSolde,
      active: s.actif !== false,
    };
    const list = getCoupons();
    const avant = JSON.parse(JSON.stringify(list));
    let touche;
    if (id) {
      const i = list.findIndex((x) => x.id === id);
      if (i < 0) return { ok: false, motif: 'introuvable' };
      list[i] = { ...list[i], ...data };
      touche = list[i];
    } else {
      touche = { id: pid('cpn'), usedCount: 0, usedBy: [], createdAt: now(), ...data };
      list.push(touche);
    }
    // (2026-10-15, audit des entrées) Le verdict du serveur d'abord : refusé ou injoignable, la copie
    // locale revient à l'état d'avant et l'écran le dit — il ne montre pas un coupon qui n'existe pas.
    if (!(await putCoupons(list, touche))) { _listLocal(KEYS.coupons, avant); return { ok: false, motif: 'nuage', detail: _dernierRefus() }; }
    return { ok: true, id: touche.id, code, creation: !id };
  };
const _dernierRefus = () => { try { return (TursoDB.lastListError && TursoDB.lastListError()) || ''; } catch (e) { return ''; } };
return { getCoupons, _couponEcrire, getPromos, isActive };
})();
const Newsletter = (() => {
const initOfferWidget = env.initOfferWidget;
const KEYS = { cfg:'elg_nl_cfg', subs:'elg_nl_subs', camps:'elg_nl_camps', chains:'elg_nl_chains', logs:'elg_nl_logs', enroll:'elg_nl_enroll', segments:'elg_nl_segments' };
const RESEND = '/resend-proxy.php?path=';
let _nlSeq = parseInt(localStorage.getItem('elg_nl_seq')||'0');
const nid = p => { _nlSeq++; localStorage.setItem('elg_nl_seq',_nlSeq); return `${p}_${String(_nlSeq).padStart(4,'0')}_${Math.random().toString(36).slice(2, 8)}`; };
const _defBrand = () => localStorage.getItem('elg_brand_name') || 'SANDRIZA';
const _defAddr  = () => { try { return JSON.parse(localStorage.getItem('elg_footer_cfg')||'{}').address || ''; } catch { return ''; } };
const getCfg  = () => { try { return JSON.parse(localStorage.getItem(KEYS.cfg))||{ apiKey:'',fromEmail:'',fromName:_defBrand(),replyTo:'',testMode:false,testEmail:'',testTel:'',companyName:_defBrand(),companyAddress:_defAddr(),fromEmailTransactional:'',fromNameTransactional:'',websiteUrl:'' }; } catch { return {}; } };
const putCfg  = c => TursoDB.cfgVersion('nl_cfg', KEYS.cfg, c).catch(() => ({ ok: false }));
const getSubs = () => { try { return JSON.parse(localStorage.getItem(KEYS.subs))||[]; } catch { return []; } };
const putSubs = s => TursoDB.setLocalOnly(KEYS.subs, JSON.stringify(s));
const getCamps= () => { try { return JSON.parse(localStorage.getItem(KEYS.camps))||[]; } catch { return []; } };
const putCamps= c => TursoDB.setLocalOnly(KEYS.camps, JSON.stringify(c));
const _CAMP_SERVEUR = ['status', 'stats', 'sentAt', 'lanceLe', 'lancePar'];
const _campLocal = (c) => { if (!c || !c.id) return; const l = getCamps(); const i = l.findIndex((x) => x.id === c.id); if (i < 0) l.push(c); else l[i] = c; putCamps(l); };
const _campPousser = (camp) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.marketing) return Promise.resolve({ ok: false });
    const envoi = Object.assign({}, camp); _CAMP_SERVEUR.forEach((k) => delete envoi[k]);
    return TursoDB.marketing('camp_ecrire', { camp: envoi }).then((r) => {
      if (!r.ok) { _logEchec('camp_ecrire')(r.error); if (r.status === 409 && r.actuel) _campLocal(r.actuel); }
      return r;
    });
  };
const _campsRelire = async () => {
    try { const r = await TursoDB.marketing('camp_liste', {}); if (r && r.ok && Array.isArray(r.campagnes)) { putCamps(r.campagnes); return true; } } catch (e) {}
    return false;
  };
const getChains= ()=>{ try { return JSON.parse(localStorage.getItem(KEYS.chains))||[]; } catch { return []; } };
const _pushChains = (c) => {
    let sur = false;
    try {
      sur = typeof TursoDB !== 'undefined' && typeof TursoDB.privateConfigLoaded === 'function'
         && TursoDB.privateConfigLoaded();
    } catch (e) { sur = false; }
    if (!sur) return Promise.resolve(false);
    return TursoDB.reliableConfigSave('nl_chains', c).catch(() => false);
  };
const putChains= c => { localStorage.setItem(KEYS.chains, JSON.stringify(c)); return _pushChains(c); };
const getLogs = () => { try { return JSON.parse(localStorage.getItem(KEYS.logs))||[]; } catch { return []; } };
const putLogs = l => TursoDB.setLocalOnly(KEYS.logs, JSON.stringify(l.slice(-500)));
const getEnroll= ()=>{ try { return JSON.parse(localStorage.getItem(KEYS.enroll))||[]; } catch { return []; } };
const putEnroll= e => TursoDB.setLocalOnly(KEYS.enroll, JSON.stringify(e));
const _pushLogs   = l => TursoDB.reliableConfigSave('nl_logs', (l||[]).slice(-500)).catch(() => false);
const _EMAIL_CTRL_KEY = 'elg_email_controls';
const getEmailControls = () => { try { return JSON.parse(localStorage.getItem(_EMAIL_CTRL_KEY)||'{}'); } catch { return {}; } };
const putEmailControls = c => {
    const s = JSON.stringify(c);
    localStorage.setItem(_EMAIL_CTRL_KEY, s);
    try { if (typeof TursoDB !== 'undefined') TursoDB.setConfig('email_ctrl', s).catch(() => {}); } catch {}
  };
const canSend = category => getEmailControls()[category] !== false;
const subscribe = (email, firstName='', source='footer', extra=null) => {
    const _enNl = typeof Lang!=='undefined' && Lang.isEN && Lang.isEN();
    if (!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok:false, error: _enNl ? 'Invalid email address.' : 'Adresse courriel invalide.' };
    const list = getSubs();
    const ex = list.find(s => s.email.toLowerCase()===email.toLowerCase().trim());
    if (ex) {
      if (ex.status==='active') return { ok:false, error: _enNl ? "You're already subscribed." : 'Vous êtes déjà abonné(e).' };
      ex.status='active'; ex.subscribedAt=new Date().toISOString(); ex.unsubscribedAt=null;
      if (extra && typeof extra === 'object') Object.assign(ex, extra);
      putSubs(list); const serveur = _abonnerServeur(ex.email, firstName, source, extra); _triggerChains('subscribe', ex.id);
      return { ok:true, sub:ex, resubscribed:true, serveur };
    }
    const token = Math.random().toString(36).slice(2)+Date.now().toString(36)+Math.random().toString(36).slice(2);
    const sub = { id:nid('sub'), email:email.toLowerCase().trim(), firstName:firstName.trim(), source, status:'active', token, subscribedAt:new Date().toISOString(), unsubscribedAt:null };
    if (extra && typeof extra === 'object') Object.assign(sub, extra);
    list.push(sub); putSubs(list);
    const serveur = _abonnerServeur(sub.email, sub.firstName, source, extra);
    _triggerChains('subscribe', sub.id);
    return { ok:true, sub, serveur };
  };
const _abonnerServeur = (email, firstName, source, extra) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.marketing) return Promise.resolve({ ok: false });
    return TursoDB.marketing('nl_abonner', { email, firstName: firstName || '', source, extra: (extra && typeof extra === 'object') ? extra : null })
      .then((r) => { if (!r.ok) _logEchec('nl_abonner')(r.error); return r; });
  };
const _triggerChains = (trigger, subId, email, orderId) => {
    TursoDB.nlTrigger(trigger, subId, email, orderId);
  };
const _fromStr = () => { const c=getCfg(); return `${c.fromName||_defBrand()} <${c.fromEmail}>`; };
const _EMO = '[\\u{1F000}-\\u{1FAFF}\\u{2600}-\\u{2604}\\u{2607}-\\u{27BF}\\u{2B00}-\\u{2BFF}\\u{2190}-\\u{21FF}\\u{2300}-\\u{23FF}\\uFE0F\\u200D\\u20E3]';
const sansEmoji = (t) => String(t == null ? '' : t)
    .replace(new RegExp('(>|^)(?:' + _EMO + '|\\s)*' + _EMO + '\\s*', 'gmu'), '$1')
    .replace(new RegExp(_EMO, 'gu'), '')
    .replace(/ {2,}/g, ' ');
const apiSend = async (to, subject, html, fromOverride, attachments) => {
    subject = sansEmoji(subject).trim();
    const c = getCfg();
    if (!c.apiKey) throw new Error('Clé API Resend non configurée.');
    const body = { from: fromOverride || _fromStr(), to:Array.isArray(to)?to:[to], subject, html };
    if (c.replyTo) body.reply_to = c.replyTo;
    if (attachments && attachments.length) body.attachments = attachments;
    const r = await fetch(`${RESEND}/emails`,{ method:'POST', headers:{ 'Authorization':`Bearer ${c.apiKey}`, 'Content-Type':'application/json' }, body:JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.message||d.name||`HTTP ${r.status}`);
    return d;
  };
const testConnection = async () => {
    const c = getCfg();
    const to = c.testEmail || c.fromEmail;
    if (!to) throw new Error('Configurez un courriel de test ou d\'expéditeur.');
    // Bilingue, sans émoji (sa règle du 2026-10-06).
    const _det = `<p style="color:#6B7080;font-size:13px;margin:12px 0 0">${_envE(c.apiKey.slice(0,8))}… · ${_envE(_fromStr())}</p>`;
    return apiSend(to, `[Test] Connexion Resend réussie  |  Resend connection OK — ${_defBrand()}`, _wrap(bilingualHtml(
      `<h2 style="font-family:Georgia,serif;font-size:22px;color:#1C2541;margin:0 0 12px">Connexion réussie</h2><p style="color:#33384A;line-height:1.7;margin:0">L’envoi de courriels fonctionne correctement.</p>${_det}`,
      `<h2 style="font-family:Georgia,serif;font-size:22px;color:#1C2541;margin:0 0 12px">Connection successful</h2><p style="color:#33384A;line-height:1.7;margin:0">Email sending works correctly.</p>${_det}`), null));
  };
const siteUrl = () => {
    let w = ''; try { w = String((getCfg() || {}).websiteUrl || '').trim(); } catch (e) {}
    if (/^https:\/\/[^\s]+$/i.test(w)) return w.replace(/[?#].*$/, '').replace(/\/?$/, '/');
    const h = (typeof location !== 'undefined' && location.hostname) || '';
    if (/^https?:$/.test(location.protocol) && h && !/^adm(test)?\./i.test(h)) return location.origin + '/';
    return 'https://www.sandriza.com/';
  };
const applyVars = (str, vars) => { let r=str; Object.entries(vars||{}).forEach(([k,v])=>{ r=r.replace(new RegExp(`\\{\\{${k}\\}\\}`,'g'),v??''); }); return _sansPrenomVide(r); };
const _sansPrenomVide = (s) => String(s == null ? '' : s)
    .replace(/(^|\|\s*|>\s*)\s*,\s*(\p{Ll})/gu, (m, a, c) => a + c.toUpperCase())
    .replace(/(Bonjour|Hello|Hi|Salut|Allô|Chère|Cher|Dear)\s+,/gu, '$1,');
const _getEmailTplCfg = () => { try { return JSON.parse(localStorage.getItem('elg_email_tpl')||'{}'); } catch { return {}; } };
const _getEmailTemplate = (key) => {
    const cfg = _getEmailTplCfg();
    const id = (cfg.assignments||{})[key] || 'default';
    return ((cfg.templates||[]).find(t=>t.id===id)) || {};
  };
const _ENV_DEF = { headerBgFrom: '#1C2541', headerBgTo: '#2A365C', footerBg: '#1C2541', footerTextColor: '#D9C7A3' };
const _ENV_ANCIEN = { headerBgFrom: '#1a1a2e', headerBgTo: '#2d1b69', footerBg: '#1a1a2e', footerTextColor: '#c4a882' };
const _envCouleurs = (tpl) => {
    const o = {};
    Object.keys(_ENV_DEF).forEach((k) => {
      let v = String((tpl && tpl[k]) || '').trim();
      if (!v || v.toLowerCase() === _ENV_ANCIEN[k] || !/^#[0-9a-f]{3,8}$/i.test(v)) v = _ENV_DEF[k];
      o[k] = v;
    });
    return o;
  };
const _envE = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
const _envApercu = (corps) => {
    const brut = String(corps || '').replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<(br|\/p|\/h[1-6]|\/div|\/tr|\/li)[^>]*>/gi, ' · ');
    const d = document.createElement('template');
    d.innerHTML = brut;
    const t = (d.content.textContent || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}️]/gu, '').replace(/\s+/g, ' ').replace(/(\s*·\s*)+/g, ' · ').replace(/^[\s·]+|[\s·]+$/g, '');
    return t.length > 120 ? t.slice(0, 117).trimEnd() + '…' : t;
  };
const _enveloppe = (o) => {
    const marque = o.marque || 'SANDRIZA', tpl = o.tpl || {}, c = _envCouleurs(tpl);
    const hFrom = c.headerBgFrom, hTo = c.headerBgTo, fBg = c.footerBg, fCol = c.footerTextColor;
    const sous = o.sousTitre || '', adr = String(o.adresse || '').trim();
    const site = String(o.site || siteUrl()).replace(/\/?$/, '/');
    const soc = o.societe || marque, lang = o.lang === 'en' ? 'en' : 'fr';
    if (!o.garderEmojis) o = Object.assign({}, o, { corps: sansEmoji(o.corps) });
    const apercu = String(o.apercu || '').trim() || _envApercu(o.corps);
    const gif = tpl.gifBanner === true, anim = tpl.animated === true && !gif;
    const animCss = anim ? '<style>@keyframes elgShine{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}'
      + `.elg-hd{background-image:linear-gradient(120deg,${hFrom} 0%,${hTo} 45%,${hFrom} 90%)!important;background-size:220% 220%!important;animation:elgShine 7s ease-in-out infinite}`
      + `.elg-ft{background-image:linear-gradient(120deg,${fBg} 0%,${hTo} 50%,${fBg} 100%)!important;background-size:220% 220%!important;animation:elgShine 12s ease-in-out infinite}`
      + '@media (prefers-reduced-motion:reduce){.elg-hd,.elg-ft{animation:none}}</style>' : '';
    const hx = (x) => String(x).replace('#', '');
    const gifUrl = `https://www.sandriza.com/email-gif.php?h1=${hx(hFrom)}&h2=${hx(hTo)}&tc=${hx(fCol)}&brand=${encodeURIComponent(marque)}&sub=${encodeURIComponent(sous)}&w=600&h=150&v=3`;
    // le JEU de logos (2026-10-18) : le même choix que sz_marque_jeu (lib-courriel.php)
    const jeu = o.jeu ? (o.jeu === 'nouveau' ? 'nouveau' : 'ancien') : (localStorage.getItem('elg_marque_jeu') === 'nouveau' ? 'nouveau' : 'ancien');
    // Le gabarit « Logo Sz » (2026-11-24) : le même que sz_enveloppe (lib-courriel.php) — bandeau noir du logo, filet caramel.
    // « Défaut » (et l'absence de gabarit) porte TOUJOURS le logo Sz (2026-11-24, sa demande) — comme sz_enveloppe.
    const logoSz = tpl.logoSz === true || !tpl.id || tpl.id === 'default';
    const entete = logoSz
      ? `<tr><td bgcolor="#111111" align="center" style="background-color:#111111;padding:0;line-height:0;font-size:0"><a href="${_envE(site)}" target="_blank" style="text-decoration:none"><img src="https://www.sandriza.com/assets/marque/nouveau/courriel-entete-noir-anime-${lang}.gif" width="820" height="205" alt="${_envE(marque)}" style="display:block;width:100%;max-width:820px;height:auto;border:0"></a></td></tr>`
        + '<tr><td bgcolor="#C49A6C" style="background-color:#C49A6C;height:3px;line-height:3px;font-size:0;mso-line-height-rule:exactly">&nbsp;</td></tr>'
      : jeu === 'nouveau'
      // (2026-11-22) Le même en-tête que le serveur (lib-courriel.php) : le logo animé sur l'ivoire.
      ? `<tr><td bgcolor="#FAF6EF" align="center" style="background-color:#FAF6EF;padding:0;line-height:0;font-size:0"><a href="${_envE(site)}" target="_blank" style="text-decoration:none"><img src="https://www.sandriza.com/assets/marque/nouveau/courriel-entete-anime-${lang}.gif" width="820" height="205" alt="${_envE(marque)}" style="display:block;width:100%;max-width:820px;height:auto;border:0"></a></td></tr>`
      : gif
      ? `<tr><td bgcolor="${hFrom}" style="background-color:${hFrom};padding:0;line-height:0;font-size:0"><a href="${_envE(site)}" target="_blank" style="text-decoration:none"><img src="${_envE(gifUrl)}" width="720" height="180" alt="${_envE(marque)}" style="display:block;margin:0 auto;width:100%;max-width:720px;height:auto;border:0"></a></td></tr>`
      : `<tr><td${anim ? ' class="elg-hd"' : ''} bgcolor="${hFrom}" align="center" style="background-color:${hFrom};background-image:linear-gradient(135deg,${hFrom} 0%,${hTo} 100%);padding:32px 40px;text-align:center">`
        + `<a href="${_envE(site)}" target="_blank" style="text-decoration:none;color:#FFFFFF"><span style="font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:700;letter-spacing:6px;color:#FFFFFF">${_envE(marque.toUpperCase())}</span></a>`
        + (sous ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${fCol};margin-top:6px">${_envE(sous)}</div>` : '')
        + '</td></tr>';
    // Le pied CLAIR (2026-10-06, « trop sombre ») : le même que sz_enveloppe (lib-courriel.php),
    // indépendant de la couleur du gabarit.
    const lienP = 'color:#1C2541;text-decoration:none;font-weight:bold';
    const liens = [`<a href="${_envE(site)}" style="${lienP}">${lang === 'en' ? 'Visit the shop' : 'Visiter la boutique'}</a>`,
      `<a href="${_envE(site + '#account')}" style="${lienP}">${lang === 'en' ? 'My account' : 'Mon compte'}</a>`];
    if (o.prefs) liens.push(`<a href="${_envE(o.prefs)}" style="color:#6B7080;text-decoration:underline">${lang === 'en' ? 'Email preferences' : 'Mes préférences'}</a>`);
    if (o.desabo) liens.push(`<a href="${_envE(o.desabo)}" style="color:#6B7080;text-decoration:underline">${lang === 'en' ? 'Unsubscribe' : 'Se désabonner'}</a>`);
    const piedTete = logoSz
      ? '<img src="https://www.sandriza.com/assets/marque/nouveau/monogramme-sz.png" width="40" height="48" alt="Sz" style="display:block;margin:0 auto 10px;width:40px;height:48px;border:0">'
        + `<div style="font-family:Georgia,'Times New Roman',serif;font-size:14px;letter-spacing:6px;color:#111111;margin:0 0 8px">${_envE(String(marque).toUpperCase())}</div>`
        + '<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 10px"><tr><td width="40" bgcolor="#C49A6C" style="width:40px;height:1px;line-height:1px;font-size:0;background-color:#C49A6C">&nbsp;</td></tr></table>'
      : `<div style="font-family:Georgia,'Times New Roman',serif;font-size:15px;letter-spacing:5px;color:${jeu === 'nouveau' ? '#111111' : '#1C2541'};margin:0 0 6px">${_envE(String(marque).toUpperCase())}</div>`;
    const piedFond = logoSz ? '#FAF6EF' : '#FAF7F2';
    const pied = `<tr><td bgcolor="${piedFond}" align="center" style="background-color:${piedFond};border-top:1px solid #EFE7DA;padding:${logoSz ? '28px' : '26px'} 40px 24px;text-align:center;font-family:Arial,Helvetica,sans-serif">`
      + piedTete
      + (sous ? `<div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#896237;margin:0 0 12px">${_envE(sous)}</div>` : '')
      + `<p style="margin:0 0 14px;font-size:12px;line-height:1.6">${liens.join(' <span style="color:#6B7080">&nbsp;·&nbsp;</span> ')}</p>`
      + (adr ? `<p style="margin:0 0 4px;font-size:11px;line-height:1.5;color:#6B7080">${_envE(adr)}</p>` : '')
      + `<p style="margin:0;font-size:11px;line-height:1.5;color:#6B7080">© ${new Date().getFullYear()} ${_envE(soc)}</p></td></tr>`;
    return `<!DOCTYPE html><html lang="${lang}" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office"><head>`
      + '<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting">'
      + `<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${_envE(marque)}</title>`
      + '<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->'
      + '<style>body{margin:0;padding:0;background:#FDFCFA;-webkit-text-size-adjust:100%}a{color:#8E2C3C}img{border:0;outline:none}table{border-collapse:collapse}'
      + '@media (max-width:840px){.sz-pad{padding:26px 16px 22px!important}}</style>' + animCss + '</head>'
      + '<body style="margin:0;padding:0;background:#FDFCFA">'
      + `<div style="display:none;max-height:0;max-width:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#FDFCFA;opacity:0">${_envE(apercu)}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>`
      + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FDFCFA" style="background-color:#FDFCFA"><tr><td align="center" style="padding:24px 10px">'
      + '<!--[if mso]><table role="presentation" width="820" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td><![endif]-->'
      + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="max-width:820px;width:100%;background-color:#FFFFFF;border:1px solid #E8E0D4;border-radius:10px;border-collapse:separate;overflow:hidden">'
      + entete
      + `<tr><td class="sz-pad" style="padding:36px 28px 30px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#33384A">${o.corps || ''}</td></tr>`
      + pied
      + '</table>'
      + '<!--[if mso]></td></tr></table><![endif]-->'
      + '</td></tr></table></body></html>';
  };
const _wrap = (bodyHtml, sub, tplKey, opts) => {
    const c = getCfg(); const tpl = _getEmailTemplate(tplKey);
    const fc = (() => { try { return JSON.parse(localStorage.getItem('elg_footer_cfg') || '{}'); } catch { return {}; } })();
    const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    const sous = tpl.headerSubtitle !== undefined ? tpl.headerSubtitle : (fc.tagline || '');
    const o = opts || {};
    return _enveloppe({ corps: bodyHtml, marque: brand, tpl, sousTitre: sous, adresse: fc.address || '', site: siteUrl(),
      societe: c.companyName || brand, lang: o.lang, apercu: o.apercu, prefs: o.prefs,
      garderEmojis: o.garderEmojis || tplKey === 'newsletter',
      desabo: o.desabo || (sub && sub.token ? `${siteUrl()}#unsubscribe?token=${encodeURIComponent(sub.token)}` : null) });
  };
const _biDivider   = `<div style="border-top:2px solid #e0d8d0;margin:36px 0 24px;padding-top:20px;text-align:center"><p style="font-size:11px;color:#686868;letter-spacing:1.5px;text-transform:uppercase;margin:0">EN &nbsp;<strong>English version below</strong>&nbsp; · &nbsp;Version anglaise ci-dessous</p></div>`;
const bilingualHtml     = (fr, en)       => fr + _biDivider + en;
const bilingualSubject     = (fr, en)       => `${fr}  |  ${en}`;
const buildEmail = (bodyHtml, sub, extraVars={}, tplKey='newsletter') => {
    const vars = { firstName:sub?.firstName||'Cher client', email:sub?.email||'', shopUrl:siteUrl()+'#shop', siteUrl:siteUrl(), unsubscribeUrl:sub?`${siteUrl()}#unsubscribe?token=${sub.token}`:'#', year:new Date().getFullYear(), ...extraVars };
    return _wrap(applyVars(bodyHtml, vars), sub, tplKey);
  };
function _tc(o) {
    return '<p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335;text-align:center">' + o.sur + '</p>'
      + '<h1 style="font-family:Georgia,serif;font-size:28px;line-height:1.25;color:#1C2541;margin:0 0 12px;text-align:center">' + o.titre + '</h1>'
      + '<p style="color:#4A4F5C;line-height:1.75;font-size:15px;margin:0 auto 24px;max-width:520px;text-align:center">' + o.intro + '</p>'
      + (o.milieu || '')
      + '<div style="text-align:center;margin:26px 0 18px"><a href="' + o.lien + '" style="background:' + (o.fond || '#1C2541') + ';color:#ffffff;padding:15px 38px;text-decoration:none;border-radius:999px;font-weight:600;font-size:15px;display:inline-block">' + o.bouton + '</a></div>'
      + (o.note ? '<p style="color:#6B7080;line-height:1.65;font-size:12.5px;margin:0 auto;max-width:520px;text-align:center">' + o.note + '</p>' : '');
  }
function _tcCode(code, sous) {
    return '<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 8px"><tr><td style="background-color:#1C2541;border-radius:12px;padding:16px 34px;font-family:Consolas,Menlo,monospace;font-size:24px;font-weight:700;letter-spacing:4px;color:#D9C7A3;text-align:center">' + code + '</td></tr></table>'
      + (sous ? '<p style="color:#6B7080;font-size:12.5px;margin:0 0 8px;text-align:center">' + sous + '</p>' : '');
  }
const _tcPanier = (total) => '{{panier}}<div style="border-top:1px solid #EFEAE4;padding-top:14px;margin:0 0 4px;text-align:right;font-size:15px;color:#1C2541">' + total + ' <strong>{{panierTotal}}</strong></div>';
const TPL = {
    // Les trois modèles de départ (2026-10-06) — le corps est rendu depuis leurs blocs à l'appel.
    editorial: { name:'Éditorial — photo et produits', subject:'Nos nouveautés sont arrivées', get body() { return _b2h(TPL_BLOCKS.editorial); } },
    lookbook:  { name:'Lookbook — trois tenues', subject:'Trois façons de la porter', get body() { return _b2h(TPL_BLOCKS.lookbook); } },
    eclair:    { name:'Offre éclair — rabais et pièces soldées', subject:'-25 % jusqu’à dimanche', get body() { return _b2h(TPL_BLOCKS.eclair); } },
    welcome: { name:'Bienvenue', subject:bilingualSubject(`Bienvenue chez ${_defBrand()}, {{firstName}}`, `Welcome to ${_defBrand()}, {{firstName}}`),
      body:bilingualHtml(_tc({ sur:'Bienvenue', titre:'Heureux de vous compter parmi nous', intro:`Vous découvrirez nos nouveautés et nos ventes privées en premier, une fois par semaine au plus. Pour commencer, voici ce qui vient d’arriver.`, bouton:'Découvrir les nouveautés', lien:'{{shopUrl}}', note:'Une question sur une taille ou une coupe ? Écrivez-nous : nous répondons personnellement.' }), _tc({ sur:'Welcome', titre:'We are glad to have you with us', intro:`You will discover our new arrivals and private sales first, once a week at most. To begin, here is what just arrived.`, bouton:'Discover the new arrivals', lien:'{{shopUrl}}', note:'A question about a size or a fit? Write to us: we answer personally.' })) },
    promo: { name:'Promotion et soldes', subject:bilingualSubject(`{{discountPercent}} % de rabais : {{promoTitle}}`, `{{discountPercent}}% off: {{promoTitle}}`),
      body:bilingualHtml(_tc({ sur:'Offre de la maison', titre:'{{promoTitle}}', intro:'{{promoDescription}}', milieu:_tcCode('{{promoCode}}', '{{discountPercent}} % de rabais · jusqu’au {{expiryDate}}'), bouton:'Profiter de l’offre', lien:'{{shopUrl}}', fond:'#9B2335', note:'Entrez le code dans le champ « Code promo » au paiement.' }), _tc({ sur:'A house offer', titre:'{{promoTitle}}', intro:'{{promoDescription}}', milieu:_tcCode('{{promoCode}}', '{{discountPercent}}% off · until {{expiryDate}}'), bouton:'Enjoy the offer', lien:'{{shopUrl}}', fond:'#9B2335', note:'Enter the code in the “Promo code” field at checkout.' })) },
    /* (2026-11-26, revue des courriels) Réécrit : plus de prix inventés (« Robes dès 89,99 $ »), plus d'émoji dans le
       sujet (il partait tel quel avec une campagne), la charte (bleu nuit, surtitre bordeaux, un seul bouton). */
    newcollection: { name:'Nouvelle collection', subject:bilingualSubject("{{collectionName}} : la nouvelle collection est arrivée", "{{collectionName}}: the new collection is here"),
      body:bilingualHtml(`<p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335;text-align:center">Nouvelle collection</p>
<h1 style="font-family:Georgia,serif;font-size:30px;line-height:1.2;color:#1C2541;margin:0 0 8px;text-align:center">{{collectionName}}</h1>
<p style="color:#4A4F5C;line-height:1.8;font-size:15px;margin:0 auto 26px;max-width:520px;text-align:center">{{collectionDescription}}</p>
<div style="text-align:center;margin:0 0 22px">
  <a href="{{shopUrl}}" style="background:#1C2541;color:#ffffff;padding:15px 38px;text-decoration:none;border-radius:999px;font-weight:600;font-size:15px;display:inline-block">Découvrir la collection</a>
</div>
<p style="color:#6B7080;line-height:1.7;font-size:12.5px;margin:0;text-align:center">Les premières pièces partent souvent vite : les tailles sont en quantités limitées.</p>`, `<p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335;text-align:center">New collection</p>
<h1 style="font-family:Georgia,serif;font-size:30px;line-height:1.2;color:#1C2541;margin:0 0 8px;text-align:center">{{collectionName}}</h1>
<p style="color:#4A4F5C;line-height:1.8;font-size:15px;margin:0 auto 26px;max-width:520px;text-align:center">{{collectionDescription}}</p>
<div style="text-align:center;margin:0 0 22px">
  <a href="{{shopUrl}}" style="background:#1C2541;color:#ffffff;padding:15px 38px;text-decoration:none;border-radius:999px;font-weight:600;font-size:15px;display:inline-block">Discover the collection</a>
</div>
<p style="color:#6B7080;line-height:1.7;font-size:12.5px;margin:0;text-align:center">The first pieces often go quickly: sizes are available in limited quantities.</p>`) },
    promoCode: { name:'Code promo personnel', subject:bilingualSubject(`{{firstName}}, {{discountPercent}} % rien que pour vous`, `{{firstName}}, {{discountPercent}}% just for you`),
      body:bilingualHtml(_tc({ sur:'Rien que pour vous', titre:'{{discountPercent}} % sur votre prochaine commande', intro:'Un code à votre nom, pour vous faire plaisir. Il vaut sur toute la boutique, sauf mention contraire sur la fiche.', milieu:_tcCode('{{promoCode}}', 'Jusqu’au {{expiryDate}} · une commande'), bouton:'Utiliser mon code', lien:'{{shopUrl}}', fond:'#9B2335' }), _tc({ sur:'Just for you', titre:'{{discountPercent}}% off your next order', intro:'A code in your name, to treat yourself. It applies across the shop, unless a product page says otherwise.', milieu:_tcCode('{{promoCode}}', 'Until {{expiryDate}} · one order'), bouton:'Use my code', lien:'{{shopUrl}}', fond:'#9B2335' })) },
    cartSeq1: { name:'Panier 1/3 — Votre sélection vous attend (1 h)', subject:bilingualSubject(`{{firstName}}, votre sélection vous attend`, `{{firstName}}, your selection is waiting`),
      body:bilingualHtml(_tc({ sur:'Votre panier', titre:'Vous avez laissé quelque chose de beau', intro:'Votre sélection est là où vous l’avez laissée. Il ne reste qu’à la finaliser.', milieu:_tcPanier('Total :'), bouton:'Retrouver mon panier', lien:'{{lienPanier}}', note:'Une hésitation sur une taille ? Écrivez-nous : nous vous répondons personnellement.' }), _tc({ sur:'Your cart', titre:'You left something beautiful behind', intro:'Your selection is right where you left it. All that is left is to complete it.', milieu:_tcPanier('Total:'), bouton:'Back to my cart', lien:'{{lienPanier}}', note:'Unsure about a size? Write to us: we answer personally.' })) },
    cartSeq2: { name:'Panier 2/3 — Ce qu’on en dit (24 h)', subject:bilingualSubject(`« {{premierProduit}} » vous attend toujours`, `“{{premierProduit}}” is still waiting for you`),
      body:bilingualHtml(_tc({ sur:'Votre sélection', titre:'Ce qu’on en dit', intro:'Pour vous aider à vous décider, voici votre sélection et ce que d’autres en ont pensé.', milieu:'{{panier}}{{avisClients}}', bouton:'Finaliser ma commande', lien:'{{lienPanier}}' }), _tc({ sur:'Your selection', titre:'What others say', intro:'To help you decide, here is your selection and what others thought of it.', milieu:'{{panier}}{{avisClients}}', bouton:'Complete my order', lien:'{{lienPanier}}' })) },
    cartSeq3: { name:'Panier 3/3 — Un coup de pouce, 10 % (72 h)', subject:bilingualSubject(`{{firstName}}, 10 % pour finaliser votre panier`, `{{firstName}}, 10% to complete your cart`),
      body:bilingualHtml(_tc({ sur:'Un coup de pouce', titre:'10 % pour finaliser votre sélection', intro:'Votre sélection vous attend encore. Pour vous décider, voici un code valable sur cette commande.', milieu:'{{panier}}' + _tcCode('{{codeRelance}}', 'À saisir au paiement · une commande'), bouton:'Utiliser mon code', lien:'{{lienPanier}}', fond:'#9B2335' }), _tc({ sur:'A little nudge', titre:'10% to complete your selection', intro:'Your selection is still waiting. To help you decide, here is a code for this order.', milieu:'{{panier}}' + _tcCode('{{codeRelance}}', 'Enter it at checkout · one order'), bouton:'Use my code', lien:'{{lienPanier}}', fond:'#9B2335' })) },
    cartReminder: { name:'Panier — Rappel doux', subject:bilingualSubject(`{{firstName}}, vous avez oublié quelque chose`, `{{firstName}}, you left something behind`),
      body:bilingualHtml(_tc({ sur:'Votre panier', titre:'Votre sélection vous attend', intro:'Vous avez laissé {{panierNb}} pièce(s) dans votre panier. Elles n’attendent que vous.', milieu:_tcPanier('Total :'), bouton:'Reprendre ma commande', lien:'{{lienPanier}}', note:'Retours simples depuis votre compte · Nous répondons à vos questions' }), _tc({ sur:'Your cart', titre:'Your selection is waiting', intro:'You left {{panierNb}} piece(s) in your cart. They are waiting just for you.', milieu:_tcPanier('Total:'), bouton:'Resume my order', lien:'{{lienPanier}}', note:'Easy returns from your account · We answer your questions' })) },
    cartScarcity: { name:'Panier — Pièces en quantités limitées', subject:bilingualSubject(`« {{premierProduit}} » est toujours dans votre panier`, `“{{premierProduit}}” is still in your cart`),
      body:bilingualHtml(_tc({ sur:'Quantités limitées', titre:'Elle est toujours là, pour l’instant', intro:'Nos pièces sont produites en petites séries : une taille peut partir sans prévenir. Votre sélection, elle, vous attend.', milieu:'{{panier}}', bouton:'Finaliser ma commande', lien:'{{lienPanier}}' }), _tc({ sur:'Limited quantities', titre:'Still here, for now', intro:'Our pieces are made in small runs: a size can go without warning. Your selection is still waiting for you.', milieu:'{{panier}}', bouton:'Complete my order', lien:'{{lienPanier}}' })) },
    cartHelp: { name:'Panier — Une hésitation ?', subject:bilingualSubject(`Une hésitation sur la taille, {{firstName}} ?`, `Unsure about the size, {{firstName}}?`),
      body:bilingualHtml(_tc({ sur:'Nous sommes là', titre:'Trouvons la bonne taille ensemble', intro:'Notre guide des tailles donne les mesures de chaque pièce. Et si un doute reste, écrivez-nous : nous vous répondons personnellement.', milieu:'{{panier}}<p style="text-align:center;margin:8px 0 0"><a href="https://www.sandriza.com/#tailles" style="color:#1C2541;font-weight:600;text-decoration:underline">Voir le guide des tailles</a></p>', bouton:'Retrouver mon panier', lien:'{{lienPanier}}', note:'Un retour reste simple depuis votre compte, si la taille ne convient pas.' }), _tc({ sur:'We are here', titre:'Let us find the right size together', intro:'Our size guide gives the measurements of every piece. And if a doubt remains, write to us: we answer personally.', milieu:'{{panier}}<p style="text-align:center;margin:8px 0 0"><a href="https://www.sandriza.com/#tailles" style="color:#1C2541;font-weight:600;text-decoration:underline">See the size guide</a></p>', bouton:'Back to my cart', lien:'{{lienPanier}}', note:'A return stays simple from your account, if the size is not right.' })) },
    cartLast: { name:'Panier — Dernier rappel', subject:bilingualSubject(`Un dernier mot sur votre sélection, {{firstName}}`, `One last word about your selection, {{firstName}}`),
      body:bilingualHtml(_tc({ sur:'Dernier rappel', titre:'Votre sélection vous attend encore', intro:'C’est notre dernier rappel : nous ne vous écrirons plus à propos de ce panier. Vos pièces restent disponibles tant que le stock le permet.', milieu:_tcPanier('Total :'), bouton:'Finaliser ma commande', lien:'{{lienPanier}}' }), _tc({ sur:'Last reminder', titre:'Your selection is still waiting', intro:'This is our last reminder: we will not write to you about this cart again. Your pieces remain available while stock lasts.', milieu:_tcPanier('Total:'), bouton:'Complete my order', lien:'{{lienPanier}}' })) }
  };
const createCamp = data => { const d = { ...data }; _CAMP_SERVEUR.forEach((k) => delete d[k]); const c=[...getCamps(),{id:nid('camp'),createdAt:new Date().toISOString(),...d,status:'draft',sentAt:null,stats:{total:0,sent:0,failed:0}}]; putCamps(c); const n = c.at(-1); n._verdict = _campPousser(n); return n; };
const updateCamp = (id,data) => { const c=getCamps(),i=c.findIndex(x=>x.id===id); if(i<0)return null; const d = { ...data }; _CAMP_SERVEUR.forEach((k) => delete d[k]); c[i]={...c[i],...d}; putCamps(c); const v = _campPousser(c[i]); return Object.assign({}, c[i], { _verdict: v }); };
const delCamp   = id => { const c=getCamps().find(x=>x.id===id); if (c && c.status === 'sending') return Promise.resolve({ ok: false, error: 'en_envoi' });
    const v = (typeof TursoDB!=='undefined' && TursoDB.marketing) ? TursoDB.marketing('camp_supprimer', { id }) : Promise.resolve({ ok: false });
    return v.then((r) => { if (r.ok) { if(c && TursoDB.deleteInlineImages) TursoDB.deleteInlineImages(c.htmlBody||''); putCamps(getCamps().filter(x=>x.id!==id)); } return r; }); };
const _CAMP_VARS_CODE = /\{\{\s*(promoCode|discountPercent|expiryDate)\s*\}\}/;
const _campOffreNorm = (o) => {
    o = o || {};
    const mode = ['aucun', 'coupon', 'auto'].indexOf(o.mode) >= 0 ? o.mode : 'aucun';
    const type = ['percent', 'fixed', 'freeshipping'].indexOf(o.type) >= 0 ? o.type : 'percent';
    const valeur = type === 'freeshipping' ? 0 : Math.max(0, parseFloat(o.valeur) || 0);
    const jours = Math.min(365, Math.max(1, parseInt(o.jours, 10) || 14));
    return { mode, couponId: String(o.couponId || ''), type, valeur, jours,
      code: String(o.code || '') };
  };
const _campCodeDe = (nom) => {
    const base = String(nom || 'CAMPAGNE').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toUpperCase().replace(/[^A-Z0-9]+/g, '').slice(0, 10) || 'CAMPAGNE';
    const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suf = ''; for (let i = 0; i < 4; i++) suf += a[Math.floor(Math.random() * a.length)];
    return base + '-' + suf;
  };
const _campJourLisible = (iso) => {
    if (!iso) return '';
    try { return new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return String(iso); }
  };
const _campOffreVars = async (camp) => {
    const o = _campOffreNorm(camp && camp.offre);
    if (o.mode === 'aucun' || typeof Promo === 'undefined' || !Promo.getCoupons) return { ok: true, vars: {} };
    let cp = null;
    if (o.couponId) cp = Promo.getCoupons().find((c) => c.id === o.couponId) || null;
    if (o.mode === 'coupon' && !cp) return { ok: false, erreur: 'Le coupon choisi pour cette campagne n’existe plus. Choisissez-en un autre avant d’envoyer.' };
    if (o.mode === 'auto' && !cp) {
      if (o.type !== 'freeshipping' && !(o.valeur > 0)) return { ok: false, erreur: 'Le code automatique de cette campagne n’a pas de valeur de rabais.' };
      const fin = new Date(Date.now() + o.jours * 86400000).toISOString().slice(0, 10);
      let r = null;
      for (let essai = 0; essai < 4; essai++) {
        r = await Promo._couponEcrire('', { code: _campCodeDe(camp.name), nom: 'Campagne — ' + (camp.name || ''),
          type: o.type, valeur: o.valeur, minimum: 0, maximum: '', debut: new Date().toISOString().slice(0, 10),
          fin, parClient: true, cumulSolde: false, actif: true });
        if (!r || r.motif !== 'doublon') break;
      }
      if (!r || !r.ok) return { ok: false, erreur: 'Le code promo de la campagne n’a pas pu être créé'
        + (r && r.motif === 'droit' ? ' : votre rôle ne permet pas de créer des coupons.' : (r && r.motif === 'nuage' ? ' : le serveur a refusé l’enregistrement.' : '.')) };
      cp = Promo.getCoupons().find((c) => c.id === r.id) || null;
      if (!cp) return { ok: false, erreur: 'Le code promo créé est introuvable. Réessayez.' };
      // Le code est retenu sur la campagne : un second envoi (test puis réel) réutilise le MÊME coupon.
      updateCamp(camp.id, { offre: { ...o, couponId: cp.id, code: cp.code } });
    }
    if (!cp) return { ok: true, vars: {} };
    return { ok: true, vars: {
      promoCode: cp.code,
      discountPercent: cp.type === 'percent' ? String(cp.value) : '',
      expiryDate: _campJourLisible(cp.endDate),
    } };
  };
const sendCampaign = async (id, onStatus) => {
    await _campsRelire();   // l'état du SERVEUR, pas la copie du poste
    const camp = getCamps().find(c=>c.id===id);
    if (!camp) throw new Error('Campagne introuvable.');
    if (camp.status==='sent') throw new Error('Cette campagne a déjà été envoyée.');
    // (2026-10-19, lot M) « En envoi » aussi : un second clic, un second poste ne relancent rien.
    if (camp.status==='sending') throw new Error('Cette campagne est déjà en cours d’envoi.');
    const cfg = getCfg();
    const channel = camp.channel || 'email';
    const doEmail = channel==='email' || channel==='both';
    const doSms   = channel==='sms'   || channel==='both';
    /* ⚠ LE POINT OÙ LE CONSENTEMENT SE JOUE. On part des abonnées ACTIVES et
       le segment ne fait que rétrécir cette liste — voir la garde en tête de
       la section des segments. Ne jamais remplacer ce point de départ par une
       requête sur les commandes ou les comptes clients. */
    let subs = _segmentAppliquer(getSubs().filter(s=>s.status==='active'), camp.segment);
    // ⚠ Segment introuvable (supprimé depuis) : on REFUSE l'envoi. Retomber
    // sur « tous les abonnés » enverrait à toute la liste une campagne écrite
    // pour quelques dizaines de personnes — la pire des issues silencieuses.
    if (subs === null) throw new Error('Le segment de cette campagne n’existe plus. Choisissez-en un autre avant d’envoyer.');
    const smsList = doSms ? _smsRecipients() : [];
    if (doSms && !(camp.smsBody||'').trim()) throw new Error('Le message texte (SMS) est vide.');
    if (doEmail && !subs.length && !doSms) throw new Error('Aucun abonné actif dans ce segment.');
    if (doSms && !smsList.length && !doEmail) throw new Error('Aucun client avec consentement SMS et téléphone valide.');
    const total = (doEmail?subs.length:0) + (doSms?smsList.length:0);
    if (!total) throw new Error('Aucun destinataire.');
    /* ⚠ (2026-10-25, audit) LE MODE TEST NE DÉPEND QUE DE LA CASE. Avant, il exigeait AUSSI un courriel de test :
       case cochée sans courriel = envoi RÉEL à toute la liste ; et une campagne SMS en mode test partait en VRAIS SMS
       aux clientes (camp_lancer), alors que la fenêtre disait « les SMS ne partent pas ». Sa décision : en mode test,
       UN SMS à SON téléphone de test (cfg.testTel), jamais aux clients ; rien sans adresse ou téléphone de test. */
    const testMode = !!cfg.testMode;
    if (testMode && doEmail && !cfg.testEmail) throw new Error('Mode test : saisissez d’abord le courriel de test (Infolettre › Configuration). Rien n’est envoyé aux abonnés.');
    if (testMode && doSms && !cfg.testTel) throw new Error('Mode test : saisissez d’abord votre téléphone de test (Infolettre › Configuration). Aucun SMS n’est envoyé aux clients.');
    // Le code promo AVANT le premier envoi : refusé ou absent alors que le courriel l'emploie → rien ne part.
    const offre = await _campOffreVars(camp);
    if (!offre.ok) throw new Error(offre.erreur);
    const ov = offre.vars;
    if (_CAMP_VARS_CODE.test((camp.subject || '') + (camp.htmlBody || '') + (camp.smsBody || '')) && !ov.promoCode) {
      throw new Error('Ce message contient un code promo ({{promoCode}}), mais aucun code n’est rattaché à la campagne. Ouvrez la campagne et choisissez « Créer un code automatiquement » ou un coupon existant.');
    }
    // ── MODE TEST : un courriel et/ou un SMS, à SES coordonnées de test seulement ; la campagne reste un brouillon. ──
    // ⚠ Ce bloc RETOURNE toujours : en mode test, on n'atteint JAMAIS camp_lancer (l'envoi réel du serveur).
    if (testMode) {
      let n = 0;
      const logs = getLogs().slice();
      if (doEmail) {
        await apiSend(cfg.testEmail,`[TEST] ${applyVars(camp.subject,{firstName:'Test',...ov})}`,buildEmail(camp.htmlBody,{token:'essai',firstName:'Test',email:cfg.testEmail},{firstName:'Test',...ov}));
        logs.push({id:nid('log'),type:'campaign',campId:id,campName:camp.name,email:cfg.testEmail,status:'sent',testMode:true,sentAt:new Date().toISOString()});
        n++;
      }
      if (doSms) {
        await apiSendSMS(cfg.testTel, '[TEST] ' + applyVars(camp.smsBody || '', { firstName:'Test', ...ov }));
        logs.push({id:nid('log'),type:'campaign',campId:id,campName:camp.name,email:'SMS ' + cfg.testTel,status:'sent',testMode:true,sentAt:new Date().toISOString()});
        n++;
      }
      putLogs(logs); _pushLogs(logs);
      return { sent: n, failed: 0, test: true };
    }
    /* ── L'ENVOI RÉEL EST CONFIÉ AU SERVEUR (2026-10-19, lot M) ──────────────────────────────────────────
       La fenêtre rend le message UNE fois, avec trois marques que le serveur remplit pour chaque personne
       ({{__prenom}}, {{__courriel}}, {{__jeton}}), puis LANCE : le serveur fait passer la campagne de
       « brouillon » à « en envoi » (refus 409 si ce n'est plus un brouillon), revérifie les destinataires
       (abonnement actif, aucun désabonnement), et sert la file par paquets (cron-envoi-campagnes.php, et
       « camp_traiter » tant que cette fenêtre suit). Fermer la fenêtre n'interrompt plus rien. */
    const _M = { token:'{{__jeton}}', firstName:'{{__prenom}}', email:'{{__courriel}}' };
    const lance = await TursoDB.marketing('camp_lancer', { id, canal: channel,
      sujet: doEmail ? applyVars(camp.subject, { firstName:'{{__prenom}}', ...ov }) : '',
      html: doEmail ? buildEmail(camp.htmlBody, _M, ov) : '',
      sms: doSms ? applyVars(camp.smsBody || '', { firstName:'{{__prenom}}', ...ov }) : '',
      destIds: doEmail ? subs.map((s) => s.id) : [] });
    if (!lance.ok) {
      await _campsRelire();
      throw new Error({ deja_envoyee: 'Cette campagne a déjà été envoyée.', en_envoi: 'Cette campagne est déjà en cours d’envoi.',
        aucun_destinataire: 'Aucun destinataire (abonnement actif ou consentement SMS) après vérification par le serveur.',
        lecture_seule: 'Action non permise (lecture seule).' }[lance.error] || ('Le serveur a refusé le lancement : ' + (lance.error || 'échec') + '.'));
    }
    _campLocal({ ...camp, status: 'sending' });
    onStatus?.(`Envoi lancé au serveur — ${lance.total} destinataire(s)…`);
    return _campSuivre(id, onStatus);
  };
const _campSuivre = async (id, onStatus, maxMs = 15 * 60000) => {
    const t0 = Date.now(); let e = null;
    while (Date.now() - t0 < maxMs) {
      await TursoDB.marketing('camp_traiter', {});
      e = await TursoDB.marketing('camp_etat', { id });
      if (!e || !e.ok) break;
      const c = e.compte || {};
      const pause = (e.pauseJusqua || 0) * 1000 > Date.now();
      onStatus?.(`${(c.envoye || 0) + (c.echec || 0)}/${(c.total || 0) - (c.ignore || 0)} traités` + (pause ? ' — pause demandée par le fournisseur, reprise automatique' : '') + '…');
      if (e.statut !== 'sending') break;
      await new Promise((r) => setTimeout(r, pause ? 5000 : 1200));
    }
    await _campsRelire();
    const c = (e && e.compte) || {};
    return { sent: c.envoye || 0, failed: c.echec || 0, enCours: !!(e && e.statut === 'sending') };
  };
const renvoyerEchecs = async (id, onStatus, maxMs) => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    const r = await TursoDB.marketing('camp_renvoyer_echecs', { id });
    if (!r.ok) return { ok: false, motif: 'refus', detail: r.error || '' };
    if (!r.remis) return { ok: true, remis: 0, sent: 0, failed: 0 };
    const s = await _campSuivre(id, onStatus, maxMs > 0 ? maxMs : undefined);
    return Object.assign({ ok: true, remis: r.remis }, s);
  };
const createChain = data => { const c=[...getChains(),{id:nid('chain'),status:'active',createdAt:new Date().toISOString(),steps:[],...data}]; putChains(c); return c.at(-1); };
const updateChain = (id,data) => { const c=getChains(),i=c.findIndex(x=>x.id===id); if(i<0)return null; c[i]={...c[i],...data}; putChains(c); return c[i]; };
const delChain   = id => { const p=putChains(getChains().filter(c=>c.id!==id)); putEnroll(getEnroll().filter(e=>e.chainId!==id));
    if (typeof TursoDB!=='undefined' && TursoDB.marketing) TursoDB.marketing('enroll_retirer_chaine', { chainId: id }).then((r) => { if (!r.ok) _logEchec('enroll_retirer_chaine')(r.error); });
    return p; };
const processPending = async onStatus => {
    if (!canSend('chains')) { const e = new Error('Les envois des chaînes sont suspendus (Contrôles d’envoi).'); e.motif = 'envois_suspendus'; throw e; }
    const r = await TursoDB.marketing('chaines_traiter', {});
    if (r.occupe) { const e = new Error('Un traitement des chaînes est déjà en cours sur le serveur. Réessayez dans quelques minutes.'); e.motif = 'occupe'; throw e; }
    if (r.suspendu) { const e = new Error('Les envois des chaînes sont suspendus (Contrôles d’envoi).'); e.motif = 'envois_suspendus'; throw e; }
    if (!r.ok) throw new Error('Le serveur a refusé le traitement : ' + (r.error || 'échec') + '.');
    onStatus?.(`${r.processed || 0} étape(s) traitée(s)…`);
    try { if (TursoDB.syncAndReconcileList) await TursoDB.syncAndReconcileList(KEYS.enroll, 'nl_enroll'); } catch (e) {}
    return { processed: r.processed || 0, sent: r.sent || 0, failed: r.failed || 0, dejaServies: r.dejaServies || 0 };
  };
const _abonnesDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const SRC = { footer: 'Pied de page', checkout: 'Commande', admin: 'Ajouté à la main', import: 'Import' };
    const all = getSubs().sort((a, b) => new Date(b.subscribedAt) - new Date(a.subscribedAt));
    return {
      peutModifier: _can('newsletter:edit'),
      actifs: all.filter((s) => s.status === 'active').length,
      desabonnes: all.filter((s) => s.status !== 'active').length,
      abonnes: all.map((s) => ({
        id: s.id, courriel: s.email || '', prenom: s.firstName || '',
        source: s.source || '', sourceLibelle: SRC[s.source] || s.source || '',
        date: s.subscribedAt ? new Date(s.subscribedAt).toLocaleDateString('fr-CA') : '',
        actif: s.status === 'active',
        retireLe: s.unsubscribedAt ? new Date(s.unsubscribedAt).toLocaleDateString('fr-CA') : '',
      })),
    };
  };
const _abonneAjouterCoeur = async (courriel, prenom) => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    const r = subscribe(String(courriel || ''), String(prenom || ''), 'admin');
    if (!r.ok) return { ok: false, motif: 'refus', detail: r.error || '' };
    // Le VERDICT du serveur, attendu : une personne qui s'est retirée elle-même ne se réabonne pas par nous.
    const v = r.serveur ? await r.serveur : { ok: true };
    if (!v.ok) {
      try { if (TursoDB.syncAndReconcileList) await TursoDB.syncAndReconcileList(KEYS.subs, 'nl_subs'); } catch (e) {}
      return { ok: false, motif: v.error === 'desabonne_par_la_personne' ? 'desabonne_par_la_personne' : 'echec',
        detail: v.error === 'desabonne_par_la_personne' ? 'Cette personne s’est désabonnée elle-même : seule elle peut se réabonner (formulaire de la boutique).' : 'le serveur n’a pas pris l’inscription' };
    }
    return { ok: true, courriel: String(courriel || '').trim(), reactive: !!r.resubscribed };
  };
const _abonneBasculerCoeur = async (id, actif) => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    const l = getSubs();
    const s = l.find((x) => x.id === String(id || ''));
    if (!s) return { ok: false, motif: 'introuvable' };
    // (2026-10-19, lot M) L'entrée seule, au serveur (nl_abonne_statut) ; le miroir n'est changé qu'APRÈS.
    const v = await TursoDB.marketing('nl_abonne_statut', { id: s.id, actif: !!actif });
    if (!v.ok) return { ok: false, motif: v.error === 'desabonne_par_la_personne' ? 'desabonne_par_la_personne' : 'echec',
      detail: v.error === 'desabonne_par_la_personne' ? 'Cette personne s’est désabonnée elle-même : seule elle peut se réabonner.' : 'le serveur n’a pas pris la modification' };
    s.status = actif ? 'active' : 'unsubscribed';
    if (!actif) s.unsubscribedAt = new Date().toISOString(); else s.unsubscribedAt = null;
    putSubs(l);
    return { ok: true, courriel: s.email || '', actif: !!actif };
  };
const _abonneSupprimerCoeur = async (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    const s = getSubs().find((x) => x.id === String(id || ''));
    if (!s) return { ok: false, motif: 'introuvable' };
    const nuage = await TursoDB.configListRemove('nl_subs', s.id);
    if (!nuage) return { ok: false, motif: 'echec', detail: 'le serveur n’a pas retiré l’abonné' };
    putSubs(getSubs().filter((x) => x.id !== s.id));
    return { ok: true, courriel: s.email || '' };
  };
const _abonnesImporterCoeur = async (texte) => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    const lignes = String(texte || '').split(String.fromCharCode(10))
      .map((l) => l.trim()).filter(Boolean);
    if (!lignes.length) return { ok: false, motif: 'vide' };
    const r = await TursoDB.marketing('nl_importer', { lignes: lignes.map((l) => { const p = l.split(',').map((x) => x.trim()); return { email: p[0] || '', prenom: p[1] || '' }; }) });
    if (!r.ok) return { ok: false, motif: 'echec', detail: r.error || '' };
    try { if (TursoDB.syncAndReconcileList) await TursoDB.syncAndReconcileList(KEYS.subs, 'nl_subs'); } catch (e) {}
    return { ok: true, lues: r.lues || lignes.length, ajoutes: r.ajoutes || 0, deja: r.deja || 0, refuses: r.refuses || 0, refusesDesabonnes: r.refusesDesabonnes || 0 };
  };
const getSegments = () => { try { return JSON.parse(localStorage.getItem(KEYS.segments)) || []; } catch (e) { return []; } };
const putSegments = (s) => {
    const str = JSON.stringify(s);
    localStorage.setItem(KEYS.segments, str);
    return TursoDB.setConfig('nl_segments', str);
  };
const SEG_CHAMPS = {
    totalDepense:      { nom: 'Total dépensé', type: 'nombre', unite: '$', ops: ['gte', 'lte'] },
    nbCommandes:       { nom: 'Nombre de commandes', type: 'nombre', unite: '', ops: ['gte', 'lte'] },
    joursDepuisAchat:  { nom: 'Dernier achat il y a', type: 'nombre', unite: 'jours', ops: ['lte', 'gte'] },
    categorie:         { nom: 'A acheté dans la catégorie', type: 'categorie', ops: ['eq', 'neq'] },
    province:          { nom: 'Province', type: 'texte', ops: ['eq', 'neq'] },
    ville:             { nom: 'Ville', type: 'texte', ops: ['eq', 'contient'] },
    segmentCalcule:    { nom: 'Segment automatique', type: 'segauto', ops: ['eq', 'neq'] },
    consentementSms:   { nom: 'Consentement SMS', type: 'booleen', ops: ['eq'] },
    // Inscrite par la page « Liste VIP » du prélancement (source 'vip', ou abonnée
    // déjà existante marquée vip:true en s'y inscrivant).
    listeVip:          { nom: 'Inscrite à la liste VIP', type: 'booleen', ops: ['eq'] },
  };
const SEG_OPS = { gte: 'au moins', lte: 'au plus', eq: 'est', neq: 'n’est pas', contient: 'contient' };
const SEG_AUTO = { prospect: 'Prospect (aucun achat)', nouveau: 'Nouveau (1 commande)',
    regulier: 'Régulier (2 à 4 commandes)', vip: 'VIP (5+ commandes ou 500 $+)',
    inactif: 'Inactif (aucun achat depuis 90 j)' };
const _profilsParCourriel = () => {
    const par = {};
    let commandes = [];
    try { commandes = DB.getOrders() || []; } catch (e) { commandes = []; }
    /* ⚠ LA CATÉGORIE N'EST PAS DANS LA COMMANDE. Un article de commande porte
       `productId, name, size, color, price, quantity, subtotal` — et rien
       d'autre (cart.js). Chercher `i.category` aurait donné un critère qui ne
       trouve JAMAIS personne, sans erreur ni message : le pire des défauts.
       On passe donc par le produit, avec un index bâti UNE fois. */
    const catDeProduit = {};
    try {
      (DB.getProducts() || []).forEach((p) => {
        if (p && p.id) catDeProduit[p.id] = String(p.category || '').trim().toLowerCase();
      });
    } catch (e) { /* catalogue illisible : le critère de catégorie ne dira rien */ }
    const maintenant = Date.now();
    commandes.forEach((o) => {
      const em = String((o.shipping && o.shipping.email) || '').trim().toLowerCase();
      if (!em) return;
      const p = par[em] || (par[em] = { nb: 0, total: 0, dernier: null,
        categories: {}, ville: '', province: '' });
      p.nb += 1;
      p.total += (o.total || 0);
      const d = o.createdAt ? new Date(o.createdAt).getTime() : 0;
      if (d && (!p.dernier || d > p.dernier)) {
        p.dernier = d;
        const ad = (o.shipping && o.shipping.address) || {};
        p.ville = String(ad.city || '');
        p.province = String(ad.province || '');
      }
      (o.items || []).forEach((i) => {
        const c = catDeProduit[i.productId];
        if (c) p.categories[c] = true;
      });
    });
    Object.keys(par).forEach((em) => {
      const p = par[em];
      p.total = parseFloat(p.total.toFixed(2));
      p.jours = p.dernier ? Math.floor((maintenant - p.dernier) / 86400000) : null;
      // ⚠ MÊME ARBRE QUE analytics.js, dans le MÊME ordre : le premier test qui
      // passe gagne, et « inactif » vient AVANT « vip » — une ancienne VIP qui
      // n'a rien acheté depuis 90 jours est inactive, pas VIP.
      p.auto = p.nb === 0 ? 'prospect'
        : (p.jours != null && p.jours > 90) ? 'inactif'
        : (p.total >= 500 || p.nb >= 5) ? 'vip'
        : p.nb >= 2 ? 'regulier' : 'nouveau';
    });
    return par;
  };
const _PROFIL_VIDE = { nb: 0, total: 0, jours: null, categories: {}, ville: '', province: '', auto: 'prospect' };
const _critereTient = (c, sub, profil) => {
    const op = c.op || 'eq';
    const val = c.valeur;
    const nombre = (x) => (typeof x === 'number' && isFinite(x)) ? x : parseFloat(x) || 0;
    switch (c.champ) {
      case 'totalDepense':
        return op === 'gte' ? profil.total >= nombre(val) : profil.total <= nombre(val);
      case 'nbCommandes':
        return op === 'gte' ? profil.nb >= nombre(val) : profil.nb <= nombre(val);
      case 'joursDepuisAchat':
        // ⚠ Jamais acheté = AUCUN dernier achat : ni « il y a moins de 30 j »
        // (faux), ni « il y a plus de 180 j » (une date qui n'existe pas ne
        // peut pas être ancienne). Les deux sens répondent donc NON.
        if (profil.jours == null) return false;
        return op === 'lte' ? profil.jours <= nombre(val) : profil.jours >= nombre(val);
      case 'categorie': {
        const a = !!profil.categories[String(val || '').trim().toLowerCase()];
        return op === 'neq' ? !a : a;
      }
      case 'province': {
        const a = profil.province.trim().toLowerCase() === String(val || '').trim().toLowerCase();
        return op === 'neq' ? !a : a;
      }
      case 'ville': {
        const v = profil.ville.trim().toLowerCase();
        const cible = String(val || '').trim().toLowerCase();
        return op === 'contient' ? (!!cible && v.indexOf(cible) >= 0) : v === cible;
      }
      case 'segmentCalcule': {
        const a = profil.auto === String(val || '');
        return op === 'neq' ? !a : a;
      }
      case 'consentementSms': {
        const veut = (val === true || val === 'true' || val === 1 || val === '1');
        return !!sub.smsConsent === veut;
      }
      case 'listeVip': {
        const veut = (val === true || val === 'true' || val === 1 || val === '1');
        return !!(sub.vip === true || sub.source === 'vip') === veut;
      }
      default:
        // ⚠ UN CRITÈRE INCONNU NE PASSE PAS. Le retenir « par défaut » ferait
        // qu'une recette écrite par une version plus récente élargirait
        // silencieusement l'audience sur un poste plus ancien.
        return false;
    }
  };
const _segmentAppliquer = (subs, cle) => {
    const k = String(cle || 'all');
    if (k === 'all') return subs;
    if (k === 'clients') {
      const emails = new Set();
      try {
        (DB.getOrders() || []).forEach((o) => {
          const em = String((o.shipping && o.shipping.email) || '').trim().toLowerCase();
          if (em) emails.add(em);
        });
      } catch (e) { return subs; }
      return subs.filter((s) => emails.has(String(s.email || '').toLowerCase()));
    }
    const seg = getSegments().find((x) => x.id === k);
    // ⚠ SEGMENT INTROUVABLE = ON NE DEVINE PAS. Retomber sur « tous » enverrait
    // à toute la liste une campagne destinée à quelques dizaines de personnes.
    if (!seg) return null;
    const crits = (seg.criteres || []).filter((c) => c && c.champ);
    if (!crits.length) return subs;
    const profils = _profilsParCourriel();
    return subs.filter((s) => {
      const p = profils[String(s.email || '').trim().toLowerCase()] || _PROFIL_VIDE;
      return crits.every((c) => _critereTient(c, s, p));
    });
  };
const _segmentCompter = (cle) => {
    const actifs = getSubs().filter((s) => s.status === 'active');
    const r = _segmentAppliquer(actifs, cle);
    return r ? r.length : 0;
  };
const _segmentPhrase = (seg) => (seg.criteres || []).map((c) => {
    const ch = SEG_CHAMPS[c.champ];
    if (!ch) return '(critère inconnu)';
    let v = c.valeur;
    if (c.champ === 'segmentCalcule') v = SEG_AUTO[v] || v;
    if (c.champ === 'consentementSms' || c.champ === 'listeVip') v = (v === true || v === 'true') ? 'oui' : 'non';
    return ch.nom + ' ' + (SEG_OPS[c.op] || c.op) + ' ' + v + (ch.unite ? ' ' + ch.unite : '');
  }).join(' · ');
const _CAMP_SEGMENTS = { all: 'Tous les abonnés', clients: 'Clients avec commandes' };
const _CAMP_CANAUX   = { email: 'Courriel', both: 'Courriel + SMS', sms: 'SMS' };
const _CAMP_ETATS    = { draft: 'Brouillon', sending: 'En cours', sent: 'Envoyée' };
const _campDestinataires = (camp) => _segmentCompter((camp && camp.segment) || 'all');
const _segmentLibelle = (cle) => {
    const k = String(cle || 'all');
    if (_CAMP_SEGMENTS[k]) return _CAMP_SEGMENTS[k];
    const s = getSegments().find((x) => x.id === k);
    // ⚠ Un segment supprimé laisse des campagnes qui le désignent encore : le
    // dire franchement, plutôt que d'afficher un identifiant technique.
    return s ? s.nom : 'Segment supprimé';
  };
const _campagnesDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const c = getCfg();
    const camps = getCamps().slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const logs = getLogs();
    return {
      peutModifier: _can('newsletter:edit'),
      // Sans clé Resend, rien ne part : on le dit AVANT le clic, pas après.
      resendPret: !!c.apiKey,
      modeTest: !!c.testMode,
      courrielTest: c.testEmail || '', telTest: c.testTel || '',
      expediteur: c.apiKey ? _fromStr() : '',
      abonnesActifs: getSubs().filter((s) => s.status === 'active').length,
      smsPret: _smsReady(),
      smsDestinataires: _smsAudienceCount(),
      envoyees: camps.filter((x) => x.status === 'sent').length,
      brouillons: camps.filter((x) => x.status === 'draft').length,
      // (2026-10-19, lot M) Les compteurs vivent sur chaque campagne (posés par le serveur) — plus le journal
      // plafonné à 500 entrées, qui sous-comptait dès la première grosse campagne.
      courrielsEnvoyes: camps.reduce((n, x) => n + ((x.stats && x.stats.sent) || 0), 0),
      courrielsEchoues: camps.reduce((n, x) => n + ((x.stats && x.stats.failed) || 0), 0),
      campagnes: camps.map((x) => ({
        id: x.id,
        nom: x.name || '',
        sujet: x.subject || '',
        segment: x.segment || 'all',
        segmentLibelle: _segmentLibelle(x.segment),
        canal: x.channel || 'email',
        canalLibelle: _CAMP_CANAUX[x.channel || 'email'] || '',
        etat: x.status || 'draft',
        etatLibelle: _CAMP_ETATS[x.status || 'draft'] || (x.status || ''),
        envoyes: (x.stats && x.stats.sent) || 0,
        echecs: (x.stats && x.stats.failed) || 0,
        date: x.sentAt ? new Date(x.sentAt).toLocaleDateString('fr-CA') : '',
        creeLe: x.createdAt ? new Date(x.createdAt).toLocaleDateString('fr-CA') : '',
        destinataires: _segMemo(x),
        peutRenvoyerEchecs: x.status === 'sent' && !!(x.stats && x.stats.failed),
      })),
    };
  };
let _segCache = { cle: '', vals: {} };
const _segMemo = (camp) => {
    const cle = getSubs().length + '|' + getSegments().length + '|' + (localStorage.getItem(KEYS.subs) || '').length;
    if (_segCache.cle !== cle) _segCache = { cle, vals: {} };
    const k = (camp && camp.segment) || 'all';
    if (!(k in _segCache.vals)) _segCache.vals[k] = _campDestinataires(camp);
    return _segCache.vals[k];
  };
const _campagneEnvoyerCoeur = async (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    await _campsRelire();   // (2026-10-19, lot M) l'état du SERVEUR avant de décider (un autre poste a pu lancer)
    const camp = getCamps().find((x) => x.id === String(id || ''));
    if (!camp) return { ok: false, motif: 'introuvable' };
    if (camp.status === 'sent') return { ok: false, motif: 'deja_envoyee' };
    if (camp.status === 'sending') return { ok: false, motif: 'en_envoi' };
    const c = getCfg();
    const canal = camp.channel || 'email';
    if ((canal === 'email' || canal === 'both') && !c.apiKey) return { ok: false, motif: 'resend_absent' };
    const test = !!c.testMode;
    try {
      const r = await sendCampaign(camp.id);
      return { ok: true, nom: camp.name || '', envoyes: r.sent || 0, echecs: r.failed || 0, enCours: !!r.enCours,
        modeTest: test, courrielTest: c.testEmail || '' };
    } catch (e) {
      return { ok: false, motif: 'refus', detail: (e && e.message) || '' };
    }
  };
const _campagneDupliquerCoeur = (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    const c = getCamps().find((x) => x.id === String(id || ''));
    if (!c) return { ok: false, motif: 'introuvable' };
    const offre = c.offre ? { ...c.offre } : null;
    if (offre && offre.mode === 'auto') { offre.couponId = ''; offre.code = ''; }
    const copie = createCamp({ name: (c.name || 'Campagne') + ' (copie)', subject: c.subject || '',
      htmlBody: c.htmlBody || '', segment: c.segment || 'all', channel: c.channel || 'email',
      smsBody: c.smsBody || '', offre });
    return { ok: true, id: (copie && copie.id) || '', nom: (copie && copie.name) || '' };
  };
const _campagneStatsCoeur = async (id) => {
    const c = getCamps().find((x) => x.id === String(id || ''));
    if (!c) return { ok: false, motif: 'introuvable' };
    /* (2026-10-19, lot M) La liste des destinataires vient de la FILE du serveur (une ligne par personne,
       sans plafond) ; le journal local ne sert plus que de repli pour les campagnes d'avant la file. */
    let logs = getLogs().filter((l) => l.campId === c.id);
    try {
      const d = await TursoDB.marketing('camp_etat', { id: c.id, details: true });
      if (d && d.ok && Array.isArray(d.destinataires) && d.destinataires.length) {
        logs = d.destinataires.filter((x) => x.statut === 'envoye' || x.statut === 'echec')
          .map((x) => ({ email: x.courriel, status: x.statut === 'echec' ? 'failed' : 'sent', error: x.erreur || '' }));
      }
    } catch (e) {}
    const partis = (c.stats && c.stats.sent) || logs.filter((l) => l.status === 'sent' && !l.testMode).length;
    const echecs = (c.stats && c.stats.failed) || logs.filter((l) => l.status === 'failed').length;
    let ev = null;
    try {
      const r = await fetch('nl-stats.php?campagne=' + encodeURIComponent(c.id), { credentials: 'include' });
      const brut = await r.text();
      try { ev = JSON.parse(brut); } catch (_) { ev = { ok: false, motif: 'reponse_illisible', detail: 'HTTP ' + r.status }; }
    } catch (e) { ev = { ok: false, motif: 'injoignable' }; }
    const t0 = c.sentAt ? new Date(c.sentAt).getTime() : 0;
    const t1 = t0 + 7 * 86400000;
    const dans = (iso) => { const t = iso ? new Date(iso).getTime() : 0; return t0 && t >= t0 && t < t1; };
    const subs = getSubs();
    /* (2026-10-16) LES TABLEAUX : chaque destinataire (journal d'envoi + événements de Resend +
       désabonnement dans les 7 jours), et ce que la campagne a RAPPORTÉ — les commandes passées
       avec son code, et celles de ses destinataires dans les 7 jours, code ou pas. */
    const _ev = (ev && ev.ok && Array.isArray(ev.destinataires)) ? ev.destinataires : [];
    const parCourriel = {};
    _ev.forEach((d) => { parCourriel[String(d.courriel || '').toLowerCase()] = d; });
    const desabo = {};
    subs.forEach((s) => { if (s.status === 'unsubscribed' && dans(s.unsubscribedAt)) desabo[String(s.email || '').toLowerCase()] = s.unsubscribedAt; });
    const vus = {};
    const destinataires = [];
    logs.filter((l) => !l.testMode).forEach((l) => {
      const k = String(l.email || '').toLowerCase();
      if (!k || vus[k]) return; vus[k] = 1;
      const e = parCourriel[k] || {};
      destinataires.push({ courriel: l.email || '', envoi: l.status === 'failed' ? 'echec' : 'parti', erreur: l.error || '',
        livre: !!e.livre, ouvertLe: e.ouvertLe || '', ouvertures: e.ouvertures || 0, cliqueLe: e.cliqueLe || '', clics: e.clics || 0,
        rebond: !!e.rebond, plainte: !!e.plainte, retarde: !!e.retarde, desabonneLe: desabo[k] || '' });
    });
    _ev.forEach((e) => { const k = String(e.courriel || '').toLowerCase(); if (k && !vus[k]) { vus[k] = 1;
      destinataires.push(Object.assign({ envoi: 'parti', erreur: '', desabonneLe: desabo[k] || '' }, e)); } });
    let commandes = [];
    try { commandes = (typeof DB !== 'undefined' && DB.getOrders) ? (DB.getOrders() || []) : []; } catch (e) { commandes = []; }
    const valides = commandes.filter((o) => o && o.status !== 'cancelled' && o.createdAt && (!t0 || new Date(o.createdAt).getTime() >= t0));
    const code = String((c.offre && c.offre.code) || '').toUpperCase();
    const avecCode = code ? valides.filter((o) => String(o.couponCode || '').toUpperCase() === code) : [];
    const deDest = valides.filter((o) => dans(o.createdAt) && vus[String((o.shipping && o.shipping.email) || '').trim().toLowerCase()]);
    const somme = (l) => Math.round(100 * l.reduce((s, o) => s + (Number(o.total) || 0), 0)) / 100;
    const resultats = { codeCommandes: avecCode.length, codeRevenu: somme(avecCode), codeRabais: Math.round(100 * avecCode.reduce((s, o) => s + (Number(o.couponDiscount) || 0), 0)) / 100,
      destCommandes: deDest.length, destRevenu: somme(deDest), desabonnes: Object.keys(desabo).filter((k) => vus[k]).length };
    return { ok: true, id: c.id, nom: c.name || '', sujet: c.subject || '', envoyeeLe: c.sentAt || '',
      destinataires, resultats,
      segment: _CAMP_SEGMENTS[c.segment] || ((getSegments().find((s) => s.id === c.segment) || {}).nom) || '',
      canal: c.channel || 'email', partis, echecs,
      code: (c.offre && c.offre.code) || '',
      engagement: ev && ev.ok ? ev : null, engagementErreur: ev && !ev.ok ? (ev.motif || 'echec') : '',
      audience: { actifsAujourdhui: subs.filter((s) => s.status === 'active').length,
        gagnes7j: subs.filter((s) => dans(s.subscribedAt)).length,
        perdus7j: subs.filter((s) => s.status === 'unsubscribed' && dans(s.unsubscribedAt)).length } };
  };
const _campagneSupprimerCoeur = (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    const camp = getCamps().find((x) => x.id === String(id || ''));
    if (!camp) return { ok: false, motif: 'introuvable' };
    if (camp.status === 'sending') return { ok: false, motif: 'en_envoi' };
    delCamp(camp.id);
    return { ok: true, nom: camp.name || '', etaitEnvoyee: camp.status === 'sent' };
  };
const _DECLENCHEURS = { subscribe: 'Nouvel abonné', purchase: 'Après achat',
    abandoned_cart: 'Panier abandonné', new_collection: 'Nouvelle collection',
    manual: 'Manuel' };
const _modelesListe = () => Object.entries(TPL).map(([cle, t]) => ({ cle, nom: t.name || cle }));
const _peutEcrireNl = () => (typeof Staff === 'undefined') || Staff.can('newsletter:edit');
const _segmentsDonneesCoeur = () => ({
    ok: true, peutModifier: _peutEcrireNl(),
    champs: Object.entries(SEG_CHAMPS).map(([cle, c]) => ({ cle, nom: c.nom, type: c.type,
      unite: c.unite || '', ops: c.ops.map((o) => ({ cle: o, nom: SEG_OPS[o] })) })),
    segmentsAuto: Object.entries(SEG_AUTO).map(([cle, nom]) => ({ cle, nom })),
    categories: (typeof Admin !== 'undefined' && Admin.CAT_LABELS_PONT)
      ? Object.entries(Admin.CAT_LABELS_PONT()).map(([cle, nom]) => ({ cle, nom })) : [],
    abonnesActifs: getSubs().filter((s) => s.status === 'active').length,
    segments: getSegments().map((s) => ({ id: s.id, nom: s.nom || '',
      criteres: s.criteres || [], phrase: _segmentPhrase(s),
      compte: _segmentCompter(s.id), creeLe: s.creeLe || '',
      // Combien de campagnes s'en servent : supprimer un segment utilisé
      // laisserait ces campagnes sans destinataires.
      utilisePar: getCamps().filter((c) => c.segment === s.id).length })),
  });
const _segmentApercuCoeur = (criteres) => {
    const crits = (Array.isArray(criteres) ? criteres : []).filter((c) => c && c.champ);
    const actifs = getSubs().filter((s) => s.status === 'active');
    if (!crits.length) return { ok: true, compte: actifs.length, total: actifs.length };
    const profils = _profilsParCourriel();
    const n = actifs.filter((s) => {
      const p = profils[String(s.email || '').trim().toLowerCase()] || _PROFIL_VIDE;
      return crits.every((c) => _critereTient(c, s, p));
    }).length;
    return { ok: true, compte: n, total: actifs.length };
  };
const _segmentEcrireCoeur = async (id, data) => {
    if (!_peutEcrireNl()) return { ok: false, motif: 'droit' };
    const nom = String((data && data.nom) || '').trim();
    if (!nom) return { ok: false, motif: 'nom_requis' };
    const crits = (Array.isArray(data && data.criteres) ? data.criteres : [])
      .filter((c) => c && SEG_CHAMPS[c.champ])
      .map((c) => ({ champ: c.champ, op: c.op, valeur: c.valeur }));
    if (!crits.length) return { ok: false, motif: 'aucun_critere' };
    // ⚠ Un opérateur qui n'appartient pas au champ est REFUSÉ, pas corrigé en
    // silence : « ville au moins Québec » n'a aucun sens, et l'accepter en le
    // rabattant sur « est » ferait un segment qui ne dit pas ce qu'il montre.
    for (const c of crits) {
      if (SEG_CHAMPS[c.champ].ops.indexOf(c.op) < 0) return { ok: false, motif: 'operateur_invalide' };
    }
    const liste = getSegments();
    let seg;
    if (id) {
      const i = liste.findIndex((x) => x.id === String(id));
      if (i < 0) return { ok: false, motif: 'introuvable' };
      liste[i] = { ...liste[i], nom, criteres: crits };
      seg = liste[i];
    } else {
      seg = { id: nid('seg'), nom, criteres: crits, creeLe: new Date().toISOString() };
      liste.push(seg);
    }
    let nuage = false;
    try { nuage = !!(await putSegments(liste)); } catch (e) { nuage = false; }
    return { ok: true, id: seg.id, nom, cree: !id, nuage,
      compte: _segmentCompter(seg.id) };
  };
const _segmentSupprimerCoeur = async (id) => {
    if (!_peutEcrireNl()) return { ok: false, motif: 'droit' };
    const liste = getSegments();
    const s = liste.find((x) => x.id === String(id || ''));
    if (!s) return { ok: false, motif: 'introuvable' };
    // ⚠ REFUS TANT QU'UNE CAMPAGNE S'EN SERT : sans ça, cette campagne ne
    // pourrait plus partir (sendCampaign refuse un segment introuvable) et
    // on ne le découvrirait qu'au moment d'appuyer sur « Envoyer ».
    const usage = getCamps().filter((c) => c.segment === s.id);
    if (usage.length) {
      return { ok: false, motif: 'utilise', combien: usage.length,
        campagnes: usage.slice(0, 5).map((c) => c.name || c.id) };
    }
    let nuage = false;
    try { nuage = !!(await putSegments(liste.filter((x) => x.id !== s.id))); } catch (e) { nuage = false; }
    return { ok: true, nom: s.nom || '', nuage };
  };
const _campagneFormCoeur = (id) => {
    const c = id ? getCamps().find((x) => x.id === String(id)) : null;
    if (id && !c) return { ok: false, motif: 'introuvable' };
    // ⚠ Le web interdit de MODIFIER une campagne déjà envoyée (le bouton
    // disparaît) : le cœur le refuse, sinon la fenêtre serait plus permissive.
    if (c && c.status === 'sent') return { ok: false, motif: 'deja_envoyee' };
    return {
      ok: true, peutModifier: _peutEcrireNl(),
      campagne: c ? { id: c.id, nom: c.name || '', sujet: c.subject || '',
        segment: c.segment || 'all', canal: c.channel || 'email',
        sms: c.smsBody || '', html: c.htmlBody || '', offre: _campOffreNorm(c.offre) } : null,
      // Les coupons ACTIFS, pour « Utiliser un coupon existant » (2026-10-15).
      coupons: (typeof Promo !== 'undefined' && Promo.getCoupons ? Promo.getCoupons() : [])
        .filter((x) => x.active !== false)
        .map((x) => ({ id: x.id, code: x.code, libelle: x.code + ' — ' + (x.type === 'percent' ? x.value + ' %' : x.type === 'freeshipping' ? 'livraison gratuite' : x.value + ' $')
          + (x.endDate ? ', jusqu’au ' + _campJourLisible(x.endDate) : '') })),
      // Les deux d'origine, puis les segments composés — chacun avec le compte
      // qu'il atteindrait MAINTENANT : on choisit un segment en voyant sa
      // portée, pas en devinant. Un segment à 0 se remarque avant l'envoi.
      segments: Object.entries(_CAMP_SEGMENTS).map(([cle, nom]) => ({ cle, nom,
        compte: _segmentCompter(cle), compose: false }))
        .concat(getSegments().map((s) => ({ cle: s.id, nom: s.nom || '',
          compte: _segmentCompter(s.id), compose: true, phrase: _segmentPhrase(s) }))),
      canaux: Object.entries(_CAMP_CANAUX).map(([cle, nom]) => ({ cle, nom })),
      modeles: _modelesListe(),
      abonnesActifs: getSubs().filter((s) => s.status === 'active').length,
      smsDestinataires: _smsAudienceCount(), smsPret: _smsReady(),
    };
  };
const _campagneEcrireCoeur = async (id, data) => {
    if (!_peutEcrireNl()) return { ok: false, motif: 'droit' };
    const d = data || {};
    const nom = String(d.nom || '').trim();
    const sujet = String(d.sujet || '').trim();
    const canal = ['email', 'sms', 'both'].indexOf(d.canal) >= 0 ? d.canal : 'email';
    const sms = String(d.sms || '').trim();
    if (!nom) return { ok: false, motif: 'nom_requis' };
    if (!sujet) return { ok: false, motif: 'sujet_requis' };
    if ((canal === 'sms' || canal === 'both') && !sms) return { ok: false, motif: 'sms_requis' };
    // ⚠ Le segment est VÉRIFIÉ à l'enregistrement : une campagne qui désigne un
    // segment disparu ne pourrait plus partir, et on ne le saurait qu'au clic
    // sur « Envoyer ». Mieux vaut le refuser tout de suite.
    const segCle = String(d.segment || 'all');
    if (!_CAMP_SEGMENTS[segCle] && !getSegments().some((s) => s.id === segCle)) {
      return { ok: false, motif: 'segment_introuvable' };
    }
    let html = String(d.html || '');
    try { html = await TursoDB.uploadInlineImages(html); } catch (e) { console.error(e); }
    // L'offre : le coupon déjà CRÉÉ par un envoi précédent est conservé (même code), sauf si le réglage change.
    const avantOffre = id ? _campOffreNorm((getCamps().find((x) => x.id === String(id)) || {}).offre) : _campOffreNorm(null);
    const offre = _campOffreNorm(d.offre);
    if (offre.mode === 'auto' && avantOffre.mode === 'auto' && avantOffre.couponId
        && avantOffre.type === offre.type && avantOffre.valeur === offre.valeur && avantOffre.jours === offre.jours) {
      offre.couponId = avantOffre.couponId; offre.code = avantOffre.code;
    } else if (offre.mode === 'auto') { offre.couponId = ''; offre.code = ''; }
    if (offre.mode === 'coupon' && !offre.couponId) return { ok: false, motif: 'coupon_requis' };
    if (offre.mode === 'auto' && offre.type !== 'freeshipping' && !(offre.valeur > 0)) return { ok: false, motif: 'offre_valeur' };
    const champs = { name: nom, subject: sujet, htmlBody: html,
      segment: segCle, channel: canal, smsBody: sms, status: 'draft', offre };
    if (id) {
      const c = getCamps().find((x) => x.id === String(id));
      if (!c) return { ok: false, motif: 'introuvable' };
      if (c.status === 'sent') return { ok: false, motif: 'deja_envoyee' };
      if (c.status === 'sending') return { ok: false, motif: 'en_envoi' };
      updateCamp(String(id), champs);
      return { ok: true, id: String(id), nom, cree: false };
    }
    const c = createCamp(champs);
    return { ok: true, id: (c && c.id) || '', nom, cree: true };
  };
const _chaineFormCoeur = (id) => {
    const ch = id ? getChains().find((x) => x.id === String(id)) : null;
    if (id && !ch) return { ok: false, motif: 'introuvable' };
    return {
      ok: true, peutModifier: _peutEcrireNl(),
      chaine: ch ? { id: ch.id, nom: ch.name || '', description: ch.description || '',
        declencheur: ch.trigger || 'subscribe', statut: ch.status || 'active',
        etapes: (ch.steps || []).map((s) => ({ sujet: s.subject || '', html: s.htmlBody || '',
          jours: s.delayDays || 0, heures: s.delayHours || 0 })) } : null,
      declencheurs: Object.entries(_DECLENCHEURS).map(([cle, nom]) => ({ cle, nom })),
      modeles: _modelesListe(),
    };
  };
const _chaineEcrireCoeur = async (id, data) => {
    if (!_peutEcrireNl()) return { ok: false, motif: 'droit' };
    const d = data || {};
    const nom = String(d.nom || '').trim();
    if (!nom) return { ok: false, motif: 'nom_requis' };
    const brutes = Array.isArray(d.etapes) ? d.etapes : [];
    if (!brutes.length) return { ok: false, motif: 'aucune_etape' };
    if (brutes.some((s) => !String((s && s.sujet) || '').trim())) return { ok: false, motif: 'sujet_etape_requis' };
    const etapes = [];
    for (const s of brutes) {
      let hb = String(s.html || '');
      try { hb = await TursoDB.uploadInlineImages(hb); } catch (e) { console.error(e); }
      etapes.push({ subject: String(s.sujet || '').trim(), htmlBody: hb,
        delayDays: parseInt(s.jours, 10) || 0, delayHours: parseInt(s.heures, 10) || 0 });
    }
    const champs = { name: nom, description: String(d.description || '').trim(),
      trigger: _DECLENCHEURS[d.declencheur] ? d.declencheur : 'subscribe',
      status: d.statut === 'paused' ? 'paused' : 'active', steps: etapes };
    if (id) {
      if (!getChains().find((x) => x.id === String(id))) return { ok: false, motif: 'introuvable' };
      updateChain(String(id), champs);
      return { ok: true, id: String(id), nom, cree: false, etapes: etapes.length };
    }
    const ch = createChain(champs);
    return { ok: true, id: (ch && ch.id) || '', nom, cree: true, etapes: etapes.length };
  };
const _modeleCoeur = (cle) => {
    const t = TPL[String(cle || '')];
    if (!t) return { ok: false, motif: 'introuvable' };
    return { ok: true, nom: t.name || '', sujet: t.subject || '', html: t.body || '' };
  };
const _apercuCourrielCoeur = (html) => {
    try {
      return { ok: true, html: buildEmail(String(html || ''),
        { firstName: 'Marie', email: 'marie@example.com', token: 'prev' }) };
    } catch (e) { return { ok: false, motif: 'echec', detail: (e && e.message) || '' }; }
  };
const _blocsCatalogueCoeur = () => {
    try {
      const types = Object.keys(BDEF).map((cle) => ({
        cle, label: BDEF[cle].label, icone: BDEF[cle].icon,
        // ⚠ Le DÉFAUT vient d'ici : la fenêtre ne réinvente pas les valeurs de
        // départ, sinon un bloc neuf n'aurait pas la même allure d'un côté et de
        // l'autre.
        defaut: JSON.parse(JSON.stringify(BDEF[cle].def)),
      }));
      const modeles = {};
      Object.keys(TPL_BLOCKS).forEach((k) => {
        modeles[k] = JSON.parse(JSON.stringify(TPL_BLOCKS[k]));
      });
      // Les pièces qu'on peut mettre dans un bloc « produits » (actives, avec leur référence).
      let produits = [];
      try { produits = (DB.getProducts() || []).filter((p) => p && p.active !== false && p.name)
        .map((p) => ({ ref: String(p.ref || p.id), nom: p.name, prix: +(p.salePrice > 0 && p.salePrice < p.price ? p.salePrice : p.price) || 0 })); } catch (e) { produits = []; }
      return { ok: true, types, modeles, produits };
    } catch (e) { return { ok: false, motif: 'echec', detail: (e && e.message) || '' }; }
  };
const _blocsHtmlCoeur = (blocs) => {
    try { return { ok: true, html: _b2h(Array.isArray(blocs) ? blocs : []) }; }
    catch (e) { return { ok: false, motif: 'echec', detail: (e && e.message) || '' }; }
  };
const _IA_BLOCS_INTERDITS = ['rawHtml', 'image'];
const _iaContratBlocs = () => Object.keys(BDEF)
    .filter((cle) => _IA_BLOCS_INTERDITS.indexOf(cle) < 0)
    .map((cle) => {
      const champs = Object.keys(BDEF[cle].def).filter((k) => k !== 'type');
      return '  - "' + cle + '" (' + BDEF[cle].label + ') — champs : '
           + (champs.length ? champs.join(', ') : 'aucun');
    }).join('\n');
const _iaContexteSite = (opts) => {
    const o = opts || {};
    const bouts = [];
    let nom = 'SANDRIZA';
    try { nom = localStorage.getItem('elg_biz_name') || nom; } catch (e) {}
    bouts.push('Boutique : ' + nom + ' — mode féminine, Québec. Adresse : ' + siteUrl());
    if (o.produits !== false) {
      let prods = [];
      try { prods = (DB.getProducts() || []).filter((p) => p && p.name); } catch (e) { prods = []; }
      // Les plus récents d'abord quand la date existe ; sinon l'ordre du catalogue.
      prods = prods.slice().sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      const max = Math.max(0, Math.min(40, Number(o.nbProduits) || 12));
      const liste = prods.slice(0, max).map((p) => '  - ' + p.name
        + (p.category ? ' (' + p.category + ')' : '')
        + (p.price ? ' — ' + Number(p.price).toFixed(2) + ' $' : ''));
      if (liste.length) bouts.push('Produits au catalogue (' + liste.length + ') :\n' + liste.join('\n'));
    }
    if (o.promotions !== false && typeof Promo !== 'undefined' && Promo.getPromos) {
      let pr = [];
      // ⚠ `getPromos` + `isActive` : les DEUX pièces exportées par promo.js. Une
      // promotion expirée dans la consigne ferait annoncer un rabais qui n'existe
      // plus — et la cliente arriverait au panier au plein prix.
      try {
        pr = (Promo.getPromos() || []).filter((p) => p && p.type === 'discount'
          && (!Promo.isActive || Promo.isActive(p)));
      } catch (e) { pr = []; }
      const liste = pr.slice(0, 6).map((p) => '  - ' + (p.title || p.code || '')
        + (p.value ? ' : ' + p.value + (p.discountType === 'fixed' ? ' $' : ' %') : '')
        + (p.code ? ' (code ' + p.code + ')' : ''));
      if (liste.length) bouts.push('Promotions en cours :\n' + liste.join('\n'));
    }
    return bouts.join('\n\n');
  };
const _iaNormaliserBlocs = (bruts) => {
    const sortie = []; let jetes = 0;
    (Array.isArray(bruts) ? bruts : []).forEach((b) => {
      if (!b || typeof b !== 'object') { jetes++; return; }
      const type = String(b.type || '');
      if (!BDEF[type] || _IA_BLOCS_INTERDITS.indexOf(type) >= 0) { jetes++; return; }
      const bloc = JSON.parse(JSON.stringify(BDEF[type].def));
      Object.keys(bloc).forEach((k) => {
        if (k === 'type') return;
        if (b[k] === undefined || b[k] === null) return;   // absent : le défaut reste
        bloc[k] = (typeof bloc[k] === 'number') ? (Number(b[k]) || bloc[k]) : String(b[k]);
      });
      sortie.push(bloc);
    });
    return { blocs: sortie, jetes };
  };
const _IA_TONS = {
    chaleureux: 'chaleureux et proche, comme une conseillère qu\'on connaît',
    elegant:    'élégant et sobre, sans superlatifs',
    enjoue:     'enjoué et vif, avec de l\'entrain',
    urgent:     'pressant : une offre qui se termine',
  };
const _iaLireReponse = async (r) => {
    const brut = await r.text();
    try { return JSON.parse(brut); } catch (_) {}
    const extrait = String(brut || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
    return { ok: false, motif: 'reponse_illisible',
      error: 'La passerelle IA a répondu sans résultat lisible (HTTP ' + r.status + ')'
        + (r.status === 524 || r.status === 504 || r.status === 500 ? ' — la rédaction a sans doute pris trop de temps ; réessayez avec une longueur « Court ».' : '.')
        + (extrait ? ' ' + extrait : '') };
  };
const _iaRedigerCoeur = async (demande) => {
    /* ⚠ LE MÊME DROIT QUE D'ÉCRIRE UNE CAMPAGNE — pas un droit neuf. Écrire le
       corps d'un courriel EST une modification de campagne ; inventer un jeton
       « ia:… » ferait une quatrième place où déclarer un droit, et un jeton
       inconnu est ACCORDÉ par `permOk` : la garde serait ouverte sans le dire. */
    if (!_peutEcrireNl()) return { ok: false, motif: 'lecture_seule' };
    const d = demande || {};
    const but = String(d.but || '').trim();
    if (!but) return { ok: false, motif: 'sans_but' };

    const langue = (String(d.langue || 'fr') === 'en') ? 'en' : 'fr';
    const ton = _IA_TONS[String(d.ton || 'chaleureux')] || _IA_TONS.chaleureux;
    const longueur = ({ court: '4 à 5 blocs', moyen: '6 à 8 blocs', long: '9 à 12 blocs' })[String(d.longueur || 'moyen')] || '6 à 8 blocs';

    /* ⚠ LES VARIABLES D'ENVOI SONT NOMMÉES AU MODÈLE. Sans ça il écrirait
       « Bonjour chère cliente » au lieu de « Bonjour {{firstName}} », et le
       courriel perdrait le seul mot qui le rend personnel. */
    const systeme = [
      'Tu rédiges des courriels publicitaires pour une boutique de mode féminine québécoise.',
      'Tu réponds UNIQUEMENT par un objet JSON, sans un mot autour, de la forme :',
      '{"sujet":"…","blocs":[{"type":"…", …}]}',
      '',
      '« sujet » est la ligne d\'objet du courriel (60 caractères au plus).',
      /* ⚠ PAS DE TEXTE D'APERÇU DEMANDÉ, ET C'EST DÉLIBÉRÉ : la campagne n'a pas
         de champ où le ranger (elle porte un sujet, pas un pré-en-tête). Le
         demander au modèle, ce serait payer des jetons pour une valeur qui
         tomberait par terre — et l'écran dirait « c'est écrit » sur quelque
         chose que personne ne recevra. Le jour où le pré-en-tête existera, la
         ligne reviendra ici. */
      '« blocs » est la liste ordonnée du corps. Les seuls types permis, avec leurs seuls champs :',
      _iaContratBlocs(),
      '',
      'Règles :',
      '  - n\'invente aucun type ni aucun champ : tout ce qui n\'est pas dans la liste est jeté ;',
      '  - un lien de bouton s\'écrit {{shopUrl}} ; le prénom s\'écrit {{firstName}} ;',
      '  - n\'écris jamais de HTML : la mise en page est faite ailleurs ;',
      '  - n\'invente ni prix, ni rabais, ni code promotionnel : n\'emploie que ceux du contexte ;',
      langue === 'en'
        ? '  - RÉDIGE EN ANGLAIS (le contexte est en français, la sortie doit être en anglais).'
        : '  - rédige en français du Québec.',
    ].join('\n');

    const consigne = [
      'Contexte de la boutique :',
      _iaContexteSite(d),
      '',
      'Ce qu\'il faut écrire : ' + but,
      'Ton : ' + ton + '.',
      'Longueur : ' + longueur + '.',
      d.consignesLibres ? ('Consignes supplémentaires : ' + String(d.consignesLibres)) : '',
    ].filter(Boolean).join('\n');

    let rep;
    try {
      const r = await fetch('ia-texte-proxy.php', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modele: d.modele || undefined, systeme, consigne,
          json: true, plafondJetons: 3000, geste: 'campagne' }),
      });
      rep = await _iaLireReponse(r);
    } catch (e) {
      return { ok: false, motif: 'injoignable', detail: (e && e.message) || '' };
    }
    // La passerelle porte déjà ses propres motifs (budget, cle_absente,
    // json_illisible) : on ne les réécrit pas, on les laisse remonter tels quels.
    if (!rep || !rep.ok) return rep || { ok: false, motif: 'echec' };

    const st = rep.structure || {};
    const norm = _iaNormaliserBlocs(st.blocs);
    /* ⚠ ZÉRO BLOC RETENU N'EST PAS UNE RÉUSSITE. Sans ce refus, l'écran dirait
       « c'est écrit » et ouvrirait un éditeur vide — on chercherait la panne
       dans la fenêtre alors qu'elle est dans la réponse. */
    if (!norm.blocs.length) {
      return { ok: false, motif: 'aucun_bloc', jetes: norm.jetes,
               detail: 'Le modèle n’a produit aucun bloc utilisable.' };
    }
    return { ok: true,
      sujet: String(st.sujet || '').slice(0, 120),
      blocs: norm.blocs, jetes: norm.jetes,
      cout: rep.cout, budget: rep.budget, modele: rep.modele, ms: rep.ms };
  };
const _iaEtatCoeur = async () => {
    if (!_peutEcrireNl()) return { ok: false, motif: 'lecture_seule' };
    try {
      const r = await fetch('ia-texte-proxy.php?action=journal', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' }, body: '{}',
      });
      const j = await _iaLireReponse(r);
      if (!j || !j.ok) return j || { ok: false, motif: 'echec' };
      return { ok: true, clePosee: !!j.clePosee, budget: j.budget || {},
               modeles: j.modeles || [], parModele: j.parModele || [],
               evenements: (j.evenements || []).slice(0, 60) };
    } catch (e) { return { ok: false, motif: 'injoignable', detail: (e && e.message) || '' }; }
  };
const _RESEAUX = {
    pinterest: {
      nom: 'Pinterest', largeur: 1000, hauteur: 1500, partPhoto: 0.60, diapos: [1, 1],
      titre: 100, description: 300, motsCles: [5, 8], texteImage: true, lienCliquable: true,
      quoi: 'une épingle Pinterest',
      regles: [
        'Pinterest est un MOTEUR DE RECHERCHE : la description s\'écrit avec les mots qu\'une '
          + 'personne taperait pour trouver ce vêtement (matière, coupe, occasion, saison, style), '
          + 'en phrases naturelles. Pas de mot-clic.',
        'Le titre s\'affiche sous l\'épingle et doit tenir seul.',
      ],
    },
    instagram: {
      nom: 'Instagram', largeur: 1080, hauteur: 1350, partPhoto: 0.66, diapos: [1, 1],
      titre: 0, description: 2000, motsCles: [8, 15], texteImage: true, lienCliquable: false,
      quoi: 'une publication Instagram',
      regles: [
        'INSTAGRAM NE REND PAS LES LIENS CLIQUABLES dans une légende : n\'écris JAMAIS d\'adresse '
          + 'web, et ne dis jamais « cliquez sur le lien ». Renvoie vers « le lien dans la bio ».',
        'La légende commence par la phrase qui donne envie ; les mots-clics vont TOUS À LA FIN, '
          + 'après un saut de ligne, jamais au milieu du texte.',
        'Les mots-clics sont rendus dans « motsCles », SANS le croisillon : il est ajouté ailleurs.',
      ],
    },
    facebook: {
      nom: 'Facebook', largeur: 1200, hauteur: 630, partPhoto: 0.58, diapos: [1, 1],
      titre: 0, description: 1200, motsCles: [1, 3], texteImage: true, lienCliquable: true,
      quoi: 'une publication Facebook',
      regles: [
        'Facebook REPLIE la légende après quelques lignes derrière un « Voir plus » : la PREMIÈRE '
          + 'phrase doit porter tout le message, et donner envie de déplier.',
        'Très peu de mots-clics — un à trois au maximum, et seulement s\'ils ajoutent quelque chose.',
      ],
    },
    /* ⚠⚠ TIKTOK EST UNE SUITE, PAS UNE IMAGE — et c'est sa seule vraie
       différence. Sa demande : « ça peut me générer un post format vidéo avec
       quelques slides ». On ne fabrique PAS de vidéo : on produit les DIAPOS,
       au format vertical plein écran, prêtes à être montées ou déposées telles
       quelles (TikTok accepte les publications en images). Promettre une vidéo
       qu'on ne sait pas rendre serait pire que de ne rien promettre.
       ⚠ La PREMIÈRE diapo décide de tout : sur TikTok, on fait défiler en une
       seconde. Et la DERNIÈRE doit dire quoi faire, sinon la suite n'a servi à
       rien. C'est écrit dans les règles, parce qu'un modèle laissé libre écrit
       trois belles images qui ne mènent nulle part. */
    tiktok: {
      nom: 'TikTok', largeur: 1080, hauteur: 1920, partPhoto: 0.62, diapos: [3, 6],
      titre: 0, description: 2000, motsCles: [3, 6], texteImage: true, lienCliquable: false,
      quoi: 'une publication TikTok en plusieurs diapos',
      regles: [
        'TIKTOK NE REND PAS LES LIENS CLIQUABLES dans une légende : n\'écris JAMAIS d\'adresse web. '
          + 'Renvoie vers « le lien dans la bio ».',
        'La PREMIÈRE diapo doit arrêter le défilement : une accroche, une seule idée, aucun mot de trop. '
          + 'Sans elle, les suivantes ne seront jamais vues.',
        'La DERNIÈRE diapo dit quoi faire (voir la collection, profiter de l\'offre) — une suite qui '
          + 'se termine sans invitation n\'a servi à rien.',
        'Entre les deux, une idée par diapo : une matière, une coupe, une façon de porter. '
          + 'Jamais deux idées sur la même.',
      ],
    },
  };
const _reseau = (cle) => _RESEAUX[String(cle || 'pinterest')] || _RESEAUX.pinterest;
const _epingleDonneesCoeur = () => {
    const u = siteUrl();
    let prods = [];
    try {
      prods = (DB.getProducts() || [])
        .filter((p) => p && p.name && p.active !== false)
        .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
        .slice(0, 120)
        .map((p) => ({ id: p.id, nom: p.name, categorie: p.category || '',
          prix: Number(p.price || 0), photo: p.image || '',
          lien: u + '#product?id=' + encodeURIComponent(DB.productRef(p)) }));
    } catch (e) { prods = []; }
    let nom = 'SANDRIZA';
    try { nom = localStorage.getItem('elg_biz_name') || nom; } catch (e) {}
    /* ⚠ LES RÉSEAUX SONT DÉCRITS AU CLIENT, il ne les redéclare pas. La fenêtre
       a besoin du format pour dessiner l'aperçu au bon rapport, et des bornes
       pour afficher ses compteurs. Recopier ces chiffres dans la fenêtre, ce
       serait deux vérités : le jour où Instagram change de format, l'aperçu
       mentirait sur ce que l'export produit. */
    const reseaux = Object.keys(_RESEAUX).map((cle) => ({
      cle, nom: _RESEAUX[cle].nom,
      largeur: _RESEAUX[cle].largeur, hauteur: _RESEAUX[cle].hauteur,
      titre: _RESEAUX[cle].titre, description: _RESEAUX[cle].description,
      lienCliquable: _RESEAUX[cle].lienCliquable, diapos: _RESEAUX[cle].diapos,
    }));
    /* L'adresse de la personne connectée, proposée par défaut à l'envoi.
       ⚠ PROPOSÉE, PAS IMPOSÉE : c'est le cas le plus courant (s'envoyer le
       visuel pour le publier depuis son téléphone), mais quelqu'un d'autre peut
       tenir les comptes. */
    let moi = '';
    try {
      const s = (typeof Staff !== 'undefined' && Staff.getCurrentStaff) ? Staff.getCurrentStaff() : null;
      moi = (s && s.email) ? String(s.email) : '';
    } catch (e) { moi = ''; }
    let resendPret = false;
    try { resendPret = !!(getCfg() || {}).apiKey; } catch (e) { resendPret = false; }
    /* (2026-11-22, lot 1 des réseaux sociaux) Les CATÉGORIES (pour le carrousel d'une collection) et les MOTS-CLICS
       à proposer : ceux de la SAISON, et ceux qu'on a déjà employés (les plus fréquents d'abord). Quand les liens suivis
       sauront dire lesquels ont rapporté des clics (lot 2), le classement suivra les clics plutôt que la fréquence. */
    const categories = Array.from(new Set(prods.map((p) => p.categorie).filter(Boolean))).sort();
    return { ok: true, peutModifier: _peutEcrireNl(), siteUrl: u, entreprise: nom,
      produits: prods, reseaux, courrielDefaut: moi, resendPret, categories,
      motsClesSaison: _epMotsSaison(), motsClesHist: _epMotsHist().slice(0, 16),
      // (lot 2) Les meilleurs moments pour publier, d'après les ventes ; et l'état des réseaux publiables par l'API.
      moments: (typeof Social !== 'undefined' && Social._meilleursMoments) ? Social._meilleursMoments() : null };
  };
const _EP_HIST = 'elg_social_motscles_hist';
const _epMotsSaison = (d) => {
    const m = (d || new Date()).getMonth();   // 0 = janvier
    const base = ['modefeminine', 'modequebecoise', 'achatlocal', 'sandriza'];
    const saison = (m === 11 || m <= 1) ? ['hiver', 'modehiver', 'tenuedesfetes', 'cocooning']
      : (m <= 4) ? ['printemps', 'modeprintemps', 'nouvellecollection', 'tenuedujour']
      : (m <= 7) ? ['ete', 'modeete', 'robedete', 'tenuedujour']
      : ['automne', 'modeautomne', 'layering', 'rentree'];
    if (m === 10) saison.push('vendredifou');
    if (m === 1) saison.push('saintvalentin');
    if (m === 4) saison.push('fetedesmeres');
    return saison.concat(base);
  };
const _epMotsHist = () => {
    let h = {};
    try { h = JSON.parse(localStorage.getItem(_EP_HIST) || '{}') || {}; } catch (e) { h = {}; }
    return Object.keys(h).sort((a, b) => (h[b].n || 0) - (h[a].n || 0) || String(h[b].d || '').localeCompare(String(h[a].d || '')));
  };
const _epingleNoterCoeur = (pub) => {
    if (!_peutEcrireNl()) return { ok: false, motif: 'lecture_seule' };
    const mots = (Array.isArray(pub && pub.motsCles) ? pub.motsCles : [])
      .map((m) => String(m || '').replace(/^#+/, '').trim().toLowerCase()).filter(Boolean).slice(0, 30);
    let h = {};
    try { h = JSON.parse(localStorage.getItem(_EP_HIST) || '{}') || {}; } catch (e) { h = {}; }
    const auj = new Date().toISOString().slice(0, 10);
    mots.forEach((m) => { const x = h[m] || { n: 0 }; x.n = (x.n || 0) + 1; x.d = auj; x.r = String((pub && pub.reseau) || ''); h[m] = x; });
    // Borné : les 200 plus récents.
    const cles = Object.keys(h).sort((a, b) => String(h[b].d || '').localeCompare(String(h[a].d || ''))).slice(0, 200);
    const out = {}; cles.forEach((k) => { out[k] = h[k]; });
    try { localStorage.setItem(_EP_HIST, JSON.stringify(out)); } catch (e) {}
    return { ok: true, notes: mots.length };
  };
const _IA_COURRIEL_MAX = 18 * 1024 * 1024;
const _publicationCourrielCoeur = async (envoi) => {
    if (!_peutEcrireNl()) return { ok: false, motif: 'lecture_seule' };
    const e = envoi || {};
    const dest = String(e.a || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean);
    if (!dest.length) return { ok: false, motif: 'sans_destinataire' };
    const mauvaise = dest.find((a) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a));
    if (mauvaise) return { ok: false, motif: 'adresse', detail: mauvaise };
    /* ⚠ ON REFUSE AVANT D'APPELER RESEND, et on nomme le nombre. Sans clé, la
       bibliothèque lève « Clé API Resend non configurée » — un message juste,
       mais qui arrive après le clic et ne dit pas où la poser. */
    try { if (!(getCfg() || {}).apiKey) return { ok: false, motif: 'resend_absent' }; }
    catch (x) { return { ok: false, motif: 'resend_absent' }; }

    const images = Array.isArray(e.images) ? e.images : [];
    const pieces = []; let poids = 0;
    images.forEach((im, i) => {
      const m = String((im && im.dataUrl) || '').match(/^data:image\/(png|jpeg);base64,(.+)$/);
      if (!m) return;
      poids += Math.ceil(m[2].length * 0.75);
      pieces.push({ filename: String((im && im.nom) || ('image-' + (i + 1) + '.png')), content: m[2] });
    });
    if (!pieces.length) return { ok: false, motif: 'sans_image' };
    /* ⚠ LE POIDS EST MESURÉ ICI. Six diapos en 1080 × 1920 peuvent peser lourd,
       et un envoi refusé par le fournisseur rend une erreur technique qu'on
       chercherait dans la clé. On dit le nombre de mégaoctets. */
    if (poids > _IA_COURRIEL_MAX) {
      return { ok: false, motif: 'trop_lourd',
               detail: (poids / 1048576).toFixed(1) + ' Mo pour ' + pieces.length + ' image(s)' };
    }

    const R = _reseau(e.reseau);
    const texte = String(e.texte || '');
    const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    const sujet = String(e.sujet || '').trim()
      || ('[' + R.nom + '] ' + (texte.split('\n')[0] || 'Publication').slice(0, 60));
    /* ══ L'APERÇU DU FIL (2026-10-06, son choix « A ») ══════════════════════════════
       Le courriel sert à publier depuis le téléphone : il MONTRE la publication telle
       qu'elle paraîtra — nom du compte, première image en grand, les autres en vignettes,
       la légende, les mots-clics. Les images sont jointes ET affichées dans le message
       (`content_id` → `cid:`), plus seulement en pièces jointes invisibles. */
    pieces.forEach((pc, i) => { pc.content_id = 'pub-' + (i + 1); });
    const motsCles = (texte.match(/#[\p{L}\p{N}_]+/gu) || []);
    const legende = texte.replace(/(^|\s)#[\p{L}\p{N}_]+/gu, '').trim();
    const compte = esc(String(e.compte || (localStorage.getItem('elg_brand_name') || 'SANDRIZA').toLowerCase()));
    const vignettes = pieces.slice(1).map((pc) => '<td width="' + Math.floor(100 / Math.max(1, pieces.length - 1)) + '%" style="padding:4px"><img src="cid:' + pc.content_id
      + '" width="160" alt="" style="display:block;width:100%;height:auto;border-radius:6px;border:0"></td>').join('');
    const fil = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;border:1px solid #E6DCC9;border-radius:10px;overflow:hidden">'
      + '<tr><td style="padding:10px 12px;font-weight:700;font-size:14px;color:#1C2541">' + compte + '<span style="font-weight:400;color:#6B7080"> · ' + esc(R.nom) + '</span></td></tr>'
      + '<tr><td style="padding:0;line-height:0"><img src="cid:pub-1" width="520" alt="" style="display:block;width:100%;height:auto;border:0"></td></tr>'
      + (vignettes ? '<tr><td style="padding:4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>' + vignettes + '</tr></table></td></tr>' : '')
      + '<tr><td style="padding:12px;font-size:15px;line-height:1.6;color:#33384A;white-space:pre-wrap">' + esc(legende) + '</td></tr>'
      + (motsCles.length ? '<tr><td style="padding:0 12px 12px">' + motsCles.map((m) => '<span style="display:inline-block;background:#F6F1EA;color:#1C2541;border-radius:999px;padding:3px 10px;font-size:12px;margin:0 4px 4px 0">' + esc(m) + '</span>').join('') + '</td></tr>' : '')
      + '</table>';
    const corps = _wrap(bilingualHtml(
      '<p style="margin:0 0 4px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335">' + esc(R.nom) + ' · prête à publier</p>'
        + '<h2 style="font-family:Georgia,serif;font-size:22px;color:#1C2541;margin:0 0 14px">Votre publication</h2>'
        + fil
        + (e.note ? '<p style="color:#33384A;line-height:1.7;font-size:14px;margin:14px 0 0">' + esc(String(e.note)) + '</p>' : '')
        + '<p style="color:#5E6478;font-size:12px;margin:12px 0 0">' + pieces.length + ' image(s) jointe(s), ' + R.largeur + ' × ' + R.hauteur + ' px. '
        + (R.lienCliquable ? 'Le lien de destination est dans la légende.' : 'Ce réseau ne rend pas les liens cliquables : l’adresse va dans la bio du compte.') + '</p>',
      '<p style="margin:0 0 4px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335">' + esc(R.nom) + ' · ready to post</p>'
        + '<h2 style="font-family:Georgia,serif;font-size:22px;color:#1C2541;margin:0 0 14px">Your post</h2>'
        + '<p style="color:#5E6478;font-size:13px;margin:0">Same preview as above. ' + pieces.length + ' image(s) attached, ' + R.largeur + ' × ' + R.hauteur + ' px. '
        + (R.lienCliquable ? 'The destination link is in the caption.' : 'This network does not make links clickable: the address goes in the account bio.') + '</p>'), null);

    try {
      const r = await apiSend(dest, sujet, corps, null, pieces);
      return { ok: true, id: (r && r.id) || '', destinataires: dest.length, images: pieces.length };
    } catch (x) {
      return { ok: false, motif: 'envoi', detail: (x && x.message) || String(x) };
    }
  };
const _iaEpingleCoeur = async (demande) => {
    if (!_peutEcrireNl()) return { ok: false, motif: 'lecture_seule' };
    const d = demande || {};
    const but = String(d.but || '').trim();
    if (!but) return { ok: false, motif: 'sans_but' };
    const langue = (String(d.langue || 'fr') === 'en') ? 'en' : 'fr';
    const ton = _IA_TONS[String(d.ton || 'chaleureux')] || _IA_TONS.chaleureux;
    const R = _reseau(d.reseau);

    /* (2026-11-22, lot 1) LE CARROUSEL : plusieurs produits d'une collection, UNE diapo par produit, dans l'ordre. Le
       nombre de diapos est alors celui des produits (2 à 5), quel que soit le réseau — Instagram, Facebook et Pinterest
       publient aussi des carrousels. */
    const carr = (Array.isArray(d.produits) ? d.produits : []).filter((x) => x && x.nom).slice(0, 5);
    const nDia = carr.length >= 2 ? [carr.length, carr.length] : R.diapos;
    const systeme = [
      'Tu écris ' + R.quoi + (carr.length >= 2 ? ' en CARROUSEL' : '') + ' pour une boutique de mode féminine québécoise.',
      'Tu réponds UNIQUEMENT par un objet JSON, sans un mot autour, de la forme :',
      '{' + (R.titre ? '"titre":"…",' : '') + '"description":"…","altTexte":"…","motsCles":["…"],'
        + '"diapos":[{"sur":"…","gros":"…","sous":"…"}],"accrocheB":"…"}',
      '',
      R.titre ? ('  - « titre » : ' + R.titre + ' caractères au plus.') : '',
      '  - « description » : ' + R.description + ' caractères au plus — c\'est le texte de la publication.',
      '  - « altTexte » : ce que montre la photo, en une phrase, pour qui ne la voit pas.',
      '  - « motsCles » : ' + R.motsCles[0] + ' à ' + R.motsCles[1] + ' mots ou expressions, en minuscules.',
      /* ⚠ LES TROIS LIGNES D'UNE DIAPO SONT COURTES PARCE QU'ELLES SONT PEINTES.
         Une phrase de quarante mots ne rentre pas dans un bandeau : elle serait
         coupée au rendu, et l'on croirait à un défaut du dessin. La borne est
         donc posée ICI, là où le texte est écrit. */
      '  - « diapos » : ' + (nDia[0] === nDia[1]
          ? ('EXACTEMENT ' + nDia[0] + ' entrée' + (nDia[0] > 1 ? 's' : '') + '.')
          : ('de ' + nDia[0] + ' à ' + nDia[1] + ' entrées, dans l\'ordre où on les verra.'))
        + (carr.length >= 2 ? ' La diapo n parle du produit n de la liste, dans le même ordre.' : '')
        + ' Chaque entrée porte les trois lignes peintes DANS l\'image : « sur » = un sur-titre '
        + 'de 3 mots au plus. « gros » = l\'accroche, 6 mots au plus, c\'est elle qu\'on lit. '
        + '« sous » = une précision de 8 mots au plus. Aucune de ces lignes ne doit dépasser '
        + 'sa limite : elles sont peintes dans une image, pas écrites dans une page.',
      '  - « accrocheB » : une SECONDE accroche pour la première diapo, 6 mots au plus, qui prend un AUTRE angle que '
        + '« gros » (l\'une parle par exemple de la matière, l\'autre de l\'occasion) — on publiera les deux pour garder la meilleure.',
      '',
      'Ce que ce réseau-ci exige :',
    ].filter(Boolean).concat(R.regles.map((r) => '  - ' + r)).concat([
      '',
      'Règles communes : n\'invente ni prix, ni rabais, ni code promotionnel — n\'emploie que ceux '
        + 'du contexte ; n\'écris pas de HTML ; pas de mot-clic dans les lignes de l\'image.',
      langue === 'en'
        ? 'RÉDIGE EN ANGLAIS (le contexte est en français, la sortie doit être en anglais).'
        : 'Rédige en français du Québec.',
    ]).join('\n');

    const p = d.produit || null;
    const consigne = [
      'Contexte de la boutique :',
      _iaContexteSite({ produits: !p, nbProduits: 10, promotions: d.promotions !== false }),
      p ? ('\nLe produit mis en avant : ' + p.nom
           + (p.categorie ? ' (' + p.categorie + ')' : '')
           + (p.prix ? ' — ' + Number(p.prix).toFixed(2) + ' $' : '')) : '',
      carr.length >= 2 ? ('\nLes produits du carrousel, dans l\'ordre :\n' + carr.map((x, i) => (i + 1) + '. ' + x.nom
           + (x.categorie ? ' (' + x.categorie + ')' : '') + (x.prix ? ' — ' + Number(x.prix).toFixed(2) + ' $' : '')).join('\n')) : '',
      (Array.isArray(d.motsClesVoulus) && d.motsClesVoulus.length) ? ('Mots-clics à privilégier s\'ils conviennent : ' + d.motsClesVoulus.slice(0, 12).join(', ')) : '',
      '',
      'Ce qu\'il faut annoncer : ' + but,
      'Ton : ' + ton + '.',
      d.consignesLibres ? ('Consignes supplémentaires : ' + String(d.consignesLibres)) : '',
    ].filter(Boolean).join('\n');

    let rep;
    try {
      const r = await fetch('ia-texte-proxy.php', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modele: d.modele || undefined, systeme, consigne,
          /* ⚠ LE GESTE PORTE LE NOM DU RÉSEAU. Le journal des appels sert à
             savoir OÙ part l'argent : « epingle » pour les trois aurait rendu
             la colonne muette au moment exact où l'on se pose la question. */
          json: true, plafondJetons: carr.length >= 2 ? 2200 : 1600, geste: 'pub:' + String(d.reseau || 'pinterest') }),
      });
      rep = await _iaLireReponse(r);
    } catch (e) { return { ok: false, motif: 'injoignable', detail: (e && e.message) || '' }; }
    if (!rep || !rep.ok) return rep || { ok: false, motif: 'echec' };

    const st = rep.structure || {};
    /* ⚠ ON ACCEPTE `image` EN PLUS DE `diapos`, ET CE N'EST PAS DE LA LARGESSE.
       Un modèle à qui l'on demande une SUITE rend parfois l'objet seul quand la
       suite n'a qu'une entrée — c'est la lecture la plus naturelle de la
       consigne. Refuser sur cette forme-là ferait payer un appel pour rien, et
       l'écran dirait « rien d'utilisable » sur une réponse parfaitement bonne. */
    let brutes = Array.isArray(st.diapos) ? st.diapos
      : ((st.image && typeof st.image === 'object') ? [st.image] : []);
    const diapos = brutes.filter((x) => x && typeof x === 'object')
      .slice(0, nDia[1])
      .map((x) => ({ sur: String(x.sur || '').slice(0, 40),
                     gros: String(x.gros || '').slice(0, 60),
                     sous: String(x.sous || '').slice(0, 80) }))
      .filter((x) => x.sur || x.gros || x.sous);
    const titre = R.titre ? String(st.titre || '').slice(0, R.titre) : '';
    const gros = diapos.length ? diapos[0].gros : '';
    let description = String(st.description || '').slice(0, R.description);
    /* ⚠⚠ LE FILET DU LIEN NON CLIQUABLE (Instagram). On l'a DIT au modèle, mais
       une consigne n'est pas une garantie : un modèle qui écrit « voyez
       sandriza.com » à l'intérieur d'une phrase donne un texte que personne ne
       peut suivre — Instagram n'en fait pas un lien. On retire donc les adresses
       du texte pour ces réseaux-là, plutôt que de laisser partir une invitation
       à cliquer sur ce qui n'est pas cliquable. */
    if (!R.lienCliquable) {
      description = description.replace(/https?:\/\/\S+/gi, '')
                               .replace(/\b[a-z0-9-]+\.(com|ca|net|shop|store|fr)\b\S*/gi, '')
                               .replace(/[ \t]{2,}/g, ' ').trim();
    }
    /* ⚠ SANS TEXTE NI ACCROCHE, IL N'Y A PAS DE PUBLICATION — et l'écran ne doit
       pas ouvrir un aperçu vide en disant que c'est écrit. Même règle que
       « aucun bloc » du côté courriel. */
    if (!titre && !gros && !description) {
      return { ok: false, motif: 'epingle_vide',
               detail: 'Le modèle n’a rien produit d’utilisable.' };
    }
    const accB = String(st.accrocheB || '').slice(0, 60).trim();
    return { ok: true, titre, description, reseau: d.reseau || 'pinterest', diapos,
      variantes: (gros && accB && accB !== gros) ? [gros, accB] : [],
      altTexte: String(st.altTexte || '').slice(0, 300),
      motsCles: (Array.isArray(st.motsCles) ? st.motsCles : [])
        // ⚠ Le croisillon est RETIRÉ s'il vient du modèle : il est ajouté à
        // l'export, une seule fois. Sans ça, on obtient « ##mode ».
        .slice(0, R.motsCles[1]).map((m) => String(m).replace(/^#+/, '').slice(0, 40)),
      cout: rep.cout, budget: rep.budget, modele: rep.modele, ms: rep.ms };
  };
const _smsReady = () => { try { const p=JSON.parse(localStorage.getItem('elg_phone_cfg')||'{}'); return !!(p && (p.twilioNumber||p.number)); } catch { return false; } };
const _smsRecipients = () => {
    if (typeof DB==='undefined' || !DB.getUsers) return [];
    const seen=new Set(), out=[];
    DB.getUsers().forEach(u=>{
      if (!u || u.smsConsent!==true) return;
      const digits=String(u.phone||'').replace(/\D+/g,'');
      if (digits.length<10 || seen.has(digits)) return;
      seen.add(digits); out.push({ phone:u.phone, firstName:u.firstName||'' });
    });
    return out;
  };
const _smsAudienceCount = () => _smsRecipients().length;
const apiSendSMS = async (to, body) => {
    const sess = (typeof TursoDB!=='undefined' && TursoDB.sessionToken) ? TursoDB.sessionToken() : '';
    const r = await fetch('/twilio-api.php?action=sms-send', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ session: sess, to, body }) });
    const d = await r.json().catch(()=>null);
    if (!r.ok || !d || d.error) throw new Error((d && (d.error||d.message)) || ('HTTP '+r.status));
    return true;
  };
const _CHAINE_DECLENCHEURS = { subscribe: 'Nouvel abonné', purchase: 'Après achat',
    abandoned_cart: 'Panier abandonné', new_collection: 'Nouvelle collection', manual: 'Manuel' };
const _chaineEtapesDues = () => {
    const maintenant = Date.now();
    const chaines = getChains();
    const abonnes = getSubs();
    let n = 0;
    getEnroll().filter((e) => !e.done).forEach((e) => {
      const ch = chaines.find((c) => c.id === e.chainId);
      if (!ch || ch.status !== 'active') return;
      const sub = abonnes.find((s) => s.id === e.subId && s.status === 'active');
      if (!sub) return;
      const st = (ch.steps || [])[e.step];
      if (!st) return;
      const echeance = new Date(e.enrolledAt).getTime()
        + (st.delayDays || 0) * 86400000 + (st.delayHours || 0) * 3600000;
      if (maintenant >= echeance) n++;
    });
    return n;
  };
const _chaineDelai = (s, i) => {
    const j = s.delayDays || 0, h = s.delayHours || 0;
    if (!j && !h) return i === 0 ? 'Immédiat' : 'Aussitôt après';
    return (j ? 'J+' + j : '') + (j && h ? ' ' : '') + (h ? '+' + h + ' h' : '');
  };
const _chainesDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const enroll = getEnroll();
    const chaines = getChains().slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return {
      peutModifier: _can('newsletter:edit'),
      // Le grand interrupteur des contrôles d'envoi : s'il est en pause, aucune
      // étape ne peut partir, et il vaut mieux le voir que le découvrir.
      envoisPermis: canSend('chains'),
      actives: chaines.filter((c) => c.status === 'active').length,
      enAttente: enroll.filter((e) => !e.done).length,
      dues: _chaineEtapesDues(),
      chaines: chaines.map((ch) => ({
        id: ch.id,
        nom: ch.name || '',
        description: ch.description || '',
        declencheur: ch.trigger || '',
        declencheurLibelle: _CHAINE_DECLENCHEURS[ch.trigger] || ch.trigger || '',
        active: ch.status === 'active',
        inscriptionsActives: enroll.filter((e) => e.chainId === ch.id && !e.done).length,
        inscriptionsFinies: enroll.filter((e) => e.chainId === ch.id && e.done).length,
        etapes: (ch.steps || []).map((s, i) => ({
          no: i + 1, delai: _chaineDelai(s, i), sujet: s.subject || 'Sans sujet',
        })),
      })),
    };
  };
const _chaineBasculerCoeur = async (id, active) => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    const l = getChains();
    const ch = l.find((x) => x.id === String(id || ''));
    if (!ch) return { ok: false, motif: 'introuvable' };
    ch.status = active ? 'active' : 'paused';
    const nuage = await putChains(l);
    return { ok: true, nom: ch.name || '', active: !!active, nuage: !!nuage,
      // ⚠ Suspendre abandonne ces inscriptions au prochain traitement : on les
      // compte pour que la décision se prenne en connaissance de cause.
      enCours: getEnroll().filter((e) => e.chainId === ch.id && !e.done).length };
  };
const _chaineSupprimerCoeur = async (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    const ch = getChains().find((x) => x.id === String(id || ''));
    if (!ch) return { ok: false, motif: 'introuvable' };
    const perdues = getEnroll().filter((e) => e.chainId === ch.id && !e.done).length;
    const nuage = await delChain(ch.id);
    return { ok: true, nom: ch.name || '', perdues, nuage: !!nuage };
  };
const _chainesTraiterCoeur = async () => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    // ⚠ SANS CE REFUS, processPending marquerait chaque étape « faite » sans
    // rien envoyer : les inscriptions seraient brûlées en silence, et personne
    // ne recevrait jamais la suite de sa séquence.
    if (!canSend('chains')) return { ok: false, motif: 'envois_suspendus' };
    try {
      const r = await processPending();
      if (!r.processed && !r.sent && !r.failed) return { ok: false, motif: 'rien_echu' };
      return { ok: true, traitees: r.processed || 0, envoyes: r.sent || 0, echecs: r.failed || 0 };
    } catch (e) {
      return { ok: false, motif: (e && e.motif) || 'refus', detail: (e && e.message) || '' };
    }
  };
const _journalDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const tous = getLogs();
    const derniers = tous.slice().reverse().slice(0, 300);
    return {
      peutModifier: _can('newsletter:edit'),
      total: tous.length,
      envoyes: tous.filter((l) => l.status === 'sent').length,
      echecs: tous.filter((l) => l.status !== 'sent').length,
      lignes: derniers.map((l) => ({
        date: l.sentAt ? new Date(l.sentAt).toLocaleString('fr-CA',
          { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '',
        genre: l.type === 'campaign' ? 'Campagne' : 'Chaîne',
        reference: (l.campName || l.chainName || '')
          + (l.step != null ? (' (étape ' + (l.step + 1) + ')') : ''),
        courriel: l.email || '',
        envoye: l.status === 'sent',
        test: !!l.testMode,
        // L'identifiant Resend prouve l'envoi ; le message d'erreur explique
        // l'échec. L'un ou l'autre, jamais rien.
        detail: l.resendId || l.error || '',
      })),
    };
  };
const _journalViderCoeur = () => {
    if (typeof Staff !== 'undefined' && !Staff.can('newsletter:edit')) return { ok: false, motif: 'droit' };
    const n = getLogs().length;
    try { localStorage.removeItem('elg_nl_logs'); } catch (e) {}
    return { ok: true, efface: n };
  };
const TPL_BLOCKS = {
    /* Les trois modèles de départ choisis le 2026-10-06 (A Éditorial, B Lookbook, C Offre
       éclair). Leurs blocs « produits » partent vides : on y choisit les pièces. */
    editorial:[
      {type:'image', url:'', lien:'{{shopUrl}}', alt:'Nouvelle collection'},
      {type:'heading', text:'L’automne, en douceur', size:'h1', align:'center', color:'#1C2541'},
      {type:'text', content:'Lainages, tons terre et coupes fluides : nos nouveautés sont arrivées.', align:'center'},
      {type:'produits', titre:'', refs:'', colonnes:'2'},
      {type:'button', text:'Découvrir la collection', url:'{{shopUrl}}', bgColor:'#1C2541', textColor:'#ffffff', align:'center'}
    ],
    lookbook:[
      {type:'heading', text:'Trois façons de la porter', size:'h1', align:'center', color:'#1C2541'},
      {type:'text', content:'Au bureau, le week-end, le soir : une pièce, trois tenues.', align:'center'},
      {type:'produits', titre:'', refs:'', colonnes:'3'},
      {type:'button', text:'Voir les looks', url:'{{shopUrl}}', bgColor:'#1C2541', textColor:'#ffffff', align:'center'}
    ],
    eclair:[
      {type:'discountHero', subtitle:'Jusqu’à dimanche', percent:'25', label2:'sur la collection'},
      {type:'codeBox', label:'Votre code', code:'{{promoCode}}', note:'Valable jusqu’au {{expiryDate}}'},
      {type:'produits', titre:'Les pièces en solde', refs:'', colonnes:'3'},
      {type:'button', text:'J’en profite', url:'{{shopUrl}}', bgColor:'#9B2335', textColor:'#ffffff', align:'center'}
    ],
    welcome:[
      {type:'heading', text:'Bienvenue, {{firstName}} !', size:'h1', align:'center', color:'#111111'},
      {type:'text', content:`Nous sommes ravies de vous accueillir dans la communauté ${_defBrand()}. Vous recevrez en avant-première nos nouvelles collections, offres exclusives et conseils style.`, align:'left'},
      /* ⚠ PAS DE PICTOGRAMME PAR DÉFAUT : il partirait EN COULEUR dans le
         courriel, et aucun filtre CSS ne s'y applique (voir la note de la
         3.52.0). Le champ existe encore — qui en veut un le met — mais on ne
         l'impose plus. */
      {type:'highlightBox', icon:'', title:'Votre cadeau de bienvenue', desc:'10% de réduction sur votre première commande', code:'BIENVENUE10'},
      {type:'button', text:'Découvrir la collection →', url:'{{shopUrl}}', bgColor:'#C49A6C', textColor:'#ffffff', align:'center'}
    ],
    promo:[
      {type:'discountHero', subtitle:'Offre limitée', percent:'{{discountPercent}}', label2:'de réduction'},
      {type:'heading', text:'{{promoTitle}}', size:'h2', align:'center', color:'#111111'},
      {type:'text', content:'{{promoDescription}}', align:'center'},
      {type:'codeBox', label:'Code promo :', code:'{{promoCode}}', note:"Valide jusqu'au {{expiryDate}}"},
      {type:'button', text:"Profiter de l'offre →", url:'{{shopUrl}}', bgColor:'#111111', textColor:'#ffffff', align:'center'}
    ],
    newcollection:[
      {type:'heading', text:'Nouvelle collection', size:'h1', align:'center', color:'#111111'},
      {type:'heading', text:'{{collectionName}}', size:'h2', align:'center', color:'#C49A6C'},
      {type:'text', content:'{{collectionDescription}}', align:'center'},
      {type:'button', text:'Voir la collection →', url:'{{shopUrl}}', bgColor:'#C49A6C', textColor:'#ffffff', align:'center'}
    ],
    promoCode:[
      {type:'heading', text:'Bonjour {{firstName}},', size:'h2', align:'left', color:'#111111'},
      {type:'text', content:'En tant que membre privilégiée, nous avons une offre spéciale pour vous :', align:'left'},
      {type:'codeBox', label:'Votre code exclusif', code:'{{promoCode}}', note:'Réduction de {{discountPercent}}% · Valide jusqu\'au {{expiryDate}}'},
      {type:'button', text:'Utiliser mon code →', url:'{{shopUrl}}', bgColor:'#111111', textColor:'#ffffff', align:'center'}
    ]
  };
const BDEF = {
    heading:     {icon:'H₁', label:'Titre',             def:{type:'heading',    text:'Mon titre',       size:'h1', align:'center', color:'#111111'}},
    text:        {icon:'¶',  label:'Texte',              def:{type:'text',       content:'Mon texte...', align:'left'}},
    button:      {icon:'▶',  label:'Bouton',             def:{type:'button',     text:'Cliquer ici',    url:'{{shopUrl}}', bgColor:'#C49A6C', textColor:'#ffffff', align:'center'}},
    divider:     {icon:'—',  label:'Séparateur',         def:{type:'divider'}},
    spacer:      {icon:'↕',  label:'Espacement',         def:{type:'spacer',     height:24}},
    codeBox:     {icon:'🔑', label:'Encadré code',       def:{type:'codeBox',    label:'Code promo', code:'{{promoCode}}', note:''}},
    discountHero:{icon:'%',  label:'Bannière réduction', def:{type:'discountHero', subtitle:'Offre limitée', percent:'{{discountPercent}}', label2:'de réduction'}},
    highlightBox:{icon:'📦', label:'Encadré info',       def:{type:'highlightBox', icon:'', title:'Titre', desc:'Description', code:''}},
    rawHtml:     {icon:'<>',  label:'HTML libre',        def:{type:'rawHtml',    content:''}},
    /* 2026-10-06 (sa demande : « un bloc produits qui va chercher photo, nom et prix dans le
       catalogue ») : on choisit des pièces, le courriel lit leur photo, leur nom et leur prix
       (soldé barré) AU MOMENT DU RENDU — un prix changé n'est jamais recopié à la main. */
    image:       {icon:'▣',  label:'Image',              def:{type:'image',      url:'', lien:'{{shopUrl}}', alt:''}},
    produits:    {icon:'▦',  label:'Produits du catalogue', def:{type:'produits', titre:'', refs:'', colonnes:'2'}}
  };
const _produitsDuBloc = (refs) => {
    const liste = String(refs || '').split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);
    let tous = []; try { tous = (typeof DB !== 'undefined' && DB.getProducts) ? DB.getProducts() : []; } catch (e) { tous = []; }
    return liste.map((r) => tous.find((p) => p && (String(p.ref || '') === r || String(p.id || '') === r))).filter(Boolean);
  };
const _blocProduits = (b) => {
    const prods = _produitsDuBloc(b.refs);
    if (!prods.length) return '';
    const cols = String(b.colonnes) === '3' ? 3 : 2;
    const base = siteUrl();
    const m = (n) => (Math.round((+n || 0) * 100) / 100).toFixed(2).replace('.', ',') + ' $';
    const cellule = (p) => {
      const lien = base + '#product?id=' + encodeURIComponent(p.ref || p.id);
      const img = String(p.image || '').replace(/^http:/i, 'https:');
      const solde = +p.salePrice > 0 && +p.salePrice < +p.price;
      return `<td width="${Math.floor(100 / cols)}%" style="padding:0 6px 14px;vertical-align:top;text-align:center">`
        + (/^https:\/\//.test(img) ? `<a href="${_envE(lien)}" style="text-decoration:none"><img src="${_envE(img)}" width="${cols === 3 ? 170 : 260}" alt="${_envE(p.name)}" style="display:block;width:100%;height:auto;border:0;border-radius:8px"></a>` : '')
        + `<a href="${_envE(lien)}" style="text-decoration:none"><div style="font-family:Georgia,serif;font-size:15px;color:#1C2541;margin-top:8px">${_envE(p.name)}</div></a>`
        + `<div style="font-size:14px;margin-top:2px">${solde ? `<strong style="color:#9B2335">${m(p.salePrice)}</strong> <s style="color:#6B7080">${m(p.price)}</s>` : `<span style="color:#1C2541">${m(p.price)}</span>`}</div></td>`;
    };
    let lignes = '';
    for (let i = 0; i < prods.length; i += cols) {
      const morceau = prods.slice(i, i + cols);
      while (morceau.length < cols) morceau.push(null);
      lignes += '<tr>' + morceau.map((p) => p ? cellule(p) : `<td width="${Math.floor(100 / cols)}%"></td>`).join('') + '</tr>';
    }
    return (b.titre ? `<p style="font-family:Georgia,serif;font-size:18px;color:#1C2541;text-align:center;margin:8px 0 12px">${_envE(b.titre)}</p>` : '')
      + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 12px">${lignes}</table>`;
  };
const _b2h = blocks => (blocks||[]).map(_b2hOne).join('\n');
const _b2hOne = b => {
    const al = a => `text-align:${a||'left'}`;
    switch(b.type){
      case 'heading':{
        const fs=b.size==='h1'?'28px':'20px', fw=b.size==='h1'?'700':'600';
        return `<${b.size||'h2'} style="font-family:Georgia,'Times New Roman',serif;font-size:${fs};font-weight:${fw};color:${b.color||'#111111'};margin:0 0 16px;${al(b.align)}">${b.text||''}</${b.size||'h2'}>`;
      }
      case 'text': return `<p style="color:#555555;line-height:1.8;font-size:15px;margin:0 0 20px;${al(b.align)}">${(b.content||'').replace(/\n/g,'<br>')}</p>`;
      case 'button': return `<div style="text-align:${b.align||'center'};margin:24px 0"><a href="${b.url||'{{shopUrl}}'}" style="background:${b.bgColor||'#C49A6C'};color:${b.textColor||'#ffffff'};padding:14px 36px;text-decoration:none;border-radius:4px;font-weight:600;font-size:15px;display:inline-block">${b.text||'Cliquer'}</a></div>`;
      case 'divider': return `<hr style="border:none;border-top:1px solid #e5e0d8;margin:1.5rem 0">`;
      case 'image': {
        const u = String(b.url || '').trim();
        if (!/^https:\/\//i.test(u)) return '';
        const img = `<img src="${_envE(u)}" width="520" alt="${_envE(b.alt || '')}" style="display:block;width:100%;max-width:520px;height:auto;border:0;border-radius:8px;margin:0 auto">`;
        return `<div style="margin:0 0 20px">${b.lien ? `<a href="${_envE(b.lien)}" style="text-decoration:none">${img}</a>` : img}</div>`;
      }
      case 'produits': return _blocProduits(b);
      case 'spacer':  return `<div style="height:${b.height||24}px"></div>`;
      case 'codeBox': return `<div style="text-align:center;padding:24px 16px;background:#F8F6F3;border-radius:8px;margin:20px 0">
  <p style="font-size:13px;color:#686868;margin:0 0 12px;text-transform:uppercase;letter-spacing:2px">${b.label||'Code promo'}</p>
  <div style="background:#fff;border:2px dashed #C49A6C;font-size:24px;font-weight:700;letter-spacing:4px;padding:12px 32px;display:inline-block;border-radius:4px;color:#111">${b.code||'{{promoCode}}'}</div>
  ${b.note?`<p style="font-size:12px;color:#686868;margin:8px 0 0">${b.note}</p>`:''}
</div>`;
      case 'discountHero': return `<div style="text-align:center;background-color:#1C2541;background-image:linear-gradient(135deg,#1C2541,#2A365C);padding:32px;border-radius:8px;margin:0 0 24px">
  <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#D9C7A3;background-color:#1C2541;margin-bottom:8px">${b.subtitle||'Offre limitée'}</div>
  <div style="font-family:Georgia,serif;font-size:64px;font-weight:700;color:#D9C7A3;background-color:#1C2541;line-height:1">${b.percent||'{{discountPercent}}'}%</div>
  <div style="font-size:18px;color:#fff;letter-spacing:1px">${b.label2||'de réduction'}</div>
</div>`;
      case 'highlightBox': return `<div style="background:#F8F6F3;border-radius:8px;padding:28px;margin:20px 0;text-align:center">
  ${b.icon ? `<div style="font-size:40px;margin-bottom:12px">${b.icon}</div>` : ''}
  <h2 style="font-family:Georgia,serif;font-size:20px;color:#111;margin:0 0 8px">${b.title||''}</h2>
  <p style="color:#555;font-size:14px;margin:0${b.code?' 0 16px':''}">${b.desc||''}</p>
  ${b.code?`<div style="background:#111;color:#C49A6C;font-size:22px;font-weight:700;letter-spacing:4px;padding:12px 32px;display:inline-block;border-radius:4px">${b.code}</div>`:''}
</div>`;
      case 'rawHtml': return b.content||'';
      default: return '';
    }
  };
const _OFFER_KEY = 'elg_nl_offer';
const _getOfferCfg = () => {
    try { return JSON.parse(localStorage.getItem(_OFFER_KEY)||'null') || { enabled:false, title:"OBTENEZ\n10% DE RABAIS!", subtitle:"Inscrivez-vous à notre infolettre et recevez votre rabais de bienvenue sur votre première commande !", cta:"JE M'INSCRIS", legal:"En vous inscrivant, vous acceptez de recevoir nos communications.", imageUrl:'', discountValue:10 }; }
    catch { return { enabled:false, title:'', subtitle:'', cta:'', legal:'', imageUrl:'', discountValue:10 }; }
  };
const _saveOfferCfg = c => {
    const s = JSON.stringify(c);
    localStorage.setItem(_OFFER_KEY, s);
    // ⚠ Turso aussi (clé `nl_offer`, lue au chargement par data.js) : la config
    // de l'offre n'était qu'en localStorage — perdue à un vidage de cache.
    try { if (typeof TursoDB !== 'undefined') TursoDB.setConfig('nl_offer', s).catch(() => {}); } catch {}
  };
const _nlCan = (perm) => { try { return typeof Staff === 'undefined' ? true : Staff.can(perm); } catch { return true; } };
const _nlPeut = () => ({ vue: _nlCan('newsletter'), edit: _nlCan('newsletter:edit') });
const _nlDashCoeur = () => {
    const subs = getSubs(), camps = getCamps(), logs = getLogs(), chains = getChains();
    const srcLabels = { footer: 'Pied de page', checkout: 'Commande', admin: 'Admin', import: 'Import' };
    const bySource = {};
    subs.forEach(s => { bySource[s.source] = (bySource[s.source] || 0) + 1; });
    return {
      peut: _nlPeut(), hasKey: !!getCfg().apiKey,
      active: subs.filter(s => s.status === 'active').length,
      unsub: subs.filter(s => s.status !== 'active').length,
      sentCamps: camps.filter(c => c.status === 'sent').length,
      draftCamps: camps.filter(c => c.status === 'draft').length,
      totalSent: logs.filter(l => l.status === 'sent').length,
      failedSent: logs.filter(l => l.status === 'failed').length,
      activeChains: chains.filter(c => c.status === 'active').length,
      pendingSteps: getEnroll().filter(e => !e.done).length,
      recents: camps.slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)
        .map(c => ({ name: c.name, sentAt: c.sentAt ? new Date(c.sentAt).toLocaleDateString('fr-CA') : '', sent: (c.stats && c.stats.sent) || 0, failed: (c.stats && c.stats.failed) || 0, status: c.status })),
      sources: Object.entries(bySource).map(([src, cnt]) => ({ label: srcLabels[src] || src, count: cnt, pct: subs.length ? Math.round(cnt / subs.length * 100) : 0 })),
    };
  };
const _NL_CTRL_KEYS = ['orderConfirmation', 'shipping', 'delivery', 'welcomeOffer', 'giftCard', 'chatOffline', 'passwordReset', 'chains', 'supportTicket'];
const _nlCfgDonneesCoeur = () => {
    const c = getCfg(); const edit = _nlCan('newsletter:edit'); const ctrl = getEmailControls();
    const controls = {}; _NL_CTRL_KEYS.forEach(k => { controls[k] = ctrl[k] !== false; });
    return {
      peut: _nlPeut(),
      cfg: {
        /* (2026-10-25, audit) LA CLÉ RESEND NE DESCEND PLUS, même à qui peut écrire :
           elle était lisible par F12 dans la fenêtre native. Comme les autres écrans
           à secret : sa présence et ses 4 derniers caractères ; un champ laissé vide
           à l'enregistrement la CONSERVE (`_nlCfgEcrireCoeur`). */
        apiKey: '', hasKey: !!c.apiKey,
        apiKeyFin: (edit && c.apiKey) ? String(c.apiKey).slice(-4) : '',
        fromEmail: c.fromEmail || '', fromName: c.fromName || _defBrand(), replyTo: c.replyTo || '',
        companyName: c.companyName || _defBrand(), companyAddress: c.companyAddress || '', websiteUrl: c.websiteUrl || '',
        fromEmailTransactional: c.fromEmailTransactional || '', fromNameTransactional: c.fromNameTransactional || '',
        testMode: !!c.testMode, testEmail: c.testEmail || '', testTel: c.testTel || '',
      },
      controls,
    };
  };
const _nlCfgEcrireCoeur = async (d) => {
    if (!_nlCan('newsletter:edit')) return { ok: false, motif: 'droit' };
    d = d || {};
    /* (2026-10-25, audit) Vide = CONSERVÉE : la fenêtre ne reçoit plus la clé et
       ne peut donc plus la renvoyer ; un champ vide l'effaçait. */
    const _cleSaisie = String(d.apiKey || '').trim();
    /* ⚠ BORNES (2026-10-16) : mêmes chiffres que les maxlength de la fenêtre — à changer DES DEUX CÔTÉS. */
    const _v = await putCfg({
      apiKey: _cleSaisie || String((getCfg() || {}).apiKey || ''),
      fromEmail: String(d.fromEmail || '').trim().slice(0, 120),
      fromName: String(d.fromName || '').trim().slice(0, 60) || _defBrand(),
      replyTo: String(d.replyTo || '').trim().slice(0, 120),
      companyName: String(d.companyName || '').trim().slice(0, 80),
      companyAddress: String(d.companyAddress || '').trim().slice(0, 200),
      websiteUrl: String(d.websiteUrl || '').trim().slice(0, 300),
      fromEmailTransactional: String(d.fromEmailTransactional || '').trim().slice(0, 120),
      fromNameTransactional: String(d.fromNameTransactional || '').trim().slice(0, 60),
      testMode: !!d.testMode,
      testEmail: String(d.testEmail || '').trim().slice(0, 120),
      // Le téléphone de test : chiffres et « + » seulement (le format de Twilio).
      testTel: String(d.testTel || '').replace(/[^0-9+]/g, '').slice(0, 16),
    });
    // (2026-10-19, lot M) Le verdict du serveur, attendu : version périmée → refus nommé, jamais « enregistré ».
    if (_v && _v.stale) return { ok: false, motif: 'perime', detail: 'La configuration a été modifiée ailleurs : la version actuelle est rechargée.' };
    if (!_v || !_v.ok) return { ok: false, motif: 'nuage' };
    return { ok: true };
  };
const _nlControlsEcrireCoeur = (ctrl) => {
    if (!_nlCan('newsletter:edit')) return { ok: false, motif: 'droit' };
    const out = {}; _NL_CTRL_KEYS.forEach(k => { out[k] = !!(ctrl && ctrl[k] !== false); });
    putEmailControls(out);
    return { ok: true };
  };
const _nlTestConnCoeur = async () => {
    if (!_nlCan('newsletter:edit')) return { ok: false, motif: 'droit' };
    try { await testConnection(); return { ok: true }; }
    catch (e) { return { ok: false, motif: 'echec', detail: (e && e.message) || String(e) }; }
  };
const _nlOfferDonneesCoeur = () => {
    const cfg = _getOfferCfg();
    let stats = null;
    try {
      const wb = (typeof Promo !== 'undefined' && Promo.getCoupons ? Promo.getCoupons() : []).filter(c => c.welcomeCoupon);
      if (wb.length) stats = { total: wb.length, used: wb.filter(c => c.usedCount > 0).length, active: wb.filter(c => c.active && c.usedCount === 0).length };
    } catch {}
    return {
      peut: _nlPeut(),
      cfg: { enabled: !!cfg.enabled, title: cfg.title || '', subtitle: cfg.subtitle || '', cta: cfg.cta || '', legal: cfg.legal || '', imageUrl: cfg.imageUrl || '', discountValue: cfg.discountValue || 10 },
      done: localStorage.getItem('elg_nl_offer_done') === '1',
      stats,
    };
  };
const _nlOfferEcrireCoeur = (d) => {
    if (!_nlCan('newsletter:edit')) return { ok: false, motif: 'droit' };
    d = d || {};
    const cfg = _getOfferCfg();
    const oldImg = cfg.imageUrl || '';
    cfg.enabled = !!d.enabled;
    /* ⚠ BORNES (2026-10-16) : la fenetre pose les memes maxlength, mais le coeur ne
       s y fie pas — un texte de bouton de 300 caracteres poussait le bouton du popup
       a 4900 px de large, et une reduction de 999 % passait. */
    cfg.title = String(d.title || '').slice(0, 120);
    cfg.subtitle = String(d.subtitle || '').slice(0, 160);
    cfg.cta = String(d.cta || '').slice(0, 40);
    cfg.legal = String(d.legal || '').slice(0, 240);
    cfg.imageUrl = String(d.imageUrl || '').trim().slice(0, 500);
    cfg.discountValue = Math.min(100, Math.max(1, parseFloat(d.discountValue) || 10));
    if (oldImg && oldImg !== cfg.imageUrl && typeof TursoDB !== 'undefined' && TursoDB.deleteObject) TursoDB.deleteObject(oldImg).catch(() => {});
    _saveOfferCfg(cfg);
    try { initOfferWidget(); } catch {}
    return { ok: true };
  };
const _nlOfferImageCoeur = async (dataUrl) => {
    if (!_nlCan('newsletter:edit')) return { ok: false, motif: 'droit' };
    const s = String(dataUrl || '');
    if (!s.startsWith('data:image/')) return { ok: false, motif: 'format' };
    try {
      let url = s;
      if (typeof TursoDB !== 'undefined' && TursoDB.uploadObjectIfDataUrl) url = await TursoDB.uploadObjectIfDataUrl(url, 'divers');
      return { ok: true, url };
    } catch (e) { return { ok: false, motif: 'echec', detail: (e && e.message) || String(e) }; }
  };
const _nlOfferResetCoeur = () => {
    if (!_nlCan('newsletter:edit')) return { ok: false, motif: 'droit' };
    localStorage.removeItem('elg_nl_offer_done');
    try { sessionStorage.removeItem('nl_offer_dismissed'); } catch {}
    try { initOfferWidget(); } catch {}
    return { ok: true };
  };
const _nlProcessChainsCoeur = async () => {
    if (!_nlCan('newsletter:edit')) return { ok: false, motif: 'droit' };
    // (2026-10-19, lot M) En pause : REFUS — avant, le traitement marquait les étapes « faites » sans rien envoyer.
    if (!canSend('chains')) return { ok: false, motif: 'envois_suspendus' };
    try { const r = await processPending(() => {}); return { ok: true, rien: !r.processed, sent: r.sent || 0, failed: r.failed || 0 }; }
    catch (e) { return { ok: false, motif: (e && e.motif) || 'echec', detail: (e && e.message) || String(e) }; }
  };
return { _abonnesDonnees, _abonneAjouterCoeur, _abonneBasculerCoeur, _abonneSupprimerCoeur, _abonnesImporterCoeur, _campsRelire, _campagnesDonnees, _campagneEnvoyerCoeur, renvoyerEchecs, _campagneSupprimerCoeur, _campagneDupliquerCoeur, _campagneStatsCoeur, _campagneFormCoeur, _campagneEcrireCoeur, _chaineFormCoeur, _chaineEcrireCoeur, _modeleCoeur, _apercuCourrielCoeur, _blocsCatalogueCoeur, _blocsHtmlCoeur, _iaRedigerCoeur, _iaEtatCoeur, _epingleDonneesCoeur, _iaEpingleCoeur, _epingleNoterCoeur, _publicationCourrielCoeur, _segmentsDonneesCoeur, _segmentApercuCoeur, _segmentEcrireCoeur, _segmentSupprimerCoeur, _chainesDonnees, _chaineBasculerCoeur, _chaineSupprimerCoeur, _chainesTraiterCoeur, _nlDashCoeur, _nlCfgDonneesCoeur, _nlCfgEcrireCoeur, _nlControlsEcrireCoeur, _nlTestConnCoeur, _nlOfferDonneesCoeur, _nlOfferEcrireCoeur, _nlOfferImageCoeur, _nlOfferResetCoeur, _nlProcessChainsCoeur, getSubs, siteUrl, getCfg, _wrap, canSend, apiSend, bilingualHtml, _journalDonnees, _journalViderCoeur };
})();
const Relance = (() => {
const LS = 'elg_relances';
const CFG = 'relances';
const LS_REG = 'elg_relance_reglages';
const CFG_REG = 'relance_reglages';
const JOUR = 86400000;
const DEF = {
    seuil: 90, plafond: 540, delai: 60,
    // (2026-11-22, la fidélisation automatique) éteint par défaut : rien ne part sans son réglage
    auto: false, parJour: 5,
    // (2026-11-26, revue des courriels) Le texte par défaut (chacun reste modifiable dans le module Relance).
    sujet: '{prenom}, nous avons choisi ces pièces pour vous',
    mot: 'Cela fait un moment ! Voici quelques nouveautés choisies dans votre taille : elles vous ressemblent.',
    code: '',
  };
const _droit = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!(Staff.can('newsletter:add') || Staff.can('newsletter:edit'));
const _pad = (n) => (n < 10 ? '0' : '') + n;
const _iso = (d) => d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate());
const _auj = () => _iso(new Date());
const _esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const _lireJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || ''); return v == null ? d : v; } catch (e) { return d; } };
const getRelances = () => { const v = _lireJSON(LS, []); return Array.isArray(v) ? v.filter((x) => x && x.id) : []; };
const getReglages = () => Object.assign({}, DEF, _lireJSON(LS_REG, {}) || {});
const _ecrireLocal = (k, v) => {
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(k, v); else localStorage.setItem(k, JSON.stringify(v)); }
    catch (e) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e2) {} }
  };
const _pousser = async (e) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return true;
    try { return !!(await TursoDB.configListUpsert(CFG, e)); } catch (x) { return false; }
  };
const _cmdOk = (o) => o && o.status !== 'cancelled' && !o.essai && Array.isArray(o.items);
const _quand = (o) => Date.parse(o.createdAt || o.date || '') || 0;
const _ht = (o) => Math.max(0, (Number(o.total) || 0) - (Number(o.tps) || 0) - (Number(o.tvq) || 0) - (Number(o.shippingCost) || 0));
const _courriel = (s) => String(s || '').trim().toLowerCase();
const _prenom = (u) => String((u && (u.firstName || u.prenom)) || String((u && u.name) || '').split(' ')[0] || '').trim();
const _nom = (u) => String((u && (u.name || [u.firstName, u.lastName].filter(Boolean).join(' '))) || (u && u.email) || '').trim();
const _mode = (arr) => {
    const n = {}; let best = '', max = 0;
    arr.forEach((v) => { if (!v) return; n[v] = (n[v] || 0) + 1; if (n[v] > max) { max = n[v]; best = v; } });
    return best;
  };
const _dispoTaille = (p, taille) => {
    const st = (p && p.stock) || {};
    let n = 0;
    Object.keys(st).forEach((k) => { if (!taille || String(k).split('-')[0] === taille) n += Math.max(0, Number(st[k]) || 0); });
    return n;
  };
const suggestions = (taille, categorie, produits, deja) => {
    const vus = deja || {};
    const L = (produits || []).filter((p) => p && p.active !== false && !p.deleted && !vus[p.id] && _dispoTaille(p, taille) > 0);
    L.sort((a, b) => ((b.category === categorie) - (a.category === categorie)) || ((Date.parse(b.createdAt || '') || 0) - (Date.parse(a.createdAt || '') || 0)));
    return L.slice(0, 3).map((p) => ({ id: p.id, nom: p.name || '', prix: Number(p.salePrice || p.price) || 0, image: p.image || '' }));
  };
const candidats = (auj) => {
    const R = getReglages();
    const tAuj = Date.parse((auj || _auj()) + 'T23:59:59') || Date.now();
    const users = (typeof DB !== 'undefined' && DB.getUsers) ? DB.getUsers().filter((u) => u && u.role === 'customer' && !u.deleted) : [];
    const cmds = ((typeof DB !== 'undefined' && DB.getOrders) ? DB.getOrders() : []).filter(_cmdOk);
    const produits = (typeof DB !== 'undefined' && DB.getProducts) ? DB.getProducts() : [];
    const subs = {};
    try { ((typeof Newsletter !== 'undefined' && Newsletter.getSubs) ? Newsletter.getSubs() : []).forEach((s) => { if (s && s.status === 'active' && s.email) subs[_courriel(s.email)] = s; }); } catch (e) {}
    const rel = getRelances();
    const derniereRel = {};
    rel.forEach((r) => { const k = r.clientId; if (!derniereRel[k] || r.date > derniereRel[k].date) derniereRel[k] = r; });
    const out = [];
    users.forEach((u) => {
      const mail = _courriel(u.email);
      const siens = cmds.filter((o) => o.userId === u.id || (mail && _courriel(o.shipping && o.shipping.email) === mail));
      if (!siens.length) return;
      let derniere = 0, total = 0; const tailles = [], cats = [], achetes = {};
      siens.forEach((o) => {
        const t = _quand(o); if (t > derniere) derniere = t;
        total += _ht(o);
        o.items.forEach((it) => {
          tailles.push(String(it.size || ''));
          achetes[it.productId] = true;
          try { const p = DB.getProductById ? DB.getProductById(it.productId) : null; if (p && p.category) cats.push(p.category); } catch (e) {}
        });
      });
      const jours = Math.floor((tAuj - derniere) / JOUR);
      if (jours < R.seuil || jours > R.plafond) return;
      const dr = derniereRel[u.id];
      const joursRel = dr ? Math.floor((tAuj - (Date.parse(dr.date) || 0)) / JOUR) : null;
      const sub = subs[mail];
      const taille = _mode(tailles), categorie = _mode(cats);
      let etat = 'pret';
      if (!sub) etat = 'sans_consentement';
      else if (dr && joursRel < R.delai) etat = 'deja_relance';
      let segment = '';
      try { if (typeof Analytics !== 'undefined' && Analytics._segmentCoeur) segment = Analytics._segmentCoeur({ orderCount: siens.length, totalSpent: total, daysSince: jours }); } catch (e) {}
      out.push({ id: u.id, nom: _nom(u), prenom: _prenom(u), courriel: u.email || '', joursDepuis: jours,
        derniere: _iso(new Date(derniere)), commandes: siens.length, total: Math.round(total * 100) / 100, segment,
        taille, categorie, etat, dateRelance: dr ? dr.date.slice(0, 10) : '',
        suggestions: suggestions(taille, categorie, produits, achetes) });
    });
    out.sort((a, b) => b.total - a.total);
    return out;
  };
const bilan = (auj) => {
    const tAuj = Date.parse((auj || _auj()) + 'T23:59:59') || Date.now();
    const cmds = ((typeof DB !== 'undefined' && DB.getOrders) ? DB.getOrders() : []).filter(_cmdOk);
    const users = (typeof DB !== 'undefined' && DB.getUsers) ? DB.getUsers() : [];
    const mailDe = {}; users.forEach((u) => { if (u && u.id) mailDe[u.id] = _courriel(u.email); });
    const rel = getRelances().slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    let envoyes90 = 0, revenus = 0, montant = 0;
    const lignes = rel.map((r) => {
      const t0 = Date.parse(r.date) || 0;
      const mail = mailDe[r.clientId] || _courriel(r.courriel);
      const apres = cmds.filter((o) => { const t = _quand(o); return t > t0 && t <= t0 + 60 * JOUR && (o.userId === r.clientId || (mail && _courriel(o.shipping && o.shipping.email) === mail)); });
      const m = apres.reduce((s, o) => s + _ht(o), 0);
      if (tAuj - t0 <= 90 * JOUR) { envoyes90 += 1; if (apres.length) { revenus += 1; montant += m; } }
      return { id: r.id, clientId: r.clientId, nom: r.nom || '', date: String(r.date).slice(0, 10), revenu: apres.length > 0, montant: Math.round(m * 100) / 100 };
    });
    return { envoyes90, revenus, taux: envoyes90 ? Math.round(revenus / envoyes90 * 1000) / 10 : 0, montant: Math.round(montant * 100) / 100, historique: lignes.slice(0, 30) };
  };
const _site = () => { try { return (typeof Newsletter !== 'undefined' && Newsletter.siteUrl) ? Newsletter.siteUrl() : (location.origin + location.pathname); } catch (e) { return ''; } };
const _argent = (n) => { try { return Number(n || 0).toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' }); } catch (e) { return Number(n || 0).toFixed(2) + ' $'; } };
const _remplir = (t, c) => String(t || '').split('{prenom}').join(c.prenom || '').replace(/^[\s,]+/, '').replace(/\s+,/g, ',');
const composer = (c, R) => {
    R = R || getReglages();
    const site = _site().replace(/#.*$/, '');
    const prenom = _esc(c.prenom || '');
    const produits = (c.suggestions || []).map((p) => {
      const url = site + '#product?id=' + encodeURIComponent(p.id);
      return '<td style="width:33%;padding:6px;vertical-align:top;text-align:center">'
        + (p.image && /^https?:/i.test(p.image) ? '<a href="' + _esc(url) + '"><img src="' + _esc(p.image) + '" alt="' + _esc(p.nom) + '" width="170" style="width:100%;max-width:170px;border-radius:8px;display:block;margin:0 auto"></a>' : '')
        + '<p style="margin:8px 0 2px;font-size:14px;font-weight:600;color:#1c2541">' + _esc(p.nom) + '</p>'
        + '<p style="margin:0 0 6px;font-size:13px;color:#555">' + _esc(_argent(p.prix)) + '</p>'
        + '<a href="' + _esc(url) + '" style="font-size:13px;color:#8a6a3e;font-weight:600">Voir la pièce</a></td>';
    }).join('');
    const corps = '<p style="font-size:16px;margin:0 0 12px">Bonjour ' + prenom + ',</p>'
      + '<p style="font-size:15px;line-height:1.6;margin:0 0 18px">' + _esc(_remplir(R.mot, c)) + '</p>'
      + (produits ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>' + produits + '</tr></table>' : '')
      + (R.code ? '<p style="font-size:15px;margin:20px 0 0;padding:12px 16px;background:#f6f1ea;border-radius:8px;text-align:center">Votre code : <strong>' + _esc(R.code) + '</strong></p>' : '')
      + '<p style="font-size:15px;margin:22px 0 0">Au plaisir de vous revoir,</p>';
    const sujet = _remplir(R.sujet, c) || DEF.sujet.split('{prenom}').join('');
    return { sujet, corps };
  };
const _trouver = (id) => candidats().find((c) => c.id === id) || null;
const _abonne = (mail) => {
    try { return ((typeof Newsletter !== 'undefined' && Newsletter.getSubs) ? Newsletter.getSubs() : []).find((s) => s && s.status === 'active' && _courriel(s.email) === _courriel(mail)) || null; } catch (e) { return null; }
  };
const envoiPossible = () => {
    try { const c = (typeof Newsletter !== 'undefined' && Newsletter.getCfg) ? (Newsletter.getCfg() || {}) : {}; return !!(c.apiKey && c.fromEmail); } catch (e) { return false; }
  };
const apercuCoeur = (id) => {
    const c = _trouver(String(id || ''));
    if (!c) return { ok: false, motif: 'introuvable' };
    const m = composer(c);
    const sub = _abonne(c.courriel) || { token: 'apercu', email: c.courriel, firstName: c.prenom };
    const html = (typeof Newsletter !== 'undefined' && Newsletter._wrap) ? Newsletter._wrap(m.corps, sub, 'newsletter') : m.corps;
    return { ok: true, sujet: m.sujet, html, courriel: c.courriel };
  };
const envoyerCoeur = async (ids) => {
    if (!_droit()) return { ok: false, motif: 'droit' };
    if (!envoiPossible()) return { ok: false, motif: 'resend' };
    if (typeof Newsletter !== 'undefined' && Newsletter.canSend && !Newsletter.canSend('chains')) return { ok: false, motif: 'pause' };
    const liste = (Array.isArray(ids) ? ids : [ids]).map(String).slice(0, 200);
    const tous = {}; candidats().forEach((c) => { tous[c.id] = c; });
    const R = getReglages();
    const L = getRelances();
    let envoyes = 0; const echecs = [];
    let nuageOk = true;
    for (const id of liste) {
      const c = tous[id];
      if (!c) { echecs.push({ id, motif: 'introuvable' }); continue; }
      if (c.etat !== 'pret') { echecs.push({ id, motif: c.etat }); continue; }
      const sub = _abonne(c.courriel);
      if (!sub) { echecs.push({ id, motif: 'sans_consentement' }); continue; }
      const m = composer(c, R);
      try {
        await Newsletter.apiSend(c.courriel, m.sujet, Newsletter._wrap(m.corps, sub, 'newsletter'));
      } catch (e) { echecs.push({ id, motif: 'envoi', detail: String((e && e.message) || e).slice(0, 120) }); continue; }
      const e = { id: 'rel_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), clientId: c.id, nom: c.nom, courriel: c.courriel,
        date: new Date().toISOString(), produits: (c.suggestions || []).map((p) => p.id), sujet: m.sujet };
      L.push(e);
      _ecrireLocal(LS, L);
      nuageOk = (await _pousser(e)) && nuageOk;
      envoyes += 1;
    }
    try { if (envoyes && typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('relance', envoyes + ' client(s) endormi(s) relancé(s)'); } catch (x) {}
    return { ok: true, envoyes, echecs, nuage: nuageOk };
  };
const reglagesCoeur = async (s) => {
    if (!_droit()) return { ok: false, motif: 'droit' };
    s = s || {};
    const n = (v, min, max, d) => { const x = Math.round(Number(v)); return isFinite(x) ? Math.max(min, Math.min(max, x)) : d; };
    const R = {
      seuil: n(s.seuil, 30, 720, DEF.seuil), plafond: n(s.plafond, 60, 1825, DEF.plafond), delai: n(s.delai, 14, 365, DEF.delai),
      sujet: String(s.sujet || '').trim().slice(0, 140) || DEF.sujet,
      mot: String(s.mot || '').trim().slice(0, 600) || DEF.mot,
      code: String(s.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30),
      auto: !!s.auto, parJour: n(s.parJour, 1, 30, DEF.parJour),
    };
    if (R.plafond <= R.seuil) return { ok: false, motif: 'plafond' };
    _ecrireLocal(LS_REG, R);
    let ok = true;
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setConfig) ok = !!(await TursoDB.setConfig(CFG_REG, JSON.stringify(R))); } catch (e) { ok = false; }
    if (!ok) return { ok: false, motif: 'nuage' };
    return { ok: true, entree: R };
  };
return { _auj, candidats, bilan, getReglages, envoiPossible, _droit, apercuCoeur, envoyerCoeur, reglagesCoeur };
})();
return { Newsletter, Relance, TursoDB };
};
