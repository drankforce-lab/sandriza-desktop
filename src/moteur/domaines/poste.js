'use strict';
/* ══ LE DOMAINE POSTE (étape 7) — répertoire, présence, maintenance exclusive, points d'attention ══
   RIEN N'EST RÉÉCRIT : poste-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/poste.js) depuis pont.js (les portes)
   et ce qu'elles emploient (admin.js, prevision.js, bons-commande.js). La présence et la maintenance passent par le serveur.
   RESTENT À LA PAGE : ouvrir la fenêtre de maintenance, ouvrir une tuile du tableau (fenêtres de la coquille). */
module.exports = require('../porte-pont').domaine('poste', (env) => require('../poste-coeur')(env), {
  'repertoire:donnees': 'repertoireDonnees',
  'repertoire:ajouter': 'repertoireAjouter',
  'maintenance:etat': 'maintenanceEtatOp',
  'maintenance:ecrire': 'maintenanceEcrireOp',
  'presence:liste': 'presenceListe',
  'presence:deconnecter': 'presenceDeconnecter',
  'presence:message': 'presenceMessage',
  'tableau:attention': 'tableauAttention',
});
