'use strict';
/* Scénarios de parité — les promotions et les coupons (étape 5) : offres (rabais, 2 pour 1, paliers, ensemble —
   bornes, portée, priorité unique), annonces et badges, bascule et suppression (une même liste), rotation du bandeau,
   catalogue cherché, coupons (code unique, % au plus 100, minimum, cumul) ; la réponse attend le serveur. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op, json, status }, extra || {});
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);   // après l'heure réelle : l'avis « sauvegarde échouée » de la page n'est pas bloqué
const PROMOS = [
  { id: 'promo_1', name: 'Robes −20', type: 'discount', discountType: 'percent', discountValue: 20, appliesTo: 'category', categories: ['robes'], productIds: [], priority: 1, active: true, createdAt: '2026-10-01T10:00:00.000Z', endDate: '2026-12-31' },
  { id: 'promo_2', name: 'Été', type: 'announcement', message: 'Soldes d’été', active: false, priority: 2, createdAt: '2026-06-01T10:00:00.000Z' },
  { id: 'promo_3', name: 'Nouveau', type: 'badge', badgeText: 'NOUVEAU', appliesTo: 'all', active: true, priority: 3, createdAt: '2026-09-01T10:00:00.000Z' }];
const COUPONS = [
  { id: 'cpn_1', code: 'BIENVENUE', name: 'Bienvenue', type: 'percent', value: 10, minOrder: 0, maxUses: null, usedCount: 4, usedBy: [], active: true, createdAt: '2026-01-01T10:00:00.000Z' },
  { id: 'cpn_2', code: 'LIVRAISON', name: 'Livraison offerte', type: 'freeshipping', value: 0, minOrder: 75, usedCount: 0, active: false, createdAt: '2026-02-01T10:00:00.000Z' },
  { id: 'cpn_3', code: 'NOEL25', name: 'Noël', type: 'fixed', value: 25, minOrder: 100, maxUses: 50, usedCount: 50, active: true, endDate: '2026-01-05', createdAt: '2025-12-01T10:00:00.000Z' }];
const PRODUITS = [{ id: 'p1', name: 'Robe Alizé', sku: 'ROB-000001', category: 'robes' }, { id: 'p2', name: 'Chandail', sku: 'HAU-000002', category: 'hauts' },
  { id: 'p3', name: 'Robe retirée', sku: 'ROB-000003', category: 'robes', deleted: true }, { id: 'p4', name: 'Manteau', sku: 'MAN-000004', category: 'manteaux' }];
const BASE = { elg_promos: PROMOS, elg_coupons: COUPONS, elg_products: PRODUITS, elg_banner_cfg: { intervalSec: 6 } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], horloge: H, graine: 9, effets: true }, extra || {});
const OK = [{ fichier: 'turso-proxy.php', json: { ok: true } }];
const OFFRE = { nom: ' Hauts −15 ', genre: 'percent', valeur: '15', appliqueA: 'category', categoriesChoisies: ['hauts'], priorite: 4, bandeau: ' 15 % sur les hauts ', actif: true };

module.exports = [
  // ── offres ──
  S('offres:liste', 'sans droit', [{}], { droits: ['orders'] }),
  S('offres:liste', 'les offres et le catalogue', [{}]),
  S('offres:liste', 'sans le catalogue (cherché)', [{ sansCatalogue: true }], { droits: ['promotions'] }),
  S('offres:enregistrer', 'nouvelle offre (publication sociale)', ['', OFFRE], { serveur: OK }),
  S('offres:enregistrer', 'modifier', ['promo_1', Object.assign({}, OFFRE, { priorite: 1, valeur: 25 })], { serveur: OK }),
  S('offres:enregistrer', 'priorité déjà prise', ['', Object.assign({}, OFFRE, { priorite: 3 })]),
  S('offres:enregistrer', 'pourcentage au-delà de 100', ['', Object.assign({}, OFFRE, { valeur: 120 })]),
  S('offres:enregistrer', '2 pour 1 mal formé', ['', Object.assign({}, OFFRE, { genre: 'bogo', bogoAchat: 2, bogoGratuit: 2 })]),
  S('offres:enregistrer', 'paliers : aucun valable', ['', Object.assign({}, OFFRE, { genre: 'tiered', paliers: [{ qty: 1, percent: 10 }, { qty: 3, percent: 0 }] })]),
  S('offres:enregistrer', 'ensemble : une seule pièce', ['', Object.assign({}, OFFRE, { genre: 'ensemble', valeur: 20, produitsChoisis: ['p1', 'p1'] })]),
  S('offres:enregistrer', 'catégorie sans catégorie', ['', Object.assign({}, OFFRE, { categoriesChoisies: [] })]),
  S('offres:enregistrer', 'refus du serveur : les visiteurs voient l’ancienne', ['', OFFRE], { horloge: HF, serveur: [T('config_list_upsert', { error: 'droit_insuffisant' }, 403)] }),
  S('offres:enregistrer', 'lecture seule', ['', OFFRE], { droits: ['promotions'] }),
  // ── annonces et badges ──
  S('annonces:liste', 'annonces et badges', [{}]),
  S('annonces:enregistrer', 'nouvelle annonce', ['', { nom: 'Hiver', message: ' Livraison gratuite ', priorite: 7, url: '' }], { serveur: OK }),
  S('annonces:enregistrer', 'badge expirant', ['', { genre: 'badge', nom: 'Neuf', badge: 'NEUF', priorite: 8, expireAuto: true }], { serveur: OK }),
  S('annonces:enregistrer', 'annonce sans message', ['', { nom: 'Hiver', message: ' ', priorite: 9 }]),
  // ── bascule, suppression, bandeau, catalogue ──
  S('promos:basculer', 'désactivée, le serveur l’a pris', ['promo_1'], { serveur: OK }),
  S('promos:basculer', 'refus : la ligne revient', ['promo_2'], { horloge: HF + 60000, serveur: [T('config_list_upsert', { error: 'droit_insuffisant' }, 403)] }),
  S('promos:basculer', 'introuvable', ['zz']),
  S('promos:supprimer', 'supprimée', ['promo_3'], { serveur: OK, attente: 300 }),
  S('promos:bandeau', 'rotation bornée (2 à 60 s)', ['90'], { serveur: OK, attente: 300 }),
  S('promos:catalogue', 'les choisis et la recherche', [{ ids: ['p4'], q: 'robe', max: '1' }]),
  // ── coupons ──
  S('coupons:liste', 'tous', [{}]),
  S('coupons:liste', 'actifs, une page', [{ page: 0, parPage: 10, etat: 'actifs' }]),
  S('coupons:liste', 'recherche', [{ page: 0, parPage: 10, q: 'noel' }], { droits: ['promotions'] }),
  S('coupons:enregistrer', 'nouveau coupon (code en majuscules)', ['', { code: ' printemps15 ', nom: 'Printemps', type: 'percent', valeur: '15', minimum: '50', maximum: '100', parClient: true, cumulSolde: false }], { serveur: OK }),
  S('coupons:enregistrer', 'code en double', ['', { code: 'bienvenue', type: 'fixed', valeur: 5 }]),
  S('coupons:enregistrer', 'pourcentage au-delà de 100', ['', { code: 'TROP', type: 'percent', valeur: 150 }]),
  S('coupons:enregistrer', 'livraison offerte (sans valeur)', ['cpn_2', { code: 'LIVRAISON', type: 'freeshipping', minimum: 60 }], { serveur: OK }),
  S('coupons:enregistrer', 'refus du serveur : rien n’existe', ['', { code: 'ETE', type: 'fixed', valeur: 10 }], { horloge: HF + 120000, serveur: [T('config_list_upsert', { error: 'droit_insuffisant' }, 403)] }),
  S('coupons:basculer', 'activé', ['cpn_2'], { serveur: OK }),
  S('coupons:supprimer', 'supprimé', ['cpn_3'], { serveur: OK }),
  S('coupons:supprimer', 'introuvable', ['zz']),
];
