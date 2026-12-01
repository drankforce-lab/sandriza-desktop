'use strict';
/* Les EFFETS de la page, réécrits pour le mode natif (étape 8.3) : les fonctions du site que des opérations déjà migrées appelaient dans la page (contexte.js effetsPage) — photos liées, courriels (expédition, retour, rappel de stock), facture par courriel, file de la caisse, taux de change, fidélité, publication automatique, document du livre — copiées par fermeture. Employées par contexte.js en mode natif à la place de la page. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'lockList', 'productsEnsureFull', 'configListUpsertR', 'syncPrivateList', 'courrielBoutique', 'desaboUrl', 'avisStockMaintenant', 'upsert', 'stockCommit', 'pointsAttribuer', 'fetchAll', 'upsertPatch', 'signalerEchec', 'syncSeq', 'isLockedError', 'fetchObjectDataUrl', 'syncAndReconcileList', 'gcValidate', 'prodIdsReserver'],
  db: ['resetHotCache', 'getUserById', 'getOrderById', 'getRefundsByOrder', 'getReturnPolicyDays', 'getInvoiceById', 'productRefById', 'saveOrders', 'saveInvoices', 'getInvoices', 'reserveOrderNumber', 'reserveInvoiceNumber', 'updateOrder', 'getReturnRefDate', 'getReturnPolicyConfig', 'getReturnArchive', 'getCarriersConfig', 'reserverIdsProduits'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'newsletter.js', global: 'Newsletter', coeurs: ['_wrap', 'apiSend', 'bilingualHtmlLang', 'bilingualSubjectLang', 'canSend', 'custEmailCtx', 'emailBodyFor', 'emailSubjectFor', 'fromTransactionnel', 'getCfg', 'orderLangCtx', 'siteUrl'] },
    { fichier: 'vehicules.js', global: 'Vehicules', coeurs: ['bilanCoeur', 'dpaCoeur', 'partDepense'] },
    { fichier: 'tax.js', global: 'Tax', coeurs: ['getRules', 'gstHst', 'linesForOrder', 'qst'] },
    { fichier: 'promo.js', global: 'Promo', coeurs: ['getCoupons'] },
    { fichier: 'payments.js', global: 'Payments', coeurs: ['getSquareSummary'] },
    { fichier: 'grandlivre.js', global: 'GrandLivre', coeurs: ['livreCoeur'] },
    { fichier: 'expenses.js', global: 'Expenses', coeurs: ['CATS', 'getExpenses', 'sumByTaxLine', 'totalTps', 'totalTpsTrim', 'totalTvq', 'totalTvqTrim', 'CAT_MAP', 'tpsAdmissible', 'tvqAdmissible', 'getExpensesByYear'] },
    { fichier: 'compta.js', global: 'Compta', coeurs: ['rabaisDe', 'venteNetteDe', 'estVente', 'resultatCoeur'] },
    { fichier: 'cart.js', global: 'Cart', coeurs: ['markNotifsNotified'] },
    { fichier: 'photos.js', global: 'Photos', coeurs: ['_attacherOriginesCoeur', 'lieesAuProduit', '_retirerApresProduitCoeur', '_photoGrosPlanRangerCoeur'] },
    { fichier: 'billing.js', global: 'Billing', coeurs: ['emailInvoice'] },
    { fichier: 'currency.js', global: 'Currency', coeurs: ['getRate'] },
    { fichier: 'loyalty.js', global: 'Loyalty', coeurs: ['onOrderEvent'] },
    { fichier: 'social.js', global: 'Social', coeurs: ['triggerPattern'] },
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_livreDocumentCoeur', '_posFileEnvoyer', '_retourCourriel', '_sendBackInStockEmails', '_sendShippingEmail', 'renderSection'], exclure: ['renderSection'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: [],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
