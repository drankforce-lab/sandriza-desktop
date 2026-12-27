'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/achats.js) depuis newsletter.js, prevision.js, importfournisseur.js, bons-commande.js, admin.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console } = env;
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
const configEntree = async (key, id, valeur, sous) => {
    try { await _reliableCall('config_entree', Object.assign({ key, id: String(id), valeur: valeur === undefined ? null : valeur }, sous ? { sous } : {}), 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const configListUpsert = async (key, item, position) => {
    try { await _reliableCall('config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const marketing = async (action, params) => {
    try { const j = await call('mk', Object.assign({ action }, params || {})); return Object.assign({ ok: true }, j || {}); }
    catch (e) { return Object.assign({}, (e && e.data) || {}, { ok: false, status: (e && e.status) || 0, error: ((e && e.data && e.data.error) || (e && e.message) || 'echec') }); }
  };
const bonCommande = async (params) => {
    const p = Object.assign({ jeton: 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10) }, params || {});
    for (let essai = 0; ; essai++) {
      try { return await call('bon_commande', p); }
      catch (e) {
        const d = (e && e.data) || {};
        if (e && e.status && e.status < 500) return { ok: false, motif: d.error || 'echec', ligne: d.ligne, reste: d.reste, detail: (e.status === 413 && refusLisible(e)) || '' };
        if (essai >= 1) return { ok: false, motif: 'reseau', detail: '' };
        await new Promise((r) => setTimeout(r, 900));
      }
    }
  };
const syncSeq = (seq) => _reliableCall('sync_seq', { seq }, 'séquences');
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, bonCommande, syncSeq, configEntree });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const getSeq = () => { try { return JSON.parse(localStorage.getItem(keys.seq)) || {}; } catch { return {}; } };
const _alea = () => {
    try { const b = new Uint8Array(4); crypto.getRandomValues(b); return Array.from(b, (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 6); }
    catch (e) { return Math.random().toString(36).slice(2, 8); }
  };
const nextId = (prefix, existingIds) => {
    const s = getSeq(); let n = (s[prefix] || 0) + 1;
    if (existingIds) { while (existingIds.has(`${prefix}_${String(n).padStart(4,'0')}`)) n++; }
    s[prefix] = n; localStorage.setItem(keys.seq, JSON.stringify(s));
    TursoDB.syncSeq(s).catch(_logEchec('syncSeq'));
    // ⚠ SAUF LES PRODUITS : prod-refs.php reconnaît `\bprod_\d+\b` pour traduire l'identifiant interne en
    // référence publique — avec un suffixe, l'id d'un produit neuf sortirait tel quel en boutique.
    if (prefix === 'prod') return `${prefix}_${String(n).padStart(4,'0')}`;
    return `${prefix}_${String(n).padStart(4,'0')}_${_alea()}`;
  };
const _sanitizeStockVal = v => typeof v === 'number' ? v
    : (v && typeof v === 'object') ? (Number(v.qty ?? v.quantity ?? v.value) || 0)
    : (parseInt(v, 10) || 0);
const _sanitizeStock = stock => {
    if (!stock || typeof stock !== 'object') return {};
    const clean = {};
    Object.keys(stock).forEach(k => { clean[k] = _sanitizeStockVal(stock[k]); });
    return clean;
  };
let _prives = [];
const getProducts    = () => {
    const base = get(keys.products);
    const tous = _prives.length ? base.concat(_prives.filter((x) => !base.some((p) => p.id === x.id))) : base;
    return tous.map(p => p.stock ? { ...p, stock: _sanitizeStock(p.stock) } : p);
  };
const updateProductLocal = (id, data) => {
    const prods = getProducts(); const i = prods.findIndex(p => p.id === id);
    if (i < 0) return null;
    prods[i] = { ...prods[i], ...data };
    TursoDB.setLocalOnly('elg_products', prods);
    return prods[i];
  };
const getSuppliers    = () => { try { return JSON.parse(localStorage.getItem('elg_suppliers')) || []; } catch { return []; } };
const saveSuppliers   = s  => TursoDB.setLocalOnly('elg_suppliers', s);
const _entreeSup = (id, v) => TursoDB.configEntree('suppliers', id, v).then((ok) => { if (!ok) _logEchec('suppliers')(TursoDB.lastListError()); return ok; });
const getSupplierById = (id) => getSuppliers().find(s => s.id === id);
const createSupplier = (data) => {
    const sups = getSuppliers();
    const s = { id: nextId('sup', new Set(sups.map(x => x.id))), createdAt: new Date().toISOString(), active: true, ...data };
    sups.push(s); saveSuppliers(sups);
    // (2026-10-25, audit F1) Le verdict, attendable par l'appelant (non énumérable : il ne part nulle part).
    const _v = _entreeSup(s.id, s);
    try { Object.defineProperty(s, 'enBase', { value: _v, enumerable: false }); } catch (e) {}
    return s;
  };
const updateSupplier = (id, data) => {
    const sups = getSuppliers(); const i = sups.findIndex(s => s.id === id);
    if (i < 0) return null;
    sups[i] = { ...sups[i], ...data }; saveSuppliers(sups); _entreeSup(id, sups[i]);
    return sups[i];
  };
const deleteSupplier = (id) => { saveSuppliers(getSuppliers().filter(s => s.id !== id)); return _entreeSup(id, null); };
const getCarriersConfig = () => { try { const r = localStorage.getItem('elg_carriers_cfg'); return r ? JSON.parse(r) : {}; } catch { return {}; } };
const _INV_META_DEFAULTS = () => ({
    sizes: ['XS','S','M','L','XL','XXL','32','34','36','38','40','42','44','TU'],
    genres: [
      { key: 'femme', label: 'Femme', labelEN: 'Women' },
      { key: 'homme', label: 'Homme', labelEN: 'Men' },
      { key: 'enfants', label: 'Enfants', labelEN: 'Kids' },
      { key: 'unisexe', label: 'Unisexe', labelEN: 'Unisex' }
    ],
    ageGroups: [
      { key: 'adulte', label: 'Adulte', labelEN: 'Adult' },
      { key: 'juniors', label: 'Juniors (13-17)', labelEN: 'Juniors (13-17)' },
      { key: 'enfant', label: 'Enfant (3-12)', labelEN: 'Child (3-12)' },
      { key: 'bebe', label: 'Bébé (0-2)', labelEN: 'Baby (0-2)' }
    ],
    styles: [
      { key: 'casual', label: 'Casual', labelEN: 'Casual' },
      { key: 'elegant', label: 'Élégant', labelEN: 'Elegant' },
      { key: 'business', label: 'Business', labelEN: 'Business' },
      { key: 'soiree', label: 'Soirée', labelEN: 'Evening' },
      { key: 'boheme', label: 'Bohème', labelEN: 'Boho' },
      { key: 'sport', label: 'Sport & Active', labelEN: 'Sport & Active' }
    ],
    customColors: {},
    // Code court par couleur (nom minuscule → code, ex. "rouge" → "R") pour les
    // SKU de variante (voir colorCode/variantSku). Vide par défaut : un code est
    // dérivé automatiquement du nom tant qu'aucun n'est défini dans l'éditeur.
    colorCodes: {},
    // Étiquettes produit personnalisées : { key, label (FR), labelEN (EN), color }
    labels: [],
    // Seuil d'alerte de stock par défaut, en unités PAR VARIANTE. Dernier recours :
    // un produit sans seuil et une variante sans exception retombent ici. C'était
    // un 10 écrit en dur dans huit endroits, le même pour une robe et pour un
    // foulard (voir lowStockThreshold).
    lowStockDefault: 10,
    // ── PLAFOND D'URGENCE EN BOUTIQUE ──────────────────────────────────────
    // Le seuil de RÉACHAT et le message « faites vite » ne poursuivent pas le
    // même but : le premier sert à commander (il peut valoir 12 pour un article
    // acheté par la douzaine), le second à dire à une cliente qu'elle risque de
    // manquer la pièce. « Plus que 12 en stock, faites vite » ne presse personne
    // et abîme la confiance. La boutique n'affiche donc l'urgence qu'à partir de
    // ce nombre — le plus PETIT des deux l'emporte (voir showUrgency).
    lowStockShow: 5,
    // ── LIMITE D'ACHAT PAR COMMANDE ────────────────────────────────────────
    // Nombre maximal d'unités d'une MÊME VARIANTE dans une commande, même si
    // le stock est plus grand. C'était un 10 écrit en dur dans cinq endroits
    // de la boutique (fiche produit + panier) — avec 12 en stock, le client ne
    // pouvait pas en prendre plus de 10 et rien ne l'expliquait (2026-08-08).
    // Volontairement CONSERVÉE (elle évite de révéler le stock exact), mais
    // réglable : Inventaire → Attributs produits → Réachat.
    buyMax: 10,
    // Ventes minimales avant qu'un article puisse porter la flamme « en feu ».
    // Le classement seul ne suffit pas : dans une boutique qui démarre, le
    // premier tiers des articles vendus, c'est parfois un article à une vente.
    hotMinSales: 3,
    // Reprises déjà effectuées, pour qu'elles ne rejouent jamais : { clé: true }.
    // Une reprise qui se rejoue, c'est un renommage silencieux de plus.
    migr: {}
  });
let _imBrut = undefined, _imLu = null;
const _invMetaLue = () => {
    let r = null;
    try { r = localStorage.getItem('elg_inv_meta'); } catch (e) { r = null; }
    if (r === _imBrut && _imLu) return _imLu;
    _imBrut = r; _imLu = _invMetaDecoder(r);
    return _imLu;
  };
const _invMetaDecoder = (r) => {
    try {
      const d = _INV_META_DEFAULTS();
      if (!r) return d;
      const m = JSON.parse(r);
      return {
        sizes: Array.isArray(m.sizes) ? m.sizes : d.sizes, sizeGroups: Array.isArray(m.sizeGroups) ? m.sizeGroups : [],
        genres: Array.isArray(m.genres) ? m.genres : d.genres,
        ageGroups: Array.isArray(m.ageGroups) ? m.ageGroups : d.ageGroups,
        styles: Array.isArray(m.styles) ? m.styles : d.styles,
        customColors: (m.customColors && typeof m.customColors === 'object') ? m.customColors : {},
        colorCodes: (m.colorCodes && typeof m.colorCodes === 'object') ? m.colorCodes : {},
        labels: Array.isArray(m.labels) ? m.labels : (d.labels || []),
        // ⚠ TOUT CHAMP ABSENT DE CETTE LISTE EST PERDU au premier enregistrement :
        // getInvMeta recopie champ par champ, l'écran de réglages réenregistre ce
        // qu'il a lu. Un `lowStockDefault` oublié ici serait revenu à 10 tout seul,
        // sans erreur nulle part.
        lowStockDefault: (Number(m.lowStockDefault) >= 0 ? Number(m.lowStockDefault) : d.lowStockDefault),
        lowStockShow: (Number(m.lowStockShow) >= 0 ? Number(m.lowStockShow) : d.lowStockShow),
        buyMax: (Number(m.buyMax) >= 1 ? Math.floor(Number(m.buyMax)) : d.buyMax),
        hotMinSales: (Number(m.hotMinSales) >= 0 ? Number(m.hotMinSales) : d.hotMinSales),
        migr: (m.migr && typeof m.migr === 'object') ? m.migr : {}
      };
    } catch { return _INV_META_DEFAULTS(); }
  };
const _colorKey = (name) => String(name || '').trim().toLowerCase();
const autoColorCode = (name) => {
    const s = String(name || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toUpperCase().replace(/[^A-Z0-9]/g, '');
    return s.slice(0, 2) || 'X';
  };
const colorCode = (name) => {
    const key = _colorKey(name);
    if (!key) return '';
    const map = _invMetaLue().colorCodes || {};
    const defined = map[key];
    const code = (defined && String(defined).trim()) ? String(defined).trim() : autoColorCode(name);
    return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  };
const variantSku = (product, size, color) => {
    const base = product && product.sku ? String(product.sku).trim() : '';
    if (!base) return null;
    const sz = String(size || '').toUpperCase().replace(/\s+/g, '');
    const cc = colorCode(color);
    return [base, sz, cc].filter(Boolean).join('-');
  };
const _num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
const lowStockDefault = () => {
    const n = _num(_invMetaLue().lowStockDefault);
    return (n !== null && n >= 0) ? n : 10;
  };
const buyMax = () => {
    const n = _num(_invMetaLue().buyMax);
    return (n !== null && n >= 1) ? Math.floor(n) : 10;
  };
const lowStockThreshold = (product, key) => {
    const p = product || {};
    const perVar = (p.lowStockVar && typeof p.lowStockVar === 'object') ? _num(p.lowStockVar[key]) : null;
    if (perVar !== null && perVar >= 0) return perVar;
    const perProd = _num(p.lowStock);
    if (perProd !== null && perProd >= 0) return perProd;
    return lowStockDefault();
  };
const validStockKeys = (product) => {
    const p = product || {};
    const stock = p.stock || {};
    const valid = [];
    (p.sizes || []).forEach(s => (p.colors || []).forEach(c => valid.push(`${s}-${c}`)));
    if (!valid.length) return Object.keys(stock);   // ancien produit sans variantes
    return valid.filter(k => Object.prototype.hasOwnProperty.call(stock, k));
  };
const lowStockVariants = (product) => {
    const p = product || {};
    const stock = p.stock || {};
    return validStockKeys(p).map(k => {
      const qty = Number(stock[k]) || 0;
      const seuil = lowStockThreshold(p, k);
      const i = String(k).indexOf('-');
      return { key: k, size: i > 0 ? k.slice(0, i) : k, color: i > 0 ? k.slice(i + 1) : '',
               qty, seuil, rupture: qty === 0 };
    // ⚠ STRICTEMENT `<` depuis le 2026-08-03 (demande de l'utilisateur) : ATTEINDRE
    // le seuil n'est PAS « à commander » — on n'alerte qu'EN DESSOUS. Ex. seuil 10,
    // quantité 10 → OK ; quantité 9 → à commander. Bonus : « seuil 0 = ne jamais
    // alerter » devient exact (0 < 0 est faux). Les ruptures (qty 0) restent comptées
    // dès que le seuil est > 0 (0 < seuil). Avant : `<=` (alertait À six).
    }).filter(v => v.qty < v.seuil);
  };
return Object.assign({}, env.db, { createSupplier, deleteSupplier, getCarriersConfig, getSupplierById, getSuppliers, lowStockVariants, saveSuppliers, updateProductLocal, updateSupplier, validStockKeys, variantSku });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Newsletter = (() => {
const KEYS = { cfg:'elg_nl_cfg', subs:'elg_nl_subs', camps:'elg_nl_camps', chains:'elg_nl_chains', logs:'elg_nl_logs', enroll:'elg_nl_enroll', segments:'elg_nl_segments' };
const _defBrand = () => localStorage.getItem('elg_brand_name') || 'SANDRIZA';
const _defAddr  = () => { try { return JSON.parse(localStorage.getItem('elg_footer_cfg')||'{}').address || ''; } catch { return ''; } };
const getCfg  = () => { try { return JSON.parse(localStorage.getItem(KEYS.cfg))||{ apiKey:'',fromEmail:'',fromName:_defBrand(),replyTo:'',testMode:false,testEmail:'',testTel:'',companyName:_defBrand(),companyAddress:_defAddr(),fromEmailTransactional:'',fromNameTransactional:'',websiteUrl:'' }; } catch { return {}; } };
return { getCfg };
})();
const Prevision = (() => {
const JOUR = 86400000, SEM = 7 * JOUR;
const R2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const _l = (f) => { try { const v = f(); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const _cmdOk = (o) => o && o.status !== 'cancelled' && !o.essai && Array.isArray(o.items);
const _quand = (o) => Date.parse(o.createdAt || o.date || '') || 0;
const _pad = (n) => (n < 10 ? '0' : '') + n;
const _iso = (t) => { const d = new Date(t); return d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate()); };
const _droit = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!(Staff.can('inventory') || Staff.can('inventory:edit') || Staff.can('products:edit'));
const donnees = (opts) => {
    const o = opts || {};
    const H = [4, 8, 12, 26].indexOf(Number(o.semaines)) >= 0 ? Number(o.semaines) : 12;
    const delai = Math.max(1, Math.min(120, parseInt(o.delai, 10) || 21));
    const aujD = new Date(); aujD.setHours(0, 0, 0, 0);
    const fin = aujD.getTime();                       // les semaines finissent hier soir
    const PASSE = 66;                                 // semaines d'historique lues : un an + les 12 de comparaison
    const semDe = (t) => Math.floor((fin - 1 - t) / SEM);   // 0 = la dernière semaine complète

    // Ventes par pièce et par semaine, et pour la boutique entière.
    const parProd = {}, total = new Array(PASSE).fill(0);
    let plusVieille = fin;
    _l(() => DB.getOrders()).forEach((c) => {
      if (!_cmdOk(c)) return;
      const t = _quand(c); if (!t || t >= fin) return;
      const s = semDe(t); if (s < 0 || s >= PASSE) return;
      if (t < plusVieille) plusVieille = t;
      c.items.forEach((it) => {
        const q = Math.max(0, parseInt(it.quantity, 10) || 0); if (!q) return;
        const pid = String(it.productId || ''); if (!pid) return;
        (parProd[pid] = parProd[pid] || new Array(PASSE).fill(0))[s] += q;
        total[s] += q;
      });
    });

    // LA SAISON : les H semaines à venir, l'an dernier (semaines 52−H … 51 avant), contre la moyenne de l'an dernier.
    const histoSem = Math.floor((fin - plusVieille) / SEM);
    const avecSaison = histoSem >= 64;
    // L'an dernier, les 12 semaines qui correspondent aux 12 dernières (semaines 52 à 63 avant).
    // ⚠ PONDÉRÉE COMME LE RYTHME (4 semaines à 60 %, 8 à 40 %) : sinon une saison qui commence se compte deux fois.
    const moyT = (a, b) => total.slice(a, b).reduce((x, y) => x + y, 0) / (b - a);
    const ref = 0.6 * moyT(52, 56) + 0.4 * moyT(56, 64);
    const facteur = (k) => (avecSaison && ref > 0) ? Math.max(0.5, Math.min(2.5, (total[51 - k] || 0) / ref)) : 1;
    let saison = 1;
    if (avecSaison && ref > 0) { let s = 0; for (let k = 0; k < H; k++) s += facteur(k); saison = s / H; }

    // Déjà en commande chez un fournisseur (bons ouverts), par produit.
    const enCmd = {};
    try {
      const d = (typeof BonsCommande !== 'undefined' && BonsCommande._bcDonnees) ? BonsCommande._bcDonnees() : null;
      ((d && d.bons) || []).forEach((b) => {
        if (!b || ['brouillon', 'envoye', 'partiel'].indexOf(b.etat) < 0) return;
        (b.lignes || []).forEach((l) => { const p = String(l.productId || ''); enCmd[p] = (enCmd[p] || 0) + Math.max(0, (Number(l.quantite) || 0) - (Number(l.recue) || 0)); });
      });
    } catch (e) {}

    const lignes = [];
    let uPrevues = 0, aCmdU = 0, aCmdCout = 0;
    _l(() => DB.getProducts()).forEach((p) => {
      if (!p || !p.id || p.active === false) return;
      const v = parProd[p.id] || null;
      const stock = (p.stock && typeof p.stock === 'object') ? Object.keys(p.stock).reduce((s, k) => s + Math.max(0, Number(p.stock[k]) || 0), 0) : 0;
      if (!v && !stock) return;
      const ne = Date.parse(p.createdAt || '') || 0;
      const age = ne ? Math.max(2, Math.floor((fin - ne) / SEM)) : 12;
      const w = v || new Array(PASSE).fill(0);
      const s4 = w.slice(0, Math.min(4, age)), s12 = w.slice(0, Math.min(12, age));
      const moy = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
      const r4 = moy(s4), r8 = moy(w.slice(Math.min(4, age), Math.min(12, age)));
      const rythme = (age > 4 && r8 >= 0) ? 0.6 * r4 + 0.4 * (Math.min(12, age) > 4 ? r8 : r4) : r4;   // unités / semaine
      const m12 = moy(s12), ecart = Math.sqrt(moy(s12.map((x) => (x - m12) * (x - m12))));
      const prevu = rythme * saison * H;
      const marge = ecart * saison * Math.sqrt(H);
      const parJour = rythme * saison / 7;
      const jRupt = parJour > 0 ? stock / parJour : null;
      const deja = enCmd[p.id] || 0;
      const aCmd = Math.max(0, Math.ceil(prevu + parJour * delai - stock - deja));
      const rupt = jRupt == null ? null : fin + Math.floor(jRupt) * JOUR;
      const avant = rupt == null ? null : Math.max(fin, rupt - delai * JOUR);
      const urgence = aCmd < 1 ? 'ok' : (stock <= 0 || (avant != null && avant <= fin) ? 'maintenant' : (avant != null && avant - fin <= 14 * JOUR ? 'bientot' : 'plus-tard'));
      const cout = R2(p.acquisitionCost);
      uPrevues += prevu;
      if (aCmd > 0) { aCmdU += aCmd; aCmdCout += aCmd * cout; }
      lignes.push({ productId: p.id, nom: p.name || '', image: (Array.isArray(p.images) && p.images[0]) || p.image || '',
        vendus12: s12.reduce((a, b) => a + b, 0), rythme: Math.round(rythme * 10) / 10,
        prevu: Math.round(prevu), bas: Math.max(0, Math.round(prevu - marge)), haut: Math.round(prevu + marge),
        stock, enCommande: deja, rupture: rupt == null ? '' : _iso(rupt), commanderAvant: avant == null ? '' : _iso(avant),
        aCommander: aCmd, cout, urgence, jeune: age < 12 });
    });
    const rang = { maintenant: 0, bientot: 1, 'plus-tard': 2, ok: 3 };
    lignes.sort((a, b) => rang[a.urgence] - rang[b.urgence] || (a.commanderAvant || '9').localeCompare(b.commanderAvant || '9') || b.prevu - a.prevu);

    // LA COURBE : 16 semaines passées (la plus ancienne d'abord) + l'horizon prévu, boutique entière.
    const passe = total.slice(0, 16).reverse().map((u, i) => ({ debut: _iso(fin - (16 - i) * SEM), unites: u }));
    const rTot = 0.6 * (total.slice(0, 4).reduce((a, b) => a + b, 0) / 4) + 0.4 * (total.slice(4, 12).reduce((a, b) => a + b, 0) / 8);
    const t12 = total.slice(0, 12), mt = t12.reduce((a, b) => a + b, 0) / 12;
    const et = Math.sqrt(t12.reduce((a, x) => a + (x - mt) * (x - mt), 0) / 12);
    const futur = [];
    for (let k = 0; k < H; k++) {
      // Avec un an d'historique, chaque semaine prend la forme de l'an dernier ; sinon, le rythme à plat.
      const u = rTot * facteur(k);
      futur.push({ debut: _iso(fin + k * SEM), unites: Math.round(u * 10) / 10, bas: Math.max(0, Math.round((u - et) * 10) / 10), haut: Math.round((u + et) * 10) / 10 });
    }
    return { ok: true, aujourdhui: _iso(fin), semaines: H, delai, saison: Math.round(saison * 100) / 100, avecSaison,
      histoSemaines: Math.min(histoSem, PASSE), passe, futur, lignes,
      resume: { unitesPrevues: Math.round(uPrevues), aCommander: lignes.filter((l) => l.aCommander > 0).length, unitesACommander: aCmdU,
        coutACommander: R2(aCmdCout), maintenant: lignes.filter((l) => l.urgence === 'maintenant').length },
      peutVoirCout: _droit() };
  };
return { donnees };
})();
const ImportFournisseur = (() => {
const FAMILLES = [
    { cle: 'vetements', libelle: 'Vêtements' },
    { cle: 'accessoires', libelle: 'Accessoires' },
    { cle: 'chaussures', libelle: 'Chaussures' },
    { cle: 'mixte', libelle: 'Vêtements et accessoires' },
  ];
const FAMILLE = {};
  FAMILLES.forEach((f) => { FAMILLE[f.cle] = f; });
const _url = (v) => { const s = String(v || '').trim(); return /^https?:\/\/[^\s"'<>]+$/i.test(s) && s.length <= 1000 ? s : ''; };
const validerConfig = (d) => {
    const brut = String((d && d.importSite) || '').trim();
    if (!brut) return { ok: true, champs: { importSite: '', importType: '', importRecherche: '', importMajoration: null } };
    const site = _url(/^https?:\/\//i.test(brut) ? brut : 'https://' + brut);
    // ⚠ Un vrai NOM DE DOMAINE (« javascript:alert(1) » devenait « https://javascript:alert(1) », que la forme acceptait).
    let hote = '', port = '';
    try { const u = new URL(site); hote = u.hostname; port = u.port; } catch (e) { hote = ''; }
    if (!site || !/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(hote) || port) return { ok: false, motif: 'import_site_invalide' };
    const type = String((d && d.importType) || '');
    if (!FAMILLE[type]) return { ok: false, motif: 'import_type_requis' };
    const rech = String((d && d.importRecherche) || '').trim();
    if (rech && (!_url(rech.replace('{q}', 'QQQ')) || rech.indexOf('{q}') < 0)) return { ok: false, motif: 'import_recherche_invalide' };
    return { ok: true, champs: { importSite: site, importType: type, importRecherche: rech, importMajoration: null } };
  };
return { FAMILLES, validerConfig };
})();
const BonsCommande = (() => {
const CLE = 'elg_bons_commande';
const ETATS = {
    brouillon: 'Brouillon',
    envoye:    'Envoyé',
    partiel:   'Reçu en partie',
    recu:      'Reçu',
    annule:    'Annulé',
    clos:      'Clos (reste non livré)',
  };
const OUVERTS = ['brouillon', 'envoye', 'partiel'];
const _peut = (p) => (typeof Staff === 'undefined') || !Staff.can || Staff.can(p);
const _lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch { return []; } };
const _ecrireLocal = (l) => { try { TursoDB.setLocalOnly(CLE, l); } catch {} };
const _qui = () => {
    try {
      const s = Staff.getSession();
      return [s && s.firstName, s && s.lastName].filter(Boolean).join(' ') || (s && s.email) || '';
    } catch { return ''; }
  };
const _journal = (txt) => {
    try { if (typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('action', txt); } catch {}
  };
const _arrondi = (n) => Math.round((Number(n) || 0) * 100) / 100;
const _sku = (p, cle) => {
    const i = String(cle).indexOf('-');
    if (i < 0 || !p.sku) return p.sku || '';
    try { return DB.variantSku(p, String(cle).slice(0, i), String(cle).slice(i + 1)) || p.sku || ''; } catch { return p.sku || ''; }
  };
const _fournisseurs = () => {
    let l = [];
    try { l = DB.getSuppliers() || []; } catch { l = []; }
    return l.filter((f) => f && f.active !== false)
      .map((f) => ({ id: f.id, nom: f.name || '', courriel: f.email || '', telephone: f.phone || '', contact: f.contactName || '' }))
      .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  };
const _fournisseurNom = (id) => {
    try { const f = DB.getSupplierById(id); return f ? (f.name || '') : ''; } catch { return ''; }
  };
const _enrichir = (b) => {
    const lignes = Array.isArray(b.lignes) ? b.lignes : [];
    let unites = 0, recues = 0, total = 0;
    lignes.forEach((l) => {
      unites += Number(l.quantite) || 0;
      recues += Number(l.recue) || 0;
      total += (Number(l.quantite) || 0) * (Number(l.cout) || 0);
    });
    return Object.assign({}, b, {
      etatLbl: ETATS[b.etat] || b.etat || '',
      nbLignes: lignes.length, unites, recues, reste: Math.max(0, unites - recues), total: _arrondi(total),
    });
  };
const _enCommande = () => {
    const m = {};
    _lire().forEach((b) => {
      if (!b || OUVERTS.indexOf(b.etat) < 0) return;
      (b.lignes || []).forEach((l) => {
        const k = l.productId + '|' + l.cle;
        m[k] = (m[k] || 0) + Math.max(0, (Number(l.quantite) || 0) - (Number(l.recue) || 0));
      });
    });
    return m;
  };
const _parFournisseur = () => {
    const m = {}, depuis = Date.now() - 365 * 86400000, J = 86400000;
    _lire().forEach((b0) => {
      if (!b0 || !b0.fournisseurId || b0.etat === 'annule') return;
      const b = _enrichir(b0), f = String(b.fournisseurId);
      const s = m[f] || (m[f] = { achats12: 0, bons12: 0, ouverts: 0, valeurOuverte: 0, delaiJours: null, nbDelais: 0, _somme: 0 });
      if (b.etat === 'envoye' || b.etat === 'partiel') { s.ouverts++; s.valeurOuverte = _arrondi(s.valeurOuverte + b.total); }
      const env = Date.parse(b.envoyeLe || '') || 0;
      if (b.etat !== 'brouillon' && env >= depuis) { s.achats12 = _arrondi(s.achats12 + b.total); s.bons12++; }
      const rec = Array.isArray(b.receptions) && b.receptions.length ? (Date.parse(b.receptions[0].le || '') || 0) : 0;
      if (env && rec >= env) { s._somme += (rec - env) / J; s.nbDelais++; s.delaiJours = Math.round(s._somme / s.nbDelais * 10) / 10; }
    });
    Object.keys(m).forEach((k) => { delete m[k]._somme; });
    return m;
  };
const _bcDonnees = () => ({
    ok: true,
    peutEcrire: _peut('inventory:edit'),
    etats: Object.keys(ETATS).map((v) => ({ v, l: ETATS[v] })),
    fournisseurs: _fournisseurs(),
    bons: _lire().filter((b) => b && b.id).map(_enrichir),
  });
const _bcPropositionsPrevision = (opts) => {
    if (typeof Prevision === 'undefined' || !Prevision.donnees) return { ok: false, motif: 'indisponible' };
    const o = opts || {};
    const pv = Prevision.donnees({ semaines: o.semaines, delai: o.delai });
    if (!pv || !pv.ok) return { ok: false, motif: 'indisponible' };
    let prods = [];
    try { prods = DB.getProducts() || []; } catch { prods = []; }
    const parId = {}; prods.forEach((p) => { if (p && p.id) parId[p.id] = p; });
    const deja = _enCommande();
    // Ventes des 12 dernières semaines PAR VARIANTE (taille-couleur), pour la répartition.
    const depuis = Date.now() - 84 * 86400000, vVar = {};
    let cmds = [];
    try { cmds = DB.getOrders() || []; } catch { cmds = []; }
    cmds.forEach((c) => {
      if (!c || c.status === 'cancelled' || c.essai || !Array.isArray(c.items)) return;
      if ((Date.parse(c.createdAt || '') || 0) < depuis) return;
      c.items.forEach((it) => {
        const q = Math.max(0, parseInt(it.quantity, 10) || 0); if (!q || !it.productId) return;
        const k = String(it.productId) + '|' + String(it.size || '') + '-' + String(it.color || '');
        vVar[k] = (vVar[k] || 0) + q;
      });
    });
    const saisonJ = (Number(pv.saison) || 1) / 7;
    const groupes = {};
    (pv.lignes || []).forEach((L) => {
      /* (relecture du 2026-11-22) LA DÉCISION SE PREND PAR VARIANTE, pas par pièce : une taille M épuisée qui se vend ne doit
         pas être cachée par des S et des L en trop (le total de la pièce « couvrait » la prévision). Toute pièce qui se vend
         entre ; seules les variantes ENCORE OFFERTES (tailles × couleurs de la fiche) sont proposées. */
      if (!((Number(L.prevu) || 0) > 0 || (Number(L.rythme) || 0) > 0)) return;
      const p = parId[L.productId]; if (!p) return;
      let cles = [];
      try { cles = DB.validStockKeys ? DB.validStockKeys(p) : Object.keys(p.stock || {}); } catch (e) { cles = Object.keys(p.stock || {}); }
      if (!cles.length) return;
      const besoin = (Number(L.prevu) || 0) + (Number(L.rythme) || 0) * saisonJ * pv.delai;
      const ventes = cles.map((k) => vVar[p.id + '|' + k] || 0);
      const somme = ventes.reduce((a, b) => a + b, 0);
      cles.forEach((k, i) => {
        const part = somme > 0 ? ventes[i] / somme : 1 / cles.length;
        const qte = Math.max(0, Number(typeof p.stock[k] === 'object' ? (p.stock[k] || {}).qty : p.stock[k]) || 0);
        const enCmd = deja[p.id + '|' + k] || 0;
        const propose = Math.max(0, Math.ceil(besoin * part - qte - enCmd));
        if (propose < 1) return;
        const i0 = String(k).indexOf('-');
        const fid = String(p.supplierId || '');
        if (!groupes[fid]) groupes[fid] = { fournisseurId: fid, fournisseurNom: fid ? (_fournisseurNom(fid) || '') : '', lignes: [] };
        // L'urgence de la VARIANTE : épuisée (et rien en commande) → maintenant ; sinon celle de la pièce (au moins « à prévoir »).
        const urg = (qte <= 0 && enCmd <= 0) ? 'maintenant' : (L.urgence === 'ok' ? 'plus-tard' : L.urgence);
        groupes[fid].lignes.push({
          productId: p.id, cle: k, nom: p.name || '', taille: i0 < 0 ? k : k.slice(0, i0), couleur: i0 < 0 ? '' : k.slice(i0 + 1), sku: _sku(p, k),
          stock: qte, prevu: Math.round(besoin * part), vendus12: ventes[i], enCommande: enCmd, quantite: propose,
          cout: _arrondi(p.acquisitionCost), urgence: urg, commanderAvant: urg === 'maintenant' ? '' : (L.commanderAvant || ''), rupture: L.rupture || '',
        });
      });
    });
    const rangU = { maintenant: 0, bientot: 1, 'plus-tard': 2, ok: 3 };
    const liste = Object.values(groupes).map((g) => Object.assign(g, {
      inconnu: !!(g.fournisseurId && !g.fournisseurNom),
      lignes: g.lignes.sort((a, b) => (rangU[a.urgence] - rangU[b.urgence]) || a.nom.localeCompare(b.nom, 'fr')),
      total: _arrondi(g.lignes.reduce((s, l) => s + l.quantite * l.cout, 0)),
    }));
    const rang = (g) => (!g.fournisseurId ? 2 : (g.inconnu ? 1 : 0));
    liste.sort((a, b) => rang(a) - rang(b) || a.fournisseurNom.localeCompare(b.fournisseurNom, 'fr'));
    return { ok: true, mode: 'prevision', semaines: pv.semaines, delai: pv.delai, saison: pv.saison, avecSaison: !!pv.avecSaison,
      peutEcrire: _peut('inventory:edit'), fournisseurs: _fournisseurs(), groupes: liste };
  };
const _bcPropositions = (opts) => {
    if (opts && opts.mode === 'prevision') return _bcPropositionsPrevision(opts);
    let prods = [];
    try { prods = DB.getProducts() || []; } catch { prods = []; }
    const deja = _enCommande();
    const groupes = {};
    prods.forEach((p) => {
      let vs = [];
      try { vs = DB.lowStockVariants(p) || []; } catch { vs = []; }
      vs.forEach((v) => {
        const k = p.id + '|' + v.key;
        const enCmd = deja[k] || 0;
        const seuil = Math.max(1, Number(v.seuil) || 0);
        const qte = Number(v.qty) || 0;
        const propose = Math.max(0, 2 * seuil - qte - enCmd);
        if (propose < 1) return;
        const fid = String(p.supplierId || '');
        if (!groupes[fid]) groupes[fid] = { fournisseurId: fid, fournisseurNom: fid ? (_fournisseurNom(fid) || '') : '', lignes: [] };
        groupes[fid].lignes.push({
          productId: p.id, cle: v.key, nom: p.name || '', taille: v.size, couleur: v.color, sku: _sku(p, v.key),
          stock: qte, seuil, enCommande: enCmd, quantite: propose, cout: _arrondi(p.acquisitionCost),
        });
      });
    });
    const liste = Object.values(groupes).map((g) => Object.assign(g, {
      inconnu: !!(g.fournisseurId && !g.fournisseurNom),
      total: _arrondi(g.lignes.reduce((s, l) => s + l.quantite * l.cout, 0)),
    }));
    // Les groupes nommés d'abord, par nom ; puis un fournisseur effacé (à choisir de nouveau) ; « sans fournisseur » à la fin.
    const rang = (g) => (!g.fournisseurId ? 2 : (g.inconnu ? 1 : 0));
    liste.sort((a, b) => rang(a) - rang(b) || a.fournisseurNom.localeCompare(b.fournisseurNom, 'fr'));
    return { ok: true, mode: 'seuil', peutEcrire: _peut('inventory:edit'), fournisseurs: _fournisseurs(), groupes: liste };
  };
const _bcChercher = (texte) => {
    const q = String(texte || '').trim().toLowerCase();
    if (q.length < 3) return { ok: true, court: true, lignes: [] };
    let prods = [];
    try { prods = DB.getProducts() || []; } catch { prods = []; }
    const out = [];
    prods.forEach((p) => {
      const nomP = String(p.name || '');
      (p.sizes || []).forEach((s) => (p.colors || []).forEach((c) => {
        const cle = s + '-' + c;
        const sku = _sku(p, cle);
        if ((nomP + ' ' + cle + ' ' + sku).toLowerCase().indexOf(q) < 0) return;
        const st = (p.stock || {})[cle];
        out.push({ productId: p.id, cle, nom: nomP, taille: String(s), couleur: String(c), sku,
          stock: (st && typeof st === 'object') ? (Number(st.qty) || 0) : (Number(st) || 0),
          cout: _arrondi(p.acquisitionCost), fournisseurId: String(p.supplierId || '') });
      }));
    });
    return { ok: true, lignes: out.slice(0, 60), total: out.length };
  };
const _appliquer = async (params) => {
    if (!_peut('inventory:edit')) return { ok: false, motif: 'droit' };
    if (typeof TursoDB === 'undefined' || !TursoDB.bonCommande) return { ok: false, motif: 'indisponible' };
    const r = await TursoDB.bonCommande(Object.assign({ actor: _qui() }, params));
    if (!r || !r.ok || !r.bon) return { ok: false, motif: (r && r.motif) || 'echec', ligne: r && r.ligne, reste: r && r.reste, detail: (r && r.detail) || '' };
    // Le miroir local reprend le bon TEL QUE LE SERVEUR L'A ÉCRIT, et le stock réel des fiches reçues.
    const l = _lire(); const i = l.findIndex((x) => x && x.id === r.bon.id);
    if (i >= 0) l[i] = r.bon; else l.unshift(r.bon);
    _ecrireLocal(l);
    if (r.stock && typeof r.stock === 'object') {
      Object.keys(r.stock).forEach((pid) => {
        try { if (r.stock[pid] && typeof r.stock[pid] === 'object') DB.updateProductLocal(pid, { stock: r.stock[pid] }); } catch (e) { /* rattrapé au rechargement */ }
      });
    }
    return { ok: true, bon: _enrichir(r.bon), avis: Array.isArray(r.avis) ? r.avis : [] };
  };
const _lignesPropres = (lignes) => (Array.isArray(lignes) ? lignes : []).map((l) => {
    const p = (() => { try { return DB.getProductById(String(l.productId || '')); } catch { return null; } })();
    return { productId: String(l.productId || ''), cle: String(l.cle || ''),
      sku: p ? _sku(p, String(l.cle || '')) : String(l.sku || ''),
      quantite: parseInt(l.quantite, 10), cout: (l.cout === '' || l.cout == null) ? 0 : Number(l.cout) };
  });
const _bcEcrireCoeur = async (d) => {
    const o = (d && typeof d === 'object') ? d : {};
    const fid = String(o.fournisseurId || '');
    const nom = fid ? _fournisseurNom(fid) : '';
    if (!nom) return { ok: false, motif: 'fournisseur_requis' };
    const lignes = _lignesPropres(o.lignes);
    if (!lignes.length) return { ok: false, motif: 'bon_vide' };
    // `version` : le modifieLe du brouillon tel qu'il a été ouvert — le serveur refuse s'il a bougé entre-temps (modifie_ailleurs).
    const r = await _appliquer({ action: o.id ? 'modifier' : 'creer', id: o.id || undefined, version: o.id ? String(o.version || '') : undefined,
      fournisseurId: fid, fournisseurNom: nom, lignes, note: String(o.note || '').slice(0, 1000) });
    if (r.ok) _journal('Bon de commande fournisseur ' + r.bon.numero + (o.id ? ' modifié' : ' créé') + ' — ' + nom + ', ' + r.bon.unites + ' unité(s).');
    return r;
  };
const _bcCreerDepuisPropositions = async (groupes) => {
    const l = Array.isArray(groupes) ? groupes : [];
    if (!l.length) return { ok: false, motif: 'bon_vide' };
    /* ⚠ (relecture) Un bon porte 200 lignes au plus (le serveur refuse au-delà) : un fournisseur qui en a davantage à
       recevoir donne plusieurs bons, au lieu d'un refus qui obligerait à décocher à la main. */
    const lots = [];
    l.forEach((g) => { const ls = Array.isArray(g.lignes) ? g.lignes : []; for (let i = 0; i < ls.length || i === 0; i += 200) lots.push(Object.assign({}, g, { lignes: ls.slice(i, i + 200) })); });
    const faits = [], refus = [];
    for (const g of lots) {
      const r = await _bcEcrireCoeur({ fournisseurId: g.fournisseurId, lignes: g.lignes, note: g.note });
      if (r.ok) faits.push({ id: r.bon.id, numero: r.bon.numero, fournisseur: r.bon.fournisseurNom });
      else refus.push({ fournisseurId: g.fournisseurId, motif: r.motif, detail: r.detail || '' });
    }
    return { ok: faits.length > 0, faits, refus, motif: faits.length ? '' : ((refus[0] && refus[0].motif) || 'echec') };
  };
const _bcEnvoyerCoeur = async (id) => {
    const r = await _appliquer({ action: 'envoyer', id: String(id || '') });
    if (r.ok) _journal('Bon de commande fournisseur ' + r.bon.numero + ' marqué envoyé — ' + r.bon.fournisseurNom + '.');
    return r;
  };
const _bcAnnulerCoeur = async (id, note) => {
    const r = await _appliquer({ action: 'annuler', id: String(id || ''), note: String(note || '').slice(0, 500) });
    if (r.ok) _journal('Bon de commande fournisseur ' + r.bon.numero + ' ANNULÉ — ' + r.bon.fournisseurNom + '.');
    return r;
  };
const _bcCloreCoeur = async (id, motif) => {
    if (!String(motif || '').trim()) return { ok: false, motif: 'motif_requis' };
    const r = await _appliquer({ action: 'clore', id: String(id || ''), motif: String(motif).slice(0, 500) });
    if (r.ok) _journal('Bon de commande fournisseur ' + r.bon.numero + ' clos — ' + r.bon.reste + ' unité(s) jamais livrée(s) : ' + motif + '.');
    return r;
  };
const _envoyerAvis = async (avis) => {
    if (!avis || !avis.length) return { envoyes: 0, aPrevenir: 0 };
    let cfg = {};
    try { cfg = (typeof Newsletter !== 'undefined' && Newsletter.getCfg) ? (Newsletter.getCfg() || {}) : {}; } catch (e) { cfg = {}; }
    if (!(cfg.apiKey && cfg.fromEmail) || typeof Admin === 'undefined' || !Admin._sendBackInStockEmails) return { envoyes: 0, aPrevenir: avis.length };
    const parProduit = {};
    avis.forEach((a) => { const k = String(a.productId || ''); (parProduit[k] = parProduit[k] || []).push(a); });
    let envoyes = 0, aPrevenir = 0;
    for (const pid of Object.keys(parProduit)) {
      try { const e = await Admin._sendBackInStockEmails(parProduit[pid], pid, { stay: true }); envoyes += (e && e.sent) || 0; aPrevenir += (e && e.failed) || 0; }
      catch (e) { aPrevenir += parProduit[pid].length; }
    }
    return { envoyes, aPrevenir };
  };
const _bcRecevoirCoeur = async (d) => {
    const o = (d && typeof d === 'object') ? d : {};
    /* ⚠ (relecture) Chaque ligne part avec SA VARIANTE (productId, cle), lue sur le bon tel que la fenêtre l'a montré :
       le serveur refuse (ligne_changee) si la position désigne désormais un autre article. */
    const b0 = _lire().find((x) => x && x.id === String(o.id || ''));
    if (!b0) return { ok: false, motif: 'introuvable' };
    const lignes = (Array.isArray(o.lignes) ? o.lignes : [])
      .map((x) => ({ n: parseInt(x && x.n, 10), qte: parseInt(x && x.qte, 10) }))
      .filter((x) => Number.isFinite(x.n) && Number.isFinite(x.qte) && x.qte > 0 && (b0.lignes || [])[x.n])
      .map((x) => ({ n: x.n, qte: x.qte, productId: b0.lignes[x.n].productId, cle: b0.lignes[x.n].cle }));
    if (!lignes.length) return { ok: false, motif: 'rien_a_recevoir' };
    const r = await _appliquer({ action: 'recevoir', id: String(o.id || ''), lignes, note: String(o.note || '').slice(0, 500) });
    if (!r.ok) return r;
    const n = lignes.reduce((s, x) => s + x.qte, 0);
    _journal('Bon de commande fournisseur ' + r.bon.numero + ' — ' + n + ' unité(s) reçue(s) et entrée(s) en stock'
      + (r.bon.etat === 'partiel' ? ' (reste ' + r.bon.reste + ')' : '') + '.');
    const av = await _envoyerAvis(r.avis);
    return Object.assign(r, { recues: n, courriels: av.envoyes, aPrevenir: av.aPrevenir });
  };
const _esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const _argent = (n) => (Number(n) || 0).toLocaleString('fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $';
const _bcDocument = (id) => {
    const b0 = _lire().find((x) => x && x.id === String(id || ''));
    if (!b0) return { ok: false, motif: 'introuvable' };
    const b = _enrichir(b0);
    let fc = {}; try { fc = JSON.parse(localStorage.getItem('elg_footer_cfg') || '{}') || {}; } catch (e) { fc = {}; }
    const marque = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    let cp = {}; try { cp = (DB.getCarriersConfig() || {})['postes-canada'] || {}; } catch (e) { cp = {}; }
    const livrer = (cp.originAddress && cp.originCity)
      ? [cp.originName || marque, cp.originAddress, [cp.originCity, cp.originProvince || 'QC', cp.originPostal || ''].filter(Boolean).join(' ')]
      : [marque, fc.address || ''];
    let f = null; try { f = b.fournisseurId ? DB.getSupplierById(b.fournisseurId) : null; } catch (e) { f = null; }
    const four = [b.fournisseurNom, f && f.contactName, f && f.email, f && f.phone].filter(Boolean);
    const td = 'border:1px solid #ddd;padding:6px 8px';
    const date = (iso) => iso ? new Date(iso).toLocaleDateString('fr-CA', { year: 'numeric', month: 'long', day: 'numeric' }) : '—';
    const html = '<div style="font-family:Arial,sans-serif;color:#111;padding:10px">'
      + '<table style="width:100%;border-collapse:collapse;margin-bottom:14px"><tr>'
      +   '<td style="vertical-align:top"><div style="font-family:Georgia,serif;font-size:22px;font-weight:700">' + _esc(marque) + '</div>'
      +     '<div style="color:#555;font-size:12px">' + _esc(fc.address || '') + (fc.email ? '<br>' + _esc(fc.email) : '') + '</div></td>'
      +   '<td style="vertical-align:top;text-align:right"><div style="font-size:18px;font-weight:700">Bon de commande fournisseur</div>'
      +     '<div style="font-family:monospace;font-size:16px">' + _esc(b.numero) + '</div>'
      +     '<div style="color:#555;font-size:12px">Émis le ' + _esc(date(b.envoyeLe || b.creeLe)) + '</div></td>'
      + '</tr></table>'
      + '<table style="width:100%;border-collapse:collapse;margin-bottom:14px;font-size:13px"><tr>'
      +   '<td style="' + td + ';width:50%;vertical-align:top"><b>Fournisseur</b><br>' + four.map(_esc).join('<br>') + '</td>'
      +   '<td style="' + td + ';vertical-align:top"><b>Livrer à</b><br>' + livrer.filter(Boolean).map(_esc).join('<br>') + '</td>'
      + '</tr></table>'
      + '<table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr>'
      +   ['Article', 'Variante', 'SKU', 'Qté', 'Coût unitaire', 'Montant']
            .map((h, i) => '<th style="' + td + ';background:#f5f5f5;text-align:' + (i >= 3 ? 'right' : 'left') + '">' + h + '</th>').join('')
      + '</tr></thead><tbody>'
      + (b.lignes || []).map((l) => '<tr>'
          + '<td style="' + td + '">' + _esc(l.nom) + '</td>'
          + '<td style="' + td + '">' + _esc(l.cle) + '</td>'
          + '<td style="' + td + ';font-family:monospace">' + _esc(l.sku || '') + '</td>'
          + '<td style="' + td + ';text-align:right">' + (Number(l.quantite) || 0) + '</td>'
          + '<td style="' + td + ';text-align:right">' + _argent(l.cout) + '</td>'
          + '<td style="' + td + ';text-align:right;font-weight:600">' + _argent((Number(l.quantite) || 0) * (Number(l.cout) || 0)) + '</td></tr>').join('')
      + '</tbody><tfoot><tr style="font-weight:700;background:#f5f5f5">'
      +   '<td colspan="3" style="' + td + '">Total (avant taxes)</td>'
      +   '<td style="' + td + ';text-align:right">' + b.unites + '</td><td style="' + td + '"></td>'
      +   '<td style="' + td + ';text-align:right">' + _argent(b.total) + '</td>'
      + '</tr></tfoot></table>'
      + (b.note ? '<p style="margin-top:14px;font-size:13px"><b>Note :</b> ' + _esc(b.note) + '</p>' : '')
      + '<p style="margin-top:18px;color:#555;font-size:11px">Merci d’indiquer le numéro ' + _esc(b.numero) + ' sur le bordereau de livraison et sur la facture.</p>'
      + '</div>';
    return { ok: true, html, numero: b.numero, fournisseur: b.fournisseurNom, courriel: (f && f.email) || '' };
  };
return { _bcDonnees, _bcPropositions, _bcChercher, _bcEcrireCoeur, _bcCreerDepuisPropositions, _bcEnvoyerCoeur, _bcAnnulerCoeur, _bcCloreCoeur, _bcRecevoirCoeur, _bcDocument, _parFournisseur };
})();
const Admin = (() => {
const _sendBackInStockEmails = env._sendBackInStockEmails;
const _rafraichirSiSection = env._rafraichirSiSection;
const _lockRenewStop = env._lockRenewStop;
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _fournisseursDonnees = (f) => {
    f = f || {};
    const sups = DB.getSuppliers().sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    const q = (f.q || '').toLowerCase();
    const shown = q ? sups.filter(s => `${s.name} ${s.contactName||''} ${s.email||''}`.toLowerCase().includes(q)) : sups;
    return { total: sups.length, shown };
  };
const _fournisseurSupprimerCoeur = async (id) => {
    if (typeof Staff !== 'undefined' && !Staff.can('suppliers:delete')) return { ok: false, motif: 'droit' };
    const cle = String(id || '');
    const tous = DB.getSuppliers();
    const s = tous.find((x) => x.id === cle);
    if (!s) return { ok: false, motif: 'introuvable' };
    const rattaches = DB.getProducts().filter((p) => p.supplierId === cle).length;
    let ok = false;
    try { ok = (await DB.deleteSupplier(cle)) !== false; } catch (e) { ok = false; }
    if (!ok) {
      try { DB.saveSuppliers(tous); } catch (e) {}
      return { ok: false, motif: 'nuage', detail: TursoDB.lastListError() || 'le serveur n’a pas pris la suppression' };
    }
    return { ok: true, nom: s.name || '', rattaches };
  };
const _fournisseurLigne = (s) => ({
    id: s.id, nom: s.name || '', contact: s.contactName || '',
    courriel: s.email || '', telephone: s.phone || '',
    site: (s.website || '').replace(/^https?:\/\//, ''),
    categories: (s.categories || []).map(c => CAT_LABELS[c] || c),
    actif: !!s.active,
  });
return { CAT_LABELS, _fournisseurLigne, _fournisseurSupprimerCoeur, _fournisseursDonnees, _sendBackInStockEmails, _rafraichirSiSection, _lockRenewStop };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const verrouPrendre = env.verrouPrendre;
const _invLire = () => _droit('inventory') || _droit('inventory:edit') || _droit('products');
const _bcCoeur = async (nom, args) => {
    if (!_session()) return _non('session');
    if (!_invLire()) return _non('droit');
    if (typeof BonsCommande === 'undefined' || !BonsCommande[nom]) return _non('indisponible');
    try { return (await BonsCommande[nom].apply(null, args || [])) || { ok: true }; }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _bcEcrit = (nom, args) => { if (!_droit('inventory:edit')) return _non('droit'); return _bcCoeur(nom, args); };
const bcDonnees       = () => _bcCoeur('_bcDonnees', []);
const bcPropositions  = (o) => _bcCoeur('_bcPropositions', [(o && typeof o === 'object')
    ? { mode: o.mode === 'prevision' ? 'prevision' : 'seuil', semaines: o.semaines, delai: o.delai } : {}]);
const bcChercher      = (q) => _bcCoeur('_bcChercher', [q]);
const bcEcrire        = (d) => _bcEcrit('_bcEcrireCoeur', [d]);
const bcCreerGroupes  = (g) => _bcEcrit('_bcCreerDepuisPropositions', [g]);
const bcEnvoyer       = (id) => _bcEcrit('_bcEnvoyerCoeur', [id]);
const bcAnnuler       = (id, note) => _bcEcrit('_bcAnnulerCoeur', [id, note]);
const bcClore         = (id, motif) => _bcEcrit('_bcCloreCoeur', [id, motif]);
const bcRecevoir      = (d) => _bcEcrit('_bcRecevoirCoeur', [d]);
const fournisseursListe = (f) => {
    if (!_session()) return _non('session');
    if (!_droit('suppliers')) return _non('droit');
    let d = null;
    try { d = Admin._fournisseursDonnees(f || {}); } catch (e) { return _non('echec'); }
    if (!d) return _non('echec');
    // (2026-12-03, F6) ce qu'on lui achète : 12 mois, bons ouverts, délai réel — lu des bons de commande
    let st = {};
    try { if (typeof BonsCommande !== 'undefined' && BonsCommande._parFournisseur) st = BonsCommande._parFournisseur() || {}; } catch (e) { st = {}; }
    return { ok: true, total: d.total, peutSupprimer: _droit('suppliers:delete'),
             lignes: d.shown.map((s) => Object.assign(Admin._fournisseurLigne(s), { achats: st[s.id] || null })) };
  };
const fournisseursSupprimer = async (id) => {
    if (!_session()) return _non('session');
    if (!_droit('suppliers:delete')) return _non('droit');
    // (2026-10-25, audit F1) Le cœur attend désormais le verdict du serveur.
    let r; try { r = await Admin._fournisseurSupprimerCoeur(id); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
const fournisseursOuvrir = (id) => {
    if (!_session()) return _non('session');
    if (!_droit('suppliers:edit')) return _non('droit');
    let s = null;
    try { s = (DB.getSuppliers() || []).find((x) => x.id === String(id || '')) || null; } catch (e) { s = null; }
    if (!s) return _non('introuvable');
    return _ouvrirFenetre('fournisseur', s.id);
  };
const fournisseursNouveau = () => {
    if (!_session()) return _non('session');
    if (!_droit('suppliers:add')) return _non('droit');
    return _ouvrirFenetre('fournisseur', '');
  };
const fournisseurContexte = () => {
    if (!_session()) return _non('session');
    if (!_droit('suppliers')) return _non('droit');
    // ⚠ UNE SEULE SOURCE POUR LES CATÉGORIES. `CAT_LABELS` vit dans la fermeture
    // d'`admin.js` : elle n'est PAS globale, et la lire par `typeof CAT_LABELS`
    // depuis ici aurait toujours répondu « absente », donc une liste vide sans le
    // moindre message. Elle est désormais exposée par `Admin`, et recopier ces
    // sept libellés ici les aurait fait diverger à la première catégorie ajoutée.
    let categories = [];
    try {
      const c = (typeof Admin !== 'undefined' && Admin.CAT_LABELS) ? Admin.CAT_LABELS : null;
      if (c) categories = Object.entries(c).map(([cle, libelle]) => ({ cle, libelle }));
    } catch { categories = []; }
    if (!categories.length) return _non('indisponible');
    return {
      ok: true,
      categories,
      delais: ['1-3 jours', '4-7 jours', '1-2 semaines', '2-4 semaines', '1-2 mois', '2 mois et plus'],
      provinces: ['QC', 'ON', 'NB', 'NS', 'PE', 'NL', 'MB', 'SK', 'AB', 'BC', 'YT', 'NT', 'NU'],
      peutAjouter: _droit('suppliers:add'),
      peutModifier: _droit('suppliers:edit'),
      // (8.33.0) L'import de produits : ce que vend le fournisseur, déclaré d'avance (sa consigne).
      familles: (typeof ImportFournisseur !== 'undefined') ? ImportFournisseur.FAMILLES.map((f) => ({ cle: f.cle, libelle: f.libelle })) : [],
      majorationDefaut: null,   // (2026-11-17) plus de majoration par fournisseur : les paliers de la boutique
    };
  };
const fournisseurLire = (id) => {
    if (!_session()) return _non('session');
    if (!_droit('suppliers')) return _non('droit');
    if (!id) return { ok: true, fiche: null };
    let f = null;
    try { f = DB.getSupplierById(String(id)) || null; } catch { f = null; }
    if (!f) return _non('introuvable');
    return { ok: true, fiche: f };
  };
const fournisseurEnregistrer = async (id, saisie) => {
    if (!_session()) return _non('session');
    const modif = !!id;
    if (!_droit(modif ? 'suppliers:edit' : 'suppliers:add')) return _non('droit');
    const d = (saisie && typeof saisie === 'object') ? saisie : {};
    const nom = String(d.name || '').trim();
    if (!nom) return _non('nom_requis');

    if (modif) {
      const v = await verrouPrendre('suppliers', String(id));
      if (!v.ok) return v;
      if (!v.obtenu) return { ok: false, motif: 'verrou', parQui: v.parQui || '' };
    }

    const fiche = {
      name: nom,
      contactName: String(d.contactName || '').trim(),
      email: String(d.email || '').trim(),
      phone: String(d.phone || '').trim(),
      website: String(d.website || '').trim(),
      address: {
        street: String((d.address && d.address.street) || '').trim(),
        city: String((d.address && d.address.city) || '').trim(),
        province: String((d.address && d.address.province) || 'QC'),
        postalCode: String((d.address && d.address.postalCode) || '').trim(),
      },
      categories: Array.isArray(d.categories) ? d.categories.map(String) : [],
      leadTime: String(d.leadTime || ''),
      notes: String(d.notes || '').trim(),
      active: d.active !== false,
    };
    /* (8.33.0) L'IMPORT DE PRODUITS : le site du catalogue et ce qu'il vend. Une clé absente de l'envoi (coquille
       plus ancienne) n'est pas écrite — sinon enregistrer depuis elle effacerait la configuration. */
    if ('importSite' in d && typeof ImportFournisseur !== 'undefined') {
      const vc = ImportFournisseur.validerConfig(d);
      if (!vc.ok) return _non(vc.motif);
      Object.assign(fiche, vc.champs);
    }
    try {
      if (modif) DB.updateSupplier(String(id), fiche);
      else DB.createSupplier(fiche);
    } catch { return _non('echec'); }
    // Pas de navigation (règle du 2026-08-08) : la fenêtre principale ne se
    // rafraîchit que si elle montre DÉJÀ les fournisseurs — être ramené sur un
    // autre écran après chaque enregistrement natif volait la place.
    try { if (typeof Admin !== 'undefined' && Admin._rafraichirSiSection) Admin._rafraichirSiSection(['suppliers']); } catch {}
    try { if (modif && Admin._lockRenewStop) Admin._lockRenewStop(); } catch {}
    return { ok: true, modifie: modif };
  };
return { fournisseurContexte, fournisseurLire, fournisseurEnregistrer, bcDonnees, bcPropositions, bcChercher, bcEcrire, bcCreerGroupes, bcEnvoyer, bcAnnuler, bcClore, bcRecevoir, fournisseursListe, fournisseursOuvrir, fournisseursNouveau, fournisseursSupprimer };
})();
return { Newsletter, Prevision, ImportFournisseur, BonsCommande, Admin, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["inventory","inventory:edit","products","products:edit","suppliers","suppliers:add","suppliers:delete","suppliers:edit"] };
};
