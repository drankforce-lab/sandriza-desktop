'use strict';
/* Les témoins des promotions : chaque faute DOIT faire rougir le banc promotions. Le cœur est GÉNÉRÉ
   (promotions-coeur.js, de promo.js et data.js) ; l'environnement et les portes sont dans domaines/promotions.js. */
const K = 'src/moteur/promotions-coeur.js', D = 'src/moteur/domaines/promotions.js';
module.exports = [
  // l'environnement et les portes
  { ops: 'offres:enregistrer', nom: 'publication sociale perdue', fichier: D, de: 'if (x.effets && x.effets.social) x.effets.social(type, c);', a: '' },
  { ops: 'offres:enregistrer', nom: '« enregistrée » sans le serveur', fichier: D, de: 'if (r.ok && r.ecrit && !(await r.ecrit)) {', a: 'if (false) {' },
  { ops: 'offres:liste', nom: 'catalogue envoyé à qui le cherche', fichier: D, de: "  if (!(f && typeof f === 'object' && f.sansCatalogue)) return Object.assign({ ok: true }, d);", a: '  return Object.assign({ ok: true }, d);' },
  { ops: 'promos:catalogue', nom: 'produits supprimés proposés', fichier: D, de: '      if (!x || x.deleted) continue;', a: '      if (!x) continue;' },
  { ops: 'coupons:liste', nom: 'comptes sur la page seulement', fichier: D, de: 'const comptes = { tous: tous.length, enCours: 0, utilisations: 0 };\n    tous.forEach(', a: 'const comptes = { tous: tous.length, enCours: 0, utilisations: 0 };\n    [].forEach(' },
  { ops: 'coupons:enregistrer', nom: 'refus du serveur sans détail', fichier: D, de: "+ (r.detail ? ' (' + r.detail + ')' : '') } : r);", a: "} : r);" },
  { ops: 'offres:enregistrer', nom: 'identifiants au hasard du système', fichier: D, de: 'MathMoteur.random = () => C().aleatoire();', a: '' },
  // le cœur
  { ops: 'offres:enregistrer', nom: 'offre à plus de 100 %', fichier: K, de: "if (discountType === 'percent' && discountValue > 100) return { ok: false, motif: 'pct_max' };", a: '' },
  { ops: 'offres:enregistrer', nom: '2 pour 2 accepté', fichier: K, de: "if (bogoBuyQty < 2 || bogoFreeQty < 1 || bogoFreeQty >= bogoBuyQty) return { ok: false, motif: 'bogo' };", a: "if (bogoBuyQty < 2 || bogoFreeQty < 1) return { ok: false, motif: 'bogo' };" },
  { ops: 'offres:enregistrer', nom: 'ensemble d’une pièce', fichier: K, de: "if (n < 2 || n > 6) return { ok: false, motif: 'ensemble_produits' };", a: "if (n < 1 || n > 6) return { ok: false, motif: 'ensemble_produits' };" },
  { ops: 'offres:enregistrer', nom: 'catégorie sans catégorie', fichier: K, de: "if (appli === 'category' && !categories.length) return { ok: false, motif: 'categories' };", a: '' },
  { ops: 'coupons:enregistrer', nom: 'deux coupons au même code', fichier: K, de: "if (getCoupons().some((c) => c.code === code && c.id !== id)) return { ok: false, motif: 'doublon' };", a: '' },
  { ops: 'coupons:enregistrer', nom: 'code non normalisé', fichier: K, de: "const code = String(s.code || '').trim().toUpperCase();", a: "const code = String(s.code || '').trim();" },
  { ops: 'coupons:enregistrer', nom: 'coupon à plus de 100 %', fichier: K, de: "if (type === 'percent' && val > 100) return { ok: false, motif: 'pct_max' };", a: '' },
  { ops: 'coupons:enregistrer', nom: 'refus : la copie locale gardée', fichier: K, de: 'if (!(await putCoupons(list, touche))) { _listLocal(KEYS.coupons, avant);', a: 'if (!(await putCoupons(list, touche))) {' },
  { ops: 'promos:bandeau', nom: 'rotation non bornée', fichier: K, de: 'const v = Math.min(60, Math.max(2, parseInt(sec, 10) || 6));', a: 'const v = parseInt(sec, 10) || 6;' },
  { ops: 'annonces:enregistrer', nom: 'annonce vide acceptée', fichier: K, de: "if (!message) return { ok: false, motif: 'message' };", a: '' },
];
