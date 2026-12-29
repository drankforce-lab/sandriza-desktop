'use strict';

/*
 * PHOTOTHEQUE — les deux langues
 * =============================================================================
 * ⚠⚠⚠ TROIS PHRASES DE CET ECRAN PROTEGENT DES FICHES PRODUITS, et elles gardent
 * leur fermete en anglais :
 *   · « les photos attachees a un article sont GARDEES : retirer la photothèque
 *     ne doit jamais depouiller une fiche produit » ;
 *   · « les fiches produits gardent leurs images » (vidage complet) ;
 *   · « l article lie, lui, garde son image » (suppression d une photo).
 * Sans elles, on croit effacer une bibliotheque et l on vide une boutique.
 *
 * ⚠⚠ ET TROIS AUTRES PROTEGENT DES CREDITS PHOTOROOM : « chaque photo coute 1
 * credit », « l apercu est gratuit et filigrane », « des photos ont deja ete
 * facturees — les relancer entrainera de nouveaux frais ». Les affaiblir ferait
 * payer deux fois.
 *
 * ⚠⚠ ON NE TRADUIT QUE LES LIBELLES, JAMAIS LES CLES. `POSES_SC`, `DECORS_SC` et
 * `MODELES_SC` sont des couples `[cle, libelle]` : `34turn`, `powerstance`,
 * `factory`, `sophia` partent chez Photoroom, ou une liste FERMEE refuse ce
 * qu elle ne connait pas. Le commentaire de la source le dit deja : « c est
 * l ecran qui traduit, jamais la valeur envoyee ».
 *
 * ⚠ L ORDRE DES TROIS TRAITEMENTS EST IMPOSE, ET LA PHRASE QUI L EXPLIQUE EST LA
 * RAISON QU ON CHERCHERAIT AUTREMENT DANS LE RESULTAT : demander un mannequin
 * humain sur une photo brute donne un modele qui porte le DECOR autant que le
 * vetement.
 */

