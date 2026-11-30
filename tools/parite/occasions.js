'use strict';
/* Scénarios de parité — les occasions (étape 5) : les thèmes (dates de l'année, coupures, décalages, saisie nettoyée,
   droit, refus du serveur), les grandes occasions (l'état, le choix des pièces, enregistrer une occasion — ses offres
   écrites comme de vraies promotions et de vrais coupons —, l'occasion inconnue, le bilan de la dernière occurrence,
   l'annonce en BROUILLON de campagne). Horloge : le 20 novembre 2026 (Vendredi fou le 27, Halloween passée). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);
const PRODUITS = [
  { id: 'p1', name: 'Robe Alizé', category: 'robes', price: 120, sku: 'RA-01', active: true },
  { id: 'p2', name: 'Manteau Brume', category: 'manteaux', price: 240, salePrice: 199, sku: 'MB-02', active: true },
  { id: 'p3', name: 'Foulard', category: 'accessoires', price: 35, sku: 'FO-03', active: true },
  { id: 'p4', name: 'Ancienne jupe', category: 'jupes', price: 50, sku: 'AJ-04', active: false }];
const GRANDES = { v: 1, occ: {
  halloween: { produits: ['p1', 'p3'], categories: [], offres: { frisson: { on: true, code: 'FRISSON', pct: 15 } } },
  black: { produits: ['p2'], categories: ['robes'], offres: { selection: { on: true, pct: 40, bonus: false, bonusPct: 10, bonusQte: 3 } } } } };
const COMMANDES = [
  { id: 'o1', orderNumber: 'SZ-1001', status: 'delivered', total: 102, createdAt: '2026-10-30T15:00:00.000Z', couponCode: 'FRISSON', items: [{ productId: 'p1', name: 'Robe Alizé', price: 102, quantity: 1, subtotal: 102 }] },
  { id: 'o2', orderNumber: 'SZ-1002', status: 'delivered', total: 35, createdAt: '2026-10-31T18:00:00.000Z', items: [{ productId: 'p3', name: 'Foulard', price: 35, quantity: 1, subtotal: 35 }] },
  { id: 'o3', orderNumber: 'SZ-1003', status: 'cancelled', total: 240, createdAt: '2026-10-31T19:00:00.000Z', items: [{ productId: 'p2', name: 'Manteau Brume', price: 240, quantity: 1 }] }];
const BASE = { elg_products: PRODUITS, elg_grandes_occasions: GRANDES, elg_orders: COMMANDES,
  elg_occasions_cfg: { coupees: ['paques'], decalages: { noel: { du: '12-01', au: '12-26' } } },
  elg_promos: [{ id: 'pr_autre', type: 'discount', name: 'Autre', discountType: 'percent', discountValue: 10, active: true }],
  elg_coupons: [{ id: 'cp_x', code: 'CYBERLIVRAISON', type: 'percent', value: 5, active: true }] };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 11, effets: true }, extra || {});

module.exports = [
  // Les thèmes d'occasion
  S('occasions:donnees', 'les dates de l’année', []),
  S('occasions:ecrire', 'couper Halloween, décaler la Saint-Valentin (saisie nettoyée)', [{ coupees: ['halloween', 'halloween', 'zz'], decalages: { valentin: { du: '02-10', au: '02-14' }, fete: { du: '13-01', au: '06-24' } } }]),
  S('occasions:ecrire', 'saisie absente', [null]),
  S('occasions:ecrire', 'sans le droit d’écrire', [{ coupees: [] }], { droits: ['promotions'] }),
  S('occasions:ecrire', 'le serveur refuse', [{ coupees: ['noel'] }], { horloge: HF, serveur: [T('set_config', { error: 'droit_insuffisant' }, 403), OK] }),
  // Les grandes occasions
  S('grandesoccasions:donnees', 'l’état de toutes les occasions', []),
  S('grandesoccasions:donnees', 'sans droit', [], { droits: ['orders'] }),
  S('grandesoccasions:chercher', 'par texte', ['ro', '']),
  S('grandesoccasions:chercher', 'par catégorie', ['', 'manteaux']),
  S('grandesoccasions:chercher', 'une catégorie sans pièce active', ['', 'jupes']),
  S('grandesoccasions:ecrire', 'le Vendredi fou enregistré, ses offres écrites', ['black', { produits: ['p2', 'p1', 'p2'], categories: ['robes!'], offres: { selection: { on: true, pct: 95, bonus: true, bonusPct: 10, bonusQte: 3 } } }]),
  S('grandesoccasions:ecrire', 'le Cyber lundi : le code déjà pris n’est pas remplacé', ['cyber', { produits: ['p1'], offres: { pieces: { on: true, pct: 30 }, livraison: { on: true, code: 'CYBERLIVRAISON' } } }]),
  S('grandesoccasions:ecrire', 'remettre les offres à jour sans saisie', ['black', null]),
  S('grandesoccasions:ecrire', 'Pâques est coupée : aucune offre', ['paques', { produits: ['p1'], offres: { troisieme: { on: true, pct: 50 } } }]),
  S('grandesoccasions:ecrire', 'occasion inconnue', ['zz', {}]),
  S('grandesoccasions:ecrire', 'sans le droit d’écrire', ['black', {}], { droits: ['promotions'] }),
  S('grandesoccasions:ecrire', 'le serveur refuse une offre', ['black', null], { horloge: H + 60000, serveur: [T('config_list_upsert', { error: 'droit_insuffisant' }, 403), OK] }),
  S('grandesoccasions:rapport', 'le bilan d’Halloween', ['halloween']),
  S('grandesoccasions:rapport', 'aucune occurrence commencée (Cyber lundi 2025)', ['cyber']),
  S('grandesoccasions:rapport', 'Pâques est coupée : rien à dire', ['paques']),
  S('grandesoccasions:rapport', 'occasion inconnue', ['zz']),
  S('grandesoccasions:annoncer', 'le brouillon du Vendredi fou', ['black'], { serveur: [T('mk', { id: 'camp_brouillon_1' }), OK] }),
  S('grandesoccasions:annoncer', 'sans le droit de l’infolettre', ['black'], { droits: ['promotions', 'promotions:edit'] }),
];
