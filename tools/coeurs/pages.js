'use strict';
/* Les pages de la boutique (FAQ, contact, vedettes, pied de page, pages libres, boîte de réception, politiques), les liens d'accès partagés (paquets, liste, créer, révoquer, supprimer, mot de passe, journal, comptes, courriel) et le tableau de bord (lire, soldes, verrous, tuiles, sauvegarde). Portes dans pont.js ; cœurs dans admin.js. RESTENT À LA PAGE : la liste des pages et le guide des tailles (données de la page), l'aperçu d'une politique, l'attention et l'ouverture du tableau (navigateur), la boîte de réception (elle resynchronise la liste de la page). */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'lockList', 'cfgVersion', 'coffreDeposer'],
  tursoExclure: ['_revHandle', '_msgHandle'],
  db: ['lowStockVariants', 'getInvoices', 'hasLowStock', 'getNavConfig', 'saveNavConfigV', 'getReturnRefDate', 'getReturnPolicyConfig', 'getOrderById', 'resetHotCache', 'getShippingConfig', 'texteLivraisonGratuite', 'getReturnPolicyDays', 'getSizeGuides'],
  fenetre: [{ fichier: 'shop.js', nom: 'SZG_SYSTEMES' }],
  globaux: ['_logEchec'],
  modules: [
    // (2026-12-01) l'envoi des courriels : sans lui, ces branches ne s'exécutaient JAMAIS au moteur (garde typeof muette)
    { fichier: 'newsletter.js', global: 'Newsletter', coeurs: ['_wrap', 'apiSend', 'bilingualHtml', 'bilingualSubject'] },
    { fichier: 'vehicules.js', global: 'Vehicules', coeurs: ['partDepense'] },
    { fichier: 'expenses.js', global: 'Expenses', coeurs: ['CAT_MAP', 'getExpensesByYear', 'tpsAdmissible', 'tvqAdmissible', 'getExpenses'] },
    { fichier: 'payments.js', global: 'Payments', coeurs: ['getSquareSummary'] },
    { fichier: 'currency.js', global: 'Currency', coeurs: ['getRateInfo'] },
    { fichier: 'livechat.js', global: 'LiveChat', coeurs: ['enAttenteReponse'], exclure: ['_render', 'init'] },
    { fichier: 'compta.js', global: 'Compta', coeurs: ['resultat', 'budgetLire'] },
    { fichier: 'backup.js', global: 'Backups', coeurs: ['_sauvegardeDonnees'], ouverture: '(function () {' },
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_DOCKABLES', '_DOCK_MIN', '_dockPossible', '_dockEtat', 'renderSection', '_builtinFooterEcrireCoeur', '_contactInboxViderCoeur', '_contactMsgSupprimerCoeur', '_customPageDonnees', '_customPageEcrireCoeur', '_customPageFooterCoeur', '_customPageSupprimerCoeur', '_getDashTilesCfg', '_pageContactEcrireCoeur', '_pageFaqEcrireCoeur', '_pageSizesEcrireCoeur', '_pageVedetteAjouterCoeur', '_pageVedetteRetirerCoeur', '_pagesDonnees', '_politiqueApercuCoeur', '_politiqueEcrireCoeur', '_tableauDonnees', '_tableauVerrousCoeur'],
      exclure: ['renderSection'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['tableauOuvrir', 'pagesDonnees', 'pagesFaqEcrire', 'pagesContactEcrire', 'pagesSizesEcrire', 'pagesVedetteAjouter', 'pagesVedetteRetirer', 'pagesFooter', 'pagesCustomFooter', 'pagesCustomSupprimer', 'pagesInboxSupprimer', 'pagesInboxVider', 'pagesPolitiqueEcrire', 'pagesPolitiqueApercu', 'pagesCustomDonnees', 'pagesCustomEcrire', 'liensPaquets', 'liensListe', 'liensCreer', 'liensRevoquer', 'liensSupprimer', 'liensMotDePasse', 'liensJournal', 'liensComptes', 'liensCourriel', 'tableauLire', 'tableauEtiquettesVu', 'tableauSoldes', 'tableauVerrous', 'tableauTuiles', 'tableauSauvegarde'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
