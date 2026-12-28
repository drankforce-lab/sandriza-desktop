'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/finances.js) depuis newsletter.js, social.js, grandlivre.js, backup.js, analyseproduits.js, currency.js, cart.js, promo.js, bons-commande.js, vehicules.js, tresorerie.js, tax.js, rappels.js, prevision.js, payments.js, objectifs.js, fermeture.js, expenses.js, encanrapports.js, demarque.js, compta.js, billing.js, admin.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout, location, document } = env;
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
const coffreDeposer = (secret, email, motif) => call('coffre_deposer', { secret, email, motif: motif || '' });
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
const encan = async (op, params) => {
    if (!['encan_vente_creer', 'encan_vente_gagne', 'encan_vente_annuler', 'encan_ventes_etat', 'encan_rapport'].includes(op)) return { ok: false, motif: 'operation_inconnue' };
    try { return await call(op, params || {}); }
    catch (e) { const d = (e && e.data) || {}; return { ok: false, motif: d.error || (e && e.message) || 'echec', statut: (e && e.status) || 0 }; }
  };
const fiabilite = async (lancer, n) => {
    try { return await call(lancer ? 'fiabilite_lancer' : 'fiabilite_rapport', n ? { n } : {}); }
    catch (e) { return { ok: false, motif: (e && (e.status === 401 || e.status === 403)) ? 'droit' : 'reseau' }; }
  };
const productHistoryAppend = (pid, author, changes) => _reliableCall('product_history', { mode: 'append', pid, author, changes }, 'historique des modifications du produit');
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, encan, productHistoryAppend, fiabilite, upsertPatch, upsert, signalerEchec, coffreDeposer });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const set    = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const getUsers    = () => get(keys.users);
const getUserById = (id)    => getUsers().find(u => u.id === id);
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
const updateProductsLot = async (changes, opts) => {
    const o = opts || {};
    const prods = getProducts();
    const rang = new Map(); prods.forEach((p, i) => rang.set(p.id, i));
    const faits = [];
    (Array.isArray(changes) ? changes : []).forEach((c) => {
      const i = c && rang.get(c.id);
      if (i === undefined || !c.data || typeof c.data !== 'object') return;
      prods[i] = { ...prods[i], ...c.data };
      faits.push({ id: c.id, data: c.data, ligne: prods[i] });
    });
    if (!faits.length) return { ok: true, demandes: 0, confirmes: 0, echecs: [], local: true };
    const local = TursoDB.setLocalOnly('elg_products', prods) !== false;
    let k = 0, confirmes = 0, fini = 0;
    const echecs = [];
    const travailleur = async () => {
      while (k < faits.length) {
        const f = faits[k++];
        try {
          let r = await TursoDB.upsertPatch('products', f.id, f.data, null);
          if (r && r.absent) { await TursoDB.upsert('products', f.id, f.ligne); r = { ok: true }; }
          if (!r || r.ok !== true) throw new Error((r && r.erreur) || (r && r.conflit ? 'conflit' : 'échec'));
          confirmes++;
        } catch (e) { echecs.push(f.id); }
        fini++;
        try { if (o.surProgression) o.surProgression(fini, faits.length); } catch (e) {}
      }
    };
    await Promise.all([0, 1, 2, 3].map(travailleur));
    if (echecs.length) { try { TursoDB.signalerEchec(echecs.length + ' produit(s) d’un lot', 'non confirmés par le serveur'); } catch (e) {} }
    return { ok: echecs.length === 0 && local, demandes: faits.length, confirmes, echecs, local };
  };
const getInvoices      = () => get(keys.invoices);
const getInvoicesByUser = (uid) => getInvoices().filter(i => i.userId === uid);
const getSuppliers    = () => { try { return JSON.parse(localStorage.getItem('elg_suppliers')) || []; } catch { return []; } };
const getRefunds        = () => { try { return JSON.parse(localStorage.getItem(keys.refunds)) || []; } catch { return []; } };
const getRefundsByUser  = uid   => getRefunds().filter(r => r.customerId === uid);
const getStoreCredits       = () => { try { return JSON.parse(localStorage.getItem(keys.storeCredits)) || []; } catch { return []; } };
const getStoreCreditsByUser  = uid  => getStoreCredits().filter(c => c.customerId === uid);
const _PAYS_BRUT = 'AF:Afghanistan|ZA:Afrique du Sud|AL:Albanie|DZ:Algérie|DE:Allemagne|AD:Andorre|AO:Angola|AG:Antigua-et-Barbuda|SA:Arabie saoudite|AR:Argentine|AM:Arménie|AU:Australie|AT:Autriche|AZ:Azerbaïdjan|BS:Bahamas|BH:Bahreïn|BD:Bangladesh|BB:Barbade|BE:Belgique|BZ:Belize|BJ:Bénin|BM:Bermudes|BT:Bhoutan|BY:Biélorussie|BO:Bolivie|BA:Bosnie-Herzégovine|BW:Botswana|BR:Brésil|BN:Brunei|BG:Bulgarie|BF:Burkina Faso|BI:Burundi|KH:Cambodge|CM:Cameroun|CA:Canada|CV:Cap-Vert|CL:Chili|CN:Chine|CY:Chypre|CO:Colombie|KM:Comores|CG:Congo|CD:Congo (RDC)|KR:Corée du Sud|CR:Costa Rica|CI:Côte d’Ivoire|HR:Croatie|CU:Cuba|DK:Danemark|DJ:Djibouti|DM:Dominique|EG:Égypte|AE:Émirats arabes unis|EC:Équateur|ER:Érythrée|ES:Espagne|EE:Estonie|SZ:Eswatini|US:États-Unis|ET:Éthiopie|FJ:Fidji|FI:Finlande|FR:France|GA:Gabon|GM:Gambie|GE:Géorgie|GH:Ghana|GI:Gibraltar|GR:Grèce|GD:Grenade|GL:Groenland|GP:Guadeloupe|GT:Guatemala|GN:Guinée|GQ:Guinée équatoriale|GW:Guinée-Bissau|GY:Guyana|GF:Guyane française|HT:Haïti|HN:Honduras|HK:Hong Kong|HU:Hongrie|IN:Inde|ID:Indonésie|IQ:Irak|IR:Iran|IE:Irlande|IS:Islande|IL:Israël|IT:Italie|JM:Jamaïque|JP:Japon|JO:Jordanie|KZ:Kazakhstan|KE:Kenya|KG:Kirghizistan|KI:Kiribati|KW:Koweït|LA:Laos|LS:Lesotho|LV:Lettonie|LB:Liban|LR:Liberia|LY:Libye|LI:Liechtenstein|LT:Lituanie|LU:Luxembourg|MK:Macédoine du Nord|MG:Madagascar|MY:Malaisie|MW:Malawi|MV:Maldives|ML:Mali|MT:Malte|MA:Maroc|MQ:Martinique|MU:Maurice|MR:Mauritanie|MX:Mexique|MD:Moldavie|MC:Monaco|MN:Mongolie|ME:Monténégro|MZ:Mozambique|MM:Myanmar|NA:Namibie|NP:Népal|NI:Nicaragua|NE:Niger|NG:Nigeria|NO:Norvège|NC:Nouvelle-Calédonie|NZ:Nouvelle-Zélande|OM:Oman|UG:Ouganda|UZ:Ouzbékistan|PK:Pakistan|PA:Panama|PG:Papouasie-Nouvelle-Guinée|PY:Paraguay|NL:Pays-Bas|PE:Pérou|PH:Philippines|PL:Pologne|PF:Polynésie française|PR:Porto Rico|PT:Portugal|QA:Qatar|DO:République dominicaine|RE:La Réunion|RO:Roumanie|GB:Royaume-Uni|RU:Russie|RW:Rwanda|LC:Sainte-Lucie|SM:Saint-Marin|VC:Saint-Vincent-et-les-Grenadines|SV:Salvador|WS:Samoa|ST:Sao Tomé-et-Principe|SN:Sénégal|RS:Serbie|SC:Seychelles|SL:Sierra Leone|SG:Singapour|SK:Slovaquie|SI:Slovénie|SO:Somalie|SD:Soudan|LK:Sri Lanka|CH:Suisse|SR:Suriname|SE:Suède|SY:Syrie|TW:Taïwan|TZ:Tanzanie|TD:Tchad|CZ:Tchéquie|TH:Thaïlande|TL:Timor oriental|TG:Togo|TO:Tonga|TT:Trinité-et-Tobago|TN:Tunisie|TM:Turkménistan|TR:Turquie|UA:Ukraine|UY:Uruguay|VU:Vanuatu|VE:Venezuela|VN:Viêt Nam|YE:Yémen|ZM:Zambie|ZW:Zimbabwe';
const COUNTRIES = _PAYS_BRUT.split('|').map((s) => {
    const i = s.indexOf(':');
    return { code: s.slice(0, i), nom: s.slice(i + 1) };
  }).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
const getIntlShip = () => {
    let o = null;
    try { o = JSON.parse(localStorage.getItem('elg_intl_ship') || 'null'); } catch { o = null; }
    return { exclus: (o && Array.isArray(o.exclus)) ? o.exclus.map((c) => String(c).toUpperCase()) : [] };
  };
const intlShippableCountries = () => {
    if (!getShippingConfig().international) return [];
    const cfg = getIntlShip();
    return COUNTRIES.filter((p) => p.code !== 'CA' && cfg.exclus.indexOf(p.code) === -1);
  };
const _SHIP_DEFAULTS = { freeThreshold: 100, freeThresholdIntl: 150, shippingCost: 14.99, international: false, priorityCost: 0 };
const getShippingConfig = () => {
    try {
      const raw = localStorage.getItem('elg_shipping_cfg');
      const c = raw ? { ..._SHIP_DEFAULTS, ...JSON.parse(raw) } : { ..._SHIP_DEFAULTS };
      delete c.canadaGratuit;
      return c;
    } catch { return { ..._SHIP_DEFAULTS }; }
  };
const _estCanada = (country) => { const c = String(country || '').trim().toUpperCase(); return !c || c === 'CA' || c === 'CAN' || c === 'CANADA'; };
const seuilLivraisonGratuite = (country) => {
    const s = getShippingConfig();
    const v = _estCanada(country) ? +s.freeThreshold : (s.international ? +s.freeThresholdIntl : 0);
    return v > 0 ? v : 0;
  };
const canadaToujoursGratuit = () => false;
const zoneIntl = (en) => {
    let l = [];
    try { l = intlShippableCountries(); } catch (e) { l = []; }
    const us = l.length === 1 && l[0].code === 'US';
    return us ? (en ? { a: 'to the United States', nom: 'United States', seul: true } : { a: 'aux États-Unis', nom: 'États-Unis', seul: true })
              : (en ? { a: 'internationally', nom: 'International', seul: false } : { a: 'à l’international', nom: 'International', seul: false });
  };
const clientCanadien = () => {
    try {
      const u = (typeof Auth !== 'undefined' && Auth.getCurrentUser) ? Auth.getCurrentUser() : null;
      if (!u) return false;
      const L = Array.isArray(u.adresses) ? u.adresses : [];
      const a = L.find((x) => x && x.parDefaut) || u.address || L[0] || null;
      const c = String((a && a.country) || '').trim().toUpperCase();
      return c === 'CA' || c === 'CANADA';
    } catch (e) { return false; }
  };
const paliersLivraison = (montant, pays) => {
    const ca = seuilLivraisonGratuite('CA');
    const _p = String(pays || '').trim().toUpperCase();
    const canadien = _p ? (_p === 'CA' || _p === 'CANADA') : clientCanadien();
    const it = canadien ? 0 : seuilLivraisonGratuite('XX');
    const m = Math.max(0, +montant || 0);
    /* Canada offert sans minimum : un seul palier, celui de l'international (États-Unis). Le panier
       sans adresse vaut Canada → déjà gratuit ; la jauge ne mesure que le reste vers l'international.
       `canadaOffert` le dit aux phrases. */
    if (canadaToujoursGratuit()) {
      if (!(it > 0)) return { actif: true, canadaOffert: true, ca: 0, intl: 0, deux: false, haut: 0, etape: 'fini', reste: 0, pct: 100, marque: null };
      const etape = m < it ? 'intl' : 'fini';
      return { actif: true, canadaOffert: true, ca: 0, intl: it, deux: false, haut: it, etape,
        reste: Math.round((etape === 'intl' ? it - m : 0) * 100) / 100, pct: Math.max(0, Math.min(100, m / it * 100)), marque: null };
    }
    const deux = ca > 0 && it > ca;
    const haut = deux ? it : ca;
    if (!(haut > 0)) return { actif: false, ca, intl: it, deux: false };
    const etape = (ca > 0 && m < ca) ? 'ca' : (deux && m < it) ? 'intl' : 'fini';
    const reste = etape === 'ca' ? ca - m : etape === 'intl' ? it - m : 0;
    return { actif: true, ca, intl: it, deux, haut, etape, reste: Math.round(reste * 100) / 100,
      pct: Math.max(0, Math.min(100, m / haut * 100)), marque: deux ? (ca / it * 100) : null };
  };
const getPickups   = () => { try { return JSON.parse(localStorage.getItem('elg_pickups') || '[]'); } catch { return []; } };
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
const precoActive = (p) => !!(p && p.precommande && p.precommande.actif);
const precoDate = (p) => {
    const d = precoActive(p) ? String(p.precommande.date || '') : '';
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
  };
return Object.assign({}, env.db, { updateProduct, getPickups, precoDate, getUserById, getInvoicesByUser, getRefundsByUser, getStoreCreditsByUser, paliersLivraison, clientCanadien, zoneIntl, getSuppliers, variantSku, updateProductsLot, getStoreCredits });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Newsletter = (() => {
const KEYS = { cfg:'elg_nl_cfg', subs:'elg_nl_subs', camps:'elg_nl_camps', chains:'elg_nl_chains', logs:'elg_nl_logs', enroll:'elg_nl_enroll', segments:'elg_nl_segments' };
const RESEND = '/resend-proxy.php?path=';
const _defBrand = () => localStorage.getItem('elg_brand_name') || 'SANDRIZA';
const _defAddr  = () => { try { return JSON.parse(localStorage.getItem('elg_footer_cfg')||'{}').address || ''; } catch { return ''; } };
const getCfg  = () => { try { return JSON.parse(localStorage.getItem(KEYS.cfg))||{ apiKey:'',fromEmail:'',fromName:_defBrand(),replyTo:'',testMode:false,testEmail:'',testTel:'',companyName:_defBrand(),companyAddress:_defAddr(),fromEmailTransactional:'',fromNameTransactional:'',websiteUrl:'' }; } catch { return {}; } };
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
const siteUrl = () => {
    let w = ''; try { w = String((getCfg() || {}).websiteUrl || '').trim(); } catch (e) {}
    if (/^https:\/\/[^\s]+$/i.test(w)) return w.replace(/[?#].*$/, '').replace(/\/?$/, '/');
    const h = (typeof location !== 'undefined' && location.hostname) || '';
    if (/^https?:$/.test(location.protocol) && h && !/^adm(test)?\./i.test(h)) return location.origin + '/';
    return 'https://www.sandriza.com/';
  };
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
const _biDividerFR = `<div style="border-top:2px solid #e0d8d0;margin:36px 0 24px;padding-top:20px;text-align:center"><p style="font-size:11px;color:#686868;letter-spacing:1.5px;text-transform:uppercase;margin:0">FR &nbsp;<strong>Version française ci-dessous</strong>&nbsp; · &nbsp;French version below</p></div>`;
const bilingualHtml     = (fr, en)       => fr + _biDivider + en;
const bilingualHtmlLang = (fr, en, lang) => lang === 'en' ? en + _biDividerFR + fr : fr + _biDivider + en;
const bilingualSubject     = (fr, en)       => `${fr}  |  ${en}`;
const bilingualSubjectLang = (fr, en, lang) => lang === 'en' ? `${en}  |  ${fr}` : `${fr}  |  ${en}`;
return { _wrap, apiSend, bilingualHtml, bilingualSubject, getCfg, bilingualHtmlLang, bilingualSubjectLang };
})();
const Social = (() => {
const PATTERNS_KEY = 'elg_social_patterns';
const QUEUE_KEY    = 'elg_social_queue';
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
const getQueue     = () => { try { return JSON.parse(localStorage.getItem(QUEUE_KEY))    || []; } catch { return []; } };
const saveQueue    = (q) => localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
const _getCfg = (key) => localStorage.getItem(key) || '';
const _netEnabled  = (net) => _getCfg(`elg_${net}_enabled`) === '1';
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
const triggerPattern = (triggerType, ctx) => {
    const patterns = _allPatterns().filter(p => p.enabled && p.trigger === triggerType);
    if (!patterns.length) return;
    const queue = getQueue();
    patterns.forEach(pat => {
      const content = resolveTemplate(pat.template, { ...ctx, hashtags: pat.hashtags || [] });
      queue.push({
        id:          'sq-' + Date.now().toString(36) + Math.random().toString(36).slice(2,5),
        patternId:   pat.id, patternName: pat.name,
        networks:    (pat.networks||[]).filter(_netEnabled),
        content,
        imageUrl:    pat.includeImage ? (ctx.imageUrl || null) : null,
        status:      'pending',
        scheduledAt: null, publishedAt: null,
        error:       null,
        createdAt:   new Date().toISOString(),
      });
    });
    saveQueue(queue);
    const n = patterns.length;
    if (typeof Toast !== 'undefined')
      Toast.show(`📱 ${n} publication${n>1?'s':''} ajoutée${n>1?'s':''} à la file d'attente sociale.`, 'info', 5000);
  };
const _sociauxMois = (pre) => getQueue().filter((e) => {
    const d = String(e.scheduledAt || (e.status !== 'pending' && e.status !== 'held' ? e.publishedAt : '') || '');
    return d && _isoLocal(d).indexOf(pre) === 0;
  }).map((e) => ({ id: e.id, quand: e.scheduledAt || e.publishedAt, statut: e.status, titre: e.patternName || '',
    reseaux: e.networks || [], retenue: e.status === 'held', texte: String(e.content || '').slice(0, 120) }));
const _isoLocal = (iso) => {
    const d = new Date(iso); if (isNaN(d)) return '';
    const z = (x) => String(x).padStart(2, '0');
    return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes());
  };
return { _sociauxMois, triggerPattern, _isoLocal };
})();
const GrandLivre = (() => {
const _taxeNonRecup = (e) => {
    try { const c = (typeof Expenses !== 'undefined' && Expenses.CAT_MAP) ? Expenses.CAT_MAP[e.category] : null; return !!(c && c.taxes === false); }
    catch (x) { return false; }
  };
const LS_ECRITURES = 'elg_ecritures';
const _n   = (v) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
const _r2  = (v) => Math.round((_n(v) + Number.EPSILON) * 100) / 100;
const _an  = (iso) => String(iso || '').slice(0, 4);
const _jour = (iso) => String(iso || '').slice(0, 10);
const COMPTES_FIXES = [
    // ── ACTIF ──────────────────────────────────────────────────────────────
    { code: '1000', nom: 'Encaisse',                          type: 'actif',   sens: 'debit' },
    { code: '1200', nom: 'Stock de marchandises',             type: 'actif',   sens: 'debit' },
    { code: '1300', nom: 'TPS et TVQ à recevoir (CTI/RTI)',   type: 'actif',   sens: 'debit' },
    // ── PASSIF ─────────────────────────────────────────────────────────────
    { code: '2300', nom: 'TPS à remettre',                    type: 'passif',  sens: 'credit' },
    { code: '2310', nom: 'TVQ à remettre',                    type: 'passif',  sens: 'credit' },
    // ── CAPITAUX PROPRES ───────────────────────────────────────────────────
    /* ⚠ APPORTS ET RETRAITS SONT DEUX COMPTES, PAS UN SEUL SOLDE. Une
       entreprise individuelle n'a pas de salaire : le propriétaire RETIRE. Les
       confondre en un « capital » net empêche de répondre à la seule question
       qu'on pose à ce compte — « combien ai-je sorti de la boutique cette
       année ? » — qui est aussi celle du comptable. */
    { code: '3000', nom: 'Capital du propriétaire',           type: 'capitaux', sens: 'credit' },
    { code: '3100', nom: 'Apports du propriétaire',           type: 'capitaux', sens: 'credit' },
    { code: '3200', nom: 'Retraits du propriétaire',          type: 'capitaux', sens: 'debit'  },
    // ── PRODUITS ───────────────────────────────────────────────────────────
    { code: '4000', nom: 'Ventes de marchandises',            type: 'produit', sens: 'credit' },
    /* ⚠ RABAIS ET RETOURS SONT DES CONTRE-PRODUITS, PAS DES CHARGES. Ils
       DIMINUENT le chiffre d'affaires ; les poser en charges gonflerait à la
       fois le revenu et les dépenses du même montant. Le résultat serait juste,
       et les deux chiffres qu'il regarde tous les jours seraient faux. */
    { code: '4010', nom: 'Rabais accordés',                   type: 'produit', sens: 'debit'  },
    { code: '4020', nom: 'Retours et remboursements',         type: 'produit', sens: 'debit'  },
    { code: '4100', nom: 'Revenus de livraison',              type: 'produit', sens: 'credit' },
    // ── CHARGES qui ne viennent pas des dépenses saisies ───────────────────
    { code: '5000', nom: 'Coût des marchandises vendues',     type: 'charge',  sens: 'debit'  },
    { code: '5900', nom: 'Frais d’encaissement',              type: 'charge',  sens: 'debit'  },
  ];
const plan = () => {
    const out = COMPTES_FIXES.map(c => ({ ...c }));
    const cats = (typeof Expenses !== 'undefined' && Expenses.CATS) ? Expenses.CATS : [];
    cats.forEach(c => {
      if (c.key === 'stock') return;         // voir la note du plan : il va au 1200
      out.push({ code: 'CH-' + c.key, nom: c.label, type: 'charge', sens: 'debit', ligne: c.line });
    });
    return out;
  };
const _index = (p) => Object.fromEntries((p || plan()).map(c => [c.code, c]));
const compteDeCategorie = (cat) => (cat === 'stock') ? '1200' : ('CH-' + (cat || 'autre'));
const ecriture = (date, libelle, lignes, source, ref) => {
    const L = (lignes || [])
      .map(l => ({ compte: l.compte, debit: _r2(l.debit), credit: _r2(l.credit),
                   note: l.note || '' }))
      .filter(l => l.compte && (l.debit !== 0 || l.credit !== 0));
    const totalD = _r2(L.reduce((s, l) => s + l.debit, 0));
    const totalC = _r2(L.reduce((s, l) => s + l.credit, 0));
    if (!L.length) return null;
    if (totalD !== totalC) return { desequilibree: true, date, libelle, lignes: L, totalD, totalC, source, ref };
    return { date, libelle, lignes: L, total: totalD, source, ref };
  };
const ecrituresDeriveesCoeur = (donnees) => {
    const d = donnees || {};
    const couts = d.coutParProduit || {};
    const ecritures = [];
    const refus = [];
    let unitesSansCout = 0;
    const sansCoutNoms = new Set();
    const ecartsTotal = [];

    /* ⚠ LE FILTRE DES VENTES EST CELUI DE `Compta`, DEMANDÉ À `Compta`. Une
       commande annulée n'est pas une vente — et si un jour cette règle change,
       elle doit changer à UN endroit. Sans `Compta`, on se rabat sur la même
       condition écrite ici, et on le dit dans les avertissements : mieux vaut
       un livre qui prévient qu'un livre qui se tait. */
    const _estVente = (typeof Compta !== 'undefined' && Compta.estVente)
      ? Compta.estVente : (o => !!o && o.status !== 'cancelled');
    const _rabaisDe = (typeof Compta !== 'undefined' && Compta.rabaisDe)
      ? Compta.rabaisDe : (o => _n(o && o.discount));

    const commandes = (d.commandes || []).filter(Boolean).filter(_estVente);
    const rembours  = (d.remboursements || []).filter(Boolean);
    const depenses  = (d.depenses || []).filter(Boolean);

    const _pousser = (e) => {
      if (!e) return;
      if (e.desequilibree) { refus.push(e); return; }
      ecritures.push(e);
    };

    /* ── 1. LES VENTES ────────────────────────────────────────────────────
       ⚠⚠ L'ENCAISSE EST CALCULÉE, PAS LUE — ET C'EST VOLONTAIRE.
       On aurait pu débiter l'encaisse de `o.total`, le montant réellement
       facturé. Mais `total` est arrondi séparément par la caisse : sur
       certaines commandes il diffère d'un ou deux cents de la somme de ses
       propres composantes, et une écriture bâtie dessus serait déséquilibrée.
       Un livre qui refuse une commande sur un cent d'arrondi est inutilisable ;
       un livre qui accepte un déséquilibre est faux.
       ➡ On équilibre PAR CONSTRUCTION, et on relève l'écart avec le total
         enregistré dans `ecartsTotal` — l'écran peut le montrer, mais aucune
         balance n'en dépend. */
    commandes.forEach(o => {
      const marchandise = _n(o.subtotal);
      const rabais      = _rabaisDe(o);
      const livraison   = _n(o.shippingCost);
      const tps         = _n(o.tps);
      const tvq         = _n(o.tvq);
      const encaisse    = _r2(marchandise - rabais + livraison + tps + tvq);
      const numero      = o.orderNumber || o.id || '?';

      _pousser(ecriture(_jour(o.createdAt), 'Vente ' + numero, [
        { compte: '1000', debit: encaisse,    credit: 0 },
        { compte: '4000', debit: 0,           credit: marchandise },
        { compte: '4010', debit: rabais,      credit: 0 },
        { compte: '4100', debit: 0,           credit: livraison },
        { compte: '2300', debit: 0,           credit: tps },
        { compte: '2310', debit: 0,           credit: tvq },
      ], 'vente', o.id));

      const tEnr = _n(o.total);
      if (tEnr !== 0 && _r2(tEnr) !== encaisse) {
        ecartsTotal.push({ type: 'commande', ref: numero,
          enregistre: _r2(tEnr), recompose: encaisse, ecart: _r2(tEnr - encaisse) });
      }

      /* ── LE COÛT DE CE QUI VIENT DE SORTIR DE LA TABLETTE ───────────────
         ⚠ SEULEMENT LES UNITÉS DONT LE COÛT EST CONNU. Un produit sans
         `acquisitionCost` n'a pas un coût de zéro : il a un coût INCONNU. Le
         traiter comme zéro sortirait de la marchandise du stock pour rien et
         gonflerait la marge en silence — c'est la même règle que la phase 1, et
         c'est elle qui fait dire au livre « incomplet » plutôt qu'un beau
         chiffre faux. */
      let cout = 0;
      (o.items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) {
          unitesSansCout += q; sansCoutNoms.add(String(it.name || it.productId || '?')); return;
        }
        cout += q * _n(c);
      });
      if (_r2(cout) !== 0) {
        _pousser(ecriture(_jour(o.createdAt), 'Coût des marchandises — ' + numero, [
          { compte: '5000', debit: _r2(cout), credit: 0 },
          { compte: '1200', debit: 0,         credit: _r2(cout) },
        ], 'cmv', o.id));
      }
    });

    /* ── 2. LES REMBOURSEMENTS ────────────────────────────────────────────
       L'inverse exact d'une vente, et il faut le voir comme ça : la marchandise
       revient au stock, la taxe retourne au fisc, l'encaisse sort.
       ⚠ LE RETOUR N'EST PAS UN RABAIS. Deux comptes distincts (4020 et 4010) :
       un rabais est une décision commerciale au moment de la vente, un retour
       est une vente qui n'a pas tenu. Les mêler empêcherait de répondre à « est-
       ce que je remise trop, ou est-ce que mes articles reviennent ? » */
    rembours.forEach(r => {
      const marchandise = _n(r.subtotal);
      const livraison   = _n(r.shippingRefund);
      const tps         = _n(r.tps);
      const tvq         = _n(r.tvq);
      const sortie      = _r2(marchandise + livraison + tps + tvq);
      const numero      = r.orderNumber || r.id || '?';

      _pousser(ecriture(_jour(r.createdAt), 'Remboursement ' + numero, [
        { compte: '4020', debit: marchandise, credit: 0 },
        { compte: '4100', debit: livraison,   credit: 0 },
        { compte: '2300', debit: tps,         credit: 0 },
        { compte: '2310', debit: tvq,         credit: 0 },
        { compte: '1000', debit: 0,           credit: sortie },
      ], 'remboursement', r.id));

      let cout = 0;
      (r.items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        cout += q * _n(c);
      });
      if (_r2(cout) !== 0) {
        _pousser(ecriture(_jour(r.createdAt), 'Retour au stock — ' + numero, [
          { compte: '1200', debit: _r2(cout), credit: 0 },
          { compte: '5000', debit: 0,         credit: _r2(cout) },
        ], 'cmv-retour', r.id));
      }
    });

    /* ── 3. LES DÉPENSES ──────────────────────────────────────────────────
       ⚠ LA TAXE PAYÉE N'EST PAS UNE CHARGE : c'est une créance sur le fisc
       (CTI/RTI), donc un ACTIF. La passer en charge gonflerait les dépenses de
       près de 15 % et ferait payer deux fois une taxe qu'on récupère. */
    /* ⚠⚠ 1300 = CE QUI SERA RÉCLAMÉ, PAS CE QUI A ÉTÉ PAYÉ (2026-10-11, phase C). Le livre posait en créance
       TOUTE la TPS/TVQ d'une dépense ; les remises trimestrielles (lignes 106/206) n'en réclament que la part
       ADMISSIBLE (repas 50 %, part d'affaires du véhicule, usage mixte — Expenses.tpsAdmissible). L'écart
       restait au bilan comme une créance que personne ne toucherait jamais. La part non admissible fait
       désormais partie du COÛT de la dépense ; 1300 retombe au cent sur les CTI/RTI déclarés. */
    const _admis = (e, tps, tvq) => {
      try {
        if (typeof Expenses !== 'undefined' && Expenses.tpsAdmissible && Expenses.tvqAdmissible) return _r2(Expenses.tpsAdmissible(e) + Expenses.tvqAdmissible(e));
      } catch (x) {}
      return _taxeNonRecup(e) ? 0 : _r2(tps + tvq);
    };
    depenses.forEach(e => {
      const tps = _n(e.tps), tvq = _n(e.tvq);
      const recup = Math.min(_admis(e, tps, tvq), _r2(tps + tvq));
      const montant = _r2(_n(e.amount) + _r2(tps + tvq) - recup);
      const sortie = _r2(_n(e.amount) + tps + tvq);
      const compte = compteDeCategorie(e.category);
      const quoi = (e.category === 'stock') ? 'Achat de marchandise' : 'Dépense';
      _pousser(ecriture(_jour(e.date), quoi + ' — ' + (e.supplier || e.description || e.category || '?'), [
        { compte,  debit: montant,        credit: 0 },
        { compte: '1300', debit: recup, credit: 0 },
        { compte: '1000', debit: 0,       credit: sortie },
      ], 'depense', e.id));
    });

    /* ── 4. LES FRAIS D'ENCAISSEMENT ──────────────────────────────────────
       ⚠⚠ UNE SEULE ÉCRITURE, AU 31 DÉCEMBRE, ET IL FAUT LE DIRE À L'ÉCRAN.
       Le résumé de l'encaisseur est ANNUEL (`Payments.getSquareSummary`) : on
       n'a pas la date de chaque frais. Les étaler sur douze mois serait
       inventer une répartition ; les dater du 31 décembre est faux d'une date
       et vrai d'un montant, ce qui est le moindre mal — à condition de ne pas
       le cacher. `avertissements` le porte.
       ⚠ ET SI L'ANNÉE N'A RIEN RAPATRIÉ (`fraisConnus` faux), ON N'ÉCRIT RIEN :
       zéro frais et « on ne sait pas » ne sont pas la même chose, et poser zéro
       rendrait le résultat meilleur qu'il n'est. */
    const frais = _n(d.fraisPaiement);
    if (d.fraisConnus && _r2(frais) !== 0) {
      _pousser(ecriture(String(d.annee || '') + '-12-31', 'Frais d’encaissement de l’exercice', [
        { compte: '5900', debit: _r2(frais), credit: 0 },
        { compte: '1000', debit: 0,          credit: _r2(frais) },
      ], 'frais', 'frais-' + (d.annee || '')));
    }

    return {
      ecritures, refus,
      unitesSansCout,
      produitsSansCout: [...sansCoutNoms].sort(),
      ecartsTotal,
      fraisConnus: !!d.fraisConnus,
    };
  };
