'use strict';
/* Les occasions (étape 5) : les thèmes d'occasion (dates de l'année, coupures, décalages) et les GRANDES occasions (les
   pièces de la page de chaque fête, ses offres écrites comme de vraies promotions et de vrais coupons, le bilan de la
   dernière occurrence, l'annonce en BROUILLON de campagne). Le code vit dans pont.js lui-même ; le calcul des dates et
   des offres dans occasions.js et grandes-occasions.js, que le domaine charge TELS QUELS (window.Occasions,
   window.GrandesOccasions) avec l'horloge du moteur. */
module.exports = {
  env: ['localStorage', 'Staff', 'Newsletter', 'window', 'Date', 'Math', 'Intl', 'console'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError'],
  globaux: ['_logEchec'],
  scripts: ['occasions.js', 'grandes-occasions.js'],
  modules: [
    { fichier: 'promo.js', global: 'Promo', coeurs: ['getPromos', 'getCoupons', 'putPromos', 'putCoupons', 'initBar'], exclure: ['initBar'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['occasionsDonnees', 'occasionsEcrire', 'grandesOccasionsDonnees', 'grandesOccasionsChercher',
      'grandesOccasionsEcrire', 'grandesOccasionsRapport', 'grandesOccasionsAnnoncer'], exclure: ['_session', '_droit', '_non'] },
  ],
};
