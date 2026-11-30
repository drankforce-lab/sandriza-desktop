'use strict';
/* Scénarios de parité — la mémoire native (étape 8) : le chargement complet (data.js TursoDB.fetchAll) dans la page, et
   memoire:charger dans le moteur, devant le MÊME faux serveur (fetch_all). Ce qui est comparé : le résultat, les
   requêtes, et le contenu des clés du stockage (users, products, orders, invoices, seq, refunds, store_credits, et deux
   clés de configuration). Portées : personnel (la réponse fait foi), client (fusion), réponse refusée. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const H = Date.UTC(2026, 10, 20, 15);
const ligne = (o) => [{ type: 'text', value: JSON.stringify(o) }];
const res = (rows) => ({ type: 'ok', response: { type: 'execute', result: { cols: [], rows } } });
const VIDE = { type: 'ok', response: { type: 'execute', result: { cols: [], rows: [] } } };
const reponse = (scope, t) => {
  const r = [];
  for (let i = 0; i < 7; i++) r.push(VIDE);                       // les CREATE TABLE IF NOT EXISTS
  r.push(res((t.users || []).map(ligne)), res((t.products || []).map(ligne)), res((t.orders || []).map(ligne)), res((t.invoices || []).map(ligne)));
  r.push(res((t.seq || []).map(([k, v]) => [{ type: 'text', value: k }, { type: 'integer', value: String(v) }])));
  r.push(res((t.cfg || []).map(([k, v]) => [{ type: 'text', value: k }, { type: 'text', value: v }])));
  r.push(VIDE, VIDE, VIDE);                                       // 13, 14 : réservés ; 15 : remboursements, 16 : crédits
  r[15] = res((t.refunds || []).map(ligne));
  r.push(res((t.credits || []).map(ligne)));
  return { ok: true, elg_scope: scope, results: r };
};
const F = (json, status) => ({ fichier: 'turso-proxy.php', op: 'fetch_all', json, status });
const TABLES = {
  users: [{ id: 'u1', role: 'customer', firstName: 'Léa', lastName: 'Tremblay', email: 'lea@exemple.ca', address: { street: '' } }],
  products: [{ id: 'p1', name: 'Robe Alizé', price: 120, active: true, stock: { 'S-Bleu': 2 } }],
  orders: [{ id: 'o1', orderNumber: 'SZ-1001', userId: 'u1', status: 'delivered', total: 137.97, createdAt: '2026-11-10T15:00:00.000Z' }],
  invoices: [{ id: 'f1', number: 'F-1001', orderId: 'o1', userId: 'u1', total: 137.97, issuedAt: '2026-11-10T15:00:00.000Z' }],
  seq: [['SZ', 1001], ['F', 1001]],
  cfg: [['brand_name', 'SANDRIZA'], ['return_policy_days', '30']],
  refunds: [{ id: 'r1', orderId: 'o1', amount: 20 }],
  credits: [{ id: 'sc1', userId: 'u1', amount: 15 }],
};
// le stockage AVANT : un client gardé localement avec son adresse, une commande et une facture qui n'existent plus
const LOCAL = {
  elg_users: [{ id: 'u1', firstName: 'Léa', address: { street: '1 rue Principale' } }, { id: 'u9', firstName: 'Ancien' }],
  elg_orders: [{ id: 'o9', orderNumber: 'SZ-0999', userId: 'u1', status: 'pending', createdAt: '2026-11-19T15:00:00.000Z' }],
  elg_invoices: [{ id: 'f9', userId: 'u1', issuedAt: '2026-11-01T15:00:00.000Z' }],
};
const OBS = ['elg_users', 'elg_products', 'elg_orders', 'elg_invoices', 'elg_seq', 'elg_refunds', 'elg_store_credits', 'elg_brand_name'];
// le même enveloppement que l'opération du moteur : une exception devient un refus lisible
const PAGE = "try { const r = await TursoDB.fetchAll(); return r === undefined ? { ok: true } : r; } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }";
const S = (nom, extra) => Object.assign({ nom, op: 'memoire:charger', args: [], pageCode: PAGE, session: SESSION, staff: STAFF, base: {}, observer: OBS,
  serveur: [F(reponse('staff', TABLES))], horloge: H, graine: 61, effets: true, attente: 300 }, extra || {});

module.exports = [
  S('personnel : la réponse fait foi'),
  S('personnel : le stockage d’avant remplacé', { base: LOCAL }),
  S('client : fusion non destructive', { base: LOCAL, serveur: [F(reponse('customer', TABLES))] }),
  S('anonyme : rien d’écrasé', { base: LOCAL, serveur: [F(reponse('anonymous', {}))] }),
  S('le serveur refuse', { base: LOCAL, serveur: [F({ error: 'session' }, 401)] }),
];
