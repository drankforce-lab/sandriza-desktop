'use strict';
/* L'import de produits depuis un fournisseur (étape 6) : le contexte, les fiches en attente, préparer (normaliser la
   fiche brute lue par la coquille), modifier, retirer, préremplir la fiche Produit, ouvrir, estimer le prix (le taux
   de la Banque du Canada), traduire (l'IA du site, par le serveur). La création du produit passe par la fiche Produit.
   Portes dans pont.js ; cœur dans importfournisseur.js ; les couleurs de la boutique, de shop.js. */
module.exports = {
  env: ['localStorage', 'sessionStorage', 'Staff', 'Toast', 'window', 'fetch', 'navigator', 'crypto', 'Date', 'Math', 'Intl', 'console', 'setTimeout'],
  turso: ['setConfig', 'configListUpsert', 'configListRemove', 'lastListError', 'marketing', 'groqChat', 'configEntree', 'setLocalOnly'],
  db: ['getSupplierById', 'getSuppliers', 'getInvMeta', 'saveInvMeta', 'getSizeGuides'],
  globaux: ['_logEchec'],
  modules: [
    { fichier: 'shop.js', global: 'Shop', coeurs: ['getColorNames'] },
    // les mots des fibres (la composition d'une fiche importée)
    { fichier: 'fibres.js', global: 'Fibres', coeurs: ['MOTS_FIBRES', 'resumeComposition'] },
    { fichier: 'admin.js', global: 'Admin', coeurs: ['CAT_LABELS'] },
    { fichier: 'importfournisseur.js', global: 'ImportFournisseur', coeurs: ['FAMILLES', 'MAJORATION_DEFAUT', 'configDe', 'ecrireCoeur', 'estimer', 'familleDe', 'getFiche', 'getFiches', 'langueDe', 'manquants', 'normaliser', 'prefill', 'retirerCoeur', 'validerConfig', 'descPropre', 'tailleStandard', 'poidsTexte', 'variantesDe', 'lignesCouleurs', 'couleursDe', 'mapperCouleurs'] },
    { fichier: 'pont.js', global: 'Pont', ouverture: '(() => {', coeurs: ['importContexte', 'importFiches', 'importPreparer', 'importModifier', 'importRetirer', 'importPrefill', 'importOuvrir', 'importOuvrirFournisseur', 'importEstimer', 'importTraduire', 'importPromos', 'importDecrirePhoto', 'importDepuisFichier'],
      exclure: ['_session', '_droit', '_non', '_ouvrirFenetre'] },
  ],
};
