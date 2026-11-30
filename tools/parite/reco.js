'use strict';
/* Scénarios de parité — les recommandations (étape 5) : la liste et les statistiques, créer et éditer une règle
   (nom, titre, type, emplacement, maximum borné), activer, l'ORDRE (repoussé règle par règle), supprimer (une règle par
   défaut se met de côté et se restaure), les liaisons manuelles, le générateur d'agencement (deux articles au moins). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const H = Date.UTC(2026, 10, 20, 15);
const REGLES = [
  { id: 'custom-a', name: 'Complétez le look', title: 'Complétez le look', type: 'complementary', on: ['product'], max: 4, active: true, priority: 0 },
  { id: 'custom-b', name: 'Populaires', title: 'Les plus aimés', type: 'popular', on: ['home'], max: 8, active: true, priority: 1 },
  { id: 'custom-c', name: 'Même catégorie', title: 'Dans le même esprit', type: 'same_category', on: ['product', 'cart'], max: 4, active: false, priority: 2 }];
const PRODUITS = [{ id: 'p1', name: 'Robe Alizé', category: 'robes', price: 89.99, active: true }, { id: 'p2', name: 'Ceinture', category: 'accessoires', price: 29, active: true },
  { id: 'p3', name: 'Escarpins', category: 'chaussures', price: 120, active: true }];
const BASE = { elg_rec_rules: REGLES, elg_rec_manual: { p1: ['p2'] }, elg_rec_deleted: [], elg_products: PRODUITS,
  elg_orders: [{ id: 'o1', status: 'delivered', items: [{ productId: 'p1', quantity: 1 }, { productId: 'p2', quantity: 1 }], createdAt: '2026-11-01T10:00:00.000Z' }] };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [{ fichier: 'turso-proxy.php', json: { ok: true } }], horloge: H, graine: 19, effets: true, attente: 300 }, extra || {});

module.exports = [
  S('reco:liste', 'sans droit', [], { droits: ['orders'] }),
  S('reco:liste', 'les règles', []),
  S('reco:stats', 'les statistiques', []),
  S('reco:creer', 'une règle', [{ name: ' Accessoires ', title: ' À marier ', type: 'manual', on: ['cart', 'ailleurs'], max: 40 }]),
  S('reco:creer', 'sans titre', [{ name: 'X', title: ' ' }]),
  S('reco:creer', 'lecture seule', [{ name: 'X', title: 'Y' }], { droits: ['recommendations'] }),
  S('reco:editer', 'éditer', ['custom-b', { name: 'Tendances', title: 'Tendance', type: 'popular', on: ['home'], max: 6 }]),
  S('reco:basculer', 'désactiver', ['custom-a', false]),
  S('reco:deplacer', 'monter', ['custom-c', -1]),
  S('reco:deplacer', 'au bord', ['custom-a', -1]),
  S('reco:supprimer', 'une règle par défaut : mise de côté', ['same-category', true]),
  S('reco:supprimer', 'une règle maison : supprimée', ['custom-c', false]),
  S('reco:restaurer', 'restaurer', ['same-category'], { base: Object.assign({}, BASE, { elg_rec_deleted: ['same-category'] }) }),
  S('reco:liaisons', 'les liaisons d’un produit', ['p1', ['p2', 'p3', 'p1']]),
  S('reco:liaisons', 'produit introuvable', ['zz', ['p2']]),
  S('reco:viderLiaisons', 'tout vider', []),
  S('reco:agencement', 'le générateur', ['']),
  S('reco:agencement:publier', 'un look', [{ articles: ['p1', 'p2'], nom: ' Soirée ', afficher: ['product'] }]),
  S('reco:agencement:publier', 'un seul article', [{ articles: ['p1'] }]),
  S('reco:agencement:publier', 'article inconnu', [{ articles: ['p1', 'zz'] }]),
];
