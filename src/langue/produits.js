'use strict';

/*
 * PRODUITS EN VENTE — les deux langues
 * =============================================================================
 * ⚠⚠ ON NE TRADUIT QUE CE QUI SE LIT. Les NOMS de produits, de categories et
 * d etiquettes viennent de la base : ils restent tels qu ils ont ete saisis. Les
 * VALEURS des filtres (`all`, `finale`, `liquidation`) ne sont pas ici non plus —
 * elles partent dans la requete, et `banc-langue-donnees` refuserait de les voir.
 *
 * ⚠ LES PICTOGRAMMES RESTENT COLLES A LEUR PHRASE. « 🔴 Vente finale » se traduit
 * en entier : les separer ferait deriver l un sans l autre au premier changement.
 */

module.exports = {
  'Cocher plusieurs produits pour changer leur catégorie, leur prix, leur solde ou leur vente finale': 'Tick several products to change their category, price, sale or final sale',
  'Sélectionner': 'Select',
  'Catégorie…': 'Category…',
  'Prix…': 'Price…',
  'Solde…': 'Sale…',
  '{0} produit sélectionné.': '{0} product selected.',
  '{0} produits sélectionnés.': '{0} products selected.',
  'Changer la catégorie': 'Change the category',
  'Changer pour {0}': 'Change for {0}',
  'Nouvelle catégorie': 'New category',
  'Ajuster le prix': 'Adjust the price',
  'Un nombre négatif baisse le prix, positif le monte. Le prix soldé, s’il y en a un, suit dans la même proportion.': 'A negative number lowers the price, a positive one raises it. The sale price, if any, follows in the same proportion.',
  'Ajuster {0} prix': 'Adjust {0} prices',
  'Variation': 'Change',
  'Arrondir à ,99': 'Round to .99',
  'Mettre en solde': 'Put on sale',
  'Le rabais part du prix courant. 0 % retire le solde.': 'The discount starts from the regular price. 0% removes the sale.',
  'Appliquer à {0}': 'Apply to {0}',
  'Rabais': 'Discount',
  'Enregistrement…': 'Saving…',
  '{0} produit modifié.': '{0} product updated.',
  '{0} produits modifiés.': '{0} products updated.',
  'Affichage de la liste': 'List view',
  'Affichage détaillé': 'Detailed view',
  'Détaillé': 'Detailed',
  'Compact': 'Compact',
  'Affichage compact : une ligne par produit, plus de produits par page': 'Compact view: one line per product, more products per page',
  'Toute la page': 'The whole page',
  'produit sélectionné': 'product selected',
  'produits sélectionnés': 'products selected',
  'Appliquer vente finale': 'Apply final sale',
  'Retirer vente finale': 'Remove final sale',
  'Cliquer pour sélectionner': 'Click to select',
  'Aucun produit sélectionné.': 'No product selected.',
  'activée': 'activated',
  'retirée': 'removed',
  ' pour ': ' for ',
  'produit.': 'product.',
  'produits.': 'products.',
  'non confirmé(s) par le serveur — relancez pour les reprendre.': 'not confirmed by the server — run again to retry them.',
  /* ── L EXPORT DE LA LISTE (2026-09-19) ─────────────────────────────────
     ⚠ LE PRIX ET LE SOLDE SONT DEUX COLONNES dans le fichier, pas une chaine
     barree. A l ecran le solde se lit d un coup d oeil par-dessus le prix
     barre ; dans un tableur cette mise en forme est illisible et surtout
     INCALCULABLE. Le rabais en pourcentage devient une colonne a lui, alors
     que l ecran n en fait qu une pastille. */
  'Solde': 'Sale price',
  'Rabais %': 'Discount %',
  'La liste des produits': 'The product list',
  /* Les DEUX alternatives en entier — voir tools/banc-pluriel-colle.js. */
  'produit': 'product',
  'produits': 'products',
  'Produits en vente — Administration Sandriza': 'Products for sale — Sandriza Administration',
  'Produits en vente': 'Products for sale',
  'Produits indisponibles': 'Products unavailable',
  'Votre rôle ne donne pas accès aux produits.': 'Your role does not give access to products.',
  'Cette fiche n’existe plus.': 'This record no longer exists.',
  'Aucun produit ne correspond.': 'No product matches.',
  '+ Nouveau produit': '+ New product',

  /* ── LES FILTRES ────────────────────────────────────────────────────────── */
  'Toutes les catégories': 'All categories',
  'Toutes les étiquettes': 'All tags',
  'Tout l’inventaire': 'All inventory',
  '🔴 Vente finale': '🔴 Final sale',
  '🟡 Liquidation': '🟡 Clearance',
  'Vente finale': 'Final sale',
  /* ⚠ « À commander » = le stock est sous le seuil de reapprovisionnement.
     « To reorder » dit l action ; « Low stock » dirait l etat sans dire quoi
     faire, et c est une liste sur laquelle on AGIT. */
  '⚠ À commander': '⚠ To reorder',
  'variante à commander': 'variant to reorder',
  'variantes à commander': 'variants to reorder',
  /* ⚠ « Seuil non atteint » = le seuil n a PAS ete franchi, donc rien a faire.
     Traduit par la situation, pas mot a mot : « Above threshold » se lit d un
     coup d oeil, « Threshold not reached » se relit deux fois. */
  'Seuil non atteint': 'Above threshold',
  '✓ Seuil non atteint': '✓ Above threshold',
  /* ⚠ Le tri par nombre de paniers ou le produit apparait. Le crochet marque que
     le tri est ACTIF — c est le meme bouton dans ses deux etats. */
  '🛒 Trier par panier': '🛒 Sort by cart',
  '🛒 Tri panier ✓': '🛒 Cart sort ✓',

  /* ── LES EN-TETES DE COLONNES ───────────────────────────────────────────── */
  /* ⚠ Deux en-tetes groupes, ecrits d un bloc dans le gabarit. */
  'Produit Catégorie Étiquette': 'Product Category Tag',
  'Prix Inventaire Paniers': 'Price Inventory Carts',

  /* ── CE QUE LA FENETRE DIT QUAND ELLE PASSE LA MAIN ─────────────────────── */
  'Assistant Produit ouvert dans sa fenêtre.': 'Product assistant opened in its own window.',
  'Fiche ouverte dans l’assistant Produit.': 'Record opened in the Product assistant.',

  /* ── LES FRAGMENTS TELS QU ILS EXISTENT DANS LE GABARIT ────────────────
     ⚠ Les en-têtes sont des cellules séparées : la forme jointe n existe qu à
     l écran, jamais dans le fichier. */
  'Produit': 'Product',
  'Catégorie': 'Category',
  'Étiquette': 'Tag',
  'Prix': 'Price',
  'Inventaire': 'Inventory',
  'Paniers': 'Carts',

  /* ── CE QUE LE BANC RESIDUEL A TROUVE ──────────────────────────────────── */
  'Aucune unité en stock': 'No unit in stock',
  'Rechercher un produit': 'Search for a product',
  'Rechercher…': 'Search…',
  'Mettre en premier les produits présents dans des paniers actifs': 'Put the products sitting in active baskets first',
  'Ouvrir la fiche': 'Open the record',
  '🟡 Liquidation': '🟡 Clearance',
  'Liquidation': 'Clearance',
  '⚠ À commander': '⚠ To order',
  'À commander': 'To order',
  '🛒 Tri panier ✓': '🛒 Basket sort ✓',
  'Tri panier ✓': 'Basket sort ✓',
  '🛒 Trier par panier': '🛒 Sort by basket',
  'Trier par panier': 'Sort by basket',

  /* ── LES MOTS SEULS (2026-09-13) ─────────────────────────────────────────── */
  'Rupture': 'Out of stock',
  'Page': 'Page',

  /* ── LES FRAGMENTS EN MINUSCULES (2026-09-13) ───────────────────────────── */
  'en rupture': 'out of stock',
  // La refonte de la liste, comme l'Inventaire (2026-09-25).
  'En vente': 'On sale',
  'produits actifs': 'active products',
  'seuil atteint': 'threshold reached',
  'En rupture': 'Out of stock',
  'aucune unité': 'no units left',
  'ni retour ni échange': 'no returns or exchanges',
  'Catégories': 'Categories',
  'représentées': 'represented',
  'Cliquer pour filtrer': 'Click to filter',
  // 7.16.0 — aperçu 3D, coûts par article, marges
  "Vérifier mes marges": "Check my margins",
  "Analyse en cours…": "Analysing…",
  "Cocher les propositions": "Tick the suggestions",
  "Tout décocher": "Untick all",
  "Fermer": "Close",
  "Appliquer à la sélection": "Apply to selection",
  "Appliquer aux ": "Apply to ",
  " articles": " items",
  "Application des nouveaux prix…": "Applying the new prices…",
  " prix ajustés — inscrits à l’historique de chaque produit.": " prices adjusted — recorded in each product’s history.",
  " prix ajusté — inscrit à l’historique du produit.": " price adjusted — recorded in the product’s history.",
  " refusé(s) (prix invalide ou plus du triple).": " refused (invalid price or more than triple).",
  "Marge de référence (produits qui ont le moins coûté en technologie) :": "Reference margin (products that cost the least in technology):",
  " produits": " products",
  "coûts numériques au total :": "digital costs in total:",
  " ajustement(s) proposé(s)": " suggested adjustment(s)",
  " sans coût d’achat (non analysés)": " without purchase cost (not analysed)",
  "Aucun produit actif à analyser.": "No active product to analyse.",
  "Coût d’achat": "Purchase cost",
  "Coûts numériques": "Digital costs",
  "Coût / unité": "Cost / unit",
  "Marge": "Margin",
  "Prix proposé": "Suggested price",
  "Marge après": "Margin after",
  "inconnu": "unknown",
  " appel(s) · ": " call(s) · ",
  " unité(s)": " unit(s)",
  "Appliquer": "Apply",
  "Comparer les marges en tenant compte des coûts numériques (photos, IA, 3D)": "Compare margins including digital costs (photos, AI, 3D)",
  "Sélectionner": "Select",
  "Nouveau prix de": "New price for",
  /* ── Les coûts par article, nommés (2026-10-18) ── */
  "Vue 360°": "360° view",
  "Aperçu 3D": "3D preview",
  "Mannequin retiré": "Mannequin removed",
  /* ── L’aperçu 3D par The New Black (2026-10-18) ── */
  "Aperçu 3D (The New Black)": "3D preview (The New Black)",
  /* ── 2026-10-25, audit : prix et vente finale confirmés dans une boîte ── */
  "Appliquer les nouveaux prix": "Apply the new prices",
  "Le prix de {0} article sera changé en boutique, et inscrit à son historique.": "The price of {0} item will be changed in the store and recorded in its history.",
  "Le prix de {0} articles sera changé en boutique, et inscrit à l’historique de chacun.": "The price of {0} items will be changed in the store and recorded in each one’s history.",
  "Changer le prix": "Change the price",
  "Changer {0} prix": "Change {0} prices",
  "Activer la vente finale": "Turn on final sale",
  "Retirer la vente finale": "Remove final sale",
  "{0} produit passera en vente finale : il ne pourra plus être retourné.": "{0} product will become final sale: it can no longer be returned.",
  "{0} produits passeront en vente finale : ils ne pourront plus être retournés.": "{0} products will become final sale: they can no longer be returned.",
  "{0} produit redeviendra retournable.": "{0} product will be returnable again.",
  "{0} produits redeviendront retournables.": "{0} products will be returnable again.",
  "Activer pour {0}": "Turn on for {0}",
  "Retirer pour {0}": "Remove for {0}",
  '{0} sous le seuil de réassort': '{0} below the restock threshold',
  '{0} en rupture': '{0} out of stock',
  'Produits et stock': 'Products and stock',
  'Filtrer les produits': 'Filter products',
  'Tous': 'All',
  'À réassortir': 'To restock',
  'Stock': 'Stock',
  'Correct': 'OK',
  '{0} en stock': '{0} in stock',
  'Importer d’un fournisseur': 'Import from a supplier',
  // 2026-11-22 : filtre en liste et mode compact.
  'Afficher': 'Show',
  'Tous les produits': 'All products',
  'Ventes spéciales': 'Special sales',
  // (2026-12-02) les pastilles du résumé
  'à réassortir': 'to restock',
  'en rupture': 'out of stock',
};
