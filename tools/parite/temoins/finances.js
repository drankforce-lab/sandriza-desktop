'use strict';
/* Les témoins de la gestion financière : chaque faute DOIT faire rougir le banc finances. Le cœur est GÉNÉRÉ
   (finances-coeur.js). */
const K = 'src/moteur/finances-coeur.js', E = 'src/moteur/site-env.js', DF = 'src/moteur/domaines/finances.js';
module.exports = [
  { ops: 'objectifs:ecrire', nom: 'objectif sans titre', fichier: K, de: "if (!titre) return { ok: false, motif: 'titre' };", a: '' },
  { ops: 'liquidation:lot', nom: 'lot vide accepté', fichier: K, de: "if (!ids.length) return { ok: false, motif: 'aucun_produit' };", a: '' },
  { ops: 'liquidation:parCategorie', nom: 'aucune catégorie acceptée', fichier: K, de: "if (!cles.length) return { ok: false, motif: 'aucune_categorie' };", a: '' },
  { ops: 'comptable:donnees', nom: 'administrateur général jugé sans sa fiche', fichier: E, de: "return !p || p.role === 'superadmin'; },", a: "return !!p && p.role === 'superadmin'; }," },
  { ops: 'liquidation:donnees', nom: 'droit passé à l’enveloppe non relu', fichier: K, de: '"liquidation:add","liquidation:edit"', a: '"liquidation:edit"' },
  { ops: 'etat:courriel', nom: 'état de compte envoyé à une autre adresse sans droit d’écriture', fichier: K,
    de: "if (_n(adresse) !== _n(propre) && !_droit('billing:edit') && !_droit('customers:edit')) return _non('droit');",
    a: "if (false) return _non('droit');" },
  { ops: 'fermeture:imprimer', nom: 'fenêtre d’impression non captée', fichier: DF,
    de: "}), { bureau: true, capture: true });",
    a: "}), { bureau: true });" },
];
