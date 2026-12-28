'use strict';
/* Les témoins de la sauvegarde : chaque faute DOIT faire rougir le banc sauvegarde. Le cœur est GÉNÉRÉ
   (sauvegarde-coeur.js) ; le droit administrateur général est dans l'env (site-env.js isSuper). */
const K = 'src/moteur/sauvegarde-coeur.js';
module.exports = [
  { ops: 'sauvegarde:progres', nom: 'jeton d’avancement non vérifié', fichier: K, de: "if (!/^[a-f0-9]{8,64}$/.test(t)) return { ok: false, motif: 'parametre' };", a: '' },
  { ops: 'sauvegarde:creer', nom: 'jeton mal formé transmis tel quel', fichier: K, de: "{ note: String(note || '').slice(0, 200) },\n        /^[a-f0-9]{8,64}$/.test(_jt) ? { jeton: _jt } : {}));", a: "{ note: String(note || '').slice(0, 200) },\n        _jt ? { jeton: _jt } : {}));" },
  { ops: 'sauvegarde:integrite', nom: 'verdict négatif déguisé en succès vide', fichier: K, de: 'return { ok: true, integrite: j.integrite || null };', a: 'return { ok: true, integrite: null };' },
  { ops: 'sauvegarde:purger', nom: 'nombre retiré perdu', fichier: K, de: 'return { ok: true, retirees: (+j.count || 0),', a: 'return { ok: true, retirees: 0,' },
  { ops: 'sauvegarde:supprimer', nom: 'suppression ouverte à l’administrateur', fichier: K, de: "const _sauvegardeSupprimerCoeur = async (encKey) => {\n    if (!_bkSuper()) return _bkNon('droit');", a: 'const _sauvegardeSupprimerCoeur = async (encKey) => {' },
  { ops: 'sauvegarde:telecharger', nom: 'sauvegarde jamais déposée aux exports', fichier: 'src/moteur/porte-pont.js',
    de: "if (f.enregistrerExport) { d.isDesktop = true; d.saveExport = (nom, donnee) => f.enregistrerExport(nom, donnee); }",
    a: "if (false) {}" },
  { ops: 'sauvegarde:restaurer', nom: 'restauration sans être administrateur général', fichier: 'src/moteur/sauvegarde-coeur.js',
    de: 'const _sauvegardeRestaurerCoeur = async (encKey, jeton) => {'+String.fromCharCode(10)+"    if (!_bkSuper()) return _bkNon('droit');",
    a: 'const _sauvegardeRestaurerCoeur = async (encKey, jeton) => {'+String.fromCharCode(10)+"    if (false) return _bkNon('droit');" },
];
