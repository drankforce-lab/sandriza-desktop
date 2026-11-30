'use strict';
/* Scénarios de parité — la fidélisation (étape 5) : sondages (liste, taux, commentaires de l'année, bâtisseur,
   écriture, suppression), invitations, courriel de notification, programme de points (réglages bornés, ajustement —
   le solde, c'est le serveur), ambassadrices, parrainage et paliers (le serveur décide ; le versement est gardé). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op, json, status }, extra || {});
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);   // après l'heure réelle : l'avis « sauvegarde échouée » de la page n'est pas bloqué
const SONDAGES = [
  { id: 'surv_0001_aaaaaa', name: 'Après livraison', trigger: 'delivered', active: true, createdAt: '2026-09-01T10:00:00.000Z',
    questions: [{ id: 'q1', type: 'rating', label: 'Satisfaction', required: true }, { id: 'q2', type: 'text', label: 'Un commentaire ?', required: false }],
    reward: { enabled: true, type: 'percent', value: 10, expiryDays: 30, message: '' }, emailIntro: 'Merci !' },
  { id: 'surv_0002_bbbbbb', name: 'Confirmation', trigger: 'confirmed', active: false, createdAt: '2026-10-01T10:00:00.000Z', questions: [], reward: { enabled: false } }];
const REPONSES = [
  { id: 'resp_1', surveyId: 'surv_0001_aaaaaa', orderId: 'o1', email: 'marie@example.com', answers: { q1: 5, q2: 'Très belle robe' }, respondedAt: '2026-11-10T10:00:00.000Z', promoCode: 'MERCI10' },
  { id: 'resp_2', surveyId: 'surv_0001_aaaaaa', email: 'julie@example.com', answers: { q1: 3 }, comment: 'Livraison lente', respondedAt: '2026-10-01T10:00:00.000Z' },
  { id: 'resp_3', surveyId: 'surv_0001_aaaaaa', email: 'vieux@example.com', answers: { q1: 4, q2: 'Ancien' }, respondedAt: '2025-01-01T10:00:00.000Z' }];
const INVITES = [{ id: 'inv_1', surveyId: 'surv_0001_aaaaaa', orderId: 'o1', email: 'marie@example.com', sentAt: '2026-11-05T10:00:00.000Z' },
  { id: 'inv_2', surveyId: 'surv_0001_aaaaaa', orderId: 'o2', email: 'julie@example.com', sentAt: '2026-11-06T10:00:00.000Z' }];
const CLIENTS = [{ id: 'u1', firstName: 'Marie', lastName: 'Tremblay', email: 'marie@example.com', role: 'customer', points: 340 },
  { id: 'u2', firstName: 'Julie', lastName: 'Roy', email: 'julie@example.com', role: 'customer', points: 0 },
  { id: 'u3', firstName: 'Paul', email: 'paul@example.com', role: 'customer', points: 90, deleted: true },
  { id: 's9', firstName: 'Admin', email: 'admin@example.com', role: 'admin', points: 999 }];
const BASE = { elg_surveys: SONDAGES, elg_survey_responses: REPONSES, elg_survey_invites: INVITES, elg_users: CLIENTS,
  elg_orders: [{ id: 'o1', orderNumber: 'C-1', shipping: { firstName: 'Marie', lastName: 'Tremblay' } }],
  elg_loyalty_pts: { actif: true, ptsParDollar: 2, valeurPoint: 0.01, plafondPct: 50, minPoints: 100, avisActif: true, avisPts: 50, avisPhotoPts: 100 },
  elg_survey_notify_email: 'equipe@example.com',
  // ⚠ PAS de elg_loy_seq : loyalty.js le lit UNE fois, au chargement du module (la page l'a lu sur un stockage vide)
  elg_products: [{ id: 'p1', name: 'Robe', active: true, accesAnticipe: true, misEnVenteLe: '2026-11-21T12:00:00.000Z' }, { id: 'p2', name: 'Jupe', active: true }] };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [], horloge: H, graine: 3, effets: true }, extra || {});
const OK = [{ fichier: 'turso-proxy.php', json: { ok: true } }];
const AMB = { ok: true, cfg: { actif: true, titre: 'Ambassadrices', rabaisClientPct: 15, recompense: { type: 'credit', valeur: 10 }, delaiJours: 30 },
  ambassadrices: [{ id: 'a1', nom: 'Léa', code: 'LEA15', actif: true }], demandes: [{ id: 'd1', nom: 'Zoé', statut: 'attente' }], demandesTotal: 1, lance: true, peutVerser: true };
const PAR = { ok: true, cfg: { actif: true, recompenseParrain: 10 }, parrainages: [{ id: 'pp1' }], lance: false, peutVerser: false };
const SONDAGE_NEUF = { nom: ' Après achat en boutique ', declencheur: 'confirmed', intro: ' Bonjour ', actif: true,
  questions: [{ type: 'rating', libelle: 'Note' }, { type: 'choice', libelle: 'Taille ?', options: 'S\nM\n\nL' }, { type: 'text', libelle: ' ', obligatoire: false }],
  recompense: { active: true, type: 'fixed', valeur: '5', jours: 0 } };

module.exports = [
  // ── sondages ──
  S('fidelisation:liste', 'sans droit', [], { droits: ['orders'] }),
  S('fidelisation:liste', 'sondages, taux, commentaires de l’année', []),
  S('fidelisation:liste', 'lecture seule', [], { droits: ['loyalty'] }),
  S('fidelisation:sondage:form', 'nouveau', ['']),
  S('fidelisation:sondage:form', 'existant', ['surv_0001_aaaaaa'], { droits: ['loyalty'] }),
  S('fidelisation:sondage:ecrire', 'nouveau sondage', [SONDAGE_NEUF], { serveur: OK }),
  S('fidelisation:sondage:ecrire', 'modifier', [Object.assign({}, SONDAGE_NEUF, { id: 'surv_0002_bbbbbb', declencheur: 'inconnu' })], { serveur: OK }),
  S('fidelisation:sondage:ecrire', 'question à choix sans choix', [Object.assign({}, SONDAGE_NEUF, { questions: [{ type: 'choice', libelle: 'Couleur ?', options: '\n ' }] })]),
  S('fidelisation:sondage:ecrire', 'aucune question', [Object.assign({}, SONDAGE_NEUF, { questions: [] })]),
  S('fidelisation:sondage:ecrire', 'sans nom', [Object.assign({}, SONDAGE_NEUF, { nom: '  ' })]),
  S('fidelisation:sondage:ecrire', 'introuvable', [Object.assign({}, SONDAGE_NEUF, { id: 'zz' })]),
  S('fidelisation:sondage:ecrire', 'lecture seule', [SONDAGE_NEUF], { droits: ['loyalty'] }),
  S('fidelisation:sondage', 'le détail', ['surv_0001_aaaaaa']),
  S('fidelisation:sondage', 'introuvable', ['zz']),
  S('fidelisation:supprimerSondage', 'et ses réponses', ['surv_0001_aaaaaa'], { serveur: OK, attente: 300 }),
  S('fidelisation:supprimerInvite', 'une invitation', ['inv_2'], { serveur: OK, attente: 300 }),
  S('fidelisation:viderInvites', 'toutes', [], { serveur: OK, attente: 300 }),
  S('fidelisation:notification', 'courriel', [' alertes@example.com '], { serveur: OK }),
  S('fidelisation:notification', 'courriel invalide', ['alertes@']),
  S('fidelisation:notification', 'vidé', [''], { serveur: OK }),
  // ── points ──
  S('fidelisation:points', 'réglages et soldes', []),
  S('fidelisation:points', 'réglages par défaut', [], { base: Object.assign({}, BASE, { elg_loyalty_pts: null }) }),
  S('fidelisation:points:ecrire', 'enregistrés au serveur', [{ actif: 1, ptsParDollar: '1,5', valeurPoint: '0.02', plafondPct: 30, minPoints: '50.7', avisActif: false, avisPts: 0, avisPhotoPts: 0 }], { serveur: [T('set_config', { ok: true })] }),
  S('fidelisation:points:ecrire', 'ancienne fenêtre : les avis gardés', [{ actif: true, ptsParDollar: 1, valeurPoint: 0.01, plafondPct: 50, minPoints: 0 }], { serveur: [T('set_config', { ok: true })] }),
  S('fidelisation:points:ecrire', 'valeur du point nulle', [{ actif: true, ptsParDollar: 1, valeurPoint: 0, plafondPct: 50 }]),
  S('fidelisation:points:ecrire', 'plafond à 120 %', [{ actif: true, ptsParDollar: 1, valeurPoint: 0.01, plafondPct: 120 }]),
  S('fidelisation:points:ecrire', 'refus du serveur', [{ actif: true, ptsParDollar: 1, valeurPoint: 0.01, plafondPct: 50 }], { horloge: HF, serveur: [T('set_config', { error: 'droit_insuffisant' }, 403)] }),
  S('fidelisation:points:ajuster', 'le serveur tranche, le solde suit', ['u1', '-40', ' geste commercial '], { serveur: [T('points_ajuster', { ok: true, solde: 300 })] }),
  S('fidelisation:points:ajuster', 'sans motif', ['u1', 10, ' ']),
  S('fidelisation:points:ajuster', 'refus du serveur', ['u1', 10, 'x'], { serveur: [T('points_ajuster', { error: 'solde_negatif' }, 409)] }),
  S('fidelisation:points:ajuster', 'lecture seule', ['u1', 10, 'x'], { droits: ['loyalty'] }),
  // ── ambassadrices ──
  S('fidelisation:amb:donnees', 'le bilan', [], { serveur: [T('ambassadrices_bilan', AMB)] }),
  S('fidelisation:amb:donnees', 'session échue', [], { serveur: [T('ambassadrices_bilan', { error: 'x' }, 401)] }),
  S('fidelisation:amb:reglages', 'enregistrés', [{ actif: true, titre: ' Ambassadrices ', rabaisClientPct: '15', type: 'fixe', valeur: '25', delaiJours: 30 }],
    { serveur: [T('ambassadrices_admin', { ok: true, cfg: AMB.cfg }), T('ambassadrices_bilan', AMB)] }),
  S('fidelisation:amb:reglages', 'rabais hors bornes', [{ titre: 'x', rabaisClientPct: 95, valeur: 1, delaiJours: 1 }]),
  S('fidelisation:amb:ecrire', 'ajoutée', [{ nom: 'Zoé', courriel: 'zoe@example.com', code: ' zoe10 ' }], { serveur: [T('ambassadrices_admin', { ok: true, id: 'a2', userId: '' }), T('ambassadrices_bilan', AMB)] }),
  S('fidelisation:amb:demande', 'acceptée', ['d1', 'acceptee'], { serveur: [T('ambassadrices_admin', { ok: true }), T('ambassadrices_bilan', AMB)] }),
  S('fidelisation:amb:verser', 'pas lancé', [], { serveur: [T('ambassadrices_bilan', { error: 'pas_lance' }, 409)] }),
  S('fidelisation:amb:verser', 'versé', [], { serveur: [T('ambassadrices_bilan', { ok: true, verse: [{ id: 'a1' }], sautees: [] }, 200, { si: { mode: 'verser' } }), T('ambassadrices_bilan', AMB)] }),
  // ── parrainage et paliers ──
  S('fidelisation:par:donnees', 'le bilan', [], { serveur: [T('parrainage_admin', PAR)] }),
  S('fidelisation:par:reglages', 'enregistrés', [{ actif: true, montantAmie: '15', montantMarraine: 10, minimumCommande: '60', delaiJours: 30 }], { serveur: [T('set_config', { ok: true }), T('parrainage_admin', PAR)] }),
  S('fidelisation:par:verser', 'rôle insuffisant', [], { serveur: [T('parrainage_admin', { error: 'role' }, 403)] }),
  S('fidelisation:pal:donnees', 'réglages et accès anticipés', []),
  S('fidelisation:pal:reglages', 'enregistrés', [{ actif: true, anticipeHeures: '48', paliers: [{ nom: 'Or', seuil: '500', avantages: { livraisonGratuite: true, bonusPointsPct: '10' } }, { nom: 'Argent', seuil: 200 }] }],
    { serveur: [T('set_config', { ok: true })] }),
  S('fidelisation:pal:reglages', 'deux paliers au même seuil', [{ paliers: [{ nom: 'A', seuil: 100 }, { nom: 'B', seuil: '100' }] }]),
  S('fidelisation:pal:reglages', 'aucun palier', [{ paliers: [] }]),
];
