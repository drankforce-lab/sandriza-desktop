'use strict';

/*
 * LISTE NOIRE — les deux langues
 * =============================================================================
 * ⚠⚠⚠ UNE ENTREE ICI REFUSE UNE COMMANDE A LA CAISSE, ET EN RETIRER UNE REDONNE
 * LE DROIT DE COMMANDER. Les deux gestes touchent de vraies clientes, et la
 * phrase d ouverture est la seule qui dise lequel fait quoi. Elle nomme aussi
 * les trois choses comparees — le courriel, le code postal, l adresse de
 * livraison. L affaiblir fait ajouter une entree sans savoir ce qu on bloque.
 *
 * ⚠⚠ LA VALEUR EST UNE DONNEE : elle est comparee A LA CAISSE, caractere par
 * caractere, a ce que la cliente tape. Rien de ce qui est saisi ici ne passe par
 * ce dictionnaire. Seules les etiquettes et les exemples se lisent — et les
 * exemples d ADRESSE restent quebecois, parce que les commandes le sont : une
 * rue et une ville d ailleurs ne montreraient pas ce qu on attend.
 *
 * ⚠⚠ UNE LISTE VIDE EST UNE BONNE NOUVELLE, ET LA PHRASE LE DIT. Sans elle, un
 * ecran vide ressemble a un ecran casse, et l on cherche ce qui ne s affiche pas.
 *
 * ⚠ Mapbox et OpenStreetMap sont des noms propres : ils nomment QUI a repondu a
 * la recherche d adresse, et ne se traduisent pas.
 */

