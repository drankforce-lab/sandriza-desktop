'use strict';
/* ══ LE REMBOURSEMENT PAR LE SERVEUR (porté de admin.js _rbServeur et data.js refleterRemboursement) ══
   rb_ecrire écrit la fiche, le crédit et la commande en tout-ou-rien, vérifie le droit fin, borne le montant et
   rembourse Square avec une clé tirée de la fiche. `demande` est STABLE pour un même geste (même commande, même nombre de
   remboursements déjà faits, même montant, mêmes articles) : un double clic ou un nouvel essai retombe sur le même. */
const ECR = require('./ecritures');

const lire = (ctx, k) => { try { const v = JSON.parse(ctx.magasin.get(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };

// data.js refleterRemboursement : le miroir suit ce que le serveur a écrit.
function refleter(ctx, r, c, ordre) {
  if (r && r.id) { const all = lire(ctx, 'elg_refunds'); const i = all.findIndex((x) => x.id === r.id); if (i >= 0) all[i] = r; else all.push(r); ECR.ecrireCle(ctx, 'elg_refunds', JSON.stringify(all)); }
  if (c && c.id) { const all = lire(ctx, 'elg_store_credits'); const i = all.findIndex((x) => x.id === c.id); if (i >= 0) all[i] = c; else all.push(c); ECR.ecrireCle(ctx, 'elg_store_credits', JSON.stringify(all)); }
  if (ordre && ordre.id) {
    const all = lire(ctx, 'elg_orders'); const i = all.findIndex((x) => x.id === ordre.id);
    if (i >= 0) { all[i] = Object.assign({}, all[i], { refunds: ordre.refunds || [] }, ordre.fullyRefunded ? { fullyRefunded: true } : {}); ECR.ecrireCle(ctx, 'elg_orders', JSON.stringify(all)); }
  }
}

async function rbServeur(ctx, genre, o, refund, motifSquare) {
  const n = Array.isArray(o.refunds) ? o.refunds.length : 0;
  const emp = (() => {
    const s = (Array.isArray(refund.items) ? refund.items : []).map((i) => [i.productId, i.size, i.color, i.qty].join(':')).sort().join('|');
    let h = 0; for (let i = 0; i < s.length; i++) h = ((h * 31) + s.charCodeAt(i)) >>> 0;
    return s ? h.toString(36) : '';
  })();
  const demande = ('rb-' + genre + '-' + o.id + '-' + n + '-' + Math.round((refund.total || 0) * 100)
    + (refund.returnRequestId ? '-' + refund.returnRequestId : '') + (emp ? '-' + emp : '')).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80);
  try {
    const r = await ctx.turso('rb_ecrire', { genre, orderId: o.id, demande, refund, motifSquare: String(motifSquare || '').slice(0, 190) });
    if (!r || !r.ok) return { ok: false, motif: (r && r.error) || 'echec' };
    refleter(ctx, r.refund, r.credit, r.order);
    return { ok: true, refund: r.refund, credit: r.credit, squareErreur: r.squareErreur || '', deja: !!r.deja };
  } catch (e) {
    return { ok: false, motif: String((e && e.message) || 'echec') };
  }
}


/* ══ LE REMBOURSEMENT D'ARTICLES (admin.js _rembourserFrais, _rembourserNipValide, _rembourserApercu, _rbRatioRabais,
   _rembourserTotaux, _rembourserEcrire) ══
   ⚠ DE L'ARGENT, DIRECTEMENT : Square rembourse la carte du client. Prix repris DE LA COMMANDE, quantités plafonnées au
   pas-encore-remboursé par variante, taxes aux TAUX FIGÉS, frais Square proportionnels, NIP d'exemption vérifié PAR LE
   SERVEUR (on refuse quand on ne sait pas). */
const A = require('./argent');
const refundsDe = (ctx, id) => lire(ctx, 'elg_refunds').filter((r) => r.orderId === id);
const commandeDe = (ctx, id) => lire(ctx, 'elg_orders').find((o) => o.id === id);
// payments.js _getFeeForPayment : les frais réels du paiement, dans les caches Square des quatre dernières années.
function fraisReels(ctx, pid) {
  if (!pid) return null;
  let caches = new Set(); try { caches = new Set(JSON.parse(ctx.magasin.get('elg_sq_hidden_pmts') || '[]')); } catch (e) {}
  const an = new Date(ctx.maintenant()).getFullYear();
  for (let y = an; y >= an - 3; y--) {
    let lu = null; try { lu = JSON.parse(ctx.magasin.get('elg_sq_pmts_' + y) || 'null'); } catch (e) { lu = null; }
    if (!lu || ctx.maintenant() - lu.ts > 3600000) continue;
    const data = (lu.data || []).filter((p) => !caches.has(p.id));
    const p = data.find((x) => x.id === pid);
    if (p) return (p.processing_fee || []).reduce((s, f) => s + Math.abs((f.amount_money && f.amount_money.amount) || 0), 0) / 100;
  }
  return null;
}
const fraisCommande = (ctx, o) => { const r = o.squarePaymentId ? fraisReels(ctx, o.squarePaymentId) : null; return parseFloat(((r !== null && r > 0) ? r : (o.total || 0) * 0.028 + 0.30).toFixed(2)); };
async function nipValide(ctx, code) {
  try {
    const r = await ctx.turso('fee_pin_check', { nip: String(code == null ? '' : code) });
    if (!r || r.ok !== true) { if (r && r.motif === 'bloque') return { ok: false, motif: 'bloque', minutes: r.minutes || 1 }; return { ok: false, motif: 'nip' }; }
    return { ok: true, valide: !!r.valide, libre: !r.exige, restant: r.restant };
  } catch (e) { return { ok: false, motif: 'nip' }; }
}
const qtesRemboursees = (rs) => { const q = {}; rs.forEach((r) => (r.items || []).forEach((ri) => { const k = ri.productId + '-' + ri.size + '-' + ri.color; q[k] = (q[k] || 0) + ri.qty; })); return q; };
async function apercu(ctx, orderId) {
  const o = commandeDe(ctx, orderId);
  if (!o) return { ok: false, motif: 'introuvable' };
  let nipExige = false;
  try { const e = await ctx.turso('fee_pin_etat', {}); nipExige = !!(e && e.ok && e.exige); } catch (er) { nipExige = true; }   // on ne sait pas : un code est exigé
  const nonExp = ['pending', 'confirmed', 'preparing', 'verification'].includes(o.status);
  const max = nonExp ? (o.total || 0) : Math.max(0, (o.total || 0) - (o.shippingCost || 0));
  const rs = refundsDe(ctx, orderId);
  const deja = parseFloat(rs.reduce((s, r) => s + (r.total || 0), 0).toFixed(2));
  const complet = o.fullyRefunded || (rs.length > 0 && Math.round(deja * 100) >= Math.round(max * 100));
  const rq = qtesRemboursees(rs);
  const articles = (o.items || []).map((i) => {
    const k = i.productId + '-' + i.size + '-' + i.color;
    return { productId: i.productId, nom: i.name || '', taille: i.size || '', couleur: i.color || '', prix: parseFloat(i.price) || 0, maxQty: Math.max(0, (i.quantity || 1) - (rq[k] || 0)) };
  }).filter((a) => a.maxQty > 0);
  const { Tax } = A.moteursTaxes(ctx);
  return { ok: true, numero: o.orderNumber || orderId, statut: o.status || '', complet, dejaRembourse: deja, articles,
    livraison: { cout: o.shippingCost || 0, prioritaire: !!o.priorityShipping, nonExpediee: nonExp },
    squareDisponible: !!o.squarePaymentId,
    frais: { commande: fraisCommande(ctx, o), baseHT: parseFloat(((o.subtotal || 0) + (o.shippingCost || 0)).toFixed(2)) },
    nipConfigure: nipExige, taxes: (Tax.linesForOrder(o) || []).map((l) => ({ nom: l.name, taux: l.rate })) };
}
// Le rapport « payé / prix affiché » : la taxe porte sur les articles APRÈS rabais (la même borne que rb_ecrire).
function ratioRabais(o) {
  const st = parseFloat(o && o.subtotal) || 0;
  if (st <= 0) return 1;
  const rab = (o.discount != null && isFinite(parseFloat(o.discount))) ? parseFloat(o.discount) : (parseFloat(o.autoDiscount) || 0) + (parseFloat(o.couponDiscount) || 0);
  if (!(rab > 0)) return 1;
  return Math.max(0, st - Math.min(rab, st)) / st;
}
function totaux(ctx, o, saisie) {
  const d = (saisie && typeof saisie === 'object') ? saisie : {};
  const ratio = ratioRabais(o);
  const rq = qtesRemboursees(refundsDe(ctx, o.id));
  const items = [];
  (Array.isArray(d.articles) ? d.articles : []).forEach((a) => {
    const oi = (o.items || []).find((i) => i.productId === (a && a.productId) && String(i.size || '') === String(a.taille || '') && String(i.color || '') === String(a.couleur || ''));
    if (!oi) return;
    const k = oi.productId + '-' + oi.size + '-' + oi.color;
    const maxQty = Math.max(0, (oi.quantity || 1) - (rq[k] || 0));
    const qty = Math.min(Math.max(0, parseInt(a.qty, 10) || 0), maxQty);
    if (qty <= 0) return;
    const prix = parseFloat(oi.price) || 0;
    items.push({ productId: oi.productId, name: oi.name || '', size: oi.size || '', color: oi.color || '', qty, unitPrice: prix, lineTotal: parseFloat((prix * qty * ratio).toFixed(2)) });
  });
  const subtotal = parseFloat(items.reduce((s, i) => s + i.lineTotal, 0).toFixed(2));
  const shippingRefund = d.livraison ? parseFloat((o.shippingCost || 0).toFixed(2)) : 0;
  const taxable = parseFloat((subtotal + shippingRefund).toFixed(2));
  const { Tax } = A.moteursTaxes(ctx);
  const taxLines = (Tax.linesForOrder(o) || []).map((l) => ({ code: l.code, name: l.name, rate: l.rate, remitTo: l.remitTo, amount: parseFloat((taxable * (l.rate || 0)).toFixed(2)) }));
  const total = parseFloat((taxable + taxLines.reduce((s, l) => s + (l.amount || 0), 0)).toFixed(2));
  const retain = d.methode === 'original' && !!d.retenirFrais;
  const baseHT = parseFloat(((o.subtotal || 0) * ratio + (o.shippingCost || 0)).toFixed(2));
  const sqFee = (retain && baseHT > 0) ? parseFloat(Math.max(0, (taxable / baseHT) * fraisCommande(ctx, o)).toFixed(2)) : 0;
  const net = retain ? parseFloat(Math.max(0, total - sqFee).toFixed(2)) : total;
  return { items, subtotal, shippingRefund, taxLines, total, retain, sqFee, net, rabaisRatio: ratio };
}
async function ecrire(ctx, orderId, saisie) {
  if (!(await ctx.droit('orders:edit')) || !(await ctx.droit('refunds:add'))) return { ok: false, motif: 'droit' };
  const d = (saisie && typeof saisie === 'object') ? saisie : {};
  const o = commandeDe(ctx, orderId);
  if (!o) return { ok: false, motif: 'introuvable' };
  const ap = await apercu(ctx, orderId);
  if (ap.complet) return { ok: false, motif: 'deja_remboursee' };
  const motifTexte = String(d.motif || '').trim();
  if (!motifTexte) return { ok: false, motif: 'motif_requis' };
  const type = (d.methode === 'original') ? 'original' : 'credit';
  if (type === 'original' && !o.squarePaymentId) return { ok: false, motif: 'square_indisponible' };
  // Renoncer aux frais exige le NIP quand il en existe un — et c'est LE SERVEUR qui tranche.
  if (type === 'original' && d.retenirFrais === false) {
    const v = await nipValide(ctx, d.nipFrais || '');
    if (!v || v.ok !== true) { if (v && v.motif === 'bloque') return { ok: false, motif: 'nip_bloque', minutes: v.minutes }; return { ok: false, motif: 'nip_indisponible' }; }
    if (!v.valide) return { ok: false, motif: d.nipFrais ? 'nip_incorrect' : 'nip_requis', restant: v.restant };
  }
  const t = totaux(ctx, o, { articles: d.articles, livraison: !!d.livraison, methode: type, retenirFrais: d.retenirFrais !== false });
  if (!t.items.length) return { ok: false, motif: 'aucun_article' };
  if (t.total <= 0) return { ok: false, motif: 'montant_invalide' };
  const rtax = A.moteursTaxes(ctx).Tax.summarize(t.taxLines);
  const nom = ((((o.shipping || {}).firstName) || '') + ' ' + (((o.shipping || {}).lastName) || '')).trim();
  const rb = await rbServeur(ctx, 'commande', o, {
    customerId: o.userId, customerName: nom, items: t.items, subtotal: t.subtotal, tps: rtax.tps, tvq: rtax.tvq,
    taxLines: t.taxLines, shippingRefund: t.shippingRefund, total: t.total, type, reason: motifTexte, sqFee: t.sqFee, netTotal: t.net, retainFees: t.retain,
  }, motifTexte + (t.retain ? ' (frais service ' + t.sqFee.toFixed(2) + '$ retenus)' : ''));
  if (!rb.ok) return { ok: false, motif: rb.motif };
  if (rb.deja) return { ok: false, motif: 'deja_fait', refundNumber: rb.refund && rb.refund.refundNumber,
    detail: 'Ce remboursement a déjà été fait (' + ((rb.refund && rb.refund.refundNumber) || '—') + ') : rien de plus n’a été rendu.' };
  const refund = rb.refund, credit = rb.credit;
  if (credit) {
    const u = o.userId ? (lire(ctx, 'elg_users').find((x) => x.id === o.userId) || null) : null;
    const courriel = ((o.shipping || {}).email) || (u && u.email) || '';
    try { if (ctx.effets && ctx.effets.courrielCredit) ctx.effets.courrielCredit(credit, courriel, nom, o.orderNumber); } catch (e) {}
  }
  return { ok: true, refundNumber: refund.refundNumber, total: t.total, net: t.net, sqFee: t.sqFee, retain: t.retain, squareErreur: rb.squareErreur,
    credit: credit ? { numero: credit.creditNumber, montant: credit.amount } : null };
}

module.exports = { rbServeur, refleter, apercu, totaux, ecrire, nipValide, fraisCommande, ratioRabais };
