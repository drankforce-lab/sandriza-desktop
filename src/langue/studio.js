'use strict';

/*
 * STUDIO VIRTUEL — les deux langues
 * =============================================================================
 * ⚠⚠ LE VOCABULAIRE DU METIER N EST PAS LIBRE. « Fantome habille » se dit
 * GHOST MANNEQUIN dans toute la photo de mode : c est le terme qu emploient les
 * studios, les agences et Photoroom lui-meme. Inventer « dressed ghost » rendrait
 * l ecran illisible pour quiconque a deja fait ce travail. Meme regle pour
 * « produit a plat » = FLAT LAY, et « relumiere » = RELIGHTING.
 *
 * ⚠⚠⚠ ON NE TRADUIT QUE LES LIBELLES, JAMAIS LES CLES. Chaque table de cet ecran
 * est faite de couples `{ cle, t }` : `cle` part chez Photoroom (`34turn`,
 * `goldenlight`, `ai.preserve-hue-and-saturation`, `frontleft`…) et une liste
 * FERMEE cote service refuse tout ce qu elle ne connait pas. Seul `t` s affiche.
 * Les 16 noms de mannequins (`sophia`, `emma`…) sont des NOMS PROPRES de presets :
 * ils ne se traduisent pas davantage.
 *
 * ⚠⚠ LES PHRASES QUI GARDENT UN CREDIT DANS LA POCHE GARDENT LEUR NETTETE.
 * Cet ecran DEPENSE DE L ARGENT a chaque clic : « l apercu est gratuit et
 * filigrane », « un clic de plus lance un vrai rendu payant », « chaque photo
 * est un appel facture », « les repasser coute un appel chacune pour un resultat
 * identique ». Les affaiblir en traduisant ferait payer deux fois.
 *
 * ⚠ ET L AVERTISSEMENT DE LA TEINTE EST UN AVERTISSEMENT COMMERCIAL, pas une
 * note technique : « un bleu nuit qui ressort bleu roi fait un retour ». Il dit
 * pourquoi « preserver la teinte » est le seul choix sur quand on vend l article
 * sur sa couleur. Il reste aussi net en anglais.
 */