module.exports = {
  /* ⚠⚠ LES TROIS ETAPES DE L ASSISTANT, EN MINUSCULE — et c est ce qui les
     avait sauvees du releve, qui exige une majuscule initiale pour distinguer
     un libelle d une cle. Entre deux chevrons, la majuscule ne prouve rien :
     ce qui est ecrit la est lu. */
  'source': 'source',
  'choix': 'choice',
  'traitement': 'processing',
  /* ⚠⚠ LES DEUX FORMES EN ENTIER — voir tools/banc-pluriel-colle.js. */
  'Cabine': 'Fitting room', 'Originale': 'Original', 'Originales': 'Originals', 'Photo d’origine de :': 'Original photo of:', 'La fiche montre la version du Studio.': 'The product page shows the Studio version.',
  'photo': 'photo',
  'photos': 'photos',
  'affichées': 'shown',
  'isolées': 'unattached',
  'attachées': 'attached',
  'objet': 'object',
  'objets': 'objects',
  'orphelin': 'orphan',
  'orphelins': 'orphans',
  'lot': 'batch',
  'lots': 'batches',
  'photo lisible': 'readable photo',
  'photos lisibles': 'readable photos',
  'choisie': 'chosen',
  'choisies': 'chosen',
  'photo choisie': 'photo chosen',
  'photos choisies': 'photos chosen',
  'traitées': 'processed',
  'abandonnées': 'abandoned',
  /* ⚠ Le trou {0} porte le NOMBRE : la phrase est traduite en entier, le
     chiffre est pose dedans. Coller « et » + n + « autres » remettrait de
     l ordre des mots francais dans une phrase anglaise. */
  'et {0} autre…': 'and {0} more…',
  'et {0} autres…': 'and {0} more…',
  /* ⚠ L accord du VERBE suit le nombre lui aussi — « 1 photo has », « 3 photos
     have ». C est la meme faute que le « s » colle, sur le verbe. */
  'a': 'has',
  'ont': 'have',
  'pivotées': 'rotated',
  'importée': 'imported',
  'importées': 'imported',
  'photo importée': 'photo imported',
  'photos importées': 'photos imported',
  'déjà présentes': 'already there',
  'trop lourde': 'too large',
  'trop lourdes': 'too large',
  'retirées': 'removed',
  'refusées': 'refused',
  /* ── L EN-TETE ET LES REFUS ─────────────────────────────────────────────── */
  'Photos — Administration Sandriza': 'Photos — Sandriza Administration',
  'Photos': 'Photos',
  'Photothèque indisponible': 'Photo library unavailable',
  'Aucune réponse de la fenêtre principale pour cette opération.':
    'No answer from the main window for this operation.',
  'Elle a peut-être abouti quand même — rechargez la liste pour voir.':
    'It may have gone through anyway — reload the list to see.',
  '— un travail est déjà en cours dans cette fenêtre. Patientez,':
    '— a job is already running in this window. Wait,',
  'ou rechargez la liste s’il ne se termine pas.': 'or reload the list if it does not finish.',
  'Votre rôle ne donne pas accès à la photothèque.':
    'Your role does not give access to the photo library.',
  'Attacher une photo modifie une fiche produit — votre rôle ne le permet pas.':
    'Attaching a photo changes a product record — your role does not allow it.',
  "Délai dépassé.": "Timed out.",
  "Photothèque indisponible. Actualisez (Ctrl+R) ou reconnectez-vous.": "Photo library unavailable. Refresh (Ctrl+R) or sign in again.",
  'Cette photo n’existe plus.': 'This photo no longer exists.',
  'Cet article n’existe plus.': 'This item no longer exists.',
  'Aucune image lisible dans ce fichier.': 'No readable image in this file.',
  'Isolez d’abord le vêtement : un fond se pose derrière un détourage.':
    'Cut out the garment first: a background goes behind a cut-out.',
  'L’isolation a échoué.': 'The cut-out failed.',
  'Le fond n’a pas pu être appliqué.': 'The background could not be applied.',
  "Échec de l’opération. Réessayez.": "Operation failed. Try again.",
  'L’import a échoué.': 'The import failed.',
    'La détection de clé USB n’existe que dans l’application de bureau.':
    'USB stick detection only exists in the desktop application.',
  'L’enregistrement de fichier n’existe que dans l’application de bureau.':
    'Saving a file only exists in the desktop application.',
  '◉ Lecture seule': '◉ Read only',
  'Votre rôle permet de consulter la photothèque, pas de la modifier.':
    'Your role allows viewing the photo library, not changing it.',
  'Le plein écran n’existe que dans l’application.':
    'Full screen only exists in the application.',
  'Plein écran': 'Full screen',

  /* ── LA BARRE D OUTILS ET LES TRIS ──────────────────────────────────────── */
  '＋ Importer': '＋ Import',
  'Importer': 'Import',
  '⚙ Traitement en lot': '⚙ Batch processing',
  'Traitement en lot': 'Batch processing',
  '🎨 Studio virtuel': '🎨 Virtual Studio',
  'Studio virtuel': 'Virtual Studio',
  'Plus récentes': 'Most recent',
  'Par code': 'By code',
  'Par nom': 'By name',
  'Liées d’abord': 'Linked first',
  'Plus lourdes': 'Largest',
  'Dernier suivi': 'Last tracked',
  'Plus récentes d’abord': 'Most recent first',
  'Plus anciennes d’abord': 'Oldest first',
  'Plus lourdes d’abord': 'Largest first',

  /* ── LA LISTE ───────────────────────────────────────────────────────────── */
  'Lecture de la photothèque…': 'Reading the photo library…',
  'Aucune photo ne correspond à cette recherche.': 'No photo matches this search.',
  'Aucune photo. Déposez-en ci-dessus.': 'No photo. Drop some above.',
  'Aucune photo dans la photothèque.': 'No photo in the photo library.',
  'Code Nom': 'Code Name',
  'Article lié Poids État': 'Linked item Size Status',
  'Code': 'Code',
  'Nom': 'Name',
  'Article lié': 'Linked item',
  'Poids': 'Size',
  'État': 'Status',
  'Glissez-déposez vos photos ici': 'Drag and drop your photos here',
  '· ou « Clé USB »': '· or « USB stick »',
  'Sans nom': 'No name',
  'non rangée': 'not stored',
  'Poids rangé': 'Size tidied',
  'Avant compression': 'Before compression',
  'sans SKU': 'no SKU',

  /* ── LES TROIS TRAITEMENTS, ET L ORDRE QUI NE SE CONTOURNE PAS ──────────── */
  'Retirer le fond': 'Remove the background',
  'Isole le vêtement de son arrière-plan.': 'Cuts the garment out of its background.',
  'Isole le vêtement de son fond.': 'Cuts the garment out of its background.',
  'Retirer le mannequin': 'Remove the mannequin',
  'Retire le fond PUIS le mannequin. Le col et les manches sont reconstruits.':
    'Removes the background THEN the mannequin. The collar and sleeves are rebuilt.',
  'Ne garde que le vêtement, col et manches reconstruits.':
    'Keeps only the garment, collar and sleeves rebuilt.',
  'Mannequin humain': 'Human model',
  'Retire le fond, retire le mannequin, PUIS engendre une personne qui porte le vêtement.':
    'Removes the background, removes the mannequin, THEN generates a person wearing the garment.',
  'Mettre sur un mannequin': 'Put on a model',
  'Fait porter le vêtement par une personne engendrée.':
    'Has the garment worn by a generated person.',
  'Que faut-il en faire ?': 'What should be done with them?',
  /* ⚠⚠ CETTE PHRASE EST LA RAISON QU ON CHERCHERAIT SINON DANS LE RESULTAT. */
  'L’ordre est imposé, et c’est voulu.': 'The order is fixed, and that is on purpose.',
  'Demander un mannequin humain sur une photo brute donne un modèle qui porte le décor':
    'Asking for a human model on a raw photo gives a model wearing the scene',
  'autant que le vêtement. Le fond part d’abord, puis le mannequin, et seulement ensuite':
    'as much as the garment. The background goes first, then the mannequin, and only then',
  'la personne est engendrée.': 'is the person generated.',
  'Ce qui est déjà fait n’est pas refait : une étape déjà présente est sautée,':
    'What is already done is not redone: a step already present is skipped,',
  'et la raison est inscrite au suivi et au journal.':
    'and the reason is written to the tracker and the log.',
  'à traiter.': 'to process.',
  'Retrait du fond': 'Background removal',
  'Retrait du mannequin': 'Mannequin removal',
  'Mise sur un mannequin': 'Put on a model',
  'déjà à jour': 'already up to date',
  'déjà fait': 'already done',
  'déjà importée': 'already imported',
  'déjà présente': 'already there',
  'import refusé': 'import refused',
  'envoi au modèle': 'sent to the model',
  'détourage local': 'local cut-out',
  'Les deux derniers traitements engendrent une image :':
    'The last two jobs generate an image:',
  'l’original est conservé à côté.': 'the original is kept alongside.',

  /* ── LA MISE EN SCENE (les couples [cle, libelle]) ──────────────────────── */
  /* ⚠ `Zoé` est un PRENOM : il garde son accent dans les deux langues. Entree
     explicite pour que le banc du residuel sache que c est une DECISION. */
  'Zoé': 'Zoé',
  'Mise en scène': 'Staging',
  'Trois-quarts (met la coupe en valeur)': 'Three-quarter (shows off the cut)',
  'Debout, de face': 'Standing, front on',
  'Ajuste son vêtement': 'Adjusting clothing',
  'Main dans la poche': 'Hand in pocket',
  'Bras croisés': 'Crossed arms',
  'En marche': 'Walking',
  'Posture assurée': 'Confident stance',
  'Regard par-dessus l’épaule': 'Over the shoulder',
  'Tour sur soi': 'Spin',
  'Assise': 'Seated',
  'De dos': 'From behind',
  'Au hasard': 'Random',
  'Studio': 'Studio',
  'Rue': 'Street',
  'Bord de mer': 'Seaside',
  'Coucher de soleil': 'Sunset',
  'Forêt': 'Forest',
  'Chambre': 'Bedroom',
  'Bibliothèque': 'Library',
  'Montagne': 'Mountain',
  'Piscine': 'Pool',
  'Friche industrielle': 'Industrial wasteland',
  'Sourire naturel, regard vers l’objectif': 'Natural smile, looking at the lens',
  'Précisions (facultatif)': 'Notes (optional)',
  '+ Chaussures': '+ Shoes',
  '+ Bijoux': '+ Jewellery',
  '+ Sac à main': '+ Handbag',
  '+ Coiffure': '+ Hairstyle',
  '+ Lumière chaude': '+ Warm light',
  '+ Mon fond…': '+ My background…',

  /* ── CE QUI COUTE DES CREDITS ───────────────────────────────────────────── */
  /* ⚠⚠ PHRASES A CREDITS : elles existent pour qu on juge AVANT de payer, et
     pour qu on ne repaie pas ce qui est deja facture. */
  'Chaque photo coûte': 'Each photo costs',
  '1 crédit Photoroom. L’aperçu est gratuit et filigrané : de quoi juger avant':
    '1 Photoroom credit. The preview is free and watermarked: enough to judge before',
  'de payer.': 'paying.',
  '👁 Voir un aperçu': '👁 See a preview',
  '👁 Aperçu du retrait': '👁 Removal preview',
  'Lancer le retrait sur': 'Start the removal on',
  'Lancer sur': 'Start on',
  'Lancer le traitement': 'Start the job',
  'Des photos ont déjà été facturées': 'Some photos have already been billed',
  'déjà coûté un crédit Photoroom. Les relancer': 'already cost a Photoroom credit. Running them again',
  'entraînera de nouveaux frais.': 'will incur new charges.',
  'Continuer et payer': 'Continue and pay',
  'Traitement annulé : rien n’a été refait ni facturé.':
    'Job cancelled: nothing was redone or billed.',
  'Aperçu de la mise en scène': 'Staging preview',
  'Aperçu du retrait de mannequin': 'Mannequin removal preview',
  'gratuit · filigrané · aucun crédit réel': 'free · watermarked · no real credit',
  'Pour la version': 'For the',
  'définitive sans filigrane, lancez le traitement : il consomme alors un crédit':
    'final version without a watermark, start the job: it then uses one credit',
  'Clé Photoroom absente': 'Photoroom key missing',
  'Aperçu de': 'Preview of',
  'Aperçu prêt.': 'Preview ready.',
  'Vérification des crédits…': 'Checking credits…',

  /* ── LES LOTS D IMPORT ──────────────────────────────────────────────────── */
  /* ⚠⚠⚠ « LES PHOTOS ATTACHEES SONT GARDEES » EST LA PHRASE QUI EMPECHE DE
     DEPOUILLER UNE BOUTIQUE EN VIDANT UNE BIBLIOTHEQUE. */
  'Historique des lots importés': 'History of imported batches',
  'Lots importés': 'Imported batches',
  'Lecture des lots…': 'Reading batches…',
  'Aucune photo : il n’y a pas encore de lot': 'No photo: there is no batch yet',
  'Lot Entré Photos': 'Batch In Photos',
  'Traitées Attachées Poids': 'Processed Attached Size',
  'Tout cocher': 'Tick all',
  'Tout décocher': 'Untick all',
  'Tout choisir': 'Choose all',
  'Supprimer le lot': 'Delete the batch',
  'photo(s) non attachées seront retirées.': 'unattached photo(s) will be removed.',
  'attachées à un article sont GARDÉES :': 'attached to an item are KEPT:',
  'retirer la photothèque ne doit jamais dépouiller une fiche produit.':
    'clearing the photo library must never strip a product record.',
  'Un lot est un import.': 'A batch is one import.',
  'Le retirer défait cet import d’un geste.': 'Removing it undoes that import in one go.',
  'photo(s) cochée(s)': 'ticked photo(s)',
  '— le lot en compte': '— the batch holds',
  '; augmentez « photos par page » pour toutes les voir.':
    '; raise « photos per page » to see them all.',
  'Aucune photo de ce lot sur cette page — augmentez « photos par page ».':
    'No photo from this batch on this page — raise « photos per page ».',
  'Suppression du lot…': 'Deleting the batch…',
  'photo(s) retirée(s)': 'photo(s) removed',
  'gardée(s) car attachée(s) à un article': 'kept because attached to an item',
  'en échec': 'failed',
  'Nom du lot': 'Batch name',
  /* ⚠ L EXEMPLE DU NOM DE LOT SUIT LA LANGUE DU POSTE. Un nom de lot ne sort
     pas de l administration — au contraire de l exemple d un badge ou d un
     bandeau, qui montre ce que la CLIENTE lira et reste donc en francais (voir
     src/langue/promotions.js). ⚠⚠ Ce texte est reste francais sur la page
     anglaise jusqu au 2026-09-13 : aucun banc ne le voyait, parce que le mot
     « printemps » n entrait dans le lexique qu avec le dictionnaire des offres.
     Le lexique grossit a chaque fenetre traduite, et il decouvre alors des
     oublis anciens — ce n est pas une regression, c est une vue plus large. */
  'ex. Collection printemps': 'e.g. Spring collection',
  'Les photos importées seront nommées « Nom 01 », « Nom 02 »…':
    'Imported photos will be named « Name 01 », « Name 02 »…',
  'Laissé vide, on garde le nom d’origine.': 'Left empty, the original name is kept.',

  /* ── LE SUIVI ET L ESPACE R2 ────────────────────────────────────────────── */
  'Avant le suivi des lots': 'Before batch tracking',
  'Les lots arrivent sans leurs compteurs (champs reçus :':
    'Batches arrive without their counters (fields received:',
  'Les lots arrivent sans leurs compteurs.': 'Batches arrive without their counters.',
  'Champs reçus :': 'Fields received:',
  'Module du site :': 'Site module:',
  '(non annoncée)': '(not announced)',
  '). Rechargez avec': '). Reload with',
  '« Affichage ▸ Recharger (vider le cache) » ; si cela persiste,':
    '« View ▸ Reload (clear cache) »; if it persists,',
  'transmettez-moi cette ligne.': 'send me this line.',
  'Rechargez avec « Affichage ▸ Recharger (vider le cache) ». Si cela':
    'Reload with « View ▸ Reload (clear cache) ». If it',
  'persiste, transmettez ces deux lignes.': 'persists, send these two lines.',
  'mesurer l’espace R2': 'measure the R2 space',
  'espace R2 :': 'R2 space:',
  'mesure de l’espace R2…': 'measuring the R2 space…',
  'R2 : au moins': 'R2: at least',
  ', dont': ', of which',
  'objet(s) ne sont cités par aucune photo :': 'object(s) are referenced by no photo:',
  'payés pour rien. Le passage de nuit les retire.':
    'paid for nothing. The nightly pass removes them.',
  'Confirmer — vider les': 'Confirm — clear the',
  'Tout vider': 'Clear everything',

  /* ── L IMPORT ───────────────────────────────────────────────────────────── */
  'Lecture des sources…': 'Reading sources…',
  'D’où viennent les photos ?': 'Where do the photos come from?',
  'Photos déjà importées': 'Photos already imported',
  'dans la photothèque': 'in the photo library',
  'Lecture des clés branchées…': 'Reading connected drives…',
  'Aucune clé ou carte mémoire branchée avec des photos.':
    'No connected stick or memory card with photos.',
  'Chargement des aperçus…': 'Loading previews…',
  "Lecture seule, sans importation": "Read-only, no import",
  'tant que vous n’avez pas choisi.': 'until you have chosen.',
  'Cette source ne contient aucune photo lisible.': 'This source holds no readable photo.',
  'Choisissez au moins une photo.': 'Choose at least one photo.',
  'Choisissez une source.': 'Choose a source.',
  'Import en cours': 'Import running',
  '0 % Préparation…': '0 % Preparing…',
  'Préparation de l’import…': 'Preparing the import…',
  'Import du': 'Importing',
  'Import ·': 'Import ·',
  'Import interrompu': 'Import interrupted',
  'Import terminé': 'Import finished',
  'déjà là ·': 'already there ·',
  'Aucune image dans ce dépôt (JPG, PNG ou WebP).':
    'No image in this drop (JPG, PNG or WebP).',
  'Annulation… la tâche en cours se termine, les suivantes sont abandonnées.':
    'Cancelling… the current task finishes, the following ones are dropped.',
  "Annulation après la tâche en cours.": "Cancelling after the current task.",
  '← Retour': '← Back',
  'Continuer →': 'Continue →',
  'depuis la clé': 'from the drive',
  'Détection de clé USB': 'USB stick detection',
  'Recherche de clés USB…': 'Looking for USB sticks…',
  'Aucune photo trouvée sur une clé USB.': 'No photo found on a USB stick.',

  /* ── UNE PHOTO : RENOMMER, ISOLER, ATTACHER, RETIRER ────────────────────── */
  'Cliquez encore pour supprimer': 'Click again to delete',
  'Cette photo n’a pas atteint le stockage.': 'This photo did not reach storage.',
  'Elle reste ouverte dans la fenêtre principale ; réessayez l’import.':
    'It stays open in the main window; try the import again.',
  'Confirmer le retrait ?': 'Confirm removal?',
  '✕ Retirer de la médiathèque': '✕ Remove from the media library',
  '⤓ Enregistrer le fichier': '⤓ Save the file',
  '✂ Isoler le vêtement': '✂ Cut out the garment',
  '⟳ Pivoter': '⟳ Rotate',
  'Annuler l’attache': 'Undo the attachment',
  'Attacher à un article': 'Attach to an item',
  'Lecture du catalogue…': 'Reading the catalogue…',
  'Aucun article ne correspond.': 'No item matches.',
  '— précisez la recherche pour voir les autres.': '— narrow the search to see the others.',
  'Isolation du vêtement… (quelques secondes)': 'Cutting out the garment… (a few seconds)',
  'Cette photo était déjà isolée.': 'This photo was already cut out.',
  'Vêtement isolé LOCALEMENT — le modèle n’a pas répondu':
    'Garment cut out LOCALLY — the model did not answer',
  '. Le résultat est moins net.': '. The result is less clean.',
  'Vêtement isolé par le modèle. Choisissez un fond.':
    'Garment cut out by the model. Choose a background.',
  'Application du fond…': 'Applying the background…',
  'Fond appliqué.': 'Background applied.',
  'Attache et téléversement…': 'Attaching and uploading…',
  'attachée à': 'attached to',
  'Le nom ne peut pas être vide.': 'The name cannot be empty.',
  'Photo renommée.': 'Photo renamed.',
  /* ⚠⚠ « L ARTICLE LIE GARDE SON IMAGE » : sans cette phrase, on n ose plus rien
     supprimer — ou l on supprime en croyant casser une fiche. */
  'Cliquez encore sur la corbeille pour supprimer — l’article lié, lui, garde son image.':
    'Click the bin again to delete — the linked item keeps its image.',
  'Photo retirée de la photothèque.': 'Photo removed from the photo library.',
  'Cliquez encore pour supprimer les': 'Click again to delete the',
  'photo(s) cochée(s).': 'ticked photo(s).',
  'Les articles liés gardent leur image.': 'Linked items keep their image.',
  'Suppression de': 'Deleting',
  'Suppression ·': 'Deletion ·',
  'Suppression interrompue': 'Deletion interrupted',
  'Suppression terminée': 'Deletion finished',

  /* ── LE VIDAGE COMPLET ──────────────────────────────────────────────────── */
  'Vidage de la photothèque': 'Clearing the photo library',
  'Lecture de ce qu’il y a à retirer…': 'Reading what there is to remove…',
  'La photothèque est déjà vide.': 'The photo library is already empty.',
  'Vidage ·': 'Clearing ·',
  'Vidage interrompu': 'Clearing interrupted',
  'Vidage terminé': 'Clearing finished',
  '. Les fiches produits gardent leurs images.': '. Product records keep their images.',
  'refusée(s) par le nuage.': 'refused by the cloud.',
  'Photothèque vidée — les fiches produits gardent leurs images.':
    'Photo library cleared — product records keep their images.',
  'photo(s) rangée(s) : une seule image conservée par photo.':
    'photo(s) tidied: a single image kept per photo.',

  /* ── LA ROTATION ────────────────────────────────────────────────────────── */
  'Rotation de': 'Rotating',
  'Rotation ·': 'Rotation ·',
  'Rotation interrompue': 'Rotation interrupted',
  'Rotation terminée': 'Rotation finished',
  'traitement(s) à refaire': 'job(s) to redo',
  'traitements écartés': 'jobs set aside',
  'à refaire': 'to redo',

  /* ── LE STUDIO ──────────────────────────────────────────────────────────── */
  "Mise à jour de l’application requise.": "Application update required.",
  'Ouverture du Studio impossible.': 'Could not open the Studio.',
  'Confirmer — supprimer': 'Confirm — delete',
  /* ══ LES CLES TELLES QUE LA *SOURCE* LES ECRIT ══════════════════════════════
   * ⚠⚠ ET ICI UNE TROISIEME FORME, apres le pictogramme dans son <span> et la
   * phrase coupee par un <strong> : L ESPACE INSECABLE. La source ecrit
   * `D’où viennent les photos&nbsp;?` — la typographie francaise colle une
   * espace insecable avant le point d interrogation. Le texte RENDU montre une
   * espace ordinaire ; la cle du POSEUR doit porter le `&nbsp;`.
   * ⚠ Sans elle, la cle longue ne correspond a rien et les cles COURTES qu elle
   * contient se posent : « Ce qui est already done n’est pas refait… ».
   * ══════════════════════════════════════════════════════════════════════════ */
  'D’où viennent les photos&nbsp;?': 'Where do the photos come from&nbsp;?',
  'Que faut-il en faire&nbsp;?': 'What should be done with them&nbsp;?',
  '<b>Ce qui est déjà fait n’est pas refait</b> : une étape déjà présente est sautée, ':
    '<b>What is already done is not redone</b>: a step already present is skipped, ',
  'Les deux derniers traitements <strong>engendrent</strong> une image&nbsp;: ':
    'The last two jobs <strong>generate</strong> an image&nbsp;: ',
  'R2 : <b>au moins ': 'R2: <b>at least ',

  /* ── CE QUE LE PICTOGRAMME SEPARE DE SON TEXTE ──────────────────────────── */
  'Voir un aperçu': 'See a preview',
  'Aperçu du retrait': 'Removal preview',
  'Isoler le vêtement': 'Cut out the garment',
  'Préparation…': 'Preparing…',

  /* ── LES EN-TETES DE TABLEAU, UN PAR CELLULE ────────────────────────────── */
  'Entré': 'In',
  'Traitées': 'Processed',
  'Attachées': 'Attached',

  /* ── LA LONGUE TRAINE : LES MOTS SEULS ─────────────────────────────────────
     ⚠⚠ Le compteur ne les voit PAS (`chainesProse` ecarte les chaines d un seul
     mot). Ce sont des pastilles d etat, des cellules et des bouts de compte
     rendu — « 3 photo(s) importée », « 2 traitée », « 1 en échec ». */
  'affichée': 'shown',
  'isolée': 'cut out',
  'détourée': 'cut out',
  'attachée': 'attached',
  'importée': 'imported',
  'retirée': 'removed',
  'refusée': 'refused',
  'pivotée': 'rotated',
  'abandonnée': 'abandoned',
  'traitée': 'processed',
  'sautée': 'skipped',
  'rangée': 'tidied',
  'rangés': 'tidied',
  'terminé': 'finished',
  'Terminé': 'Finished',
  'échec': 'failure',
  'Opération': 'Operation',
  'Sélectionner': 'Select',
  'Détourer': 'Cut out',
  'Détourage': 'Cut-out',
  'Décor': 'Scene',
  'Aperçu': 'Preview',
  'modèle': 'model',
  'dépôt': 'drop',
  'photothèque': 'photo library',
  'Clé': 'Drive',
  'clé': 'drive',
  /* ⚠ « retirée(s), » EN ENTIER, et la raison merite d etre ecrite : le poseur
     refuse depuis le 2026-09-12 d envelopper un mot SUIVI D UNE PARENTHESE —
     c est ce qui empeche `new ${T("Date")}()`. Ici la parenthese est celle du
     pluriel francais, pas un appel : la cle courte est donc ecartee a juste
     titre, et il faut la forme complete. Un garde utile a toujours un cas ou il
     gene ; on lui donne ce qu il demande plutot que de le desarmer. */
  'retirée(s), ': 'removed, ',

  /* ══ CE QUE LE FAUX COMMENTAIRE CACHAIT (2026-09-13) ════════════════════════
   * ⚠⚠ CETTE FENETRE PORTE DEUX `e.accept = 'image/*'`, et chacun ouvrait un
   * commentaire FANTOME qui courait jusqu au prochain `*​/` du fichier. Le
   * poseur, le banc du residuel et `banc-langue-sur-code` etaient aveugles sur
   * toute la longueur — d ou les sept verdicts de la fin de fichier (2695-2725)
   * qui restaient en francais alors que la fenetre etait declaree traduite.
   * ⚠ Et TROIS MOITIES DE PHRASE, la faute la plus couteuse du chantier parce
   * qu elle produit des phrases MIXTES, justes nulle part : « Choose all sur
   * cette page », « See a preview filigrane et gratuit », « Cut out le
   * vetement ». La cle courte existait et se posait ; la longue n a jamais
   * correspondu. On ecrit la phrase ENTIERE. */
  'Tout choisir sur cette page': 'Select all on this page',
  'Voir un aperçu filigrané et gratuit avec ces réglages':
    'See a free watermarked preview with these settings',
  'Détourer le vêtement': 'Cut out the garment',
  'Mise en scène guidée : mannequin virtuel, fantôme habillé, produit à plat':
    'Guided staging: virtual model, ghost mannequin, flat lay',

  /* ── LES INFOBULLES ET LES ATTRIBUTS DU SCRIPT ─────────────────────────────
     ⚠ Trois d entre elles disent que l apercu est GRATUIT et FILIGRANE : c est
     la seule chose qui distingue un essai d un traitement facture. */
  'Choisir une source, sélectionner les photos, puis les traiter':
    'Choose a source, select the photos, then process them',
  'Revoir le compte rendu du dernier traitement': 'Review the last run’s report',
  'Voir le rendu filigrané, gratuit': 'See the watermarked render, free',
  'Voir le retrait du mannequin, filigrané et gratuit, avant de payer':
    'See the mannequin removal, watermarked and free, before paying',
  'Nombre de photos par page': 'Photos per page',
  'Pivoter d’un quart de tour vers la droite': 'Rotate a quarter turn clockwise',
  'Pivoter d’un quart de tour': 'Rotate a quarter turn',
  'Voir l’aperçu': 'View preview',
  'Photo précédente': 'Previous photo',
  'Photo suivante': 'Next photo',
  'Nouveau nom de la photo': 'New photo name',
  'Cliquez pour renommer': 'Click to rename',
  'Renommer cette photo': 'Rename this photo',
  'Renommer': 'Rename',
  'Fermer le panneau': 'Close the panel',
  'Chercher un article (nom ou SKU)': 'Search an item (name or SKU)',
  'Chercher un article (nom ou SKU)…': 'Search an item (name or SKU)…',

  /* ── LES VERDICTS DE LA FIN DE FICHIER ─────────────────────────────────── */
  'Ce fond est trop lourd (25 Mo maximum).': 'This background is too large (25 MB maximum).',
  'Fond illisible.': 'Unreadable background.',
  'Enregistrement…': 'Saving…',
  'Enregistré dans le dossier des exports (': 'Saved to the exports folder (',
  'Retrait…': 'Removing…',
  'retirée de la médiathèque': 'removed from the media library',
  '— la fiche de l’article garde son image.': '— the item’s sheet keeps its image.',

  /* ── LES MOTS SEULS (2026-09-13) — onglets, colonnes et sections.
     Invisibles aux deux mesures : un seul mot, et aucun accent. */
  'Lots': 'Batches',
  'Actions': 'Actions',
  'Page': 'Page',
  'Fermer': 'Close',
  'Mannequin': 'Model',
  'Pose': 'Pose',
  /* Nom du service, suivi du point de la phrase où il paraît. */
  'Photoroom.': 'Photoroom.',
  'Inspecteur': 'Inspector',
  'Traitements': 'Treatments',
  'Article': 'Item',
  'Fond': 'Background',
  'Transparent': 'Transparent',

  /* ── LES FRAGMENTS EN MINUSCULES (2026-09-13) ───────────────────────────── */
  'ou cliquez pour choisir des fichiers': 'or click to choose files',
  'en cours': 'under way',
  'reconnue au contenu': 'recognised by content',
  'en repli local': 'on local fallback',
  'sans mannequin': 'without a model',
  'sur mannequin': 'on a model',
  'en attente': 'waiting',
  'images du stockage': 'images from storage',
  // La refonte (2026-09-25).
  ' affichées': ' shown',
  'liées à un article': 'linked to an item',
  'Isolées': 'Unattached',
  'sans article': 'no item',
  'Espace rangé': 'Space used',
  'somme des fiches': 'sum of the records',
  ' sur ': ' of ',
  // Les modes d'affichage (2026-09-26).
  'Photos par page': 'Photos per page',
  'Auto (remplit l’écran)': 'Auto (fills the screen)',
  ' / page': ' / page',
  'Mode d’affichage': 'Display mode',
  'Vignettes': 'Thumbnails',
  'Liste compacte': 'Compact list',
  'Liste': 'List',
  'Page ': 'Page ',
  'Auto': 'Auto',
  'Autant de photos que l’écran en montre, sans défiler': 'As many photos as the screen shows, without scrolling',
  /* ── LES PLURIELS ACCORDES (2026-09-29) : szPl choisit la forme selon le nombre ── */
  'objet n’est cité par aucune photo :': 'object is referenced by no photo:',
  'objets ne sont cités par aucune photo :': 'objects are referenced by no photo:',
  'payés pour rien. Le passage de nuit le retire.': 'paid for nothing. The night pass removes it.',
  'photo non attachée sera retirée.': 'unattached photo will be removed.',
  'Les': 'The',
  'photos non attachées seront retirées.': 'unattached photos will be removed.',
  'La photo attachée à un article est GARDÉE :': 'The photo attached to an item is KEPT:',
  'photo cochée': 'ticked photo',
  'photos cochées': 'ticked photos',
  'photo retirée': 'photo removed',
  'photos retirées': 'photos removed',
  'gardée car attachée à un article': 'kept because attached to an item',
  'gardées car attachées à un article': 'kept because attached to an item',
  'Cliquez encore pour supprimer la photo cochée.': 'Click again to delete the ticked photo.',
  'photos cochées.': 'ticked photos.',
  'photo rangée : une seule image conservée par photo.': 'photo tidied: a single image kept per photo.',
  'photos rangées : une seule image conservée par photo.': 'photos tidied: a single image kept per photo.',
  'traitement à refaire': 'job to redo',
  'traitements à refaire': 'jobs to redo',
  'retirée,': 'removed,',
  'retirées,': 'removed,',
  'refusée par le nuage.': 'refused by the cloud.',
  'refusées par le nuage.': 'refused by the cloud.',
  'Clic droit → « Confirmer la suppression » pour la retirer — l’article lié, lui, garde son image.': 'Right-click → “Confirm deletion” to remove it — the linked item keeps its image.',
  'Confirmer la suppression': 'Confirm deletion',
  'Supprimer…': 'Delete…',
  "retenue par la recherche": "matching the search",
  "retenues par la recherche": "matching the search",
  // Fond uni du catalogue (2026-10-06)
  "Détourer les photos des fiches produits (fond gris ou blanc uni) — avant / après à vérifier": "Cut out the product-page photos (plain grey or white background) — before / after to check",
  "Fond uni du catalogue": "Catalogue plain backgrounds",
  "Fenêtre principale à actualiser (Ctrl+R).": "Main window to refresh (Ctrl+R).",
  "Retirer le fond uni du catalogue": "Remove plain backgrounds from the catalogue",
  "Détourage des photos des fiches…": "Cutting out the product-page photos…",
  "Remplacement des photos cochées…": "Replacing the ticked photos…",
  "Le calcul se fait dans la fenêtre principale : laissez-la ouverte.": "The work happens in the main window: keep it open.",
  "Vérifiez chaque photo : le vêtement doit être intact et le fond disparu. Décochez celles qui ne vous plaisent pas. Les originales restent conservées dans la fiche.": "Check each photo: the garment must be intact and the background gone. Untick the ones you don’t like. The originals stay kept on the product page.",
  "Aucune photo sur les fiches produits.": "No photos on the product pages.",
  "photo principale": "main photo",
  "déjà sans fond, laissée telle quelle": "already without a background, left as is",
  "échec :": "failed:",
  "Avant": "Before",
  "Après": "After",
  "Remplacer les photos cochées": "Replace the ticked photos",
  "photos remplacées": "photos replaced",
  "photo remplacée": "photo replaced",
  "échec pour :": "failed for:",
  "originales conservées.": "originals kept.",
  "Annuler": "Cancel",
  // 2026-10-15 : confirmations en boîte à part.
  "Vider la photothèque": "Empty the photo library",
  "Toutes les photos de la photothèque seront retirées, ainsi que leurs images dans le stockage. Les articles auxquels une photo est attachée conservent leur image. Cette action est irréversible.": "Every photo in the library will be removed, along with its images in storage. Items a photo is attached to keep their image. This action cannot be undone.",
  "Le lot": "The batch",
  "sera supprimé et ses photos non attachées seront retirées de la photothèque. Les photos attachées à un article sont conservées, afin qu’aucune fiche produit ne perde son image. Cette action est irréversible.": "will be deleted and its unattached photos removed from the library. Photos attached to an item are kept, so that no product page loses its image. This action cannot be undone.",
  "Photos retirées": "Photos removed",
  "Photos conservées (attachées)": "Photos kept (attached)",
  "Supprimer la photo": "Delete the photo",
  "Supprimer les photos": "Delete the photos",
  "La photo cochée sera retirée de la photothèque.": "The selected photo will be removed from the library.",
  "Les photos cochées seront retirées de la photothèque.": "The selected photos will be removed from the library.",
  "Les articles liés conservent leur image. Cette action est irréversible.": "Linked items keep their image. This action cannot be undone.",
  "Retirer de la médiathèque": "Remove from the media library",
  "La photo": "The photo",
  "sera retirée de la médiathèque.": "will be removed from the media library.",
  "Retirer la photo": "Remove the photo",
  "sera retirée de la photothèque.": "will be removed from the photo library.",
  "Suppression impossible : photo liée à": "Cannot delete: photo linked to",
  'Ouvrir le studio virtuel': 'Open the virtual studio',
  'Les retouches (fond, mannequin, mise en scène) se font dans le studio virtuel': 'Edits (background, mannequin, staging) are done in the virtual studio',
  "Importation sans traitement. Retouches : Studio virtuel.": "Import without processing. Retouching: virtual Studio.",
  'à importer.': 'to import.',
  'Import': 'Import',
  'Envoyer au studio virtuel': 'Send to the virtual studio',
  'Envoyer ces photos au studio virtuel': 'Send these photos to the virtual studio',
  'photos envoyées': 'photos sent',
  'photo envoyée': 'photo sent',
  ' au studio virtuel : choisissez « Vêtement sans mannequin » ou « Mannequin virtuel ».': ' to the virtual studio: choose « Garment without mannequin » or « Virtual model ».',
  /* ── Attachées / libres, suppression protégée (2026-10-18) ── */
  "photos retrouvées dans des fiches et attachées :": "photos found in products and attached:",
  "photo retrouvée dans une fiche et attachée :": "photo found in a product and attached:",
  "Toutes": "All",
  "Libres": "Free",
  "Attachées ou libres": "Attached or free",
  "Rendu 3D": "3D render",
  "Gros plan fibre": "Fabric close-up",
  "Utilisée dans :": "Used in:",
  "attachées, gardées": "attached, kept",
  "attachée, gardée": "attached, kept",
  "attachée — gardée": "attached — kept",
  "utilisée par": "used by",
  "Cette photo sert à un aperçu 3D en cours de génération pour": "This photo is used by a 3D preview being generated for",
  "réessayez à la fin.": "try again when it ends.",
  "Supprimer une photo attachée": "Delete an attached photo",
  "Cette photo est utilisée par :": "This photo is used by:",
  "Le lien avec la photothèque sera supprimé.": "The link with the photo library will be removed.",
  "Supprimer quand même": "Delete anyway",
  "Associée à l’enregistrement de la fiche.": "Associated when the record is saved.",
  "Pour : {p}": "For: {p}",
  "Dos": "Back",
  "Devant": "Front",
  "Autre": "Other",
  // Le NIP des photos (2026-10-19).
  "Aucun NIP des photos n’est défini : seul un administrateur général peut retirer une photo d’un article. Il se définit dans Configuration › NIP.": "No photo PIN is set: only a general administrator can remove a photo from an item. Set it in Settings › PINs.",
  "Trop d’essais faux — les retraits de photos sont bloqués 15 minutes.": "Too many wrong attempts — photo removals are blocked for 15 minutes.",
  "Retirer une photo d’un article exige le NIP des photos.": "Removing a photo from an item requires the photo PIN.",
  "NIP incorrect.": "Incorrect PIN.",
  "Retirer une photo d’un article": "Remove a photo from an item",
  "Cette photo est attachée à :": "This photo is attached to:",
  "Entrez le NIP des photos pour la supprimer.": "Enter the photo PIN to delete it.",
  "NIP incorrect — essais restants :": "Incorrect PIN — attempts left:",
  "NIP incorrect — retraits de photos bloqués 15 minutes.": "Incorrect PIN — photo removals blocked for 15 minutes.",
  "Suppression annulée — la photo est gardée.": "Deletion cancelled — the photo is kept.",
  // (2026-10-25, audit) Textes sortis des littéraux, et phrases réécrites.
  "{0} sur la page affichée (photothèque : {1})": "{0} on the displayed page (library: {1})",
  "; seules celles de cette page sont cochées — agrandissez la fenêtre pour en voir davantage.": "; only the ones on this page are ticked — enlarge the window to see more.",
  "Sélection limitée à la page affichée.": "Selection limited to the displayed page.",
  "Code, nom, article": "Code, name, item",
  "Rechercher…": "Search…",
  "Lot": "Batch",
  "Traitement": "Processing",
  "interrompu": "interrupted",
  "de": "of",
  "repli local": "local fallback",
  "aucun": "none",
  "article": "item",
  "articles": "items",
  "hors vente": "not for sale",
  "Renommage…": "Renaming…",
  "Retrait": "Removal",
  "ex. talons assortis, bijoux dorés discrets, cheveux attachés, lumière chaude de fin de journée": "e.g. matching heels, discreet gold jewellery, hair tied back, warm late-afternoon light",
  "import": "import",
  "lecture": "reading",
  "compression": "compression",
  "rotation": "rotation",
  "retrait": "removal",
  "fiche": "record",
  "illisible": "unreadable",
  "origine inconnue": "unknown source",
  "Agrandir (visionneuse)": "Enlarge (viewer)",
  "Détacher l’aperçu dans sa propre fenêtre": "Detach the preview into its own window",
  "Aperçu de la photo": "Photo preview",
  "Ajuster": "Fit",
  "Taille réelle": "Actual size",
  "Choisissez une photo dans la Photothèque : elle s’affiche ici.": "Choose a photo in the Photo library: it shows up here.",
  // (2026-11-28) le retrait par tranches, et « Effacer les photos non liées »
  "génération en cours — gardée": "generation in progress — kept",
  "Effacer les photos non liées…": "Delete unlinked photos…",
  "Effacer les photos non liées": "Delete unlinked photos",
  "Retirer les photos importées un jour donné qui ne sont liées à aucun article": "Remove the photos imported on a given day that are not linked to any item",
  "Aucune photo non liée à effacer.": "No unlinked photo to delete.",
  "Toutes les photos importées ce jour-là qui ne sont liées à aucun article seront retirées. Une photo attachée à un article n’est jamais touchée.": "Every photo imported that day that is not linked to any item will be removed. A photo attached to an item is never touched.",
  "Date d’import": "Import date",
  "Dates d’import qui ont des photos non liées :": "Import dates that have unlinked photos:",
  "Continuer…": "Continue…",
  "photos non liées importées ce jour-là": "unlinked photos imported that day",
  "photo non liée importée ce jour-là": "unlinked photo imported that day",
  "Aucune photo non liée importée ce jour-là.": "No unlinked photo imported that day.",
  "photos importées ce jour-là, liées à aucun article, seront retirées de la photothèque avec leurs images. Les photos attachées à un article sont gardées. Cette action est irréversible.": "photos imported that day and linked to no item will be removed from the photo library along with their images. Photos attached to an item are kept. This action cannot be undone.",
  "photo importée ce jour-là, liée à aucun article, sera retirée de la photothèque avec ses images. Les photos attachées à un article sont gardées. Cette action est irréversible.": "photo imported that day and linked to no item will be removed from the photo library along with its images. Photos attached to an item are kept. This action cannot be undone.",
  "de plus": "more",
  "Effacer": "Delete",
  "Non liées du": "Unlinked from",
  "La plage choisie n’a pas pu être lue — réessayez.": "The chosen range could not be read — try again.",
  "— opération en cours. Réessayez.": "— operation in progress. Try again.",
  "; sélection limitée à la page affichée.": "; selection limited to the displayed page.",
  // (2026-12-29) le contrôle de la couleur et de l'aplomb
  'Contrôler les photos': 'Check photos',
  'Lecture des photos…': 'Reading photos…',
  'Aucune photo à contrôler.': 'No photo to check.',
  'Contrôler les photos ?': 'Check the photos?',
  'Les photos cochées seront vérifiées : reflets de peau, taches de couleur, pièces d’un ensemble de teintes différentes, vêtement penché. Ce qui peut l’être est corrigé.': 'The selected photos will be checked: skin reflections, colour patches, set pieces in different shades, tilted garment. Whatever can be fixed is fixed.',
  'Toutes les photos des articles seront vérifiées : reflets de peau, taches de couleur, pièces d’un ensemble de teintes différentes, vêtement penché. Ce qui peut l’être est corrigé.': 'All item photos will be checked: skin reflections, colour patches, set pieces in different shades, tilted garment. Whatever can be fixed is fixed.',
  'Aucun crédit The New Black. Une photo portée par un mannequin coûte environ 0,01 $ de traitement ; les autres, rien. Chaque correction s’annule, et les fiches ne changent qu’après votre accord.': 'No The New Black credit. A photo worn by a model costs about $0.01 in processing; the others, nothing. Every fix can be undone, and product pages only change after you agree.',
  'Contrôler': 'Check',
  'Contrôle des photos…': 'Checking photos…',
  'Contrôle des photos': 'Photo check',
  'Contrôle': 'Checking',
  'mesure': 'measurement',
  'reflets effacés': 'reflections removed',
  'pièces de la même teinte': 'pieces in the same shade',
  'redressée': 'straightened',
  'pose du mannequin à vérifier': 'mannequin pose to check',
  'à redresser': 'to straighten',
  'photo d’origine, laissée': 'original photo, left as is',
  'en ordre': 'in order',
  'corrigée': 'corrected',
  'corrigées': 'corrected',
  'sur un décor, laissées telles quelles': 'on a background scene, left as is',
  'Contrôle interrompu': 'Check interrupted',
  'Contrôle terminé': 'Check finished',
  'Mettre les photos corrigées dans les fiches ?': 'Put the corrected photos on the product pages?',
  'Elles remplacent les anciennes sur le site. Regardez-les d’abord si vous préférez : vous pourrez aussi les appliquer plus tard, une par une.': 'They replace the old ones on the site. Look at them first if you prefer: you can also apply them later, one by one.',
  'Photos corrigées': 'Corrected photos',
  'Mettre dans les fiches': 'Put on product pages',
  'Plus tard': 'Later',
  'Mise à jour des fiches…': 'Updating product pages…',
  'photo(s) mise(s) dans les fiches': 'photo(s) put on product pages',
  'sans lien sûr avec une fiche : à appliquer à la main': 'without a certain link to a product page: apply by hand',
  'Vérifier la couleur et l’aplomb des photos cochées, sinon de toutes les photos des articles': 'Check the colour and straightness of the selected photos, or of all item photos',
};
