'use strict';
/* Scénarios de parité — les clients (étape 5) : la liste (onglets, recherche, page, la ligne et son SEGMENT), ouvrir,
   la fiche enrichie (sans ses mesures), la vue 360, la note interne, l'écriture (courriel unique comptes supprimés
   compris, téléphone, mot de passe par le canal séparé, avis), l'état, la corbeille, la restauration, la purge
   (corbeille + zéro commande, le nuage d'abord), l'état de compte. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op, json, status }, extra || {});
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);   // après l'heure réelle : l'avis « sauvegarde échouée » de la page n'est pas bloqué
const U = (id, prenom, nom, courriel, extra) => Object.assign({ id, firstName: prenom, lastName: nom, email: courriel, role: 'customer', active: true,
  createdAt: '2026-0' + (1 + (id.charCodeAt(1) % 8)) + '-10T10:00:00.000Z' }, extra || {});
const CLIENTS = [
  U('u1', 'Marie', 'Tremblay', 'marie@example.com', { phone: '418 555-0101', preferredLang: 'fr', lastLogin: '2026-11-18T10:00:00.000Z', points: 340, noteInterne: 'Préfère le bleu',
    address: { street: '1 rue Saint-Jean', city: 'Québec', province: 'QC', postalCode: 'G1R 1A1', country: 'Canada' }, mesures: { buste: 88 } }),
  U('u2', 'Julie', 'Roy', 'julie@example.com', { active: false }),
  U('u3', 'Paul', 'Côté', 'paul@example.com', { deleted: true, deletedAt: '2026-10-01T10:00:00.000Z' }),
  U('u4', 'Ancien', 'Compte', 'ancien@example.com', { deleted: true, deletedAt: '2026-09-01T10:00:00.000Z' }),
  U('u5', 'Léa', 'Gagnon', 'lea@example.com', { parrainePar: 'u1' }),
  U('u7', 'Nadia', 'Bélanger', 'nadia@example.com'),
  U('u6', 'Sophie', 'Lavoie', 'sophie@example.com', { deleted: true, deletedAt: '2026-10-05T10:00:00.000Z' }),
  { id: 's9', firstName: 'Admin', lastName: 'Boutique', email: 'admin@example.com', role: 'admin', active: true }];
const CMDS = [
  { id: 'o1', orderNumber: 'C-1', userId: 'u1', status: 'delivered', total: 220, createdAt: '2026-11-10T10:00:00.000Z', items: [{ productId: 'p1', name: 'Robe Alizé', size: 'S', quantity: 2 }, { productId: 'p2', name: 'Chandail', size: 'M', quantity: 1 }] },
  { id: 'o2', orderNumber: 'C-2', userId: 'u1', status: 'confirmed', total: 89.99, createdAt: '2026-10-02T10:00:00.000Z', items: [{ productId: 'p1', name: 'Robe Alizé', size: 'S', quantity: 1 }] },
  { id: 'o3', orderNumber: 'C-3', status: 'delivered', total: 300, createdAt: '2026-06-02T10:00:00.000Z', shipping: { email: 'marie@example.com' }, items: [{ productId: 'p3', name: 'Manteau', size: 'U', quantity: 1 }] },
  { id: 'o4', orderNumber: 'C-4', userId: 'u1', status: 'cancelled', total: 50, createdAt: '2026-11-11T10:00:00.000Z', items: [] },
  { id: 'o6', orderNumber: 'C-6', userId: 'u6', status: 'delivered', total: 15, createdAt: '2026-05-02T10:00:00.000Z', items: [] },
  { id: 'o7', orderNumber: 'C-7', userId: 'u1', status: 'delivered', total: 999, essai: true, createdAt: '2026-11-19T10:00:00.000Z', items: [] },
  { id: 'o8', orderNumber: 'C-8', userId: 'u7', status: 'delivered', total: 350, createdAt: '2026-11-01T10:00:00.000Z', items: [] },
  { id: 'o9', orderNumber: 'C-9', userId: 'u7', status: 'delivered', total: 250, createdAt: '2026-10-15T10:00:00.000Z', items: [] },
  { id: 'o5', orderNumber: 'C-5', status: 'delivered', total: 40, createdAt: '2025-01-02T10:00:00.000Z', shipping: { email: 'ANCIEN@example.com ' }, items: [] }];
const BASE = { elg_users: CLIENTS, elg_orders: CMDS,
  elg_products: [{ id: 'p1', name: 'Robe Alizé', category: 'robes' }, { id: 'p2', name: 'Chandail', category: 'hauts' }, { id: 'p3', name: 'Manteau', category: 'manteaux' }],
  elg_return_requests: [{ id: 'r1', customerId: 'u1', status: 'completed' }, { id: 'r2', customerEmail: 'marie@example.com', status: 'pending' }],
  elg_refunds: [{ id: 'rf1', customerId: 'u1', total: 25, createdAt: '2026-11-12T10:00:00.000Z' }],
  elg_store_credits: [{ id: 'sc1', customerId: 'u1', amount: 25, balance: 10, createdAt: '2026-11-12T10:00:00.000Z' }] };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], horloge: H, effets: true }, extra || {});
const OK = [T('lock_acquire', { ok: true }), { fichier: 'turso-proxy.php', json: { ok: true } }];
const FICHE = { prenom: ' Marie ', nom: 'Tremblay-Roy', courriel: ' MARIE.T@Example.com ', tel: '418 555 0199', langue: 'en',
  adresse: { rue: ' 2 rue Saint-Jean ', ville: 'Québec', province: 'QC', codePostal: 'G1R 1A2', pays: '' } };

module.exports = [
  // ── la liste ──
  S('clients:liste', 'sans droit', [{}], { droits: ['orders'] }),
  S('clients:liste', 'actifs (segments, achats par courriel aussi)', [{}], { droits: ['customers'] }),
  S('clients:liste', 'inactifs', [{ onglet: 'inactive' }]),
  S('clients:liste', 'supprimés, recherche', [{ onglet: 'deleted', q: 'PAUL' }]),
  S('clients:liste', 'recherche par courriel', [{ onglet: 'inactive', q: 'julie@' }]),
  S('clients:liste', 'page de 2, la deuxième', [{ taille: 2, page: 1 }], { droits: ['customers', 'customers:delete'] }),
  S('clients:ouvrir', 'la fiche', ['u1']),
  S('clients:ouvrir', 'avec le geste « purger »', ['u3@purger']),
  S('clients:ouvrir', 'introuvable', ['zz@modifier']),
  // ── la fiche ──
  S('client:lire', 'enrichie (tailles, catégories, panier moyen, note)', ['u1']),
  S('client:lire', 'sans commande, en corbeille : purgeable', ['u3'], { droits: ['customers'] }),
  S('client:lire', 'en corbeille avec une commande : pas purgeable', ['u6']),
  S('client:lire', 'introuvable', ['zz']),
  S('client:lire', 'sans droit', ['u1'], { droits: ['orders'] }),
  S('client:vue360', 'tout ce que la boutique sait', ['u1']),
  S('client:vue360', 'introuvable', ['zz']),
  // ── la note ──
  S('client:note', 'note interne (500 au plus)', ['u2', 'A rappeler   ' + 'x'.repeat(600)], { serveur: OK }),
  S('client:note', 'sans droit d’écrire', ['u1', 'x'], { droits: ['customers'] }),
  S('client:note', 'refus du serveur', ['u1', 'x'], { horloge: HF, serveur: [T('upsert', { error: 'droit_insuffisant' }, 403)] }),
  // ── écrire ──
  S('client:ecrire', 'la fiche (courriel en minuscules, adresse)', ['u1', FICHE], { serveur: OK }),
  S('client:ecrire', 'nom requis', ['u1', Object.assign({}, FICHE, { nom: ' ' })], { serveur: OK }),
  S('client:ecrire', 'courriel invalide', ['u1', Object.assign({}, FICHE, { courriel: 'marie@' })], { serveur: OK }),
  S('client:ecrire', 'téléphone invalide', ['u1', Object.assign({}, FICHE, { tel: '12-34' })], { serveur: OK }),
  S('client:ecrire', 'mot de passe trop court', ['u1', Object.assign({}, FICHE, { nouveauMdp: 'abc' })], { serveur: OK }),
  S('client:ecrire', 'mot de passe de 7 : trop court', ['u1', Object.assign({}, FICHE, { nouveauMdp: 'abcdefg' })], { serveur: OK }),
  S('client:ecrire', 'courriel d’un compte supprimé : pris', ['u1', Object.assign({}, FICHE, { courriel: 'paul@example.com' })], { serveur: OK }),
  S('client:ecrire', 'nouveau mot de passe, avis demandé', ['u1', Object.assign({}, FICHE, { nouveauMdp: 'motdepasse9', aviserMdp: true })],
    { serveur: OK, base: Object.assign({}, BASE, { elg_users: CLIENTS.map((u) => (u.id === 'u1' ? Object.assign({ password: 'ancien-en-clair' }, u) : u)), elg_rl_customer_login: { 'marie.t@example.com': { count: 3, windowStart: 1 }, 'autre@x.ca': { count: 1, windowStart: 1 } } }) }),
  S('client:ecrire', 'tenue par un collègue', ['u1', FICHE], { serveur: [T('lock_acquire', { ok: false, heldBy: { staffId: 's2', staffName: 'Alice' } })] }),
  S('client:ecrire', 'refus du serveur : pas « enregistrée »', ['u1', FICHE], { horloge: HF + 60000, serveur: [T('lock_acquire', { ok: true }), T('upsert', { error: 'droit_insuffisant' }, 403)] }),
  // ── l'état, la corbeille, la restauration, la purge ──
  S('client:etat', 'désactiver', ['u1', false], { serveur: OK }),
  S('client:etat', 'introuvable', ['zz', true]),
  S('client:corbeille', 'à la corbeille', ['u5'], { serveur: OK }),
  S('client:corbeille', 'sans customers:delete', ['u5'], { droits: ['customers', 'customers:edit'] }),
  S('client:restaurer', 'restaurer', ['u3'], { serveur: OK }),
  S('client:purger', 'purgé : le nuage d’abord', ['u3'], { serveur: OK }),
  S('client:purger', 'pas en corbeille', ['u1']),
  S('client:purger', 'une commande à son courriel (casse, espaces) : refusé', ['u4']),
  S('client:purger', 'refus du serveur : le compte reste', ['u3'], { horloge: HF + 120000, serveur: [T('remove', { error: 'droit_insuffisant' }, 403)] }),
  S('client:etatCompte', 'dans sa fenêtre', ['u1']),
];
