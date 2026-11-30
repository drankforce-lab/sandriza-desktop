'use strict';
/* ══ LES RÈGLES D'ARGENT PARTAGÉES — la boutique et la caisse calculent le MÊME cent ══
   · calcTotals : cart.js calcTotals (sous-total, rabais, assiette taxable, taxes PAR DESTINATION — tax.js et
     conformite.js, repris tels quels : taxes.js, conformite.js — puis le total) ;
   · les promotions (promo.js) : une offre active (une date seule = la journée LOCALE entière), le prix réduit d'un
     produit (% ou $, la plus prioritaire ; jamais les « ensembles », ni BOGO/paliers, qui dépendent du panier). */
const D = require('./donnees');

// tax.js et conformite.js, avec le magasin du moteur pour stockage (ils y lisent leurs règles).
function moteursTaxes(ctx) {
  const st = ctx.etat.taxes || (ctx.etat.taxes = {});
  const ls = { getItem: (k) => { const v = ctx.magasin.get(k); return v === undefined ? null : v; }, setItem: (k, v) => ctx.magasin.set(k, String(v)) };
  st.courant = ls;
  if (!st.Tax) {
    const lsVif = { getItem: (k) => st.courant.getItem(k), setItem: (k, v) => st.courant.setItem(k, v) };
    const DB = { getShippingConfig: () => { try { const r = lsVif.getItem('elg_shipping_cfg'); return r ? JSON.parse(r) : {}; } catch (e) { return {}; } } };
    st.Tax = require('./taxes')({ DB, localStorage: lsVif });
    st.Conformite = require('./conformite')({ DB: {}, TursoDB: {}, localStorage: lsVif });
  }
  return st;
}

// cart.js calcTotals (repris tel quel).
function calcTotals(ctx, items, couponDiscount = 0, autoDiscount = 0, shipTaxable = 0, dest = null) {
  const { Tax, Conformite } = moteursTaxes(ctx);
  const subtotal = parseFloat(items.reduce((s, i) => s + i.price * i.quantity, 0).toFixed(2));
  const totalDiscount = parseFloat(Math.min(couponDiscount + autoDiscount, subtotal).toFixed(2));
  const goodsTaxable = parseFloat(Math.max(0, subtotal - totalDiscount).toFixed(2));
  const shipT = parseFloat(Math.max(0, shipTaxable).toFixed(2));
  const taxable = parseFloat((goodsTaxable + shipT).toFixed(2));
  let taxLines = Tax.linesFor(dest, taxable);
  if (dest && Conformite && Conformite.lignesIOSS) {
    const iv = Conformite.lignesIOSS(dest.country, goodsTaxable, shipT);
    if (iv.length) taxLines = taxLines.concat(iv);
  }
  const s = Tax.summarize(taxLines);
  const tps = s.tps, tvq = s.tvq, totalTax = s.totalTax;
  const total = parseFloat((taxable + totalTax).toFixed(2));
  return { subtotal, discount: totalDiscount, couponDiscount, autoDiscount, goodsTaxable, shipTaxable: shipT, taxable, taxLines, tps, tvq, totalTax, total };
}

// ── promo.js ──
const getPromos = (mg) => { try { return JSON.parse(mg.get('elg_promos')) || []; } catch (e) { return []; } };
const jourSeul = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const debutMs = (item) => !item.startDate ? null : jourSeul(item.startDate)
  ? new Date(+item.startDate.slice(0, 4), +item.startDate.slice(5, 7) - 1, +item.startDate.slice(8, 10)).getTime()
  : new Date(item.startDate).getTime();
const finMs = (item) => !item.endDate ? null : jourSeul(item.endDate)
  ? new Date(+item.endDate.slice(0, 4), +item.endDate.slice(5, 7) - 1, +item.endDate.slice(8, 10), 23, 59, 59, 999).getTime()
  : new Date(item.endDate).getTime();
const estActive = (item, maintenant) => {
  if (!item.active) return false;
  if (item.startDate && debutMs(item) > maintenant) return false;
  if (item.endDate && finMs(item) < maintenant) return false;
  return true;
};
const rabaisDuProduit = (ctx, product) => getPromos(ctx.magasin).filter((p) => p.type === 'discount' && p.discountType !== 'ensemble' && estActive(p, ctx.maintenant())).filter((p) => {
  if (p.appliesTo === 'all') return true;
  if (p.appliesTo === 'category') return (p.categories || []).includes(product.category);
  if (p.appliesTo === 'products') return (p.productIds || []).includes(product.id);
  return false;
}).sort((a, b) => (b.priority || 0) - (a.priority || 0));
function prixReduit(ctx, product) {
  const base = product.salePrice || product.price;
  const discounts = rabaisDuProduit(ctx, product).filter((d) => d.discountType === 'percent' || d.discountType === 'fixed');
  if (!discounts.length) return { price: base, originalPrice: base, pct: 0, hasDiscount: false };
  const d = discounts[0];
  const amt = d.discountType === 'percent' ? parseFloat((base * d.discountValue / 100).toFixed(2)) : Math.min(parseFloat(d.discountValue), base);
  const discountedPrice = parseFloat(Math.max(0, base - amt).toFixed(2));
  return { price: discountedPrice, originalPrice: base, pct: d.discountType === 'percent' ? d.discountValue : 0, hasDiscount: discountedPrice < base, promoName: d.name };
}

// data.js getUsers (la clé du magasin)
const clients = (mg) => { try { const l = JSON.parse(mg.get('elg_users') || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } };

// promo.js getQuantityPromo (ce qui en sert au moteur : la sorte et l'identifiant — le libellé est l'affaire de la boutique)
function promoQuantite(ctx, product) {
  const d = rabaisDuProduit(ctx, product).find((p) => p.discountType === 'bogo' || p.discountType === 'tiered');
  if (!d) return null;
  if (d.discountType === 'bogo') return { promoId: d.id, type: 'bogo' };
  return (d.tiers || []).length ? { promoId: d.id, type: 'tiered' } : null;
}

module.exports = { calcTotals, getPromos, estActive, prixReduit, moteursTaxes, clients, produits: D.produits, promoQuantite };
