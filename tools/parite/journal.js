'use strict';
/* Scénarios de parité — les journaux du personnel (étape 6) : les accès, les impressions, les automatismes, les
   recherches sans résultat, les erreurs JavaScript (vues, purgées), la recherche, les purges, l'affichage des
   statistiques (préférence du profil), les verrous (administrateur général seulement ; le serveur décide), les SMS et
   les appels (lus au serveur — aucun identifiant Twilio ici), les exports (téléchargés par la page). */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const SUPER = Object.assign({}, STAFF, { role: 'superadmin' });
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const TW = (action, json, status) => ({ fichier: 'twilio-api.php', action, json, status });
const H = Date.UTC(2026, 10, 20, 15);
const J = (n) => new Date(H - n * 86400000).toISOString();
const USERS = [
  { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin', active: true, adminPrefs: { journaux_stats_hidden: false } },
  { id: 's2', firstName: 'Julie', lastName: 'Côté', email: 'julie@exemple.ca', role: 'staff', active: true }];
const LOGS = [
  { ts: J(0.1), type: 'login', staffId: 's2', email: 'julie@exemple.ca', ip: '10.0.0.2', cc: 'CA', country: 'Canada', city: 'Montréal', action: 'Connexion' },
  { ts: J(1), type: 'action', staffId: 's1', action: 'Produit modifié : Robe Alizé' },
  { ts: J(2), type: 'automation', section: 'Relances', action: '3 courriels envoyés' },
  { ts: J(200), type: 'login', staffId: 's1', action: 'Vieille connexion' }];
const IMPRESSIONS = [
  { at: H - 7200000, kind: 'zz', label: 'Facture F-1001', qty: 1, ok: false, note: 'Papier' },
  { at: H - 3600000, kind: 'etiquette', label: 'Robe Alizé S', size: '2x1', dpi: 203, qty: 2, printer: 'Zebra', via: 'agent', who: 'Julie', poste: 'Caisse', ok: true }];
const ERREURS = [
  { id: 'je_1', message: 'TypeError: x is undefined', count: 3, lastAt: J(0.2), route: '#shop', vu: false },
  { id: 'je_2', message: 'Script error.', count: 40, lastAt: J(10), vu: true }];
const BASE = { elg_staff_users: USERS, elg_audit_logs: LOGS, elg_print_log: IMPRESSIONS, elg_js_errors: ERREURS,
  elg_search_misses: [{ q: 'robe verte', count: 4, lastAt: J(1) }] };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
// staff.js juge la personne d'après SA session (rôle, permissions) : la session suit les droits et la personne du scénario.
const TOUS = ['staff', 'staff:view', 'staff:edit'];
const S = (op, nom, args, extra) => {
  const x = extra || {}, st = x.staff || STAFF;
  const session = Object.assign({}, SESSION, { role: st.role, permissions: x.droits || TOUS });
  return Object.assign({ nom, op, args, session, staff: STAFF, base: BASE, serveur: [OK], horloge: H, effets: true, droits: TOUS }, x);
};
const LIRE = ['staff'];

module.exports = [
  S('journal:donnees', 'les journaux', []),
  S('journal:donnees', 'sans droit', [], { droits: ['orders'] }),
  S('journal:recherche', 'Julie', ['julie']),
  S('journal:recherche', 'trop court', ['j']),
  S('journal:jsErreursVues', 'une erreur vue', [['je_1']]),
  S('journal:jsErreursVues', 'toutes vues', []),
  S('journal:jsErreursVues', 'en lecture seule', [['je_1']], { droits: LIRE }),
  S('journal:jsErreursPurger', 'purgées', []),
  S('journal:purger:acces', 'la rétention appliquée', []),
  S('journal:purger:prints', 'les impressions', []),
  S('journal:purger:auto', 'les automatismes', []),
  S('journal:stats', 'statistiques masquées (préférence du profil, envoyée au serveur)', [true], { attente: 300 }),
  S('journal:verrous', 'réservé à l’administrateur général', []),
  S('journal:verrous', 'les verrous', [], { staff: SUPER, serveur: [T('lock_admin', { locks: [{ scope: 'orders', id: 'o1', who: 's2', whoName: 'Julie', at: H - 60000 }] }), OK] }),
  S('journal:deverrouiller', 'réservé à l’administrateur général', ['orders', 'o1']),
  S('journal:deverrouiller', 'un verrou levé', ['orders', 'o1'], { staff: SUPER }),
  S('journal:deverrouiller:tout', 'le serveur refuse', [], { staff: SUPER, serveur: [T('lock_admin', { error: 'interdit' }, 403), OK] }),
  S('journal:sms', 'les SMS', [], { serveur: [TW('sms', { sms: [{ sid: 'SM1', to: '+15145550101', body: 'Votre colis est parti', at: J(1) }] }), OK] }),
  S('journal:sms', 'le relais refuse', [], { serveur: [TW('sms', { error: 'non configuré' }, 500), OK] }),
  S('journal:appels', 'les appels de 30 jours', [30], { serveur: [TW('calllog', { days: 30, calls: [{ sid: 'CA1', from: '+15145550101', duration: 42 }], tronque: false }), OK] }),
  S('journal:appels', 'une période trop longue (bornée à un an)', [900], { serveur: [TW('calllog', { calls: [] }), OK] }),
  S('journal:appels', 'sans droit', [30], { droits: ['orders'] }),
  S('journal:export:acces', 'sans droit', [], { droits: ['orders'] }),
];
