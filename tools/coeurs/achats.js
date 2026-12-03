'use strict';
/* Les achats (étape 6) : les bons de commande aux fournisseurs (la liste, les propositions de réassort — seuil ou
   prévision —, chercher, écrire, créer par fournisseur, envoyer, annuler, clore, RECEVOIR — le stock réel monte, au
   serveur) et les fournisseurs (la liste, la fiche, enregistrer, supprimer). Portes dans pont.js ; cœurs dans
   bons-commande.js et admin.js. L'ouverture d'une fenêtre, le vœu d'onglet et l'impression restent à la page. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'bonCommande', 'syncSeq', 'configEntree'],
  db: ['createSupplier', 'deleteSupplier', 'getCarriersConfig', 'getSupplierById', 'getSuppliers', 'lowStockVariants', 'saveSuppliers',
    'updateProductLocal', 'updateSupplier', 'validStockKeys', 'variantSku'],
  globaux: ['_logEchec'],
  modules: [
    // (2026-12-01) l'envoi des courriels : sans lui, ces branches ne s'exécutaient JAMAIS au moteur (garde typeof muette)
    { fichier: 'newsletter.js', global: 'Newsletter', coeurs: ['getCfg'] },
    // la prévision des ventes (le réassort « intelligent »)
    { fichier: 'prevision.js', global: 'Prevision', coeurs: ['donnees'] },
    // les familles de produits qu'un fournisseur déclare (l'import de produits)
    { fichier: 'importfournisseur.js', global: 'ImportFournisseur', coeurs: ['FAMILLES', 'validerConfig'] },
    { fichier: 'bons-commande.js', global: 'BonsCommande', coeurs: ['_bcDonnees', '_bcPropositions', '_bcChercher', '_bcEcrireCoeur', '_bcCreerDepuisPropositions',
      '_bcEnvoyerCoeur', '_bcAnnulerCoeur', '_bcCloreCoeur', '_bcRecevoirCoeur', '_bcDocument', '_parFournisseur'] },
    { fichier: 'admin.js', global: 'Admin', coeurs: ['CAT_LABELS', '_fournisseurLigne', '_fournisseurSupprimerCoeur', '_fournisseursDonnees',
      '_sendBackInStockEmails', '_rafraichirSiSection', '_lockRenewStop'],
      // ce qui touche la PAGE (courriels « de retour en stock », l'écran du site, le verrou que la fenêtre tient) : des effets
      exclure: ['_sendBackInStockEmails', '_rafraichirSiSection', '_lockRenewStop'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['fournisseurContexte', 'fournisseurLire', 'fournisseurEnregistrer', 'bcDonnees',
      'bcPropositions', 'bcChercher', 'bcEcrire', 'bcCreerGroupes', 'bcEnvoyer', 'bcAnnuler', 'bcClore', 'bcRecevoir', 'fournisseursListe',
      'fournisseursOuvrir', 'fournisseursNouveau', 'fournisseursSupprimer'],
      // le verrou d'une fiche : celui du moteur (ctx.verrous), comme pour les clients et les commandes
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre', 'verrouPrendre'] },
  ],
};
