'use strict';
/* Scénarios de parité — petits gestes (étape 8.3) : la boîte de réception du contact (« lu » en UN appel, pour les
   messages affichés seulement), les notes de version, le réassort prévu (le volet ancré), l'impression d'un état de
   compte (l'effet d'impression), ouvrir la maintenance, un volet de l'assistante, un module de configuration. ⚠ La relecture de la liste (syncAndReconcileList) est celle de la coquille au moteur
   (effet relireListe, sans réponse au banc) : la page la fait à vide aussi (pageCode), pour comparer le reste. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const H = Date.UTC(2026, 10, 20, 15);
const MSGS = [{ id: 'cs1', name: 'Léa', email: 'lea@exemple.ca', subject: 'Taille', message: 'Bonjour', status: 'new', createdAt: '2026-11-19T10:00:00.000Z' },
  { id: 'cs2', name: 'Paul', email: 'paul@exemple.ca', subject: 'Retour', message: 'Merci', status: 'read', createdAt: '2026-11-18T10:00:00.000Z' }];
const BASE = { elg_contact_submissions: MSGS, elg_users: [{ id: 'u1', firstName: 'Léa', lastName: 'Tremblay', email: 'lea@exemple.ca', role: 'customer' }] };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const A_VIDE = 'if(typeof TursoDB!=="undefined")TursoDB.syncAndReconcileList=async function(){};return await SzPont.executer(S.op, ...S.args)';
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, effets: true, attente: 300 }, extra || {});

module.exports = [
  S('pages:inbox', 'les messages (les non lus marqués en un appel)', [], { pageCode: A_VIDE, serveur: [{ fichier: 'turso-proxy.php', op: 'marketing', json: { ok: true } }, OK] }),
  S('pages:inbox', 'aucun message', [], { pageCode: A_VIDE, base: {} }),
  S('pages:inbox', 'sans droit', [], { pageCode: A_VIDE, droits: ['orders'] }),
  S('notes:lire', 'les notes de version', []),
  S('notes:lire', 'sans session', [], { session: null }),
  S('prevision:reappro', 'le volet du réassort', []),
  S('prevision:reappro', 'le volet refusé', [], { dockRefus: true }),
  S('etat:imprimer', 'l’état de compte d’une cliente', ['u1'], { pageCode: 'Billing.printStatement=async function(){};return await SzPont.executer(S.op, ...S.args)' }),
  S('etat:imprimer', 'sans droit', ['u1'], { droits: ['products'] }),
  // ouvrir : la fenêtre de maintenance, un volet de l'assistante, un module de configuration
  S('maintenance:ouvrir', 'la fenêtre de maintenance (la coquille ne l’offre pas au banc)', []),
  S('assistante:ouvrir', 'l’inventaire', ['inventaire']),
  S('assistante:ouvrir', 'une cible inconnue', ['zz']),
  S('assistante:ouvrir', 'sans droit', ['inventaire'], { droits: ['reviews'] }),
  S('assistante:ouvrir', 'le volet refusé', ['commandes'], { dockRefus: true }),
  S('config:ouvrir', 'l’infolettre', ['config-infolettre']),
  S('config:ouvrir', 'un module inconnu', ['config-zz']),
];
