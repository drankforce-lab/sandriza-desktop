'use strict';

/*
 * INVENTAIRE — les deux langues
 * =============================================================================
 * ⚠⚠ « SKU » NE SE TRADUIT PAS : c est un sigle employe tel quel en francais
 * comme en anglais, et il est IMPRIME sur les etiquettes. Le traduire couperait
 * l ecran du carton colle sur la marchandise.
 *
 * ⚠⚠ DEUX AVERTISSEMENTS COUTENT DE L ARGENT S ILS PERDENT DE LEUR FORCE :
 *   · renumeroter les SKU oblige a REIMPRIMER les etiquettes deja collees ;
 *   · « Inventaire NON enregistre » dit que RIEN n a ete ecrit — pas que
 *     l ecriture a peut-etre marche.
 * On garde les majuscules de « NON » : elles font la difference entre lire et
 * survoler.
 *
 * ⚠ ON NE TRADUIT QUE CE QUI SE LIT : les noms de produits, de variantes, de
 * lieux et de casiers sont de la DONNEE. Les CODES de variante et les SKU aussi.
 */

module.exports = {
  'Ouvrir la fiche d’inventaire': 'Open the inventory sheet',
  'seuil': 'threshold',
  'rabais global': 'whole-sale discount',
  'Sous le seuil': 'Below threshold',
  'Affichage de la liste': 'List view',
  'Affichage détaillé': 'Detailed view',
  'Détaillé': 'Detailed',
  'Compact': 'Compact',
  'Affichage compact : une ligne par produit, plus de produits par page': 'Compact view: one line per product, more products per page',
  /* Singulier / pluriel (szPl, 2026-09-29) */
  '— il est bloqué à l’achat en boutique.': '— it cannot be bought in the store.',
  'porte encore un': 'still carries a',
  'variante utilise l’emplacement': 'variant uses the location',
  'variantes utilisent l’emplacement': 'variants use the location',
  'emplacement est dans le lieu': 'location is in the site',
  'emplacements sont dans le lieu': 'locations are in the site',
  'SKU assigné automatiquement.': 'SKU assigned automatically.',
  'SKU assignés automatiquement.': 'SKUs assigned automatically.',
  'Attribution des SKU et envoi au serveur…': 'Assigning SKUs and sending them to the server…',
  'non confirmé(s) par le serveur — relancez pour les reprendre.': 'not confirmed by the server — run again to retry them.',
  'produit sera renuméroté (ex.': 'product will be renumbered (e.g.',
  'produits seront renumérotés (ex.': 'products will be renumbered (e.g.',
  'SKU normalisé.': 'SKU normalized.',
  'SKU normalisés.': 'SKUs normalized.',
  'photo retirée de la photothèque': 'photo removed from the library',
  'photos retirées de la photothèque': 'photos removed from the library',
  'produit.': 'product.',
  'produits.': 'products.',
  'emplacement réparti': 'location split',
  'emplacements répartis': 'locations split',
  '— lieu créé :': '— site created:',
  '— lieux créés :': '— sites created:',
  'emplacement dans ce lieu': 'location in this site',
  'emplacements dans ce lieu': 'locations in this site',
  'variante utilise cet emplacement': 'variant uses this location',
  'variantes utilisent cet emplacement': 'variants use this location',
  'emplacement': 'location',
  'emplacements': 'locations',
  'de produit.': 'of a product.',
  'étiquette envoyée à «': 'label sent to “',
  'étiquettes envoyées à «': 'labels sent to “',
  /* ⚠⚠ LES DEUX FORMES EN ENTIER — voir tools/banc-pluriel-colle.js. C est ici
     que sa capture montrait « 11 variantes to restock » : un « s » colle a un
     mot deja traduit ne fait pas un pluriel anglais. */
  'produits': 'products',
  'unités': 'units',
  'variantes': 'variants',
  // La colonne Variantes de l onglet Produits (refonte du 2026-09-25).
  'Variantes': 'Variants',
  'taille': 'size',
  'tailles': 'sizes',
  'couleur': 'colour',
  'couleurs': 'colours',
  'produit sélectionné': 'product selected',
  'produits sélectionnés': 'products selected',
  'article endommagé': 'damaged item',
  'articles endommagés': 'damaged items',
  'courriel de retour en inventaire envoyé': 'back-in-stock email sent',
  'courriels de retour en inventaire envoyés': 'back-in-stock emails sent',
  'échecs': 'failures',
  'étiquettes': 'labels',
  'Inventaire — Administration Sandriza': 'Inventory — Sandriza Administration',
  'Inventaire': 'Inventory',
  /* ⚠ EN MINUSCULES : c est un fragment de phrase, pas un titre. Le relevé par
     appels (banc-langue-appels) l a trouvé là où le relevé par texte rendu ne
     pouvait pas — il n apparaît qu avec des photos à l écran. */
  'photos': 'photos',
  'Inventaire indisponible': 'Inventory unavailable',
  'Votre rôle ne permet pas de modifier l’inventaire.': 'Your role does not allow changing inventory.',
  'Ce produit n’existe plus.': 'This product no longer exists.',
  'Produit ouvert par quelqu’un d’autre.': 'Product open by someone else.',
  'Ouverte ailleurs': 'Open elsewhere',
  'Enregistrement bloqué : ce produit est ouvert ailleurs.':
    'Saving blocked: this product is open elsewhere.',
  'Lecture seule': 'Read only',

  /* ── CE QUI PEUT EMPECHER D ENREGISTRER ─────────────────────────────────── */
  'Inventaire NON enregistré — session expirée (inactivité, ou même compte utilisé ailleurs). Reconnectez-vous, puis refaites la saisie.':
    'Inventory NOT saved — session expired (inactivity, or the same account used elsewhere). Sign in again, then re-enter it.',
  'Inventaire NON enregistré (réseau). Réessayez.': 'Inventory NOT saved (network). Try again.',
  'Inventaire NON enregistré — la grille est incomplète (': 'Inventory NOT saved — the grid is incomplete (',
  '). Rouvrez le produit.': '). Reopen the product.',
  '⚠ Inventaire non enregistré': '⚠ Inventory not saved',
  'Un collègue vient de modifier': 'A colleague has just changed',
  '. Rien n’a été écrit.': '. Nothing was written.',
  'La grille est rechargée avec les quantités à jour :': 'The grid is reloaded with up-to-date quantities:',
  'refaites votre saisie par-dessus.': 're-enter your figures on top.',
  'Recharger la grille': 'Reload the grid',
  '✅ Inventaire enregistré': '✅ Inventory saved',
  'Seuil invalide pour :': 'Invalid threshold for:',
  'Sélectionnez un emplacement pour :': 'Select a location for:',

  /* ── LA RECHERCHE ET LES FILTRES ────────────────────────────────────────── */
  'Un code de variante scanné ouvre directement sa fiche.':
    'A scanned variant code opens its record directly.',
  'Trois caractères minimum pour une recherche par nom.':
    'Three characters minimum for a search by name.',
  'Trois caractères minimum.': 'Three characters minimum.',
  'Résultats —': 'Results —',
  'Aucun produit trouvé.': 'No product found.',
  'Tout afficher': 'Show all',
  'Filtrer :': 'Filter:',
  'Catégorie à afficher': 'Category to show',
  'Tous les lieux': 'All places',
  'Cabine : toutes': 'Fitting room: all', 'Avec cabine': 'With fitting room', 'Sans cabine': 'No fitting room', 'Cabine': 'Fitting room',
  "La cabine d’essayage est prête pour cet article": "The fitting room is ready for this item", "Cet article n’a pas de cabine d’essayage": "This item has no fitting room",
  "Cabine d’essayage": "Fitting room",
  '— sans lieu —': '— no place —',
  '📦 Tout l’inventaire': '📦 All inventory',
  '🔴 En rupture': '🔴 Out of stock',
  '⚠ À commander': '⚠ To reorder',
  '✓ Seuil non atteint': '✓ Above threshold',
  'Seuil non atteint': 'Above threshold',
  'Non inventorié (sans SKU)': 'Not inventoried (no SKU)',

  /* ── LE RESUME DU HAUT ──────────────────────────────────────────────────── */
  'Produits inventoriés': 'Products inventoried',
  'Sans code SKU': 'Without a SKU',
  'non disponibles à l’achat': 'not available for purchase',
  'tous assignés ✓': 'all assigned ✓',
  'En rupture': 'Out of stock',
  'À réapprovisionner': 'To restock',
  'À réapprovisionner —': 'To restock —',
  '← Réapprovisionnement': '← Restocking',
  'voir l’onglet Réapprovisionnement': 'see the Restocking tab',
  'Unités en inventaire': 'Units in inventory',
  'produit(s) sans code SKU': 'product(s) without a SKU',
  '— ils sont bloqués à l’achat en boutique.': '— they are blocked from purchase in the shop.',
  'Assigner automatiquement': 'Assign automatically',
  'à commander': 'to reorder',
  '✓ Aucune variante à réapprovisionner — toutes sont au-dessus de leur seuil.':
    '✓ No variant to restock — all are above their threshold.',

  /* ── LES SKU, ET L AVERTISSEMENT QUI COUTE DES ETIQUETTES ───────────────── */
  'SKU assigné :': 'SKU assigned:',
  'SKU assigné(s) automatiquement.': 'SKU(s) assigned automatically.',
  'SKU normalisé(s).': 'SKU(s) normalized.',
  'Passer à six chiffres': 'Switch to six digits',
  'Passer les SKU à six chiffres': 'Switch SKUs to six digits',
  'numéro à quatre chiffres (': 'four-digit number (',
  // Trois morceaux restés en français, vus à la capture du 2026-09-25.
  'portent encore un': 'still carry a',
  'inventaire = 0': 'stock = 0',
  'sur': 'of',
  '). Les nouveaux en comptent six': '). New ones have six',
  '. Renuméroter oblige à réimprimer les étiquettes': '. Renumbering forces reprinting the labels',
  'déjà collées.': 'already stuck on.',
  'produit(s) seront renumérotés (ex.': 'product(s) will be renumbered (e.g.',
  '). Les étiquettes déjà imprimées ne correspondront': '). Labels already printed will no longer match',
  'plus au nouveau code — il faudra les réimprimer pour la marchandise concernée.':
    'the new code — they will have to be reprinted for the goods concerned.',

  /* ── LA LISTE DES PRODUITS ──────────────────────────────────────────────── */
  'SKU Produit Cat.': 'SKU Product Cat.',
  'Tailles Couleurs': 'Sizes Colours',
  // Les en-tetes de la refonte du 2026-09-25 (lus d un bloc, comme ceux du dessus).
  'Produit Variantes': 'Product Variants',
  'SKU ou nom du produit': 'SKU or product name',
  'SKU ou nom…': 'SKU or name…',
  // Le bouton d assignation : le sigle ne se traduit pas, mais il doit etre DECLARE.
  'SKU': 'SKU',
  'Inventaire Actions': 'Inventory Actions',
  'Cliquer pour sélectionner': 'Click to select',
  'Cliquer pour modifier la fiche produit': 'Click to edit the product record',
  'sans SKU': 'no SKU',
  'En vente': 'For sale',
  'Vente finale': 'Final sale',
  'Vente finale en lot': 'Bulk final sale',
  '🔴 Appliquer vente finale': '🔴 Apply final sale',
  '✅ Retirer vente finale': '✅ Remove final sale',
  'Toute la page': 'The whole page',
  '+ Ajouter un produit': '+ Add a product',
  '📦 Inventaire': '📦 Inventory',
  '✎ Modifier': '✎ Edit',
  '🛒 Vendre': '🛒 Sell',
  'Nouveau produit ouvert dans sa fenêtre.': 'New product opened in its own window.',
  'Fiche produit ouverte dans sa fenêtre.': 'Product record opened in its own window.',
  'Aucun produit sélectionné.': 'No product selected.',
  'Le produit': 'The product',
  'est maintenant en vente.': 'is now for sale.',
  'est en vente — en accès anticipé, ouvert à tous le': 'is on sale — in early access, open to everyone on',
  'En vente dans': 'On sale in',

  /* ── CE QUI PEUT EMPECHER D IMPRIMER ────────────────────────────────────── */
  /* ⚠ « Configuration » est le nom de l ecran, il ne se traduit pas — c est la
     regle deja suivie dans commande.js et depenses.js. Ce qui le suit, si. */
  'Impression indisponible dans cette fenêtre.': 'Printing is not available in this window.',
  'Aucune étiquette à imprimer (quantité 0).': 'No label to print (quantity 0).',
  'Aucune imprimante de codes-barres prête — voir Configuration puis Imprimantes.':
    'No barcode printer ready — see Configuration then Printers.',
  'L’impression a échoué.': 'Printing failed.',
  'Aucun code de catégorie configuré.': 'No category code configured.',

  /* ── LES REFUS DES LIEUX ET DES EMPLACEMENTS ────────────────────────────── */
  /* ⚠ CHAQUE REFUS GARDE SA CAUSE ET SON GESTE. « Reassignez-les d abord » dit
     QUOI faire ; un « impossible » seul laisse devant un mur. */
  'Donnez au moins un lieu, un casier ou une section.': 'Give at least a place, a bin or a section.',
  'Donnez un nom au lieu.': 'Give the place a name.',
  'Ce lieu n’existe plus — rechargez l’écran.': 'This place no longer exists — reload the screen.',
  'Cette version de l’application ne sait pas ouvrir cette fenêtre — quittez et relancez pour la mettre à jour.':
    'This version of the application cannot open this window — quit and restart it to update.',
  'Impossible :': 'Not possible:',
  ', déjà utilisé.': ', already in use.',
  'Suppression impossible —': 'Cannot delete —',
  'variante(s) utilisent l’emplacement': 'variant(s) use location',
  '. Réassignez-les d’abord.': '. Reassign them first.',
  '. Déplacez-les d’abord.': '. Move them first.',
  /* ⚠ LES GUILLEMETS FRANCAIS RESTENT : la fermeture « ». » est un fragment que
     le code ajoute a part, et le traduire seul donnerait une paire depareillee. */
  'Un lieu s’appelle déjà «': 'A place is already called «',

  /* ── L AVERTISSEMENT QUI MANQUE UN EMPLACEMENT OU UN SKU ────────────────── */
  /* ⚠ « Entrepot » est le nom d un onglet de CET ecran : il se traduit comme le
     libelle de l onglet, sinon la phrase envoie vers un onglet introuvable. */
  '⚠ Aucun emplacement configuré — créez-en un dans': '⚠ No location configured — create one in',
  'Inventaire puis Entrepôt pour pouvoir en assigner un aux variantes en stock.':
    'Inventory then Warehouse to be able to assign one to the variants in stock.',
  '⚠ Ce produit n’a pas de SKU de base — assignez-lui un SKU':
    '⚠ This product has no base SKU — assign it a SKU',
  'dans la liste d’inventaire pour générer les codes de variante et les étiquettes.':
    'in the inventory list to generate the variant codes and the labels.',

  /* ── LA GRILLE DES VARIANTES ────────────────────────────────────────────── */
  /* ⚠⚠ DEUX FORMES POUR UN SEUL EN-TETE, ET IL EN FAUT DEUX. Le POSEUR cherche
     des morceaux de la SOURCE (`<th>Variante</th>`), le COMPTEUR interroge le
     texte RENDU, ou les cellules voisines se lisent d un trait (« Variante Code
     Qte »). N en mettre qu une laisse l autre outil aveugle. */
  'Variante': 'Variant',
  'Code': 'Code',
  'Qté': 'Qty',
  'Seuil': 'Threshold',
  'Emplacement': 'Location',
  'Variante Code Qté': 'Variant Code Qty',
  'Seuil Emplacement': 'Threshold Location',
  'Aucune variante ne correspond aux filtres.': 'No variant matches the filters.',
  'Quantité —': 'Quantity —',
  'Emplacement —': 'Location —',
  'Seuil de cette variante — vide = celui du produit':
    'Threshold for this variant — empty = the product’s own',
  '← Préc.': '← Prev.',
  'Suiv. →': 'Next →',
  '← Liste': '← List',
  '🖨 Tous les codes-barres': '🖨 All barcodes',
  'Enregistrer l’inventaire': 'Save inventory',

  /* ── SUPPRIMER UN PRODUIT, ET LA PHOTOTHEQUE ────────────────────────────── */
  /* ⚠⚠ LA CASE DE LA PHOTOTHEQUE DECIDE DU SORT D UNE IMAGE QUI SERT AILLEURS.
     « Sans cette case, elle y reste pour servir a d autres fiches » est la
     phrase qui evite de vider une bibliotheque partagee en supprimant UNE fiche.
     Elle garde sa precision en anglais. */
  'Retirer aussi': 'Also remove',
  'de la photothèque (': 'from the photo library (',
  'Sans cette case,': 'Without this box,',
  'pour servir à d’autres fiches.': 'to serve other records.',
  'Supprimer de l’inventaire': 'Delete from inventory',
  'Supprimer définitivement': 'Permanently delete',
  'de l’inventaire ?': 'from inventory?',
  /* ⚠ LE BALISAGE VIT DANS LA CHAINE plutot que de la couper en deux : la phrase
     reste entiere, et l anglais peut mettre le gras ou sa grammaire le veut.
     La seconde forme est celle que le COMPTEUR lit, une fois les balises tombees. */
  'Cette action est <strong>irréversible</strong>.': 'This action is <strong>irreversible</strong>.',
  'Cette action est irréversible .': 'This action is irreversible .',
  'Cette action est irréversible.': 'This action cannot be undone.',
  'Produit supprimé': 'Product deleted',
  'photo(s) retirée(s) de la photothèque': 'photo(s) removed from the photo library',

  /* ── L ONGLET DES PRODUITS ENDOMMAGES ───────────────────────────────────── */
  /* ⚠ « Produits endommages » est aussi le LIBELLE d un onglet ; la VALEUR qui
     part au pont est `endommages`, et elle n a pas d entree ici — c est voulu. */
  /* ⚠⚠ LA CLE A ETE COUPEE AVANT L ATTRIBUT : posee en un morceau, elle
     ecrivait `class=\"note\"` echappe, et les bancs qui cherchent l attribut
     litteral ne le voyaient plus. Le <span> reste dans le code, les deux
     moities du texte sont ici. */
  '— articles de retours non remis en inventaire':
    '— returned items not put back into inventory',
  'Produits endommagés — articles de retours non remis en inventaire':
    'Damaged products — returned items not put back into inventory',
  'Produits endommagés': 'Damaged products',
  'Tout cumulé': 'All years combined',
  '🖨 Imprimer le rapport': '🖨 Print the report',
  'Aucun article endommagé': 'No damaged item',
  'Date': 'Date',
  'Commande': 'Order',
  'Article': 'Item',
  'Prix': 'Price',
  'Valeur': 'Value',
  'Raison': 'Reason',
  'Date Commande Article Qté': 'Date Order Item Qty',
  'Prix Valeur Raison': 'Price Value Reason',
  'Rapport envoyé à l’impression.': 'Report sent to the printer.',

  /* ── L ONGLET ENTREPOT : LES LIEUX ──────────────────────────────────────── */
  /* ⚠⚠ LE COMPTE RENDU DE LA MIGRATION NE SE TAIT PAS : ses emplacements ont ete
     decoupes en lieu/casier/section, et la phrase le lui dit. La traduire a moitie
     reviendrait a le laisser decouvrir seul que ses lignes ont change de forme. */
  '— aucun —': '— none —',
  'emplacement(s) répartis': 'location(s) split',
  'en lieu, casier et section': 'into place, bin and section',
  'emplacement(s) répartis en lieu, casier et section': 'location(s) split into place, bin and section',
  '— lieu(x) créé(s) :': '— place(s) created:',
  'Le libellé affiché n’a pas changé. Il ne manque que l’adresse de chaque lieu.':
    'The label shown has not changed. Only the address of each place is missing.',
  '. Le libellé affiché n’a pas changé. Il ne manque que l’adresse de chaque lieu.':
    '. The label shown has not changed. Only the address of each place is missing.',
  'Lieux': 'Places',
  '— les bâtiments, avec leur adresse': '— the buildings, with their address',
  'Lieux — les bâtiments, avec leur adresse': 'Places — the buildings, with their address',
  '+ Ajouter un lieu': '+ Add a place',
  'Lieu': 'Place',
  'Adresse': 'Address',
  'Actions': 'Actions',
  'Lieu Adresse Actions': 'Place Address Actions',
  'Aucun lieu — cliquez sur': 'No place — click',
  'pour déclarer un bâtiment.': 'to declare a building.',
  '+ Ajouter un lieu pour déclarer un bâtiment.': '+ Add a place to declare a building.',
  '— adresse à remplir —': '— address to fill in —',
  'Lieu de cet emplacement': 'Place of this location',
  'Adresse (optionnel)': 'Address (optional)',

  /* ── L ONGLET ENTREPOT : LES EMPLACEMENTS ───────────────────────────────── */
  /* ⚠ LES TROIS PARTIES D UN LIBELLE D EMPLACEMENT SE TRADUISENT, MAIS CE QU IL
     TAPE DEDANS EST DE LA DONNEE : « Casier 1 », « Section A » sont SES noms.
     Ce qui suit n habille que le CHAMP — exemple, etiquette, aide de recherche. */
  'Emplacements': 'Locations',
  '— où ranger les variantes': '— where to store the variants',
  'Emplacements — où ranger les variantes': 'Locations — where to store the variants',
  '+ Ajouter un emplacement': '+ Add a location',
  'Casier': 'Bin',
  'Section': 'Section',
  'Référence': 'Reference',
  'Lieu Casier Section Référence': 'Place Bin Section Reference',
  'Variantes assignées': 'Assigned variants',
  'Variantes assignées Actions': 'Assigned variants Actions',
  'Ex : Casier 1': 'E.g. Bin 1',
  'Ex : Section A': 'E.g. Section A',
  'Référence (optionnel)': 'Reference (optional)',
  'Casier, section, adresse, référence': 'Bin, section, address, reference',
  'Casier, section, adresse, référence…': 'Bin, section, address, reference…',
  'Aucun emplacement ne correspond au filtre.': 'No location matches the filter.',
  'Aucun emplacement — cliquez sur <b>+ Ajouter un emplacement</b> pour en créer un.':
    'No location — click <b>+ Add a location</b> to create one.',
  'Aucun emplacement — cliquez sur + Ajouter un emplacement pour en créer un.':
    'No location — click + Add a location to create one.',
  'Déclarez d’abord un lieu': 'Declare a place first',

  /* ── CE QUE REPOND L ENTREPOT ───────────────────────────────────────────── */
  'Le nom du lieu est requis.': 'The place name is required.',
  'Lieu modifié.': 'Place changed.',
  'Lieu créé.': 'Place created.',
  'Emplacement modifié.': 'Location changed.',
  'Emplacement créé.': 'Location created.',
  'Suppression impossible': 'Cannot delete',
  'Le lieu': 'The place',
  'emplacement(s) .': 'location(s) .',
  'Déplacez ou supprimez ces emplacements': 'Move or delete these locations',
  'avant de supprimer le lieu.': 'before deleting the place.',
  'Supprimer le lieu': 'Delete the place',
  '? Aucun emplacement ne s’y trouve.': '? No location is in it.',
  'Lieu «': 'Place «',
  '» supprimé.': '» deleted.',
  'est utilisé par': 'is used by',
  'variante(s) de produit.': 'product variant(s).',
  'Réassignez ces variantes à un autre': 'Reassign these variants to another',
  'emplacement avant de supprimer celui-ci.': 'location before deleting this one.',
  'Supprimer l’emplacement': 'Delete the location',
  '? Aucune variante ne l’utilise.': '? No variant uses it.',
  'Emplacement «': 'Location «',

  /* ── LE TITRE DE LA FENETRE QUAND ELLE OUVRE UN PRODUIT ─────────────────── */
  'Ajustement de stock': 'Stock adjustment',

  /* ── APRES L ENREGISTREMENT : LES CLIENTS EN ATTENTE ────────────────────── */
  /* ⚠⚠ ON NE PRETEND PAS QUE LE COURRIEL EST PARTI. Cette phrase existe pour
     qu il ne croie pas ses clients prevenus : la cle d envoi n est pas posee,
     les demandes restent en attente. L affaiblir ferait perdre des ventes en
     silence — elle reste aussi nette en anglais. */
  'aucun courriel n’est parti — la clé d’envoi n’est pas configurée':
    'no email was sent — the sending key is not configured',
  '(Configuration puis Infolettre). Les demandes restent en attente.':
    '(Configuration then Newsletter). The requests stay pending.',
  'de retour en inventaire envoyé': 'back-in-stock email sent',

  /* ── LES ETIQUETTES ─────────────────────────────────────────────────────── */
  /* ⚠⚠ « TELLES QU ELLES SONT SAISIES A L ECRAN, MEME SI L INVENTAIRE N EST PAS
     ENCORE ENREGISTRE » — cette phrase evite d imprimer une planche pour des
     quantites qu on croit enregistrees et qui ne le sont pas. Du carton et de
     l encre en dependent : elle garde sa precision. */
  'Imprimer les étiquettes code-barres selon les quantités saisies ?':
    'Print the barcode labels for the quantities entered?',
  'Plus tard': 'Later',
  '🖨 Imprimer maintenant': '🖨 Print now',
  'étiquette(s) envoyée(s) à «': 'label(s) sent to «',
  '🏷 Imprimer des étiquettes': '🏷 Print labels',
  'Nombre d’étiquettes': 'Number of labels',
  'Quantité invalide.': 'Invalid quantity.',
  'Aucune variante en stock à imprimer.': 'No variant in stock to print.',
  '🏷 Imprimer les étiquettes': '🏷 Print the labels',
  'en stock ?': 'in stock?',
  'Quantités telles qu’elles sont saisies à l’écran,': 'Quantities as entered on screen,',
  'même si l’inventaire n’est pas encore enregistré.': 'even if the inventory is not saved yet.',
  /* ══ LES CLES TELLES QUE LA *SOURCE* LES ECRIT ══════════════════════════════
   * ⚠⚠⚠ CE BLOC EXISTE A CAUSE D UNE FAUTE MESUREE, ET IL FAUT LA CONNAITRE.
   * Le COMPTEUR lit le texte RENDU : `<span class="ic">🖨</span> Tous les
   * codes-barres` s y lit « 🖨 Tous les codes-barres », d un seul tenant. Une
   * cle ecrite sous CETTE forme a donc une decision, et le compteur annonce
   * « 0 a traduire ». Mais le POSEUR, lui, cherche dans la SOURCE, ou le
   * pictogramme vit dans sa balise : il ne trouve rien, et se taisait.
   * Resultat mesure le 2026-09-12 : compteur a zero, 27 textes encore EN
   * FRANCAIS a l ecran. ➡ Il faut les DEUX formes, et c est `langue-poser` qui
   * dit maintenant lesquelles n ont rien trouve.
   * ⚠ Le verdict n appartient ni au compteur ni au poseur, mais a
   * `banc-langue-residuel`, qui lit la page ANGLAISE.
   * ══════════════════════════════════════════════════════════════════════════ */

  /* ── LES ONGLETS ────────────────────────────────────────────────────────── */
  /* ⚠ LE LIBELLE SE TRADUIT, LA VALEUR NON : `['reappro', 'Reapprovisionnement']`
     — c est `reappro` qui circule, et elle n a pas d entree ici. */
  'Produits': 'Products',
  'Réapprovisionnement': 'Restocking',
  'Entrepôt': 'Warehouse',

  /* ── LES EN-TETES DE LA LISTE ───────────────────────────────────────────── */
  'Produit': 'Product',
  'Cat.': 'Cat.',
  'Tailles': 'Sizes',
  'Couleurs': 'Colours',
  'Résultats': 'Results',

  /* ── CE QUE LE PICTOGRAMME SEPARE DE SON TEXTE ──────────────────────────── */
  'Tout l’inventaire': 'All inventory',
  'À commander': 'To reorder',
  'Appliquer vente finale': 'Apply final sale',
  'Retirer vente finale': 'Remove final sale',
  'Vendre': 'Sell',
  'Modifier': 'Edit',
  'Tous les codes-barres': 'All barcodes',
  'Imprimer le rapport': 'Print the report',
  'Imprimer maintenant': 'Print now',
  'Imprimer des étiquettes': 'Print labels',
  'Imprimer les étiquettes': 'Print the labels',
  'Inventaire enregistré': 'Inventory saved',
  'Inventaire non enregistré': 'Inventory not saved',
  'Aucun emplacement configuré — créez-en un dans': 'No location configured — create one in',
  'Ce produit n’a pas de SKU de base — assignez-lui un SKU':
    'This product has no base SKU — assign it a SKU',

  /* ── CE QU UN <strong> COUPE EN DEUX ────────────────────────────────────── */
  /* ⚠ LE BALISAGE DANS LA CHAINE plutot que la chaine en morceaux : la phrase
     reste entiere et l anglais place son gras ou sa grammaire le demande. */
  'Rien n’a été écrit.': 'Nothing was written.',
  'Renuméroter oblige à réimprimer les étiquettes': 'Renumbering forces reprinting the labels',
  '). Les étiquettes <strong>déjà imprimées</strong> ne correspondront ':
    '). Labels <strong>already printed</strong> will no longer match ',
  'sans code SKU': 'without a SKU',
  'variante(s)</strong> de produit.': 'product variant(s)</strong>.',
  'emplacement(s) sont dans le lieu': 'location(s) are in place',
  'emplacement(s)': 'location(s)',
  'produit(s)': 'product(s)',

  /* ── LA LONGUE TRAINE : LES MOTS COLLES A UN NOMBRE ─────────────────────── */
  /* ⚠⚠ AUCUN DE CEUX-LA N EST RECLAME PAR LE COMPTEUR, et c est le sujet :
     `chainesProse` ecarte volontairement les chaines d UN SEUL MOT pour ne pas
     prendre un identifiant pour une phrase. Un mot francais colle a un nombre
     — « 3 unite », « 12 etiquette » — traverse donc le compteur sans un bruit
     et s affiche tel quel sur la page anglaise. Seul le banc du residuel les voit.
     ⚠ Ils sont surs ici parce que les phrases PLUS LONGUES qui les contiennent
     sont, elles aussi, au dictionnaire : le poseur pose du plus long au plus
     court, et une phrase deja posee est un jeton ou plus aucune cle ne rentre. */
  'unité': 'unit',
  'produit': 'product',
  'sélectionné': 'selected',
  'Sélectionner': 'Select',
  'Réinitialiser': 'Reset',
  'Irréversible.': 'Irreversible.',
  'Renuméroter': 'Renumber',
  'activée': 'activated',
  'retirée': 'removed',
  'endommagé': 'damaged',
  'échec': 'failure',
  'étiquette': 'label',
  'variante': 'variant',
  'courriel': 'email',
  'Cliquer pour voir la liste': 'Click to see the list',
  ' pour ': ' for ',
  'Total': 'Total',
  'valeur perdue (avant taxes)': 'value lost (before taxes)',
  'Compris': 'Understood',
  'Annuler': 'Cancel',
  'Supprimer': 'Delete',
  'Imprimer': 'Print',
  'Fermer': 'Close',
  'Effacer': 'Clear',
  /* ⚠ COUPEE PAR UN <strong> : la source ecrit la phrase en DEUX litteraux.
     Sans ces deux cles, « courriel » se traduisait seul et rendait une phrase
     moitie anglaise — sur l avertissement qui dit justement que RIEN n est parti. */
  'aucun courriel n’est parti': 'no email was sent',
  '— la clé d’envoi n’est pas configurée': '— the sending key is not configured',

  /* ══ LES MOITIES DE PHRASE, REPRISES EN ENTIER (2026-09-13) ═════════════════
   * ⚠⚠ QUATRE PHRASES ETAIENT MIXTES, justes dans aucune des deux langues :
   * « Scannez une label, ou tapez un nom de product », « Print the labels de
   * cette variant », « Edit la fiche product ». Les cles COURTES (« étiquette »,
   * « produit », « variante », « Modifier ») existaient et se posaient ; la
   * phrase, elle, n avait jamais ete ecrite. Une cle plus longue est essayee
   * AVANT une cle plus courte : il suffit qu elle existe. */
  'Scannez une étiquette, ou tapez un nom de produit': 'Scan a label, or type a product name',
  'Scannez une étiquette, ou tapez un nom de produit…': 'Scan a label, or type a product name…',
  'Imprimer les étiquettes de cette variante': 'Print the labels for this variant',
  'Modifier la fiche produit': 'Edit the product sheet',

  /* ── LES INFOBULLES ET LES ATTRIBUTS DU SCRIPT ───────────────────────────── */
  'Filtrer par état du stock': 'Filter by stock status',
  'Appliquer ou retirer la vente finale sur plusieurs produits à la fois':
    'Apply or remove final sale on several products at once',
  'Catégorie': 'Category',
  'Gérer l’inventaire': 'Manage the stock',
  'Assigner un SKU': 'Assign a SKU',
  'Mettre en vente': 'Put on sale',
  'Nombre de produits par page': 'Products per page',
  'Nom du lieu': 'Location name',
  /* ⚠⚠ CE PLACEHOLDER ETAIT INVISIBLE AUX DEUX MESURES jusqu au 2026-09-13 : la
     source ecrit `value="…" placeholder="…"` dans une seule chaine, et le
     decoupeur ramenait `" placeholder="Ex : Entrepot…"` — un texte qu aucun
     dictionnaire ne pouvait reconnaitre. Il portait en plus un « Entrepot »
     SANS ACCENT CIRCONFLEXE, a l ecran, depuis le debut. Les deux sont
     corriges. Un nom de lieu ne sort pas de l inventaire : son exemple suit la
     langue du poste. */
  'Ex : Entrepôt, Maison': 'E.g.: Warehouse, Home',
  'Adresses des demandes en attente': 'Addresses of the pending requests',
  /* ⚠ Les deux raccourcis des lignes de lieu et d entrepot : « Entrée » et
     « Échap » sont les NOMS des touches, et ils changent de nom en anglais. */
  'Enregistrer (Entrée)': 'Save (Enter)',
  'Annuler (Échap)': 'Cancel (Esc)',
  /* ⚠ Le compte de la vente finale en lot : « 3 produit(s). » restait derriere
     un T() pose sur la seule moitie qui precede. */
  'produit(s).': 'product(s).',

  /* ── LES MOTS SEULS (2026-09-13) ─────────────────────────────────────────── */
  'Afficher': 'Show',
  'Auto': 'Auto',
  'Page': 'Page',
  'Rupture': 'Out of stock',
  'L’emplacement': 'The location',

  /* ── LES FRAGMENTS EN MINUSCULES (2026-09-13) ───────────────────────────── */
  /* ⚠ Les deux alternatives EN ENTIER, plus de « s » collé. */
  'variantes sous leur seuil': 'variants below their threshold',
  'variante sous son seuil': 'variant below its threshold',
  'par page': 'per page',
  'produits au total': 'products in total',
  'tout est au-dessus du seuil ✓': 'everything is above the threshold ✓',
  'toutes variantes': 'all variants',
  'produit(s) portent encore un': 'product(s) still carry a',
  'sa photo': 'its photo',
  'elles y restent': 'they stay there',
  'elle y reste': 'it stays there',
  'emplacement(s) dans ce lieu': 'location(s) in this place',
  'ouverte par': 'open by',
  'ces variantes': 'these variants',
  'cette variante': 'this variant',

  /* ── L'ONGLET « VENTES À RABAIS » (2026-10-04) ───────────────────────────── */
  'Ventes à rabais': 'Discounted sales',
  '— rabais accordés à la vente au comptoir': '— discounts given at the counter',
  'Année': 'Year',
  'Filtrer le registre': 'Filter the register',
  'Article, code, facture, client, remarque…': 'Item, code, invoice, customer, remark…',
  'Imprimer le registre': 'Print the register',
  'vente': 'sale',
  'ventes': 'sales',
  'article rabaissé': 'discounted item',
  'articles rabaissés': 'discounted items',
  'accordés (avant taxes)': 'given (before taxes)',
  'Aucune ligne ne correspond au filtre.': 'No line matches the filter.',
  'Aucun rabais accordé au comptoir': 'No discount given at the counter',
  'Facture': 'Invoice',
  'Prix courant': 'Regular price',
  'Rabais': 'Discount',
  'Prix vendu': 'Sold at',
  'Remarque': 'Remark',
  'Client': 'Customer',
  'Toute la vente': 'Whole sale',
  'Ouvrir la facture': 'Open the invoice',
  'par': 'by',
  'Registre envoyé à l’impression.': 'Register sent to the printer.',
  'Aucune facture liée à cette vente.': 'No invoice linked to this sale.',
  // (2026-10-25, audit)
  'Tout': 'All',
  'ses': 'its',
  'contient': 'contains',
  '{0} clients attendent cette variante, et': '{0} customers are waiting for this variant, and',
  '1 client attend cette variante, et': '1 customer is waiting for this variant, and',
  'Abandonner la saisie': 'Discard the changes',
  'Les quantités, seuils et emplacements modifiés de ce produit seront perdus.': 'The modified quantities, thresholds and locations of this product will be lost.',
  'Abandonner': 'Discard',
  /* (2026-10-27) Le passage vers les bons de commande FOURNISSEURS — « purchase orders », jamais « orders » seul. */
  'Préparer les bons de commande fournisseurs': 'Prepare purchase orders',
  'Les bons de commande fournisseurs s’ouvrent…': 'Purchase orders are opening…',
  // Gestes groupés (2026-10-29)
  "{0} produit sélectionné": "{0} product selected",
  "{0} produits sélectionnés": "{0} products selected",
  "Assigner les SKU": "Assign SKUs",
  "Vente finale : appliquer": "Final sale: apply",
  "Vente finale : retirer": "Final sale: remove",
  "et {0} autres": "and {0} more",
  "{0} autre produit sélectionné ne s’y prête pas : il ne change pas.": "{0} other selected product does not apply: it stays unchanged.",
  "{0} autres produits sélectionnés ne s’y prêtent pas : ils ne changent pas.": "{0} other selected products do not apply: they stay unchanged.",
  "Appliquer la vente finale": "Apply final sale",
  "Retirer la vente finale": "Remove final sale",
  "{0} produit passera en vente finale.": "{0} product will become final sale.",
  "{0} produits passeront en vente finale.": "{0} products will become final sale.",
  "{0} produit ne sera plus en vente finale.": "{0} product will no longer be final sale.",
  "{0} produits ne seront plus en vente finale.": "{0} products will no longer be final sale.",
  "Appliquer à {0} produit": "Apply to {0} product",
  "Appliquer à {0} produits": "Apply to {0} products",
  "Retirer de {0} produit": "Remove from {0} product",
  "Retirer de {0} produits": "Remove from {0} products",
  "Enregistrement…": "Saving…",
  "Vente finale appliquée à {0} produit.": "Final sale applied to {0} product.",
  "Vente finale appliquée à {0} produits.": "Final sale applied to {0} products.",
  "Vente finale retirée de {0} produit.": "Final sale removed from {0} product.",
  "Vente finale retirée de {0} produits.": "Final sale removed from {0} products.",
  "{0} produit recevra un code SKU automatique : il deviendra disponible à l’achat.": "{0} product will receive an automatic SKU: it will become available for purchase.",
  "{0} produits recevront un code SKU automatique : ils deviendront disponibles à l’achat.": "{0} products will receive an automatic SKU: they will become available for purchase.",
  "{0} produit sera mis en vente en boutique.": "{0} product will be put on sale in the store.",
  "{0} produits seront mis en vente en boutique.": "{0} products will be put on sale in the store.",
  "Assigner {0} SKU": "Assign {0} SKU",
  "Assigner {0} codes SKU": "Assign {0} SKUs",
  "Mettre {0} produit en vente": "Put {0} product on sale",
  "Mettre {0} produits en vente": "Put {0} products on sale",
  "Attribution des SKU": "Assigning SKUs",
  "Mise en vente": "Putting on sale",
  "{0} SKU assigné.": "{0} SKU assigned.",
  "{0} SKU assignés.": "{0} SKUs assigned.",
  "{0} produit mis en vente.": "{0} product put on sale.",
  "{0} produits mis en vente.": "{0} products put on sale.",
  "{0} est en accès anticipé : il s’ouvrira à tous plus tard.": "{0} is in early access: it will open to everyone later.",
  "{0} sont en accès anticipé : ils s’ouvriront à tous plus tard.": "{0} are in early access: they will open to everyone later.",
  "Lecture des variantes…": "Reading variants…",
  "{0} étiquette sera imprimée, selon les quantités en inventaire.": "{0} label will be printed, based on the quantities in inventory.",
  "{0} étiquettes seront imprimées, selon les quantités en inventaire.": "{0} labels will be printed, based on the quantities in inventory.",
  "{0} autre produit sélectionné n’a rien à imprimer (sans SKU ou sans stock).": "{0} other selected product has nothing to print (no SKU or no stock).",
  "{0} autres produits sélectionnés n’ont rien à imprimer (sans SKU ou sans stock).": "{0} other selected products have nothing to print (no SKU or no stock).",
  "{0} produit n’a pas pu être lu : il est laissé de côté.": "{0} product could not be read: it is left out.",
  "{0} produits n’ont pas pu être lus : ils sont laissés de côté.": "{0} products could not be read: they are left out.",
  "Étiquettes": "Labels",
  "Imprimer {0} étiquette": "Print {0} label",
  "Imprimer {0} étiquettes": "Print {0} labels",
  "Impression…": "Printing…",
  // Gestes groupés (2026-10-29)
  "Attribution des SKU…": "Assigning SKUs…",
  "Mise en vente…": "Putting on sale…",
  "{0} produit est dans une catégorie sans code : aucun SKU possible.": "{0} product is in a category without a code: no SKU possible.",
  "{0} produits sont dans une catégorie sans code : aucun SKU possible.": "{0} products are in a category without a code: no SKU possible.",
  // Les boîtes devenues de vraies fenêtres (szConfirmer, 2026-11-27)
  "produit sera renuméroté.": "product will be renumbered.",
  "produits seront renumérotés.": "products will be renumbered.",
  "Exemple": "Example",
  "Les étiquettes déjà imprimées ne correspondront plus au nouveau code : il faudra les réimprimer pour la marchandise concernée. Cette action est irréversible.": "Labels ALREADY printed will no longer match the new code: they must be reprinted for the affected merchandise. This action is irreversible.",
};
