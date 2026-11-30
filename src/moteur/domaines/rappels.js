'use strict';
/* ══ LE DOMAINE RAPPELS (étape 6) — d'après pont.js rappels* ══
   RIEN N'EST RÉÉCRIT : rappels-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/rappels.js) depuis pont.js (les
   portes), rappels.js (le cœur), expenses.js et vehicules.js (ce qu'il lit, et la clôture des odomètres au 31 décembre,
   que `rappels:etat` déclenche — l'application l'interroge toutes les 15 minutes).
   Les rappels ne vont qu'à qui peut les ouvrir (le droit des dépenses). */
const E = require('../site-env');
const { non } = require('../outils');

const DROITS = ['expenses:view', 'expenses:add', 'expenses:edit', 'expenses:delete', 'rappels:add', 'rappels:edit', 'rappels:delete'];
const inst = (ctx) => E.instance(ctx, 'rappels', DROITS, (env) => require('../rappels-coeur')(env), (env) => ({
  // pont.js _session / _droit / _non : la session est vérifiée par le domaine AVANT la porte ; les droits, relus d'avance
  _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
  window: {},
}));
const porte = (nom) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  return (await E.preparer(ctx, inst(ctx))).Pont[nom](...a);
};

module.exports = {
  'rappels:donnees': porte('rappelsDonnees'),
  'rappels:etat': porte('rappelsEtat'),
  'rappels:ecrire': porte('rappelsEcrire'),
  'rappels:modele': porte('rappelsModele'),
  'rappels:fait': porte('rappelsFait'),
  'rappels:reporter': porte('rappelsReporter'),
  'rappels:supprimer': porte('rappelsSupprimer'),
};
