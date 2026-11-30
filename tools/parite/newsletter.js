'use strict';
/* Scénarios de parité — l'infolettre (étape 5) : abonnés (ajout, bascule, suppression, import — le serveur tranche),
   campagnes (liste relue, formulaire, écriture et ses refus, dupliquer, supprimer, statistiques, envoi refusé quand
   il doit l'être), segments (critères, aperçu, écriture), chaînes (formulaire, écriture, bascule, suppression),
   modèles et blocs (la mise en page reste une), aperçu d'un courriel (sa ligne d'aperçu : le texte du HTML), IA
   (état), épingles. Aucun courriel ne part : les refus seulement. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op, json, status }, extra || {});
const H = Date.UTC(2026, 10, 20, 15);
const ABONNES = [
  { id: 'sub_1', email: 'marie@example.com', firstName: 'Marie', active: true, source: 'checkout', subscribedAt: '2026-03-01T10:00:00.000Z' },
  { id: 'sub_2', email: 'julie@example.com', firstName: 'Julie', active: false, source: 'admin', subscribedAt: '2026-05-01T10:00:00.000Z', unsubscribedAt: '2026-06-01T10:00:00.000Z' }];
const CAMPAGNES = [
  { id: 'camp_1', name: 'Automne', subject: 'Nouveautés d’automne', htmlBody: '<h1>Bonjour</h1><p>Voici &amp; voilà&nbsp;!</p>', status: 'draft', segment: 'all', channel: 'email', createdAt: '2026-10-01T10:00:00.000Z' },
  { id: 'camp_2', name: 'Été', subject: 'Soldes', htmlBody: '<p>Fin de saison</p>', status: 'sent', segment: 'all', channel: 'email', sentAt: '2026-08-01T10:00:00.000Z', sent: 120, failed: 2, createdAt: '2026-07-01T10:00:00.000Z' }];
const CHAINES = [{ id: 'chain_1', name: 'Bienvenue', trigger: 'subscribe', status: 'active', steps: [{ subject: 'Bienvenue !', htmlBody: '<p>Merci</p>', delayDays: 0, delayHours: 0 }], createdAt: '2026-01-01T10:00:00.000Z' }];
const SEGMENTS = [{ id: 'seg_1', nom: 'Fidèles', criteres: [{ champ: 'commandes', op: 'gte', valeur: 2 }], creeLe: '2026-09-01T10:00:00.000Z' }];
const BASE = { elg_nl_subs: ABONNES, elg_nl_camps: CAMPAGNES, elg_nl_chains: CHAINES, elg_nl_segments: SEGMENTS,
  elg_nl_cfg: { fromName: 'Sandriza', fromEmail: 'bonjour@sandriza.com', apiKey: '' },
  elg_users: [{ id: 'u1', firstName: 'Marie', email: 'marie@example.com', role: 'customer' }],
  elg_orders: [{ id: 'o1', userId: 'u1', total: 120, status: 'delivered', createdAt: '2026-10-01T10:00:00.000Z', items: [] }, { id: 'o2', userId: 'u1', total: 80, status: 'delivered', createdAt: '2026-11-01T10:00:00.000Z', items: [] }],
  elg_products: [{ id: 'p1', name: 'Robe Alizé', price: 89.99, active: true, category: 'robes', image: 'https://photos.sandriza.com/p1.webp' }] };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], horloge: H, graine: 17, effets: true }, extra || {});
const OK = [{ fichier: 'turso-proxy.php', json: { ok: true } }];

const JOURNAL = [
  { type: 'campaign', campName: 'Automne', email: 'lea@exemple.ca', status: 'sent', resendId: 're_1', sentAt: '2026-11-18T14:00:00.000Z' },
  { type: 'chain', chainName: 'Bienvenue', step: 0, email: 'zoe@exemple.ca', status: 'failed', error: 'adresse refusée', testMode: true, sentAt: '2026-11-19T09:30:00.000Z' }];
module.exports = [
  // ── abonnés ──
  S('abonnes:liste', 'sans droit', [], { droits: ['orders'] }),
  S('abonnes:liste', 'la liste', []),
  S('abonnes:ajouter', 'courriel invalide', ['marie@', 'Marie']),
  S('abonnes:ajouter', 'lecture seule', ['lea@example.com', 'Léa'], { droits: ['newsletter'] }),
  S('abonnes:basculer', 'désabonner', ['sub_1', false], { serveur: OK }),
  S('abonnes:basculer', 'introuvable', ['zz', true]),
  S('abonnes:supprimer', 'supprimé', ['sub_2'], { serveur: OK }),
  // ── campagnes ──
  S('campagnes:liste', 'la liste (relue au serveur)', []),
  S('campagnes:form', 'nouvelle', ['']),
  S('campagnes:form', 'existante', ['camp_1']),
  S('campagnes:ecrire', 'sans nom', ['', { nom: ' ', sujet: 'x' }]),
  S('campagnes:ecrire', 'sans sujet', ['', { nom: 'Hiver', sujet: ' ' }]),
  S('campagnes:ecrire', 'texto sans message', ['', { nom: 'Hiver', sujet: 'x', canal: 'sms' }]),
  S('campagnes:ecrire', 'segment introuvable', ['', { nom: 'Hiver', sujet: 'x', segment: 'seg_zz' }]),
  S('campagnes:ecrire', 'lecture seule', ['', { nom: 'Hiver', sujet: 'x' }], { droits: ['newsletter'] }),
  S('campagnes:envoyer', 'déjà envoyée', ['camp_2']),
  S('campagnes:envoyer', 'sans configuration d’envoi', ['camp_1']),
  S('campagnes:envoyer', 'introuvable', ['zz']),
  S('campagnes:envoyer', 'lecture seule', ['camp_1'], { droits: ['newsletter'] }),
  // ── segments ──
  S('segments:donnees', 'champs, opérateurs et segments', []),
  S('segments:apercu', 'portée d’une recette', [[{ champ: 'commandes', op: 'gte', valeur: 2 }]]),
  S('segments:ecrire', 'sans critère valable', ['', { nom: 'Vide', criteres: [{ champ: 'inconnu', op: 'eq', valeur: 1 }] }]),
  S('segments:ecrire', 'sans nom', ['', { nom: '', criteres: [{ champ: 'commandes', op: 'gte', valeur: 1 }] }]),
  // ── chaînes ──
  S('chaines:liste', 'la liste', []),
  S('chaines:form', 'nouvelle', ['']),
  S('chaines:ecrire', 'sans étape', ['', { nom: 'Relance', etapes: [] }]),
  S('chaines:ecrire', 'étape sans sujet', ['', { nom: 'Relance', etapes: [{ sujet: ' ', html: '<p>x</p>' }] }]),
  S('chaines:ecrire', 'introuvable', ['chain_zz', { nom: 'Relance', etapes: [{ sujet: 'Bonjour', html: '<p>x</p>' }] }]),
  S('chaines:supprimer', 'lecture seule', ['chain_1'], { droits: ['newsletter'] }),
  // ── modèles, blocs, aperçu, IA, épingles ──
  S('nl:modele', 'un modèle', ['bienvenue']),
  S('nl:blocsCatalogue', 'le catalogue des blocs', []),
  S('nl:blocsHtml', 'des blocs en HTML', [[{ type: 'titre', texte: 'Bonjour' }, { type: 'texte', texte: 'Merci & à bientôt' }, { type: 'bouton', texte: 'Voir', lien: 'https://www.sandriza.com/' }]]),
  S('nl:apercu', 'la ligne d’aperçu tirée du HTML', ['<h1>Soldes&nbsp;d’hiver</h1><p>Jusqu’à 50 % &amp; plus · <b>dès lundi</b></p><style>p{color:red}</style>']),
  S('nl:apercu', 'un long texte : l’aperçu se tronque à 120', ['<p>' + 'Les nouveautés de la saison arrivent en boutique cette semaine, avec des robes, des manteaux et des accessoires choisis pour vous. '.repeat(2) + '</p>']),
  S('nl:iaEtat', 'l’état de la rédaction par l’IA', []),
  S('nl:epingleDonnees', 'les données d’une épingle', []),
  // ── réglages, contrôles, offre, tableau de bord ──
  S('newsletter:dash', 'le tableau de bord', []),
  S('newsletter:cfgDonnees', 'les réglages (la clé ne sort pas)', []),
  S('newsletter:cfgEcrire', 'lecture seule', [{ fromName: 'X' }], { droits: ['newsletter'] }),
  S('newsletter:controls', 'les interrupteurs d’envoi', [{ controls: { campaigns: false, chains: true } }], { serveur: OK, attente: 300 }),
  S('newsletter:testConn', 'sans configuration', []),
  S('newsletter:offerDonnees', 'l’offre d’inscription', []),
  S('newsletter:offerEcrire', 'l’offre enregistrée', [{ actif: true, titre: '10 % sur votre première commande', delai: 8 }], { serveur: OK, attente: 300 }),
  S('newsletter:offerReset', 'remise à zéro', [], { serveur: OK, attente: 300 }),
  S('newsletter:offerImage', 'lecture seule', [{ dataUrl: '' }], { droits: ['newsletter'] }),
  // ── relances ──
  S('relance:donnees', 'candidats, bilan, réglages', []),
  S('relance:donnees', 'sans session', [], { session: null, staff: null }),
  S('relance:apercu', 'introuvable', ['zz']),
  S('relance:envoyer', 'sans configuration d’envoi', [['u1']]),
  S('relance:envoyer', 'lecture seule', [['u1']], { droits: ['newsletter'] }),
  S('relance:reglages', 'réglages bornés', [{ seuil: 10, plafond: 5000, delai: '30', sujet: ' On s’ennuie de vous ' }], { serveur: OK, attente: 300 }),
  S('relance:reglages', 'lecture seule', [{ seuil: 60 }], { droits: ['newsletter'] }),
  // le journal d'envoi
  S('journal:liste', 'le journal', [], { base: Object.assign({}, BASE, { elg_nl_logs: JOURNAL }) }),
  S('journal:liste', 'vide', []),
  S('journal:liste', 'sans droit', [], { droits: ['orders'] }),
  S('journal:vider', 'vidé', [], { base: Object.assign({}, BASE, { elg_nl_logs: JOURNAL }) }),
  S('journal:vider', 'lecture seule', [], { droits: ['newsletter'], base: Object.assign({}, BASE, { elg_nl_logs: JOURNAL }) }),
];
