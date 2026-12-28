'use strict';

/*
 * MON PROFIL — les deux langues
 * =============================================================================
 * ⚠⚠⚠ LES QUESTIONS DE SECURITE NE SE TRADUISENT PAS, ET LA RAISON EST LA MEME
 * QUE DANS `securite` : la liste vient du coeur, la question CHOISIE est ECRITE
 * dans le compte, et RELUE telle quelle le jour ou l on a perdu son mot de
 * passe. Une question traduite ici ne correspondrait plus a celle qui est
 * enregistree — compte irrecuperable, et rien ne le dirait avant ce jour-la.
 * Seul « — Choisir — », qui ne vaut rien, se traduit. ⚠ LES REPONSES non plus :
 * elles sont comparees caractere par caractere.
 *
 * ⚠⚠ CE QUE CETTE FENETRE NE DECIDE PAS, ET QU ELLE DIT DEUX FOIS : « Le mot de
 * passe actuel est vérifié PAR LE SERVEUR, pas par cette fenêtre », et
 * l indication de robustesse est « une indication, LE SERVEUR DECIDE ». Perdre
 * ces deux-la ferait croire a un refus local qu on pourrait contourner.
 *
 * ⚠⚠ SANS QUESTIONS DE SECURITE, LE COMPTE NE SE RECUPERE PAS PAR CETTE VOIE.
 * La phrase le dit en toutes lettres ; c est la seule chose qui donne envie de
 * les remplir avant d en avoir besoin.
 *
 * ⚠ Le nom, le courriel et le role du compte viennent du serveur.
 */

