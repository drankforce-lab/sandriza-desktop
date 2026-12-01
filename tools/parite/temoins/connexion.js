'use strict';
/* Les témoins de la connexion native : chaque faute DOIT faire rougir le banc connexion. Le cœur est GÉNÉRÉ
   (connexion-coeur.js) ; ce que le domaine fournit à la place du navigateur est dans domaines/connexion.js. */
const K = 'src/moteur/connexion-coeur.js', D = 'src/moteur/domaines/connexion.js';
module.exports = [
  { ops: 'connexion:entrer', nom: 'compte désactivé laissé entrer', fichier: K, de: "if (!staff.active) { _clearPendingToken(); await addLog('login_fail', 'Compte désactivé', { identifier, staffId: staff.id }); return { ok: false, error: 'Ce compte est désactivé.' }; }", a: '' },
  { ops: 'connexion:entrer', nom: 'échec non compté', fichier: K, de: 'if (!verify.ok) { RateLimit.registerFailure(_RL_NS, rlId);', a: 'if (!verify.ok) {' },
  { ops: 'connexion:entrer', nom: 'code de vérification sauté', fichier: K, de: 'if (staff.mfaEnabled && !staff.mfaExempt) {', a: 'if (false) {' },
  { ops: 'connexion:entrer', nom: 'droits de la session non posés', fichier: K, de: 'permissions: getEffectivePermissions(staff),', a: 'permissions: [],' },
  { ops: 'connexion:entrer', nom: 'session ouverte jamais portée au serveur', fichier: D, de: "try { const x = JSON.parse(m.get('elg_staff_session')); if (x && x.token) return x.token; } catch (e) {}", a: '' },
  // ⚠ Le jeton en attente (session d'onglet) ne s'éprouve pas ici : le banc le retire avant CHAQUE scénario des deux côtés
  // (comme la page du banc), et un scénario ne fait qu'une opération. Un parcours en plusieurs étapes le couvrira.
  { ops: 'session:fermer', nom: 'fermer sans révoquer au serveur', fichier: K, de: "if (sess?.token) { try { await TursoDB.sessionRevoke(sess.token); } catch {} }", a: '' },
  { ops: 'session:activite', nom: 'activité sans session acceptée', fichier: D, de: "return (a && a.Staff && a.Staff.getSession) ? a.Staff.getSession() : null;", a: 'return true;' },
];
