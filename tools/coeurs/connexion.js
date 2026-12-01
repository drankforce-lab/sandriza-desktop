'use strict';
/* La connexion du personnel (étape 8.2, réécriture native) : les cœurs de staff.js (connexion*) copiés par fermeture et
   joints au Staff de l'env ; les portes de pont.js. */
const C = ['connexionContexte', 'connexionCaptchaRequis', 'connexionEntrer', 'connexionMfa', 'connexionMfaAbandon', 'connexionOubli', 'connexionNip',
  'connexionMaintenance', 'connexionEcranWeb', 'connexionOuvrir', 'connexionMfaConfig', 'connexionCle', 'connexionCleEntrer', 'connexionCleAjouter',
  'connexionCleDecliner', 'connexionMfaConfigConfirmer', 'connexionMdpDonnees', 'connexionMdpEcrire', 'connexionQuestionsDonnees', 'connexionQuestionsEcrire',
  // la session ouverte (étape 8.2) : l'activité notée, rester connecté, fermer maintenant — et, par eux, la surveillance
  // d'inactivité et le rafraîchissement de la session de staff.js, copiés tels quels
  'noterActivite', 'resterConnecte', 'fermerMaintenant',
  // la session telle que staff.js la juge (expiration comprise) : c'est elle que les portes de ce domaine consultent
  'getSession'];
module.exports = {
  // QR, App, document, location : fournis par le domaine (domaines/connexion.js)
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout', 'setInterval', 'QR', 'App', 'document', 'location'],
  turso: ['setConfig', 'staffUpsert', 'sessionActivate', 'fetchAll', 'configListUpsert', 'staffVerifyPassword', 'staffMfa', 'staffCleConnexion', 'maintenanceNip', 'maintenanceEtat', 'staffFetchFull', 'sessionRevoke'],
  db: ['resetHotCache'],
  staff: C,
  // ce qui tient à la PAGE, fourni par le domaine : le chargement des modules d'administration (sans objet sans page)
  staffNatif: ['_loadGatedAdminModules'],
  globaux: ['_logEchec'],
  modules: [
    // (2026-12-01) l'envoi des courriels : sans lui, ces branches ne s'exécutaient JAMAIS au moteur (garde typeof muette)
    { fichier: 'newsletter.js', global: 'Newsletter', coeurs: ['_wrap', 'apiSend', 'bilingualHtml', 'fromTransactionnel'] },
    { fichier: 'data.js', global: 'RateLimit', coeurs: ['checkLock', 'clearFailures', 'getFailureCount', 'getStatus', 'registerFailure'], ouverture: 'const RateLimit = (() => {' },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: C.filter((n) => n.indexOf('connexion') === 0).concat(['sessionActivite', 'sessionRester', 'sessionFermer']), exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
