'use strict';
/* Scénarios de parité — la publicité ciblée et l'analytique (étape 5) : vue d'ensemble, segments (filtres), promotions,
   attribution sociale, satisfaction du chat, campagnes (formulaire, audience, créer en brouillon ou lancée, lancer,
   relancer refusé, supprimer, lecture seule), export d'un segment (dessiné par la page).
   ⚠ Une campagne lancée sur un réseau AJOUTE à la file sociale ; aucun jeton de réseau dans ces données. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const H = Date.UTC(2026, 10, 20, 15);
const J = (n) => new Date(H - n * 86400000).toISOString();
const USERS = [
  { id: 'u1', role: 'customer', firstName: 'Léa', lastName: 'Tremblay', email: 'lea@exemple.ca', createdAt: J(400) },
  { id: 'u2', role: 'customer', firstName: 'Noé', lastName: 'Gagnon', email: 'noe@exemple.ca', createdAt: J(200) },
  { id: 'u3', role: 'customer', firstName: 'Zoé', lastName: 'Roy', email: '', createdAt: J(30) },
  { id: 'u4', role: 'customer', firstName: 'Ancien', lastName: 'Acheteur', email: 'ancien@exemple.ca', createdAt: J(500) },
  { id: 'u6', role: 'customer', firstName: 'Mia', lastName: 'Côté', email: 'mia@exemple.ca', createdAt: J(90) },
  { id: 'u5', role: 'customer', firstName: 'Effacé', lastName: 'X', email: 'x@exemple.ca', deleted: true },
  { id: 'a1', role: 'admin', firstName: 'Admin', email: 'admin@exemple.ca' }];
const L = (pid, nom, prix, q) => ({ productId: pid, name: nom, price: prix, quantity: q, subtotal: prix * q });
const ORDERS = [
  { id: 'o1', orderNumber: 'SZ-1001', userId: 'u1', status: 'delivered', total: 320, createdAt: J(10), items: [L('p1', 'Robe Alizé', 160, 2)], shipping: { firstName: 'Léa', lastName: 'Tremblay' } },
  { id: 'o2', orderNumber: 'SZ-1002', userId: 'u1', status: 'delivered', total: 250.5, createdAt: J(40), couponCode: 'AUTOMNE', totalSavings: 25, items: [L('p2', 'Manteau Brume', 250.5, 1)], shipping: { firstName: 'Léa', lastName: 'Tremblay' } },
  { id: 'o3', userId: 'u2', status: 'shipped', total: 89.99, createdAt: J(5), autoDiscount: 10, totalSavings: 10, items: [L('p1', 'Robe Alizé', 89.99, 1)], shipping: { firstName: 'Noé', lastName: 'Gagnon' } },
  { id: 'o4', userId: 'u2', status: 'delivered', total: 45, createdAt: J(70), items: [L('p3', 'Foulard', 45, 1)] },
  { id: 'o5', userId: 'u4', status: 'delivered', total: 120, createdAt: J(200), items: [L('p3', 'Foulard', 40, 3)] },
  { id: 'o7', userId: 'u6', status: 'delivered', total: 60, createdAt: J(60), items: [L('p3', 'Foulard', 60, 1)] },
  { id: 'o6', userId: 'u3', status: 'cancelled', total: 999, createdAt: J(3), items: [L('p2', 'Manteau Brume', 999, 1)] }];
const PROMOS = [
  { id: 'pr1', type: 'discount', name: 'Automne', discountType: 'percent', discountValue: 15, active: true, startDate: '2026-10-01', endDate: '2026-12-31' },
  { id: 'pr2', type: 'discount', name: 'Vieux rabais', discountType: 'fixed', discountValue: 10, active: false },
  { id: 'pr3', type: 'banner', name: 'Bandeau', active: true }];
const COUPONS = [{ code: 'AUTOMNE', type: 'percent', value: 10, active: true, uses: 1 }];
const CAMPS = [
  { id: 'camp_0001_aaaaaa', name: 'Retour VIP', segment: 'vip', promoId: 'pr1', promoLabel: 'Automne (-15%)', message: 'Merci !', channels: ['newsletter'], audienceCount: 1, status: 'draft', createdAt: J(2) },
  { id: 'camp_0002_bbbbbb', name: 'Relance', segment: 'inactif', message: 'On s’ennuie de vous', channels: ['facebook'], audienceCount: 1, status: 'sent', createdAt: J(8), sentAt: J(8) }];
const FILE_SOC = [
  { id: 'sq-1', status: 'published', networks: ['facebook', 'instagram', 'pinterest'], content: 'Nouvelle robe', publishedAt: J(6), createdAt: J(6) },
  { id: 'sq-2', status: 'pending', networks: ['facebook'], content: 'À venir', createdAt: J(1) }];
const CHAT = [{ id: 'c1', visitorName: 'Léa', createdAt: new Date(H - 3600000).toISOString(), satisfaction: { score: true, comment: 'Très gentil', ts: H - 3000000 } }];
const NOTES = [{ name: 'Noé', score: false, comment: 'Trop lent', ts: H - 86400000 * 3 }, { name: 'Zoé', score: true, comment: '', ts: H - 86400000 * 4 }];
const SONDAGES = { elg_surveys: [{ id: 'sv1', active: true, createdAt: J(30) }], elg_survey_responses: [{ id: 'r1', answers: { q1: 5, q2: 4, q3: 'bien' } }],
  elg_survey_invites: [{ id: 'i1' }, { id: 'i2' }, { id: 'i3' }] };
const MOTIFS = [{ id: 'pat-promo', name: 'Promo', template: 'Rabais {{promo.code}} !', trigger: 'new_promo', networks: ['facebook'], enabled: true }];
const BASE = Object.assign({ elg_users: USERS, elg_orders: ORDERS, elg_promos: PROMOS, elg_coupons: COUPONS, elg_campaigns: CAMPS,
  elg_social_queue: FILE_SOC, elg_chat_sessions: CHAT, elg_chat_ratings: NOTES, elg_social_patterns: MOTIFS, elg_facebook_enabled: '1' }, SONDAGES);
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [{ fichier: 'turso-proxy.php', json: { ok: true } }], horloge: H, graine: 31, effets: true, attente: 300 }, extra || {});
const LECTURE = ['analytics'];

module.exports = [
  S('analytics:overview', 'sans droit', [], { droits: ['orders'] }),
  S('analytics:overview', 'la vue d’ensemble', []),
  S('analytics:overview', 'sans sondage actif', [], { base: Object.assign({}, BASE, { elg_surveys: [{ id: 'sv0', active: false, createdAt: J(90) }] }) }),
  S('analytics:overview', 'aucune vente', [], { base: { elg_users: USERS } }),
  S('analytics:segments', 'tous les segments', [{}]),
  S('analytics:segments', 'les VIP', [{ filtre: 'vip' }]),
  S('analytics:segments', 'les acheteurs promo', [{ filtre: 'promo' }]),
  S('analytics:segments', 'les inactifs', [{ filtre: 'inactif' }]),
  S('analytics:promos', 'la performance des promotions', []),
  S('analytics:social', 'l’attribution sociale', []),
  S('analytics:satisfaction', 'la satisfaction du chat', []),
  S('analytics:campaigns', 'les campagnes', []),
  S('analytics:campForm', 'le formulaire (VIP)', [{ seg: 'vip' }]),
  S('analytics:audience', 'l’audience des prospects', [{ seg: 'prospect' }]),
  S('analytics:campSave', 'en brouillon', [{ name: ' Soldes ', message: ' Venez ! ', segment: 'regulier', promoId: 'pr1', channels: ['newsletter', 'myspace'], launch: false }]),
  S('analytics:campSave', 'lancée sur l’infolettre et facebook', [{ name: 'Blitz', message: 'Vite', segment: 'all', promoId: 'pr2', channels: ['newsletter', 'facebook'] }]),
  S('analytics:campSave', 'sans nom', [{ name: ' ', message: 'x' }]),
  S('analytics:campSave', 'sans message', [{ name: 'X', message: '' }]),
  S('analytics:campSave', 'lecture seule', [{ name: 'X', message: 'y' }], { droits: LECTURE }),
  S('analytics:campLaunch', 'un brouillon lancé', [{ id: 'camp_0001_aaaaaa' }]),
  S('analytics:campLaunch', 'déjà lancée', [{ id: 'camp_0002_bbbbbb' }]),
  S('analytics:campLaunch', 'introuvable', [{ id: 'zz' }]),
  S('analytics:campDelete', 'supprimée', [{ id: 'camp_0002_bbbbbb' }]),
  S('analytics:campDelete', 'lecture seule', [{ id: 'camp_0002_bbbbbb' }], { droits: LECTURE }),
  S('analytics:segExport', 'l’export des VIP', [{ seg: 'vip' }]),
];
