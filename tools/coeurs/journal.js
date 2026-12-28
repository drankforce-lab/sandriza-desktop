'use strict';
/* Les journaux du personnel (étape 6) : les accès, les impressions, les automatismes, les erreurs JavaScript des
   clientes, les verrous (et leur déverrouillage forcé, réservé à l’administrateur général — le serveur revérifie), la
   recherche, les exports, les purges, les SMS et les appels (lus au serveur, par twilio-api.php).
   Les portes vivent dans pont.js ; le cœur dans staff.js.
   ⚠ staff.js lit LUI-MÊME la session du personnel (elg_staff_session : la personne, son rôle, ses permissions) dans
   le magasin — qui est, en production, toute la mémoire de la page. Les portes du pont, elles, lisent les droits du
   moteur (relus d'avance). */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Toast', 'window', 'fetch', 'Date', 'Math', 'Intl', 'console'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'staffUpsert', 'lockAdmin'],
  // le libellé d'un verrou de commande (son numéro)
  db: ['getOrderById'],
  // Admin.renderSection : l'écran du site redessiné — un geste de la page, sans objet au moteur
  gardesVoulues: ['Admin'],
  globaux: ['_logEchec'],
  modules: [
    // les libellés des genres d'impression (le journal des impressions)
    { fichier: 'printagent.js', global: 'PrintAgent', coeurs: ['PRINT_KINDS', 'getPrintLog', 'purgePrintLog'] },
    { fichier: 'staff.js', global: 'Staff', coeurs: ['journauxDonnees', 'journauxVerrousCoeur', 'jsErreursVuesCoeur', 'jsErreursPurgerCoeur',
      'journalPurgerAccesCoeur', 'journalPurgerPrintsCoeur', 'journalPurgerAutoCoeur', 'journalRechercheCoeur', 'journalStatsToggleCoeur', 'journalDeverrouillerCoeur', 'journalDeverrouillerToutCoeur'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['journauxDonnees', 'journauxVerrous', 'jsErreursVues', 'jsErreursPurger',
      'journalPurgerAcces', 'journalPurgerPrints', 'journalPurgerAuto', 'journalStatsToggle', 'journalDeverrouiller', 'journalDeverrouillerTout',
      'journalRecherche', 'journalSms', 'journalAppels'],
      exclure: ['_session', '_droit', '_non'] },
  ],
};
