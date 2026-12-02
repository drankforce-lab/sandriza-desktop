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
    shipping: SH('Léa', 'Gagnon', 'Laval', 'QC'), items: [I('p3', '', '', 2, 25)], shippingEmailSent: true, trackingNumber: 'TRK-998', carrier: 'fedex', labelGeneratedAt: '2025-12-02T09:00:00.000Z' },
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
const CLIENTS = [{ id: 'u1', firstName: 'Marie', lastName: 'Tremblay', email: 'marie@example.com', noteInterne: 'Préfère Postes Canada', orders: 2, totalSpent: 218.45 },
  { id: 'u2', firstName: 'Julie', lastName: 'Roy', email: 'julie@example.com', orders: 0, totalSpent: 0 },
  { id: 'u3', firstName: 'Ancienne', lastName: 'Tremblay', email: 'vieux@example.com', deleted: true }];
const STAFFU = [{ id: 's2', username: 'alice', email: 'alice@sandriza.com' }, { id: 's3', email: 'marc@sandriza.com' }];
const BASE = { elg_products: PRODUITS, elg_orders: COMMANDES, elg_invoices: FACTURES, elg_refunds: REMB, elg_users: CLIENTS, elg_staff_users: STAFFU };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [] }, extra || {});
const VERROUS = T('lock_list', { ok: true, locks: [{ scope: 'orders', id: 'o1', staffId: 's2', staffName: 'Alice B.' }, { scope: 'orders', id: 'o2', staffId: 's1' },
  { scope: 'orders', id: 'o9', staffId: 's9', staffName: '' }], raw: 3 });

// lot 2 : l'heure des écritures, les réponses du serveur, les bases particulières
const HE = Date.UTC(2026, 10, 30, 16, 0, 0);
const OK = [T('upsert', { ok: true })];
const R2_OK = { fichier: 'r2-upload.php', json: { ok: true } };
const COURRIEL_OK = { fichier: 'courriel-boutique.php', json: { ok: true } };
const BASE_ETQ = Object.assign({}, BASE, { elg_orders: COMMANDES.map((o) => o.id === 'o3' ? Object.assign({}, o, { labelR2Url: 'https://photos.sandriza.com/docs/etiquettes/o3.pdf', cpLabelPdf: 'JVBER' }) : o) });
const BASE_LIER = Object.assign({}, BASE, { elg_invoices: FACTURES.concat([{ id: 'f5b', invoiceNumber: 'FAC-0006', orderId: 'o5' }]),
  elg_orders: COMMANDES.map((o) => o.id === 'o5' ? Object.assign({}, o, { invoiceId: 'f5b' }) : o) });

// lot 3 : la suppression et la corbeille
const CREDITS = [
  { id: 'sc1', creditNumber: 'CR-001', refundId: 'r3', customerId: 'u1', amount: 57.49, remaining: 57.49, usages: [] },
  { id: 'sc2', creditNumber: 'CR-002', customerId: 'u1', amount: 50, remaining: 10, usages: [{ orderId: 'o3', amount: 25 }, { orderId: 'o9', amount: 15 }] },
  { id: 'sc3', creditNumber: 'CR-003', customerId: 'u2', amount: 20, remaining: 20, usages: [] },
];
const BILLETS = [{ id: 't1', orderId: 'o3', sujet: 'Où est mon colis' }, { id: 't2', orderId: 'o1', sujet: 'Taille' }];
const RETOURS = [{ id: 'rr1', orderId: 'o3', photo: 'https://photos.sandriza.com/returns/2026/rr1.jpg' }, { id: 'rr2', orderId: 'o5' }];
const RETOURS_ARCH = [{ id: 'ra1', orderId: 'o3' }];
const DOSSIER = { id: 'corb_x1', orderId: 'o77', orderNumber: 'ELG-0077', supprimeeLe: '2026-11-25T10:00:00.000Z', parNom: 'Alice B.', motif: '',
  commande: { id: 'o77', orderNumber: 'ELG-0077', userId: 'u1', total: 80, status: 'confirmed', shipping: { firstName: 'Marie', lastName: 'Tremblay' }, items: [I('p1', 'S', 'Bleu nuit', 2, 40)] },
  factures: [{ id: 'f77', invoiceNumber: 'FAC-0077', orderId: 'o77' }, { id: 'f3', invoiceNumber: 'FAC-0003' }],
  remboursements: [{ id: 'r77', orderId: 'o77', total: 10 }], creditsNes: [{ id: 'sc77', refundId: 'r77', remaining: 10 }],
  creditsUtilises: [{ id: 'sc3', usages: [{ orderId: 'o77', amount: 5 }] }], billets: [{ id: 't77', orderId: 'o77' }],
  retoursActifs: [{ id: 'rr77', orderId: 'o77', photo: 'https://photos.sandriza.com/returns/2026/rr77.jpg' }], retoursArchives: [],
  stock: [{ productId: 'p1', cle: 'S-Bleu nuit', avant: 1, apres: 3, quantite: 2 }, { productId: 'pX', cle: 'U', quantite: 1 }],
  square: { etat: 'initie', montant: 70 } };
