'use strict';
const CLES = require('./cles.json');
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

/* ══ LES CATÉGORIES, UNE SEULE LISTE (2026-12-28, sa demande : « j'ai ajouté une catégorie, elle n'apparaît pas… il faut que ça suive
   partout ») ══ Les listes de l'application lisaient sept catégories écrites en dur. CLES.CAT_LABELS est maintenant VIVANTE : chaque
   opération la remet d'accord avec les catégories de la boutique (ajout, nom changé, retrait), dans le MÊME objet que tous lisent. */
const BASE_LABELS = Object.assign({}, CLES.CAT_LABELS);
let _catVu = null;
function majCategories(mg) {
  let brut = ''; try { brut = String(mg.get('elg_inv_cats') || ''); } catch (e) { return; }
  if (brut === _catVu) return;
  _catVu = brut;
  let l = []; try { l = JSON.parse(brut) || []; } catch (e) { l = []; }
  const L = CLES.CAT_LABELS, neuf = Object.assign({}, BASE_LABELS);
  (Array.isArray(l) ? l : []).forEach((c) => { if (c && c.catKey) neuf[String(c.catKey)] = String(c.name || BASE_LABELS[c.catKey] || c.catKey); });
  Object.keys(L).forEach((k) => { delete L[k]; });
  Object.assign(L, neuf);
}
// une liste fermée (Atelier, objectifs) augmentée des catégories ajoutées par la boutique
const avecCategories = (liste) => liste.concat(Object.keys(CLES.CAT_LABELS).filter((k) => !(k in BASE_LABELS) && !liste.some((c) => c.cle === k)).map((k) => ({ cle: k, nom: CLES.CAT_LABELS[k] })));
// la catégorie « Ensembles » de la boutique, si elle en a une
const categorieEnsemble = () => Object.keys(CLES.CAT_LABELS).find((k) => !(k in BASE_LABELS) && /^(ensemble|coordonne|set)s?$/i.test(k)) || '';

/* (2026-12-28, sa capture : « j'ai changé l'article de catégorie, le numéro n'a pas changé ») LES ANCIENS NUMÉROS d'un article
   (p.skuAnciens) restent À LUI : ses étiquettes déjà imprimées se lisent toujours, et aucun autre article ne les reçoit. */
const skuAnciens = (p) => (p && Array.isArray(p.skuAnciens) ? p.skuAnciens.map((s) => String(s || '').trim()).filter(Boolean) : []);
const skusDe = (prods) => { const l = []; (prods || []).forEach((p) => { if (p && p.sku) l.push(String(p.sku)); skuAnciens(p).forEach((s) => l.push(s)); }); return l; };

// DB.nextSkuCode : le plus petit numéro libre de la catégorie, sur SIX chiffres.
const prochainSku = (mg, catKey) => {
  const cat = categoriesInventaire(mg).find((c) => c.catKey === catKey);
  if (!cat) return null;
  const prefixe = cat.code + '-';
  const pris = new Set(skusDe(produits(mg)).filter((s) => s.startsWith(prefixe))
    .map((s) => parseInt(s.slice(prefixe.length), 10)).filter((n) => !isNaN(n)));
  let n = 1; while (pris.has(n)) n++;
  return cat.code + '-' + String(n).padStart(6, '0');
};

/* Le numéro d'une fiche EXISTANTE pour la catégorie donnée : le sien tant qu'il en porte le code ; sinon un ancien à elle de cette
   catégorie, ou le premier libre. Un numéro maison (hors des codes de catégorie) et une catégorie sans code ne changent rien. */
