'use strict';
/* La modération des clients (étape 5) : les questions sur les produits (questions.js — répondre, publier, masquer,
   supprimer ; le serveur refuse « publiée » sans réponse), la liste noire (admin.js — ajout d'une entrée attendue du
   serveur, doublon refusé, retrait), les recherches sans résultat (admin.js — retirer un terme, vider le détail : le
   serveur retire, la copie locale ne fait que suivre). */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Date', 'Math', 'console'],
  turso: ['marketing', 'configEntree', 'configListUpsert', 'configListRemove', 'lastListError'],
  db: ['getBlacklist', 'blacklistEntree', 'getUserById'],
  modules: [
    // ⚠ Auth.getCurrentUser est la session CLIENT : au poste d'administration elle est vide (« répondu par » reste vide)
    { fichier: 'auth.js', global: 'Auth', coeurs: ['getCurrentUser'] },
    { fichier: 'questions.js', global: 'QuestionsProduits', coeurs: ['donnees', 'repondre', 'statut', 'supprimer'] },
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_listeNoireDonnees', '_listeNoireAjouterCoeur', '_listeNoireRetirerCoeur',
      '_recherchesDonnees', '_rechercheRetirerCoeur', '_rechercheViderCoeur'] },
  ],
};
