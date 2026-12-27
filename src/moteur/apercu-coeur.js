'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/apercu.js) depuis i18n.js, currency.js, promo.js, shop.js, admin.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, document, getComputedStyle, t, App, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout, szVigAttrs } = env;
const window = (() => {
const SZ_ENS_TYPE = { haut: ['Haut', 'Top'], bas: ['Bas', 'Bottom'], robe: ['Robe', 'Dress'], jupe: ['Jupe', 'Skirt'],
  pantalon: ['Pantalon', 'Pants'], veste: ['Veste', 'Jacket'], manteau: ['Manteau', 'Coat'], accessoire: ['Accessoire', 'Accessory'] };
function szEnsembleVoletHtml(p, en, apercu) {
  const e = p && p.ensemble;
  const pieces = (e && Array.isArray(e.pieces) ? e.pieces : []).filter((x) => x && x.nom);
  if (pieces.length < 2) return '';
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sur = (u) => (apercu ? /^(https:\/\/|data:image\/)/ : /^https:\/\//).test(String(u || '')) ? String(u) : '';
  const titre = en ? `The set · ${pieces.length} pieces` : `L’ensemble · ${pieces.length} pièces`;
  return `<details class="pdp-volet pdp-ensemble" id="pdp-ensemble" open><summary>${titre}</summary><ul class="sz-ens-liste">`
    + pieces.map((x) => {
      const ty = SZ_ENS_TYPE[x.type] ? SZ_ENS_TYPE[x.type][en ? 1 : 0] : '';
      const im = sur(x.face);
      const dos = im ? sur(x.dos) : '';
      const face = im ? `<img src="${esc(im)}" alt="${esc(x.nom)}" width="300" height="400" loading="lazy" decoding="async">` : '<span class="sz-ens-vide"></span>';
      /* (2026-12-08) LE DOS DE LA PIÈCE : un clic (ou un toucher) retourne la photo ; un second la remet de face. Sans
         fonction globale (onclick en ligne) : le même balisage sert à l'aperçu de l'application. */
      const photo = dos
        ? `<button type="button" class="sz-ens-photo" aria-pressed="false" aria-label="${esc(x.nom)} — ${en ? 'show the back' : 'voir le dos'}" onclick="this.setAttribute('aria-pressed',this.getAttribute('aria-pressed')==='true'?'false':'true')">${face}`
          + `<img class="sz-ens-dos" src="${esc(dos)}" alt="${esc(x.nom)} — ${en ? 'back' : 'dos'}" width="300" height="400" loading="lazy" decoding="async">`
          + `<span class="sz-ens-bascule" aria-hidden="true"><span class="sz-ens-vd">${en ? 'Back' : 'Voir le dos'}</span><span class="sz-ens-vf">${en ? 'Front' : 'Voir la face'}</span></span></button>`
        : face;
      return `<li>${photo}`
        + `<span class="sz-ens-t"><strong>${esc(x.nom)}</strong>${ty ? `<small>${ty}</small>` : ''}</span></li>`;
    }).join('')
    + `</ul><p class="sz-ens-note">${en ? 'Sold as a complete set only — one size for the whole set.' : 'Vendu en ensemble complet seulement — une taille pour tout l’ensemble.'}</p></details>`;
}
function szEnsembleN(p) {
  const e = p && p.ensemble;
  const n = (e && Array.isArray(e.pieces) ? e.pieces : []).filter((x) => x && x.nom).length;
  return n >= 2 ? n : 0;
}
function szEnsembleEtiq(p, en) {
  const n = szEnsembleN(p);
  return n ? (en ? `Set · ${n} pieces` : `Ensemble · ${n} pièces`) : '';
}
return Object.assign(env.window || {}, { SZ_ENS_TYPE, szEnsembleVoletHtml, szEnsembleN, szEnsembleEtiq });
})();
const { szEnsembleN, szEnsembleEtiq } = window;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const endpoint = '/turso-proxy.php';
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
const groqChat = async ({ messages, model, max_tokens, temperature, signal } = {}) => {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'groq_chat', messages, model, max_tokens, temperature }),
        signal,
      });
      if (!res.ok) return null;
      const d = await res.json();
      return (d && d.ok && typeof d.content === 'string' && d.content) ? d.content : null;
    } catch { return null; }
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
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, upsertPatch, groqChat });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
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
const getProductById = (id) => getProducts().find(p => p.id === id);
const productRef = (p) => (p && (p.ref || p.id)) || '';
const productRefById = (id) => { const p = getProductById(id); return p ? productRef(p) : String(id || ''); };
const updateProductLocal = (id, data) => {
    const prods = getProducts(); const i = prods.findIndex(p => p.id === id);
    if (i < 0) return null;
    prods[i] = { ...prods[i], ...data };
    TursoDB.setLocalOnly('elg_products', prods);
    return prods[i];
  };
const ETATS_SECONDE_MAIN = { neuf: ['Comme neuf', 'Like new'], tresbon: ['Très bon état', 'Very good'], bon: ['Bon état', 'Good'] };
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
let _hotCache = null;
const hotProductIds = () => {
    if (_hotCache) return _hotCache;
    let v = {};
    try { v = JSON.parse(localStorage.getItem('elg_product_sales') || '{}') || {}; } catch { v = {}; }
    const min = (() => { const n = _num(_invMetaLue().hotMinSales); return (n !== null && n >= 0) ? n : 3; })();
    const paires = Object.entries(v).map(([id, n]) => [id, Number(n) || 0])
      .filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
    _hotCache = new Set(paires.length < 3 ? []
      : paires.slice(0, Math.ceil(paires.length / 3)).filter(([, n]) => n >= min).map(([id]) => id));
    return _hotCache;
  };