const skuPour = (mg, p, catKey) => {
  const actuel = String((p && p.sku) || '').trim();
  if (!actuel) return prochainSku(mg, catKey) || '';
  const cats = categoriesInventaire(mg), cat = cats.find((c) => c.catKey === catKey);
  if (!cat || !cat.code || actuel.startsWith(cat.code + '-')) return actuel;
  const m = /^(.+)-\d+$/.exec(actuel);
  if (!m || !cats.some((c) => c.code === m[1])) return actuel;
  return skuAnciens(p).find((s) => s.startsWith(cat.code + '-')) || prochainSku(mg, catKey) || actuel;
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

// DB.getInvMeta (+ _invMetaDecoder, _INV_META_DEFAULTS tirés du site dans cles.json) : copie profonde, champ par champ.
const invMetaDefauts = () => JSON.parse(JSON.stringify(CLES.INV_META_DEFAUTS));
const invMeta = (mg) => {
  let r = null; try { r = mg.get('elg_inv_meta'); } catch (e) { r = null; }
  try {
    const d = invMetaDefauts();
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
      lowStockDefault: (Number(m.lowStockDefault) >= 0 ? Number(m.lowStockDefault) : d.lowStockDefault),
      lowStockShow: (Number(m.lowStockShow) >= 0 ? Number(m.lowStockShow) : d.lowStockShow),
      buyMax: (Number(m.buyMax) >= 1 ? Math.floor(Number(m.buyMax)) : d.buyMax),
      hotMinSales: (Number(m.hotMinSales) >= 0 ? Number(m.hotMinSales) : d.hotMinSales),
      migr: (m.migr && typeof m.migr === 'object') ? m.migr : {},
    };
  } catch (e) { return invMetaDefauts(); }
};
/* ══ LES GROUPES DE TAILLES (2026-12-27, sa demande : « ajuster pour les différents produits… que ses tailles se rendent
   disponibles selon les sections concernées ») ══ inv_meta.sizeGroups = [{ id, nom, sections: [catKey], tailles: [] }].
   meta.sizes reste la liste COMPLÈTE (boutique, imports, exports). Jamais enregistrés : des groupes de départ, tirés des
   tailles existantes. Une section sans groupe propose toutes les tailles. */
const estTU = (t) => /^(tu|os|unique|taille unique|one size)$/i.test(String(t || '').trim());
const sectionsTailles = (mg) => {
  const s = Object.entries(CLES.CAT_LABELS).map(([cle, nom]) => ({ cle, nom }));
  let c = []; try { c = JSON.parse(mg.get('elg_inv_cats')) || []; } catch (e) { c = []; }
  (Array.isArray(c) ? c : []).forEach((x) => { if (!x || !x.catKey) return; const d = s.find((y) => y.cle === x.catKey); if (!d) s.push({ cle: String(x.catKey), nom: String(x.name || x.catKey) }); else if (x.name) d.nom = String(x.name); });
  return s;
};
const groupesTailles = (mg) => {
  const meta = invMeta(mg), chaines = (l) => (Array.isArray(l) ? l : []).map(String).filter((x, i, a) => x && a.indexOf(x) === i);
  const g = (meta.sizeGroups || []).filter((x) => x && x.id).map((x) => ({ id: String(x.id), nom: String(x.nom || ''), sections: chaines(x.sections), tailles: chaines(x.tailles) }));
  if (g.length) return g;
  const t = (meta.sizes || []).map(String), cles = sectionsTailles(mg).map((s) => s.cle);
  const cha = cles.filter((k) => /chauss|soulier|botte|sandale/i.test(k)), acc = cles.filter((k) => /access|bijou|sac|ceinture|foulard|chapeau|lunette|montre/i.test(k));
  return [
    { id: 'vetements', nom: 'Vêtements', sections: cles.filter((k) => cha.indexOf(k) < 0 && acc.indexOf(k) < 0), tailles: t },
    { id: 'chaussures', nom: 'Chaussures', sections: cha, tailles: t.filter((x) => { const n = parseFloat(x); return n >= 35 && n <= 48; }) },
    { id: 'accessoires', nom: 'Accessoires et bijoux', sections: acc, tailles: t.filter(estTU) },
  ];
};
// { section: [tailles, dans l'ordre de la boutique] }
const taillesParSection = (mg) => {
  const g = groupesTailles(mg), toutes = (invMeta(mg).sizes || []).map(String), r = {};
  sectionsTailles(mg).forEach((s) => {
    const l = g.filter((x) => x.sections.indexOf(s.cle) >= 0), veut = new Set([].concat(...l.map((x) => x.tailles)));
    r[s.cle] = veut.size ? toutes.filter((t) => veut.has(t)) : toutes;
  });
  return r;
};
// L'ordre d'une étiquette : lettres, nombres croissants, le reste, la taille unique à la fin.
const LETTRES = ['XXXS', 'XXS', 'XS', 'S', 'S/M', 'M', 'M/L', 'L', 'L/XL', 'XL', 'XXL', '2XL', 'XXXL', '3XL', '4XL', '5XL'];
const rangTaille = (t) => { const i = LETTRES.indexOf(String(t).toUpperCase()); if (i >= 0) return i; if (estTU(t)) return 1e6; const n = parseFloat(String(t).replace(',', '.')); return n >= 0 ? 100 + n : 1e5; };
const trierTailles = (l) => l.map((t, i) => [t, i]).sort((a, b) => (rangTaille(a[0]) - rangTaille(b[0])) || (a[1] - b[1])).map((x) => x[0]);
// DB.getSizeGuides
const guidesTailles = (mg) => { try { return JSON.parse(mg.get('elg_size_guides') || '[]'); } catch (e) { return []; } };

