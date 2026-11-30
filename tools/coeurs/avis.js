'use strict';
/* Les avis des clients (étape 5) : la liste (onglets, page), la fiche, la modération — approuver (les points de l'avis :
   le serveur décide), masquer, supprimer, répondre —, retirer une photo (le nuage d'abord, l'objet du stockage ensuite). */
module.exports = {
  env: ['localStorage', 'Staff', 'Date', 'Math', 'console'],
  turso: ['pointsAvis', 'configListUpsert', 'configListRemove', 'lastListError'],
  modules: [
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_avisDonnees', '_avisLigne', '_avisApprouverCoeur', '_avisMasquerCoeur', '_avisRepondreCoeur',
      '_avisSupprimerCoeur', '_avisPhotoRetirerCoeur'] },
  ],
};
