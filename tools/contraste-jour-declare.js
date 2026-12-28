/* ============================================================================
   contraste-jour-declare.js - LA DETTE DE LISIBILITE DU MODE JOUR, CHIFFREE
   ----------------------------------------------------------------------------
   Lu par tools/banc-contraste-jour.js.

   ETAT AU 2026-09-04, apres la conversion en jetons.
   AVANT : 2 300 declarations de couleur de texte ecrites en dur dans les 91
   fenetres, presque toutes des couleurs de mode SOMBRE posees sur le fond CLAIR
   du mode jour. #8fa1b8 a lui seul : 828 endroits, 91 fenetres, ratio 2.36.
   APRES : 111 declarations, 50 couleurs. 96 % de la dette fermee en posant
   DIX-HUIT jetons dans le socle (voir la fiche en tete de CSS_SOCLE).

   CE QUI RESTE, ET POURQUOI ON S ARRETE LA. Chaque ligne ci-dessous est une
   nuance UNIQUE employee a un ou six endroits : #bcd2f0, #e6c14a, #f0c987...
   Les convertir toutes demanderait une cinquantaine de jetons pour une
   cinquantaine d emplois, c est-a-dire troquer une dette contre une autre.

   ⚠ CE NOMBRE EST UN PLAFOND, PAS UN CONSTAT. Le banc refuse une couleur NEUVE
   sous le seuil, et refuse qu un de ces nombres MONTE. On peut donc fermer la
   queue par morceaux sans qu une regression se glisse au milieu. Quand un
   nombre baisse, le banc le DIT et demande de resserrer : sans ca le cliquet
   rouvre ce qu on vient de fermer.
   ⚠ LA BONNE FACON DE FERMER UNE LIGNE : rattacher la nuance a un jeton
   existant quand elle en est un quasi-doublon (l ecart de canal doit rester
   sous ~12, sinon le mode NUIT change visiblement et personne ne l a demande),
   sinon poser une reprise html.jour locale pour ce selecteur precis.
   ============================================================================ */

