'use strict';
/* Les témoins de l'analytique : chaque faute DOIT faire rougir le banc analytique. Le cœur est GÉNÉRÉ (analytique-coeur.js). */
const K = 'src/moteur/analytique-coeur.js', D = 'src/moteur/domaines/analytique.js';
module.exports = [
  { ops: 'analytics:overview', nom: 'commandes annulées comptées', fichier: K, de: "const orders = DB.getOrders().filter(o => o.status !== 'cancelled');\n    const discPromos", a: "const orders = DB.getOrders();\n    const discPromos" },
  { ops: 'analytics:overview', nom: 'sondages inactifs comptés', fichier: K, de: 'activeSurveys:surveys.filter(s=>s.active).length', a: 'activeSurveys:surveys.length' },
  { ops: 'analytics:segments', nom: 'seuil d’inactivité à 30 jours', fichier: K, de: 'daysSince > 90)', a: 'daysSince > 30)' },
  { ops: 'analytics:segments', nom: 'comptes supprimés comptés', fichier: K, de: "u.role === 'customer' && !u.deleted", a: "u.role === 'customer'" },
  { ops: 'analytics:satisfaction', nom: 'notes archivées oubliées', fichier: K, de: 'const allRated  = [...sessRated, ...archived];', a: 'const allRated  = [...sessRated];' },
  { ops: 'analytics:campSave', nom: 'canal inconnu accepté', fichier: K, de: ".filter(c => ['facebook', 'instagram', 'newsletter', 'pinterest'].includes(c));", a: ';' },
  { ops: 'analytics:campSave', nom: 'campagne sans nom', fichier: K, de: "if (!name) return { ok: false, motif: 'nom' };", a: '' },
  { ops: 'analytics:campLaunch', nom: 'relance d’une campagne lancée', fichier: K, de: "if (camps[i].status && camps[i].status !== 'draft') return { ok: false, motif: 'deja_lancee' };", a: '' },
  { ops: 'analytics:campDelete', nom: 'suppression en lecture seule', fichier: K, de: "if (!_anCan('analytics:edit')) return { ok: false, motif: 'droit' };\n    putCampaigns(", a: 'putCampaigns(' },
  { ops: 'analytics:overview', nom: 'lecture sans droit', fichier: D, de: "if (!(await ctx.droit('analytics'))) return non('droit');\n  try { return forme(", a: 'try { return forme(' },
];