const isHot = (productId) => hotProductIds().has(String(productId));
return Object.assign({}, env.db, { productRef, productRefById, precoActive, updateProductLocal, getInvMeta, isHot, ETATS_SECONDE_MAIN });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Lang = (() => {
const LANG_KEY  = 'elg_lang';
const CACHE_KEY = 'elg_i18n_cache';
let _lang = localStorage.getItem(LANG_KEY);
const _h = s => {
    let h = 5381;
    for (let i = 0; i < Math.min(s.length, 280); i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
    return (h >>> 0).toString(36);
  };
const _gc = () => { try { return JSON.parse(localStorage.getItem(CACHE_KEY)||'{}'); } catch { return {}; } };
const _pc = c  => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(c)); } catch {} };
const D = {
    // Navigation
    'Boutique':'Shop', 'Vêtements':'Clothing', 'Panier':'Cart', 'Mon compte':'My Account',
    'Connexion':'Sign In', 'Se connecter':'Sign In', 'Déconnexion':'Sign Out',
    'Se déconnecter':'Sign Out', 'Administration':'Administration',
    'Accueil':'Home', 'Rechercher':'Search', 'Recherche':'Search',
    'Retour':'Back', 'Appliqué automatiquement à votre commande':'Applied automatically to your order', 'Voir tout':'View All', 'Bienvenue':'Welcome',

    // Catégories
    'Toutes les collections':'All Collections', 'Toutes':'All', 'Tout':'All',
    'Nouveautés':'New Arrivals', 'Robes':'Dresses', 'Hauts':'Tops',
    'Hauts & Blouses':'Tops & Blouses', 'Pantalons':'Pants',
    'Pantalons & Jeans':'Pants & Jeans', 'Jupes':'Skirts',
    'Manteaux':'Coats', 'Chaussures':'Shoes', 'Accessoires':'Accessories',
    'robes':'dresses', 'hauts':'tops', 'pantalons':'pants',
    'jupes':'skirts', 'manteaux':'coats', 'chaussures':'shoes', 'accessoires':'accessories',

    // Boutique / Produit
    'Ajouter au panier':'Add to Cart', 'En inventaire':'In Stock',
    'En rupture d\'inventaire':'Out of Stock', 'Rupture d\'inventaire':'Out of Stock',
    'Inventaire faible':'Low Stock', 'Épuisé':'Sold Out',
    "M'avertir du retour en inventaire":'Notify me when back in stock',
    'Taille':'Size', 'Tailles':'Sizes', 'Taille unique':'One Size',
    'Couleur':'Color', 'Couleurs':'Colors', 'Couleurs disponibles':'Available Colors',
    'Tailles disponibles':'Available Sizes', 'Quantité':'Quantity',
    'Description':'Description', 'Détails':'Details', 'Composition':'Composition',
    'Entretien':'Care', 'Avis':'Reviews', 'Laisser un avis':'Leave a Review',
    'Votre avis':'Your Review', 'Note':'Rating', 'Envoyer':'Submit',
    'Voir les détails':'View Details', 'Voir le produit':'View Product',
    'Produits similaires':'Similar Products', 'Vous pourriez aimer':'You Might Like',
    'Filtres':'Filters', 'Trier par':'Sort By', 'Pertinence':'Relevance',
    'Prix croissant':'Price: Low to High', 'Prix décroissant':'Price: High to Low',
    'Nouveautés en premier':'Newest First', 'Aucun produit trouvé':'No products found',
    'Résultats':'Results', 'Produit':'Product', 'produit':'product',
    'produits':'products', 'articles':'items', 'Article':'Item', 'article':'item',
    'Catégorie':'Category', 'Prix':'Price', 'Sous-total':'Subtotal', 'Total':'Total',
    'Gratuit':'Free', 'Promotion':'Promotion', 'Promotions':'Promotions',
    'Nouveau':'New', 'Solde':'Sale', 'Populaire':'Popular', 'Exclusif':'Exclusive', 'Vedette':'Featured',
    'Référence':'Reference', 'Choisir une taille':'Choose a size',
    'Choisir une couleur':'Choose a color', 'Guide des tailles':'Size Guide',
    'Guide des Tailles':'Size Guide', 'Guide des tailles':'Size Guide', 'Partager':'Share',
    'Copier le lien':'Copy link', 'Lien copié !':'Link copied!',
    'Voir la collection':'View Collection', 'Découvrir la collection':'Discover the Collection',
    'Voir tous les produits':'View all products', 'Voir la boutique':'Visit Shop',
    "Sélection de la semaine":"This Week's Selection", 'Coups de Coeur':'Our Favorites',
    'Nos univers':'Our Universes', 'Nos Collections':'Our Collections',
    'Toutes les catégories':'All Categories', 'Réinitialiser':'Reset',
    'Réinitialiser les filtres':'Reset Filters', 'Appliquer les filtres':'Apply Filters',
    'Appliquer':'Apply', 'Genre':'Gender', 'Femme':'Women', 'Homme':'Men',
    'Unisexe':'Unisex', "Groupe d'âge":'Age Group', 'Adulte':'Adult',
    'Prix ($ CAD)':'Price (CAD $)', 'Tri':'Sort', 'Par défaut':'Default',
    'Plus récent':'Newest', 'Moins cher':'Cheapest', 'Plus cher':'Most Expensive',
    'Collection':'Collection', 'Collections':'Collections',
    'Retour à la boutique':'Back to Shop', 'Afficher':'Show', 'Masquer':'Hide',
    'Aucun résultat trouvé':'No results found', 'Chargement...':'Loading...',

    // Panier & Commande
    'Mon panier':'My Cart', 'Votre panier':'Your Cart',
    'Votre panier est vide':'Your cart is empty',
    'Découvrez nos collections et ajoutez vos articles favoris.':'Browse our collections and add your favorite items.',
    'Continuer mes achats':'Continue Shopping',
    'Passer à la caisse':'Proceed to Checkout', 'Commander':'Order',
    'Passer la commande':'Place Order', 'Supprimer':'Remove', 'Modifier':'Edit',
    // Paiement hébergé : ce bouton n'enregistre pas la commande, il emmène sur la
    // page de paiement de Square — le libellé doit le dire dans les deux langues.
    'En cliquant sur « Procéder au paiement », vous serez dirigée vers la page de paiement de Square, puis ramenée ici. Votre numéro de carte ne transite jamais par notre site.':
      'When you click “Proceed to payment”, you will be taken to Square’s payment page and then brought back here. Your card number never passes through our site.',
    'Code promo':'Promo Code', 'Code de réduction':'Discount Code',
    'Code de bienvenue':'Welcome Code', 'Carte-cadeau':'Gift Card',
    'Code promo ou carte-cadeau':'Promo code or gift card',
    'Code promo et carte-cadeau déjà appliqués':'Promo code and gift card already applied',
    'Un code promo est déjà appliqué. Retirez-le pour en essayer un autre.':'A promo code is already applied. Remove it to try another one.',
    'Une carte-cadeau est déjà appliquée. Retirez-la pour en essayer une autre.':'A gift card is already applied. Remove it to try another one.',
    'Le code promo a été retiré : non cumulable avec une promotion ou un article en solde.':'The promo code was removed: it cannot be combined with a promotion or an item on sale.',
    'appliqué !':'applied!', 'de crédit appliqué !':'in credit applied!',
    'appliqué via code promo.':'applied via promo code.', 'Code invalide.':'Invalid code.',
    'Connexion requise pour utiliser un crédit.':'Sign in to use store credit.',
    'Code de crédit introuvable.':'Credit code not found.',
    'Ce crédit n\'appartient pas à votre compte.':'This credit does not belong to your account.',
    'Ce crédit est expiré.':'This credit has expired.', 'Ce crédit est épuisé.':'This credit is used up.',
    'Un crédit est déjà appliqué à cette commande.':'A credit is already applied to this order.',
    'Cartes-cadeaux':'Gift Cards', 'Crédit boutique':'Store Credit',
    'TPS':'GST', 'TVQ':'QST', 'Taxes':'Taxes', 'calculées à la caisse':'calculated at checkout',
    'Livraison':'Shipping', 'Livraison gratuite':'Free Shipping',
    'Livraison standard':'Standard Shipping', 'Livraison express':'Express Shipping',
    'Traitement Prioritaire':'Priority Processing', 'Livraison offerte':'Free Delivery',
    'Adresse de livraison':'Shipping Address', 'Prénom':'First Name',
    'Nom':'Last Name', 'Nom de famille':'Last Name', 'Courriel':'Email',
    'Adresse courriel':'Email Address', 'Téléphone':'Phone', 'Adresse':'Address',
    'Rue':'Street', 'Ville':'City', 'Province':'Province', 'Code postal':'Postal Code',
    'Pays':'Country', 'Entreprise':'Company', 'Compagnie':'Company',
    'Notes de commande':'Order Notes', 'Notes':'Notes',
    'Même adresse de facturation':'Same as billing address',
    'Adresse de facturation':'Billing Address', 'Résumé de la commande':'Order Summary',
    'Confirmation de commande':'Order Confirmation', 'Commande confirmée !':'Order Confirmed!',
    'Merci pour votre achat':'Thank you for your purchase',
    'Numéro de commande':'Order Number', 'Numéro de facture':'Invoice Number',
    'Voir ma facture':'View My Invoice', 'Continuer les achats':'Continue Shopping',
    'Voir mes commandes':'View My Orders', 'Paiement':'Payment',
    'Information':'Information', 'Réservation expirée':'Reservation expired',
    'Votre code de réduction':'Your discount code',
    'Non cumulable avec les promotions en cours':'Cannot be combined with current promotions',
    'Expédition prioritaire':'Priority Shipping',

    // Authentification
    'Se connecter':'Sign In', 'Créer un compte':'Create Account',
    'Mot de passe':'Password', 'Confirmer le mot de passe':'Confirm Password',
    'Mot de passe oublié ?':'Forgot Password?', 'Mot de passe oublié':'Forgot Password',
    'Se souvenir de moi':'Remember Me', 'Déjà un compte ?':'Already have an account?',
    'Pas encore de compte ?':'No account yet?', 'Créer votre compte':'Create Your Account',
    'Réinitialiser le mot de passe':'Reset Password', 'Envoyer le code':'Send Code',
    'Code de vérification':'Verification Code', 'Nouveau mot de passe':'New Password',
    'Retour à la connexion':'Back to Sign In', 'Ou':'Or',
    "Entrez l'adresse courriel associée à votre compte.":'Enter the email address associated with your account.',
    'Compte trouvé ✓ — Choisissez votre nouveau mot de passe.':'Account found ✓ — Choose your new password.',
    'Vérification du lien…':'Verifying the link…',
    'CONNEXION PORTAIL CLIENT':'CLIENT PORTAL LOGIN',
    'Accéder à votre compte':'Access Your Account',
    'Entrez le code envoyé à':'Enter the code sent to',

    // Compte
    'Mon profil':'My Profile', 'Mes commandes':'My Orders', 'Mes factures':'My Invoices',
    'Mes adresses':'My Addresses', 'Changer de mot de passe':'Change Password',
    'Historique des commandes':'Order History', 'Commande':'Order', 'Commandes':'Orders',
    'Statut':'Status', 'Date':'Date', 'Montant':'Amount', 'En cours':'In Progress',
    'Confirmée':'Confirmed', 'Expédiée':'Shipped', 'Livrée':'Delivered',
    'Annulée':'Cancelled', 'Retour demandé':'Return Requested',
    'En traitement':'Processing', 'Remboursée':'Refunded',
    'Facture':'Invoice', 'Factures':'Invoices', 'Recommander':'Reorder',
    'Télécharger la facture':'Download Invoice', 'Programme de fidélité':'Loyalty Program',
    'Points':'Points', 'Niveau':'Level', 'Mes points':'My Points',
    'Aucune commande pour le moment.':'No orders yet.', 'Aucune commande':'No orders',
    'Aucune facture':'No invoices',

    // Pied de page
    'Service Client':'Customer Service', 'Contactez-nous':'Contact Us', 'Contact':'Contact',
    'Retours & Échanges':'Returns & Exchanges', 'Mon Compte':'My Account',
    'Newsletter':'Newsletter', 'Offres exclusives et nouveautés':'Exclusive offers and new arrivals',
    "S'abonner":'Subscribe', 'Abonnez-vous':'Subscribe', 'Votre courriel':'Your email',
    'Tous droits réservés.':'All rights reserved.', 'Tous droits réservés':'All rights reserved',
    'Nos engagements':'Our Commitments', 'dès 150 $ au Canada':'on orders over $150 in Canada',
    'Retours faciles':'Easy Returns', 'sous 30 jours':'within 30 days',
    'Paiement sécurisé':'Secure Payment', 'transactions protégées':'protected transactions',
    'Politique de confidentialité':'Privacy Policy', 'Visiter la boutique':'Visit the Shop',
    'Mode féminine contemporaine.':'Contemporary women\'s fashion.',
    'Mode féminine contemporaine':'Contemporary women\'s fashion',

    // Éléments UI communs
    'Enregistrer':'Save', 'Annuler':'Cancel', 'Fermer':'Close', 'Voir les':'View all',
    'Ajouter':'Add', 'Créer':'Create', 'Confirmer':'Confirm',
    'Oui':'Yes', 'Non':'No', 'Suivant':'Next', 'Précédent':'Previous',
    'Charger plus':'Load More', 'Télécharger':'Download',
    'Copier':'Copy', 'Copié !':'Copied!', 'Voir la facture':'View Invoice',
    'Imprimer':'Print', 'Connexion requise':'Sign in required',
    'Continuer':'Continue', 'Commencer':'Get Started', 'Chercher':'Search',
    'Effacer':'Clear', 'Non disponible':'Not Available', 'Indisponible':'Unavailable',
    'En attente':'Pending', 'Sélectionner':'Select', 'Choisir':'Choose',
    'Obligatoire':'Required', 'Optionnel':'Optional',
    'Aucun résultat':'No results', 'Aucun produit':'No products', 'Ignorer':'Skip',

    // Messages de statut
    'Article ajouté au panier':'Item added to cart',
    'Article retiré du panier':'Item removed from cart',
    'Coupon appliqué':'Coupon applied', 'Coupon invalide':'Invalid coupon',
    'Code appliqué !':'Code applied!', 'Code invalide':'Invalid code',
    'Connexion réussie':'Sign in successful', 'Déconnexion réussie':'Signed out successfully',
    'Profil mis à jour':'Profile updated', 'Mot de passe modifié':'Password changed',
    'Configuration enregistrée.':'Configuration saved.',
    'Inscription réussie !':'Successfully signed up!',
    'Merci de votre inscription !':'Thank you for signing up!',

    // Promos / Offres
    'Offre de bienvenue':'Welcome Offer', 'Code de bienvenue':'Welcome Code',
    'Non cumulable':'Cannot be combined', 'Expire le':'Expires',
    'Valable pour 1 commande':'Valid for 1 order',
    "JE M'INSCRIS":'SIGN ME UP', "Je m'inscris":'Sign Me Up', "S'inscrire":'Sign Up',
    "Ignorer l'offre":'Skip the offer',
    'En vous inscrivant, vous acceptez de recevoir nos communications.':'By signing up, you agree to receive our communications.',

    // Contact
    'Nous écrire':'Write to Us', 'Votre nom':'Your Name', 'Votre message':'Your Message',
    'Sujet':'Subject', 'Message':'Message', 'Envoyer le message':'Send Message',
    "Heures d'ouverture":'Business Hours', 'Lundi au vendredi':'Monday to Friday',
    'Fermé':'Closed', 'Nos coordonnées':'Our Contact Info',

    // Facturation
    'Émise le':'Issued on', 'Échéance':'Due Date', 'Client':'Customer', 'Vendeur':'Seller',
    'Qté':'Qty', 'Remise':'Discount', 'Rabais':'Discount',
    'Payée':'Paid', 'Non payée':'Unpaid', 'Partiellement payée':'Partially Paid',

    // Newsletter
    'Infolettre':'Newsletter', 'Abonné avec succès !':'Successfully subscribed!',
    'Déjà abonné(e)':'Already subscribed', 'Se désabonner':'Unsubscribe',
    'Courriel invalide':'Invalid email',

    // Cartes-cadeaux
    'Acheter une carte-cadeau':'Buy a Gift Card', 'Offrir une carte-cadeau':'Give a Gift Card',
    'Solde disponible':'Available Balance', 'Code de la carte':'Card Code',
    'Destinataire':'Recipient', 'Expéditeur':'Sender', 'Message personnel':'Personal Message',
    'Livraison par courriel':'Email Delivery', 'Livraison physique':'Physical Delivery',
    'Choisir un montant':'Choose an Amount', 'Montant personnalisé':'Custom Amount',
    'Acheter':'Buy', 'Offrir':'Give',

    // Témoins (cookies)
    'Témoins de connexion (cookies)':'Cookies',
    'Accepter':'Accept', 'Accepter tout':'Accept All',
    'Continuer sans accepter':'Continue without accepting',

    // Chat en direct
    'Nous sommes en ligne':'We are online', 'Nous sommes hors ligne':'We are offline',
    'Envoyer un message':'Send a message', 'Votre message...':'Your message...',
    'Tapez votre message...':'Type your message...',
    'Tapez votre message ici...':'Type your message here...',
    'Chat en direct':'Live Chat', 'Support':'Support',
    'Hors ligne':'Offline', 'En ligne':'Online',
    'Évaluer cette conversation':'Rate this conversation',
    'Excellent':'Excellent', 'Bien':'Good', 'Passable':'Fair', 'Mauvais':'Poor',
    'Ajouter un commentaire (optionnel)':'Add a comment (optional)',
    "Envoyer l'évaluation":'Submit rating',
    'Nous avons bien reçu votre évaluation. Merci !':'We received your feedback. Thank you!',
    'Démarrer une conversation':'Start a conversation',
    'Laisser un message':'Leave a message', 'Votre message hors ligne':'Your offline message',
    'Fermer le chat':'Close Chat', 'Nouvelle conversation':'New Conversation',
    'Message envoyé':'Message sent', "Erreur d'envoi":'Send error',
    'Je préfère être contacté(e) par':'I prefer to be contacted by',
    'Votre numéro de téléphone':'Your phone number', 'Identification':'Identification',
    'Comment puis-je vous aider ?':'How can I help you?',
    "Comment puis-je vous aider aujourd'hui ?":'How can I help you today?',
    'Connecter avec un agent':'Connect with an agent',
    'Votre nom':'Your Name', 'Votre courriel':'Your email address',
    'Envoyer':'Send',

    // Mois
    'janvier':'January', 'février':'February', 'mars':'March', 'avril':'April',
    'mai':'May', 'juin':'June', 'juillet':'July', 'août':'August',
    'septembre':'September', 'octobre':'October', 'novembre':'November', 'décembre':'December',
    'Janvier':'January', 'Février':'February', 'Mars':'March', 'Avril':'April',
    'Mai':'May', 'Juin':'June', 'Juillet':'July', 'Août':'August',
    'Septembre':'September', 'Octobre':'October', 'Novembre':'November', 'Décembre':'December',

    // Jours
    'lundi':'Monday', 'mardi':'Tuesday', 'mercredi':'Wednesday',
    'jeudi':'Thursday', 'vendredi':'Friday', 'samedi':'Saturday', 'dimanche':'Sunday',
    'Lundi':'Monday', 'Mardi':'Tuesday', 'Mercredi':'Wednesday',
    'Jeudi':'Thursday', 'Vendredi':'Friday', 'Samedi':'Saturday', 'Dimanche':'Sunday',

    // Pages statiques
    'Foire aux questions':'Frequently Asked Questions', 'FAQ':'FAQ',
    'Retours & Échanges':'Returns & Exchanges', 'Politique de retour':'Return Policy',
    "Conditions d'utilisation":'Terms of Use',
    'Page introuvable':'Page Not Found', "Retour à l'accueil":'Back to Home',
    'Module Fidélisation non chargé.':'Loyalty module not loaded.',

    // Fidélité
    'Mes récompenses':'My Rewards', 'Gagner des points':'Earn Points',
    'Utiliser mes points':'Redeem Points',
    'Bronze':'Bronze', 'Argent':'Silver', 'Or':'Gold', 'Platine':'Platinum',

    // Onglets compte (avec icônes — clés sans emoji aussi)
    'Commandes':'Orders', 'Factures':'Invoices', 'État de compte':'Account Statement',
    'Profil':'Profile',
    '📦 Commandes':'📦 Orders', '📄 Factures':'📄 Invoices',
    '📊 État de compte':'📊 Account Statement', '👤 Profil':'👤 Profile',
    '🚪 Déconnexion':'🚪 Sign Out',

    // Boutons d'action compte
    '↩ Retour':'↩ Return', 'Demande de retour':'Return Request',
    'Retour demandé':'Return Requested', 'Remboursé':'Refunded',
    'Soumettre la demande':'Submit Request',
    'Motif du retour':'Return Reason',
    'Articles à retourner':'Items to Return',
    'Taille incorrecte':'Wrong Size', 'Ne correspond pas à la description':'Does Not Match Description',
    'Article défectueux':'Defective Item', "Changement d'avis":'Change of Mind',
    'Mauvaise couleur':'Wrong Color', 'Autre':'Other',
    '✅ Livré le':'✅ Delivered on',
    'Livré le':'Delivered on',

    // Statuts de commande
    'En attente':'Pending', 'Confirmée':'Confirmed', 'Expédiée':'Shipped',
    'Livrée':'Delivered', 'Annulée':'Cancelled', 'En traitement':'Processing',
    'Retour demandé':'Return Requested',

    // Tableau commandes
    'Commande':'Order', 'Articles':'Items', 'Suivi':'Tracking',
    'Mes commandes':'My Orders', 'Aucune commande':'No orders',

    // Navigation avec icônes
    '🔍':'🔍', 'Recherche…':'Search…',
    'Toutes les collections':'All Collections',
    'Hauts & Blouses':'Tops & Blouses',
    'Pantalons & Jeans':'Pants & Jeans',

    // Widget bienvenue
    'OBTENEZ':'GET', 'DE RABAIS':'OFF',
    "JE M'INSCRIS":'SIGN ME UP',
    "Ignorer l'offre":'Skip Offer',

    // Pied de page complet
    'Boutique':'Shop', 'Service Client':'Customer Service',
    // Pied de page refait (2026-10-06)
    'Aide':'Help', 'Mes favoris':'My favourites', 'Cabine d’essayage':'Fitting room', 'Soldes':'Sale', 'Recevoir mon code':'Get my code',
    'Retours et échanges':'Returns & exchanges', 'Nous joindre':'Contact us',
    'Mon Compte':'My Account', 'Newsletter':'Newsletter',
    'Offres exclusives et nouveautés':'Exclusive offers and new arrivals',
    "S'abonner":'Subscribe',
    'Livraison offerte':'Free Delivery', 'dès 150 $ au Canada':'on orders over $150 in Canada',
    'Retours faciles':'Easy Returns', 'sous 30 jours':'within 30 days',
    'Paiement sécurisé':'Secure Payment', 'transactions protégées':'protected transactions',
    'Tous droits réservés.':'All rights reserved.',

    // Chat
    '💬 Chat en direct':'💬 Live Chat',
    'Nous sommes en ligne !':'We are online!',
    'Nous sommes hors ligne':'We are offline',
    'Envoyer un message hors ligne':'Leave an offline message',
    'Votre prénom':'Your first name', 'Votre courriel':'Your email',
    'Votre message':'Your message', 'Envoyer':'Send',
    'Fermer le chat':'Close chat',

    // Formulaires / général
    'Obligatoire':'Required', 'Optionnel':'Optional ()',
    'Votre nom complet':'Your full name',
    'Entrez votre adresse courriel':'Enter your email address',
    "Entrez le code envoyé à votre courriel":'Enter the code sent to your email',
    'Nouveau mot de passe':'New password',
    'Confirmer le mot de passe':'Confirm password',

    // Promotions
    'Promotions en cours':'Current Promotions',
    'Code utilisé':'Code used', 'Code expiré':'Code expired',
    'Valable sur toute la boutique':'Valid sitewide',
    'Première commande seulement':'First order only',

    // Panier (clés manquantes)
    'Mon Panier':'My Cart', 'Récapitulatif':'Summary',
    'Gratuite':'Free', 'Retirer':'Remove',
    'ÉPUISÉ':'OUT OF STOCK',
    'Réservation valide':'Reservation valid',
    "Passé ce délai l'inventaire est libéré, mais votre panier reste intact.":'After this time the inventory is released, but your cart remains intact.',
    'Réservation expirée — inventaire non garanti':'Reservation expired — inventory not guaranteed',
    "L'inventaire sera vérifié à nouveau lors de la confirmation de la commande.":'Inventory will be verified again at order confirmation.',
    'Retirer les articles épuisés':'Remove out-of-stock items',
    'Offre spéciale':'Special Offer',
    'Plus que':'Only', 'pour la livraison gratuite !':'more for free shipping!',
    'TPS (5%)':'GST (5%)', 'TVQ (9.975%)':'QST (9.975%)',
    'Paiement 100% sécurisé':'100% Secure Payment',

    // Caisse
    'Finaliser la commande':'Checkout',
    'Confirmation':'Confirmation',
    'Informations de livraison':'Shipping Information',
    "Commander en tant qu'invité":'Continue as Guest',
    'Achat pour une entreprise':'Business purchase',
    "Nom de l'entreprise":'Company name',
    'Province / État / Région':'Province / State / Region',
    'Commencez à taper votre adresse…':'Start typing your address…',
    'Enregistrer cette adresse dans mon profil':'Save this address to my profile',
    'Notes de commande':'Order Notes',
    'Instructions spéciales de livraison...':'Special delivery instructions...',
    'Votre commande est traitée en priorité, ce qui peut mener à une livraison plus rapide.':'Your order is processed first, which may result in faster delivery.',
    'SSL sécurisé':'Secure SSL',
    "Adresse de facturation identique à l'adresse de livraison":'Billing address same as shipping',
    'Adresse de facturation':'Billing Address',
    'Enregistrer cette adresse de facturation dans mon profil':'Save billing address to my profile',
    'Numéro de carte':'Card Number',
    "Date d'expiration":'Expiry Date',
    'Code de sécurité':'Security Code',
    'Enregistrer cette carte pour mes prochaines commandes':'Save this card for future orders',
    'Votre commande':'Your Order',
    'Crédit boutique disponible':'Store credit available',
    'Appliquer tout':'Apply all',
    'Transaction sécurisée via Square':'Secure transaction via Square',
    'Transaction sécurisée via Square — crédit & débit acceptés':'Secure transaction via Square — credit & debit accepted',
    'BIENVENUE10 ou CRD-…':'WELCOME10 or CRD-…',
    'Réservation':'Reservation',
    'Total à payer':'Total Due',
    'Crédit boutique':'Store Credit',

    // Héro par défaut
    'Nouvelle Collection Printemps 2024':'New Spring 2024 Collection',
    "L'élégance au quotidien":'Everyday Elegance',
    "L'Élégance Authentique":'Authentic Elegance',
    'Nouvelle Collection':'New Collection',
    'Nouvelle diapo':'New Slide',
    'Découvrir':'Discover', 'Découvrir →':'Discover →',
    'Voir toute la collection':'View the Full Collection',
    'Voir tous les articles':'View All Items',

    // Sections boutique
    'De la même collection':'From the Same Collection',
    'Vous aimerez aussi':'You Might Also Like',
    'Collections à venir':'Collections Coming Soon',
    'Magasiner maintenant':'Shop Now',
    'Commande de 150 $ et plus':'Orders of $150+',
    'Livraison gratuite partout au Canada. Retours faciles sous 30 jours. Paiement sécurisé.':'Free shipping across Canada. Returns accepted within 30 days (see conditions). Secure payment.',
    'Livraison gratuite partout au Canada. Retour possible sur 30 jours (voir conditions). Paiement sécurisé.':'Free shipping across Canada. Returns accepted within 30 days (see conditions). Secure payment.',
    'Sélection de la semaine':"This Week's Selection",
    'Coups de Coeur':'Our Favorites',
    'Nos univers':'Our Universes',
    'Nos Collections':'Our Collections',

    // Filtres / étiquettes boutique
    'Robes':'Dresses', 'Hauts':'Tops', 'Pantalons':'Pants',
    'Jupes':'Skirts', 'Manteaux':'Coats', 'Chaussures':'Shoes',
    'Hauts & Blouses':'Tops & Blouses', 'Pantalons & Jeans':'Pants & Jeans',
    'Manteaux & Vestes':'Coats & Jackets',

    // Étiquettes produit / badge (incl. variantes MAJUSCULES des badges promo)
    'Nouveau':'New', 'Vedette':'Featured', 'Solde':'Sale', 'Populaire':'Popular',
    'Rupture':'Out of Stock',
    'NOUVEAU':'NEW', 'SOLDE':'SALE', 'SOLDES':'SALE', 'VEDETTE':'FEATURED', 'POPULAIRE':'POPULAR', 'EXCLUSIF':'EXCLUSIVE', 'PROMO':'PROMO', 'LIQUIDATION':'CLEARANCE',

    // Navigation
    'Accueil':'Home', 'Boutique':'Shop',
    'Nouveautés':'New Arrivals', 'Promotions':'Promotions',
    'Cartes cadeaux':'Gift Cards',
    'Mon profil':'My Profile',

    // Témoins (cookies)
    'Ce site utilise des':'This site uses',
    'pour mémoriser votre panier':'to remember your cart',

    // Admin — produits
    'Ajouter un produit':'Add a Product', 'Nouveau produit':'New Product',
    'Modifier le produit':'Edit Product', 'Supprimer le produit':'Delete Product',
    'Nom du produit':'Product Name', 'Description du produit':'Product Description',
    'Prix de vente':'Sale Price', 'Prix régulier':'Regular Price',
    'Catégorie':'Category', 'Inventaire':'Stock', 'Actif':'Active', 'Inactif':'Inactive',
    'Mis en avant':'Featured', 'Image du produit':'Product Image',
    'Gestion des produits':'Product Management', 'Liste des produits':'Product List',
    'Enregistrer le produit':'Save Product',
    'Aucun produit':'No Products',
    'Voir le produit en boutique':'View Product in Shop',

    // Admin — commandes
    'Gestion des commandes':'Order Management', 'Liste des commandes':'Order List',
    'Détails de la commande':'Order Details', 'Mettre à jour le statut':'Update Status',
    'Numéro de suivi':'Tracking Number', 'Notes administrateur':'Admin Notes',
    'Envoyer une notification':'Send Notification',
    'Marquer comme expédiée':'Mark as Shipped',
    'Marquer comme livrée':'Mark as Delivered',

    // Admin — clients
    'Gestion des clients':'Customer Management', 'Liste des clients':'Customer List',
    'Détails du client':'Customer Details',
    'Historique des achats':'Purchase History',
    'Créé le':'Created on', 'Dernière connexion':'Last Login',

    // Admin — général
    'Tableau de bord':'Dashboard', 'Paramètres':'Settings',
    'Configuration':'Configuration', 'Aperçu':'Overview',
    'Statistiques':'Statistics', 'Rapports':'Reports',
    'Enregistrer les modifications':'Save Changes',
    'Réinitialiser':'Reset', 'Exporter':'Export', 'Importer':'Import',
    'Rechercher...':'Search...', 'Filtrer':'Filter',
    'Aucun résultat':'No results', 'Chargement':'Loading',
    'Erreur':'Error', 'Succès':'Success', 'Avertissement':'Warning',
    'Confirmation requise':'Confirmation Required',
    'Cette action est irréversible.':'This action cannot be undone.',
    'Êtes-vous sûr ?':'Are you sure?',

    // Admin — boutique / homepage
    'Page d\'accueil':'Home Page', 'Sections de la page d\'accueil':'Home Page Sections',
    'Modifier le contenu':'Edit Content', 'Aperçu boutique →':'Shop Preview →',
    'Réinitialiser':'Reset', 'Ordre et visibilité':'Order & Visibility',
    'Diaporama plein écran':'Full-Screen Slideshow', 'Grille des catégories':'Category Grid',
    'Produits mis en avant':'Featured Products', 'Cartes des collections actives':'Active Collection Cards',
    'Bannière bas de page avec CTA':'Footer Banner with CTA',

    // Admin — navigation
    'Éléments du menu':'Menu Items', 'Ajouter un élément':'Add Item',
    'Sous-menu':'Submenu', 'Lien personnalisé':'Custom Link',

    // Admin — facturation
    'Gestion des factures':'Invoice Management', 'Créer une facture':'Create Invoice',
    'Facture payée':'Paid Invoice', 'Facture en attente':'Pending Invoice',

    // Boutique — pages statiques
    'Toute la Collection':'All Collections',
    'Livraison offerte':'Free Delivery', 'Commande de 150 $ et plus':'Orders of $150+',

    // Auth — formulaires login
    'Adresse courriel':'Email Address', 'Bienvenue !':'Welcome!',
    'Connectez-vous à votre compte':'Sign in to your account',
    'Créez votre compte':'Create your account',
    'Nom':'Last Name', 'Prénom':'First Name',

    // Compte client — profil
    'Informations personnelles':'Personal Information',
    'Modifier le mot de passe':'Change Password',
    "L'adresse courriel ne peut pas être modifiée ici.":'Email address cannot be changed here.',
    "Votre profil a été mis à jour.":'Your profile has been updated.',
    'Adresse de livraison préférée':'Preferred Shipping Address',
    'Aucune adresse enregistrée.':'No saved address.',
    'Enregistrer le profil':'Save Profile',

    // Compte client — commandes table
    'Articles':'Items', 'Commande':'Order', 'Suivi':'Tracking',
    'Vous n\'avez pas encore passé de commande.':'You haven\'t placed any orders yet.',
    'Découvrir la boutique':'Discover the Shop',
    '↩ Retour (30 j)':'↩ Return (30 d)',
    'Facture':'Invoice',
    'article':'item', 'articles':'items',

    // Retours
    'Demande de retour envoyée.':'Return request submitted.',
    'Initier un retour':'Initiate a Return',
    'Faire une demande de retour':'Submit a Return Request',
    'Connectez-vous à votre compte pour initier un retour.':'Sign in to your account to initiate a return.',
    'Retour à la boutique':'Back to Shop',
    'Retrouvez vos commandes dans votre compte et cliquez sur « Retour ».':'Find your orders in your account and click "Return".',

    // FAQ / Contact
    'Foire aux questions':'Frequently Asked Questions',
    'Posez-nous votre question':'Ask us your question',
    'Formulaire de contact':'Contact Form',
    'Envoyez-nous un message':'Send us a message',
    'Heures d\'ouverture':'Business Hours',

    // Recherche
    'Rechercher produits, collections…':'Search products, collections…',
    'Résultats de recherche':'Search Results',
    'Aucun produit ne correspond à votre recherche.':'No products match your search.',
    'Essayez d\'autres termes.':'Try other terms.',

    // Divers visibles
    'Voir plus':'View More', 'Voir moins':'View Less',
    'Fermer':'Close', 'Ouvrir':'Open',
    'Copier le code':'Copy Code',
    '30 j':'30 d',
    'Retour en cours':'Return pending',
    // Recherche, badges et titres de politiques restés en français (2026-10-07).
    'En solde':'On sale', 'Nouveauté':'New', 'Produits':'Products', 'Vente finale':'Final sale', 'résultats':'results', 'Voir tous les résultats':'See all results', 'Rechercher…':'Search…', 'Expédition & Livraison':'Shipping & Delivery', 'Conditions d\'utilisation des codes promotionnels':'Promotional Code Terms of Use',
    // Statuts de commande et onglet du compte restés en français en anglais (2026-10-07).
    'En préparation':'Preparing', 'Vérification':'Verification', 'En livraison':'Shipping', 'Vie privée':'Privacy',
    'Mes retours':'My Returns',
    'Vous n\'avez pas encore passé de commande.':'You haven\'t placed any orders yet.',
    'Découvrir la boutique':'Discover the Shop',
    'Livraison gratuite partout au Canada':'Free shipping across Canada',
    'Partager sur':'Share on',
    'Haut de page':'Back to Top',

    // Formulaires — placeholders et hints
    'Laisser vide pour conserver':'Leave blank to keep current',
    'Répéter le nouveau mot de passe':'Repeat new password',
    'Les mots de passe ne correspondent pas.':'Passwords do not match.',
    'Profil mis à jour et synchronisé !':'Profile updated!',
    'Enregistrement…':'Saving…',

    // Recherche
    'Aucun résultat pour':'No results for',
    'Voir tous les résultats pour':'View all results for',

    // Pages d'erreur
    'Page introuvable':'Page Not Found',
    "Cette page n'existe pas ou a été supprimée.":'This page does not exist or has been deleted.',

    // Divers
    'Enregistrer les modifications':'Save Changes',
    'Informations personnelles':'Personal Information',
    'Adresse de livraison préférée':'Preferred Shipping Address',
    "L'adresse courriel ne peut pas être modifiée ici.":'Email address cannot be changed here.',

    // Retours — service pages
    'Demande de retour soumise. Nous vous contacterons sous 2 jours ouvrables.':'Return request submitted. We will contact you within 2 business days.',
    'Vous devez être connecté pour initier un retour.':'You must be signed in to initiate a return.',
    'Votre satisfaction est notre priorité.':'Your satisfaction is our priority.',
    'Vous n\'avez pas trouvé votre réponse ?':'Didn\'t find your answer?',
    'Aucune question enregistrée pour l\'instant.':'No questions have been added yet.',

    // Collections — admin save-time auto-translate
    'Collections':'Collections',

    // Couleurs (noms français → anglais)
    'rouge':'red', 'bleu':'blue', 'noir':'black', 'blanc':'white',
    'rose':'pink', 'vert':'green', 'jaune':'yellow', 'gris':'grey',
    'beige':'beige', 'violet':'purple', 'marine':'navy', 'bordeaux':'burgundy',
    'turquoise':'turquoise', 'camel':'camel', 'ivoire':'ivory', 'crème':'cream',
    'nude':'nude', 'orange':'orange', 'corail':'coral', 'terracotta':'terracotta',
    'kaki':'khaki', 'olive':'olive', 'taupe':'taupe', 'chocolat':'chocolate',
    'cognac':'cognac', 'prune':'plum', 'lavande':'lavender', 'lilas':'lilac',
    'émeraude':'emerald', 'menthe':'mint', 'pêche':'peach', 'saumon':'salmon',
    'fuchsia':'fuchsia', 'moutarde':'mustard', 'rouille':'rust',
    'rouge vif':'bright red', 'bleu marine':'navy blue', 'rose poudré':'powder pink',
    'blanc cassé':'off-white', 'gris anthracite':'dark grey', 'vert kaki':'khaki green',
    'bleu ciel':'sky blue', 'rouge bordeaux':'burgundy red', 'rose gold':'rose gold',
    'bleu nuit':'midnight blue', 'gris perle':'pearl grey', 'multicolore':'multicolour',
    'bleu denim':'denim blue', 'bleu royal':'royal blue', 'gris chiné':'heather grey',
    'gris clair':'light grey', 'gris foncé':'dark grey', 'gris souris':'mouse grey',
    'bleu pétrole':'petrol blue', 'bleu glacier':'glacier blue', 'vert foncé':'dark green',
    'sauge':'sage', 'pistache':'pistachio', 'forêt':'forest', 'mousse':'moss',

    // Page produit — libellés
    '* Les couleurs peuvent légèrement varier entre l\'affichage en ligne et l\'article original.':'* Colors may slightly vary between online display and the actual item.',
    'Non inventorié':'Not Inventoried',
    'Plus que':'Only',
    'en inventaire':'in stock',
    '✦ Sauvegarder pour un look':'✦ Save for a look',
    '✓ Sauvegardé · Parcourez la boutique pour combiner':'✓ Saved · Browse the shop to combine',
    'Remplacer l\'article sauvegardé':'Replace saved item',
    'Créer un look avec':'Create a look with',
    '+ Panier':'+ Cart',

    // Filtres boutique
    'Aucun article trouvé':'No items found',
    'Essayez d\'autres filtres ou termes de recherche.':'Try different filters or search terms.',
    'Voir tous les articles':'View all items',
    'Nom A-Z':'Name A-Z',
    'Enfants':'Children', 'Bébé (0-2)':'Baby (0-2)',
    'Juniors (13-17)':'Juniors (13-17)', 'Enfant (3-12)':'Children (3-12)',
    'Élégant':'Elegant', 'Soirée':'Evening', 'Bohème':'Bohemian',
    'Tous':'All',

    // Badges confiance produit
    'Livraison gratuite dès 150 $':'Free shipping on $150+',
    'Retours gratuits sous 30 jours':'Free returns within 30 days',
    'Retour non autorisé pour ce produit':'Returns not accepted for this product',
    'Les retours ne sont pas acceptés pour cet article.':'Returns are not accepted for this item.',
    'VENTE FINALE':'FINAL SALE',
    'LIQUIDATION':'CLEARANCE',
    'Emballage éco-responsable':'Eco-friendly packaging',

    // Filtres photo produit
    'Doux':'Soft', 'Vif':'Vivid', 'Chaud':'Warm', 'Frais':'Cool', 'N&B':'B&W',

    // Salutations
    'Bonjour':'Hello',

    // Relevé de compte — billing
    'Résumé du compte':'Account Summary',
    'Total facturé':'Total Billed',
    'Total payé':'Total Paid',
    'Solde dû':'Balance Due',
    'Imprimer l\'état de compte':'Print Account Statement',
    '💳 Crédits boutique':'💳 Store Credits',
    '💳 Vos crédits boutique actifs':'💳 Your Active Store Credits',
    'utilisables à l\'achat':'usable at checkout',
    'expire le':'expires on',
    'Ces crédits s\'appliquent automatiquement lors de votre prochain achat.':'These credits apply automatically on your next purchase.',
    'Aucune facture':'No invoices',
    'Vos factures apparaîtront ici après vos achats.':'Your invoices will appear here after your purchases.',
    'Mes Factures':'My Invoices',
    'Voir':'View',
    'Non payée':'Unpaid', 'Payée':'Paid', 'En retard':'Overdue',
    'Commande démo':'Demo Order',
    'Facturé à':'Billed To', 'Livré à':'Shipped To',
    'Émise:':'Issued:', 'Échéance:':'Due:', 'Payée le:':'Paid on:',
    'Commande:':'Order:', 'Facture':'Invoice',
    '✓ PAYÉE':'✓ PAID', '⚠ EN RETARD':'⚠ OVERDUE', '⏳ EN ATTENTE DE PAIEMENT':'⏳ AWAITING PAYMENT',
    '🎭 COMMANDE DÉMO':'🎭 DEMO ORDER',

    // Widget newsletter offre
    '10% DE RABAIS!':'10% OFF!',
    'DE RABAIS!':'OFF!',
    'Inscrivez-vous à notre infolettre et recevez votre rabais de bienvenue sur votre première commande !':'Subscribe to our newsletter and receive your welcome discount on your first order!',
    'Entrez votre adresse courriel':'Enter your email address',
    'Vous êtes déjà inscrit(e) !':'You\'re already subscribed!',
    'Vous bénéficiez déjà de notre infolettre et de toutes nos offres exclusives.':'You already benefit from our newsletter and all our exclusive offers.',
    'Votre code vous a été envoyé par courriel.':'Your code has been sent to you by email.',
    'Votre code de bienvenue :':'Your welcome code:',
    'Valable pour 1 commande · Expire le':'Valid for 1 order · Expires',
    '· Non cumulable':'· Cannot be combined',

    // Guide des tailles — en-têtes de tableau
    'Taille':'Size', 'Buste (cm)':'Bust (cm)', 'Taille (cm)':'Waist (cm)', 'Hanches (cm)':'Hips (cm)',
    'Tour de taille (cm)':'Waist (cm)', 'Tour de hanches (cm)':'Hips (cm)',
    'Hauts, Blouses & Robes':'Tops, Blouses & Dresses', 'Pantalons & Jupes':'Pants & Skirts',
    'Guide des Tailles':'Size Guide', 'Trouvez la taille parfaite pour vous':'Find your perfect size',
    // Pages de service — titres et sous-titres par défaut
    'Foire aux questions':'Frequently Asked Questions',
    'Trouvez rapidement les réponses à vos questions.':'Quickly find the answers to your questions.',
    'Contactez-nous':'Contact us', 'Notre équipe est à votre disposition':'Our team is here for you',
    'Retours & Échanges':'Returns & Exchanges', 'Votre satisfaction est notre priorité':'Your satisfaction is our priority',
    // Pied de page de la boutique
    'Toutes les collections':'All collections', 'Hauts & Blouses':'Tops & Blouses',
    'Pantalons & Jeans':'Pants & Jeans',
    'Service Client':'Customer Service', 'Retours & Échanges':'Returns & Exchanges',
    'Nos politiques':'Our Policies',
    'Guide des Tailles':'Size Guide', 'Mon Compte':'My Account',
    'Mes commandes':'My orders', 'Créer un compte':'Create an account',
    'Nos engagements':'Our commitments', 'Livraison offerte':'Free shipping',
    'dès 150 $ au Canada':'on orders over $150 in Canada',
    'Retours faciles':'Easy returns', 'sous 30 jours':'within 30 days',
    'Paiement sécurisé':'Secure payment', 'transactions protégées':'protected transactions',

    // Brand slogans (navbar tagline)
    'ÉLÉGANCE · RAFFINEMENT · STYLE':'ELEGANCE · REFINEMENT · STYLE',
    'RAFFINEMENT · STYLE':'REFINEMENT · STYLE',
    'STYLE · RAFFINEMENT · ÉLÉGANCE':'STYLE · REFINEMENT · ELEGANCE',

    // Section eyebrows (homepage blocks)
    'EXPLORER PAR CATÉGORIE':'EXPLORE BY CATEGORY',
    'Explorer par catégorie':'Explore by category',
    'NOUVELLE COLLECTION':'NEW COLLECTION',
    'Nouvelle collection':'New collection',
    'NOUVELLE COLLECTION 2025':'NEW COLLECTION 2025',
    'NOUVELLE COLLECTION 2026':'NEW COLLECTION 2026',
    'NOUVELLE COLLECTION 2027':'NEW COLLECTION 2027',
    'NOS COLLECTIONS':'OUR COLLECTIONS',
    'COLLECTIONS':'COLLECTIONS',
    'SÉLECTION DE LA SEMAINE':"THIS WEEK'S SELECTION",
    'NOS UNIVERS':'OUR UNIVERSES',
    'LIVRAISON OFFERTE':'FREE DELIVERY',
    'COUP DE CŒUR':'OUR FAVORITES',
    'COUPS DE CŒUR':'OUR FAVORITES',
    'Nos univers':'Our Universes',
    // Common hero CTAs
    'Voir les robes':'Shop dresses', 'Explorer les robes':'Shop dresses',
    'Voir les hauts':'Shop tops', 'Explorer les hauts':'Shop tops',
    'Voir les manteaux':'Shop coats', 'Explorer les manteaux':'Shop coats',
    'Voir les pantalons':'Shop pants', 'Explorer les pantalons':'Shop pants',
    'Voir les jupes':'Shop skirts', 'Explorer les jupes':'Shop skirts',
    'Voir les chaussures':'Shop shoes', 'Explorer les chaussures':'Shop shoes',
    'Voir les accessoires':'Shop accessories', 'Explorer les accessoires':'Shop accessories',
    'Voir la collection':'View the collection', 'Explorer la collection':'Explore the collection',
    'Voir les nouveautés':'Shop new arrivals', 'Explorer les nouveautés':'Shop new arrivals',
    'Voir les soldes':'Shop sale', 'Explorer les soldes':'Shop sale',
    'Magasiner maintenant':'Shop now', 'En savoir plus':'Learn more',

    // Couleurs composées supplémentaires
    'vert forêt':'forest green', 'vert olive':'olive green', 'vert sauge':'sage green',
    'vert menthe':'mint green', 'vert émeraude':'emerald green', 'vert pistache':'pistachio green',
    'rouge cerise':'cherry red', 'rouge framboise':'raspberry red', 'rouge tomate':'tomato red',
    'rose pâle':'pale pink', 'rose bonbon':'candy pink', 'rose nude':'nude pink',
    'jaune soleil':'sun yellow', 'jaune pâle':'pale yellow', 'jaune moutarde':'mustard yellow',
    'gris argenté':'silver grey', 'gris béton':'concrete grey',
    'bleu lavande':'lavender blue', 'bleu turquoise':'turquoise blue',
    'blanc pur':'pure white', 'noir intense':'intense black', 'noir mat':'matte black',
    'brun':'brown', 'brun chocolat':'chocolate brown', 'brun noisette':'hazelnut brown',
    'argent':'silver', 'or':'gold', 'bronze':'bronze', 'cuivre':'copper',
    'floral':'floral', 'imprimé':'printed', 'rayé':'striped', 'à carreaux':'plaid',
    'léopard':'leopard', 'zébré':'zebra', 'camouflage':'camouflage',

    // ── Mots/fragments dynamiques pour notifications ──────────
    'ajouté au panier !':'added to cart!',
    'Quantité non disponible — il reste':'Insufficient quantity — only',
    'unité en inventaire':'unit in stock',
    'unités en inventaire':'units in stock',
    'déjà au panier':'already in cart',
    'unité disponible pour':'unit available for',
    'unités disponibles pour':'units available for',
    'Maximum':'Maximum',
    'adresse':'address',
    'facturation':'billing',
    'carte':'card',
    'enregistré dans votre profil.':'saved to your profile.',
    'enregistrés dans votre profil.':'saved to your profile.',
    // Bandeau livraison
    'Livraison au':'Shipping to',
    'Canada uniquement':'Canada only',
    "Nous n'expédions pas à l'international pour le moment.":"We don't ship internationally at this time.",

    // ── Notifications Toast — messages fixes ──────────────────

    // Panier & stock
    'ajouté au panier !':'added to cart!',
    'Inventaire épuisé pour la taille':'Out of stock for size',
    'Aucun crédit boutique disponible.':'No store credits available.',
    'Ce produit n\'est pas encore inventorié et ne peut pas être acheté.':'This product is not yet in inventory and cannot be purchased.',
    'Article retiré du panier.':'Item removed from cart.',
    'Articles épuisés retirés du panier.':'Out-of-stock items removed from cart.',
    'Articles épuisés retirés — vous serez avisé(e) à':'Out-of-stock items removed — you\'ll be notified at',
    'dès le retour en inventaire.':'when back in stock.',
    'Inventaire insuffisant pour :':'Insufficient stock for:',
    'Veuillez ajuster votre panier.':'Please adjust your cart.',
    '⏱ Réservation expirée — votre panier est conservé mais l\'inventaire n\'est plus garanti.':'⏱ Reservation expired — your cart is saved but stock is no longer guaranteed.',
    // Rappels stock
    'Rappel enregistré ! Vous serez avisé(e) à':'Reminder set! You\'ll be notified at',
    'Rappel activé ! Vous serez avisé(e) à':'Reminder activated! You\'ll be notified at',
    'dès que l\'inventaire sera disponible.':'as soon as stock is available.',
    'dès que':'as soon as',
    'sera disponible.':'is available.',
    'Vous êtes déjà inscrit(e) à ce rappel.':'You\'re already registered for this reminder.',
    // Paiement — options de paiement
    'Carte de crédit / Débit':'Credit / Debit Card',
    '4 × aux 2 sem. · sans intérêts':'4 × every 2 wks · no interest',
    '4× · AUX 2 SEMAINES · SANS INTÉRÊTS':'4× · EVERY 2 WEEKS · NO INTEREST',
    'Versements aux 2 semaines · Cliquez sur « Passer la commande » pour continuer vers Afterpay':'Payments every 2 weeks · Click "Place Order" to continue to Afterpay',
    'Payer avec Afterpay':'Pay with Afterpay',
    'Payer avec Apple Pay':'Pay with Apple Pay',
    'Afterpay non disponible pour ce montant':'Afterpay unavailable for this amount',
    'Paiement Afterpay annulé — commande non passée.':'Afterpay payment cancelled — order not placed.',
    'Apple Pay n\'est pas disponible sur cet appareil / navigateur.':'Apple Pay is not available on this device / browser.',
    'Cliquez sur « Payer avec Apple Pay » pour authentifier via Touch ID ou Face ID.':'Click "Pay with Apple Pay" to authenticate with Touch ID or Face ID.',
    'Carte enregistrée :':'Saved card:',
    'champs pré-remplis':'fields pre-filled',
    'Mode sandbox (test)':'Sandbox mode (test)',
    'Carte de test Square :':'Square test card:',
    'Les cartes de débit (Visa Débit, Interac) sont acceptées en production — le sandbox Square n\'accepte que ses propres numéros de test.':'Debit cards (Visa Debit, Interac) are accepted in production — Square sandbox only accepts its own test numbers.',
    'Paiement non complété.':'Payment not completed.',
    // Paiement — validation
    'Veuillez entrer un courriel valide.':'Please enter a valid email.',
    'Veuillez entrer une adresse courriel valide.':'Please enter a valid email address.',
    'Mot de passe trop court — minimum 8 caractères.':'Password too short — minimum 8 characters.',
    'Un compte existe déjà avec ce courriel. Connectez-vous ou continuez en tant qu\'invité.':'An account already exists with this email. Sign in or continue as a guest.',
    'Le formulaire de paiement Square n\'a pas pu s\'initialiser. Rechargez la page et réessayez.':'The Square payment form could not be initialized. Please reload and try again.',
    'Vérifiez les informations de paiement.':'Please check your payment information.',
    'La commande ne peut pas être passée : aucun identifiant de paiement Square reçu. Réessayez ou vérifiez la configuration Square.':'Order cannot be placed: no Square payment ID received. Retry or check your Square configuration.',
    'Paiement refusé :':'Payment declined:',
    'Erreur réseau Square :':'Square network error:',
    // Auth
    'Bienvenue,':'Welcome,',
    'Votre compte a été créé.':'Your account has been created.',
    'Mot de passe réinitialisé. Vous pouvez vous connecter.':'Password reset. You can now sign in.',
    'Accès réservé aux administrateurs.':'Admin access required.',
    'Veuillez remplir tous les champs obligatoires.':'Please fill in all required fields.',
    'Montant minimum : 10 $.':'Minimum amount: $10.',
    // Shop / Outfit
    'Agencement réinitialisé.':'Outfit reset.',
    'sauvegardé — parcourez la boutique pour choisir un article à combiner !':'saved — browse the store to pick an item to pair with it!',
    // Facturation
    'Facture introuvable.':'Invoice not found.',
    'Facture marquée comme payée.':'Invoice marked as paid.',
    'Statut de paiement annulé.':'Payment status cancelled.',
    'Facture supprimée.':'Invoice deleted.',
    'Choisissez un client.':'Select a customer.',
    // Promotions & coupons
    'Code et valeur requis.':'Code and value required.',
    'Ce code existe déjà.':'This code already exists.',
    'Coupon créé !':'Coupon created!',
    'Coupon mis à jour !':'Coupon updated!',
    'Montant invalide.':'Invalid amount.',
    'Offre créée ! Bannière activée.':'Offer created! Banner activated.',
    'Offre mise à jour !':'Offer updated!',
    'Nom requis.':'Name required.',
    'Message requis.':'Message required.',
    'Texte du badge requis.':'Badge text required.',
    'Promotion créée !':'Promotion created!',
    'Promotion mise à jour !':'Promotion updated!',
    'Valeur de rabais invalide.':'Invalid discount value.',
    'Sélectionnez au moins une catégorie.':'Select at least one category.',
    // Commandes / profil
    'Commande annulée.':'Order cancelled.',
    'Profil mis à jour.':'Profile updated.',
    'Mot de passe modifié.':'Password changed.',
    'Adresse enregistrée.':'Address saved.',
    // Paiements / Square
    'Configuration Square sauvegardée.':'Square configuration saved.',
    // Newsletter (client)
    'Vous êtes maintenant abonné(e) !':'You\'re now subscribed!',
    'Merci pour votre abonnement !':'Thank you for subscribing!',
    'Courriel invalide.':'Invalid email.',
    'Adresse courriel invalide.':'Invalid email address.',
    // Général
    'Lien copié !':'Link copied!',
    'Erreur.':'Error.',
    'Enregistré.':'Saved.',
    'Supprimé.':'Deleted.',
    'Erreur de chargement.':'Loading error.',
    'Opération réussie.':'Operation successful.',
    'Connexion requise.':'Sign in required.',
    'Veuillez vous connecter.':'Please sign in.',
    // Connexion / réinitialisation — textes RENDUS PAR LE SERVEUR (turso-proxy.php),
    // traduits à l'affichage par t() dans auth.js (le PHP reste en français).
    'Mot de passe incorrect.':'Incorrect password.',
    'Identifiant ou courriel introuvable.':'No account found for this email.',
    // (2026-10-25, audit H1-10) le serveur ne dit plus lequel des deux est faux, et compte les essais.
    'Identifiant ou mot de passe incorrect.':'Incorrect username or password.',
    'Trop de tentatives. Réessayez dans quelques minutes.':'Too many attempts. Please try again in a few minutes.',
    'Erreur de connexion au serveur. Réessayez.':'Could not reach the server. Please try again.',
    'Identifiants invalides.':'Invalid credentials.',
    'Ce compte a été fermé. Contactez-nous si vous souhaitez le réactiver.':'This account has been closed. Contact us if you would like to reactivate it.',
    'Ce compte a été désactivé.':'This account has been deactivated.',
    'Le mot de passe doit contenir au moins 8 caractères.':'Password must be at least 8 characters.',
    'Lien invalide. Veuillez refaire une demande.':'Invalid link. Please request a new one.',
    'Ce lien a expiré ou a déjà été utilisé. Veuillez refaire une demande.':'This link has expired or has already been used. Please request a new one.',
    'Ce lien de réinitialisation est invalide ou a expiré.':'This reset link is invalid or has expired.',
    'Enregistrer le nouveau mot de passe':'Save new password',
    'Envoi en cours…':'Sending…',
    // Panier / caisse
    'Aucune autre destination pour le moment':'No other destinations at the moment',
    'État / Région / Province':'State / Region / Province',
    'Voir les articles éligibles':'See eligible items',
    'Ajoutez':'Add', 'de plus et obtenez':'more and get', "l'autre gratuitement":'the other one free',
    'gratuits':'free', 'de plus pour obtenir':'more to get', 'un article gratuit':'a free item',
    'de plus pour profiter de':'more to get',
    'Promotion activée':'Promotion applied',
    'taxes':'taxes',
    'Transaction sécurisée':'Secure transaction',
    'Livraison gratuite obtenue !':'You\'ve unlocked free shipping!',
    'Progression vers la livraison gratuite':'Progress toward free shipping',
    'Payer avec':'Pay with',
    'Articles épuisés retirés du panier. Le rappel de réassort n\'a pas pu être enregistré.':'Sold-out items removed from your cart. The restock reminder could not be saved.',
    'Votre rappel n\'a pas pu être enregistré — vérifiez votre connexion et réessayez.':'Your reminder could not be saved — check your connection and try again.',
    'Vous avez déjà un compte ?':'Already have an account?',
    'Connectez-vous':'Sign in',
    // La caisse (2026-10-13, vu au rendu en anglais : ces deux-là restaient en français).
    'Coordonnées':'Contact details', 'Déjà client ?':'Already a customer?',
    // Noms pour lecteurs d'écran (2026-10-13, audit d'accessibilité).
    'Afficher le sous-menu':'Show submenu',
    'pour retrouver cette commande dans votre historique.':'to find this order in your order history.',
    'Vous resterez sur cette page et vos informations déjà saisies seront conservées.':'You will stay on this page and the information you have already entered will be kept.',
    'Obtenez {n} % sur votre prochaine commande':'Get {n}% off your next order',
    'Recevoir nos nouveautés et offres exclusives par courriel.':'Receive our new arrivals and exclusive offers by email.',
    'Abonnez-vous à notre infolettre — le code vous sera envoyé par courriel. Facultatif, désabonnement en tout temps.':'Subscribe to our newsletter — the code will be sent to you by email. Optional, unsubscribe at any time.',
    'Numéro de téléphone invalide.':'Invalid phone number.',
    'Paiement sur la page sécurisée de Square':'Pay on Square\'s secure page',
    'Réservation expirée — l\'inventaire sera vérifié à la confirmation.':'Reservation expired — stock will be checked when you confirm.',
    'Votre session de paiement a expiré, veuillez réessayer.':'Your payment session has expired, please try again.',
    // Compte client
    'Pour toute demande ou annulation concernant une commande, veuillez':'For any request or cancellation regarding an order, please',
    'remplir une demande de support':'submit a support request',
    'Changer le mot de passe':'Change password',
    'Langue préférée (courriels)':'Preferred language (emails)',
    'Langue utilisée pour vos courriels de commande et de communication.':'Language used for your order and communication emails.',
    'Mot de passe NON changé — réessayez.':'Password NOT changed — please try again.',
    "L'adresse courriel ne peut pas être modifiée ici. Contactez-nous pour la changer.":'Your email address cannot be changed here. Contact us to change it.',
    // Réactivation du compte (lien du courriel) — erreurs rendues par t()
    'Lien invalide.':'Invalid link.', 'Lien invalide ou expiré.':'Invalid or expired link.',
    'Ce lien de réactivation a expiré.':'This reactivation link has expired.',
    // Boutique : tiroir des filtres et tri
    'Trier les articles':'Sort items', 'Meilleur rabais':'Biggest discount',
    'Ma taille':'My size', 'en stock seulement':'in stock only', 'En stock seulement':'In stock only',
    'retirer':'remove', 'Prix minimum':'Minimum price', 'Prix maximum':'Maximum price',
    // Fiche produit
    'Produit introuvable':'Product not found', 'Vue principale':'Main view', 'Agrandir la photo':'Enlarge photo',
    // En-têtes des guides des tailles (tableaux de l'administration, passés par t())
    'Buste':'Bust', 'Tour de taille':'Waist', 'Hanches':'Hips',
    // Recommandations (titres des règles par défaut, fiche produit et panier)
    'Souvent commandés ensemble':'Frequently bought together',
    "D'autres clients ont acheté ces articles en même temps":'Other customers bought these items together',
    'Complétez votre look':'Complete your look',
    'Ces articles se marient parfaitement avec votre sélection':'These pieces go perfectly with your selection',
    'Des articles similaires sélectionnés pour vous':'Similar pieces picked for you',
    'Tendances du moment':'Trending now',
    'Les articles les plus populaires de notre boutique':'The most popular pieces in our shop',
    // ⚠ PAS de clé 'Français' : le sélecteur de langue (switcherHtml) affiche « Français »
    // en mode anglais, et applyPage() le changerait en « French ». app.js traduit sur place.
  };
