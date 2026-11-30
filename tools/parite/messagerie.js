'use strict';
/* Scénarios de parité — la messagerie des clients (étape 5) : la liste par pile, les billets répondus trop vieux
   (purgés), la lecture, la réponse (vide, introuvable, déjà répondue ailleurs — aucun second courriel —, refus du
   serveur), la suppression (attendue du serveur), la durée de conservation (bornes, droit, refus du serveur).
   ⚠ Aucune clé Resend dans ces données : le courriel n'est jamais envoyé (le verdict le dit). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const MK = (action, json, status) => ({ fichier: 'turso-proxy.php', op: 'mk', action, json, status });
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const HF = Date.UTC(2027, 0, 5, 12);
const J = (n) => new Date(H - n * 86400000).toISOString();
const BILLETS = [
  { id: 'tk_1', orderNumber: 'SZ-1001', customerName: 'Léa Tremblay', customerEmail: 'lea@exemple.ca', reason: 'Taille', message: 'La robe est trop grande.', status: 'pending', createdAt: J(2) },
  { id: 'tk_2', orderNumber: 'SZ-1002', customerName: 'Noé Gagnon', customerEmail: 'noe@exemple.ca', reason: 'Livraison', message: 'Où est mon colis ?', status: 'answered', adminReply: 'En route.', repliedAt: J(5), createdAt: J(6) },
  { id: 'tk_3', orderNumber: 'SZ-0900', customerName: 'Zoé Roy', reason: 'Autre', message: 'Merci', status: 'answered', adminReply: 'Avec plaisir', repliedAt: J(400), createdAt: J(401) },
  { id: 'tk_4', customerName: '', customerEmail: 'x@exemple.ca', reason: 'Retour', message: 'Remboursement ?', status: 'pending', createdAt: J(1) }];
const BASE = { elg_support_tickets: BILLETS, elg_support_cfg: JSON.stringify({ retentionMonths: 12 }) };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, effets: true }, extra || {});
const TOUS = ['support-mgmt', 'support-mgmt:edit', 'support-mgmt:delete', 'config-comms:edit'];

module.exports = [
  S('messagerie:liste', 'sans droit', [{}], { droits: ['orders'] }),
  S('messagerie:liste', 'en attente (le trop vieux répondu est purgé)', [{}]),
  S('messagerie:liste', 'les répondus', [{ onglet: 'answered' }]),
  S('messagerie:liste', 'tous, sans droit de configuration', [{ onglet: 'all' }], { droits: ['support-mgmt'] }),
  S('messagerie:lire', 'un billet', ['tk_2']),
  S('messagerie:lire', 'introuvable', ['zz']),
  S('messagerie:repondre', 'répondu (aucun courriel sans clé)', ['tk_1', '  Nous vous envoyons une taille plus petite.  '],
    { serveur: [MK('billet_repondre', { billet: Object.assign({}, BILLETS[0], { status: 'answered', adminReply: 'Nous vous envoyons une taille plus petite.', repliedAt: '2026-11-20T14:59:58.000Z', reponduPar: 'serveur' }) }), OK] }),
  S('messagerie:repondre', 'le serveur répond sans billet', ['tk_4', 'Oui, sous 5 jours.'], { serveur: [MK('billet_repondre', {}), OK] }),
  S('messagerie:repondre', 'réponse vide', ['tk_1', '   ']),
  S('messagerie:repondre', 'introuvable', ['zz', 'Allô']),
  S('messagerie:repondre', 'déjà répondu ailleurs', ['tk_1', 'Allô'],
    { serveur: [MK('billet_repondre', { error: 'deja_repondu', actuel: Object.assign({}, BILLETS[0], { status: 'answered', adminReply: 'Réglé', repliedAt: '2026-11-20T14:30:00.000Z' }) }, 409), OK] }),
  S('messagerie:repondre', 'le serveur refuse', ['tk_1', 'Allô'], { serveur: [MK('billet_repondre', { error: 'panne' }, 500), OK] }),
  S('messagerie:repondre', 'sans le droit de répondre', ['tk_1', 'Allô'], { droits: ['support-mgmt'] }),
  S('messagerie:supprimer', 'supprimé', ['tk_2']),
  S('messagerie:supprimer', 'introuvable', ['zz']),
  S('messagerie:supprimer', 'le serveur refuse', ['tk_2'], { horloge: HF, serveur: [T('config_entree', { error: 'droit_insuffisant' }, 403), T('config_list_remove', { error: 'droit_insuffisant' }, 403), OK] }),
  S('messagerie:supprimer', 'sans le droit de supprimer', ['tk_2'], { droits: ['support-mgmt', 'support-mgmt:edit'] }),
  S('messagerie:retention', 'six mois', [6]),
  S('messagerie:retention', 'hors bornes', [200]),
  S('messagerie:retention', 'pas un nombre', ['abc']),
  S('messagerie:retention', 'sans droit de configuration', [6], { droits: ['support-mgmt'] }),
  S('messagerie:retention', 'le serveur refuse : la durée revient', [3], { horloge: HF + 60000, serveur: [T('set_config', { error: 'droit_insuffisant' }, 403), OK] }),
  S('messagerie:retention', 'le serveur est en panne : la durée revient', [4], { horloge: HF + 120000, serveur: [T('set_config', { error: 'panne' }, 500), OK] }),
];
void TOUS;
