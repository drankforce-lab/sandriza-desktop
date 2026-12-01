'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/sociaux.js) depuis newsletter.js, social.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Lang, fetch, window, location, setTimeout, Date, Math, console } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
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
return Object.assign({}, env.turso, { setLocalOnly, marketing, setConfig, configListUpsert, configListRemove, lastListError });
})();
const DB = (() => {
const stockVariante = (p, key) => Math.max(0, Number(((p && p.stock) || {})[key]) || 0);
const validStockKeys = (product) => {
    const p = product || {};
    const stock = p.stock || {};
    const valid = [];
    (p.sizes || []).forEach(s => (p.colors || []).forEach(c => valid.push(`${s}-${c}`)));
    if (!valid.length) return Object.keys(stock);   // ancien produit sans variantes
    return valid.filter(k => Object.prototype.hasOwnProperty.call(stock, k));
  };
return Object.assign({}, env.db, { validStockKeys, stockVariante });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Newsletter = (() => {
const KEYS = { cfg:'elg_nl_cfg', subs:'elg_nl_subs', camps:'elg_nl_camps', chains:'elg_nl_chains', logs:'elg_nl_logs', enroll:'elg_nl_enroll', segments:'elg_nl_segments' };
const _defBrand = () => localStorage.getItem('elg_brand_name') || 'SANDRIZA';
const _defAddr  = () => { try { return JSON.parse(localStorage.getItem('elg_footer_cfg')||'{}').address || ''; } catch { return ''; } };
const getCfg  = () => { try { return JSON.parse(localStorage.getItem(KEYS.cfg))||{ apiKey:'',fromEmail:'',fromName:_defBrand(),replyTo:'',testMode:false,testEmail:'',testTel:'',companyName:_defBrand(),companyAddress:_defAddr(),fromEmailTransactional:'',fromNameTransactional:'',websiteUrl:'' }; } catch { return {}; } };
const siteUrl = () => {
    let w = ''; try { w = String((getCfg() || {}).websiteUrl || '').trim(); } catch (e) {}
    if (/^https:\/\/[^\s]+$/i.test(w)) return w.replace(/[?#].*$/, '').replace(/\/?$/, '/');
    const h = (typeof location !== 'undefined' && location.hostname) || '';
    if (/^https?:$/.test(location.protocol) && h && !/^adm(test)?\./i.test(h)) return location.origin + '/';
    return 'https://www.sandriza.com/';
  };
return { siteUrl };
})();
const Social = (() => {
const PATTERNS_KEY = 'elg_social_patterns';
const QUEUE_KEY    = 'elg_social_queue';
const _SVG = {
    facebook:  `<svg viewBox="0 0 32 32" width="1.25em" height="1.25em" style="vertical-align:middle;display:inline-block;flex-shrink:0"><circle cx="16" cy="16" r="16" fill="#1877F2"/><path d="M20.5 10.5H18c-.55 0-1 .48-1 1.05V13.5h3.5l-.5 3H17V23h-3.5V16.5H11V13.5h2.5V11c0-2.2 1.8-4 4-4H20.5v3.5z" fill="white"/></svg>`,
    instagram: `<svg viewBox="0 0 32 32" width="1.25em" height="1.25em" style="vertical-align:middle;display:inline-block;flex-shrink:0"><rect width="32" height="32" rx="7" fill="#E1306C"/><rect x="8" y="8" width="16" height="16" rx="4.5" fill="none" stroke="white" stroke-width="2"/><circle cx="16" cy="16" r="3.8" fill="none" stroke="white" stroke-width="2"/><circle cx="21.2" cy="10.8" r="1.3" fill="white"/></svg>`,
    pinterest: `<svg viewBox="0 0 32 32" width="1.25em" height="1.25em" style="vertical-align:middle;display:inline-block;flex-shrink:0"><circle cx="16" cy="16" r="16" fill="#E60023"/><path d="M16 5C9.9 5 5 9.9 5 16c0 4.6 2.8 8.6 6.8 10.4 0-.8-.1-2 .1-2.9.2-.8 1.3-5.5 1.3-5.5s-.3-.7-.3-1.7c0-1.6 1-2.8 2.1-2.8.9 0 1.4.7 1.4 1.6 0 1-.6 2.5-1 3.7-.3 1.1.6 2 1.7 2 2 0 3.5-2.1 3.5-5 0-2.6-1.9-4.4-4.6-4.4-3.1 0-5 2.3-5 4.8 0 .9.4 1.9.8 2.5.1.1.1.2 0 .3l-.3 1.3c0 .2-.2.3-.4.1-1.4-.7-2.3-2.7-2.3-4.3 0-3.5 2.5-6.7 7.3-6.7 3.8 0 6.8 2.7 6.8 6.4 0 3.8-2.4 6.8-5.7 6.8-1.1 0-2.2-.6-2.5-1.3l-.7 2.6c-.3 1-.9 2.1-1.4 2.9 1 .3 2 .5 3.1.5 6.1 0 11-4.9 11-11S22.1 5 16 5z" fill="white"/></svg>`,
    tiktok:    `<svg viewBox="0 0 32 32" width="1.25em" height="1.25em" style="vertical-align:middle;display:inline-block;flex-shrink:0"><rect width="32" height="32" rx="7" fill="#010101"/><path d="M23.5 10.7a5.3 5.3 0 01-4.1-4.6V5.5h-3.7v14.8a3.1 3.1 0 01-3.1 2.7 3.1 3.1 0 01-3.1-3.1 3.1 3.1 0 013.1-3.1c.3 0 .6 0 .9.1v-3.8a6.8 6.8 0 00-.9-.1 6.9 6.9 0 00-6.9 6.9 6.9 6.9 0 006.9 6.9 6.9 6.9 0 006.8-6.9V11.8a9 9 0 005.2 1.7V9.8a5.3 5.3 0 01-1.1-.1z" fill="white"/><path d="M23.5 10.7a5.3 5.3 0 01-4.1-4.6" fill="none" stroke="#69C9D0" stroke-width="0.8"/></svg>`,
  };
const NETWORKS = {
    facebook:  { name:'Facebook',  icon:_SVG.facebook,  color:'#1877F2', bg:'#e7f0fd' },
    instagram: { name:'Instagram', icon:_SVG.instagram, color:'#E1306C', bg:'#fce4ec' },
    pinterest: { name:'Pinterest', icon:_SVG.pinterest, color:'#E60023', bg:'#fce8e9' },
    tiktok:    { name:'TikTok',    icon:_SVG.tiktok,    color:'#010101', bg:'#f0f0f0' },
  };
const TRIGGERS = {
    new_product:    '🆕 Nouveau produit ajouté',
    new_collection: '📦 Nouvelle collection créée',
    new_promo:      '🏷 Nouvelle promotion activée',
    manual:         '✋ Publication manuelle',
    scheduled:      '⏰ Publication planifiée',
  };
const VARIABLES = [
    ['{{product.name}}',     'Nom du produit'],
    ['{{product.price}}',    'Prix'],
    ['{{product.category}}', 'Catégorie'],
    ['{{collection.name}}',  'Nom de la collection'],
    ['{{promo.code}}',       'Code promo'],
    ['{{promo.discount}}',   '% de réduction'],
    ['{{boutique.name}}',    'Nom de la boutique'],
    ['{{boutique.url}}',     'URL de la boutique'],
    ['{{hashtags}}',         'Hashtags'],
  ];
/* (2026-12-01, sa décision) LES PUBLICATIONS AUTOMATIQUES SONT ÉTEINTES PAR DÉFAUT. Elles ne partaient jamais (le site
   testait « window.Social », toujours faux) ; réparées, elles mettraient en file une publication à chaque offre, produit
   ou collection. Un patron par défaut ne s'allume que si quelqu'un l'a ACTIVÉ lui-même (choixAuto, posé à l'enregistrement
   du patron) — un « enabled: true » hérité de l'ancien défaut ne compte pas. Rien ne PUBLIE seul : la file attend « Publier ». */
const DEFAULT_PATTERNS = [
    {
      id: 'dp-new-product', name: 'Nouveau produit', trigger: 'new_product', enabled: false,
      networks: ['facebook','instagram'],
      template: '✨ Nouveau chez {{boutique.name}} !\n\n👗 {{product.name}}\n💰 {{product.price}}\n\nDécouvrez notre nouvelle arrivée en boutique 🛍️\n\n{{hashtags}}',
      hashtags: ['mode','élégance','nouveauté','fashion','boutique'],
      includeImage: true,
    },
    {
      id: 'dp-new-collection', name: 'Nouvelle collection', trigger: 'new_collection', enabled: false,
      networks: ['facebook','instagram','pinterest'],
      template: '🎉 Nouvelle collection disponible chez {{boutique.name}} !\n\n📦 {{collection.name}}\n\nDécouvrez tous les articles de cette collection sur notre boutique en ligne 👉 {{boutique.url}}\n\n{{hashtags}}',
      hashtags: ['nouvelle collection','mode','élégance','fashion','style'],
      includeImage: true,
    },
    {
      id: 'dp-new-promo', name: 'Promotion', trigger: 'new_promo', enabled: false,
      networks: ['facebook','instagram'],
      template: '🏷️ PROMOTION EXCLUSIVE !\n\n{{promo.discount}} de réduction avec le code : {{promo.code}}\n\nProfitez-en vite sur {{boutique.url}} 🛍️\n\n{{hashtags}}',
      hashtags: ['promo','soldes','réduction','mode','offre'],
      includeImage: false,
    },
  ];
const getPatterns  = () => { try { return JSON.parse(localStorage.getItem(PATTERNS_KEY)) || []; } catch { return []; } };
const savePatterns = (p) => localStorage.setItem(PATTERNS_KEY, JSON.stringify(p));
const getQueue     = () => { try { return JSON.parse(localStorage.getItem(QUEUE_KEY))    || []; } catch { return []; } };
const saveQueue    = (q) => localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
const _getCfg = (key) => localStorage.getItem(key) || '';
const _setCfg = (key, val) => {
    if (val) localStorage.setItem(key, val); else localStorage.removeItem(key);
    TursoDB.setConfig(key.replace('elg_',''), val || '').catch(_logEchec('setConfig'));
  };
const _netEnabled  = (net) => _getCfg(`elg_${net}_enabled`) === '1';
const _autoPublishEnabled = () => localStorage.getItem('elg_social_auto_publish') !== '0';
const _allPatterns = () => {
    const stored = getPatterns();
    return DEFAULT_PATTERNS.map(def => {
      const found = stored.find(p => p.id === def.id);
      return found ? { ...def, ...found, enabled: !!(found.enabled && found.choixAuto) } : { ...def };
    }).concat(stored.filter(p => !DEFAULT_PATTERNS.find(d => d.id === p.id)));
  };
const resolveTemplate = (tpl, ctx) => {
    const tags = ctx.hashtags || [];
    const vars = {
      '{{product.name}}':     ctx.product?.name || '',
      '{{product.price}}':    ctx.product ? `${(ctx.product.salePrice||ctx.product.price||0).toFixed(2)} $` : '',
      '{{product.category}}': ctx.product?.category || '',
      '{{collection.name}}':  ctx.collection?.name || '',
      '{{promo.code}}':       ctx.promo?.code || '',
      '{{promo.discount}}':   ctx.promo?.discount ? `${ctx.promo.discount}%` : ctx.promo?.value ? `${ctx.promo.value}$` : '',
      '{{boutique.name}}':    localStorage.getItem('elg_brand_name') || 'SANDRIZA',
      '{{boutique.url}}':     (typeof window !== 'undefined' ? window.location.origin : '') || 'https://boutique-elegance.com',
      '{{hashtags}}':         tags.map(h => h.startsWith('#') ? h : `#${h}`).join(' '),
    };
    return Object.entries(vars).reduce((s,[k,v]) => s.replaceAll(k, v), tpl);
  };
const _fbPost = async (content, imageUrl) => {
    const token  = _getCfg('elg_fb_token');
    const pageId = _getCfg('elg_fb_page_id');
    if (!token || !pageId) return { ok:false, error:'Token ou Page ID manquant' };
    const ep   = imageUrl ? `/${pageId}/photos` : `/${pageId}/feed`;
    const body = imageUrl ? { url:imageUrl, caption:content, access_token:token } : { message:content, access_token:token };
    try {
      const r = await fetch(`https://graph.facebook.com/v18.0${ep}`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body) });
      const d = await r.json();
      return r.ok && (d.id||d.post_id) ? { ok:true, postId:d.id||d.post_id } : { ok:false, error:d.error?.message||`Erreur ${r.status}` };
    } catch(e) { return { ok:false, error:e.message }; }
  };
const _igPost = async (content, imageUrl) => {
    const token = _getCfg('elg_ig_token');
    const igId  = _getCfg('elg_ig_user_id');
    if (!token || !igId) return { ok:false, error:'Token ou Instagram Business ID manquant' };
    if (!imageUrl)       return { ok:false, error:'Instagram requiert une image' };
    try {
      const r1 = await fetch(`https://graph.facebook.com/v18.0/${igId}/media`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ image_url:imageUrl, caption:content, access_token:token }) });
      const d1 = await r1.json();
      if (!r1.ok||!d1.id) return { ok:false, error:d1.error?.message||'Erreur création container IG' };
      const r2 = await fetch(`https://graph.facebook.com/v18.0/${igId}/media_publish`, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ creation_id:d1.id, access_token:token }) });
      const d2 = await r2.json();
      return r2.ok&&d2.id ? { ok:true, postId:d2.id } : { ok:false, error:d2.error?.message||'Erreur publication IG' };
    } catch(e) { return { ok:false, error:e.message }; }
  };
