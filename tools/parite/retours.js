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

// lot 2a : la demande de retour
const PRODUITS = [{ id: 'p1', name: 'Robe Alizé', category: 'robes', weight: 0.4, sizes: ['S'], colors: ['Bleu'], stock: { 'S-Bleu': 2 } },
  { id: 'p2', name: 'Chandail', category: 'hauts', sizes: ['M'], colors: ['noir'], stock: {} }, { id: 'p3', name: 'Jupe', category: 'jupes' }];
const PROMOS = [{ id: 'bg', type: 'discount', discountType: 'bogo', appliesTo: 'category', categories: ['robes', 'jupes'], active: true }];
const CMD2 = COMMANDES.concat([
  { id: 'o4', orderNumber: 'ELG-1004', status: 'delivered', deliveredAt: '2026-11-20', total: 140, subtotal: 120, shippingCost: 20, priorityShipping: true, priorityCost: 8, taxLines: QC,
    squarePaymentId: 'sq_4', items: [I('p1', 'S', 'Bleu', 1, 60), { productId: 'p3', name: 'Jupe', quantity: 1, price: 60 }] },
  { id: 'o5', orderNumber: 'ELG-1005', status: 'delivered', deliveredAt: '2026-10-01', total: 50, subtotal: 50, items: [] }]);
const DEM = [
  { id: 'd1', orderId: 'o4', orderNum: 'ELG-1004', status: 'pending', customerName: 'Marie Tremblay', customerEmail: 'marie@example.com', createdAt: '2026-11-25T10:00:00Z', reason: 'Trop grand',
    items: [{ productId: 'p1', name: 'Robe Alizé', quantity: 1, price: 60 }], merchantFault: true, photo: 'https://photos.sandriza.com/returns/2026/d1.jpg' },
  { id: 'd2', orderId: 'o4', orderNum: 'ELG-1004', status: 'approved', customerName: 'Julie Roy', createdAt: '2026-11-26T10:00:00Z', cpLabelPdf: 'JVBER', trackingNumber: 'CP9',
    items: [{ productId: 'p1', name: 'Robe Alizé', quantity: 1, price: 60 }, { productId: 'p3', name: 'Jupe', quantity: 1, price: 60 }], shippingPaidBy: 'store' },
  { id: 'd3', orderId: 'o5', status: 'in_transit', customerName: 'Paul', createdAt: '2026-10-05T10:00:00Z', items: [] },
  { id: 'd4', orderId: 'o4', status: 'received', customerName: 'Anne', createdAt: '2026-11-21T10:00:00Z', items: [{ productId: 'p1', name: 'Robe Alizé', quantity: 1, price: 60 }, { productId: 'p2', name: 'Chandail', quantity: 2, price: 30, size: 'M', color: 'noir' }, { productId: 'p9', name: 'Disparu', quantity: 1, price: 10 }] },
  { id: 'd5', orderId: 'o4', status: 'disputed', customerName: 'Zoé', createdAt: '2026-11-01T10:00:00Z', disputeMessage: 'Envoyé le 3', items: [] },
  { id: 'd6', orderId: 'o5', status: 'completed', customerName: 'Léa', createdAt: '2026-09-01T10:00:00Z', processedAt: '2026-09-10T10:00:00Z', photo: 'https://photos.sandriza.com/returns/2026/d6.jpg', items: [] },
  { id: 'd7', orderId: 'o4', status: 'refunded', customerName: 'Eve', createdAt: '2026-11-28T10:00:00Z', processedAt: '2026-11-29T10:00:00Z', items: [] },
];
const ARCHIVES = [{ id: 'a1', orderId: 'o5', status: 'completed', customerName: 'Vieille', archivedAt: '2026-08-01T00:00:00Z', items: [] }];
const BASE2 = Object.assign({}, BASE, { elg_orders: CMD2, elg_products: PRODUITS, elg_promos: PROMOS, elg_return_requests: DEM, elg_return_requests_archive: ARCHIVES,
  elg_return_address: { windowDays: '29', bonusCreditPct: 10 }, elg_carriers_cfg: { 'postes-canada': { enabled: true, apiUsername: 'u', customerNumber: '9' } } });
