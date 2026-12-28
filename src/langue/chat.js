'use strict';

/*
 * CHAT EN LIGNE — les deux langues
 * =============================================================================
 * ⚠⚠⚠ L ECHANGE EST UNE DONNEE. Les messages de la visiteuse, son nom, son
 * courriel, son telephone, les commentaires laisses apres une evaluation : tout
 * cela vient du site tel qu il a ete ecrit, et la reponse tapee ici PART A LA
 * VISITEUSE. Rien de tout cela ne passe par ce dictionnaire.
 *
 * ⚠⚠ SUPPRIMER UNE CONVERSATION EMPORTE TOUT L ECHANGE, et c est irreversible.
 * La phrase d armement le dit en toutes lettres ; sans elle on clique deux fois
 * sans savoir ce qu on perd.
 *
 * ⚠⚠ « PREFERE LE TELEPHONE » N EST PAS UN DETAIL D AFFICHAGE : c est la
 * visiteuse qui a demande qu on la rappelle plutot que de lui ecrire. Repondre
 * par le mauvais canal, c est ne pas repondre.
 *
 * ⚠ LA FENETRE NE REGLE RIEN : l assistant, ses reponses automatiques et ses
 * horaires vivent dans Configuration → Communications → Chat en ligne. Le
 * chemin de menu est traduit parce que le MENU l est ; il doit nommer les memes
 * entrees, sinon il envoie dans le vide.
 *
 * ⚠ L etat brut d une conversation (pending / open / closed) s affiche tel quel
 * dans la pastille et dans le verdict « marquée « … » » — c est deja le cas en
 * francais, et la traduction ne change pas ce qui est ECRIT.
 */