const _toutesManuelles = () => {
    try { const a = JSON.parse(localStorage.getItem(LS_ECRITURES) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  };
const manuellesDeLAnnee = (annee) => _toutesManuelles()
    .filter(e => e && _an(e.date) === String(annee))
    .map(e => ecriture(_jour(e.date), e.libelle, e.lignes, 'manuelle', e.id))
    .filter(Boolean);
const grandLivreCoeur = (ecritures, comptes) => {
    const p = comptes || plan();
    const idx = _index(p);
    const par = {};
    p.forEach(c => { par[c.code] = { compte: c, mouvements: [], debit: 0, credit: 0 }; });
    (ecritures || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        const b = par[l.compte];
        /* ⚠⚠ UNE LIGNE SUR UN COMPTE ABSENT DU PLAN NE SE JETTE PAS EN SILENCE.
           Elle le faisait — « compte inconnu : ignoré » — et le banc l'a
           attrapé en provoquant une panne : en détournant les achats de
           marchandise vers un compte de charge qui n'existe pas, la ligne
           disparaissait, les charges ne montaient pas, et le rapprochement
           restait VERT sur un livre amputé. Une écriture partiellement avalée
           est pire qu'une écriture refusée : elle déséquilibre le livre sans
           que rien ne le dise.
           ➡ On les compte (voir `lignesHorsPlan`), et `livreCoeur` le signale. */
        if (!b) return;
        b.mouvements.push({ date: e.date, libelle: e.libelle, debit: l.debit, credit: l.credit, source: e.source });
        b.debit  += l.debit;
        b.credit += l.credit;
      });
    });
    /* ⚠⚠ LE SOLDE SE LIT DANS LE SENS DE LA CATÉGORIE, PAS DANS CELUI DU COMPTE
       — ET C'EST LE BANC QUI M'A REPRIS.
       Premier jet : `solde = (sens === 'credit') ? crédit − débit : débit − crédit`,
       c'est-à-dire « le sens naturel de CE compte ». Ça se lit bien pour un
       compte ordinaire, et c'est FAUX pour un contre-compte. « Rabais
       accordés » est un compte de PRODUIT dont le sens naturel est le DÉBIT :
       il rendait +20 là où il doit rendre −20, et le revenu du livre montait à
       485 $ au lieu de 245 $. Le résultat NET, lui, restait juste — le rabais
       se compensant ailleurs — donc rien n'aurait crié.
       ➡ Le même piège pour « Retraits du propriétaire » : un compte de capitaux
         au sens débit, qui aurait AUGMENTÉ les capitaux propres à chaque retrait.
       ⚠ On somme donc par CATÉGORIE : actif et charge se lisent au débit, tout
       le reste au crédit. `sens` reste dans le plan comme le sens ATTENDU d'un
       compte — une aide à la saisie, plus jamais une règle de calcul.
       ⚠ Et c'est exactement pourquoi l'acte ④ du banc compare les PRODUITS et
       pas seulement le résultat net : une faute qui se compense ne se voit que
       si on regarde les deux chiffres qu'on lit tous les jours. */
    const signe = (type) => (type === 'actif' || type === 'charge') ? 1 : -1;
    return Object.values(par).map(b => ({
      code: b.compte.code, nom: b.compte.nom, type: b.compte.type,
      ligne: b.compte.ligne || null,
      sensAttendu: b.compte.sens,
      debit: _r2(b.debit), credit: _r2(b.credit),
      solde: _r2(signe(b.compte.type) * (b.debit - b.credit)),
      mouvements: b.mouvements.sort((x, y) => String(x.date).localeCompare(String(y.date))),
    }));
  };
const lignesHorsPlan = (ecritures, comptes) => {
    const idx = _index(comptes || plan());
    const out = [];
    (ecritures || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        if (!idx[l.compte]) out.push({ date: e.date, libelle: e.libelle, compte: l.compte,
                                       debit: l.debit, credit: l.credit, source: e.source });
      });
    });
    return out;
  };
const balanceCoeur = (livre) => {
    const lignes = (livre || []).filter(c => c.debit !== 0 || c.credit !== 0)
      .map(c => ({ code: c.code, nom: c.nom, type: c.type, debit: c.debit, credit: c.credit, solde: c.solde }));
    const totalDebit  = _r2(lignes.reduce((s, c) => s + c.debit, 0));
    const totalCredit = _r2(lignes.reduce((s, c) => s + c.credit, 0));
    return { lignes, totalDebit, totalCredit, ecart: _r2(totalDebit - totalCredit),
             equilibree: totalDebit === totalCredit };
  };
const resultatDuLivre = (livre) => {
    const somme = (t) => _r2((livre || []).filter(c => c.type === t)
      .reduce((s, c) => s + c.solde, 0));
    const produits = somme('produit');
    const charges  = somme('charge');
    return { produits, charges, resultatNet: _r2(produits - charges) };
  };
const bilanCoeur = (livre) => {
    const par = (t) => (livre || []).filter(c => c.type === t && c.solde !== 0)
      .map(c => ({ code: c.code, nom: c.nom, solde: c.solde }));
    const somme = (a) => _r2(a.reduce((s, c) => s + c.solde, 0));
    const actif    = par('actif');
    const passif   = par('passif');
    const capitaux = par('capitaux');
    const r = resultatDuLivre(livre);
    const totalActif    = somme(actif);
    const totalPassif   = somme(passif);
    const totalCapitaux = _r2(somme(capitaux) + r.resultatNet);
    const ecart = _r2(totalActif - (totalPassif + totalCapitaux));
    /* ⚠ LES DEUX SIGNES QUE LES SOLDES D'OUVERTURE MANQUENT — mesurés, pas
       supposés. Une encaisse négative n'existe pas dans une boutique qui paie
       ses fournisseurs : elle dit qu'on a compté les sorties sans jamais compter
       ce qu'il y avait au départ. Et aucun mouvement au capital dit que
       l'écriture d'ouverture n'a jamais été passée. */
    const encaisse = (livre || []).find(c => c.code === '1000');
    const capital  = (livre || []).find(c => c.code === '3000');
    return {
      actif, passif, capitaux,
      resultatExercice: r.resultatNet,
      totalActif, totalPassif, totalCapitaux,
      ecart, equilibre: ecart === 0,
      sansOuverture: !capital || (capital.debit === 0 && capital.credit === 0),
      encaisseNegative: !!encaisse && encaisse.solde < 0,
      encaisse: encaisse ? encaisse.solde : 0,
    };
  };
const rapprochement = (livre, resultatCompta, ecrituresManuelles) => {
    const duLivre = resultatDuLivre(livre);
    /* L'effet des écritures manuelles sur le RÉSULTAT (pas sur le bilan) : un
       amortissement ou une paie changent le résultat du livre sans que `Compta`
       en sache rien. On l'isole pour comparer ce qui est comparable. */
    const idx = _index();
    let effetManuel = 0;
    (ecrituresManuelles || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        const c = idx[l.compte]; if (!c) return;
        if (c.type === 'produit') effetManuel += _r2(l.credit - l.debit);
        if (c.type === 'charge')  effetManuel -= _r2(l.debit - l.credit);
      });
    });
    effetManuel = _r2(effetManuel);
    const attendu = resultatCompta === null || resultatCompta === undefined
      ? null : _r2(_n(resultatCompta) + effetManuel);
    const ecart = attendu === null ? null : _r2(duLivre.resultatNet - attendu);
    return {
      resultatDuLivre: duLivre.resultatNet,
      resultatDeCompta: resultatCompta === null || resultatCompta === undefined ? null : _r2(resultatCompta),
      effetManuel, attendu, ecart,
      concorde: ecart === 0,
    };
  };
const IGRF_NOMS = {
    '1001': ['Encaisse', 'Cash'],
    '1066': ['Taxes à recevoir (CTI/RTI)', 'Taxes receivable'],
    '1121': ['Stock de marchandises destinées à la revente', 'Inventory of goods for sale'],
    '2599': ['Total de l’actif', 'Total assets'],
    '2680': ['Taxes à payer (TPS/TVQ)', 'Taxes payable'],
    '3499': ['Total du passif', 'Total liabilities'],
    '3551': ['Capital du propriétaire — début', 'General partners\' capital beginning balance'],
    '3552': ['Bénéfice net (perte) du propriétaire', 'General partners\' net income (loss)'],
    '3553': ['Retraits du propriétaire', 'General partners\' drawings'],
    '3554': ['Apports du propriétaire', 'General partners\' contributions during the fiscal period'],
    '3560': ['Capital du propriétaire — fin', 'General partners\' capital ending balance'],
    '3575': ['Total du capital', 'Total partners\' capital'],
    '3585': ['Total du passif et du capital', 'Total liabilities and partners\' capital'],
    '8000': ['Ventes nettes de biens et de services', 'Trade sales of goods and services'],
    '8089': ['Total des ventes de biens et de services', 'Total sales of goods and services'],
    '8299': ['Total des revenus', 'Total revenue'],
    '8518': ['Coût des ventes', 'Cost of sales'],
    '8519': ['Bénéfice brut (perte brute)', 'Gross profit/loss'],
    '8521': ['Publicité', 'Advertising'],
    '8523': ['Repas et frais de représentation', 'Meals and entertainment'],
    '8590': ['Créances irrécouvrables', 'Bad debt expense'],
    '8690': ['Assurances', 'Insurance'],
    '8710': ['Intérêts et frais bancaires', 'Interest and bank charges'],
    '8715': ['Frais bancaires (frais d’encaissement)', 'Bank charges'],
    '8760': ['Taxes d’affaires, permis et cotisations', 'Business taxes, licences and memberships'],
    '8810': ['Frais de bureau', 'Office expenses'],
    '8811': ['Papeterie et fournitures', 'Office stationery and supplies'],
    '8860': ['Honoraires professionnels', 'Professional fees'],
    '8871': ['Frais de gestion et d’administration', 'Management and administration fees'],
    '8910': ['Loyer', 'Rental'],
    '8960': ['Réparations et entretien', 'Repairs and maintenance'],
    '9060': ['Salaires et traitements', 'Salaries and wages'],
    '9200': ['Frais de déplacement', 'Travel expenses'],
    '9220': ['Services publics', 'Utilities'],
    '9270': ['Autres charges', 'Other expenses'],
    '9275': ['Livraison, transport et messagerie', 'Delivery, shipping and postage'],
    '9281': ['Frais de véhicule', 'Vehicle expenses'],
    '9367': ['Total des charges d’exploitation', 'Total operating expenses'],
    '9368': ['Total des dépenses', 'Total expenses'],
    '9999': ['Bénéfice net (perte nette) après impôts', 'Net income/loss after taxes and extraordinary items'],
  };
const IGRF_FIXES = {
    '1000': '1001', '1200': '1121', '1300': '1066',
    '2300': '2680', '2310': '2680',
    '3000': '3551', '3100': '3554', '3200': '3553',
    '4000': '8000', '4010': '8000', '4020': '8000', '4100': '8000',
    '5000': '8518', '5900': '8715',
  };
const IGRF_CATEGORIES = {
    pub: '8521', repas: '8523', creances: '8590', assurance: '8690', interets: '8710',
    permis: '8760', bureau: '8810', emballage: '8811', honoraires: '8860', gestion: '8871',
    loyer: '8910', entretien: '8960', salaires: '9060', deplacement: '9200', telecom: '9220',
    livraison: '9275', vehicule: '9281', web: '9270', autre: '9270',
  };
const IGRF_A_RECLASSER = { domicile: 'Bureau à domicile : ligne fiscale 9945 (T2125/TP-80), sans code IGRF — rangé en 9270, à reclasser par le comptable.' };
const codeIgrf = (compte) => {
    if (!compte) return null;
    if (IGRF_FIXES[compte.code]) return IGRF_FIXES[compte.code];
    if (compte.type === 'charge' && String(compte.code).indexOf('CH-') === 0) {
      return IGRF_CATEGORIES[compte.code.slice(3)] || '9270';
    }
    return null;
  };
const igrfCoeur = (livre) => {
    const par = {};          // code -> { montant, comptes: [] }
    const aReclasser = [];
    const nonClasses = [];
    (livre || []).forEach(c => {
      if (c.debit === 0 && c.credit === 0) return;
      const code = codeIgrf(c);
      if (!code) { nonClasses.push({ code: c.code, nom: c.nom, solde: c.solde }); return; }
      if (c.type === 'charge' && String(c.code).indexOf('CH-') === 0) {
        const cle = c.code.slice(3);
        if (IGRF_A_RECLASSER[cle]) aReclasser.push({ compte: c.code, nom: c.nom, igrf: code, montant: c.solde, motif: IGRF_A_RECLASSER[cle] });
        else if (!IGRF_CATEGORIES[cle]) aReclasser.push({ compte: c.code, nom: c.nom, igrf: code, montant: c.solde,
          motif: 'Catégorie sans code IGRF connu — rangée en 9270, à confirmer.' });
      }
      const b = par[code] || (par[code] = { montant: 0, comptes: [] });
      /* Le solde du livre est DÉJÀ dans le sens de sa catégorie (actif et charge
         au débit, le reste au crédit) : un retrait sort négatif, un rabais aussi.
         On additionne donc tel quel. */
      b.montant = _r2(b.montant + c.solde);
      b.comptes.push(c.code + ' ' + c.nom);
    });
    const m = (code) => par[code] ? par[code].montant : 0;

    const res = resultatDuLivre(livre);
    const v8000 = m('8000');
    const v8518 = m('8518');
    const chargesExpl = Object.keys(par).filter(k => +k >= 8520 && +k <= 9366).sort();
    const v9367 = _r2(chargesExpl.reduce((s, k) => s + m(k), 0));
    const v9368 = _r2(v8518 + v9367);
    const v9999 = _r2(v8000 - v9368);

    const v2599 = _r2(m('1001') + m('1066') + m('1121'));
    const v3499 = _r2(m('2680'));
    const v3560 = _r2(m('3551') + v9999 + m('3553') + m('3554'));

    const L = (code, montant, total) => ({ code, nom: IGRF_NOMS[code][0], nomEn: IGRF_NOMS[code][1],
      montant: _r2(montant), total: !!total, comptes: par[code] ? par[code].comptes : [] });
    const garder = (code) => par[code] && par[code].montant !== 0;
    const bilan = []
      .concat(['1001', '1066', '1121'].filter(garder).map(k => L(k, m(k))))
      .concat([L('2599', v2599, true)])
      .concat(garder('2680') ? [L('2680', m('2680'))] : [])
      .concat([L('3499', v3499, true)])
      .concat(['3551'].filter(garder).map(k => L(k, m(k))))
      .concat([L('3552', v9999)])
      .concat(['3553', '3554'].filter(garder).map(k => L(k, m(k))))
      .concat([L('3560', v3560, true), L('3575', v3560, true), L('3585', _r2(v3499 + v3560), true)]);
    const resultats = []
      .concat([L('8000', v8000), L('8089', v8000, true), L('8299', v8000, true)])
      .concat([L('8518', v8518), L('8519', _r2(v8000 - v8518), true)])
      .concat(chargesExpl.filter(garder).map(k => L(k, m(k))))
      .concat([L('9367', v9367, true), L('9368', v9368, true), L('9999', v9999, true)]);

    /* ⚠ LES DEUX INVARIANTS. Le premier relie l'IGRF au livre (même résultat
       par deux additions différentes) ; le second est l'équation du bilan sous
       ses codes. Un compte oublié par la table ferait mentir l'un des deux. */
    const controles = {
      resultat: { igrf: v9999, livre: res.resultatNet, concorde: v9999 === res.resultatNet },
      bilan: { actif: v2599, passifEtCapital: _r2(v3499 + v3560), concorde: v2599 === _r2(v3499 + v3560) },
    };
    return { bilan, resultats, controles, aReclasser, nonClasses,
             ok: controles.resultat.concorde && controles.bilan.concorde && !nonClasses.length };
  };
const _q = (v) => '"' + String(v == null ? '' : v).split('"').join('""') + '"';
const igrfCsv = (igrf, annee) => {
    const t = [['Section', 'Code IGRF / GIFI code', 'Libellé', 'Description', 'Montant / Amount', 'Comptes du livre / Ledger accounts']];
    (igrf.bilan || []).forEach(l => t.push(['Bilan / Balance sheet', l.code, l.nom, l.nomEn, l.montant.toFixed(2), l.comptes.join(' | ')]));
    (igrf.resultats || []).forEach(l => t.push(['Résultats / Income statement', l.code, l.nom, l.nomEn, l.montant.toFixed(2), l.comptes.join(' | ')]));
    return '﻿' + t.map(r => r.map(_q).join(',')).join('\r\n') + '\r\n';
  };
const igrfImport = (igrf) => (igrf.bilan || []).concat(igrf.resultats || [])
    .map(l => l.code + ',' + l.montant.toFixed(2)).join('\r\n') + '\r\n';
const _assiette = (annee) => {
    const an = String(annee);
    const commandes = (typeof DB !== 'undefined' && DB.getOrders)
      ? DB.getOrders().filter(o => _an(o.createdAt) === an) : [];
    const remboursements = (typeof DB !== 'undefined' && DB.getRefunds)
      ? DB.getRefunds().filter(r => _an(r.createdAt) === an) : [];
    const depenses = (typeof Expenses !== 'undefined' && Expenses.getExpensesByYear)
      ? Expenses.getExpensesByYear(an) : [];
    const coutParProduit = {};
    if (typeof DB !== 'undefined' && DB.getProducts) {
      DB.getProducts().forEach(p => {
        const c = parseFloat(p.acquisitionCost);
        if (isFinite(c) && c > 0) coutParProduit[p.id] = c;
      });
    }
    const sq = (typeof Payments !== 'undefined' && Payments.getSquareSummary)
      ? Payments.getSquareSummary(+annee) : null;
    return { annee: +annee, commandes, remboursements, depenses, coutParProduit,
             fraisPaiement: sq ? sq.fees : 0, fraisConnus: !!sq };
  };
const livreCoeur = (demande) => {
    const q = demande || {};
    const annee = (() => {
      const a = parseInt(q.annee, 10);
      return (a >= 2000 && a <= 2100) ? a : new Date().getFullYear();
    })();

    const assiette = _assiette(annee);
    const derive   = ecrituresDeriveesCoeur(assiette);
    const manuelles = manuellesDeLAnnee(annee);
    const ecritures = derive.ecritures.concat(manuelles)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));

    const comptes = plan();
    const livre   = grandLivreCoeur(ecritures, comptes);
    const horsPlan = lignesHorsPlan(ecritures, comptes);
    const balance = balanceCoeur(livre);
    const bilan   = bilanCoeur(livre);

    /* ⚠ LE RÉSULTAT DE `Compta` EST DEMANDÉ À `Compta`, PAS REFAIT. S'il manque,
       on rend le livre quand même et on dit que le rapprochement n'a pas pu se
       faire — un livre sans son contrôle vaut mieux qu'un écran vide, à
       condition de ne pas faire passer l'un pour l'autre. */
    const resCompta = (typeof Compta !== 'undefined' && Compta.resultatCoeur)
      ? Compta.resultatCoeur(assiette).resultatNet : null;
    const rappro = rapprochement(livre, resCompta, manuelles);

    const avertissements = [];
    if (!balance.equilibree) avertissements.push({ code: 'balance-desequilibree', ecart: balance.ecart });
    if (horsPlan.length) avertissements.push({ code: 'lignes-hors-plan', nombre: horsPlan.length, exemples: horsPlan.slice(0, 5) });
    if (derive.refus.length)  avertissements.push({ code: 'ecritures-refusees', nombre: derive.refus.length });
    if (derive.unitesSansCout > 0) avertissements.push({ code: 'cout-inconnu',
      nombre: derive.unitesSansCout, produits: derive.produitsSansCout.slice(0, 8) });
    if (!derive.fraisConnus) avertissements.push({ code: 'frais-inconnus', annee });
    else if (derive.ecritures.some(e => e.source === 'frais')) avertissements.push({ code: 'frais-au-31-decembre', annee });
    if (derive.ecartsTotal.length) avertissements.push({ code: 'ecarts-de-total', nombre: derive.ecartsTotal.length,
      exemples: derive.ecartsTotal.slice(0, 5) });
    /* ⚠ L'ÉCART DU BILAN EST UN INVARIANT, PAS UNE NOUVELLE. S'il n'est pas nul,
       une écriture bancale a franchi la fabrique : c'est grave, et ça se dit
       autrement qu'un manque de soldes d'ouverture. */
    if (!bilan.equilibre) avertissements.push({ code: 'bilan-desequilibre', ecart: bilan.ecart });
    if (bilan.sansOuverture) avertissements.push({ code: 'sans-solde-ouverture',
      encaisse: bilan.encaisse, encaisseNegative: bilan.encaisseNegative });
    if (resCompta === null) avertissements.push({ code: 'rapprochement-impossible' });
    else if (!rappro.concorde) avertissements.push({ code: 'rapprochement-diverge', ecart: rappro.ecart });

    return {
      ok: true,
      annee,
      comptes,
      journal: ecritures,
      nbDerivees: derive.ecritures.length,
      nbManuelles: manuelles.length,
      livre, balance, bilan, horsPlan,
      resultat: resultatDuLivre(livre),
      rapprochement: rappro,
      ecartsTotal: derive.ecartsTotal,
      refus: derive.refus,
      avertissements,
      /* L'IGRF voyage avec le livre : la fenêtre n'a qu'à l'afficher et à
         écrire les deux fichiers que le site a déjà composés. */
      igrf: (() => { const g = igrfCoeur(livre);
        return Object.assign(g, { csv: igrfCsv(g, annee), importTxt: igrfImport(g),
          nomCsv: 'igrf-' + annee + '.csv', nomImport: 'igrf-' + annee + '-import.txt' }); })(),
      /* ⚠ LA BASE DE RECONNAISSANCE VOYAGE AVEC LES CHIFFRES, elle n'est pas
         écrite en dur dans la fenêtre : ainsi elle ne peut pas être oubliée à
         l'écran, et le jour où elle change, l'écran change avec elle. */
      base: 'exercice-date-de-commande-et-de-depense',
    };
  };
return { livreCoeur };
})();
const Backups = (() => {
const _e = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _MAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const _fmtDate = (iso) => { try { return new Date(iso).toLocaleString('fr-CA', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return iso || '—'; } };
const _CT_KEY = 'elg_acct_contacts';
const _blankContact = () => ({ name: '', firm: '', email: '', phone: '', note: '' });
const _getContacts = () => {
    let raw = [];
    try { raw = JSON.parse(localStorage.getItem(_CT_KEY) || '[]'); } catch { raw = []; }
    if (!Array.isArray(raw)) return [];
    // MIGRATION : l'ancien carnet n'était qu'un tableau de courriels (chaînes).
    // On les convertit à la lecture — aucune adresse déjà saisie n'est perdue.
    return raw.map(x => (typeof x === 'string')
        ? Object.assign(_blankContact(), { email: x.trim() })
        : Object.assign(_blankContact(), x || {}))
      .filter(c => c.email);
  };
const _ctLocal = (arr) => {
    const s = JSON.stringify(arr);
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(_CT_KEY, s);
      else localStorage.setItem(_CT_KEY, s);
    } catch { try { localStorage.setItem(_CT_KEY, s); } catch {} }
  };
const _ctFail = (quoi) => {
    Toast.show('⚠ Carnet modifié ICI SEULEMENT — le nuage a refusé (' + quoi
      + '). Reconnectez-vous et refaites-le.', 'error', 12000);
    return false;
  };
const _saveOneContact = async (arr, contact) => {
    _ctLocal(arr);
    const ok = await TursoDB.configListUpsert('acct_contacts', Object.assign({}, contact, { id: contact.email }));
    return ok ? true : _ctFail('enregistrement');
  };
const _removeOneContact = async (arr, email) => {
    _ctLocal(arr);
    const ok = await TursoDB.configListRemove('acct_contacts', email);
    return ok ? true : _ctFail('suppression');
  };
const _r2 = (n) => Math.round((+n || 0) * 100) / 100;
const _MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const _buildReport = (year) => {
    const orders = (DB.getOrders ? DB.getOrders() : []).filter(o => o.createdAt && new Date(o.createdAt).getFullYear() === year && o.status !== 'cancelled');
    const byMonth = Array.from({ length: 12 }, () => ({ ventes: 0, tps: 0, tvq: 0, total: 0, n: 0 }));
    // tps = bucket fédéral GST/TVH (→ARC) ; tvq = QST (→RQ). Via le moteur Tax
    // (par destination), avec repli rétrocompat pour les commandes historiques.
    orders.forEach(o => { const b = byMonth[new Date(o.createdAt).getMonth()]; b.ventes += (+o.subtotal || 0); b.tps += (typeof Tax!=='undefined'?Tax.gstHst(o):(+o.tps||0)); b.tvq += (typeof Tax!=='undefined'?Tax.qst(o):(+o.tvq||0)); b.total += (+o.total || 0); b.n++; });
    const sV = byMonth.reduce((s, b) => s + b.ventes, 0), sTps = byMonth.reduce((s, b) => s + b.tps, 0), sTvq = byMonth.reduce((s, b) => s + b.tvq, 0), sTot = byMonth.reduce((s, b) => s + b.total, 0);
    /* (2026-10-25, audit) LA PST (C.-B., Sask., Man.) MANQUAIT : `Tax.pst` n'était jamais lu, elle n'apparaissait nulle
       part dans le rapport — et la TVH (Ont., Maritimes) était étiquetée « TPS ». Perçue pour la province, sans crédit. */
    const sPst = (typeof Tax !== 'undefined' && Tax.pst) ? orders.reduce((s, o) => s + (+Tax.pst(o) || 0), 0) : 0;

    const hasExp = typeof Expenses !== 'undefined';
    const expTotal = hasExp ? Expenses.total(year) : 0;
    const expTps = hasExp ? Expenses.totalTps(year) : 0;
    const expTvq = hasExp ? Expenses.totalTvq(year) : 0;
    const expByCat = hasExp ? Expenses.sumByCategory(year) : [];
    const expenses = hasExp ? Expenses.getExpensesByYear(year) : [];
    const catMap = hasExp ? (Expenses.CAT_MAP || {}) : {};

    const refunds = (DB.getRefunds ? DB.getRefunds() : []).filter(r => r.createdAt && new Date(r.createdAt).getFullYear() === year);
    /* (2026-10-25, audit) Un remboursement n'a PAS de champ `amount` : chaque ligne valait 0 $. Ce qui a été réellement
       rendu, comme sur la facture (billing.js) : le net quand des frais de service ont été retenus, sinon le total. */
    const _rbMontant = (r) => +((r.retainFees && r.sqFee > 0) ? (r.netTotal || r.total) : r.total) || 0;
    const refundTotal = refunds.reduce((s, r) => s + _rbMontant(r), 0);
    const credits = (DB.getStoreCredits ? DB.getStoreCredits() : []).filter(c => c.createdAt && new Date(c.createdAt).getFullYear() === year);
    const creditTotal = credits.reduce((s, c) => s + (+c.amount || 0), 0);

    // DPA, perte finale et récupération des véhicules (registre, 2026-10-02).
    const vehT = (typeof Vehicules !== 'undefined' && hasExp) ? Vehicules.bilanCoeur(year, Expenses.getExpenses()).total
      : { dpaDeductible: 0, perteFinale: 0, recuperation: 0 };
    const beneficeNet = sV + (vehT.recuperation || 0) - expTotal - (vehT.dpaDeductible || 0) - (vehT.perteFinale || 0);
    const taxeNette = (sTps + sTvq + sPst) - (expTps + expTvq);

    const summary = [
      { label: 'Revenu brut (ventes)', labelEn: 'Gross sales', value: _r2(sV) },
      { label: 'Dépenses déductibles', labelEn: 'Deductible expenses', value: _r2(expTotal) },
      // DPA des véhicules (registre, ligne 9936) — à part : ce n'est pas une dépense saisie.
      ...((typeof Vehicules !== 'undefined' && hasExp) ? (() => { const t = vehT;
        return [{ label: 'DPA — véhicules (9936)', labelEn: 'CCA — vehicles (9936)', value: _r2(t.dpaDeductible) }]
          .concat(t.perteFinale ? [{ label: 'Perte finale — véhicule', labelEn: 'Terminal loss — vehicle', value: _r2(t.perteFinale) }] : [])
          .concat(t.recuperation ? [{ label: 'Récupération de DPA (revenu)', labelEn: 'CCA recapture (income)', value: _r2(t.recuperation) }] : []); })() : []),
      { label: 'Bénéfice net', labelEn: 'Net income', value: _r2(beneficeNet) },
      { label: 'TPS/TVH perçue', labelEn: 'GST/HST collected', value: _r2(sTps) },
      { label: 'TVQ perçue', labelEn: 'QST collected', value: _r2(sTvq) },
      ...(sPst ? [{ label: 'PST perçue (C.-B., Sask., Man.)', labelEn: 'PST collected (BC, SK, MB)', value: _r2(sPst) }] : []),
      { label: 'CTI admissibles (TPS)', labelEn: 'Eligible ITCs (GST)', value: _r2(expTps) },
      { label: 'RTI admissibles (TVQ)', labelEn: 'Eligible ITRs (QST)', value: _r2(expTvq) },
      { label: 'Taxe nette à remettre', labelEn: 'Net tax to remit', value: _r2(taxeNette) },
      { label: 'Remboursements', labelEn: 'Refunds', value: _r2(refundTotal) },
    ];

    const salesRows = byMonth.map((b, i) => ({ cells: [_MONTHS[i], _r2(b.ventes), _r2(b.tps), _r2(b.tvq), _r2(b.total)] }));
    salesRows.push({ _total: true, cells: ['Total', _r2(sV), _r2(sTps), _r2(sTvq), _r2(sTot)] });
    const salesSection = { title: 'Ventes par mois', titleEn: 'Sales by month', columns: ['Mois / Month', 'Ventes / Sales', 'TPS / GST', 'TVQ / QST', 'Total'], rows: salesRows };

    // sumByCategory renvoie un TABLEAU [{key,label,line,amount}] (pas un objet) — on mappe donc l'array.
    const _expCats = Array.isArray(expByCat) ? expByCat : [];
    const expRows = _expCats.map(c => ({ cells: [c.label || c.key || '—', c.line ? String(c.line) : '', _r2(c.amount)] }));
    expRows.push({ _total: true, cells: ['Total', '', _r2(expTotal)] });
    const expSection = { title: 'Dépenses par catégorie', titleEn: 'Expenses by category', columns: ['Catégorie / Category', 'Ligne / Line', 'Montant / Amount'], rows: expRows };

    // Détail de chaque dépense (visible dans le rapport ET l'Excel) — trié par date.
    const _expSorted = expenses.slice().sort((a, b) => (a.date || '').localeCompare(b.date || ''));
    /* ⚠ Le montant PAYÉ et sa part DÉDUCTIBLE côte à côte (2026-10-02) : repas à
       50 %, véhicule à sa part d'affaires (registre des déplacements). Le total
       de la colonne « Déductible » est celui du sommaire ; celui de « Montant »
       est ce qui a été payé. */
    const _part = (e) => (hasExp && Expenses.partDeductible) ? Expenses.partDeductible(e) : 1;
    const expDetailRows = _expSorted.map(e => ({ cells: [
      (e.date || '').slice(0, 10),
      (catMap[e.category] || {}).label || e.category || '—',
      e.supplier || '',
      e.description || '',
      _r2(e.amount), Math.round(_part(e) * 1000) / 10 + ' %', _r2((+e.amount || 0) * _part(e)), _r2(e.tps), _r2(e.tvq),
    ] }));
    const _brut = (k) => _r2(expenses.reduce((s, e) => s + (+e[k] || 0), 0));
    expDetailRows.push({ _total: true, cells: ['Total', '', '', '', _brut('amount'), '', _r2(expTotal), _brut('tps'), _brut('tvq')] });
    const expDetailSection = { title: 'Détail des dépenses', titleEn: 'Expense details', columns: ['Date', 'Catégorie / Category', 'Fournisseur / Supplier', 'Description', 'Montant / Amount', 'Part / Share', 'Déductible / Deductible', 'TPS / GST', 'TVQ / QST'], rows: expDetailRows };

    /* ── LE REGISTRE DES DÉPLACEMENTS (2026-10-02) ─────────────────────────
       Ce que le comptable doit pouvoir montrer au fisc : par véhicule, l'odomètre
       de l'année, les km d'affaires, la part, et ce qu'elle rend déductible. */
    const vehBilan = (typeof Vehicules !== 'undefined' && Vehicules.bilanCoeur) ? Vehicules.bilanCoeur(year, expenses) : null;
    const vehRows = (vehBilan ? vehBilan.vehicules : []).map(v => ({ cells: [
      v.nom || '(dépenses non rattachées)',
      v.odometre && v.odometre.debut != null ? v.odometre.debut : '—',
      v.odometre && v.odometre.fin != null ? v.odometre.fin : '—',
      v.kmTotal != null ? v.kmTotal : '—', v.kmAffaires,
      v.part != null ? Math.round(v.part * 1000) / 10 + ' %' : 'non établie',
      _r2(v.depenses.total), _r2(v.deductible), _r2(v.tpsAdmissible), _r2(v.tvqAdmissible),
      (v.dpa && v.dpa.ligne) ? 'cat. ' + v.dpa.classe + ' · ' + _r2(v.dpa.ligne.deductible) : '—',
    ] }));
    if (vehBilan) vehRows.push({ _total: true, cells: ['Total', '', '', vehBilan.total.kmTotal, vehBilan.total.kmAffaires,
      vehBilan.total.part != null ? Math.round(vehBilan.total.part * 1000) / 10 + ' %' : '',
      _r2(vehBilan.total.depenses), _r2(vehBilan.total.deductible), _r2(vehBilan.total.tpsAdmissible), _r2(vehBilan.total.tvqAdmissible),
      _r2(vehBilan.total.dpaDeductible)] });
    const vehSection = { title: 'Véhicules — registre des déplacements', titleEn: 'Vehicles — mileage log',
      columns: ['Véhicule / Vehicle', 'Odomètre début / Start', 'Odomètre fin / End', 'Km totaux / Total km', 'Km affaires / Business km',
        'Part / Share', 'Dépenses / Expenses', 'Déductible / Deductible', 'CTI / ITC', 'RTI / ITR', 'DPA / CCA (9936)'], rows: vehRows };
    const deplacements = (typeof Vehicules !== 'undefined') ? Vehicules.getDeplacements()
      .filter(d => String(d.date || '').slice(0, 4) === String(year)).sort((a, b) => (a.date || '').localeCompare(b.date || '')) : [];
    const _nomVeh = (id) => { const v = (typeof Vehicules !== 'undefined') ? Vehicules.getVehicule(id) : null; return v ? v.nom : ''; };
    const _raison = (k) => ((typeof Vehicules !== 'undefined' ? Vehicules.RAISONS : []).find(r => r.cle === k) || {}).nom || k || '';

    const taxSection = {
      title: 'Taxes (TPS/TVH, TVQ, PST)', titleEn: 'Sales taxes', columns: ['Taxe / Tax', 'Perçue / Collected', 'Payée / Paid', 'Net'],
      rows: [
        { cells: ['TPS/TVH / GST/HST', _r2(sTps), _r2(expTps), _r2(sTps - expTps)] },
        { cells: ['TVQ / QST', _r2(sTvq), _r2(expTvq), _r2(sTvq - expTvq)] },
        ...(sPst ? [{ cells: ['PST', _r2(sPst), 0, _r2(sPst)] }] : []),
        { _total: true, cells: ['Total', _r2(sTps + sTvq + sPst), _r2(expTps + expTvq), _r2(taxeNette)] },
      ],
    };

    const refundRows = refunds.map(r => ({ cells: [(r.createdAt || '').slice(0, 10), r.refundNumber || r.orderNumber || r.orderId || '', _r2(_rbMontant(r))] }));
    refundRows.push({ _total: true, cells: ['Total', '', _r2(refundTotal)] });
    const refundSection = { title: 'Remboursements', titleEn: 'Refunds', columns: ['Date', 'Référence / Ref.', 'Montant / Amount'], rows: refundRows };

    const creditRows = credits.map(c => ({ cells: [(c.createdAt || '').slice(0, 10), c.creditNumber || '', _r2(c.amount)] }));
    creditRows.push({ _total: true, cells: ['Total', '', _r2(creditTotal)] });
    const creditSection = { title: 'Crédits en magasin émis', titleEn: 'Store credits issued', columns: ['Date', 'Numéro / Number', 'Montant / Amount'], rows: creditRows };

    /* ── L'IGRF (2026-10-03) — les soldes du LIVRE DE COMPTES sous les codes de
       l'ARC, pour que le comptable les importe au lieu de les recopier. Lus dans
       `GrandLivre`, jamais refaits ici : c'est le livre qui fait foi, et son banc
       exige que 9999 retombe sur le résultat. */
    let igrfSection = null;
    try {
      const g = (typeof GrandLivre !== 'undefined' && GrandLivre.livreCoeur) ? GrandLivre.livreCoeur({ annee: year }).igrf : null;
      if (g) {
        const rows = g.bilan.concat(g.resultats).map(l => ({ _total: l.total,
          cells: [l.code, l.nom + ' / ' + l.nomEn, _r2(l.montant)] }));
        g.aReclasser.forEach(x => rows.push({ cells: ['⚠ ' + x.igrf, x.nom + ' — ' + x.motif, _r2(x.montant)] }));
        igrfSection = { title: 'IGRF — Index général des renseignements financiers', titleEn: 'GIFI — General Index of Financial Information',
          columns: ['Code IGRF / GIFI', 'Poste / Item', 'Montant / Amount'], rows };
      }
    } catch (e) { igrfSection = null; }

    const sections = [salesSection, expSection, expDetailSection].concat(vehRows.length ? [vehSection] : [])
      .concat([taxSection, refundSection, creditSection]).concat(igrfSection ? [igrfSection] : []);
    const _sheet = (sec) => [sec.columns].concat(sec.rows.map(r => r.cells));
    const expDetail = [['Date', 'Catégorie', 'Fournisseur', 'Description', 'Montant', 'TPS', 'TVQ', 'Paiement']]
      .concat(expenses.map(e => [(e.date || '').slice(0, 10), (catMap[e.category] || {}).label || e.category || '', e.supplier || '', e.description || '', _r2(e.amount), _r2(e.tps), _r2(e.tvq), e.payMethod || '']));

    const sheets = [
      { name: 'Sommaire', rows: [['Poste', 'Montant']].concat(summary.map(s => [s.label, s.value])) },
      { name: 'Ventes par mois', rows: _sheet(salesSection) },
      { name: 'Dépenses', rows: _sheet(expSection) },
      { name: 'Détail dépenses', rows: expDetail },
      { name: 'Taxes', rows: _sheet(taxSection) },
      { name: 'Remboursements', rows: _sheet(refundSection) },
      { name: 'Crédits', rows: _sheet(creditSection) },
    ];
    if (vehRows.length) sheets.push({ name: 'Véhicules', rows: _sheet(vehSection) });
    if (igrfSection) sheets.push({ name: 'IGRF', rows: _sheet(igrfSection) });
    if (deplacements.length) sheets.push({ name: 'Déplacements', rows: [['Date', 'Véhicule', 'Départ', 'Destination', 'Raison', 'Détail', 'Km']]
      .concat(deplacements.map(d => [(d.date || '').slice(0, 10), _nomVeh(d.vehiculeId), d.depart || '', d.destination || '', _raison(d.raison), d.detail || '', d.km])) });

  

  return {
      period: { label: 'Exercice ' + year, from: year + '-01-01', to: year + '-12-31' },
      brand: (localStorage.getItem('elg_brand_name') || 'SANDRIZA'),
      currency: '$', generatedAt: new Date().toLocaleString('fr-CA'),
      summary, sections, sheets,
    };
  };
const _acctCall = async (action, extra) => {
    const session = (typeof TursoDB !== 'undefined' && TursoDB.sessionToken) ? TursoDB.sessionToken() : null;
    if (!session) throw new Error('Session administrateur requise (reconnectez-vous).');
    const r = await fetch('accounting.php', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.assign({ session, action }, extra || {})),
    });
    let j; try { j = await r.json(); } catch { throw new Error('Réponse serveur illisible.'); }
    if (!r.ok || !j.ok) throw new Error(j && j.error ? j.error : ('Erreur serveur (HTTP ' + r.status + ').'));
    return j;
  };
