'use strict';
/* Les témoins de la sauvegarde : chaque faute DOIT faire rougir le banc sauvegarde. Le cœur est GÉNÉRÉ
   (sauvegarde-coeur.js) ; le droit super-administrateur est dans l'env (site-env.js isSuper). */
const K = 'src/moteur/sauvegarde-coeur.js';
module.exports = [
  { ops: 'sauvegarde:progres', nom: 'jeton d’avancement non vérifié', fichier: K, de: "if (!/^[a-f0-9]{8,64}$/.test(t)) return { ok: false, motif: 'parametre' };", a: '' },
  { ops: 'sauvegarde:creer', nom: 'jeton mal formé transmis tel quel', fichier: K, de: '/^[a-f0-9]{8,64}$/.test(_jt) ? { jeton: _jt } : {}));', a: '_jt ? { jeton: _jt } : {}));' },
  { ops: 'sauvegarde:integrite', nom: 'verdict négatif déguisé en succès vide', fichier: K, de: 'return { ok: true, integrite: j.integrite || null };', a: 'return { ok: true, integrite: null };' },
  { ops: 'sauvegarde:purger', nom: 'nombre retiré perdu', fichier: K, de: 'return { ok: true, retirees: (+j.count || 0),', a: 'return { ok: true, retirees: 0,' },
  { ops: 'sauvegarde:supprimer', nom: 'suppression ouverte à l’administrateur', fichier: K, de: "const _sauvegardeSupprimerCoeur = async (encKey) => {\n    if (!_bkSuper()) return _bkNon('droit');", a: 'const _sauvegardeSupprimerCoeur = async (encKey) => {' },
];
