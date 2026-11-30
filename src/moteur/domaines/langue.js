'use strict';
/* ══ LE DOMAINE LANGUE (étape 7) — traduire une saisie ══
   RIEN N'EST RÉÉCRIT : langue-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/langue.js) depuis pont.js et
   i18n.js. Le dictionnaire du site d'abord ; sinon le modèle de traduction PAR LE SERVEUR (groq_chat : la clé n'est
   jamais au poste). Un chiffre perdu dans la traduction la fait refuser. */
module.exports = require('../porte-pont').domaine('langue', (env) => require('../langue-coeur')(env), {
  'langue:traduire': 'langueTraduire',
});
