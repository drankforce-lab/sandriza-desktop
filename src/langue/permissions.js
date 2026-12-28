'use strict';

/*
 * LE MODÈLE DES PERMISSIONS — les deux langues
 * =============================================================================
 * ⚠⚠⚠ CES TEXTES NE SONT DANS AUCUN FICHIER DE FENÊTRE. Ils vivent dans le SITE
 * (`assets/js/staff.js`, `PERMISSION_DEFS` et `ROLES`) et arrivent par le pont,
 * déjà écrits en français. C'est la classe de défaut qui s'est payée cinq fois
 * le 2026-09-13 : un texte qui arrive AVEC la donnée n'est dans aucun relevé de
 * source, et aucun banc qui lit `src/fenetres/` ne peut le voir.
 *
 * ⚠⚠ CE QUI EST TRADUIT ET CE QUI NE L'EST PAS. Les CLÉS — `products:edit`,
 * `comptable` — partent dans la base et n'y touchent jamais. Seuls le LIBELLÉ
 * et la DESCRIPTION se lisent, et ce sont eux seuls qui passent ici. Voir la
 * règle du couple code + texte dans `_traduireLibelles` (src/main.js).
 *
 * ⚠⚠⚠ LA DESCRIPTION EST LA PARTIE QUI COMPTE LE PLUS, et c'est contre-intuitif.
 * Sa demande : « avec infobulle pour la description des différentes sécurités ».
 * Un nom de module ne prévient de rien — « Clés API » est neutre ; « changer une
 * clé change où l'argent est encaissé » prévient. Laisser ces phrases en
 * français sur une page anglaise rendrait l'infobulle inutile À LA PERSONNE À
 * QUI ELLE EST DESTINÉE.
 *
 * ⚠ LE GRAS EST CONSERVÉ des deux côtés : la fenêtre ne rend leurs chevrons
 * qu'aux balises de gras, tout le reste est échappé. Un gras qui disparaîtrait
 * en anglais ferait perdre l'accent de la phrase — c'est toujours la partie qui
 * coûte cher qui est en gras.
 *
 * ⚠ TRADUIT LE 2026-09-13 avec la refonte #103. Si un module est ajouté au
 * modèle sans passer ici, il s'affichera en français : `banc-langue-libelles`
 * ne le réclame pas encore (son relevé ne reconnaît pas la forme `desc:`) —
 * c'est une dette connue, écrite ici pour qu'elle ne soit pas une surprise.
 */

