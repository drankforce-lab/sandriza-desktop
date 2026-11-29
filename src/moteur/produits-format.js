'use strict';
/* Les valeurs du journal des modifications d'un produit, lisibles (admin.js _pfTagLabel, _prodHistFmt, _prodHistLisible).
   IDEMPOTENT, comme au site : appliqué à l'écriture ET à l'affichage. */
const D = require('./donnees');
// admin.js _pfTagLabel / _prodHistFmt / _prodHistLisible : les valeurs du journal des modifications, lisibles (idempotent).
const CLES = require('./cles.json');
const tagLibelle = (mg, x) => {
  if (!x) return '';
  if (x.startsWith('lbl:')) { try { const l = (D.invMeta(mg).labels || []).find((v) => v.key === x.slice(4)); return (l && l.label) || x.slice(4); } catch (e) { return x.slice(4); } }
  return x;
};
const histFmt = (mg, field, val) => {
  if (val == null || val === '') return '—';
  if (field === 'category') return CLES.CAT_LABELS[val] || val;
  if (field === 'active' || field === 'finalSale' || field === 'liquidation') return val ? 'Oui' : 'Non';
  if (field === 'price' || field === 'salePrice' || field === 'acquisitionCost') { const n = parseFloat(val); return isNaN(n) ? String(val) : n.toFixed(2) + ' $'; }
  if (field === 'tag') return tagLibelle(mg, String(val));
  if (field === 'genre' || field === 'ageGroup' || field === 'style') {
    const ou = { genre: 'genres', ageGroup: 'ageGroups', style: 'styles' }[field];
    try { const l = ((D.invMeta(mg) || {})[ou] || []).find((x) => x && x.key === String(val)); if (l && l.label) return l.label; } catch (e) {}
    return String(val);
  }
  if (field === 'sizeGuideId') {
    try { const g = (D.guidesTailles(mg) || []).find((x) => x && x.id === String(val)); if (g && (g.name || g.nameEN)) return g.name || g.nameEN; } catch (e) {}
    return String(val);
  }
  return String(val);
};
const histLisible = (mg, chg) => {
  if (!chg || !chg.field) return chg;
  try { return Object.assign({}, chg, { old: histFmt(mg, chg.field, chg.old), new: histFmt(mg, chg.field, chg.new) }); } catch (e) { return chg; }
};

module.exports = { tagLibelle, histFmt, histLisible };
