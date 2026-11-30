'use strict';
/* Les témoins des dépenses et véhicules : chaque faute DOIT faire rougir le banc gestion. Le cœur est GÉNÉRÉ (gestion-coeur.js). */
const K = 'src/moteur/gestion-coeur.js', D = 'src/moteur/domaines/gestion.js';
module.exports = [
  { ops: 'depenses:enregistrer', nom: 'dépense sans montant', fichier: K, de: "if (!(montant > 0)) return { ok: false, motif: 'montant' };", a: '' },
  { ops: 'depenses:enregistrer', nom: 'catégorie inconnue gardée', fichier: K, de: "category: CAT_MAP[String(s.categorie || '')] ? String(s.categorie) : 'autre',", a: "category: String(s.categorie || '') || 'autre'," },
  { ops: 'depenses:taxes', nom: 'taxes calculées sur le total', fichier: K, de: 'const base = t / (1 + TPS_RATE + TVQ_RATE);', a: 'const base = t;' },
  { ops: 'depenses:annuaireEcrire', nom: 'domaine gardé entier', fichier: K, de: "id = _annCle(id.split('/')[0].split('.')[0]);", a: "id = _annCle(id.split('/')[0]);" },
  { ops: 'vehicules:ecrire', nom: 'retiré avant d’être acquis', fichier: K, de: "if (acquisLe && retireLe && retireLe < acquisLe) return { ok: false, motif: 'dates' };", a: '' },
  { ops: 'vehicules:odometre', nom: 'odomètre qui recule', fichier: K, de: "if (cur.debut != null && cur.fin != null && cur.fin < cur.debut) return { ok: false, motif: 'odometre' };", a: '' },
  { ops: 'vehicules:deplacement', nom: 'déplacement hors service', fichier: K, de: "if ((v.acquisLe && date < v.acquisLe) || (v.retireLe && date > v.retireLe)) return { ok: false, motif: 'hors-service' };", a: '' },
  { ops: 'vehicules:supprimer', nom: 'véhicule employé supprimé', fichier: K, de: "if (nD || nE) return { ok: false, motif: 'utilise', deplacements: nD, depenses: nE };", a: '' },
  { ops: 'depenses:enregistrer', nom: 'droit d’ajouter oublié', fichier: D, de: "'expenses', 'expenses:view', 'expenses:add', 'expenses:edit', 'expenses:delete'", a: "'expenses', 'expenses:view', 'expenses:edit', 'expenses:delete'" },
];
