'use strict';
/* La traduction d'une saisie (étape 7) : le dictionnaire du site d'abord, sinon le modèle de traduction PAR LE SERVEUR (turso-proxy groq_chat : la clé n'est jamais au poste). Porte dans pont.js, cœur dans i18n.js. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'groqChat'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'i18n.js', global: 'Lang', coeurs: ['traduireSaisie', 'autoTranslate'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['langueTraduire'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
