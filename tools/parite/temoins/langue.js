'use strict';
/* Les témoins de la traduction : chaque faute DOIT faire rougir le banc langue. Le cœur est GÉNÉRÉ (langue-coeur.js). */
const K = 'src/moteur/langue-coeur.js';
module.exports = [
  { ops: 'langue:traduire', nom: 'chiffre perdu accepté', fichier: K, de: 'if (n1.some((n) => !n2.includes(n))) return null;', a: '' },
  { ops: 'langue:traduire', nom: 'dictionnaire ignoré', fichier: K, de: 'if (D[src]) return D[src];', a: '' },
  { ops: 'langue:traduire', nom: 'traduction identique acceptée', fichier: K, de: 'if (!tr || tr.toLowerCase() === src.toLowerCase() || _MT_JUNK.test(tr)) return null;', a: 'if (!tr) return null;' },
];
