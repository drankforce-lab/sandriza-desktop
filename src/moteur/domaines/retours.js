'use strict';
/* ══ LE DOMAINE RETOURS ET REMBOURSEMENTS (étape 4) — RÉÉCRIT d'après pont.js retour*, remboursement* et admin.js ══
   ⚠ DE L'ARGENT AUX DEUX BOUTS : le remboursement rend la carte du client (Square) ou émet un crédit boutique ; l'étiquette
   de retour est une vraie étiquette facturée. Lot 1 : le remboursement d'articles (le cœur vit dans ../remboursement.js),
   la liste des remboursements et des crédits, les ouvertures, le PDF de l'étiquette de retour. */
const { non } = require('../outils');
const RB = require('../remboursement');
const A = require('../argent');

const liste = (mg, k) => { try { const v = JSON.parse(mg.get(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const commande = (mg, id) => liste(mg, 'elg_orders').find((o) => o.id === id);
const fmt = (n) => parseFloat(n || 0).toFixed(2) + ' $';
const fmtDate = (d) => d ? new Date(d).toLocaleDateString('fr-CA') : '—';
async function ouvrir(ctx, quoi, id) {
  if (!ctx.effets || !ctx.effets.ouvrirFenetre) return non('indisponible');
  const r = await ctx.effets.ouvrirFenetre(quoi, String(id || ''));
  return (r && r.ok === false) ? non(r.motif || 'echec') : { ok: true };
}
const demandes = (mg) => liste(mg, 'elg_return_requests');

module.exports = {
  // ── le remboursement d'articles : la fenêtre ne calcule rien, elle renvoie sa saisie ──
  'remboursement:lire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders'))) return non('droit');
    try { return (await RB.apercu(ctx, String(id || ''))) || non('echec'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'remboursement:totaux': async (ctx, id, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders'))) return non('droit');
    const o = commande(ctx.magasin, String(id || '')) || null;
    if (!o) return non('introuvable');
    try {
      const t = RB.totaux(ctx, o, saisie || {});
      // la prime sur le crédit boutique, pour l'ANNONCER (le serveur la recalcule lui-même)
      let pct = 0; try { const r = JSON.parse(ctx.magasin.get('elg_return_address') || '{}') || {}; pct = Math.max(0, Math.min(50, parseInt(r.bonusCreditPct, 10) || 0)); } catch (e) { pct = 0; }
      return { ok: true, sousTotal: t.subtotal, livraison: t.shippingRefund, taxes: t.taxLines.map((l) => ({ nom: l.name, taux: l.rate, montant: l.amount })),
        total: t.total, frais: t.sqFee, net: t.net, retenu: t.retain, nbArticles: t.items.reduce((s, i) => s + i.qty, 0),
        primePct: pct, prime: Math.round(t.total * pct) / 100 };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'remboursement:nip': async (ctx, code) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders:edit'))) return non('droit');
    return RB.nipValide(ctx, String(code || ''));
  },
  /* De l'argent sort : `refunds:add` (pas seulement l'édition des commandes) ; le VERROU de la commande, comme la
     préparation et l'expédition — deux personnes qui remboursent la même commande, c'est un double remboursement. */
  'remboursement:ecrire': async (ctx, id, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('refunds:add'))) return non('droit');
    const v = await ctx.verrous.prendre(ctx, 'orders', String(id || ''));
    if (!v.ok) return v;
    if (!v.obtenu) return { ok: false, motif: 'verrou', parQui: v.parQui || '' };
    try { return (await RB.ecrire(ctx, String(id || ''), saisie || {})) || non('echec'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  /* Ce qui est SORTI et ce qu'on DOIT ENCORE (un crédit non dépensé est un passif) — consultation seulement. */
  'remboursements:liste': async (ctx, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('refunds'))) return non('droit');
    try {
      const s = saisie || {};
      const q = String(s.q || '').trim().toLowerCase();
      const maint = new Date(ctx.maintenant());
      const actif = (c) => (c.remaining || 0) > 0.005 && (!c.expiresAt || new Date(c.expiresAt) > maint);
      const parDate = (a, b) => new Date(b.createdAt) - new Date(a.createdAt);
      const remb = liste(ctx.magasin, 'elg_refunds').filter((r) => !r.archived).sort(parDate);
      const credits = liste(ctx.magasin, 'elg_store_credits').slice().sort(parDate);
      const totRemb = remb.reduce((n, r) => n + (r.total || 0), 0);
      const totEmis = credits.reduce((n, c) => n + (c.amount || 0), 0);
      const totUtil = credits.reduce((n, c) => n + ((c.usages || []).reduce((a, u) => a + (u.amount || 0), 0)), 0);
      const totSolde = credits.filter(actif).reduce((n, c) => n + (c.remaining || 0), 0);
      const { Tax } = A.moteursTaxes(ctx);
      const TYPES = { credit: 'Crédit boutique', fees_refund: 'Frais de service' };
      let lR = remb.map((r) => ({ id: r.id, numero: r.refundNumber || '', date: fmtDate(r.createdAt), commandeId: r.orderId || '', commande: r.orderNumber || '',
        client: r.customerName || '—', type: r.type || 'original', typeLbl: TYPES[r.type] || 'Moyen original', motif: r.reason || '',
        sousTotal: fmt(r.subtotal), tps: fmt(Tax.gstHst(r)), tvq: fmt(Tax.qst(r)), total: fmt(r.total), totalN: r.total || 0 }));
      if (q) lR = lR.filter((r) => (r.numero + ' ' + r.commande + ' ' + r.client + ' ' + r.motif).toLowerCase().indexOf(q) >= 0);
      const clients = new Map();
      if (credits.length) liste(ctx.magasin, 'elg_users').forEach((u) => { if (u && u.id) clients.set(u.id, u); });
      let lC = credits.map((c) => {
        const sansExp = !c.expiresAt, expire = !sansExp && new Date(c.expiresAt) <= maint, u = clients.get(c.customerId);
        return { id: c.id, numero: c.creditNumber || '', refund: c.refundId || '', client: u ? ((u.firstName || '') + ' ' + (u.lastName || '')).trim() : '—',
          emisLe: fmtDate(c.createdAt), commande: c.orderNumber || '', expiration: sansExp ? 'N’expire jamais' : fmtDate(c.expiresAt),
          montant: fmt(c.amount), utilise: fmt((c.amount || 0) - (c.remaining || 0)), solde: fmt(c.remaining), soldeN: c.remaining || 0,
          statut: expire ? 'expire' : ((c.remaining || 0) <= 0.005 ? 'epuise' : 'actif'),
          usages: (c.usages || []).slice().sort((a, b) => new Date(b.usedAt) - new Date(a.usedAt)).map((x) => ({ date: fmtDate(x.usedAt), commande: x.orderNumber || x.orderId || '—', montant: fmt(x.amount) })) };
      });
      if (q) lC = lC.filter((c) => (c.numero + ' ' + c.client + ' ' + c.commande).toLowerCase().indexOf(q) >= 0);
      const onglet = (s.onglet === 'credits') ? 'credits' : 'remboursements';
      const source = onglet === 'credits' ? lC : lR;
      const taille = Math.max(10, Math.min(100, parseInt(s.taille, 10) || 25));
      const pages = Math.max(1, Math.ceil(source.length / taille));
      const page = Math.max(0, Math.min(pages - 1, parseInt(s.page, 10) || 0));
      return { ok: true, onglet, page, pages, taille, comptes: { remboursements: lR.length, credits: lC.length },
        tuiles: { rembourse: fmt(totRemb), nbRemb: remb.length, emis: fmt(totEmis), nbCredits: credits.length, utilise: fmt(totUtil), solde: fmt(totSolde), nbActifs: credits.filter(actif).length },
        lignes: source.slice(page * taille, page * taille + taille) };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'remboursements:ouvrir': async (ctx, orderId) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('orders'))) return non('droit');
    return ouvrir(ctx, 'commande', orderId);
  },
  'retours:ouvrir': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('returns-mgmt'))) return non('droit');
    return ouvrir(ctx, 'retour', id);
  },
  // L'étiquette de retour, en clair (base64) — jamais une adresse à charger depuis la fenêtre.
  'retour:pdf': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!((await ctx.droit('returns-mgmt')) || (await ctx.droit('returns-mgmt:edit')))) return non('droit');
    const r = demandes(ctx.magasin).find((x) => x.id === String(id || ''));
    if (!r) return non('introuvable');
    if (r.cpLabelPdf) return { ok: true, pdf: r.cpLabelPdf };
    if (r.labelPdfDataUrl) { const i = String(r.labelPdfDataUrl).indexOf('base64,'); if (i >= 0) return { ok: true, pdf: String(r.labelPdfDataUrl).slice(i + 7) }; }
    return { ok: false, motif: 'etiquette_absente' };
  },
};
