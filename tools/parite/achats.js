'use strict';
/* Scénarios de parité — les achats (étape 6) : les fournisseurs (liste, fiche, nouveau, enregistrer — nom requis, fiche
   tenue par un autre —, supprimer, ouvrir une fenêtre) et les bons de commande (liste, propositions au seuil,
   chercher, écrire — fournisseur requis, bon vide —, envoyer, annuler, clore — motif requis —, RECEVOIR — rien à
   recevoir, le serveur répond —, le vœu d'onglet). Le serveur tient le cycle du bon : il répond ici par de faux bons. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const FOURNISSEURS = [
  { id: 'sup_1', name: 'Textiles Laurier', contactName: 'Anne', email: 'anne@laurier.ca', phone: '514-555-0100', address: { city: 'Montréal', province: 'QC' }, categories: ['robes'] },
  { id: 'sup_2', name: 'Cuirs du Nord', email: '', categories: ['accessoires'] }];
const PRODUITS = [
  { id: 'p1', name: 'Robe Alizé', sku: 'RA', category: 'robes', price: 120, cost: 48, supplierId: 'sup_1', active: true, sizes: ['S', 'M'], colors: ['Bleu'],
    stock: { 'S-Bleu': 1, 'M-Bleu': 6 }, lowStockThreshold: 3 },
  { id: 'p2', name: 'Ceinture', sku: 'CE', category: 'accessoires', price: 40, cost: 15, supplierId: 'sup_2', active: true, sizes: ['U'], colors: ['Noir'], stock: { 'U-Noir': 0 }, lowStockThreshold: 2 }];
const BON = { id: 'bc_1', numero: 'BC-0001', statut: 'envoye', fournisseurId: 'sup_1', fournisseurNom: 'Textiles Laurier', modifieLe: '2026-11-10T10:00:00.000Z',
  lignes: [{ productId: 'p1', cle: 'S-Bleu', sku: 'RA-S-BLEU', nom: 'Robe Alizé', qte: 10, recu: 0, cout: 48 }], unites: 10, reste: 10, creeLe: '2026-11-10T10:00:00.000Z' };
const BASE = { elg_suppliers: FOURNISSEURS, elg_products: PRODUITS, elg_bons_commande: [BON] };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 19, effets: true }, extra || {});
const BCR = (bon) => T('bon_commande', { ok: true, bon });

module.exports = [
  S('fournisseurs:liste', 'la liste', [{}]),
  S('fournisseurs:liste', 'sans droit', [{}], { droits: ['orders'] }),
  S('fournisseur:contexte', 'les catégories', []),
  S('fournisseur:lire', 'une fiche', ['sup_1']),
  S('fournisseur:lire', 'une fiche neuve', ['']),
  S('fournisseur:lire', 'introuvable', ['zz']),
  S('fournisseur:enregistrer', 'un nouveau fournisseur', ['', { name: ' Boutons Dupuis ', email: 'info@dupuis.ca', categories: ['accessoires'] }]),
  S('fournisseur:enregistrer', 'sans nom', ['', { name: ' ' }]),
  S('fournisseur:enregistrer', 'modifier une fiche', ['sup_2', { name: 'Cuirs du Nord inc.', phone: '418-555-0102' }]),
  S('fournisseurs:nouveau', 'une fenêtre neuve', []),
  S('fournisseurs:ouvrir', 'une fiche dans sa fenêtre', ['sup_1']),
  S('fournisseurs:supprimer', 'supprimé', ['sup_2']),
  S('bc:donnees', 'les bons', []),
  S('bc:propositions', 'au seuil d’alerte', [{}]),
  S('bc:chercher', 'chercher « robe »', ['robe']),
  S('bc:ecrire', 'sans fournisseur', [{ lignes: [{ productId: 'p1', cle: 'S-Bleu', qte: 5 }] }]),
  S('bc:ecrire', 'un bon vide', [{ fournisseurId: 'sup_1', lignes: [] }]),
  S('bc:ecrire', 'un nouveau bon', [{ fournisseurId: 'sup_2', lignes: [{ productId: 'p2', cle: 'U-Noir', qte: 4 }], note: 'Avant les Fêtes' }],
    { serveur: [BCR({ id: 'bc_2', numero: 'BC-0002', statut: 'brouillon', fournisseurId: 'sup_2', fournisseurNom: 'Cuirs du Nord', lignes: [{ productId: 'p2', cle: 'U-Noir', qte: 4, recu: 0 }], unites: 4, reste: 4 }), OK] }),
  S('bc:envoyer', 'le serveur refuse', ['bc_1'], { serveur: [T('bon_commande', { error: 'deja_envoye' }, 409), OK] }),
  S('bc:clore', 'sans motif', ['bc_1', ' ']),
  S('bc:recevoir', 'rien à recevoir', [{ id: 'bc_1', lignes: [{ n: 0, qte: 0 }] }]),
  S('bc:recevoir', 'reçus en partie', [{ id: 'bc_1', lignes: [{ n: 0, qte: 6 }] }],
    { serveur: [BCR(Object.assign({}, BON, { statut: 'partiel', lignes: [Object.assign({}, BON.lignes[0], { recu: 6 })], reste: 4 })), OK] }),
  S('bc:recevoir', 'en lecture seule', [{ id: 'bc_1', lignes: [{ n: 0, qte: 6 }] }], { droits: ['inventory'] }),
  S('bc:voeu', 'poser le vœu « à commander »', ['proposer']),
];
