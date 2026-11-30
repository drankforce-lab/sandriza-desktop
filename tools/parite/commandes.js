'use strict';
/* Scénarios de parité — les commandes (étape 4, lot 1 : les lectures) : listes Commandes / Expéditions (tuiles, filtres,
   page, cadenas, factures, vérifiées), statuts, détail (remboursements, taxes figées, frais retenus, chronologie,
   droits), préparation (quantités remboursées, avancement, suivante), scan, risque, fenêtres. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const PRODUITS = [
  { id: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', category: 'robes', price: 89.99, image: 'https://photos.sandriza.com/products/2026/p1.webp',
    sizes: ['S', 'M'], colors: ['Bleu nuit'], stock: { 'S-Bleu nuit': 3, 'M-Bleu nuit': 0 } },
  { id: 'p2', name: 'Chandail', sku: 'HAU-000002', category: 'hauts', price: 49.5, sizes: ['M'], colors: ['noir'], stock: { 'M-noir': 2 } },
  { id: 'p3', name: 'Foulard', category: 'accessoires', price: 20 },
];
const ADR = (ville, prov) => ({ street: '12 rue des Lilas', city: ville, province: prov, postalCode: 'G1R 2B2' });
const SH = (pre, nom, ville, prov, extra) => Object.assign({ firstName: pre, lastName: nom, email: pre.toLowerCase() + '@example.com', phone: '418 555 0101', address: ADR(ville, prov) }, extra || {});
const I = (pid, size, color, qty, price, extra) => Object.assign({ productId: pid, name: pid === 'p1' ? 'Robe Alizé' : pid === 'p2' ? 'Chandail' : 'Foulard', size, color, quantity: qty, price, subtotal: +(price * qty).toFixed(2) }, extra || {});
const COMMANDES = [
  { id: 'o1', orderNumber: 'ELG-1001', status: 'pending', createdAt: '2026-11-20T14:00:00.000Z', total: 103.47, subtotal: 89.99, shippingCost: 0,
    taxRates: { province: 'QC', lines: [{ name: 'TPS', rate: 0.05 }, { name: 'TVQ', rate: 0.09975 }] },
    shipping: SH('Marie', 'Tremblay', 'Québec', 'QC'), email: 'marie@example.com', userId: 'u1', items: [I('p1', 'S', 'Bleu nuit', 1, 89.99)], notes: 'Emballage cadeau' },
  { id: 'o2', orderNumber: 'ELG-1002', status: 'confirmed', priorityShipping: true, priorityCost: 10, createdAt: '2026-11-22T10:00:00.000Z', total: 140.33, subtotal: 99, shippingCost: 22,
    shipping: SH('Julie', 'Roy', 'Montréal', 'QC', { company: 'Studio J' }), items: [I('p2', 'M', 'noir', 2, 49.5)], squarePaymentId: 'sq_2',
    verifScan: { comptes: { 'p2|M|noir': 1 }, par: 'Alice', au: '2026-11-23T10:00:00Z' } },
  { id: 'o3', orderNumber: 'ELG-1003', status: 'preparing', createdAt: '2026-11-18T09:00:00.000Z', total: 165.5, subtotal: 139.99, shippingCost: 12,
    shipping: SH('Anne', 'Côté', 'Toronto', 'ON'), items: [I('p1', 'M', 'Bleu nuit', 1, 89.99), I('p2', 'M', 'noir', 1, 50)],
    verifScan: { comptes: { 'p1|M|Bleu nuit': 1, 'p2|M|noir': 1 }, par: 'Bobby', au: '2026-11-19T10:00:00Z' }, labelR2Url: 'https://x/etiq.pdf', carrier: 'postes-canada', trackingNumber: 'CP123',
    precommande: [{ productId: 'p1', cle: 'M-Bleu nuit', quantite: 1, date: '2026-12-15' }], invoiceId: 'f3', squarePaymentId: 'sq_3', paiementVerifie: { ok: true } },
  { id: 'o4', orderNumber: 'ELG-1004', status: 'shipped', createdAt: '2025-12-01T09:00:00.000Z', shippedAt: '2025-12-03T09:00:00.000Z', total: 57.49, subtotal: 50, shippingCost: 0,
    shipping: SH('Léa', 'Gagnon', 'Laval', 'QC'), items: [I('p3', '', '', 2, 25)], trackingNumber: 'TRK-998', carrier: 'fedex', labelGeneratedAt: '2025-12-02T09:00:00.000Z' },
  { id: 'o5', orderNumber: 'ELG-1005', status: 'delivered', createdAt: '2026-10-01T09:00:00.000Z', shippedAt: '2026-10-02T09:00:00.000Z', deliveredAt: '2026-10-04', total: 114.98,
    subtotal: 100, shippingCost: 0, shipping: SH('Marie', 'Tremblay', 'Québec', 'QC'), userId: 'u1', items: [I('p1', 'S', 'Bleu nuit', 1, 50), I('p2', 'M', 'noir', 1, 50)], squarePaymentId: 'sq_5' },
  { id: 'o6', orderNumber: 'ELG-1006', status: 'cancelled', createdAt: '2026-11-25T09:00:00.000Z', total: 20, subtotal: 20, cancelReason: 'Doublon', shipping: SH('Paul', 'Roy', 'Lévis', 'QC'), items: [I('p3', '', '', 1, 20)] },
  { id: 'o7', orderNumber: 'POS-0007', status: 'delivered', posSale: true, createdAt: '2026-11-26T15:00:00.000Z', total: 57.49, subtotal: 50, discount: 5, couponDiscount: 0,
    posDiscount: { montant: 5 }, shipping: SH('Comptoir', 'Client', 'Québec', 'QC'), items: [I('p3', '', '', 1, 50)] },
  { id: 'o8', orderNumber: 'ELG-1008', status: 'verification', createdAt: '2026-11-21T09:00:00.000Z', total: 30, subtotal: 30, archived: true, shipping: SH('Zoé', 'Archive', 'Québec', 'QC'), items: [] },
  { id: 'o9', orderNumber: 'TT-0009', status: 'pending', canal: 'tiktok', attentePaiement: true, createdAt: '2026-11-27T09:00:00.000Z', total: 45, subtotal: 45,
    shipping: SH('Tic', 'Toc', 'Gatineau', 'QC'), items: [I('p2', 'M', 'noir', 1, 45, { image: 'data:image/png;base64,QQ==' })] },
];
const FACTURES = [
  { id: 'f3', invoiceNumber: 'FAC-0003', orderId: 'o3', orderNumber: 'ELG-1003' },
  { id: 'f5', invoiceNumber: 'FAC-0005', orderNumber: 'ELG-1005' },
  { id: 'fx', invoiceNumber: 'FAC-0099', orderId: 'o1', archived: true },
];
const REMB = [
  { id: 'r1', orderId: 'o5', refundNumber: 'RMB-01', createdAt: '2026-10-10T09:00:00.000Z', type: 'original', total: 57.49, retainFees: true, sqFee: 1.97,
    items: [{ productId: 'p1', size: 'S', color: 'Bleu nuit', qty: 1 }] },
  { id: 'r2', orderId: 'o5', refundNumber: 'RMB-02', createdAt: '2026-10-12T09:00:00.000Z', type: 'fees_refund', total: 0.5, items: [] },
  { id: 'r3', orderId: 'o3', refundNumber: 'RMB-03', createdAt: '2026-11-19T12:00:00.000Z', type: 'credit', total: 57.49, items: [{ productId: 'p2', size: 'M', color: 'noir', qty: 1 }] },
];
const CLIENTS = [{ id: 'u1', firstName: 'Marie', lastName: 'Tremblay', email: 'marie@example.com', noteInterne: 'Préfère Postes Canada' }];
const STAFFU = [{ id: 's2', username: 'alice', email: 'alice@sandriza.com' }, { id: 's3', email: 'marc@sandriza.com' }];
const BASE = { elg_products: PRODUITS, elg_orders: COMMANDES, elg_invoices: FACTURES, elg_refunds: REMB, elg_users: CLIENTS, elg_staff_users: STAFFU };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [] }, extra || {});
const VERROUS = T('lock_list', { ok: true, locks: [{ scope: 'orders', id: 'o1', staffId: 's2', staffName: 'Alice B.' }, { scope: 'orders', id: 'o2', staffId: 's1' },
  { scope: 'orders', id: 'o9', staffId: 's9', staffName: '' }], raw: 3 });

module.exports = [
  // ── contexte et statuts ──
  S('commandes:contexte', 'sans session', [], { session: null, staff: null }),
  S('commandes:contexte', 'sans droit', [], { droits: ['products'] }),
  S('commandes:contexte', 'expédition seule', [], { droits: ['shipping'] }),
  S('commandes:contexte', 'complet (années d’expédition)', []),
  S('commandes:contexte', 'magasin vide', [], { base: {} }),
  S('commandes:statuts', 'quelques commandes', [['o1', 'o5', 'zz', 7]]),
  S('commandes:statuts', 'pas une liste', ['o1']),
  S('commandes:statuts', 'sans droit', [['o1']], { droits: ['products'] }),

  // ── les listes ──
  S('commandes:liste', 'sans droit', ['commandes', {}], { droits: [] }),
  S('commandes:liste', 'commandes (en cours, annulées comprises, archivée écartée)', ['commandes', {}], { horloge: Date.UTC(2026, 10, 30, 10) }),
  S('commandes:liste', 'expéditions', ['expeditions', {}], { horloge: Date.UTC(2026, 10, 30, 11) }),
  S('commandes:liste', 'cadenas (nom d’utilisateur, repli, inconnu)', ['commandes', {}], { horloge: Date.UTC(2026, 10, 30, 12), serveur: [VERROUS] }),
  S('commandes:liste', 'prioritaires', ['commandes', { prioritaires: true }], { horloge: Date.UTC(2026, 10, 30, 13) }),
  S('commandes:liste', 'ventes manuelles (partout)', ['commandes', { manuelles: true }], { horloge: Date.UTC(2026, 10, 30, 14) }),
  S('commandes:liste', 'filtre de statuts', ['commandes', { statuts: ['pending', 'preparing', ''] }], { horloge: Date.UTC(2026, 10, 30, 15) }),
  S('commandes:liste', 'année d’expédition 2025', ['expeditions', { annee: '2025' }], { horloge: Date.UTC(2026, 10, 30, 16) }),
  S('commandes:liste', 'recherche (nom)', ['commandes', { q: '  TREMB ' }], { horloge: Date.UTC(2026, 10, 30, 17) }),
  S('commandes:liste', 'recherche (suivi)', ['expeditions', { q: 'trk-99' }], { horloge: Date.UTC(2026, 10, 30, 18) }),
  S('commandes:liste', 'recherche trop courte ignorée', ['commandes', { q: 'ma' }], { horloge: Date.UTC(2026, 10, 30, 19) }),
  S('commandes:liste', 'page 2 de 5 par page, page trop loin', ['commandes', { parPage: 2, page: 9 }], { horloge: Date.UTC(2026, 10, 30, 20) }),
  S('commandes:liste', 'page négative', ['commandes', { parPage: 3, page: -2 }], { horloge: Date.UTC(2026, 10, 30, 21) }),
  S('commandes:liste', 'cadenas en panne', ['commandes', {}], { horloge: Date.UTC(2026, 10, 30, 22), serveur: [T('lock_list', { error: 'panne' }, 500)] }),

  // ── le détail ──
  S('commandes:detail', 'introuvable', ['zz']),
  S('commandes:detail', 'sans droit', ['o1'], { droits: ['products'] }),
  S('commandes:detail', 'en attente, membre, taxes figées', ['o1']),
  S('commandes:detail', 'prioritaire, entreprise', ['o2']),
  S('commandes:detail', 'préparation, remboursement en crédit, bon', ['o3']),
  S('commandes:detail', 'expédiée (chronologie)', ['o4']),
  S('commandes:detail', 'livrée, frais retenus puis remboursés', ['o5']),
  S('commandes:detail', 'livrée sans droit de rembourser', ['o5'], { droits: ['orders', 'orders:edit'] }),
  S('commandes:detail', 'annulée', ['o6']),
  S('commandes:detail', 'comptoir (rabais)', ['o7']),
  S('commandes:detail', 'TikTok en attente de paiement', ['o9']),

  // ── la préparation ──
  S('commande:lire', 'sans droit', ['o1'], { droits: ['orders:edit'] }),
  S('commande:lire', 'introuvable', ['zz']),
  S('commande:lire', 'en attente (note de la cliente, suivante)', ['o1']),
  S('commande:lire', 'prioritaire, avancement gardé', ['o2']),
  S('commande:lire', 'remboursée en partie, précommande, étiquette', ['o3']),
  S('commande:lire', 'expédiée : avancement oublié', ['o4']),
  S('commande:lire', 'TikTok, image en donnée écartée', ['o9']),
  S('commande:scan', 'code vide', ['o1', '  ']),
  S('commande:scan', 'introuvable', ['zz', 'ROB-000001-S-BN']),
  S('commande:scan', 'le bon article', ['o1', 'rob-1-s-bl']),
  S('commande:scan', 'article de la commande', ['o3', 'hau-2-m-noir']),
  S('commande:scan', 'pas dans la commande', ['o1', 'HAU-000002-M-NOIR']),
  S('commande:scan', 'code inconnu', ['o1', 'XYZ-1']),
  S('commande:scan', 'sans droit', ['o1', 'x'], { droits: ['orders'] }),

  // ── le risque ──
  S('commande:risque', 'sans droit', ['o1'], { droits: ['orders'] }),
  S('commande:risque', 'comptoir : rien', ['o7']),
  S('commande:risque', 'note rendue', ['o1'], { serveur: [T('risque_commandes', { ok: true, risques: { o1: { niveau: 'eleve', raisons: ['adresse'] } } })] }),
  S('commande:risque', 'aucune note', ['o2'], { serveur: [T('risque_commandes', { ok: true, risques: {} })] }),
  S('commande:risque', 'refus 403', ['o1'], { serveur: [T('risque_commandes', { error: 'droit' }, 403)] }),
  S('commande:risque', 'panne', ['o1'], { serveur: [T('risque_commandes', { error: 'x' }, 500)] }),
  S('commande:risqueVerifier', 'confirmé', ['o1', 1], { serveur: [T('risque_verifier', { ok: true })] }),
  S('commande:risqueVerifier', 'refusé', ['o1', false], { serveur: [T('risque_verifier', { ok: false })] }),
  S('commande:risqueVerifier', 'introuvable', ['zz', true]),

  // ── les fenêtres ──
  S('commandes:preparer', 'ouverte', ['o1'], { effets: true }),
  S('commandes:preparer', 'sans droit', ['o1'], { droits: ['orders'] }),
  S('commandes:expedier', 'ouverte', ['o4'], { effets: true }),
  S('commandes:expedier', 'sans droit', ['o4'], { droits: ['orders:edit'] }),
  S('commandes:ouvrirDetail', 'ouverte', ['o5'], { effets: true }),
  S('commandes:rembourser', 'ouverte', ['o5'], { effets: true }),
  S('commandes:rembourser', 'sans droit', ['o5'], { droits: ['orders'] }),
  S('commandes:facture', 'ouverte', ['o3'], { effets: true }),
  S('commandes:facture', 'sans facture', ['o1'], { effets: true }),
  S('commandes:facture', 'introuvable', ['zz']),
  S('commandes:fileSuivante', 'la plus prioritaire (o2 tenue par moi)', [''], { effets: true, serveur: [VERROUS] }),
  S('commandes:fileSuivante', 'après o2', ['o2'], { effets: true }),
  S('commandes:fileSuivante', 'file vide', [''], { effets: true, base: Object.assign({}, BASE, { elg_orders: [COMMANDES[3]] }) }),
];