const PERMISSIONS_EN = {
  /* ══ LES GROUPES DE LA MATRICE ═══════════════════════════════════════════ */
  '🛍 Boutique': '🛍 Shop',
  '👥 Gestion': '👥 Management',
  '📣 Marketing': '📣 Marketing',
  '💰 Comptabilité': '💰 Accounting',
  '⚙ Configuration': '⚙ Configuration',
  '🔐 Système': '🔐 System',

  /* ══ LES ACTIONS ═════════════════════════════════════════════════════════ */
  'Voir': 'View',
  'Ajouter': 'Add',
  'Modifier': 'Edit',
  'Supprimer': 'Delete',

  /* ══ LES MODULES — LIBELLÉ PUIS DESCRIPTION ══════════════════════════════ */
  'Tableau de bord': 'Dashboard',
  "Page d’accueil : chiffre du jour, commandes récentes, alertes de stock.": "Home page: today’s figure, recent orders, stock alerts.",

  'Produits en vente': 'Products for sale',
  "Fiches produits. Supprimer : retire l’article de la boutique.": "Product records. Delete: removes the item from the store.",

  'Avis produits': 'Product reviews',
  "Avis clients : publication, masquage, suppression.": "Customer reviews: publish, hide, delete.",

  'Inventaire': 'Inventory',
  "Quantités par taille et couleur, entrepôts.": "Quantities by size and colour, warehouses.",

  'Photos': 'Photos',
  "Photothèque et Studio. Traitements facturés en crédits.": "Photo library and Studio. Processing billed in credits.",

  'Collections': 'Collections',
  'Les regroupements d’articles mis en avant dans la boutique (nouveautés, saison, thème).':
    'The item groupings featured in the shop (new arrivals, season, theme).',

  'Commandes': 'Orders',
  "Commandes et statuts. Contient des renseignements personnels.": "Orders and statuses. Contains personal information.",

  'Expéditions': 'Shipments',
  "Préparation, étiquettes et ramassages. Les étiquettes sont facturées.": "Preparation, labels and pickups. Labels are billed.",

  'Liquidation / Vente finale': 'Clearance / Final sale',
  "Mise en vente finale (articles non remboursables).": "Mark as final sale (non-refundable items).",

  'Clients': 'Customers',
  "Comptes clients. Renseignements personnels (Loi 25).": "Customer accounts. Personal information (Law 25).",

  'Liste noire': 'Blocklist',
  "Adresses bloquées à la commande.": "Addresses blocked at checkout.",

  'Fournisseurs': 'Suppliers',
  'Le carnet des fournisseurs : personne-ressource, courriel, adresse, conditions.':
    'The supplier book: contact person, email, address, terms.',

  'Pages du site': 'Site pages',
  "FAQ, contact, guide des tailles, politiques.": "FAQ, contact, size guide, policies.",

  'Gestion des retours': 'Returns management',
  "Demandes de retour. Remboursement non inclus.": "Return requests. Refund not included.",

  'Messagerie clients': 'Customer messages',
  'Les messages reçus par le formulaire de contact et le suivi des demandes.':
    'The messages received through the contact form, and the follow-up of requests.',

  'Promotions et coupons': 'Promotions and coupons',
  "Rabais, codes promo et bannières. Effet immédiat.": "Discounts, promo codes and banners. Effective immediately.",

  'Cartes-cadeaux': 'Gift cards',
  "Émission et suivi des cartes-cadeaux (valeur monétaire).": "Issuing and tracking gift cards (monetary value).",

  'Infolettre': 'Newsletter',
  "Abonnés, campagnes et chaînes. Envois irréversibles.": "Subscribers, campaigns and chains. Sending cannot be undone.",

  'Chat en ligne': 'Live chat',
  'Les conversations en direct avec les visiteurs et le réglage du widget.':
    'Live conversations with visitors, and the widget settings.',

  'Recommandations': 'Recommendations',
  'Les suggestions d’articles affichées au client (« vous aimerez aussi »).':
    'The item suggestions shown to the customer (“you may also like”).',

  'Réseaux sociaux': 'Social networks',
  "Publications sur les réseaux. Diffusion immédiate.": "Social media posts. Published immediately.",

  'Publicité ciblée et statistiques': 'Targeted advertising and statistics',
  "Statistiques et suivi publicitaire.": "Statistics and ad tracking.",

  'Fidélisation': 'Loyalty',
  "Programme de points et récompenses (valeur monétaire).": "Points and rewards program (monetary value).",

  'Facturation': 'Billing',
  "Factures et états de compte (pièces comptables).": "Invoices and statements (accounting documents).",

  'Paiements Square': 'Square payments',
  "Encaissements et terminal.": "Payments and terminal.",

  'Remboursements': 'Refunds',
  "Émission de remboursements. Irréversible.": "Issuing refunds. Cannot be undone.",

  'Fiscalité et impôt': 'Tax and income tax',
  'Les rapports de taxes (TPS/TVQ), les revenus et les documents fiscaux de fin d’année.':
    'Sales tax reports (GST/QST), revenue, and the year-end tax documents.',

  /* ⚠ DROIT DISTINCT DE << Fiscalité et impôt >>, et la description le dit :
     celui-ci montre la SANTÉ FINANCIÈRE complète en un écran, pas un formulaire
     à remplir. La traduction garde l avertissement — c est lui qui empêche de
     l accorder << au cas où >>. */
  'Rapports et budget': 'Reports and budget',
  "Rapports financiers pluriannuels et budget. Données confidentielles.": "Multi-year financial reports and budget. Confidential data.",

  'Dépenses': 'Expenses',
  "Dépenses déductibles et reçus.": "Deductible expenses and receipts.",

  'Conciliation bancaire': 'Bank reconciliation',
  '⚠⚠ Le rapprochement des encaissements avec le compte bancaire. <b>Une conciliation verrouillée ne se rouvre jamais.</b> Réservé à l’administrateur général.':
    '⚠⚠ Matching the takings with the bank account. <b>A locked reconciliation never reopens.</b> Reserved for the general administrator.',

  'Sauvegardes et lien comptable': 'Backups and accountant link',
  '⚠⚠⚠ Les sauvegardes et leur RESTAURATION. <b>Restaurer remplace les données actuelles par celles d’un autre jour</b> — tout ce qui a été fait depuis disparaît. Réservé à l’administrateur général.':
    '⚠⚠⚠ Backups and their RESTORATION. <b>Restoring replaces today’s data with another day’s</b> — everything done since disappears. Reserved for the general administrator.',

  'Apparence et contenu de la boutique': 'Shop appearance and content',
  "Apparence : thème, accueil, logo, menu, pied de page, heures.": "Appearance: theme, home page, logo, menu, footer, hours.",

  'Clés de paiement et taxes': 'Payment keys and taxes',
  "Clés d’interface et taux de taxe. Droit critique.": "API keys and tax rates. Critical permission.",

  'Livraison, retours et transporteurs': 'Shipping, returns and carriers',
  "Livraison, pays, retours, transporteurs et imprimantes.": "Shipping, countries, returns, carriers and printers.",

  'Communications et automatisations': 'Communications and automations',
  "Téléphonie, gabarits, automatisations et statistiques.": "Telephony, templates, automations and statistics.",

  'Base de données et mode lancement': 'Database and launch mode',
  '⚠⚠⚠ <b>La base de données et l’ouverture de la boutique au public.</b> Restaurer, migrer ou basculer le mode lancement touche <b>toute la boutique d’un coup</b>. Réservé à l’administrateur général.':
    '⚠⚠⚠ <b>The database and opening the shop to the public.</b> Restoring, migrating or switching the launch mode touches <b>the whole shop at once</b>. Reserved for the general administrator.',

  'Incidents de sécurité (Loi 25)': 'Security incidents (Law 25)',
  "Registre légal des incidents de confidentialité (Loi 25).": "Legal register of confidentiality incidents (Law 25).",

  'Personnel et journaux': 'Staff and logs',
  "Gestion des accès et des droits. Droit critique.": "Access and permission management. Critical permission.",

  /* ══ LES RÔLES — LIBELLÉ PUIS DESCRIPTION ════════════════════════════════ */
  'Administrateur général': 'General administrator',
  "Accès complet. Au moins un compte actif requis.": "Full access. At least one active account required.",

  'Administrateur': 'Administrator',
  "Gestion courante, sauf accès, conciliation, sauvegardes, clés et base de données.": "Day-to-day management, except access, reconciliation, backups, keys and database.",

  'Gérant de boutique': 'Shop manager',
  "Opérations, sans comptabilité, accès ni réglages financiers.": "Operations, without accounting, access or financial settings.",

  'Comptable': 'Accountant',
  'Tient les livres : facturation, dépenses, taxes et impôt, encaissements, remboursements. <b>Voit les commandes sans pouvoir les modifier</b> ; ne touche ni au catalogue, ni aux clients, ni aux réglages. La conciliation bancaire reste à l’administrateur général.':
    'Keeps the books: billing, expenses, sales tax and income tax, takings, refunds. <b>Sees orders without being able to change them</b>; touches neither the catalogue, nor the customers, nor the settings. Bank reconciliation stays with the general administrator.',

  'Commis à la livraison': 'Shipping clerk',
  "Expédition, ramassages et retours. Prix en lecture seule.": "Shipping, pickups and returns. Prices read-only.",

  'Commis à la préparation de commandes': 'Order preparation clerk',
  "Préparation et emballage, sans montants ni expédition.": "Preparation and packing, without amounts or shipping.",

  'Commis à l’inventaire': 'Inventory clerk',
  "Stock, entrepôts, transferts et fournisseurs. Commandes exclues.": "Stock, warehouses, transfers and suppliers. Orders excluded.",

  'Service à la clientèle': 'Customer service',
  "Service à la clientèle. Remboursements exclus.": "Customer service. Refunds excluded.",

  'Marketing': 'Marketing',
  "Marketing : promotions, infolettre, réseaux, fidélisation, pages.": "Marketing: promotions, newsletter, social media, loyalty, pages.",

  'Consultation seulement': 'View only',
  "Lecture seule. Sections sensibles masquées.": "Read-only. Sensitive sections hidden."
};

module.exports = { PERMISSIONS_EN };
