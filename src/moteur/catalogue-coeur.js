'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/catalogue.js) depuis newsletter.js, cart.js, admin.js, catalogio.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const _SEEN_KEYS = { orders: 'elg_orders_seen', users: 'elg_users_seen' };
const _seenGet = (table) => {
    try { return new Set(JSON.parse(localStorage.getItem(_SEEN_KEYS[table]) || '[]')); }
    catch { return new Set(); }
  };
const _seenSet = (table, ids) => {
    try { localStorage.setItem(_SEEN_KEYS[table], JSON.stringify([...new Set(ids)])); } catch {}
  };
const _seenAdd = (table, id) => {
    if (!_SEEN_KEYS[table]) return;
    const s = _seenGet(table);
    if (!s.has(id)) { s.add(id); _seenSet(table, [...s]); }
  };
const upsertPatch = (table, id, champs, attendu, extra) => {
    const p = _upsertPatch0(table, id, champs, attendu, extra);
    // Au journal des verdicts (voir _reliableCall) : « absente » n'est pas un échec — l'écriture complète
    // qui suit y entre à son tour.
    _jvNoter(p.then((r) => !!(r && (r.ok || r.absent || r.conflit)), () => false)); // un conflit n'est pas un refus : chaque appelant le traite et le dit
    return p;
  };
const _upsertPatch0 = async (table, id, champs, attendu, extra) => {
    try {
      await call('upsert', Object.assign({}, extra || {}, { table, id, data: JSON.stringify(champs), patch: true, expect: attendu || null }));
      return { ok: true };
    } catch (e) {
      const corps = (e && e.data) || {};
      if (e && e.status === 409 && corps.error === 'conflict') {
        return { conflit: true, actuel: corps.current || {}, champs: corps.fields || [] };
      }
      // La ligne n'existe pas encore au nuage (produit tout juste créé, jamais
      // poussé) : l'appelant retombe sur l'écriture complète habituelle.
      if (e && e.status === 404) return { absent: true };
      // Le NIP des photos : le motif ET ce qu'il en reste (essais, minutes) — l'écran le dit et redemande.
      if (corps.error && /^photos_nip_/.test(corps.error)) return { ok: false, erreur: corps.error, nip: corps };
      return { ok: false, erreur: (e && e.message) || String(e) };
    }
  };
const boite                = (action, params) => call('bs', Object.assign({}, params || {}, { action: String(action || '') }));
let _productsAttempted = false;
let _productsFullLoaded = false;
const productsFullLoaded    = () => _productsFullLoaded;
const productsEnsureFull = async (token) => {
    if (_productsAttempted) return;
    try {
      const json = await call('products_fetch_full', token ? { session: token } : {});
      const list = Array.isArray(json && json.products) ? json.products : null;
      if (list) {
        _productsFullLoaded = true;
        // Fusion sur l'id : on n'ajoute que les champs privés à la copie locale
        // (le reste du cache peut être plus frais qu'un aller-retour réseau).
        const priv = ['acquisitionCost', 'belowCostReason', 'warehouseLocations'];
        const byId = {};
        list.forEach(p => { if (p && p.id) byId[p.id] = p; });
        let local = [];
        try { local = JSON.parse(localStorage.getItem('elg_products') || '[]') || []; } catch {}
        if (Array.isArray(local) && local.length) {
          local.forEach(p => { const f = byId[p && p.id]; if (f) priv.forEach(k => { if (k in f) p[k] = f[k]; }); });
          _lsSetOrig('elg_products', JSON.stringify(local));   // pas de re-push
        } else {
          _lsSetOrig('elg_products', JSON.stringify(list));
        }
      }
    } catch (e) { try { console.error('[Products] rechargement complet échoué :', e.message); } catch {} }
    _productsAttempted = true;
  };
const _notifySyncFailure = (label, err) => {
    try { console.error('[Turso] échec de sauvegarde infonuagique —', label, err); } catch {}
    const now = new Date().getTime();
    /* (2026-11-22) La caisse hors ligne a constaté la coupure et garde ses ventes dans sa file : l'alerte dirait
       « vos changements ne sont PAS à l'abri » d'une vente qui l'est. Elle se tait le temps de la coupure. */
    // (relecture du 2026-11-22) SEULEMENT les écritures de la caisse — commandes, factures, numéros : une fiche produit
    // ou une commande modifiée ailleurs pendant la coupure doit toujours dire qu'elle n'a pas été sauvée.
    try { if ((window.__szCaisseHorsLigne || 0) > now && /order|invoice|commande|facture|seq/i.test(String(label || ''))) return; } catch (x) {}
    const _dAv = window.__szAvisPanne || 0; // UN SEUL anti-spam pour toute la page (et tout le moteur : relié à son état)
    if (now >= _dAv && now - _dAv < 15000) return; // une alerte / 15 s max (une heure qui RECULE ne fait pas taire l'alerte)
    window.__szAvisPanne = now;
    // ⚠ CE MESSAGE EST ÉCRIT POUR L'ADMINISTRATION, PAS POUR UNE CLIENTE
    // (2026-08-04). Il est apparu en pleine boutique, sur l'écran de confirmation
    // de commande : « Sauvegarde dans le nuage échouée (table products) —
    // reconnectez-vous ». Une cliente n'a rien à reconnecter et ce vocabulaire lui
    // fait croire que sa commande est perdue alors qu'elle est payée et
    // enregistrée. La politique des bulles est claire : boutique = panier +
    // échecs BLOQUANTS seulement.
    // Un échec qui la concerne vraiment (sa commande) est dit par le FLUX qui l'a
    // provoqué, dans ses mots — voir placeOrder, qui vérifie désormais que la
    // commande a bien atteint la base.
    let _staffIci = false;
    try { _staffIci = !!(typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff()); } catch (x) {}
    if (!_staffIci) return;
    if (typeof Toast !== 'undefined') {
      Toast.show('⚠ Sauvegarde dans le nuage échouée (' + label + ') — vos changements récents ne sont PAS à l\'abri. Vérifiez la connexion ou reconnectez-vous.', 'error', 13000);
    }
  };
const isLockedError = (e) => String((e && e.message) || e).indexOf('record_locked') >= 0;
const isDroitError = (e) => /droit_insuffisant|lecture_seule|forbidden|gc_par_serveur|argent_par_entree/.test(String((e && e.message) || e));
const _notifyDroit = (label) => {
    const now = Date.now(); const _dDr = window.__szAvisDroit || 0; if (now >= _dDr && now - _dDr < 8000) return; window.__szAvisDroit = now;
    try { if (typeof Toast !== 'undefined') Toast.show('⛔ Refusé par le serveur (' + label + ') : votre rôle ne permet pas cette modification. Rien n’a été enregistré.', 'error', 11000); } catch (x) {}
  };
const signalerEchec = (label, motif) => {
    const e = { message: String(motif || '') };
    if (isDroitError(e)) _notifyDroit(label); else if (!isLockedError(e)) _notifySyncFailure(label, e);
  };
  let _jvN = 0; const _jv = [];
  const _jvOuverts = new Set(); let _jvCourant = null;
const _jvNoter = (p) => {
    _jvN++; _jv.push({ n: _jvN, p }); if (_jv.length > 400) _jv.splice(0, 200);
    if (_jvCourant && _jvOuverts.has(_jvCourant)) _jvCourant.ps.push(p);
    else _jvOuverts.forEach((j) => j.ps.push(p));
    return p;
  };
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
const _notifyLocked = (table, e) => {
    let who = '';
    try { who = (JSON.parse(String(e.detail || '{}')).staffName) || ''; } catch {}
    const quoi = { orders: 'Cette commande', refunds: 'Ce remboursement', users: 'Cette fiche client',
                   products: 'Ce produit', invoices: 'Cette facture', store_credits: 'Ce crédit' }[table] || 'Cet enregistrement';
    try {
      Toast.show('🔒 ' + quoi + ' est pris par un collègue — votre modification n\'a PAS été appliquée. '
        + 'Réessayez dans un moment.', 'warning', 11000);
    } catch {}
  };
const upsert = (table, id, obj, billet, extra) =>
    _reliableCall('upsert', Object.assign({ table, id, data: JSON.stringify(obj) },
      billet ? { emailBillet: billet } : {}, extra || {}), 'table ' + table)
      .then(r => { _seenAdd(table, id); return r; })
      .catch(e => { if (isLockedError(e)) _notifyLocked(table, e); throw e; });
const prodIdsReserver = async (n) => {
    try { const r = await call('prod_id_reserver', { n: n || 1 }); return (r && Array.isArray(r.ids)) ? r.ids : []; }
    catch (e) { return []; }
  };
const syncSeq = (seq) => _reliableCall('sync_seq', { seq }, 'séquences');
const importObjectFromUrl = async (url, folder) => {
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) throw new Error('Adresse http(s) attendue.');
    const res = await fetch('r2-upload.php', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session: _currentSessionToken(), action: 'import', folder: folder || 'products', url }),
    });
    const j = await res.json().catch(() => null);
    if (!j || !j.ok || !j.url) throw new Error((j && j.error) || 'Reprise de l\'image échouée.');
    return j.url;
  };
const productHistoryAppend = (pid, author, changes) => _reliableCall('product_history', { mode: 'append', pid, author, changes }, 'historique des modifications du produit');
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, boite, productsFullLoaded, importObjectFromUrl, upsert, upsertPatch, productsEnsureFull, syncSeq, prodIdsReserver, signalerEchec, productHistoryAppend });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const set    = (k, v) => localStorage.setItem(k, JSON.stringify(v));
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
const saveProducts   = p  => set(keys.products, p);
const _REF_ALPHA = 'abcdefghjkmnpqrstuvwxyz23456789';
const _nouvelleRef = (prises) => {
    for (;;) {
      const a = new Uint32Array(12);
      try { crypto.getRandomValues(a); } catch { for (let k = 0; k < 12; k++) a[k] = Math.floor(Math.random() * 4294967296); }
      const r = Array.from(a, (n) => _REF_ALPHA[n % _REF_ALPHA.length]).join('');
      if (!prises || !prises.has(r)) return r;
    }
  };
const _PROD_RESERVE = 'elg_prod_ids_reserves';
let _prodReserveEnCours = null;
const _prodReserveLire = () => { try { const a = JSON.parse(localStorage.getItem(_PROD_RESERVE) || '[]'); return Array.isArray(a) ? a.filter((x) => /^prod_\d{4,}$/.test(String(x))) : []; } catch (e) { return []; } };
const _prodReservePrendre = (pris) => {
    const a = _prodReserveLire();
    let id = '';
    while (a.length && !id) { const x = a.shift(); if (!pris.has(x)) id = x; }
    try { localStorage.setItem(_PROD_RESERVE, JSON.stringify(a)); } catch (e) {}
    if (id) {   // le compteur local suit, pour qu'un repli hors ligne reparte après ce numéro
      try { const s = getSeq(), n = parseInt(id.slice(5), 10); if (n > (s.prod || 0)) { s.prod = n; localStorage.setItem(keys.seq, JSON.stringify(s)); } } catch (e) {}
    }
    return id;
  };
const reserverIdsProduits = () => {
    if (_prodReserveEnCours) return _prodReserveEnCours;
    let perso = false;
    try { perso = !!(typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff()); } catch (e) {}
    if (!perso || typeof TursoDB === 'undefined' || !TursoDB.prodIdsReserver) return Promise.resolve(0);
    const manque = 3 - _prodReserveLire().length;
    if (manque <= 0) return Promise.resolve(0);
    _prodReserveEnCours = TursoDB.prodIdsReserver(manque).then((ids) => {
      const a = _prodReserveLire();
      ids.forEach((x) => { if (/^prod_\d{4,}$/.test(String(x)) && a.indexOf(x) < 0) a.push(String(x)); });
      try { localStorage.setItem(_PROD_RESERVE, JSON.stringify(a)); } catch (e) {}
      return ids.length;
    }).catch(() => 0).finally(() => { _prodReserveEnCours = null; });
    return _prodReserveEnCours;
  };
