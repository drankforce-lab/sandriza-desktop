'use strict';
/* Scénarios de parité — domaine Stock (étape 2). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const IMG = 'https://photos.sandriza.com/products/2026/a.webp';
const PRODS = [
  { id: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', category: 'robes', image: IMG, sizes: ['S', 'M', 'XL'], colors: ['rouge', 'Bleu nuit'],
    stock: { 'S-rouge': 0, 'M-rouge': 4, 'XL-rouge': 12, 'S-Bleu nuit': 9, 'M-Bleu nuit': '2' }, lowStock: 5, lowStockVar: { 'XL-rouge': 15 } },
  { id: 'p2', name: 'Chandail Margaux', sku: '', category: 'hauts', image: 'data:image/png;base64,QQ==', sizes: ['M'], colors: ['noir'], stock: { 'M-noir': 1 } },
  { id: 'p3', name: 'Jupe Céleste', sku: 'JUP-000002', category: 'inconnue', sizes: ['36'], colors: ['écru'], stock: { '36-écru': 3, 'orphelin-x': 0 }, lowStock: 0 },
  { id: 'p4', name: 'Ancien', stock: { 'U': 1 } },
];
const BASE = { elg_products: PRODS, elg_inv_meta: { lowStockDefault: 3, colorCodes: { 'bleu nuit': 'bn' } },
  elg_inv_cats: [{ id: 'c1', catKey: 'robes', name: 'Robes', color: '#c33', code: 'ROB' }, { id: 'c2', catKey: 'hauts', code: 'HAU' }],
  elg_warehouses: [{ id: 'w1', code: 'A', name: 'Arrière-boutique' }, { id: 'w2' }] };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [] }, extra || {});

module.exports = [
  // stock:contexte
  S('stock:contexte', 'sans session', [], { session: null, staff: null }),
  S('stock:contexte', 'sans droit', [], { droits: ['orders'] }),
  S('stock:contexte', 'lecture seule (inventaire)', [], { droits: ['inventory'] }),
  S('stock:contexte', 'complet', []),
  S('stock:contexte', 'magasin vide', [], { base: {} }),
  // stock:reappro
  S('stock:reappro', 'sans droit', [], { droits: ['orders'] }),
  S('stock:reappro', 'toute la liste', []),
  S('stock:reappro', 'seuil général par défaut (10)', [], { base: Object.assign({}, BASE, { elg_inv_meta: {} }) }),
  S('stock:reappro', 'une page', [{ page: 0, parPage: 5 }]),
  S('stock:reappro', 'page au-delà de la fin', [{ page: 9, parPage: 5 }]),
  S('stock:reappro', 'recherche', [{ parPage: 10, q: 'bleu' }]),
  S('stock:reappro', 'recherche par SKU', [{ parPage: 10, q: 'ROB-000001-M' }]),
  S('stock:reappro', 'droit produits seulement', [], { droits: ['products'] }),
  // stock:chercher
  S('stock:chercher', 'sans droit', ['robe'], { droits: ['orders'] }),
  S('stock:chercher', 'vide', ['  ']),
  S('stock:chercher', 'code de variante scanné', ['rob-1-m-bn']),
  S('stock:chercher', 'code de variante sans ligne de stock', ['ROB-000001-XL-BN']),
  S('stock:chercher', 'trop court', ['ro']),
  S('stock:chercher', 'par nom', ['robe']),
  S('stock:chercher', 'par SKU partiel', ['jup-0']),
  S('stock:chercher', 'rien', ['pantalon']),
  // stock:lire
  S('stock:lire', 'sans droit', ['p1'], { droits: ['orders'] }),
  S('stock:lire', 'introuvable', ['p9']),
  S('stock:lire', 'grille complète', ['p1']),
  S('stock:lire', 'sans SKU, seuil général', ['p2']),
  S('stock:lire', 'seuil 0 du produit', ['p3']),
  S('stock:lire', 'ancien sans variantes', ['p4']),
  // stock:enregistrer (verrou, grille complète, conflit, avis de retour en stock)
  ...(() => {
    const T = (op, json, status, max) => ({ fichier: 'turso-proxy.php', op, json, status, max });
    const P = { id: 'p5', name: 'Veste Tadoussac', sku: 'VES-000003', category: 'manteaux', sizes: ['S', 'M'], colors: ['noir'],
      stock: { 'S-noir': 2, 'M-noir': 0 }, warehouseLocations: { 'S-noir': 'w1' }, lowStockVar: { 'S-noir': 4 } };
    const B = Object.assign({}, BASE, { elg_products: PRODS.concat([P]), elg_staff_users: [{ id: 's2', username: 'marie' }],
      elg_stock_notifs: [{ productId: 'p5', size: 'M', color: 'noir', email: 'a@x.ca' }, { productId: 'p5', size: 'M', color: 'noir', email: 'a@x.ca' },
        { productId: 'p5', size: 'S', color: 'noir', email: 'b@x.ca', notified: true }, { productId: 'p1', size: 'S', color: 'rouge', email: 'c@x.ca' }] });
    const G = (o) => ({ variantes: [Object.assign({ cle: 'S-noir', taille: 'S', couleur: 'noir', qte: 2, seuil: '4', entrepot: 'w1' }, o && o.s),
      Object.assign({ cle: 'M-noir', taille: 'M', couleur: 'noir', qte: 0, seuil: '', entrepot: '' }, o && o.m)].concat((o && o.plus) || []),
      base: (o && o.base !== undefined) ? o.base : { stock: { 'S-noir': 2, 'M-noir': 0 }, locs: { 'S-noir': 'w1' } } });
    const OK = [T('lock_acquire', { ok: true }), T('upsert', { ok: true })];
    const E = (nom, saisie, serveur, extra) => Object.assign({ nom, op: 'stock:enregistrer', args: ['p5', saisie], session: SESSION, staff: STAFF,
      base: B, observer: ['elg_products'], serveur: serveur || OK, effets: true }, extra || {});
    return [
      E('sans droit d’écrire', G(), [], { droits: ['inventory'] }),
      E('verrou tenu par une collègue', G(), [T('lock_acquire', { ok: false, heldBy: { staffId: 's2', staffName: 'Marie T.' } })]),
      E('grille incomplète', { variantes: [{ cle: 'S-noir', qte: 1, entrepot: 'w1' }] }),
      E('seuil invalide', G({ m: { seuil: '-2' } })),
      E('emplacement requis', G({ m: { qte: 3 } })),
      E('réassort, avis à la main (infolettre absente)', G({ m: { qte: 5, entrepot: 'w2' }, plus: [{ cle: 'XL-fantome', qte: 9 }] })),
      E('réassort, avis envoyés (infolettre configurée)', G({ m: { qte: 5, entrepot: 'w2' } }), null,
        { base: Object.assign({}, B, { elg_nl_cfg: { apiKey: 're_banc', fromEmail: 'boutique@exemple.ca' } }) }),
      E('seuils retirés, sans base (dernier recours)', G({ s: { seuil: '' }, base: null })),
      E('faux conflit : un collègue a touché une autre variante', G({ m: { qte: 5, entrepot: 'w2' } }),
        [T('lock_acquire', { ok: true }), T('upsert', { error: 'conflict', current: { stock: { 'S-noir': 7, 'M-noir': 0 } } }, 409, 1), T('upsert', { ok: true })]),
      E('vrai conflit : même variante', G({ m: { qte: 5, entrepot: 'w2' } }),
        [T('lock_acquire', { ok: true }), T('upsert', { error: 'conflict', current: { stock: { 'S-noir': 2, 'M-noir': 1 } } }, 409)]),
      E('serveur déjà à ma valeur', G({ m: { qte: 5, entrepot: 'w2' } }),
        [T('lock_acquire', { ok: true }), T('upsert', { error: 'conflict', current: { stock: { 'S-noir': 2, 'M-noir': 5 } } }, 409, 1), T('upsert', { ok: true })]),
      E('second conflit au nouvel essai', G({ m: { qte: 5, entrepot: 'w2' } }),
        [T('lock_acquire', { ok: true }), T('upsert', { error: 'conflict', current: { stock: { 'S-noir': 7, 'M-noir': 0 } } }, 409, 1),
          T('upsert', { error: 'conflict', current: { stock: { 'S-noir': 8, 'M-noir': 3 } } }, 409)]),
      E('produit absent du serveur', G({ m: { qte: 1, entrepot: 'w2' } }),
        [T('lock_acquire', { ok: true }), T('upsert', { error: 'absent' }, 404, 1), T('upsert', { ok: true })]),
      E('session expirée', G({ m: { qte: 1, entrepot: 'w2' } }), [T('lock_acquire', { ok: true }), T('upsert', { error: 'unauthorized' }, 401)]),
      E('panne du serveur', G({ m: { qte: 1, entrepot: 'w2' } }), [T('lock_acquire', { ok: true }), T('upsert', { error: 'base' }, 500)]),
    ];
  })(),
  // stock:produits (tuiles, filtres, lieux, accès anticipé à l'heure figée)
  ...(() => {
    const H = 4102444800000;
    const PL = PRODS.concat([
      { id: 'p6', name: 'Manteau Gaspé', sku: 'MAN-0007', category: 'manteaux', active: true, createdAt: new Date(H - 3600000).toISOString(),
        sizes: ['M'], colors: ['gris'], stock: { 'M-gris': 3 }, warehouseLocations: { 'M-gris': 'w3' } },
      { id: 'p7', name: 'Foulard', sku: 'ACC-000008', category: 'accessoires', active: false, finalSale: true, accesAnticipe: true, publieLe: '2099-01-01',
        stock: {} },
      { id: 'p8', name: 'Robe Alizé longue', sku: 'ROB-000009', category: 'robes', active: true, accesAnticipe: true, publieLe: '2100-02-01',
        sizes: ['S'], colors: ['rouge'], stock: { 'S-rouge': 2 }, warehouseLocations: { 'S-rouge': 'w1' } },
    ]);
    const BL = Object.assign({}, BASE, { elg_products: PL, elg_lieux: [{ id: 'l1', nom: 'Boutique' }, { id: 'l2' }],
      elg_warehouses: [{ id: 'w1', code: 'A', name: 'Arrière', lieuId: 'l1', section: 'Étagère B' }, { id: 'w2' }, { id: 'w3', lieuId: 'l2', section: 'Mezzanine' }] });
    const L = (nom, f, extra) => S('stock:produits', nom, [f], Object.assign({ base: BL, horloge: H }, extra || {}));
    return [
      L('sans droit', {}, { droits: ['orders'] }),
      L('première page', {}),
      L('page 2 de 5', { parPage: 5, page: 1 }),
      L('texte', { q: 'robe' }),
      L('à commander', { etat: 'low' }),
      L('sans alerte', { etat: 'ok' }),
      L('en rupture', { etat: 'rupture' }),
      L('catégories', { cats: ['robes', 'hauts', ''] }),
      L('lieu', { lieuId: 'l1' }),
      L('sans lieu', { lieuId: '_sans' }),
      L('section', { section: 'mezz' }),
      L('accès anticipé automatique éteint', {}, { base: Object.assign({}, BL, { elg_paliers_cfg: { anticipeAuto: false } }) }),
      L('accès anticipé de 2 heures', {}, { base: Object.assign({}, BL, { elg_paliers_cfg: { anticipeHeures: 2 } }) }),
      L('droits partiels', {}, { droits: ['inventory', 'inventory:add'] }),
    ];
  })(),
];
