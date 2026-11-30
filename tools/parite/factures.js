'use strict';
/* Scénarios de parité — la facturation (étape 4) : la liste (archivées exclues, « en retard » à l'échéance passée,
   page, filtre, recherche, tuiles et âge des comptes à recevoir), la recherche d'un client pour l'état de compte,
   encaisser / annuler le paiement (« payée » seulement quand le serveur l'a prise), supprimer (les points gagnés
   retirés, la commande perd son lien), et les gestes composés par la page (afficher, imprimer, état de compte). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op, json, status }, extra || {});
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);   // après l'heure réelle : l'avis « sauvegarde échouée » de la page n'est pas bloqué
const F = (id, n, statut, total, emis, echeance, extra) => Object.assign({ id, invoiceNumber: n, orderNumber: 'C-' + n.slice(2), status: statut, total,
  issuedAt: emis, dueDate: echeance, customerName: 'Client ' + id, customerEmail: id + '@example.com', items: [], subtotal: total }, extra || {});
const FACTURES = [
  F('inv1', 'F-0002-47010', 'paid', 120, '2026-11-01T10:00:00.000Z', '2026-12-01T10:00:00.000Z', { orderId: 'o1', customerName: 'Marie Tremblay', customerEmail: 'marie@example.com' }),
  F('inv2', 'F-0002-47020', 'unpaid', 80.5, '2026-10-01T10:00:00.000Z', '2026-10-31T10:00:00.000Z', { orderId: 'o2' }),
  F('inv3', 'F-0002-47030', 'unpaid', 40, '2026-11-15T10:00:00.000Z', '2026-12-15T10:00:00.000Z', { orderId: 'o3' }),
  F('inv4', 'F-0002-47040', 'cancelled', 99, '2026-09-01T10:00:00.000Z', '2026-10-01T10:00:00.000Z'),
  F('inv5', 'F-0002-47050', 'demo', 10, '2026-08-01T10:00:00.000Z', '2026-09-01T10:00:00.000Z'),
  F('inv6', 'F-0002-47060', 'unpaid', 300, '2026-07-01T10:00:00.000Z', '2026-08-01T10:00:00.000Z'),
  F('inv7', 'F-0002-47070', 'paid', 55, '2026-06-01T10:00:00.000Z', '2026-07-01T10:00:00.000Z', { archived: true }),
  F('inv8', 'F-0002-47080', 'overdue', 61.25, '2026-09-10T10:00:00.000Z', '2026-10-10T10:00:00.000Z')];   // 41 jours de retard
const COMMANDES = [{ id: 'o1', orderNumber: 'C-0002-47010', userId: 'u1', invoiceId: 'inv1', status: 'delivered' },
  { id: 'o2', orderNumber: 'C-0002-47020', invoiceId: 'inv2', status: 'confirmed' }, { id: 'o3', orderNumber: 'C-0002-47030', userId: 'u1', invoiceId: 'autre' }];
const CLIENTS = [{ id: 'u1', firstName: 'Marie', lastName: 'Tremblay', email: 'marie@example.com', role: 'customer' },
  { id: 'u2', email: 'julie@example.com', role: 'customer' }, { id: 'u9', firstName: 'Admin', role: 'admin', email: 'admin@example.com' }];
const BASE = { elg_invoices: FACTURES, elg_orders: COMMANDES, elg_users: CLIENTS,
  elg_refunds: [{ id: 'r1', total: 25 }, { id: 'r2', total: 5, archived: true }],
  elg_expenses: [{ id: 'e1', date: '2026-03-01', amount: 100, category: 'loyer' }, { id: 'e2', date: '2025-03-01', amount: 7 }] };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], horloge: H, effets: true }, extra || {});
const OK = [{ fichier: 'turso-proxy.php', json: { ok: true } }];

module.exports = [
  // ── la liste ──
  S('factures:liste', 'sans droit', [], { droits: ['products'] }),
  S('factures:liste', 'tout, avec les clients (droit « billing »)', [], { droits: ['billing', 'billing:edit'] }),
  S('factures:liste', 'une page, en retard seulement', [{ page: 0, parPage: 10, statut: 'overdue' }]),
  S('factures:liste', 'recherche par courriel', [{ page: 0, parPage: 10, q: 'MARIE@' }], { droits: ['orders', 'billing:delete'] }),
  S('factures:liste', 'page au-delà de la fin', [{ page: 9, parPage: 5 }], { droits: ['shipping'] }),
  S('factures:liste', 'aucune facture', [{ parPage: 50 }], { base: { elg_invoices: [] } }),
  // ── l'état de compte : chercher le client ──
  S('factures:clients', 'vide : rien', ['  ']),
  S('factures:clients', 'par nom', ['trem']),
  S('factures:clients', 'par courriel (sans nom)', ['JULIE']),
  S('factures:clients', 'le personnel n’est pas un client', ['admin']),
  S('factures:clients', 'plus de 20 trouvés : les 20 premiers, et le compte', ['client'], { base: Object.assign({}, BASE,
    { elg_users: Array.from({ length: 25 }, (_, i) => ({ id: 'c' + i, firstName: 'Client', lastName: String(i), email: 'c' + i + '@example.com', role: 'customer' })) }) }),
  // ── encaisser ──
  S('factures:payer', 'marquée payée', ['inv3', true], { droits: ['billing:edit'], serveur: OK }),
  S('factures:payer', 'paiement annulé', ['inv1', false], { droits: ['billing:edit'], serveur: OK }),
  S('factures:payer', 'sans billing:edit', ['inv3', true], { droits: ['billing'] }),
  S('factures:payer', 'introuvable', ['zz', true], { droits: ['billing:edit'] }),
  S('factures:payer', 'refus du serveur : pas « payée »', ['inv3', true], { droits: ['billing:edit'], horloge: HF, serveur: [T('upsert', { error: 'droit_insuffisant' }, 403)] }),
  // ── supprimer ──
  S('factures:supprimer', 'avec points : retirés, lien de la commande défait', ['inv1'], { droits: ['billing:delete'], serveur: OK, attente: 300 }),
  S('factures:supprimer', 'sans client : pas de points', ['inv2'], { droits: ['billing:delete'], serveur: OK, attente: 300 }),
  S('factures:supprimer', 'la commande pointe ailleurs : son lien reste', ['inv3'], { droits: ['billing:delete'], serveur: OK, attente: 300 }),
  S('factures:supprimer', 'sans billing:delete', ['inv1'], { droits: ['billing', 'billing:edit'] }),
  S('factures:supprimer', 'introuvable', ['zz'], { droits: ['billing:delete'] }),
  // ── les gestes composés par la page ──
  S('factures:ouvrir', 'dans sa fenêtre', ['inv2']),
  S('factures:ouvrir', 'introuvable', ['zz']),
  S('factures:etat', 'l’état de compte dans sa fenêtre', ['u1']),
  S('facture:lire', 'la facture composée par la page', ['inv1']),
  S('facture:lire', 'introuvable', ['zz']),
  S('facture:imprimer', 'par le chemin du site', ['inv1']),
  S('facture:imprimer', 'sans droit', ['inv1'], { droits: ['billing:edit'] }),
];
