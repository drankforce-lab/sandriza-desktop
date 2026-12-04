'use strict';

/*
 * MISE A JOUR — les deux langues
 * =============================================================================
 * ⚠⚠⚠ C EST L ECRAN QUI INTERROMPT LE TRAVAIL DE QUELQU UN. Chaque phrase y est
 * une promesse : « Votre travail en cours n’est pas touché tant que vous n’avez
 * pas décidé », « un compte à rebours de 30 secondes s’affichera avant le
 * redémarrage — le temps d’enregistrer ce qui est ouvert ». Une traduction qui
 * les affaiblit fait perdre du travail a quelqu un, et c est le seul ecran de
 * l application ou cela peut arriver.
 *
 * ⚠⚠ « PLUS TARD… » NE FERME PAS LA FENETRE : il ouvre le choix des heures, dans
 * le meme ecran. C etait le defaut du premier mecanisme — un « Plus tard » qui
 * ne menait a rien, aucune suite, aucune echeance. Les trois points de suspension
 * disent qu il y a une suite : ils restent.
 *
 * ⚠⚠ PENDANT LE DECOMPTE, IL N Y A PAS DE BOUTON POUR ANNULER, ET C EST VOULU :
 * le redemarrage est FORCE, le processus principal lance l installation a
 * l echeance. « Redémarrer maintenant » existe parce qu il fait vraiment quelque
 * chose — il n attend pas les trente secondes. N inventer aucun mot qui
 * laisserait croire qu on peut encore reculer.
 *
 * ⚠ Le NUMERO DE VERSION vient de la coquille : il ne se traduit pas.
 */