module.exports = {
  "Passer du socle au velours, ou l’inverse, demande une nouvelle génération : ce choix servira à la prochaine.": "Switching between plinth and velvet needs a new generation: this choice will be used for the next one.",
  "Fond changé, mais cette couleur fait peu ressortir le bijou.": "Background changed, but this colour does not show off the jewel well.",
  "Le bijou passe sur ce fond…": "Placing the jewel on this background…",
  "Ce bijou n’est plus en mémoire : le nouveau fond servira à la prochaine génération.": "This jewel is no longer in memory: the new background will be used for the next generation.",
  "Le fond n’a pas pu être posé. Réessayez.": "The background could not be applied. Try again.",
  "Fond changé, sans frais.": "Background changed, at no cost.",
  "Ses autres photos ont un fond différent : refaites-les aussi.": "Its other photos have a different background: redo them too.",
  "Le fond des autres photos de ce produit.": "The background of this product’s other photos.",
  "Le même fond servira à toutes les photos de ce produit.": "The same background will be used for all photos of this product.",
  "Petite photo refaite en photo de catalogue : fond au choix, métal net, parties cachées complétées": "Small photo remade as a catalogue photo: choice of background, crisp metal, hidden parts completed",
  /* ⚠ Les deux reglages a curseur — trouves par banc-libelle-argument. */
  'Douceur': 'Softness',
  'Marge': 'Margin',
  /* ⚠ LES DEUX FORMES EN ENTIER — voir tools/banc-pluriel-colle.js. */
  'photos': 'photos',
  'échecs': 'failures',
  'venue de l’explorateur': 'from the explorer',
  'venues de l’explorateur': 'from the explorer',
  'format enregistré': 'format saved',
  'formats enregistrés': 'formats saved',
  /* ⚠ 'photo choisie' RESTE, et le singulier SEUL : il est encore rendu, mais
     par une chaine NUE hors T() — `INTERIEUR_NOM || 'photo choisie'`, le
     libelle de repli de la photo d interieur. Le pluriel, lui, n appartenait
     qu au compteur du selecteur retire (#30). Un grep les aurait pris pour une
     paire ; ils ne le sont pas. */
  'photo choisie': 'photo chosen',
  'appel facturé': 'billed call',
  'appels facturés': 'billed calls',
  'déjà faite, écartée': 'already done, skipped',
  'déjà faites, écartées': 'already done, skipped',
  /* ── L EN-TETE ──────────────────────────────────────────────────────────── */
  'Studio virtuel — Administration Sandriza': 'Virtual Studio — Sandriza Administration',
  'Studio virtuel': 'Virtual Studio',
  'Lecture seule : votre rôle ne permet pas de lancer de traitement.':
    'Read only: your role does not allow starting a job.',
  'Crédits :': 'Credits:',
  'Aperçus ce mois :': 'Previews this month:',
  'Traitements par lot — voir la file, mettre en pause, arrêter':
    'Batch jobs — see the queue, pause, stop',
  'Traitements par lot': 'Batch jobs',

  /* ── LES TROIS VOIES ────────────────────────────────────────────────────── */
  /* ⚠ « Ghost mannequin » et « flat lay » sont les termes du metier — voir la
     fiche en tete de ce fichier. */
  'Mannequin virtuel': 'Virtual model',
  'Porté par un modèle, décor intégré': 'Worn by a model, scene included',
  'Vêtement sans mannequin': 'Garment without mannequin',
  'Par The New Black : mannequin retiré, col et volume reconstruits, fond transparent ou uni': 'By The New Black: mannequin removed, collar and volume rebuilt, transparent or plain background',
  'Produit à plat': 'Flat lay',
  'Détourage + décor + ombre': 'Cut-out + scene + shadow',

  /* ── LES POSES (les 12 valeurs officielles du service) ──────────────────── */
  'Trois-quarts (défaut)': 'Three-quarter (default)',
  'Debout, de face': 'Standing, front on',
  'Posture affirmée': 'Power stance',
  'En marche': 'Walking',
  'Main dans la poche': 'Hand in pocket',
  'Bras croisés': 'Crossed arms',
  'Regard par-dessus l’épaule': 'Over the shoulder',
  'De dos': 'From behind',
  'Assise': 'Seated',
  'Ajuste son vêtement': 'Adjusting clothing',
  'Tourne sur elle-même': 'Playful spin',
  'Au hasard': 'Random',

  /* ── LES 23 DECORS (liste fermee cote Photoroom) ────────────────────────── */
  'Studio': 'Studio',
  'Studio coloré': 'Coloured studio',
  'Studio béton': 'Concrete studio',
  'Rue': 'Street',
  'Quartier des affaires': 'Business district',
  'Ville latine': 'Latin city',
  'Ville asiatique': 'Asian city',
  'Lumières de nuit': 'Night lights',
  'Café': 'Café',
  'Bibliothèque': 'Library',
  'Chambre': 'Bedroom',
  'Usine': 'Factory',
  'Plage': 'Beach',
  'Piscine': 'Pool',
  'Tropical': 'Tropical',
  'Forêt': 'Forest',
  'Fleurs': 'Flowers',
  'Campagne': 'Countryside',
  'Montagne': 'Mountain',
  'Désert': 'Desert',
  'Coucher de soleil': 'Sunset',
  'Lumière dorée': 'Golden light',

  /* ── LA LUMIERE ET L OMBRE ──────────────────────────────────────────────── */
  'De face': 'Front',
  'Devant, à gauche': 'Front left',
  'Devant, à droite': 'Front right',
  'À gauche': 'Left',
  'À droite': 'Right',
  'Derrière le sujet': 'Behind the subject',
  'Derrière, à gauche': 'Behind left',
  'Derrière, à droite': 'Behind right',
  'Courte — collée au vêtement': 'Short — hugging the garment',
  'Moyenne': 'Medium',
  'Longue — lumière basse': 'Long — low light',
  'Celle de l’ambiance': 'The preset’s own',
  /* ⚠⚠ CET AVERTISSEMENT EST COMMERCIAL : c est la couleur qu on vend. */
  'Préserver la teinte (recommandé)': 'Preserve hue (recommended)',
  'Automatique — peut déplacer les couleurs': 'Automatic — may shift the colours',
  'Optimiser un portrait — s’il y a un visage': 'Optimise a portrait — if there is a face',

  /* ── LES POSITIONS DU FILIGRANE ─────────────────────────────────────────── */
  'En haut à gauche': 'Top left',
  'En haut, au centre': 'Top centre',
  'En haut à droite': 'Top right',
  'Au milieu, à gauche': 'Middle left',
  'Au centre': 'Centre',
  'Au milieu, à droite': 'Middle right',
  'En bas à gauche': 'Bottom left',
  'En bas, au centre': 'Bottom centre',
  'En bas à droite': 'Bottom right',

  /* ── CHAQUE REFUS A SA PHRASE ───────────────────────────────────────────── */
  'Aucune session ouverte. Connectez-vous dans la fenêtre principale.':
    'No session open. Sign in from the main window.',
  'Votre rôle ne donne pas accès au traitement d’image.':
    'Your role does not give access to image processing.',
  'Importez d’abord une photo.': 'Import a photo first.',
  'Aucune clé Photoroom configurée (Configuration ▸ Clés API).':
    'No Photoroom key configured (Configuration ▸ API keys).',
  'Le service n’est pas prêt dans la fenêtre principale.':
    'The service is not ready in the main window.',
  'La fenêtre principale n’a pas répondu à temps.': 'The main window did not answer in time.',
  "Photothèque indisponible. Actualisez (Ctrl+R) ou reconnectez-vous.": "Photo library unavailable. Refresh (Ctrl+R) or sign in again.",
  "Mise à jour de l’application requise.": "Application update required.",

  /* ── LE SUIVI DES LOTS ──────────────────────────────────────────────────── */
  'En file': 'Queued',
  'En cours': 'Running',
  'En pause': 'Paused',
  'Terminé': 'Done',
  'Arrêté': 'Stopped',
  'Lecture des traitements…': 'Reading jobs…',
  'Aucun traitement. Choisissez des photos depuis la': 'No job yet. Choose photos from the',
  'photothèque, puis « Traiter en lot ».': 'photo library, then « Batch process ».',
  '⏸ Pause': '⏸ Pause',
  'Pause': 'Pause',
  '⏹ Arrêter': '⏹ Stop',
  'Arrêter': 'Stop',
  '▶ Reprendre': '▶ Resume',
  'Reprendre': 'Resume',
  '✕ Retirer': '✕ Remove',
  'Retirer': 'Remove',
  '★ Priorité': '★ Priority',
  'Priorité': 'Priority',
  '⏸ Mis en pause :': '⏸ Paused:',
  'Mis en pause :': 'Paused:',
  'de l’explorateur': 'from the browser',
  'Oublier cette sélection': 'Forget this selection',

  /* ── L ETAPE 1 : LA PHOTO ───────────────────────────────────────────────── */
  '⚙ Traiter en lot…': '⚙ Batch process…',
  'Traiter en lot…': 'Batch process…',
  '⚙ Traiter': '⚙ Process',
  'Traiter': 'Process',
  'en lot…': 'as a batch…',
  '🖼 Photo de la photothèque sélectionnée': '🖼 Photo selected from the library',
  'Photo de la photothèque sélectionnée': 'Photo selected from the library',
  'Choisir une autre photo': 'Choose another photo',
  '← Retour': '← Back',
  'Choisissez une photo': 'Choose a photo',
  'Lecture de la photo…': 'Reading the photo…',
  'Photo prête.': 'Photo ready.',
  'photo prête': 'photo ready',
  'À choisir': 'To choose',
  'Celle de départ, prise en studio sur fond blanc.':
    'The original, shot in studio on a white background.',
  'cette photo': 'this photo',

  /* ── L APERCU EST GRATUIT : LE LEVIER DES CREDITS ───────────────────────── */
  /* ⚠⚠ PHRASE A CREDITS — elle existe pour qu on juge AVANT de payer. */
  'L’aperçu est gratuit : essayez plusieurs mannequins et plusieurs':
    'The preview is free: try several models and several',
  'poses avant de dépenser un crédit.': 'poses before spending a credit.',
  'Aperçu gratuit': 'Free preview',
  'Générer en pleine qualité': 'Generate at full quality',

  /* ── L ETAPE 2 : L AMBIANCE ─────────────────────────────────────────────── */
  /* ⚠ « Ambiance » = PRESET : c est le mot du service, et celui du bouton qui la
     pose. « Mood » aurait ete joli et faux — rien d autre a l ecran ne s appelle
     ainsi, et le relais parle de `preset`. */
  'Aucune ambiance.': 'No preset.',
  'Chargement des ambiances…': 'Loading presets…',
  'Choisissez une ambiance': 'Choose a preset',
  'Choisissez une ambiance.': 'Choose a preset.',
  'ambiance à choisir': 'preset to choose',
  'Un clic règle décor, ombre ancrée et lumière.':
    'One click sets scene, anchored shadow and light.',
  'Comment le vêtement est présenté.': 'How the garment is presented.',

  /* ── LES REGLAGES AVANCES ───────────────────────────────────────────────── */
  'Mise en scène du mannequin': 'Model staging',
  'Celui de l’ambiance choisie': 'The chosen preset’s own',
  'Choisi ici, il remplace celui de l’ambiance. Ce sont les 23 décors que le service':
    'Chosen here, it replaces the preset’s own. These are the 23 scenes the service',
  'connaît : un nom hors liste serait refusé.': 'knows: a name outside the list would be refused.',
  'Sourire naturel (défaut)': 'Natural smile (default)',
  'Sans consigne, le service rend un visage presque fermé — mesuré sur':
    'With no instruction, the service returns an almost closed face — measured on',
  'pièce. Le sourire se demande, il ne vient pas tout seul.':
    'real work. A smile has to be asked for; it does not come on its own.',
  'Précisions libres': 'Free notes',
  'précisions libres': 'free notes',
  'Décor décrit au texte': 'Scene described in words',
  'décor décrit': 'scene described',
  'décrit au texte': 'described in words',
  'Décor voulu': 'Scene wanted',
  'À éviter': 'To avoid',
  'Ce que le décor ne doit pas contenir.': 'What the scene must not contain.',
  'Ombre portée': 'Drop shadow',
  'ombre réglée': 'shadow set',
  'réglée à la main': 'set by hand',
  /* ⚠⚠ « CE N EST PAS UN MELANGE DES DEUX » : sans cette phrase, on croit ajouter
     un reglage a celui de l ambiance alors qu on le remplace entierement. */
  'Régler l’ombre moi-même': 'Set the shadow myself',
  'Décochée, c’est l’ombre de': 'Unticked, it is the shadow of the',
  'l’ambiance qui s’applique. Cochée, vos réglages remplacent entièrement les':
    'preset that applies. Ticked, your settings replace its own',
  'siens — ce n’est pas un mélange des deux.': 'entirely — it is not a blend of the two.',
  'Direction de la lumière': 'Light direction',
  'Pose du sujet': 'Subject pose',
  'Debout, posé au sol (défaut)': 'Standing, set on the ground (default)',
  'À plat, vu de dessus': 'Flat, seen from above',
  '« Debout » ancre le vêtement au sol pour qu’il ne flotte pas. Ne choisissez':
    '« Standing » anchors the garment to the ground so it does not float. Only choose',
  '« à plat » que si la photo est prise à la verticale, au-dessus du vêtement.':
    '« flat » if the photo is taken straight down, above the garment.',
  'Accorder la lumière du sujet au décor': 'Match the subject’s light to the scene',
  /* ⚠⚠ AVERTISSEMENT COMMERCIAL : « un retour », ce sont des frais. */
  '« Préserver la teinte » garde la vraie couleur du tissu : c’est le seul choix sûr':
    '« Preserve hue » keeps the true colour of the fabric: it is the only safe choice',
  'quand on vend l’article sur sa couleur. « Automatique » éclaire mieux mais peut la déplacer —':
    'when the item is sold on its colour. « Automatic » lights better but can shift it —',
  'un bleu nuit qui ressort bleu roi fait un retour.':
    'a midnight blue that comes back royal blue means a return.',
  'Photo de l’intérieur du vêtement': 'Photo of the inside of the garment',
  'photo d’intérieur': 'inside photo',
  "Photo du vêtement retourné (col intérieur).": "Photo of the garment turned inside out (inner collar).",
  'Agrandir ×4': 'Upscale ×4',
  'agrandissement ×4': '×4 upscale',
  'Un appel de plus, facturé, après le': 'One more call, billed, after the',
  'Rapide — entrée jusqu’à 1000 px': 'Fast — input up to 1000 px',
  'Lent, plus fin — entrée jusqu’à 512 px': 'Slow, finer — input up to 512 px',
  'Facultatif : l’ambiance en pose déjà un.': 'Optional: the preset already sets one.',
  'Ce qu’il y a derrière le vêtement. Facultatif : l’ambiance en pose déjà un.':
    'What sits behind the garment. Optional: the preset already sets one.',
  'Facultatif : sans réglage, c’est l’ombre de l’ambiance qui s’applique.':
    'Optional: with no setting, the preset’s shadow applies.',
  'Facultatif : accorder la lumière du sujet à celle du décor.':
    'Optional: match the subject’s light to the scene’s.',
  'Facultatif, et facturé un appel de plus .': 'Optional, and billed one more call .',
  'Facultatif, et facturé': 'Optional, and billed',
  'un appel de plus': 'one more call',
  /* ── LE FILIGRANE ───────────────────────────────────────────────────────── */
  /* ⚠ IL NE COUTE RIEN, ET L ECRAN LE DIT DEUX FOIS : c est ce qui distingue ce
     geste de tous les autres de cette fenetre. La phrase se traduit sans perdre
     le « aucun appel, aucun credit ». */
  'Mise en valeur': 'Presentation',
  'Aucun logo dans la logothèque.': 'No logo in the logo library.',
  'Ajoutez-en un dans Configuration ▸ Logothèque , puis rouvrez cet écran.':
    'Add one under Configuration ▸ Logo library , then reopen this screen.',
  'Le logo': 'The logo',
  'Où le poser': 'Where to place it',
  'Taille et discrétion': 'Size and subtlety',
  'Largeur du logo': 'Logo width',
  '% de l’image': '% of the image',
  'Appliquer au résultat': 'Apply to the result',
  'Pose du filigrane…': 'Placing the watermark…',
  'Filigrane posé — aucun crédit dépensé.': 'Watermark placed — no credit spent.',
  'Filigrane retiré.': 'Watermark removed.',
  'Filigrane': 'Watermark',
  'Le logo de la marque, posé sur l’image. Aucun appel, aucun crédit.':
    'The brand logo, placed on the image. No call, no credit.',

  /* ── LES PROFILS (les recettes) ─────────────────────────────────────────── */
  '— Aucun —': '— None —',
  '💾 Enregistrer…': '💾 Save…',
  'Aucun profil appliqué — les réglages sont ceux de l’écran.':
    'No profile applied — the settings are those on screen.',
  'Profil «': 'Profile «',
  '» appliqué.': '» applied.',
  'n’existent plus': 'no longer exist',
  'n’existe plus': 'no longer exists',
  '— ce réglage est resté au défaut.': '— that setting stayed at its default.',
  'Tout est en place : il ne reste que la photo à choisir.':
    'Everything is set: only the photo is left to choose.',
  '💾 Enregistrer le profil': '💾 Save the profile',
  'Ce nom est celui du profil choisi : il sera remplacé .':
    'This name is the chosen profile’s: it will be replaced .',
  'Un profil porte déjà ce nom : il sera remplacé .':
    'A profile already has this name: it will be replaced .',
  'il sera remplacé': 'it will be replaced',
  'Donnez-lui un nom.': 'Give it a name.',
  'Enregistrement du profil…': 'Saving the profile…',
  '» enregistré.': '» saved.',
  'Retirer le profil ?': 'Remove the profile?',
  '» sera effacé. Les réglages restent à l’écran :':
    '» will be erased. The settings stay on screen:',
  'c’est le raccourci qui disparaît, pas la mise en scène.':
    'it is the shortcut that goes, not the staging.',
  'Profil retiré.': 'Profile removed.',
  'Profil (facultatif)': 'Profile (optional)',
  '— Garder les réglages de l’écran —': '— Keep the settings from the screen —',
  'Il pose d’un coup la voie, l’ambiance, le mannequin, la':
    'It sets in one go the method, the preset, the model, the',
  'pose, les réglages avancés et le filigrane de ce lot.':
    'pose, the advanced settings and the watermark for this batch.',

  /* ── LA PHOTO D INTERIEUR ───────────────────────────────────────────────── */
  'Photo d’intérieur retirée.': 'Inside photo removed.',
  'Ce n’est pas une image.': 'That is not an image.',
  'Lecture de la photo d’intérieur…': 'Reading the inside photo…',
  'Photo d’intérieur prête.': 'Inside photo ready.',
  'Lecture impossible.': 'Could not read it.',

  /* ── CE QUE LA VOIE CHOISIE FAIT IGNORER ────────────────────────────────── */
  /* ⚠ CETTE LISTE EXISTE POUR QU UN REGLAGE IGNORE NE SE CHERCHE PAS DANS LE
     RESULTAT. Chaque entree est un bout de phrase : « Le service a ignore : … ». */
  'la photo de l’intérieur du vêtement': 'the photo of the inside of the garment',
  'le décor décrit au texte': 'the scene described in words',
  'l’anti-consigne du décor': 'the scene’s negative prompt',
  'la graine du décor': 'the scene seed',
  'la relumière': 'the relighting',
  'l’ombre portée': 'the drop shadow',
  'l’intensité de l’ombre': 'the shadow intensity',
  'la douceur de l’ombre': 'the shadow softness',
  'l’étendue de l’ombre': 'the shadow spread',
  'la direction de l’ombre': 'the shadow direction',
  'la pose du sujet pour l’ombre': 'the subject pose for the shadow',
  'l’expression et les précisions libres': 'the expression and the free notes',
  'le décor du mannequin': 'the model’s scene',

  /* ── LE VOLET DE DROITE : LE RESULTAT ───────────────────────────────────── */
  'Avant': 'Before',
  'Après': 'After',
  'Avant Après': 'Before After',
  'L’« avant » est la vignette de la photothèque : un repère de':
    'The « before » is the library thumbnail: a guide to',
  'cadrage et de couleur, pas un juge de netteté.':
    'framing and colour, not a judge of sharpness.',
  'L’image apparaîtra ici.': 'The image will appear here.',
  '⇔ Avant / après': '⇔ Before / after',
  'Résultat seul': 'Result only',
  'Résultat': 'Result',
  'Choisissez la photo dans la photothèque': 'Choose the photo from the photo library',
  'Une ou plusieurs — studio, fond blanc, un vêtement.': 'One or several — studio, white background, one garment.',
  'Ouvrir l’explorateur…': 'Open the explorer…',
  'Ce qui sera généré': 'What will be generated',
  'Cliquez « Générer en pleine qualité », en bas de la fenêtre':
    'Click « Generate in full quality », at the bottom of the window',
  'Voie :': 'Method:',
  'Pose :': 'Pose:',
  'Modèle :': 'Model:',
  'Modèle': 'Model',
  '⚠ Le décor n’a pas pu être appliqué :': '⚠ The scene could not be applied:',
  '⚠ Le service a ignoré :': '⚠ The service ignored:',
  '. Le reste du traitement a bien eu lieu.': '. The rest of the job did take place.',
  'Télécharger l’image': 'Download the image',
  '✓ Dans la photothèque': '✓ In the photo library',
  '💾 Enregistrer dans la photothèque': '💾 Save to the photo library',
  'Téléchargement lancé.': 'Download started.',
  'Téléchargement impossible.': 'Download failed.',
  'Déjà enregistrée dans la photothèque.': 'Already saved in the photo library.',
  'Enregistrement dans la photothèque…': 'Saving to the photo library…',
  'Enregistrée dans la photothèque — vous pouvez l’attacher à un article de là.':
    'Saved to the photo library — you can attach it to an item from there.',

  /* ── LES QUATRE FORMATS DE SORTIE ───────────────────────────────────────── */
  'Formats de sortie': 'Output formats',
  'La même image en 3:4, 1:1, 4:5 et 9:16, préparés ici même —':
    'The same image in 3:4, 1:1, 4:5 and 9:16, prepared right here —',
  'aucun appel, aucun crédit .': 'no call, no credit .',
  'aucun appel, aucun crédit': 'no call, no credit',
  '↻ Refaire les 4 formats': '↻ Redo the 4 formats',
  '⚙ Préparer les 4 formats': '⚙ Prepare the 4 formats',
  'Préparation des formats…': 'Preparing the formats…',
  'formats prêts — aucun appel, aucun crédit.': 'formats ready — no call, no credit.',
  'Aucun format n’a pu être préparé.': 'No format could be prepared.',
  'Les formats n’ont pas pu être préparés (': 'The formats could not be prepared (',
  'L’image n’a pas pu être relue pour en tirer des formats.':
    'The image could not be re-read to derive formats from it.',
  'Les formats ne sont pas disponibles dans cette fenêtre.':
    'Formats are not available in this window.',
  '💾 Enregistrer les': '💾 Save the',
  'dans la photothèque': 'in the photo library',
  'en échec.': 'failed.',
  'formats enregistrés dans la photothèque.': 'formats saved in the photo library.',
  'Enregistrement du format': 'Saving format',
  'enregistré dans la photothèque.': 'saved in the photo library.',

  /* ── L EXPLORATEUR DE LA PHOTOTHEQUE ──────────────────────────────────────
     ⚠ LES 22 ENTREES DE LA GRILLE INTERNE SONT PARTIES AVEC ELLE (#146, le
     2026-09-19) : recherche, filtres, tri, pastilles, panier de selection,
     compteur de defilement. Le selecteur interne du Studio a ete retire par
     #30 ; ces phrases ne paraissent plus nulle part.
     ⚠ CE QUI RESTE ICI est la PORTE vers l Explorateur, qui elle est bien
     vivante — et l Explorateur a son propre dictionnaire. */
  'Explorateur ouvert dans sa fenêtre.': 'Browser opened in its own window.',

  /* ── LA BOITE DU LOT ────────────────────────────────────────────────────── */
  /* ⚠⚠ TROIS PHRASES DE CETTE BOITE EVITENT DE DEPENSER POUR RIEN, et gardent
     leur fermete : sans logo le lot echouerait photo apres photo ; repasser une
     photo deja traitee coute un appel pour un resultat identique ; chaque photo
     est un appel facture. */
  '⚠ Aucun logo choisi.': '⚠ No logo chosen.',
  'Allez à l’étape « Filigrane » et choisissez-en un : sans logo,': 'Go to the « Watermark » step and choose one: without a logo,',
  'le lot échouerait photo après photo.': 'the batch would fail photo after photo.',
  'Poser le filigrane réglé à l’écran —': 'Place the watermark as set on screen —',
  '% d’opacité.': '% opacity.',
  'Ce traitement ne passe par aucun service :': 'This job goes through no service:',
  'aucun appel, aucun crédit , qu’il y ait cinq photos ou cinq cents.':
    'no call, no credit , whether there are five photos or five hundred.',
  '⚠ Ce traitement ne passe pas par Photoroom :': '⚠ This job does not go through Photoroom:',
  'ni l’ambiance, ni la mise en scène, ni les réglages avancés n’y changent quoi que ce soit.':
    'neither the preset, nor the staging, nor the advanced settings change anything in it.',
  'Le détourage se fait au détoureur, et il n’a pas de décor à composer.':
    'The cut-out is done by the cut-out tool, and it has no scene to compose.',
  'Aucune ambiance ni mise en scène': 'No preset or staging',
  'choisie à l’écran : le lot partira avec les réglages par défaut.':
    'chosen on screen: the batch will go with the default settings.',
  '⚠ La photo d’intérieur ne suit pas un lot :': '⚠ The inside photo does not follow a batch:',
  'chaque photo utilise celle qui lui est attachée dans la photothèque.':
    'each photo uses the one attached to it in the library.',
  'Appliquer la mise en scène de l’écran —': 'Apply the staging from the screen —',
  'Décochez pour un traitement brut,': 'Untick for a raw job,',
  'sans ambiance ni pose imposée.': 'with no preset or imposed pose.',
  'Porté par un mannequin': 'Worn by a model',
  'Traitement à appliquer': 'Job to apply',
  'Nom du lot (pour le retrouver dans le suivi)': 'Batch name (to find it again in the tracker)',
  'Priorité haute — ce lot passe devant ceux qui attendent.':
    'High priority — this batch goes ahead of those waiting.',
  'Refaire celles déjà traitées. Par défaut elles sont écartées :':
    'Redo those already processed. By default they are set aside:',
  'les repasser coûte un appel chacune pour un résultat identique.':
    'running them again costs one call each for an identical result.',
  'Refaire': 'Redo',
  'Chaque photo est un appel facturé. Le lot part en arrière-plan :':
    'Each photo is a billed call. The batch runs in the background:',
  'vous pouvez fermer cette fenêtre, le traitement continue et se suit depuis n’importe quel écran.':
    'you can close this window, the job carries on and can be followed from any screen.',
  'Lancer le lot': 'Start the batch',
  /* ⚠ LES DEUX ALTERNATIVES EN ENTIER : le pluriel ne se fabrique pas toujours
     en ajoutant une lettre, et un « s » collé à part ne passe pas par ici. */
  'photo en lot': 'photo in a batch',
  'photos en lot': 'photos in a batch',
  /* ⚠ LA PHRASE EST ENTIERE, ET ELLE NOMME LES DEUX GESTES. Depuis #30 le
     bouton du lot n ouvre plus un selecteur interne : il ouvre l Explorateur,
     et le retour se fait par << Envoyer au Studio >>. Dire seulement
     << choisissez des photos >> laisserait la moitie du chemin devinee. */
  'Choisissez les photos du lot dans l’Explorateur, puis « Envoyer au Studio ».':
    'Choose the batch photos in the Explorer, then « Send to Studio ».',
  'photos ont déjà ce traitement. Cochez « Refaire » pour les repasser.':
    'photos already have this job. Tick « Redo » to run them again.',
  'déjà faite': 'already done',
  ', écartée': ', set aside',
  '. Suivez-le en bas de n’importe quel écran.': '. Follow it at the bottom of any screen.',

  /* ── L ESTIMATION DU COUT ET LE PLAFOND MENSUEL ─────────────────────────── */
  /* ⚠⚠ « LE LOT PEUT PARTIR » EST UNE INFORMATION, PAS UNE EXCUSE : le plafond
     est applique AU SERVEUR. Traduire cette phrase a moitie laisserait croire
     qu un cout non estime est un cout non plafonne. */
  'Estimation du coût…': 'Estimating the cost…',
  'Calcul du coût…': 'Working out the cost…',
  'Coût non estimé — le rendu part quand même.': 'Cost not estimated — the render goes ahead anyway.',
  '· aucun appel facturé': '· no billed call',
  'Le filigrane est posé dans l’application,': 'The watermark is placed inside the application,',
  'au canevas : il ne coûte rien et n’entame pas le plafond mensuel.':
    'on the canvas: it costs nothing and does not eat into the monthly cap.',
  '⚠ Coût non estimé — le relais n’a pas': '⚠ Cost not estimated — the relay did not',
  'répondu (': 'answer (',
  '). Le lot peut partir : le plafond mensuel, lui,': '). The batch can still go: the monthly cap, for its part,',
  'est appliqué au serveur et arrêtera la file s’il est atteint.':
    'is enforced on the server and will stop the queue if it is reached.',
  'Plafond du mois :': 'Cap for the month:',
  /* ⚠ LE SYMBOLE A QUITTÉ CES DEUX PHRASES (2026-09-13). Elles portaient
     « $ dépensés sur » et « $ — il reste » : le symbole était DANS le texte,
     donc toujours APRÈS le nombre — alors qu'en anglais il se pose devant
     (« $12.50 »). Les trous laissent `szArgentSymbole` le placer. */
  'de {0} à {1}': 'from {0} to {1}',
  '{0} dépensés sur {1} — il reste {2}.': '{0} spent of {1} — {2} remaining.',
  'Aucun plafond mensuel n’est posé': 'No monthly cap is set',
  '(fenêtre « Traitements d’image »).': '(« Image processing » window).',
  'Ce lot ne rentre pas dans le plafond.': 'This batch does not fit within the cap.',
  'Il reste de quoi en traiter': 'There is enough left to process',
  '— désélectionnez-en': '— deselect',
  ', ou relevez le plafond.': ', or raise the cap.',
  'Relevez le plafond mensuel, ou attendez le mois prochain.':
    'Raise the monthly cap, or wait for next month.',

  /* ── LE RENDU, ET LE BOUTON PAYANT QUI S ARME EN DEUX TEMPS ─────────────── */
  /* ⚠⚠ « UN CLIC DE PLUS LANCE UN VRAI RENDU PAYANT » est le dernier garde-fou
     avant la depense. Il reste aussi net en anglais. */
  'Aperçu gratuit en cours…': 'Free preview in progress…',
  'Génération en pleine qualité…': 'Generating at full quality…',
  'Aperçu prêt (gratuit).': 'Preview ready (free).',
  'Image générée.': 'Image generated.',
  'le fantôme habillé demande deux gestes : retirer le mannequin, puis poser le décor':
    'the ghost mannequin takes two steps: remove the model, then set the scene',
  'l’ agrandissement ×4 est un appel de plus, après le traitement':
    'the ×4 upscale is one more call, after the job',
  '👁 Aperçu —': '👁 Preview —',
  'Ce qu’il consomme, ce sont vos aperçus du mois —': 'What it uses up are your previews for the month —',
  'd’un coup — et le résultat sera filigrané .': 'at once — and the result will be watermarked .',
  'appels facturés ≈': 'billed calls ≈',
  'photo. Un mannequin virtuel n’en coûterait qu’un seul.':
    'photo. A virtual model would cost only one.',
  'Pourquoi :': 'Why:',
  'décochez l’agrandissement': 'untick the upscale',
  'passez au « Mannequin virtuel »': 'switch to « Virtual model »',
  'Pour n’en payer qu’un :': 'To pay for only one:',
  'Lancer l’aperçu': 'Start the preview',
  'Lancer —': 'Start —',
  'Confirmer (consomme des crédits)': 'Confirm (uses credits)',
  'Un clic de plus lance un vrai rendu payant.': 'One more click starts a real paid render.',

  /* ── LE MODE DE CONTROLE (les bancs) ────────────────────────────────────── */
  /* ⚠ Ce ne sont pas des textes de l interface : ils ne paraissent que sous le
     drapeau de controle. Ils ont une entree pour que la page anglaise n ait
     nulle part du francais — un banc qui tolere une exception en tolere deux. */
  'photo témoin': 'test photo',
  'le décor n’a pas pu être appliqué (témoin)': 'the scene could not be applied (test)',
  'Agrandissement ignoré : l’entrée dépasse 1000 px (témoin).':
    'Upscale skipped: the input is over 1000 px (test).',
  'Logo témoin': 'Test logo',
  'Logo témoin 2': 'Test logo 2',
  /* ══ LES CLES TELLES QUE LA *SOURCE* LES ECRIT ══════════════════════════════
   * ⚠⚠ POURQUOI CE BLOC. Le COMPTEUR lit le texte RENDU, ou le pictogramme d un
   * <span class="ic"> et le gras d un <strong> ont disparu. Le POSEUR, lui,
   * cherche dans la SOURCE. Une cle ecrite sous la forme rendue ne correspond a
   * rien — et pire : la cle COURTE qu elle contient, elle, se pose, et rend une
   * phrase moitie anglaise (« Priority haute — ce lot passe devant… »).
   * ➡ `langue-poser` liste ce qu il n a pas trouve ; `banc-langue-residuel`
   * tranche sur la page anglaise.
   * ⚠ LE BALISAGE VIT DANS LA CHAINE : la phrase reste entiere, et l anglais
   * place son gras ou sa grammaire le demande.
   * ══════════════════════════════════════════════════════════════════════════ */

  /* ── LES PHRASES COUPEES PAR UN <strong> ────────────────────────────────── */
  'l’ambiance qui s’applique. Cochée, <strong>vos réglages remplacent entièrement les ':
    'preset that applies. Ticked, <strong>your settings replace its own ',
  'siens</strong> — ce n’est pas un mélange des deux.':
    'entirely</strong> — it is not a blend of the two.',
  '« Préserver la teinte » garde la <strong>vraie couleur du tissu</strong> : c’est le seul choix sûr ':
    '« Preserve hue » keeps the <strong>true colour of the fabric</strong>: it is the only safe choice ',
  'Ajoutez-en un dans <strong>Configuration ▸ Logothèque</strong>, puis rouvrez cet écran.':
    'Add one under <strong>Configuration ▸ Logo library</strong>, then reopen this screen.',
  'Ce nom est celui du profil choisi : il sera <strong>remplacé</strong>.':
    'This name is the chosen profile’s: it will be <strong>replaced</strong>.',
  'Un profil porte déjà ce nom : il sera <strong>remplacé</strong>.':
    'A profile already has this name: it will be <strong>replaced</strong>.',
  'Facultatif, et <strong>facturé un appel de plus</strong>.':
    'Optional, and <strong>billed one more call</strong>.',
  /* ⚠⚠ CES DEUX-LA DISENT POURQUOI UN RENDU COUTE DEUX APPELS AU LIEU D UN.
     Les couper en morceaux ferait perdre la raison en gardant le chiffre. */
  'le <strong>vêtement sans mannequin</strong> avec décor, ombre ou lumière IA demande deux gestes : retirer le mannequin, puis poser le décor':
    'the <strong>garment without mannequin</strong> with an AI scene, shadow or light needs two steps: remove the mannequin, then add the scene',
  'l’<strong>agrandissement ×4</strong> est un appel de plus, après le traitement':
    'the <strong>×4 upscale</strong> is one more call, after the job',
  'Ce qu’il consomme, ce sont vos <strong>aperçus du mois</strong> — ':
    'What it uses up are your <strong>previews for the month</strong> — ',
  ' d’un coup — et le résultat sera <strong>filigrané</strong>.':
    ' at once — and the result will be <strong>watermarked</strong>.',
  'Priorité haute': 'High priority',
  '— ce lot passe devant ceux qui attendent.': '— this batch goes ahead of those waiting.',
  'Refaire celles déjà traitées.': 'Redo those already processed.',
  'Par défaut elles sont écartées :': 'By default they are set aside:',
  'Coût non estimé': 'Cost not estimated',
  '— le relais n’a pas': '— the relay did not',
  ', qu’il y ait cinq photos ou cinq cents.': ', whether there are five photos or five hundred.',
  'Aucun logo choisi.': 'No logo chosen.',
  'Poser le filigrane réglé à l’écran': 'Place the watermark as set on screen',
  'Appliquer la mise en scène de l’écran': 'Apply the staging from the screen',
  'Le service a ignoré': 'The service ignored',
  'Le décor n’a pas pu être appliqué :': 'The scene could not be applied:',
  'Ce traitement ne passe pas par Photoroom :': 'This job does not go through Photoroom:',
  'La photo d’intérieur ne suit pas un lot :': 'The inside photo does not follow a batch:',

  /* ── CE QUE LE PICTOGRAMME SEPARE DE SON TEXTE ──────────────────────────── */
  'Enregistrer…': 'Save…',
  'Enregistrer le profil': 'Save the profile',
  'Enregistrer dans la photothèque': 'Save to the photo library',
  'Enregistrer les': 'Save the',
  'Aperçu —': 'Preview —',

  /* ── LA LONGUE TRAINE : LES MOTS SEULS ─────────────────────────────────────
     ⚠⚠ Le compteur ne les voit PAS : `chainesProse` ecarte les chaines d un seul
     mot pour ne pas prendre un identifiant pour une phrase. Ce sont pourtant des
     etiquettes de glissiere, des pastilles et des onglets — lus a chaque usage. */
  'Intensité': 'Intensity',
  'Étendue': 'Spread',
  'Opacité': 'Opacity',
  'Lumière': 'Light',
  'Relumière': 'Relighting',
  'relumière': 'relighting',
  'Intérieur': 'Inside',
  'Détourage': 'Cut-out',
  'Décor': 'Scene',
  'décor': 'scene',
  'Préparation…': 'Preparing…',
  'Aperçu': 'Preview',
  'échec': 'failure',
  'facturé': 'billed',
  'enregistré': 'saved',
  'filigrané': 'watermarked',
  '(défaut)': '(default)',

  /* ── LES ATTRIBUTS QUI S AFFICHENT ──────────────────────────────────────── */
  'Choisissez d’abord une photo': 'Choose a photo first',
  'Position du rideau entre l’avant et l’après': 'Curtain position between before and after',
  /* ⚠ Le <strong> tombe sur le PARTICIPE seul : « Le service a <strong>ignoré</strong> : ».
     On garde la phrase entiere, gras compris — c est elle qui evite de chercher
     dans le resultat un reglage qui n est jamais parti. */
  'Le service a <strong>ignoré</strong> : ': 'The service <strong>ignored</strong>: ',
  /* ── TROIS CLES POUR LE COMPTEUR SEUL (orphelines EXPRES) ───────────────────
     Une case a cocher et son aide sont deux elements voisins : le texte RENDU
     les lit d un trait, la SOURCE les ecrit separement. Les morceaux sont deja
     traduits au-dessus ; ces trois entrees disent au compteur que la phrase
     entiere est DECIDEE. `langue-poser` les signalera comme introuvables : c est
     attendu, et `banc-langue-residuel` est a zero sur cette fenetre. */
  'Régler l’ombre moi-même Décochée, c’est l’ombre de':
    'Set the shadow myself Unticked, it is the shadow of the',
  'Agrandir ×4 Un appel de plus, facturé, après le':
    'Upscale ×4 One more call, billed, after the',
  '· aucun appel facturé Le filigrane est posé dans l’application,':
    '· no billed call The watermark is placed inside the application,',

  /* ══ CE QUE LE FAUX COMMENTAIRE CACHAIT (2026-09-13) ════════════════════════
   * ⚠⚠ `accept="image/*"` ouvrait ici deux commentaires FANTOMES : le poseur et
   * les deux bancs de langue etaient aveugles sur toute leur longueur.
   * ⚠ TROIS MOITIES DE PHRASE en sont sorties — « Save tous les reglages actuels
   * sous un nom », « Remove ce profil » : une cle courte deja posee, la longue
   * qui n a jamais correspondu, et une phrase juste dans aucune des deux
   * langues. On ecrit la phrase ENTIERE. */
  'Enregistrer tous les réglages actuels sous un nom': 'Save every current setting under a name',
  'Retirer ce profil': 'Remove this profile',

  /* ── LES INFOBULLES, LES TEXTES DE REMPLACEMENT ET LES EXEMPLES ──────────── */
  'Parcourir la photothèque en grand, avec aperçu': 'Browse the media library large, with a preview',
  'Nom de la recette': 'Recipe name',
  'Télécharger ce format': 'Download this size',
  'Glissez une photo ici, ou cliquez pour en choisir une':
    'Drop a photo here, or click to choose one',
  'Studio, fond blanc, un vêtement — JPEG ou PNG':
    'Studio, white background, one garment — JPEG or PNG',
  'Explorateur…': 'Browser…',
  /* ⚠ La forme RENDUE, pour le compteur : le signe vit dans son <span> dans la
     source, mais la page ecrite le lit d un seul tenant. */
  '🗂️ Explorateur…': '🗂️ Browser…',
  /* ⚠ Les deux volets du comparateur : leur `alt` est ce que le lecteur d ecran
     annonce pour distinguer la photo d origine du resultat. */
  'avant': 'before',
  'après': 'after',
  'résultat': 'result',
  /* ⚠ DEUX EXEMPLES DE NOM INTERNE — une recette de traitement et un lot. Ni
     l un ni l autre ne sort de l administration : ils suivent la langue du
     poste. */
  'Ex. : Collection automne — plage dorée': 'Ex.: Autumn collection — golden beach',
  'Collection automne — détourage': 'Autumn collection — cutout',

  /* ── LES MOTS SEULS (2026-09-13) ──────────────────────────────────────────
     ⚠⚠ CE SONT CEUX DE SA CAPTURE. Les étapes de la colonne de gauche vivent
     dans une TABLE du script — `{ cle: 'ambiance', t: 'Ambiance' }` — et le
     script les injecte à l'exécution : elles ne paraissent donc pas dans la
     page engendrée, que lit le compteur. Aucune ne porte d'accent, donc le
     résiduel ne les voyait pas non plus. « Ambiance » et « Agrandissement »
     s'affichaient en français sur l'écran anglais. */
  'Pose': 'Pose',
  'Neutre': 'Neutral',
  'Graine': 'Seed',
  'Agrandissement': 'Upscale',
  'Photo': 'Photo',
  /* ⚠ « Ambiance » EXISTE en anglais et s'y écrit pareil — mais l'entrée doit
     exister quand même : sans elle, rien ne distingue « décidé, et identique »
     de « oublié », et c'est précisément ce qui l'a laissé passer. */
  'Ambiance': 'Ambiance',
  'Ombres': 'Shadows',
  'Profil': 'Profile',
  'Recadrer': 'Crop',
  'Marges': 'Margins',

  /* ── LES FRAGMENTS EN MINUSCULES (2026-09-13) ───────────────────────────── */
  'le logo': 'the logo',
  'de ce profil': 'of this profile',
  'la pose du mannequin': 'the model’s pose',
  'le mannequin choisi': 'the chosen model',
  'en lot': 'in batch',
  /* ⚠ Les deux alternatives EN ENTIER, plus de « s » collé. */
  'photo en traitement': 'photo processing',
  'photos en traitement': 'photos processing',
  /* ⚠ LES DEUX FORMES. La SOURCE coupe la phrase avec un <em> ; la page RENDUE
     la lit d'un seul tenant. Le poseur voit la première, le compteur la
     seconde — il faut les deux. */
  'appels pour': 'calls for',
  'une seule': 'a single',
  'photo': 'photo',
  'appels pour une seule photo': 'calls for a single photo',
  /* ⚠ Sans le « $ » : voir la note de « {0} dépensés sur {1} ». */
  'pour cette': 'for this',

  /* ── La photo de l'explorateur dans l'aperçu, et ses flèches (2026-09-25) ── */
  'Rendu non enregistré': 'Render not saved',
  "Rendu non enregistré. Il sera perdu au changement de photo.": "Rendering not saved. It will be lost when the photo changes.",
  'Changer de photo': 'Switch photo',
  /* Le bouton en attente pendant un rendu (2026-09-25). */
  'Aperçu en cours…': 'Preview in progress…',
  'Génération en cours…': 'Generating…',
  'Lancement du lot…': 'Starting the batch…',
  // Les etapes facultatives, et le filigrane qui dit ce qu il attend (2026-09-25).
  'Facultatif · ignoré': 'Optional · skipped',
  // Recommencer, le brouillon et le cout du projet (2026-09-25).
  'Tout effacer : photo, réglages et rendu': 'Clear everything: photo, settings and render',
  '↺ Recommencer': '↺ Start over',
  'Recommencer ?': 'Start over?',
  'Recommencer': 'Start over',
  "Effacer la photo, les réglages et le rendu ?": "Clear the photo, settings and rendering?",
  'Le rendu payé n’est pas enregistré dans la photothèque.': 'The paid render is not saved in the photo library.',
  'Nouveau projet : tout est remis à zéro.': 'New project: everything is reset.',
  'Ce projet :': 'This project:',
  'crédits': 'credits',
  'crédit': 'credit',
  'restant': 'left',
  'aperçus gratuits': 'free previews',
  'aperçu gratuit': 'free preview',
  'Un projet du Studio': 'A Studio project',
  'Brouillon repris.': 'Draft restored.',
  // « Traiter ces 2 en lot… » : le « ces » n etait pas enveloppe.
  'ces': 'these',
  'Appliquer à la photo': 'Apply to the photo',
  'Choisissez un logo ci-dessus.': 'Choose a logo above.',
  "Chargement de l’image.": "Loading the image.",
  'Choisissez d’abord une photo.': 'Choose a photo first.',
  'S’applique à l’image de droite.': 'Applies to the image on the right.',
  'S’applique à la photo choisie, sans rendu et sans crédit.': 'Applies to the chosen photo — no render, no credit.',
  '« Produit à plat » ne se traite pas en lot : choisissez ci-dessous le traitement à appliquer.':
    '“Flat lay” can’t be run as a batch: choose below the treatment to apply.',
  '⚠ « Produit à plat » ne se traite pas en lot : choisissez ci-dessous le traitement à appliquer.':
    '⚠ “Flat lay” can’t be run as a batch: choose below the treatment to apply.',
  'Photo précédente': 'Previous photo',
  'Photo suivante': 'Next photo',
  'photo de départ': 'starting photo',
  'Chargement de la photo…': 'Loading the photo…',
  'Ouvrir': 'Open',
  'Filigrane / logo': 'Watermark / logo',
  /* Les contrôles de la photo d'intérieur, revenus (emportés en 4.57.0). */
  'intérieur du vêtement': 'inside of the garment',
  'Aucune photo d’intérieur.': 'No inside photo.',
  'Remplacer': 'Replace',
  'Choisir un fichier': 'Choose a file',
  'Facultatif': 'Optional',
  'ignoré': 'skipped',
  "posé": "applied",
  "Précédent": "Previous",
  "Suivant": "Next",
  "Passer": "Skip",
  "Choisissez d’abord une ambiance": "Choose a mood first",
  "Dernière étape — la génération se lance en bas de la fenêtre.": "Last step — generation starts at the bottom of the window.",
  "Aucune photo choisie": "No photo chosen",
  "Une ou plusieurs, dans la photothèque — studio, fond blanc, un vêtement.": "One or more, from the photo library — studio, white background, one garment.",
  "photos choisies": "photos chosen",
  "Ajouter ou changer des photos": "Add or change photos",
  "Enregistrer et formats": "Save and formats",
  "Original": "Original",
  "cadrage du rendu": "as rendered",
  "Filigrane ignoré — lancez la génération en bas de la fenêtre.": "Watermark skipped — start generation at the bottom of the window.",
  "Filigrane ignoré.": "Watermark skipped.",
  // 2026-10-15 : confirmations en boîte à part.
  "Le rendu en pleine qualité est un traitement payant : il consomme des crédits du service de génération d’images. Utilisez l’aperçu filigrané, gratuit, pour valider le résultat au préalable.": "Full-quality rendering is a paid process: it uses credits from the image generation service. Use the free watermarked preview to check the result first.",
  "Lancer le rendu payant": "Start the paid render",
  '1 appel facturé ≈ {0} — vérifié avant l’envoi.': '1 billed call ≈ {0} — checked before sending.',
  'Le prix a changé': 'The price changed',
  'Affiché : {0} — prix réel : {1} ({2} appel(s)). Rien n’a été lancé ni facturé.': 'Shown: {0} — actual price: {1} ({2} call(s)). Nothing was started or billed.',
  'Le prix a changé : à confirmer.': 'The price changed: please confirm.',
  'Annulé : rien n’a été facturé.': 'Cancelled: nothing was billed.',
  'Vêtement sans mannequin par The New Black ({1}, {2} crédit(s)) ≈ {0} — vérifié avant l’envoi.': 'Garment without mannequin by The New Black ({1}, {2} credit(s)) ≈ {0} — checked before sending.',
  'Retrait du mannequin par The New Black…': 'Removing the mannequin with The New Black…',
  'Fond transparent': 'Transparent background',
  'Le vêtement seul, sans fond : un PNG transparent.': 'The garment alone, no background: a transparent PNG.',
  'Lance tout de suite, avec les réglages par défaut': 'Starts right away, with the default settings',
  'Générer maintenant': 'Generate now',
  'Calculé au tarif réel des services, selon les options choisies': 'Calculated at the services’ real rates, from the options chosen',
  'Coût estimé :': 'Estimated cost:',
  '{0} appels': '{0} calls',
  'Coût estimé : {0}.': 'Estimated cost: {0}.',
  'Coût estimé': 'Estimated cost',
  'Appels facturés': 'Billed calls',
  'Lancer — {0}': 'Start — {0}',
  "Traitement payant (The New Black). Prix vérifié avant l’envoi.": "Paid processing (The New Black). Price checked before sending.",
  // (2026-10-18) les paliers The New Black et ses refus nommés
  'Qualité The New Black': 'The New Black quality',
  'Standard (1K) sans case cochée ; une case monte la résolution, et le prix.': 'Standard (1K) with no box ticked; a box raises the resolution, and the price.',
  '2K — Pro': '2K — Pro',
  '4K — Ultra': '4K — Ultra',
  "Clé The New Black manquante (Configuration › Sécurité).": "The New Black key missing (Configuration › Security).",
  'The New Black refuse la clé configurée. Rien n’a été lancé.': 'The New Black rejects the configured key. Nothing was started.',
  'Crédits The New Black insuffisants pour ce palier. Rien n’a été lancé.': 'Not enough The New Black credits for this tier. Nothing was started.',
  'The New Black n’a pas pu générer l’image ; les crédits sont remboursés.': 'The New Black could not generate the image; the credits are refunded.',
  "Délai dépassé. Image disponible dans votre compte The New Black.": "Timed out. Image available in your The New Black account.",
  'The New Black est injoignable. Rien n’a été lancé.': 'The New Black cannot be reached. Nothing was started.',
  'The New Black a refusé la demande.': 'The New Black refused the request.',
  'Le détourage du vêtement généré a échoué.': 'Cutting out the generated garment failed.',
  'Plafond mensuel de dépense atteint.': 'Monthly spending ceiling reached.',
  /* ── Le Studio rattaché au produit (2026-10-19) ── */
  "la photo source": "the source photo",
  "le devant de {p}": "the front of {p}",
  "le dos de {p}": "the back of {p}",
  "Produit": "Product",
  "non enregistré": "not saved",
  "Ne plus rattacher à ce produit": "Stop linking to this product",
  "Nom, SKU ou code-barres…": "Name, SKU or barcode…",
  "Rôle de la photo": "Photo role",
  "Devant": "Front",
  "Dos": "Back",
  "Autre": "Other",
  "Référence couleur :": "Colour reference:",
  "Choisissez une référence de couleur.": "Choose a colour reference.",
  "Harmoniser avec…": "Match with…",
  "Tapez au moins deux caractères, ou scannez le code-barres.": "Type at least two characters, or scan the barcode.",
  "Aucun produit ne correspond.": "No product matches.",
  "Photos rattachées à {p} — rôle : {r}.": "Photos linked to {p} — role: {r}.",
  "Photos rattachées à {p}. Profil «": "Photos linked to {p}. Profile “",
  "» repris : c’est celui de vos": "” reused: it is the one for your",
  "Aucune photo à proposer : choisissez d’abord une photo dans l’explorateur.": "No photo to offer: first choose a photo in the explorer.",
  "Harmoniser la couleur avec…": "Match the colour with…",
  "Teinte comparée à la photo de référence.": "Colour compared with the reference photo.",
  "Annuler": "Cancel",
  "Teinte contre {r} : écart ΔE {e}": "Colour against {r}: ΔE {e}",
  "la teinte diffère (pas le même vêtement ?)": "the hue differs (not the same garment?)",
  "nettement plus claire ou plus foncée": "clearly lighter or darker",
  "Mesure de la teinte…": "Measuring the colour…",
  "Placer dans la fiche — {r}": "Place on the product — {r}",
  "La teinte s’écarte de la référence": "The colour differs from the reference",
  "Comparé à {r}, le vêtement a un écart de ΔE {e}.": "Compared with {r}, the garment differs by ΔE {e}.",
  "Sa teinte diffère de {t}° : vérifiez qu’il s’agit bien du même vêtement.": "Its hue differs by {t}°: check that it is the same garment.",
  "Garder tel quel": "Keep as is",
  "Harmoniser, puis continuer": "Match, then continue",
  "Rien n’a été enregistré.": "Nothing was saved.",
  "Harmonisation de la teinte…": "Matching the colour…",
  "Teinte harmonisée sur {r}.": "Colour matched to {r}.",
  "Placement dans la fiche…": "Placing on the product…",
  "Envoyée à l’assistant de la fiche ({r}) — il la pose dans sa case.": "Sent to the product assistant ({r}) — it places it in its slot.",
  "Photo proposée dans la fiche. Enregistrez pour l’associer.": "Photo suggested in the record. Save to associate it.",
    "Nouvel article": "New item",
    "Pas de photo du dos": "No back photo",
  "Aucune photo": "No photo",
  "Fond": "Background",
  "Choisissez les photos, la présentation et le fond, puis générez : les photos reviennent toutes seules dans la fiche. Le devant sert de référence de couleur au dos.": "Choose the photos, the presentation and the background, then generate: the photos go back into the product sheet automatically. The front is the colour reference for the back.",
  "1. Les photos": "1. The photos",
  "2. La présentation": "2. The presentation",
  "Toutes les options du Studio…": "All Studio options…",
  "Générer et placer dans la fiche": "Generate and place in the sheet",
  "Photos placées dans la fiche.": "Photos placed in the sheet.",
  "Placée dans la fiche": "Placed in the sheet",
  "Harmonisation de la couleur sur le devant…": "Matching the colour to the front…",
  "Photos de « {p} »": "Photos of “{p}”",
  "Génération…": "Generating…",
  "Changer…": "Change…",
  "Ajouter…": "Add…",
  "Décrivez la scène dans les réglages avancés.": "Describe the scene in the advanced settings.",
  "Défroisser le vêtement": "Remove garment wrinkles",
  "même prix": "same price",
  /* (2026-10-25, audit) des textes visibles qui restaient en français dans l interface anglaise, en phrases entières */
  "Le prix a changé. Vérifiez-le avant de relancer.": "The price has changed. Check it before restarting.",
  "Le prix a changé : {0}. Rien n’a été lancé — relancez pour confirmer ce prix.": "The price changed: {0}. Nothing was started — start again to confirm this price.",
  "Prioritaire": "Prioritized",
  "Prioriser": "Prioritize",
  "Photo {0} sur {1} — {2}": "Photo {0} of {1} — {2}",
  "{0} sur {1}": "{0} of {1}",
  "expression neutre": "neutral expression",
  "Expression": "Expression",
  "vide = au hasard": "empty = random",
  "Un appel de plus, facturé, après le traitement.": "One more billed call, after the processing.",
  "Mode": "Mode",
  "active": "on",
  "l’ambiance": "the ambiance",
  "{0} et {1}": "{0} and {1}",
  "l’agrandissement": "the upscale",
  "Enregistrement {0} sur {1} — {2}…": "Saving {0} of {1} — {2}…",
  "Format {0} enregistré dans la photothèque.": "Format {0} saved to the photo library.",
  "ambiance {0}": "ambiance {0}",
  "{0} à {1}": "{0} to {1}",
  "Ces {0} photos ont déjà ce traitement. Cochez « Refaire » pour les repasser.": "These {0} photos already have this processing. Check “Redo” to process them again.",
  "{0}, ou {1}": "{0}, or {1}",
  "Le rendu en pleine qualité est un traitement payant : il consomme des crédits du service de génération d’images.": "The full-quality render is a paid process: it uses credits from the image generation service.",
  'Uniformiser le cadrage des photos déjà en place (même hauteur, centrées)': 'Make the framing of existing photos uniform (same height, centred)',
  'Uniformiser le cadrage des photos': 'Make photo framing uniform',
  "Les photos sur fond uni seront recadrées au même gabarit.": "Photos on a plain background will be reframed to the same template.",
  'Originales': 'Originals',
  'gardées 30 jours dans le stockage (retour possible)': 'kept 30 days in storage (can be restored)',
  'Durée': 'Duration',
  'quelques secondes par photo — la fenêtre peut rester ouverte en arrière-plan': 'a few seconds per photo — the window can stay open in the background',
  'Recadrer les photos': 'Reframe the photos',
  'Recadrage des photos en cours…': 'Reframing photos…',
  'Cadrage uniformisé :': 'Framing made uniform:',
  'photo(s) recadrée(s) dans': 'photo(s) reframed in',
  'fiche(s)': 'product(s)',
  'déjà au gabarit ou sur fond chargé': 'already at template or on a busy background',
  'illisible(s)': 'unreadable',
  // Les boîtes devenues de vraies fenêtres (szConfirmer, 2026-11-27)
  'Retirer le profil': 'Remove the profile',
  'Recommencer le projet': 'Start the project over',
  "Remplace le décor de l’ambiance.": "Replaces the ambiance’s setting.",
  "Expression du mannequin.": "Model’s expression.",
  "Vos réglages remplacent ceux de l’ambiance.": "Your settings replace those of the ambiance.",
  "« Préserver la teinte » : couleur fidèle du tissu.": "“Preserve colour”: true-to-life fabric colour.",
  "Choisissez les photos, la présentation et le fond, puis générez.": "Choose the photos, presentation and background, then generate.",
  "» sera supprimé. Les réglages affichés sont conservés.": "” will be deleted. The settings shown are kept.",
  "Ambiance, mise en scène et réglages avancés sans effet sur ce traitement.": "Ambiance, staging and advanced settings have no effect on this processing.",
  "« Produit à plat » non offert en lot. Choisissez un autre traitement.": "“Flat product” not available in batches. Choose another processing.",
  "Facturation par photo. Traitement en arrière-plan.": "Billed per photo. Processing in the background.",
  "deux étapes : retrait du mannequin, puis décor": "two steps: mannequin removal, then setting",
  "Vêtement sans mannequin, The New Black ({1}, {2} crédit(s)) ≈ {0}": "Garment without mannequin, The New Black ({1}, {2} credit(s)) ≈ {0}",
  "Traitement payant.": "Paid processing.",
  "Au hasard, vendeuse (défaut)": "Random, sales-oriented (default)",
  "Trois-quarts": "Three-quarter",
  "Main sur la hanche": "Hand on hip",
  "Décontractée": "Relaxed",
  "Regard de côté": "Looking to the side",
  "Cadrage": "Framing",
  "En entier": "Full length",
  "Rapproché": "Close-up",
  "Personne en entier, ou coupée sous les genoux.": "Full-length person, or cropped below the knees.",
  "Bijou HD": "HD jewelry",
  "Petite photo refaite en photo de catalogue : fond blanc, métal net, parties cachées complétées": "Small photo remade as a catalogue photo: white background, crisp metal, hidden parts completed",
  "Quelque chose à corriger ?": "Anything to correct?",
  "Ex. : les deux gouttes se touchent, l’or est plus jaune": "E.g.: the two drops touch, the gold is more yellow",
  "Écrivez-le, puis générez de nouveau : une génération de plus est facturée.": "Write it down, then generate again: one more generation is billed.",
  "Le bijou est refait en HD — environ une minute…": "Remaking the jewelry in HD — about a minute…",
  "Bijou prêt : comparez-le à l’original avant de l’enregistrer.": "Jewelry ready: compare it with the original before saving it.",
  "Comment l’article est présenté.": "How the item is presented.",
  "Le bijou HD n’est pas encore disponible sur le serveur. Rien n’a été lancé.": "HD jewelry is not available on the server yet. Nothing was started.",
  "Le service d’image n’a pas répondu comme prévu.": "The image service did not respond as expected.",
  "Le prix n’a pas pu être vérifié. Rien n’a été lancé.": "The price could not be checked. Nothing was started.",
};
