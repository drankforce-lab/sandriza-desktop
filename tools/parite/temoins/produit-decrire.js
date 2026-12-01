'use strict';
/* Les témoins de « Rédiger avec l'IA » (produit et collection) : chaque faute DOIT faire rougir le banc produit-decrire. */
const D = 'src/moteur/domaines/produit-decrire.js';
module.exports = [
  { ops: 'collection:decrire', nom: 'collection décrite comme un produit', fichier: D,
    de: "categorie: 'collection de mode', couleurs: ''",
    a: "categorie: '', couleurs: ''" },
  { ops: 'collection:decrire', nom: 'collection décrite sans droit', fichier: D,
    de: "if (!(await ctx.droit('collections:edit')) && !(await ctx.droit('collections:add'))) return non('droit');",
    a: "if (false) return non('droit');" },
];