const _pinPost = async (content, imageUrl) => {
    const token   = _getCfg('elg_pin_token');
    const boardId = _getCfg('elg_pin_board_id');
    if (!token || !boardId) return { ok:false, error:'Token ou Board ID manquant' };
    if (!imageUrl)           return { ok:false, error:'Pinterest requiert une image' };
    try {
      const r = await fetch('https://api.pinterest.com/v5/pins', { method:'POST', headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},
        body:JSON.stringify({ board_id:boardId, media_source:{ source_type:'image_url', url:imageUrl }, description:content }) });
      const d = await r.json();
      return r.ok&&d.id ? { ok:true, postId:d.id } : { ok:false, error:d.message||`Erreur ${r.status}` };
    } catch(e) { return { ok:false, error:e.message }; }
  };
const publishEntry = async (entryId) => {
    const queue = getQueue();
    const i = queue.findIndex(e => e.id === entryId);
    if (i < 0) return null;
    const res0 = await TursoDB.marketing('social_reserver', { id: entryId });
    if (!res0.ok) {
      if (res0.status === 409 && res0.actuel) { queue[i] = res0.actuel; TursoDB.setLocalOnly(QUEUE_KEY, queue); }
      const e = new Error(res0.error === 'deja_traitee' ? 'Cette publication a déjà été prise ou publiée ailleurs.' : 'Le serveur n’a pas réservé la publication.');
      e.motif = res0.error; throw e;
    }
    const entry = queue[i];
    const results = {};
    for (const net of (entry.networks||[])) {
      if      (net==='facebook')  results[net] = await _fbPost(entry.content, entry.imageUrl);
      else if (net==='instagram') results[net] = await _igPost(entry.content, entry.imageUrl);
      else if (net==='pinterest') results[net] = await _pinPost(entry.content, entry.imageUrl);
      else results[net] = { ok:false, error:'Publication manuelle requise pour ce réseau' };
    }
    const allOk = Object.values(results).every(r=>r.ok);
    const anyOk = Object.values(results).some(r=>r.ok);
    queue[i] = { ...entry, status: allOk?'published':anyOk?'partial':'failed', publishedAt:new Date().toISOString(), results };
    await TursoDB.marketing('social_resultat', { id: entryId, statut: queue[i].status, resultats: results });
    TursoDB.setLocalOnly(QUEUE_KEY, queue);
    return queue[i];
  };