const t = text => {
    if (_lang === 'fr' || !text) return text;
    const s = String(text);
    return D[s.trim()] || D[s] || s;
  };
const _MT_JUNK = /MYMEMORY WARNING|MYMEMORY ERROR|USED ALL AVAILABLE|FREE TRANSLATIONS|QUOTA|NEXT AVAILABLE IN|INVALID (SOURCE|TARGET)|PLEASE (TRY|CONTACT|SELECT)/i;
let _mmExhausted = false;
const _groqTranslateText = async (text) => {
    try {
      const ctrl = new AbortController();
      const tid  = setTimeout(() => ctrl.abort(), 6000);
      // Via le proxy serveur (op groq_chat) — la clé Groq n'est plus côté client.
      const raw = await TursoDB.groqChat({
        model:'openai/gpt-oss-120b',
        messages:[
          {role:'system',content:'Translate the user text from French to English. Keep any {{PLACEHOLDER}} tokens, numbers and prices exactly as-is. Output ONLY the translation, with no quotes, no notes.'},
          {role:'user',content:text}
        ],
        max_tokens:512, temperature:0.1, signal: ctrl.signal
      });
      clearTimeout(tid);
      if (!raw) return null;
      const tr = raw.trim().replace(/^["'`]+|["'`]+$/g,'').trim();
      return tr || null;
    } catch { return null; }
  };
const _apiTranslate = async text => {
    if (!text?.trim()) return text;
    const src   = text.trim();
    const cache = _gc();
    const key   = `en:${_h(src)}`;
    if (cache[key]) {
      // Auto-réparation : purger un avertissement d'API caché par erreur avant ce correctif.
      if (_MT_JUNK.test(cache[key])) { delete cache[key]; _pc(cache); }
      else return cache[key];
    }
    const srcNums = src.match(/\d+/g) || [];
    const _accept = (tr) => {
      if (!tr || tr.toLowerCase() === src.toLowerCase()) return null;
      if (_MT_JUNK.test(tr)) return null;                       // avertissement/quota → refus
      const trNums = tr.match(/\d+/g) || [];
      if (srcNums.some(n => !trNums.includes(n))) return null;  // chiffre perdu → refus
      return tr;
    };
    // 1) Groq d'abord (clé configurée) — pas de limite quotidienne bloquante
    const gOk = _accept(await _groqTranslateText(src));
    if (gOk) { cache[key] = gOk; _pc(cache); return gOk; }
    // 2) MyMemory en secours — sauté si le quota a déjà été constaté cette session
    if (!_mmExhausted) {
      try {
        const ctrl = new AbortController();
        const tid  = setTimeout(() => ctrl.abort(), 2500);
        const r    = await fetch(
          `https://api.mymemory.translated.net/get?q=${encodeURIComponent(src)}&langpair=fr|en&de=${encodeURIComponent('contact@sandriza.ca')}`,
          { signal: ctrl.signal }
        );
        clearTimeout(tid);
        const d  = await r.json();
        const status  = parseInt(d?.responseStatus, 10);
        const details = String(d?.responseDetails || '');
        // Quota dépassé / erreur : MyMemory répond 200 mais responseStatus 403/429
        // (ou un message d'avertissement). On coupe l'API pour la session et on garde le FR.
        if ((status && status !== 200) || _MT_JUNK.test(details)) { _mmExhausted = true; return text; }
        const tr = _accept(d?.responseData?.translatedText);
        if (tr) { cache[key] = tr; _pc(cache); return tr; }
      } catch {}
    }
    return text;
  };
const autoTranslate = async (text) => {
    if (!text?.trim()) return '';
    const inDict = D[text.trim()];
    if (inDict) return inDict;
    return _apiTranslate(text.trim());
  };
const get     = () => _lang;
const isEN    = () => _lang === 'en';
return { t, isEN, autoTranslate };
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
return { fmt };
})();
const Promo = (() => {
const KEYS = { promos:'elg_promos', coupons:'elg_coupons', giftcards:'elg_giftcards' };
const _L = (fr, en) => (typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN()) ? en : fr;
const getPromos   = () => { try { return JSON.parse(localStorage.getItem(KEYS.promos))||[]; } catch { return []; } };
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
const _getActiveDiscountsForProduct = (product) => {
    return getPromos().filter(p=>p.type==='discount'&&p.discountType!=='ensemble'&&isActive(p)).filter(p=>{
      if (p.appliesTo==='all') return true;
      if (p.appliesTo==='category') return (p.categories||[]).includes(product.category);
      if (p.appliesTo==='products') return (p.productIds||[]).includes(product.id);
      return false;
    }).sort((a,b)=>(b.priority||0)-(a.priority||0));
  };
const getDiscountedPrice = (product) => {
    const base = product.salePrice || product.price;
    // BOGO/palier ne réduisent pas le prix unitaire (dépend de la quantité au panier) —
    // seuls % et $ affichent un prix barré sur la fiche/carte produit.
    const discounts = _getActiveDiscountsForProduct(product).filter(d => d.discountType==='percent' || d.discountType==='fixed');
    if (!discounts.length) return { price:base, originalPrice:base, pct:0, hasDiscount:false };
    const d = discounts[0];
    const amt = d.discountType==='percent'
      ? parseFloat((base * d.discountValue / 100).toFixed(2))
      : Math.min(parseFloat(d.discountValue), base);
    const discountedPrice = parseFloat(Math.max(0, base - amt).toFixed(2));
    return { price:discountedPrice, originalPrice:base, pct:d.discountType==='percent'?d.discountValue:0, hasDiscount:discountedPrice<base, promoName:d.name };
  };
const getQuantityPromo = (product) => {
    const d = _getActiveDiscountsForProduct(product).find(p => p.discountType==='bogo' || p.discountType==='tiered');
    if (!d) return null;
    if (d.discountType === 'bogo') {
      const buy = Math.max(1, parseInt(d.bogoBuyQty)  || 2);
      const free = Math.max(1, parseInt(d.bogoFreeQty) || 1);
      // Offre limitée à un seul article précis : les 2 unités achetées sont forcément le même
      // produit, donc au même prix — la précision "(le moins cher)" n'a rien à clarifier et
      // est retirée. Dès que plusieurs produits distincts sont admissibles (categorie/boutique
      // entière, ou plusieurs produits choisis), elle reste utile et un lien permet de voir
      // tous les articles concernés par l'offre (voir shop.js, #shop?promo=).
      const isSingleProduct = d.appliesTo === 'products' && (d.productIds||[]).length === 1;
      const en = _L(false, true);
      const detail = en
        ? `Buy ${buy}, get ${free} free${isSingleProduct?'':' (cheapest one)'}`
        : `Achetez ${buy}, obtenez ${free} gratuit${free>1?'s':''}${isSingleProduct?'':' (le moins cher)'}`;
      const label = en ? `${buy} FOR ${Math.max(1, buy-free)}` : `${buy} POUR ${Math.max(1, buy-free)}`;
      return { promoId:d.id, type:'bogo', label, detail, buy, free, isSingleProduct };
    }
    const tiers = (d.tiers||[]).slice().sort((a,b)=>a.qty-b.qty);
    if (!tiers.length) return null;
    const en = _L(false, true);
    return { promoId:d.id, type:'tiered', label: en ? `FROM ${tiers[0].qty}: -${tiers[0].percent}%` : `DÈS ${tiers[0].qty} : -${tiers[0].percent}%`, detail:tiers.map(t=>`${t.qty}+ : -${t.percent}%`).join(' · '), tiers };
  };
const getProductBadges = (product, stacked, inline) => {
    const _now = Date.now();
    const badges = getPromos().filter(p=>p.type==='badge'&&isActive(p)).filter(p=>{
      if (p.autoExpirePerProduct && p.autoExpireDays) {
        const refDate = product.badgeResetAt || product.createdAt;
        if (refDate) {
          const ms = (p.autoExpireDays || 7) * 86400000;
          if (_now - new Date(refDate).getTime() > ms) return false;
        }
      }
      if (p.appliesTo==='all') return true;
      if (p.appliesTo==='category') return p.categories?.includes(product.category);
      if (p.appliesTo==='products') return p.productIds?.includes(product.id);
      return false;
    }).sort((a,b)=>(b.priority||0)-(a.priority||0)).slice(0,1);
    const _bTxt = b => (_L(false,true) && b.badgeTextEN) ? b.badgeTextEN : (typeof t==='function' ? t(b.badgeText||'PROMO') : (b.badgeText||'PROMO'));
    if (inline) return badges.map(b=>`<span class="badge badge-${b.badgeColor||'accent'}" style="${b.badgeColor==='custom'?`background:${b.customColor||'#C49A6C'};color:#fff`:''}">${_bTxt(b)}</span>`).join('');
    const top = stacked ? '2.5' : '0.75';
    return badges.map(b=>`<span class="badge badge-${b.badgeColor||'accent'} product-badge" style="top:${top}rem;${b.badgeColor==='custom'?`background:${b.customColor||'#C49A6C'};color:#fff`:''}">${_bTxt(b)}</span>`).join('');
  };
return { getQuantityPromo, getDiscountedPrice, getProductBadges };
})();
const Shop = (() => {
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _getCatLabel = (catKey, isEN) => {
    if (CAT_LABELS[catKey]) return t(CAT_LABELS[catKey]);
    const ic = (typeof DB !== 'undefined') ? DB.getInvCats().find(c=>c.catKey===catKey) : null;
    if (!ic) return catKey;
    return (isEN && ic.nameEN) ? ic.nameEN : (ic.name || catKey);
  };
const _translQueue = new Set();
const _scheduleNameTranslation = (p) => {
    if (!p || p.nameEN || _translQueue.has(p.id) || typeof Lang === 'undefined' || typeof DB === 'undefined') return;
    _translQueue.add(p.id);
    setTimeout(() => {
      Lang.autoTranslate(p.name).then(tr => {
        if (!tr || tr === p.name) return;
        DB.updateProductLocal(p.id, { nameEN: tr });
        if (typeof TursoDB !== 'undefined' && TursoDB.upsertPatch) {
          TursoDB.upsertPatch('products', p.id, { nameEN: tr }, null).catch(() => {});
        }
      }).catch(() => {}).finally(() => _translQueue.delete(p.id));
    }, _translQueue.size * 300); // stagger requests to avoid rate-limit
  };
const fmt = n => typeof Currency !== 'undefined' ? Currency.fmt(n) : (parseFloat(n).toFixed(2) + ' $');
const _getDiscPct = p => {
    const dp = (typeof Promo !== 'undefined') ? Promo.getDiscountedPrice(p) : null;
    if (dp && dp.hasDiscount && dp.pct > 0) return dp.pct;
    return (p.salePrice && p.salePrice < p.price) ? Math.round((1 - p.salePrice / p.price) * 100) : 0;
  };
const tagBadgeHtml = (p, extraClass) => {
    if (!p || !p.tag || p.finalSale) return '';
    const tag = p.tag;
    const ec = extraClass ? (' ' + extraClass) : '';
    if (tag.indexOf('lbl:') === 0) {
      let l = null;
      try { l = (typeof DB !== 'undefined' ? (DB.getInvMeta().labels || []) : []).find(x => x.key === tag.slice(4)); } catch (e) {}
      if (!l) return '';
      const isEN = typeof Lang !== 'undefined' && Lang.isEN();
      const txt = isEN ? (l.labelEN || l.label) : l.label;
      return `<span class="badge${ec}" style="background:${l.color||'#888'};color:${_tagContrast(l.color)}">${txt}</span>`;
    }
    const cls = tag === 'Solde' ? 'badge-error' : tag === 'Nouveau' ? 'badge-success' : 'badge-accent';
    return `<span class="badge ${cls}${ec}">${t(tag)}</span>`;
  };
const etiquettesHtml = (p, o) => {
    o = o || {};
    const _isEN = typeof Lang !== 'undefined' && Lang.isEN();
    const _discPct = _getDiscPct(p);
    const qtyPromo = o.qtyPromo !== undefined ? o.qtyPromo : ((typeof Promo !== 'undefined') ? Promo.getQuantityPromo(p) : null);
    const totalStock = o.totalStock !== undefined ? o.totalStock : Object.values(p.stock || {}).reduce((a, b) => a + Math.max(0, Number(b) || 0), 0);
    const isLookSaved = !!o.isLookSaved;
    const _etq = [];
    const _pctFin = (p.salePrice && p.salePrice < p.price) ? Math.round((1 - p.salePrice / p.price) * 100) : 0;
    if (p.finalSale) {
      _etq.push(`<span class="vt-etiq ${p.liquidation ? 'vt-etiq-liquid' : 'vt-etiq-finale'}">${p.liquidation ? (_isEN ? 'Clearance' : 'Liquidation') : (_isEN ? 'Final sale' : 'Vente finale')}${_pctFin > 0 ? ` <b>−${_pctFin}${_isEN ? '%' : ' %'}</b>` : ''}</span>`);
    } else if (_discPct > 0) {
      _etq.push(`<span class="vt-etiq vt-etiq-solde">${_isEN ? 'Sale' : 'Solde'} <b>−${_discPct}${_isEN ? '%' : ' %'}</b></span>`);
    }
    // La flamme rend l'offre plus vendeuse (2026-10-12, sa demande).
    if (qtyPromo) _etq.push(`<span class="vt-etiq vt-etiq-qte" title="${_esc(qtyPromo.detail)}"><span class="vt-flamme" aria-hidden="true">🔥</span> ${_esc(qtyPromo.label)}</span>`);
    if (p.tag && !(p.tag === 'Solde' && _discPct > 0)) { const b = tagBadgeHtml(p, 'vt-etiq'); if (b) _etq.push(b); }
    if (!p.finalSale && typeof Promo !== 'undefined') {
      const pb = Promo.getProductBadges(p, false, true);
      if (pb) _etq.push(pb.replace(/class="badge /g, 'class="vt-etiq badge '));
    }
    if (!p._preview && totalStock > 0 && DB.isHot(p.id)) _etq.push(`<span class="vt-etiq vt-etiq-chaud" title="${_isEN ? 'One of our best sellers right now' : 'Un de nos articles les plus vendus en ce moment'}">${_isEN ? 'Best seller' : 'Très demandé'}</span>`);
    // (8.29.0) Seconde main : l'étiquette dit l'état de la pièce.
    if (p.secondeMain) { const _et = (DB.ETATS_SECONDE_MAIN || {})[p.secondeMain.etat]; _etq.unshift(`<span class="vt-etiq vt-etiq-sm">${_isEN ? 'Pre-loved' : 'Seconde main'}${_et ? ' · ' + (_isEN ? _et[1] : _et[0]) : ''}</span>`); }
    // (8.27.0) Épuisé MAIS précommandable : l'étiquette le dit au lieu de « Épuisé ».
    if (!p._preview && totalStock === 0) _etq.push(DB.precoActive(p) && p.sku
      ? `<span class="vt-etiq vt-etiq-preco">${_isEN ? 'Pre-order' : 'Précommande'}</span>`
      : `<span class="vt-etiq vt-etiq-epuise">${t('Épuisé')}</span>`);
    if (szEnsembleN(p)) _etq.push(`<span class="vt-etiq vt-etiq-ens">${szEnsembleEtiq(p, _isEN)}</span>`);   // (2026-12-08) fiche d'ensemble
    // (2026-10-30, sa demande) l'article gardé pour un look n'a PLUS d'étiquette « Agencement » : une petite icône
    // discrète dans le coin bas droit de la photo (renderProductCard, .pc-look-ico).
    return _etq.length ? `<div class="vt-etiquettes vt-etiq-photo">${_etq.join('')}</div>` : '';
  };
const renderProductCard = (p) => {
    const _isEN = typeof Lang !== 'undefined' && Lang.isEN();
    if (_isEN && !p.nameEN) _scheduleNameTranslation(p);
    // (2026-10-25, audit G19) le nom ÉCHAPPÉ une fois pour toutes : un « < » ou un « & » cassait la carte.
    const pName = _esc((_isEN && p.nameEN) ? p.nameEN : p.name);
    const dPrice = (typeof Promo !== 'undefined') ? Promo.getDiscountedPrice(p) : null;
    const _discPct = _getDiscPct(p);
    const price = (dPrice && dPrice.hasDiscount)
      ? `<span class="price-line"><span class="product-price product-price-sale">${fmt(dPrice.price)}</span><span class="product-price-original">${fmt(dPrice.originalPrice)}</span></span>`
      : p.salePrice
        ? `<span class="price-line"><span class="product-price product-price-sale">${fmt(p.salePrice)}</span><span class="product-price-original">${fmt(p.price)}</span></span>`
        : `<span class="product-price">${fmt(p.price)}</span>`;
    const totalStock = Object.values(p.stock||{}).reduce((a,b)=>a+Math.max(0, Number(b) || 0),0);   // (8.27.0) sous zéro = précommandes
    const qtyPromo = (typeof Promo !== 'undefined') ? Promo.getQuantityPromo(p) : null;
    /* ⚠ LE REPLI QUAND L'IMAGE NE RÉPOND PAS (2026-08-22). Ses mots : « une
       fiche sans image est pire qu'une image lente ». Depuis que les images
       vivent dans R2 et non plus dans la fiche, une adresse peut ne rien
       rendre (objet effacé, seau inaccessible) — et le navigateur affiche
       alors sa petite icône d'image cassée, ce qui est PIRE que rien.
       `onerror` retire l'image ; l'aplat de couleur du conteneur, posé
       ci-dessous, reprend sa place. Il sert aussi pendant le chargement.
       ⚠ `onerror=null` d'abord : sans ça, un navigateur qui échoue à charger
       une seconde fois rappellerait le gestionnaire en boucle. */
    const imgHtml = p.image
      ? `<img ${szVigAttrs(p.image)} class="product-img-real" alt="${pName}" loading="lazy" onload="window.szFond&&szFond(this)" onerror="if(window.szVigRepli&&szVigRepli(this))return;this.onerror=null;this.style.display='none'">`
      /* SANS PHOTO (2026-10-16, sa capture) : le client voyait « Ajouter une photo pour visualiser » — une consigne
         d administration — sur un aplat de la couleur du produit qui jurait avec les autres tuiles. Le client voit
         maintenant le MÊME cadre que les autres et « Photo à venir » ; l aperçu de l administration garde sa consigne. */
      : (p._preview
        ? `<div class="product-img-placeholder" style="background:linear-gradient(145deg,${p.colorHex||'#E8DDD0'},${adjustColor(p.colorHex||'#E8DDD0',-20)});display:flex;flex-direction:column;align-items:center;justify-content:center;padding:1rem"><span style="font-size:0.7rem;color:rgba(255,255,255,0.75);text-align:center;line-height:1.5;font-style:italic">${_isEN?'Add a photo<br>to visualize':'Ajouter une photo<br>pour visualiser'}</span></div>`
        : `<div class="product-img-placeholder pc-sans-photo"><span>${_isEN?'Photo coming soon':'Photo à venir'}</span></div>`);
    /* LA 2ᵉ PHOTO AU SURVOL (2026-10-09, audit) — ordinateur seulement. Le dos, sinon une autre vue,
       sinon la 2ᵉ de la galerie : jamais la même que la principale. Chargée au PREMIER survol (data-src) :
       une grille de 50 cartes ne double pas son poids ; montrée seulement une fois chargée (.pret). */
    const _img2 = (() => {
      if (!p.image || p._preview) return '';
      const ai = p.additionalImages;
      const l = Array.isArray(ai) ? ai : (ai && typeof ai === 'object') ? ['derriere', 'autres', 'coteG', 'coteD', 'devant'].map((k) => ai[k]) : [];
      return l.find((u) => typeof u === 'string' && u && u !== p.image) || '';
    })();
    const img2Html = _img2 ? `<img ${szVigAttrs(_img2, 'data-src')} class="product-img-real pc-img2" alt="" aria-hidden="true" decoding="async" onload="this.classList.add('pret')" onerror="if(window.szVigRepli&&szVigRepli(this))return;this.remove()">` : '';
    const _lkId = localStorage.getItem('elg_look_p1');
    const isLookSaved = _lkId === p.id;
    const showCombine = !!(_lkId && _lkId !== p.id && p.category !== 'robes');
    const colors = p.colors || [];
    /* LES COULEURS EN TOUTES LETTRES (2026-10-18, sa demande : « retire les points de couleur, je veux quelque chose
       de plus professionnel — base-toi sur ce que font les boutiques de vêtements »). Les grandes enseignes (Zara,
       COS, Aritzia) n'alignent pas de pastilles sur la carte : une ligne de texte discrète — le NOM de la couleur
       quand il n'y en a qu'une, « 3 couleurs » sinon (leurs noms au survol). Les vignettes-photos restent sur la fiche. */
    const _nomsC = colors.map((c) => couleurNom(c));
    const colorRow = colors.length > 0
      ? `<div class="pc-couleurs" title="${_esc(_nomsC.join(' · '))}">${colors.length === 1 ? _esc(_nomsC[0]) : (colors.length + (_isEN ? ' colours' : ' couleurs'))}</div>`
      : '<div class="pc-couleurs-vide" aria-hidden="true"></div>';   // même hauteur pour toutes les cartes (2026-10-10)
    /* ══ LA VITRINE ÉDITORIALE (2026-10-09, maquette validée : « parfait, code comme ça ») ═════════
       ⚠ RENVERSÉ LE 2026-10-10 (look B) : les étiquettes sont de nouveau SUR la photo, en haut à
       gauche (`.vt-etiq-photo`, vitrine.css § 30). Ce qui suit décrit l'état du 2026-10-09.
       La photo est LIBRE : AUCUNE étiquette dessus (ses mots : « ils nuisent à la photo du vêtement »).
       Toutes les étiquettes passent JUSTE SOUS la vignette, en blocs de couleur pleine, chacune avec
       sa couleur : solde (bordeaux), vente finale, liquidation, offre sur la quantité (« 2 POUR 1 »,
       vert sauge), étiquette du produit et badges de promotion (leurs couleurs de l'administration),
       très demandé, épuisé, agencement. Seul le cœur reste sur la photo. Les prix ne passent JAMAIS
       à la ligne (règle du 2026-10-09) : l'économie en dollars disparaît sur téléphone. */
    const etiquettes = etiquettesHtml(p, { qtyPromo, totalStock, isLookSaved });
    // L'économie en dollars, à côté de l'ancien prix (cachée sur téléphone : l'étiquette dit déjà le %).
    const _avant = (dPrice && dPrice.hasDiscount) ? dPrice.originalPrice : (p.salePrice && p.salePrice < p.price ? p.price : 0);
    const _apres = (dPrice && dPrice.hasDiscount) ? dPrice.price : (p.salePrice && p.salePrice < p.price ? p.salePrice : 0);
    // Pas d'économie en dollars quand une offre sur la quantité (« 2 POUR 1 ») est affichée (sa demande, 2026-10-10).
    const eco = (!qtyPromo && _avant && _apres && _avant - _apres >= 1) ? `<span class="product-price-eco">−${fmt(_avant - _apres)}</span>` : '';
    const offreQte = qtyPromo ? `<div class="pc-offre">${_esc(qtyPromo.detail)}</div>` : '';
    return `
    <div class="product-card" onclick="App.navigate('#product?id=${DB.productRef(p)}')" tabindex="0" role="link"${img2Html ? ` onmouseenter="var i=this.querySelector('.pc-img2');if(i&&!i.src&&matchMedia('(hover:hover)').matches)i.src=i.dataset.src"` : ''}>
      <div class="product-image" style="background:linear-gradient(145deg,${p.colorHex||'#E8DDD0'},${adjustColor(p.colorHex||'#E8DDD0',-20)})${p.image ? (function(){ const q = (u) => "url('" + String(u).replace(/'/g, '%27').replace(/"/g, '%22') + "')", v = window.szVig(p.image);
          /* La vignette d'abord, l'original dessous : si la vignette n'existe pas encore, le flou retombe sur l'original. */
          return ';--pc-fond:' + q(v) + (v !== String(p.image) ? ',' + q(p.image) : ''); })() : ''}" data-fond-auto data-fond-cotes>
        ${imgHtml}
        ${img2Html}
        ${/* LE CŒUR SUR LA CARTE (vitrine 2026) : le même wlToggle que la fiche,
             mais sans redessiner la liste — un clic ne doit pas renvoyer en haut
             d'une page qu'on parcourait (data-wl-carte, voir wlToggle). */''}
        <button type="button" class="pc-fav${(typeof wlHas==='function'&&wlHas(p.id))?' actif':''}" data-wl-carte="1" aria-pressed="${(typeof wlHas==='function'&&wlHas(p.id))?'true':'false'}"
          aria-label="${_isEN?'Save to favourites':'Ajouter aux favoris'} : ${pName}" onclick="event.stopPropagation();wlToggle('${DB.productRef(p)}',this)">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>
        </button>
        ${/* LOOK B (2026-10-10, son choix) : les étiquettes REVIENNENT sur la photo, en haut à
             gauche (« c'était plus vendeur ») ; le « + » ouvre l'aperçu rapide (taille, couleur,
             ajout au panier) — il remplace la bande « Aperçu rapide » du survol. */''}
        ${etiquettes}
        ${!p._preview && (totalStock > 0 || (DB.precoActive(p) && p.sku)) ? `<button type="button" class="pc-ajout" onclick="event.stopPropagation();Shop.ajoutRapide('${DB.productRef(p)}')" aria-label="${_isEN ? 'Quick add' : 'Ajout rapide'} : ${pName}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        </button>` : ''}
        ${isLookSaved ? `<span class="pc-look-ico" role="img" title="${_isEN ? 'Saved for a look' : 'Sauvegardé pour un look'}" aria-label="${_isEN ? 'Saved for a look' : 'Sauvegardé pour un look'}">✦</span>` : ''}
        ${showCombine ? `<div class="product-actions-hover">
          <button class="btn look-combine-btn btn-sm" onclick="event.stopPropagation();openOutfitComposer('${DB.productRefById(_lkId)}','${DB.productRef(p)}')">${_isEN?'Combine':'Combiner'}</button>
        </div>` : ''}
      </div>
      <div class="product-info">
        ${p.category ? `<div class="pc-cat">${_esc(_getCatLabel(p.category, _isEN))}</div>` : ''}
        <div class="pc-nom-ligne"><div class="product-name">${pName}</div>${_noteCarte(p, _isEN)}</div>
        <div class="product-prices">${price}${eco}</div>
        ${offreQte}
        ${colorRow}
      </div>
    </div>`;
  };
const _esc = (s) => String(s ?? '').replace(/[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let _notesCache = { raw: null, map: null };
const _notesParProduit = () => {
    let raw = '[]';
    try { raw = localStorage.getItem('elg_product_reviews') || '[]'; } catch (e) {}
    if (raw === _notesCache.raw) return _notesCache.map;
    const map = {};
    let all = [];
    try { all = JSON.parse(raw); } catch (e) { all = []; }
    (Array.isArray(all) ? all : []).forEach((r) => {
      if (!r || r.status !== 'published' || r.productId == null) return;
      const m = map[r.productId] || (map[r.productId] = { count: 0, somme: 0 });
      m.count++; m.somme += Number(r.rating) || 0;
    });
    Object.keys(map).forEach((k) => { map[k].avg = Math.round((map[k].somme / map[k].count) * 10) / 10; });
    _notesCache = { raw, map };
    return map;
  };
const _noteTxt = (avg, en) => en ? avg.toFixed(1) : avg.toFixed(1).replace('.', ',');
const _nbAvis = (n, en) => n + ' ' + (en ? (n > 1 ? 'reviews' : 'review') : 'avis');
const _noteCarte = (p, en) => {
    const m = _notesParProduit()[p.id];
    if (!m || !m.count) return '';
    const lib = en ? `Rated ${_noteTxt(m.avg, en)} out of 5, ${_nbAvis(m.count, en)}` : `Note de ${_noteTxt(m.avg, en)} sur 5, ${_nbAvis(m.count, en)}`;
    return `<span class="pc-note" role="img" aria-label="${lib}"><svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><polygon fill="#C49A6C" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26"/></svg>${_noteTxt(m.avg, en)}<span class="pc-note-nb">(${m.count})</span></span>`;
  };
const adjustColor = (hex, amount) => {
    try {
      let r = parseInt(hex.slice(1,3),16), g = parseInt(hex.slice(3,5),16), b = parseInt(hex.slice(5,7),16);
      r = Math.max(0,Math.min(255,r+amount)); g = Math.max(0,Math.min(255,g+amount)); b = Math.max(0,Math.min(255,b+amount));
      return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
    } catch { return hex; }
  };
const couleurNom = (c) => {
    const s = String(c == null ? '' : c);
    if (!s || typeof Lang === 'undefined' || !Lang.isEN()) return s;
    const a = Lang.t(s);
    if (a !== s) return a;
    const b = Lang.t(s.toLowerCase());
    return b !== s.toLowerCase() ? b.charAt(0).toUpperCase() + b.slice(1) : s;
  };
return { renderProductCard, adjustColor };
})();
const Admin = (() => {
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _pfState = { sizes: [], colors: [] };
const _pfEnsembleApercu = (data) => {
    if (!data || !data.ensemble || typeof window === 'undefined' || typeof window.szEnsembleVoletHtml !== 'function') return '';
    const en = typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN();
    let h = '';
    try { h = window.szEnsembleVoletHtml(data, en, true) || ''; } catch (e) { h = ''; }
    return h ? `<div class="pf-prev-ensemble" style="padding:0 1.25rem 1rem">${h}</div>` : '';
  };
const _pfApercuHtml = (data, sizes, colors, tab) => {
    const adj = (hex, amt) => { try { return Shop.adjustColor(hex, amt); } catch(e) { return hex; } };
    const _pfState = { sizes: sizes || [], colors: colors || [] };
    if (tab === 'card') {
      const cardHtml = Shop.renderProductCard(data);
      return `
        <div class="pf-prev-card-bg">
          <div class="pf-prev-card-label">Grille boutique</div>
          <div class="pf-prev-card-wrap" style="pointer-events:none">${cardHtml}</div>
          <div class="pf-prev-stats">
            <div class="pf-stat"><span>${_pfState.sizes.length}</span><small>taille${_pfState.sizes.length!==1?'s':''}</small></div>
            <div class="pf-stat"><span>${_pfState.colors.length}</span><small>couleur${_pfState.colors.length!==1?'s':''}</small></div>
            <div class="pf-stat"><span style="color:${data.salePrice?'var(--c-error)':'var(--c-text)'}">${data.salePrice?'Soldé':'Régulier'}</span><small>prix</small></div>
            <div class="pf-stat"><span style="color:${data.active?'var(--c-success)':'var(--c-text-muted)'}">${data.active?'Actif':'Inactif'}</span><small>statut</small></div>
          </div>
        </div>`;
    } else {
      const disc = data.salePrice && data.price ? Math.round((1-data.salePrice/data.price)*100) : 0;
      return `
        <div class="pf-prev-detail-bg">
          <div class="pf-prev-card-label">Page produit</div>
          <div style="background:#fff;border-radius:var(--radius-lg);overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08)">
            ${data.image ? `<div style="height:200px;background:#f4f0ea"><img src="${data.image}" style="width:100%;height:100%;object-fit:cover;display:block" alt=""></div>` : `<div style="height:200px;background:linear-gradient(145deg,${data.colorHex},${adj(data.colorHex,-30)});display:flex;align-items:center;justify-content:center;font-size:5rem">${data.emoji}</div>`}
            <div style="padding:1.25rem">
              ${data.tag?`<span class="badge badge-accent" style="margin-bottom:0.4rem">${data.tag}</span>`:''}
              <div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:1px;color:var(--c-text-muted)">${CAT_LABELS[data.category]||data.category}</div>
              <div style="font-family:Georgia,serif;font-size:1.3rem;font-weight:600;margin:0.25rem 0 0.5rem">${data.name||'Nom du produit'}</div>
              <div style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.75rem">
                ${data.salePrice ? `<span style="font-size:1.4rem;font-weight:700;color:var(--c-error-text)">${data.salePrice.toFixed(2)} $</span><span style="text-decoration:line-through;color:var(--c-text-muted)">${data.price.toFixed(2)} $</span><span class="badge badge-error">-${disc}%</span>` : `<span style="font-size:1.4rem;font-weight:700">${data.price?data.price.toFixed(2)+' $':'—'}</span>`}
              </div>
              ${data.description ? `<p style="font-size:0.83rem;color:var(--c-text-muted);line-height:1.6;margin-bottom:0.75rem">${data.description}</p>` : ''}
              ${_pfState.sizes.length ? `<div style="margin-bottom:0.6rem"><div class="pf-detail-label">Taille</div><div style="display:flex;gap:0.3rem;flex-wrap:wrap">${_pfState.sizes.map(s=>`<span class="pf-size-pill">${s}</span>`).join('')}</div></div>` : ''}
              ${_pfState.colors.length ? `<div style="margin-bottom:0.75rem"><div class="pf-detail-label">Couleur</div><div style="display:flex;gap:0.35rem;flex-wrap:wrap">${_pfState.colors.map(c=>`<span class="pf-color-pill">${c}</span>`).join('')}</div></div>` : ''}
              <button style="width:100%;padding:0.85rem;background:var(--c-text);color:#fff;border:none;border-radius:var(--radius);font-weight:600;cursor:default;font-size:0.95rem">Ajouter au panier</button>
            </div>
            ${_pfEnsembleApercu(data)}
          </div>
        </div>`;
    }
  };
return { _pfApercuHtml };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const produitApercu = (d, onglet) => {
    if (!_session()) return _non('session');
    if (!_droit('products:edit') && !_droit('inventory:edit') && !_droit('inventory:add')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._pfApercuHtml) return _non('indisponible');
    const x = (d && typeof d === 'object') ? d : {};
    const data = {
      id: 'preview-tmp',
      name: String(x.name || '') || 'Nouveau produit',
      category: String(x.category || '') || 'robes',
      price: parseFloat(x.price) || 0,
      salePrice: parseFloat(x.salePrice) || null,
      description: String(x.description || ''),
      colorHex: '#C49A6C', emoji: '👗',
      image: (typeof x.image === 'string' && x.image) ? x.image : null,
      brand: String(x.brand || '') || null,
      tag: String(x.tag || '') || null,
      active: !!x.active,
      sizes: Array.isArray(x.sizes) ? x.sizes : [],
      colors: Array.isArray(x.colors) ? x.colors : [],
      stock: {}, featured: false, _preview: true,
      // (2026-12-07) une fiche d'ensemble : 2 ou 3 pièces, que la page produit montre dans son volet « L'ensemble »
      ensemble: (x.ensemble && Array.isArray(x.ensemble.pieces) && x.ensemble.pieces.length >= 2)
        ? { pieces: x.ensemble.pieces.slice(0, 3).map((pc) => ({ nom: String((pc && pc.nom) || '').trim(), type: String((pc && pc.type) || ''),
          face: String((pc && pc.face) || ''), dos: String((pc && pc.dos) || '') })) } : null,
    };
    let html = '';
    try { html = Admin._pfApercuHtml(data, data.sizes, data.colors, onglet === 'detail' ? 'detail' : 'card'); }
    catch (e) { return _non('echec'); }
    // Les regles VIVANTES des classes que l apercu emploie, plus la palette
    // papier (meme choix que la facture : la boutique est claire).
    let css = '';
    try {
      const garde = ['.product-card', '.pf-prev', '.pf-stat', '.pf-size-pill',
        '.pf-color-pill', '.pf-detail-label', '.badge', '.pdp-ensemble', '.pdp-volet'];
      for (const feuille of document.styleSheets) {
        let regles = null;
        try { regles = feuille.cssRules; } catch (e) { continue; }
        if (!regles) continue;
        for (const r of regles) {
          const sel = r.selectorText || '';
          // le volet de l'ensemble vient de vitrine.css (html.sz-vitrine …) : l'aperçu n'a pas cette classe, le préfixe tombe
          if (sel && garde.some((g) => sel.indexOf(g) >= 0)) css += (/\.pdp-(ensemble|volet)/.test(sel) ? r.cssText.replace(/html\.sz-vitrine\s+/g, '') : r.cssText) + ' ';
        }
      }
      const rac = getComputedStyle(document.documentElement);
      const accent = (rac.getPropertyValue('--c-accent') || '').trim() || '#b45309';
      css += ':root{--c-border:#e2e0da;--c-black:#111;--c-accent:' + accent
        + ';--c-text:#1a1a1a;--c-text-muted:#6b7280;--c-error:#b91c1c;--c-success:#15803d'
        + ';--radius:8px;--radius-lg:12px;--c-bg:#f6f4ef;--c-surface:#fff}';
    } catch (e) { css = ''; }
    return { ok: true, html, css };
  };
return { produitApercu };
})();
return { Lang, Currency, Promo, Shop, Admin, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["billing","inventory:add","inventory:edit","products","products:edit","reviews"] };
};
