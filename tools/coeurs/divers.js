'use strict';
/* Le reste de l'administration (étape 7) : incidents de confidentialité, archives, seconde vie, codes-barres, recherche partout, listes des produits et des collections, le veilleur, les verrous, le journal d'envoi de l'infolettre, les statistiques, les exemples de courriels, le brouillon, le NIP des photos, la téléphonie (SMS, messagerie vocale — par le serveur), l'assistante (l'IA du site, par le serveur), les suggestions d'adresse, le repli d'un panneau. Portes dans pont.js. RESTENT À LA PAGE : décrire et enregistrer une collection (dessin, fichiers), ouvrir l'assistante ; et, hors de ce lot, la session (minuteries de la page), les imprimantes et les étiquettes (l'agent d'impression local), la traduction automatique. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout', 'Lang', 'Social'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'lockList', 'courrielBoutique', 'nipEtat', 'nipEcrire', 'nipRetirer', 'avisClientesExemples', 'reveilsExemples', 'desaboUrl', 'upsertPatch', 'upsert', 'signalerEchec', 'isLockedError', 'syncPrivateList', 'repriseTraiter', 'ecrireConfig', 'syncSeq', 'configEntree'],
  tursoExclure: ['_revHandle', '_msgHandle'],
  db: ['lowStockVariants', 'getSupplierById', 'sweepOrdersArchive', 'sweepReturnArchive', 'getArchivedOrders', 'getReturnArchive', 'getArchivedInvoices', 'getArchivedRefunds', 'getOrderById', 'reactivateOrder', 'updateOrder', 'getGaConfig', 'getPhoneConfig', 'getReturnRefDate', 'getReturnPolicyConfig', 'getInvoices', 'updateProductsLot', 'updateProduct', 'getCollections', 'variantSku', 'resetHotCache', 'getShippingConfig', 'getSecondeVieCfg', 'getUserById', 'createCollection', 'updateCollection', 'getCollections'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'newsletter.js', global: 'Newsletter', coeurs: ['triggerNewCollection', 'TPL', '_wrap', 'apiSend', 'canSend', 'emailBodyFor', 'emailSubjectFor', 'fromTransactionnel', 'getCfg', 'orderLangCtx', 'siteUrl'] },
    { fichier: 'secondevie.js', global: 'SecondeVie', coeurs: ['donnees', 'traiter', 'reglagesEcrire'] },
    { fichier: 'promo.js', global: 'Promo', coeurs: ['getPromos'] },
    { fichier: 'expenses.js', global: 'Expenses', coeurs: ['getExpenses'] },
    { fichier: 'cart.js', global: 'Cart', coeurs: ['_addrSuggestCoeur'] },
    { fichier: 'assistante.js', global: 'Assistante', coeurs: ['_droit', 'demander'] },
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_colEcrire', 'CAT_LABELS', '_archiveReactiverCoeur', '_archivesDonnees', '_codesbarresDonnees', '_incidentEcrireCoeur', '_incidentSupprimerCoeur', '_incidentsDonnees', '_produitLigne', '_produitsDonnees', '_sendDeliveryEmail', '_sendShippingEmail', '_statsGaCoeur', '_statsTelephonieCoeur', '_tableauVivant', '_verrousCoeur', '_rafraichirSiSection', '_lockRenewStop'],
      exclure: ['_rafraichirSiSection', '_lockRenewStop'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['identite', 'collectionEnregistrer', 'incidentsDonnees', 'incidentEcrire', 'incidentSupprimer', 'collectionContexte', 'collectionLire', 'telIaJournal', 'telResume', 'telSmsEnvoyer', 'telSmsLu', 'telSmsSuppr', 'telSmsPage', 'telVmLu', 'telVmSuppr', 'assistanteDemander', 'courrielsExemples', 'brouillonLire', 'brouillonEcrire', 'brouillonJeter', 'nipEtat', 'nipEcrire', 'nipRetirer', 'produitsListe', 'produitsOuvrir', 'produitsNouveau', 'collectionsListe', 'collectionsOuvrir', 'collectionsNouvelle', 'codesbarresListe', 'codesbarresProduit', 'statsGa', 'statsTelephonie', 'archivesListe', 'archivesReactiver', 'archivesOuvrir', 'secondeVieDonnees', 'secondeVieTraiter', 'secondeVieRegler', 'recherchePartout', 'produitsLot', 'veilleurAnnonces', 'verrousListe', 'adresseSuggerer', 'uiRepli'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre', 'verrouPrendre'] },
  ],
};