const createProduct = (data) => {
    const prods = getProducts();
    const _pris = new Set(prods.map(x => x.id));
    const _idServeur = _prodReservePrendre(_pris);
    setTimeout(() => { reserverIdsProduits(); }, 0);   // la réserve se remplit pour la création suivante
    const p     = { id: _idServeur || nextId('prod', _pris), ref: _nouvelleRef(new Set(prods.map(x => x.ref).filter(Boolean))), createdAt: new Date().toISOString(), active: true, featured: false, ...data };
    // Mis en vente dès la création (2026-10-07) : c'est le départ de l'accès anticipé automatique (paliers.js).
    if (p.active && !p.misEnVenteLe) p.misEnVenteLe = p.createdAt;
    prods.push(p); saveProducts(prods);
    /* (2026-10-19, audit — lot S1) UNE CRÉATION, dite comme telle (`creer`) : si un autre poste a pris ce
       numéro entre-temps, le serveur refuse (409 id_existe) et donne le premier libre — on renumérote la
       fiche locale et on réessaie, au lieu d'effacer son produit. */
    const _creation = _creerEnBase('products', p.id, (id) => getProducts().find((x) => x.id === id), (ancien, err) => {
      const libre = (err && err.data && err.data.libre) || '';
      const toutes = getProducts();
      // SKU déjà porté par un autre article (2026-10-19) : on prend le premier libre de la série, l'id ne change pas.
      if (err && err.data && err.data.error === 'sku_pris') {
        const j = toutes.findIndex((x) => x.id === ancien);
        const pris = new Set(toutes.map((x) => x.sku).filter(Boolean));
        if (j >= 0 && libre && !pris.has(libre)) { toutes[j] = { ...toutes[j], sku: libre }; saveProducts(toutes); p.sku = libre; }
        else if (j >= 0) { toutes[j] = { ...toutes[j], sku: '' }; saveProducts(toutes); p.sku = ''; }
        return ancien;
      }
      const ids = new Set(toutes.map((x) => x.id));
      const neuf = (libre && !ids.has(libre)) ? libre : nextId('prod', ids);
      const i = toutes.findIndex((x) => x.id === ancien);
      if (i >= 0) { toutes[i] = { ...toutes[i], id: neuf }; saveProducts(toutes); }
      p.id = neuf;   // l'appelant qui attend `enBase` lit le numéro final ici
      try { window.dispatchEvent(new CustomEvent('sz:produit-renumerote', { detail: { ancien, neuf } })); } catch (e) {}
      return neuf;
    });
    /* (2026-10-25, audit F1) LE VERDICT DE LA CRÉATION, ATTENDABLE : `p.enBase` (non énumérable — il ne part
       ni au miroir ni au serveur) rend true quand la base a pris la fiche. L'éditeur relançait sinon un second
       upsert SANS la garde `creer` — un INSERT OR REPLACE qui pouvait écraser un produit créé ailleurs sous le
       même numéro. */
    const _enBase = _creation.then(() => true, (e) => { _logEchec('upsert products')(e); _noterRefus(e); return false; });
    try { Object.defineProperty(p, 'enBase', { value: _enBase, enumerable: false }); } catch (e) {}
    return p;
  };
const _creerEnBase = async (table, id, lire, renumeroter) => {
    let cur = id;
    for (let essai = 0; ; essai++) {
      const rec = lire(cur);
      if (!rec) throw new Error('fiche_locale_absente');
      try { return await TursoDB.upsert(table, cur, rec, null, table === 'products' ? { creer: true } : null); }
      catch (e) {
        const code = String((e && e.message) || '');
        if (essai < 3 && (code === 'numero_pris' || code === 'id_existe' || code === 'sku_pris')) { cur = renumeroter(cur, e) || cur; continue; }
        try { const t = TursoDB.refusLisible && TursoDB.refusLisible(e); if (t && typeof Toast !== 'undefined') Toast.show('⛔ ' + t, 'error', 12000); } catch (x) {}
        throw e;
      }
    }
  };
const updateProduct = (id, data) => {
    /* La PREMIÈRE mise en vente se date (2026-10-07) : un produit créé hors vente puis activé
       commence son accès anticipé au jour de son activation, pas de sa création. */
    /* ⚠ (2026-10-26, sa Chemise Walla : « retirée de la vente, puis remise : on me dit qu elle est en vente, mais
       elle ne paraît pas ») UNE REMISE EN VENTE N EST PAS UN LANCEMENT. Un produit d avant l accès anticipé
       (2026-10-07) n a pas de misEnVenteLe : le remettre en vente le datait d AUJOURD HUI, et l accès anticipé de
       48 h le cachait aux visiteurs pendant que tous les écrans du personnel le disaient « en vente ». Désormais :
       ① un produit RETIRÉ garde sa date de mise en vente (misEnVenteLe ← createdAt s il n en a pas) ;
       ② un produit créé avant le 2026-10-07 n est jamais redaté. Seul un produit créé hors vente, puis activé
       pour la première fois, commence son accès anticipé à son activation. */
    try {
      const _av = getProducts().find((x) => x.id === id);
      if (_av && data && data.active === false && _av.active !== false && !_av.misEnVenteLe && _av.createdAt) data = { ...data, misEnVenteLe: _av.createdAt };
      if (_av && data && data.active === true && !_av.active && !_av.misEnVenteLe && !(String(_av.createdAt || '') < '2026-10-07')) data = { ...data, misEnVenteLe: new Date().toISOString() };
    } catch (e) {}
    const prods = getProducts(); const i = prods.findIndex(p => p.id === id);
    if (i < 0) return null;
    if (data.active === true && prods[i].active === false) data = { ...data, badgeResetAt: new Date().toISOString() };
    prods[i] = { ...prods[i], ...data }; saveProducts(prods);
    /* ⚠ (2026-10-15, audit des entrées) SEULS LES CHAMPS TOUCHÉS partent (upsertPatch) : on renvoyait la
       ligne ENTIÈRE de la copie du poste — un SKU renuméroté, une vente finale cochée ou un prix de marge
       remettaient le STOCK et le prix de cette copie, effaçant une vente ou un réassort faits ailleurs
       entre-temps. La ligne entière ne part plus que pour un produit jamais poussé (absent du nuage). */
    const _ligne = prods[i];
    TursoDB.upsertPatch('products', id, data, null).then((r) => {
      if (r && r.absent) return TursoDB.upsert('products', id, _ligne);
      if (r && !r.ok && !r.conflit) { TursoDB.signalerEchec('produit ' + (_ligne.name || id), r.erreur); throw new Error(r.erreur || 'échec'); }
    }).catch(_logEchec('upsert products'));
    return prods[i];
  };
const updateProductLocal = (id, data) => {
    const prods = getProducts(); const i = prods.findIndex(p => p.id === id);
    if (i < 0) return null;
    prods[i] = { ...prods[i], ...data };
    TursoDB.setLocalOnly('elg_products', prods);
    return prods[i];
  };
