'use strict';

/*
 * FICHE CLIENT — les deux langues
 * =============================================================================
 * ⚠⚠ ON NE TRADUIT QUE CE QUI SE LIT. Le NOM du client, son adresse, son
 * courriel, ses commandes et ses montants sont de la DONNEE : ils restent tels
 * qu ils ont ete saisis.
 *
 * ⚠⚠ LA LANGUE DES COURRIELS DU CLIENT N EST PAS LA LANGUE DE L INTERFACE.
 * « 🇫🇷 Francais (par defaut) » et « 🇬🇧 English » sont les CHOIX offerts pour ce
 * client-la : c est une donnee de sa fiche, pas un reglage du poste. On traduit
 * l etiquette du champ, jamais les choix eux-memes — et leurs VALEURS (`fr`,
 * `en`) partent dans la base, ou `banc-langue-donnees` veille.
 *
 * ⚠ « conservation fiscale de 6 ans » : une obligation legale d ici. On dit la
 * regle, on ne la traduit pas en approximation.
 */

module.exports = {
  'Prospect': 'Prospect',
  'Nouveau': 'New',
  'VIP': 'VIP',
  'Endormi': 'Dormant',
  'À risque': 'At risk',
  'Fidèle': 'Loyal',
  'Occasionnel': 'Occasional',
  'Aperçu': 'Overview',
  'Retours et crédits': 'Returns and credits',
  'Fidélité': 'Loyalty',
  'Échanges': 'Conversations',
  'Marketing': 'Marketing',
  'Rien pour l’instant.': 'Nothing yet.',
  'Toutes ses commandes': 'All their orders',
  'Commande': 'Order',
  'Date': 'Date',
  'Articles': 'Items',
  'Total': 'Total',
  'Statut': 'Status',
  'Coupon': 'Coupon',
  'comptoir': 'in store',
  'Demandes de retour': 'Return requests',
  'Remboursements': 'Refunds',
  'Montant': 'Amount',
  'Crédits boutique': 'Store credits',
  'Numéro': 'Number',
  'Émis le': 'Issued',
  'Reste': 'Remaining',
  'Points': 'Points',
  'Palier': 'Tier',
  'Amies parrainées': 'Referred friends',
  'Mouvements de points': 'Points activity',
  'Code de parrainage :': 'Referral code:',
  'Motif': 'Reason',
  'Demandes de support': 'Support requests',
  'Sujet': 'Subject',
  'État': 'Status',
  'Répondu': 'Answered',
  'Avis laissés': 'Reviews left',
  'Produit': 'Product',
  'Note': 'Rating',
  'Questions posées': 'Questions asked',
  'Abonné': 'Subscribed',
  'Désabonné': 'Unsubscribed',
  'Jamais abonné': 'Never subscribed',
  'Consentements': 'Consents',
  'Infolettre': 'Newsletter',
  'Textos': 'Text messages',
  'Accepte': 'Accepts',
  'Relances reçues': 'Win-back emails received',
  'Revenu': 'Came back',
  'Coupons utilisés': 'Coupons used',
  'Code': 'Code',
  'Fois': 'Times',
  'Segment': 'Segment',
  'Dernier achat': 'Last purchase',
  'il y a {0} j': '{0} d ago',
  'En bref': 'At a glance',
  'Panier moyen': 'Average basket',
  'Dernière commande': 'Last order',
  'Dernière connexion': 'Last sign-in',
  'Points de fidélité': 'Loyalty points',
  'Ses habitudes': 'Habits',
  'Tailles': 'Sizes',
  'Catégories': 'Categories',
  'Achète souvent': 'Buys often',
  'Note interne': 'Internal note',
  'vue du personnel seulement': 'seen by staff only',
  'Ex. : préfère l’emballage cadeau, appeler avant de livrer…': 'E.g. prefers gift wrapping, call before delivery…',
  'Rappelée à qui prépare ses commandes.': 'Shown to whoever prepares this customer’s orders.',
  'Enregistrer la note': 'Save the note',
  'Aucune note.': 'No note.',
  'Note enregistrée.': 'Note saved.',
  'Ouvrir la commande': 'Open the order',
  /* ⚠ LES DEUX ALTERNATIVES EN ENTIER — voir tools/banc-pluriel-colle.js. */
  'autres': 'others',
  'autre': 'other',
  'Fiche client — Administration Sandriza': 'Customer record — Sandriza Administration',
  'Fiche client': 'Customer record',
  'Fiche indisponible': 'Record unavailable',
  'Votre rôle ne donne pas accès aux clients.': 'Your role does not give access to customers.',
  'Ce client n’existe plus.': 'This customer no longer exists.',
  'Lecture seule': 'Read only',
  'Cette fiche est ouverte ailleurs — modifications bloquées.':
    'This record is open elsewhere — editing is blocked.',

  /* ── LES REFUS DE SAISIE ────────────────────────────────────────────────── */
  'Prénom et nom requis.': 'First and last name are required.',
  'Adresse courriel invalide.': 'Invalid email address.',
  'Cette adresse courriel est déjà utilisée par un autre compte.':
    'This email address is already used by another account.',
  'Numéro de téléphone invalide.': 'Invalid phone number.',
  'Le nouveau mot de passe doit contenir au moins 8 caractères.':
    'The new password must be at least 8 characters long.',
  'Mot de passe NON changé — réessayez.': 'Password NOT changed — try again.',

  /* ── LA FICHE ───────────────────────────────────────────────────────────── */
  'Total dépensé': 'Total spent',
  'Inscrit le': 'Registered on',
  'Supprimé le': 'Deleted on',
  'Langue des courriels': 'Email language',
  '🇫🇷 Français (par défaut)': '🇫🇷 French (default)',
  '🇬🇧 English': '🇬🇧 English',
  'Adresse courriel': 'Email address',
  'Adresse de livraison': 'Shipping address',
  'Code postal': 'Postal code',
  'Mot de passe': 'Password',
  'Nouveau (laisser vide = inchangé)': 'New (leave blank = unchanged)',
  '🎲 Générer': '🎲 Generate',
  'Aviser le client par courriel de ce changement': 'Notify the customer of this change by email',
  'Commandes récentes —': 'Recent orders —',
  '— voir la fenêtre Commandes': '— see the Orders window',
  'Aucune commande.': 'No order.',
  '← Fiche': '← Record',

  /* ── LES BOUTONS ────────────────────────────────────────────────────────── */
  '✎ Modifier': '✎ Edit',
  '⏸ Désactiver': '⏸ Deactivate',
  '▶ Activer': '▶ Activate',
  '🗑 Supprimer': '🗑 Delete',
  '↩ Restaurer': '↩ Restore',
  '📄 État de compte': '📄 Account statement',
  '🗑 Supprimer définitivement': '🗑 Delete permanently',

  /* ── CE QUE LA FENETRE REPOND ───────────────────────────────────────────── */
  'Compte activé.': 'Account activated.',
  'Compte désactivé.': 'Account deactivated.',
  'Client mis à la corbeille.': 'Customer moved to the bin.',
  'Client restauré.': 'Customer restored.',
  'Fiche client mise à jour.': 'Customer record updated.',
  'Fiche et mot de passe mis à jour.': 'Record and password updated.',
  'Client avisé par courriel.': 'Customer notified by email.',
  'Impression de l’état de compte…': 'Printing the account statement…',
  'État de compte envoyé à l’impression.': 'Account statement sent to the printer.',

  /* ── LA SUPPRESSION, EN DEUX TEMPS ──────────────────────────────────────── */
  /* ⚠ Le premier geste met a la corbeille et se DIT reversible ; le second est
     irreversible et le dit en capitales. Les deux textes doivent garder cette
     difference de ton : c est elle qui protege le dossier. */
  '🗑 Supprimer le client ?': '🗑 Delete this customer?',
  '🛡 Le compte part dans la corbeille et reste restaurable à tout moment.':
    '🛡 The account goes to the bin and stays restorable at any time.',
  'L’historique de': 'The history of',
  'commande(s) est conservé intégralement.': 'order(s) is kept in full.',
  'commande est conservé intégralement.': 'order is kept in full.',
  'commandes est conservé intégralement.': 'orders is kept in full.',
  'commande — conservation fiscale de 6 ans. Le compte reste en corbeille.':
    'order — 6-year tax retention. The account stays in the bin.',
  'commandes — conservation fiscale de 6 ans. Le compte reste en corbeille.':
    'orders — 6-year tax retention. The account stays in the bin.',
  'commande — conservation fiscale de 6 ans.': 'order — 6-year tax retention.',
  'commandes — conservation fiscale de 6 ans.': 'orders — 6-year tax retention.',
  '⚠ Supprimer définitivement ?': '⚠ Delete permanently?',
  ') de la base ?': ') from the database?',
  'Cette action est IRRÉVERSIBLE : le dossier disparaît du nuage, il ne sera plus restaurable.':
    'This action is IRREVERSIBLE: the record disappears from the cloud and can no longer be restored.',
  '✅ Ce compte n’a aucune commande — rien de comptable n’est perdu.':
    '✅ This account has no order — nothing accounting-related is lost.',
  'Le compte doit d’abord être mis à la corbeille.': 'The account must be moved to the bin first.',
  'Suppression refusée par le serveur — le compte est intact.':
    'Deletion refused by the server — the account is intact.',
  'Suppression définitive impossible :': 'Permanent deletion is not possible:',
  'commande(s) — conservation fiscale de 6 ans. Le compte reste en corbeille.':
    'order(s) — 6-year tax retention. The account stays in the bin.',
  'commande(s) — conservation fiscale de 6 ans.': 'order(s) — 6-year tax retention.',
  'Compte supprimé définitivement.': 'Account permanently deleted.',
  'Compte supprimé': 'Account deleted',
  'Le dossier a été effacé de la base.': 'The record has been erased from the database.',

  /* ⚠ Se glisse dans « {…} a ete laissee en cours » (boite de reprise). */
  'Une modification de cette fiche': 'An edit to this record',

  /* ── LES FRAGMENTS TELS QU ILS EXISTENT DANS LE GABARIT ────────────────
     ⚠⚠ UN TEXTE PEUT ÊTRE COUPÉ PAR DU BALISAGE. « 🗑 Supprimer définitivement »
     se lit d un bloc à l écran, mais la source écrit l émoji dans son propre
     `<span>` : la chaîne à traduire est donc « Supprimer définitivement », sans
     l émoji. Traduire la forme RENDUE ne sert à rien — elle n existe nulle part
     dans le fichier. On garde les DEUX : la rendue pour que le compteur sache,
     le fragment pour que l enveloppe se pose. */
  'Supprimer définitivement': 'Delete permanently',
  'Supprimer définitivement ?': 'Delete permanently?',
  'Supprimer le client ?': 'Delete this customer?',
  'Commandes récentes': 'Recent orders',
  'Restaurer': 'Restore',
  'État de compte': 'Account statement',
  'Modifier': 'Edit',
  'Désactiver': 'Deactivate',
  'Activer': 'Activate',
  'Supprimer': 'Delete',
  'Générer': 'Generate',
  'Français (par défaut)': 'French (default)',
  'Français': 'French',
  'Le compte part dans la corbeille et reste restaurable à tout moment.':
    'The account goes to the bin and stays restorable at any time.',
  'Ce compte n’a aucune commande — rien de comptable n’est perdu.':
    'This account has no order — nothing accounting-related is lost.',

  /* ── LA LONGUE TRAINE (voir banc-langue-residuel) ───────────────────────── */
  /* ⚠ « Supprime » est ici la PASTILLE qu on lit, pas l etat qu on enregistre :
     la valeur est `c.supprime`, un booleen, et il ne passe pas par ici. */
  'Supprimé': 'Deleted',
  'Coordonnées': 'Contact details',
  'Téléphone': 'Phone',
  'Identité': 'Identity',
  'Prénom': 'First name',

  /* ── CE QUE LE BANC RESIDUEL A TROUVE ──────────────────────────────────── */
  'Min. 8 caractères': 'Min. 8 characters',

  /* ── LES MOTS SEULS (2026-09-13) — onglets et étiquettes de la fiche.
     ⚠ « English » n'est PAS ici : c'est la langue du client, une DONNÉE de sa
     fiche, et elle s'écrit dans sa propre langue des deux côtés. */
  'Commandes': 'Orders',
  'Retours': 'Returns',
  'Adresse': 'Address',
  'Nom': 'Name',
  'Rue': 'Street',
  'Ville': 'City',
  'Province': 'Province',
  'Pays': 'Country',
  'Effacer': 'Clear',

  /* ── LES FRAGMENTS EN MINUSCULES (2026-09-13) ───────────────────────────── */
  'au total': 'in total',
  'ouverte par': 'open by',

  /* ── REFONTE FINE (2026-09-26) : le statut des commandes recentes ── */
  'En attente': 'Pending',
  'Confirmée': 'Confirmed',
  'En préparation': 'Preparing',
  'Vérification': 'Verification',
  'En livraison': 'Out for delivery',
  'Livrée': 'Delivered',
  'Annulée': 'Cancelled',

  /* L intention venue du clic droit de la liste Clients (2026-10-14) : le bouton
     demande n existe pas sur cette fiche (droit, cadenas, dossier non purgeable). */
  'Ce geste n’est pas offert sur cette fiche.': 'This action is not available on this record.',
  /* (2026-10-25, audit) Textes visibles qui restaient hors T(). */
  'Client': 'Customer',
  'Actif': 'Active',
  'Inactif': 'Inactive',
  /* (2026-11-27) Les deux suppressions passent par une vraie fenetre (szConfirmer). */
  'Supprimer le client': 'Delete customer',
  'Supprimer le client définitivement': 'Delete customer permanently',
  'Courriel': 'Email',
  'commande conservée intégralement': 'order kept in full',
  'commandes conservées intégralement': 'orders kept in full',
  "Fiche ouverte par un autre utilisateur.": "Record opened by another user.",
  "Aucune commande associée.": "No associated orders.",
  "un autre utilisateur": "another user",
};
