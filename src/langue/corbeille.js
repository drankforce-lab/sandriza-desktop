'use strict';

/*
 * CORBEILLE DES COMMANDES — les deux langues (#113, 2026-09-14)
 * =============================================================================
 * ⚠⚠ LA TRADUCTION NE TOUCHE QUE CE QU ON LIT. Jamais un numero de commande, un
 * nom de client, un identifiant de produit ni un montant : ce sont des DONNEES.
 * Le montant passe par `szArgent` et la date par `LIEU()` — ces deux-la suivent
 * la langue sans passer par ce dictionnaire.
 *
 * ⚠ DES PHRASES ENTIERES, pas des morceaux. Les formes singulier/pluriel sont
 * ecrites au complet (<< facture >> / << factures >>) : un << s >> colle a part
 * ne se traduit pas, et en anglais l ordre des mots change.
 *
 * ⚠ TROIS PHRASES DISENT LA MEME CHOSE SUR L ARGENT DE SQUARE, a trois endroits
 * (la pastille de la liste, l avis de la fiche, le compte rendu de la remise en
 * place). Ce n est pas une redite a nettoyer : une mise en garde qui n apparait
 * qu une fois se rate, et ce qui est en jeu est de l argent deja parti chez le
 * client.
 */

module.exports = {
  'Corbeille des commandes — Administration Sandriza': 'Order recycle bin — Sandriza Administration',
  'Corbeille des commandes': 'Order recycle bin',
  'Chargement en cours': 'Loading',

  /* Les motifs de refus, communs a toutes les fenetres — meme formulation. */
  "Session requise. Connectez-vous dans la fenêtre principale.": "Session required. Sign in from the main window.",
  'Votre rôle ne permet pas ce geste sur la corbeille.':
    'Your role does not allow this action on the recycle bin.',
  'Ce dossier n’est plus dans la corbeille.': 'This record is no longer in the recycle bin.',
  'Cette commande existe déjà : elle a été recréée depuis la suppression.':
    'This order already exists: it was recreated after the deletion.',
  "Module indisponible. Actualisez la fenêtre principale (Ctrl+R).": "Module unavailable. Refresh the main window (Ctrl+R).",
  'La fenêtre principale ne répond pas.': 'The main window is not responding.',
  'La fenêtre principale n’a pas répondu à temps.': 'The main window did not answer in time.',
  "Mise à jour de l’application requise.": "Application update required.",
  'L’opération a échoué.': 'The operation failed.',
  'Erreur inattendue (': 'Unexpected error (',
  'Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ': 'Unexpected error — try again; if it persists, pass on this code: ',

  /* ── Les pieces gardees au dossier : singulier et pluriel, entiers ──────── */
  ' factures': ' invoices',
  ' facture': ' invoice',
  ' remboursements': ' refunds',
  ' remboursement': ' refund',
  ' crédits': ' credits',
  ' crédit': ' credit',
  ' retours': ' returns',
  ' retour': ' return',
  ' billets': ' tickets',
  ' billet': ' ticket',
  ' variantes': ' variants',
  ' variante': ' variant',
  'la commande seule': 'the order alone',

  /* ── Le bandeau de totaux ───────────────────────────────────────────────── */
  'consultation seulement': 'view only',
  'Dossiers conservés': 'Records kept',
  'aucune purge automatique': 'no automatic purge',
  'Valeur des commandes': 'Value of the orders',
  'telles qu’elles étaient': 'as they stood',
  'Remboursement déjà parti': 'Refund already sent',
  'ne revient pas à la restauration': 'does not come back on restore',

  /* ── La liste ───────────────────────────────────────────────────────────── */
  'Numéro, client, qui a supprimé': 'Number, customer, who deleted',
  'Numéro, client, qui a supprimé…': 'Number, customer, who deleted…',
  ' dossiers': ' records',
  ' dossier': ' record',
  'Commandes supprimées': 'Deleted orders',
  'Rien ne correspond.': 'Nothing matches.',
  "Aucune commande supprimée.": "No deleted orders.",
  'Commande': 'Order',
  'Client': 'Customer',
  'Total': 'Total',
  'Supprimée': 'Deleted',
  'Par': 'By',
  'Ce qui est gardé': 'What is kept',
  'recréée': 'recreated',
  'remboursée': 'refunded',
  'Ouvrir': 'Open',
  'Remettre': 'Restore',
  'Confirmer ?': 'Confirm?',
  'Purger': 'Purge',
  "Consultation seulement.": "View only.",

  /* ── La fiche d un dossier ──────────────────────────────────────────────── */
  '← Retour à la liste': '← Back to the list',
  'Remettre cette commande en place': 'Restore this order',
  "Restauration impossible : ce numéro de commande existe déjà.": "Cannot restore: this order number already exists.",
  'Un remboursement Square de ': 'A Square refund of ',
  ' est parti au moment de la suppression. L’argent est chez le client : remettre la commande en place ne le rappellera pas.':
    ' was sent when the order was deleted. The money is with the customer: restoring the order will not bring it back.',
  'Passée le': 'Placed on',
  'Supprimée le': 'Deleted on',
  'Supprimée par': 'Deleted by',
  'Motif': 'Reason',
  'Ce que le dossier conserve': 'What the record keeps',
  'Articles de la commande': 'Items in the order',
  'Factures': 'Invoices',
  'Remboursements': 'Refunds',
  'Crédits nés d’un remboursement': 'Credits issued from a refund',
  'Crédits dépensés sur cette commande': 'Credits spent on this order',
  'Billets de messagerie': 'Support tickets',
  'Demandes de retour': 'Return requests',
  'Retours archivés': 'Archived returns',
  'Variantes dont le stock a été rendu': 'Variants whose stock was put back',
  'Stock rendu à la suppression': 'Stock put back on deletion',
  "Le stock sera ajusté à la restauration.": "Stock will be adjusted on restore.",
  'Variante': 'Variant',
  'Unités': 'Units',

  /* ── Le compte rendu de la remise en place ──────────────────────────────── */
  ' crédits recréés': ' credits recreated',
  ' crédit recréé': ' credit recreated',
  ' crédits repris': ' credits taken back',
  ' crédit repris': ' credit taken back',
  ' unités reprises': ' units taken back',
  ' unité reprise': ' unit taken back',
  'Commande ': 'Order ',
  ' remise en place': ' restored',
  ' Le remboursement Square de ': ' The Square refund of ',
  ' ne revient pas : l’argent est chez le client.':
    ' does not come back: the money is with the customer.',
  'Remise en place en cours…': 'Restoring…',

  /* ── La purge, en deux temps ────────────────────────────────────────────── */
  'Cliquez « Confirmer ? » — le dossier et les photos des retours partent pour de bon, et cette commande ne pourra plus être remise en place.':
    'Click “Confirm?” — the record and the return photos go for good, and this order can no longer be restored.',
  'Dossier purgé': 'Record purged',
  ' photos effacées': ' photos deleted',
  ' photo effacée': ' photo deleted',
  'Corbeille indisponible': 'Recycle bin unavailable',

  /* ── Le bouton d ancrage, commun a tous les ecrans ancrables ────────────── */
  '⧉ Détacher': '⧉ Detach',
  'Ouvrir cet écran dans sa propre fenêtre': 'Open this screen in its own window',
  '⚓ Ancrer': '⚓ Dock',
  'Ramener cet écran dans la fenêtre principale': 'Bring this screen back into the main window',

  /* ── LE REMBOURSEMENT SQUARE, LES EN-TETES ET LES COMPTES (2026-09-18) ───
     ⚠ LES DEUX PHRASES SUR SQUARE SONT COUPEES AUTOUR D UN MONTANT, et c est
     ce qui compte le plus a l ecran : l argent est deja parti chez la cliente,
     et remettre la commande ne le rappelle pas. Le montant s intercale ; les
     recoller obligerait a traduire un chiffre.
     ⚠⚠ SINGULIER ET PLURIEL ONT CHACUN LEUR ENTREE, et l anglais ne suit PAS le
     francais : << crédit recréé >> / << crédits recréés >> ne different que par
     l accord, qui n existe pas en anglais — les deux valeurs anglaises se
     ressemblent donc, et ce n est pas un copier-coller manque.
     ⚠ Ces fragments se collent a un NOMBRE ecrit avant eux : minuscule, pas de
     sujet, pas de point. */
  'Commande Client': 'Order Customer',
  'Total Supprimée Par': 'Total Deleted By',
  'Variante Unités': 'Variant Units',
  'Un remboursement Square de': 'A Square refund of',
  'est parti au moment de la suppression. L’argent est chez le client : remettre la commande en place ne le rappellera pas.':
    'went out at the moment of deletion. The money is with the customer: restoring the order will not bring it back.',
  'Le remboursement Square de': 'The Square refund of',
  'ne revient pas : l’argent est chez le client.':
    'does not come back: the money is with the customer.',
  'crédit recréé': 'credit recreated',
  'crédits recréés': 'credits recreated',
  'crédit repris': 'credit taken back',
  'crédits repris': 'credits taken back',
  'unité reprise': 'unit taken back',
  'unités reprises': 'units taken back',
  'photo effacée': 'photo deleted',
  'photos effacées': 'photos deleted',
  'remise en place': 'restored',
  // La refonte, comme l'Inventaire (2026-09-25).
  'Client et commande': 'Customer and order',
  'par ': 'by ',
  'Client et commande Total Supprimée': 'Customer and order Total Deleted',
  'Total Supprimée': 'Total Deleted',
  // 2026-10-15 : confirmations en boîte à part.
  'Purger le dossier': 'Purge the record',
  'Le dossier de la commande': 'The record for order',
  'et les photos des demandes de retour seront effacés définitivement. Cette commande ne pourra plus être remise en place. Cette action est irréversible.': 'and the return request photos will be permanently deleted. This order can no longer be restored. This action cannot be undone.',
  'Montant': 'Amount',
  // 2026-10-25, audit : la remise en place se confirme.
  'Remettre la commande en place': 'Restore the order',
  "Commande restaurée avec factures, crédits et stock.": "Order restored with invoices, credits and stock.",
  'Remettre en place': 'Restore',
  // Gestes groupés (2026-10-29)
  "{0} dossier sélectionné": "{0} record selected",
  "{0} dossiers sélectionnés": "{0} records selected",
  "{0} dossier non admissible à la restauration.": "{0} file not eligible for restore.",
  "{0} dossiers non admissibles à la restauration.": "{0} files not eligible for restore.",
  "Remettre les commandes en place": "Restore the orders",
  "{0} commande sera restaurée avec factures, crédits et stock.": "{0} order will be restored with invoices, credits and stock.",
  "{0} commandes seront restaurées avec factures, crédits et stock.": "{0} orders will be restored with invoices, credits and stock.",
  "{0} commande avec remboursement Square déjà émis, non récupérable.": "{0} order with a Square refund already issued, not recoverable.",
  "{0} commandes avec remboursement Square déjà émis, non récupérable.": "{0} orders with a Square refund already issued, not recoverable.",
  "Remettre {0} commande": "Restore {0} order",
  "Remettre {0} commandes": "Restore {0} orders",
  "Remise en place": "Restoring",
  "{0} commande remise en place.": "{0} order restored.",
  "{0} commandes remises en place.": "{0} orders restored.",
      "Purger les dossiers": "Purge the records",
  "{0} dossier de commande et les photos de ses demandes de retour seront effacés définitivement. Cette commande ne pourra plus être remise en place. Cette action est irréversible.": "{0} order record and the photos of its return requests will be permanently erased. This order can no longer be restored. This cannot be undone.",
  "{0} dossiers de commande et les photos de leurs demandes de retour seront effacés définitivement. Ces commandes ne pourront plus être remises en place. Cette action est irréversible.": "{0} order records and the photos of their return requests will be permanently erased. These orders can no longer be restored. This cannot be undone.",
  "Purger {0} dossier": "Purge {0} record",
  "Purger {0} dossiers": "Purge {0} records",
  "Purge des dossiers": "Purging records",
  "{0} dossier purgé.": "{0} record purged.",
  "{0} dossiers purgés.": "{0} records purged.",
  "{0} photo effacée.": "{0} photo erased.",
  "{0} photos effacées.": "{0} photos erased.",
  " a été émis à la suppression. Ce montant ne sera pas récupéré.": " was issued on deletion. This amount will not be recovered.",
};