const R2 = (op, nom, args, extra) => S(op, nom, args, Object.assign({ base: BASE2, effets: true, graine: 5 }, extra || {}));
/* ⚠ PIÈGE DU BANC : la page du site lève des alertes de synchro pendant son échauffement, à l'heure RÉELLE ; une heure de
   scénario ANTÉRIEURE bloque alors son anti-répétition (15 s) pour toute la session. Un scénario qui attend l'alerte
   « sauvegarde échouée » se place donc APRÈS l'heure réelle. */
const HF = Date.UTC(2027, 0, 5, 12);
const LISTE_OK = [T('config_list_upsert', { ok: true }), T('config_list_remove', { ok: true })];
const VR = T('lock_acquire', { ok: true });

// lot 2b : enregistrer (l'étiquette de retour FACTURÉE), reprendre
const CFG_RET = { 'postes-canada': { enabled: true, mode: 'production', api: 'soa', apiUsername: '●●●●1', apiPassword: '●●●●2', customerNumber: '0009' } };
const CMD_RET = CMD2.map((o) => o.id === 'o4' ? Object.assign({}, o, { shipping: { firstName: 'Marie', lastName: 'Tremblay', phone: '418-555-0101',
  address: { street: '1 rue A', city: 'Québec', province: 'QC', postalCode: 'g1r 2b2' } } }) : o);
const DEM_RET = DEM.concat([
  { id: 'd8', orderId: 'o4', status: 'pending', items: [{ productId: 'p1', quantity: 1, price: 60 }], exchange: { holdId: 'h8', status: 'held', productId: 'p2' } },
  { id: 'd9', orderId: 'o4', status: 'pending', customerEmail: 'julie@example.com', items: [], exchange: { holdId: 'h9', status: 'held', productId: 'p1' } },
  { id: 'd10', orderId: 'o4', status: 'approved', cpShipmentId: 'SH5', cpLabelPdf: 'VIEUX', shippingPaidBy: 'store', items: [] }]);
const BASE_RET = Object.assign({}, BASE2, { elg_orders: CMD_RET, elg_return_requests: DEM_RET, elg_carriers_cfg: CFG_RET,
  elg_return_address: { name: 'Sandriza', street: '1020 rue Bouvier', city: 'Québec', province: 'QC', postal: 'G2K 1L4', windowDays: 30 },
  elg_products: PRODUITS.map((p) => p.id === 'p2' ? Object.assign({}, p, { active: false }) : Object.assign({}, p, { active: true })) });
const XML_RET = '<shipment-info><shipment-id>SH7</shipment-id><tracking-pin>RET123</tracking-pin><links><link rel="label" href="https://ct.soa-gw.canadapost.ca/ers/artifact/x/4/0"/></links></shipment-info>';
const CPX_R = (brut, status) => ({ fichier: 'carrier-proxy.php', brut, status, max: 1 });
const RG = (op, nom, args, extra) => S(op, nom, args, Object.assign({ base: BASE_RET, effets: true, graine: 6 }, extra || {}));