const getWarehouses    = () => { try { return JSON.parse(localStorage.getItem('elg_warehouses')) || []; } catch { return []; } };
const getSizeGuides = () => { try { return JSON.parse(localStorage.getItem('elg_size_guides')||'[]'); } catch { return []; } };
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
const getInvMeta = () => {
    const m = _invMetaLue();
    try { return JSON.parse(JSON.stringify(m)); } catch (e) { return _INV_META_DEFAULTS(); }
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
return Object.assign({}, env.db, { getWarehouses, variantSku, createProduct, updateProduct, updateProductLocal, getInvMeta, getSizeGuides });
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
const Cart = (() => {
const NOTIFS_KEY = 'elg_stock_notifs';
const getStockNotifs = () => { try { return JSON.parse(localStorage.getItem(NOTIFS_KEY)) || []; } catch { return []; } };
return { getStockNotifs };
})();
const Admin = (() => {
const renderSection = env.renderSection;
const _sendBackInStockEmails = env._sendBackInStockEmails;
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _PROD_HIST_FIELDS = [
    ['name','Nom'], ['category','Catégorie'], ['brand','Marque'], ['tag','Étiquette'],
    ['active','Visible en boutique'], ['price','Prix régulier'], ['salePrice','Prix soldé'],
    ['acquisitionCost','Coût d\'acquisition'], ['genre','Genre'], ['ageGroup','Groupe d\'âge'],
    ['style','Style'], ['sizeGuideId','Guide des tailles'], ['description','Description'],
    ['finalSale','Vente finale'], ['liquidation','Liquidation'],
  ];
const _pfTagLabel = (x) => {
    if (!x) return '';
    if (x.startsWith('lbl:')) { try { return (DB.getInvMeta().labels || []).find(l => l.key === x.slice(4))?.label || x.slice(4); } catch { return x.slice(4); } }
    return x;
  };
const _prodHistFmt = (field, val) => {
    if (val == null || val === '') return '—';
    if (field === 'category') return CAT_LABELS[val] || val;
    if (field === 'active' || field === 'finalSale' || field === 'liquidation') return val ? 'Oui' : 'Non';
    if (field === 'price' || field === 'salePrice' || field === 'acquisitionCost') { const n = parseFloat(val); return isNaN(n) ? String(val) : n.toFixed(2) + ' $'; }
    if (field === 'tag') return _pfTagLabel(String(val));
    /* ⚠ GENRE, GROUPE D'ÂGE, STYLE ET GUIDE DES TAILLES SORTAIENT BRUTS. Le journal
       affichait « femme », « adulte », « chic » et surtout « sg_0003 » — un
       identifiant interne qui n'apparaît nulle part ailleurs et ne dit rien à
       personne. Les LIBELLÉS de champs étaient corrects depuis le début ; ce sont les
       VALEURS qui n'étaient pas traduites, et c'est ce qui rendait une ligne
       d'historique illisible : « Guide des tailles : — → sg_0003 ».
       ⚠ CETTE FONCTION EST IDEMPOTENTE, et elle doit le rester : elle est aussi
       appliquée à L'AFFICHAGE, sur des valeurs déjà mises en forme, pour que les
       entrées écrites AVANT ce correctif deviennent lisibles elles aussi. Traduire
       « Femme » une seconde fois ne trouve aucune clé et rend « Femme ». */
    if (field === 'genre' || field === 'ageGroup' || field === 'style') {
      const ou = { genre: 'genres', ageGroup: 'ageGroups', style: 'styles' }[field];
      try {
        const l = ((DB.getInvMeta() || {})[ou] || []).find(x => x && x.key === String(val));
        if (l && l.label) return l.label;
      } catch (e) {}
      return String(val);
    }
    if (field === 'sizeGuideId') {
      try {
        const g = (DB.getSizeGuides() || []).find(x => x && x.id === String(val));
        if (g && (g.name || g.nameEN)) return g.name || g.nameEN;
      } catch (e) {}
      return String(val);
    }
    return String(val);
  };
/* (2026-12-28, « les modifications ne s'enregistrent pas ») LE RESTE DE LA FICHE : l'historique ne suivait qu'une quinzaine de
   champs. Photos, fibre, cabine, poids, stock, mesures, entretien… sont écrits en mots simples (jamais une adresse). */
const _histPlus = (avant, apres) => {
  const l = [], vide = (v) => v == null || v === '' || v === false || (typeof v === 'object' && !Object.keys(v).length);
  const tri = (v) => (v && typeof v === 'object' && !Array.isArray(v)) ? Object.keys(v).sort().reduce((o, k) => { if (!vide(v[k])) o[k] = tri(v[k]); return o; }, {}) : v;
  const pareil = (a, b) => (vide(a) && vide(b)) || JSON.stringify(tri(a)) === JSON.stringify(tri(b));
  const dire = (field, label, old, neuf) => l.push({ field, label, old: old || '—', new: neuf || '—' });
  const photo = (f, label) => { const a = avant[f], b = apres[f]; if (!pareil(a, b)) dire(f, label, vide(a) ? '' : (vide(b) ? 'présente' : 'ancienne'), vide(b) ? 'retirée' : (vide(a) ? 'ajoutée' : 'remplacée')); };
  photo('image', 'Photo principale');
  const suite = (v) => Object.values(v || {}).filter(Boolean);
  if (JSON.stringify(suite(avant.additionalImages)) !== JSON.stringify(suite(apres.additionalImages))) { const a = suite(avant.additionalImages).length, b = suite(apres.additionalImages).length; dire('additionalImages', 'Photos supplémentaires', String(a), a === b ? b + ' (modifiées)' : String(b)); }
  photo('photoDos', 'Photo du dos'); photo('photoFibre', 'Photo de la fibre'); photo('video', 'Vidéo'); photo('modele3d', 'Aperçu 3D'); photo('vue360', 'Vue 360°');
  const simple = (f, label, fmt) => { const a = avant[f], b = apres[f]; if (!pareil(a, b) && String(a == null ? '' : a) !== String(b == null ? '' : b)) dire(f, label, vide(a) && a !== false ? '' : fmt ? fmt(a) : String(a), vide(b) && b !== false ? '' : fmt ? fmt(b) : String(b)); };
  const on = (v) => (v ? 'Oui' : 'Non');
  simple('weight', 'Poids'); simple('sku', 'SKU'); simple('colorHex', 'Couleur (code)'); simple('lowStock', 'Seuil d’alerte'); simple('buyMaxClient', 'Maximum par cliente');
  simple('refFournisseur', 'Référence du fournisseur'); simple('noReturn', 'Sans retour', on); simple('accesAnticipe', 'Accès anticipé', on); simple('publieLe', 'Date de mise en vente');
  simple('cabineVues', 'Cabine — angles'); simple('cabineType', 'Cabine — type'); simple('ajustement', 'Ajustement');
  const qte = (v) => ((v && typeof v === 'object') ? parseInt(v.qty, 10) : parseInt(v, 10)) || 0, sa = avant.stock || {}, sb = apres.stock || {};
  Object.keys(Object.assign({}, sa, sb)).forEach((k) => { if (qte(sa[k]) !== qte(sb[k])) dire('stock', 'Inventaire — ' + k, String(qte(sa[k])), String(qte(sb[k]))); });
  [['colorVariants', 'Photos par couleur'], ['warehouseLocations', 'Emplacements'], ['supplierId', 'Fournisseur'], ['sourceFournisseur', 'Lien du fournisseur'], ['mesuresVetement', 'Mesures'], ['entretien', 'Composition et entretien'],
    ['ensemble', 'Ensemble'], ['secondeMain', 'Seconde main'], ['precommande', 'Précommande']].forEach(([f, label]) => { if (!pareil(avant[f], apres[f])) dire(f, label, vide(avant[f]) ? '' : 'rempli', vide(apres[f]) ? 'retiré' : (vide(avant[f]) ? 'ajouté' : 'modifié')); });
  return l;
};
const _prodHistRecord = (id, before, after) => {
    if (!id || !before || !after) return;
    const changes = [];
    _PROD_HIST_FIELDS.forEach(([f, label]) => {
      if (String(before[f] ?? '') !== String(after[f] ?? '')) changes.push({ field: f, label, old: _prodHistFmt(f, before[f]), new: _prodHistFmt(f, after[f]) });
    });
    const arrEq = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
    if (!arrEq(before.sizes, after.sizes)) changes.push({ field: 'sizes', label: 'Tailles', old: (before.sizes || []).join(', ') || '—', new: (after.sizes || []).join(', ') || '—' });
    if (!arrEq(before.colors, after.colors)) changes.push({ field: 'colors', label: 'Couleurs', old: (before.colors || []).join(', ') || '—', new: (after.colors || []).join(', ') || '—' });
    _histPlus(before, after).forEach((c) => changes.push(c));
    if (!changes.length) return;
    let by = '';
    try { const st = Staff.getCurrentStaff && Staff.getCurrentStaff(); by = st ? (`${st.firstName || ''} ${st.lastName || ''}`.trim() || st.email || '') : ''; } catch {}
    // Écriture ATTENDUE (pas « tire-et-oublie ») : le résumé « dernières 24 h » et
    // l'onglet Historique en dépendent — un échec nuage silencieux ferait perdre la
    // traçabilité (qui a changé quoi). C'est le serveur qui pose ts et summary_until.
    return (async () => {
      try {
        await TursoDB.productHistoryAppend(id, by, changes);
        // (`_pfInvalidateRecent()` était ici : il vidait le cache du résumé des
        //  changements de l'éditeur web, parti le 2026-08-20. La fenêtre native
        //  relit `produit:changements` quand elle en a besoin.)
      } catch (e) {
        Toast.show('⚠ Modification enregistrée, mais absente de l\'historique (' + (e.message || 'erreur') + ').', 'error', 9000);
      }
    })();
  };
return { _prodHistRecord, renderSection, _sendBackInStockEmails };
})();
const CatalogIO = (() => {
const _progres = env._progres;
const _adm = () => typeof Admin !== 'undefined';
let _pilote = false;
const _redraw = () => { if (_pilote) return; if (_adm()) Admin.renderSection('catalog-io'); };
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _stockTotal = (p) => Object.values((p && p.stock) || {}).reduce((a, b) => a + (Number(b) || 0), 0);
const _norm = (s) => String(s == null ? '' : s)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const _parseNum = (raw) => {
    let s = String(raw == null ? '' : raw).replace(/[\s\u00a0\u202f$\u20ac]/g, '').trim();
    if (s === '') return null;
    s = s.replace(/[^0-9.,-]/g, '');
    if (s === '' || s === '-') return NaN;
    const lastC = s.lastIndexOf(','), lastD = s.lastIndexOf('.');
    if (lastC >= 0 && lastD >= 0) {
      if (lastC > lastD) s = s.replace(/\./g, '').replace(',', '.');
      else s = s.replace(/,/g, '');
    } else if (lastC >= 0) {
      // « 1,299 » : une virgule suivie de 3 chiffres et rien d’autre = milliers.
      s = (/^\d{1,3}(,\d{3})+$/.test(s)) ? s.replace(/,/g, '') : s.replace(',', '.');
    }
    const n = parseFloat(s);
    return isNaN(n) ? NaN : n;
  };
const _OUI = ['oui', 'o', 'yes', 'y', 'true', 'vrai', '1', 'x', 'actif', 'active'];
const _NON = ['non', 'n', 'no', 'false', 'faux', '0', 'inactif', 'inactive', ''];
const _parseBool = (raw) => {
    const v = _norm(raw);
    if (_OUI.indexOf(v) >= 0) return true;
    if (_NON.indexOf(v) >= 0) return false;
    return null;   // valeur incomprise
  };
const _money = (n, sep) => {
    if (n == null || n === '' || isNaN(Number(n))) return '';
    const s = Number(n).toFixed(2);
    return sep === ',' ? s : s.replace('.', ',');
  };
const _fmtMoney = (n) => (n == null || n === '') ? '—' : (Number(n).toFixed(2).replace('.', ',') + ' $');
const _csvCell = (val, sep, isText) => {
    let s = String(val == null ? '' : val);
    if (isText && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    if (s.indexOf(sep) >= 0 || s.indexOf('"') >= 0 || s.indexOf('\n') >= 0 || s.indexOf('\r') >= 0) {
      s = '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  };
const _unquotePrefix = (s) => String(s == null ? '' : s)
    .replace(/^'(?=[=+\-@])/, '')
    // ...et la formule TEXTE posée à l’export (voir _csvForceTexte) : le tableur
    // la résout à l’affichage, mais un fichier réenregistré en CSV la ressort
    // telle quelle. Sans ce retrait, la taille « 36 » reviendrait « ="36" » et
    // aucune variante ne serait reconnue — un aller-retour sans modification
    // aurait suffi à tout faire refuser.
    .replace(/^="(.*)"$/s, (m, inner) => inner.replace(/""/g, '"'));
const _csvForceTexte = (val, sep) => {
    const s = String(val == null ? '' : val);
    if (s === '') return '';
    // Déjà vu comme du texte par le tableur, ou contenant des guillemets qui
    // compliqueraient la formule : on garde le chemin ordinaire.
    if (!/^[0-9]/.test(s) || s.indexOf('"') >= 0 || s.indexOf('\n') >= 0) return _csvCell(s, sep, true);
    return '"=""' + s + '"""';
  };
const _download = (filename, text) => {
    // BOM + fins de ligne CRLF : sans ça le tableur ouvre les accents en charabia.
    const blob = new Blob(['\uFEFF' + text], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
const _sortir = (o, nom, texte, extra) => {
    if (o && o.natif) {
      return Object.assign({ ok: true, nom, contenu: '\uFEFF' + texte }, extra || {});
    }
    _download(nom, texte);
    return Object.assign({ ok: true }, extra || {});
  };
const _sniffSep = (line) => {
    let best = ';', bestN = 0;
    [';', ',', '\t', '|'].forEach(sep => {
      let n = 0, q = false;
      for (let i = 0; i < line.length; i++) {
        const c = line[i];
        if (c === '"') q = !q;
        else if (!q && c === sep) n++;
      }
      if (n > bestN) { bestN = n; best = sep; }
    });
    return best;
  };
const _parseCsv = (text) => {
    text = String(text || '').replace(/^\uFEFF/, '');
    const nl = text.search(/\r?\n/);
    const sep = _sniffSep(nl < 0 ? text : text.slice(0, nl));
    const rows = [];
    let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    // Lignes entièrement vides : ignorées (le tableur en laisse toujours traîner).
    return { sep, rows: rows.filter(r => r.some(x => String(x).trim() !== '')) };
  };
const _CAT_COLS = [
    { k: 'id',             lbl: 'Identifiant',        info: 1, alias: ['identifiant'],                       get: p => p.id || '' },
    { k: 'sku',            lbl: 'SKU',                key: 1,  alias: ['code', 'code_produit', 'sku_produit'], get: p => p.sku || '' },
    { k: 'nom',            lbl: 'Nom',                f: 'name',            t: 'txt',  max: 200,  req: 1, alias: ['name', 'produit', 'titre', 'title', 'designation'], get: p => p.name || '' },
    { k: 'nom_en',         lbl: 'Nom (EN)',           f: 'nameEN',          t: 'txt',  max: 200,          alias: ['name_en', 'nameen'],                    get: p => p.nameEN || '' },
    { k: 'categorie',      lbl: 'Catégorie',          f: 'category',        t: 'cat',             req: 1, alias: ['category', 'cat'],                      get: p => p.category || '' },
    { k: 'prix',           lbl: 'Prix régulier',      f: 'price',           t: 'money', min: 0.01, req: 1, alias: ['price', 'prix_regulier', 'regular_price', 'prix_vente'], get: p => p.price },
    { k: 'prix_solde',     lbl: 'Prix soldé',         f: 'salePrice',       t: 'money0',                  alias: ['sale_price', 'solde', 'prix_promo', 'promo'], get: p => p.salePrice || '' },
    { k: 'cout',           lbl: 'Coût d’acquisition', f: 'acquisitionCost', t: 'money', min: 0.01, req: 1, priv: 1, alias: ['cost', 'cout_acquisition', 'acquisition_cost', 'prix_coutant', 'prix_fournisseur'], get: p => p.acquisitionCost == null ? '' : p.acquisitionCost },
    { k: 'motif_sous_cout',lbl: 'Motif vente à perte',f: 'belowCostReason', t: 'txt',  max: 300,  priv: 1, alias: ['below_cost_reason', 'motif_perte'],     get: p => p.belowCostReason || '' },
    { k: 'poids_g',        lbl: 'Poids (g)',          f: 'weight',          t: 'poids',           req: 1, alias: ['weight', 'poids', 'poids_grammes', 'weight_g'], get: p => (p.weight ? Math.round(p.weight * 1000) : '') },
    { k: 'marque',         lbl: 'Marque',             f: 'brand',           t: 'txt',  max: 80,           alias: ['brand', 'vendor'],                      get: p => p.brand || '' },
    { k: 'etiquette',      lbl: 'Étiquette',          f: 'tag',             t: 'txt',  max: 40,           alias: ['tag', 'label', 'badge'],                get: p => p.tag || '' },
    { k: 'en_vente',       lbl: 'En vente',           f: 'active',          t: 'bool',                    alias: ['actif', 'active', 'published', 'en_ligne'], get: p => (p.active ? 'oui' : 'non') },
    { k: 'vente_finale',   lbl: 'Vente finale',       f: 'finalSale',       t: 'bool',                    alias: ['final_sale'],                           get: p => (p.finalSale ? 'oui' : 'non') },
    { k: 'liquidation',    lbl: 'Liquidation',        f: 'liquidation',     t: 'bool',                    alias: ['clearance'],                            get: p => (p.liquidation ? 'oui' : 'non') },
    { k: 'aucun_retour',   lbl: 'Aucun retour',       f: 'noReturn',        t: 'bool',                    alias: ['no_return', 'non_retournable'],         get: p => (p.noReturn ? 'oui' : 'non') },
    { k: 'genre',          lbl: 'Genre',              f: 'genre',           t: 'txt',  max: 40,           alias: ['gender'],                               get: p => p.genre || '' },
    { k: 'groupe_age',     lbl: 'Groupe d’âge',       f: 'ageGroup',        t: 'txt',  max: 40,           alias: ['age_group', 'age'],                     get: p => p.ageGroup || '' },
    { k: 'style',          lbl: 'Style',              f: 'style',           t: 'txt',  max: 40,           alias: [],                                       get: p => p.style || '' },
    { k: 'tailles',        lbl: 'Tailles',            f: 'sizes',           t: 'liste',                   alias: ['sizes', 'size', 'taille'],              get: p => (p.sizes || []).join('|') },
    { k: 'couleurs',       lbl: 'Couleurs',           f: 'colors',          t: 'liste',                   alias: ['colors', 'colours', 'couleur', 'color'], get: p => (p.colors || []).join('|') },
    { k: 'description',    lbl: 'Description',        f: 'description',     t: 'txt',  max: 5000,         alias: ['desc', 'description_fr', 'body'],       get: p => p.description || '' },
    { k: 'description_en', lbl: 'Description (EN)',   f: 'descriptionEN',   t: 'txt',  max: 5000,         alias: ['desc_en'],                              get: p => p.descriptionEN || '' },
    { k: 'stock_total',    lbl: 'Stock total',        info: 1,                                            alias: [],                                       get: p => _stockTotal(p) },
    // Seuil de réachat du produit. Cellule VIDE = suivre le seuil général (donc
    // `null`, pas 0) ; `0` = ne jamais alerter. La distinction se joue dans la
    // branche `entier` du contrôle d'import — un `|| null` les confondrait.
    { k: 'seuil_reachat',  lbl: 'Seuil de réachat',   f: 'lowStock',        t: 'entier',                  alias: ['seuil', 'seuil_alerte', 'low_stock', 'reorder_point', 'stock_min'], get: p => (p.lowStock == null || p.lowStock === '') ? '' : Number(p.lowStock) },
    { k: 'photo',          lbl: 'Photo principale',   f: 'image',            t: 'img',                    alias: ['image', 'image_url', 'photo_url'],      get: p => p.image || '' },
    { k: 'photos_supp',    lbl: 'Photos supplémentaires', f: 'additionalImages', t: 'imgs',               alias: ['photos_supplementaires', 'additional_images', 'images', 'photos'], get: p => _aiExport(p) },
  ];
const _AI_SLOTS = ['devant', 'derriere', 'coteG', 'coteD', 'autres'];
const _aiEntrees = (p) => {
    const raw = p && p.additionalImages;
    if (Array.isArray(raw)) return raw.filter(Boolean).map(u => ({ slot: null, url: u }));
    if (raw && typeof raw === 'object') return _AI_SLOTS.filter(k => raw[k]).map(k => ({ slot: k, url: raw[k] }));
    return [];
  };
const _aiExport = (p) => _aiEntrees(p).map(e => (e.slot ? e.slot + '=' : '') + e.url).join('|');
const _INV_COLS = [
    { k: 'sku',           lbl: 'SKU produit',  key: 1, alias: ['code', 'sku_produit', 'code_produit'] },
    { k: 'sku_variante',  lbl: 'SKU variante', info: 1, alias: ['variant_sku', 'sku_var'] },
    { k: 'produit',       lbl: 'Produit',      info: 1, alias: ['nom', 'name'] },
    { k: 'taille',        lbl: 'Taille',       key: 1, alias: ['size'] },
    { k: 'couleur',       lbl: 'Couleur',      key: 1, alias: ['color', 'colour'] },
    { k: 'quantite',      lbl: 'Quantité',             alias: ['qte', 'qty', 'quantity', 'stock', 'inventaire'] },
    { k: 'entrepot',      lbl: 'Entrepôt',             alias: ['warehouse', 'emplacement', 'location', 'entrepot_code'] },
  ];
const _colIndex = (cols) => {
    const m = {};
    cols.forEach(c => {
      m[c.k] = c;
      m[_norm(c.lbl)] = c;
      (c.alias || []).forEach(a => { m[_norm(a)] = c; });
    });
    return m;
  };
let _inclHorsVente = false;
let _inclCout = false;
let _imp = null;
let _impErreur = '';
let _filtre = 'tous';
let _rapport = null;
let _busy = false;
let _expTri = null;
let _avance = null;
const _IMP_MAX = 50000;
const _IMP_LOT = 500;
const _casseLot = (e) => !!(e && (e.casseLot || e.status === 401 || e.status === 403
    || /Failed to fetch|NetworkError|Load failed/i.test(String(e.message || ''))));
const _cats = () => { try { return DB.getInvCats(); } catch { return []; } };
const _catLabel = (key) => {
    const c = _cats().find(x => x.catKey === key);
    return c ? (c.name || c.catKey) : key;
  };
const _resolveCat = (raw) => {
    const v = _norm(raw);
    if (!v) return null;
    const list = _cats();
    const byKey = list.find(c => _norm(c.catKey) === v);
    if (byKey) return byKey.catKey;
    const byName = list.find(c => _norm(c.name || '') === v);
    if (byName) return byName.catKey;
    const byCode = list.find(c => _norm(c.code || '') === v);
    return byCode ? byCode.catKey : null;
  };
const _warehouses = () => { try { return DB.getWarehouses(); } catch { return []; } };
const _resolveWh = (raw) => {
    const v = _norm(raw);
    if (!v) return null;
    const w = _warehouses().find(x => _norm(x.code) === v || _norm(x.name || '') === v || x.id === String(raw).trim());
    return w ? w.id : null;
  };
const _whCode = (id) => {
    const w = _warehouses().find(x => x.id === id);
    return w ? (w.code || w.name || '') : '';
  };
const _coutsCharges = () => {
    try { return typeof TursoDB !== 'undefined' && TursoDB.productsFullLoaded && TursoDB.productsFullLoaded(); }
    catch { return false; }
  };
const _exportCols = (inclCout) => _CAT_COLS.filter(c => !c.priv || (inclCout === undefined ? _inclCout : inclCout));
const _produitsExportes = (inclHorsVente) => {
    const hv = (inclHorsVente === undefined) ? _inclHorsVente : inclHorsVente;
    const all = DB.getProducts();
    return (hv ? all : all.filter(p => p.active))
      .slice().sort((a, b) => String(a.sku || 'zzz').localeCompare(String(b.sku || 'zzz'), 'fr'));
  };
const _CSV_LOT = 500;
const _csvEntete = (sheet, sep, inclCout) => (sheet === 'catalogue' ? _exportCols(inclCout) : _INV_COLS)
    .map(c => _csvCell(c.lbl, sep, false)).join(sep);
const _csvTranche = (sheet, sep, prods, depuis, lot, inclCout) => {
    const morceau = prods.slice(depuis, depuis + lot);
    const out = [];
    if (sheet === 'catalogue') {
      const cols = _exportCols(inclCout);
      morceau.forEach(p => {
        out.push(cols.map(c => {
          const v = c.get(p);
          if (c.t === 'money' || c.t === 'money0') return _csvCell(_money(v, sep), sep, false);
          return _csvCell(v, sep, c.t === 'txt' || c.t === 'liste' || c.t === 'img' || c.t === 'imgs' || !!c.info || !!c.key);
        }).join(sep));
      });
    } else {
      morceau.forEach(p => {
        const stock = p.stock || {}, locs = p.warehouseLocations || {};
        (p.colors || []).forEach(c => (p.sizes || []).forEach(s => {
          const key = s + '-' + c;
          out.push([
            _csvCell(p.sku || '', sep, true),
            _csvCell((p.sku && DB.variantSku) ? (DB.variantSku(p, s, c) || '') : '', sep, true),
            _csvCell(p.name || '', sep, true),
            _csvForceTexte(s, sep),
            _csvForceTexte(c, sep),
            _csvCell(stock[key] || 0, sep, false),
            _csvCell(_whCode(locs[key]), sep, true),
          ].join(sep));
        }));
      });
    }
    return { texte: out.join('\r\n'), n: out.length };
  };
const _construireCsv = (sheet, sep, inclHorsVente, inclCout) => {
    const prods = _produitsExportes(inclHorsVente);
    const morceaux = [_csvEntete(sheet, sep, inclCout)];
    for (let d = 0; d < prods.length; d += _CSV_LOT) {
      const t = _csvTranche(sheet, sep, prods, d, _CSV_LOT, inclCout);
      if (t.n) morceaux.push(t.texte);
    }
    return morceaux.join('\r\n');
  };
const _analyser = (texte, nomFichier) => {
    _impErreur = '';
    const { sep, rows } = _parseCsv(texte);
    if (rows.length < 2) { _impErreur = 'Le fichier ne contient aucune ligne de données.'; Toast.show(_impErreur, 'error'); return; }
    /* (lot VOLUME 2) 5 000 lignes n'est plus le plafond : l'écriture se fait par LOTS attendus (appliquer).
       La borne reste (8 Mo de fichier, 50 000 lignes) pour qu'un fichier aberrant ne fige pas l'aperçu. */
    if (rows.length > _IMP_MAX + 1) { _impErreur = _IMP_MAX + ' lignes au maximum par fichier (' + (rows.length - 1) + ' reçues).'; Toast.show(_impErreur, 'error', 8000); return; }
    const entetes = rows[0].map(h => _norm(_unquotePrefix(h)));
    const estInv = entetes.some(h => ['quantite', 'qte', 'qty', 'quantity', 'stock', 'inventaire'].indexOf(h) >= 0)
      && entetes.some(h => ['taille', 'size', 'couleur', 'color', 'colour'].indexOf(h) >= 0);
    _rapport = null;
    _filtre = 'tous';
    if (estInv) _analyserInventaire(rows, entetes, sep, nomFichier);
    else _analyserCatalogue(rows, entetes, sep, nomFichier);
    _redraw();
  };
const _analyserCatalogue = (rows, entetes, sep, nomFichier) => {
    const idx = _colIndex(_CAT_COLS);
    const cols = [];        // colonnes reconnues, dans l’ordre du fichier
    const ignorees = [];
    entetes.forEach((h, i) => {
      const c = idx[h];
      if (!c) { if (h) ignorees.push(rows[0][i]); return; }
      if (cols.some(x => x.col === c)) { ignorees.push(rows[0][i] + ' (doublon)'); return; }
      cols.push({ col: c, i });
    });
    const parCle = {};                      // colonnes MODIFIABLES présentes
    cols.forEach(x => { if (x.col.f) parCle[x.col.k] = x; });
    const colSku = cols.find(x => x.col.k === 'sku');
    const colId  = cols.find(x => x.col.k === 'id');
    if (!colSku && !colId && !parCle.nom) {
      _impErreur = 'Aucune colonne d’appariement : ajoutez « SKU » (ou « Identifiant »).';
      Toast.show(_impErreur, 'error', 9000);
      return;
    }
    const produits = DB.getProducts();
    const parSku = {}, parId = {};
    produits.forEach(p => { if (p.sku) parSku[_norm(p.sku)] = p; parId[p.id] = p; });
    const vus = {};                          // doublons À L’INTÉRIEUR du fichier
    const coutsOk = _coutsCharges();
    const lignes = [];
    // SKU déjà pris — ceux de la base ET ceux attribués plus haut dans CE fichier.
    // Sans ce jeu partagé, dix créations dans la même catégorie recevraient toutes
    // le même code (DB.nextSkuCode ne voit que ce qui est déjà enregistré).
    const skusPris = new Set();
    produits.forEach(p => { if (p.sku) skusPris.add(String(p.sku).toUpperCase()); });
    const _genSku = (catKey) => {
      const cat = _cats().find(c => c.catKey === catKey);
      if (!cat || !cat.code) return null;
      // SIX chiffres, comme DB.nextSkuCode : les deux générateurs doivent produire
      // le même format, sinon un catalogue importé sort en ROB-0001 et un produit
      // créé à la main en ROB-000001, sur les mêmes étagères.
      let n = 1, sku;
      do { sku = cat.code + '-' + String(n++).padStart(6, '0'); } while (skusPris.has(sku) && n < 1000000);
      skusPris.add(sku);
      return sku;
    };

    for (let r = 1; r < rows.length; r++) {
      const brut = rows[r];
      const cell = (k) => parCle[k] ? _unquotePrefix(String(brut[parCle[k].i] == null ? '' : brut[parCle[k].i]).trim()) : undefined;
      const skuRaw = colSku ? _unquotePrefix(String(brut[colSku.i] || '').trim()) : '';
      const idRaw  = colId  ? _unquotePrefix(String(brut[colId.i]  || '').trim()) : '';
      const L = { n: r + 1, sku: skuRaw, nom: cell('nom') || '', etat: '', pid: '', changes: {}, diffs: [], err: '' };

      // ── Appariement : identifiant d’abord (il vient de nous), puis SKU ──────
      let p = null;
      if (idRaw) {
        p = parId[idRaw] || null;
        if (!p) { L.etat = 'erreur'; L.err = 'Identifiant inconnu : ' + idRaw + '. Videz la colonne Identifiant pour créer un produit.'; lignes.push(L); continue; }
      } else if (skuRaw) {
        p = parSku[_norm(skuRaw)] || null;
      }
      const cle = _norm(idRaw || skuRaw);
      if (cle) {
        if (vus[cle]) { L.etat = 'erreur'; L.err = 'Déjà présent à la ligne ' + vus[cle] + ' du fichier.'; lignes.push(L); continue; }
        vus[cle] = r + 1;
      }
      const creation = !p;
      if (p) { L.pid = p.id; L.nom = L.nom || p.name; }

      // ── Droits ─────────────────────────────────────────────────────────────
      if (creation && !_hp('products:add'))  { L.etat = 'erreur'; L.err = 'Création refusée : droit « Ajouter un produit » absent.'; lignes.push(L); continue; }
      if (!creation && !_hp('products:edit')) { L.etat = 'erreur'; L.err = 'Modification refusée : droit « Modifier un produit » absent.'; lignes.push(L); continue; }
      if (parCle.cout && !coutsOk) { L.etat = 'erreur'; L.err = 'Colonne Coût présente mais les coûts n’ont pas pu être relus — rechargez la page avant d’importer.'; lignes.push(L); continue; }

      // ── Lecture et validation champ par champ ──────────────────────────────
      const vals = {};
      const imgIn = {};          // colonnes photo : traitées à part (téléchargement différé)
      let erreur = '';
      for (const k in parCle) {
        const c = parCle[k].col;
        const raw = cell(k);
        if (raw === undefined) continue;
        if (raw === '') {
          // Cellule VIDE = « efface la valeur », sauf pour un champ obligatoire
          // où elle ne peut que vouloir dire « ne touche pas ».
          if (c.req) { if (creation) { erreur = 'Colonne ' + c.lbl + ' vide — obligatoire pour créer.'; break; } continue; }
          // Vider TOUTES les tailles ou TOUTES les couleurs n’a aucun sens et
          // détruirait l’inventaire de la fiche : on refuse au lieu d’obéir.
          if (c.t === 'liste') { erreur = c.lbl + ' : la cellule est vide. Laissez la colonne hors du fichier pour ne pas y toucher.'; break; }
          // ⚠ UNE CELLULE PHOTO VIDE NE SUPPRIME PAS LA PHOTO. Une liste
          // fournisseur n’a de photo que pour une partie des articles : sous la
          // règle « vide = efface », un seul import déshabillerait la moitié du
          // catalogue, et une photo ne se ressaisit pas dans un tableur. Pour
          // retirer une photo, passer par la fiche produit.
          if (c.t === 'img' || c.t === 'imgs') continue;
          vals[c.f] = (c.t === 'money' || c.t === 'money0' || c.t === 'poids' || c.t === 'entier') ? null
            : (c.t === 'bool') ? false
            : '';
          continue;
        }
        if (c.t === 'money' || c.t === 'money0') {
          const n = _parseNum(raw);
          if (n === null || isNaN(n)) { erreur = c.lbl + ' : « ' + raw + ' » n’est pas un montant.'; break; }
          if (n < 0) { erreur = c.lbl + ' : montant négatif.'; break; }
          if (c.min && n < c.min) { erreur = c.lbl + ' : doit être supérieur à 0.'; break; }
          vals[c.f] = Math.round(n * 100) / 100;
        } else if (c.t === 'poids') {
          const n = _parseNum(raw);
          if (n === null || isNaN(n) || n <= 0) { erreur = 'Poids : « ' + raw + ' » n’est pas un poids en grammes.'; break; }
          vals[c.f] = parseFloat((n / 1000).toFixed(6));
        } else if (c.t === 'entier') {
          // ⚠ `0` est une valeur LÉGITIME (« ne jamais m'alerter ») : on teste
          // `n < 0`, jamais la véracité de n.
          const n = _parseNum(raw);
          if (n === null || isNaN(n) || n < 0 || Math.floor(n) !== n) {
            erreur = c.lbl + ' : « ' + raw + ' » n’est pas un nombre entier de 0 ou plus.'; break;
          }
          vals[c.f] = n;
        } else if (c.t === 'bool') {
          const b = _parseBool(raw);
          if (b === null) { erreur = c.lbl + ' : écrivez « oui » ou « non » (reçu « ' + raw + ' »).'; break; }
          vals[c.f] = b;
        } else if (c.t === 'cat') {
          const ck = _resolveCat(raw);
          if (!ck) { erreur = 'Catégorie inconnue : « ' + raw + ' ». Catégories permises : ' + _cats().map(x => x.name || x.catKey).join(', ') + '.'; break; }
          vals[c.f] = ck;
        } else if (c.t === 'img') {
          if (!_estUrl(raw)) { erreur = 'Photo principale : « ' + raw.slice(0, 60) + ' » n’est pas une adresse http(s).'; break; }
          imgIn.photo = raw;
        } else if (c.t === 'imgs') {
          const parts = raw.split('|').map(s => s.trim()).filter(Boolean);
          if (parts.length > 5) { erreur = 'Photos supplémentaires : 5 au maximum (' + parts.length + ' reçues).'; break; }
          const entrees = [];
          for (const part of parts) {
            const m = /^([A-Za-z]+)=(https?:\/\/.+)$/.exec(part);
            if (m && _AI_SLOTS.indexOf(m[1]) >= 0) entrees.push({ slot: m[1], url: m[2].trim() });
            else entrees.push({ slot: null, url: part });
          }
          const mauvaise = entrees.find(e => !_estUrl(e.url));
          if (mauvaise) { erreur = 'Photos supplémentaires : « ' + String(mauvaise.url).slice(0, 60) + ' » n’est pas une adresse http(s).'; break; }
          const nommees = entrees.filter(e => e.slot).length;
          if (nommees && nommees !== entrees.length) { erreur = 'Photos supplémentaires : ne mélangez pas les vues nommées (devant=…) et les adresses simples.'; break; }
          if (nommees) {
            const vues = {};
            for (const e of entrees) { if (vues[e.slot]) { erreur = 'Photos supplémentaires : la vue « ' + e.slot + ' » apparaît deux fois.'; break; } vues[e.slot] = 1; }
            if (erreur) break;
          }
          imgIn.photos_supp = entrees;
        } else if (c.t === 'liste') {
          const arr = raw.split(/[|;,]/).map(s => s.trim()).filter(Boolean);
          const uniq = [];
          arr.forEach(x => { if (!uniq.some(y => _norm(y) === _norm(x))) uniq.push(x); });
          if (!uniq.length) { erreur = c.lbl + ' : liste vide.'; break; }
          vals[c.f] = uniq;
        } else {
          let s = raw;
          if (c.max && s.length > c.max) { erreur = c.lbl + ' : ' + s.length + ' caractères (maximum ' + c.max + ').'; break; }
          // Neutralisation du contenu actif : ces textes sont réinjectés dans les
          // pages de la boutique. Le personnel est de confiance, la liste du
          // fournisseur ne l’est pas.
          s = s.replace(/<\s*\/?\s*(script|iframe|object|embed|link|meta|style)\b[^>]*>/gi, '')
               .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
               .replace(/javascript:/gi, '');
          vals[c.f] = s;
        }
      }
      if (erreur) { L.etat = 'erreur'; L.err = erreur; lignes.push(L); continue; }

      // ── Création ───────────────────────────────────────────────────────────
      if (creation) {
        const manque = _CAT_COLS.filter(c => c.req && !(c.f in vals)).map(c => c.lbl);
        if (manque.length) { L.etat = 'erreur'; L.err = 'Création impossible — colonne(s) manquante(s) : ' + manque.join(', ') + '.'; lignes.push(L); continue; }
        if (!vals.colors || !vals.colors.length) { L.etat = 'erreur'; L.err = 'Création impossible — la colonne Couleurs est requise (une variante sans couleur ne peut jamais recevoir de stock).'; lignes.push(L); continue; }
        if (!vals.sizes || !vals.sizes.length) vals.sizes = ['XS', 'S', 'M', 'L', 'XL'];
        if (skuRaw && parSku[_norm(skuRaw)]) { L.etat = 'erreur'; L.err = 'SKU déjà utilisé.'; lignes.push(L); continue; }
        if (skuRaw) { vals.sku = skuRaw.toUpperCase(); skusPris.add(vals.sku); }
        else {
          vals.sku = _genSku(vals.category);
          if (!vals.sku) { L.etat = 'erreur'; L.err = 'Aucun code SKU n’a pu être généré : la catégorie « ' + _catLabel(vals.category) + ' » n’a pas de code (Inventaire → Attributs produits).'; lignes.push(L); continue; }
        }
        // HORS VENTE par défaut : une liste fournisseur ne doit pas atteindre la
        // vitrine sans photo ni relecture. Le fichier peut dire l’inverse.
        if (!('active' in vals)) vals.active = false;
        const err2 = _reglesMetier(vals, {});
        if (err2) { L.etat = 'erreur'; L.err = err2; lignes.push(L); continue; }
        _appliquerEtiquette(vals, {}, parCle);
        const imgC = _prepImages({}, imgIn, true);
        L.aImporter = imgC.taches; L.imgPlan = imgC.plan;
        L.etat = 'creation';
        L.sku = vals.sku || '';
        L.nom = vals.name;
        L.changes = vals;
        L.diffs = Object.keys(vals).filter(f => ['name', 'category', 'price', 'salePrice', 'acquisitionCost', 'sizes', 'colors', 'active'].indexOf(f) >= 0)
          .map(f => ({ lbl: _libelle(f), de: '', vers: _affiche(f, vals[f]) })).concat(imgC.diffs);
        lignes.push(L);
        continue;
      }

      // ── Mise à jour : on ne garde QUE ce qui change vraiment ───────────────
      const fusion = Object.assign({}, p, vals);
      const errM = _reglesMetier(fusion, p);
      if (errM) { L.etat = 'erreur'; L.err = errM; lignes.push(L); continue; }
      const errV = _gardeVariantes(p, vals);
      if (errV) { L.etat = 'erreur'; L.err = errV; lignes.push(L); continue; }
      _appliquerEtiquette(vals, p, parCle);
      const chg = {};
      Object.keys(vals).forEach(f => {
        if (_egal(vals[f], p[f])) return;
        chg[f] = vals[f];
        L.diffs.push({ lbl: _libelle(f), de: _affiche(f, p[f]), vers: _affiche(f, vals[f]) });
      });
      const imgM = _prepImages(p, imgIn, false);
      L.aImporter = imgM.taches; L.imgPlan = imgM.plan;
      imgM.diffs.forEach(d => L.diffs.push(d));
      L.changes = chg;
      L.etat = (Object.keys(chg).length || imgM.taches.length || imgM.plan.additionalImages) ? 'maj' : 'inchange';
      lignes.push(L);
    }

    _imp = { feuille: 'catalogue', fichier: nomFichier, sep, lignes, ignorees, cols: cols.map(x => x.col.lbl) };
  };
const _estUrl = (s) => typeof s === 'string' && s.length <= 2000 && /^https?:\/\/[^\s<>"']+$/i.test(s);
const _prepImages = (p, imgIn, creation) => {
    const taches = [], diffs = [], plan = {};
    if (imgIn.photo !== undefined) {
      if (creation || imgIn.photo !== (p.image || '')) {
        const t = { champ: 'image', src: imgIn.photo };
        taches.push(t); plan.image = t;
        diffs.push({ lbl: 'Photo principale', de: creation ? '—' : (p.image ? 'photo actuelle' : '—'), vers: 'à télécharger' });
      }
    }
    if (imgIn.photos_supp !== undefined) {
      const actuelles = creation ? [] : _aiEntrees(p);
      const voulues = imgIn.photos_supp;
      const identique = voulues.length === actuelles.length && voulues.every((e, i) =>
        e.url === (actuelles[i] || {}).url && (e.slot || null) === ((actuelles[i] || {}).slot || null));
      if (!identique) {
        let aPrendre = 0;
        plan.additionalImages = voulues.map(e => {
          const deja = actuelles.find(a => a.url === e.url);
          if (deja) return { slot: e.slot, url: e.url };      // déjà chez nous : on la garde
          const t = { champ: 'additionalImages', src: e.url, slot: e.slot };
          taches.push(t); aPrendre++;
          return { slot: e.slot, tache: t };
        });
        diffs.push({ lbl: 'Photos supplémentaires', de: actuelles.length + ' photo(s)', vers: voulues.length + ' photo(s)' + (aPrendre ? ' · ' + aPrendre + ' à télécharger' : '') });
      }
    }
    return { taches, diffs, plan };
  };
const _injecterImages = (L) => {
    const plan = L.imgPlan || {};
    if (plan.image && plan.image.r2) L.changes.image = plan.image.r2;
    if (plan.additionalImages) {
      const out = [];
      plan.additionalImages.forEach(e => {
        const url = e.tache ? e.tache.r2 : e.url;
        if (url) out.push({ slot: e.slot, url });
      });
      // ⚠ TOUT a échoué : ne PAS écrire une liste vide, ce serait effacer les
      // photos déjà en place pour cause de panne réseau.
      if (out.length) {
        if (out[0].slot) { const o = {}; out.forEach(e => { if (e.slot) o[e.slot] = e.url; }); L.changes.additionalImages = o; }
        else L.changes.additionalImages = out.map(e => e.url);
      }
    }
  };
const _nettoyerImagesOrphelines = (avant, apres) => {
    try {
      if (typeof TursoDB === 'undefined' || !TursoDB.deleteObject) return;
      const liste = (o) => {
        const l = [];
        if (o && o.image) l.push(o.image);
        _aiEntrees(o).forEach(e => l.push(e.url));
        return l;
      };
      const neuf = new Set(liste(apres));
      liste(avant).forEach(u => { if (!neuf.has(u)) TursoDB.deleteObject(u).catch(() => {}); });
    } catch {}
  };
const _reglesMetier = (f, avant) => {
    const prix  = f.price != null ? Number(f.price) : null;
    const solde = f.salePrice != null && f.salePrice !== '' ? Number(f.salePrice) : null;
    if (prix != null && !(prix > 0)) return 'Prix régulier : doit être supérieur à 0.';
    if (solde != null && prix != null && solde >= prix) return 'Prix soldé (' + _fmtMoney(solde) + ') : doit être inférieur au prix régulier (' + _fmtMoney(prix) + ').';
    const cout = f.acquisitionCost != null && f.acquisitionCost !== '' ? Number(f.acquisitionCost) : null;
    const eff  = (solde && prix && solde < prix) ? solde : prix;
    if (cout != null && eff != null && eff < cout && !String(f.belowCostReason || '').trim()) {
      return 'Vente à perte : ' + _fmtMoney(eff) + ' est sous le coût d’acquisition (' + _fmtMoney(cout) + '). Remplissez « Motif vente à perte » pour l’autoriser.';
    }
    if (f.finalSale && f.liquidation && avant && !avant.liquidation) { /* les deux coexistent déjà dans les données : toléré */ }
    return '';
  };
const _gardeVariantes = (p, vals) => {
    if (!('sizes' in vals) && !('colors' in vals)) return '';
    const sizes = vals.sizes || p.sizes || [];
    const colors = vals.colors || p.colors || [];
    const valides = {};
    sizes.forEach(s => colors.forEach(c => { valides[s + '-' + c] = 1; }));
    const perdues = Object.keys(p.stock || {}).filter(k => !valides[k] && (Number(p.stock[k]) || 0) > 0);
    if (!perdues.length) return '';
    const total = perdues.reduce((a, k) => a + (Number(p.stock[k]) || 0), 0);
    return 'Refusé — ce changement supprimerait ' + total + ' unité(s) en stock (' + perdues.slice(0, 4).join(', ') + (perdues.length > 4 ? '…' : '') + '). Écoulez ou déplacez ce stock d’abord.';
  };
const _appliquerEtiquette = (vals, p, parCle) => {
    if (parCle.etiquette) return;                     // le fichier décide, on se tait
    const fin  = ('finalSale' in vals) ? vals.finalSale : p.finalSale;
    const liq  = ('liquidation' in vals) ? vals.liquidation : p.liquidation;
    const prix = ('price' in vals) ? vals.price : p.price;
    const sold = ('salePrice' in vals) ? vals.salePrice : p.salePrice;
    if (!('price' in vals) && !('salePrice' in vals) && !('finalSale' in vals)) return;
    if (fin && !liq) { if (p.tag) vals.tag = null; return; }
    if (sold && prix && Number(sold) < Number(prix) && !p.tag) vals.tag = 'Solde';
  };
const _libelle = (f) => {
    const c = _CAT_COLS.find(x => x.f === f);
    return c ? c.lbl : f;
  };
const _affiche = (f, v) => {
    if (v == null || v === '') return '—';
    if (Array.isArray(v)) return v.join(', ');
    if (typeof v === 'boolean') return v ? 'Oui' : 'Non';
    if (f === 'price' || f === 'salePrice' || f === 'acquisitionCost') return _fmtMoney(v);
    if (f === 'weight') return Math.round(Number(v) * 1000) + ' g';
    if (f === 'category') return _catLabel(v);
    const s = String(v);
    return s.length > 60 ? s.slice(0, 57) + '…' : s;
  };
const _egal = (a, b) => {
    const vide = x => x == null || x === '' || (Array.isArray(x) && !x.length);
    if (vide(a) && vide(b)) return true;
    if (Array.isArray(a) || Array.isArray(b)) return JSON.stringify(a || []) === JSON.stringify(b || []);
    if (typeof a === 'number' || typeof b === 'number') return Number(a) === Number(b);
    if (typeof a === 'boolean' || typeof b === 'boolean') return !!a === !!b;
    return String(a) === String(b);
  };
const _analyserInventaire = (rows, entetes, sep, nomFichier) => {
    const idx = _colIndex(_INV_COLS);
    const pos = {};
    const ignorees = [];
    entetes.forEach((h, i) => {
      const c = idx[h];
      if (!c) { if (h) ignorees.push(rows[0][i]); return; }
      if (pos[c.k] === undefined) pos[c.k] = i; else ignorees.push(rows[0][i] + ' (doublon)');
    });
    if (pos.sku === undefined || pos.taille === undefined || pos.couleur === undefined) {
      _impErreur = 'Feuille inventaire : les colonnes SKU produit, Taille et Couleur sont requises.';
      Toast.show(_impErreur, 'error', 9000);
      return;
    }
    if (pos.quantite === undefined && pos.entrepot === undefined) {
      _impErreur = 'Feuille inventaire : ajoutez au moins la colonne Quantité ou Entrepôt.';
      Toast.show(_impErreur, 'error', 9000);
      return;
    }
    const peutEcrire = _hp('products:edit');
    const produits = DB.getProducts();
    const parSku = {};
    produits.forEach(p => { if (p.sku) parSku[_norm(p.sku)] = p; });
    const aEntrepots = _warehouses().length > 0;
    const vus = {};
    const lignes = [];
    const cell = (brut, k) => pos[k] === undefined ? undefined : _unquotePrefix(String(brut[pos[k]] == null ? '' : brut[pos[k]]).trim());

    for (let r = 1; r < rows.length; r++) {
      const brut = rows[r];
      const sku = cell(brut, 'sku') || '';
      const taille = cell(brut, 'taille') || '';
      const couleur = cell(brut, 'couleur') || '';
      const L = { n: r + 1, sku, taille, couleur, etat: '', pid: '', nom: '', err: '', diffs: [], qte: null, wh: undefined };
      if (!peutEcrire) { L.etat = 'erreur'; L.err = 'Droit « Modifier un produit » absent.'; lignes.push(L); continue; }
      const p = parSku[_norm(sku)];
      if (!p) { L.etat = 'erreur'; L.err = 'SKU inconnu : ' + (sku || '(vide)') + '. La feuille Inventaire ne crée pas de produit.'; lignes.push(L); continue; }
      L.pid = p.id; L.nom = p.name;
      // La taille et la couleur doivent EXISTER sur la fiche : une clé de stock
      // orpheline serait purgée au prochain enregistrement du produit.
      const tOk = (p.sizes || []).find(s => _norm(s) === _norm(taille));
      const cOk = (p.colors || []).find(c => _norm(c) === _norm(couleur));
      if (!tOk) { L.etat = 'erreur'; L.err = 'Taille « ' + taille + ' » absente de la fiche (tailles : ' + (p.sizes || []).join(', ') + '). Ajoutez-la par la feuille Catalogue.'; lignes.push(L); continue; }
      if (!cOk) { L.etat = 'erreur'; L.err = 'Couleur « ' + couleur + ' » absente de la fiche (couleurs : ' + (p.colors || []).join(', ') + '). Ajoutez-la par la feuille Catalogue.'; lignes.push(L); continue; }
      L.taille = tOk; L.couleur = cOk;
      const key = tOk + '-' + cOk;
      const dbl = p.id + '|' + key;
      if (vus[dbl]) { L.etat = 'erreur'; L.err = 'Variante déjà présente à la ligne ' + vus[dbl] + ' du fichier.'; lignes.push(L); continue; }
      vus[dbl] = r + 1;

      const qRaw = cell(brut, 'quantite');
      let qte = null;
      if (qRaw !== undefined && qRaw !== '') {
        const n = _parseNum(qRaw);
        if (n === null || isNaN(n) || n < 0 || Math.round(n) !== n) { L.etat = 'erreur'; L.err = 'Quantité : « ' + qRaw + ' » n’est pas un entier positif.'; lignes.push(L); continue; }
        if (n > 999999) { L.etat = 'erreur'; L.err = 'Quantité hors limites.'; lignes.push(L); continue; }
        qte = n;
      }
      const wRaw = cell(brut, 'entrepot');
      let wh;
      if (wRaw !== undefined) {
        if (wRaw === '') wh = '';
        else {
          const id = _resolveWh(wRaw);
          if (!id) { L.etat = 'erreur'; L.err = 'Entrepôt inconnu : « ' + wRaw + ' » (codes : ' + _warehouses().map(x => x.code).join(', ') + ').'; lignes.push(L); continue; }
          wh = id;
        }
      }
      const qAvant = Number((p.stock || {})[key] || 0);
      const wAvant = (p.warehouseLocations || {})[key] || '';
      const qApres = qte == null ? qAvant : qte;
      const wApres = wh === undefined ? wAvant : wh;
      if (qApres > 0 && !wApres && aEntrepots) { L.etat = 'erreur'; L.err = 'Emplacement d’entrepôt obligatoire dès qu’une quantité est en stock.'; lignes.push(L); continue; }
      L.qte = qte; L.wh = wh;
      if (qte != null && qte !== qAvant) L.diffs.push({ lbl: 'Quantité', de: String(qAvant), vers: String(qte) });
      if (wh !== undefined && wh !== wAvant) L.diffs.push({ lbl: 'Entrepôt', de: _whCode(wAvant) || '—', vers: _whCode(wh) || '—' });
      L.etat = L.diffs.length ? 'maj' : 'inchange';
      lignes.push(L);
    }
    _imp = { feuille: 'inventaire', fichier: nomFichier, sep, lignes, ignorees, cols: Object.keys(pos).map(k => (_INV_COLS.find(c => c.k === k) || {}).lbl) };
  };
const _compte = (etat) => _imp ? _imp.lignes.filter(l => l.etat === etat).length : 0;
const _nbPhotos = () => !_imp ? 0 : _imp.lignes
    .filter(l => l.etat === 'creation' || l.etat === 'maj')
    .reduce((a, l) => a + ((l.aImporter || []).length), 0);
const _file = async (items, n, fn) => {
    let i = 0;
    const ouvriers = Array.from({ length: Math.min(n, items.length) }, async () => {
      while (i < items.length) { const k = i++; await fn(items[k], k); }
    });
    await Promise.all(ouvriers);
  };
const _resoudreImages = async (lignes, rap) => {
    const taches = [];
    lignes.forEach(L => (L.aImporter || []).forEach(t => taches.push({ L, t })));
    if (!taches.length) return;
    let fait = 0;
    _progres(0, taches.length, 'Reprise des photos…');
    await _file(taches, 2, async (x) => {
      try {
        x.t.r2 = await TursoDB.importObjectFromUrl(x.t.src, 'products');
        rap.photos++;
      } catch (e) {
        rap.photosEchecs.push({ n: x.L.n, sku: x.L.sku, nom: x.L.nom, src: x.t.src, msg: (e && e.message) || 'échec' });
      }
      _progres(++fait, taches.length, 'Reprise des photos…');
    });
    lignes.forEach(L => { if (L.imgPlan) _injecterImages(L); });
  };
const appliquer = async () => {
    if (!_imp || _busy) return;
    _busy = true;
    const rap = { ok: 0, crees: 0, majs: 0, conflits: [], echecs: [], histEchecs: 0, notifs: [], photos: 0, photosEchecs: [] };
    const aFaire = _imp.lignes.filter(l => l.etat === 'creation' || l.etat === 'maj');
    _redraw();
    let fait = 0;
    /* (2026-10-19, audit — lot VOLUME 2) PAR LOTS ATTENDUS. Les écritures partent par lots de 500 : un lot
       entier est ATTENDU (4 en vol à l'intérieur) avant que le suivant parte, et l'avancement (`_avance` :
       fait / total, lot / lots) se lit pendant ce temps par catalogio:etat. Une panne qui casse un lot
       (exception hors ligne, réseau tombé) ARRÊTE la suite et le rapport dit combien sont passés —
       jamais un « terminé » muet sur un import à moitié écrit. */
    const _parLots = async (items, fn) => {
      const lots = Math.max(1, Math.ceil(items.length / _IMP_LOT));
      _avance = { fait: 0, total: items.length, lot: 0, lots };
      for (let k = 0; k < lots; k++) {
        _avance.lot = k + 1;
        const tranche = items.slice(k * _IMP_LOT, (k + 1) * _IMP_LOT);
        try { await _file(tranche, 4, fn); }
        catch (e) {
          rap.interrompu = { passes: fait, total: items.length, lot: k + 1, lots, detail: (e && e.message) || String(e) };
          break;
        }
      }
    };

    if (_imp.feuille === 'catalogue') {
      // Les photos d’abord : une ligne dont la seule modification était une photo
      // introuvable n’a plus rien à écrire, et on ne veut pas d’écriture à vide.
      await _resoudreImages(aFaire, rap);
      _progres(0, aFaire.length);
      await _parLots(aFaire, async (L) => {
        try {
          if (L.etat === 'creation') await _creer(L, rap);
          else if (!Object.keys(L.changes).length) {
            L.etat = 'echec';
            rap.echecs.push({ n: L.n, sku: L.sku, nom: L.nom, msg: 'Rien à écrire : la seule modification demandée était une photo, et sa reprise a échoué.' });
          } else await _majProduit(L, rap);
        } catch (e) {
          if (_casseLot(e)) throw e;
          rap.echecs.push({ n: L.n, sku: L.sku, nom: L.nom, msg: (e && e.message) || String(e) });
        }
        _progres(++fait, aFaire.length);
        if (_avance) _avance.fait = fait;
      });
    } else {
      _progres(0, aFaire.length);
      // Inventaire : on REGROUPE par produit. Une écriture par fiche, pas une par
      // variante — et c’est la seule façon de fusionner proprement le stock.
      const parProduit = {};
      aFaire.forEach(L => { (parProduit[L.pid] = parProduit[L.pid] || []).push(L); });
      const groupes = Object.keys(parProduit).map(pid => ({ pid, lignes: parProduit[pid] }));
      _progres(0, groupes.length);
      await _parLots(groupes, async (g) => {
        try { await _majStock(g, rap); }
        catch (e) {
          if (_casseLot(e)) throw e;
          rap.echecs.push({ n: g.lignes[0].n, sku: g.lignes[0].sku, nom: g.lignes[0].nom, msg: (e && e.message) || String(e) });
        }
        _progres(++fait, groupes.length);
        if (_avance) _avance.fait = fait;
      });
    }
    rap.passes = fait;
    _avance = null;

    _busy = false;
    _rapport = rap;
    // ⚠ En mode piloté (fenêtre native), NE PAS redessiner le site ni afficher
    // de bulle : la page principale montre autre chose, et la fenêtre rend son
    // propre rapport à partir de ce que le cœur lui renvoie.
    if (!_pilote) {
      if (_adm()) Admin.renderSection('catalog-io');
      const total = rap.crees + rap.majs;
      if (rap.interrompu) Toast.show('Import ARRÊTÉ au lot ' + rap.interrompu.lot + ' / ' + rap.interrompu.lots + ' : ' + rap.interrompu.passes + ' sur ' + rap.interrompu.total + ' passés (' + rap.interrompu.detail + ').', 'error', 10000);
      else if (rap.conflits.length || rap.echecs.length) Toast.show(total + ' écriture(s), ' + (rap.conflits.length + rap.echecs.length) + ' refusée(s).', 'error', 6000);
      else Toast.show(total + ' fiche(s) enregistrée(s).', 'success');
    }
  };
const _creer = async (L, rap) => {
    const data = Object.assign({
      colorHex: '#C49A6C',
      emoji: '👗',
      featured: false,
      finalSaleReturnOk: false,
    }, L.changes);
    // Grille de stock à zéro, comme le fait l’assistant de création : les
    // quantités arrivent ensuite par la feuille Inventaire.
    const stock = {};
    (data.sizes || []).forEach(s => (data.colors || []).forEach(c => { stock[s + '-' + c] = 0; }));
    data.stock = stock;
    const p = DB.createProduct(data);
    if (!p || !p.id) throw new Error('création locale impossible');
    // Écriture ATTENDUE (createProduct pousse en « tire-et-oublie ») : sans ça un
    // refus du nuage passerait inaperçu et le produit n’existerait qu’ici.
    await TursoDB.upsert('products', p.id, DB.getProductById(p.id) || p);
    rap.crees++; rap.ok++;
    L.etat = 'fait';
  };
const _majProduit = async (L, rap) => {
    const avant = DB.getProductById(L.pid);
    if (!avant) { rap.echecs.push({ n: L.n, sku: L.sku, nom: L.nom, msg: 'Produit introuvable (supprimé entre-temps).' }); return; }
    const attendu = {};
    Object.keys(L.changes).forEach(f => { if (avant[f] !== undefined) attendu[f] = avant[f]; });
    const r = await TursoDB.upsertPatch('products', L.pid, L.changes, attendu);
    if (r && r.conflit) {
      rap.conflits.push({ n: L.n, sku: L.sku, nom: L.nom, champs: (r.champs || []).map(_libelle), actuel: r.actuel || {} });
      L.etat = 'conflit';
      return;
    }
    if (r && r.absent) DB.updateProduct(L.pid, L.changes);       // jamais poussé : écriture complète
    else if (!r || !r.ok) { rap.echecs.push({ n: L.n, sku: L.sku, nom: L.nom, msg: (r && r.erreur) || 'réseau' }); L.etat = 'echec'; return; }
    else DB.updateProductLocal(L.pid, L.changes);
    rap.majs++; rap.ok++;
    L.etat = 'fait';
    const apres = DB.getProductById(L.pid);
    // Photos remplacées : leur objet R2 n’est plus référencé nulle part sur cette
    // fiche — on le retire du bucket, comme le fait l’éditeur de produit.
    if (L.imgPlan) _nettoyerImagesOrphelines(avant, apres);
    // Traçabilité : la même ligne d’historique que si la fiche avait été
    // enregistrée depuis l’éditeur (« qui a changé quoi »).
    try {
      if (_adm() && Admin._prodHistRecord) await Admin._prodHistRecord(L.pid, avant, apres);
    } catch { rap.histEchecs++; }
  };
const _majStock = async (g, rap) => {
    const p = DB.getProductById(g.pid);
    if (!p) { rap.echecs.push({ n: g.lignes[0].n, sku: g.lignes[0].sku, nom: g.lignes[0].nom, msg: 'Produit introuvable.' }); return; }
    const base = { stock: Object.assign({}, p.stock || {}), locs: Object.assign({}, p.warehouseLocations || {}) };
    const miennes = [];
    const locsAjout = {};
    g.lignes.forEach(L => {
      const key = L.taille + '-' + L.couleur;
      if (L.qte != null) miennes.push(key);
      if (L.wh !== undefined) locsAjout[key] = L.wh;
    });
    let envoye = null;
    const ecrire = async (ref) => {
      const stock = Object.assign({}, ref.stock);
      g.lignes.forEach(L => { if (L.qte != null) stock[L.taille + '-' + L.couleur] = L.qte; });
      const locs = Object.assign({}, ref.locs);
      Object.keys(locsAjout).forEach(k => { if (locsAjout[k] === '') delete locs[k]; else locs[k] = locsAjout[k]; });
      envoye = { stock, warehouseLocations: locs };
      return TursoDB.upsertPatch('products', g.pid, envoye, { stock: ref.stock });
    };
    let r = await ecrire(base);
    if (r && r.conflit) {
      // Un collègue a bougé d’AUTRES variantes : aucun désaccord réel, on repart de
      // sa version et on rejoue les nôtres (patron de saveStock).
      const serveur = (r.actuel && r.actuel.stock) || {};
      const bougees = Object.keys(Object.assign({}, serveur, base.stock)).filter(k => (serveur[k] || 0) !== (base.stock[k] || 0));
      const memes = bougees.filter(k => miennes.indexOf(k) >= 0);
      if (!memes.length) r = await ecrire({ stock: serveur, locs: base.locs });
      else {
        rap.conflits.push({ n: g.lignes[0].n, sku: g.lignes[0].sku, nom: p.name, champs: ['Inventaire'], actuel: { variantes: memes.map(k => k + ' : ' + (serveur[k] || 0)).join(', ') } });
        g.lignes.forEach(L => { L.etat = 'conflit'; });
        return;
      }
    }
    if (r && r.absent) DB.updateProduct(g.pid, envoye);
    else if (!r || !r.ok) {
      rap.echecs.push({ n: g.lignes[0].n, sku: g.lignes[0].sku, nom: p.name, msg: (r && r.erreur) || 'réseau' });
      g.lignes.forEach(L => { L.etat = 'echec'; });
      return;
    } else DB.updateProductLocal(g.pid, envoye);
    rap.majs += g.lignes.length; rap.ok++;
    g.lignes.forEach(L => { L.etat = 'fait'; });
    // Demandes « avisez-moi quand ce sera de retour » désormais satisfaites. On ne
    // les envoie PAS d’office (un réassort peut concerner des centaines de
    // variantes) : on les compte et l’écran propose l’envoi, produit par produit.
    try {
      const notifs = ((typeof Cart !== 'undefined' && Cart.getStockNotifs) ? Cart.getStockNotifs() : [])
        .filter(n => !n.notified && n.productId === g.pid && ((envoye && envoye.stock) || {})[n.size + '-' + n.color] > 0);
      if (notifs.length) rap.notifs.push({ pid: g.pid, nom: p.name, liste: notifs });
    } catch {}
  };
const _rapportCsv = (sep) => {
    const l = [['Ligne', 'SKU', 'Produit', 'État', 'Détail'].map(h => _csvCell(h, sep, false)).join(sep)];
    const ETATS = { creation: 'Créé', maj: 'Modifié', inchange: 'Inchangé', erreur: 'Erreur', fait: 'Écrit', conflit: 'Conflit', echec: 'Échec' };
    _imp.lignes.forEach(L => {
      const detail = L.err || (L.diffs || []).map(d => d.lbl + ' : ' + d.de + ' → ' + d.vers).join(' · ');
      l.push([L.n, L.sku || '', L.nom || '', ETATS[L.etat] || L.etat, detail].map((v, i) => _csvCell(v, sep, i > 0)).join(sep));
    });
    return l.join('\r\n');
  };
const _rapportNom = () => 'sandriza-rapport-import-' + new Date().toISOString().slice(0, 10) + '.csv';
const _AIDE = {
    id: 'Identifiant interne. S’il est rempli, il prime sur le SKU pour retrouver la fiche.',
    sku: 'Retrouve le produit. Un SKU inconnu crée un nouveau produit ; laissé vide à la création, il est généré (ROB-0001…).',
    nom: 'Nom affiché en boutique.',
    nom_en: 'Nom anglais. Laissé vide à la création, il est traduit automatiquement.',
    categorie: 'Nom, clé ou code de catégorie (Robes, robes, ROB).',
    prix: 'Prix régulier, supérieur à 0.',
    prix_solde: 'Prix soldé, strictement inférieur au prix régulier. Cellule vide = solde retiré.',
    cout: 'Coût réel d’acquisition. Obligatoire à la création.',
    motif_sous_cout: 'Requis seulement pour autoriser un prix sous le coût.',
    poids_g: 'Poids unitaire en grammes, utilisé pour les frais d’expédition.',
    marque: 'Marque du produit.',
    etiquette: 'Pastille marketing. Laissée hors du fichier, « Solde » se pose seule quand un rabais est actif.',
    en_vente: 'oui / non. Une création arrive toujours à « non » sauf mention contraire.',
    vente_finale: 'oui / non. Bloque les retours et retire la pastille marketing.',
    liquidation: 'oui / non.',
    aucun_retour: 'oui / non.',
    genre: 'Femme, Homme, Unisexe…',
    groupe_age: 'Adulte, Enfant…',
    style: 'Champ libre.',
    tailles: 'Séparées par « | » : XS|S|M|L|XL. Retirer une taille qui porte du stock est refusé.',
    couleurs: 'Séparées par « | » : Noir|Rouge. Requise à la création.',
    description: 'Description longue (5000 caractères maximum).',
    description_en: 'Description anglaise.',
    stock_total: 'Somme des variantes. Passe par la feuille Inventaire pour être modifiée.',
    photo: 'Adresse http(s) de la photo. Elle est téléchargée et copiée dans votre stockage — la boutique ne pointe jamais sur le site du fournisseur. Cellule vide = photo actuelle conservée (pour retirer une photo, passez par la fiche produit).',
    photos_supp: 'Jusqu’à 5 adresses séparées par « | ». Les vues nommées du mannequin sortent préfixées (devant=… | derriere=…) et se remontent telles quelles.',
    sku_variante: 'SKU complet de la variante (SKU-TAILLE-COULEUR).',
    produit: 'Nom du produit, pour vous repérer.',
    taille: 'Doit déjà exister sur la fiche.',
    couleur: 'Doit déjà exister sur la fiche.',
    quantite: 'Nombre entier. Remplace la quantité de la variante.',
    entrepot: 'Code de l’emplacement. Obligatoire dès qu’une quantité est en stock.',
  };
const _aide = (k) => _AIDE[k] || '';
const _peutIO = () => ({ vue: _hp('products'), edit: _hp('products:edit'), ajout: _hp('products:add') });
const _ligneIO = (L) => ({
    n: L.n, sku: L.sku || '', nom: L.nom || '', etat: L.etat, err: L.err || '',
    taille: L.taille || '', couleur: L.couleur || '',
    diffs: (L.diffs || []).map(d => ({ lbl: d.lbl, de: d.de, vers: d.vers })),
  });
const _impIO = () => _imp ? {
    feuille: _imp.feuille, fichier: _imp.fichier, sep: _imp.sep,
    total: _imp.lignes.length, ignorees: (_imp.ignorees || []).slice(0, 40),
    nbPhotos: _nbPhotos(),
    compte: { creation: _compte('creation'), maj: _compte('maj'), inchange: _compte('inchange'), erreur: _compte('erreur') },
  } : null;
const _rapIO = () => {
    const r = _rapport;
    if (!r) return null;
    return {
      crees: r.crees, majs: r.majs, photos: r.photos, histEchecs: r.histEchecs,
      photosEchecs: (r.photosEchecs || []).slice(0, 60).map(x => ({ n: x.n, sku: x.sku || '', src: String(x.src).slice(0, 120), msg: x.msg })),
      conflits: (r.conflits || []).slice(0, 80).map(c => ({ n: c.n, sku: c.sku || '', nom: c.nom || '', champs: c.champs || [],
        actuel: Object.values(c.actuel || {}).map(v => typeof v === 'object' ? JSON.stringify(v) : String(v)).join(' · ').slice(0, 160) })),
      echecs: (r.echecs || []).slice(0, 80).map(c => ({ n: c.n, sku: c.sku || '', nom: c.nom || '', msg: c.msg })),
      notifs: (r.notifs || []).map(g => ({ pid: g.pid, nom: g.nom, count: g.liste.length })),
      // (lot VOLUME 2) combien sont passés, et l'arrêt au milieu s'il y en a eu un
      passes: r.passes || 0, interrompu: r.interrompu || null,
    };
  };
const _colonnesIO = (sheet) => (sheet === 'inventaire' ? _INV_COLS : _CAT_COLS)
    .map(c => ({ lbl: c.lbl, key: !!c.key, info: !!c.info, req: !!c.req, priv: !!c.priv, aide: _aide(c.k) }));
const _assurerCouts = async (inclCout) => {
    if (!inclCout || _coutsCharges()) return true;
    try { if (typeof TursoDB !== 'undefined') await TursoDB.productsEnsureFull(); } catch {}
    return _coutsCharges();
  };
const _etatCoeur = (o) => {
    o = o || {};
    const sheet = (o.sheet === 'inventaire') ? 'inventaire' : 'catalogue';
    const inclHV = !!o.inclHorsVente;
    const prods = _produitsExportes(inclHV);
    const nbVar = sheet === 'inventaire'
      ? prods.reduce((a, p) => a + ((p.sizes || []).length * (p.colors || []).length), 0) : 0;
    return {
      peut: _peutIO(), coutsCharges: _coutsCharges(),
      nbProduits: prods.length, nbVariantes: nbVar,
      colonnes: _colonnesIO(sheet),
      imp: _impIO(), rapport: _rapIO(), busy: _busy,
      // (lot VOLUME 2) l'avancement d'un import par lots : { fait, total, lot, lots } pendant l'écriture
      avance: _avance ? Object.assign({}, _avance) : null,
    };
  };
const _exporterCoeur = async (o) => {
    o = o || {};
    if (_busy) return { ok: false, motif: 'occupe' };
    const sheet = (o.sheet === 'inventaire') ? 'inventaire' : 'catalogue';
    const sep = (o.sep === ',') ? ',' : ';';
    const inclHV = !!o.inclHorsVente;
    // Le coût est une donnée de marge : il ne sort que pour un rôle qui peut
    // modifier un produit, jamais pour une simple lecture.
    const inclCout = !!o.inclCout && _hp('products:edit');
    const jour = new Date().toISOString().slice(0, 10);
    /* (lot VOLUME 2) { lot, depuis } : UNE tranche de produits, et de quoi demander la suivante. La liste
       triée est retenue entre deux tranches (même feuille, mêmes options) : la retrier à chaque tranche
       coûterait 20 tris de 10 000 produits. `depuis: 0` la relit toujours. */
    if (o.lot) {
      const lot = Math.max(50, Math.min(2000, parseInt(o.lot, 10) || _CSV_LOT));
      const depuis = Math.max(0, parseInt(o.depuis, 10) || 0);
      if (depuis === 0 && !(await _assurerCouts(inclCout))) return { ok: false, motif: 'couts' };
      const cle = sheet + '|' + sep + '|' + inclHV + '|' + inclCout;
      if (depuis === 0 || !_expTri || _expTri.cle !== cle) _expTri = { cle, prods: _produitsExportes(inclHV) };
      const prods = _expTri.prods;
      const t = _csvTranche(sheet, sep, prods, depuis, lot, inclCout);
      const suivant = Math.min(prods.length, depuis + lot);
      const fin = suivant >= prods.length;
      if (fin) _expTri = null;
      return { ok: true, parLots: true, nom: 'sandriza-' + sheet + '-' + jour + '.csv', sheet,
        entete: depuis === 0 ? '﻿' + _csvEntete(sheet, sep, inclCout) : '',
        morceau: t.texte, lignes: t.n, depuis, suivant, total: prods.length, fin };
    }
    if (!(await _assurerCouts(inclCout))) return { ok: false, motif: 'couts' };
    return _sortir(o, 'sandriza-' + sheet + '-' + jour + '.csv',
      _construireCsv(sheet, sep, inclHV, inclCout),
      { sheet, n: _produitsExportes(inclHV).length });
  };
const _modeleCoeur = (o) => {
    o = o || {};
    const sheet = (o.sheet === 'inventaire') ? 'inventaire' : 'catalogue';
    const sep = (o.sep === ',') ? ',' : ';';
    const inclCout = !!o.inclCout && _hp('products:edit');
    const cols = sheet === 'catalogue' ? _exportCols(inclCout) : _INV_COLS;
    return _sortir(o, 'sandriza-modele-' + sheet + '.csv',
      cols.map(c => _csvCell(c.lbl, sep, false)).join(sep), { sheet });
  };
const _analyserCoeur = (o) => {
    o = o || {};
    _pilote = true;
    _imp = null; _rapport = null; _impErreur = '';
    try { _analyser(String(o.text || ''), String(o.nom || 'fichier.csv')); }
    catch (e) { return { ok: false, motif: 'illisible', detail: String((e && e.message) || e) }; }
    if (!_imp) return { ok: false, motif: 'refus', detail: _impErreur || 'Fichier refusé.' };
    return { ok: true, imp: _impIO(), peut: _peutIO() };
  };
const _lignesCoeur = (o) => {
    o = o || {};
    if (!_imp) return { ok: false, motif: 'rien' };
    let liste = _imp.lignes;
    const filtre = o.filtre || 'tous';
    if (filtre !== 'tous') liste = liste.filter(l => l.etat === filtre);
    const t = Math.min(Math.max(parseInt(o.taille, 10) || 50, 10), 200);
    const pages = Math.max(1, Math.ceil(liste.length / t));
    const p = Math.min(Math.max(parseInt(o.page, 10) || 0, 0), pages - 1);
    return { ok: true, page: p, pages, total: liste.length, feuille: _imp.feuille,
      lignes: liste.slice(p * t, (p + 1) * t).map(_ligneIO) };
  };
const _appliquerCoeur = async (o) => {
    if (!_imp) return { ok: false, motif: 'rien' };
    if (_busy) return { ok: false, motif: 'occupe' };
    _pilote = true;
    if (o && o.attendre === false) {
      appliquer().catch((e) => { _busy = false; _avance = null;
        _rapport = _rapport || { ok: 0, crees: 0, majs: 0, conflits: [], echecs: [], notifs: [], photos: 0, photosEchecs: [], histEchecs: 0,
          interrompu: { passes: 0, total: 0, lot: 0, lots: 0, detail: (e && e.message) || String(e) } }; });
      return { ok: true, lance: true };
    }
    await appliquer();
    return { ok: true, rapport: _rapIO() };
  };
const _rapportCoeur = (o) => {
    o = (typeof o === 'string') ? { sep: o } : (o || {});
    if (!_imp) return { ok: false, motif: 'rien' };
    return _sortir(o, _rapportNom(), _rapportCsv((o.sep === ',') ? ',' : ';'));
  };
const _avisCoeur = async (pid) => {
    if (!_rapport) return { ok: false, motif: 'rien' };
    const grp = _rapport.notifs.find(x => x.pid === pid);
    if (!grp) return { ok: false, motif: 'introuvable' };
    if (!_adm() || !Admin._sendBackInStockEmails) return { ok: false, motif: 'indisponible' };
    /* (2026-10-25, audit F1) Comme pont.js (produits) : sans Resend, `_sendBackInStockEmails` ouvre une fenêtre
       DU SITE — derrière la fenêtre native, personne ne la voit. On regarde la configuration d'abord, et on rend
       les adresses à prévenir à la main ; la fenêtre dit « aucun avis envoyé ». */
    let _cfg = {};
    try { _cfg = (typeof Newsletter !== 'undefined' && Newsletter.getCfg) ? (Newsletter.getCfg() || {}) : {}; } catch (e) { _cfg = {}; }
    if (!_cfg.apiKey || !_cfg.fromEmail) {
      return { ok: true, sent: 0, manuel: true, courriels: [...new Set((grp.liste || []).map(n => n && n.email).filter(Boolean))], rapport: _rapIO() };
    }
    try {
      const r = await Admin._sendBackInStockEmails(grp.liste, pid, { stay: true });
      if (r && r.sent > 0) _rapport.notifs = _rapport.notifs.filter(x => x.pid !== pid);
      return { ok: true, sent: (r && r.sent) || 0, rapport: _rapIO() };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _reinitCoeur = () => { _imp = null; _rapport = null; _filtre = 'tous'; _impErreur = ''; return { ok: true }; };
return { _analyserCoeur, _appliquerCoeur, _avisCoeur, _etatCoeur, _exporterCoeur, _lignesCoeur, _modeleCoeur, _rapportCoeur, _reinitCoeur };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const _bsAppel = async (action, params) => {
    if (!_session()) return _non('session');
    if (typeof TursoDB === 'undefined' || !TursoDB.boite) return _non('indisponible');
    try {
      const r = await TursoDB.boite(action, params || {});
      return (r && typeof r === 'object') ? r : _non('echec');
    } catch (e) { return { ok: false, motif: /403|droit/.test(String((e && e.message) || e)) ? 'droit' : 'echec' }; }
  };
const boiteSaison = (envoi) => _bsAppel('saison', { envoi: String(envoi || '') });
const boiteProposer = (o) => _bsAppel('proposer', o || {});
const boiteComposer = (o) => _bsAppel('composer', o || {});
const boiteValider = (o) => _bsAppel('valider', o || {});
const boiteDevalider = (o) => _bsAppel('devalider', o || {});
const boitePrelever = (o) => _bsAppel('prelever', o || {});
const boiteReglages = () => _bsAppel('reglages_lire', {});
const boiteReglagesEcrire = (r) => _bsAppel('reglages_ecrire', { reglages: r || {} });
const boiteProduits = (texte) => {
    if (!_session()) return _non('session');
    const q = String(texte || '').trim().toLowerCase();
    let prods = [];
    try { prods = (DB.getProducts() || []).filter((p) => p && p.active !== false && p.visible !== false); } catch (e) { prods = []; }
    const out = [];
    prods.filter((p) => !q || String(p.name || '').toLowerCase().indexOf(q) >= 0 || String(p.sku || '').toLowerCase().indexOf(q) >= 0)
      .slice(0, 60).forEach((p) => {
        Object.keys(p.stock || {}).forEach((k) => {
          const v = (p.stock || {})[k], n = (v && typeof v === 'object') ? Number(v.qty ?? v.quantity ?? v.value ?? 0) : Number(v || 0);
          if (!(n > 0) || out.length >= 24) return;
          const parts = String(k).split('-');
          out.push({ productId: p.id, nom: p.name || '', taille: parts[0], couleur: parts.slice(1).join('-'), cle: k,
            prix: Number(p.salePrice || p.price || 0), image: (/^https:\/\//i.test(String(p.image || '')) && String(p.image).length < 2048) ? String(p.image) : '' });
        });
      });
    return { ok: true, produits: out };
  };
const _cio = async (nom, args, droit) => {
    if (!_session()) return _non('session');
    if (!_droit(droit)) return _non('droit');
    if (typeof CatalogIO === 'undefined' || !CatalogIO[nom]) return _non('indisponible');
    try {
      const r = await CatalogIO[nom].apply(null, args || []);
      if (!r) return _non('echec');
      return (r.ok === false) ? r : { ok: true, ...r };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const catalogioEtat      = (f) => _cio('_etatCoeur', [f || {}], 'products');
const catalogioExporter  = (f) => _cio('_exporterCoeur', [f || {}], 'products');
const catalogioModele    = (f) => _cio('_modeleCoeur', [f || {}], 'products');
const catalogioAnalyser  = (f) => _cio('_analyserCoeur', [f || {}], 'products');
const catalogioLignes    = (f) => _cio('_lignesCoeur', [f || {}], 'products');
const catalogioAppliquer = (f) => _cio('_appliquerCoeur', [f || {}], 'products:edit');
const catalogioRapport   = (f) => _cio('_rapportCoeur', [f || {}], 'products');
const catalogioAvis      = (id) => _cio('_avisCoeur', [String(id || '')], 'products:edit');
const catalogioReinit    = () => _cio('_reinitCoeur', [], 'products');
return { boiteSaison, boiteProposer, boiteComposer, boiteValider, boiteDevalider, boitePrelever, boiteReglages, boiteReglagesEcrire, boiteProduits, catalogioEtat, catalogioExporter, catalogioModele, catalogioAnalyser, catalogioLignes, catalogioAppliquer, catalogioRapport, catalogioAvis, catalogioReinit };
})();
return { Newsletter, Cart, Admin, CatalogIO, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["liquidation","photos","products","products:add","products:edit"] };
};
