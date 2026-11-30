'use strict';
/* Scénarios de parité — la modération des clients (étape 5) : les questions sur les produits (liste par état, répondre,
   publier — refusé sans réponse —, masquer, supprimer ; refus du serveur), la liste noire (courriel invalide, adresse
   sans ville, doublon normalisé, ajout attendu du serveur, retrait), les recherches sans résultat (liste et archive,
   retirer un terme, vider le détail ; refus du serveur). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);
const QUESTIONS = [
  { id: 'q1', productId: 'p1', statut: 'attente', question: 'Taille-t-elle petit ?', nom: 'Léa', creeLe: '2026-11-18T10:00:00.000Z', email: 'lea@exemple.ca' },
  { id: 'q2', productId: 'p2', statut: 'attente', question: 'Lavable ?', nom: 'Noé', creeLe: '2026-11-10T10:00:00.000Z' },
  { id: 'q3', productId: 'p1', statut: 'publiee', question: 'Doublée ?', nom: 'Zoé', creeLe: '2026-10-01T10:00:00.000Z', reponse: 'Oui, entièrement.', reponduLe: '2026-10-02T10:00:00.000Z', reponduPar: 'Bobby Banc' },
  { id: 'q4', productId: 'zz', nomProduit: 'Ancien article', statut: 'masquee', question: 'Encore ?', nom: 'Mia', creeLe: '2026-09-01T10:00:00.000Z' }];
const PRODUITS = [{ id: 'p1', name: 'Robe Alizé', sku: 'RA-01', image: 'https://photos.sandriza.com/p1.webp' }, { id: 'p2', name: 'Chandail', sku: 'CH-02', image: 'data:image/png;base64,xx' }];
const NOIRE = { entries: [
  { id: 'bl_1', type: 'email', value: 'Fraude@Exemple.ca', note: 'rétrofacturation', addedAt: '2026-10-01T10:00:00.000Z' },
  { id: 'bl_2', type: 'postal', value: 'h2x 1y4', addedAt: '2026-11-01T10:00:00.000Z' },
  { id: 'bl_3', type: 'address', value: '12 rue Saint-Denis, Montréal', addedAt: '2026-09-01T10:00:00.000Z' }] };
const MISSES = [
  { q: 'robe verte', count: 4, firstAt: '2026-11-01T09:00:00.000Z', lastAt: '2026-11-19T18:30:00.000Z' },
  { q: 'Manteau long', count: 4, firstAt: '2026-11-02T09:00:00.000Z', lastAt: '2026-11-18T08:00:00.000Z' },
  { q: 'bottes', count: 1, firstAt: '2026-11-15T12:00:00.000Z', lastAt: '2026-11-15T12:00:00.000Z' }];
const STATS = { '2025-10': { 'robe verte': 3, 'foulard soie': 2 }, '2026-10': { 'Robe verte': 1, 'manteau long': 5 } };
const BASE = { elg_product_questions: QUESTIONS, elg_products: PRODUITS, elg_blacklist: NOIRE, elg_search_misses: MISSES, elg_search_misses_stats: STATS };
const OK = [T('mk', { retires: 1 }), { fichier: 'turso-proxy.php', json: { ok: true } }];
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: OK, horloge: H, effets: true }, extra || {});
const Q_LECT = ['reviews'];

module.exports = [
  // Les questions
  S('questions:donnees', 'sans droit', ['attente'], { droits: ['orders'] }),
  S('questions:donnees', 'en attente (les plus anciennes d’abord)', ['attente']),
  S('questions:donnees', 'toutes', ['toutes']),
  S('questions:donnees', 'filtre inconnu : l’attente', ['zz']),
  S('questions:repondre', 'publier une réponse', ['q1', '  Elle taille juste.  ', true]),
  S('questions:repondre', 'garder une réponse sans publier', ['q2', 'Oui, à froid', false]),
  S('questions:repondre', 'publier sans réponse', ['q1', '  ', true]),
  S('questions:repondre', 'lecture seule', ['q1', 'x', true], { droits: Q_LECT }),
  S('questions:repondre', 'introuvable', ['zz', 'x', false]),
  S('questions:repondre', 'refus du serveur : rien ne change', ['q1', 'x', true], { horloge: HF, serveur: [T('config_list_upsert', { error: 'reponse_requise' }, 400)] }),
  S('questions:statut', 'masquer une publiée', ['q3', 'masquee']),
  S('questions:statut', 'publier sans réponse', ['q2', 'publiee']),
  S('questions:statut', 'statut inconnu', ['q3', 'zz']),
  S('questions:supprimer', 'supprimée', ['q4']),
  S('questions:supprimer', 'sans le droit de supprimer', ['q4'], { droits: ['reviews', 'reviews:edit'] }),
  S('questions:supprimer', 'refus du serveur : la question reste', ['q4'], { horloge: HF + 60000, serveur: [T('config_list_remove', { error: 'droit_insuffisant' }, 403)] }),
  // La liste noire
  S('listenoire:donnees', 'la liste (les plus récentes d’abord)', []),
  S('listenoire:donnees', 'sans droit', [], { droits: ['orders'] }),
  S('listenoire:ajouter', 'un courriel', ['email', ' Nouveau@Exemple.ca ', '', ' achat frauduleux ']),
  S('listenoire:ajouter', 'courriel invalide', ['email', 'pas-un-courriel']),
  S('listenoire:ajouter', 'doublon (casse différente)', ['email', 'fraude@exemple.ca']),
  S('listenoire:ajouter', 'code postal en doublon (espaces)', ['postal', 'H2X1Y4']),
  S('listenoire:ajouter', 'adresse sans ville', ['address', '5 rue Ontario', ' ']),
  S('listenoire:ajouter', 'adresse en doublon (accents)', ['address', '12 Rue Saint Denis', 'Montreal']),
  S('listenoire:ajouter', 'type inconnu : un courriel', ['zz', 'autre@exemple.ca']),
  S('listenoire:ajouter', 'rien de saisi', ['postal', '  ']),
  S('listenoire:ajouter', 'refus du serveur', ['email', 'nouveau@exemple.ca'], { horloge: HF + 120000, serveur: [T('config_entree', { error: 'droit_insuffisant' }, 403)] }),
  S('listenoire:ajouter', 'sans le droit d’ajouter', ['email', 'nouveau@exemple.ca'], { droits: ['blacklist'] }),
  S('listenoire:retirer', 'retirée', ['bl_2']),
  S('listenoire:retirer', 'introuvable', ['zz']),
  S('listenoire:retirer', 'sans le droit de retirer', ['bl_2'], { droits: ['blacklist', 'blacklist:add'] }),
  // Les recherches sans résultat
  S('recherches:liste', 'la liste et l’archive', []),
  S('recherches:liste', 'par le droit des produits seulement', [], { droits: ['products'] }),
  S('recherches:liste', 'sans droit', [], { droits: ['orders'] }),
  S('recherches:retirer', 'un terme retiré', ['Robe Verte']),
  S('recherches:retirer', 'le serveur refuse', ['bottes'], { serveur: [T('mk', { error: 'interdit' }, 403)] }),
  S('recherches:vider', 'le détail vidé', [], { serveur: [T('mk', { retires: 3 })] }),
  S('recherches:vider', 'rien à vider', [], { base: Object.assign({}, BASE, { elg_search_misses: [] }) }),
];
