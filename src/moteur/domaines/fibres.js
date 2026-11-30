'use strict';
/* ══ LE DOMAINE FIBRES (étape 3) — fibres.js (le module) et les opérations fibres* du pont, REJOUÉS tels quels ══
   Les entretiens et leurs icônes viennent de cles.json (ENTRETIEN, tiré du site) : window.SZ_ENTRETIEN et szEntretienIco. */
const vm = require('vm');
const CLES = require('../cles.json');
const { env } = require('../site-env');
const S = CLES.SRC;
const NOMS = Object.keys(S.fibresPont);
const CODE = S.fibresModule + '\n;(function(){\n  const Fibres = window.Fibres;\n'
  + NOMS.map((n) => '  const ' + n + ' = ' + S.fibresPont[n] + ';').join('\n')
  + '\n  window.__ops = { ' + NOMS.filter((n) => n[0] !== '_').join(', ') + ' };\n})();';

async function lancer(ctx, nom, args) {
  const bac = await env(ctx, CODE);
  bac.window.SZ_ENTRETIEN = CLES.ENTRETIEN.map((c) => ({ k: c.cle, g: c.groupe, fr: c.fr, en: c.en, __ico: c.ico }));
  bac.window.szEntretienIco = (c) => (c && c.__ico) || '';
  bac.window.SZ_ENTRETIEN_GROUPES = CLES.ENTRETIEN_GROUPES.map((g) => [g.cle, g.fr, g.en]);
  vm.runInContext(CODE, bac);
  try { return await bac.window.__ops[nom].apply(null, args || []); }
  catch (e) { return { ok: false, motif: 'erreur' }; }
}

module.exports = {
  'fibres:donnees': (ctx, ...a) => lancer(ctx, 'fibresDonnees', a),
  'fibres:produits': (ctx, ...a) => lancer(ctx, 'fibresProduits', a),
  'fibres:apercu': (ctx, ...a) => lancer(ctx, 'fibresApercu', a),
  'fibres:analyser': (ctx, ...a) => lancer(ctx, 'fibresAnalyser', a),
  'fibres:ecrire': (ctx, ...a) => lancer(ctx, 'fibresEcrire', a),
  'fibres:supprimer': (ctx, ...a) => lancer(ctx, 'fibresSupprimer', a),
  'fibres:imprimee': (ctx, ...a) => lancer(ctx, 'fibresImprimee', a),
  'fibres:planche': (ctx, ...a) => lancer(ctx, 'fibresPlanche', a),
  'fibres:etiquetteTemp': (ctx, ...a) => lancer(ctx, 'fibresEtiquetteTemp', a),
  'fibres:reserver': (ctx, ...a) => lancer(ctx, 'fibresReserver', a),
  'fibres:scanner': (ctx, ...a) => lancer(ctx, 'fibresScanner', a),
};
