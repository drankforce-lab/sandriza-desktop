'use strict';
/* Scénarios de parité — la vente au comptoir (étape 4, caisse — suite) : vendre (comptant, terminal, lien de paiement,
   client existant / nouveau / compte ouvert, rabais et prix modifié sous NIP, remise par courriel ou impression,
   numéro pris), la caisse HORS LIGNE (la vente gardée en file, l'envoi, les refus, la relance), Tap to Pay, et la
   vérification d'un paiement par lien. Le faux serveur répond 500 à ce qu'il ne connaît pas : sans règle, la sonde
   dit « hors ligne ». */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const SUPER = Object.assign({}, STAFF, { role: 'superadmin' });
const T = (op, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op, json, status }, extra || {});
const TOUT = { fichier: 'turso-proxy.php', json: { ok: true } };                 // toute autre opération : acceptée
const COURRIEL = { fichier: 'courriel-boutique.php', json: { ok: true } };
const EN_LIGNE = [T('stock_commit', { ok: true, stock: {} }), COURRIEL, TOUT];
const PRODUITS = [{ id: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', category: 'robes', price: 89.99, stock: { 'S-Bleu nuit': 3 } },
  { id: 'p2', name: 'Chandail', sku: 'HAU-000002', category: 'hauts', price: 49.5, stock: { 'M-noir': 2 } }];
const CLIENTS = [{ id: 'u1', firstName: 'Marie', lastName: 'Tremblay', email: 'marie@example.com', phone: '418 555-0101', address: { province: 'QC' }, orders: 3 },
  { id: 'u3', name: 'Ancienne', email: 'vieux@example.com', deleted: true }];
const BASE = { elg_products: PRODUITS, elg_users: CLIENTS, elg_orders: [], elg_invoices: [], elg_seq: { ord: 41, inv: 17, usr: 9, ord_2026: 22500, inv_2026: 47100 }, elg_caisse_file: [] };
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);   // après l'heure réelle : l'avis « sauvegarde échouée » de la page n'est pas bloqué par son anti-répétition
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: EN_LIGNE, horloge: H, graine: 7, effets: true }, extra || {});
const L1 = { productId: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', size: 'S', color: 'Bleu nuit', price: 89.99, quantity: 1 };
const L2 = { productId: 'p2', name: 'Chandail', sku: 'HAU-000002', size: 'M', color: 'noir', price: 49.5, quantity: 2 };
const JETON = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6';
const TAPJ = '0123456789abcdef0123456789abcdef';
const V = (extra) => Object.assign({ lignes: [L1, L2], prov: 'QC', nom: 'Marie Tremblay', courriel: 'marie@example.com', moyen: 'comptant', remise: 'courriel' }, extra || {});
// Une vente en file (faite hors ligne) : sa commande et sa facture telles que gardées sur le poste
const CMD_F = { id: 'ord_0040_aaaaaa', orderNumber: 'C-0002-22400', userId: 'u1', status: 'delivered', total: 103.48, items: [L1], posSale: true, posHorsLigne: true, createdAt: '2026-11-19T15:00:00.000Z', invoiceId: 'inv_0016_bbbbbb' };
const FAC_F = { id: 'inv_0016_bbbbbb', invoiceNumber: 'F-0002-47050', orderId: CMD_F.id, orderNumber: 'C-0002-22400', status: 'paid', total: 103.48, posSale: true, posHorsLigne: true };
const EN_FILE = { commandeId: CMD_F.id, factureId: FAC_F.id, numero: CMD_F.orderNumber, total: 103.48, moyen: 'comptant', par: 'Bobby Banc', client: 'Marie Tremblay', cliId: 'u1',
  courriel: true, creeLe: '2026-11-19T15:00:00.000Z', commande: CMD_F, facture: FAC_F, fait: { stock: false, points: false } };
const REFUSEE = Object.assign({}, EN_FILE, { commandeId: 'ord_0039_cccccc', factureId: 'inv_0015_dddddd', numero: 'C-0002-22390', refus: 'droit', essais: 2, erreur: 'droit_insuffisant',
  commande: Object.assign({}, CMD_F, { id: 'ord_0039_cccccc' }), facture: Object.assign({}, FAC_F, { id: 'inv_0015_dddddd' }) });
const AVEC_FILE = (file) => Object.assign({}, BASE, { elg_caisse_file: file, elg_orders: [CMD_F], elg_invoices: [FAC_F] });

module.exports = [
  // ── vendre : les refus avant toute écriture ──
  S('caisse:vendre', 'sans droit d’écrire', [V()], { droits: ['orders'] }),
  S('caisse:vendre', 'aucun article', [V({ lignes: [] })]),
  S('caisse:vendre', 'total nul', [V({ lignes: [Object.assign({}, L1, { quantity: 0 })] })]),
  S('caisse:vendre', 'client obligatoire', [V({ nom: '  ' })]),
  S('caisse:vendre', 'rabais d’article sans NIP', [V({ lignes: [Object.assign({}, L1, { rabaisPct: 25, rabaisNote: 'défaut' })] })]),
  S('caisse:vendre', 'rabais sur la vente sans NIP', [V({ rab: '10', rabType: 'pct' })]),
  S('caisse:vendre', 'prix modifié : autorisation échue', [V({ lignes: [Object.assign({}, L1, { prixForce: { jeton: JETON, prix: '70,00', par: 'Chef' } })] })],
    { serveur: [T('caisse_prix_jetons_etat', { ok: false })].concat(EN_LIGNE) }),
  S('caisse:vendre', 'compte demandé, courriel invalide', [V({ courriel: 'lea@', nom: 'Léa Roy', veutCompte: true })]),
  S('caisse:vendre', 'Tap to Pay : jeton mal formé', [V({ moyen: 'tap', tapJeton: 'xyz' })]),
  // ── vendre : les ventes ──
  S('caisse:vendre', 'comptant, client existant (points, confirmation par courriel)', [V()]),
  S('caisse:vendre', 'terminal, client sans compte, impression par la page', [V({ nom: 'Paul Roy', courriel: '', moyen: 'terminal', remise: 'impression', note: 'cabine 2' })], { attente: 700 }),
  S('caisse:vendre', 'la caisse native imprime elle-même', [V({ nom: 'Paul Roy', courriel: '', remise: 'impression', imprimeParAppelant: true })]),
  S('caisse:vendre', 'compte ouvert au comptoir (lien de finalisation)', [V({ nom: 'Léa Roy', courriel: 'lea@example.com', tel: '514 555 0000', veutCompte: true })],
    { serveur: [T('password_reset_request', { ok: true, found: true, sent: true })].concat(EN_LIGNE) }),
  S('caisse:vendre', 'entreprise et facturation au profil', [V({ entreprise: 'Studio M', facturation: { street: '1 rue Saint-Jean', city: 'Québec', province: 'QC', postalCode: 'g1r 1a1' } })]),
  S('caisse:vendre', 'administrateur général : rabais sans NIP', [V({ lignes: [Object.assign({}, L1, { rabaisPct: '25', rabaisNote: 'défaut' }), L2], rab: '5,00', rabType: 'montant', rabNote: 'fidèle' })], { staff: SUPER }),
  S('caisse:vendre', 'prix modifié, autorisation valide', [V({ lignes: [Object.assign({}, L1, { prixForce: { jeton: JETON, prix: '70,00', par: 'Chef' }, rabaisNote: 'retouche' })] })],
    { serveur: [T('caisse_prix_jetons_etat', { ok: true })].concat(EN_LIGNE) }),
  S('caisse:vendre', 'numéro pris : renuméroté', [V()], { serveur: [T('upsert', { error: 'numero_pris' }, 409, { si: { table: 'orders' }, max: 1 })].concat(EN_LIGNE) }),
  S('caisse:vendre', 'confirmation refusée par le serveur', [V()], { serveur: [{ fichier: 'courriel-boutique.php', json: { ok: false, error: 'resend_refus' }, status: 502 }].concat(EN_LIGNE) }),
  S('caisse:vendre', 'écriture refusée par le serveur : ni file, ni points', [V({ remise: 'aucune' })], { horloge: HF + 200000,
    serveur: [T('upsert', { error: 'droit_insuffisant' }, 403, { si: { table: 'invoices' } })].concat(EN_LIGNE) }),
  S('caisse:vendre', 'stock non décompté', [V({ remise: 'aucune' })], { serveur: [T('stock_commit', { error: 'x' }, 409)].concat(EN_LIGNE) }),
  S('caisse:vendre', 'lien de paiement (vente au téléphone)', [V({ moyen: 'lien', remise: 'aucune' })],
    { serveur: [{ fichier: 'square-hosted.php', json: { ok: true, url: 'https://square.link/u/abc', hcId: 'hc_1' } }].concat(EN_LIGNE) }),
  S('caisse:vendre', 'lien de paiement refusé par Square', [V({ moyen: 'lien', remise: 'aucune' })],
    { serveur: [{ fichier: 'square-hosted.php', json: { ok: false, detail: 'location' }, status: 400 }].concat(EN_LIGNE) }),
  S('caisse:vendre', 'Tap to Pay : paiement consommé', [V({ moyen: 'tap', tapJeton: TAPJ, remise: 'aucune' })],
    { serveur: [T('tap_consommer', { ok: true, paiements: ['sqp_1'], sq_commande: 'sqo_1' })].concat(EN_LIGNE) }),
  S('caisse:vendre', 'Tap to Pay : montant différent', [V({ moyen: 'tap', tapJeton: TAPJ })], { serveur: [T('tap_consommer', { ok: false, motif: 'montant' })].concat(EN_LIGNE) }),
  // ── vendre HORS LIGNE (sonde sans réponse) ──
  S('caisse:vendre', 'hors ligne : gardée en file', [V()], { serveur: [], horloge: HF }),
  S('caisse:vendre', 'hors ligne : compte non ouvert, la vente se fait', [V({ nom: 'Léa Roy', courriel: 'lea@example.com', veutCompte: true })], { serveur: [], horloge: HF + 60000 }),
  S('caisse:vendre', 'hors ligne : lien refusé', [V({ moyen: 'lien' })], { serveur: [] }),
  S('caisse:vendre', 'hors ligne : Tap to Pay refusé', [V({ moyen: 'tap', tapJeton: TAPJ })], { serveur: [] }),
  S('caisse:vendre', 'hors ligne : prix modifié refusé', [V({ lignes: [Object.assign({}, L1, { prixForce: { jeton: JETON, prix: 70 } })] })], { serveur: [] }),
  // ── Tap to Pay ──
  S('caisse:tapDemarrer', 'aucun article', [{ lignes: [] }]),
  S('caisse:tapDemarrer', 'sous 1 $', [{ lignes: [Object.assign({}, L1, { price: 0.5 })], prov: 'QC' }]),
  S('caisse:tapDemarrer', 'code QR pour le total', [{ lignes: [L1], prov: 'ON' }], { serveur: [T('tap_creer', { ok: true, jeton: TAPJ, expire: 1790000000 })].concat(EN_LIGNE) }),
  S('caisse:tapDemarrer', 'refus du serveur (droit)', [{ lignes: [L1] }], { serveur: [T('tap_creer', { error: 'x' }, 403)].concat(EN_LIGNE) }),
  S('caisse:tapDemarrer', 'hors ligne', [{ lignes: [L1] }], { serveur: [] }),
  S('caisse:tapEtat', 'payé', [TAPJ], { serveur: [T('tap_etat', { ok: true, statut: 'paye', expire: 1790000000 })] }),
  S('caisse:tapEtat', 'panne', [TAPJ], { serveur: [] }),
  S('caisse:tapAnnuler', 'annuler', [TAPJ], { serveur: [T('tap_annuler', { ok: true })] }),
  S('caisse:tapAnnuler', 'sans droit', [TAPJ], { droits: ['orders'] }),
  // ── la file hors ligne ──
  S('caisse:file', 'vide, sans sonder', [false], { serveur: [] }),
  S('caisse:file', 'une en attente, une refusée ; sonde hors ligne', [true], { base: AVEC_FILE([EN_FILE, REFUSEE]), serveur: [] }),
  S('caisse:fileEnvoyer', 'tout part : commande, facture, stock, points, courriel', [], { base: AVEC_FILE([EN_FILE]) }),
  S('caisse:fileEnvoyer', 'rien à envoyer (seulement des refusées)', [], { base: AVEC_FILE([REFUSEE]) }),
  S('caisse:fileEnvoyer', 'toujours hors ligne', [], { base: AVEC_FILE([EN_FILE]), serveur: [], horloge: HF + 300000 }),
  // juste après : la coupure est constatée (40 s) — la panne de l'envoi suivant ne crie pas « sauvegarde échouée »
  S('caisse:fileEnvoyer', 'coupure pendant l’envoi : l’avis se tait', [], { base: AVEC_FILE([EN_FILE]), horloge: HF + 301000,
    serveur: [T('upsert', { error: 'panne' }, 503, { si: { table: 'orders' } })].concat(EN_LIGNE) }),
  S('caisse:fileEnvoyer', 'sans personne en session : rien ne part', [], { base: AVEC_FILE([EN_FILE]), staff: null }),
  S('caisse:fileEnvoyer', 'numéro pris pendant la coupure : renuméroté', [], { base: AVEC_FILE([EN_FILE]),
    serveur: [T('upsert', { error: 'numero_pris' }, 409, { si: { table: 'orders' }, max: 1 })].concat(EN_LIGNE) }),
  S('caisse:fileEnvoyer', 'refus du serveur : marquée, pas réessayée', [], { base: AVEC_FILE([EN_FILE]), horloge: HF + 120000,
    serveur: [T('upsert', { error: 'droit_insuffisant' }, 403, { si: { table: 'invoices' } })].concat(EN_LIGNE) }),
  S('caisse:fileEnvoyer', 'courriel refusé : la vente part quand même', [], { base: AVEC_FILE([EN_FILE]),
    serveur: [{ fichier: 'courriel-boutique.php', json: { ok: false, error: 'resend_refus' }, status: 400 }].concat(EN_LIGNE) }),
  S('caisse:fileRelancer', 'les refusées relancées', [], { base: AVEC_FILE([REFUSEE]) }),
  // ── vérifier un paiement par lien ──
  S('caisse:verifierPaiement', 'lien absent', ['', 'ord_1']),
  S('caisse:verifierPaiement', 'payé : le stock se décompte', ['hc_1', 'ord_1'], { serveur: [{ fichier: 'square-hosted.php', json: { ok: true, status: 'paid', orderNum: 'C-0002-22500' } }].concat(EN_LIGNE) }),
  S('caisse:verifierPaiement', 'annulé', ['hc_1', 'ord_1'], { serveur: [{ fichier: 'square-hosted.php', json: { ok: true, status: 'canceled' } }] }),
  S('caisse:verifierPaiement', 'insuffisant', ['hc_1', 'ord_1'], { serveur: [{ fichier: 'square-hosted.php', json: { ok: true, status: 'underpaid' } }] }),
  S('caisse:verifierPaiement', 'Square injoignable : en attente', ['hc_1', 'ord_1'], { serveur: [] }),
  S('caisse:verifierPaiement', 'sans droit', ['hc_1', 'ord_1'], { droits: ['orders'] }),
];