const _sendAccountantEmail = async (email, j, year) => {
    if (typeof Newsletter === 'undefined' || !Newsletter.apiSend) throw new Error('Module courriel indisponible.');
    const nlCfg = Newsletter.getCfg ? Newsletter.getCfg() : {};
    if (!nlCfg.apiKey) throw new Error('Clé courriel (Resend) non configurée.');
    const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    const fromEmail = nlCfg.fromEmailTransactional || nlCfg.fromEmail;
    const fromName = nlCfg.fromNameTransactional || nlCfg.fromName || brand;
    const from = fromEmail ? `${fromName} <${fromEmail}>` : undefined;
    const exp = _fmtDate(j.expiresAt);
    const url = j.url, pw = j.password;
    /* ⚠ LE MOT DE PASSE NE PART PLUS DANS LE COURRIEL (sa règle du 2026-10-06) : il est déposé au
       COFFRE — lien chiffré, une seule lecture, 24 heures, ouvert après confirmation de l'adresse. */
    let coffre = null;
    if (pw) { try { const r = await TursoDB.coffreDeposer(pw, email, 'comptable'); if (r && r.ok) coffre = r.url; } catch (e) {} }
    if (pw && !coffre) throw new Error('Le mot de passe n’a pas pu être déposé au coffre : aucun courriel envoyé.');
    const btn = 'display:inline-block;background:#1C2541;color:#ffffff;padding:12px 26px;border-radius:999px;text-decoration:none;font-weight:600';
    const btn2 = 'display:inline-block;background:#ffffff;color:#1C2541;border:1px solid #1C2541;padding:11px 24px;border-radius:999px;text-decoration:none;font-weight:600';
    const bloc = (fr) => `
      <h2 style="font-family:Georgia,serif;font-size:22px;color:#1C2541;margin:0 0 10px">${fr ? 'Accès comptable' : 'Accountant access'} ${_e(brand)}</h2>
      <p style="color:#33384A;font-size:14px;line-height:1.7;margin:0 0 16px">${fr ? 'Bonjour, voici votre accès sécurisé à l’état comptable' : 'Hello, here is your secure access to the accounting statement'} (<strong>${fr ? 'Exercice' : 'Fiscal year'} ${_e(year)}</strong>).</p>
      <p style="margin:0 0 10px"><a href="${_e(url)}" style="${btn2}">${fr ? 'Ouvrir l’état comptable' : 'Open the accounting statement'}</a></p>
      ${coffre ? `<p style="margin:16px 0 6px"><a href="${_e(coffre)}" style="${btn}">${fr ? 'Afficher le mot de passe' : 'Show the password'}</a></p>
      <p style="color:#5E6478;font-size:13px;line-height:1.6;margin:0 0 14px">${fr
        ? 'Le mot de passe n’est jamais écrit dans un courriel. Ce lien est chiffré, valable 24 heures, et ne s’ouvre qu’une seule fois, après confirmation de votre adresse courriel.'
        : 'The password is never written in an email. This link is encrypted, valid for 24 hours, and opens only once, after you confirm your email address.'}</p>` : ''}
      <p style="color:#5E6478;font-size:13px;line-height:1.6;margin:12px 0 0">${fr
        ? `L’accès expire le ${_e(exp)}. Lecture seule (impression PDF et Excel).`
        : `Access expires on ${_e(exp)}. Read-only (PDF print and Excel).`}</p>`;
    const frBody = bloc(true), enBody = bloc(false);
    const biBody = Newsletter.bilingualHtml ? Newsletter.bilingualHtml(frBody, enBody) : (frBody + enBody);
    const html = Newsletter._wrap ? Newsletter._wrap(biBody, null, 'accountant') : biBody;
    const subject = Newsletter.bilingualSubject ? Newsletter.bilingualSubject('Votre accès comptable ' + brand, 'Your accountant access ' + brand) : ('Votre accès comptable ' + brand);
    await Newsletter.apiSend(email, subject, html, from);
    return true;
  };
const _cptSuper = () => {
    try { return (typeof Staff === 'undefined') || Staff.isSuper(); }
    catch (e) { return false; }
  };
const _cptNon = (motif, detail) => ({ ok: false, motif: motif, detail: detail || '' });
const _comptableDonnees = async () => {
    if (!_cptSuper()) return _cptNon('droit');
    const an = new Date().getFullYear();
    /* (2026-11-18, sa capture : « il n'y a que 2026, pas les autres années avant ») Plus six années fixes : seulement les
       exercices où il s'est passé quelque chose (une commande ou une dépense), et toujours l'année en cours. */
    const vus = new Set([an]);
    const noter = (d) => { const y = parseInt(String(d || '').slice(0, 4), 10); if (y >= 2000 && y <= an) vus.add(y); };
    try { if (typeof DB !== 'undefined' && DB.getOrders) (DB.getOrders() || []).forEach((o) => noter(o && (o.date || o.createdAt))); } catch (e) {}
    try { (JSON.parse(localStorage.getItem('elg_expenses') || '[]') || []).forEach((x) => noter(x && x.date)); } catch (e) {}
    const annees = [...vus].sort((a, b) => b - a);
    const base = { ok: true, annees, annee: an, contacts: _getContacts(), peutEcrire: true };
    try {
      const j = await _acctCall('list_shares');
      base.partages = (j.shares || []).map((x) => ({
        token: x.token, url: x.url, label: x.label || '', periode: x.period || '',
        destinataire: x.recipient || '', creeLe: x.createdAt || '',
        expireLe: x.expiresAt || '', expire: !!x.expired,
      }));
    } catch (e) {
      // ⚠ ON REND LE CARNET MÊME SI LE REGISTRE DISTANT NE RÉPOND PAS : sans
      // cela, une panne du serveur de partage rendrait le carnet d'adresses
      // inaccessible, alors qu'il n'a rien à voir avec lui.
      base.partages = [];
      base.avertissement = String((e && e.message) || e);
    }
    return base;
  };
const _comptableCreer = async (saisie) => {
    if (!_cptSuper()) return _cptNon('droit');
    const d = saisie || {};
    const annee = parseInt(d.annee, 10) || new Date().getFullYear();
    const heures = parseInt(d.heures, 10) || 168;
    const adresses = (d.destinataires || []).map((x) => String(x || '').trim())
      .filter((x) => _MAIL_RE.test(x));
    try {
      const report = _buildReport(annee);
      const branding = {
        brandName: localStorage.getItem('elg_brand_name') || 'SANDRIZA',
        logo: localStorage.getItem('elg_logo_store') || localStorage.getItem('elg_logo_login')
              || localStorage.getItem('elg_logo_transparent') || '',
        slogan: localStorage.getItem('elg_brand_slogan') || '',
      };
      const j = await _acctCall('create_share', {
        report, expiryHours: heures, label: 'Exercice ' + annee,
        branding, recipient: adresses.join(', '),
      });
      const envoyes = [], rates = [];
      for (const em of adresses) {
        try { await _sendAccountantEmail(em, j, annee); envoyes.push(em); }
        catch (e) { rates.push(em + ' (' + ((e && e.message) || e) + ')'); }
      }
      return { ok: true, url: j.url, motDePasse: j.password, expireLe: j.expiresAt,
               annee, envoyes, rates };
    } catch (e) {
      return _cptNon('echec', String((e && e.message) || e));
    }
  };
const _comptableRevoquer = async (token) => {
    if (!_cptSuper()) return _cptNon('droit');
    try { await _acctCall('revoke_share', { token: String(token || '') }); return { ok: true }; }
    catch (e) { return _cptNon('echec', String((e && e.message) || e)); }
  };
const _comptableContactEcrire = async (contact) => {
    if (!_cptSuper()) return _cptNon('droit');
    const c = Object.assign(_blankContact(), contact || {});
    c.email = String(c.email || '').trim().toLowerCase();
    if (!_MAIL_RE.test(c.email)) return _cptNon('echec', 'adresse invalide');
    const arr = _getContacts().filter((x) => x.email !== c.email);
    arr.push(c);
    arr.sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email, 'fr'));
    const ok = await _saveOneContact(arr, c);
    return ok ? { ok: true, contacts: arr } : _cptNon('echec', 'le nuage a refusé l’enregistrement');
  };
const _comptableContactRetirer = async (email) => {
    if (!_cptSuper()) return _cptNon('droit');
    const e = String(email || '').trim().toLowerCase();
    const arr = _getContacts().filter((x) => x.email !== e);
    const ok = await _removeOneContact(arr, e);
    return ok ? { ok: true, contacts: arr } : _cptNon('echec', 'le nuage a refusé la suppression');
  };
