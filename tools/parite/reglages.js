'use strict';
/* Scénarios de parité — les réglages encore liés à la page (étape 8.3) : la téléphonie (lire — l'origine de la page dans
   les adresses des webhooks, aucun secret ne ressort —, écrire, bloquer et débloquer un numéro) et le mode lancement
   (l'état réel du serveur, launch_toggle.php ; basculer). ⚠ AUCUN SECRET : la configuration du standard n'a que les
   booléens « configuré » ; rien ne joint Twilio, seul le faux serveur répond. */
const SESSION = { token: 'jeton-banc', staffId: 's1', id: 's1', firstName: 'Bobby', lastName: 'Banc', expiresAt: 9999999999999 };
const STAFF = { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' };
const T = (op, json, status) => ({ fichier: 'turso-proxy.php', op, json, status });
const L = (json, status) => ({ fichier: 'launch_toggle.php', json, status });
const H = Date.UTC(2026, 10, 20, 15);
const TEL = { enabled: true, twilioNumber: '+15145550100', langMode: 'fr', hasAccountSid: true, hasAuthToken: true, bloques: [{ numero: '+15145550199', note: 'pourriel' }],
  greeting: { fr: 'Bonjour', en: 'Hello' }, menu: [{ digit: '1', label: 'Ventes', action: 'forward', number: '+15145550111' }], forward: { numbers: ['+15145550111'] } };
const BASE = { elg_phone_cfg: TEL, elg_launched: '0' };
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: SESSION, staff: STAFF, base: BASE, serveur: [OK], horloge: H, graine: 31, effets: true, attente: 200 }, extra || {});
const RL = { droits: ['config-comms', 'config-system'] };
// l'accueil : le vrai index.html (celui que la page a chargé) — les saisons de départ y sont définies
const INDEX = { 'index.html': 'data:text/html;base64,' + require('fs').readFileSync(require('path').resolve(__dirname, '..', '..', '..', 'Sandriza', 'index.html')).toString('base64') };
const BLOCS = [{ id: 'hero', label: 'Bannière', order: 1, visible: true, content: { slides: [{ title: 'Bonjour', titleEN: 'Hello' }] } },
  { id: 'featured', label: 'Vedettes', order: 2, visible: true, content: { title: 'Nos coups de cœur' } }];
const BA = Object.assign({}, BASE, { elg_hp_blocks_v2: BLOCS });
const A = (op, nom, args, extra) => S(op, nom, args, Object.assign({ base: BA, fichiers: INDEX, observer: ['elg_hp_blocks_v2'], attente: 600 }, extra || {}));
const RA = { droits: ['config-appearance'] };

module.exports = [
  // ── la téléphonie ──
  S('config:telephonie:donnees', 'la configuration (webhooks à l’origine du site, aucun secret)', []),
  S('config:telephonie:donnees', 'sans droit', [], { droits: ['orders'] }),
  S('config:telephonie:donnees', 'rien d’enregistré', [], { base: {} }),
  S('config:telephonie:ecrire', 'un accueil et un menu', [{ enabled: true, langMode: 'bi', greeting: { fr: '  Bienvenue chez nous  ', en: 'Welcome' },
    menu: [{ digit: '2', label: 'Service', action: 'message', message: { fr: 'Laissez un message' } }] }], { serveur: [T('phone_save', { ok: true }), OK] }),
  S('config:telephonie:ecrire', 'en lecture seule', [{ enabled: false }], RL),
  S('config:telephonie:ecrire', 'le serveur refuse', [{ enabled: true }], { serveur: [T('phone_save', { error: 'droit_insuffisant' }, 403), OK] }),
  S('config:telephonie:bloquer', 'un numéro', ['+1 514 555-0177', 'insistant'], { serveur: [T('phone_bloquer', { ok: true, bloques: [{ numero: '+15145550177', note: 'insistant' }] }), OK] }),
  S('config:telephonie:bloquer', 'en lecture seule', ['+15145550177'], RL),
  S('config:telephonie:debloquer', 'un numéro', ['+15145550199'], { serveur: [T('phone_debloquer', { ok: true, bloques: [] }), OK] }),
  S('config:telephonie:debloquer', 'sans droit', ['+15145550199'], { droits: ['orders'] }),
  // ── le mode lancement ──
  S('config:lancement:donnees', 'l’état du serveur (prélancement)', [], { serveur: [L({ ok: true, launched: false, source: 'flag', msg: '' }), OK] }),
  S('config:lancement:donnees', 'le serveur ne répond pas', [], { serveur: [L({ ok: false, msg: 'Accès refusé' }, 403), OK] }),
  S('config:lancement:donnees', 'sans droit', [], { droits: ['orders'] }),
  S('config:lancement:basculer', 'lancer', ['launch'], { serveur: [L({ ok: true, launched: true, msg: 'Site lancé' }), OK] }),
  S('config:lancement:basculer', 'une action inconnue', ['zz']),
  S('config:lancement:basculer', 'en lecture seule', ['launch'], RL),
  // ── les automatisations (jetons des tâches : en mémoire seulement — absents au banc des deux côtés, adresses vides) ──
  S('config:automations:donnees', 'les tâches, le courriel de repli', [], { base: Object.assign({}, BASE, { elg_notify_email: 'avis@exemple.ca' }) }),
  S('config:automations:donnees', 'sans droit', [], { droits: ['orders'] }),
  S('config:automations:email', 'le destinataire des statistiques', [{ key: 'stats', email: '  gerance@exemple.ca ' }], { observer: ['elg_stats_notify_email'] }),
  S('config:automations:email', 'en lecture seule', [{ key: 'stats', email: 'x@exemple.ca' }], RL),
  S('config:automations:email', 'une tâche sans destinataire unique', [{ key: 'keepalive', email: 'x@exemple.ca' }]),
  S('config:automations:email', 'le serveur refuse', [{ key: 'stats', email: 'x@exemple.ca' }], { observer: ['elg_stats_notify_email'], serveur: [T('set_config', { error: 'droit_insuffisant' }, 403), OK] }),
  S('config:automations:stats', 'les métriques choisies', [{ ventes: true, visites: false }], { observer: ['elg_stats_metrics'] }),
  S('config:automations:stats', 'en lecture seule', [{ ventes: true }], RL),
  // ── l'accueil (blocs ; bannières des saisons : valeurs de départ d'index.html) ──
  A('config:accueil:donnees', 'les blocs et les saisons de départ', []),
  A('config:accueil:donnees', 'sans droit', [], { droits: ['orders'] }),
  A('config:accueil:ecrire', 'réordonner, masquer, un titre à traduire', [[{ id: 'featured', order: 1, visible: false, content: { title: 'Nouveautés' } }, { id: 'hero', order: 2 }]],
    { serveur: [T('config_cas', { ok: true }), OK] }),
  A('config:accueil:ecrire', 'en lecture seule', [[{ id: 'hero', visible: false }]], RA),
  A('config:accueil:ecrire', 'devancée ailleurs', [[{ id: 'hero', visible: false }]],
    { serveur: [T('config_cas', { error: 'config_stale', current: BLOCS.concat([{ id: 'faq', label: 'FAQ', order: 3, visible: true, content: {} }]) }, 409), OK] }),
  A('config:accueil:reinit', 'les blocs par défaut', [], { serveur: [T('config_cas', { ok: true }), OK] }),
  A('config:accueil:reinit', 'en lecture seule', [], RA),
];
