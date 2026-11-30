'use strict';
/* Scénarios de parité — retours et remboursements (étape 4, lot 1) : le remboursement d'articles (aperçu, totaux au
   rabais près, frais retenus, NIP d'exemption PAR LE SERVEUR, écriture par rb_ecrire), la liste des remboursements et des
   crédits, les ouvertures, le PDF de l'étiquette de retour. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const I = (pid, size, color, qty, price) => ({ productId: pid, name: pid === 'p1' ? 'Robe Alizé' : 'Chandail', size, color, quantity: qty, price, subtotal: +(price * qty).toFixed(2) });
const QC = [{ code: 'GST', name: 'TPS', rate: 0.05, remitTo: 'CRA' }, { code: 'QST', name: 'TVQ', rate: 0.09975, remitTo: 'RQ' }];
const COMMANDES = [
  { id: 'o1', orderNumber: 'ELG-1001', status: 'delivered', userId: 'u1', total: 172.46, subtotal: 160, discount: 20, shippingCost: 12, taxLines: QC, squarePaymentId: 'sq_1',
    shipping: { firstName: 'Marie', lastName: 'Tremblay', email: 'marie@example.com' }, items: [I('p1', 'S', 'Bleu', 2, 50), I('p2', 'M', 'noir', 1, 60)] },
  { id: 'o2', orderNumber: 'ELG-1002', status: 'confirmed', total: 57.49, subtotal: 50, shippingCost: 0, tps: 2.5, tvq: 4.99, shipping: { firstName: 'Julie' }, items: [I('p2', 'M', 'noir', 1, 50)] },
  { id: 'o3', orderNumber: 'ELG-1003', status: 'delivered', total: 50, subtotal: 50, fullyRefunded: true, items: [I('p2', 'M', 'noir', 1, 50)] },
];
const REMB = [{ id: 'r1', orderId: 'o1', refundNumber: 'RMB-01', orderNumber: 'ELG-1001', customerName: 'Marie Tremblay', type: 'original', reason: 'Défaut', createdAt: '2026-11-02T10:00:00Z',
    subtotal: 40, tps: 2, tvq: 3.99, taxLines: [{ code: 'GST', amount: 2 }, { code: 'QST', amount: 3.99 }], total: 45.99, items: [{ productId: 'p1', size: 'S', color: 'Bleu', qty: 1 }] },
  { id: 'r2', orderId: 'o2', refundNumber: 'RMB-02', type: 'credit', createdAt: '2026-11-05T10:00:00Z', subtotal: 10, total: 11.5, archived: true },
  { id: 'r3', orderId: 'o9', refundNumber: 'RMB-03', type: 'fees_refund', createdAt: '2026-11-06T10:00:00Z', total: 1.5, customerName: 'Paul' }];
const CREDITS = [{ id: 'c1', creditNumber: 'CR-0001', customerId: 'u1', amount: 30, remaining: 12.5, createdAt: '2026-10-01T10:00:00Z', orderNumber: 'ELG-1001',
    usages: [{ orderId: 'o2', orderNumber: 'ELG-1002', amount: 17.5, usedAt: '2026-10-05T10:00:00Z' }] },
  { id: 'c2', creditNumber: 'CR-0002', customerId: 'u9', amount: 20, remaining: 20, createdAt: '2026-11-01T10:00:00Z', expiresAt: '2026-11-15T00:00:00Z' },
  { id: 'c3', creditNumber: 'CR-0003', customerId: 'u1', amount: 5, remaining: 0, createdAt: '2026-11-03T10:00:00Z' }];
const RETOURS = [{ id: 'rr1', orderId: 'o1', cpLabelPdf: 'JVBERi0x' }, { id: 'rr2', orderId: 'o2', labelPdfDataUrl: 'data:application/pdf;base64,QUJD' }, { id: 'rr3', orderId: 'o3' }];
const PAIEMENTS = { ts: Date.UTC(2026, 10, 30, 11, 30), data: [{ id: 'sq_1', processing_fee: [{ amount_money: { amount: -512 } }] }] };
const BASE = { elg_orders: COMMANDES, elg_refunds: REMB, elg_store_credits: CREDITS, elg_users: [{ id: 'u1', firstName: 'Marie', lastName: 'Tremblay', email: 'marie@example.com' }],
  elg_return_requests: RETOURS, elg_return_address: { bonusCreditPct: '10' } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], horloge: Date.UTC(2026, 10, 30, 12) }, extra || {});
const PIN = (exige) => T('fee_pin_etat', { ok: true, exige });
const A2 = [{ productId: 'p1', taille: 'S', couleur: 'Bleu', qty: 5 }, { productId: 'p2', taille: 'M', couleur: 'noir', qty: '1' }, { productId: 'p9', qty: 1 }];
const RB_OK = (extra) => T('rb_ecrire', Object.assign({ ok: true, refund: { id: 'r9', refundNumber: 'RMB-09', orderId: 'o1', total: 99 }, order: { id: 'o1', refunds: ['r1', 'r9'] } }, extra || {}));
const VERROU = T('lock_acquire', { ok: true });

module.exports = [
  // ── l'aperçu ──
  S('remboursement:lire', 'sans droit', ['o1'], { droits: ['products'] }),
  S('remboursement:lire', 'introuvable', ['zz'], { serveur: [PIN(false)] }),
  S('remboursement:lire', 'livrée, une partie déjà remboursée, frais réels de Square', ['o1'], { serveur: [PIN(true)], base: Object.assign({}, BASE, { elg_sq_pmts_2026: PAIEMENTS }) }),
  S('remboursement:lire', 'non expédiée, taxes reconstituées', ['o2'], { serveur: [PIN(false)] }),
  S('remboursement:lire', 'NIP : le serveur ne répond pas → un code est exigé', ['o2'], { serveur: [T('fee_pin_etat', { error: 'x' }, 500)] }),
  S('remboursement:lire', 'déjà entièrement remboursée', ['o3'], { serveur: [PIN(false)] }),
  // ── les totaux ──
  S('remboursement:totaux', 'introuvable', ['zz', {}]),
  S('remboursement:totaux', 'quantités plafonnées, rabais réparti, frais retenus, prime annoncée', ['o1', { articles: A2, livraison: true, methode: 'original', retenirFrais: true }]),
  S('remboursement:totaux', 'frais estimés (sans cache Square) ; crédit : rien de retenu', ['o1', { articles: A2, methode: 'credit', retenirFrais: true }]),
  S('remboursement:totaux', 'aucun article', ['o2', { articles: 'x' }]),
  S('remboursement:totaux', 'sans droit', ['o1', {}], { droits: [] }),
  // ── le NIP ──
  S('remboursement:nip', 'valide', ['1234'], { serveur: [T('fee_pin_check', { ok: true, valide: true, exige: true })] }),
  S('remboursement:nip', 'faux, essais restants', ['0000'], { serveur: [T('fee_pin_check', { ok: true, valide: false, exige: true, restant: 2 })] }),
  S('remboursement:nip', 'bloqué', ['0000'], { serveur: [T('fee_pin_check', { ok: false, motif: 'bloque', minutes: 5 })] }),
  S('remboursement:nip', 'panne : jamais oui', ['1234'], { serveur: [T('fee_pin_check', { error: 'x' }, 500)] }),
  S('remboursement:nip', 'sans droit', ['1'], { droits: ['orders'] }),
  // ── l'écriture ──
  S('remboursement:ecrire', 'sans refunds:add', ['o1', {}], { droits: ['orders', 'orders:edit'] }),
  S('remboursement:ecrire', 'tenue par un collègue', ['o1', { motif: 'x' }], { serveur: [T('lock_acquire', { ok: false, heldBy: { staffId: 's2', staffName: 'Alice' } })] }),
  S('remboursement:ecrire', 'motif requis', ['o1', { motif: '  ', articles: A2 }], { serveur: [VERROU, PIN(false)] }),
  S('remboursement:ecrire', 'déjà entièrement remboursée', ['o3', { motif: 'x' }], { serveur: [VERROU, PIN(false)] }),
  S('remboursement:ecrire', 'moyen original sans Square', ['o2', { motif: 'x', methode: 'original', articles: A2 }], { serveur: [VERROU, PIN(false)] }),
  S('remboursement:ecrire', 'renoncer aux frais sans NIP', ['o1', { motif: 'Défaut', methode: 'original', retenirFrais: false, articles: A2 }],
    { serveur: [VERROU, PIN(true), T('fee_pin_check', { ok: true, valide: false, exige: true, restant: 3 })] }),
  S('remboursement:ecrire', 'NIP bloqué', ['o1', { motif: 'Défaut', methode: 'original', retenirFrais: false, nipFrais: '9', articles: A2 }],
    { serveur: [VERROU, PIN(true), T('fee_pin_check', { ok: false, motif: 'bloque', minutes: 4 })] }),
  S('remboursement:ecrire', 'aucun article', ['o1', { motif: 'x', methode: 'credit', articles: [] }], { serveur: [VERROU, PIN(false)] }),
  S('remboursement:ecrire', 'moyen original, frais retenus : remboursé', ['o1', { motif: ' Défaut ', methode: 'original', articles: A2, livraison: true }],
    { serveur: [VERROU, PIN(false), RB_OK()], effets: true, observer: ['elg_refunds'] }),
  S('remboursement:ecrire', 'NIP valide, frais rendus, Square refuse', ['o1', { motif: 'Geste', methode: 'original', retenirFrais: false, nipFrais: '1234', articles: A2 }],
    { serveur: [VERROU, PIN(true), T('fee_pin_check', { ok: true, valide: true, exige: true }), RB_OK({ squareErreur: 'carte expirée' })], effets: true }),
  S('remboursement:ecrire', 'en crédit boutique : le crédit annoncé', ['o1', { motif: 'Échange', methode: 'credit', articles: A2 }],
    { serveur: [VERROU, PIN(false), RB_OK({ credit: { id: 'c9', creditNumber: 'CR-0009', amount: 99, remaining: 99 } })], effets: true }),
  S('remboursement:ecrire', 'geste rejoué : déjà fait', ['o1', { motif: 'Défaut', methode: 'credit', articles: A2 }], { serveur: [VERROU, PIN(false), RB_OK({ deja: true })], effets: true }),
  S('remboursement:ecrire', 'refusé par le serveur', ['o1', { motif: 'Défaut', methode: 'credit', articles: A2 }], { serveur: [VERROU, PIN(false), T('rb_ecrire', { ok: false, error: 'plafond_depasse' })], effets: true }),
  // ── la liste ──
  S('remboursements:liste', 'sans droit', [{}], { droits: ['orders'] }),
  S('remboursements:liste', 'les remboursements (archivés écartés), tuiles', [{}]),
  S('remboursements:liste', 'les crédits (actif, expiré, épuisé)', [{ onglet: 'credits', taille: 5 }]),
  S('remboursements:liste', 'recherche', [{ q: 'MARIE' }]),
  S('remboursements:liste', 'page au-delà', [{ page: 9, taille: 200 }]),
  // ── ouvrir, PDF ──
  S('remboursements:ouvrir', 'la commande', ['o1'], { effets: true }),
  S('retours:ouvrir', 'le retour', ['rr1'], { effets: true }),
  S('retours:ouvrir', 'sans droit', ['rr1'], { droits: ['orders'] }),
  S('retour:pdf', 'étiquette réelle', ['rr1']),
  S('retour:pdf', 'étiquette générée (data URL)', ['rr2']),
  S('retour:pdf', 'aucune étiquette', ['rr3']),
  S('retour:pdf', 'introuvable', ['zz']),
  S('retour:pdf', 'droit d’écriture seul', ['rr1'], { droits: ['returns-mgmt:edit'] }),
];
