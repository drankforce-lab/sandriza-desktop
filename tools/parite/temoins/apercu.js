'use strict';
/* Les témoins de l'aperçu d'une fiche produit : chaque faute DOIT faire rougir le banc apercu. */
const D = 'src/moteur/domaines/apercu.js';
module.exports = [
  { ops: 'produit:apercu', nom: "règles de style du site non relues", fichier: D,
    de: "  try { r = await ctx.images.executer(IP.REGLES_CSS, textes); } catch (e) { r = null; }",
    a: "  r = null;" },
  { ops: 'produit:apercu', nom: "accent de la page oublié", fichier: D,
    de: "getComputedStyle: () => ({ getPropertyValue: (n) => (n === '--c-accent' ? st().accent : '') }),",
    a: "getComputedStyle: () => ({ getPropertyValue: () => '' })," },
];
