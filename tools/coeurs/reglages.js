'use strict';
/* Réglages (étape 8.3, mode natif) : la téléphonie (standard Twilio — les secrets ne traversent jamais : un booléen « configuré ») et le mode lancement (l'état réel du serveur, launch_toggle.php). Portes dans pont.js, cœurs dans admin.js. L'origine du site vient de pageLieu (en natif : l'adresse de la boutique de l'application). */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'document', 'location', 'fetch', 'FormData', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout', 'Lang'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'phoneBloquer', 'phoneDebloquer', 'phoneSave', 'configCas'],
  db: ['getPhoneConfig', 'savePhoneConfig', 'setPhoneBloques', 'getHomepageBlocks', 'saveHomepageBlocks'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_lancementBasculerCoeur', '_lancementDonnees', '_telBloquerCoeur', '_telDebloquerCoeur', '_telephonieDonnees', '_telephonieEcrireCoeur', '_automationsDonnees', '_automationEmailEcrire', '_automationStatsEcrire', '_accueilDonnees', '_accueilEcrireCoeur', '_accueilReinitCoeur'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['configTelephonieDonnees', 'configTelephonieEcrire', 'configTelephonieBloquer', 'configTelephonieDebloquer', 'configLancementDonnees', 'configLancementBasculer', 'configAutomationsDonnees', 'configAutomationsEmail', 'configAutomationsStats', 'configAccueilDonnees', 'configAccueilEcrire', 'configAccueilReinit'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
