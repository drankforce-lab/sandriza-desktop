'use strict';

/*
 * LE DICTIONNAIRE DU SOCLE — ce que TOUTES les fenetres disent
 * =============================================================================
 * ⚠⚠ CES PHRASES SONT ECRITES UNE FOIS DANS `socle.js` ET PARAISSENT DANS LES
 * 99 FENETRES. Mesure du 2026-09-12 : 28 textes, 1 978 occurrences — presque un
 * quart des 8 241 textes a traduire, dans un seul fichier. Les recopier dans
 * chaque dictionnaire aurait voulu dire 99 copies de la meme phrase, et le jour
 * ou l une change, 98 mensonges.
 *
 * ⚠ UNE FENETRE PEUT QUAND MEME REDEFINIR UN DE CES TEXTES : son dictionnaire
 * est regarde EN PREMIER (voir `index.js`). Un cas particulier doit pouvoir
 * gagner sans qu on touche au partage.
 *
 * ⚠ CE QUI EST TRADUIT ICI EST DE L INTERFACE, PAS DES DONNEES. Les noms de
 * produits, les notes et les adresses restent tels qu ils ont ete saisis.
 */

module.exports = {
  /* ══ LES MOTS DE FORMULAIRE, ECRITS UNE FOIS (2026-09-13) ═════════════════
   * ⚠⚠ TROUVES PAR `banc-libelle-argument`, LE 36e BANC. Ils etaient passes en
   * ARGUMENT a la fonction qui fabrique le champ — `ch('f-ville', 'Ville')` —
   * donc colles a aucune balise, valeur d aucune propriete `label:`, et pour
   * cette raison invisibles aux deux bancs de langue qui existaient.
   * ⚠ ILS SONT ICI ET PAS DANS CHAQUE FENETRE parce qu ils paraissent dans
   * plusieurs : « Ville » est dans le fournisseur, l impot et les pages. Les
   * recopier, ce serait trois occasions de les faire diverger. */
  'Adresse': 'Address',
  'Ville': 'City',
  'Rue': 'Street',
  'Courriel': 'Email',
  'Confirmer': 'Confirm',
  'Paiement': 'Payment',
  'Personne-ressource': 'Contact person',
  'Couleur': 'Colour',
  'Taille': 'Size',
  'Marque': 'Brand',
  'Fournisseur': 'Supplier',
  'Imprimante': 'Printer',
  'Impression': 'Printing',

  /* ── L AGE D UN BROUILLON — LES QUATRE FORMES, EN ENTIER ─────────────────
     ⚠ Elles paraissent dans les DIX-NEUF fenetres qui gardent une saisie.
     ⚠ ET LES DEUX ALTERNATIVES SONT ECRITES : le pluriel ne se fabrique pas en
     ajoutant une lettre — c est la doctrine du depot, et elle etait enfreinte
     139 fois avant que `banc-pluriel-colle` ne la mesure. */
  'il y a {0} minute': '{0} minute ago',
  'il y a {0} minutes': '{0} minutes ago',
  'il y a {0} heure': '{0} hour ago',
  'il y a {0} heures': '{0} hours ago',
  /* ── LA BARRE DE TITRE ET LES BOUTONS DE FENETRE ────────────────────────── */
  '⤡ Réduire': '⤡ Restore',
  '⛶ Plein écran': '⛶ Full screen',
  'Revenir à la taille normale': 'Back to normal size',
  'Occuper toute la fenêtre': 'Fill the whole window',
  'Quitter le plein écran': 'Exit full screen',
  'Plein écran — toute la fenêtre': 'Full screen — the whole window',
  '⧉ Détacher': '⧉ Detach',
  '⚓ Ancrer': '⚓ Dock',
  /* ⚠⚠ ET LES MEMES MOTS SANS LEUR PICTOGRAMME, parce que la SOURCE les ecrit
     autrement : `b.textContent = '\\u29c9 Detacher'`. Le signe y est un
     ECHAPPEMENT, et le poseur ne decode que les lettres latines accentuees —
     un `\\u29c9` decode au hasard casserait des echappements techniques. La cle
     « ⧉ Detacher » (avec le vrai signe) ne correspondait donc a rien dans la
     source, pendant que le COMPTEUR, qui lit la page rendue, la voyait decidee.
     Mesure du 2026-09-12 : ce bouton restait en francais dans TOUTES les
     fenetres declarees traduites. */
  'Détacher': 'Detach',
  'Ancrer': 'Dock',
  'Ouvrir cet écran dans sa propre fenêtre': 'Open this screen in its own window',
  'Ramener cet écran dans la fenêtre principale': 'Bring this screen back into the main window',

  /* ── LES VERROUS DE MODIFICATION ────────────────────────────────────────── */
  /* ⚠ « un collègue » est le repli quand le serveur ne nomme personne : il se
     glisse DANS « En traitement par … », d ou la minuscule. */
  'un collègue': 'a colleague',
  // La pastille de verrou sur ses propres fiches (2026-10-25, audit : elle restait « Vous » en anglais).
  'Vous': 'You',
  'Vous tenez cette fiche en modification': 'You have this record open for editing',
  'En traitement par': 'Being edited by',

  /* ── CE QUE LE PONT REPOND QUAND IL NE PEUT PAS ─────────────────────────── */
  /* ⚠⚠ CE SONT LES PHRASES QUE L ON VOIT LE JOUR OU RIEN NE MARCHE. Les laisser
     en francais dans une application anglaise, c est laisser le francais
     exactement la ou quelqu un cherche de l aide. */
  'La fenêtre principale ne répond pas.': 'The main window is not answering.',
  'La fenêtre principale n’a pas répondu à temps.': 'The main window did not answer in time.',
  'Erreur inattendue (': 'Unexpected error (',
  'Erreur imprévue — réessayez ; si elle revient, transmettez ce code : ': 'Unexpected error — try again; if it persists, pass on this code: ',
  'Une mise à jour s’installe : cette opération est suspendue jusqu’au redémarrage de l’application.': 'An update is being installed: this operation is paused until the application restarts.',
  'Cette version de l’application ne connaît pas cette opération.':
    'This version of the application does not know this operation.',
  'L’opération a échoué.': 'The operation failed.',
  'L’administration n’est pas encore chargée dans la fenêtre principale.':
    'Administration is not loaded in the main window yet.',
  'Aucune session ouverte dans l’application. Connectez-vous dans la fenêtre principale.':
    'No session is open in the application. Sign in from the main window.',
  'Aucune session ouverte. Connectez-vous dans la fenêtre principale.':
    'No session is open. Sign in from the main window.',
  'Votre rôle ne donne pas accès à la configuration.':
    'Your role does not give access to configuration.',

  /* ── L ATTENTE ET LA CONFIRMATION ───────────────────────────────────────── */
  'Chargement en cours': 'Loading',
  /* ⚠ « Confirmer ? » est le SECOND clic d une action destructrice : le bouton
     se change en cette question. « Confirm? » garde la meme longueur, donc le
     bouton ne saute pas sous le doigt au moment ou l on vise. */
  'Confirmer ?': 'Confirm?',

  /* ── LA SAISIE EN COURS (le brouillon) ──────────────────────────────────── */
  'Repartir à neuf': 'Start over',
  'Reprendre': 'Resume',
  'Une saisie non terminée': 'An unfinished entry',
  'Garder': 'Keep',
  'Jeter': 'Discard',
  'Revenir': 'Go back',

  /* ── LES BOUTONS D UN FORMULAIRE, ET LE FIL D ETAPES ─────────────────── */
  'Précédent': 'Back',
  'Suivant': 'Next',
  'Annuler': 'Cancel',
  'Enregistrer': 'Save',
  'Aucun résultat.': 'No result.',
  'Remplissez ce champ pour continuer.': 'Fill in this field to continue.',
  /* ⚠ Ces trois-la encadrent un NOM D ETAPE : « Terminez l etape « X » pour
     continuer. » On garde les guillemets francais du gabarit, le nom vient du
     code de la fenetre. */
  'Terminez l’étape «': 'Finish the «',
  '» pour continuer.': '» step to continue.',
  'Il manque un renseignement à l’étape «': 'Something is missing in the «',

  /* ── LES REFUS QUI VIENNENT DU PONT (suite) ──────────────────────── */
  'Votre rôle ne donne pas accès à cette opération.': 'Your role does not give access to this operation.',
  'La fenêtre principale n’a pas répondu à temps. Réessayez ; si cela persiste, rechargez-la (Ctrl+R).':
    'The main window did not answer in time. Try again; if it persists, reload it (Ctrl+R).',
  'Cette fiche n’existe plus.': 'This record no longer exists.',
  'Le nom est obligatoire.': 'A name is required.',
  'Le dépôt de l’image a échoué. Rien n’a été enregistré.':
    'The image upload failed. Nothing was saved.',
  'Fiche ouverte par quelqu’un d’autre.': 'Record open by someone else.',
  'La photothèque n’a pas pu être chargée dans la fenêtre principale. Rechargez-la (Ctrl+R) ; si le message revient, la session du personnel a peut-être expiré — reconnectez-vous.':
    'The photo library could not be loaded in the main window. Reload it (Ctrl+R); if the message comes back, the staff session may have expired — sign in again.',

  /* ── LES VERROUS, VUS DEPUIS LA FENETRE ────────────────────────── */
  'Section verrouillée en modification par :': 'Section locked for editing by:',
  'quelqu’un d’autre': 'someone else',
  /* ⚠⚠ « VOUS » : LE MOT QU AUCUN BANC NE POUVAIT VOIR. Onze fenetres ecrivent
     `(v.par || 'vous')` — le nom de la personne qui tient le verrou, ou « vous »
     quand c est soi-meme. Sur la page anglaise, la banniere disait donc
     « Section locked for editing by: vous ». Ni le compteur ni le banc du
     residuel ne l attrapaient : le residuel ECARTE les chaines d UN SEUL MOT de
     la portion de script, parce qu elles ressemblent a des identifiants
     (`getElementById('corps')`). Mesure du 2026-09-13 : 223 mots distincts dans
     ce cas, 354 occurrences — mais la majorite SONT vraiment des identifiants,
     et un banc qui crie au loup cesse d etre lu. Celui-ci se corrige a la main,
     le discriminateur reste a ecrire.
     ⚠ « hors ligne » vit ici pour la meme raison : deux mots, mais sans accent. */
  'vous': 'you',
  'hors ligne': 'offline',
  'ouverte par ': 'open by ',
  'Consultation seulement — votre rôle ne permet pas d’enregistrer.':
    'View only — your role does not allow saving.',

  /* ── LA SAISIE EN COURS, EN ENTIER ──────────────────────────── */
  'Vous avez une saisie en cours': 'You have an entry in progress',
  'Conservée, elle vous sera proposée à la réouverture de cette fenêtre.':
    'If you keep it, it will be offered again when you reopen this window.',
  'Jetée, elle est perdue.': 'If you discard it, it is lost.',
  'Jeter la saisie': 'Discard the entry',
  'Revenir au formulaire': 'Back to the form',
  'Conserver le brouillon': 'Keep the draft',
  'a été laissée en cours': 'was left in progress',
  'a été laissé en cours': 'was left in progress',
  '. La reprendre, ou repartir à neuf ?': '. Resume it, or start over?',
  'Un brouillon disparaît de lui-même après': 'A draft disappears on its own after',
  'heures, et il est jeté dès que la fiche est enregistrée.':
    'hours, and it is discarded as soon as the record is saved.',
  'Cette saisie est trop volumineuse pour être gardée en brouillon (images). Enregistrez pour ne rien perdre.':
    'This entry is too large to keep as a draft (images). Save it so nothing is lost.',
  'Le brouillon n’a pas pu être conservé (stockage du poste plein).':
    'The draft could not be kept (this computer’s storage is full).',
  'Une saisie': 'An entry',

  /* ══ CE QUI N EST PAS ECRIT DANS `socle.js`, ET POURQUOI C EST QUAND MEME ICI
   * ⚠⚠⚠ UN ELARGISSEMENT DELIBERE, PAS UNE DERIVE. Tout ce qui precede est
   * ecrit une fois dans `socle.js`. Ce qui suit ne l est pas : chaque fenetre
   * ecrit ces mots dans son propre code. Mesure du 2026-09-12 :
   * « Enregistrement… » parait tel quel dans 12 fenetres, « Ouverture… » et
   * « Lecture… » dans 3, « Suppression… », « Impression… », « Envoi… »,
   * « Chargement… » dans 2. Les poser fenetre par fenetre, ce serait vingt
   * copies de la meme decision — exactement les « 98 mensonges » que l en-tete
   * de ce fichier refuse. La raison de mettre un texte ici n est donc pas
   * « il est ecrit dans socle.js », c est « il est ECRIT PARTOUT ».
   *
   * ⚠⚠ CE QUI N A PAS SA PLACE ICI : un mot dont la traduction DEPEND de
   * l ecran. « Retirer » se dit « Remove » quand on sort une ligne d une liste
   * et « Withdraw » quand on retire de l argent ; s il devait un jour se dire
   * autrement quelque part, cette fenetre-la ECRIT SA PROPRE ENTREE — son
   * dictionnaire est regarde en premier (voir `index.js`), le partage n a pas
   * besoin d etre touche. C est ce qui rend cet elargissement sans danger.
   *
   * ⚠ Les points de suspension sont ceux du francais typographique (…), un
   * seul caractere : une cle avec trois points ne correspondrait a rien. */

  /* ── CE QUI EST EN TRAIN DE SE FAIRE ─────────────────────────── */
  /* ⚠⚠ LE « sur » DE szCompte — « 100 sur 4 500 invitations ». Trouve le
     2026-09-13 : il n entre pas dans le lexique du banc du residuel (trois
     lettres, et le lexique commence a quatre), et le compteur ne lit pas le
     socle. Il paraissait donc dans SEPT listes, en francais sur la page
     anglaise, sans qu aucune mesure ne le dise. */
  ' sur ': ' of ',
  'Enregistrement…': 'Saving…',
  'Chargement…': 'Loading…',
  'Lecture…': 'Reading…',
  'Ouverture…': 'Opening…',
  'Envoi…': 'Sending…',
  'Impression…': 'Printing…',
  'Suppression…': 'Deleting…',
  'Création…': 'Creating…',
  'Publication…': 'Publishing…',

  /* ── LES GESTES ORDINAIRES D UNE LISTE ───────────────────────── */
  'Modifier': 'Edit',
  'Supprimer': 'Delete',
  '🗑 Supprimer': '🗑 Delete',
  'Retirer': 'Remove',
  'Restaurer': 'Restore',
  'Activer': 'Enable',
  'Désactiver': 'Disable',
  'Monter': 'Move up',
  'Descendre': 'Move down',
  'Ordre de tri': 'Sort order',
  'Nombre de lignes par page': 'Rows per page',
  'Afficher / masquer': 'Show / hide',

  /* ── LES DEUX FRAGMENTS LES PLUS RÉPANDUS DU PARC (2026-09-13) ─────────────
     ⚠⚠ Ils étaient dans les QUATRE-VINGT-DIX-HUIT fenêtres, et invisibles aux
     deux mesures : tout en minuscules, donc écartés par le filtre qui exige une
     majuscule ou une ponctuation pour reconnaître une phrase. À eux deux ils
     font 196 des 309 fragments relevés.
     ⚠ Le premier suit le nom d'un collègue et une date ; le second suit un
     nombre. Dans les deux cas ce qui précède est une DONNÉE — c'est pour ça
     qu'ils avaient été écrits collés, et c'est pour ça qu'on les traduit
     séparément plutôt que d'inventer une phrase à trous. */
  '· vous seriez en lecture seule': '· you would be read-only',
  'en file': 'queued',

  /* ── LE REPLI DES BANDEAUX DE TUILES (2026-09-14) ──────────────────────────
     ⚠ ILS SONT ICI, PAS DANS LES 26 DICTIONNAIRES DE FENÊTRES qui portent un
     bandeau. Le mécanisme est commun (voir `JS_TUILES` dans socle.js) ; deux
     phrases recopiées vingt-six fois auraient fini par diverger — c'est
     exactement comme ça que `.tuiles`, `.stats` et `.stat-grid` sont devenus
     trois noms pour le même objet.
     ⚠ « Totaux » et non « Statistiques » : ces tuiles additionnent (total
     remboursé, crédits émis, solde à honorer). « Stats » disait autre chose. */
  'Masquer les totaux': 'Hide the totals',
  'Afficher les totaux': 'Show the totals',
  /* ── L EXPORT, RAMENE AU SOCLE (2026-09-19) ──────────────────────────────
     ⚠⚠ CES PHRASES EXISTAIENT DEJA — dans le dictionnaire de catalogio, la
     fenetre qui savait exporter. Quand `szExporter` est descendu au socle,
     elles sont sorties EN FRANCAIS sur la page anglaise : `T()` appele depuis
     le socle consulte le dictionnaire DU SOCLE, jamais celui de la fenetre
     qui affiche la page. C est le banc des effets de langue qui l a dit —
     << leur traduction existe deja >>, et c etait vrai : ailleurs.
     ➡ UN VERBE QUI DESCEND AU SOCLE EMMENE SES MOTS AVEC LUI. */
  'Cette version de l’application ne sait pas encore écrire le fichier ici.':
    'This version of the application cannot write the file here yet.',
  'Fermez et relancez l’application : elle se met à jour au démarrage.':
    'Close and restart the application: it updates itself on startup.',
  'Rien à exporter.': 'Nothing to export.',
  /* ⚠ AU SOCLE, et pas dans une fenetre : ce libelle va paraitre dans le pied
     de CHAQUE liste. Une entree par fenetre serait 102 entrees a tenir
     d accord, et c est celle qu on oublie qui sortirait en francais. */
  ' Exporter': ' Export',
  /* ⚠ ET LA FORME AVEC SON PICTOGRAMME, parce que le banc de langue lit le
     bouton ASSEMBLE — le pictogramme vit dans son propre <span>, mais le texte
     visible est << ⬇ Exporter >> d un seul tenant. La cle sans pictogramme ne
     le couvre donc pas, et les dix ecrans a export la manquaient TOUS : le
     banc le disait deja sur retours, livre depuis le 2026-09-19.
     ⚠ Au socle et pas dans une fenetre, pour la meme raison que la ligne du
     dessus : dix entrees a tenir d accord, c est celle qu on oublie qui sort
     en francais sur la page anglaise. */
  '⬇ Exporter': '⬇ Export',
  /* ⚠ AU SOCLE eux aussi : << Oui >> / << Non >> deviennent des colonnes dans
     CHAQUE export (a l ecran ce sont des pastilles, dans un tableur ce sont des
     criteres de filtre), et << La page affichee >> sert a tout ecran pagine.
     Les tenir par fenetre, ce serait la meme paire recopiee vingt fois. */
  'Oui': 'Yes',
  'Non': 'No',
  'La page affichée': 'The page shown',
  'Écriture impossible :': 'Could not write:',
  'le dossier des exports': 'the exports folder',
  'Le fichier': 'The file',
  'enregistré :': 'saved:',
  '— dans': '— in',
  'Votre dossier ne répondait pas.': 'Your folder was not responding.',
  "Page précédente": "Previous page",
  "Page suivante": "Next page",
  "sur": "of",
  "page": "page",
  /* Le clic droit du socle (2026-10-13). */
  'Ouvrir': 'Open',
  'Plus d’actions': 'More actions',
  'À régler': 'To fix',
  // 2026-10-15 : la boite de confirmation commune (szConfirmer).
  'Confirmer l’action': 'Confirm the action',
  'Continuer': 'Continue',
  // 2026-10-19 : la saisie d'un NIP commune (szDemanderNip).
  'NIP de sécurité': 'Security PIN',
  'NIP': 'PIN',
  'Valider': 'Confirm',
  'Un NIP de': 'A PIN of',
  'à': 'to',
  'chiffres.': 'digits.',
  /* ── La file des générations (2026-10-18) ── */
  "Envoi des photos": "Sending the photos",
  "Générations": "Generations",
  "Interrompue": "Interrupted",
  "Posé sur la fiche": "Placed on the product",
  "Réduire": "Minimise",
  "Terminée": "Finished",
  "Échec": "Failed",
  "Étape": "Step",
  /* ── L’aperçu 3D par The New Black (2026-10-18) ── */
  "Aperçu 3D": "3D preview",
  "Compression": "Compression",
  "Conforme au devant : {d} % · au dos : {o} %": "Matches the front: {d}% · the back: {o}%",
  "Contrôle de conformité": "Conformity check",
  "Couleur fidèle": "True colour",
  "Dépôt (R2 et photothèque)": "Upload (R2 and photo library)",
  "Détourage et recalage des photos devant/dos": "Cut-out and alignment of the front/back photos",
  "En attente de votre confirmation": "Awaiting your confirmation",
  "Génération 3D chez The New Black": "3D generation at The New Black",
  "Le modèle ne correspond pas bien aux photos. Il sera posé sur la fiche tel quel, et visible en boutique.": "The model does not match the photos well. It will be placed on the product as is, and visible in the store.",
  "Le modèle sera retiré de la photothèque et rien ne sera posé sur la fiche. Le coût engagé chez The New Black n’est pas remboursé.": "The model will be removed from the photo library and nothing will be placed on the product. The cost committed at The New Black is not refunded.",
  "Projection des photos sur le modèle": "Projecting the photos onto the model",
  "Publier le modèle 3D": "Publish the 3D model",
  "Publier quand même": "Publish anyway",
  "Rejeter": "Reject",
  "Rejeter le modèle": "Reject the model",
  "Rejeter le modèle 3D": "Reject the 3D model",
  "Rejetée": "Rejected",
  "Téléchargement du modèle": "Downloading the model",
  "Relief inventé effacé sous les photos": "Invented relief erased under the photos",
  "relief inventé effacé à {r} %": "invented relief {r}% erased",
  // Gestes groupés (2026-10-29)
  "{0} élément sélectionné": "{0} item selected",
  "{0} éléments sélectionnés": "{0} items selected",
  "Tout décocher": "Clear selection",
  "Tout cocher sur cette page": "Select all on this page",
  "Sélectionner": "Select",
  "Actions sur la sélection": "Actions on the selection",
  "opération refusée": "operation refused",
  "Traitement": "Processing",
  "{0} sur {1} faits.": "{0} of {1} done.",
  "{0} n’a pas passé.": "{0} did not go through.",
  "{0} n’ont pas passé.": "{0} did not go through.",
  "bilan": "summary",
  "et {0} autres": "and {0} more",
  "Fermer": "Close",
  "Corriger": "Fix it",
  // Gestes groupés (2026-10-29)
  "Cochez des lignes pour agir sur plusieurs à la fois — Maj+clic coche une plage.": "Tick rows to act on several at once — Shift+click ticks a range.",
  // Contrôle des champs (2026-11-26)
  "Chiffres seulement.": "Digits only.",
  "Un nombre : chiffres et une virgule.": "A number: digits and one decimal point.",
  "Un numéro : chiffres, espaces, + ( ) -.": "A number: digits, spaces, + ( ) -.",
  "Lettres et chiffres seulement.": "Letters and digits only.",
  "Cette action n’est pas encore disponible dans l’application autonome.": "This action is not available in the standalone application yet.",
};