module.exports = [
  // ── l'aperçu ──
  S('remboursement:lire', 'sans droit', ['o1'], { droits: ['products'] }),
  S('remboursement:lire', 'introuvable', ['zz'], { serveur: [PIN(false)] }),
  S('remboursement:lire', 'livrée, une partie déjà remboursée, frais réels de Square', ['o1'], { serveur: [PIN(true)], base: Object.assign({}, BASE, { elg_sq_pmts_2026: PAIEMENTS }) }),
  S('remboursement:lire', 'non expédiée, taxes reconstituées', ['o2'], { serveur: [PIN(false)] }),
  S('remboursement:lire', 'NIP : le serveur ne répond pas → un code est exigé', ['o2'], { serveur: [T('fee_pin_etat', { error: 'x' }, 500)] }),
  S('remboursement:lire', 'déjà entièrement remboursée', ['o3'], { serveur: [PIN(false)] }),
  // (témoins) expédiée : la livraison n'est plus remboursable — 80 $ rendus sur 100 $ dont 20 $ de livraison, c'est complet ; cache Square périmé : frais estimés
  S('remboursement:lire', 'expédiée : complet sans la livraison ; cache Square périmé', ['o6'], { serveur: [PIN(false)], base: Object.assign({}, BASE, {
    elg_orders: COMMANDES.concat([{ id: 'o6', orderNumber: 'ELG-1006', status: 'shipped', total: 100, subtotal: 80, shippingCost: 20, squarePaymentId: 'sq_1', items: [] }]),
    elg_refunds: REMB.concat([{ id: 'r6', orderId: 'o6', total: 80 }]), elg_sq_pmts_2026: { ts: Date.UTC(2026, 10, 30, 10), data: PAIEMENTS.data } }) }),
  // ── les totaux ──
  S('remboursement:totaux', 'introuvable', ['zz', {}]),
  S('remboursement:totaux', 'quantités plafonnées, rabais réparti, frais retenus, prime annoncée', ['o1', { articles: A2, livraison: true, methode: 'original', retenirFrais: true }]),
  S('remboursement:totaux', 'frais estimés (sans cache Square) ; crédit : rien de retenu', ['o1', { articles: A2, methode: 'credit', retenirFrais: true }]),
  S('remboursement:totaux', 'aucun article', ['o2', { articles: 'x' }]),
  // (témoins) une variante qui n'est pas dans la commande ne se rembourse pas ; la prime est bornée à 50 %
  S('remboursement:totaux', 'variante absente de la commande ; prime au-delà de 50 % bornée', ['o1', { articles: [{ productId: 'p1', taille: 'M', couleur: 'Bleu', qty: 1 }, { productId: 'p2', taille: 'M', couleur: 'noir', qty: 1 }], methode: 'credit' }],
    { base: Object.assign({}, BASE, { elg_return_address: { bonusCreditPct: 80 } }) }),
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

  // ══ LOT 2a — la demande de retour ══
  R2('retour:lire', 'en attente : suggestion (2 pour 1 à moitié, livraison par notre faute, prioritaire exclu), étiquette', ['d1']),
  R2('retour:lire', 'approuvée : les deux du lot reviennent (plein prix)', ['d2']),
  R2('retour:lire', 'en litige', ['d5']),
  R2('retour:lire', 'archivée : lecture seule', ['a1']),
  R2('retour:lire', 'introuvable', ['zz']),
  R2('retour:lire', 'sans droit', ['d1'], { droits: ['orders'] }),
  R2('retours:liste', 'en attente (un expiré rejeté, un terminé archivé)', [{}], { serveur: LISTE_OK }),
  R2('retours:liste', 'tous, recherche', [{ onglet: 'all', q: 'MARIE' }], { serveur: LISTE_OK }),
  R2('retours:liste', 'terminés, une page', [{ onglet: 'completed', parPage: 1, page: 0 }], { serveur: LISTE_OK }),
  R2('retours:liste', 'expirent bientôt', [{ onglet: 'expiring_soon' }], { serveur: LISTE_OK }),
  R2('retours:liste', 'onglet inconnu', [{ onglet: 'zz' }], { serveur: LISTE_OK }),
  R2('retours:liste', 'sans droit', [{}], { droits: ['returns-mgmt:edit'] }),
  R2('retour:recu', 'reçu, courriel', ['d2'], { serveur: LISTE_OK }),
  R2('retour:recu', 'depuis « en attente » : refusé', ['d1'], { serveur: LISTE_OK }),
  R2('retour:recu', 'refus du serveur : copie rétablie', ['d2'], { horloge: HF, serveur: [T('config_list_upsert', { error: 'retour_statut' }, 409)] }),
  R2('retour:recu', 'sans droit', ['d2'], { droits: ['returns-mgmt'] }),
  R2('retour:litige', 'rouvert : traité comme reçu', ['d5', 'reopen'], { serveur: LISTE_OK }),
  R2('retour:litige', 'rejet confirmé', ['d5', 'x'], { serveur: LISTE_OK }),
  R2('retour:litige', 'pas en litige', ['d1', 'reopen']),
  R2('retour:litige', 'refus du serveur', ['d5', 'reopen'], { horloge: HF + 60000, serveur: [T('config_list_upsert', { error: 'panne' }, 500)] }),
  R2('retour:finaliser', 'raison requise pour un article non remis', ['d4', { decisions: [{ productId: 'p1', backToStock: true }, { productId: 'p2' }] }], { serveur: [VR] }),
  R2('retour:finaliser', 'complétée : stock remis par variante, inconnus dits', ['d4', { statutFinal: 'completed', note: ' Merci ',
    decisions: [{ productId: 'p1', backToStock: true }, { productId: 'p2', backToStock: true }, { productId: 'p9', backToStock: true }] }],
    { serveur: [VR, T('stock_ajuster', { ok: true, stock: { 'S-Bleu': 3 } })].concat(LISTE_OK), observer: ['elg_products'] }),
  R2('retour:finaliser', 'remboursée en crédit : taxes aux taux de la commande, courriel avec le crédit', ['d4', { statutFinal: 'refunded',
    decisions: [{ productId: 'p1', reason: 'taché' }, { productId: 'p2', reason: 'x' }, { productId: 'p9', reason: 'x' }], remboursement: { montants: ['60', 30, 'x'], livraison: true, methode: 'credit' } }],
    { serveur: [VR, T('rb_ecrire', { ok: true, refund: { id: 'r7', refundNumber: 'RMB-07', orderId: 'o4' }, credit: { id: 'c7', creditNumber: 'CR-0007', amount: 120 } })].concat(LISTE_OK) }),
  R2('retour:finaliser', 'remboursement déjà fait : repris, rien de plus', ['d4', { statutFinal: 'refunded', decisions: [{ productId: 'p1', reason: 'x' }, { productId: 'p2', reason: 'x' }, { productId: 'p9', reason: 'x' }] }],
    { base: Object.assign({}, BASE2, { elg_refunds: REMB.concat([{ id: 'r8', orderId: 'o4', returnRequestId: 'd4', type: 'original' }]) }), serveur: [VR].concat(LISTE_OK) }),
  R2('retour:finaliser', 'montant nul', ['d4', { statutFinal: 'refunded', decisions: [{ productId: 'p1', reason: 'x' }, { productId: 'p2', reason: 'x' }, { productId: 'p9', reason: 'x' }], remboursement: { montants: [0] } }], { serveur: [VR] }),
  R2('retour:finaliser', 'remboursé puis enregistrement refusé : dit', ['d4', { statutFinal: 'refunded', decisions: [{ productId: 'p1', reason: 'x' }, { productId: 'p2', reason: 'x' }, { productId: 'p9', reason: 'x' }], remboursement: { montants: [10], methode: 'original' } }],
    { horloge: HF + 120000, serveur: [VR, T('rb_ecrire', { ok: true, refund: { id: 'r7', refundNumber: 'RMB-07' }, squareErreur: 'carte' }), T('config_list_upsert', { error: 'deja' }, 409)] }),
  R2('retour:finaliser', 'déjà finalisé', ['d7', {}], { serveur: [VR] }),
  R2('retour:finaliser', 'tenu par un collègue', ['d4', {}], { serveur: [T('lock_acquire', { ok: false, heldBy: { staffId: 's2', staffName: 'Alice' } })] }),
  R2('retour:renvoyer', 'l’étiquette renvoyée', ['d2']),
  R2('retour:renvoyer', 'sans étiquette', ['d1']),
  R2('retour:supprimerApercu', 'terminée, avec photo', ['d6']),
  R2('retour:supprimerApercu', 'en cours : refusée', ['d1']),
  R2('retour:supprimerApercu', 'sans droit', ['d6'], { droits: ['returns-mgmt:edit'] }),
  R2('retour:supprimerEcrire', 'supprimée, la photo ensuite', ['d6'], { serveur: [T('config_list_remove', { ok: true }), { fichier: 'r2-upload.php', json: { ok: true } }] }),
  R2('retour:supprimerEcrire', 'refus du serveur : la photo reste', ['d6'], { serveur: [T('config_list_remove', { error: 'droit_insuffisant' }, 403)] }),

  // ══ LOT 2b — enregistrer, reprendre ══
  RG('retour:enregistrer', 'approuvée à nos frais : étiquette Postes Canada facturée, courriel', ['d1', { statut: 'approved', fraisPayesPar: 'store', notes: 'ok',
    etiquette: { generer: true, transporteur: 'postes-canada', service: 'DOM.EP', poidsKg: '1.25' } }],
    { serveur: [VR, CPX_R(XML_RET), CPX_R(JSON.stringify({ pdf: 'JVBERi0x' })), T('config_list_upsert', { ok: true })] }),
  RG('retour:enregistrer', 'à la charge du client : aucune étiquette', ['d1', { statut: 'approved', fraisPayesPar: 'customer', etiquette: { generer: true, transporteur: 'postes-canada' } }],
    { serveur: [VR, T('config_list_upsert', { ok: true })] }),
  RG('retour:enregistrer', 'Postes Canada refuse : l’erreur dite, le dossier enregistré', ['d1', { statut: 'approved', etiquette: { generer: true, transporteur: 'postes-canada' } }],
    { serveur: [VR, CPX_R('<messages><message><code>9111</code><description>Adresse invalide</description></message></messages>', 400), T('config_list_upsert', { ok: true })] }),
  RG('retour:enregistrer', 'statut final : par la finalisation seulement', ['d1', { statut: 'refunded' }], { serveur: [VR] }),
  RG('retour:enregistrer', 'échange : article retiré → indisponible, réserve libérée', ['d8', { statut: 'approved' }], { serveur: [VR, T('exchange_release', { ok: true })] }),
  RG('retour:enregistrer', 'échange confirmé à l’approbation', ['d9', { statut: 'approved' }], { serveur: [VR, T('config_list_upsert', { ok: true })] }),
  RG('retour:enregistrer', 'refus : la réserve d’échange libérée', ['d9', { statut: 'rejected', noteRefus: ' trop tard ' }], { serveur: [VR, T('exchange_release', { ok: true }), T('config_list_upsert', { ok: true })] }),
  RG('retour:enregistrer', 'libération refusée : rien n’est écrit', ['d9', { statut: 'rejected' }], { serveur: [VR, T('exchange_release', { error: 'x' }, 500)] }),
  RG('retour:enregistrer', 'passée à la charge du client : l’étiquette payée retirée, recours dit', ['d10', { statut: 'approved', fraisPayesPar: 'customer' }],
    { serveur: [VR, T('config_list_upsert', { ok: true })] }),
  RG('retour:enregistrer', 'refus du serveur sans étiquette : rétabli, aucun courriel', ['d1', { statut: 'rejected' }],
    { horloge: HF + 180000, serveur: [VR, T('config_list_upsert', { error: 'retour_statut' }, 409)] }),
  RG('retour:enregistrer', 'tenue par un collègue', ['d1', { statut: 'approved' }], { serveur: [T('lock_acquire', { ok: false, heldBy: { staffId: 's2', staffName: 'Alice' } })] }),
  RG('retour:reprendreEtiquette', 'envoi existant : PDF repris sans recréer', ['d10'],
    { serveur: [VR, T('carriers_fetch_full', { ok: true, carriers: CFG_RET }), CPX_R(JSON.stringify({ pdf: 'NEUF' })), T('config_list_upsert', { ok: true })] }),
  RG('retour:reprendreEtiquette', 'sans envoi', ['d1'], { serveur: [VR] }),
  RG('retour:reprendreEtiquette', 'Postes Canada refuse les identifiants', ['d10'],
    { serveur: [VR, T('carriers_fetch_full', { ok: true, carriers: CFG_RET }), CPX_R('<messages><message><code>AA004</code><description>x</description></message></messages>', 401)] }),
  RG('retour:reprendreEtiquette', 'session expirée', ['d10'], { serveur: [VR, T('carriers_fetch_full', { error: 'unauthorized' }, 401)] }),
];