return { _comptableDonnees, _comptableCreer, _comptableRevoquer, _comptableContactEcrire, _comptableContactRetirer };
})();
const AnalyseProduits = (() => {
const R2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const JOUR = 86400000;
const _l = (f) => { try { const v = f(); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const _cmdOk = (o) => o && o.status !== 'cancelled' && !o.essai && Array.isArray(o.items);
const _cle = (it) => String(it.size || '') + '-' + String(it.color || '');
const _quand = (o) => Date.parse(o.createdAt || o.date || '') || 0;
const _periode = (j) => ([30, 60, 90, 180, 365].indexOf(Number(j)) >= 0 ? Number(j) : 90);
const reappro = (opts) => {
    const o = opts || {};
    const jours = _periode(o.jours);
    const delai = Math.max(1, Math.min(120, parseInt(o.delai, 10) || 14));
    const couverture = Math.max(7, Math.min(180, parseInt(o.couverture, 10) || 30));
    const maintenant = Date.now();
    const depuis = maintenant - jours * JOUR;
    const vendu = {};   // productId|cle → unités
    _l(() => DB.getOrders()).forEach((c) => {
      if (!_cmdOk(c) || _quand(c) < depuis) return;
      c.items.forEach((it) => {
        const k = String(it.productId || '') + '|' + _cle(it);
        vendu[k] = (vendu[k] || 0) + Math.max(0, parseInt(it.quantity, 10) || 0);
      });
    });
    // Ce qui est DÉJÀ commandé chez un fournisseur (bons ouverts : quantité − reçue).
    const enCmd = {};
    let fournisseurs = [];
    try {
      const d = (typeof BonsCommande !== 'undefined' && BonsCommande._bcDonnees) ? BonsCommande._bcDonnees() : null;
      fournisseurs = (d && Array.isArray(d.fournisseurs)) ? d.fournisseurs : [];
      ((d && d.bons) || []).forEach((b) => {
        if (!b || ['brouillon', 'envoye', 'partiel'].indexOf(b.etat) < 0) return;
        (b.lignes || []).forEach((l) => {
          const k = String(l.productId || '') + '|' + String(l.cle || '');
          enCmd[k] = (enCmd[k] || 0) + Math.max(0, (Number(l.quantite) || 0) - (Number(l.recue) || 0));
        });
      });
    } catch (e) { /* sans bons : rien de déjà commandé */ }
    const nomF = (id) => { const f = fournisseurs.find((x) => String(x.id) === String(id)); return f ? (f.nom || f.name || '') : ''; };

    const lignes = [];
    _l(() => DB.getProducts()).forEach((p) => {
      if (!p || p.active === false || !p.stock || typeof p.stock !== 'object') return;
      // Une fiche plus jeune que la période : sa vitesse se mesure depuis sa création (7 jours au moins).
      const ne = Date.parse(p.createdAt || '') || 0;
      const base = (ne > depuis) ? Math.max(7, (maintenant - ne) / JOUR) : jours;
      Object.keys(p.stock).forEach((cle) => {
        const k = p.id + '|' + cle;
        const stock = Number(p.stock[cle]) || 0;           // peut être NÉGATIF (précommandes)
        const v = (vendu[k] || 0) / base;                  // unités par jour
        const deja = enCmd[k] || 0;
        const besoin = Math.ceil(v * (delai + couverture) - Math.max(0, stock) - deja + Math.max(0, -stock));
        if (besoin < 1) return;
        const jRest = v > 0 ? Math.max(0, stock) / v : null;
        const urgence = stock <= 0 ? 'rupture' : (jRest != null && jRest < delai ? 'urgent' : 'bientot');
        const i = cle.indexOf('-');
        lignes.push({
          productId: p.id, cle, nom: p.name || '', sku: (DB.variantSku ? DB.variantSku(p, cle.slice(0, i), cle.slice(i + 1)) : '') || p.sku || '',
          taille: cle.slice(0, i), couleur: cle.slice(i + 1),
          vendus: vendu[k] || 0, parJour: Math.round(v * 100) / 100, stock, enCommande: deja,
          joursRestants: jRest == null ? null : Math.round(jRest), urgence, quantite: besoin,
          cout: R2(p.acquisitionCost), fournisseurId: String(p.supplierId || ''), precommande: !!(p.precommande && p.precommande.actif),
        });
      });
    });
    const rang = { rupture: 0, urgent: 1, bientot: 2 };
    lignes.sort((a, b) => rang[a.urgence] - rang[b.urgence] || (a.joursRestants == null ? -1 : a.joursRestants) - (b.joursRestants == null ? -1 : b.joursRestants) || b.parJour - a.parJour);
    const g = {};
    lignes.forEach((l) => {
      const f = l.fournisseurId;
      if (!g[f]) g[f] = { fournisseurId: f, fournisseurNom: f ? nomF(f) : '', lignes: [], total: 0, unites: 0 };
      g[f].lignes.push(l); g[f].total = R2(g[f].total + l.quantite * l.cout); g[f].unites += l.quantite;
    });
    const groupes = Object.values(g).sort((a, b) => (!a.fournisseurId) - (!b.fournisseurId) || a.fournisseurNom.localeCompare(b.fournisseurNom, 'fr'));
    return {
      ok: true, jours, delai, couverture, lignes, groupes,
      resume: { variantes: lignes.length, ruptures: lignes.filter((l) => l.urgence === 'rupture').length,
        unites: lignes.reduce((s, l) => s + l.quantite, 0), cout: R2(lignes.reduce((s, l) => s + l.quantite * l.cout, 0)) },
    };
  };
const rentabilite = (opts) => {
    const o = opts || {};
    const jours = Number(o.jours) === 0 ? 0 : _periode(o.jours);
    const depuis = jours ? Date.now() - jours * JOUR : 0;
    const prods = {};
    _l(() => DB.getProducts()).forEach((p) => { if (p && p.id) prods[p.id] = p; });
    const acc = {};
    const ligneDe = {};   // orderId|productId|cle → prix net unitaire (pour valoriser un remboursement)
    const A = (pid, nom) => (acc[pid] = acc[pid] || { productId: pid, nom: (prods[pid] && prods[pid].name) || nom || '',
      sku: (prods[pid] && prods[pid].sku) || '', unites: 0, brut: 0, rabais: 0, rembourseU: 0, rembourse: 0 });
    _l(() => DB.getOrders()).forEach((c) => {
      if (!_cmdOk(c) || (depuis && _quand(c) < depuis)) return;
      const brutCmd = c.items.reduce((s, it) => s + (Number(it.price) || 0) * (parseInt(it.quantity, 10) || 0), 0);
      const rabCmd = (Number(c.couponDiscount) || 0) + (Number(c.autoDiscount) || 0)
        + ((c.posDiscount && Number(c.posDiscount.montant)) || 0);
      c.items.forEach((it) => {
        const q = parseInt(it.quantity, 10) || 0;
        if (q < 1 || !it.productId) return;
        const b = (Number(it.price) || 0) * q;
        const part = brutCmd > 0 ? Math.min(b, rabCmd * b / brutCmd) : 0;
        const a = A(String(it.productId), it.name);
        a.unites += q; a.brut += b; a.rabais += part;
        ligneDe[c.id + '|' + it.productId + '|' + _cle(it)] = q ? (b - part) / q : 0;
      });
    });
    _l(() => DB.getRefunds()).forEach((r) => {
      if (!r || r.type === 'fees_refund' || r.status === 'cancelled') return;
      (r.items || []).forEach((ri) => {
        const unit = ligneDe[String(r.orderId) + '|' + ri.productId + '|' + _cle(ri)];
        if (unit == null) return;   // remboursement d'une commande hors période
        const q = parseInt(ri.qty, 10) || 0;
        const a = A(String(ri.productId), ri.name);
        a.rembourseU += q; a.rembourse += unit * q;
      });
    });
    const produits = Object.values(acc).map((a) => {
      const p = prods[a.productId];
      const cout = p && Number(p.acquisitionCost) > 0 ? Number(p.acquisitionCost) : 0;
      const net = a.brut - a.rabais;
      const gardees = Math.max(0, a.unites - a.rembourseU);
      const coutTotal = cout * gardees;
      const marge = net - a.rembourse - coutTotal;
      const revenu = net - a.rembourse;
      return {
        productId: a.productId, nom: a.nom, sku: a.sku, actif: !!(p && p.active !== false), sansCout: !cout,
        unites: a.unites, retours: a.rembourseU, brut: R2(a.brut), rabais: R2(a.rabais), rembourse: R2(a.rembourse),
        revenu: R2(revenu), coutUnitaire: R2(cout), cout: R2(coutTotal), marge: cout ? R2(marge) : null,
        margePct: (cout && revenu > 0) ? Math.round(marge / revenu * 1000) / 10 : null,
        tauxRetour: a.unites ? Math.round(a.rembourseU / a.unites * 1000) / 10 : 0,
      };
    }).sort((x, y) => (y.marge == null ? -1e12 : y.marge) - (x.marge == null ? -1e12 : x.marge));
    const s = (k) => R2(produits.reduce((t, p) => t + (Number(p[k]) || 0), 0));
    const margeTot = R2(produits.reduce((t, p) => t + (p.marge || 0), 0));
    const revTot = s('revenu');
    return { ok: true, jours, produits,
      total: { produits: produits.length, unites: produits.reduce((t, p) => t + p.unites, 0), brut: s('brut'), rabais: s('rabais'),
        rembourse: s('rembourse'), revenu: revTot, cout: s('cout'), marge: margeTot,
        margePct: revTot > 0 ? Math.round(margeTot / revTot * 1000) / 10 : null, sansCout: produits.filter((p) => p.sansCout).length } };
  };
const csvRentabilite = (r) => {
    const e = (v) => { const t = String(v == null ? '' : v); return /[;"\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
    const n = (v) => (v == null ? '' : String(v).replace('.', ','));
    const lignes = [['Produit', 'SKU', 'Unités vendues', 'Unités remboursées', 'Ventes brutes', 'Rabais', 'Remboursé', 'Revenu net', 'Coût d’achat', 'Marge', 'Marge %'].join(';')];
    ((r && r.produits) || []).forEach((p) => lignes.push([e(p.nom), e(p.sku), p.unites, p.retours, n(p.brut), n(p.rabais), n(p.rembourse), n(p.revenu), n(p.cout), n(p.marge), n(p.margePct)].join(';')));
    return lignes.join('\n');
  };
return { reappro, rentabilite, csvRentabilite };
})();
const Currency = (() => {
const RATE_KEY    = 'elg_currency_rate';
const MODE_KEY    = 'elg_currency_mode';
const TTL         = 3600000;
const FALLBACK    = 1.36;
let _rate         = null;
let _stale        = false;
const isUSD = () => localStorage.getItem(MODE_KEY) === 'USD';
const getRate = () => {
    if (_rate) return _rate;
    try {
      const c = JSON.parse(localStorage.getItem(RATE_KEY) || '{}');
      if (c.rate && c.rate > 0) {
        _rate = parseFloat(c.rate);
        _stale = (Date.now() - (c.ts || 0)) >= TTL;
        return _rate;
      }
    } catch {}
    return null;
  };
const fmt = (cad) => {
    const n = parseFloat(cad || 0);
    if (isNaN(n)) return String(cad || '');
    if (isUSD()) {
      const rate = getRate() || FALLBACK;
      return '$ ' + (n / rate).toFixed(2) + ' USD';
    }
    /* LE PRIX S'ÉCRIT COMME ON LE LIT (refonte de la vitrine, 2026-10-03) :
       « 67,50 $ » en français — la virgule décimale et l'espace des milliers
       du Québec —, « $67.50 » en anglais. On affichait « 67.50 $ » dans les
       deux langues. ⚠ Affichage seulement : aucun calcul ne relit ce texte
       (vérifié), et fmtCAD, celui des factures, ne change pas. */
    const _en = typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN();
    if (_en) return '$' + n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return n.toLocaleString('fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' $';
  };
const fmtCourt = (cad) => {
    const n = parseFloat(cad || 0);
    if (isNaN(n)) return String(cad || '');
    const _en = typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN();
    if (!isUSD()) {
      const entier = Number.isInteger(n);
      const o = { minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: 2 };
      // « 196,00 $ » : espace INSÉCABLE avant le $ — le symbole ne tombe jamais seul à la ligne (sa règle, 2026-10-09).
      return _en ? '$' + n.toLocaleString('en-CA', o) : n.toLocaleString('fr-CA', o) + ' $';
    }
    const u = n / (getRate() || FALLBACK);
    const o2 = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
    return _en ? 'US$' + u.toLocaleString('en-US', o2) : u.toLocaleString('fr-CA', o2) + ' $ US';
  };
const _RE_CAD = /\$\s?(\d[\d,]*(?:\.\d{1,2})?)(?!\d|\s?US)|(\d[\d\u00a0\u202f ]*(?:[,.]\d{1,2})?)\s?\$(?!\s?US)/g;
const convertirTexte = (txt) => {
    const s = String(txt == null ? '' : txt);
    if (!isUSD() || s.indexOf('$') < 0) return s;
    return s.replace(_RE_CAD, (m, nAvant, nApres) => {
      const brut = nAvant != null ? nAvant.replace(/,/g, '')
        : nApres.replace(/[\u00a0\u202f ]/g, '').replace(',', '.');
      const n = parseFloat(brut);
      return isNaN(n) ? m : fmtCourt(n);
    });
  };
return { convertirTexte, fmt, fmtCourt };
})();
const Cart = (() => {
const CART_KEY = 'elg_cart';
const getCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } };
return { getCart };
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
const putPromos   = (v, changed) => _putList(KEYS.promos, 'promos', v, changed);
const now = () => new Date().toISOString();
const _CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _discountLabel = (d, en) => {
    if (d.discountType === 'bogo') {
      const buy = Math.max(1, parseInt(d.bogoBuyQty)  || 2);
      const free = Math.max(1, parseInt(d.bogoFreeQty) || 1);
      return en ? `${buy} for ${Math.max(1, buy - free)}` : `${buy} pour ${Math.max(1, buy - free)}`;
    }
    if (d.discountType === 'ensemble') {
      const pct = _pctEnsemble(d);
      return en ? `${pct}% off the full look` : `${pct} % sur le look complet`;
    }
    if (d.discountType === 'tiered') {
      const tiers = (d.tiers||[]).slice().sort((a,b)=>a.qty-b.qty);
      const best = tiers[tiers.length-1];
      return best ? (en ? `up to ${best.percent}% off` : `jusqu’à ${best.percent} % de rabais`) : (en ? 'tiered discount' : 'rabais par palier');
    }
    return d.discountType==='percent'
      ? (en ? `${d.discountValue}% off` : `${d.discountValue} % de rabais`)
      : (en ? `$${d.discountValue} off` : `${d.discountValue} $ de rabais`);
  };
const _pctEnsemble = (d) => {
    const v = parseFloat(d && d.percent != null ? d.percent : (d && d.discountValue));
    return (v > 0) ? Math.min(90, v) : 0;
  };
const _prioriteConflit = (list, prio, idSoi) => (list || []).find((x) => x && x.id !== idSoi && (parseInt(x.priority, 10) || 5) === prio) || null;
const prioriteLibre = (idSoi) => {
    const prises = new Set(getPromos().filter((x) => x && x.id !== idSoi).map((x) => parseInt(x.priority, 10) || 5));
    for (let n = 1; n <= 99; n++) if (!prises.has(n)) return n;
    return 99;
  };
const _refusPriorite = (list, data, id) => {
    const c = _prioriteConflit(list, data.priority, id || '');
    return c ? { ok: false, motif: 'priorite', detail: String(c.name || c.id || ''), libre: prioriteLibre(id || '') } : null;
  };
const _offreEcrire = (id, saisie) => {
    if (typeof Staff !== 'undefined' && !Staff.can('promotions:edit')) return { ok: false, motif: 'droit' };
    const s = saisie || {};
    const name = String(s.nom || '').trim();
    if (!name) return { ok: false, motif: 'nom' };

    const discountType = ['percent', 'fixed', 'bogo', 'tiered', 'ensemble'].indexOf(s.genre) >= 0 ? s.genre : 'percent';
    let discountValue = 0, bogoBuyQty = null, bogoFreeQty = null, tiers = null, percent = null;
    if (discountType === 'bogo') {
      bogoBuyQty = parseInt(s.bogoAchat, 10) || 0;
      bogoFreeQty = parseInt(s.bogoGratuit, 10) || 0;
      if (bogoBuyQty < 2 || bogoFreeQty < 1 || bogoFreeQty >= bogoBuyQty) return { ok: false, motif: 'bogo' };
    } else if (discountType === 'tiered') {
      tiers = (s.paliers || []).map((x) => ({
        qty: parseInt(x.qty, 10) || 0, percent: parseFloat(x.percent) || 0,
      })).filter((x) => x.qty >= 2 && x.percent > 0 && x.percent <= 100).sort((a, b) => a.qty - b.qty);
      if (!tiers.length) return { ok: false, motif: 'paliers' };
    } else if (discountType === 'ensemble') {
      // LOOK COMPLET : un pourcentage (1 à 90 %) et 2 à 6 produits nommés. La
      // portée est forcée à « produits » : c'est la liste des pièces du look.
      percent = parseFloat(s.valeur);
      if (isNaN(percent) || percent <= 0 || percent > 90) return { ok: false, motif: 'ensemble_pct' };
      discountValue = percent;
      const n = new Set((s.produitsChoisis || []).map(String).filter(Boolean)).size;
      if (n < 2 || n > 6) return { ok: false, motif: 'ensemble_produits' };
    } else {
      discountValue = parseFloat(s.valeur);
      if (isNaN(discountValue) || discountValue <= 0) return { ok: false, motif: 'valeur' };
      // (2026-10-25, audit) Plus de 100 % rendait le produit à 0 $ et un rabais plus grand que la ligne.
      if (discountType === 'percent' && discountValue > 100) return { ok: false, motif: 'pct_max' };
    }

    const appli = discountType === 'ensemble' ? 'products'
      : (['all', 'category', 'products'].indexOf(s.appliqueA) >= 0 ? s.appliqueA : 'all');
    const categories = (s.categoriesChoisies || []).slice();
    const productIds = discountType === 'ensemble'
      ? [...new Set((s.produitsChoisis || []).map(String).filter(Boolean))]
      : (s.produitsChoisis || []).slice();
    if (appli === 'category' && !categories.length) return { ok: false, motif: 'categories' };
    if (appli === 'products' && !productIds.length) return { ok: false, motif: 'produits' };

    const data = {
      name, type: 'discount', discountType, discountValue, bogoBuyQty, bogoFreeQty, tiers, percent,
      appliesTo: appli, categories, productIds,
      perCustomer: discountType === 'bogo' && !!s.parClient,
      bannerMessage: String(s.bandeau || '').trim(),
      bannerBgColor: s.bandeauFond || '#1a1a2e',
      bannerTextColor: s.bandeauTexte || '#ffffff',
      bannerCtaText: String(s.bandeauCta || '').trim(),
      bannerMessageEN: String(s.bandeauEN || '').trim(),
      bannerCtaTextEN: String(s.bandeauCtaEN || '').trim(),
      // (2026-11-28) vide = la page de la promotion (#shop?promo=<id>) ; « #shop » n'est plus écrit d'office.
      bannerCtaUrl: String(s.bandeauUrl || '').trim(),
      showBanner: s.bandeauAffiche !== false,
      // (2026-11-28) le texte de la bannière de SA page ; vide = tiré de l'offre (Promo.promoPage)
      pageTitre: String(s.pageTitre || '').trim().slice(0, 80), pageTitreEN: String(s.pageTitreEN || '').trim().slice(0, 80),
      pageSous: String(s.pageSous || '').trim().slice(0, 160), pageSousEN: String(s.pageSousEN || '').trim().slice(0, 160),
      priority: parseInt(s.priorite, 10) || 5,
      active: s.actif !== false,
      startDate: s.debut || null, endDate: s.fin || null,
    };

    const list = getPromos();
    const _refusP = _refusPriorite(list, data, id);
    if (_refusP) return _refusP;
    let touche;
    if (id) {
      const i = list.findIndex((x) => x.id === id);
      if (i < 0) return { ok: false, motif: 'introuvable' };
      list[i] = { ...list[i], ...data };
      touche = list[i];
    } else {
      touche = { id: pid('promo'), createdAt: now(), ...data };
      list.push(touche);
    }
    // ⚠ Comme les annonces (f85cba86) : le résultat de l'écriture voyage avec la
    // réponse, pour que la fenêtre ne dise « enregistrée » qu'après le serveur.
    const ecrit = Promise.resolve(putPromos(list, touche)).then((ok) => ok !== false).catch(() => false);

    // La publication sociale ne part QUE d'une création active — c'est la règle
    // de l'écran, on ne la change pas en la déplaçant.
    if (!id && data.active && typeof Social !== 'undefined') {
      const discStr = _discountLabel(data);
      const scopeStr = appli === 'all' ? 'toute la boutique'
        : appli === 'category' ? categories.map((c) => _CAT_LABELS[c] || c).join(' & ')
        : 'articles sélectionnés';
      try {
        Social.triggerPattern('new_promo', { promo: { code: 'RABAIS ' + discStr,
          discount: discountType === 'percent' ? discountValue : 0,
          value: discountType === 'fixed' ? discountValue : 0 }, scope: scopeStr });
      } catch (e) {}
    }
    initBar();
    return { ok: true, id: touche.id, nom: name, creation: !id, ecrit };
  };
return { _offreEcrire, getPromos, initBar, prioriteLibre };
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
const _peut = (p) => (typeof Staff === 'undefined') || !Staff.can || Staff.can(p);
const _lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch { return []; } };
const _arrondi = (n) => Math.round((Number(n) || 0) * 100) / 100;
const _fournisseurs = () => {
    let l = [];
    try { l = DB.getSuppliers() || []; } catch { l = []; }
    return l.filter((f) => f && f.active !== false)
      .map((f) => ({ id: f.id, nom: f.name || '', courriel: f.email || '', telephone: f.phone || '', contact: f.contactName || '' }))
      .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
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
const _bcDonnees = () => ({
    ok: true,
    peutEcrire: _peut('inventory:edit'),
    etats: Object.keys(ETATS).map((v) => ({ v, l: ETATS[v] })),
    fournisseurs: _fournisseurs(),
    bons: _lire().filter((b) => b && b.id).map(_enrichir),
  });
return { _bcDonnees };
})();
const Vehicules = (() => {
const LS_V = 'elg_vehicules';
const LS_D = 'elg_deplacements';
const TYPES = [
    { cle: 'essence',        nom: 'Essence / recharge',              en: 'Fuel / charging' },
    { cle: 'entretien',      nom: 'Entretien (huile, pneus, lavage)', en: 'Maintenance (oil, tires, washing)' },
    { cle: 'reparations',    nom: 'Réparations',                     en: 'Repairs' },
    { cle: 'assurance',      nom: 'Assurance',                       en: 'Insurance' },
    { cle: 'immatriculation',nom: 'Immatriculation et permis',       en: 'Registration and licence' },
    { cle: 'interets',       nom: 'Intérêts sur le prêt auto',       en: 'Car loan interest' },
    { cle: 'location',       nom: 'Location (crédit-bail)',          en: 'Leasing' },
    { cle: 'stationnement',  nom: 'Stationnement (affaires)',        en: 'Parking (business)', entiere: true },
    { cle: 'peage',          nom: 'Péages (affaires)',               en: 'Tolls (business)', entiere: true },
    { cle: 'autre',          nom: 'Autre frais de véhicule',         en: 'Other vehicle expense' },
  ];
const TYPE_MAP = Object.fromEntries(TYPES.map((t) => [t.cle, t]));
const RAISONS = [
    { cle: 'fournisseur', nom: 'Visite fournisseur',          en: 'Supplier visit' },
    { cle: 'livraison',   nom: 'Livraison à un client',       en: 'Customer delivery' },
    { cle: 'poste',       nom: 'Bureau de poste / transporteur', en: 'Post office / carrier' },
    { cle: 'achats',      nom: 'Achats pour l’entreprise',    en: 'Business purchases' },
    { cle: 'banque',      nom: 'Banque',                      en: 'Bank' },
    { cle: 'evenement',   nom: 'Salon, marché, événement',    en: 'Fair, market, event' },
    { cle: 'photos',      nom: 'Séance photo',                en: 'Photo shoot' },
    { cle: 'client',      nom: 'Rencontre client',            en: 'Client meeting' },
    { cle: 'autre',       nom: 'Autre raison d’affaires',     en: 'Other business purpose' },
  ];
const _lire = (k, defaut) => {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? defaut : v; }
    catch (e) { return defaut; }
  };
const _r2 = (n) => Math.round((parseFloat(n) || 0) * 100) / 100;
const _km = (n) => { const v = parseFloat(n); return isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null; };
const _an = (d) => String(d || '').slice(0, 4);
const _liste = (k) => { const v = _lire(k, []); return Array.isArray(v) ? v : []; };
const getVehicules = () => _liste(LS_V);
const getDeplacements = () => _liste(LS_D);
const getVehicule = (id) => getVehicules().find((v) => v.id === id) || null;
const odometreAnnee = (v, annee) => {
    const A = String(annee);
    const o = (v && v.odometres) || {};
    const lu = (y, champ) => { const x = o[String(y)]; return x ? _km(x[champ]) : null; };
    let debut = lu(A, 'debut'), sd = debut != null ? 'saisi' : '';
    if (debut == null) { const f = lu(+A - 1, 'fin'); if (f != null) { debut = f; sd = 'fin ' + (+A - 1); } }
    if (debut == null && v && _an(v.acquisLe) === A && _km(v.odometreAcquis) != null) { debut = _km(v.odometreAcquis); sd = 'acquisition'; }
    let fin = lu(A, 'fin'), sf = fin != null ? 'saisi' : '';
    if (fin == null) { const d2 = lu(+A + 1, 'debut'); if (d2 != null) { fin = d2; sf = 'début ' + (+A + 1); } }
    if (fin == null && v && _an(v.retireLe) === A && _km(v.odometreRetrait) != null) { fin = _km(v.odometreRetrait); sf = 'retrait'; }
    const manque = [];
    if (debut == null) manque.push('debut');
    if (fin == null) manque.push('fin');
    let km = (debut != null && fin != null) ? Math.round((fin - debut) * 10) / 10 : null;
    if (km != null && km < 0) { manque.push('incoherent'); km = null; }
    const auto = { debut: !!(o[A] && o[A].debutAuto && sd === 'saisi'), fin: !!(o[A] && o[A].finAuto && sf === 'saisi') };
    return { debut, fin, km, source: { debut: auto.debut ? 'auto' : sd, fin: auto.fin ? 'auto' : sf }, auto, manque };
  };
const enService = (v, annee) => {
    const A = String(annee);
    if (v.acquisLe && _an(v.acquisLe) > A) return false;
    if (v.retireLe && _an(v.retireLe) < A) return false;
    return true;
  };
const kmAffaires = (vehiculeId, annee) => getDeplacements()
    .filter((d) => d.vehiculeId === vehiculeId && _an(d.date) === String(annee))
    .reduce((s, d) => s + (_km(d.km) || 0), 0);
const partAffaires = (vehiculeId, annee) => {
    const v = getVehicule(vehiculeId);
    if (!v) return null;
    const o = odometreAnnee(v, annee);
    if (o.km == null || o.km <= 0) return null;
    return Math.min(1, kmAffaires(vehiculeId, annee) / o.km);
  };
const partGlobale = (annee) => {
    let tot = 0, aff = 0;
    getVehicules().filter((v) => enService(v, annee)).forEach((v) => {
      const o = odometreAnnee(v, annee);
      if (o.km != null && o.km > 0) { tot += o.km; aff += kmAffaires(v.id, annee); }
    });
    return tot > 0 ? Math.min(1, aff / tot) : null;
  };
const partDepense = (e) => {
    if (!e || e.category !== 'vehicule') return { facteur: 1, etablie: true, raison: 'hors-vehicule' };
    const t = TYPE_MAP[e.typeVehicule] || null;
    if (t && t.entiere) return { facteur: 1, etablie: true, raison: 'entiere' };
    const annee = _an(e.date);
    if (e.vehiculeId) {
      const p = partAffaires(e.vehiculeId, annee);
      // Tableaux B (intérêts) et C (location) : le plafond d'une voiture de tourisme.
      let plafond = 1;
      const v = getVehicule(e.vehiculeId);
      if (v && (e.typeVehicule === 'interets' || e.typeVehicule === 'location')) {
        const t = tableauxBC(v, annee);
        const x = e.typeVehicule === 'interets' ? t.b : t.c;
        if (x) plafond = x.rapport;
      }
      return p == null ? { facteur: plafond, etablie: false, raison: 'odometre', plafond }
                       : { facteur: p * plafond, etablie: true, raison: 'vehicule', plafond };
    }
    const g = partGlobale(annee);
    return g == null ? { facteur: 1, etablie: false, raison: getVehicules().length ? 'non-rattachee' : 'aucun-registre' }
                     : { facteur: g, etablie: true, raison: 'globale' };
  };
const _jours = (v, an) => {
    const A = String(an);
    const d0 = (v.acquisLe && _an(v.acquisLe) === A) ? v.acquisLe : A + '-01-01';
    const d1 = (v.retireLe && _an(v.retireLe) === A) ? v.retireLe : A + '-12-31';
    if (v.acquisLe && _an(v.acquisLe) > A) return 0;
    if (v.retireLe && _an(v.retireLe) < A) return 0;
    return Math.max(0, Math.round((new Date(d1 + 'T12:00:00') - new Date(d0 + 'T12:00:00')) / 86400000) + 1);
  };
const _toutesDepenses = () => ((typeof Expenses !== 'undefined' && Expenses.getExpenses) ? Expenses.getExpenses() : _lire('elg_expenses', []));
const _depensesDe = (vehiculeId, annee, depenses) => (depenses || _toutesDepenses())
    .filter((e) => e && e.category === 'vehicule' && e.vehiculeId === vehiculeId && _an(e.date) === String(annee));
const tableauxBC = (v, annee, depenses) => {
    const A = parseInt(annee, 10);
    const mes = _depensesDe(v.id, A, depenses);
    const som = (type) => mes.filter((e) => e.typeVehicule === type).reduce((s2, e) => s2 + (parseFloat(e.amount) || 0), 0);
    const tourisme = v.tourisme !== false;
    const jours = _jours(v, A);
    const anRef = parseInt(_an(v.acquisLe || v.miseEnService || ''), 10) || A;
    const out = { tourisme, jours, b: null, c: null };
    const interets = som('interets');
    if (tourisme && interets > 0) {
      const p = plafondMensuel(T_INTERETS, anRef);
      const plafond = Math.round(p.montant * jours / 30 * 100) / 100;
      out.b = { paye: _r2(interets), plafondMensuel: p.montant, aConfirmer: p.aConfirmer, plafond, admis: _r2(Math.min(interets, plafond)) };
      out.b.rapport = interets > 0 ? out.b.admis / interets : 1;
    }
    const loyers = som('location');
    if (tourisme && loyers > 0) {
      const p = plafondMensuel(T_LOCATION, anRef);
      const B = Math.round(p.montant * jours / 30 * 100) / 100;
      const plaf101 = _table(T_101, Math.min(anRef, DERNIERE_ANNEE_SURE));
      const pds = _num(v.prixDetailSuggere);
      const C = pds ? Math.round(loyers * plaf101 / (0.85 * Math.max(pds, plaf101 / 0.85)) * 100) / 100 : null;
      const admis = Math.min(loyers, B, C == null ? Infinity : C);
      out.c = { paye: _r2(loyers), plafondMensuel: p.montant, aConfirmer: p.aConfirmer, plafondB: B, plafondC: C,
        prixDetailSuggere: pds, admis: _r2(admis) };
      out.c.rapport = loyers > 0 ? out.c.admis / loyers : 1;
    }
    return out;
  };
const _table = (t, an) => { const ks = Object.keys(t).map(Number).sort((a, b) => a - b); let v = null; ks.forEach((k) => { if (an >= k) v = t[k]; }); return v; };
const T_101 = { 2001: 30000, 2022: 34000, 2023: 36000, 2024: 37000, 2025: 38000, 2026: 39000 };
const T_54  = { 2019: 55000, 2022: 59000, 2023: 61000 };
const T_INTERETS = { 2001: 300, 2024: 350 };
const T_LOCATION = { 2001: 800, 2022: 900, 2023: 950, 2024: 1050, 2025: 1100 };
const DERNIERE_ANNEE_SURE = 2026;
const PLAFOND_101 = (an) => (an <= DERNIERE_ANNEE_SURE ? _table(T_101, an) : null);
const PLAFOND_54  = (an) => (an < 2019 ? null : an <= DERNIERE_ANNEE_SURE ? _table(T_54, an) : null);
const DERNIER_101 = 39000, DERNIER_54 = 61000;
const plafondMensuel = (table, an) => ({ montant: _table(table, Math.min(an, DERNIERE_ANNEE_SURE)), aConfirmer: an > DERNIERE_ANNEE_SURE });
const TAUX = 0.30;
const _num = (n) => { const v = parseFloat(n); return isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null; };
const _miseEnService = (v) => _date(v.miseEnService) || _date(v.acquisLe) || '';
const plafondDpa = (v, classe) => {
    const an = parseInt(_an(_miseEnService(v)), 10);
    const saisi = _num(v.plafondDpa);
    if (saisi != null && saisi > 0) return { montant: saisi, source: 'saisi', aConfirmer: false };
    if (!an) return { montant: null, source: '', aConfirmer: true };
    const t = classe === '54' ? PLAFOND_54(an) : PLAFOND_101(an);
    if (t != null) return { montant: t, source: 'table', aConfirmer: false };
    return { montant: classe === '54' ? DERNIER_54 : DERNIER_101, source: 'dernier-connu', aConfirmer: true };
  };
const classeDpa = (v) => {
    if (['10', '10.1', '54'].indexOf(String(v.classeDpa || '')) >= 0) return String(v.classeDpa);
    if (v.zeroEmission) return '54';
    if (v.tourisme !== false) {
      const p = plafondDpa(v, '10.1');
      const prix = _num(v.prixAvantTaxes);
      if (p.montant != null && prix != null && prix > p.montant) return '10.1';
    }
    return '10';
  };
const _facteurPremiereAnnee = (classe, miseEnService) => {
    const an = parseInt(_an(miseEnService), 10);
    if (classe === '54') {
      if (an >= 2019 && an <= 2023) return { taux: 1, regle: 'IIA 100 %' };
      if (an >= 2024 && an <= 2025) return { taux: 0.75, regle: 'IIA 75 %' };
      if (an >= 2026 && an <= 2027) return { taux: 0.55, regle: 'IIA 55 %' };
      return { taux: TAUX * 0.5, regle: 'demi-année' };
    }
    if (miseEnService < '2018-11-21') return { taux: TAUX * 0.5, regle: 'demi-année' };
    if (an <= 2023) return { taux: TAUX * 1.5, regle: 'IIA × 1,5' };
    if (an <= 2027) return { taux: TAUX, regle: 'sans demi-année' };
    return { taux: TAUX * 0.5, regle: 'demi-année' };
  };
const dpaCoeur = (v, jusqua) => {
    if (!v) return { applicable: false, raison: 'introuvable', lignes: [] };
    if (v.modeAcquisition === 'location') return { applicable: false, raison: 'location', lignes: [] };
    const mes = _miseEnService(v);
    const prix = _num(v.prixAvantTaxes);
    if (!mes || prix == null || prix <= 0) return { applicable: false, raison: 'cout-manquant', lignes: [] };
    const classe = classeDpa(v);
    const taxes = _num(v.taxesNonRecuperees) || 0;
    let cout = prix + taxes, plafond = null;
    if (classe === '10.1' || classe === '54') {
      plafond = plafondDpa(v, classe);
      if (plafond.montant != null && prix > plafond.montant) {
        cout = plafond.montant + taxes * (plafond.montant / prix);   // taxes ramenées en proportion
      }
    }
    cout = Math.round(cout * 100) / 100;
    const an0 = parseInt(_an(mes), 10);
    const anFin = Math.min(parseInt(jusqua, 10) || an0, v.retireLe ? parseInt(_an(v.retireLe), 10) : 9999);
    const pv = _num(v.prixDisposition);
    const premiere = _facteurPremiereAnnee(classe, mes);
    const lignes = [];
    let fnacc = 0;
    for (let an = an0; an <= anFin; an++) {
      const debut = fnacc;
      const ajout = an === an0 ? cout : 0;
      const vendu = !!(v.retireLe && parseInt(_an(v.retireLe), 10) === an);
      let dpaMax, regle, recuperation = 0, perteFinale = 0;
      if (vendu && classe !== '10.1') {
        // Catégories 10 / 54 (une par véhicule ici) : pas de DPA l'année de la vente.
        const reste = debut + ajout - Math.min(pv != null ? pv : 0, cout);
        dpaMax = 0; regle = 'vente';
        if (reste < 0) recuperation = Math.round(-reste * 100) / 100;
        else perteFinale = Math.round(reste * 100) / 100;
      } else if (vendu) {
        // 10.1 : la moitié de la DPA normale, s'il était là à la fin de l'année d'avant.
        dpaMax = an === an0 ? 0 : TAUX * debut * 0.5; regle = 'vente 10.1 (½)';
      } else if (an === an0) {
        dpaMax = premiere.taux * ajout; regle = premiere.regle;
      } else {
        dpaMax = TAUX * debut; regle = '30 %';
      }
      dpaMax = Math.round(dpaMax * 100) / 100;
      const voulu = v.dpaDemandee && v.dpaDemandee[String(an)] != null ? _num(v.dpaDemandee[String(an)]) : null;
      const dpa = voulu != null ? Math.min(voulu, dpaMax) : dpaMax;
      const part = partAffaires(v.id, an);
      const facteur = part == null ? 1 : part;
      const fin = vendu ? 0 : Math.round((debut + ajout - dpa) * 100) / 100;
      lignes.push({ annee: an, fnaccDebut: Math.round(debut * 100) / 100, ajout, dpaMax, dpaDemandee: dpa,
        reduite: voulu != null && voulu < dpaMax, regle, part, partEtablie: part != null,
        deductible: Math.round(dpa * facteur * 100) / 100,
        recuperation: Math.round(recuperation * facteur * 100) / 100,
        perteFinale: Math.round(perteFinale * facteur * 100) / 100, fnaccFin: fin, vendu });
      fnacc = fin;
    }
    return { applicable: true, classe, plafond, cout, miseEnService: mes, lignes };
  };
const dpaAnnee = (v, annee) => {
    const d = dpaCoeur(v, annee);
    const l = (d.lignes || []).find((x) => x.annee === parseInt(annee, 10)) || null;
    return { applicable: d.applicable, raison: d.raison || '', classe: d.classe || '', plafond: d.plafond || null,
      cout: d.cout || 0, miseEnService: d.miseEnService || '', ligne: l };
  };
const bilanCoeur = (annee, depenses) => {
    const A = String(annee);
    const dep = (depenses || []).filter((e) => e && e.category === 'vehicule' && _an(e.date) === A);
    const vs = getVehicules().filter((v) => enService(v, A));
    const ligne = (v) => {
      const o = v ? odometreAnnee(v, A) : { km: null, manque: [] };
      const aff = v ? kmAffaires(v.id, A) : 0;
      const mes = dep.filter((e) => (v ? e.vehiculeId === v.id : !e.vehiculeId));
      const parType = {};
      let total = 0, deductible = 0, tps = 0, tvq = 0, tpsAdm = 0, tvqAdm = 0;
      mes.forEach((e) => {
        const p = partDepense(e);
        const m = parseFloat(e.amount) || 0;
        const ty = TYPE_MAP[e.typeVehicule] ? e.typeVehicule : 'autre';
        parType[ty] = _r2((parType[ty] || 0) + m);
        total += m; deductible += m * p.facteur;
        tps += parseFloat(e.tps) || 0; tvq += parseFloat(e.tvq) || 0;
        tpsAdm += (parseFloat(e.tps) || 0) * p.facteur; tvqAdm += (parseFloat(e.tvq) || 0) * p.facteur;
      });
      const part = v ? partAffaires(v.id, A) : partGlobale(A);
      const manque = [];
      if (v) {
        o.manque.forEach((m) => manque.push(m === 'incoherent' ? 'odometre-incoherent' : 'odometre-' + m));
        if (o.km != null && aff > o.km) manque.push('km-affaires-depassent');
        if (!aff && mes.length) manque.push('aucun-deplacement');
      } else if (mes.length) manque.push('depenses-non-rattachees');
      const dpa = v ? dpaAnnee(v, A) : null;
      const tbc = v ? tableauxBC(v, A, depenses) : null;
      if (tbc && tbc.c && tbc.c.prixDetailSuggere == null) manque.push('location-pds');
      if (v && dpa && !dpa.applicable && dpa.raison === 'cout-manquant' && v.modeAcquisition !== 'location') manque.push('dpa-cout');
      if (dpa && dpa.plafond && dpa.plafond.aConfirmer) manque.push('dpa-plafond');
      return {
        tableaux: tbc,
        dpa: dpa ? { applicable: dpa.applicable, raison: dpa.raison, classe: dpa.classe, cout: dpa.cout,
          plafond: dpa.plafond, miseEnService: dpa.miseEnService,
          ligne: dpa.ligne } : null,
        id: v ? v.id : '', nom: v ? (v.nom || '') : '', kmTotal: o.km, kmAffaires: Math.round(aff * 10) / 10,
        kmPersonnels: o.km != null ? Math.max(0, Math.round((o.km - aff) * 10) / 10) : null,
        part, odometre: v ? { debut: o.debut, fin: o.fin, source: o.source } : null,
        depenses: { n: mes.length, total: _r2(total), parType },
        deductible: _r2(deductible), tps: _r2(tps), tvq: _r2(tvq), tpsAdmissible: _r2(tpsAdm), tvqAdmissible: _r2(tvqAdm),
        manque,
      };
    };
    const lignes = vs.map(ligne);
    if (dep.some((e) => !e.vehiculeId || !getVehicule(e.vehiculeId))) lignes.push(ligne(null));
    const som = (k) => _r2(lignes.reduce((s, l) => s + (l[k] || 0), 0));
    const somD = (k) => _r2(lignes.reduce((s, l) => s + (l.depenses[k] || 0), 0));
    const kmTot = lignes.reduce((s, l) => s + (l.kmTotal || 0), 0);
    const kmAff = lignes.reduce((s, l) => s + (l.kmAffaires || 0), 0);
    return {
      ok: true, annee: +A, vehicules: lignes,
      total: { kmTotal: Math.round(kmTot * 10) / 10, kmAffaires: Math.round(kmAff * 10) / 10,
        part: partGlobale(A), depenses: somD('total'), deductible: som('deductible'),
        tpsAdmissible: som('tpsAdmissible'), tvqAdmissible: som('tvqAdmissible'),
        nDeplacements: getDeplacements().filter((d) => _an(d.date) === A).length,
        // DPA (T2125 ligne 9936), récupération (un revenu) et perte finale (une déduction).
        dpaDeductible: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.deductible : 0), 0)),
        recuperation: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.recuperation : 0), 0)),
        perteFinale: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.perteFinale : 0), 0)) },
      complet: lignes.every((l) => !l.manque.length),
    };
  };
const _date = (d) => { const x = String(d || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(new Date(x + 'T12:00:00')) ? x : ''; };
return { bilanCoeur, partDepense, getDeplacements, getVehicule, RAISONS };
})();
const Tresorerie = (() => {
const LS = 'elg_tresorerie_reglages';
const CFG = 'tresorerie_reglages';
const JOUR = 86400000;
const HORIZON = 90;
const DEF = { solde: 0, soldeLe: '', plancher: 1000, fixes: [], ponctuels: [] };
const _droit = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!(Staff.can('compta:edit') || Staff.can('expenses:edit'));
const _pad = (n) => (n < 10 ? '0' : '') + n;
const _iso = (d) => d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate());
const _auj = () => _iso(new Date());
const _jour = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const _r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const _ajoute = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const getReglages = () => {
    let v = {};
    try { v = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { v = {}; }
    return Object.assign({}, DEF, v, { fixes: Array.isArray(v.fixes) ? v.fixes : [], ponctuels: Array.isArray(v.ponctuels) ? v.ponctuels : [] });
  };
const _cmdOk = (o) => o && o.status !== 'cancelled' && !o.essai && !(o.posSale && o.paymentMethod === 'lien' && o.status === 'pending');
const _quand = (o) => Date.parse(o.createdAt || o.date || '') || 0;
const ventesParJour = (auj) => {
    const fin = _jour(auj).getTime() - 1, debut = fin - 56 * JOUR + 1;
    const somme = [0, 0, 0, 0, 0, 0, 0];
    ((typeof DB !== 'undefined' && DB.getOrders) ? DB.getOrders() : []).forEach((o) => {
      if (!_cmdOk(o)) return;
      const t = _quand(o); if (t < debut || t > fin) return;
      somme[new Date(t).getDay()] += Number(o.total) || 0;
    });
    return somme.map((s) => _r2(s / 8));
  };
const depensesParJour = (auj, fixes) => {
    const fin = _jour(auj), debut = _ajoute(fin, -90);
    const d0 = _iso(debut), d1 = _iso(fin);
    let tot = 0;
    ((typeof Expenses !== 'undefined' && Expenses.getExpenses) ? Expenses.getExpenses() : []).forEach((e) => {
      if (!e || e.deleted || !e.date || e.date < d0 || e.date >= d1) return;
      tot += Number(e.total) || ((Number(e.amount) || 0) + (Number(e.tps) || 0) + (Number(e.tvq) || 0));
    });
    const fixesMois = (fixes || []).reduce((s, f) => s + (Number(f.montant) || 0), 0);
    return _r2(Math.max(0, tot / 90 - fixesMois * 12 / 365));
  };
const remises = (auj) => {
    const a = _jour(auj), out = [];
    const taxesTrim = (y, q) => {
      let tps = 0, tvq = 0;
      ((typeof DB !== 'undefined' && DB.getOrders) ? DB.getOrders() : []).forEach((o) => {
        if (!_cmdOk(o)) return;
        const d = new Date(_quand(o)); if (d.getFullYear() !== y || Math.floor(d.getMonth() / 3) !== q) return;
        tps += Number(o.tps) || 0; tvq += Number(o.tvq) || 0;
      });
      let cti = 0, rti = 0;
      try { if (typeof Expenses !== 'undefined' && Expenses.totalTpsTrim) { cti = Expenses.totalTpsTrim(y, q) || 0; rti = Expenses.totalTvqTrim(y, q) || 0; } } catch (e) {}
      return Math.max(0, tps + tvq - cti - rti);
    };
    const echeance = (y, q) => new Date(y, q * 3 + 4, 0);          // dernier jour du mois qui suit le trimestre
    const y = a.getFullYear(), q = Math.floor(a.getMonth() / 3);
    const py = q === 0 ? y - 1 : y, pq = q === 0 ? 3 : q - 1;
    const ePrec = echeance(py, pq);
    if (ePrec >= a) out.push({ date: _iso(ePrec), montant: _r2(taxesTrim(py, pq)), libelle: 'Remise TPS/TVQ (trimestre ' + (pq + 1) + ')', source: 'taxes' });
    // Trimestre en cours : ce qui est déjà perçu, étendu au trimestre entier.
    const debutQ = new Date(y, q * 3, 1), finQ = new Date(y, q * 3 + 3, 0);
    const passe = Math.max(1, Math.round((a - debutQ) / JOUR) + 1), total = Math.round((finQ - debutQ) / JOUR) + 1;
    const eCour = echeance(y, q);
    if ((eCour - a) / JOUR <= HORIZON) out.push({ date: _iso(eCour), montant: _r2(taxesTrim(y, q) * total / passe), libelle: 'Remise TPS/TVQ (trimestre ' + (q + 1) + ', estimée)', source: 'taxes' });
    return out.filter((r) => r.montant > 0);
  };
const bons = (auj) => {
    let L = [];
    try { const r = (typeof BonsCommande !== 'undefined' && BonsCommande._bcDonnees) ? BonsCommande._bcDonnees() : null; L = (r && r.bons) || []; } catch (e) { L = []; }
    const a = _jour(auj);
    return L.filter((b) => b && (b.etat === 'envoye' || b.etat === 'partiel')).map((b) => {
      let du = 0;
      // Le bon se paie en entier (facture du fournisseur), qu'il soit reçu en tout ou en partie.
      (b.lignes || []).forEach((l) => { du += (Number(l.quantite) || 0) * (Number(l.cout) || 0); });
      const env = _jour(b.envoyeLe || b.creeLe) || a;
      let d = _ajoute(env, 30); if (d < a) d = a;
      return { date: _iso(d), montant: _r2(du), libelle: 'Bon de commande ' + (b.numero || b.id) + (b.fournisseurNom ? ' — ' + b.fournisseurNom : ''), source: 'bon' };
    }).filter((x) => x.montant > 0);
  };
const projeter = (auj) => {
    auj = auj || _auj();
    const R = getReglages();
    const a = _jour(auj);
    const vj = ventesParJour(auj), dj = depensesParJour(auj, R.fixes);
    const evts = [];
    // Charges fixes : chaque mois, à leur jour (borné au dernier jour du mois).
    R.fixes.forEach((f) => {
      const m = Number(f.montant) || 0, jm = Math.max(1, Math.min(31, Math.round(Number(f.jour) || 1)));
      if (!(m > 0)) return;
      for (let k = 0; k <= 3; k++) {
        const base = new Date(a.getFullYear(), a.getMonth() + k, 1);
        const der = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
        const d = new Date(base.getFullYear(), base.getMonth(), Math.min(jm, der));
        if (d >= a && (d - a) / JOUR < HORIZON) evts.push({ date: _iso(d), montant: _r2(m), libelle: String(f.nom || 'Charge fixe'), source: 'fixe' });
      }
    });
    R.ponctuels.forEach((p) => {
      const d = _jour(p.date), m = Number(p.montant) || 0;
      if (!d || !m || d < a || (d - a) / JOUR >= HORIZON) return;
      evts.push({ date: _iso(d), montant: _r2(Math.abs(m)), entree: m > 0 && p.sens === 'entree', libelle: String(p.nom || 'Échéance'), source: 'ponctuel' });
    });
    remises(auj).forEach((x) => evts.push(x));
    bons(auj).forEach((x) => evts.push(x));
    evts.sort((x, y) => String(x.date).localeCompare(String(y.date)));
    // Solde de départ : le solde saisi tel quel (la fenêtre signale quand sa date est ancienne).
    let solde = Number(R.solde) || 0;
    const jours = [];
    let creux = null, sousPlancher = 0;
    for (let i = 0; i < HORIZON; i++) {
      const d = _ajoute(a, i), cle = _iso(d);
      const entreeVentes = vj[d.getDay()] || 0;
      const duJour = evts.filter((e) => e.date === cle);
      const sortiesEvts = duJour.filter((e) => !e.entree).reduce((s, e) => s + e.montant, 0);
      const entreesEvts = duJour.filter((e) => e.entree).reduce((s, e) => s + e.montant, 0);
      solde = _r2(solde + entreeVentes + entreesEvts - dj - sortiesEvts);
      jours.push({ date: cle, entrees: _r2(entreeVentes + entreesEvts), sorties: _r2(dj + sortiesEvts), solde });
      if (!creux || solde < creux.solde) creux = { date: cle, solde };
      if (solde < (Number(R.plancher) || 0)) sousPlancher += 1;
    }
    const totE = jours.reduce((s, j) => s + j.entrees, 0), totS = jours.reduce((s, j) => s + j.sorties, 0);
    let premierSous = null;
    for (const j of jours) if (j.solde < (Number(R.plancher) || 0)) { premierSous = j.date; break; }
    return { aujourdhui: auj, reglages: R, ventesParJour: vj, depensesParJour: dj, evenements: evts, jours,
      creux, sousPlancher, premierSous, totalEntrees: _r2(totE), totalSorties: _r2(totS), soldeFinal: jours.length ? jours[jours.length - 1].solde : _r2(R.solde) };
  };
const reglagesCoeur = async (s) => {
    if (!_droit()) return { ok: false, motif: 'droit' };
    s = s || {};
    const num = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(n) ? _r2(n) : 0; };
    const R = {
      solde: num(s.solde), soldeLe: /^\d{4}-\d{2}-\d{2}$/.test(String(s.soldeLe || '')) ? s.soldeLe : _auj(),
      plancher: Math.max(0, num(s.plancher)),
      fixes: (Array.isArray(s.fixes) ? s.fixes : []).map((f) => ({ nom: String((f && f.nom) || '').trim().slice(0, 60), montant: Math.abs(num(f && f.montant)), jour: Math.max(1, Math.min(31, Math.round(num(f && f.jour)) || 1)) }))
        .filter((f) => f.nom && f.montant > 0).slice(0, 40),
      ponctuels: (Array.isArray(s.ponctuels) ? s.ponctuels : []).map((p) => ({ nom: String((p && p.nom) || '').trim().slice(0, 60), montant: Math.abs(num(p && p.montant)),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String((p && p.date) || '')) ? p.date : '', sens: (p && p.sens) === 'entree' ? 'entree' : 'sortie' }))
        .filter((p) => p.nom && p.montant > 0 && p.date).slice(0, 60),
    };
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS, R); else localStorage.setItem(LS, JSON.stringify(R)); } catch (e) { try { localStorage.setItem(LS, JSON.stringify(R)); } catch (e2) {} }
    let ok = true;
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setConfig) ok = !!(await TursoDB.setConfig(CFG, JSON.stringify(R))); } catch (e) { ok = false; }
    if (!ok) return { ok: false, motif: 'nuage' };
    try { if (typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('tresorerie', 'Réglages de trésorerie mis à jour'); } catch (x) {}
    return { ok: true, entree: R };
  };
