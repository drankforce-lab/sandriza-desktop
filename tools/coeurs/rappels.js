'use strict';
/* Les rappels (étape 6) : la liste, les rappels DUS (l'application les demande toutes les 15 minutes pour ses
   notifications — et c'est cette porte qui clôt les odomètres au 31 décembre), écrire, ajouter un modèle, fait,
   reporter, supprimer. Le code des portes vit dans pont.js ; le cœur dans rappels.js (avec ce qu'il lit des dépenses
   et des déplacements). */
module.exports = {
  env: ['localStorage', 'Staff', 'window', 'Date', 'Math', 'Intl', 'console'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'vehiculeCloture'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'expenses.js', global: 'Expenses', coeurs: ['getExpenses'] },
    { fichier: 'vehicules.js', global: 'Vehicules', coeurs: ['getDeplacements', 'cloturerAnneesCoeur'] },
    { fichier: 'rappels.js', global: 'Rappels', coeurs: ['LS', 'CFG', 'FREQUENCES', 'MODULES', 'MODELES', 'getRappels', 'etat', 'dus', 'suivante',
      'ecrireCoeur', 'ajouterModeleCoeur', 'faitCoeur', 'autoFaitCoeur', 'reporterCoeur', 'supprimerCoeur', '_auj'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['rappelsDonnees', 'rappelsEtat', 'rappelsEcrire', 'rappelsModele', 'rappelsFait',
      'rappelsReporter', 'rappelsSupprimer'], exclure: ['_session', '_droit', '_non'] },
  ],
};
