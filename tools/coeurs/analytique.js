'use strict';
/* La publicité ciblée et l'analytique (étape 5) : cinq lectures calculées depuis les ventes (vue d'ensemble, segments,
   promotions, attribution sociale, satisfaction du chat) et les campagnes (créer, lancer, supprimer). L'export CSV d'un
   segment se dessine dans la page (document/Blob) : le domaine passe par appelPage. Social.triggerPattern (une campagne
   lancée) est composé et mis en file par la page : l'environnement le passe à l'effet `social`, comme les promotions. */
module.exports = {
  env: ['localStorage', 'Staff', 'Toast', 'Social', 'window', 'Date', 'Math', 'console'],
  turso: ['marketing', 'setConfig', 'configListUpsert', 'configListRemove', 'lastListError'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'promo.js', global: 'Promo', coeurs: ['getPromos', 'getCoupons', 'isActive'] },
    { fichier: 'loyalty.js', global: 'Loyalty', coeurs: ['getStatsKPIs'] },
    { fichier: 'livechat.js', global: 'LiveChat', coeurs: ['getSatisfactionStats'] },
    { fichier: 'analytics.js', global: 'Analytics', coeurs: ['_analyticsOverviewCoeur', '_analyticsSegmentsCoeur', '_analyticsPromosCoeur',
      '_analyticsSocialCoeur', '_analyticsSatisfactionCoeur', '_analyticsCampaignsCoeur', '_analyticsCampFormCoeur', '_analyticsAudienceCoeur',
      '_analyticsCampSaveCoeur', '_analyticsCampLaunchCoeur', '_analyticsCampDeleteCoeur'] },
  ],
};