module.exports = {
  /* ── LA FENETRE ─────────────────────────────────────────────────────────── */
  'Mon profil — Administration Sandriza': 'My profile — Sandriza Administration',
  'Mon profil': 'My profile',

  /* ── LES MOTIFS DE REFUS ────────────────────────────────────────────────── */
  'Saisie invalide.': 'Invalid entry.',
  'Le serveur a refusé la modification.': 'The server refused the change.',
  /* (2026-10-25, audit) Apostrophe typographique, comme dans toutes les autres fenetres. */
  'La fenêtre principale n’a pas répondu à temps.': 'The main window did not answer in time.',

  /* ── LE COMPTE ──────────────────────────────────────────────────────────── */
  'Votre compte': 'Your account',
  /* ⚠ Le role VIENT DU SERVEUR : seule l etiquette se lit, jamais la valeur. */
  'Rôle': 'Role',
  'Dernière connexion': 'Last sign-in',

  /* ══ CE QUI PROTEGE LE COMPTE ══════════════════════════════════════════════ */
  'Ce qui protège votre compte': 'What protects your account',
  'Mot de passe': 'Password',
  /* ⚠ Le <b> coupe la phrase : la cle porte la balise, la forme rendue suit. */
  '<b>Mot de passe</b><span>Vérifié par le serveur à chaque connexion.</span>':
    '<b>Password</b><span>Checked by the server at every sign-in.</span>',
  'Mot de passe Vérifié par le serveur à chaque connexion.':
    'Password Checked by the server at every sign-in.',
  'Vérifié par le serveur à chaque connexion.': 'Checked by the server at every sign-in.',
  'Questions de sécurité': 'Security questions',
  /* ⚠⚠ SANS ELLES, LE COMPTE NE SE RECUPERE PAS PAR CETTE VOIE. */
  'Elles permettront de retrouver votre accès si vous perdez votre mot de passe.':
    'They will let you get your access back if you lose your password.',
  'Sans elles, votre compte ne pourra pas être récupéré par cette voie.':
    'Without them, your account cannot be recovered this way.',
  'À faire': 'To do',
  /* La pastille des questions : remplies, ou pas encore. */
  'Prêtes': 'Ready',
  'Absentes': 'Missing',

  /* ── LE CHANGEMENT DE MOT DE PASSE ──────────────────────────────────────── */
  'Changer le mot de passe': 'Change the password',
  /* ⚠⚠ CE N EST PAS CETTE FENETRE QUI VERIFIE.
     Le <b> coupe la phrase : la cle POSEE porte la balise, la forme RENDUE suit
     pour le banc residuel. */
  'Le mot de passe <b>actuel</b> est vérifié par le serveur, pas par cette fenêtre.':
    'The <b>current</b> password is checked by the server, not by this window.',
  'Le mot de passe actuel est vérifié par le serveur, pas par cette fenêtre.':
    'The current password is checked by the server, not by this window.',
  'Mot de passe actuel': 'Current password',
  'Nouveau mot de passe': 'New password',
  'Huit caractères au moins. Un mot de passe déjà utilisé sera refusé.':
    'Eight characters at least. A password already used will be refused.',
  'Masquer le mot de passe': 'Hide the password',
  'Afficher le mot de passe': 'Show the password',
  /* ⚠⚠ UNE INDICATION, PAS UN VERDICT. */
  'Indication de robustesse': 'Strength hint',
  'Court': 'Short',
  'Correct': 'Fair',
  'Bon': 'Good',
  'Excellent': 'Excellent',
  ' — indication, le serveur décide': ' — a hint; the server decides',
  '— indication, le serveur décide': '— a hint; the server decides',
  'Vérification…': 'Checking…',
  'Enregistrer le nouveau mot de passe': 'Save the new password',

  /* ══ LES QUESTIONS DE SECURITE ═════════════════════════════════════════════
   * ⚠⚠ Voir l en-tete : ni les questions ni les reponses ne passent par ici. */
  '— Choisir —': '— Choose —',
  'Question 1': 'Question 1',
  'Réponse 1': 'Answer 1',
  'Question 2': 'Question 2',
  'Réponse 2': 'Answer 2',
  'Enregistrer les questions': 'Save the questions',

  /* ── LES VERDICTS ───────────────────────────────────────────────────────── */
  'Mot de passe modifié.': 'Password changed.',
  'Questions de sécurité enregistrées.': 'Security questions saved.',

  /* ── LES MOTS SEULS (2026-09-13) ─────────────────────────────────────────── */
  'Courriel': 'Email',
  'Identifiant': 'Username',
  'Actif': 'Active',

  /* ── LES CLÉS D’IDENTIFICATION, UNE PAR POSTE (2026-10-19) ──────────────── */
  'Clés d’identification': 'Passkeys',
  'Une clé par poste ou par appareil — Windows Hello, téléphone ou clé de sécurité. Sur l’appareil où elle vit, elle remplace le mot de passe et le code.':
    'One passkey per computer or device — Windows Hello, phone or security key. On the device where it lives, it replaces the password and the code.',
  'Aucune clé pour le moment.': 'No passkey yet.',
  'Nom de la clé': 'Passkey name',
  'Enregistrer': 'Save',
  'Annuler': 'Cancel',
  'Clé': 'Passkey',
  'Ce poste': 'This computer',
  'Créée le ': 'Created ',
  'Créée le': 'Created',
  'dernière utilisation ': 'last used ',
  'Dernière utilisation': 'Last used',
  'jamais utilisée': 'never used',
  'Renommer': 'Rename',
  'Retirer': 'Remove',
  'Une clé s’ajoute à la vérification en deux étapes : demandez à un administrateur de l’activer pour votre compte.':
    'A passkey comes on top of two-step verification: ask an administrator to turn it on for your account.',
  'Ce poste ne propose pas de clé d’identification.': 'This computer does not offer passkeys.',
  'Ce poste a déjà une clé : vous pouvez en ajouter une autre, par exemple une clé de sécurité USB ou votre téléphone.':
    'This computer already has a passkey: you can add another one, for example a USB security key or your phone.',
  'Le nom de l’ordinateur est proposé ; vous pouvez le changer.': 'The computer’s name is suggested; you can change it.',
  'Ajouter une clé sur ce poste': 'Add a passkey on this computer',
  'En attente de la clé (Windows Hello, téléphone ou clé de sécurité)…': 'Waiting for the passkey (Windows Hello, phone or security key)…',
  'Clé d’identification ajoutée.': 'Passkey added.',
  'Clé renommée.': 'Passkey renamed.',
  'Retirer la clé d’identification': 'Remove passkey',
  'La clé': 'The passkey',
  'ne permettra plus d’entrer dans votre compte. Vos autres clés, votre mot de passe et votre code restent valides.':
    'will no longer sign in to your account. Your other passkeys, your password and your code remain valid.',
  'C’est votre dernière clé : vous entrerez avec le mot de passe et le code.': 'This is your last passkey: you will sign in with your password and code.',
  'Retirer la clé': 'Remove passkey',
  'Clé d’identification retirée.': 'Passkey removed.',
  'Aucune': 'None',
  'Ce poste en a une : vous entrez ici d’un seul geste.': 'This computer has one: you sign in here with a single gesture.',
  'Aucune sur ce poste — l’onglet Clés d’identification permet d’en ajouter une.': 'None on this computer — the Passkeys tab lets you add one.',
  'Ce geste n’est pas permis.': 'This action is not allowed.',

  /* ── SON PRENOM ET SON NOM (2026-11-28) ─────────────────────────────────── */
  'Prénom et nom': 'First and last name',
  'Ils vous nomment dans l’administration, au journal et dans les avis. Le <b>prénom</b> sert aussi à vous accueillir à la connexion.':
    'They name you in the administration, in the log and in notifications. Your <b>first name</b> is also used to greet you at sign-in.',
  'Prénom': 'First name',
  'Nom': 'Last name',
  'Le prénom est obligatoire.': 'First name is required.',
  'Le nom est obligatoire.': 'Last name is required.',
  'Enregistrer mon nom': 'Save my name',
  'Prénom et nom enregistrés.': 'First and last name saved.',

  /* ── CE POSTE (2026-12-27) ──────────────────────────────────────────────── */
  'Ces options valent pour cet ordinateur seulement, quel que soit le compte connecté.': 'These options apply to this computer only, whichever account is signed in.',
  'Les options de ce poste n’ont pas pu être lues.': 'This computer’s options could not be read.',
  'Démarrer avec Windows': 'Start with Windows',
  'L’application s’ouvre à l’ouverture de la session Windows.': 'The application opens when you sign in to Windows.',
  'Veille des commandes': 'Order watch',
  'Une icône près de l’horloge annonce les nouvelles commandes ; le bouton X garde l’application en veille.': 'An icon near the clock announces new orders; the X button keeps the application running in the background.',
  'Dossier des exports': 'Export folder',
  'Ouvrir': 'Open',
  'Changer…': 'Change…',
  'Dossier standard': 'Standard folder',
  'Enregistré sur ce poste.': 'Saved on this computer.',
  'Windows n’a pas accepté ce changement.': 'Windows did not accept this change.',
  'Dossier des exports changé.': 'Export folder changed.',
  'Impossible d’écrire dans ce dossier : il n’a pas été changé.': 'This folder cannot be written to: it was not changed.',
  'Le dossier n’a pas pu être changé.': 'The folder could not be changed.'
};
