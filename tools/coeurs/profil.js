'use strict';
/* Mon profil (étape 6) : SES données (nom, rôle, questions de sécurité, clés d'identification), son mot de passe
   (l'actuel vérifié par le serveur), ses questions, son prénom et son nom, renommer ou retirer une de SES clés.
   Toujours SA fiche : staff.js relit la personne connectée (sa session du personnel), jamais un identifiant reçu ;
   le serveur revérifie par la session. ⚠ AJOUTER une clé passe par le navigateur (WebAuthn) : la page s'en charge. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Toast', 'window', 'fetch', 'navigator', 'Date', 'Math', 'Intl', 'console'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'staffUpsert', 'staffPwCheck', 'staffMfa'],
  // Admin.renderSection : l'écran du site redessiné — un geste de la page, sans objet au moteur
  gardesVoulues: ['Admin'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'staff.js', global: 'Staff', coeurs: ['_profilDonnees', '_profilMotDePasseCoeur', '_profilQuestionsCoeur', '_profilNomCoeur',
      '_profilCleRetirerCoeur', '_profilCleRenommerCoeur'],
      // l'adresse IP du poste (journal d'audit) : demandée PAR LA PAGE (admin-routines IP_POSTE)
      exclure: ['_fetchIP'] },
  ],
};
