'use strict';
/* LA VRAIE PAGE PRODUIT de la boutique (shop.js renderProductDetail) et sa vraie carte, copiées telles quelles : le contrôle
   de rendu de l'importation les montre (domaines/page-produit.js). Aucun script de la page n'est exécuté. */
module.exports = {
  // la cliente n'est pas connectée, aucun palier ni recommandation : comme une première visite
  gardesVoulues: ['Lancement', 'Paliers', 'Recommendations', 'Loyalty'],
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'document', 'getComputedStyle', 't', 'App', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout', 'szVigAttrs'],
  turso: ['setConfig', 'lastListError', 'marketing', 'upsertPatch', 'groqChat'],
  db: ['productRef', 'productRefById', 'precoActive', 'updateProductLocal', 'getInvMeta', 'isHot', 'ETATS_SECONDE_MAIN', 'dispoVente', 'stockVariante', 'estPreco', 'canadaToujoursGratuit', 'getShippingConfig', 'precoDateTexte', 'precoDelai', 'productIdOf', 'getReturnPolicyDays', 'getOrdersByUser', 'getSizeGuides'],
  globaux: ['_logEchec'],
  // les fonctions de shop.js HORS du module Shop, que la page appelle nues ou par window
  fenetre: [
    'SZ_ENS_TYPE', 'szEnsembleVoletHtml', 'szEnsembleN', 'szEnsembleEtiq', '_lookZoneHtml', '_pdpMediasDe', '_pdpFibreHtml', 'szEntretienVoletHtml', 'szEstAccessoire', 'szDimensionsVoletHtml', 'szgReglages', 'pdpMesuresTailleHtml', '_pdpInviteMesures', '_pdpRappelGuideHtml', '_guideIdResolu', '_szgEsc', '_szgPref', '_szgColonnes', '_szgCellule', '_szgArr', '_szgNum', 'SZG_SYSTEMES', 'SZG_SYS_DEFAUT', 'SZ_DIM', 'SZ_DIM_LIB', 'szEntretienIco', 'szEntretienDe', 'SZ_ENTRETIEN', '_gtTrouver',
  ].map((nom) => ({ fichier: 'shop.js', nom, nu: true })),
  modules: [
    { fichier: 'i18n.js', global: 'Lang', coeurs: ['t', 'isEN', 'autoTranslate'] },
    { fichier: 'currency.js', global: 'Currency', coeurs: ['fmt', 'fmtCourt'] },
    { fichier: 'promo.js', global: 'Promo', coeurs: ['getQuantityPromo', 'getDiscountedPrice', 'getProductBadges', 'getEnsemblesForProduct'] },
    { fichier: 'shop.js', global: 'Shop', coeurs: ['renderProductCard', 'renderProductDetail', 'adjustColor'] },
  ],
};
