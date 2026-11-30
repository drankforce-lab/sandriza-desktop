'use strict';
/* GÉNÉRÉ par tools/facturation-generer.js depuis billing.js et data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, Staff, Expenses, Date, Math, console } = env;
const TursoDB = (() => {
const { call } = env.turso;
const pointsSupprimer = (orderId, motif) => call('points_supprimer', { orderId, motif: motif || 'supprimee' });
return Object.assign({}, env.turso.base, { pointsSupprimer });
})();
const DB = (() => {
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const set    = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const getUsers    = () => get(keys.users);
const getOrders      = () => get(keys.orders);
const getOrderById   = (id)  => getOrders().find(o => o.id === id);
const getInvoices      = () => get(keys.invoices);
const saveInvoices     = i  => set(keys.invoices, i);
const getInvoiceById   = (id)  => getInvoices().find(i => i.id === id);
const deleteInvoice = (id) => {
    const inv = getInvoiceById(id);
    if (!inv) return;
    saveInvoices(getInvoices().filter(i => i.id !== id));
    TursoDB.remove('invoices', id).catch(_logEchec('remove invoices'));
    // Retirer le lien invoiceId de la commande associée
    if (inv.orderId) {
      const orders = getOrders(); const oi = orders.findIndex(o => o.id === inv.orderId);
      if (oi >= 0 && orders[oi].invoiceId === id) {
        orders[oi] = { ...orders[oi], invoiceId: null };
        set(keys.orders, orders);
        /* (2026-10-19, audit — lot S1, point 7) SEUL `invoiceId` part — et seulement s'il désigne encore CETTE facture.
           On renvoyait la commande ENTIÈRE de la copie du poste : un statut, une note ou une expédition faits
           ailleurs entre-temps étaient effacés pour retirer un lien. */
        TursoDB.upsertPatch('orders', inv.orderId, { invoiceId: null }, { invoiceId: id })
          .then((r) => { if (r && !r.ok && !r.absent && !r.conflit) _logEchec('lien de facture')(r.erreur); })
          .catch(_logEchec('upsertPatch orders'));
      }
    }
  };
const getRefunds        = () => { try { return JSON.parse(localStorage.getItem(keys.refunds)) || []; } catch { return []; } };
return Object.assign({}, env.db, { getUsers, getOrders, getOrderById, getInvoices, saveInvoices, getInvoiceById, deleteInvoice, getRefunds });
})();
const _facturationDonnees = () => {
    const invoices = DB.getInvoices().filter(i => !i.archived);
    const refunds = DB.getRefunds().filter(r => !r.archived);
    const _curYear = new Date().getFullYear();
    const _can = (p) => (typeof Staff === 'undefined') || Staff.can(p);
    return {
      tuiles: {
        total: invoices.reduce((s, i) => s + (i.status !== 'cancelled' ? i.total : 0), 0),
        encaisse: invoices.filter(i => i.status === 'paid' || i.status === 'demo').reduce((s, i) => s + i.total, 0),
        aRecevoir: invoices.filter(i => i.status === 'unpaid' || i.status === 'overdue').reduce((s, i) => s + i.total, 0),
        rembourse: refunds.reduce((s, r) => s + r.total, 0),
        nbRemboursements: refunds.length,
        depenses: (typeof Expenses !== 'undefined') ? (Expenses.totalBrut || Expenses.total)(_curYear) : 0, // payé (brut)
        annee: _curYear,
        nb: invoices.length,
        /* L'ÂGE DES COMPTES À RECEVOIR (2026-10-27, sa demande) : ce qui reste à encaisser, rangé par retard sur
           l'échéance — pas encore dû, 1 à 30 jours, 31 à 60, plus de 60. Les montants, et combien de factures. */
        age: (() => {
          const A = { courant: [0, 0], j30: [0, 0], j60: [0, 0], plus: [0, 0] };
          const auj = new Date(); auj.setHours(0, 0, 0, 0);
          invoices.filter(i => i.status === 'unpaid' || i.status === 'overdue').forEach(i => {
            const d = new Date(i.dueDate); d.setHours(0, 0, 0, 0);
            const j = isNaN(d.getTime()) ? 0 : Math.round((auj - d) / 86400000);
            const k = j <= 0 ? 'courant' : j <= 30 ? 'j30' : j <= 60 ? 'j60' : 'plus';
            A[k][0] += +i.total || 0; A[k][1]++;
          });
          Object.keys(A).forEach(k => { A[k] = { montant: Math.round(A[k][0] * 100) / 100, nb: A[k][1] }; });
          return A;
        })(),
      },
      peutEncaisser: _can('billing:edit'),
      peutSupprimer: _can('billing:delete'),
      clients: DB.getUsers().filter(u => u.role === 'customer')
        .map(u => ({ id: u.id, nom: (((u.firstName || '') + ' ' + (u.lastName || '')).trim()) || (u.email || ''), courriel: u.email || '' })),
    };
  };
const _facturePayerCoeur = async (invId, payee) => {
    if (typeof Staff !== 'undefined' && !Staff.can('billing:edit')) return { ok: false, motif: 'droit' };
    const inv = DB.getInvoiceById(invId);
    if (!inv) return { ok: false, motif: 'introuvable' };
    DB.updateInvoice(invId, payee ? { status: 'paid', paidAt: new Date().toISOString() } : { status: 'unpaid', paidAt: null });
    if (DB.verdictEcriture && !(await DB.verdictEcriture('invoices', invId))) return { ok: false, motif: 'echec', detail: 'le serveur n’a pas pris la facture' };
    return { ok: true, num: inv.invoiceNumber || '' };
  };
const _factureSupprimerCoeur = (invId) => {
    if (typeof Staff !== 'undefined' && !Staff.can('billing:delete')) return { ok: false, motif: 'droit' };
    const inv = DB.getInvoiceById(invId);
    if (!inv) return { ok: false, motif: 'introuvable' };
    /* Sa facture supprimée, la commande ne rapporte plus de points (2026-10-07) : les points
       GAGNÉS sont retirés ; les points UTILISÉS restent dépensés — aucun argent n'est rendu. */
    const _cmd = inv.orderId ? DB.getOrderById(inv.orderId) : null;
    if (_cmd && _cmd.userId && typeof TursoDB !== 'undefined' && TursoDB.pointsSupprimer) {
      TursoDB.pointsSupprimer(_cmd.id, 'facture').catch(e => console.warn('[Points] retrait non confirmé :', e && e.message));
    }
    DB.deleteInvoice(invId);
    return { ok: true, num: inv.invoiceNumber || '' };
  };
return { _facturationDonnees, _facturePayerCoeur, _factureSupprimerCoeur, DB };
};