module.exports = {
  /* ⚠ Le nom de repli quand la personne n en a pas donne — trouve par
     banc-libelle-argument : il passait en argument a `esc()`. */
  'Tout sélectionner': 'Select all',
  'Visiteur': 'Visitor',
  /* ⚠ LES DEUX ALTERNATIVES EN ENTIER : le pluriel ne se fabrique pas en
     ajoutant une lettre. Voir `tools/banc-pluriel-colle.js`. */
  'conversation': 'conversation',
  'conversations': 'conversations',
  'message': 'message',
  'messages': 'messages',
  /* ── LA FENETRE ─────────────────────────────────────────────────────────── */
  'Chat en ligne — Administration Sandriza': 'Live chat — Sandriza Administration',
  'Chat en ligne': 'Live chat',
  'Chat indisponible': 'Chat unavailable',
  'Chargement… (les conversations se resynchronisent)':
    'Loading… (the conversations are resynchronising)',

  /* ── LES MOTIFS DE REFUS ────────────────────────────────────────────────── */
  'Votre rôle ne donne pas accès au chat.': 'Your role does not give access to the chat.',
  'Cette conversation n’existe plus.': 'This conversation no longer exists.',
  'Écrivez une réponse avant de l’envoyer.': 'Write a reply before sending it.',
  'État inconnu.': 'Unknown state.',

  /* ── LA BARRE ───────────────────────────────────────────────────────────── */
  'Conversations': 'Conversations',
  'Satisfaction': 'Satisfaction',
  /* ⚠ Le chemin doit nommer les MEMES entrees que le menu traduit. */
  'Réglages du chat et de l’assistant : ': 'Chat and assistant settings: ',
  'Réglages du chat et de l’assistant :': 'Chat and assistant settings:',
  'Configuration → Communications → Chat en ligne':
    'Configuration → Communications → Live chat',

  /* ── LA FILE ────────────────────────────────────────────────────────────── */
  'Toutes': 'All',
  'En attente': 'Pending',
  'Ouvertes': 'Open',
  'Fermées': 'Closed',
  'Rien ne correspond.': 'Nothing matches.',
  'Aucune conversation à traiter.': 'No conversation to handle.',
  ' en attente': ' pending',
  'rien en attente': 'nothing pending',

  /* ══ LA SATISFACTION ═══════════════════════════════════════════════════════ */
  'Évaluées': 'Rated',
  'Répartition des évaluations': 'Breakdown of the ratings',
  'des évaluations sont satisfaites': 'of the ratings are satisfied',
  'évaluations sur': 'ratings out of',
  'Satisfaites': 'Satisfied',
  'Insatisfaites': 'Unsatisfied',
  'Taux': 'Rate',
  'aucune évaluation': 'no rating',
  'des évaluations': 'of the ratings',
  'Commentaires laissés': 'Comments left',
  /* ⚠ Le commentaire lui-meme vient de la visiteuse : il ne se traduit pas. */
  'Aucun commentaire pour l’instant.': 'No comment yet.',

  /* ══ UNE CONVERSATION ══════════════════════════════════════════════════════
   * ⚠⚠ Le canal demande par la visiteuse : deux phrases entieres. */
  ' · préfère le téléphone': ' · prefers the phone',
  ' · préfère le courriel': ' · prefers email',
  '· préfère le téléphone': '· prefers the phone',
  '· préfère le courriel': '· prefers email',
  '· préfère': '· prefers',
  'Nom, courriel, téléphone': 'Name, email, phone',
  'Nom, courriel, téléphone…': 'Name, email, phone…',
  'Ouvrir la conversation': 'Open the conversation',
  'le téléphone': 'the phone',
  'le courriel': 'email',
  ' · ouverte le ': ' · opened on ',
  'hors ligne': 'offline',
  'Aucun message.': 'No message.',
  'vous': 'you',
  'assistant': 'assistant',
  'Votre réponse': 'Your reply',
  'Votre réponse…': 'Your reply…',
  'Envoyer la réponse': 'Send the reply',
  'Changer l’état de la conversation': 'Change the state of the conversation',
  'Changer l’état…': 'Change the state…',
  'Ouverte': 'Open',
  'Fermée': 'Closed',

  /* ══ LES VERDICTS ══════════════════════════════════════════════════════════
   * ⚠ Le nom de la visiteuse precede ou suit : seule la phrase se lit. */
  'Réponse envoyée à ': 'Reply sent to ',
  'Réponse envoyée à': 'Reply sent to',
  'Conversation de ': 'Conversation with ',
  'Conversation de': 'Conversation with',
  ' marquée « ': ' marked « ',
  'marquée «': 'marked «',
  ' supprimée.': ' deleted.',
  /* ⚠⚠ TOUT L ECHANGE SERA PERDU. Voir l en-tete. */
  'Cliquez « Confirmer ? » pour supprimer — tout l’échange sera perdu.':
    'Click « Confirm? » to delete — the whole exchange will be lost.',

  /* ── LES MOTS SEULS (2026-09-13) ─────────────────────────────────────────── */
  'Fermer': 'Close',

  /* ── LES FRAGMENTS EN MINUSCULES (2026-09-13) ───────────────────────────── */
  '· ouverte le': '· opened on',
  'en attente': 'waiting',

  /* ══ LES DEUX PIEDS ET LES DEUX EXPORTS (2026-09-24, #148) ═════════════════
     ⚠ DEUX ONGLETS, DEUX FICHIERS : une conversation et une evaluation ne
     partagent AUCUNE colonne. Les reunir donnerait deux moities de tableau
     vides l une sous l autre. */
  'un commentaire': 'one comment',
  'commentaires': 'comments',
  'La file des conversations': 'The conversation queue',
  'Les évaluations': 'The ratings',

  /* ── LES COLONNES DES FICHIERS ──────────────────────────────────────────── */
  /* ⚠ A l ecran, << hors ligne >> est une pastille qui n apparait QUE si c est
     vrai ; dans un tableur il faut la colonne dans les deux cas, sinon on ne
     peut pas filtrer sur son absence. D ou Oui/Non (declares au socle). */
  'Hors ligne': 'Offline',
  /* ⚠ La date d ouverture, en tete de colonne. Le libelle de l ecran est
     << · ouverte le >> avec son point median : c est un FRAGMENT de phrase, pas
     un titre de colonne. Deux usages, deux cles — les confondre donnerait un
     en-tete qui commence par un point. */
  'Ouverte le': 'Opened on',
  'Nom': 'Name',
  'Courriel': 'Email',
  'Téléphone': 'Phone',
  'État': 'Status',
  'Messages': 'Messages',
  /* ⚠ LE SCORE EST UN BOOLEEN, PAS UNE NOTE : on sort le mot que l ecran
     affiche, pas << true >>. */
  'Évaluation': 'Rating',
  'satisfait': 'satisfied',
  'insatisfait': 'unsatisfied',
  'Commentaire': 'Comment',
  'Le': 'On',
  // La refonte, comme l'Inventaire (2026-09-25).
  'Cliquer pour filtrer': 'Click to filter',
  'dans la file': 'in the queue',
  'attendent une réponse': 'awaiting a reply',
  'en cours': 'in progress',
  'terminées': 'finished',
  // 2026-10-15 : confirmations en boîte à part.
  'Supprimer la conversation': 'Delete conversation',
  'La conversation avec': 'The conversation with',
  'sera supprimée définitivement, avec l’ensemble de ses messages. Cette action est irréversible.': 'will be permanently deleted, along with all of its messages. This action cannot be undone.',
  /* (2026-10-19, lot M) */
  "Cette conversation a été fermée depuis un autre poste : elle n’a pas été rouverte.": "This conversation was closed from another workstation: it was not reopened.",
  "prise par": "taken by",
  'Conservation : 24 h ; jusqu’à 30 jours si la conversation attend une réponse (politique de confidentialité, § 8).': 'Retention: 24 h; up to 30 days if the conversation is awaiting a reply (privacy policy, § 8).',
  /* (2026-10-25, audit) Textes visibles qui restaient hors T(). */
  'Abandonner la réponse': 'Discard the reply',
  'La réponse tapée n’a pas été envoyée. Fermer la conversation l’abandonne.': 'The reply you typed has not been sent. Closing the conversation discards it.',
  // Gestes groupés (2026-10-29)
  "Fermer les conversations": "Close conversations",
  "Fermer {0} conversation": "Close {0} conversation",
  "Fermer {0} conversations": "Close {0} conversations",
  "Fermeture des conversations": "Closing conversations",
  "Suppression des conversations": "Deleting conversations",
  "Supprimer les conversations": "Delete conversations",
  "Supprimer {0} conversation": "Delete {0} conversation",
  "Supprimer {0} conversations": "Delete {0} conversations",
  "Supprimer": "Delete",
  "et {0} autres": "and {0} more",
  "{0} autre conversation sélectionnée est déjà fermée : elle ne change pas.": "{0} other selected conversation is already closed: it does not change.",
  "{0} autres conversations déjà fermées.": "{0} other conversations already closed.",
  "{0} conversation fermée.": "{0} conversation closed.",
  "{0} conversations fermées.": "{0} conversations closed.",
  "{0} conversation sera marquée « Fermée ».": "{0} conversation will be marked “Closed”.",
  "{0} conversations seront marquées « Fermée ».": "{0} conversations will be marked “Closed”.",
  "{0} conversation sera supprimée définitivement, avec l’ensemble de ses messages. Cette action est irréversible.": "{0} conversation will be permanently deleted, along with all its messages. This cannot be undone.",
  "{0} conversations seront supprimées définitivement, avec l’ensemble de leurs messages. Cette action est irréversible.": "{0} conversations will be permanently deleted, along with all their messages. This cannot be undone.",
  "{0} conversation supprimée.": "{0} conversation deleted.",
  "{0} conversations supprimées.": "{0} conversations deleted.",
  "{0} conversation sélectionnée": "{0} conversation selected",
  "{0} conversations sélectionnées": "{0} conversations selected",
  // Gestes groupés (2026-10-29)
  "Marquer fermées": "Mark as closed",
  "Conversation fermée par un autre utilisateur.": "Conversation closed by another user.",
};
