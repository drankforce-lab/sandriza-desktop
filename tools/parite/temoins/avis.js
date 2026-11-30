'use strict';
/* Les témoins des avis : chaque faute DOIT faire rougir le banc avis. Le cœur est GÉNÉRÉ (avis-coeur.js). */
const K = 'src/moteur/avis-coeur.js', D = 'src/moteur/domaines/avis.js';
module.exports = [
  { ops: 'avis:supprimer', nom: 'supprimer sans reviews:delete', fichier: K, de: "if (typeof Staff !== 'undefined' && !Staff.can('reviews:delete')) return", a: 'if (false) return' },
  { ops: 'avis:supprimer', nom: 'droit de supprimer jamais lu', fichier: D, de: "['reviews', 'reviews:edit', 'reviews:delete']", a: "['reviews', 'reviews:edit']" },
  { ops: 'avis:approuver', nom: 'refus du serveur : copie locale gardée', fichier: K, de: '      _revSaveLocal(_revAll().map(r => r.id === id ? avant : r));', a: '' },
  { ops: 'avis:approuver', nom: 'points jamais demandés', fichier: K, de: "_avisPoints(await _avisEcrire(id, { status: 'published', approvedAt: new Date().toISOString() }), id);", a: "(await _avisEcrire(id, { status: 'published', approvedAt: new Date().toISOString() }));" },
  { ops: 'avis:masquer', nom: 'masquer ne réaffiche jamais', fichier: K, de: "{ status: r.status === 'hidden' ? 'published' : 'hidden' }", a: "{ status: 'hidden' }" },
  { ops: 'avis:repondre', nom: 'réponse non nettoyée', fichier: K, de: "{ reply: String(txt || '').trim(), replyAt:", a: "{ reply: String(txt || ''), replyAt:" },
  { ops: 'avis:photoRetirer', nom: 'indice hors bornes accepté', fichier: K, de: "if (!Number.isInteger(i) || i < 0 || i >= photos.length) return { ok: false, motif: 'introuvable' };", a: '' },
  { ops: 'avis:lire', nom: 'langue de l’avis ignorée', fichier: D, de: "langue: r.lang === 'en' ? 'English' : 'Français',", a: "langue: 'Français'," },
];
