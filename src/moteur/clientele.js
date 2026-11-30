'use strict';
/* ══ CLIENTELE.JS — GÉNÉRÉ depuis assets/js/clientele.js par tools/moteur-porter.js : NE PAS MODIFIER ICI ══
   Le corps est celui du site, mot pour mot ; ses dépendances (DB, Staff, localStorage, Date) viennent du moteur. */
module.exports = function creer(env) {
  const { DB, Staff, localStorage, Date } = env;
  'use strict';
  const JOUR = 86400000;
  const R2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
  const _l = (f) => { try { const v = f(); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const _ls = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
  const _mail = (s) => String(s || '').trim().toLowerCase();
  const _t = (s) => Date.parse(s || '') || 0;
  const _droit = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!(Staff.can('customers') || Staff.can('customers:edit'));

  /* Le rapprochement : un enregistrement est-il à CE client ? (identifiant sous un de ses noms, ou courriel) */
  const _a = (u) => {
    const id = String(u.id || ''), m = _mail(u.email);
    return (x) => {
      if (!x) return false;
      const ids = [x.userId, x.customerId, x.clientId, x.user_id, x.uid].map((v) => String(v || ''));
      if (id && ids.indexOf(id) >= 0) return true;
      if (!m) return false;
      const ms = [x.email, x.customerEmail, x.courriel, x.mail, x.shipping && x.shipping.email, x.auteurCourriel].map(_mail);
      return ms.indexOf(m) >= 0;
    };
  };

  const segment = (nb, joursDepuis, total12, intervalle) => {
    if (!nb) return 'prospect';
    if (nb === 1 && joursDepuis <= 60) return 'nouveau';
    if (total12 >= 1000) return 'vip';
    if (joursDepuis > 180) return 'endormi';
    if (joursDepuis > 60 && intervalle > 0 && joursDepuis > 2 * intervalle) return 'a-risque';
    if (nb >= 3) return 'fidele';
    return 'occasionnel';
  };

  const vue360 = (id) => {
    const u = (typeof DB !== 'undefined' && DB.getUserById) ? DB.getUserById(String(id || '')) : null;
    if (!u) return { ok: false, motif: 'introuvable' };
    const est = _a(u);
    const maintenant = Date.now();

    // ── LES COMMANDES (toutes, la plus récente d'abord) et la VALEUR ──
    const toutes = _l(() => DB.getOrders()).filter((o) => o && !o.essai && (o.userId === u.id || est(o)));
    const valides = toutes.filter((o) => o.status !== 'cancelled');
    toutes.sort((a, b) => _t(b.createdAt) - _t(a.createdAt));
    const dates = valides.map((o) => _t(o.createdAt)).filter(Boolean).sort((a, b) => a - b);
    const total = valides.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const total12 = valides.filter((o) => _t(o.createdAt) >= maintenant - 365 * JOUR).reduce((s, o) => s + (Number(o.total) || 0), 0);
    const derniere = dates.length ? dates[dates.length - 1] : 0;
    const joursDepuis = derniere ? Math.floor((maintenant - derniere) / JOUR) : null;
    const intervalle = dates.length > 1 ? Math.round((dates[dates.length - 1] - dates[0]) / JOUR / (dates.length - 1)) : 0;
    const remb = _l(() => DB.getRefundsByUser ? DB.getRefundsByUser(u.id) : []);
    const rembTotal = remb.reduce((s, r) => s + (Number(r.amount || r.montant || r.total) || 0), 0);
    const valeur = {
      total: R2(total), total12: R2(total12), commandes: valides.length, annulees: toutes.length - valides.length,
      panierMoyen: valides.length ? R2(total / valides.length) : 0,
      premiere: dates.length ? new Date(dates[0]).toISOString() : '', derniere: derniere ? new Date(derniere).toISOString() : '',
      joursDepuis, intervalle, rembourse: R2(rembTotal), net: R2(total - rembTotal),
    };
    const seg = segment(valides.length, joursDepuis == null ? 9999 : joursDepuis, total12, intervalle);

    const commandes = toutes.map((o) => ({ id: o.id, numero: o.orderNumber || o.id, date: o.createdAt || '', total: R2(o.total), statut: o.status || '',
      articles: (o.items || []).reduce((s, it) => s + (parseInt(it.quantity, 10) || 0), 0), comptoir: !!o.posSale, coupon: o.couponCode || '' }));

    // ── RETOURS, REMBOURSEMENTS, CRÉDITS ──
    const retours = _ls('elg_return_requests').filter(est).sort((a, b) => _t(b.createdAt) - _t(a.createdAt))
      .map((r) => ({ id: r.id, date: r.createdAt || '', commande: r.orderNum || r.orderId || '', statut: r.status || '', articles: (r.items || []).length, motif: r.reason || '' }));
    const credits = _l(() => DB.getStoreCreditsByUser ? DB.getStoreCreditsByUser(u.id) : [])
      .map((c) => ({ numero: c.creditNumber || c.code || c.id, montant: R2(c.amount), reste: R2(c.remaining), date: c.createdAt || '', source: c.source || '' }));
    const remboursements = remb.map((r) => ({ id: r.id, date: r.createdAt || r.date || '', montant: R2(r.amount || r.montant || r.total), commande: r.orderNumber || r.orderId || '', moyen: r.method || r.moyen || '' }));

    // ── FIDÉLITÉ ──
    const journal = (Array.isArray(u.pointsJournal) ? u.pointsJournal : []).slice(-25).reverse()
      .map((j) => ({ date: j.date || j.le || j.at || '', points: Number(j.points || j.delta || j.n) || 0, motif: String(j.motif || j.raison || j.reason || '') }));
    let palier = '';
    try { if (typeof Paliers !== 'undefined' && Paliers.nomDe) palier = Paliers.nomDe(u) || ''; } catch (e) {}
    if (!palier && u.palier) palier = String(u.palier.nom || u.palier || '');
    const parrainees = _l(() => DB.getUsers ? DB.getUsers() : []).filter((x) => x && x.parrainePar === u.id).length;
    const fidelite = { points: Number(u.points) || 0, pointsGeles: Number(u.pointsGeles) || 0, palier, journal,
      parrainCode: String(u.parrainCode || ''), parrainees, ambassadrice: !!u.ambassadrice };

    // ── ÉCHANGES : support, avis, questions ──
    const support = _ls('elg_support_tickets').filter(est).sort((a, b) => _t(b.createdAt) - _t(a.createdAt))
      .map((t) => ({ id: t.id, date: t.createdAt || '', sujet: t.reason || t.subject || '', commande: t.orderNumber || '', statut: t.status || '', repondu: !!t.adminReply }));
    const avis = _ls('elg_product_reviews').filter(est).sort((a, b) => _t(b.createdAt || b.date) - _t(a.createdAt || a.date))
      .map((a) => ({ id: a.id, date: a.createdAt || a.date || '', produit: a.productName || a.produit || a.productId || '', note: Number(a.rating || a.note) || 0, statut: a.status || a.statut || '' }));
    const questions = _ls('elg_product_questions').filter(est).sort((a, b) => _t(b.creeLe || b.createdAt) - _t(a.creeLe || a.createdAt))
      .map((q) => ({ id: q.id, date: q.creeLe || q.createdAt || '', produit: q.produitNom || q.produit || q.productName || '', statut: q.statut || '' }));

    // ── MARKETING ──
    const sub = _ls('elg_nl_subs').find((s) => _mail(s.email) === _mail(u.email)) || null;
    const relances = (() => { try { return (typeof Relance !== 'undefined' && Relance.getRelances) ? Relance.getRelances().filter(est) : []; } catch (e) { return []; } })()
      .sort((a, b) => _t(b.le || b.envoyeLe || b.createdAt) - _t(a.le || a.envoyeLe || a.createdAt))
      .map((r) => ({ date: r.le || r.envoyeLe || r.createdAt || '', sujet: r.sujet || '', revenu: !!(r.revenu || r.retour) }));
    const coupons = {};
    valides.forEach((o) => { if (o.couponCode) coupons[o.couponCode] = (coupons[o.couponCode] || 0) + 1; });
    const marketing = {
      infolettre: sub ? (sub.status === 'active' ? 'abonne' : 'desabonne') : 'jamais',
      abonneLe: sub ? (sub.subscribedAt || '') : '', desabonneLe: sub ? (sub.unsubscribedAt || '') : '',
      sms: !!(u.smsConsent || u.smsOptIn || u.sms), relances,
      coupons: Object.keys(coupons).map((c) => ({ code: c, fois: coupons[c] })).sort((a, b) => b.fois - a.fois),
    };

    return { ok: true, id: u.id, segment: seg, valeur, commandes, retours, remboursements, credits, fidelite,
      echanges: { support, avis, questions }, marketing,
      comptes: { commandes: commandes.length, retours: retours.length + remboursements.length + credits.length,
        echanges: support.length + avis.length + questions.length, relances: relances.length } };
  };

  return { vue360, segment, _droit };
};
