'use strict';
/* Les témoins de la fidélisation : chaque faute DOIT faire rougir le banc fidelisation. Le cœur est GÉNÉRÉ
   (fidelisation-coeur.js : loyalty, ambassadrices, parrainage, paliers, et les appels de data.js) ; l'environnement
   et les portes sont dans domaines/fidelisation.js. */
const K = 'src/moteur/fidelisation-coeur.js', D = 'src/moteur/domaines/fidelisation.js';
module.exports = [
  // l'environnement et les portes
  { ops: 'fidelisation:sondage:ecrire', nom: 'identifiants au hasard du système', fichier: D, de: 'MathMoteur.random = () => C().aleatoire();', a: '' },
  { ops: 'fidelisation:supprimerSondage', nom: 'les réponses retirées du poste seulement', fichier: D, de: "_reliableCall: (op, p, libelle) => ECR.fiable(C(), op, p, libelle),", a: "_reliableCall: () => Promise.resolve({ ok: true })," },
  { ops: 'fidelisation:points:ecrire', nom: 'journal du personnel muet', fichier: D, de: 'if (c.effets && c.effets.journalPersonnel) c.effets.journalPersonnel(type, action, extra);', a: '' },
  { ops: ['fidelisation:liste', 'fidelisation:points'], nom: 'droit d’écrire jamais lu', fichier: D, de: "const DROITS = ['loyalty', 'loyalty:edit'];", a: "const DROITS = ['loyalty'];" },
  // le cœur
  { ops: 'fidelisation:sondage:ecrire', nom: 'question à choix sans choix acceptée', fichier: K, de: "if (type === 'choice' && (!opts || !opts.length)) return { _mauvais: label };", a: '' },
  { ops: 'fidelisation:sondage:ecrire', nom: 'déclencheur inconnu gardé', fichier: K, de: "name, trigger: TRIGGER_LABELS[d.declencheur] ? d.declencheur : 'delivered',", a: "name, trigger: d.declencheur || 'delivered'," },
  { ops: 'fidelisation:liste', nom: 'commentaires de plus d’un an', fichier: K, de: 'const limite = Date.now() - 365 * 86400000;', a: 'const limite = 0;' },
  { ops: 'fidelisation:notification', nom: 'courriel non vérifié', fichier: K, de: "if (v && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v)) return { ok: false, motif: 'courriel' };", a: '' },
  { ops: 'fidelisation:points:ecrire', nom: 'point à valeur nulle accepté', fichier: K, de: "if (!(c.valeurPoint > 0 && c.valeurPoint <= 10)) return { ok: false, motif: 'valeur_point' };", a: '' },
  { ops: 'fidelisation:points:ecrire', nom: 'ancienne fenêtre : les avis éteints', fichier: K, de: 'c.avisActif = aAvis ? !!cfg.avisActif : prec.avisActif;', a: 'c.avisActif = !!(cfg && cfg.avisActif);' },
  { ops: 'fidelisation:points:ajuster', nom: 'ajustement sans motif', fichier: K, de: "if (!userId || !d || !m) return { ok: false, motif: 'incomplet' };", a: "if (!userId || !d) return { ok: false, motif: 'incomplet' };" },
  { ops: 'fidelisation:points:ajuster', nom: 'solde local non suivi', fichier: K, de: "if (r && r.ok && TursoDB.setLocalOnly) TursoDB.setLocalOnly('elg_users'", a: "if (false) TursoDB.setLocalOnly('elg_users'" },
  { ops: 'fidelisation:points', nom: 'le personnel dans les soldes', fichier: K, de: "u.role !== 'admin' && u.role !== 'superadmin' && !u.deleted);", a: "!u.deleted);" },
  { ops: 'fidelisation:amb:reglages', nom: 'rabais ambassadrice à 95 %', fichier: K, de: "if (!(pct >= 1 && pct <= 90)) return { ok: false, motif: 'rabais' };", a: "if (!(pct >= 1 && pct <= 100)) return { ok: false, motif: 'rabais' };" },
  { ops: 'fidelisation:amb:ecrire', nom: 'code non normalisé', fichier: K, de: "code: String(s.code || '').trim().toUpperCase(),", a: "code: String(s.code || '')," },
  { ops: 'fidelisation:pal:reglages', nom: 'deux paliers au même seuil acceptés', fichier: K, de: "if (vus[seuil]) return { ok: false, motif: 'seuil_double' };", a: '' },
  { ops: 'fidelisation:supprimerInvite', nom: 'liste privée : retraits non envoyés', fichier: K, de: 'Object.keys(prevMap).forEach(id => { if (!gardes.has(id)) ecritures.push(configListRemove(tursoKey, id)); });', a: '' },
  { ops: 'fidelisation:supprimerInvite', nom: 'liste privée : tout renvoyé', fichier: K, de: 'if (before === undefined || before !== JSON.stringify(x)) ecritures.push(configListUpsert(tursoKey, x, position));', a: 'ecritures.push(configListUpsert(tursoKey, x, position));' },
];
