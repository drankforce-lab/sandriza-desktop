'use strict';
/* Les dépenses et le registre des véhicules (étape 6) : la liste, la fiche, les taxes, enregistrer, supprimer, le reçu
   (déposé et rouvert), la facture, le brouillon, la conversion, l'annuaire des fournisseurs ; les véhicules, les
   odomètres, les déplacements, les changements d'usage, la DPA, le catalogue. Même droit pour tout : les dépenses.
   Portes dans pont.js ; cœurs dans expenses.js et vehicules.js. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'Date', 'Math', 'Intl', 'console'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'vehiculeCloture'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'expenses.js', global: 'Expenses', coeurs: ['_annuaireDonnees', '_annuaireEcrireCoeur', '_annuaireRetirerCoeur', '_depenseBrouillonEcrire', '_depenseBrouillonJeter', '_depenseBrouillonLire', '_depenseConvertirCoeur', '_depenseEcrireCoeur', '_depenseFactureCoeur', '_depenseLire', '_depenseRecuCoeur', '_depenseRecuOuvrir', '_depenseSupprimerCoeur', '_depenseTaxesCoeur', '_depensesDonnees', 'getExpenses'],
      // la compression d'un reçu (canevas) : la MÊME routine, dans la page d'images (domaines/gestion.js _compressImage)
      exclure: ['_compressImage'] },
    { fichier: 'vehicules.js', global: 'Vehicules', coeurs: ['CATALOGUE_BASE', 'RAISONS', 'TYPES', 'TYPE_MAP', 'bilanCoeur', 'catalogueMajCoeur', 'changementEcrireCoeur', 'classeDpa', 'cloturerAnneesCoeur', 'deplacementEcrireCoeur', 'deplacementSupprimerCoeur', 'dernierOdometre', 'dpaCoeur', 'dpaDemandeeEcrireCoeur', 'enService', 'getCatalogue', 'getChangements', 'getDeplacements', 'getVehicules', 'odometreAnnee', 'odometreEcrireCoeur', 'partDepense', 'relevesOdometre', 'tableauxBC', 'vehiculeEcrireCoeur', 'vehiculeSupprimerCoeur'] },
    // une dépense saisie ferme d'office le rappel « Saisir les dépenses » qui l'attendait
    { fichier: 'rappels.js', global: 'Rappels', coeurs: ['autoFaitCoeur'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['depensesDonnees', 'depensesOuvrir', 'depensesAOuvrir', 'vehiculesDonnees', 'vehiculesEcrire', 'vehiculesOdometre', 'vehiculesSupprimer', 'vehiculesDeplacement', 'vehiculesDeplacementOter', 'vehiculesChangement', 'vehiculesDpa', 'vehiculesCatalogue', 'depensesLire', 'depensesTaxes', 'depensesEnregistrer', 'depensesSupprimer', 'depensesRecu', 'depensesRecuOuvrir', 'depensesFacture', 'depensesBrouillonLire', 'depensesBrouillonEcrire', 'depensesBrouillonJeter', 'depensesConvertir', 'depensesAnnuaire', 'depensesAnnuaireEcrire', 'depensesAnnuaireRetirer'],
      // le module des dépenses est chargé par le moteur lui-même (la page le récupérait du portail)
      exclure: ['_session', '_droit', '_non', '_depensesPret'] },
  ],
};
