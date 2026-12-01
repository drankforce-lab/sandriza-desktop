'use strict';
/* ══ LES VERROUS DE FICHE DES FENÊTRES (étape 8.3, mode natif) — d'après pont.js verrouPrendreOp / verrouRendre ══
   RIEN N'EST RÉÉCRIT : verrou-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/verrou.js). La portée filtrée
   contre la liste blanche, le droit d'ÉCRIRE dans cette portée, la portée ET l'id exigés pour rendre : les règles du site.
   La prise (verrouPrendre) et la libération (Admin._lockDrop) sont celles du gestionnaire du moteur (ctx.verrous) — le
   même que les clients, les commandes, les produits et les retours emploient déjà.
   ⚠ NATIF SEULEMENT (index.js) : avec la page du site vivante, ses verrous et ceux du moteur se croiseraient. */
const E = require('../site-env');
const { non } = require('../outils');

const DROITS = ['orders:edit', 'shipping:edit', 'refunds:add', 'returns-mgmt:edit', 'customers:edit', 'products:edit', 'inventory:edit',
  'collections:edit', 'collections:add', 'suppliers:edit', 'suppliers:add', 'expenses:edit', 'expenses:add'];
const inst = (ctx) => E.instance(ctx, 'verrou', DROITS, (env) => require('../verrou-coeur')(env), (env) => {
  const C = env.C;
  return {
    _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
    verrouPrendre: async (portee, id) => C().verrous.prendre(C(), String(portee || ''), String(id || '')),
    Admin: { _lockDrop: (portee, id) => C().verrous.rendre(C(), String(portee), String(id)) },
  };
});
const porte = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
};

module.exports = {
  'verrou:prendre': porte('verrouPrendreOp'),
  'verrou:rendre': porte('verrouRendre'),
};