module.exports = {
  /* ── LA FENETRE ─────────────────────────────────────────────────────────── */
  'Mise à jour': 'Update',
  'Mise à jour disponible': 'Update available',
  /* ⚠ Le canal manque (coquille plus ancienne que cette fenetre) : on le DIT
     au lieu de laisser un bouton inerte. */
  'Ce poste ne sait pas planifier une mise à jour.':
    'This workstation cannot schedule an update.',

  /* ══ LA PROPOSITION ════════════════════════════════════════════════════════ */
  'Cette version est téléchargée et prête.': 'This version is downloaded and ready.',
  'L’installation redémarre l’application.': 'Installing restarts the application.',
  /* ⚠⚠⚠ LA PROMESSE : rien ne bouge tant qu on n a pas decide. */
  'Vous pouvez l’installer tout de suite, ou choisir un moment plus tard dans la journée. Votre travail en cours n’est pas touché tant que vous n’avez pas décidé.':
    'You can install it right away, or pick a later moment in the day. Your work in progress is not touched until you have decided.',

  /* ══ LE CHOIX DE L HEURE ═══════════════════════════════════════════════════
   * ⚠⚠ « Plus tard… » ouvre ce bloc ; il ne ferme pas la fenetre. */
  'Plus tard…': 'Later…',
  'Installer maintenant': 'Install now',
  'Choisissez dans combien de temps.': 'Choose how long from now.',
  'Installer dans': 'Install in',
  '2 heures': '2 hours',
  '4 heures': '4 hours',
  '8 heures': '8 hours',
  ' heures': ' hours',
  /* ⚠⚠⚠ LA SECONDE PROMESSE : trente secondes avant le redemarrage. */
  'À l’heure choisie, un compte à rebours de 30 secondes s’affichera avant le redémarrage — le temps d’enregistrer ce qui est ouvert.':
    'At the chosen time, a 30-second countdown will appear before the restart — time enough to save what is open.',

  /* ── LES VERDICTS ───────────────────────────────────────────────────────── */
  'Planification…': 'Scheduling…',
  'Installation…': 'Installing…',
  'Préparation de l’installation…': 'Preparing the installation…',
  'L’application redémarre…': 'The application is restarting…',
  'Planifié. La fenêtre se ferme.': 'Scheduled. The window is closing.',
  'Refusé (': 'Refused (',

  /* ══ LE DECOMPTE ═══════════════════════════════════════════════════════════
   * ⚠⚠ Aucun mot ne doit laisser croire qu on peut encore reculer. */
  'Redémarrage dans ': 'Restarting in ',
  'Redémarrage dans': 'Restarting in',
  ' seconde': ' second',
  ' secondes': ' seconds',
  'La version ': 'Version ',
  'La version': 'Version',
  ' s’installe.': ' is installing.',
  'Enregistrez ce qui est ouvert. L’application va redémarrer d’elle-même.':
    'Save what is open. The application will restart by itself.',
  /* ⚠ Celui-la fait vraiment quelque chose : il n attend pas les 30 secondes. */
  'Redémarrer maintenant': 'Restart now',
  'Redémarrage…': 'Restarting…',
  'modifications non enregistrées': 'unsaved changes',
  'Fenêtre ouverte : ': 'Open window: ',
  'Installation reportée': 'Installation postponed',
  'La mise à jour n’a pas été installée maintenant.': 'The update was not installed now.',
  'Pour ne rien perdre, elle ne s’installe que lorsque tout est fermé et enregistré.': 'So nothing is lost, it only installs once everything is closed and saved.',
  'Encore actif': 'Still active',
  'autre(s)': 'more',
  'Fermez ces fenêtres et enregistrez votre travail, puis réessayez. Sinon, elle s’installera d’elle-même à la fermeture de l’application, avant son prochain démarrage.': 'Close these windows and save your work, then try again. Otherwise it will install by itself when the application closes, before its next start.',
  'Fermer': 'Close',
  'Réessayer': 'Try again',
  "Au redémarrage": "At restart",
  "Installez-la maintenant, ou laissez-la s’installer au prochain redémarrage de l’application. Avant d’installer maintenant, l’application vérifie qu’aucune fenêtre n’est ouverte et que rien n’attend d’être enregistré.": "Install it now, or let it install the next time the application restarts. Before installing now, the application checks that no window is open and that nothing is waiting to be saved.",
  "Installation impossible pour l’instant": "Cannot install right now",
  "Des éléments sont encore ouverts.": "Some items are still open.",
  "Pour ne rien perdre, la mise à jour ne s’installe que lorsque tout est fermé et enregistré.": "So nothing is lost, the update only installs once everything is closed and saved.",
  "1. Enregistrer d’abord": "1. Save first",
  "Enregistrez et fermez les éléments ci-dessus, puis cliquez « Réessayer ».": "Save and close the items above, then click “Try again”.",
  "2. Fermer sans enregistrer": "2. Close without saving",
  "Tout se ferme et la mise à jour s’installe. Les modifications non enregistrées seront perdues.": "Everything closes and the update installs. Unsaved changes will be lost.",
  "Fermer sans enregistrer et installer": "Close without saving and install",
  "Fermer sans enregistrer ?": "Close without saving?",
  "Annuler": "Cancel",
  "Un instant…": "One moment…",
  "Vérification…": "Checking…",
  "Vérification des fenêtres et des enregistrements…": "Checking windows and unsaved work…",
  "Elle s’installera à la fermeture de l’application.": "It will install when the application closes.",
  "Installation refusée : des éléments sont encore ouverts.": "Installation refused: some items are still open.",
  /* ══ L INSTALLATION D UN CORRECTIF, AVEC SA BARRE (2026-12-04) ══ */
  "Vérification des fichiers activés": "Checking the activated files",
  "Mise à jour installée": "Update installed",
  "Vérification des fichiers de la mise à jour": "Checking the update files",
  "Attente des opérations en cours": "Waiting for operations in progress",
  "Fermeture des fenêtres": "Closing windows",
  "Redémarrage de l’application": "Restarting the application",
  "Finalisation de la mise à jour {0}": "Finishing update {0}",
  "Installation de la mise à jour {0}": "Installing update {0}",
  "Préparation…": "Preparing…",
  "Fichier {0} sur {1}": "File {0} of {1}",
  "Mise à jour {0} installée": "Update {0} installed",
  "Des données ne sont pas enregistrées": "Some data is not saved",
  "Enregistrez-les d’abord, ou installez sans les enregistrer.": "Save it first, or install without saving.",
  "Plus tard": "Later",
  "Installer sans enregistrer": "Install without saving",
  "Fichiers endommagés : installation annulée. Rien n’a été changé.": "Damaged files: installation cancelled. Nothing was changed.",
  /* ══ L ÉCHÉANCE DE 24 HEURES (2026-12-04) ══ */
  "La mise à jour {0} s’installe dans 30 secondes": "Update {0} installs in 30 seconds",
  "Elle est reportée depuis 24 heures. Enregistrez ce qui est ouvert.": "It has been postponed for 24 hours. Save what is open.",
  "La mise à jour {0} s’installera dans une heure": "Update {0} will install in one hour",
  "Une mise à jour ne peut pas être reportée plus de 24 heures.": "An update cannot be postponed for more than 24 hours.",
};
