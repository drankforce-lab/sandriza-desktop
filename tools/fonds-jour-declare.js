'use strict';

/*
 * LES COULEURS SOMBRES QUI RESTENT SOMBRES EN MODE JOUR, ET POURQUOI C'EST JUSTE.
 * =============================================================================
 * Un fond ou une bordure sombre sans reprise `html.jour` est presque toujours un
 * defaut : la fenetre passe en clair et cette piece-la reste noire. Presque —
 * pas toujours. Une PASTILLE PLEINE (bouton d'action, badge d'etat) porte une
 * couleur qui SIGNIFIE quelque chose : l'or de la charte, le rouge d'un danger,
 * le vert d'un succes, le violet d'un paiement. Ces couleurs-la ne
 * s'eclaircissent pas d'un mode a l'autre, comme le rouge d'un feu.
 *
 * La regle pour entrer ici : la piece est PEINTE d'une couleur qui porte un sens,
 * et son texte reste lisible dessus dans les DEUX modes (le banc du contraste
 * verifie ce ratio, il n'accorde aucune dispense la-dessus). Une SURFACE —
 * panneau, bandeau, corps de document, piste de bascule, contour de carte — n'a
 * jamais sa place ici : elle doit recevoir sa reprise `html.jour`, ou employer un
 * jeton translucide (`var(--vNN)`) qui s'inverse tout seul.
 */

module.exports = {

  /* Fonds pleins dont la couleur porte un sens.
     ⚠ Les boutons colores (button.paie, button.rouge) n'y sont PAS : ce sont des
     <button>, et la reprise generique du mode jour les repeint en blanc
     (html.jour button, 0,1,2 contre 0,1,1). Ils ont donc leur propre reprise
     html.jour dans leur fenetre — sans quoi le bouton de paiement perdait sa
     couleur en plein jour. Trouve par ce banc meme, le 2026-09-04. */
  fonds: {
    /* L'ÉCRAN FILMÉ DE L'ENCAN (2026-10-20) : un écran de DIFFUSION, sombre quel que soit le thème du poste —
       c'est la caméra du direct qui le regarde, pas l'animatrice ; il reste noir et caramel, en jour comme en nuit. */
    'encan-ecran.js': { 'html,body': '#111111', '.temps.plus': '#241C12', '.barre': '#2B2B2B' },
    // Atelier (lot 5) : la pastille ROUGE d'un contrôle avant impression en erreur — le rouge EST le message.
    'atelier.js': { '.mo-ctl.err i': '#DC2626' },
    /* Gabarits courriel (2026-11-24) : l'APERÇU du courriel que reçoit la cliente — le bandeau du logo Sz EST noir
       dans le courriel, quel que soit le thème du poste ; la pastille de la liste en est le rappel. */
    'gabarits.js': { '.apercu .head.logo': '#111', '.swatch .b1.logo': '#111' },
    // (2026-12-02) la pastille du LOGO (adm-mono.png) de l'écran de chargement du cadre : le bleu nuit de l'administration, en jour comme en nuit.
    'cadre.js': { '.att-s': '#1a2035' },
    'chat-config.js': { '.b.prim': '#8f6f42' },
    'commandes.js': { '.badge2.vertf': '#166534', '.banniere': '#7f1d1d', '.ctx .warn': '#7f1d1d' },
    'config-navigation.js': { 'button.danger.arme': '#7f1d1d' },
    'explorateur.js': { '.prim': '#8f6f42' },
    // Aperçu de la page d'accueil (2026-10-27) ; bannières des saisons (2026-11-27) : l'aperçu et les vignettes sont
    // des ÉCRANS VIDÉO — noirs le jour comme la nuit, comme le lecteur de la boutique.
    'accueil.js': { '.ap .ap-ban i': '#1f1a16', '.ss-ap': '#000', '.ss-p .vg': '#000' },
    // Apercu du badge de fiche produit (2026-10-04) : les couleurs de la BOUTIQUE.
    'promotions.js': { '.bdg': '#7d5f36', '.bdg.success': '#15803d', '.bdg.error': '#b91c1c', '.bdg.info': '#1d4ed8', '.bdg.warning': '#c2410c' },
    /* ⚠ `button.vert` N EST PAS ICI, ET C EST LE BON CHOIX — appris le
       2026-09-17 (#122). Il a d abord été déclaré ici ; le banc l a refusé comme
       PÉRIMÉ, et il avait raison : la dispense n est pas la bonne réponse quand
       la règle peut recevoir sa VRAIE reprise. `inventaire.js` lui donne donc un
       `html.jour button.vert`, exactement comme `button.rouge` à côté.
       ➡ Une dispense est pour ce qu on ne PEUT pas reprendre ; pas pour ce qu on
         n a pas repris. */
    'inventaire.js': { '.badge.finale': '#dc2626' },
    // (2026-12-28) le rail de la barre d'avancement POSÉE SUR LA PHOTO, dans un voile sombre fixe (rgba(10,14,20,.55)) : sombre dans les deux modes.
    'import-photos.js': { '.st-ph .st-pct i': '#6d7178' },
    'invmeta.js': { 'button.ic.plus': '#8f6f42' },
    'newsletter.js': { '.pop .cta': '#8f6f42' },
    'produit.js': { '.vue .x:hover,.vign .x:hover': '#e04141' },
    'studio.js': { '.jeton.prim': '#8f6f42' },
    /* La VISIONNEUSE des photos (2026-10-14) : un plein cadre NOIR dans les deux modes, comme toute visionneuse -
       une photo se juge sur fond sombre. Ses boutons y flottent : ils restent sombres avec elle (texte #e2e8f0,
       declare au contraste de jour). Ce n'est pas une surface de la fenetre : la fenetre, elle, passe en clair. */
    'photos.js': { 'html .visio button,html.jour .visio button': '#2b2b2b', 'html .visio button:hover,html.jour .visio button:hover': '#3a3a3a' },
  },

  /* Bordures dont la couleur porte un sens : le rouge encadre ce qui est
     dangereux ou definitif, dans les deux modes. Les contours de SURFACE, eux,
     sont passes aux jetons translucides le 2026-09-04 (79 declarations). */
  bordures: {
    // (2026-12-28) le CONTOUR D'UN TÉLÉPHONE autour de l'aperçu de la boutique : un appareil dessiné, sombre dans les deux modes.
    'import-photos.js': { '.rd-scene.tel iframe': '#2a3240' },
    // L'écran filmé de l'encan : toujours sombre (voir « fonds »).
    'encan-ecran.js': { '.pastille.vide': '#3A3A3A', '.regles': '#3A3A3A', '.cadre': '#3A3A3A' },
    'config-navigation.js': { 'button.danger.arme': '#b91c1c' },
    'liquidation.js': { '.resume.vfin': '#dc2626' },
  },
};
