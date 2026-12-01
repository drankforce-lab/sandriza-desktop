'use strict';
/* Scénarios de parité — la connexion du personnel (étape 8.2), SANS session : la page (pont.js connexion*) et le moteur
   (domaines/connexion.js) devant le MÊME faux serveur. Mots de passe et jetons FACTICES ; aucune vraie session n'est
   ouverte. La clé d'identification (WebAuthn) n'est éprouvée que par ses refus (le banc n'a pas d'authentificateur).
   Ce qui est comparé : la réponse rendue à la fenêtre, les requêtes, et les clés posées au poste (session, nom retenu,
   personnel). Horloge : le 20 novembre 2026. */
const H = Date.UTC(2026, 10, 20, 15);
const T = (op, json, status, extra) => Object.assign({ fichier: 'turso-proxy.php', op, json, status }, extra || {});
const BOBBY = { id: 's1', username: 'bobby', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin', active: true,
  mfaEnabled: false, mfaExempt: true, createdAt: '2026-01-01T00:00:00.000Z', passwordChangedAt: '2026-11-01T00:00:00.000Z' };
const ZOE = Object.assign({}, BOBBY, { id: 's2', username: 'zoe', firstName: 'Zoé', mfaEnabled: true, mfaExempt: false, mfaSecret: 'x' });
const INACTIF = Object.assign({}, BOBBY, { id: 's3', username: 'inactif', active: false });
const CHANGER = Object.assign({}, BOBBY, { id: 's4', username: 'nouveau', mustChangePassword: true });
const PERSONNEL = [BOBBY, ZOE, INACTIF, CHANGER];
const VERIF = (staffId) => T('staff_verify_password', { ok: true, staffId, token: 'jeton-' + staffId });
const FULL = T('staff_fetch_full', { ok: true, staff: PERSONNEL });
const OK = { fichier: 'turso-proxy.php', json: { ok: true } };
const OBS = ['elg_staff_session', 'elg_staff_remember_user', 'elg_staff_users', 'elg_staff_last_seen'];
// une session ouverte (Bobby), pour les gestes de la session
const SESSIONO = { session: { token: 'jeton-s1', id: 's1', role: 'admin', email: 'banc@exemple.ca', firstName: 'Bobby', lastName: 'Banc', permissions: ['dashboard:view'], expiresAt: 9999999999999 },
  staff: { id: 's1', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin' }, base: { elg_staff_users: [{ id: 's1', username: 'bobby', firstName: 'Bobby', lastName: 'Banc', email: 'banc@exemple.ca', role: 'admin', active: true }] } };
const S = (op, nom, args, extra) => Object.assign({ nom, op, args, session: null, staff: null, droits: [], base: {}, observer: OBS,
  serveur: [OK], horloge: H, graine: 67, effets: true, attente: 300 }, extra || {});

module.exports = [
  S('connexion:contexte', 'rien de retenu', []),
  S('connexion:contexte', 'un nom retenu, le thème et la marque', [], { base: { elg_staff_remember_user: 'bobby', elg_brand_name: 'SANDRIZA', elg_login_theme: JSON.stringify({ bgFrom: '#000000', titleColor: '#ffffff' }) } }),
  S('connexion:entrer', 'champs vides', ['', '']),
  S('connexion:entrer', 'mot de passe refusé', ['bobby', 'faux-mdp-banc', true], { serveur: [T('staff_verify_password', { ok: false }), OK] }),
  S('connexion:entrer', 'le serveur est injoignable', ['bobby', 'faux-mdp-banc', false], { serveur: [T('staff_verify_password', { error: 'panne' }, 500), OK] }),
  S('connexion:entrer', 'compte désactivé', ['inactif', 'faux-mdp-banc', false], { serveur: [VERIF('s3'), FULL, OK] }),
  S('connexion:entrer', 'mot de passe à changer', ['nouveau', 'faux-mdp-banc', false], { serveur: [VERIF('s4'), FULL, OK] }),
  S('connexion:entrer', 'code de vérification demandé', ['zoe', 'faux-mdp-banc', false], { serveur: [VERIF('s2'), FULL, OK] }),
  S('connexion:entrer', 'il entre : session posée et activée', ['bobby', 'faux-mdp-banc', true], { serveur: [VERIF('s1'), FULL, T('session_activate', { ok: true }), OK] }),
  S('connexion:mfa', 'sans code en attente', ['123456']),
  S('connexion:mfaAbandon', 'abandon sans rien en attente', []),
  S('connexion:mdpDonnees', 'sans changement en attente', []),
  S('connexion:questionsDonnees', 'sans parcours en attente', []),
  S('connexion:cleEntrer', 'clé sans nom', ['', false]),
  S('connexion:maintenance', 'l’état de la maintenance', [], { serveur: [T('maintenance_etat', { ok: true, actif: false }), OK] }),
  S('connexion:nip', 'NIP vide', ['']),
  // la session ouverte : l'activité notée, rester connecté, fermer maintenant (session révoquée au serveur)
  S('session:activite', 'sans session', []),
  S('session:activite', 'l’activité notée', [], SESSIONO),
  S('session:rester', 'rester connecté', [], SESSIONO),
  S('session:fermer', 'sans session', []),
  S('session:fermer', 'fermer maintenant : session révoquée', [], Object.assign({}, SESSIONO, { serveur: [T('session_revoke', { ok: true }), OK] })),
];
