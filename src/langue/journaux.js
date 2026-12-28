'use strict';

/*
 * JOURNAUX — les deux langues
 * =============================================================================
 * ⚠⚠ HUIT JOURNAUX SOUS UN SEUL ECRAN : recherche inter-journaux, acces,
 * automatisations, impressions, SMS, acces aux liens, recherches sans resultat,
 * erreurs des clients. C est l ecran ou l on vient quand quelque chose a mal
 * tourne — donc celui ou une traduction approximative coute le plus de temps a
 * quelqu un qui cherche deja.
 *
 * ⚠⚠⚠ DEUX PHRASES DISENT QU UN GESTE EST SANS RETOUR, et elles doivent le dire
 * aussi nettement en anglais :
 *   · « Cliquez de nouveau pour vider — les compteurs ne se reconstituent pas » ;
 *   · « Confirmer — vider definitivement ».
 * Un journal vide ne se reconstruit pas : c est la seule trace qui existait.
 *
 * ⚠ ET UNE PHRASE EST UNE MISE EN GARDE CONTRE UNE FAUSSE JOIE : « Aucune
 * erreur rapportee. C est la bonne nouvelle — mais elle ne vaut que depuis la
 * mise en place de ce journal. » La raccourcir ferait croire a un passe propre.
 *
 * ⚠ ON NE TRADUIT QUE CE QUI SE LIT : les adresses IP, les noms d imprimante,
 * les codes de pays, les termes cherches et le detail d une entree viennent du
 * journal lui-meme. Les libelles de TYPE, SECT, VIA, CANAUX et EVEN sont des
 * traductions de codes techniques — ce sont bien des libelles, et ils se
 * traduisent.
 */

