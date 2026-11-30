'use strict';
/* Le chat en ligne (étape 5) : les conversations (relues au serveur, repli sur la copie locale), lire, répondre,
   changer l'état, supprimer ; la configuration du chat, de son assistante IA, et sa photo. */
module.exports = {
  env: ['localStorage', 'Staff', 'Toast', 'Lang', 'window', 'fetch', 'setTimeout', 'Date', 'Math', 'console'],
  turso: ['marketing', 'syncPrivateList', 'cfgVersion'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'livechat.js', global: 'LiveChat', coeurs: ['_chatDonneesServeur', '_chatDonnees', '_chatLireServeur', '_chatLire', '_chatRepondreCoeur',
      '_chatStatutCoeur', '_chatSupprimerCoeur', '_chatCfgDonnees', '_chatCfgEcrireCoeur', '_chatIaEcrireCoeur', '_chatPhotoCoeur'],
      // Le widget de la visiteuse (redessiner, réappliquer les réglages) : un effet de la PAGE, fourni par l'environnement.
      exclure: ['_render', 'init'] },
  ],
};