const _patronsDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    return {
      ok: true,
      peutEcrire: _can('sociaux:edit'),
      declencheurs: Object.keys(TRIGGERS).map((k) => ({ v: k, l: TRIGGERS[k] })),
      reseaux: Object.keys(NETWORKS).map((k) => ({ v: k, l: NETWORKS[k].name || k, icone: NETWORKS[k].icon || '' })),
      variables: VARIABLES.map(([v, l]) => ({ v, l })),
      patrons: _allPatterns().map((p) => ({
        id: p.id, nom: p.name || '', gabarit: p.template || '',
        declencheur: p.trigger || 'manual', declencheurLibelle: TRIGGERS[p.trigger] || p.trigger || '',
        reseaux: (p.networks || []).slice(),
        motsCles: (p.hashtags || []).slice(),
        image: p.includeImage !== false,
        actif: !!p.enabled,
        // Un patron fourni d'origine ne se supprime pas : il se désactive.
        defaut: !!DEFAULT_PATTERNS.find((d) => d.id === p.id),
      })),
    };
  };
const _patronEcrireCoeur = (patch) => {
    if (typeof Staff !== 'undefined' && !Staff.can('sociaux:edit')) return { ok: false, motif: 'droit' };
    const d = (patch && typeof patch === 'object') ? patch : {};
    const nom = String(d.nom || '').trim();
    const gabarit = String(d.gabarit || '').trim();
    if (!nom) return { ok: false, motif: 'nom' };
    if (!gabarit) return { ok: false, motif: 'gabarit' };
    const id = String(d.id || '') || ('pat-' + Date.now().toString(36));
    const data = {
      id, name: nom, template: gabarit,
      trigger: TRIGGERS[d.declencheur] ? d.declencheur : 'manual',
      networks: Array.isArray(d.reseaux) ? d.reseaux.filter((n) => NETWORKS[n]) : [],
      hashtags: Array.isArray(d.motsCles)
        ? d.motsCles.map((h) => String(h).trim().replace(/^#/, '')).filter(Boolean)
        : String(d.motsCles || '').split(',').map((h) => h.trim().replace(/^#/, '')).filter(Boolean),
      includeImage: d.image !== false,
      enabled: d.actif !== false, choixAuto: true,
    };
    const patterns = getPatterns();
    const i = patterns.findIndex((p) => p.id === id);
    if (i >= 0) patterns[i] = { ...patterns[i], ...data }; else patterns.push(data);
    savePatterns(patterns);
    return { ok: true, id, ..._patronsDonnees() };
  };
const _patronBasculerCoeur = (id, actif) => {
    if (typeof Staff !== 'undefined' && !Staff.can('sociaux:edit')) return { ok: false, motif: 'droit' };
    const cle = String(id || '');
    const patterns = getPatterns();
    const i = patterns.findIndex((p) => p.id === cle);
    if (i >= 0) patterns[i].enabled = !!actif;
    else {
      const def = DEFAULT_PATTERNS.find((d) => d.id === cle);
      if (!def) return { ok: false, motif: 'introuvable' };
      // ⚠ Le défaut n'existait pas encore dans la liste enregistrée : on l'y
      // pose, sinon la bascule serait oubliée au prochain chargement.
      patterns.push({ ...def, enabled: !!actif });
    }
    savePatterns(patterns);
    return { ok: true, ..._patronsDonnees() };
  };
const _patronSupprimerCoeur = (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('sociaux:edit')) return { ok: false, motif: 'droit' };
    const cle = String(id || '');
    if (DEFAULT_PATTERNS.find((d) => d.id === cle)) return { ok: false, motif: 'defaut' };
    if (!_allPatterns().find((p) => p.id === cle)) return { ok: false, motif: 'introuvable' };
    savePatterns(getPatterns().filter((p) => p.id !== cle));
    return { ok: true, ..._patronsDonnees() };
  };
const _patronApercuCoeur = (id) => {
    const p = _allPatterns().find((x) => x.id === String(id || ''));
    if (!p) return { ok: false, motif: 'introuvable' };
    const produit = DB.getProducts().find((pr) => pr.active);
    const ctx = { product: produit, imageUrl: produit && produit.image, hashtags: p.hashtags };
    return {
      ok: true, nom: p.name || '',
      texte: resolveTemplate(p.template, ctx),
      produit: produit ? (produit.name || '') : '',
      reseaux: (p.networks || []).map((n) => (NETWORKS[n] && NETWORKS[n].name) || n),
    };
  };
const _sociauxDonnees = () => {
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    const queue = getQueue();
    const reseau = (n) => ({ cle: n, nom: (NETWORKS[n] || {}).name || n, icone: (NETWORKS[n] || {}).icon || '' });
    const ligne = (e) => ({
      id: e.id,
      patron: e.patternName || '',
      contenu: e.content || '',
      image: !!e.imageUrl,
      reseaux: (e.networks || []).map(reseau),
      statut: e.status || '',
      creee: e.createdAt ? new Date(e.createdAt).toLocaleString('fr-CA') : '',
      // (2026-11-22, lot 2) La date prévue, la retenue (alerte stock) et le lien suivi.
      prevue: e.scheduledAt || '', retenue: e.status === 'held', motifRetenue: e.heldReason || '',
      produitId: e.produitId || '', lienCode: e.lienCode || '',
      partie: e.publishedAt ? new Date(e.publishedAt).toLocaleString('fr-CA') : '',
      // Le détail par réseau : c'est lui qui distingue « tout est parti » de
      // « deux sur trois ».
      resultats: Object.keys(e.results || {}).map((k) => ({
        reseau: (NETWORKS[k] || {}).name || k,
        ok: !!(e.results[k] && e.results[k].ok),
        detail: (e.results[k] && (e.results[k].error || e.results[k].id)) || '',
      })),
    });
    const enAttente = queue.filter((e) => e.status === 'pending' || e.status === 'held')
      .sort((a, b) => String(a.scheduledAt || a.createdAt).localeCompare(String(b.scheduledAt || b.createdAt)));
    const passees = queue.filter((e) => e.status !== 'pending' && e.status !== 'held')
      .sort((a, b) => new Date(b.publishedAt || b.createdAt) - new Date(a.publishedAt || a.createdAt));
    return {
      peutModifier: _can('sociaux:edit'),
      reseauxActifs: Object.keys(NETWORKS).filter((k) => _netEnabled(k)).map(reseau),
      tuiles: {
        enAttente: enAttente.length,
        retenues: queue.filter((e) => e.status === 'held').length,
        publiees: queue.filter((e) => e.status === 'published' || e.status === 'partial').length,
        echouees: queue.filter((e) => e.status === 'failed').length,
        ignorees: queue.filter((e) => e.status === 'skipped').length,
      },
      file: enAttente.map(ligne),
      historique: passees.map(ligne),
    };
  };
const _sociauxPublierCoeur = async (entryId) => {
    if (typeof Staff !== 'undefined' && !Staff.can('sociaux:edit')) return { ok: false, motif: 'droit' };
    const e = getQueue().find((x) => x.id === String(entryId || ''));
    if (!e) return { ok: false, motif: 'introuvable' };
    let r = null;
    try { r = await publishEntry(e.id); } catch (err) { return { ok: false, motif: 'publication', detail: String((err && err.message) || err) }; }
    const statut = (r && r.status) || 'failed';
    return {
      ok: true, statut,
      complet: statut === 'published',
      patron: e.patternName || '',
      resultats: Object.keys((r && r.results) || {}).map((k) => ({
        reseau: (NETWORKS[k] || {}).name || k,
        ok: !!(r.results[k] && r.results[k].ok),
        detail: (r.results[k] && r.results[k].error) || '',
      })),
    };
  };
const _sociauxPublierToutCoeur = async () => {
    if (typeof Staff !== 'undefined' && !Staff.can('sociaux:edit')) return { ok: false, motif: 'droit' };
    const pending = getQueue().filter((e) => e.status === 'pending');
    if (!pending.length) return { ok: false, motif: 'file_vide' };
    let completes = 0, partielles = 0, echecs = 0;
    for (const e of pending) {
      let r = null;
      try { r = await publishEntry(e.id); } catch (err) { r = null; }
      const s = (r && r.status) || 'failed';
      if (s === 'published') completes++;
      else if (s === 'partial') partielles++;
      else echecs++;
    }
    return { ok: true, tentees: pending.length, completes, partielles, echecs };
  };
const _sociauxIgnorerCoeur = (entryId) => {
    if (typeof Staff !== 'undefined' && !Staff.can('sociaux:edit')) return { ok: false, motif: 'droit' };
    const queue = getQueue();
    const i = queue.findIndex((e) => e.id === String(entryId || ''));
    if (i < 0) return { ok: false, motif: 'introuvable' };
    queue[i].status = 'skipped';
    queue[i].publishedAt = new Date().toISOString();
    saveQueue(queue);
    return { ok: true, patron: queue[i].patternName || '' };
  };
const _peutSoc = () => (typeof Staff === 'undefined') || Staff.can('sociaux:edit');
const _prodPar = (id) => { try { return (DB.getProducts() || []).find((p) => p && String(p.id) === String(id)) || null; } catch (e) { return null; } };
const _produitDispo = (p) => {
    if (!p) return true;
    if (p.active === false) return false;
    let cles = [];
    try { cles = (DB.validStockKeys ? DB.validStockKeys(p) : Object.keys(p.stock || {})) || []; } catch (e) { cles = Object.keys(p.stock || {}); }
    if (!cles.length) return true;
    return cles.some((k) => (DB.stockVariante ? DB.stockVariante(p, k) : Number((p.stock || {})[k]) || 0) > 0);
  };
const _majLocale = (entree) => {
    if (!entree || !entree.id) return;
    const q = getQueue(); const i = q.findIndex((e) => e.id === entree.id);
    if (i >= 0) q[i] = entree; else q.push(entree);
    try { TursoDB.setLocalOnly(QUEUE_KEY, q); } catch (e) { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); }
  };
const _refus = (r) => ({ ok: false, motif: (r && (r.error || r.motif)) || 'echec' });
const _codeLien = () => {
    const a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let c = ''; const r = new Uint32Array(7);
    try { crypto.getRandomValues(r); } catch (e) { for (let i = 0; i < 7; i++) r[i] = Math.floor(Math.random() * 1e9); }
    for (let i = 0; i < 7; i++) c += a[r[i] % a.length];
    return c;
  };
const _liensSuivisCoeur = async (demandes) => {
    if (!_peutSoc()) return { ok: false, motif: 'droit' };
    const base = (typeof Newsletter !== 'undefined' && Newsletter.siteUrl) ? Newsletter.siteUrl() : 'https://www.sandriza.com/';
    const liens = (Array.isArray(demandes) ? demandes : []).slice(0, 20).map((d) => ({
      code: _codeLien(), url: String((d && d.url) || base), reseau: String((d && d.reseau) || ''),
      variante: String((d && d.variante) || ''), pub: String((d && d.pub) || ''),
      produit: String((d && d.produit) || ''), titre: String((d && d.titre) || '').slice(0, 160),
    }));
    if (!liens.length) return { ok: false, motif: 'aucun_lien' };
    try {
      const r = await fetch('s.php', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ a: 'creer', liens }) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.ok) return { ok: false, motif: (j && j.motif) || 'lien' };
      const court = base.replace(/\/+$/, '') + '/s.php?c=';
      return { ok: true, liens: liens.filter((l) => (j.codes || []).indexOf(l.code) >= 0).map((l) => Object.assign({ court: court + l.code }, l)) };
    } catch (e) { return { ok: false, motif: 'injoignable' }; }
  };
