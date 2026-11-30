'use strict';
/* Les témoins de Mon profil : chaque faute DOIT faire rougir le banc profil. Le cœur est GÉNÉRÉ (profil-coeur.js).
   Ce sont les gardes du compte de la personne : aucune ne doit pouvoir tomber en silence. */
const K = 'src/moteur/profil-coeur.js';
module.exports = [
  { ops: 'profil:motdepasse', nom: 'mot de passe trop court accepté', fichier: K, de: "if (pw.length < 8) return { ok: false, motif: 'invalide'", a: "if (pw.length < 1) return { ok: false, motif: 'invalide'" },
  { ops: 'profil:motdepasse', nom: 'actuel non vérifié', fichier: K, de: "if (!okCur) return { ok: false, motif: 'refus', detail: 'Mot de passe actuel incorrect.' };", a: '' },
  { ops: 'profil:motdepasse', nom: 'confirmation ignorée', fichier: K, de: "if (pw !== String(confirmation == null ? '' : confirmation)) {", a: 'if (false) {' },
  { ops: 'profil:questions', nom: 'deux fois la même réponse', fichier: K, de: "if (A1.toLowerCase() === A2.toLowerCase()) return", a: 'if (false) return' },
  { ops: 'profil:questions', nom: 'réponses gardées avec leur casse', fichier: K, de: 'securityA1: A1.toLowerCase(), securityQ2: Q2, securityA2: A2.toLowerCase() });', a: 'securityA1: A1, securityQ2: Q2, securityA2: A2 });' },
  { ops: 'profil:nom', nom: 'réécriture sans changement', fichier: K, de: "if (avant.prenom === v.prenom && avant.nom === v.nom) return Object.assign({ ok: true, inchange: true }, _profilDonnees());", a: '' },
  { ops: 'profil:cleRetirer', nom: 'retirer sans nommer la clé (toutes partiraient)', fichier: K, de: "if (!String(id || '')) return { ok: false, motif: 'invalide', detail: 'Aucune clé désignée.' };", a: '' },
];
