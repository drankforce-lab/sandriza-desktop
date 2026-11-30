'use strict';
/* ══ LE DOMAINE OCCASIONS (étape 5) — d'après pont.js occasions* et grandesOccasions* ══
   RIEN N'EST RÉÉCRIT : occasions-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/occasions.js) depuis pont.js
   (le code des deux fenêtres y vit) et promo.js ; le calcul des dates et des offres, occasions.js et
   grandes-occasions.js, est copié TEL QUEL (occasions-scripts.js) et exécuté ici dans un bac à sable, avec l'horloge du
   moteur — ces fichiers exportent leur API avant de toucher au document.
   Les offres d'une grande occasion s'écrivent comme de vraies promotions et de vrais coupons (le serveur tient les
   listes entrée par entrée) ; l'annonce n'est qu'un BROUILLON de campagne de l'infolettre du moteur : rien ne part. */
const vm = require('vm');
const { non } = require('../outils');
const E = require('../site-env');
const SCRIPTS = require('../occasions-scripts');
const NL = require('./newsletter');

const DROITS = ['promotions', 'promotions:edit', 'newsletter', 'config-appearance:edit'];
const inst = (ctx) => E.instance(ctx, 'occasions', DROITS, (env) => require('../occasions-coeur')(env), (env) => {
  const C = env.C;
  // occasions.js / grandes-occasions.js : chargés une fois, sans document (ils s'arrêtent après avoir exporté leur API)
  const bac = { Date: env.Date, Math: env.Math, Intl, JSON, String, Number, Array, Object, parseInt, parseFloat, isNaN, isFinite, console: env.console };
  bac.window = bac; bac.globalThis = bac;
  vm.createContext(bac);
  Object.keys(SCRIPTS).forEach((f) => vm.runInContext(SCRIPTS[f], bac, { filename: f }));
  // L'infolettre du moteur (posée avant l'appel par le domaine) : l'annonce y écrit un brouillon de campagne.
  const nlApi = () => C().etat.__occNewsletter || null;
  const Newsletter = {
    siteUrl: (...a) => nlApi().siteUrl(...a),
    bilingualHtml: (...a) => nlApi().bilingualHtml(...a),
    _campagneEcrireCoeur: (...a) => nlApi()._campagneEcrireCoeur(...a),
  };
  return {
    // pont.js _session / _droit / _non : la session est vérifiée par le domaine AVANT le cœur ; les droits, relus d'avance
    _session: () => true, _droit: (p) => env.Staff.can(p), _non: (motif) => ({ ok: false, motif }),
    window: { Occasions: bac.Occasions, GrandesOccasions: bac.GrandesOccasions },
    Newsletter, Intl,
    // promo.js initBar : le bandeau de la PAGE se redessine (effet)
    initBar: () => { const c = C(); if (c.effets && c.effets.bandeauRafraichir) c.effets.bandeauRafraichir(); },
  };
});
const P = async (ctx) => (await E.preparer(ctx, inst(ctx))).Pont;

// Chaque porte : la session d'abord (comme _session() au pont), puis le cœur tel quel.
const porte = (nom, avant) => async (ctx, ...a) => {
  if (!(await ctx.session())) return non('session');
  const Pt = await P(ctx);
  if (avant) await avant(ctx);
  return Pt[nom](...a);
};
const avecInfolettre = async (ctx) => { ctx.etat.__occNewsletter = await NL.nl(ctx); };

module.exports = {
  'occasions:donnees': porte('occasionsDonnees'),
  'occasions:ecrire': porte('occasionsEcrire'),
  'grandesoccasions:donnees': porte('grandesOccasionsDonnees'),
  'grandesoccasions:chercher': porte('grandesOccasionsChercher'),
  'grandesoccasions:ecrire': porte('grandesOccasionsEcrire'),
  'grandesoccasions:rapport': porte('grandesOccasionsRapport'),
  'grandesoccasions:annoncer': porte('grandesOccasionsAnnoncer', avecInfolettre),
};
