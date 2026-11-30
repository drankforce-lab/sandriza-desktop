'use strict';
/* Les recommandations (étape 5) : règles d'affichage sur une fiche (créer, éditer, activer, ordre, supprimer —
   défaut retiré, restaurer), liaisons manuelles, statistiques, générateur d'agencement. */
module.exports = {
  env: ['localStorage', 'Staff', 'Date', 'Math', 'console'],
  modules: [
    { fichier: 'recommendations.js', global: 'Recommendations', coeurs: ['_agencementDonnees', '_agencementPublierCoeur', '_recRuleCreerCoeur',
      '_recRuleEditerCoeur', '_recoDonnees', '_recoStats', '_recoBasculerCoeur', '_recoDeplacerCoeur', '_recoSupprimerCoeur', '_recoRestaurerCoeur',
      '_recoLiaisonsCoeur', '_recoViderLiaisonsCoeur'] },
  ],
};
