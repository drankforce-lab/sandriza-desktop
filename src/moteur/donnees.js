'use strict';
/* ══ LES LECTURES DE DONNÉES DU MOTEUR (portées de ../Sandriza/assets/js/data.js, objet DB) ══
   Même logique, sur le magasin du moteur au lieu de localStorage. Chaque fonction cite son origine. */

// DB.get : une liste JSON du magasin, [] si absente ou illisible.
const liste = (mg, k) => { try { return JSON.parse(mg.get(k)) || []; } catch (e) { return []; } };

// DB._sanitizeStockVal / _sanitizeStock
const stockVal = (v) => typeof v === 'number' ? v
  : (v && typeof v === 'object') ? (Number(v.qty ?? v.quantity ?? v.value) || 0)
  : (parseInt(v, 10) || 0);
const stockPropre = (stock) => {
  if (!stock || typeof stock !== 'object') return {};
  const c = {}; Object.keys(stock).forEach((k) => { c[k] = stockVal(stock[k]); }); return c;
};

// DB.getProducts (les produits réservés de l'accès anticipé : mg.prives, en mémoire seulement, comme le site)
const produits = (mg) => {
  const base = liste(mg, 'elg_products');
  const prives = Array.isArray(mg.prives) ? mg.prives : [];
  const tous = prives.length ? base.concat(prives.filter((x) => !base.some((p) => p.id === x.id))) : base;
  return tous.map((p) => p.stock ? Object.assign({}, p, { stock: stockPropre(p.stock) }) : p);
};
const produit = (mg, id) => produits(mg).find((p) => p.id === id);

// DB.getInvCats (+ _INV_DEFAULTS) : un magasin sans catégories reçoit les catégories par défaut (setLocalOnly).
const INV_DEFAUTS = [
  { id: 'ic_robes', catKey: 'robes', code: 'ROB', color: '#c084fc' },
  { id: 'ic_hauts', catKey: 'hauts', code: 'HAU', color: '#60a5fa' },
  { id: 'ic_pantalons', catKey: 'pantalons', code: 'PAN', color: '#34d399' },
  { id: 'ic_jupes', catKey: 'jupes', code: 'JUP', color: '#f472b6' },
  { id: 'ic_manteaux', catKey: 'manteaux', code: 'MAN', color: '#94a3b8' },
  { id: 'ic_chaussures', catKey: 'chaussures', code: 'CHA', color: '#fb923c' },
  { id: 'ic_accessoires', catKey: 'accessoires', code: 'ACC', color: '#facc15' },
];
const categoriesInventaire = (mg) => {
  try { const s = JSON.parse(mg.get('elg_inv_cats')); if (s && s.length) return s; } catch (e) {}
  mg.set('elg_inv_cats', JSON.stringify(INV_DEFAUTS));
  return INV_DEFAUTS.map((c) => Object.assign({}, c));
};

// DB.nextSkuCode : le plus petit numéro libre de la catégorie, sur SIX chiffres.
const prochainSku = (mg, catKey) => {
  const cat = categoriesInventaire(mg).find((c) => c.catKey === catKey);
  if (!cat) return null;
  const prefixe = cat.code + '-';
  const pris = new Set(produits(mg).map((p) => p.sku).filter((s) => s && s.startsWith(prefixe))
    .map((s) => parseInt(s.slice(prefixe.length), 10)).filter((n) => !isNaN(n)));
  let n = 1; while (pris.has(n)) n++;
  return cat.code + '-' + String(n).padStart(6, '0');
};

// DB.getReturnPolicyConfig
const politiqueRetours = (mg) => {
  try {
    const r = JSON.parse(mg.get('elg_return_address') || '{}');
    let windowDays = parseInt(r.windowDays) || 30;
    if (windowDays % 2 !== 0) windowDays += 1;
    const ajustementSeuil = Math.max(1, Math.min(50, parseInt(r.ajustementSeuil, 10) || 3));
    const bonusCreditPct = Math.max(0, Math.min(50, parseInt(r.bonusCreditPct, 10) || 0));
    return { windowDays, halfDays: windowDays / 2, splitRefundEnabled: r.splitRefundEnabled !== false, ajustementSeuil, bonusCreditPct };
  } catch (e) { return { windowDays: 30, halfDays: 15, splitRefundEnabled: true, ajustementSeuil: 3, bonusCreditPct: 0 }; }
};

module.exports = { liste, stockPropre, produits, produit, categoriesInventaire, prochainSku, politiqueRetours, INV_DEFAUTS };
