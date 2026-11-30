'use strict';
/* Scénarios de parité — les paiements Square (étape 4) : lire le cache (catégories, frais récupérés, conciliation),
   le compte de paiement (fil, solde, contrôle ; estimé sans cache), charger chez Square par le relais (année ou mois
   fusionné), masquer / réafficher (bac à sable seulement). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 30, 12);
const P = (id, cents, fee, date, extra) => Object.assign({ id, status: 'COMPLETED', created_at: date, total_money: { amount: cents }, processing_fee: [{ amount_money: { amount: -fee } }],
  source_type: 'CARD', card_details: { card: { card_brand: 'VISA', last_4: '4242' } } }, extra || {});
const PAIEMENTS = [P('pay_1', 10000, 320, '2026-03-02T10:00:00Z'),
  P('pay_2', 5000, 175, '2026-03-20T10:00:00Z', { card_details: { card: { card_brand: 'INTERAC', card_type: 'DEBIT' } } }),
  P('pay_3', 2500, 103, '2026-05-01T10:00:00Z', { card_details: { card: { card_brand: 'MASTERCARD', digital_wallet: 'GOOGLE_PAY' } } }),
  P('pay_4', 900, 0, '2026-06-01T10:00:00Z', { source_type: 'CASH', card_details: null }),
  P('pay_5', 4000, 120, '2026-07-01T10:00:00Z', { source_type: 'BUY_NOW_PAY_LATER' })];
const REMB_SQ = [{ id: 'rf1', payment_id: 'pay_1', amount_money: { amount: 1940 }, status: 'COMPLETED', created_at: '2026-03-05T10:00:00Z', reason: 'Défaut' },
  { id: 'rf2', payment_id: 'pay_3', amount_money: { amount: 500 }, status: 'PENDING', created_at: '2026-05-03T10:00:00Z' }];
const COMMANDES = [{ id: 'o1', createdAt: '2026-03-02T10:00:00Z', total: 100, squarePaymentId: 'pay_1', paymentMethod: 'applepay', status: 'delivered', orderNumber: 'ELG-1' },
  { id: 'o2', createdAt: '2026-03-20T10:00:00Z', total: 50, squarePaymentId: 'pay_2', status: 'delivered', orderNumber: 'ELG-2' },
  { id: 'o3', createdAt: '2026-05-01T10:00:00Z', total: 25, squarePaymentId: 'pay_3', status: 'shipped', orderNumber: 'ELG-3' },
  { id: 'o4', createdAt: '2025-12-01T10:00:00Z', total: 80, status: 'cancelled', orderNumber: 'ELG-4' }];
const REMB = [{ id: 'r1', orderId: 'o1', type: 'original', total: 20, netTotal: 19.4, retainFees: true, sqFee: 0.6, createdAt: '2026-03-05T10:00:00Z', refundNumber: 'RMB-1' },
  { id: 'r2', orderId: 'o3', type: 'fees_refund', total: 0.6, createdAt: '2026-05-10T10:00:00Z', refundNumber: 'RMB-2' }];
const VERSEMENTS = [{ id: 'rec1', label: 'Mars', squarePayouts: [{ id: 'po_123456789', amount: 120, arrivalDate: '2026-03-10', status: 'PAID' },
  { id: 'po_neg', amount: -5 }, { id: 'po_dbl', source: 'square_cache', periodFrom: '2026-03-01', amount: 30 }] },
  { id: 'rec2', squarePayouts: [{ id: 'po_dbl2', source: 'square_cache', periodFrom: '2026-03-15', amount: 30 }] }];
const BASE = { elg_sq_token: '●●●●abcd', elg_sq_mode: 'sandbox', elg_brand_name: 'Sandriza', elg_orders: COMMANDES, elg_refunds: REMB,
  elg_sq_pmts_2026: { ts: H - 60000, data: PAIEMENTS }, elg_sq_rfnds_2026: { ts: H - 60000, data: REMB_SQ }, elg_bankrec_2026: VERSEMENTS };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], horloge: H }, extra || {});
const SQ = (json, status, max) => ({ fichier: 'square-proxy.php', json, status, max: max || 1 });
const CLAIR = Object.assign({}, BASE, { elg_sq_token: 'EAAAl-essai' });

module.exports = [
  // ── lire ──
  S('paiements:lire', 'sans droit', [2026], { droits: ['orders'] }),
  S('paiements:lire', 'catégories, frais récupérés, conciliation', [2026]),
  S('paiements:lire', 'des paiements masqués', [2026], { base: Object.assign({}, BASE, { elg_sq_hidden_pmts: ['pay_2'], elg_sq_hidden_rfnds: ['rf2'] }) }),
  S('paiements:lire', 'cache périmé : rien de chargé', [2026], { base: Object.assign({}, BASE, { elg_sq_pmts_2026: { ts: H - 4000000, data: PAIEMENTS } }) }),
  S('paiements:lire', 'non configuré', [2026], { base: Object.assign({}, BASE, { elg_sq_token: '' }) }),
  S('paiements:lire', 'année par défaut, sans modifier', [], { droits: ['payments'] }),
  S('paiements:lire', 'clé collée avec des espaces et des guillemets typographiques', [2025], { base: Object.assign({}, BASE, { elg_sq_token: ' “EAA  b” ' }) }),
  // ── le compte de paiement ──
  S('paiements:compte', 'le fil depuis le cache, versements de la conciliation', [2026]),
  S('paiements:compte', 'sans cache : estimé d’après les commandes', [2026], { base: Object.assign({}, BASE, { elg_sq_pmts_2026: null, elg_sq_rfnds_2026: null }) }),
  S('paiements:compte', 'sans droit', [2026], { droits: [] }),
  // ── charger ──
  S('paiements:charger', 'non configuré', [2026], { base: Object.assign({}, BASE, { elg_sq_token: '' }) }),
  S('paiements:charger', 'la TRACE de la clé ne voyage pas : le relais lit la vraie', [2026], { serveur: [SQ({ payments: [] }), SQ({ refunds: [] })] }),
  S('paiements:charger', 'l’année, deux pages', [2026], { base: CLAIR, serveur: [SQ({ payments: [PAIEMENTS[0], { id: 'x', status: 'FAILED' }], cursor: 'c2' }),
    SQ({ refunds: REMB_SQ }), SQ({ payments: [PAIEMENTS[1]] })] }),
  S('paiements:charger', 'un mois fusionné dans l’année', [2026, '3'], { base: CLAIR, serveur: [SQ({ payments: [P('pay_9', 3000, 100, '2026-03-09T10:00:00Z')] }), SQ({ refunds: [] })] }),
  S('paiements:charger', 'Square refuse', [2026], { base: CLAIR, serveur: [SQ({ errors: [{ code: 'UNAUTHORIZED', detail: 'Jeton invalide' }] }, 401, 2)] }),
  S('paiements:charger', 'réponse illisible', [2026], { base: CLAIR, serveur: [{ fichier: 'square-proxy.php', brut: '<html>502</html>', status: 502, max: 2 }] }),
  // ── masquer, réafficher ──
  S('paiements:masquer', 'bac à sable : tout masqué', [2026], { attente: 300, serveur: [T('set_config', { ok: true })] }),
  S('paiements:masquer', 'production : refusé', [2026], { base: Object.assign({}, BASE, { elg_sq_mode: 'production' }) }),
  S('paiements:masquer', 'rien en cache', [2024]),
  S('paiements:masquer', 'sans payments:edit', [2026], { droits: ['payments'] }),
  S('paiements:reafficher', 'réaffichés : la liste vide écrite et synchronisée', [], { base: Object.assign({}, BASE, { elg_sq_hidden_pmts: ['pay_1', 'pay_2'], elg_sq_hidden_rfnds: ['rf1'] }), attente: 300, serveur: [T('set_config', { ok: true })] }),
  S('paiements:reafficher', 'production : refusé', [], { base: Object.assign({}, BASE, { elg_sq_mode: 'production' }) }),
];