module.exports = {
  /* ── LE PIED DE LISTE ET L EXPORT (2026-09-19) ─────────────────────────
     ⚠ Le pied n est PAS dessine sous une liste vide : ici l etat vide dit une
     BONNE nouvelle, et un compte a zero dessous en ferait un constat d echec. */
  'entrée': 'entry',
  'entrées': 'entries',
  'La liste noire': 'The block list',
  /* ── LA FENETRE ─────────────────────────────────────────────────────────── */
  'Liste noire — Administration Sandriza': 'Blocklist — Sandriza Administration',
  'Liste noire': 'Blocklist',
  "Lecture seule.": "Read-only.",

  /* ── LES MOTIFS DE REFUS ────────────────────────────────────────────────── */
  'Votre rôle ne donne pas accès à la liste noire.':
    'Your role does not give access to the blocklist.',
  'Saisie invalide.': 'Invalid entry.',
  'Cette valeur est déjà dans la liste.': 'This value is already in the list.',
  'Entrée introuvable.': 'Entry not found.',
  /* (2026-10-25, audit) Apostrophe typographique, comme dans toutes les autres fenetres. */
  'La fenêtre principale n’a pas répondu à temps.':
    'The main window did not answer in time.',

  /* ══ CE QUE LA LISTE FAIT ══════════════════════════════════════════════════
   * ⚠⚠⚠ Voir l en-tete : ajouter refuse, retirer redonne le droit. */
  'Une commande dont le <b>courriel</b>, le <b>code postal</b> ou l’<b>adresse de livraison</b> figure ici est refusée à la caisse. Retirer une entrée redonne le droit de commander.':
    'An order whose <b>email</b>, <b>postal code</b> or <b>shipping address</b> appears here is refused at checkout. Removing an entry gives back the right to order.',
  'Une commande dont le courriel , le code postal ou l’ adresse de livraison figure ici est refusée à la caisse. Retirer une entrée redonne le droit de commander.':
    'An order whose email , postal code or shipping address appears here is refused at checkout. Removing an entry gives back the right to order.',

  /* ══ AJOUTER UNE ENTREE ════════════════════════════════════════════════════
   * ⚠⚠ Les etiquettes seulement : la valeur saisie est comparee a la caisse. */
  '＋ Ajouter une entrée': '＋ Add an entry',
  'Type': 'Type',
  'Courriel': 'Email',
  'Code postal': 'Postal code',
  'Adresse de livraison': 'Shipping address',
  'Valeur': 'Value',
  'Rue': 'Street',
  'Ville': 'City',
  'Note (facultatif)': 'Note (optional)',
  'Raison, numéro de commande…': 'Reason, order number…',
  /* ⚠ Les exemples d ADRESSE restent quebecois : les commandes le sont. */
  '1234 rue Principale': '1234 rue Principale',
  'Québec': 'Québec',
  'G1H 1T4': 'G1H 1T4',
  'client@exemple.com': 'customer@example.com',

  /* ══ LA RECHERCHE D ADRESSE ════════════════════════════════════════════════
   * ⚠ Mapbox et OpenStreetMap nomment QUI a repondu : noms propres. */
  'Aucun résultat — vérifiez l’adresse': 'No result — check the address',
  ' Mapbox': ' Mapbox',
  ' OpenStreetMap': ' OpenStreetMap',
  '🗺️ Mapbox': '🗺️ Mapbox',
  '🌍 OpenStreetMap': '🌍 OpenStreetMap',

  /* ══ LA LISTE ══════════════════════════════════════════════════════════════
   * ⚠⚠ Une liste vide est une BONNE nouvelle, et la phrase le dit. */
  'Aucune entrée.<br>C’est la bonne nouvelle — la liste ne sert qu’à écarter ce qui pose problème.':
    'No entry.<br>That is the good news — the list only exists to keep out what causes trouble.',
  'Aucune entrée. C’est la bonne nouvelle — la liste ne sert qu’à écarter ce qui pose problème.':
    'No entry. That is the good news — the list only exists to keep out what causes trouble.',
  'Note': 'Note',
  'Ajouté le': 'Added on',
  'Type Valeur Note Ajouté le': 'Type Value Note Added on',

  /* ══ RETIRER ═══════════════════════════════════════════════════════════════
   * ⚠⚠⚠ Retirer REDONNE le droit de commander : la phrase le dit avant. */
  '✓ Confirmer': '✓ Confirm',
  'Cliquez encore pour retirer — cette adresse pourra de nouveau commander.':
    'Click again to remove — this address will be able to order again.',

  /* ── LES VERDICTS ───────────────────────────────────────────────────────── */
  'Ajout…': 'Adding…',
  'Retrait…': 'Removing…',
  'Entrée ajoutée.': 'Entry added.',
  'Entrée retirée.': 'Entry removed.',
  'Échec : ': 'Failed: ',
  'Échec :': 'Failed:',

  /* ── LES MOTS SEULS (2026-09-13) ─────────────────────────────────────────── */
  'Ajouter': 'Add',
  // La refonte de la liste, comme l'Inventaire (2026-09-25).
  'Adresse': 'Address',
  'Courriels': 'Emails',
  'refusés à la caisse': 'refused at checkout',
  'Codes postaux': 'Postal codes',
  'toute adresse du secteur': 'any address in the area',
  'Adresses': 'Addresses',
  'adresse de livraison exacte': 'exact shipping address',
  'Cliquer pour filtrer': 'Click to filter',
  'Rechercher dans la liste noire': 'Search the blocklist',
  'Valeur ou note…': 'Value or note…',
  'Tous les types': 'All types',
  'Aucune entrée ne correspond.': 'No entry matches.',
  'Entrée': 'Entry',
  'Entrée Ajouté le': 'Entry Added on',

  // 2026-10-15 : confirmations en boîte à part.
  'Retirer de la liste noire': 'Remove from blocklist',
  'L’entrée': 'The entry',
  'sera retirée de la liste noire. Elle pourra de nouveau passer des commandes.':
    'will be removed from the blocklist. It will be able to place orders again.',
  'Retirer l’entrée': 'Remove entry',
  // Gestes groupés (2026-10-29)
  "{0} entrée sélectionnée": "{0} entry selected",
  "{0} entrées sélectionnées": "{0} entries selected",
  "Exporter (CSV)": "Export (CSV)",
  "{0} entrée exportée": "{0} entry exported",
  "{0} entrées exportées": "{0} entries exported",
  "{0} entrée sera retirée de la liste noire. Elle pourra de nouveau passer des commandes.": "{0} entry will be removed from the blacklist. It will be able to place orders again.",
  "{0} entrées seront retirées de la liste noire. Elles pourront de nouveau passer des commandes.": "{0} entries will be removed from the blacklist. They will be able to place orders again.",
  "et {0} autres": "and {0} more",
  "Retirer {0} entrée": "Remove {0} entry",
  "Retirer {0} entrées": "Remove {0} entries",
  "Retrait de la liste noire": "Removing from blacklist",
  "{0} entrée retirée.": "{0} entry removed.",
  "{0} entrées retirées.": "{0} entries removed.",
  // 2026-11-22
  'Ajouter à la liste noire': 'Add to the blocklist',
  "Courriels, codes postaux et adresses refusés à la caisse.": "Emails, postal codes and addresses refused at checkout.",
  "Aucune entrée.": "No entries.",
};
