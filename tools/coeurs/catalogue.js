'use strict';
/* La boîte (les sélections de saison : proposer, composer, valider, prélever, réglages — l'opération du serveur `boite`) et le catalogue en CSV (état, exporter, modèle, analyser, lignes, appliquer, rapport, avis, réinitialiser). Portes dans pont.js ; cœurs dans catalogio.js. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'boite', 'productsFullLoaded', 'importObjectFromUrl', 'upsert', 'upsertPatch', 'productsEnsureFull', 'syncSeq', 'prodIdsReserver', 'signalerEchec', 'productHistoryAppend'],
  db: ['getWarehouses', 'variantSku', 'createProduct', 'updateProduct', 'updateProductLocal', 'getInvMeta', 'getSizeGuides'],
  globaux: ['_logEchec'],
  modules: [
    // (2026-12-01) l'envoi des courriels : sans lui, ces branches ne s'exécutaient JAMAIS au moteur (garde typeof muette)
    { fichier: 'newsletter.js', global: 'Newsletter', coeurs: ['getCfg'] },
    { fichier: 'cart.js', global: 'Cart', coeurs: ['getStockNotifs'] },
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_prodHistRecord', 'renderSection', '_sendBackInStockEmails'], exclure: ['renderSection', '_sendBackInStockEmails'] },
    { fichier: 'catalogio.js', global: 'CatalogIO', coeurs: ['_analyserCoeur', '_appliquerCoeur', '_avisCoeur', '_etatCoeur', '_exporterCoeur', '_lignesCoeur', '_modeleCoeur', '_rapportCoeur', '_reinitCoeur'], exclure: ['_progres'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['boiteSaison', 'boiteProposer', 'boiteComposer', 'boiteValider', 'boiteDevalider', 'boitePrelever', 'boiteReglages', 'boiteReglagesEcrire', 'boiteProduits', 'catalogioEtat', 'catalogioExporter', 'catalogioModele', 'catalogioAnalyser', 'catalogioLignes', 'catalogioAppliquer', 'catalogioRapport', 'catalogioAvis', 'catalogioReinit'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
