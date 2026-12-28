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
      L('avec cabine', { cabine: 'oui', cabIds: ['p8', 'p7', 'inconnu'] }),
      L('sans cabine, aucune', { cabine: 'non' }),
      L('sans lieu', { lieuId: '_sans' }),
      L('section', { section: 'mezz' }),
      L('accès anticipé automatique éteint', {}, { base: Object.assign({}, BL, { elg_paliers_cfg: { anticipeAuto: false } }) }),
      L('accès anticipé de 2 heures', {}, { base: Object.assign({}, BL, { elg_paliers_cfg: { anticipeHeures: 2 } }) }),
      L('droits partiels', {}, { droits: ['inventory', 'inventory:add'] }),
    ];
  })(),
  // stock:skuUn / skuTous / skuLot / vendreLot / venteFinale (écritures par lot, compte rendu du serveur)
  ...(() => {
    const H = 4102444800000;
    const T = (op, json, status, max, si) => ({ fichier: 'turso-proxy.php', op, json, status, max, si });
    const PS = [
      { id: 'q1', name: 'Sans SKU robe', category: 'robes', active: false },
      { id: 'q2', name: 'Sans SKU haut', category: 'hauts', active: false, createdAt: new Date(H - 3600000).toISOString() },
      { id: 'q3', name: 'Sans SKU sans code', category: 'vestes' },
      { id: 'q4', name: 'Robe numérotée', sku: 'ROB-000001', category: 'robes', active: true },
      { id: 'q5', name: 'Robe 3', sku: 'ROB-000003', category: 'robes', active: false },
    ];
    const BS = { elg_products: PS, elg_inv_cats: [{ catKey: 'robes', code: 'ROB' }, { catKey: 'hauts', code: 'HAU' }], elg_paliers_cfg: { anticipeHeures: 6 } };
    const OK = [T('upsert', { ok: true })];
    const L = (op, nom, args, serveur, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BS, observer: ['elg_products'],
      serveur: serveur || OK, effets: true, horloge: H }, extra || {});
    return [
      L('stock:skuUn', 'sans droit', ['q1'], [], { droits: ['inventory'] }),
      L('stock:skuUn', 'introuvable', ['zz'], []),
      L('stock:skuUn', 'déjà numéroté', ['q4'], []),
      L('stock:skuUn', 'catégorie sans code', ['q3'], []),
      L('stock:skuUn', 'premier libre de la catégorie', ['q1']),
      L('stock:skuTous', 'tous', []),
      L('stock:skuTous', 'aucun à faire', [], [], { base: { elg_products: [PS[3]], elg_inv_cats: BS.elg_inv_cats } }),
      L('stock:skuTous', 'un refusé par le serveur (droit)', [], [T('upsert', { error: 'droit_insuffisant' }, 403, 1), T('upsert', { ok: true })]),
      L('stock:skuTous', 'tous refusés (panne)', [], [T('upsert', { error: 'base' }, 500)]),
      L('stock:skuTous', 'produit absent du serveur', [], [T('upsert', { error: 'absent' }, 404, 1), T('upsert', { ok: true })]),
      L('stock:skuLot', 'cochés', [['q2', 'q3', 'q4', 'q2', '', 'zz']]),
      L('stock:skuLot', 'rien de numérotable', [['q3']], []),
      L('stock:skuLot', 'rien du tout', [['q4']], []),
      L('stock:vendreLot', 'mis en vente, un en accès anticipé', [['q1', 'q2', 'q4']]),
      L('stock:vendreLot', 'déjà en vente', [['q4']], []),
      L('stock:venteFinale', 'cochée', [['q1', 'q4', 'q1', 'zz'], 1]),
      L('stock:venteFinale', 'décochée', [['q5'], false]),
      L('stock:venteFinale', 'aucun identifiant', [[]], []),
      L('stock:venteFinale', 'conflit compté comme refus', [['q4'], true], [T('upsert', { error: 'conflict', current: {} }, 409)]),
    ];
  })(),
  // stock:rabaisComptoir / stock:endommages (registres reconstruits des commandes et des retours)
  ...(() => {
    const CMD = [
      { id: 'o1', orderNumber: 'C-1001', posSale: true, status: 'completed', createdAt: '2026-03-02T15:00:00.000Z', invoiceId: 'i1', posBy: 'Bobby',
        paymentMethod: 'carte', shipping: { firstName: 'Léa', lastName: 'Roy', email: 'lea@x.ca' },
        items: [{ productId: 'p1', name: 'Robe Alizé', sku: 'ROB-000001-S-RO', size: 'S', color: 'rouge', quantity: 2, originalPrice: 80, price: 60, discountPct: 25, discountNote: 'défaut' },
          { productId: 'p2', name: 'Chandail', quantity: 1, originalPrice: 40, price: 40 },
          { productId: 'p3', name: 'Jupe', quantity: 1, originalPrice: 50, price: 35, prixForce: { par: 'Marie', motif: 'prix d’ami' } }],
        posDiscount: { montant: 12.345, type: 'pct', valeur: 10, note: 'fidélité', autorisation: { par: 'Marie' } } },
      { id: 'o2', orderNumber: 'C-0900', posSale: true, status: 'completed', createdAt: '2025-12-20T15:00:00.000Z', items: [{ productId: 'zz', name: 'Inconnu', quantity: 1, originalPrice: 10, price: 5, discountPct: 50, rabaisNip: { par: 'Bobby' } }] },
      { id: 'o3', posSale: true, status: 'cancelled', createdAt: '2026-01-01T00:00:00.000Z', items: [{ quantity: 1, originalPrice: 10, price: 1, discountPct: 90 }] },
      { id: 'o4', status: 'completed', createdAt: '2026-01-01T00:00:00.000Z', items: [{ quantity: 1, originalPrice: 10, price: 1, discountPct: 90 }] },
    ];
    const RET = [{ orderNum: 'W-1', processedAt: '2026-04-01T10:00:00.000Z', inventoryNotes: [{ productId: 'p1', name: 'Robe Alizé', qty: 2, price: 80, reason: 'tache' }, { productId: 'p2', backToStock: true }] },
      { orderId: 'o9', createdAt: '2025-11-01T10:00:00.000Z', inventoryNotes: [{ productId: 'p4', price: 12.5 }] }];
    const BR = Object.assign({}, BASE, { elg_orders: CMD, elg_invoices: [{ id: 'i1', invoiceNumber: 'F-77', customerName: 'Léa R.' }],
      elg_return_requests: RET, elg_return_requests_archive: [{ orderNum: 'W-0', updatedAt: '2026-02-01T10:00:00.000Z', inventoryNotes: [{ productId: 'p3', qty: 1, price: 50 }] }] });
    const R = (op, nom, args, extra) => S(op, nom, args, Object.assign({ base: BR }, extra || {}));
    return [
      R('stock:rabaisComptoir', 'sans droit', [], { droits: ['orders'] }),
      R('stock:rabaisComptoir', 'tout', []),
      R('stock:rabaisComptoir', 'une année', [2026]),
      R('stock:rabaisComptoir', 'texte', ['all', 'MARIE']),
      R('stock:rabaisComptoir', 'aucune commande', [], { base: BASE }),
      R('stock:endommages', 'sans droit', [], { droits: ['orders'] }),
      R('stock:endommages', 'tout', []),
      R('stock:endommages', 'une année', ['2025']),
      R('stock:endommages', 'aucun retour', [], { base: BASE }),
      R('stock:rabaisComptoirRapport', 'imprimé (tout)', [], { effets: true, horloge: 4102444800000 }),
      R('stock:rabaisComptoirRapport', 'imprimé (filtré)', [2026, ' léa <b> '], { effets: true, horloge: 4102444800000 }),
      R('stock:rabaisComptoirRapport', 'sans droit', [], { effets: true, droits: ['orders'] }),
      R('stock:endommagesRapport', 'imprimé (tout)', [], { effets: true, horloge: 4102444800000 }),
      R('stock:endommagesRapport', 'imprimé (une année)', ['2026'], { effets: true, horloge: 4102444800000 }),
    ];
  })(),
  // stock:entrepots / lieuEcrire / lieuSupprimer / entrepotEcrire / entrepotSupprimer
  ...(() => {
    const T = (op, json, status, max) => ({ fichier: 'turso-proxy.php', op, json, status, max });
    const OK = [T('config_list_upsert', { ok: true }), T('config_list_remove', { ok: true }), T('sync_seq', { ok: true })];
    const BW = Object.assign({}, BASE, { elg_seq: { lieu: 1, wh: 7 },
      elg_lieux: [{ id: 'lieu_0001_aa', nom: 'Boutique', adresse: '12 rue Principale' }],
      elg_warehouses: [{ id: 'w1', code: 'Boutique - Casier 1 - Section A', lieuId: 'lieu_0001_aa', casier: 'Casier 1', section: 'Section A' },
        { id: 'w2', code: 'Entrepôt Nord - Casier 4 - Section L' }, { id: 'w3', code: 'Mezzanine' }, { id: 'w4', code: 'Boutique - Casier 9 - Section Z' }] });
    const W = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BW, observer: ['elg_lieux', 'elg_warehouses', 'elg_seq'],
      serveur: OK, effets: true, horloge: 4102444800000, graine: 5 }, extra || {});
    return [
      W('stock:entrepots', 'migration des anciens libellés', []),
      W('stock:entrepots', 'rien à migrer', [], { base: Object.assign({}, BW, { elg_warehouses: [BW.elg_warehouses[0]] }) }),
      W('stock:entrepots', 'sans droit', [], { droits: ['orders'] }),
      W('stock:lieuEcrire', 'nouveau lieu', ['', '  Dépôt Sud ', ' 4 rue X ']),
      W('stock:lieuEcrire', 'nom requis', ['', '   ']),
      W('stock:lieuEcrire', 'nom en double', ['', 'boutique']),
      W('stock:lieuEcrire', 'renommer : les libellés suivent', ['lieu_0001_aa', 'Magasin', '']),
      W('stock:lieuEcrire', 'introuvable', ['lieu_zz', 'Autre']),
      W('stock:lieuEcrire', 'sans droit d’ajout', ['', 'Autre'], { droits: ['inventory:edit'] }),
      W('stock:lieuSupprimer', 'utilisé', ['lieu_0001_aa']),
      W('stock:lieuSupprimer', 'libre', ['lieu_0001_aa'], { base: Object.assign({}, BW, { elg_warehouses: [] }) }),
      W('stock:lieuSupprimer', 'serveur en panne', ['lieu_0001_aa'], { base: Object.assign({}, BW, { elg_warehouses: [] }), serveur: [T('config_list_remove', { error: 'base' }, 500)] }),
      W('stock:entrepotEcrire', 'nouvel emplacement', ['', { lieuId: 'lieu_0001_aa', casier: ' C2 ', section: 'B', reference: 'R-1' }]),
      W('stock:entrepotEcrire', 'ancienne forme (texte)', ['', ' Arrière ', 'REF']),
      W('stock:entrepotEcrire', 'code requis', ['', {}]),
      W('stock:entrepotEcrire', 'lieu introuvable', ['', { lieuId: 'zz', casier: 'C' }]),
      W('stock:entrepotEcrire', 'modifier', ['w3', { casier: 'Mezz', section: '2' }]),
      W('stock:entrepotEcrire', 'modifier introuvable', ['w9', { casier: 'Mezz' }]),
      W('stock:entrepotSupprimer', 'utilisé', ['w1'], { base: Object.assign({}, BW, { elg_products: [{ id: 'p1', warehouseLocations: { 'S-noir': 'w1', 'M-noir': 'w1' } }] }) }),
      W('stock:entrepotSupprimer', 'libre', ['w3']),
      W('stock:entrepotSupprimer', 'introuvable', ['w9']),
    ];
  })(),
  // stock:skuPad6 / stock:vendre / stock:modifier
  ...(() => {
    const H = 4102444800000;
    const T = (op, json, status, max) => ({ fichier: 'turso-proxy.php', op, json, status, max });
    const P6 = [{ id: 'k1', sku: 'ROB-0004', active: false, createdAt: new Date(H - 7200000).toISOString() }, { id: 'k2', sku: 'HAU-12' },
      { id: 'k3', sku: 'ROB-000009' }, { id: 'k4', name: 'Sans', active: false, anticipeExclu: true }];
    const B6 = { elg_products: P6 };
    const K = (op, nom, args, serveur, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: B6, observer: ['elg_products'],
      serveur: serveur || [T('upsert', { ok: true })], effets: true, horloge: H }, extra || {});
    return [
      K('stock:skuPad6', 'à six chiffres', []),
      K('stock:skuPad6', 'rien à faire', [], [], { base: { elg_products: [P6[2]] } }),
      K('stock:skuPad6', 'collision : refusé en bloc', [], [], { base: { elg_products: P6.concat([{ id: 'k5', sku: 'ROB-000004' }]) } }),
      K('stock:skuPad6', 'un refusé au serveur', [], [T('upsert', { error: 'base' }, 500, 2), T('upsert', { ok: true })]),
      K('stock:skuPad6', 'sans droit', [], [], { droits: ['inventory'] }),
      K('stock:vendre', 'mis en vente, accès anticipé', ['k1']),
      K('stock:vendre', 'mis en vente, exclu de l’accès anticipé', ['k4']),
      K('stock:vendre', 'introuvable', ['zz'], []),
      K('stock:modifier', 'ouvre la fiche', ['k1'], []),
      K('stock:modifier', 'introuvable', ['zz'], []),
      K('stock:modifier', 'sans droit', ['k1'], [], { droits: ['inventory'] }),
    ];
  })(),
  // stock:supprimerApercu / stock:supprimer (le serveur d'abord ; R2 sauf la photothèque ; historique purgé)
  ...(() => {
    const T = (op, json, status, max) => ({ fichier: 'turso-proxy.php', op, json, status, max });
    const Z = { id: 'z1', name: 'Robe à supprimer', image: 'https://photos.sandriza.com/products/2026/z1.webp',
      additionalImages: { derriere: 'https://photos.sandriza.com/products/2026/z1-dos.webp', devant: 'https://photos.sandriza.com/phototheque/2026/lib.webp' },
      colorVariants: { rouge: { devant: 'https://photos.sandriza.com/products/2026/z1-rouge.webp' } } };
    const BZ = { elg_products: [Z, { id: 'z2', name: 'Autre' }] };
    const OK = [T('remove', { ok: true }), T('product_history', { ok: true }), { fichier: 'r2-upload.php', action: 'delete', json: { ok: true } }];
    const Y = (op, nom, args, serveur, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BZ, observer: ['elg_products'],
      serveur: serveur || OK, effets: true }, extra || {});
    return [
      Y('stock:supprimerApercu', 'avec photos de la photothèque', ['z1'], []),
      Y('stock:supprimerApercu', 'sans', ['z2'], []),
      Y('stock:supprimerApercu', 'introuvable', ['zz'], []),
      Y('stock:supprimerApercu', 'sans droit', ['z1'], [], { droits: ['inventory:edit'] }),
      Y('stock:supprimer', 'supprimé, photothèque gardée', ['z1', false]),
      Y('stock:supprimer', 'supprimé, photothèque retirée aussi', ['z1', true]),
      Y('stock:supprimer', 'refusé : pris par un collègue', ['z1', true], [T('remove', { error: 'locked', staffName: 'Marie' }, 423)]),
      Y('stock:supprimer', 'refusé par le serveur', ['z1', false], [T('remove', { error: 'droit_insuffisant' }, 403)]),
      Y('stock:supprimer', 'introuvable', ['zz', false], []),
      Y('stock:supprimer', 'sans droit', ['z1', false], [], { droits: ['inventory:edit'] }),
    ];
  })(),
  // stock:etiquettes (l'agent d'impression simulé, le même des deux côtés)
  ...(() => {
    const L = [{ sku: 'ROB-000001-S-RO', qty: 2, name: 'Robe' }, { sku: '', qty: 3 }, { sku: 'X', qty: '0' }, null, { sku: 'HAU-1-M-NO', qty: '1' }];
    const E = (nom, args, agent, extra) => Object.assign({ nom, op: 'stock:etiquettes', args, session: SESSION, staff: STAFF, base: {}, serveur: [], effets: true, agent }, extra || {});
    return [
      E('sans droit', [L], {}, { droits: ['inventory'] }),
      E('aucune étiquette', [[{ sku: '', qty: 2 }]], {}),
      E('imprimées', [L], { n: 3 }),
      E('imprimées, nombre non rendu', [L], {}),
      E('avertissement de lisibilité', [L], { n: 3, avertir: 'code trop long pour 25 mm' }),
      E('imprimante absente', [L], { pf: { ok: false, reason: 'aucune imprimante d’étiquettes' } }),
      E('échec de l’envoi', [L], { erreur: 'agent injoignable' }),
    ];
  })(),
  // stock:voeu
  S('stock:voeu', 'aucun vœu', []),
  S('stock:voeu', 'un vœu du tableau de bord', [], { voeu: 'reappro' }),
  S('stock:voeu', 'sans session', [], { session: null, staff: null, voeu: 'reappro' }),
];
