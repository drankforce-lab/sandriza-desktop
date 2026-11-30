'use strict';
/* Les témoins de l'atelier d'impression promo : chaque faute DOIT faire rougir le banc promoprint. Le cœur est GÉNÉRÉ
   (promoprint-coeur.js) ; les gardes et la frontière moteur / page sont dans domaines/promoprint.js. */
const K = 'src/moteur/promoprint-coeur.js', D = 'src/moteur/domaines/promoprint.js';
module.exports = [
  // les gardes et la frontière
  { ops: 'promo:lot', nom: 'imprimer avec la lecture', fichier: D, de: "'promo:lot': page('_promoImprimerLotCoeur', true,", a: "'promo:lot': page('_promoImprimerLotCoeur', false," },
  { ops: 'promo:modeleEcrire', nom: 'écrire avec la lecture', fichier: D, de: "'promo:modeleEcrire': moteur('_promoModeleEcrire', true,", a: "'promo:modeleEcrire': moteur('_promoModeleEcrire', false," },
  { ops: 'promo:donnees', nom: 'sans le droit de lire', fichier: D, de: "  if (!(await ctx.droit('promotions'))) return non('droit');\n  if (ecriture", a: '  if (ecriture' },
  { ops: 'promo:nouveau', nom: 'identifiants au hasard du système', fichier: D, de: 'MathMoteur.random = () => C().aleatoire();', a: '' },
  // le cœur
  { ops: 'promo:modeleEcrire', nom: 'modèle mal formé accepté', fichier: K, de: "if (!Array.isArray(m.elements)) return { ok: false, motif: 'parametre' };", a: '' },
  { ops: 'promo:redimensionner', nom: 'un cercle déformé', fichier: K, de: 'const h = d.shape === \'circle\' ? w : _num(hauteur, 0);', a: 'const h = _num(hauteur, 0);' },
  { ops: 'promo:redimensionner', nom: 'plus de 40 po accepté', fichier: K, de: "if (!(w > 0.2) || !(h > 0.2) || w > 40 || h > 40) return { ok: false, motif: 'dimensions' };", a: "if (!(w > 0.2) || !(h > 0.2)) return { ok: false, motif: 'dimensions' };" },
  { ops: 'promo:elementModele', nom: 'genre inconnu accepté', fichier: K, de: "if (['text', 'image', 'shape', 'line', 'barcode', 'qr'].indexOf(g) < 0) return { ok: false, motif: 'genre_inconnu' };", a: '' },
  { ops: 'promo:formatEcrire', nom: 'format sans nom', fichier: K, de: "if (!nom) return { ok: false, motif: 'nom_requis' };", a: '' },
  { ops: 'promo:formatEcrire', nom: 'carré non carré', fichier: K, de: "h = (forme === 'square') ? w : _num(s.h, 0);", a: 'h = _num(s.h, 0) || 1;' },
  { ops: 'promo:nouveau', nom: 'le modèle prêt : recto seulement', fichier: K, de: 'faits.slice().reverse().forEach(d => l.unshift(d));', a: 'l.unshift(faits[0]);' },
];
