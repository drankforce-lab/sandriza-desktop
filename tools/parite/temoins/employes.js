'use strict';
/* Les témoins des employés : chaque faute DOIT faire rougir le banc employes. Le cœur est GÉNÉRÉ (employes-coeur.js). */
const K = 'src/moteur/employes-coeur.js';
module.exports = [
  { ops: 'employes:fiche', nom: 'commission non bornée', fichier: K, de: "if (!(com >= 0 && com <= 50)) return { ok: false, motif: 'commission' };", a: '' },
  { ops: 'employes:quart', nom: 'quart un jour de congé', fichier: K, de: "if (_conges().some((c) => c.staffId === s.staffId && c.date === s.date)) return { ok: false, motif: 'en_conge' };", a: '' },
  { ops: 'employes:quart', nom: 'quarts qui se chevauchent', fichier: K, de: 'h.date === s.date && h.debut < s.fin && s.debut < h.fin)) return', a: 'h.date === s.date && false)) return' },
  { ops: 'employes:pointage', nom: 'pointage de plus de 16 heures', fichier: K, de: "if (b && b - a > 16 * 3600000) return { ok: false, motif: 'trop_long' };", a: '' },
  { ops: 'employes:demander', nom: 'demande dans le passé', fichier: K, de: "if (s.debut < _iso(new Date())) return { ok: false, motif: 'passe' };", a: '' },
  { ops: 'employes:approuver', nom: 'période en cours approuvée', fichier: K, de: "if (per.fin >= _iso(new Date())) return { ok: false, motif: 'pas_finie' };", a: '' },
  { ops: 'employes:conge', nom: 'motif de congé inconnu', fichier: K, de: "    if (MOTIFS.indexOf(s.motif) < 0) return { ok: false, motif: 'motif' };\n    const jours = [];", a: '    const jours = [];' },
];
