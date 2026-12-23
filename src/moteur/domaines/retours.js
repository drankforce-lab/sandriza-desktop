'use strict';
/* ══ LE DOMAINE RETOURS ET REMBOURSEMENTS (étape 4) — RÉÉCRIT d'après pont.js retour*, remboursement* et admin.js ══
   ⚠ DE L'ARGENT AUX DEUX BOUTS : le remboursement rend la carte du client (Square) ou émet un crédit boutique ; l'étiquette
   de retour est une vraie étiquette facturée. Lot 1 : le remboursement d'articles (le cœur vit dans ../remboursement.js),
   la liste des remboursements et des crédits, les ouvertures, le PDF de l'étiquette de retour. */
const { non } = require('../outils');
const RB = require('../remboursement');
const A = require('../argent');
const SD = require('../site-data');
const EXP = require('./expedition').interne;
const ETQ = require('../etiquettes');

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

// ══ Lot 2a : LA DEMANDE DE RETOUR (admin.js _getReturnRequests, _returnDeadline, _businessDaysSince,
//    _computeSuggestedReturnRefund, _retoursDonnees, _retourLigne, _retourRecu, _retourLitige, _retourFinaliser,
//    _retourSupprimer*Coeur, _sweepExpiredReturns ; data.js getReturnPolicyConfig, getReturnRefDate, sweepReturnArchive) ══
const ECR = require('../ecritures');
const PE = require('../produits-ecriture');
const D = require('../donnees');
const RET = 'elg_return_requests', ARCH = 'elg_return_requests_archive';
const archive = (mg) => liste(mg, ARCH);
const politique = (mg) => {
  try {
    const r = JSON.parse(mg.get('elg_return_address') || '{}');
    let w = parseInt(r.windowDays) || 30; if (w % 2 !== 0) w += 1;
    return { windowDays: w, halfDays: w / 2, splitRefundEnabled: r.splitRefundEnabled !== false, ajustementSeuil: Math.max(1, Math.min(50, parseInt(r.ajustementSeuil, 10) || 3)),
      bonusCreditPct: Math.max(0, Math.min(50, parseInt(r.bonusCreditPct, 10) || 0)) };
  } catch (e) { return { windowDays: 30, halfDays: 15, splitRefundEnabled: true, ajustementSeuil: 3, bonusCreditPct: 0 }; }
};
const dateRef = (ctx, o) => {
  if (!o) return new Date(ctx.maintenant()).toISOString();
  if (o.deliveredAt) return o.deliveredAt;
  const inv = o.invoiceId ? liste(ctx.magasin, 'elg_invoices').find((i) => i.id === o.invoiceId) : null;
  return (inv && inv.issuedAt) || o.createdAt;
};
const echeance = (ctx, r) => new Date(new Date(dateRef(ctx, commande(ctx.magasin, r.orderId))).getTime() + politique(ctx.magasin).windowDays * 86400000);
const expireBientot = (ctx, r) => {
  if (!['approved', 'in_transit'].includes(r.status)) return false;
  const jours = (echeance(ctx, r).getTime() - ctx.maintenant()) / 86400000;
  return jours >= 0 && jours <= 3;
};
function joursOuvrables(ctx, ref) {
  const d0 = new Date(ref), cur = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate());
  const auj = new Date(ctx.maintenant()), fin = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate());
  let n = 0;
  while (cur < fin) { cur.setDate(cur.getDate() + 1); const j = cur.getDay(); if (j !== 0 && j !== 6) n++; }
  return n;
}
// Le remboursement SUGGÉRÉ : 2 pour 1 à moitié sauf si l'autre du lot revient aussi ; livraison seulement par notre faute ;
// le traitement prioritaire, jamais.
function suggestion(ctx, r, o) {
  const lignes = (r.items || []).map((it) => {
    const base = parseFloat(((it.price || 0) * (it.quantity || 1)).toFixed(2));
    const p = D.produit(ctx.magasin, it.productId);
    const qp = p ? A.promoQuantite(ctx, p) : null;
    let montant = base, moitie = false;
    if (qp && qp.type === 'bogo') {
      const partenaire = ((o && o.items) || []).some((oi) => {
        if (oi.productId === it.productId) return false;
        const op = D.produit(ctx.magasin, oi.productId), oq = op ? A.promoQuantite(ctx, op) : null;
        return oq && oq.type === 'bogo' && oq.promoId === qp.promoId && (r.items || []).some((ri) => ri.productId === oi.productId);
      });
      if (!partenaire) { montant = parseFloat((base * 0.5).toFixed(2)); moitie = true; }
    }
    return { productId: it.productId, name: it.name || it.productId, base, amount: montant, halved: moitie, bogo: !!(qp && qp.type === 'bogo') };
  });
  const itemsTotal = parseFloat(lignes.reduce((s, l) => s + l.amount, 0).toFixed(2));
  const prio = (o && o.priorityShipping) ? (o.priorityCost || 0) : 0;
  const baseLiv = parseFloat((((o && o.shippingCost) || 0) - prio).toFixed(2));
  const livRemb = r.merchantFault ? Math.max(0, baseLiv) : 0;
  return { lines: lignes, itemsTotal, baseShippingAmount: Math.max(0, baseLiv), shippingRefund: livRemb, priorityExcluded: prio, total: parseFloat((itemsTotal + livRemb).toFixed(2)) };
}
// TursoDB.syncPrivateList (la liste locale posée, puis chaque entrée changée ou retirée part seule ; true si TOUT est pris)
let derniereListe = '';
async function listeEcrire(ctx, op, params, cle) {
  try { await ECR.fiable(ctx, op, params, 'liste : ' + cle); derniereListe = ''; return true; }
  catch (e) { derniereListe = (ECR.refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
}
function listePrivee(ctx, cleLocale, cleServeur, arr) {
  arr = Array.isArray(arr) ? arr : [];
  const avant = {};
  liste(ctx.magasin, cleLocale).forEach((x) => { if (x && x.id) avant[x.id] = JSON.stringify(x); });
  ctx.magasin.set(cleLocale, JSON.stringify(arr));
  const ecr = [], gardes = new Set();
  arr.forEach((x) => { if (!x || !x.id) return; gardes.add(x.id); if (avant[x.id] === undefined || avant[x.id] !== JSON.stringify(x)) ecr.push(listeEcrire(ctx, 'config_list_upsert', { key: cleServeur, item: x, position: 'append' }, cleServeur)); });
  Object.keys(avant).forEach((id) => { if (!gardes.has(id)) ecr.push(listeEcrire(ctx, 'config_list_remove', { key: cleServeur, id }, cleServeur)); });
  return Promise.all(ecr).then((rs) => rs.every((v) => v !== false)).catch(() => false);
}
const badges = (ctx) => { try { if (ctx.effets && ctx.effets.badgesMenu) ctx.effets.badgesMenu(); } catch (e) {} };
const courriel = async (ctx, id, statut, note, credit) => {
  if (!ctx.effets || !ctx.effets.courrielRetour) return { envoye: false, erreur: 'indisponible' };
  try { return await ctx.effets.courrielRetour(id, statut, note || '', credit || null); } catch (e) { return { envoye: false, erreur: (e && e.message) || 'erreur' }; }
};
// Les dossiers approuvés/en transit dont le colis n'est jamais arrivé : rejetés UN À LA FOIS, le courriel APRÈS le oui.
const jetonPreuve = (ctx) => { const o = new Uint8Array(24); ctx.aleaOctets(o); return Array.from(o).map((b) => b.toString(16).padStart(2, '0')).join(''); };
async function balayerExpires(ctx) {
  if (ctx.etat.__balayageRetours) return;
  const expires = liste(ctx.magasin, RET).filter((r) => ['approved', 'in_transit'].includes(r.status) && echeance(ctx, r).getTime() < ctx.maintenant());
  if (!expires.length) return;
  ctx.etat.__balayageRetours = true;
  try {
    for (const r0 of expires) {
      const now = new Date(ctx.maintenant()).toISOString();
      const r = Object.assign({}, r0, { status: 'rejected', autoRejectedExpired: true,
        rejectionNote: "Le colis de retour n'a jamais été reçu avant la date limite prévue par notre politique de retour — la demande a dû être annulée.",
        proofToken: jetonPreuve(ctx), proofTokenSentAt: now, updatedAt: now });
      if (!(await listeEcrire(ctx, 'config_list_upsert', { key: 'return_reqs', item: r, position: 'append' }, 'return_reqs'))) continue;
      ctx.magasin.set(RET, JSON.stringify(liste(ctx.magasin, RET).map((x) => x.id === r.id ? r : x)));
      // le site l'envoie par sa fonction interne (_sendReturnEmail) ; ici, par le même chemin exporté — un effet à part
      try { if (ctx.effets && ctx.effets.courrielRetourExpire) ctx.effets.courrielRetourExpire(r.id); } catch (e) {}
    }
  } finally { ctx.etat.__balayageRetours = false; }
}
// data.js sweepReturnArchive : les dossiers terminés depuis plus de 45 jours passent aux archives.
const TERMINAUX = ['refunded', 'completed', 'rejected'];
async function archiver(ctx) {
  if (ctx.etat.__archivageRetours) return;
  const actifs = liste(ctx.magasin, RET);
  const limite = ctx.maintenant() - 45 * 86400000;
  const a = actifs.filter((r) => (TERMINAUX.includes(r.status) || r.autoRejectedExpired) && new Date(r.processedAt || r.updatedAt || r.createdAt).getTime() < limite);
  if (!a.length) return;
  const now = new Date(ctx.maintenant()).toISOString();
  /* (2026-12-22) L'ARCHIVE D'ABORD, le retrait ENSUITE et seulement si elle est prise : l'inverse perdait le dossier quand la seconde
     écriture échouait. Un dossier déjà archivé par un autre poste n'est pas doublé. */
  ctx.etat.__archivageRetours = true;
  try {
    const arch = archive(ctx.magasin), dedans = new Set(arch.map((r) => r.id));
    if (!(await listePrivee(ctx, ARCH, 'return_reqs_archive', arch.concat(a.filter((r) => !dedans.has(r.id)).map((r) => Object.assign({}, r, { archivedAt: r.archivedAt || now })))))) return;
    const ids = new Set(a.map((r) => r.id));
    await listePrivee(ctx, RET, 'return_reqs', liste(ctx.magasin, RET).filter((r) => !ids.has(r.id)));
  } finally { ctx.etat.__archivageRetours = false; }
}
const ONGLETS = ['pending', 'approved', 'in_transit', 'expiring_soon', 'received', 'disputed', 'rejected', 'completed', 'all'];
const LIBELLES = { awaiting_photo: 'Photo requise', pending: 'En attente', approved: 'Approuvée', rejected: 'Rejetée', in_transit: 'En transit', received: 'Reçu — en traitement',
  refunded: 'Remboursée', completed: 'Complétée', disputed: 'En attente d’analyse' };
const ligneRetour = (ctx, r) => ({
  id: r.id, commande: r.orderNum || r.orderId || '', client: r.customerName || 'Client', courriel: r.customerEmail || '', motif: r.reason || '', statut: r.status || '',
  statutLibelle: LIBELLES[r.status] || r.status || '', date: r.createdAt || '', expireBientot: !!expireBientot(ctx, r),
  expireLe: expireBientot(ctx, r) ? echeance(ctx, r).toLocaleDateString('fr-CA') : '', expireAuto: !!r.autoRejectedExpired, suivi: r.trackingNumber || '',
  etiquette: r.cpLabelPdf ? 'reelle' : (r.labelPdfDataUrl ? 'generee' : ''), fraisBoutique: r.shippingPaidBy === 'store',
});
const CP_SERVICES_RET = [['DOM.EP', '⚡ Colis accéléré (DOM.EP)'], ['DOM.RP', '📦 Colis régulier (DOM.RP)'], ['DOM.XP', '🚀 Xpresspost (DOM.XP)'], ['DOM.PC', '🔝 Priorité (DOM.PC)']];
const NOTES_MODELES = ['Remboursement émis avec succès. Merci de votre compréhension.', 'Article reçu en bon état, remboursement traité selon notre politique.',
  'Article reçu endommagé — remboursement partiel appliqué.', 'Échange effectué avec succès pour l\'article demandé.', 'Crédit boutique émis conformément à notre politique de retour.',
  'Merci pour votre patience, votre dossier est maintenant clos.'];
const poidsRetour = (ctx, r) => { let w = 0; (r.items || []).forEach((it) => { const p = D.produit(ctx.magasin, it.productId); w += (it.quantity || 1) * (p && p.weight > 0 ? p.weight : D.poidsDefaut(ctx.magasin, p)); }); return parseFloat(Math.max(0.1, w).toFixed(3)); };
const peutRet = async (ctx) => (await ctx.droit('returns-mgmt')) || (await ctx.droit('returns-mgmt:edit'));
async function tenirRetour(ctx, id) {
  const v = await ctx.verrous.prendre(ctx, 'return_reqs', String(id || ''));
  if (!v.ok) return v;
  if (!v.obtenu) return { ok: false, motif: 'verrou', parQui: v.parQui || '' };
  return null;
}
async function supApercu(ctx, id) {
  const r = demandes(ctx.magasin).find((x) => x.id === String(id || ''));
  if (!r) return { ok: false, motif: 'introuvable' };
  if (!(await ctx.droit('returns-mgmt:delete'))) return { ok: false, motif: 'droit' };
  if (['completed', 'refunded'].indexOf(r.status) < 0) return { ok: false, motif: 'non_terminee', statut: r.status || '' };
  return { ok: true, id: r.id, commande: r.orderNum || r.orderId || '', client: r.customerName || '', statut: r.status || '', aPhoto: !!r.photo };
}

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
  // ══ LOT 2a — la demande de retour ══
  'retour:lire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await peutRet(ctx))) return non('droit');
    let r = demandes(ctx.magasin).find((x) => x.id === String(id || '')) || null, arch = false;
    if (!r) { r = archive(ctx.magasin).find((x) => x.id === String(id || '')) || null; arch = !!r; }
    if (!r) return non('introuvable');
    const o = commande(ctx.magasin, r.orderId) || null;
    // la VARIANTE remise en stock : taille et couleur reprises de la commande quand la demande ne les porte pas
    const articles = (r.items || []).map((it) => {
      const oi = ((o && o.items) || []).find((x) => (x.productId || x.id) === it.productId) || {};
      return { productId: it.productId, nom: it.name || it.productId, quantite: it.quantity || 1, prix: it.price || 0, taille: it.size || oi.size || '', couleur: it.color || oi.color || '' };
    });
    let sugg = null, jo = 0, jf = 0;
    try { sugg = suggestion(ctx, r, o || {}); jf = politique(ctx.magasin).halfDays; jo = o ? joursOuvrables(ctx, dateRef(ctx, o)) : 0; } catch (e) {}
    const cfgT = (() => { try { return JSON.parse(ctx.magasin.get('elg_carriers_cfg') || '{}') || {}; } catch (e) { return {}; } })();
    const cp = cfgT['postes-canada'] || {};
    return {
      ok: true, archive: arch, peutEcrire: !!(await ctx.droit('returns-mgmt:edit')) && !arch,
      demande: {
        id: r.id, commande: r.orderNum || r.orderId, commandeId: r.orderId || '', statut: r.status || 'pending', client: r.customerName || '', courriel: r.customerEmail || '',
        creeLe: r.createdAt || '', motif: r.reason || '', description: r.description || '', modeRemboursement: r.refundMethod || '', preference: r.refundPreference || '',
        fraisPayesPar: r.shippingPaidBy || '', fauteMarchande: !!r.merchantFault, notes: r.adminNotes || '', noteRefus: r.rejectionNote || '', photo: r.photo || '',
        suivi: r.trackingNumber || '', suiviTransporteur: r.trackingCarrier || '', aUneEtiquette: !!(r.cpLabelPdf || r.labelPdfDataUrl), etiquetteReelle: !!r.cpLabelPdf,
        aUnEnvoiCP: !!r.cpShipmentId, etiquetteTransporteur: r.returnCarrier || '', etiquetteLe: r.labelGeneratedAt || '',
        litige: r.status === 'disputed' ? { message: r.disputeMessage || '', preuve: r.disputeProof || '', recuLe: r.disputeSubmittedAt || '' } : null,
        echange: r.exchange ? { statut: r.exchange.status || '', taille: String(r.exchange.size || ''), couleur: String(r.exchange.color || '') } : null,
      },
      articles,
      remboursement: sugg ? { lignes: sugg.lines.map((l) => ({ nom: l.name, base: l.base, montant: l.amount, moitie: !!l.halved })), livraisonBase: sugg.baseShippingAmount,
        prioritaireExclu: sugg.priorityExcluded, joursOuvrables: jo, joursFenetre: jf, dansFenetre: jo <= jf, squareDisponible: !!(o && o.squarePaymentId) } : null,
      etiquette: { transporteurs: EXP.carriersPont(ctx.magasin).transporteurs.map((t) => ({ cle: t.cle, nom: t.nom })), cpPret: !!(cp.enabled && cp.apiUsername && cp.customerNumber),
        services: CP_SERVICES_RET.map(([k, l]) => ({ cle: k, libelle: l })), poidsCalcule: (() => { try { return poidsRetour(ctx, r); } catch (e) { return 0.5; } })() },
      modeles: NOTES_MODELES,
    };
  },
  /* La liste : les dossiers expirés basculent (sans attendre), les terminés passent aux archives, puis l'onglet, la
     recherche et la page. La relecture de fond de la liste est l'affaire de la page. */
  'retours:liste': async (ctx, f) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('returns-mgmt'))) return non('droit');
    try { if (ctx.effets && ctx.effets.relireListe) { const frais = await ctx.effets.relireListe('return_reqs'); if (typeof frais === 'string') ctx.magasin.set(RET, frais); } } catch (e) {}
    f = f || {};
    let d;
    try {
      balayerExpires(ctx).catch(() => {});
      archiver(ctx).catch(() => {});
      const tous = demandes(ctx.magasin);
      const fin = (r) => ['refunded', 'completed'].includes(r.status);
      const counts = { pending: tous.filter((r) => r.status === 'pending').length, approved: tous.filter((r) => r.status === 'approved').length,
        in_transit: tous.filter((r) => r.status === 'in_transit').length, expiring_soon: tous.filter((r) => expireBientot(ctx, r)).length,
        received: tous.filter((r) => r.status === 'received').length, disputed: tous.filter((r) => r.status === 'disputed').length,
        rejected: tous.filter((r) => r.status === 'rejected').length, completed: tous.filter(fin).length, all: tous.length };
      const onglet = ONGLETS.includes(f.onglet) ? f.onglet : 'pending';
      const parOnglet = onglet === 'all' ? tous : onglet === 'completed' ? tous.filter(fin) : onglet === 'expiring_soon' ? tous.filter((r) => expireBientot(ctx, r)) : tous.filter((r) => r.status === onglet);
      const q = (f.q || '').toLowerCase().trim();
      const shown = (q ? parOnglet.filter((r) => (r.customerName || '').toLowerCase().includes(q) || (r.customerEmail || '').toLowerCase().includes(q)
        || (r.orderNum || r.orderId || '').toLowerCase().includes(q)) : parOnglet).slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      d = { counts, onglet, shown };
    } catch (e) { return non('echec'); }
    const peut = !!(await ctx.droit('returns-mgmt:edit'));
    if (SD.pageDemandee(f)) { const pg = SD.couper(d.shown, f, 50); return Object.assign({ ok: true, onglet: d.onglet, comptes: d.counts, peutEcrire: peut }, pg, { lignes: pg.lignes.map((r) => ligneRetour(ctx, r)) }); }
    return { ok: true, onglet: d.onglet, comptes: d.counts, peutEcrire: peut, lignes: d.shown.map((r) => ligneRetour(ctx, r)) };
  },
  // « Reçu » : seulement depuis approuvé ou en transit ; le VERDICT attendu, puis le courriel.
  'retour:recu': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('returns-mgmt:edit'))) return non('droit');
    id = String(id || '');
    const tous = demandes(ctx.magasin), r = tous.find((x) => x.id === id);
    if (!r) return { ok: false, motif: 'introuvable' };
    if (!['approved', 'in_transit'].includes(r.status)) return { ok: false, motif: 'statut', statut: r.status };
    const avant = JSON.stringify(tous);
    r.status = 'received'; r.receivedAt = new Date(ctx.maintenant()).toISOString(); r.updatedAt = r.receivedAt;
    if (!(await listePrivee(ctx, RET, 'return_reqs', tous))) { try { ECR.ecrireCle(ctx, RET, avant); } catch (e) {} return { ok: false, motif: 'refus_serveur' }; }
    badges(ctx);
    return { ok: true, courriel: await courriel(ctx, id, 'received') };
  },
  // Un litige : rouvert (traité comme reçu) ou confirmé (rejet maintenu).
  'retour:litige': async (ctx, id, action) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('returns-mgmt:edit'))) return non('droit');
    action = action === 'reopen' ? 'reopen' : 'confirm';
    const tous = demandes(ctx.magasin), r = tous.find((x) => x.id === String(id || ''));
    if (!r || r.status !== 'disputed') return { ok: false, motif: 'introuvable' };
    const avant = JSON.stringify(tous);
    r.status = action === 'reopen' ? 'received' : 'rejected';
    if (action === 'reopen') r.receivedAt = new Date(ctx.maintenant()).toISOString();
    r.updatedAt = new Date(ctx.maintenant()).toISOString();
    if (!(await listePrivee(ctx, RET, 'return_reqs', tous))) { try { ctx.magasin.set(RET, avant); } catch (e) {} return { ok: false, motif: 'refus_serveur' }; }
    badges(ctx);
    return { ok: true, statut: r.status };
  },
  /* LA FINALISATION : les décisions d'inventaire (par POSITION), le remboursement par le serveur (repris s'il a déjà eu
     lieu), le dossier enregistré (attendu), PUIS le stock par différence — jamais l'inverse. Puis le courriel. */
  'retour:finaliser': async (ctx, id, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('returns-mgmt:edit'))) return non('droit');
    const refus = await tenirRetour(ctx, id); if (refus) return refus;
    try {
      id = String(id || '');
      const d = (saisie && typeof saisie === 'object') ? saisie : {};
      const tous = demandes(ctx.magasin), r = tous.find((x) => x.id === id);
      if (!r) return { ok: false, motif: 'introuvable' };
      if (['refunded', 'completed'].includes(r.status)) return { ok: false, motif: 'deja_finalise' };
      const o = commande(ctx.magasin, r.orderId) || null;
      const decisions = Array.isArray(d.decisions) ? d.decisions : [];
      const notes = []; let manque = null;
      (r.items || []).forEach((it, idx) => {
        const dec = (decisions[idx] && decisions[idx].productId === it.productId) ? decisions[idx] : (decisions.find((x) => x && x.productId === it.productId) || {});
        const enStock = !!dec.backToStock, raison = String(dec.reason || '').trim();
        if (!enStock && !raison) { manque = { motif: 'raison_requise', article: it.name || it.productId }; return; }
        const oi = ((o && o.items) || []).find((x) => (x.productId || x.id) === it.productId) || {};
        notes.push({ productId: it.productId, name: it.name || it.productId, qty: it.quantity || 1, price: it.price || 0, backToStock: enStock, reason: raison, size: it.size || oi.size || '', color: it.color || oi.color || '' });
      });
      if (manque) return Object.assign({ ok: false }, manque);
      const final = d.statutFinal || 'completed';
      let credit = null, refundId = null, squareErreur = '';
      const deja = final === 'refunded' ? liste(ctx.magasin, 'elg_refunds').filter((x) => x.orderId === r.orderId).find((x) => x && x.returnRequestId === r.id && x.type !== 'fees_refund') : null;
      if (deja) { r.refundId = deja.id; refundId = deja.id; }
      else if (final === 'refunded') {
        const rb = (d.remboursement && typeof d.remboursement === 'object') ? d.remboursement : {};
        const itemsTotal = (Array.isArray(rb.montants) ? rb.montants : []).reduce((s, v) => s + (parseFloat(v) || 0), 0);
        const sugg = suggestion(ctx, r, o || {});
        const liv = rb.livraison ? sugg.baseShippingAmount : 0;
        const taxable = parseFloat((itemsTotal + liv).toFixed(2));
        const { Tax } = A.moteursTaxes(ctx);
        const taxLines = (Tax.linesForOrder(o || {}) || []).map((l) => ({ code: l.code, name: l.name, rate: l.rate, remitTo: l.remitTo, amount: parseFloat((taxable * (l.rate || 0)).toFixed(2)) }));
        const tx = Tax.summarize(taxLines);
        const total = parseFloat((taxable + taxLines.reduce((s, l) => s + (l.amount || 0), 0)).toFixed(2));
        const methode = rb.methode === 'original' ? 'original' : 'credit';
        if (total <= 0) return { ok: false, motif: 'montant_invalide' };
        if (!o) return { ok: false, motif: 'commande_introuvable' };
        const rr = await RB.rbServeur(ctx, 'retour', o, { returnRequestId: r.id, customerId: r.customerId, customerName: r.customerName, type: methode,
          reason: 'Retour ' + (r.orderNum || r.orderId) + ' — ' + (r.reason || ''), subtotal: itemsTotal, itemsTotal, tps: tx.tps, tvq: tx.tvq, taxLines, shippingRefund: liv, total },
          'Retour ' + (r.orderNum || r.orderId));
        if (!rr.ok) return { ok: false, motif: rr.motif };
        squareErreur = rr.squareErreur; credit = rr.credit || null; r.refundId = rr.refund.id; refundId = rr.refund.id;
      }
      const avant = JSON.stringify(tous);
      r.status = final; r.inventoryNotes = notes;
      const note = String(d.note || '').trim(); if (note) r.adminNotes = note;
      r.processedAt = new Date(ctx.maintenant()).toISOString(); r.updatedAt = r.processedAt;
      if (!(await listePrivee(ctx, RET, 'return_reqs', tous))) {
        try { ctx.magasin.set(RET, avant); } catch (e) {}
        badges(ctx);
        return { ok: false, motif: refundId ? 'statut_non_enregistre' : 'refus_serveur', refundId, squareErreur, credit: credit ? { numero: credit.creditNumber, montant: credit.amount } : null };
      }
      const nonRestockes = [];
      for (const [rang, n] of notes.entries()) {
        if (!n.backToStock) continue;
        const p = D.produit(ctx.magasin, n.productId);
        if (!p) { nonRestockes.push((n.name || n.productId) + ' (produit introuvable)'); continue; }
        const cle = [n.size, n.color].filter(Boolean).join('-'), st = p.stock || {};
        const ok = cle && (Object.prototype.hasOwnProperty.call(st, cle) || ((p.sizes || []).indexOf(n.size) >= 0 && (p.colors || []).indexOf(n.color) >= 0));
        if (!ok) { nonRestockes.push((n.name || n.productId) + ' (variante inconnue' + (cle ? ' : ' + cle : '') + ')'); continue; }
        if (!(await PE.ajusterStock(ctx, n.productId, { [cle]: n.qty }, 'retour ' + (r.id || id), 'retour:' + id + ':' + rang))) nonRestockes.push((n.name || n.productId) + ' (le serveur n’a pas pris la remise en stock)');
      }
      badges(ctx);
      const c = await courriel(ctx, id, final, '', credit);
      return { ok: true, statutFinal: final, refundId, squareErreur, nonRestockes, credit: credit ? { numero: credit.creditNumber, montant: credit.amount } : null, courriel: c };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  'retour:renvoyer': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('returns-mgmt:edit'))) return non('droit');
    const r = demandes(ctx.magasin).find((x) => x.id === String(id || ''));
    if (!r) return non('introuvable');
    if (!r.cpLabelPdf && !r.labelPdfDataUrl) return non('etiquette_absente');
    return { ok: true, courriel: await courriel(ctx, String(id || ''), 'approved') };
  },
  // IRRÉVERSIBLE, et la preuve photo part avec : seules les demandes TERMINÉES ; le serveur d'abord, la photo ensuite.
  'retour:supprimerApercu': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('returns-mgmt:delete'))) return non('droit');
    return supApercu(ctx, id);
  },
  'retour:supprimerEcrire': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('returns-mgmt:delete'))) return non('droit');
    try {
      const ap = await supApercu(ctx, id);
      if (!ap.ok) return ap;
      const r = demandes(ctx.magasin).find((x) => x.id === String(id));
      if (!(await listeEcrire(ctx, 'config_list_remove', { key: 'return_reqs', id: String(id) }, 'return_reqs'))) return { ok: false, motif: 'refus_serveur', detail: derniereListe || '' };
      try { ctx.magasin.set(RET, JSON.stringify(demandes(ctx.magasin).filter((x) => x.id !== String(id)))); } catch (e) {}
      if (r && r.photo) PE.effacerObjet(ctx, r.photo).catch(() => {});
      badges(ctx);
      return { ok: true, commande: ap.commande, client: ap.client };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  // ══ LOT 2b — enregistrer la demande (avec l'étiquette de retour FACTURÉE), reprendre une étiquette ══
  /* admin.js _retourEcrire : les statuts FINAUX ne se posent que par la finalisation ; qui paie le retour se décide À
     L'APPROBATION, par le personnel (à nos frais : étiquette prépayée ; à la charge du client : AUCUNE étiquette) ;
     l'échange de taille revalidé à l'approbation, libéré au refus ; le verdict du serveur AVANT le courriel. */
  'retour:enregistrer': async (ctx, id, saisie) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('returns-mgmt:edit'))) return non('droit');
    const refus = await tenirRetour(ctx, id); if (refus) return refus;
    try {
      id = String(id || '');
      const d = (saisie && typeof saisie === 'object') ? saisie : {};
      const tous = demandes(ctx.magasin), r = tous.find((x) => x.id === id);
      if (!r) return { ok: false, motif: 'introuvable' };
      const avant = r.status, statut = d.statut || '';
      if (['refunded', 'completed'].includes(statut) && statut !== avant) return { ok: false, motif: 'utiliser_finaliser' };
      const avantJson = JSON.stringify(tous);
      const noteRefus = String(d.noteRefus || '').trim();
      const transp = (d.etiquette && d.etiquette.transporteur) || '';
      const frais = (statut === 'approved' && (d.fraisPayesPar === 'store' || d.fraisPayesPar === 'customer')) ? d.fraisPayesPar : '';
      const veutEtiq = statut === 'approved' && !!(d.etiquette && d.etiquette.generer) && (frais ? frais === 'store' : true);
      if (r.exchange && r.exchange.holdId) {
        if (statut === 'approved' && r.exchange.status === 'held') {
          const p = D.produit(ctx.magasin, r.exchange.productId);
          if (!p || !p.active) {
            const cfg = politique(ctx.magasin), o = commande(ctx.magasin, r.orderId) || {};
            const mode = !cfg.splitRefundEnabled ? 'any' : ((ctx.maintenant() - new Date(dateRef(ctx, o)).getTime()) / 86400000 <= cfg.halfDays ? 'any' : 'creditOnly');
            r.exchange.status = 'unavailable';
            try { await ctx.turso('exchange_release', { holdId: r.exchange.holdId }); } catch (e) {}
            return { ok: false, motif: 'echange_indisponible', modeRepli: mode };
          }
          r.exchange.status = 'confirmed';
          r.exchange.confirmedAt = new Date(ctx.maintenant()).toISOString();
        }
        if (['rejected', 'cancelled', 'expired_rejected'].includes(statut) && r.exchange.status === 'held') {
          try { await ctx.turso('exchange_release', { holdId: r.exchange.holdId }); r.exchange.status = 'released'; } catch (e) { return { ok: false, motif: 'liberation_echouee' }; }
        }
      }
      if (statut) r.status = statut;
      let fraisChange = false, avisFrais = '';
      if (frais) {
        if (r.shippingPaidBy !== frais) {
          const st = ctx.staff ? ctx.staff() : null;
          r.fraisDecision = { de: r.shippingPaidBy || '', a: frais, par: st ? [st.firstName, st.lastName].filter(Boolean).join(' ') : '', le: new Date(ctx.maintenant()).toISOString() };
          fraisChange = true;
        }
        r.shippingPaidBy = frais;
        if (frais === 'customer' && (r.labelPdfDataUrl || r.cpLabelPdf)) {
          if (r.cpShipmentId) avisFrais = 'Une étiquette Postes Canada payée existait : reprenez-la (« Reprendre chez Postes Canada ») pour être remboursé.';
          r.labelPdfDataUrl = null; r.cpLabelPdf = null;
        }
      }
      r.adminNotes = d.notes || '';
      if (noteRefus) r.rejectionNote = noteRefus;
      let etiquetteErreur = '', neuve = false;
      if (veutEtiq && transp) {
        const o = commande(ctx.magasin, r.orderId);
        const langue = (liste(ctx.magasin, 'elg_users').find((u) => u.email === r.customerEmail) || {}).preferredLang || 'fr';
        r.returnCarrier = transp;
        r.returnAuthNumber = r.returnAuthNumber || ('RA-' + String(ctx.maintenant()).slice(-8));
        const cfgT = (() => { try { return JSON.parse(ctx.magasin.get('elg_carriers_cfg') || '{}') || {}; } catch (e) { return {}; } })();
        const cp = cfgT['postes-canada'] || {};
        const cpPret = transp === 'postes-canada' && !!(cp.enabled && cp.apiUsername && cp.customerNumber);
        try {
          if (cpPret) {
            const service = (d.etiquette && d.etiquette.service) || 'DOM.RP';
            const poids = (d.etiquette && parseFloat(d.etiquette.poidsKg) > 0) ? parseFloat(d.etiquette.poidsKg) : poidsRetour(ctx, r);
            await ETQ.creerRetourCP(ctx, r, o, service, poids);
          } else {
            if (!ctx.effets || !ctx.effets.etiquetteRetourPdf) throw new Error('indisponible');
            r.labelPdfDataUrl = await ctx.effets.etiquetteRetourPdf(r, o || null, transp, langue);
            r.cpLabelPdf = null; r.cpShipmentId = null;
          }
          r.labelGeneratedAt = new Date(ctx.maintenant()).toISOString();
          neuve = true;
        } catch (e) { etiquetteErreur = (e && e.message) || 'erreur'; }
      }
      r.updatedAt = new Date(ctx.maintenant()).toISOString();
      const sauve = (await listePrivee(ctx, RET, 'return_reqs', tous)) !== false;
      // Refusé SANS étiquette achetée : rien d'irréversible — la copie revient à l'état lu. Achetée : ok reste vrai,
      // `enregistre:false`, et AUCUN courriel.
      if (!sauve && !neuve) { try { ctx.magasin.set(RET, avantJson); } catch (e) {} return { ok: false, motif: 'refus_serveur' }; }
      badges(ctx);
      const res = { ok: true, statut: r.status, etiquetteErreur, enregistre: sauve, suivi: r.trackingNumber || '',
        courrielRequis: sauve && !!(statut && (statut !== avant || veutEtiq || (fraisChange && statut === 'approved'))), avisFrais };
      // La fenêtre native VEUT le verdict du courriel : on l'attend ici.
      const c = res.courrielRequis ? await courriel(ctx, id, d.statut, d.noteRefus) : null;
      return Object.assign({}, res, { courriel: c });
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
  // Le RECOURS : redemander à Postes Canada l'imprimé d'un envoi qui EXISTE — jamais le recréer (un second envoi facturé).
  'retour:reprendreEtiquette': async (ctx, id) => {
    if (!(await ctx.session())) return non('session');
    if (!(await ctx.droit('returns-mgmt:edit'))) return non('droit');
    const refus = await tenirRetour(ctx, id); if (refus) return refus;
    try { return (await ETQ.reprendreRetour(ctx, String(id || ''), (l) => listePrivee(ctx, RET, 'return_reqs', l))) || non('echec'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  },
};