// DB.getWarehouses / getSuppliers / lowStockDefault (+ _num)
const entrepots = (mg) => { try { return JSON.parse(mg.get('elg_warehouses')) || []; } catch (e) { return []; } };
const fournisseurs = (mg) => { try { return JSON.parse(mg.get('elg_suppliers')) || []; } catch (e) { return []; } };
const num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
const seuilStockDefaut = (mg) => { const n = num(invMeta(mg).lowStockDefault); return (n !== null && n >= 0) ? n : 10; };
// shop.js getColorNames / colorNameToHex (_COLOR_MAP tiré du site dans cles.json)
const nomsCouleurs = (mg) => {
  const builtin = Object.keys(CLES.COLOR_MAP);
  const custom = Object.keys(invMeta(mg).customColors || {});
  return custom.length ? [...new Set([...builtin, ...custom])] : builtin;
};
const couleurHex = (mg, nom) => {
  if (!nom) return '#CCC';
  const key = nom.toLowerCase();
  if (CLES.COLOR_MAP[key]) return CLES.COLOR_MAP[key];
  const cc = invMeta(mg).customColors || {};
  if (cc[key]) return cc[key];
  const m = require('./pastilles').melange(mg, key);   // « rouge et blanc » : la pastille coupée en diagonale
  if (m) return m.hex;
  return '#CCC';
};

/* (2026-12-03, F4) admin.js _poidsDefaut : le poids de repli d un article sans poids — celui de SA categorie
   (ship_cfg.poidsCategories, en kg, reglé dans Livraison), 300 g a defaut. */
/* (2026-12-08) UN ENSEMBLE sans poids pèse ses PIÈCES : le poids par défaut de la catégorie de chacune (d'après son type),
   pas celui d'un seul vêtement. ⚠ Même règle dans admin.js _poidsDefaut et cart.js _poidsPanier. */
const ENS_CATEGORIE = { haut: 'hauts', bas: 'pantalons', pantalon: 'pantalons', jupe: 'jupes', robe: 'robes', veste: 'manteaux', manteau: 'manteaux', accessoire: 'accessoires' };
const piecesEnsemble = (p) => ((p && p.ensemble && Array.isArray(p.ensemble.pieces)) ? p.ensemble.pieces.filter((x) => x && x.nom) : []);
const poidsDefaut = (mg, p) => {
  let t = {}; try { t = (JSON.parse(mg.get('elg_shipping_cfg')) || {}).poidsCategories || {}; } catch (e) { t = {}; }
  const un = (cat) => { const v = parseFloat(t[cat]); return (isFinite(v) && v > 0) ? v : 0.3; };
  const pcs = piecesEnsemble(p);
  if (pcs.length >= 2) return pcs.reduce((s, x) => s + un(ENS_CATEGORIE[x.type] || (p && p.category)), 0);
  return un(p && p.category);
};

module.exports = { majCategories, avecCategories, categorieEnsemble, estTU, sectionsTailles, groupesTailles, taillesParSection, trierTailles, poidsDefaut, piecesEnsemble, liste, stockPropre, produits, produit, categoriesInventaire, prochainSku, skuPour, skuAnciens, skusDe, politiqueRetours, INV_DEFAUTS, invMeta, guidesTailles,
  entrepots, fournisseurs, seuilStockDefaut, nomsCouleurs, couleurHex };
