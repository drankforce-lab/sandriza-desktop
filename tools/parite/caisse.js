'use strict';
/* Scénarios de parité — la caisse (étape 4, lot 1) : contexte, recherche, article, TOTAUX (taxes par province, virgule
   décimale, rabais d'article et de vente, prix modifié par NIP), cliente, afficheur, NIP. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const SUPER = Object.assign({}, STAFF, { role: 'superadmin' });
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const PRODUITS = [
  { id: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', category: 'robes', price: 89.99, image: 'https://photos.sandriza.com/products/2026/p1.webp',
    sizes: ['S', 'M'], colors: ['Bleu nuit'], stock: { 'S-Bleu nuit': 3, 'M-Bleu nuit': 0 } },
  { id: 'p2', name: 'Chandail robe-pull', sku: 'HAU-000002', category: 'hauts', price: 49.5, salePrice: 39.99, stock: { 'M-noir': 2 } },
  { id: 'p3', name: 'Robe retirée', sku: 'ROB-000003', category: 'robes', price: 120, active: false },
  { id: 'p4', name: 'Manteau', sku: 'MAN-000004', category: 'manteaux', price: 249, image: 'data:image/png;base64,QQ==' },
];
const PROMOS = [
  { id: 'pr1', type: 'discount', discountType: 'percent', discountValue: 20, appliesTo: 'category', categories: ['robes'], active: true, priority: 1, name: 'Robes -20', endDate: '2026-02-15' },
  { id: 'pr2', type: 'discount', discountType: 'fixed', discountValue: 15, appliesTo: 'products', productIds: ['p4'], active: true, priority: 2, name: 'Manteau -15', startDate: '2026-03-01' },
  { id: 'pr3', type: 'discount', discountType: 'ensemble', percent: 30, productIds: ['p1', 'p2'], active: true },
];
const CLIENTS = [
  { id: 'u1', firstName: 'Marie', lastName: 'Tremblay', email: 'marie@example.com', phone: '(418) 555-0101', address: { province: 'QC' }, orders: 3, company: 'Studio M',
    billingAddress: { street: '1 rue Saint-Jean', city: 'Québec', province: 'QC', postalCode: 'G1R 1A1' } },
  { id: 'u2', firstName: 'Julie', lastName: 'Roy', email: 'julie@example.com', phone: '514 555 0199', billingAddress: { identique: true, street: 'x' } },
  { id: 'u3', name: 'Ancienne', email: 'vieux@example.com', deleted: true },
  { id: 'u4', firstName: 'Admin', email: 'admin@example.com', role: 'admin' },
];
const BASE = { elg_products: PRODUITS, elg_promos: PROMOS, elg_users: CLIENTS };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [] }, extra || {});
const H_FEV = Date.UTC(2026, 1, 10, 15), H_MARS = Date.UTC(2026, 2, 10, 15);
const L = (price, quantity, extra) => Object.assign({ productId: 'p1', name: 'Robe', size: 'S', color: 'Bleu nuit', price, quantity }, extra || {});
const JETON = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6';

module.exports = [
  // ── contexte et état ──
  S('caisse:contexte', 'sans session', [], { session: null, staff: null }),
  S('caisse:contexte', 'sans droit', [], { droits: ['products'] }),
  S('caisse:contexte', 'lecture seule (orders)', [], { droits: ['orders'] }),
  S('caisse:contexte', 'administrateur général', [], { staff: SUPER }),
  S('caisse:etat', 'l’afficheur et la marque', [], { base: { elg_pos_affichage: { lignes: [1] }, elg_logo_transparent: 'https://x/logo.png', elg_brand_name: 'Élégance' } }),
  S('caisse:etat', 'rien de posé', [], { base: {} }),
  S('caisse:etat', 'état illisible', [], { base: { elg_pos_affichage: '{mauvais' } }),
  S('caisse:etat', 'orders:edit seul : refusé', [], { droits: ['orders:edit'] }),

  // ── recherche et article ──
  S('caisse:chercher', 'vide', ['  ']),
  S('caisse:chercher', 'code scanné', ['ROB000001SBL']),
  S('caisse:chercher', 'deux lettres', ['ro']),
  S('caisse:chercher', 'nom (la retirée écartée)', ['robe']),
  S('caisse:chercher', 'par code', ['hau-0000']),
  S('caisse:article', 'introuvable', ['p9']),
  S('caisse:article', 'promotion de catégorie active (−20 %)', ['p1', 'S', 'Bleu nuit'], { horloge: H_FEV }),
  S('caisse:article', 'promotion terminée : prix courant', ['p1', 'M', 'Bleu nuit'], { horloge: H_MARS }),
  S('caisse:article', 'prix soldé', ['p2', 'M', 'noir'], { horloge: H_FEV }),
  S('caisse:article', 'promotion à venir, puis commencée', ['p4'], { horloge: H_FEV }),
  S('caisse:article', 'rabais fixe commencé (image en donnée non rendue)', ['p4'], { horloge: H_MARS }),

  // ── les totaux ──
  S('caisse:totaux', 'Québec, simple', [[L(89.99, 1), L(39.99, 2, { productId: 'p2' })], 'QC', 0, 0]),
  S('caisse:totaux', 'Ontario, livraison « 12,50 », rabais 10 %', [[L(100, 1)], 'ON', '12,50', '10', 'pct']),
  S('caisse:totaux', 'rabais d’article 25 % et rabais de vente « 1 234,5 $ » plafonné', [[L(80, 1, { rabaisPct: '25', rabaisNote: '  petit défaut  ' }), L(20, 3)], 'BC', '', '1 234,5 $']),
  S('caisse:totaux', 'prix modifié avec jeton (le pourcentage ignoré)', [[L(80, 1, { rabaisPct: 50, prixForce: { jeton: JETON, prix: '59,99', par: 'Alice' } })], 'QC']),
  S('caisse:totaux', 'prix modifié sans jeton valable : prix courant', [[L(80, 1, { prixForce: { jeton: 'court', prix: 10 } })], 'AB']),
  S('caisse:totaux', 'dispense de l’administrateur général refusée à un autre rôle', [[L(80, 1, { prixForce: { superadmin: true, prix: 50 } })], 'QC']),
  S('caisse:totaux', 'dispense de l’administrateur général', [[L(80, 1, { prixForce: { superadmin: true, prix: 50 } })], 'QC'], { staff: SUPER }),
  S('caisse:totaux', 'pourcentage au-delà de 100, province vide', [[L(80, 2, { rabaisPct: 140 }), L(10, 1)], '', 5, 200, 'pct']),
  S('caisse:totaux', 'aucune ligne', ['rien', 'NS']),
  S('caisse:totaux', 'territoire', [[L(55.55, 3)], 'NU', 9.99]),

  // ── la cliente ──
  S('caisse:client', 'trop court', ['ma']),
  S('caisse:client', 'adresse exacte (facturation distincte, entreprise)', ['  MARIE@example.com ']),
  S('caisse:client', 'par nom (supprimées et personnel écartés)', ['ie']),
  S('caisse:client', 'par téléphone', ['555 01']),
  S('caisse:client', 'aucune', ['zzz']),

  // ── l'afficheur ──
  S('caisse:diffuser', 'les prix nets, rabais et prix modifié barrés, jamais la remarque', [[L(80, 1, { rabaisPct: 25, rabaisNote: 'client fidèle' }), L(80, 1, { productId: 'p4', prixForce: { jeton: JETON, prix: 60 } }), L(5, 1, { productId: 'p9', image: 'https://x/i.png' })], 'QC', 3, 2],
    { effets: true }),
  S('caisse:diffuser', 'sans droit', [[]], { droits: [] }),
  S('caisse:affichage', 'ouvert', [], { effets: true }),

  // ── les NIP ──
  S('caisse:nipVerifier', 'sans droit d’encaisser', ['1234', 'p1', 50], { droits: ['orders'] }),
  S('caisse:nipVerifier', 'jeton rendu (rabais)', ['1234', 'p1', 50, { nature: 'rabais', pct: 25, type: 'pct', valeur: 25 }],
    { serveur: [T('caisse_nip_verifier', { ok: true, jeton: JETON, par: 'Alice', prix: '50.00' })] }),
  S('caisse:nipVerifier', 'NIP faux, essais restants', ['0000', 'p1', '49,99'], { serveur: [T('caisse_nip_verifier', { ok: false, motif: 'nip_faux', restant: 2 })] }),
  S('caisse:nipVerifier', 'bloqué', ['0000', 'p1', 1, { nature: 'autre' }], { serveur: [T('caisse_nip_verifier', { ok: false, motif: 'nip_bloque', minutes: 5 })] }),
  S('caisse:nipVerifier', 'rôle périmé (403)', ['1234', 'p1', 1], { serveur: [T('caisse_nip_verifier', { error: 'role_perime' }, 403)] }),
  S('caisse:nipVerifier', 'session (401)', ['1234', 'p1', 1], { serveur: [T('caisse_nip_verifier', { error: 'session' }, 401)] }),
  S('caisse:nipVerifier', 'panne : jamais « oui »', ['1234', 'p1', 1], { serveur: [T('caisse_nip_verifier', { error: 'panne' }, 500)] }),
  S('caisse:nipLire', 'administrateur général requis', [], { serveur: [T('caisse_nip_lire', { error: 'superadmin' }, 403)] }),
  S('caisse:nipLire', 'lu', [], { staff: SUPER, serveur: [T('caisse_nip_lire', { ok: true, defini: 1, nip: 4821, pose: '2026-01-01', par: 'Bobby', bloqueMinutes: '2' })] }),
  S('caisse:nipEcrire', 'trop court', ['12'], { serveur: [T('caisse_nip_ecrire', { ok: false, motif: 'nip_format', min: 4, max: 8 })] }),
  S('caisse:nipEcrire', 'posé', ['48213'], { serveur: [T('caisse_nip_ecrire', { ok: true, defini: true })] }),
  S('caisse:nipRetirer', 'retiré', [], { serveur: [T('caisse_nip_ecrire', { ok: true })] }),
  S('caisse:nipRetirer', 'refusé', [], { serveur: [T('caisse_nip_ecrire', { ok: false })] }),
];
