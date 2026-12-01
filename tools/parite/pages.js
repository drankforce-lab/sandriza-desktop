'use strict';
/* Scénarios de parité — pages, liens d'accès, tableau de bord (étape 7) : écrire la FAQ, le contact, les vedettes, le
   pied de page, une page libre ; la boîte de réception ; une politique ; les liens d'accès (le serveur répond — aucun
   courriel réel) ; le tableau de bord (lecture, soldes, verrous, tuiles, sauvegarde). Refus de droit et du serveur. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);
const BASE = {
  elg_orders: [{ id: 'o1', orderNumber: 'SZ-1001', status: 'delivered', total: 120, subtotal: 104.37, createdAt: '2026-11-10T10:00:00.000Z', items: [{ productId: 'p1', quantity: 1, price: 104.37 }] }],
  elg_products: [{ id: 'p1', name: 'Robe Alizé', price: 120, active: true, stock: { 'S-Bleu': 1 }, sizes: ['S'], colors: ['Bleu'], lowStockThreshold: 3 }],
  elg_custom_pages: [{ id: 'cp1', titre: 'À propos', html: '<p>Notre histoire</p>', footer: true }],
  elg_contact_msgs: [{ id: 'cm1', nom: 'Léa', email: 'lea@exemple.ca', message: 'Bonjour', date: '2026-11-19T10:00:00.000Z', lu: false }],
};
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 31, effets: true, attente: 200 }, extra || {});
const LIRE = { droits: ['pages', 'dashboard', 'staff', 'config-appearance', 'config-comms'] };

module.exports = [
  // Pages
  S('pages:faq:ecrire', 'une FAQ', [{ items: [{ q: '  Livrez-vous au Québec ?  ', r: 'Oui, partout.' }] }]),
  S('pages:faq:ecrire', 'en lecture seule', [{ items: [] }], LIRE),
  S('pages:contact:ecrire', 'le contact', [{ email: ' info@exemple.ca ', telephone: '514-555-0100' }]),
  S('pages:vedette:ajouter', 'une vedette', [{ productId: 'p1' }]),
  S('pages:vedette:retirer', 'une position absente', [9]),
  S('pages:footer', 'cacher la FAQ du pied de page', ['faq', false]),
  S('pages:custom:footer', 'une page libre au pied de page', ['cp1', false]),
  S('pages:custom:supprimer', 'introuvable', ['zz']),
  S('pages:custom:donnees', 'une page libre', ['cp1']),
  S('pages:custom:ecrire', 'une nouvelle page', ['', { titre: '  Nos valeurs  ', html: '<p>Mode locale</p>' }]),
  S('pages:custom:ecrire', 'sans titre', ['', { titre: ' ', html: '' }]),
  S('pages:inbox:supprimer', 'un message', ['cm1']),
  S('pages:inbox:vider', 'aucun message choisi', [[]]),
  S('pages:politique:ecrire', 'une section inconnue', ['zz', {}]),
  // Liens d'accès
  S('liens:paquets', 'les paquets', [], { serveur: [T('liens', { ok: true, paquets: [] }), OK] }),
  S('liens:liste', 'la liste', [], { serveur: [T('liens', { ok: true, liens: [] }), OK] }),
  S('liens:creer', 'sans paquet', [{}]),
  S('liens:revoquer', 'le serveur refuse', ['zz', 'test'], { serveur: [T('liens', { error: 'introuvable' }, 404), OK] }),
  S('liens:supprimer', 'le serveur refuse', ['zz'], { serveur: [T('liens', { error: 'introuvable' }, 404), OK] }),
  S('liens:motdepasse', 'le serveur refuse', ['zz'], { serveur: [T('liens', { error: 'introuvable' }, 404), OK] }),
  S('liens:journal', 'le journal', [{}], { serveur: [T('liens', { ok: true, journal: [] }), OK] }),
  S('liens:comptes', 'les comptes', []),
  S('liens:courriel', 'sans destinataire', [{}]),
  // Tableau de bord
  S('tableau:lire', 'l’année 2026', ['2026', 'annee', false]),
  S('tableau:etiquettesVu', 'aucune', [[]]),
  S('tableau:soldes', 'les soldes', []),
  S('tableau:verrous', 'les verrous', [], { serveur: [T('lock_list', { ok: true, locks: [] }), OK] }),
  S('tableau:tuiles', 'une préférence de tuiles', [{ ventes: true, stock: false }]),
  S('tableau:sauvegarde', 'l’état de la sauvegarde', []),
  S('tableau:lire', 'sans droit', ['2026'], { droits: ['orders'] }),
  // la liste des pages, le guide des tailles (les systèmes connus : window.SZG_SYSTEMES de shop.js), l'aperçu d'une politique
  S('pages:donnees', 'les pages', []),
  S('pages:donnees', 'avec un guide des tailles', [], { base: Object.assign({}, BASE, { elg_page_sizes: { title: 'Guide', systemes: ['us', 'eu'], uniteDefaut: 'po' }, elg_size_guides: [{ id: 'g1', name: 'Robes', headers: ['Taille', 'Buste'], rows: [['S', '86']] }] }) }),
  S('pages:sizes:ecrire', 'un guide, systèmes filtrés', [{ guides: [{ id: 'g1', name: ' Robes ', headers: ['Taille', 'Buste'], rows: [['S', '86'], []] }, { id: 'g2', name: '' }], page: { title: 'Tailles', systemes: ['us', 'zz', 'it'], uniteDefaut: 'po', calculateur: false } }]),
  S('pages:sizes:ecrire', 'les réglages d’avant gardés', [{ guides: [], page: { title: '' } }], { base: Object.assign({}, BASE, { elg_page_sizes: { systemes: ['eu'], commentMesurer: false } }) }),
  S('pages:sizes:ecrire', 'lecture seule', [{ guides: [] }], { droits: ['pages'] }),
  S('pages:politique:apercu', 'les variables résolues', ['<p>Retours sous {{JOURS_RETOUR}} jours — {{BOUTIQUE}}, {{MARQUE}}, {{COURRIEL}}</p>']),
  S('pages:politique:apercu', 'sans droit', ['<p>x</p>'], { droits: ['orders'] }),
  // ouvrir une tuile (NATIF SEULEMENT : la page du banc n'est pas une administration ouverte — son renderSection s'arrête
  // avant la vue native) : les refus ici ; la logique native est éprouvée par tools/essai-tableau-ouvrir.js
  S('tableau:ouvrir', 'une cible inconnue', ['zz'], { version: '9.9.0' }),
  S('tableau:ouvrir', 'sans session', ['inventory'], { session: null, staff: null }),
];