const _sociauxStatsCoeur = async () => {
    if (typeof Staff !== 'undefined' && !Staff.can('sociaux')) return { ok: false, motif: 'droit' };
    let liens = [];
    try {
      const r = await fetch('s.php?stats=1', { credentials: 'include', cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.ok) return { ok: false, motif: (j && j.motif) || 'stats' };
      liens = j.liens || [];
    } catch (e) { return { ok: false, motif: 'injoignable' }; }
    const ventes = {};
    try {
      (DB.getOrders() || []).forEach((o) => {
        const c = o && o.sourceSociale; if (!c) return;
        if (['cancelled', 'refunded'].indexOf(String(o.status || '')) >= 0) return;
        const v = ventes[c] || (ventes[c] = { n: 0, total: 0 });
        v.n++; v.total += Number(o.total || 0);
      });
    } catch (e) {}
    const q = getQueue();
    const parPub = {};
    const lignes = liens.map((l) => {
      const v = ventes[l.code] || { n: 0, total: 0 };
      const x = { code: l.code, reseau: l.reseau, variante: l.variante, pub: l.pub, titre: l.titre, produit: l.produit,
        cree: l.cree, clics: l.clics || 0, ventes: v.n, revenu: Math.round(v.total * 100) / 100, dernier: l.dernier || '' };
      if (l.pub) (parPub[l.pub] = parPub[l.pub] || []).push(x);
      return x;
    });
    // A/B : la gagnante de chaque publication qui a deux variantes.
    Object.keys(parPub).forEach((k) => {
      const g = parPub[k].filter((x) => x.variante === 'A' || x.variante === 'B');
      if (g.length < 2) return;
      const tot = g.reduce((a, x) => a + x.clics, 0);
      if (tot < 10) { g.forEach((x) => { x.ab = 'tot'; }); return; }   // trop tôt pour dire
      g.sort((a, b) => (b.ventes - a.ventes) || (b.clics - a.clics));
      g[0].ab = 'gagne'; g.slice(1).forEach((x) => { x.ab = 'perd'; });
    });
    // Les MOTS-CLICS qui rapportent : ceux des publications de la file, pondérés par leurs clics.
    const mots = {};
    q.forEach((e) => {
      if (!e.lienCode || !Array.isArray(e.motsCles)) return;
      const l = lignes.find((x) => x.code === e.lienCode); if (!l) return;
      e.motsCles.forEach((m) => { const k = String(m).toLowerCase(); const y = mots[k] || (mots[k] = { mot: k, clics: 0, ventes: 0, n: 0 }); y.clics += l.clics; y.ventes += l.ventes; y.n++; });
    });
    const motsTries = Object.keys(mots).map((k) => mots[k]).sort((a, b) => (b.ventes - a.ventes) || (b.clics - a.clics)).slice(0, 15);
    const tot = lignes.reduce((a, x) => ({ clics: a.clics + x.clics, ventes: a.ventes + x.ventes, revenu: a.revenu + x.revenu }), { clics: 0, ventes: 0, revenu: 0 });
    return { ok: true, liens: lignes, totaux: tot, motsCles: motsTries };
  };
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
const _sociauxPlanifierCoeur = async (pub) => {
    if (!_peutSoc()) return { ok: false, motif: 'droit' };
    const p = pub || {};
    const reseaux = (Array.isArray(p.reseaux) ? p.reseaux : []).filter((n) => ['facebook', 'instagram', 'pinterest', 'tiktok'].indexOf(n) >= 0);
    if (!reseaux.length) return { ok: false, motif: 'sans_reseau' };
    if (!String(p.contenu || '').trim()) return { ok: false, motif: 'sans_texte' };
    const quand = String(p.quand || '');
    if (quand && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(quand)) return { ok: false, motif: 'date' };
    let imageUrl = null;
    if (p.image) {
      try { imageUrl = await TursoDB.uploadObjectIfDataUrl(String(p.image), 'social'); }
      catch (e) { return { ok: false, motif: 'image', detail: String((e && e.message) || e) }; }
    }
    const entree = {
      id: 'sq-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      patternId: null, patternName: String(p.titre || 'Publication IA').slice(0, 120),
      networks: reseaux, content: String(p.contenu), imageUrl,
      scheduledAt: quand ? new Date(quand).toISOString() : null,
      produitId: p.produitId || null, lien: p.lien || null, lienCode: p.lienCode || null,
      motsCles: Array.isArray(p.motsCles) ? p.motsCles.slice(0, 30) : [], variante: p.variante || null, pub: p.pub || null,
    };
    // L'alerte stock dès le départ : un produit déjà en rupture ne part pas.
    const prod = entree.produitId ? _prodPar(entree.produitId) : null;
    const r = await TursoDB.marketing('social_ajouter', { entree });
    if (!r || !r.ok) return _refus(r);
    _majLocale(r.entree || entree);
    if (prod && !_produitDispo(prod)) await _sociauxRetenirCoeur(entree.id, true, 'rupture');
    return { ok: true, id: entree.id, quand: entree.scheduledAt, retenue: !!(prod && !_produitDispo(prod)) };
  };
const _sociauxReplanifierCoeur = async (id, quand) => {
    if (!_peutSoc()) return { ok: false, motif: 'droit' };
    const q = String(quand || '');
    const iso = q ? new Date(q).toISOString() : '';
    if (q && isNaN(Date.parse(q))) return { ok: false, motif: 'date' };
    const r = await TursoDB.marketing('social_replanifier', { id: String(id || ''), scheduledAt: iso });
    if (!r || !r.ok) return _refus(r);
    _majLocale(r.entree);
    return { ok: true, quand: iso };
  };
const _sociauxRetenirCoeur = async (id, retenir, motif) => {
    if (!_peutSoc()) return { ok: false, motif: 'droit' };
    const r = await TursoDB.marketing('social_retenir', { id: String(id || ''), retenir: !!retenir, motif: String(motif || '') });
    if (!r || !r.ok) return _refus(r);
    _majLocale(r.entree);
    return { ok: true };
  };
const _recyclageDonnees = (stats) => {
    const q = getQueue(); const out = [];
    const vu = {};
    q.forEach((e) => {
      if (e.status !== 'held' || !e.produitId) return;
      const p = _prodPar(e.produitId); if (!p || !_produitDispo(p)) return;
      vu[e.produitId] = 1;
      out.push({ sorte: 'retour', id: e.id, produitId: e.produitId, produit: p.name || '', texte: String(e.content || '').slice(0, 160),
        motsCles: e.motsCles || [], reseaux: e.networks || [] });
    });
    const liens = (stats && stats.liens) || [];
    const limite = Date.now() - 30 * 864e5;
    q.filter((e) => (e.status === 'published' || e.status === 'partial') && e.produitId && e.lienCode && Date.parse(e.publishedAt) < limite)
      .forEach((e) => {
        if (vu[e.produitId]) return;
        const l = liens.find((x) => x.code === e.lienCode);
        if (!l || !(l.ventes >= 1 || l.clics >= 5)) return;
        const p = _prodPar(e.produitId); if (!p || !_produitDispo(p)) return;
        vu[e.produitId] = 1;
        out.push({ sorte: 'succes', id: e.id, produitId: e.produitId, produit: p.name || '', texte: String(e.content || '').slice(0, 160),
          motsCles: e.motsCles || [], reseaux: e.networks || [], clics: l.clics, ventes: l.ventes });
      });
    return out.slice(0, 8);
  };
const _sociauxRecyclageCoeur = async () => {
    let st = null;
    try { st = await _sociauxStatsCoeur(); } catch (e) { st = null; }
    return { ok: true, items: _recyclageDonnees(st && st.ok ? st : null) };
  };
const _sociauxViderHistoriqueCoeur = () => {
    if (typeof Staff !== 'undefined' && !Staff.can('sociaux:edit')) return { ok: false, motif: 'droit' };
    const q = getQueue();
    const restant = q.filter((e) => e.status === 'pending' || e.status === 'held');
    const efface = q.length - restant.length;
    saveQueue(restant);
    return { ok: true, efface };
  };
const _SOC_CLES = {
    facebook:  { court: 'fb_token',  extra: 'fb_page_id',     extraLbl: 'Identifiant de la Page',
                 aide: 'Jeton de longue durée (Page Access Token) — Meta for Developers → Graph API Explorer.' },
    instagram: { court: 'ig_token',  extra: 'ig_user_id',     extraLbl: 'Identifiant du compte professionnel',
                 aide: 'Jeton Instagram Business — même application Meta, avec l’API Instagram Graph activée.' },
    pinterest: { court: 'pin_token', extra: 'pin_board_id',   extraLbl: 'Identifiant du tableau',
                 aide: 'Jeton Pinterest v5 — developers.pinterest.com → Mon application.' },
    tiktok:    { court: 'tt_token',  extra: 'tt_open_id',     extraLbl: 'Open ID',
                 aide: 'Jeton TikTok for Business — developers.tiktok.com (validation de l’application requise).' },
  };
const _socLire = (net, quoi) => {
    const d = _SOC_CLES[net]; if (!d) return '';
    if (quoi === 'token') return _getCfg('elg_' + d.court) || _getCfg('elg_' + net + '_token') || '';
    return _getCfg('elg_' + d.extra) || '';
  };
const _socEcrire = (net, quoi, val) => {
    const d = _SOC_CLES[net]; if (!d) return;
    if (quoi === 'token') {
      _setCfg('elg_' + d.court, val);          // celle que la publication lit
      _setCfg('elg_' + net + '_token', val);   // celle que l'ancien écran écrivait
    } else {
      _setCfg('elg_' + d.extra, val);
    }
  };
const _sociauxConfigDonnees = () => {
    const peut = (typeof Staff === 'undefined') || Staff.can('sociaux:edit');
    const reseaux = Object.keys(_SOC_CLES).map((k) => ({
      cle: k, nom: (NETWORKS[k] || {}).name || k,
      actif: _netEnabled(k),
      // ⚠ Le jeton lui-même ne sort pas : un booléen suffit à dire l'essentiel.
      jetonPose: !!_socLire(k, 'token'),
      extraLabel: _SOC_CLES[k].extraLbl,
      extraValeur: _socLire(k, 'extra'),
      aide: _SOC_CLES[k].aide,
      testable: (k === 'facebook' || k === 'instagram'),
    }));
    return { ok: true, peutEcrire: peut, reseaux, autoPublication: _autoPublishEnabled() };
  };
const _sociauxConfigEcrireCoeur = (net, champ, valeur) => {
    if (typeof Staff !== 'undefined' && !Staff.can('sociaux:edit')) return { ok: false, motif: 'droit' };
    if (!_SOC_CLES[net]) return { ok: false, motif: 'invalide' };
    if (champ === 'actif') _setCfg('elg_' + net + '_enabled', valeur ? '1' : '0');
    else if (champ === 'token' || champ === 'extra') _socEcrire(net, champ, String(valeur == null ? '' : valeur).trim());
    else if (champ === 'auto') _setCfg('elg_social_auto_publish', valeur ? '1' : '0');
    else return { ok: false, motif: 'invalide' };
    return Object.assign({ ok: true }, _sociauxConfigDonnees());
  };
const _sociauxTesterCoeur = async (net) => {
    const jeton = _socLire(net, 'token');
    if (!jeton) return { ok: false, motif: 'invalide', detail: 'Aucun jeton enregistré pour ce réseau.' };
    try {
      if (net === 'facebook') {
        const r = await fetch('https://graph.facebook.com/v18.0/me?access_token=' + encodeURIComponent(jeton));
        const d = await r.json().catch(() => ({}));
        return (r.ok && d.id)
          ? { ok: true, quoi: 'Page : ' + (d.name || d.id) }
          : { ok: false, motif: 'refus', detail: (d && d.error && d.error.message) || 'Réponse inattendue.' };
      }
      if (net === 'instagram') {
        const id = _socLire(net, 'extra');
        if (!id) return { ok: false, motif: 'invalide', detail: 'Identifiant du compte professionnel manquant.' };
        const r = await fetch('https://graph.facebook.com/v18.0/' + encodeURIComponent(id)
          + '?fields=name,username&access_token=' + encodeURIComponent(jeton));
        const d = await r.json().catch(() => ({}));
        return (r.ok && d.id)
          ? { ok: true, quoi: '@' + (d.username || d.name || d.id) }
          : { ok: false, motif: 'refus', detail: (d && d.error && d.error.message) || 'Réponse inattendue.' };
      }
      return { ok: false, motif: 'invalide', detail: 'Aucun test automatique pour ce réseau.' };
    } catch (e) {
      return { ok: false, motif: 'reseau', detail: String((e && e.message) || e) };
    }
  };
return { _sociauxDonnees, _sociauxPublierCoeur, _sociauxPublierToutCoeur, _sociauxIgnorerCoeur, _sociauxViderHistoriqueCoeur, _sociauxPlanifierCoeur, _sociauxReplanifierCoeur, _sociauxRetenirCoeur, _liensSuivisCoeur, _sociauxStatsCoeur, _sociauxRecyclageCoeur, _meilleursMoments, _sociauxConfigDonnees, _sociauxConfigEcrireCoeur, _sociauxTesterCoeur, _patronsDonnees, _patronEcrireCoeur, _patronBasculerCoeur, _patronSupprimerCoeur, _patronApercuCoeur };
})();
return { Newsletter, Social, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["sociaux","sociaux:edit"] };
};
