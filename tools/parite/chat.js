'use strict';
/* Scénarios de parité — le chat en ligne (étape 5) : la liste (relue au serveur ; repli sur la copie locale), lire,
   répondre (vide, fermée ailleurs, prise par, refus du serveur), changer l'état (refus « fermée ailleurs »), supprimer,
   la configuration du chat (courriel mal écrit, conflit de version), de son assistante IA, et sa photo.
   ⚠ Aucune clé d'IA dans ces données ; la photo n'est éprouvée que par ses refus (rien n'est déposé). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const MK = (action, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op: 'mk', action, json, status }, extra || {});
const H = Date.UTC(2026, 10, 20, 15);
const IL = (min) => new Date(H - min * 60000).toISOString();
const C1 = { id: 'cs_1', visitorName: 'Léa', visitorEmail: 'lea@exemple.ca', status: 'pending', createdAt: IL(30), lastMessageAt: IL(5),
  messages: [{ id: 'm1', text: 'Bonjour, avez-vous la robe en M ?', sender: 'visitor', ts: IL(30) }] };
const C2 = { id: 'cs_2', visitorName: 'Noé', status: 'open', assignedTo: 'Julie', createdAt: IL(120), lastMessageAt: IL(60),
  messages: [{ id: 'm1', text: 'Livraison ?', sender: 'visitor', ts: IL(120) }, { id: 'm2', text: 'Trois jours.', sender: 'agent', ts: IL(110) }] };
const C3 = { id: 'cs_3', visitorName: 'Zoé', visitorPhone: '514-555-0101', preferredContact: 'phone', offline: true, status: 'pending', createdAt: IL(60 * 30),
  messages: [{ id: 'm1', text: 'Rappelez-moi', sender: 'visitor', ts: IL(60 * 30) }], satisfaction: { score: false, comment: 'Personne', ts: H - 3600000 } };
const VIEILLE = { id: 'cs_9', visitorName: 'Ancienne', status: 'closed', createdAt: new Date(H - 40 * 86400000).toISOString(), messages: [] };
const CFG = { enabled: true, online: false, rotateNames: false, agentName: 'Sandra', agentAvatar: '', notifEmail: 'avis@exemple.ca',
  ai: { enabled: false, inclProducts: true, rules: 'Toujours vouvoyer.' } };
const BASE = { elg_chat_sessions: [C1, C2, C3, VIEILLE], elg_chat_cfg: CFG, elg_chat_ratings: [{ name: 'Mia', score: true, comment: 'Merci', ts: H - 86400000 }] };
const LISTE = MK('chat_liste', { conversations: [C1, Object.assign({}, C2, { status: 'closed' }), VIEILLE], total: 3, enAttente: 1, page: 0, taille: 200,
  conservation: { texte: 'Conservées 24 h (30 jours si on attend une réponse).', dernierPassage: IL(10) } });
const LIRE = (c) => MK('chat_lire', { conversation: c });
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, effets: true }, extra || {});
const LECT = ['chat'];

module.exports = [
  S('chat:liste', 'sans droit', [], { droits: ['orders'] }),
  S('chat:liste', 'relue au serveur', [{ page: 0, filtre: 'attente' }], { serveur: [LISTE, OK] }),
  S('chat:liste', 'le serveur ne répond pas : la copie locale', [], { serveur: [MK('chat_liste', { error: 'panne' }, 500), OK] }),
  S('chat:lire', 'relue au serveur', ['cs_2'], { serveur: [LIRE(Object.assign({}, C2, { messages: C2.messages.concat([{ id: 'm3', text: 'Merci !', sender: 'visitor', ts: IL(1) }]) })), OK] }),
  S('chat:lire', 'le serveur ne la connaît pas : la copie locale', ['cs_3'], { serveur: [MK('chat_lire', { error: 'introuvable' }, 404), OK] }),
  S('chat:lire', 'introuvable', ['zz'], { serveur: [MK('chat_lire', { error: 'introuvable' }, 404), OK] }),
  S('chat:repondre', 'réponse envoyée (et prise)', ['cs_1', '  Oui, en M et en L.  '], { serveur: [LIRE(C1), OK] }),
  S('chat:repondre', 'déjà prise par une collègue', ['cs_2', 'Bonne journée'], { serveur: [LIRE(C2), OK] }),
  S('chat:repondre', 'réponse vide', ['cs_1', '   ']),
  S('chat:repondre', 'fermée depuis un autre poste', ['cs_1', 'Allô'], { serveur: [LIRE(Object.assign({}, C1, { status: 'closed' })), OK] }),
  S('chat:repondre', 'lecture seule', ['cs_1', 'Allô'], { droits: LECT }),
  S('chat:repondre', 'le serveur refuse la réponse', ['cs_1', 'Allô'], { horloge: H + 3600000, serveur: [LIRE(C1), { fichier: 'turso-proxy.php', op: 'config_list_upsert', json: { error: 'droit_insuffisant' }, status: 403 }, OK] }),
  S('chat:statut', 'fermée', ['cs_2', 'closed'], { serveur: [MK('chat_statut', {}), OK] }),
  S('chat:statut', 'déjà fermée ailleurs', ['cs_1', 'open'], { serveur: [MK('chat_statut', { error: 'conversation_fermee' }, 409), OK] }),
  S('chat:statut', 'refus du serveur', ['cs_1', 'open'], { serveur: [MK('chat_statut', { error: 'panne' }, 500), OK] }),
  S('chat:statut', 'état inconnu', ['cs_1', 'zz']),
  S('chat:supprimer', 'supprimée', ['cs_3']),
  S('chat:supprimer', 'introuvable', ['zz']),
  S('chat:cfg:donnees', 'la configuration (aucune clé ne ressort)', []),
  S('chat:cfg:donnees', 'lecture seule', [], { droits: LECT }),
  S('chat:cfg:ecrire', 'en ligne, nouveau nom', [{ enLigne: true, nomAgent: '  Sandra B.  ', courrielAvis: '' }], { serveur: [MK('cfg_cas', {}), OK] }),
  S('chat:cfg:ecrire', 'courriel mal écrit', [{ courrielAvis: 'avis@exemple' }]),
  S('chat:cfg:ecrire', 'modifiée depuis un autre poste', [{ actif: false }], { serveur: [MK('cfg_cas', { error: 'config_stale', actuel: Object.assign({}, CFG, { online: true }) }, 409), OK] }),
  S('chat:cfg:ecrire', 'lecture seule', [{ actif: false }], { droits: LECT }),
  S('chat:cfg:ia', 'l’assistante activée', [{ active: true, regles: 'Toujours vouvoyer. Jamais de rabais.', transfert: '  Une personne vous répondra.  ' }], { serveur: [MK('cfg_cas', {}), OK] }),
  S('chat:cfg:photo', 'pas une image', ['https://exemple.ca/photo.jpg']),
  S('chat:cfg:photo', 'trop lourde', ['data:image/png;base64,' + 'A'.repeat(1200001)]),
  S('chat:cfg:photo', 'lecture seule', ['data:image/png;base64,AAAA'], { droits: LECT }),
];
