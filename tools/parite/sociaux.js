'use strict';
/* Scénarios de parité — les réseaux sociaux (étape 5) : la file et l'historique, planifier (réseaux, texte, date),
   replanifier, retenir, ignorer, vider l'historique, liens suivis, statistiques, recyclage, meilleurs moments,
   configuration (aucun jeton ne ressort), patrons de publication, mise en scène (relais fal, refus), vidéo.
   ⚠ AUCUN JETON DE RÉSEAU dans ces données, et la publication n'est éprouvée que par ses REFUS : un scénario ne doit
   jamais atteindre graph.facebook.com ni api.pinterest.com. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const H = Date.UTC(2026, 10, 20, 15);
const FILE = [
  { id: 'sq-1', status: 'pending', networks: ['facebook'], content: 'Nouvelle robe Alizé ✨', patternName: 'Nouveau produit', createdAt: '2026-11-19T10:00:00.000Z' },
  { id: 'sq-2', status: 'scheduled', networks: ['instagram', 'pinterest'], content: 'Soldes', scheduledAt: '2026-11-25T14:00', createdAt: '2026-11-18T10:00:00.000Z' },
  { id: 'sq-3', status: 'published', networks: ['facebook'], content: 'Ancien', publishedAt: '2026-10-01T10:00:00.000Z', createdAt: '2026-10-01T09:00:00.000Z' }];
const PATRONS = [{ id: 'pat-1', name: 'Nouveau produit', template: '{nom} — {prix}', trigger: 'new_product', networks: ['facebook'], hashtags: ['mode'], active: true }];
const PRODUITS = [{ id: 'p1', name: 'Robe Alizé', price: 89.99, active: true, image: 'https://photos.sandriza.com/products/2026/p1.webp', sizes: ['S'], colors: ['Bleu'], stock: { 'S-Bleu': 3 } },
  { id: 'p2', name: 'Sans photo', price: 10, active: true, image: '' }];
const BASE = { elg_social_queue: FILE, elg_social_patterns: PATRONS, elg_products: PRODUITS,
  elg_orders: [{ id: 'o1', status: 'delivered', total: 120, createdAt: '2026-11-01T10:00:00.000Z', items: [{ productId: 'p1', quantity: 1 }] }] };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [{ fichier: 'turso-proxy.php', json: { ok: true } }], horloge: H, graine: 23, effets: true, attente: 300 }, extra || {});

module.exports = [
  S('sociaux:liste', 'sans droit', [], { droits: ['orders'] }),
  S('sociaux:liste', 'la file et l’historique', []),
  S('sociaux:publier', 'introuvable', ['zz']),
  S('sociaux:publier', 'lecture seule', ['sq-1'], { droits: ['sociaux'] }),
  S('sociaux:planifier', 'planifiée', [{ reseaux: ['instagram', 'myspace'], contenu: ' Nouveautés ', quand: '2026-11-28T10:00' }]),
  S('sociaux:planifier', 'sans réseau', [{ reseaux: [], contenu: 'x' }]),
  S('sociaux:planifier', 'sans texte', [{ reseaux: ['facebook'], contenu: ' ' }]),
  S('sociaux:planifier', 'date mal formée', [{ reseaux: ['facebook'], contenu: 'x', quand: '28/11/2026' }]),
  S('sociaux:replanifier', 'une autre heure', ['sq-2', '2026-11-26T09:30']),
  S('sociaux:retenir', 'retenue', ['sq-1', true, 'à revoir']),
  S('sociaux:ignorer', 'ignorée', ['sq-1']),
  S('sociaux:viderHistorique', 'l’historique vidé', []),
  S('sociaux:moments', 'les meilleurs moments', []),
  S('sociaux:config:donnees', 'aucun jeton ne ressort', []),
  S('sociaux:config:ecrire', 'activer un réseau', ['facebook', 'actif', true]),
  S('sociaux:config:ecrire', 'réseau inconnu', ['myspace', 'actif', true]),
  S('sociaux:config:ecrire', 'lecture seule', ['facebook', 'actif', true], { droits: ['sociaux'] }),
  S('patrons:liste', 'les patrons', []),
  S('patrons:ecrire', 'un patron', [{ nom: ' Promo ', gabarit: '{nom} à {prix} !', declencheur: 'new_promo', reseaux: ['facebook', 'myspace'], motsCles: '#mode, soldes' }]),
  S('patrons:ecrire', 'sans gabarit', [{ nom: 'X', gabarit: ' ' }]),
  S('patrons:basculer', 'désactivé', ['pat-1', false]),
  S('patrons:supprimer', 'supprimé', ['pat-1']),
  S('sociaux:miseEnScene', 'produit sans photo', ['p2', 'studio', 'instagram']),
  S('sociaux:miseEnScene', 'produit introuvable', ['zz']),
  S('sociaux:miseEnScene', 'le relais refuse (prix changé)', ['p1', 'automne', 'pinterest'], { serveur: [{ fichier: 'fal-proxy.php', json: { ok: false, motif: 'prix_change', prixReel: 0.05, prixAnnonce: 0.04 } }] }),
  S('sociaux:videoDonnees', 'adresse non sûre', ['http://exemple.ca/v.mp4']),
];
