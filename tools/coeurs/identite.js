'use strict';
/* L'identité native (étape 8.3) : qui est connecté et ce qu'il peut faire, jugés comme staff.js les juge (getSession :
   expiration ; getCurrentStaff : compte actif ; can / hasPermission : les droits de la session, l’administrateur général)
   — copiés tels quels, sur la mémoire native de l'application. Employé par contexte.js en mode natif. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'document', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout'],
  staff: ['getSession', 'getCurrentStaff', 'can', 'isSuper', 'hasPermission', 'setPref', 'addLog', 'ROLES', 'PERMISSIONS',
    // les exports CSV des journaux (téléchargés par le lien natif de contexte.js) et la localisation du poste
    'journalExportAccesCoeur', 'journalExportPrintsCoeur', 'journalExportAutoCoeur', 'secMaLocalisationCoeur'],
  // setPref (le profil de la personne) et addLog (le journal du personnel) écrivent au serveur
  turso: ['setConfig', 'staffUpsert', 'configListUpsert'],
  globaux: ['_logEchec'],
  modules: [],
};
