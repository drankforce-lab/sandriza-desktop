'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/analytique.js) depuis promo.js, loyalty.js, livechat.js, analytics.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Toast, Social, window, Date, Math, console } = env;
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
const DB = env.db;
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Promo = (() => {
const KEYS = { promos:'elg_promos', coupons:'elg_coupons', giftcards:'elg_giftcards' };
const getPromos   = () => { try { return JSON.parse(localStorage.getItem(KEYS.promos))||[]; } catch { return []; } };
const getCoupons  = () => { try { return JSON.parse(localStorage.getItem(KEYS.coupons))||[]; } catch { return []; } };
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
return { getPromos, getCoupons, isActive };
})();
const Loyalty = (() => {
const KEYS = { surveys:'elg_surveys', responses:'elg_survey_responses', invites:'elg_survey_invites' };
const getSurveys   = () => { try { return JSON.parse(localStorage.getItem(KEYS.surveys))||[];   } catch { return []; } };
const getResponses = () => { try { return JSON.parse(localStorage.getItem(KEYS.responses))||[]; } catch { return []; } };
const getInvites   = () => { try { return JSON.parse(localStorage.getItem(KEYS.invites))||[];   } catch { return []; } };
const getStatsKPIs = () => {
    const surveys   = getSurveys();
    const responses = getResponses();
    const invites   = getInvites();
    const ratings   = responses.flatMap(r => Object.values(r.answers||{}).filter(v => typeof v==='number' && v>=1 && v<=5));
    const avgRating = ratings.length ? parseFloat((ratings.reduce((a,b)=>a+b,0)/ratings.length).toFixed(1)) : null;
    const rate = invites.length ? Math.round(responses.length / invites.length * 100) : 0;
    return { activeSurveys:surveys.filter(s=>s.active).length, totalInvites:invites.length, totalResponses:responses.length, responseRate:rate, avgRating };
  };
return { getStatsKPIs };
})();
const LiveChat = (() => {
const KEY_SESS = 'elg_chat_sessions';
const CHAT_HEURES        = 24;
const CHAT_ATTENTE_JOURS = 30;
const _encoreConservable = (s) => {
    const ne = new Date(s && s.createdAt).getTime();
    if (!ne) return false;
    const age = Date.now() - ne;
    if (age <= CHAT_HEURES * 3600000) return true;
    const attend = (typeof _aBesoinDeNous === 'function') ? _aBesoinDeNous(s) : false;
    return attend && age <= CHAT_ATTENTE_JOURS * 86400000;
  };
const getSessions = () => { try { const all=JSON.parse(localStorage.getItem(KEY_SESS)||'[]'); return all.filter(_encoreConservable); } catch { return []; } };
const KEY_RATINGS = 'elg_chat_ratings';
const _getRatings = () => { try { return JSON.parse(localStorage.getItem(KEY_RATINGS)||'[]'); } catch { return []; } };
const _AUTO_LEGS = ['Etes-vous toujours la', 'Are you still there',
    "Merci d'avoir contacte le support", 'Merci d’avoir contacte le support',
    'Thank you for contacting SANDRIZA'];
const _sansAccent = (t) => {
    try { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    catch (e) { return String(t || ''); }
  };
const _estAuto = (m, i) => {
    if (!m || m.sender !== 'agent') return false;
    if (m.auto) return true;
    if (i === 0) return true;
    const t = _sansAccent(m.text);
    return _AUTO_LEGS.some((d) => t.indexOf(_sansAccent(d)) === 0);
  };
const _aRepondu = (s) => {
    const m = s.messages || [];
    let q = -1;
    for (let k = m.length - 1; k >= 0; k--) if (m[k].sender === 'visitor') { q = k; break; }
    if (q < 0) return true;                       // aucune question : rien a repondre
    for (let k = q + 1; k < m.length; k++) if (m[k].sender === 'agent' && !_estAuto(m[k], k)) return true;
    return false;
  };
const _humainDedans = (s) => (s.messages || []).some((m, i) => m.sender === 'agent' && !m.aiGenerated && !_estAuto(m, i));
const _aBesoinDeNous = (s) => {
    if (!s) return false;
    if (s.offline) return true;                   // une demande hors ligne attend toujours quelqu'un
    if (!(s.messages || []).length) return false; // une coquille vide n'attend personne
    if (_humainDedans(s)) return true;
    return !_aRepondu(s);
  };
const getSatisfactionStats = () => {
    const sessions  = getSessions();
    const archived  = _getRatings();
    // Satisfaction depuis les sessions actives
    const sessRated = sessions.filter(s => s.satisfaction?.score !== undefined).map(s => ({
      name: s.visitorName, score: s.satisfaction.score,
      comment: s.satisfaction.comment||'', ts: s.satisfaction.ts
    }));
    // + satisfaction archivée (sessions IA purgées)
    const allRated  = [...sessRated, ...archived];
    const satisfied = allRated.filter(r => r.score === true);
    return {
      total:       sessions.length,
      rated:       allRated.length,
      satisfied:   satisfied.length,
      unsatisfied: allRated.length - satisfied.length,
      rate:        allRated.length ? Math.round(satisfied.length / allRated.length * 100) : null,
      comments:    allRated.filter(r => r.comment)
    };
  };
return { getSatisfactionStats };
})();
const Analytics = (() => {
const CAMPS_KEY = 'elg_campaigns';
let _campSeq = parseInt(localStorage.getItem('elg_camp_seq')||'0');
const cid = () => { _campSeq++; localStorage.setItem('elg_camp_seq',String(_campSeq)); return `camp_${String(_campSeq).padStart(4,'0')}_${Math.random().toString(36).slice(2, 8)}`; };
const getCampaigns = () => { try { return JSON.parse(localStorage.getItem(CAMPS_KEY))||[]; } catch { return []; } };
const putCampaigns = v => localStorage.setItem(CAMPS_KEY, JSON.stringify(v));
const fmt  = n => `${parseFloat(n||0).toFixed(2)} $`;
const nowISO = () => new Date().toISOString();
const SEG_META = {
    prospect: { label:'Prospect',  color:'var(--c-text-muted)',   bg:'var(--c-bg-alt)',         desc:'Inscrits sans achat'     },
    nouveau:  { label:'Nouveau',   color:'#2563eb',               bg:'#eff6ff',                  desc:'1 commande'              },
    regulier: { label:'Régulier',  color:'#16a34a',               bg:'#f0fdf4',                  desc:'2 à 4 commandes'         },
    vip:      { label:'VIP',       color:'var(--c-accent-dark)',  bg:'var(--c-accent-light)',     desc:'5+ cmd ou 500 $+'        },
    inactif:  { label:'Inactif',   color:'#9ca3af',               bg:'#f9fafb',                  desc:'Aucun achat depuis 90j'  },
  };
const _segmentCoeur = ({ orderCount, totalSpent, daysSince }) =>
    !orderCount                                  ? 'prospect'
      : (daysSince != null && daysSince > 90)    ? 'inactif'
      : (totalSpent >= 500 || orderCount >= 5)   ? 'vip'
      : orderCount >= 2                          ? 'regulier'
      : 'nouveau';
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _enrichOrders = () => {
    const orders = DB.getOrders().filter(o => o.status !== 'cancelled');
    const discPromos = (typeof Promo !== 'undefined') ? Promo.getPromos().filter(p => p.type === 'discount') : [];
    return orders.map(o => {
      const od = new Date(o.createdAt);
      const concurrent = discPromos.filter(p => {
        const s = p.startDate ? new Date(p.startDate) : new Date(0);
        const e = p.endDate ? new Date(p.endDate) : new Date(8640000000000000);
        return od >= s && od <= e;
      });
      return {
        ...o,
        isPromoBuy: (o.autoDiscount > 0) || !!o.couponCode,
        promoNames: concurrent.map(p => p.name),
        totalSavings: parseFloat(((o.autoDiscount||0) + (o.couponDiscount||0)).toFixed(2))
      };
    });
  };
const _segmentCustomers = () => {
    const users = DB.getUsers().filter(u => u.role === 'customer' && !u.deleted);
    const orders = DB.getOrders().filter(o => o.status !== 'cancelled');
    const nowMs = Date.now();
    // (2026-10-19, lot M) Les commandes INDEXÉES par client en UNE passe — avant, chaque client reparcourait
    // toutes les commandes (clients × commandes), ce qui figeait la page sur une grosse boutique.
    const parClient = new Map();
    orders.forEach(o => { const l = parClient.get(o.userId); if (l) l.push(o); else parClient.set(o.userId, [o]); });
    return users.map(u => {
      const uOrders = (parClient.get(u.id) || []).slice().sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
      const lastO = uOrders[0] ? new Date(uOrders[0].createdAt) : null;
      const daysSince = lastO ? Math.floor((nowMs - lastO) / 86400000) : null;
      const isPromo = uOrders.some(o => o.autoDiscount > 0 || !!o.couponCode);
      const totalSpent = parseFloat(uOrders.reduce((s,o) => s + (o.total||0), 0).toFixed(2));
      const orderCount = uOrders.length;
      const segment = _segmentCoeur({ orderCount, totalSpent, daysSince });
      return { ...u, orderCount, totalSpent, lastO, daysSince, isPromo, segment };
    });
  };
const _monthlyRevenue = (n = 6) => {
    const orders = DB.getOrders().filter(o => o.status !== 'cancelled');
    const result = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
      const y = d.getFullYear(), m = d.getMonth();
      const label = d.toLocaleDateString('fr-CA', { month:'short' }).replace('.','');
      const mo = orders.filter(o => { const od = new Date(o.createdAt); return od.getFullYear() === y && od.getMonth() === m; });
      const rev = parseFloat(mo.reduce((s,o) => s + (o.total||0), 0).toFixed(2));
      const promoRev = parseFloat(mo.filter(o => o.autoDiscount > 0 || !!o.couponCode).reduce((s,o) => s + (o.total||0), 0).toFixed(2));
      result.push({ label, rev, promoRev });
    }
    return result;
  };
const _promoPerf = () => {
    const discPromos = (typeof Promo !== 'undefined') ? Promo.getPromos().filter(p => p.type === 'discount') : [];
    const coupons    = (typeof Promo !== 'undefined') ? Promo.getCoupons() : [];
    const orders = DB.getOrders().filter(o => o.status !== 'cancelled');
    const res = [];

    discPromos.forEach(p => {
      const s = p.startDate ? new Date(p.startDate) : new Date(0);
      const e = p.endDate ? new Date(p.endDate) : new Date(8640000000000000);
      const po = orders.filter(o => { const od = new Date(o.createdAt); return od >= s && od <= e && o.autoDiscount > 0; });
      res.push({
        id: p.id, name: p.name, type: 'discount',
        badge: p.discountType === 'percent' ? `-${p.discountValue}%` : `-${p.discountValue} $`,
        scope: p.appliesTo === 'all' ? 'Toute boutique' : p.appliesTo === 'category' ? (p.categories||[]).map(c => CAT_LABELS[c]||c).join(', ') : 'Produits spéc.',
        period: `${p.startDate ? new Date(p.startDate).toLocaleDateString('fr-CA') : '∞'} → ${p.endDate ? new Date(p.endDate).toLocaleDateString('fr-CA') : '∞'}`,
        orders: po.length,
        revenue: parseFloat(po.reduce((s,o) => s + (o.total||0), 0).toFixed(2)),
        savings: parseFloat(po.reduce((s,o) => s + (o.autoDiscount||0), 0).toFixed(2)),
        active: (typeof Promo !== 'undefined') && Promo.isActive(p)
      });
    });

    coupons.forEach(c => {
      const co = orders.filter(o => o.couponCode === c.code);
      res.push({
        id: c.id, name: c.name || c.code, type: 'coupon',
        badge: c.type === 'percent' ? `${c.value}%` : c.type === 'freeshipping' ? 'Livraison gratuite' : `${c.value} $`,
        scope: `Code: ${c.code}`,
        period: `${c.startDate ? new Date(c.startDate).toLocaleDateString('fr-CA') : '—'} → ${c.endDate ? new Date(c.endDate).toLocaleDateString('fr-CA') : '—'}`,
        orders: co.length,
        revenue: parseFloat(co.reduce((s,o) => s + (o.total||0), 0).toFixed(2)),
        savings: parseFloat(co.reduce((s,o) => s + (o.couponDiscount||0), 0).toFixed(2)),
        active: (typeof Promo !== 'undefined') && Promo.isActive(c)
      });
    });

    return res.sort((a,b) => b.orders - a.orders);
  };
const _socialPosts = () => {
    const queue = (() => { try { return JSON.parse(localStorage.getItem('elg_social_queue'))||[]; } catch { return []; } })()
      .filter(e => e.status === 'published' || e.status === 'partial')
      .sort((a,b) => new Date(b.publishedAt||b.createdAt) - new Date(a.publishedAt||a.createdAt));
    const orders = DB.getOrders().filter(o => o.status !== 'cancelled');
    const H48 = 48 * 3600000;
    return queue.map(post => {
      const pd = new Date(post.publishedAt||post.createdAt);
      const rel = orders.filter(o => { const od = new Date(o.createdAt); return od >= pd && od <= new Date(pd.getTime() + H48); });
      return { ...post, orders48h: rel.length, revenue48h: parseFloat(rel.reduce((s,o) => s + (o.total||0), 0).toFixed(2)) };
    }).slice(0, 20);
  };
const _getAudienceCount = (seg, customers) => {
    if (!customers) customers = _segmentCustomers();
    if (seg === 'all')   return customers.filter(c => c.email).length;
    if (seg === 'promo') return customers.filter(c => c.isPromo && c.email).length;
    return customers.filter(c => c.segment === seg && c.email).length;
  };
const _anCan = (p) => { try { return typeof Staff === 'undefined' ? true : Staff.can(p); } catch { return true; } };
const _anPeut = () => ({ vue: _anCan('analytics'), edit: _anCan('analytics:edit') });
const _anSiteUrl = () => { try { return window.location.href.replace(/#.*/, '').replace(/\?.*/, ''); } catch { return ''; } };
const _analyticsOverviewCoeur = () => {
    const orders = _enrichOrders();
    const totalRev = +(orders.reduce((s, o) => s + (o.total || 0), 0)).toFixed(2);
    const promoOrders = orders.filter(o => o.isPromoBuy);
    const promoRev = +(promoOrders.reduce((s, o) => s + (o.total || 0), 0)).toFixed(2);
    const customers = _segmentCustomers();
    const monthly = _monthlyRevenue(6);
    const prodMap = {};
    orders.forEach(o => (o.items || []).forEach(i => { if (!prodMap[i.productId]) prodMap[i.productId] = { name: i.name, qty: 0, rev: 0 }; prodMap[i.productId].qty += i.quantity; prodMap[i.productId].rev += (i.subtotal || i.price * i.quantity); }));
    const loy = (typeof Loyalty !== 'undefined') ? Loyalty.getStatsKPIs() : null;
    return {
      peut: _anPeut(),
      totalRev, orderCount: orders.length, promoRev,
      pctPromo: orders.length ? Math.round(promoOrders.length / orders.length * 100) : 0,
      activeCustomers: customers.filter(c => c.orderCount > 0 && c.segment !== 'inactif').length,
      totalCustomers: customers.length,
      avgOrder: orders.length ? +(totalRev / orders.length).toFixed(2) : 0,
      loy: (loy && loy.activeSurveys > 0) ? { responseRate: loy.responseRate, totalResponses: loy.totalResponses, totalInvites: loy.totalInvites, avgRating: loy.avgRating } : null,
      monthly: monthly.map(m => ({ label: m.label, rev: m.rev, promoRev: m.promoRev })),
      topProds: Object.values(prodMap).sort((a, b) => b.rev - a.rev).slice(0, 5).map(p => ({ name: p.name, qty: p.qty, rev: +p.rev.toFixed(2) })),
      recent: [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6).map(o => ({
        num: o.orderNumber || o.id.slice(0, 12), client: (((o.shipping && o.shipping.firstName) || '') + ' ' + ((o.shipping && o.shipping.lastName) || '')).trim(),
        date: new Date(o.createdAt).toLocaleDateString('fr-CA'), promo: o.isPromoBuy ? ((o.couponCode ? o.couponCode + ' ' : '') + 'Offre -' + fmt(o.totalSavings)) : '', total: o.total || 0, status: o.status,
      })),
    };
  };
const _analyticsSegmentsCoeur = (filtre) => {
    const customers = _segmentCustomers();
    const f = filtre || 'all';
    const segCounts = {}; Object.keys(SEG_META).forEach(k => segCounts[k] = 0);
    customers.forEach(c => { if (segCounts[c.segment] !== undefined) segCounts[c.segment]++; });
    const filtered = f === 'all' ? customers : f === 'promo' ? customers.filter(c => c.isPromo) : customers.filter(c => c.segment === f);
    return {
      peut: _anPeut(), filtre: f, total: customers.length, promoCnt: customers.filter(c => c.isPromo).length, segCounts,
      segMeta: Object.entries(SEG_META).map(([k, m]) => ({ key: k, label: m.label, desc: m.desc })),
      filteredTotal: filtered.length, avecCourriel: filtered.filter(c => c.email).length,
      clients: filtered.slice(0, 50).map(c => ({
        nom: ((c.firstName || '') + ' ' + (c.lastName || '')).trim(), email: c.email || '', segment: c.segment, segLabel: (SEG_META[c.segment] || {}).label || c.segment,
        orderCount: c.orderCount, totalSpent: c.totalSpent, lastO: c.lastO ? new Date(c.lastO).toLocaleDateString('fr-CA') : '', daysSince: c.daysSince, isPromo: c.isPromo,
      })),
    };
  };
const _analyticsPromosCoeur = () => {
    const perfs = _promoPerf();
    const orders = _enrichOrders();
    const promoOrdersCount = orders.filter(o => o.isPromoBuy).length;
    return {
      peut: _anPeut(), perfs,
      totaux: {
        count: perfs.length, active: perfs.filter(p => p.active).length, promoOrders: promoOrdersCount,
        promoConvRate: orders.length ? Math.round(promoOrdersCount / orders.length * 100) : 0,
        totalPromoRev: +(perfs.reduce((s, p) => s + p.revenue, 0)).toFixed(2), totalSavings: +(perfs.reduce((s, p) => s + p.savings, 0)).toFixed(2),
      },
    };
  };
const _analyticsSocialCoeur = () => {
    const customers = _segmentCustomers();
    const recs = [];
    const inactive = customers.filter(c => c.segment === 'inactif').length;
    const vip = customers.filter(c => c.segment === 'vip').length;
    const prospects = customers.filter(c => c.segment === 'prospect').length;
    const promoBuyers = customers.filter(c => c.isPromo).length;
    if (inactive > 0) recs.push({ icon: '⚠️', txt: inactive + ' client' + (inactive !== 1 ? 's' : '') + ' inactif' + (inactive !== 1 ? 's' : '') + ' depuis 90j+. Une offre de réactivation pourrait les relancer.', seg: 'inactif' });
    if (vip > 0) recs.push({ icon: '⭐', txt: vip + ' VIP — offre exclusive ou accès avant-première pour les fidéliser.', seg: 'vip' });
    if (prospects > 2) recs.push({ icon: '🎯', txt: prospects + ' prospects sans achat. Une offre de bienvenue pourrait convertir.', seg: 'prospect' });
    if (promoBuyers > 0) recs.push({ icon: '📊', txt: promoBuyers + ' acheteurs promo identifiés. Testez une campagne sans rabais pour mesurer la fidélité.', seg: 'promo' });
    return {
      peut: _anPeut(), base: _anSiteUrl(),
      posts: _socialPosts().map(p => ({ date: new Date(p.publishedAt || p.createdAt).toLocaleDateString('fr-CA'), networks: (p.networks || []).slice(0, 2).join(', '), content: p.content || '', orders48h: p.orders48h, revenue48h: p.revenue48h })),
      recs,
    };
  };
const _analyticsSatisfactionCoeur = () => {
    if (typeof LiveChat === 'undefined' || !LiveChat.getSatisfactionStats) return { peut: _anPeut(), indisponible: true };
    const s = LiveChat.getSatisfactionStats();
    return {
      peut: _anPeut(), rated: s.rated, rate: s.rate, satisfied: s.satisfied, unsatisfied: s.unsatisfied, total: s.total,
      comments: (s.comments || []).slice(0, 10).map(c => ({ score: !!c.score, comment: String(c.comment || ''), name: c.name || '', date: new Date(c.ts).toLocaleDateString('fr-CA', { month: 'short', day: 'numeric' }) })),
    };
  };
const _analyticsCampaignsCoeur = () => ({
    peut: _anPeut(),
    camps: getCampaigns().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).map(c => ({
      id: c.id, name: c.name, promoLabel: c.promoLabel || '', segLabel: (SEG_META[c.segment] || {}).label || c.segment,
      audienceCount: c.audienceCount || 0, channels: (c.channels || []).join(', '), date: new Date(c.createdAt).toLocaleDateString('fr-CA'), status: c.status,
    })),
  });
const _analyticsCampFormCoeur = (segPreset) => {
    const customers = _segmentCustomers();
    const seg0 = segPreset || 'all';
    const promos = (typeof Promo !== 'undefined') ? Promo.getPromos().filter(p => p.type === 'discount' && Promo.isActive(p)) : [];
    return {
      peut: _anPeut(), seg0, audienceCount: _getAudienceCount(seg0, customers),
      promos: promos.map(p => ({ id: p.id, label: p.name + ' — ' + (p.discountType === 'percent' ? '-' + p.discountValue + '%' : '-' + p.discountValue + ' $') })),
    };
  };
const _analyticsAudienceCoeur = (seg) => ({ ok: true, count: _getAudienceCount(seg || 'all') });
const _analyticsCampSaveCoeur = (d, launch) => {
    if (!_anCan('analytics:edit')) return { ok: false, motif: 'droit' };
    d = d || {};
    const name = String(d.name || '').trim(); if (!name) return { ok: false, motif: 'nom' };
    const msg = String(d.message || '').trim(); if (!msg) return { ok: false, motif: 'message' };
    const seg = d.segment || 'all';
    const channels = (Array.isArray(d.channels) ? d.channels : []).filter(c => ['facebook', 'instagram', 'newsletter', 'pinterest'].includes(c));
    const promoId = d.promoId || null;
    const promos = (typeof Promo !== 'undefined') ? Promo.getPromos() : [];
    const promoObj = promoId ? promos.find(p => p.id === promoId) : null;
    const promoLabel = promoObj ? (promoObj.name + ' (' + (promoObj.discountType === 'percent' ? '-' + promoObj.discountValue + '%' : '-' + promoObj.discountValue + ' $') + ')') : null;
    const audienceCount = _getAudienceCount(seg);
    const shouldLaunch = launch !== false;
    const camp = { id: cid(), name, segment: seg, promoId, promoLabel, message: msg, channels, audienceCount, status: shouldLaunch ? 'sent' : 'draft', createdAt: nowISO(), sentAt: shouldLaunch ? nowISO() : null };
    const list = getCampaigns(); list.push(camp); putCampaigns(list);
    let mailCount = 0;
    if (shouldLaunch) {
      const socialCh = channels.filter(c => ['facebook', 'instagram', 'pinterest', 'tiktok'].includes(c));
      if (socialCh.length && typeof Social !== 'undefined') {
        try { Social.triggerPattern('new_promo', { promo: promoObj ? { code: 'RABAIS ' + promoObj.discountValue + (promoObj.discountType === 'percent' ? '%' : ' $'), discount: promoObj.discountType === 'percent' ? promoObj.discountValue : 0, value: promoObj.discountType === 'fixed' ? promoObj.discountValue : 0 } : { code: name, discount: 0 } }); } catch {}
      }
      if (channels.includes('newsletter')) {
        const customers = _segmentCustomers();
        mailCount = (seg === 'all' ? customers : seg === 'promo' ? customers.filter(c => c.isPromo) : customers.filter(c => c.segment === seg)).filter(c => c.email).length;
      }
    }
    // ⚠ (2026-10-19, lot M) Le canal « infolettre » de Publicité N'ENVOIE RIEN : il compte les clients visés.
    // Le dire (`mailEnvoye: false`) plutôt que d'annoncer « N courriels » — l'envoi réel se fait dans Infolettre.
    return { ok: true, launched: shouldLaunch, audienceCount, mailCount, mailEnvoye: false };
  };
const _analyticsCampLaunchCoeur = (id) => {
    if (!_anCan('analytics:edit')) return { ok: false, motif: 'droit' };
    const camps = getCampaigns(); const i = camps.findIndex(c => c.id === id); if (i < 0) return { ok: false, motif: 'introuvable' };
    // (2026-10-19, lot M) Une campagne déjà lancée ne se relance pas (double-clic : deux publications sociales).
    if (camps[i].status && camps[i].status !== 'draft') return { ok: false, motif: 'deja_lancee' };
    camps[i].status = 'sent'; camps[i].sentAt = nowISO(); putCampaigns(camps);
    if (typeof Social !== 'undefined') { try { Social.triggerPattern('new_promo', { promo: { code: camps[i].name, discount: 0 } }); } catch {} }
    return { ok: true };
  };
const _analyticsCampDeleteCoeur = (id) => {
    if (!_anCan('analytics:edit')) return { ok: false, motif: 'droit' };
    putCampaigns(getCampaigns().filter(c => c.id !== id));
    return { ok: true };
  };
return { _analyticsOverviewCoeur, _analyticsSegmentsCoeur, _analyticsPromosCoeur, _analyticsSocialCoeur, _analyticsSatisfactionCoeur, _analyticsCampaignsCoeur, _analyticsCampFormCoeur, _analyticsAudienceCoeur, _analyticsCampSaveCoeur, _analyticsCampLaunchCoeur, _analyticsCampDeleteCoeur };
})();
return { Promo, Loyalty, LiveChat, Analytics, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["analytics","analytics:edit","newsletter"] };
};