module.exports = {
  'Actions': 'Actions',
  'Ajout': 'Added',
  'Modification': 'Changed',
  'Retrait': 'Removed',
  'vide': 'empty',
  'Tous les utilisateurs': 'All users',
  'Tous les éléments': 'All items',
  'Élément': 'Item',
  'Période': 'Period',
  '24 heures': '24 hours',
  '7 jours': '7 days',
  '30 jours': '30 days',
  '90 jours': '90 days',
  '1 an': '1 year',
  'Nom, numéro ou valeur': 'Name, number or value',
  'action': 'action',
  'actions': 'actions',
  'Changements': 'Changes',
  'Aucune action.': 'No actions.',
  'Réduire': 'Collapse',
  'Actions plus anciennes': 'Older actions',
  'Ajouts, modifications et retraits par utilisateur. Conservation : 365 jours.': 'Additions, changes and removals by user. Kept for 365 days.',
  'Chargement en cours': 'Loading',
  'Produits': 'Products',
  'Commandes': 'Orders',
  'Clients': 'Customers',
  'Factures': 'Invoices',
  'Remboursements': 'Refunds',
  'Crédits boutique': 'Store credits',
  'Comptes du personnel': 'Staff accounts',
  'Codes promo': 'Promo codes',
  'Promotions': 'Promotions',
  'Cartes-cadeaux': 'Gift cards',
  'Dépenses': 'Expenses',
  'Fournisseurs de dépenses': 'Expense vendors',
  'Écritures comptables': 'Journal entries',
  'Retours': 'Returns',
  'Photothèque': 'Photo library',
  'Bons de commande': 'Purchase orders',
  'Transferts de stock': 'Stock transfers',
  'Avis clients': 'Customer reviews',
  'Questions sur les produits': 'Product questions',
  'Seconde vie': 'Second life',
  'Rappels': 'Reminders',
  'Objectifs': 'Goals',
  'Véhicules': 'Vehicles',
  'Déplacements': 'Trips',
  'Fiches d’employés': 'Employee files',
  'Horaires': 'Schedules',
  'Pointages': 'Time entries',
  'Abonnés à l’infolettre': 'Newsletter subscribers',
  'Campagnes': 'Campaigns',
  'Modèles de l’atelier': 'Studio designs',
  'Analyses de fibres': 'Fibre analyses',
  'Importation de photos': 'Photo import',
  'Encans': 'Auctions',
  'Incidents de confidentialité': 'Privacy incidents',
  'Budget': 'Budget',
  'Fermetures de journée': 'Day closings',
  'Relances': 'Follow-ups',
  'Entrepôts': 'Warehouses',
  'Conversations': 'Conversations',
  'Messages au personnel': 'Staff messages',
  'Nom': 'Name',
  'Prix': 'Price',
  'Prix soldé': 'Sale price',
  'Stock': 'Stock',
  'Statut': 'Status',
  'Actif': 'Active',
  'Catégorie': 'Category',
  'Description': 'Description',
  'Photos': 'Photos',
  'Tailles': 'Sizes',
  'Couleurs': 'Colours',
  'Rôle': 'Role',
  'Droits ajoutés': 'Rights added',
  'Droits retirés': 'Rights removed',
  'Notes': 'Notes',
  'Numéro de suivi': 'Tracking number',
  'Montant': 'Amount',
  'Titre': 'Title',
  'Valeur': 'Value',
  'Poids': 'Weight',
  'UGS': 'SKU',
  'Code': 'Code',
  'Total': 'Total',
  'depuis ': 'since ',
  /* ══ L ONGLET « JOURNAL D ENVOI » (venu de sa fenetre propre, 2026-09-13) ══
   * ⚠⚠ CE JOURNAL REPOND A UNE SEULE QUESTION, et elle vaut de l argent :
   * « je n ai jamais recu votre courriel ». Les echecs sont comptes a part et
   * gardent leur message d erreur — un journal qui ne montrerait que les succes
   * ne servirait a rien le jour ou ca rate. La traduction doit garder cette
   * nettete : « Parti » et « Echec » se lisent d un coup d oeil.
   * ⚠ LE DESTINATAIRE, LA REFERENCE ET LE DETAIL rendu par le service ne sont
   * PAS traduits : ce sont des donnees, relues quand quelqu un conteste. */
  'Journal d’envoi': 'Send log',
  'Lecture du journal d’envoi…': 'Reading the send log…',
  'Journal d’envoi indisponible.': 'Send log unavailable.',
  'Envois enregistrés': 'Sends recorded',
  'Partis': 'Sent',
  'Parti': 'Sent',
  'Échecs': 'Failures',
  'Adresse ou campagne': 'Address or campaign',
  'Adresse ou campagne…': 'Address or campaign…',
  'Échecs seulement': 'Failures only',
  'Effacer le journal': 'Clear the log',
  'Rien ne correspond.': 'Nothing matches.',
  'Aucun envoi enregistré.': 'No send recorded.',
  'Genre': 'Kind',
  'Référence': 'Reference',
  'Destinataire': 'Recipient',
  'Résultat': 'Result',
  /* ⚠ LES DEUX FORMES EN ENTIER — voir tools/banc-pluriel-colle.js. */
  'ligne': 'row',
  'lignes': 'rows',
  ' entrée effacée.': ' entry cleared.',
  ' entrées effacées.': ' entries cleared.',
  /* ⚠⚠ LA PHRASE QUI DIT CE QU ON PERD, en entier. Effacer le journal n annule
     aucun envoi — il efface la PREUVE de ce qui est parti. Les deux moities
     comptent, et la seconde rassure autant que la premiere avertit. */
  'Cliquez « Confirmer ? » — le journal est effacé, et avec lui la preuve de ce qui est parti. Les envois eux-mêmes ne sont pas annulés.':
    'Click “Confirm?” — the log is cleared, and with it the proof of what went out. The sends themselves are not cancelled.',

  /* ── LA FENETRE ─────────────────────────────────────────────────────────── */
  'Journaux — Administration Sandriza': 'Logs — Sandriza Administration',
  'Journaux': 'Logs',
  'Votre rôle ne donne pas accès aux journaux.': 'Your role does not give access to the logs.',
  'La fenêtre principale n\'a pas répondu à temps.': 'The main window did not answer in time.',
  'Qui tient une fiche en ce moment (écran à part, en direct)':
    'Who is holding a record right now (separate screen, live)',

  /* ── LES HUIT ONGLETS ───────────────────────────────────────────────────── */
  'Recherche': 'Search',
  'Accès': 'Access',
  'Automatisations': 'Automations',
  'Impressions': 'Printing',
  'Accès aux liens': 'Link access',
  'Sans résultat': 'No result',
  'Erreurs des clients': 'Client errors',

  /* ── LA RECHERCHE INTER-JOURNAUX ────────────────────────────────────────── */
  'Rechercher dans TOUS les journaux (IP, nom, courriel, no de commande, imprimante…)':
    'Search ALL the logs (IP, name, email, order number, printer…)',
  'Rechercher': 'Search',
  '🔎 Rechercher': '🔎 Search',
  'Le terme est cherché dans tous les champs de chaque journal (accès, automatisations, impressions). Minimum 2 caractères.':
    'The term is searched in every field of each log (access, automations, printing). Minimum 2 characters.',
  'Tapez un terme puis « Rechercher ».': 'Type a term then « Search ».',
  'Recherche dans tous les journaux…': 'Searching all the logs…',
  'Accès comptables': 'Accountant access',
  'résultat(s) dans tous les journaux.': 'result(s) across all the logs.',
  'Échec de la recherche.': 'The search failed.',
  'Entrez au moins 2 caractères.': 'Enter at least 2 characters.',
  'Aucun résultat pour «': 'No result for «',
  'Ouvrir cet onglet': 'Open this tab',
  '⬇ Reçu': '⬇ Received',
  '⬆ Envoyé': '⬆ Sent',

  /* ── LE JOURNAL DES ACCES ───────────────────────────────────────────────── */
  '✓ Connexion': '✓ Sign-in',
  '✗ Échec': '✗ Failure',
  '⏻ Déconnexion': '⏻ Sign-out',
  'MFA échoué': 'MFA failed',
  '⏱ MFA expiré': '⏱ MFA expired',
  '⚙ Action': '⚙ Action',
  'Bloqué (géo)': 'Blocked (geo)',
  'Connexions auj.': 'Sign-ins today',
  'Échecs auj.': 'Failures today',
  'Échecs MFA': 'MFA failures',
  'Bloqués géo': 'Geo blocked',
  'IPs uniques': 'Unique IPs',
  ' · conservation 30 jours': ' · kept 30 days',
  /* ⚠ << Afficher / Masquer les stats >> sont PARTIES le 2026-09-17 (#119) : le
     bandeau passe par la pièce commune, qui porte ses propres intitulés
     (<< Masquer les totaux >>, traduits une seule fois dans le socle). Une
     traduction dont le texte n existe plus ne se voit pas — elle se contente
     d occuper la place et de faire croire que la fenêtre dit encore ça. */
  'Purger anciens': 'Purge old ones',
  'Exporter CSV': 'Export CSV',
  'Date': 'Date',
  'Type': 'Type',
  'Utilisateur': 'User',
  'Pays': 'Country',
  'Action': 'Action',
  'Date Type Utilisateur IP Pays Action': 'Date Type User IP Country Action',
  'Aucun journal.': 'No log.',
  '‹ Précédent': '‹ Previous',
  'Suivant ›': 'Next ›',

  /* ── LES AUTOMATISATIONS ────────────────────────────────────────────────── */
  'Livraison': 'Delivery',
  'Statistiques': 'Statistics',
  'Marketing': 'Marketing',
  'Mot de passe': 'Password',
  '↩ Retours': '↩ Returns',
  'Réseaux sociaux': 'Social networks',
  'Entretien': 'Maintenance',
  'Application': 'Application',
  'Automatisation': 'Automation',
  'Action / Détail': 'Action / Detail',
  'Date Automatisation Action / Détail': 'Date Automation Action / Detail',
  'Aucune action automatisée.': 'No automated action.',

  /* ── LES IMPRESSIONS ────────────────────────────────────────────────────── */
  'Agent (sans dialogue)': 'Agent (no dialog)',
  'Navigateur': 'Browser',
  'Bluetooth': 'Bluetooth',
  'documents imprimés': 'documents printed',
  'Tous les types': 'All the types',
  'Toutes les voies': 'All the routes',
  'Filtrer par type de document': 'Filter by document type',
  'Filtrer par voie d’impression': 'Filter by printing route',
  'Rétention 30 jours': 'Kept 30 days',
  'Appliquer la purge': 'Apply the purge',
  'Document': 'Document',
  'Qté': 'Qty',
  'Imprimante': 'Printer',
  'Par': 'By',
  'État': 'Status',
  'Date Type Document Qté Imprimante Par État': 'Date Type Document Qty Printer By Status',
  'Imprimé': 'Printed',
  'Échec': 'Failed',
  'Aucune impression ne correspond à ces filtres.': 'No print matches these filters.',
  'Aucune impression depuis 30 jours.': 'No print in the last 30 days.',

  /* ── LES SMS ────────────────────────────────────────────────────────────── */
  'Lecture des SMS…': 'Reading the texts…',
  'Échec : ': 'Failed: ',
  'Échec :': 'Failed:',
  /* ⚠ CETTE PHRASE DIT OU EST LE RESTE : ici on ne fait que LIRE. */
  'ℹ Les SMS reçus et envoyés (Twilio). Leur gestion complète (répondre, marquer lu, supprimer) reste dans Communications → Téléphonie .':
    'ℹ The texts received and sent (Twilio). Managing them fully (reply, mark read, delete) stays in Communications → Telephony .',
  'Les SMS reçus et envoyés (Twilio). Leur gestion complète (répondre, marquer lu, supprimer) reste dans ':
    'The texts received and sent (Twilio). Managing them fully (reply, mark read, delete) stays in ',
  'Communications → Téléphonie': 'Communications → Telephony',
  /* ⚠ Le signe vit dans son <span> : la source n ecrit que le mot. */
  'Actualiser': 'Refresh',
  '🔄 Actualiser': '🔄 Refresh',
  'message(s) 🔄 Actualiser': 'message(s) 🔄 Refresh',
  ' message(s)': ' message(s)',
  ' événement(s)': ' event(s)',
  'événement(s)': 'event(s)',
  'Sens': 'Direction',
  'De': 'From',
  'À': 'To',
  'Message': 'Message',
  'Date Sens De À Message': 'Date Direction From To Message',
  'Aucun SMS.': 'No text message.',

  /* ── LES ACCES AUX LIENS ────────────────────────────────────────────────── */
  'Installation': 'Installation',
  'Comptable': 'Accountant',
  'Courriel': 'Email',
  'Visite': 'Visit',
  'Refusé': 'Refused',
  'Ouvert': 'Opened',
  'Classeur ouvert': 'Workbook opened',
  'Créé': 'Created',
  'Révoqué': 'Revoked',
  'Téléchargé': 'Downloaded',
  'Courriel envoyé': 'Email sent',
  'Lecture du journal des accès…': 'Reading the access log…',
  'Tous les canaux': 'All the channels',
  'Quand': 'When',
  'Canal': 'Channel',
  'Événement': 'Event',
  'Lien': 'Link',
  'Détail': 'Detail',
  'Quand Canal Événement IP Lien Détail': 'When Channel Event IP Link Detail',
  'Aucun événement.': 'No event.',

  /* ── LES RECHERCHES SANS RESULTAT ───────────────────────────────────────── */
  'Terme cherché': 'Term searched',
  'Fois': 'Times',
  'Dernière fois': 'Last time',
  'Terme cherché Fois Dernière fois': 'Term searched Times Last time',
  'Aucune recherche sans résultat.': 'No search without a result.',
  'terme distinct': 'distinct term',
  'termes distincts': 'distinct terms',

  /* ══ LES ERREURS DES CLIENTS — DEUX PHRASES SANS RETOUR ════════════════════
   * ⚠⚠⚠ UN JOURNAL VIDE NE SE RECONSTRUIT PAS. C etait la seule trace, et les
   * compteurs ne se reconstituent pas. Les deux phrases qui le disent portent
   * tout le poids du geste. */
  'défaut distinct': 'distinct fault',
  'défauts distincts': 'distinct faults',
  'Tout marquer comme vu': 'Mark everything as seen',
  'Vider': 'Empty',
  'Confirmer — vider définitivement': 'Confirm — empty permanently',
  'Cliquez de nouveau pour vider — les compteurs ne se reconstituent pas.':
    'Click again to empty — the counters cannot be rebuilt.',
  'Erreur': 'Error',
  'Fichier': 'File',
  'Erreur Fichier Fois': 'Error File Times',
  'Où': 'Where',
  'Où Dernière fois': 'Where Last time',
  'chargement': 'loading',
  '⏳ promesse': '⏳ promise',
  'erreur': 'error',
  /* ⚠ LA MISE EN GARDE CONTRE UNE FAUSSE JOIE : la raccourcir ferait croire a
     un passe propre alors que le journal est simplement recent. */
  'Aucune erreur rapportée.': 'No error reported.',
  'C’est la bonne nouvelle — mais elle ne vaut que depuis la mise en place de ce journal.':
    'That is the good news — but it only holds since this log was put in place.',
  'Marquage…': 'Marking…',
  'erreur(s) marquée(s) comme vue(s).': 'error(s) marked as seen.',
  'Vidage…': 'Emptying…',
  'Journal vidé — ': 'Log emptied — ',
  'Journal vidé —': 'Log emptied —',
  'effacée(s).': 'cleared.',

  /* ── LES VERDICTS PARTAGES ──────────────────────────────────────────────── */
  'Purge…': 'Purging…',
  'Purge faite — ': 'Purge done — ',
  'Purge faite —': 'Purge done —',
  'conservée(s).': 'kept.',
  'Préparation du document…': 'Preparing the document…',
  'Document téléchargé depuis la fenêtre principale.':
    'Document downloaded from the main window.',
  'entrée': 'entry',
  'entrées': 'entries',

  /* ── LES MOTS SEULS (2026-09-13) ───────────────────────────────────────────
     ⚠ « SMS » est le même sigle dans les deux langues. */
  'SMS': 'SMS',
  'Page': 'Page',

  /* ── LES EN-TETES DE COLONNES, EN UN SEUL TEXTE (2026-09-18) ─────────────
     ⚠ Ils voyagent groupes parce que la page les ecrit groupes. Les couper en
     mots isoles donnerait des entrees comme << Date >> que d autres fenetres
     traduisent deja autrement, et c est ainsi qu un dictionnaire se met a se
     contredire d un ecran a l autre. */
  'Date Genre Référence': 'Date Type Reference',
  'Destinataire Résultat Détail': 'Recipient Result Detail',

  /* ── LE SINGULIER ET LE PLURIEL, CHACUN SON ENTREE ──────────────────────── */
  'entrée effacée.': 'entry deleted.',
  'entrées effacées.': 'entries deleted.',

  /* ── LES FRAGMENTS EN MINUSCULES (2026-09-13) ───────────────────────────── */
  '· conservation 30 jours': '· kept for 30 days',
  /* Accords selon le nombre (2026-09-29) — remplacent les « (s) ». */
  'résultat dans tous les journaux.': 'result across all the logs.',
  'résultats dans tous les journaux.': 'results across all the logs.',
  'message': 'message',
  'messages': 'messages',
  'événement': 'event',
  'événements': 'events',
  'non vu': 'unseen',
  'non vus': 'unseen',
  'erreur marquée comme vue.': 'error marked as seen.',
  'erreurs marquées comme vues.': 'errors marked as seen.',
  'effacée.': 'cleared.',
  'effacées.': 'cleared.',
  'conservée.': 'kept.',
  'conservées.': 'kept.',
  // Tuile des impressions et compte des recherches (2026-09-29)
  'travaux (30 j)': 'jobs (30 d)',
  ' fois': ' times',
  // Onglet « Appels » — journal des appels Twilio (2026-10-03)
  'Appels': 'Calls',
  'Répondu': 'Answered',
  'Sans réponse': 'No answer',
  'Occupé': 'Busy',
  'Échoué': 'Failed',
  'Annulé': 'Cancelled',
  'En cours': 'In progress',
  'Sonne': 'Ringing',
  'En attente': 'Queued',
  'Lecture des appels…': 'Loading calls…',
  'Les appels reçus et émis (Twilio) des 90 derniers jours. Rappeler ou écouter la messagerie se fait dans ': 'Calls received and made (Twilio) over the last 90 days. Calling back or listening to voicemail is done in ',
  'appel': 'call',
  'appels': 'calls',
  'manqué': 'missed',
  'manqués': 'missed',
  'liste coupée à 5 000 appels': 'list cut at 5,000 calls',
  'Issue': 'Outcome',
  'Durée': 'Duration',
  'Coût': 'Cost',
  'Aucun appel.': 'No calls.',
  '⬆ Émis': '⬆ Made',
  'renvoyé à ': 'forwarded to ',
  // Les textes ASSEMBLÉS que le banc lit tels qu'affichés (même forme que les SMS)
  'ℹ Les appels reçus et émis (Twilio) des 90 derniers jours. Rappeler ou écouter la messagerie se fait dans Communications → Téléphonie .':
    'ℹ Calls received and made (Twilio) over the last 90 days. Calling back or listening to voicemail is done in Communications → Telephony .',
  '· liste coupée à 5 000 appels': '· list cut at 5,000 calls',
  'Date Sens De À Issue Durée Coût': 'Date Direction From To Outcome Duration Cost',
  'renvoyé à': 'forwarded to',
  'Page précédente': 'Previous page',
  'Page suivante': 'Next page',
  // 2026-10-15 : confirmations en boîte à part.
  'Effacer le journal des envois': 'Clear the sending log',
  'Toutes les entrées du journal des envois seront effacées définitivement, et avec elles la preuve de ce qui a été expédié. Les courriels déjà envoyés ne sont pas annulés. Cette action est irréversible.': 'Every entry in the sending log will be permanently deleted, along with the record of what was sent. Emails already sent are not recalled. This action cannot be undone.',
  'Entrées': 'Entries',
  'Vider le journal des erreurs': 'Clear the error log',
  'Toutes les erreurs rapportées seront effacées pour l’ensemble des utilisateurs, ainsi que leurs compteurs, qui ne pourront pas être reconstitués. Cette action est irréversible.': 'All reported errors will be deleted for every user, along with their counters, which cannot be rebuilt. This action cannot be undone.',
  'Défauts distincts': 'Distinct faults',
  'Vider le journal': 'Clear the log',
  /* (2026-10-25, audit) Textes visibles qui restaient hors T(), et les genres reels du journal des liens. */
  'Verrous': 'Locks',
  'Page {0} sur {1}': 'Page {0} of {1}',
  'Infolettre': 'Newsletter',
  'poste': 'workstation',
  'pile disponible (survolez)': 'stack trace available (hover)',
  'ligne': 'line',
  'navigateur': 'browser',
  'Ouvert (comptable)': 'Opened (accountant)',
  'Classeur ouvert (comptable)': 'Workbook opened (accountant)',
  'Mot de passe refusé (comptable)': 'Password refused (accountant)',
  'Bloqué : trop d’essais': 'Blocked: too many attempts',
  'Mot de passe renouvelé': 'Password renewed',
  'Mot de passe refusé': 'Password refused',
  'Supprimé': 'Deleted',
  'Freiné : trop de demandes': 'Throttled: too many requests',
  'Expiré': 'Expired',
  'Relais refusé': 'Relay refused',
  // relooking (2026-12-03) : la phrase de chaque onglet
  'Chercher dans tous les journaux à la fois.': 'Search all logs at once.',
  'Les connexions à l’administration, réussies ou refusées, avec l’adresse et le pays.': 'Sign-ins to the administration, successful or refused, with address and country.',
  'Ce que les tâches automatiques ont fait, et quand.': 'What the automated tasks did, and when.',
  'Chaque courriel envoyé par la boutique, et ce qu’il est devenu.': 'Every email the store sent, and what became of it.',
  'Les documents imprimés : étiquettes, factures, bordereaux.': 'Printed documents: labels, invoices, slips.',
  'Les textos envoyés et reçus.': 'Text messages sent and received.',
  'Les appels reçus et passés.': 'Calls received and made.',
  'Qui a ouvert les liens partagés avec le comptable, et quand.': 'Who opened the links shared with the accountant, and when.',
  'Ce que les clients ont cherché dans la boutique sans rien trouver.': 'What customers searched for in the store without finding anything.',
  'Les erreurs survenues dans le navigateur des clients.': 'Errors that occurred in customers’ browsers.',
};
