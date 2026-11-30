'use strict';
/* Scénarios de parité — les avis (étape 5) : la liste (à traiter / traités, état, recherche, période, page), la fiche,
   approuver (le serveur décide des points), masquer et réafficher, répondre, supprimer (droit dédié ; le serveur
   d'abord), retirer une photo (le serveur d'abord) ; les refus du serveur défont la copie locale. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op, json, status }, extra || {});
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);
const AVIS = [
  { id: 'rev_1', productId: 'p1', name: 'Marie T.', rating: 5, title: 'Superbe', body: 'Tombe parfaitement', status: 'pending', createdAt: '2026-11-18T10:00:00.000Z', orderId: 'C-0002-22500', size: 'S', lang: 'fr', photos: ['https://exemple.ca/a.jpg', 'https://exemple.ca/b.jpg'] },
  { id: 'rev_2', productId: 'p2', name: 'Julie R.', rating: 2, title: 'Déçue', body: 'Trop grand', status: 'published', createdAt: '2026-10-01T10:00:00.000Z', approvedAt: '2026-10-02T10:00:00.000Z', lang: 'en' },
  { id: 'rev_3', productId: 'p1', name: 'Paul C.', rating: 4, body: 'Bien', status: 'hidden', createdAt: '2026-06-01T10:00:00.000Z' }];
const BASE = { elg_product_reviews: AVIS, elg_products: [{ id: 'p1', name: 'Robe Alizé' }, { id: 'p2', name: 'Chandail' }] };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [T('points_avis', { ok: true, points: 50 }), { fichier: 'turso-proxy.php', json: { ok: true } }], horloge: H, effets: true }, extra || {});
const REFUS = (op) => [T(op, { error: 'droit_insuffisant' }, 403)];

module.exports = [
  S('avis:liste', 'sans droit', [{}], { droits: ['orders'] }),
  S('avis:liste', 'à traiter', [{}]),
  S('avis:liste', 'traités, publiés seulement', [{ onglet: 'done', etat: 'published' }]),
  S('avis:liste', 'recherche par numéro de commande', [{ q: '22500' }]),
  S('avis:liste', 'les 30 derniers jours', [{ onglet: 'done', per: '30' }]),
  S('avis:lire', 'la fiche', ['rev_1'], { droits: ['reviews'] }),
  S('avis:lire', 'un avis en anglais', ['rev_2']),
  S('avis:lire', 'introuvable', ['zz']),
  S('avis:approuver', 'approuvé, points du serveur', ['rev_1']),
  S('avis:approuver', 'refus du serveur : reste à traiter', ['rev_1'], { horloge: HF, serveur: REFUS('config_list_upsert') }),
  S('avis:approuver', 'lecture seule', ['rev_1'], { droits: ['reviews'] }),
  S('avis:masquer', 'masqué', ['rev_2']),
  S('avis:masquer', 'réaffiché', ['rev_3']),
  S('avis:masquer', 'introuvable', ['zz']),
  S('avis:repondre', 'réponse', ['rev_2', '  Merci, nous allons vous écrire.  ']),
  S('avis:supprimer', 'supprimé (et ses photos)', ['rev_1'], { droits: ['reviews', 'reviews:edit', 'reviews:delete'] }),
  S('avis:supprimer', 'sans reviews:delete', ['rev_1'], { droits: ['reviews', 'reviews:edit'] }),
  S('avis:supprimer', 'refus du serveur : l’avis reste', ['rev_2'], { droits: ['reviews', 'reviews:edit', 'reviews:delete'], horloge: HF + 60000, serveur: REFUS('config_list_remove') }),
  S('avis:photoRetirer', 'une photo retirée', ['rev_1', 1]),
  S('avis:photoRetirer', 'indice hors bornes', ['rev_1', 5]),
  S('avis:photoRetirer', 'refus du serveur : la photo reste', ['rev_1', 0], { horloge: HF + 120000, serveur: REFUS('config_list_upsert') }),
];
