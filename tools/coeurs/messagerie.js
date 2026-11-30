'use strict';
/* La messagerie des clients (étape 5) : les billets par pile (en attente, répondus, tous), la lecture, la réponse —
   « répondu » posé PAR LE SERVEUR (billet_repondre, une seule réponse par billet), PUIS le courriel au client —, la
   suppression (attendue du serveur) et la durée de conservation des billets répondus.
   ⚠ Le courriel est composé par la PAGE (gabarits et relais de l'infolettre) : admin-routines COURRIEL_BILLET. */
module.exports = {
  env: ['localStorage', 'Staff', 'Date', 'Math', 'console'],
  turso: ['marketing', 'syncPrivateList', 'lastListError'],
  db: ['getSupportRetentionMonths'],
  modules: [
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_messagerieDonnees', '_messagerieLigne', '_messagerieTicket', '_messagerieRepondreCoeur',
      '_messagerieSupprimerCoeur', '_messagerieRetentionEcrire'], exclure: ['_sendSupportReplyEmail'] },
  ],
};
