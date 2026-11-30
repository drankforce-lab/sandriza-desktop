'use strict';
/* Les témoins des rappels : chaque faute DOIT faire rougir le banc rappels. Le cœur est GÉNÉRÉ (rappels-coeur.js). */
const K = 'src/moteur/rappels-coeur.js';
module.exports = [
  { ops: 'rappels:modele', nom: 'modèle pris deux fois', fichier: K, de: "if (getRappels().some((r) => r.modele === cle && r.actif)) return { ok: false, motif: 'deja' };", a: '' },
  { ops: 'rappels:fait', nom: 'rappel unique jamais fermé', fichier: K, de: "if (r.frequence === 'unique') return _upsert({ actif: false, dernierFait: A, historique: hist }, r.id);", a: '' },
  { ops: 'rappels:reporter', nom: 'report dans le passé accepté', fichier: K, de: "if (d <= A) return { ok: false, motif: 'date' };", a: '' },
  { ops: 'rappels:etat', nom: 'rappels envoyés sans le droit des dépenses', fichier: K, de: "if (!_droit('expenses:view')) return { ok: true, aujourdhui: auj, dus: [] };", a: '' },
  { ops: 'rappels:donnees', nom: 'inactifs mêlés aux actifs', fichier: K, de: 'const ea = a.actif === false ? 1 : 0, eb = b.actif === false ? 1 : 0;', a: 'const ea = 0, eb = 0;' },
  { ops: 'rappels:ecrire', nom: 'fréquence inconnue gardée', fichier: K, de: "const frequence = FREQUENCES.some((f) => f.cle === s.frequence) ? s.frequence : 'unique';", a: "const frequence = s.frequence || 'unique';" },
  { ops: 'rappels:ecrire', nom: 'jour du mois non borné', fichier: K, de: 'jour: (jour >= 1 && jour <= 31) ? jour : +prochaine.slice(8, 10),', a: 'jour: jour || +prochaine.slice(8, 10),' },
  { ops: 'rappels:ecrire', nom: 'droit d’ajouter non vérifié', fichier: K, de: "if (!_droit(id ? 'edit' : 'add')) return { ok: false, motif: 'droit' };", a: '' },
];
