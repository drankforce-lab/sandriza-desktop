'use strict';
/* La connexion du personnel (étape 8.2, réécriture native) : les cœurs de staff.js (connexion*) copiés par fermeture et
   joints au Staff de l'env ; les portes de pont.js. */
const C = ['connexionContexte', 'connexionCaptchaRequis', 'connexionEntrer', 'connexionMfa', 'connexionMfaAbandon', 'connexionOubli', 'connexionNip',
  'connexionMaintenance', 'connexionEcranWeb', 'connexionOuvrir', 'connexionMfaConfig', 'connexionCle', 'connexionCleEntrer', 'connexionCleAjouter',
  'connexionCleDecliner', 'connexionMfaConfigConfirmer', 'connexionMdpDonnees', 'connexionMdpEcrire', 'connexionQuestionsDonnees', 'connexionQuestionsEcrire'];
module.exports = {
  // QR, App, document, location : fournis par le domaine (domaines/connexion.js)
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout', 'setInterval', 'QR', 'App', 'document', 'location'],
  turso: ['setConfig', 'staffUpsert', 'sessionActivate', 'fetchAll', 'configListUpsert', 'staffVerifyPassword', 'staffMfa', 'staffCleConnexion', 'maintenanceNip', 'maintenanceEtat', 'staffFetchFull', 'sessionRevoke'],
  db: ['resetHotCache'],
  staff: C,
  // ce qui tient à la PAGE, fourni par le domaine : la surveillance d'inactivité et le rafraîchissement de la session
  // (la coquille les reprend), le chargement des modules d'administration (sans objet sans page)
  staffNatif: ['initIdleMonitor', '_loadGatedAdminModules'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'data.js', global: 'RateLimit', coeurs: ['checkLock', 'clearFailures', 'getFailureCount', 'getStatus', 'registerFailure'], ouverture: 'const RateLimit = (() => {' },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: C, exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
