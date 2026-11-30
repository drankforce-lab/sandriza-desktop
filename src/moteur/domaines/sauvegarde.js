'use strict';
/* ══ LE DOMAINE SAUVEGARDE (étape 7) ══
   RIEN N'EST RÉÉCRIT : sauvegarde-coeur.js est GÉNÉRÉ (tools/coeur-generer.js, tools/coeurs/sauvegarde.js) depuis pont.js
   et backup.js. Tout passe par backup.php : le serveur tranche (super-administrateur), le moteur ne fait que transmettre.
   RESTENT À LA PAGE : télécharger (le fichier est déposé par la page, suivi des téléchargements) et restaurer (la page se
   recharge ensuite pour tout relire). */
module.exports = require('../porte-pont').domaine('sauvegarde', (env) => require('../sauvegarde-coeur')(env), {
  'sauvegarde:donnees': 'sauvegardeDonnees',
  'sauvegarde:creer': 'sauvegardeCreer',
  'sauvegarde:progres': 'sauvegardeProgres',
  'sauvegarde:integrite': 'sauvegardeIntegrite',
  'sauvegarde:supprimer': 'sauvegardeSupprimer',
  'sauvegarde:purger': 'sauvegardePurger',
  'sauvegarde:photosAdresse': 'sauvegardePhotosAdresse',
});