module.exports = {
  RESTE: {
  /* ⚠ L ÉCRAN FILMÉ DE L ENCAN (2026-10-20) : un écran de DIFFUSION, sur son propre fond NOIR fixe (#111111),
     forcé dans les deux modes (html.jour body compris) — c est la caméra du direct qui le lit. Le banc mesure ces
     encres contre le fond de jour, qu elles ne touchent jamais ; au rendu, banc-contraste-rendu les trouve toutes
     au-dessus du seuil, de jour comme de nuit. */
  "#d9a86c": 8,           // 1.92  encan-ecran.js — le caramel Sandriza, sur noir
  "#c9c2b8": 7,           // 1.58  encan-ecran.js — libellés secondaires, sur noir
  "#f8f6f3": 3,           // 1.04  encan-ecran.js — le crème, sur noir
  "#e4ded5": 1,           // 1.19  encan-ecran.js — consignes de l adjudication, sur noir
  /* ⚠ LE BLANC DU PLAN DE TRAVAIL DE L EDITEUR, ET IL NE SE CONVERTIRA JAMAIS :
     ce n est pas une couleur d interface, c est du PAPIER. Une etiquette sort
     blanche de l imprimante de jour comme de nuit ; teinter la scene ferait
     choisir des couleurs de texte lisibles sur un fond qui n existe pas, et le
     defaut ne se verrait qu une fois imprime. Le damier autour dit deja ce qui
     est transparent — c est lui qui empeche de confondre blanc et vide. */
  "#e9cda8": 2,           // 1.36  accueil.js (2026-11-27) — le doré du surtitre et du mot en italique de l APERÇU des bannières des saisons, posé sur la VIDÉO (toujours sombre), comme sur la boutique
  "#fff": 5,              // (2026-11-27 : +2, dialogue.js — le texte BLANC du bouton rouge « Supprimer définitivement », toujours sur son rouge #dc2626 (4.83), jamais sur le fond de la fenêtre) (2026-11-27 : +2, bannières des saisons — le texte et le compteur de l APERÇU VIDÉO, toujours sur la vidéo sombre) 1.12  promo-editeur.js (.scene — le papier) ; accueil.js (2026-10-27) : le texte du héro et du bouton de l APERÇU, posés sur le héro sombre et le bouton #1f1a16 de la boutique, jamais sur le fond de la fenêtre
  /* ⚠ LES ETIQUETTES « AVANT » / « APRES » DU RIDEAU DU STUDIO (2026-09-30) : elles
     sont posees sur une PASTILLE SOMBRE fixe (rgba(8,12,20,.72)) par-dessus la photo,
     dans les deux modes. Le banc les mesure contre le fond de jour, qu elles ne
     touchent jamais. Elles prenaient --tx-bleute, qui vaut #5f666c EN JOUR : du gris
     fonce sur presque noir, illisible (vu a la capture). Encre claire dans les deux
     modes, donc ecrite en dur. */
  "#f1ece4": 1,           // 1.05  1 fenetre : studio.js (.cmp .cet — sur pastille sombre)
  /* ⚠ LES ETIQUETTES « 3D » ET « GLISSER POUR TOURNER » DE L APERCU DE LA FICHE (atelier.js, 2026-10-18) : posees
     sur une PASTILLE SOMBRE fixe (rgba(28,27,24,.86)) par-dessus la scene creme du vetement, dans les deux modes.
     Le banc les mesure contre le fond de jour, qu elles ne touchent jamais (contraste reel au rendu : > 4.5). */
  "#f6f1e8": 2,           // 1.00  1 fenetre : atelier.js (.at-scene-3d, .at-scene-aide — sur pastille sombre)
  /* ⚠ LA CARTE-CADEAU EN APERCU (2026-10-04) : un OBJET dessine, sur son propre
     degrade marine fixe, comme la carte que le client recoit — il ne change pas
     avec le mode. Le banc mesure ces encres contre le fond de jour, qu elles ne
     touchent jamais (contraste reel sur le degrade : > 9). */
  "#f7efe2": 2,           // 1.02  cartescadeaux.js (.gc-carte, .gc-mini — la carte en petit dans la liste, 2026-10-15) : texte SUR le degrade sombre de la carte, pas sur le fond de jour
  "#f0d6a0": 1,           // 1.26  cartescadeaux.js (.gc-marque, .gc-mini b) : idem, sur le degrade de la carte
  /* ⚠ LA VISIONNEUSE DE LA PHOTOTHEQUE (2026-10-14, sa demande) : une table lumineuse
     TOUJOURS SOMBRE (rgba(8,9,12,.97)), jour comme nuit — la photo seule. Le banc mesure
     son encre contre le fond de jour, qu elle ne touche jamais (contraste reel : > 14). */
  "#e2e8f0": 5,           // 1.10  1 fenetre : photos.js (.visio)
  /* ⚠ L IMPORTATION DE PHOTOS (2026-12-28) : etiquettes posees SUR LES PHOTOS, dans une pastille sombre FIXE
     (rgba(10,14,22,.72 a .8)), et la visionneuse (#ip-zoom, voile rgba(6,9,15,.82)) — sombres de jour comme de nuit.
     Le banc les mesure contre le fond de jour, qu elles ne touchent jamais. Contraste reel au PIRE cas (photo blanche
     dessous) : 5.23 a 8.36. Un jeton --tx* y deviendrait fonce sur fonce, de jour. */
  "#e8e6e1": 6,           // 1.11  import-photos.js (.iz-lb, .ph-n, .ph-dep, .ph-bd, .ph-role, .qc-av .lb)
  "#cfd6e0": 2,           // 1.31  import-photos.js (#ip-zoom .iz-vide, .iz-pied)
  "#f3d9ae": 1,           // 1.22  import-photos.js (select.ph-pc)
  "#fca5a5": 1,           // 1.70  import-photos.js (.ph-bd .non)
  "#86efac": 2,           // produit.js (.lgstk.enstock — reprise html.jour en #166534), import-photos.js (.ph-bd .ok — sur pastille sombre)
  "#bcd2f0": 6,           // 1.38  6 fenetre(s) : analytics.js, images.js, paiements-config.js…
  "#dcc39b": 5,           // 1.52  4 fenetre(s) : campagnes.js, studio.js, telephonie.js…
  "#fcd34d": 1,           // import-photos.js (.ph-bd .att — sur pastille sombre)
  "#fde68a": 5,           // 1.11  3 fenetre(s) : campagnes.js, commandes.js, statistiques.js
  "#86e5a8": 3,           // 1.36  3 fenetre(s) : expedition.js, remboursement.js, retour.js
  "#e08a8a": 1,           // 2.30  2 fenetre(s) : fal.js, studio.js
  "#6b7280": 1,           // 4.32  2 fenetre(s) : produit.js, promo.js
  "#dbe7fb": 2,           // 1.11  2 fenetre(s) : analytics.js, images.js
  "#93e6b5": 1,           // 1.32  1 fenetre(s) : chat-config.js
  "#a67c4e": 1,           // 3.34  1 fenetre(s) : pages.js
  "#a6a8f6": 1,           // 1.96  1 fenetre(s) : pages.js
  "#a9c9f7": 1,           // 1.51  1 fenetre(s) : retour.js
  "#a9e6c6": 1,           // 1.27  1 fenetre(s) : images.js
  "#b45309": 1,           // 4.49  1 fenetre(s) : promo.js
  "#cfe0f5": 1,           // 1.20  1 fenetre(s) : icones.js
  "#d3f6e4": 1,           // 1.04  1 fenetre(s) : images.js
  "#d9bd94": 1,           // 1.61  1 fenetre(s) : pages.js
  "#dcfce7": 1,           // 1.02  1 fenetre(s) : commandes.js
  "#e0c49a": 1,           // 1.50  1 fenetre(s) : pages.js
  "#e2c79b": 1,           // 1.46  1 fenetre(s) : securite.js
  "#e8d08a": 1,           // 1.36  1 fenetre(s) : chat-config.js
  "#f0a05a": 1,           // 1.90  1 fenetre(s) : explorateur.js
  "#f4b4b4": 1,           // 1.56  1 fenetre(s) : config-navigation.js
  "#f6bdbd": 1,           // 1.45  1 fenetre(s) : images.js
  "#fbe3b0": 1,           // 1.12  1 fenetre(s) : fal.js
  "#ffd9d9": 1,           // 1.16  1 fenetre(s) : images.js
  "#c9b8fa": 1,           // 1.60  objectifs.js — pastille « Défi », nuit seulement : html.jour .pill.defi la reprend en #5b3fa0
  },
};
