'use strict';
/* Les réseaux sociaux (étape 5) : la file et l'historique (publier — verdict RÉSEAU PAR RÉSEAU —, tout publier,
   ignorer, vider), la planification (planifier, replanifier, retenir), les liens suivis, les statistiques, le recyclage,
   les meilleurs moments, la configuration des réseaux (sans jamais rendre un jeton) et les patrons de publication. */
module.exports = {
  env: ['localStorage', 'Staff', 'Lang', 'fetch', 'window', 'location', 'setTimeout', 'Date', 'Math', 'console'],
  turso: ['marketing', 'setConfig', 'configListUpsert', 'configListRemove', 'lastListError'],
  db: ['validStockKeys', 'stockVariante'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'newsletter.js', global: 'Newsletter', coeurs: ['siteUrl'] },
    { fichier: 'social.js', global: 'Social', coeurs: ['_sociauxDonnees', '_sociauxPublierCoeur', '_sociauxPublierToutCoeur', '_sociauxIgnorerCoeur',
      '_sociauxViderHistoriqueCoeur', '_sociauxPlanifierCoeur', '_sociauxReplanifierCoeur', '_sociauxRetenirCoeur', '_liensSuivisCoeur', '_sociauxStatsCoeur',
      '_sociauxRecyclageCoeur', '_meilleursMoments', '_sociauxConfigDonnees', '_sociauxConfigEcrireCoeur', '_sociauxTesterCoeur', '_patronsDonnees',
      '_patronEcrireCoeur', '_patronBasculerCoeur', '_patronSupprimerCoeur', '_patronApercuCoeur'] },
  ],
};
