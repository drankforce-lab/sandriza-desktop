'use strict';
/* L'aperçu d'une fiche produit (étape 8.3, mode natif) : la carte de la boutique (shop.js renderProductCard) et la page produit
   (admin.js _pfApercuHtml), avec les règles de style VIVANTES de la page — sans page, elles sont relues par la page d'images du
   moteur depuis les feuilles du site (domaines/apercu.js). Porte dans pont.js (produitApercu). */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'document', 'getComputedStyle', 't', 'App', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout', 'szVigAttrs'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'upsertPatch', 'groqChat'],
  db: ['productRef', 'productRefById', 'precoActive', 'updateProductLocal', 'getInvMeta', 'isHot', 'ETATS_SECONDE_MAIN'],
  globaux: ['_logEchec'],
  // (2026-12-07) le volet « L'ensemble » de la page produit (shop.js, hors du module Shop) : _pfApercuHtml l'appelle
  fenetre: [{ fichier: 'shop.js', nom: 'SZ_ENS_TYPE' }, { fichier: 'shop.js', nom: 'szEnsembleVoletHtml' }, { fichier: 'shop.js', nom: 'szEnsembleN', nu: true }, { fichier: 'shop.js', nom: 'szEnsembleEtiq', nu: true }],
  modules: [
    // la langue (i18n.js : le dictionnaire du site, la langue retenue elg_lang) — window.t du site = Lang.t
    { fichier: 'i18n.js', global: 'Lang', coeurs: ['t', 'isEN', 'autoTranslate'] },
    // les prix de la carte (Currency.fmt) — gardés par typeof dans le site : absents, le repli formaterait autrement
    { fichier: 'currency.js', global: 'Currency', coeurs: ['fmt'] },
    { fichier: 'promo.js', global: 'Promo', coeurs: ['getQuantityPromo', 'getDiscountedPrice', 'getProductBadges'] },
    { fichier: 'shop.js', global: 'Shop', coeurs: ['renderProductCard', 'adjustColor'] },
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_pfApercuHtml'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['produitApercu'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
