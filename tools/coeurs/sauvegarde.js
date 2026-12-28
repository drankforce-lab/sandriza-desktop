'use strict';
/* La sauvegarde (étape 7) : la liste, créer (et son avancement), le test d'intégrité, supprimer, purger, le déménagement de l'adresse des photos — tout par backup.php, le serveur tranche (administrateur général). Portes dans pont.js. RESTENT À LA PAGE : télécharger (le fichier est déposé par la page) et restaurer (la page se recharge ensuite). */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout', 'document', 'URL', 'Blob', 'atob', 'location'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'backup.js', global: 'Backups', coeurs: ['_sauvegardeRestaurerCoeur', '_sauvegardeTelechargerCoeur', '_deposerDossier', '_sauvegardeDonnees', '_sauvegardeCreerCoeur', '_sauvegardeProgresCoeur', '_sauvegardeIntegriteCoeur', '_sauvegardeSupprimerCoeur', '_sauvegardePurgerCoeur', '_photosAdresseCoeur'], ouverture: '(function () {' },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['sauvegardeRestaurer', 'sauvegardeTelecharger', 'sauvegardeDonnees', 'sauvegardeCreer', 'sauvegardeProgres', 'sauvegardeIntegrite', 'sauvegardeSupprimer', 'sauvegardePurger', 'sauvegardePhotosAdresse'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
