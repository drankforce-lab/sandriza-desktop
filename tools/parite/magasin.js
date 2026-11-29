'use strict';
/* Scénarios de parité — LE CHARGEMENT DU MAGASIN (fetch_all + champs privés des produits + configuration privée).
   Site et moteur chargent les mêmes réponses du serveur ; leurs miroirs doivent être identiques, clé par clé. */
const SESSION = { token: 'jeton-banc', staffId: 's1', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca' };
const txt = (v) => ({ type: 'text', value: typeof v === 'string' ? v : JSON.stringify(v) });
const res = (rows) => ({ type: 'ok', response: { type: 'execute', result: { cols: [], rows } } });
const vide = () => res([]);
function fetchAll({ users = [], products = [], orders = [], invoices = [], seq = {}, config = {}, refunds = [], credits = [] }) {
  const r = [];
  for (let i = 0; i < 7; i++) r.push(vide());                       // les CREATE TABLE
  r.push(res(users.map((x) => [txt(x)])), res(products.map((x) => [txt(x)])), res(orders.map((x) => [txt(x)])), res(invoices.map((x) => [txt(x)])));
  r.push(res(Object.entries(seq).map(([k, v]) => [txt(k), txt(String(v))])));
  r.push(res(Object.entries(config).map(([k, v]) => [txt(k), txt(v)])));
  r.push(vide(), vide());                                             // 13, 14
  r.push(res(refunds.map((x) => [txt(x)])), res(credits.map((x) => [txt(x)])));
  return { results: r, elg_scope: 'staff' };
}
const P1 = { id: 'prod_001', sku: 'MAN-000001', name: 'Chandail Kamouraska', category: 'manteaux', price: 75, sizes: ['L', 'XL'], colors: ['camel'], stock: { 'L-camel': 5, 'XL-camel': 5 } };
const P2 = { id: 'prod_002', sku: 'ROB-000003', name: 'Robe cintrée', category: 'robes', price: 129.95, sizes: ['M'], colors: ['noir'], stock: { 'M-noir': 2 } };
const BASE = fetchAll({
  users: [{ id: 'u1', email: 'marie@example.com', firstName: 'Marie' }],
  products: [P1, P2],
  orders: [{ id: 'o1', userId: 'u1', total: 86.23, status: 'paid' }],
  invoices: [{ id: 'f1', orderId: 'o1', total: 86.23 }],
  seq: { prod: 2, MAN: 1, ROB: 3 },
  config: { store_name: 'SANDRIZA', logo_store: 'https://www.sandriza.com/assets/marque/nouveau/logo-fr.png', return_policy_cfg: '{"jours":30}', cle_inconnue_du_site: 'x', inventory_meta: '' },
  refunds: [{ id: 'r1', orderId: 'o1', amount: 10 }],
  credits: [{ id: 'c1', userId: 'u1', balance: 25 }],
});
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });

module.exports = [
  { nom: 'chargement complet', charge: true, session: SESSION, staff: STAFF,
    serveur: [T('fetch_all', BASE),
      T('products_fetch_full', { products: [Object.assign({}, P1, { acquisitionCost: 10, warehouseLocations: { 'L-camel': 'Maison - Casier 1' } }), Object.assign({}, P2, { acquisitionCost: 48 })] }),
      T('admin_private_config', { config: { expenses: '[{"id":"e1","montant":12}]', bank_rec_2026_11: '{"ok":1}', warehouses: '[{"id":"w1","nom":"Maison"}]' }, retenues: ['biz_sin_bn'] })] },
  { nom: 'chargement sans produits complets ni config privée', charge: true, session: SESSION, staff: STAFF,
    serveur: [T('fetch_all', BASE), T('products_fetch_full', { error: 'droit' }, 403), T('admin_private_config', { error: 'droit' }, 403)] },
];