return { _droit, projeter, reglagesCoeur };
})();
const Tax = (() => {
const _round = (n) => parseFloat((Math.round(((parseFloat(n) || 0) + Number.EPSILON) * 100) / 100).toFixed(2));
const linesForOrder = (order) => {
    if (order && Array.isArray(order.taxLines) && order.taxLines.length) return order.taxLines;
    const lines = [];
    if (order && (order.tps || 0) > 0) lines.push({ code: 'GST', name: 'TPS', rate: 0.05, remitTo: 'CRA', amount: _round(order.tps) });
    if (order && (order.tvq || 0) > 0) lines.push({ code: 'QST', name: 'TVQ', rate: 0.09975, remitTo: 'RQ', amount: _round(order.tvq) });
    return lines;
  };
const _bucket = (oOrR, codes) => _round(linesForOrder(oOrR).filter(l => codes.indexOf(l.code) !== -1).reduce((s, l) => s + (l.amount || 0), 0));
const gstHst = (o) => _bucket(o, ['GST', 'HST']);
const qst    = (o) => _bucket(o, ['QST']);
const pst    = (o) => _bucket(o, ['PST']);
const provinceOf = (o) => (((o && o.taxDestination && o.taxDestination.province) || '') + '').trim().toUpperCase();
const pstByProvince = (orders, refunds) => {
    const out = {};
    (orders || []).forEach(o => { const p = provinceOf(o) || '?'; const v = pst(o); if (v) out[p] = _round((out[p] || 0) + v); });
    (refunds || []).forEach(r => { const p = provinceOf(r) || '?'; const v = pst(r); if (v) out[p] = _round((out[p] || 0) - v); });
    return out;
  };
return { gstHst, pstByProvince, qst, pst };
})();
const Rappels = (() => {
const LS = 'elg_rappels';
const _lire = () => { try { const v = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const _auj = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const _fmt = (a, m, j) => a + '-' + String(m + 1).padStart(2, '0') + '-' + String(j).padStart(2, '0');
const _ajouterJours = (iso, n) => {
    const d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10) + n));
    return _fmt(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  };
const getRappels = () => _lire();
const etat = (r, auj) => {
    const A = auj || _auj();
    if (!r.actif) return 'termine';
    if (!r.prochaine) return 'termine';
    if (r.prochaine < A) return 'retard';
    if (r.prochaine === A) return 'aujourdhui';
    if (r.prochaine <= _ajouterJours(A, 7)) return 'bientot';
    return 'avenir';
  };
return { _auj, etat, getRappels };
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
return { _droit, donnees };
})();
const Payments = (() => {
const _cacheKey        = yr => `elg_sq_pmts_${yr}`;
const _getHidden        = () => { try { return new Set(JSON.parse(localStorage.getItem('elg_sq_hidden_pmts')  || '[]')); } catch { return new Set(); } };
const _getCached = yr => {
    try {
      const raw = localStorage.getItem(_cacheKey(yr));
      const lu = raw ? JSON.parse(raw) : (_memCache[_cacheKey(yr)] || null);
      if (!lu) return null;
      const { data, ts } = lu;
      if (Date.now() - ts > 3_600_000) return null;
      const hidden = _getHidden();
      return hidden.size ? data.filter(p => !hidden.has(p.id)) : data;
    } catch { return null; }
  };
const _memCache = {};
const _fee = p =>
    (p.processing_fee || []).reduce((s, f) => s + Math.abs(f.amount_money?.amount || 0), 0);
const getSquareSummary = yr => {
    const cached = _getCached(yr);
    if (!cached?.length) return null;
    const gross = cached.reduce((s,p) => s + (p.total_money?.amount||0), 0) / 100;
    const fees  = cached.reduce((s,p) => s + _fee(p), 0) / 100;
    return { gross, fees, net: gross - fees, count: cached.length };
  };
return { getSquareSummary };
})();
const Objectifs = (() => {
const LS = 'elg_objectifs';
const CFG = 'objectifs';
const MESURES = [
    { cle: 'ventes',     nom: 'Ventes (avant taxes)',          unite: '$' },
    { cle: 'commandes',  nom: 'Nombre de commandes',           unite: '' },
    { cle: 'articles',   nom: 'Articles vendus',               unite: '' },
    { cle: 'comptoir',   nom: 'Ventes au comptoir',            unite: '$' },
    { cle: 'panier',     nom: 'Panier moyen',                  unite: '$' },
    { cle: 'clients',     nom: 'Nouveaux clients',            unite: '' },
  ];
const GENRES = [
    { cle: 'objectif', nom: 'Objectif' },
    { cle: 'defi',     nom: 'Défi d’équipe' },
  ];
const CATEGORIES = [
    { cle: '', nom: 'Toutes les catégories' },
    { cle: 'robes', nom: 'Robes' }, { cle: 'hauts', nom: 'Hauts' }, { cle: 'pantalons', nom: 'Pantalons' },
    { cle: 'jupes', nom: 'Jupes' }, { cle: 'manteaux', nom: 'Manteaux' }, { cle: 'chaussures', nom: 'Chaussures' },
    { cle: 'accessoires', nom: 'Accessoires' },
  ];
const _droit = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('compta:edit');
const _pad = (n) => (n < 10 ? '0' : '') + n;
const _iso = (d) => d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate());
const _auj = () => _iso(new Date());
const _jour = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const _nbJours = (a, b) => Math.round((b - a) / 86400000) + 1;
const _lire = () => { try { const v = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const _ecrireLocal = (arr) => {
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS, arr); else localStorage.setItem(LS, JSON.stringify(arr)); }
    catch (e) { try { localStorage.setItem(LS, JSON.stringify(arr)); } catch (e2) {} }
  };
const _pousser = async (e) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return true;
    try { return !!(await TursoDB.configListUpsert(CFG, e)); } catch (x) { return false; }
  };
const _retirer = async (id) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListRemove) return true;
    try { return !!(await TursoDB.configListRemove(CFG, id)); } catch (x) { return false; }
  };
const getObjectifs = () => _lire().filter((o) => o && o.id);
const _cmdOk = (o) => o && o.status !== 'cancelled' && !o.essai && Array.isArray(o.items);
const _quand = (o) => Date.parse(o.createdAt || o.date || '') || 0;
const _ht = (o) => Math.max(0, (Number(o.total) || 0) - (Number(o.tps) || 0) - (Number(o.tvq) || 0) - (Number(o.shippingCost) || 0));
const _cat = (pid) => {
    try { const p = (typeof DB !== 'undefined' && DB.getProductById) ? DB.getProductById(pid) : null; return (p && p.category) || ''; } catch (e) { return ''; }
  };
const mesurer = (obj, cmds, users) => {
    const d0 = _jour(obj.debut), d1 = _jour(obj.fin);
    if (!d0 || !d1) return { valeur: 0, parJour: [] };
    const t0 = d0.getTime(), t1 = d1.getTime() + 86400000;
    const n = Math.max(1, _nbJours(d0, d1));
    const parJour = new Array(n).fill(0);
    const ajoute = (t, v) => { const i = Math.floor((t - t0) / 86400000); if (i >= 0 && i < n) parJour[i] += v; };
    let somme = 0, nb = 0;
    if (obj.mesure === 'clients') {
      (users || []).forEach((u) => {
        if (!u || u.role !== 'customer' || u.deleted) return;
        const t = Date.parse(u.createdAt || '') || 0;
        if (t >= t0 && t < t1) { somme += 1; ajoute(t, 1); }
      });
      return { valeur: somme, parJour };
    }
    (cmds || []).forEach((o) => {
      if (!_cmdOk(o)) return;
      const t = _quand(o); if (t < t0 || t >= t1) return;
      if (obj.mesure === 'comptoir' && o.posSale !== true) return;
      if (obj.mesure === 'ventes' || obj.mesure === 'comptoir') { const v = _ht(o); somme += v; ajoute(t, v); }
      else if (obj.mesure === 'commandes') { somme += 1; ajoute(t, 1); }
      else if (obj.mesure === 'panier') { somme += _ht(o); nb += 1; }
      else if (obj.mesure === 'articles') {
        o.items.forEach((it) => {
          if (obj.categorie && _cat(it.productId) !== obj.categorie) return;
          const q = Number(it.quantity) || 0; somme += q; ajoute(t, q);
        });
      }
    });
    if (obj.mesure === 'panier') return { valeur: nb ? Math.round(somme / nb * 100) / 100 : 0, parJour: [] };
    return { valeur: Math.round(somme * 100) / 100, parJour: parJour.map((v) => Math.round(v * 100) / 100) };
  };
const etatDe = (obj, valeur, auj) => {
    const d0 = _jour(obj.debut), d1 = _jour(obj.fin), dA = _jour(auj);
    const cible = Number(obj.cible) || 0;
    const pct = cible > 0 ? Math.round(valeur / cible * 1000) / 10 : 0;
    const total = (d0 && d1) ? Math.max(1, _nbJours(d0, d1)) : 1;
    let ecoules = (d0 && dA) ? _nbJours(d0, dA) : 0;
    ecoules = Math.max(0, Math.min(total, ecoules));
    const restants = total - ecoules;
    const attendu = cible * ecoules / total;                    // où l'on devrait être aujourd'hui
    let statut;
    if (dA && d0 && dA < d0) statut = 'avenir';
    else if (valeur >= cible && cible > 0) statut = 'atteint';
    else if (restants <= 0) statut = 'manque';
    else statut = (obj.mesure === 'panier' ? valeur >= cible : valeur >= attendu * 0.95) ? 'enavance' : 'enretard';
    const reste = Math.max(0, cible - valeur);
    const rythme = (obj.mesure !== 'panier' && restants > 0 && reste > 0) ? Math.round(reste / restants * 100) / 100 : 0;
    return { pct, statut, joursTotal: total, joursEcoules: ecoules, joursRestants: restants, reste: Math.round(reste * 100) / 100,
      rythme, attendu: Math.round(attendu * 100) / 100 };
  };
const donnees = (auj) => {
    auj = auj || _auj();
    const cmds = (typeof DB !== 'undefined' && DB.getOrders) ? DB.getOrders() : [];
    const users = (typeof DB !== 'undefined' && DB.getUsers) ? DB.getUsers() : [];
    return getObjectifs().map((o) => {
      const m = mesurer(o, cmds, users);
      return Object.assign({}, o, { valeur: m.valeur, parJour: m.parJour }, etatDe(o, m.valeur, auj));
    });
  };
const principal = (auj) => {
    auj = auj || _auj();
    const L = donnees(auj).filter((o) => o.actif !== false && o.debut <= auj && o.fin >= auj);
    if (!L.length) return null;
    L.sort((a, b) => (b.epingle ? 1 : 0) - (a.epingle ? 1 : 0) || (a.genre === 'defi' ? 1 : 0) - (b.genre === 'defi' ? 1 : 0) || String(a.fin).localeCompare(String(b.fin)));
    return L[0];
  };
const _nouvelId = () => 'obj_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const _valider = (s) => {
    const titre = String(s.titre || '').trim().slice(0, 120);
    if (!titre) return { ok: false, motif: 'titre' };
    if (!MESURES.some((m) => m.cle === s.mesure)) return { ok: false, motif: 'mesure' };
    const cible = Number(String(s.cible == null ? '' : s.cible).replace(',', '.'));
    if (!(cible > 0) || cible > 1e9) return { ok: false, motif: 'cible' };
    const d0 = _jour(s.debut), d1 = _jour(s.fin);
    if (!d0 || !d1 || d1 < d0) return { ok: false, motif: 'periode' };
    if (_nbJours(d0, d1) > 400) return { ok: false, motif: 'periode' };
    const categorie = (s.mesure === 'articles' && CATEGORIES.some((c) => c.cle === s.categorie)) ? String(s.categorie || '') : '';
    return { ok: true, e: { titre, mesure: s.mesure, cible: Math.round(cible * 100) / 100, debut: _iso(d0), fin: _iso(d1), categorie,
      genre: s.genre === 'defi' ? 'defi' : 'objectif', note: String(s.note || '').trim().slice(0, 300),
      epingle: !!s.epingle, actif: s.actif !== false } };
  };
const ecrireCoeur = async (saisie) => {
    if (!_droit()) return { ok: false, motif: 'droit' };
    const s = saisie || {};
    const v = _valider(s); if (!v.ok) return v;
    const L = _lire();
    let e;
    if (s.id) {
      const i = L.findIndex((x) => x && x.id === s.id);
      if (i < 0) return { ok: false, motif: 'introuvable' };
      e = Object.assign({}, L[i], v.e, { maj: new Date().toISOString() });
      L[i] = e;
    } else {
      e = Object.assign({ id: _nouvelId(), cree: new Date().toISOString() }, v.e);
      L.push(e);
    }
    // Une seule épingle à la fois : celle qu'on pose retire les autres.
    const desepingles = [];
    if (e.epingle) L.forEach((x) => { if (x && x.id !== e.id && x.epingle) { x.epingle = false; desepingles.push(x); } });
    _ecrireLocal(L);
    let ok = await _pousser(e);
    for (const x of desepingles) ok = (await _pousser(x)) && ok;
    if (!ok) return { ok: false, motif: 'nuage' };
    try { if (typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('objectif', (s.id ? 'Modifié : ' : 'Créé : ') + e.titre); } catch (x) {}
    return { ok: true, entree: e };
  };
const supprimerCoeur = async (id) => {
    if (!_droit()) return { ok: false, motif: 'droit' };
    const L = _lire();
    const i = L.findIndex((x) => x && x.id === id);
    if (i < 0) return { ok: false, motif: 'introuvable' };
    const e = L[i];
    L.splice(i, 1);
    _ecrireLocal(L);
    if (!(await _retirer(id))) return { ok: false, motif: 'nuage' };
    try { if (typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('objectif', 'Supprimé : ' + e.titre); } catch (x) {}
    return { ok: true, entree: e };
  };
const propositions = (auj) => {
    const d = _jour(auj || _auj());
    const debutMois = new Date(d.getFullYear(), d.getMonth(), 1), finMois = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    const lundi = new Date(d); lundi.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    const dimanche = new Date(lundi); dimanche.setDate(lundi.getDate() + 6);
    // Une cible qui a du sens : le mois précédent + 10 %, arrondi.
    const cmds = (typeof DB !== 'undefined' && DB.getOrders) ? DB.getOrders() : [];
    const pm0 = new Date(d.getFullYear(), d.getMonth() - 1, 1), pm1 = new Date(d.getFullYear(), d.getMonth(), 0);
    const avant = mesurer({ mesure: 'ventes', debut: _iso(pm0), fin: _iso(pm1) }, cmds, []).valeur;
    const cibleMois = Math.max(1000, Math.round(avant * 1.1 / 500) * 500);
    return [
      { cle: 'mois', titre: 'Ventes du mois', genre: 'objectif', mesure: 'ventes', cible: cibleMois, debut: _iso(debutMois), fin: _iso(finMois) },
      { cle: 'semaine', titre: 'Commandes de la semaine', genre: 'objectif', mesure: 'commandes', cible: 20, debut: _iso(lundi), fin: _iso(dimanche) },
      { cle: 'accessoires', titre: '10 accessoires vendus', genre: 'defi', mesure: 'articles', categorie: 'accessoires', cible: 10, debut: _iso(lundi), fin: _iso(dimanche) },
    ];
  };
return { CATEGORIES, GENRES, MESURES, _auj, _droit, donnees, ecrireCoeur, principal, propositions, supprimerCoeur };
})();
const Fermeture = (() => {
const LS = 'elg_fermetures';
const CFG = 'fermetures';
const MODES = [
    { cle: 'comptant', nom: 'Comptant' },
    { cle: 'terminal', nom: 'Terminal Square' },
    { cle: 'interac', nom: 'Interac' },
    { cle: 'autre', nom: 'Autre' },
  ];
const COUPURES = [100, 50, 20, 10, 5, 2, 1, 0.25, 0.10, 0.05];
const FOND_DEFAUT = 200;
const _droit = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!(Staff.can('orders:edit') || Staff.can('billing:edit'));
const _pad = (n) => (n < 10 ? '0' : '') + n;
const _iso = (d) => d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate());
const _auj = () => _iso(new Date());
const _r2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const _esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const getFermetures = () => { try { const v = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(v) ? v.filter((x) => x && x.id) : []; } catch (e) { return []; } };
const _ecrireLocal = (arr) => {
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS, arr); else localStorage.setItem(LS, JSON.stringify(arr)); }
    catch (e) { try { localStorage.setItem(LS, JSON.stringify(arr)); } catch (e2) {} }
  };
const _pousser = async (e) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return true;
    try { return !!(await TursoDB.configListUpsert(CFG, e)); } catch (x) { return false; }
  };
const _jourDe = (s) => { const t = Date.parse(s || ''); return t ? _iso(new Date(t)) : ''; };
const _cmdOk = (o) => o && o.posSale === true && o.status !== 'cancelled' && !o.essai;
const journee = (jour) => {
    jour = jour || _auj();
    const cmds = ((typeof DB !== 'undefined' && DB.getOrders) ? DB.getOrders() : []).filter(_cmdOk).filter((o) => _jourDe(o.createdAt || o.date) === jour);
    const parMode = {}; MODES.forEach((m) => { parMode[m.cle] = { nb: 0, total: 0 }; });
    let tps = 0, tvq = 0, rabais = 0, articles = 0, nbVentes = 0, liens = 0, liensTotal = 0;
    const ids = {};
    cmds.forEach((o) => {
      ids[o.id] = o;
      if (o.paymentMethod === 'lien') { liens += 1; liensTotal += Number(o.total) || 0; return; }
      const m = parMode[o.paymentMethod] ? o.paymentMethod : 'autre';
      parMode[m].nb += 1; parMode[m].total += Number(o.total) || 0;
      tps += Number(o.tps) || 0; tvq += Number(o.tvq) || 0;
      rabais += (o.posDiscount && Number(o.posDiscount.montant)) || 0;
      (o.items || []).forEach((it) => { articles += Number(it.quantity) || 0; });
      nbVentes += 1;
    });
    // Les remboursements du jour sur des ventes de comptoir (quelle que soit la date de la vente).
    let rembComptant = 0, rembAutres = 0, nbRemb = 0;
    const tous = {}; ((typeof DB !== 'undefined' && DB.getOrders) ? DB.getOrders() : []).forEach((o) => { if (o && o.posSale) tous[o.id] = o; });
    ((typeof DB !== 'undefined' && DB.getRefunds) ? DB.getRefunds() : []).forEach((r) => {
      if (!r || r.type === 'fees_refund' || r.status === 'cancelled') return;
      if (_jourDe(r.createdAt || r.date) !== jour) return;
      const o = tous[r.orderId]; if (!o) return;
      const m = Number(r.amount || r.montant || r.total) || 0;
      nbRemb += 1;
      if (o.paymentMethod === 'comptant') rembComptant += m; else rembAutres += m;
    });
    const total = MODES.reduce((s, m) => s + parMode[m.cle].total, 0);
    MODES.forEach((m) => { parMode[m.cle].total = _r2(parMode[m.cle].total); });
    return { jour, nbVentes, articles, total: _r2(total), tps: _r2(tps), tvq: _r2(tvq), rabais: _r2(rabais), parMode,
      liens, liensTotal: _r2(liensTotal), nbRemb, rembComptant: _r2(rembComptant), rembAutres: _r2(rembAutres),
      panier: nbVentes ? _r2(total / nbVentes) : 0 };
  };
const fondPropose = (jour) => {
    const L = getFermetures().filter((f) => f.jour < (jour || _auj())).sort((a, b) => String(b.jour).localeCompare(String(a.jour)));
    return L.length && L[0].fondSuivant != null ? Number(L[0].fondSuivant) : FOND_DEFAUT;
  };
const compterCoupures = (c) => _r2(COUPURES.reduce((s, v) => s + v * (Math.max(0, Math.round(Number((c || {})[String(v)]) || 0))), 0));
const calculer = (saisie, j) => {
    const s = saisie || {};
    j = j || journee(s.jour);
    const fond = _r2(s.fond != null && s.fond !== '' ? s.fond : fondPropose(j.jour));
    const sorties = (Array.isArray(s.sorties) ? s.sorties : []).map((x) => ({ motif: String((x && x.motif) || '').slice(0, 80), montant: _r2(x && x.montant) })).filter((x) => x.montant > 0);
    const totSorties = _r2(sorties.reduce((a, x) => a + x.montant, 0));
    const attendu = _r2(fond + j.parMode.comptant.total - j.rembComptant - totSorties);
    const compte = s.coupures ? compterCoupures(s.coupures) : _r2(s.compte);
    const ecart = _r2(compte - attendu);
    const terminalRapport = (s.terminalRapport === '' || s.terminalRapport == null) ? null : _r2(s.terminalRapport);
    const ecartTerminal = terminalRapport == null ? null : _r2(terminalRapport - j.parMode.terminal.total);
    return { fond, sorties, totSorties, attendu, compte, ecart, terminalRapport, ecartTerminal };
  };
