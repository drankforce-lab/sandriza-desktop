'use strict';
/* Les témoins de l'import de produits : chaque faute DOIT faire rougir le banc import. Le cœur est GÉNÉRÉ (import-coeur.js). */
const K = 'src/moteur/import-coeur.js', D = 'src/moteur/domaines/import.js';
module.exports = [
  { ops: 'import:preparer', nom: 'écriture en lecture seule', fichier: K, de: "if (ecriture && !_droit('products:add') && !_droit('inventory:add')) return _non('droit');", a: '' },
  { ops: 'import:preparer', nom: 'fournisseur sans site accepté', fichier: K, de: "if (!cfg) return _non('fournisseur_sans_site');", a: '' },
  { ops: 'import:preparer', nom: 'catégorie hors famille acceptée', fichier: K, de: "    if (cat && cfg.type !== 'mixte' && ImportFournisseur.familleDe(cat) !== cfg.type) return _non('categorie_hors_famille');\n    const avant", a: '    const avant' },
  { ops: 'import:preparer', nom: 'texte étranger gardé', fichier: K, de: "if (fiche.langue && fiche.langue !== 'fr') {", a: 'if (false) {' },
  { ops: 'import:prefill', nom: 'fiche déjà créée rouverte', fichier: K, de: "if (e.statut === 'creee') return { ok: false, motif: 'deja_creee', produitId: e.produitId || '' };", a: '' },
  { ops: 'import:estimer', nom: 'taux de change demandé au moteur', fichier: D, de: "const c = C(); const r = (c.effets && c.effets.fetchExterne) ? await c.effets.fetchExterne(u) : { ok: false, status: 0, texte: '' };", a: "const r = { ok: false, status: 0, texte: '' };" },
];
