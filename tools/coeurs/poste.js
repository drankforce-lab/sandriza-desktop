'use strict';
/* Le poste (étape 7) : répertoire des fournisseurs, présence des collègues (liste, déconnecter, message — par le serveur), maintenance exclusive (état, écrire), les points d'attention du tableau de bord. Portes dans pont.js. RESTENT À LA PAGE : ouvrir la fenêtre de maintenance et ouvrir une tuile du tableau (fenêtres de la coquille). */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'presence', 'maintenanceExclusif', 'fiabilite', 'risque', 'syncSeq', 'configEntree'],
  db: ['getSuppliers', 'createSupplier', 'saveSuppliers'],
  staff: ['ROLES'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'prevision.js', global: 'Prevision', coeurs: ['donnees'] },
    { fichier: 'bons-commande.js', global: 'BonsCommande', coeurs: ['_bcDonnees'] },
    // (2026-12-03, F3) la démarque dans « À faire aujourd'hui »
    { fichier: 'promo.js', global: 'Promo', coeurs: ['getPromos'] },
    { fichier: 'demarque.js', global: 'Demarque', coeurs: ['_droit', 'donnees'] },
    { fichier: 'admin.js', global: 'Admin', coeurs: ['_maintExclusifDonnees', '_maintExclusifEcrire', '_posFileEtat', '_presenceDeconnecterCoeur', '_presenceDonnees', '_presenceMessageCoeur', '_repertoireAjouterCoeur', '_repertoireDonneesCoeur'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['repertoireDonnees', 'repertoireAjouter', 'maintenanceEtatOp', 'maintenanceEcrireOp', 'presenceListe', 'presenceDeconnecter', 'presenceMessage', 'tableauAttention'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
