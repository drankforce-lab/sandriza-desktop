'use strict';
/* ══ LE DOCUMENT FISCAL (étape 8.3, mode natif) — d'après pont.js impotDocument ══
   RIEN N'EST RÉÉCRIT : impotdoc-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/impotdoc.js) depuis pont.js et
   admin.js (_impotDocumentCoeur → _printDoc : remise TPS/TVQ, T2125, TP-80, grand livre, inventaire), avec tax.js,
   compta.js, expenses.js, vehicules.js, payments.js et grandlivre.js — ses branches gardées (typeof X) s'exécutent ici
   comme dans la page.
   La page OUVRAIT le document dans une fenêtre du navigateur (« prêt à imprimer »). Le moteur capte ce HTML (window.open
   de remplacement) ; en mode natif, il devient un VRAI PDF dans le dossier des exports (effet pdfExport : la page
   d'impression, JavaScript coupé). Le verdict du site est rendu tel quel, avec { pdf, fichier } quand le PDF est fait. */
const E = require('../site-env');
const { non } = require('../outils');

const inst = (ctx) => E.instance(ctx, 'impotdoc', [], (env) => require('../impotdoc-coeur')(env), (env) => ({
  _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
  // la fenêtre que _printDoc ouvre : son HTML est gardé pour le moteur (aucune fenêtre ne s'ouvre)
  window: { open: () => { const c = env.C(); c.etat.__docImpot = ''; return { document: { write: (h) => { c.etat.__docImpot += String(h || ''); }, close: () => {} }, focus: () => {} }; } },
  document: { getElementById: () => null, createElement: () => ({}), head: { appendChild: () => {} } },
  // les montants et les dates du document (Intl.NumberFormat fr-CA) : ceux de Node, comme ceux de la page
  Intl: global.Intl,
  _ouvrirFenetre: async (quoi, id) => { const c = env.C(); return c.effets && c.effets.ouvrirFenetre ? c.effets.ouvrirFenetre(quoi, id) : { ok: false, motif: 'indisponible' }; },
}));

const NOMS = { 'tps-trim': 'remise-tps-tvq', 'tps-annuel': 'tps-tvq-annuel', t2125: 't2125', tp80: 'tp-80', 'grand-livre': 'grand-livre', inventaire: 'inventaire' };

module.exports = {
  'impot:document': async (ctx, type, annee, trimestre) => {
    if (!(await ctx.session())) return non('session');
    ctx.etat.__docImpot = '';
    const r = await (await E.preparer(ctx, inst(ctx))).Pont.impotDocument(type, annee, trimestre);
    const html = ctx.etat.__docImpot; ctx.etat.__docImpot = '';
    if (!(r && r.ok && html && ctx.effets && ctx.effets.pdfExport)) return r;
    const nom = 'impot-' + (NOMS[String(type)] || 'document') + '-' + r.annee + (String(type) === 'tps-trim' ? '-T' + (r.trimestre + 1) : '') + '.pdf';
    const e = await ctx.effets.pdfExport(nom, html);
    if (!(e && e.ok)) return { ok: false, motif: e && e.annule ? 'annule' : 'pdf', detail: 'Le document n’a pas pu être enregistré en PDF.' };
    return Object.assign({}, r, { pdf: true, fichier: nom });
  },
};