const DOSSIER2 = { id: 'corb_x2', orderId: 'o1', orderNumber: 'ELG-1001', supprimeeLe: '2026-11-26T10:00:00.000Z', parCourriel: 'marc@sandriza.com',
  commande: { id: 'o1', orderNumber: 'ELG-1001', total: 103.47, shipping: {} } };
const BASE_SUP = Object.assign({}, BASE, { elg_store_credits: CREDITS, elg_support_tickets: BILLETS, elg_return_requests: RETOURS,
  elg_return_requests_archive: RETOURS_ARCH, elg_orders_corbeille: [DOSSIER, DOSSIER2], elg_sq_token: 'tok', elg_sq_app_id: 'app' });
const H3 = Date.UTC(2026, 10, 30, 17, 0, 0);
const SUP_OK = [T('config_entree', { ok: true }), T('commande_suppression_reserver', { ok: true }), T('points_supprimer', { ok: true }), T('stock_ajuster', { ok: true }), T('remove', { ok: true }), T('upsert', { ok: true }),
  T('config_list_upsert', { ok: true }), T('config_list_remove', { ok: true })];
const RB_OK = T('rb_ecrire', { ok: true, refund: { id: 'r9', refundNumber: 'RMB-09', orderId: 'o3', total: 108.01, type: 'original' }, order: { id: 'o3', refunds: ['r3', 'r9'] } });

