'use strict';
/* Les témoins du document fiscal : chaque faute DOIT faire rougir le banc impotdoc. Le cœur est GÉNÉRÉ
   (impotdoc-coeur.js) ; la fenêtre de remplacement qui capte le HTML est dans le domaine. */
const K = 'src/moteur/impotdoc-coeur.js', D = 'src/moteur/domaines/impotdoc.js';
module.exports = [
  { ops: 'impot:document', nom: 'type de document non vérifié', fichier: K,
    de: "if (DOCS.indexOf(String(type || '')) < 0) return { ok: false, motif: 'document_inconnu' };", a: "if (false) return { ok: false, motif: 'document_inconnu' };" },
  { ops: 'impot:document', nom: 'trimestre non borné', fichier: K,
    de: 'const q = Math.max(0, Math.min(3, parseInt(trimestre, 10) || 0));', a: 'const q = parseInt(trimestre, 10) || 0;' },
  { ops: 'impot:document', nom: 'fenêtre de remplacement absente (le document ne s’ouvre plus)', fichier: D,
    de: "window: { open: () => { const c = env.C();", a: "window: { open: () => null, _x: () => { const c = env.C();" },
];