const fermerCoeur = async (saisie) => {
    if (!_droit()) return { ok: false, motif: 'droit' };
    const s = saisie || {};
    const jour = /^\d{4}-\d{2}-\d{2}$/.test(String(s.jour || '')) ? s.jour : _auj();
    if (jour > _auj()) return { ok: false, motif: 'futur' };
    const L = getFermetures();
    const deja = L.find((f) => f.jour === jour);
    if (deja && !s.remplacer) return { ok: false, motif: 'deja' };
    const j = journee(jour);
    const c = calculer(Object.assign({}, s, { jour }), j);
    if (!(c.compte >= 0)) return { ok: false, motif: 'compte' };
    let par = '';
    try { const st = (typeof Staff !== 'undefined' && Staff.getCurrentStaff) ? Staff.getCurrentStaff() : null; par = (st && (st.name || st.email)) || ''; } catch (e) {}
    const e = Object.assign({ id: deja ? deja.id : ('fer_' + jour), jour, par, fermeLe: new Date().toISOString(),
      coupures: s.coupures || null, note: String(s.note || '').trim().slice(0, 500),
      fondSuivant: _r2(s.fondSuivant != null && s.fondSuivant !== '' ? s.fondSuivant : c.fond), journee: j }, c);
    if (deja) L[L.indexOf(deja)] = e; else L.push(e);
    _ecrireLocal(L);
    if (!(await _pousser(e))) return { ok: false, motif: 'nuage' };
    try { if (typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('caisse', 'Fermeture du ' + jour + ' — écart ' + c.ecart.toFixed(2) + ' $'); } catch (x) {}
    return { ok: true, entree: e };
  };
const _argent = (n) => { try { return Number(n || 0).toLocaleString('fr-CA', { style: 'currency', currency: 'CAD' }); } catch (e) { return Number(n || 0).toFixed(2) + ' $'; } };
const rapportHtml = (f) => {
    const j = f.journee || journee(f.jour);
    const marque = (() => { try { return localStorage.getItem('elg_brand_name') || 'SANDRIZA'; } catch (e) { return 'SANDRIZA'; } })();
    const lg = (a, b, fort) => '<tr' + (fort ? ' style="font-weight:700"' : '') + '><td>' + _esc(a) + '</td><td style="text-align:right">' + _esc(b) + '</td></tr>';
    return '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Rapport Z ' + _esc(f.jour) + '</title>'
      + '<style>body{font:13px/1.45 Arial,sans-serif;color:#111;max-width:420px;margin:18px auto}h1{font-size:18px;margin:0}h2{font-size:13px;margin:16px 0 4px;text-transform:uppercase;letter-spacing:.06em}'
      + 'table{width:100%;border-collapse:collapse}td{padding:3px 0;border-bottom:1px dotted #bbb}.m{color:#555;font-size:12px}</style></head><body>'
      + '<h1>' + _esc(marque) + ' — Rapport Z</h1><div class="m">Journée du ' + _esc(f.jour) + ' · fermée par ' + _esc(f.par || '—') + ' le ' + _esc(String(f.fermeLe || '').replace('T', ' ').slice(0, 16)) + '</div>'
      + '<h2>Ventes</h2><table>'
      + MODES.map((m) => lg(m.nom + ' (' + j.parMode[m.cle].nb + ')', _argent(j.parMode[m.cle].total))).join('')
      + lg('Total des ventes (' + j.nbVentes + ')', _argent(j.total), true)
      + lg('dont TPS', _argent(j.tps)) + lg('dont TVQ', _argent(j.tvq)) + lg('Rabais accordés', _argent(j.rabais))
      + lg('Articles vendus', String(j.articles)) + lg('Panier moyen', _argent(j.panier))
      + (j.liens ? lg('Liens de paiement en attente (' + j.liens + ')', _argent(j.liensTotal)) : '')
      + (j.nbRemb ? lg('Remboursements (' + j.nbRemb + ')', _argent(j.rembComptant + j.rembAutres)) : '')
      + '</table><h2>Tiroir-caisse</h2><table>'
      + lg('Fond au départ', _argent(f.fond)) + lg('+ Ventes comptant', _argent(j.parMode.comptant.total))
      + (j.rembComptant ? lg('− Remboursements comptant', _argent(j.rembComptant)) : '')
      + (f.sorties || []).map((x) => lg('− Sortie : ' + (x.motif || '—'), _argent(x.montant))).join('')
      + lg('Attendu dans le tiroir', _argent(f.attendu), true) + lg('Compté', _argent(f.compte), true)
      + lg('Écart', _argent(f.ecart), true) + lg('Fond laissé pour demain', _argent(f.fondSuivant))
      + '</table>'
      + (f.terminalRapport != null ? '<h2>Terminal Square</h2><table>' + lg('Selon les ventes', _argent(j.parMode.terminal.total)) + lg('Selon le terminal', _argent(f.terminalRapport)) + lg('Écart', _argent(f.ecartTerminal), true) + '</table>' : '')
      + (f.note ? '<h2>Note</h2><p>' + _esc(f.note) + '</p>' : '')
      + '</body></html>';
  };
const imprimerCoeur = (id) => {
    const f = getFermetures().find((x) => x.id === id || x.jour === id);
    if (!f) return { ok: false, motif: 'introuvable' };
    try {
      const w = window.open('', '_blank');
      if (!w) return { ok: false, motif: 'impression' };
      w.document.write(rapportHtml(f)); w.document.close();
      setTimeout(() => { try { w.focus(); w.print(); } catch (e) {} }, 400);
      return { ok: true };
    } catch (e) { return { ok: false, motif: 'impression', detail: String((e && e.message) || e) }; }
  };
return { COUPURES, MODES, _auj, _droit, fermerCoeur, fondPropose, getFermetures, journee, imprimerCoeur, rapportHtml };
})();
const Expenses = (() => {
const LS = 'elg_expenses';
const CATS = [
    { key:'pub',        label:'Publicité',                         line:'8521', labelEn:'Advertising' },
    { key:'repas',      label:'Repas et représentation (50 %)',    line:'8523', labelEn:'Meals and entertainment (50%)', part: 0.5 },
    { key:'creances',   label:'Créances irrécouvrables',           line:'8590', labelEn:'Bad debts', taxes: false },
    { key:'assurance',  label:'Assurances',                        line:'8690', labelEn:'Insurance', taxes: false },
    { key:'interets',   label:'Intérêts et frais bancaires',       line:'8710', labelEn:'Interest and bank charges', taxes: false },
    { key:'permis',     label:'Taxes d\'affaires, permis et cotisations', line:'8760', labelEn:'Business taxes, licences and memberships' },
    { key:'bureau',     label:'Frais de bureau (petits articles)', line:'8810', labelEn:'Office expenses' },
    { key:'honoraires', label:'Honoraires professionnels',         line:'8860', labelEn:'Professional fees' },
    { key:'gestion',    label:'Frais de gestion et administration',line:'8871', labelEn:'Management and administration fees' },
    { key:'loyer',      label:'Loyer',                             line:'8910', labelEn:'Rent' },
    { key:'entretien',  label:'Entretien et réparations',          line:'8960', labelEn:'Maintenance and repairs' },
    { key:'salaires',   label:'Salaires et avantages',             line:'9060', labelEn:'Salaries and benefits', taxes: false },
    { key:'deplacement',label:'Frais de déplacement (hébergement, transport)', line:'9200', labelEn:'Travel expenses (lodging, transport)' },
    { key:'telecom',    label:'Télécom, électricité (services)',   line:'9220', labelEn:'Telephone and utilities' },
    { key:'livraison',  label:'Livraison, transport, messagerie',  line:'9275', labelEn:'Delivery, freight and courier' },
    { key:'vehicule',   label:'Frais de véhicule à moteur',        line:'9281', labelEn:'Motor vehicle expenses' },
    { key:'emballage',  label:'Emballage et fournitures d\'expédition', line:'8811', labelEn:'Packaging and shipping supplies' },
    { key:'web',        label:'Site web, logiciels (SaaS)',        line:'9270', labelEn:'Website and software (SaaS)' },
    { key:'stock',      label:'Achats de marchandise (stock)',     line:'8320', labelEn:'Merchandise purchases (inventory)' },
    { key:'domicile',   label:'Bureau à domicile (part d\'affaires)', line:'9945', labelEn:'Business-use-of-home (business share)' },
    { key:'autre',      label:'Autres dépenses',                   line:'9270', labelEn:'Other expenses' },
  ];
const CAT_MAP = Object.fromEntries(CATS.map(c => [c.key, c]));
const _get = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch { return []; } };
const getExpenses       = () => _get();
const getExpensesByYear = (y) => _get().filter(e => String(e.date || '').slice(0, 4) === String(y));
const _partSaisie = (e) => {
    const v = parseFloat(e && e.partAffaires);
    return (isFinite(v) && v >= 0 && v < 100) ? v / 100 : 1;
  };
const partDeductible = (e) => {
    if (!e) return 1;
    if (e.category !== 'vehicule') return _partCategorie(e) * _partSaisie(e);
    return _partCategorie(e);
  };
const _partCategorie = (e) => {
    const c = CAT_MAP[e.category];
    if (c && typeof c.part === 'number') return c.part;
    if (e.category === 'vehicule' && typeof Vehicules !== 'undefined' && Vehicules.partDepense) {
      try { return Vehicules.partDepense(e).facteur; } catch (x) { return 1; }
    }
    return 1;
  };
const montantDeductible = (e) => (parseFloat(e && e.amount) || 0) * partDeductible(e);
const taxesRecuperables = (e) => !(e && CAT_MAP[e.category] && CAT_MAP[e.category].taxes === false);
const tpsAdmissible = (e) => taxesRecuperables(e) ? (parseFloat(e && e.tps) || 0) * partDeductible(e) : 0;
const tvqAdmissible = (e) => taxesRecuperables(e) ? (parseFloat(e && e.tvq) || 0) * partDeductible(e) : 0;
const total    = (y) => getExpensesByYear(y).reduce((s, e) => s + montantDeductible(e), 0);
const totalTps = (y) => getExpensesByYear(y).reduce((s, e) => s + tpsAdmissible(e), 0);
const totalTvq = (y) => getExpensesByYear(y).reduce((s, e) => s + tvqAdmissible(e), 0);
const _duTrim = (y, q) => getExpensesByYear(y).filter((e) => {
    const m = parseInt(String(e.date || '').slice(5, 7), 10) - 1;
    return m >= q * 3 && m < q * 3 + 3;
  });
const totalTpsTrim = (y, q) => _duTrim(y, q).reduce((s, e) => s + tpsAdmissible(e), 0);
const totalTvqTrim = (y, q) => _duTrim(y, q).reduce((s, e) => s + tvqAdmissible(e), 0);
const sumByCategory = (y) => {
    const acc = {};
    getExpensesByYear(y).forEach(e => { acc[e.category] = (acc[e.category] || 0) + montantDeductible(e); });
    return CATS.filter(c => acc[c.key]).map(c => ({ ...c, amount: acc[c.key] }));
  };
return { getExpenses, sumByCategory, total, totalTps, totalTpsTrim, totalTvq, totalTvqTrim, getExpensesByYear, CAT_MAP, partDeductible, CATS, tpsAdmissible, tvqAdmissible };
})();
const EncanRapports = (() => {
const R2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const cle = (p) => String(p || '').trim().replace(/^@+/, '').toLowerCase();
const calculer = (seances, ventes, rattaches) => {
    const V = (Array.isArray(ventes) ? ventes : []).filter((v) => v && v.id);
    const ratt = new Set((Array.isArray(rattaches) ? rattaches : []).map(cle));
    // La première vente PAYÉE de chaque pseudo (en secondes) : ce qui fait une habituée.
    const premierePaye = {};
    V.forEach((v) => {
      if (v.statut !== 'payee' || v.essai) return;
      const k = cle(v.pseudo), t = Number(v.payeLe || v.cree) || 0;
      if (!premierePaye[k] || t < premierePaye[k]) premierePaye[k] = t;
    });
    const parSeance = {};
    V.forEach((v) => { if (v.seance) (parSeance[v.seance] = parSeance[v.seance] || []).push(v); });
    const S = (Array.isArray(seances) ? seances : []).filter((s) => s && s.id && s.debut)
      .slice().sort((a, b) => (b.debut || 0) - (a.debut || 0));
    const out = S.map((s) => rapport(s, parSeance[s.id] || [], premierePaye, ratt));
    const connues = new Set(S.map((s) => s.id));
    return { seances: out, horsSeance: V.filter((v) => !v.seance || !connues.has(v.seance)).length };
  };
const rapport = (s, ventesSeance, premierePaye, ratt) => {
    const essai = !!s.essai;
    // Une séance réelle ignore une vente d'essai ; une séance d'essai ne montre que les siennes.
    const ventes = ventesSeance.filter((v) => !!v.essai === essai);
    const encans = Array.isArray(s.encans) ? s.encans : [];
    const debut = Number(s.debut) || 0, fin = Math.max(Number(s.fin) || 0, debut);
    const dureeMin = Math.max(0, (fin - debut) / 60000);

    // ── Le déroulement ────────────────────────────────────────────────────
    const adjuges = encans.filter((e) => Number(e.adjuge) > 0);
    const sansOffre = encans.filter((e) => !(Number(e.adjuge) > 0) && !(Number(e.offres) > 0) && e.issue !== 'en_cours');
    const remis = encans.filter((e) => e.issue === 'remis');
    const hausses = adjuges.filter((e) => Number(e.depart) > 0).map((e) => Number(e.adjuge) / Number(e.depart) - 1);
    const deroulement = {
      debut, fin, dureeMin: Math.round(dureeMin), articles: encans.length,
      // Les articles DISTINCTS : un article remis en vente puis revendu compte une fois.
      articlesDistincts: new Set(encans.map((e) => (e.produitId || e.nom) + '|' + (e.variante || ''))).size,
      adjuges: adjuges.length, sansOffre: sansOffre.length, remisEnVente: remis.length,
      offres: Number(s.offresRetenues) || 0, offresRefusees: Number(s.offresRefusees) || 0,
      commentaires: Number(s.commentaires) || 0,
      parMinute: dureeMin >= 1 ? Math.round((Number(s.commentaires) || 0) / dureeMin * 10) / 10 : (Number(s.commentaires) || 0),
      parSource: s.parSource || {}, gagneEcrits: Number(s.gagneEcrits) || 0,
      pseudos: Number(s.pseudos) || 0, bloques: Array.isArray(s.bloques) ? s.bloques : [],
      offresParArticle: encans.length ? Math.round(encans.reduce((t, e) => t + (Number(e.offres) || 0), 0) / encans.length * 10) / 10 : 0,
      hausseMoyenne: hausses.length ? Math.round(hausses.reduce((t, h) => t + h, 0) / hausses.length * 1000) / 10 : 0,
    };

    // ── Les ventes et l'argent ────────────────────────────────────────────
    const payees = ventes.filter((v) => v.statut === 'payee');
    const attente = ventes.filter((v) => v.statut === 'attente');
    const perdues = ventes.filter((v) => v.statut === 'expiree' || v.statut === 'annulee');
    const closes = payees.length + perdues.length;
    const argent = {
      ventes: ventes.length, payees: payees.length, attente: attente.length,
      expirees: ventes.filter((v) => v.statut === 'expiree').length, annulees: ventes.filter((v) => v.statut === 'annulee').length,
      adjugeTotal: R2(ventes.reduce((t, v) => t + (Number(v.montant) || 0), 0)),
      adjugePaye: R2(payees.reduce((t, v) => t + (Number(v.montant) || 0), 0)),
      encaisse: R2(payees.reduce((t, v) => t + (Number(v.total) || 0), 0)),
      livraison: R2(payees.reduce((t, v) => t + (Number(v.livraison) || 0), 0)),
      enAttente: R2(attente.reduce((t, v) => t + (Number(v.montant) || 0), 0)),
      // Le taux se calcule sur les ventes TRANCHÉES (payées + perdues) : une vente encore ouverte ne compte ni pour ni contre.
      tauxPaiement: closes ? Math.round(payees.length / closes * 1000) / 10 : null,
      panierMoyen: payees.length ? R2(payees.reduce((t, v) => t + (Number(v.montant) || 0), 0) / payees.length) : 0,
      delaiPaiementMin: (() => {
        const d = payees.filter((v) => v.payeLe && v.cree).map((v) => (v.payeLe - v.cree) / 60);
        return d.length ? Math.round(d.reduce((t, x) => t + x, 0) / d.length) : null;
      })(),
    };

    // ── Les acheteuses ────────────────────────────────────────────────────
    const parPseudo = {};
    ventes.forEach((v) => {
      const k = cle(v.pseudo); if (!k) return;
      const p = parPseudo[k] || (parPseudo[k] = { pseudo: '@' + k, gagnes: 0, payes: 0, montant: 0, attente: 0, perdus: 0 });
      p.gagnes++;
      if (v.statut === 'payee') { p.payes++; p.montant = R2(p.montant + (Number(v.montant) || 0)); }
      else if (v.statut === 'attente') p.attente++;
      else p.perdus++;
    });
    const debutS = Math.floor(debut / 1000);
    const liste = Object.keys(parPseudo).map((k) => {
      const p = parPseudo[k];
      p.habituee = !essai && !!premierePaye[k] && premierePaye[k] < debutS;
      return p;
    }).sort((a, b) => b.montant - a.montant || b.gagnes - a.gagnes);
    const acheteuses = {
      gagnantes: liste.length, nouvelles: liste.filter((p) => !p.habituee).length, habituees: liste.filter((p) => p.habituee).length,
      liste: liste.slice(0, 50), jamaisPaye: liste.filter((p) => !p.payes && p.perdus).map((p) => p.pseudo),
    };

    // ── Le détail des encans, avec la vente de chacun ─────────────────────
    const parEc = {}; ventes.forEach((v) => { if (v.ec) parEc[v.ec] = v; });
    const detail = encans.map((e) => {
      const v = parEc[e.cle];
      return { nom: e.nom || '', variante: e.variante || '', depart: R2(e.depart), adjuge: R2(e.adjuge), pseudo: e.pseudo || '',
        offres: Number(e.offres) || 0, relances: Number(e.relances) || 0, issue: e.issue || '', debut: e.debut || 0,
        vente: v ? { statut: v.statut, total: R2(v.total), commande: v.commande || '' } : null };
    });

    return { id: s.id, essai, debut, fin, deroulement, argent, acheteuses, detail };
  };
const COLONNES = [
    ['Date', (r) => new Date(r.debut).toISOString().slice(0, 10)],
    ['Début', (r) => new Date(r.debut).toISOString().slice(11, 16)],
    ['Durée (min)', (r) => r.deroulement.dureeMin],
    ['Essai', (r) => (r.essai ? 'oui' : 'non')],
    ['Encans', (r) => r.deroulement.articles],
    ['Adjugés', (r) => r.deroulement.adjuges],
    ['Sans offre', (r) => r.deroulement.sansOffre],
    ['Remis en vente', (r) => r.deroulement.remisEnVente],
    ['Offres', (r) => r.deroulement.offres],
    ['Commentaires', (r) => r.deroulement.commentaires],
    ['Commentaires / min', (r) => r.deroulement.parMinute],
    ['Pseudos', (r) => r.deroulement.pseudos],
    ['Ventes', (r) => r.argent.ventes],
    ['Payées', (r) => r.argent.payees],
    ['En attente', (r) => r.argent.attente],
    ['Perdues', (r) => r.argent.expirees + r.argent.annulees],
    ['Adjugé ($)', (r) => r.argent.adjugeTotal],
    ['Encaissé ($)', (r) => r.argent.encaisse],
    ['Taux de paiement (%)', (r) => (r.argent.tauxPaiement == null ? '' : r.argent.tauxPaiement)],
    ['Panier moyen ($)', (r) => r.argent.panierMoyen],
    ['Gagnantes', (r) => r.acheteuses.gagnantes],
    ['Nouvelles', (r) => r.acheteuses.nouvelles],
    ['Habituées', (r) => r.acheteuses.habituees],
  ];
const _cel = (v) => {
    const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v == null ? '' : v);
    return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
const csv = (rapports) => {
    const L = [COLONNES.map((c) => c[0]).join(';')];
    (Array.isArray(rapports) ? rapports : []).forEach((r) => L.push(COLONNES.map((c) => _cel(c[1](r))).join(';')));
    return '﻿' + L.join('\r\n') + '\r\n';
  };
return { COLONNES, calculer, csv };
})();
const Demarque = (() => {
const JOUR = 86400000;
const R2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const _l = (f) => { try { const v = f(); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const _t = (s) => Date.parse(s || '') || 0;
const _droit = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!(Staff.can('promotions:edit') || Staff.can('products:edit'));
const _pad = (n) => (n < 10 ? '0' : '') + n;
const _iso = (t) => { const d = new Date(t); return d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate()); };
const _enPromo = () => {
    const ids = {}, cats = {}; let tout = false;
    const auj = _iso(Date.now());
    _l(() => (typeof Promo !== 'undefined' && Promo.getPromos) ? Promo.getPromos() : []).forEach((p) => {
      if (!p || p.active === false || p.type === 'announcement') return;
      if (p.endDate && String(p.endDate) < auj) return;
      if (p.appliesTo === 'all') tout = true;
      else if (p.appliesTo === 'category') (p.categories || []).forEach((c) => { cats[c] = true; });
      else (p.productIds || []).forEach((id) => { ids[String(id)] = true; });
    });
    return (prod) => tout || !!ids[String(prod.id)] || !!cats[prod.category];
  };
const donnees = () => {
    const maintenant = Date.now();
    const derniere = {}, vendu90 = {};
    _l(() => DB.getOrders()).forEach((o) => {
      if (!o || o.status === 'cancelled' || o.essai) return;
      const t = _t(o.createdAt);
      (o.items || []).forEach((it) => {
        const id = String(it.productId || ''); if (!id) return;
        if (!derniere[id] || t > derniere[id]) derniere[id] = t;
        if (t >= maintenant - 90 * JOUR) vendu90[id] = (vendu90[id] || 0) + (parseInt(it.quantity, 10) || 0);
      });
    });
    const estEnPromo = _enPromo();
    const lignes = [], minces = [];
    let immobilise = 0;
    _l(() => DB.getProducts()).forEach((p) => {
      if (!p || !p.id || p.active === false) return;
      const st = (p.stock && typeof p.stock === 'object') ? p.stock : {};
      const cles = Object.keys(st);
      const stock = cles.reduce((s, k) => s + Math.max(0, Number(st[k]) || 0), 0);
      if (!stock) return;
      const ne = _t(p.createdAt), age = ne ? Math.floor((maintenant - ne) / JOUR) : 365;
      if (age < 45) return;
      const dv = derniere[p.id] || 0;
      const sansVente = Math.floor((maintenant - (dv || ne || (maintenant - 365 * JOUR))) / JOUR);
      const v90 = vendu90[p.id] || 0;
      const ecoul = (v90 + stock) ? v90 / (v90 + stock) : 0;
      const tailles = {}; cles.forEach((k) => { const tl = k.split('-')[0]; if (!(tl in tailles)) tailles[tl] = 0; tailles[tl] += Math.max(0, Number(st[k]) || 0); });
      const nbT = Object.keys(tailles).length, restT = Object.keys(tailles).filter((t) => tailles[t] > 0).length;
      let raison = '', pct = 0;
      if (sansVente >= 180) { raison = 'dort-180'; pct = 40; }
      else if (sansVente >= 90) { raison = 'dort-90'; pct = 25; }
      else if (sansVente >= 60) { raison = 'dort-60'; pct = 15; }
      else if (nbT >= 4 && restT <= 2 && stock <= 3) { raison = 'orphelines'; pct = 20; }
      else if (ecoul < 0.15 && stock >= 5 && age >= 90) { raison = 'lent'; pct = 15; }
      if (!raison) return;
      const prix = Number(p.salePrice || p.price) || 0; if (!(prix > 0)) return;
      const cout = Number(p.acquisitionCost) || 0;
      let plafond = 40, sansCout = !(cout > 0);
      if (!sansCout) plafond = Math.floor((1 - cout * 1.1 / prix) * 100 / 5) * 5;
      const propose = Math.min(pct, plafond);
      const base = { productId: p.id, nom: p.name || '', categorie: p.category || '', image: (Array.isArray(p.images) && p.images[0]) || p.image || '',
        raison, stock, sansVente, vendus90: v90, ecoulement: Math.round(ecoul * 100), prix: R2(prix), cout: R2(cout), sansCout, dejaPromo: estEnPromo(p) };
      if (propose < 10) { minces.push(Object.assign(base, { plafond: Math.max(0, plafond) })); return; }
      const nouveau = R2(prix * (1 - propose / 100));
      immobilise += cout * stock;
      lignes.push(Object.assign(base, { rabais: propose, rabaisVoulu: pct, nouveauPrix: nouveau,
        margeAvant: sansCout ? null : R2(prix - cout), margeApres: sansCout ? null : R2(nouveau - cout),
        valeurStock: R2(cout * stock), revenuSiTout: R2(nouveau * stock) }));
    });
    const rang = { 'dort-180': 0, 'dort-90': 1, 'orphelines': 2, 'dort-60': 3, 'lent': 4 };
    lignes.sort((a, b) => (a.dejaPromo - b.dejaPromo) || rang[a.raison] - rang[b.raison] || b.valeurStock - a.valeurStock);
    const proposables = lignes.filter((l) => !l.dejaPromo);
    return { ok: true, lignes, minces, peutAppliquer: _droit(),
      resume: { pieces: proposables.length, unites: proposables.reduce((s, l) => s + l.stock, 0), immobilise: R2(proposables.reduce((s, l) => s + l.valeurStock, 0)),
        revenu: R2(proposables.reduce((s, l) => s + l.revenuSiTout, 0)), dejaPromo: lignes.length - proposables.length, minces: minces.length } };
  };
const appliquer = async (choix, o) => {
    if (!_droit()) return { ok: false, motif: 'droit' };
    if (typeof Promo === 'undefined' || !Promo._offreEcrire) return { ok: false, motif: 'indisponible' };
    const d = donnees(); const parId = {}; d.lignes.forEach((l) => { if (!l.dejaPromo) parId[l.productId] = l; });
    const jours = Math.max(7, Math.min(60, parseInt((o && o.jours), 10) || 21));
    const groupes = {};
    (Array.isArray(choix) ? choix : []).forEach((c) => {
      const l = parId[String(c && c.productId)]; if (!l) return;
      const r = Math.max(10, Math.min(l.rabais, Math.round((Number(c.rabais) || l.rabais) / 5) * 5));   // jamais plus bas que le plancher
      (groupes[r] = groupes[r] || []).push(l.productId);
    });
    const debut = _iso(Date.now()), fin = _iso(Date.now() + jours * JOUR);
    const faites = [], refus = [];
    // ⚠ UNE PAR UNE, et l'écriture serveur ATTENDUE (res.ecrit) avant de la compter faite : la priorité libre se relit
    // après chaque création (deux promotions ne peuvent pas partager un numéro).
    for (const r of Object.keys(groupes).sort((a, b) => a - b)) {
      const libre = (Promo.prioriteLibre ? Promo.prioriteLibre('') : 5);
      const res = Promo._offreEcrire('', { nom: 'Démarque ' + r + ' % — ' + debut, genre: 'percent', valeur: Number(r), appliqueA: 'products',
        produitsChoisis: groupes[r], priorite: libre, actif: true, debut, fin, bandeauAffiche: false });
      const ok = res && res.ok !== false && (res.ecrit ? await res.ecrit : true);
      if (ok) faites.push({ rabais: Number(r), produits: groupes[r].length });
      else refus.push({ rabais: Number(r), motif: (res && res.ok === false && res.motif) || 'nuage' });
    }
    try { if (faites.length && typeof Staff !== 'undefined' && Staff.addLog) Staff.addLog('demarque', faites.map((f) => f.produits + ' produit(s) à ' + f.rabais + ' %').join(', ') + ' — jusqu’au ' + fin); } catch (e) {}
    return { ok: faites.length > 0 || !refus.length, faites, refus, fin };
  };
return { _droit, appliquer, donnees };
})();
const Compta = (() => {
const _taxeNonRecup = (e) => {
    try { const c = (typeof Expenses !== 'undefined' && Expenses.CAT_MAP) ? Expenses.CAT_MAP[e.category] : null; return !!(c && c.taxes === false); }
    catch (x) { return false; }
  };
const rabaisDe = (o) => {
    if (!o) return 0;
    const d = parseFloat(o.discount);
    if (isFinite(d) && d !== 0) return d;
    /* ⚠ LE REPLI SERT AUX VIEILLES COMMANDES, PAS AUX NEUVES. Une commande
       d'avant le champ `discount` peut ne porter que le détail. On ne
       l'additionne QUE dans ce cas — jamais en même temps que `discount`, ce
       qui reproduirait exactement le défaut qu'on vient de corriger. */
    return (parseFloat(o.couponDiscount) || 0) + (parseFloat(o.autoDiscount) || 0);
  };
const venteNetteDe = (o) => (parseFloat(o && o.subtotal) || 0) - rabaisDe(o);
const _n    = (v) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
const _r2   = (v) => Math.round((_n(v) + Number.EPSILON) * 100) / 100;
const _an   = (iso) => String(iso || '').slice(0, 4);
const _mois = (iso) => { const m = parseInt(String(iso || '').slice(5, 7), 10); return (m >= 1 && m <= 12) ? m : 0; };
const _z12  = () => [0,0,0,0,0,0,0,0,0,0,0,0];
const estVente = (o) => !!o && o.status !== 'cancelled';
const resultatCoeur = (donnees) => {
    const d = donnees || {};
    /* ⚠ ON JETTE LES ENTRÉES VIDES AVANT DE COMPTER, et ce n'est pas de la
       prudence décorative : le banc a fait tomber tout le rapport avec UN seul
       `null` dans la liste des remboursements. Une exception ici ne vide pas la
       ligne fautive — elle vide l'écran entier, et l'utilisateur voit « Erreur
       inattendue » là où il attendait ses chiffres de l'année. Une donnée sale
       doit coûter sa propre ligne, jamais le rapport. */
    const commandes = (d.commandes || []).filter(estVente);
    const rembours  = (d.remboursements || []).filter(Boolean);
    const depenses  = (d.depenses || []).filter(Boolean);
    const couts     = d.coutParProduit || {};

    // ── 1. REVENUS ─────────────────────────────────────────────────────────
    let ventesBrutes = 0, rabais = 0, livraison = 0;
    commandes.forEach(o => {
      ventesBrutes += _n(o.subtotal);
      rabais       += rabaisDe(o);
      livraison    += _n(o.shippingCost);
    });

    /* ⚠⚠ LES RETOURS SE DÉDUISENT DU REVENU, ET C'EST NEUF. Le T2125 et le
       TP-80 actuels ne les soustraient NULLE PART : ils lisent les commandes et
       ignorent la table des remboursements. Une année avec beaucoup de retours
       y apparaît donc plus rentable qu'elle ne l'a été — et c'est le genre
       d'erreur qui se paie à la vérification, pas à la lecture.
       ⚠ On prend `subtotal` (marchandise, hors taxes) et `shippingRefund`
       séparément : les taxes remboursées ne sont pas une charge, elles
       retournent au fisc et se règlent dans la remise TPS/TVQ. */
    let retoursMarchandise = 0, retoursLivraison = 0;
    rembours.forEach(r => {
      retoursMarchandise += _n(r.subtotal);
      retoursLivraison   += _n(r.shippingRefund);
    });

    const ventesNettes = ventesBrutes - rabais - retoursMarchandise;
    const revenuTotal  = ventesNettes + livraison - retoursLivraison;

    // ── 2. COÛT DES MARCHANDISES VENDUES ───────────────────────────────────
    /* ⚠⚠ CALCULÉ SUR LES UNITÉS RÉELLEMENT VENDUES, PAS PAR L'INVENTAIRE. La
       méthode fiscale (stock d'ouverture + achats − stock de clôture) suppose
       un inventaire compté à deux dates ; le T2125 actuel laisse d'ailleurs la
       ligne 8519 en blanc, « À calculer ». Ici on multiplie chaque article
       vendu par son coût d'acquisition : c'est la seule méthode qui donne une
       MARGE PAR MOIS, et la marge par mois est ce qu'il a demandé.

       ⚠ ET ON COMPTE CE QU'ON NE SAIT PAS. Un produit sans `acquisitionCost`
       n'a pas un coût de zéro : il a un coût INCONNU, et le traiter comme zéro
       gonfle la marge en silence. On recense donc les unités sans coût pour que
       l'écran puisse dire « marge incomplète : 14 unités sans coût connu »
       plutôt que d'afficher un beau chiffre faux. */
    let coutMarchandises = 0, unitesVendues = 0, unitesSansCout = 0;
    const sansCoutNoms = new Set();
    const _passerItems = (items, signe) => {
      (items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        unitesVendues += signe * q;
        if (c === undefined || c === null || !isFinite(parseFloat(c))) {
          if (signe > 0) { unitesSansCout += q; sansCoutNoms.add(String(it.name || it.productId || '?')); }
          return;
        }
        coutMarchandises += signe * q * _n(c);
      });
    };
    commandes.forEach(o => _passerItems(o.items, +1));
    /* ⚠ LA MARCHANDISE RENDUE RETIRE SON COÛT. Sans ça, une commande retournée
       laisserait son coût dans les charges alors que l'article est revenu sur
       la tablette : la marge de l'année baisserait pour une vente qui n'a pas
       eu lieu. */
    rembours.forEach(r => _passerItems(r.items, -1));

    // ── 3. CHARGES ─────────────────────────────────────────────────────────
    /* ⚠⚠ « ACHATS DE MARCHANDISE » EST ÉCARTÉ DES CHARGES, ET C'EST VOULU.
       La catégorie `stock` des Dépenses sert à remplir la ligne 8320 du T2125,
       qui fait partie du COÛT DES MARCHANDISES, pas des dépenses d'exploitation.
       Comme le coût des marchandises est déjà calculé ci-dessus par les unités
       vendues, additionner les deux compterait la même marchandise deux fois —
       une fois à l'achat, une fois à la vente. Elle est donc sortie des charges
       et rendue À PART (`achatsMarchandise`), pour que l'écran puisse la
       montrer sans la faire entrer dans le résultat. */
    const CAT_STOCK = 'stock';
    const parCategorie = {};
    const depensesMois = _z12();
    let depensesExploitation = 0, achatsMarchandise = 0, tpsPayee = 0, tvqPayee = 0;
    /* ⚠ MÊME RÈGLE QUE LE GRAND LIVRE (2026-10-11, phase C) : seule la part ADMISSIBLE de la taxe se récupère
       (Expenses.tpsAdmissible / tvqAdmissible : repas 50 %, part d'affaires, usage mixte, catégorie sans taxe
       récupérable) ; le reste fait partie du coût. Sans cela, le résultat et le grand livre divergeraient. */
    const _adm = (e) => {
      try {
        if (typeof Expenses !== 'undefined' && Expenses.tpsAdmissible && Expenses.tvqAdmissible) {
          return [Math.min(_n(e.tps), _n(Expenses.tpsAdmissible(e))), Math.min(_n(e.tvq), _n(Expenses.tvqAdmissible(e)))];
        }
      } catch (x) {}
      return _taxeNonRecup(e) ? [0, 0] : [_n(e.tps), _n(e.tvq)];
    };
    depenses.forEach(e => {
      const m = _mois(e.date);
      const [aTps, aTvq] = _adm(e);
      const montant = _n(e.amount) + (_n(e.tps) - aTps) + (_n(e.tvq) - aTvq);
      tpsPayee += aTps; tvqPayee += aTvq;
      if (e.category === CAT_STOCK) { achatsMarchandise += montant; return; }
      depensesExploitation += montant;
      parCategorie[e.category || 'autre'] = (parCategorie[e.category || 'autre'] || 0) + montant;
      if (m) depensesMois[m - 1] += montant;
    });

    const fraisPaiement = _n(d.fraisPaiement);
    const chargesTotal  = depensesExploitation + fraisPaiement;

    // ── 4. RÉSULTAT ────────────────────────────────────────────────────────
    const margeBrute  = revenuTotal - coutMarchandises;
    const resultatNet = margeBrute - chargesTotal;

    // ── 5. LA RÉPARTITION PAR MOIS ─────────────────────────────────────────
    /* Douze cases, toujours douze, même sur une année vide : un tableau qui
       change de longueur selon les données oblige chaque lecteur à se défendre,
       et un seul oubli dessine un graphique décalé d'un mois. */
    const revenuMois = _z12(), coutMois = _z12(), venteMois = _z12();
    const nbMois = _z12();
    commandes.forEach(o => {
      const m = _mois(o.createdAt); if (!m) return;
      venteMois[m - 1]  += venteNetteDe(o);
      revenuMois[m - 1] += venteNetteDe(o) + _n(o.shippingCost);
      nbMois[m - 1]     += 1;
      (o.items || []).forEach(it => {
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        coutMois[m - 1] += (_n(it.quantity) || 0) * _n(c);
      });
    });
    rembours.forEach(r => {
      const m = _mois(r.createdAt); if (!m) return;
      venteMois[m - 1]  -= _n(r.subtotal);
      revenuMois[m - 1] -= _n(r.subtotal) + _n(r.shippingRefund);
      (r.items || []).forEach(it => {
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        coutMois[m - 1] -= (_n(it.quantity) || 0) * _n(c);
      });
    });

    const mois = [];
    for (let i = 0; i < 12; i++) {
      mois.push({
        mois: i + 1,
        commandes: nbMois[i],
        ventesNettes: _r2(venteMois[i]),
        revenu: _r2(revenuMois[i]),
        coutMarchandises: _r2(coutMois[i]),
        margeBrute: _r2(revenuMois[i] - coutMois[i]),
        depenses: _r2(depensesMois[i]),
        resultat: _r2(revenuMois[i] - coutMois[i] - depensesMois[i]),
      });
    }

    return {
      annee: d.annee || null,
      nbCommandes: commandes.length,
      nbRemboursements: rembours.length,
      // Revenus
      ventesBrutes: _r2(ventesBrutes),
      rabais: _r2(rabais),
      retoursMarchandise: _r2(retoursMarchandise),
      ventesNettes: _r2(ventesNettes),
      livraison: _r2(livraison),
      retoursLivraison: _r2(retoursLivraison),
      revenuTotal: _r2(revenuTotal),
      // Coût des marchandises
      coutMarchandises: _r2(coutMarchandises),
      unitesVendues,
      unitesSansCout,
      produitsSansCout: [...sansCoutNoms].sort(),
      coutComplet: unitesSansCout === 0,
      margeBrute: _r2(margeBrute),
      margePct: revenuTotal > 0 ? _r2((margeBrute / revenuTotal) * 100) : null,
      // Charges
      depensesParCategorie: parCategorie,
      depensesExploitation: _r2(depensesExploitation),
      achatsMarchandise: _r2(achatsMarchandise),
      fraisPaiement: _r2(fraisPaiement),
      chargesTotal: _r2(chargesTotal),
      // Résultat
      resultatNet: _r2(resultatNet),
      // Taxes payées sur les achats (crédits) — pour la remise, pas pour le résultat
      tpsPayee: _r2(tpsPayee),
      tvqPayee: _r2(tvqPayee),
      mois,
    };
  };
const _coutParProduit = () => {
    const out = {};
    if (typeof DB === 'undefined' || !DB.getProducts) return out;
    DB.getProducts().forEach(p => {
      const c = parseFloat(p.acquisitionCost);
      if (isFinite(c) && c > 0) out[p.id] = c;
    });
    return out;
  };
const _assiette = (annee) => {
    const an = String(annee);
    const commandes = (typeof DB !== 'undefined' && DB.getOrders)
      ? DB.getOrders().filter(o => _an(o.createdAt) === an) : [];
    const remboursements = (typeof DB !== 'undefined' && DB.getRefunds)
      ? DB.getRefunds().filter(r => _an(r.createdAt) === an) : [];
    const depenses = (typeof Expenses !== 'undefined' && Expenses.getExpensesByYear)
      ? Expenses.getExpensesByYear(an) : [];
    /* ⚠ LES FRAIS D'ENCAISSEMENT VIENNENT D'UN CACHE, ET PEUVENT MANQUER.
       `getSquareSummary` rend `null` quand rien n'a été rapatrié pour l'année :
       ce n'est PAS zéro frais, c'est « on ne sait pas ». On le dit au lieu de
       poser 0, sinon le résultat net paraît meilleur qu'il n'est. */
    const sq = (typeof Payments !== 'undefined' && Payments.getSquareSummary)
      ? Payments.getSquareSummary(+annee) : null;
    return {
      annee: +annee, commandes, remboursements, depenses,
      coutParProduit: _coutParProduit(),
      fraisPaiement: sq ? sq.fees : 0,
      fraisConnus: !!sq,
    };
  };
const resultat = (annee) => {
    const a = _assiette(annee);
    const r = resultatCoeur(a);
    r.fraisConnus = a.fraisConnus;
    return r;
  };
return { rabaisDe, venteNetteDe, estVente, resultatCoeur };
})();
const Billing = (() => {
const fmt = n => `${parseFloat(n||0).toFixed(2)} $`;
const _getBrandInfo = () => {
    let fc = {}; try { fc = JSON.parse(localStorage.getItem('elg_footer_cfg')||'{}'); } catch {}
    return {
      name:    localStorage.getItem('elg_brand_name')      || 'SANDRIZA',
      logo:    (_isEN() ? (localStorage.getItem('elg_logo_transparent_en') || localStorage.getItem('elg_logo_store_en')) : null) || localStorage.getItem('elg_logo_transparent') || localStorage.getItem('elg_logo_store') || '',
      address: fc.address || '1020, rue Bouvier, bureau 400, Québec (Québec) G2K 0K9, Canada',
      email:   fc.email   || '',
      tps:     fc.tps     || '',
      tvq:     fc.tvq     || '',
    };
  };
const _isEN = () => typeof Lang !== 'undefined' && Lang.isEN();
const _statementCourriel = (userId, en) => {
    const user = DB.getUserById(userId);
    if (!user) return '';
    const L = (fr, an) => (en ? an : fr);
    const e = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const m = (n) => { const v = parseFloat(n || 0); const t = v.toLocaleString(en ? 'en-CA' : 'fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return en ? '$' + t : t + ' $'; };
    const d = (x) => x ? new Date(x).toLocaleDateString(en ? 'en-CA' : 'fr-CA', { year: 'numeric', month: 'short', day: 'numeric' }) : '—';
    const F = 'font-family:Arial,Helvetica,sans-serif;';
    const th = (t, droite) => '<td style="' + F + 'padding:9px 10px;background:#1C2541;color:#ffffff;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase' + (droite ? ';text-align:right' : '') + '">' + t + '</td>';
    const td = (t, droite, extra) => '<td style="' + F + 'padding:9px 10px;border-bottom:1px solid #EFE8DD;font-size:13px;color:#33384A' + (droite ? ';text-align:right;white-space:nowrap' : '') + (extra || '') + '">' + t + '</td>';
    const estPayee = (i) => i.status === 'paid' || i.status === 'demo';
    const invoices = DB.getInvoicesByUser(userId).filter((i) => !i.archived || true).sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt));
    const totalBilled = invoices.filter((i) => i.status !== 'cancelled').reduce((t, i) => t + (+i.total || 0), 0);
    const totalPaid = invoices.filter(estPayee).reduce((t, i) => t + (+i.total || 0), 0);
    const balance = invoices.filter((i) => i.status === 'unpaid' || i.status === 'overdue').reduce((t, i) => t + (+i.total || 0), 0);
    const refunds = DB.getRefundsByUser(userId) || [];
    const now = new Date();
    const credits = (DB.getStoreCreditsByUser(userId) || []).filter((c) => c.remaining > 0.005 && (!c.expiresAt || new Date(c.expiresAt) > now));
    const totalCredits = credits.reduce((t, c) => t + (+c.remaining || 0), 0);
    const totalRefunded = refunds.reduce((t, x) => t + (+x.total || 0), 0);
    const b = _getBrandInfo();
    const puce = (i) => {
      const retard = i.status === 'unpaid' && new Date(i.dueDate) < now;
      const [lib, c, f] = estPayee(i) ? [L('Payée', 'Paid'), '#2F6B47', '#E6F2EA'] : (retard || i.status === 'overdue') ? [L('En retard', 'Overdue'), '#9B2335', '#FBE9EC']
        : i.status === 'cancelled' ? [L('Annulée', 'Cancelled'), '#6B7080', '#EEF0F4'] : [L('À payer', 'Due'), '#8A5A00', '#FDF3E1'];
      return '<span style="display:inline-block;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;color:' + c + ';background:' + f + '">' + lib + '</span>';
    };
    const tuile = (lib, val, coul) => '<td width="25%" style="' + F + 'padding:12px 8px;background:#F6F1EA;border-radius:8px;text-align:center;vertical-align:top">'
      + '<div style="font-family:Georgia,serif;font-size:19px;font-weight:700;color:' + (coul || '#1C2541') + '">' + val + '</div>'
      + '<div style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#6B7080;margin-top:4px">' + lib + '</div></td>';
    let h = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 18px"><tr>'
      + '<td style="' + F + 'vertical-align:top"><div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#9B2335;font-weight:700">' + L('État de compte', 'Account statement') + '</div>'
      + '<div style="font-family:Georgia,serif;font-size:20px;color:#1C2541;margin-top:4px">' + e(((user.firstName || '') + ' ' + (user.lastName || '')).trim()) + '</div>'
      + '<div style="font-size:13px;color:#6B7080">' + e(user.email || '') + '</div></td>'
      + '<td style="' + F + 'vertical-align:top;text-align:right;font-size:13px;color:#6B7080">' + L('Au', 'As of') + ' ' + e(d(now)) + '<br>' + e(b.name || '') + '</td></tr></table>';
    h += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;border-spacing:6px 0;margin:0 -6px 20px"><tr>'
      + tuile(L('Facturé', 'Billed'), m(totalBilled)) + tuile(L('Payé', 'Paid'), m(totalPaid), '#2F6B47')
      + tuile(L('Remboursé', 'Refunded'), m(totalRefunded)) + tuile(L('Crédit disponible', 'Available credit'), m(totalCredits), '#2F6B47') + '</tr></table>';
    h += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 18px;border:1px solid #EFE8DD">'
      + '<tr>' + th(L('Facture', 'Invoice')) + th(L('Date', 'Date')) + th(L('Montant', 'Amount'), true) + th(L('Statut', 'Status'), true) + '</tr>'
      + (invoices.length ? invoices.map((i) => '<tr>' + td('<strong style="color:#1C2541">' + e(i.invoiceNumber) + '</strong>' + (i.orderNumber ? '<div style="font-size:11px;color:#6B7080">' + L('Commande', 'Order') + ' ' + e(i.orderNumber) + '</div>' : ''))
          + td(e(d(i.issuedAt))) + td(m(i.total), true, ';font-weight:700;color:#1C2541') + td(puce(i), true) + '</tr>').join('')
        : '<tr>' + td(L('Aucune facture', 'No invoice'), false, ';color:#6B7080') + td('') + td('') + td('') + '</tr>')
      + '</table>';
    if (credits.length) {
      h += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 18px;border:1px solid #EFE8DD">'
        + '<tr>' + th(L('Crédit boutique', 'Store credit')) + th(L('Émis le', 'Issued')) + th(L('Solde', 'Balance'), true) + '</tr>'
        + credits.map((c) => '<tr>' + td('<span style="font-family:Consolas,monospace">' + e(c.creditNumber || '') + '</span>') + td(e(d(c.createdAt))) + td(m(c.remaining), true, ';font-weight:700;color:#2F6B47') + '</tr>').join('')
        + '</table>';
    }
    if (refunds.length) {
      h += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 18px;border:1px solid #EFE8DD">'
        + '<tr>' + th(L('Remboursement', 'Refund')) + th(L('Date', 'Date')) + th(L('Montant', 'Amount'), true) + '</tr>'
        + refunds.map((x) => '<tr>' + td(e(x.refundNumber || '')) + td(e(d(x.createdAt))) + td('−' + m(x.total), true, ';color:#8A5A00') + '</tr>').join('')
        + '</table>';
    }
    h += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse"><tr>'
      + '<td style="' + F + 'padding:14px 16px;background:' + (balance > 0 ? '#FBE9EC' : '#E6F2EA') + ';border-radius:8px;font-size:14px;font-weight:700;color:' + (balance > 0 ? '#9B2335' : '#2F6B47') + '">'
      + (balance > 0 ? L('Solde à régler', 'Balance due') : L('Votre compte est à jour', 'Your account is up to date')) + '</td>'
      + '<td style="' + F + 'padding:14px 16px;background:' + (balance > 0 ? '#FBE9EC' : '#E6F2EA') + ';border-radius:8px;text-align:right;font-family:Georgia,serif;font-size:22px;font-weight:700;color:' + (balance > 0 ? '#9B2335' : '#2F6B47') + '">' + m(balance) + '</td></tr></table>';
    return h;
  };
const _statementCorps = (userId, en) => {
    const user = DB.getUserById(userId);
    if (!user) return null;
    const L = (fr, an) => (en ? an : fr);
    const dt = (x) => (x === undefined ? new Date() : new Date(x)).toLocaleDateString(en ? 'en-CA' : 'fr-CA');
    const invoices = DB.getInvoicesByUser(userId).sort((a,b)=>new Date(a.issuedAt)-new Date(b.issuedAt));
    const totalBilled = invoices.filter(i=>i.status!=='cancelled').reduce((s,i)=>s+i.total,0);
    /* ⚠ UNE COMMANDE DÉMO EST PAYÉE. L'écran Facturation la comptait déjà dans
       « Encaissé » ; l'état de compte, lui, ne comptait que `paid` — les deux
       annonçaient donc des chiffres différents pour le même client, et la démo
       gonflait le solde dû d'un montant que personne ne doit (2026-08-09).
       Une seule définition, ici : `_estPayee`. */
    const _estPayee = (i) => i.status === 'paid' || i.status === 'demo';
    const totalPaid = invoices.filter(_estPayee).reduce((s,i)=>s+i.total,0);
    const balance = invoices.filter(i=>i.status==='unpaid'||i.status==='overdue').reduce((s,i)=>s+i.total,0);
    const refunds = DB.getRefundsByUser(userId);
    const credits = DB.getStoreCreditsByUser(userId);
    const now = new Date();
    // Un crédit sans date d'expiration (la règle : il n'expire jamais) est ACTIF — il était écarté.
    const activeCredits = credits.filter(c => c.remaining > 0.005 && (!c.expiresAt || new Date(c.expiresAt) > now));
    const totalCredits = activeCredits.reduce((s,c) => s + c.remaining, 0);
    const totalRefunded = refunds.reduce((s,r) => s + r.total, 0);
    const html = `
    <div class="statement-doc">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;margin-bottom:2rem;border-bottom:2px solid #111"><tr>
        <td valign="top" style="padding:0 0 1.5rem">${(()=>{ const b=_getBrandInfo(); return (b.logo?`<img src="${b.logo}" alt="${b.name}" style="max-height:96px;max-width:320px;object-fit:contain;display:block;margin-bottom:0.5rem">`:`<div style="font-family:'Playfair Display',Georgia,serif;font-size:2.7rem;font-weight:700;letter-spacing:0.1em">${b.name}</div>`) + `<div style="font-size:0.8rem;color:#686868;margin-top:0.4rem">${b.address}</div>`; })()}</td>
        <td valign="top" align="right" style="text-align:right;padding:0 0 1.5rem"><div style="font-size:1.3rem;font-weight:700;color:#896237">${L('ÉTAT DE COMPTE','ACCOUNT STATEMENT')}</div>
        <div style="font-size:0.85rem;color:#686868;margin-top:0.25rem">${L('Au','As of')} ${dt()}</div></td>
      </tr></table>
      <div><div style="font-size:0.7rem;text-transform:uppercase;letter-spacing:0.1em;color:var(--c-text-muted,#686868);margin-bottom:0.4rem">${L('CLIENT','CUSTOMER')}</div>
      <div style="font-weight:600">${user.firstName} ${user.lastName}</div>
      <div style="font-size:0.875rem;color:#666">${user.email}</div></div>
      <div style="display:grid;grid-template-columns:repeat(${totalCredits>0?4:3},1fr);gap:1rem;margin:1.5rem 0">
        <div style="background:#f8f6f3;padding:1rem;border-radius:6px"><div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--c-text-muted,#686868);margin-bottom:0.25rem">${L('Total facturé','Total billed')}</div><div style="font-size:1.3rem;font-weight:700">${fmt(totalBilled)}</div></div>
        <div style="background:#f0fdf4;padding:1rem;border-radius:6px"><div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--c-text-muted,#686868);margin-bottom:0.25rem">${L('Payé','Paid')}</div><div style="font-size:1.3rem;font-weight:700;color:#166534">${fmt(totalPaid)}</div></div>
        ${totalRefunded>0?`<div style="background:#fffbeb;padding:1rem;border-radius:6px;border:1px solid #f59e0b"><div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.08em;color:#92400e;margin-bottom:0.25rem">${L('Remboursé','Refunded')}</div><div style="font-size:1.3rem;font-weight:700;color:#92400e">−${fmt(totalRefunded)}</div></div>`:''}
        ${totalCredits>0?`<div style="background:#ecfdf5;padding:1rem;border-radius:6px;border:2px solid #10b981"><div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.08em;color:#065f46;margin-bottom:0.25rem">💳 ${L('Crédit disponible','Available credit')}</div><div style="font-size:1.3rem;font-weight:700;color:#065f46">${fmt(totalCredits)}</div><div style="font-size:0.68rem;color:#065f46">${L('Utilisable en boutique','Usable in store')}</div></div>`:''}
        <div style="background:${balance>0?'#fef2f2':'#f0fdf4'};padding:1rem;border-radius:6px"><div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.08em;color:var(--c-text-muted,#686868);margin-bottom:0.25rem">${L('Solde dû','Balance due')}</div><div style="font-size:1.3rem;font-weight:700;color:${balance>0?'#991b1b':'#166534'}">${fmt(balance)}</div></div>
      </div>
      ${activeCredits.length>0?`
      <div style="background:#ecfdf5;border:1px solid #10b981;border-radius:6px;padding:1rem;margin-bottom:1.5rem">
        <div style="font-weight:700;margin-bottom:0.6rem;color:#065f46">💳 ${L('Crédits boutique disponibles','Available store credits')}</div>
        <table style="width:100%;border-collapse:collapse;font-size:0.82rem">
          <thead><tr style="color:#065f46"><th style="text-align:left;padding:0.2rem 0.5rem">${L('N° crédit','Credit no.')}</th><th style="text-align:left;padding:0.2rem 0.5rem">${L('Commande d\'origine','Original order')}</th><th style="text-align:left;padding:0.2rem 0.5rem">${L('Expire le','Expires')}</th><th style="text-align:right;padding:0.2rem 0.5rem">${L('Solde','Balance')}</th></tr></thead>
          <tbody>${activeCredits.map(c=>`<tr>
            <td style="padding:0.2rem 0.5rem;font-family:monospace">${c.creditNumber}</td>
            <td style="padding:0.2rem 0.5rem;color:#666">${c.orderNumber||'—'}</td>
            <td style="padding:0.2rem 0.5rem;color:#666">${c.expiresAt ? dt(c.expiresAt) : L('Jamais','Never')}</td>
            <td style="padding:0.2rem 0.5rem;text-align:right;font-weight:700;color:#065f46">${fmt(c.remaining)}</td>
          </tr>`).join('')}</tbody>
        </table>
      </div>`:''}
      <table style="width:100%;border-collapse:collapse;margin-bottom:1.5rem;font-size:0.875rem">
        <thead><tr style="background:#111;color:white"><th style="padding:0.75rem 1rem;text-align:left">${L('Facture','Invoice')}</th><th style="padding:0.75rem 1rem;text-align:left">${L('Commande','Order')}</th><th style="padding:0.75rem 1rem;text-align:left">${L('Date','Date')}</th><th style="padding:0.75rem 1rem;text-align:left">${L('Échéance','Due')}</th><th style="padding:0.75rem 1rem;text-align:right">${L('Montant','Amount')}</th><th style="padding:0.75rem 1rem;text-align:center">${L('Statut','Status')}</th></tr></thead>
        <tbody>${invoices.map((inv,i) => `<tr style="background:${i%2===0?'#fff':'#f8f6f3'}"><td style="padding:0.7rem 1rem">${inv.invoiceNumber}</td><td style="padding:0.7rem 1rem;color:var(--c-text-muted,#686868)">${inv.orderNumber||'—'}</td><td style="padding:0.7rem 1rem">${dt(inv.issuedAt)}</td><td style="padding:0.7rem 1rem;color:${new Date(inv.dueDate)<new Date()&&inv.status==='unpaid'?'#dc2626':'inherit'}">${dt(inv.dueDate)}</td><td style="padding:0.7rem 1rem;text-align:right;font-weight:600">${fmt(inv.total)}</td><td style="padding:0.7rem 1rem;text-align:center"><span style="display:inline-block;padding:0.24rem 0.7rem;border-radius:999px;font-size:0.76rem;font-weight:700;white-space:nowrap;background:${_estPayee(inv)?'#dcfce7':inv.status==='overdue'?'#fee2e2':inv.status==='cancelled'?'#f1f5f9':'#fef3c7'};color:${_estPayee(inv)?'#166534':inv.status==='overdue'?'#991b1b':inv.status==='cancelled'?'#64748b':'#92400e'};border:1px solid ${_estPayee(inv)?'#86efac':inv.status==='overdue'?'#fca5a5':inv.status==='cancelled'?'#cbd5e1':'#fcd34d'}">${inv.status==='demo'?L('✓ Payée (démo)','✓ Paid (demo)'):inv.status==='paid'?L('✓ Payée','✓ Paid'):inv.status==='overdue'?L('⚠ En retard','⚠ Overdue'):inv.status==='cancelled'?L('Annulée','Cancelled'):L('○ Non payée','○ Unpaid')}</span>${_estPayee(inv)&&inv.paidAt?`<div style="font-size:0.68rem;color:#166534;margin-top:0.2rem">${L('le','on')} ${dt(inv.paidAt)}</div>`:''}</td></tr>`).join('')}</tbody>
      </table>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;border-top:2px solid #111"><tr>
        <td style="padding-top:1rem;font-size:0.85rem;color:#686868">${L('Ce document est émis à titre informatif.','This document is issued for information purposes.')}</td>
        <td align="right" style="padding-top:1rem;text-align:right;font-size:1.1rem;font-weight:700;white-space:nowrap">${L('Solde :','Balance:')} <span style="color:${balance>0?'#dc2626':'#166534'}">${fmt(balance)}</span></td>
      </tr></table>
    </div>`;
    return { user, html, balance, totalBilled, totalPaid };
  };
const _statementPourPdf = (corps) => '<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8">'
    + '<title>État de compte</title><style>'
    + '@page{size:letter;margin:0}'
    + '*{box-sizing:border-box;margin:0;padding:0}'
    + 'body{font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;'
    + 'padding:0;background:#fff;color:#111;font-size:12.5px}'
    + 'table{border-collapse:collapse;width:100%}'
    + '</style></head><body>' + corps + '</body></html>';
const emailStatement = async (userId, adresse) => {
    const _esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const doc = _statementCorps(userId);
    if (!doc) throw new Error('client introuvable');
    const user = doc.user;
    const to = String(adresse || user.email || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw new Error('aucune adresse courriel valide');
    if (typeof Newsletter === 'undefined' || !Newsletter.apiSend) throw new Error('module d’envoi absent');

    const cfg = Newsletter.getCfg ? Newsletter.getCfg() : {};
    const fromE = cfg.fromEmailTransactional || cfg.fromEmail;
    const fromN = cfg.fromNameTransactional || cfg.fromName || (localStorage.getItem('elg_brand_name') || 'SANDRIZA');
    if (!fromE) throw new Error('expéditeur non configuré');

    /* ⚠ LE DOCUMENT PART EN PIÈCE JOINTE, PAS DANS LE CORPS DU MESSAGE.
       Recopié dans le courriel, l'état de compte se déforme d'une messagerie à
       l'autre, s'imprime mal et ne se conserve pas — la cliente reçoit une page
       web, pas un document. En PDF, c'est une pièce qu'elle garde, imprime et
       transmet telle quelle (demandé le 2026-08-09).
       Le PDF est fabriqué par l'application (fenêtre cachée → printToPDF). Au
       navigateur, cette voie n'existe pas : on retombe alors sur le document
       dans le corps, plutôt que de n'envoyer qu'un message qui annonce une
       pièce jointe absente. */
    let piece = null;
    try {
      const d = (typeof window !== 'undefined') ? window.sandrizaDesktop : null;
      if (d && d.docPdf) {
        const r = await d.docPdf(_statementPourPdf(doc.html), {});
        if (r && r.ok && r.base64) {
          const jour = new Date().toISOString().slice(0, 10);
          piece = [{ filename: 'etat-de-compte-' + jour + '.pdf', content: r.base64 }];
        }
      }
    } catch (e) { piece = null; }

    // La ligne de solde existe dans les DEUX langues (l'anglais l'omettait), et le document n'est
    // joint qu'UNE fois, après les deux textes (il était répété dans chaque langue) — 2026-10-06.
    const soldeEN = doc.balance > 0
      ? '<p style="color:#991b1b;font-size:14px;line-height:1.7;margin:0 0 16px">Balance due: <strong>' + fmt(doc.balance) + '</strong>.</p>'
      : '<p style="color:#166534;font-size:14px;line-height:1.7;margin:0 0 16px">Your account is up to date — no balance due.</p>';
    const solde = doc.balance > 0
      ? '<p style="color:#991b1b;font-size:14px;line-height:1.7;margin:0 0 16px">Solde à régler : <strong>' + fmt(doc.balance) + '</strong>.</p>'
      : '<p style="color:#166534;font-size:14px;line-height:1.7;margin:0 0 16px">Votre compte est à jour — aucun solde à régler.</p>';

    const corpsFR = piece
      ? '<p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 16px">Vous trouverez votre état de compte en <strong>pièce jointe</strong> (PDF), à consulter et à conserver.</p>'
      : '<p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 16px">Voici le relevé de votre compte, à conserver.</p>';
    const corpsEN = piece
      ? '<p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 16px">Your account statement is <strong>attached</strong> as a PDF — please review it and keep it for your records.</p>'
      : '<p style="color:#555;font-size:14px;line-height:1.7;margin:0 0 16px">Here is your account statement — please keep it for your records.</p>';
    // Le document du COURRIEL (tableaux), dans la langue du client — aussi quand le PDF est joint :
    // le client voit l'essentiel sans ouvrir la pièce jointe.
    const docFR = _statementCourriel(userId, (user.preferredLang || 'fr') === 'en');

    const bodyFR = '<h2 style="font-family:Georgia,serif;font-size:20px;color:#1C2541;margin:0 0 12px">Votre état de compte</h2>'
      + corpsFR + solde
      + '<p style="color:#776654;font-size:12.5px;line-height:1.7;margin:18px 0 0">Une question sur ce relevé ? Répondez à ce courriel, nous vous répondrons.</p>';
    const bodyEN = '<h2 style="font-family:Georgia,serif;font-size:20px;color:#1C2541;margin:0 0 12px">Your account statement</h2>'
      + corpsEN + soldeEN
      + '<p style="color:#776654;font-size:12.5px;line-height:1.7;margin:18px 0 0">Any question about this statement? Just reply to this email.</p>';
    const body = (Newsletter.bilingualHtmlLang
      ? Newsletter.bilingualHtmlLang(bodyFR, bodyEN, user.preferredLang || 'fr') : bodyFR) + (docFR ? '<div style="margin-top:24px">' + docFR + '</div>' : '');
    const html = Newsletter._wrap ? Newsletter._wrap(body, null, 'invoice') : body;
    const subj = Newsletter.bilingualSubjectLang
      ? Newsletter.bilingualSubjectLang('Votre état de compte', 'Your account statement', user.preferredLang || 'fr')
      : 'Votre état de compte';

    await Newsletter.apiSend(to, subj, html, fromN + ' <' + fromE + '>', piece);
    try {
      if (typeof Staff !== 'undefined' && Staff.addLog) {
        Staff.addLog('action', 'État de compte de ' + _esc(user.firstName + ' ' + user.lastName)
          + ' envoyé par courriel à ' + to + (piece ? ' (PDF en pièce jointe).' : ' (document dans le message).'),
          { section: 'billing' });
      }
    } catch (e) {}
    return to;
  };
return { _statementCorps, emailStatement, _statementPourPdf };
})();
const Admin = (() => {
const fmt = n => `${parseFloat(n||0).toFixed(2)} $`;
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _vignetteUrl = (p) => { const u = String((p && p.image) || ''); return (/^https:\/\//i.test(u) && u.length < 2048) ? u : ''; };
const _validStockValues = (p) => {
    const stock = p.stock || {};
    const valid = new Set();
    (p.sizes || []).forEach(s => (p.colors || []).forEach(c => valid.add(`${s}-${c}`)));
    if (!valid.size) return Object.values(stock); // ancien produit sans variantes → tel quel
    return Object.keys(stock).filter(k => valid.has(k)).map(k => stock[k]);
  };
const _stockTotal = (p) => _validStockValues(p).reduce((s, v) => s + (v || 0), 0);
const _invCatName = (cat) => cat.name || CAT_LABELS[cat.catKey] || cat.catKey;
const _fsMode2Updates = (mode) => ({
    normal:   { finalSale:false, finalSaleReturnOk:false, liquidation:false },
    liq_no:   { finalSale:true,  finalSaleReturnOk:false, liquidation:true  },
    final:    { finalSale:true,  finalSaleReturnOk:false, liquidation:false }
  }[mode] || { finalSale:false, finalSaleReturnOk:false, liquidation:false });
const _fsGetMode = (p) => !p.finalSale?'normal':p.liquidation?'liq_no':'final';
const _posSuperadmin = () => {
    try { const c = typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff(); return !!(c && String(c.role || '').toLowerCase() === 'superadmin'); }
    catch (e) { return false; }
  };
const _getBizProfile = () => {
    const g = k => localStorage.getItem(`elg_biz_${k}`) || '';
    return { name: g('name'), neq: g('neq'), tpsNo: g('tps_no'), tvqNo: g('tvq_no'), caNo: g('ca_no'),
             address: g('address'), city: g('city'), postal: g('postal'),
             type: g('type') || 'autonome', sinBn: g('sin_bn'), phone: g('phone'), email: g('email') };
  };
const _IMPOT_TYPES = [
    ['autonome', 'Travailleur(se) autonome'],
    ['enr', 'Entreprise individuelle enregistrée'],
    ['senc', 'Société en nom collectif (SENC)'],
    ['inc', 'Société par actions / Corporation'],
  ];
const _impotProfilDonnees = () => {
    const b = _getBizProfile();
    return {
      peutEcrire: _hp('impot:edit') && _posSuperadmin(),   // (2026-11-18) administrateur général seulement
      profil: b,
      complet: !!(b.name && b.neq && b.tpsNo && b.tvqNo),
      types: _IMPOT_TYPES.map(([v, l]) => ({ v, l })),
    };
  };
const _impotProfilEcrireCoeur = async (patch) => {
    if (!_hp('impot:edit')) return { ok: false, motif: 'droit' };
    // (2026-11-18) « Mon entreprise » : administrateur général seulement (le serveur le relit aussi, turso-proxy.php).
    if (!_posSuperadmin()) return { ok: false, motif: 'superadmin_required' };
    const d = (patch && typeof patch === 'object') ? patch : {};
    const champs = { name: 'name', neq: 'neq', tpsNo: 'tps_no', tvqNo: 'tvq_no', caNo: 'ca_no',
                     address: 'address', city: 'city', postal: 'postal',
                     sinBn: 'sin_bn', phone: 'phone', email: 'email' };
    const refuses = [];
    for (const k of Object.keys(champs)) {
      if (k in d && !(await _cfgEcrireAttendu('elg_biz_' + champs[k], String(d[k] == null ? '' : d[k]).trim()))) refuses.push(k);
    }
    if ('type' in d && _IMPOT_TYPES.some(([v]) => v === d.type) && !(await _cfgEcrireAttendu('elg_biz_type', String(d.type)))) refuses.push('type');
    if (refuses.length) return { ok: false, motif: 'nuage', detail: 'non enregistré par le serveur : ' + refuses.join(', '), refuses };
    return { ok: true, ..._impotProfilDonnees() };
  };
const _impotMemoDonnees = () => {
    const now = new Date();
    const cy = now.getFullYear();
    const jour = (y, m, d, libelle, note) => ({
      libelle, note, passee: new Date(y, m - 1, d) < now,
      date: new Date(y, m - 1, d).toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: 'numeric' }),
    });
    return {
      annee: cy,
      remises: [
        jour(cy, 1, 15, 'Remise TPS/TVQ — T4 année précédente', 'Oct–Déc de l’année passée'),
        jour(cy, 4, 15, 'Remise TPS/TVQ — T1', 'Janvier · Février · Mars'),
        jour(cy, 7, 15, 'Remise TPS/TVQ — T2', 'Avril · Mai · Juin'),
        jour(cy, 10, 15, 'Remise TPS/TVQ — T3', 'Juillet · Août · Septembre'),
        jour(cy + 1, 1, 15, 'Remise TPS/TVQ — T4', 'Octobre · Novembre · Décembre'),
      ],
      declarations: [
        jour(cy, 4, 30, 'Déclaration impôt fédéral (T1)', 'Particulier — date limite sans pénalité'),
        jour(cy, 6, 15, 'Déclaration impôt fédéral (T1)', 'Travailleur autonome — solde dû le 30 avril'),
        jour(cy, 4, 30, 'Déclaration impôt Québec (TP-1)', 'Particulier — date limite sans pénalité'),
        jour(cy, 6, 15, 'Déclaration impôt Québec (TP-1)', 'Travailleur autonome — solde dû le 30 avril'),
      ],
      deductions: [
        ['Coût des marchandises vendues', 'Factures fournisseurs · inventaire vendu · livraisons reçues'],
        ['Frais de livraison clients', 'Postes Canada · UPS · Purolator · frais d’emballage'],
        ['Publicité et marketing', 'Facebook/Instagram Ads · Google · influenceurs'],
        ['Frais de plateforme et logiciels', 'Hébergement · domaine · abonnements · Adobe'],
        ['Frais de traitement de paiement', 'Stripe · PayPal · Square (% + fixe par transaction)'],
        ['Équipement photo et décor', 'Appareil · éclairage · décors (amortissement CCA)'],
        ['Téléphone et Internet (pro)', '% de la facture selon l’usage professionnel'],
        ['Bureau à domicile', '% superficie × (loyer ou intérêts + taxes + assurance + électricité)'],
        ['Honoraires professionnels', 'Comptable · avocat · consultant'],
        ['Formation et documentation', 'Cours en ligne · livres professionnels'],
      ].map(([libelle, detail]) => ({ libelle, detail })),
      formulaires: [
        ['T2125', 'État des résultats des activités d’une entreprise (fédéral)', ''],
        ['TP-80-V', 'Revenus et dépenses d’une entreprise ou profession (Québec)', ''],
        ['GST34', 'Déclaration TPS/TVH — Agence du revenu du Canada', ''],
        ['FPZ-500-V', 'Déclaration de TVQ — Revenu Québec', ''],
        ['T1', 'Déclaration de revenus fédérale — particulier', 'https://www.canada.ca/fr/agence-revenu/services/formulaires-publications/formulaires/t1-general.html'],
        ['TP-1-V', 'Déclaration de revenus du Québec — particulier', 'https://www.revenuquebec.ca/fr/citoyens/declaration-de-revenus/produire-votre-declaration-de-revenus/'],
        ['T2042', 'Revenu d’une entreprise à domicile', 'https://www.canada.ca/fr/agence-revenu/services/formulaires-publications/formulaires/t2042.html'],
        ['RC4070', 'Guide TPS/TVH pour les propriétaires d’entreprise', 'https://www.canada.ca/fr/agence-revenu/services/formulaires-publications/publications/rc4070.html'],
      ].map(([code, quoi, lien]) => ({ code, quoi, lien })),
      marque: localStorage.getItem('elg_brand_name') || 'SANDRIZA',
    };
  };
const _impotAnnee = (a) => {
    const n = parseInt(a, 10);
    return (n >= 2000 && n <= 2200) ? n : new Date().getFullYear();
  };
const _impotCommandes = (an) => DB.getOrders()
    .filter((o) => new Date(o.createdAt).getFullYear() === an && o.status !== 'cancelled');
const _impotRemb = (an) => DB.getRefunds()
    .filter((r) => new Date(r.createdAt).getFullYear() === an);
const _impotDonnees = (saisie) => {
    const s = saisie || {};
    const an = _impotAnnee(s.annee);
    const orders = _impotCommandes(an);
    const refunds = _impotRemb(an);
    const b = _getBizProfile();

    const rSub = refunds.reduce((n, r) => n + (r.subtotal || 0), 0);
    const rTps = refunds.reduce((n, r) => n + Tax.gstHst(r), 0);
    const rTvq = refunds.reduce((n, r) => n + Tax.qst(r), 0);
    const rTot = refunds.reduce((n, r) => n + (r.total || 0), 0);

    const brut = orders.reduce((n, o) => n + (o.subtotal || 0), 0);
    const remises = orders.reduce((n, o) => n + Compta.rabaisDe(o), 0);
    const net = brut - remises - rSub;
    const tps = orders.reduce((n, o) => n + Tax.gstHst(o), 0) - rTps;
    const tvq = orders.reduce((n, o) => n + Tax.qst(o), 0) - rTvq;
    const livraison = orders.reduce((n, o) => n + (o.shippingCost || 0), 0);

    // ⚠ CTI / RTI : les taxes payées sur les DÉPENSES réduisent ce qu'on remet.
    // Un montant négatif est un remboursement en notre faveur, pas une erreur.
    const cti = (typeof Expenses !== 'undefined') ? Expenses.totalTps(an) : 0;
    const rti = (typeof Expenses !== 'undefined') ? Expenses.totalTvq(an) : 0;
    const depTotal = (typeof Expenses !== 'undefined') ? Expenses.total(an) : 0;
    const depCats = (typeof Expenses !== 'undefined') ? Expenses.sumByCategory(an) : [];
    // DPA, perte finale et récupération des véhicules (registre, 2026-10-02).
    const vehF = (() => {
      try {
        if (typeof Vehicules === 'undefined' || typeof Expenses === 'undefined') return { dpa: 0, perte: 0, recup: 0 };
        const t = Vehicules.bilanCoeur(an, Expenses.getExpenses()).total;
        return { dpa: t.dpaDeductible || 0, perte: t.perteFinale || 0, recup: t.recuperation || 0 };
      } catch (e) { return { dpa: 0, perte: 0, recup: 0 }; }
    })();

    const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet',
      'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
    const mensuel = MOIS.map((m, i) => {
      const mo = orders.filter((o) => new Date(o.createdAt).getMonth() === i);
      // Nets des remboursements du mois, comme les totaux de l'année et la remise trimestrielle.
      const mr = refunds.filter((r) => new Date(r.createdAt).getMonth() === i);
      return { mois: m,
        n: mo.length,
        net: mo.reduce((x, o) => x + Compta.venteNetteDe(o), 0) - mr.reduce((x, r) => x + (r.subtotal || 0), 0),
        tps: mo.reduce((x, o) => x + Tax.gstHst(o), 0) - mr.reduce((x, r) => x + Tax.gstHst(r), 0),
        tvq: mo.reduce((x, o) => x + Tax.qst(o), 0) - mr.reduce((x, r) => x + Tax.qst(r), 0) };
    });
    const trimestres = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11]].map((mi, k) => {
      const qm = mensuel.filter((_, i) => mi.indexOf(i) >= 0);
      const q = { libelle: ['T1 — jan · fév · mar', 'T2 — avr · mai · juin',
        'T3 — juil · août · sep', 'T4 — oct · nov · déc'][k], indice: k,
        n: qm.reduce((x, m) => x + m.n, 0),
        net: qm.reduce((x, m) => x + m.net, 0),
        tps: qm.reduce((x, m) => x + m.tps, 0),
        tvq: qm.reduce((x, m) => x + m.tvq, 0) };
      // Lignes 106 / 206 du trimestre.
      q.cti = (typeof Expenses !== 'undefined' && Expenses.totalTpsTrim) ? Expenses.totalTpsTrim(an, k) : 0;
      q.rti = (typeof Expenses !== 'undefined' && Expenses.totalTvqTrim) ? Expenses.totalTvqTrim(an, k) : 0;
      return q;
    });

    // ⚠ LA PST N'EST PAS DANS LA TPS/TVQ et ne se déclare PAS sur les mêmes
    // formulaires : elle se remet à CHAQUE province de destination. La taire
    // ferait croire à une remise complète alors qu'il en manque une par province.
    let pst = [];
    try {
      const parProv = (typeof Tax !== 'undefined' && Tax.pstByProvince) ? Tax.pstByProvince(orders, refunds) : {};
      pst = Object.keys(parProv).filter((p) => parProv[p] > 0.005)
        .map((p) => ({ province: p, montant: fmt(parProv[p]) }));
    } catch (e) { pst = []; }

    const sq = (typeof Payments !== 'undefined' && Payments.getSquareSummary)
      ? Payments.getSquareSummary(an) : null;

    const annees = (function () {
      const ys = new Set(DB.getOrders().map((o) => new Date(o.createdAt).getFullYear()));
      ys.add(new Date().getFullYear());
      return [...ys].sort((x, y) => y - x);
    })();

    return {
      ok: true, annee: an, annees,
      onglet: (['revenus', 'documents'].indexOf(String(s.onglet || '')) >= 0) ? String(s.onglet) : 'taxes',
      peutModifier: _hp('impot:edit'),
      profil: {
        complet: !!(b.name && b.neq && b.tpsNo && b.tvqNo),
        nom: b.name || '', neq: b.neq || '', tps: b.tpsNo || '', tvq: b.tvqNo || '',
      },
      // ── Onglet TPS / TVQ ────────────────────────────────────────────────
      taxes: {
        ventesNettes: fmt(net), nbCommandes: orders.length,
        tps: fmt(tps), tvq: fmt(tvq), total: fmt(tps + tvq),
        rembourse: fmt(rTot), nbRemb: refunds.length,
        rembSousTotal: fmt(rSub), rembTps: fmt(rTps), rembTvq: fmt(rTvq),
        cti: fmt(cti), rti: fmt(rti), ctiTotal: fmt(cti + rti),
        tpsRemettre: fmt(tps - cti), tvqRemettre: fmt(tvq - rti),
        totalRemettre: fmt((tps - cti) + (tvq - rti)),
        enFaveur: ((tps - cti) + (tvq - rti)) < 0,
        aucunCredit: (cti + rti) === 0,
        // Le seuil de petit fournisseur : sous 30 000 $, l'inscription n'est pas
        // obligatoire — c'est la première question qu'on se pose.
        souSeuil: net < 30000, seuil: fmt(30000),
        pst,
        trimestres: trimestres.map((q) => ({ libelle: q.libelle, indice: q.indice, n: q.n,
          net: fmt(q.net), tps: fmt(q.tps), tvq: fmt(q.tvq), total: fmt(q.tps + q.tvq) })),
        mensuel: mensuel.map((m) => ({ mois: m.mois, n: m.n,
          net: fmt(m.net), tps: fmt(m.tps), tvq: fmt(m.tvq) })),
      },
      // ── Onglet Revenus (état des résultats) ─────────────────────────────
      revenus: {
        brut: fmt(brut), remises: fmt(remises), rembourse: fmt(rSub), nbRemb: refunds.length,
        livraison: fmt(livraison),
        totalRevenus: fmt(net + livraison + vehF.recup),
        depenses: fmt(depTotal + vehF.dpa + vehF.perte),
        benefice: fmt((net + livraison + vehF.recup) - (depTotal + vehF.dpa + vehF.perte)),
        perte: ((net + livraison + vehF.recup) - (depTotal + vehF.dpa + vehF.perte)) < 0,
        // La DPA des véhicules (registre) se range avec les dépenses, ligne 9936 ;
        // la perte finale en 9270 ; la récupération est un revenu (8230).
        categories: depCats.map((c) => ({ libelle: c.label, ligne: c.line, montant: fmt(c.amount) }))
          .concat(vehF.dpa ? [{ libelle: 'DPA — véhicules', ligne: '9936', montant: fmt(vehF.dpa) }] : [])
          .concat(vehF.perte ? [{ libelle: 'Perte finale — véhicule', ligne: '9270', montant: fmt(vehF.perte) }] : []),
        recuperationDpa: vehF.recup ? fmt(vehF.recup) : '',
        mensuel: mensuel.map((m) => ({ mois: m.mois.slice(0, 3), net: fmt(m.net), brutN: m.net })),
        maxMois: Math.max(1, ...mensuel.map((m) => m.net)),
      },
      square: sq ? { brut: fmt(sq.gross), frais: fmt(sq.fees), net: fmt(sq.net), n: sq.count } : null,
    };
  };
const _cfgEcrireAttendu = async (lsKey, valeur) => {
    let avant = null; try { avant = localStorage.getItem(lsKey); } catch (e) {}
    localStorage.setItem(lsKey, valeur);   // auto-poussé vers Turso (data.js)
    const ok = await TursoDB.verdictConfig(lsKey);
    if (!ok) { try { if (avant === null) localStorage.removeItem(lsKey); else TursoDB.setLocalOnly(lsKey, avant); } catch (e) {} }
    return ok;
  };
const _liqCatInfo = () => {
    const invCats = DB.getInvCats() || [];
    if (invCats.length) return invCats.map(c => ({ cle: c.catKey, nom: _invCatName(c), couleur: c.color || '#C49A6C' }));
    return Object.keys(CAT_LABELS).map(k => ({ cle: k, nom: CAT_LABELS[k], couleur: '#C49A6C' }));
  };
const _liqLigne = (p, cats) => {
    const c = (cats || []).find(x => x.cle === p.category);
    const stock = typeof p.stock === 'object' && !Array.isArray(p.stock) ? _stockTotal(p) : (p.stock || 0);
    const per = p.finalSalePeriod && p.finalSalePeriod.type === 'period' ? p.finalSalePeriod : null;
    return {
      id: p.id, nom: p.name || '', sku: p.sku || '',
      categorie: c ? c.nom : (CAT_LABELS[p.category] || p.category || ''),
      couleur: c ? c.couleur : '#C49A6C',
      image: _vignetteUrl(p),
      prix: Number(p.salePrice || p.price || 0), stock,
      regime: _fsGetMode(p),
      du: per ? (per.from || '') : '', au: per ? (per.to || '') : '',
    };
  };
const _liquidationDonnees = (f) => {
    f = f || {};
    const cats = _liqCatInfo();
    const q = String(f.q || '').trim().toLowerCase();
    const prods = DB.getProducts().slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'fr'));
    const enLiq = prods.filter(p => p.finalSale && p.liquidation);
    const enFin = prods.filter(p => p.finalSale && !p.liquidation);
    const catNom = (p) => { const c = cats.find(x => x.cle === p.category); return (c ? c.nom : (CAT_LABELS[p.category] || p.category || '')).toLowerCase(); };
    const match = (p) => !q || (p.name || '').toLowerCase().includes(q)
      || (p.sku || '').toLowerCase().includes(q) || catNom(p).includes(q);
    const taille = Math.max(1, parseInt(f.taille, 10) || 20);
    const groupe = (liste, pageDemandee) => {
      const filtre = liste.filter(match);
      const pages = Math.max(1, Math.ceil(filtre.length / taille));
      const page = Math.min(Math.max(0, parseInt(pageDemandee, 10) || 0), pages - 1);
      return { total: filtre.length, pages, page,
        lignes: filtre.slice(page * taille, page * taille + taille).map(p => _liqLigne(p, cats)) };
    };
    return {
      peut: { ajout: _hp('liquidation:add'), edition: _hp('liquidation:edit') },
      compteurs: { liquidation: enLiq.length, finale: enFin.length },
      recherche: String(f.q || ''), taille,
      liq: groupe(enLiq, f.pageLiq), finale: groupe(enFin, f.pageFinale),
    };
  };
const _liquidationChoixCoeur = (f) => {
    f = f || {};
    const cats = _liqCatInfo();
    const q = String(f.q || '').trim().toLowerCase();
    const choisies = Array.isArray(f.cats) ? f.cats : [];
    let shown = DB.getProducts().slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'fr'));
    if (choisies.length) shown = shown.filter(p => choisies.includes(p.category));
    if (q) shown = shown.filter(p => (p.name || '').toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q));
    const taille = Math.max(1, parseInt(f.taille, 10) || 10);
    const pages = Math.max(1, Math.ceil(shown.length / taille));
    const page = Math.min(Math.max(0, parseInt(f.page, 10) || 0), pages - 1);
    return {
      categories: cats, total: shown.length, pages, page,
      ids: shown.map(p => p.id),
      lignes: shown.slice(page * taille, page * taille + taille).map(p => _liqLigne(p, cats)),
    };
  };
const _liquidationCatsCoeur = (f) => {
    f = f || {};
    const produits = DB.getProducts();
    const q = String(f.q || '').trim().toLowerCase();
    const regime = (f.regime === 'liq' || f.regime === 'final') ? f.regime : '';
    let cats = _liqCatInfo().map(c => ({
      cle: c.cle, nom: c.nom, couleur: c.couleur,
      produits: produits.filter(p => p.category === c.cle).length,
      liq: produits.filter(p => p.category === c.cle && p.finalSale && p.liquidation).length,
      finale: produits.filter(p => p.category === c.cle && p.finalSale && !p.liquidation).length,
    }));
    if (q) cats = cats.filter(c => c.nom.toLowerCase().includes(q));
    if (regime === 'liq') cats = cats.filter(c => c.liq > 0);
    else if (regime === 'final') cats = cats.filter(c => c.finale > 0);
    return { categories: cats };
  };
const _liqEcrire = async (ids, mode, periode) => {
    const updates = _fsMode2Updates(mode);
    updates.finalSalePeriod = (mode === 'normal') ? null
      : (periode && periode.type === 'period' ? { type: 'period', from: periode.from, to: periode.to } : { type: 'depletion' });
    const connus = new Set(DB.getProducts().map((p) => p.id));
    const cibles = [...new Set((ids || []).map(String))].filter((id) => connus.has(id));
    if (DB.updateProductsLot) {
      const r = await DB.updateProductsLot(cibles.map((id) => ({ id, data: updates })));
      return { n: r.confirmes, demandes: r.demandes, nonConfirmes: (r.echecs || []).length, quota: !r.local };
    }
    cibles.forEach((id) => DB.updateProduct(id, updates));
    return { n: cibles.length, demandes: cibles.length, nonConfirmes: 0 };
  };
const _liqVerdict = (e, extra) => (e.demandes > 0 && e.n === 0)
    ? Object.assign({ ok: false, motif: 'serveur', n: 0, nonConfirmes: e.nonConfirmes, detail: e.nonConfirmes + ' produit(s) non confirmés par le serveur.' }, extra)
    : Object.assign({ ok: true, n: e.n, nonConfirmes: e.nonConfirmes }, e.quota ? { quota: true } : {}, extra);
const _liquidationRetirerCoeur = async (id) => {
    const p = DB.getProductById(String(id || ''));
    if (!p) return { ok: false, motif: 'introuvable' };
    const etait = p.liquidation ? 'liquidation' : 'finale';
    const e = await _liqEcrire([p.id], 'normal', null);
    return _liqVerdict(e, { etait, nom: p.name || '' });
  };
const _liquidationLotCoeur = async (d) => {
    d = d || {};
    const ids = (Array.isArray(d.ids) ? d.ids : []).map(String).filter(Boolean);
    if (!ids.length) return { ok: false, motif: 'aucun_produit' };
    const mode = (d.mode === 'liq_no' || d.mode === 'final' || d.mode === 'normal') ? d.mode : 'final';
    let periode = { type: 'depletion' };
    if (d.duree === 'period') {
      const du = String(d.du || ''), au = String(d.au || '');
      if (!du || !au) return { ok: false, motif: 'dates_requises' };
      if (du > au) return { ok: false, motif: 'dates_inversees' };
      periode = { type: 'period', from: du, to: au };
    }
    return _liqVerdict(await _liqEcrire(ids, mode, periode), { mode });
  };
const _liquidationParCatCoeur = async (d) => {
    d = d || {};
    const cles = (Array.isArray(d.cats) ? d.cats : []).map(String).filter(Boolean);
    if (!cles.length) return { ok: false, motif: 'aucune_categorie' };
    const mode = (d.mode === 'liq_no' || d.mode === 'final' || d.mode === 'normal') ? d.mode : 'final';
    const ids = DB.getProducts().filter(p => cles.includes(p.category)).map(p => p.id);
    return _liqVerdict(await _liqEcrire(ids, mode, { type: 'depletion' }), { cats: cles.length, mode });
  };
return { _impotDonnees, _impotMemoDonnees, _impotProfilDonnees, _impotProfilEcrireCoeur, _liquidationCatsCoeur, _liquidationChoixCoeur, _liquidationDonnees, _liquidationLotCoeur, _liquidationParCatCoeur, _liquidationRetirerCoeur };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const _encanOp = async (op, params) => {
    if (!_session()) return _non('session');
    if (!_droit('orders:edit')) return _non('droit');
    if (typeof TursoDB === 'undefined' || !TursoDB.encan) return _non('indisponible');
    return TursoDB.encan(op, params);
  };
const encanVendre = (o) => {
    o = (o && typeof o === 'object') ? o : {};
    const a = (o.article && typeof o.article === 'object') ? o.article : {};
    return _encanOp('encan_vente_creer', {
      article: { produitId: String(a.produitId || ''), taille: String(a.taille || ''), couleur: String(a.couleur || ''), nom: String(a.nom || '') },
      montant: Number(o.montant) || 0, pseudo: String(o.pseudo || ''), essai: !!o.essai, delaiGagne: Number(o.delaiGagne) || 900,
      // (2026-10-25, lot 4) la séance et l'encan d'origine, pour les rapports
      seance: String(o.seance || '').slice(0, 24), ec: String(o.ec || '').slice(0, 24) });
  };
const encanGagne = (id) => _encanOp('encan_vente_gagne', { id: String(id || '') });
const encanAnnuler = (id, motif) => _encanOp('encan_vente_annuler', { id: String(id || ''), motif: String(motif || '') });
const encanEtat = (ids) => _encanOp('encan_ventes_etat', { ids: Array.isArray(ids) ? ids.map(String).slice(0, 100) : [] });
const _encanNb = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0; };
const _encanTx = (v, n) => String(v == null ? '' : v).slice(0, n || 80);
const encanSeance = async (s) => {
    if (!_session()) return _non('session');
    if (!_droit('orders:edit')) return _non('droit');
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return _non('indisponible');
    s = (s && typeof s === 'object') ? s : {};
    if (!/^se_[a-z0-9]{4,20}$/.test(String(s.id || ''))) return _non('bad_params');
    const ps = (s.parSource && typeof s.parSource === 'object') ? s.parSource : {};
    const e = {
      id: String(s.id), debut: _encanNb(s.debut), fin: _encanNb(s.fin), essai: !!s.essai,
      commentaires: _encanNb(s.commentaires), parSource: { direct: _encanNb(ps.direct), manuel: _encanNb(ps.manuel), essai: _encanNb(ps.essai) },
      offresRetenues: _encanNb(s.offresRetenues), offresRefusees: _encanNb(s.offresRefusees), gagneEcrits: _encanNb(s.gagneEcrits),
      pseudos: _encanNb(s.pseudos), bloques: (Array.isArray(s.bloques) ? s.bloques : []).slice(0, 100).map((x) => _encanTx(x, 41)),
      encans: (Array.isArray(s.encans) ? s.encans : []).slice(-300).map((x) => ({
        cle: _encanTx(x && x.cle, 24), nom: _encanTx(x && x.nom, 80), variante: _encanTx(x && x.variante, 80), produitId: _encanTx(x && x.produitId, 60),
        depart: _encanNb(x && x.depart), adjuge: _encanNb(x && x.adjuge), pseudo: _encanTx(x && x.pseudo, 41), offres: _encanNb(x && x.offres),
        relances: _encanNb(x && x.relances), issue: _encanTx(x && x.issue, 16), debut: _encanNb(x && x.debut), fin: _encanNb(x && x.fin), essai: !!(x && x.essai),
      })),
      majLe: new Date().toISOString(),
    };
    let ok = false;
    try { ok = !!(await TursoDB.configListUpsert('encan_seances', e)); } catch (x) { ok = false; }
    return ok ? { ok: true, id: e.id } : _non('nuage');
  };
const encanRapportsDonnees = async () => {
    if (!_session()) return _non('session');
    if (!_droit('orders:view') && !_droit('orders:edit')) return _non('droit');
    if (typeof EncanRapports === 'undefined' || typeof TursoDB === 'undefined' || !TursoDB.encan) return _non('indisponible');
    let seances = [];
    try { seances = JSON.parse(localStorage.getItem('elg_encan_seances') || '[]'); } catch (e) { seances = []; }
    if (!Array.isArray(seances)) seances = [];
    const plusVieille = seances.reduce((m, s) => Math.min(m, Number(s && s.debut) || m), Date.now());
    const r = await TursoDB.encan('encan_rapport', { depuis: Math.max(0, Math.floor(plusVieille / 1000) - 86400) });
    if (!r || !r.ok) return { ok: false, motif: (r && r.motif) || 'echec' };
    const c = EncanRapports.calculer(seances, r.ventes, r.rattaches);
    return { ok: true, seances: c.seances, horsSeance: c.horsSeance, csv: EncanRapports.csv(c.seances),
      colonnes: EncanRapports.COLONNES.map((x) => x[0]) };
  };
const _cmdDroit = () => _droit('orders') || _droit('orders:edit') || _droit('shipping');
const _coutsLire = async (ids) => {
    try {
      const r = await fetch('fal-proxy.php?action=couts', { method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ produits: ids }) });
      const j = await r.json().catch(() => null);
      return (j && j.ok) ? (j.couts || {}) : null;
    } catch (e) { return null; }
  };
const _MARGE_DEFAUT = 0.60;
const margesAnalyser = async () => {
    if (!_session()) return _non('session');
    if (!_droit('products:edit')) return _non('droit');
    const prods = (DB.getProducts() || []).filter((p) => p && p.active !== false && !p._preview && (+p.price > 0));
    const couts = (await _coutsLire(prods.map((p) => String(p.id)))) || {};
    // Les unités vendues : les commandes non annulées.
    const vendues = {};
    try {
      (DB.getOrders() || []).forEach((o) => {
        if (!o || /annul|cancel|refund/i.test(String(o.status || ''))) return;
        (o.items || []).forEach((it) => { const k = String(it.productId || it.id || ''); vendues[k] = (vendues[k] || 0) + (+it.quantity || 0); });
      });
    } catch (e) {}
    const lignes = prods.map((p) => {
      const id = String(p.id);
      const stock = Object.values(p.stock || {}).reduce((s, n) => s + (+n || 0), 0);
      const unites = Math.max(1, stock + (vendues[id] || 0));
      const ia = (couts[id] && +couts[id].total) || 0;
      const achat = +p.acquisitionCost || 0;
      const coutUnite = achat + ia / unites;
      const prix = +p.price;
      return { id, nom: p.name || '', sku: p.sku || '', prix, achat, ia: Math.round(ia * 100) / 100,
        iaN: (couts[id] && couts[id].n) || 0, detail: (couts[id] && couts[id].detail) || [], unites,
        coutUnite: Math.round(coutUnite * 100) / 100, marge: prix > 0 ? (prix - coutUnite) / prix : 0, sansAchat: !(achat > 0) };
    });
    // La référence : la marge médiane du TIERS de produits le moins coûteux en technologie (coût d'achat connu).
    const avecAchat = lignes.filter((l) => !l.sansAchat).sort((a, b) => a.ia - b.ia);
    const sobres = avecAchat.slice(0, Math.max(1, Math.ceil(avecAchat.length / 3))).map((l) => l.marge).sort((a, b) => a - b);
    let ref = sobres.length >= 2 ? sobres[Math.floor(sobres.length / 2)] : _MARGE_DEFAUT;
    if (!(ref > 0.05 && ref < 0.95)) ref = _MARGE_DEFAUT;
    lignes.forEach((l) => {
      l.proposition = null;
      if (l.sansAchat || !(l.ia > 0) || l.marge >= ref - 0.005) return;
      const p2 = Math.ceil(l.coutUnite / (1 - ref));
      if (p2 > l.prix) l.proposition = { prix: p2, hausse: Math.round((p2 - l.prix) * 100) / 100, margeApres: (p2 - l.coutUnite) / p2 };
    });
    lignes.sort((a, b) => (b.proposition ? 1 : 0) - (a.proposition ? 1 : 0) || b.ia - a.ia);
    return { ok: true, reference: ref, lignes,
      resume: { produits: lignes.length, aAjuster: lignes.filter((l) => l.proposition).length,
        coutsTotal: Math.round(lignes.reduce((s, l) => s + l.ia, 0) * 100) / 100,
        sansAchat: lignes.filter((l) => l.sansAchat).length } };
  };
const margesAppliquer = async (liste) => {
    if (!_session()) return _non('session');
    if (!_droit('products:edit')) return _non('droit');
    const l = (Array.isArray(liste) ? liste : []).slice(0, 500);
    let faits = 0; const refus = [];
    let by = '';
    try { const st = Staff.getCurrentStaff && Staff.getCurrentStaff(); by = st ? (`${st.firstName || ''} ${st.lastName || ''}`.trim() || st.email || '') : ''; } catch (e) {}
    for (const x of l) {
      const p = DB.getProductById(String((x && x.id) || ''));
      const prix = Math.round((+(x && x.prix) || 0) * 100) / 100;
      if (!p || !(prix > 0) || prix > (+p.price || 0) * 3) { refus.push(String((x && x.id) || '')); continue; }
      if (prix === +p.price) continue;
      const avant = +p.price;
      DB.updateProduct(p.id, { price: prix });
      faits++;
      try { await TursoDB.productHistoryAppend(p.id, by, [{ field: 'price', label: 'Prix — ajustement de marge (coûts numériques)', old: avant.toFixed(2), new: prix.toFixed(2) }]); } catch (e) {}
    }
    return { ok: true, faits, refus };
  };
const _liqCoeur = (nom, args, droit) => {
    if (!_session()) return _non('session');
    if (!_droit(droit)) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin[nom]) return _non('indisponible');
    // Les cœurs de LECTURE ne posent pas `ok` (ils ne peuvent pas échouer) :
    // c'est le pont qui l'ajoute, sinon la fenêtre lirait un verdict absent
    // comme un refus.
    const finir = (r) => (!r ? _non('echec') : (r.ok === false) ? r : { ok: true, ...r });
    const rate = (e) => ({ ok: false, motif: 'echec', detail: String((e && e.message) || e) });
    try {
      const r = Admin[nom].apply(null, args || []);
      // (lot VOLUME) Un cœur qui ATTEND le serveur (la liquidation en lot) rend une promesse.
      if (r && typeof r.then === 'function') return r.then(finir, rate);
      return finir(r);
    } catch (e) { return rate(e); }
  };
const liquidationDonnees = (f) => _liqCoeur('_liquidationDonnees', [f || {}], 'liquidation');
const liquidationChoix   = (f) => _liqCoeur('_liquidationChoixCoeur', [f || {}], 'liquidation:add');
const liquidationCats    = (f) => _liqCoeur('_liquidationCatsCoeur', [f || {}], 'liquidation:add');
const liquidationRetirer = (id) => _liqCoeur('_liquidationRetirerCoeur', [String(id || '')], 'liquidation:edit');
const liquidationLot     = (d) => _liqCoeur('_liquidationLotCoeur', [d || {}], 'liquidation:add');
const liquidationParCat  = (d) => _liqCoeur('_liquidationParCatCoeur', [d || {}], 'liquidation:add');
const _etatDroit = () => _cmdDroit() || _droit('billing') || _droit('customers');
const etatLire = (userId) => {
    if (!_session()) return _non('session');
    if (!_etatDroit()) return _non('droit');
    let d = null;
    try { d = Billing._statementCorps(String(userId || '')); } catch (e) { d = null; }
    if (!d) return _non('introuvable');
    return { ok: true, html: d.html, solde: d.balance,
      facture: d.totalBilled, paye: d.totalPaid,
      nom: ((d.user.firstName || '') + ' ' + (d.user.lastName || '')).trim(),
      courriel: String(d.user.email || '').trim() };
  };
const etatCourriel = async (uid, adresse) => {
    if (!_session()) return _non('session');
    if (!_etatDroit()) return _non('droit');
    /* (2026-10-25, audit) UNE AUTRE ADRESSE QUE CELLE DU CLIENT exige un droit d'écriture : un droit de
       lecture expédiait le PDF d'un client (factures, soldes, coordonnées) à n'importe qui. Le destinataire
       est journalisé par Billing.emailStatement. */
    const _n = (x) => String(x || '').trim().toLowerCase();
    if (adresse && _n(adresse)) {
      let propre = '';
      try { const d = Billing._statementCorps(String(uid || '')); propre = d && d.user ? d.user.email : ''; } catch (e) { propre = ''; }
      if (_n(adresse) !== _n(propre) && !_droit('billing:edit') && !_droit('customers:edit')) return _non('droit');
    }
    try {
      const to = await Billing.emailStatement(String(uid || ''), adresse ? String(adresse) : '');
      return { ok: true, adresse: to };
    } catch (e) { return { ok: false, motif: 'courriel', detail: String((e && e.message) || e) }; }
  };
const impotDonnees = (saisie) => {
    if (!_session()) return _non('session');
    if (!_droit('impot')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._impotDonnees) return _non('indisponible');
    try { return Admin._impotDonnees(saisie || {}); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const impotProfil = () => {
    if (!_session()) return _non('session');
    if (!_droit('impot')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._impotProfilDonnees) return _non('indisponible');
    try { return { ok: true, ...Admin._impotProfilDonnees() }; }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const impotProfilEcrire = (patch) => {
    if (!_session()) return _non('session');
    if (!_droit('impot:edit')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._impotProfilEcrireCoeur) return _non('indisponible');
    try { return Admin._impotProfilEcrireCoeur(patch) || _non('echec'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const impotMemo = () => {
    if (!_session()) return _non('session');
    if (!_droit('impot')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._impotMemoDonnees) return _non('indisponible');
    try { return { ok: true, ...Admin._impotMemoDonnees() }; }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _comptableCoeur = async (nom, args) => {
    if (!_session()) return _non('session');
    if (!_droit('backups')) return _non('droit');
    if (typeof Backups === 'undefined' || !Backups[nom]) return _non('indisponible');
    try { return (await Backups[nom].apply(null, args || [])) || { ok: true }; }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const comptableDonnees  = () => _comptableCoeur('_comptableDonnees', []);
const comptableCreer    = (saisie) => _comptableCoeur('_comptableCreer', [saisie || {}]);
const comptableRevoquer = (token) => _comptableCoeur('_comptableRevoquer', [token]);
const comptableContact  = (contact) => _comptableCoeur('_comptableContactEcrire', [contact || {}]);
const comptableRetirer  = (email) => _comptableCoeur('_comptableContactRetirer', [email]);
const _ap = () => (typeof AnalyseProduits !== 'undefined') ? AnalyseProduits : null;
const analyseReappro = (opts) => {
    if (!_session()) return _non('session');
    if (!_droit('inventory')) return _non('droit');
    if (!_ap()) return _non('indisponible');
    try { const r = _ap().reappro(opts || {}); r.peutCommander = _droit('inventory:edit'); return r; } catch (e) { return _non('echec'); }
  };
const analyseRentabilite = (opts) => {
    if (!_session()) return _non('session');
    if (!_droit('compta') && !_droit('products:edit')) return _non('droit');
    if (!_ap()) return _non('indisponible');
    try { const r = _ap().rentabilite(opts || {}); r.csv = _ap().csvRentabilite(r); return r; } catch (e) { return _non('echec'); }
  };
const calendrierMois = (annee, mois) => {
    if (!_session()) return _non('session');
    const now = new Date();
    let a = parseInt(annee, 10), m = parseInt(mois, 10);
    if (!(a >= 2000 && a <= 2100 && m >= 1 && m <= 12)) { a = now.getFullYear(); m = now.getMonth() + 1; }
    const pre = a + '-' + String(m).padStart(2, '0') + '-';
    const deux = (n) => String(n).padStart(2, '0');
    const auj = (typeof Rappels !== 'undefined' && Rappels._auj) ? Rappels._auj()
      : now.getFullYear() + '-' + deux(now.getMonth() + 1) + '-' + deux(now.getDate());
    const ev = [];
    try {
      if (typeof Rappels !== 'undefined' && _droit('expenses:view')) {
        Rappels.getRappels().forEach((r) => {
          if (!r || r.actif === false) return;
          const d = String(r.prochaine || '');
          if (d.indexOf(pre) !== 0) return;
          const e = Rappels.etat(r, auj);
          const fiscal = r.module === 'impot' || /\b(tps|tvq|taxes?|imp[oô]ts?|acomptes?|d[ée]clarations?|t2125|tp-80|cotisations?)\b/i.test(String(r.titre || ''));
          ev.push({ date: d, sorte: fiscal ? 'fiscal' : 'rappel', titre: String(r.titre || ''), sous: String(r.note || ''),
            ton: e === 'retard' ? 'r' : ((e === 'aujourdhui' || e === 'bientot') ? 'a' : 'n'), ouvrir: 'rappels' });
        });
      }
    } catch (e) {}
    try {
      if (_droit('shipping')) {
        (DB.getPickups() || []).forEach((pk) => {
          const d = String(pk && pk.date || '').slice(0, 10);
          if (!pk || pk.status === 'cancelled' || d.indexOf(pre) !== 0) return;
          const c = (typeof CARRIERS !== 'undefined' && CARRIERS[pk.carrier] && CARRIERS[pk.carrier].name) || pk.carrier || '';
          ev.push({ date: d, sorte: 'ramassage', titre: String(c), colis: pk.packageCount || 0,
            ton: d < auj ? 'n' : (d === auj ? 'a' : 'n'), ouvrir: 'ramassages' });
        });
      }
    } catch (e) {}
    try {
      if ((_droit('products') || _droit('inventory')) && DB.precoDate) {
        (DB.getProducts() || []).forEach((p) => {
          const d = DB.precoDate(p);
          if (!d || d.indexOf(pre) !== 0) return;
          ev.push({ date: d, sorte: 'precommande', titre: String(p.name || ''),
            ton: d < auj ? 'r' : 'a', ouvrir: 'produits' });
        });
      }
    } catch (e) {}
    /* (2026-11-22, lot 2) LES PUBLICATIONS SOCIALES : prévues (déplaçables d'un glisser dans le calendrier), retenues
       pour rupture de stock, ou parties. */
    try {
      if (_droit('sociaux') && typeof Social !== 'undefined' && Social._sociauxMois) {
        Social._sociauxMois(pre).forEach((x) => {
          const loc = Social._isoLocal(x.quand);
          const prevue = x.statut === 'pending' || x.statut === 'held';
          ev.push({ date: loc.slice(0, 10), heure: loc.slice(11, 16), sorte: 'social', id: x.id,
            titre: (x.titre || 'Publication') + ' · ' + (x.reseaux || []).join(', '),
            sous: x.retenue ? 'Retenue : produit en rupture' : (prevue ? x.texte : 'Publiée'),
            deplacable: prevue, retenue: !!x.retenue, publiee: !prevue, ton: x.retenue ? 'r' : (prevue ? 'a' : 'n'), ouvrir: 'sociaux' });
        });
      }
    } catch (e) {}
    const ordre = { r: 0, a: 1, n: 2 };
    ev.sort((x, y) => x.date.localeCompare(y.date) || (ordre[x.ton] - ordre[y.ton]) || x.titre.localeCompare(y.titre));
    return { ok: true, annee: a, mois: m, aujourdhui: auj, evenements: ev };
  };
const _objGarde = () => {
    if (!_session()) return _non('session');
    if (typeof Objectifs === 'undefined') return _non('indisponible');
    return null;
  };
const objectifsDonnees = () => {
    const g = _objGarde(); if (g) return g;
    const auj = Objectifs._auj();
    return { ok: true, aujourdhui: auj, objectifs: Objectifs.donnees(auj), mesures: Objectifs.MESURES, genres: Objectifs.GENRES,
      categories: Objectifs.CATEGORIES, propositions: Objectifs.propositions(auj), peutEcrire: Objectifs._droit() };
  };
const objectifsEtat = () => {
    const g = _objGarde(); if (g) return g;
    const auj = Objectifs._auj();
    return { ok: true, aujourdhui: auj, principal: Objectifs.principal(auj), mesures: Objectifs.MESURES };
  };
const _objAppel = async (fn) => {
    const g = _objGarde(); if (g) return g;
    let r;
    try { r = await fn(); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    if (r && r.ok) return { ok: true, id: r.entree ? r.entree.id : '' };
    return _non((r && r.motif) || 'echec');
  };
const objectifsEcrire = (saisie) => _objAppel(() => Objectifs.ecrireCoeur(saisie || {}));
const objectifsSupprimer = (id) => _objAppel(() => Objectifs.supprimerCoeur(String(id || '')));
const _ferGarde = () => {
    if (!_session()) return _non('session');
    if (typeof Fermeture === 'undefined') return _non('indisponible');
    return null;
  };
const fermetureDonnees = (jour) => {
    const g = _ferGarde(); if (g) return g;
    const auj = Fermeture._auj();
    const j = /^\d{4}-\d{2}-\d{2}$/.test(String(jour || '')) && String(jour) <= auj ? String(jour) : auj;
    const L = Fermeture.getFermetures().slice().sort((a, b) => String(b.jour).localeCompare(String(a.jour)));
    return { ok: true, aujourdhui: auj, jour: j, journee: Fermeture.journee(j), fondPropose: Fermeture.fondPropose(j),
      deja: L.find((f) => f.jour === j) || null,
      historique: L.slice(0, 60).map((f) => ({ id: f.id, jour: f.jour, par: f.par, total: f.journee ? f.journee.total : 0, attendu: f.attendu, compte: f.compte, ecart: f.ecart, ecartTerminal: f.ecartTerminal })),
      modes: Fermeture.MODES, coupures: Fermeture.COUPURES, peutFermer: Fermeture._droit() };
  };
const fermetureFermer = async (s) => {
    const g = _ferGarde(); if (g) return g;
    try { const r = await Fermeture.fermerCoeur(s || {}); return (r && r.ok) ? { ok: true, id: r.entree.id, ecart: r.entree.ecart } : _non((r && r.motif) || 'echec'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const fermetureImprimer = (id) => { const g = _ferGarde(); if (g) return g; return Fermeture.imprimerCoeur(String(id || '')); };
const _fbGarde = () => {
    if (!_session()) return _non('session');
    if (!_droit('orders:edit') && !_droit('inventory:edit') && !_droit('billing:edit') && !_droit('compta:edit')) return _non('droit');
    if (typeof TursoDB === 'undefined' || !TursoDB.fiabilite) return _non('indisponible');
    return null;
  };
const fiabiliteRapport = async () => { const g = _fbGarde(); if (g) return g; return TursoDB.fiabilite(false); };
const fiabiliteLancer = async () => { const g = _fbGarde(); if (g) return g; return TursoDB.fiabilite(true); };
const _dmGarde = () => {
    if (!_session()) return _non('session');
    if (typeof Demarque === 'undefined') return _non('indisponible');
    if (!Demarque._droit()) return _non('droit');
    return null;
  };
const demarqueDonnees = () => {
    const g = _dmGarde(); if (g) return g;
    try { return Demarque.donnees(); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const demarqueAppliquer = async (choix, o) => {
    const g = _dmGarde(); if (g) return g;
    try { return await Demarque.appliquer(choix, o || {}); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const previsionDonnees = (o) => {
    if (!_session()) return _non('session');
    if (typeof Prevision === 'undefined') return _non('indisponible');
    if (!Prevision._droit()) return _non('droit');
    try { return Prevision.donnees(o || {}); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _treGarde = () => {
    if (!_session()) return _non('session');
    if (typeof Tresorerie === 'undefined') return _non('indisponible');
    return null;
  };
const tresorerieDonnees = () => {
    const g = _treGarde(); if (g) return g;
    try { return { ok: true, projection: Tresorerie.projeter(), peutModifier: Tresorerie._droit() }; }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const tresorerieReglages = async (s) => {
    const g = _treGarde(); if (g) return g;
    try { const r = await Tresorerie.reglagesCoeur(s || {}); return (r && r.ok) ? { ok: true } : _non((r && r.motif) || 'echec'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
return { etatCourriel, fermetureImprimer, calendrierMois, objectifsDonnees, objectifsEtat, objectifsEcrire, objectifsSupprimer, fermetureDonnees, fermetureFermer, tresorerieDonnees, previsionDonnees, demarqueDonnees, demarqueAppliquer, fiabiliteRapport, fiabiliteLancer, tresorerieReglages, encanVendre, encanGagne, encanAnnuler, encanEtat, encanSeance, encanRapportsDonnees, liquidationDonnees, liquidationChoix, liquidationCats, liquidationRetirer, liquidationLot, liquidationParCat, etatLire, impotDonnees, impotProfil, impotProfilEcrire, impotMemo, comptableDonnees, comptableCreer, comptableRevoquer, comptableContact, comptableRetirer, analyseReappro, analyseRentabilite, margesAnalyser, margesAppliquer };
})();
return { Newsletter, Social, GrandLivre, Backups, AnalyseProduits, Currency, Cart, Promo, BonsCommande, Vehicules, Tresorerie, Tax, Rappels, Prevision, Payments, Objectifs, Fermeture, Expenses, EncanRapports, Demarque, Compta, Billing, Admin, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["backups","billing","billing:edit","compta","compta:edit","customers","customers:edit","expenses:edit","expenses:view","impot","impot:edit","inventory","inventory:edit","liquidation","liquidation:add","liquidation:edit","newsletter","orders","orders:edit","orders:view","photos","products","products:edit","promotions:edit","shipping","sociaux"] };
};