module.exports = [
  // ── contexte et statuts ──
  S('commandes:contexte', 'sans session', [], { session: null, staff: null }),
  S('commandes:contexte', 'sans droit', [], { droits: ['products'] }),
  S('commandes:contexte', 'expédition seule', [], { droits: ['shipping'] }),
  S('commandes:contexte', 'édition sans suppression', [], { droits: ['orders', 'orders:edit'] }),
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
  S('commande:lire', 'en attente (note du client, suivante)', ['o1']),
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

  // ══ LOT 2 — les écritures ══
  // le statut : aperçu
  S('commandes:statutApercu', 'sans droit', ['o1', 'confirmed'], { droits: ['orders'] }),
  S('commandes:statutApercu', 'introuvable', ['zz', 'confirmed']),
  S('commandes:statutApercu', 'inchangé', ['o1', 'pending']),
  S('commandes:statutApercu', 'vers l’expédition', ['o3', 'shipped']),
  S('commandes:statutApercu', 'livrée', ['o2', 'delivered']),
  S('commandes:statutApercu', 'annulée', ['o1', 'cancelled']),
  S('commandes:statutApercu', 'recul, courriels réautorisables', ['o4', 'confirmed']),
  S('commandes:statutApercu', 'recul sans courriel', ['o3', 'pending']),
  // le statut : écriture
  S('commandes:statutEcrire', 'sans droit', ['o1', 'pending', 'confirmed'], { droits: ['orders'] }),
  S('commandes:statutEcrire', 'introuvable', ['zz', 'pending', 'confirmed']),
  S('commandes:statutEcrire', 'statut changé ailleurs', ['o1', 'confirmed', 'preparing']),
  S('commandes:statutEcrire', 'inchangé', ['o1', '', 'pending']),
  S('commandes:statutEcrire', 'vers l’expédition refusé', ['o1', 'pending', 'shipped']),
  S('commandes:statutEcrire', 'confirmée', ['o1', 'pending', 'confirmed'], { effets: true, horloge: HE, serveur: OK }),
  S('commandes:statutEcrire', 'annulée : points rendus', ['o9', 'pending', 'cancelled'], { effets: true, horloge: HE + 1000, serveur: OK.concat([T('points_annuler', { ok: true })]) }),
  S('commandes:statutEcrire', 'livrée : étiquette effacée, courriel, points', ['o3', 'preparing', 'delivered'],
    { effets: true, horloge: HE + 2000, base: BASE_ETQ, serveur: OK.concat([T('points_attribuer', { ok: true }), R2_OK, COURRIEL_OK]) }),
  S('commandes:statutEcrire', 'livrée : courriels « livraison » coupés', ['o3', 'preparing', 'delivered'],
    { effets: true, horloge: HE + 3000, base: Object.assign({}, BASE_ETQ, { elg_email_controls: { delivery: false } }), serveur: OK.concat([T('points_attribuer', { ok: true }), R2_OK]) }),
  S('commandes:statutEcrire', 'livrée : courriel sauté par le serveur', ['o2', 'confirmed', 'delivered'],
    { effets: true, horloge: HE + 4000, serveur: OK.concat([T('points_attribuer', { ok: true }), { fichier: 'courriel-boutique.php', json: { ok: true, skipped: true } }]) }),
  S('commandes:statutEcrire', 'livrée → confirmée : suivi effacé, courriels réautorisés', ['o5', 'delivered', 'confirmed', true], { effets: true, horloge: HE + 5000, serveur: OK }),
  S('commandes:statutEcrire', 'retour à « confirmée » : la préparation repart du début', ['o3', 'preparing', 'confirmed'],
    { effets: true, horloge: HE + 6000, staff: Object.assign({}, STAFF, { username: 'bobby' }), serveur: OK }),
  S('commandes:statutEcrire', 'conflit au serveur : rien n’est envoyé', ['o1', 'pending', 'confirmed'],
    { effets: true, horloge: HE + 7000, serveur: [T('upsert', { error: 'conflict', current: { status: 'preparing' }, fields: ['status'] }, 409)] }),
  S('commandes:statutEcrire', 'refus de droit au serveur', ['o1', 'pending', 'confirmed'],
    { effets: true, horloge: HE + 8000, serveur: [T('upsert', { error: 'droit_insuffisant' }, 403)] }),
  S('commandes:statutEcrire', 'panne', ['o1', 'pending', 'confirmed'], { effets: true, horloge: HE + 9000, serveur: [T('upsert', { error: 'panne' }, 500)] }),

  // lier à un client
  S('commande:lierApercu', 'membre', ['o1']),
  S('commande:lierApercu', 'invitée', ['o2']),
  S('commande:lierApercu', 'sans droit', ['o1'], { droits: ['orders'] }),
  S('commande:lierChercher', 'trop court', ['ma']),
  S('commande:lierChercher', 'par nom (supprimée écartée)', [' TREM ']),
  S('commande:lierChercher', 'par courriel', ['julie@']),
  S('commande:lierChercher', 'sans droit', ['marie'], { droits: ['orders'] }),
  S('commande:lierEcrire', 'inchangé', ['o1', 'u1']),
  S('commande:lierEcrire', 'client introuvable', ['o2', 'u9']),
  S('commande:lierEcrire', 'introuvable', ['zz', 'u1']),
  S('commande:lierEcrire', 'lier une invitée (facture mise à jour)', ['o3', 'u2'], { base: BASE_LIER, serveur: OK }),
  S('commande:lierEcrire', 'détacher : retour en invité', ['o5', ''], { base: BASE_LIER, serveur: OK }),
  S('commande:lierEcrire', 'déplacer d’un client à l’autre', ['o1', 'u2'], { base: BASE_LIER, serveur: OK }),

  // les frais retenus
  S('commandes:fraisApercu', 'reste à rendre', ['o5']),
  S('commandes:fraisApercu', 'sans paiement Square', ['o1']),
  S('commandes:fraisApercu', 'rien à rendre', ['o3']),
  S('commandes:fraisApercu', 'sans droit', ['o5'], { droits: ['orders:edit'] }),

  // l'avancement du scan, la progression, « prête »
  S('commande:verifEcrire', 'compté (borné, nettoyé)', ['o2', { 'p2|M|noir': '2', 'x|y|z': 0, 'p1|S|Bleu nuit': 5000 }], { horloge: HE, staff: Object.assign({}, STAFF, { username: 'bobby' }), serveur: OK }),
  S('commande:verifEcrire', 'pas une liste', ['o2', 'n’importe'], { horloge: HE, serveur: OK }),
  S('commande:verifEcrire', 'déjà expédiée', ['o4', { a: 1 }]),
  S('commande:verifEcrire', 'sans droit', ['o2', {}], { droits: ['orders'] }),
  S('commande:verifEffacer', 'effacé', ['o2'], { serveur: OK }),
  S('commande:statut', 'refusé hors de l’assistant', ['o1', 'shipped']),
  S('commande:statut', 'en préparation', ['o1', 'preparing'], { effets: true, serveur: OK }),
  S('commande:statut', 'jamais en arrière', ['o3', 'preparing']),
  S('commande:statut', 'vérification', ['o3', 'verification'], { effets: true, serveur: OK }),
  S('commande:statut', 'refus du serveur', ['o2', 'preparing'], { effets: true, serveur: [T('upsert', { error: 'record_locked' }, 423)] }),
  S('commande:prete', 'prête', ['o3', true], { horloge: HE, serveur: OK }),
  S('commande:prete', 'plus prête', ['o3', 0], { serveur: OK }),
  S('commande:prete', 'introuvable', ['zz', true]),
  S('commande:prete', 'refus du serveur', ['o3', true], { horloge: HE, serveur: [T('upsert', { error: 'panne' }, 500)] }),

  // ══ LOT 3 — la suppression, la corbeille, les frais rendus ══
  S('commandes:supprimerApercu', 'sans droit', ['o3'], { droits: ['orders:edit'] }),
  S('commandes:supprimerApercu', 'introuvable', ['zz']),
  S('commandes:supprimerApercu', 'la cascade complète (Square, crédits nés et dépensés)', ['o3'], { base: BASE_SUP }),
  S('commandes:supprimerApercu', 'sans Square configuré', ['o3']),
  S('commandes:supprimerApercu', 'déjà entièrement remboursée', ['o5'], { base: Object.assign({}, BASE_SUP, { elg_refunds: REMB.concat([{ id: 'r8', orderId: 'o5', total: 60, type: 'original' }]) }) }),
  S('commandes:supprimerApercu', 'sans rien d’autre', ['o6'], { base: BASE_SUP }),
  S('commandes:supprimerEcrire', 'sans droit', ['o3'], { droits: ['orders'] }),
  S('commandes:supprimerEcrire', 'introuvable', ['zz'], { configPrivee: true, serveur: SUP_OK }),
  S('commandes:supprimerEcrire', 'la cascade complète : dossier, points, stock, Square, pièces', ['o3'],
    { base: BASE_SUP, configPrivee: true, horloge: H3, graine: 7, effets: true, serveur: SUP_OK.concat([RB_OK]) }),
  S('commandes:supprimerEcrire', 'Square refusé : la suppression continue', ['o2'],
    { base: BASE_SUP, configPrivee: true, horloge: H3 + 1000, graine: 8, effets: true, serveur: SUP_OK.concat([T('rb_ecrire', { ok: false, error: 'montant' })]) }),
  S('commandes:supprimerEcrire', 'déjà remboursée : rien à Square', ['o5'],
    { configPrivee: true, base: Object.assign({}, BASE_SUP, { elg_refunds: REMB.concat([{ id: 'r8', orderId: 'o5', total: 60, type: 'original' }]) }), horloge: H3 + 2000, graine: 9, effets: true, serveur: SUP_OK }),
  S('commandes:supprimerEcrire', 'le dossier refusé : rien n’est supprimé', ['o3'],
    { base: BASE_SUP, configPrivee: true, horloge: H3 + 3000, graine: 10, effets: true, serveur: [T('config_entree', { error: 'trop_gros' }, 413)] }),
  S('commandes:supprimerEcrire', 'les points refusés : le dossier retiré, rien n’est supprimé', ['o1'],
    { base: BASE_SUP, configPrivee: true, horloge: H3 + 4000, graine: 11, effets: true, serveur: [T('config_entree', { ok: true }), T('commande_suppression_reserver', { ok: true }), T('points_supprimer', { error: 'panne' }, 500)] }),
  // (2026-12-02) le gardien refuse AVANT la cascade : ni points, ni stock, ni Square, ni pièces — le dossier est retiré.
  S('commandes:supprimerEcrire', 'le gardien refuse d’abord : rien n’est touché', ['o1'],
    { base: BASE_SUP, configPrivee: true, horloge: H3 + 4500, graine: 15, effets: true, serveur: [T('config_entree', { ok: true }), T('commande_suppression_reserver', { error: 'gardien_verrou' }, 423)] }),
  S('commandes:supprimerEcrire', 'stock refusé : dit, et hors du dossier', ['o6'],
    { base: BASE_SUP, configPrivee: true, horloge: H3 + 5000, graine: 12, effets: true, serveur: [T('config_entree', { ok: true }), T('stock_ajuster', { error: 'panne' }, 500), T('remove', { ok: true })] }),
  S('commandes:supprimerEcrire', 'la commande non retirée au serveur', ['o6'],
    { base: BASE_SUP, configPrivee: true, horloge: H3 + 6000, graine: 13, effets: true, serveur: [T('config_entree', { ok: true }), T('stock_ajuster', { ok: true }), T('remove', { error: 'record_locked' }, 423)] }),
  S('commandes:supprimerEcrire', 'corbeille pas chargée sur ce poste : refusé', ['o3'], { base: BASE_SUP, effets: true }),
  S('commandes:corbeille:purger', 'corbeille pas chargée : refusé', ['corb_x1'], { base: BASE_SUP, effets: true }),
  S('commandes:corbeille:liste', 'sans droit', [], { droits: ['orders'] }),
  S('commandes:corbeille:liste', 'les dossiers (la plus récente d’abord)', [], { base: BASE_SUP, droits: ['orders:view'] }),
  S('commandes:corbeille:liste', 'vide', []),
  S('commandes:corbeille:fiche', 'un dossier', ['corb_x1'], { base: BASE_SUP }),
  S('commandes:corbeille:fiche', 'commande déjà présente', ['corb_x2'], { base: BASE_SUP }),
  S('commandes:corbeille:fiche', 'introuvable', ['corb_zz'], { base: BASE_SUP }),
  S('commandes:corbeille:restaurer', 'sans droit', ['corb_x1'], { base: BASE_SUP, configPrivee: true, droits: ['orders:view'] }),
  S('commandes:corbeille:restaurer', 'déjà présente', ['corb_x2'], { base: BASE_SUP, configPrivee: true }),
  S('commandes:corbeille:restaurer', 'remise en place', ['corb_x1'], { base: BASE_SUP, configPrivee: true, effets: true,
    serveur: [T('corbeille_restaurer', { ok: true, commande: Object.assign({}, DOSSIER.commande, { restauree: true }), stock: {}, rapport: { remis: { factures: 1 }, manque: [{ quoi: 'note' }] } }), T('config_list_upsert', { ok: true }), T('upsert', { ok: true })] }),
  S('commandes:corbeille:restaurer', 'le stock rendu par le serveur', ['corb_x1'], { base: BASE_SUP, configPrivee: true, effets: true,
    serveur: [T('corbeille_restaurer', { ok: true, stock: { p1: { 'S-Bleu nuit': 1 } } }), T('config_list_upsert', { ok: true }), T('upsert', { ok: true })] }),
  S('commandes:corbeille:restaurer', 'déjà remise ailleurs', ['corb_x1'], { base: BASE_SUP, configPrivee: true, effets: true, serveur: [T('corbeille_restaurer', { error: 'introuvable' }, 404)] }),
  S('commandes:corbeille:restaurer', 'refusée', ['corb_x1'], { base: BASE_SUP, configPrivee: true, effets: true, serveur: [T('corbeille_restaurer', { error: 'droit_insuffisant' }, 403)] }),
  S('commandes:corbeille:purger', 'sans droit', ['corb_x1'], { base: BASE_SUP, configPrivee: true, droits: ['orders:view'] }),
  S('commandes:corbeille:purger', 'purgé (photos parties)', ['corb_x1'], { base: BASE_SUP, configPrivee: true, effets: true, serveur: [T('config_entree', { ok: true }), { fichier: 'r2-upload.php', json: { ok: true } }] }),
  S('commandes:corbeille:purger', 'refusé : rien ne part', ['corb_x1'], { base: BASE_SUP, configPrivee: true, effets: true, serveur: [T('config_entree', { error: 'panne' }, 500)] }),
  S('commandes:corbeille:purger', 'introuvable', ['corb_zz'], { base: BASE_SUP }),
  S('commandes:fraisEcrire', 'rendus', ['o5'], { serveur: [T('rb_ecrire', { ok: true, refund: { id: 'r10', refundNumber: 'RMB-10', orderId: 'o5', total: 1.47, type: 'fees_refund' }, order: { id: 'o5', refunds: ['r1', 'r2', 'r10'] } })] }),
  S('commandes:fraisEcrire', 'Square refuse', ['o5'], { serveur: [T('rb_ecrire', { ok: true, refund: { id: 'r10', refundNumber: 'RMB-10', orderId: 'o5', total: 1.47 }, squareErreur: 'carte expirée' })] }),
  S('commandes:fraisEcrire', 'refus du serveur', ['o5'], { serveur: [T('rb_ecrire', { ok: false, error: 'deja' })] }),
  S('commandes:fraisEcrire', 'rien à rendre', ['o3']),
  S('commandes:fraisEcrire', 'sans droit', ['o5'], { droits: ['orders:edit'] }),
];
