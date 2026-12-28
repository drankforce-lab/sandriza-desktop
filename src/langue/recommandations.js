'use strict';

/*
 * RECOMMANDATIONS — les deux langues
 * =============================================================================
 * ⚠⚠⚠ DEUX CHAMPS, DEUX REGLES OPPOSEES, ET C EST LE SEUL PIEGE DE CET ECRAN.
 *   · « Nom interne » ne sort jamais de l administration : son exemple se
 *     traduit, il aide celle qui tape ;
 *   · « Titre affiche » est ce que LA CLIENTE LIT sur la fiche produit de la
 *     boutique — laquelle est en francais. Son exemple reste donc EN FRANCAIS,
 *     avec une entree qui rend le meme texte : proposer « You may also like »
 *     ferait taper de l anglais dans une boutique francophone.
 * C est la meme regle que les suggestions des messages telephoniques, et elle
 * se decide champ par champ, jamais ecran par ecran.
 *
 * ⚠⚠ L ORDRE DES REGLES EST LEUR SENS : « une regle plus haute passe avant —
 * c est elle que le client voit EN PREMIER sur une fiche ». Sans cette phrase,
 * on deplace des lignes sans savoir ce qu on change pour la boutique.
 *
 * ⚠ UNE SUPPRESSION QUI SE RATTRAPE DOIT LE DIRE : « elles ne sont pas
 * detruites : vous pouvez les remettre en service » (regles par defaut) et
 * « — restaurable plus bas ». A l inverse, l effacement des liaisons manuelles
 * est DEFINITIF, et la phrase le dit sans detour.
 *
 * ⚠ LES TYPES DE REGLES viennent du SERVEUR (`D.types`) : leurs libelles sont
 * ses mots. Les noms de produits et de styles sont de la DONNEE.
 */

module.exports = {
  /* Les DEUX alternatives en entier — voir tools/banc-pluriel-colle.js. */
  'Tout sélectionner': 'Select all',
  'article': 'item',
  'articles': 'items',
  'retenu': 'kept',
  'retenus': 'kept',
  /* ── L EN-TETE ──────────────────────────────────────────────────────────── */
  'Recommandations — Administration Sandriza': 'Recommendations — Sandriza Administration',
  'Recommandations': 'Recommendations',
  'Recommandations indisponibles': 'Recommendations unavailable',
  'Votre rôle ne donne pas accès aux recommandations.':
    'Your role does not give access to recommendations.',
  'Consultation seulement.': 'Viewing only.',

  /* ── LES REFUS ──────────────────────────────────────────────────────────── */
  'Cet élément n’existe plus.': 'This item no longer exists.',
  'Le nom interne est requis.': 'The internal name is required.',
  'Le titre affiché est requis.': 'The displayed title is required.',
  'Cette règle est déjà au bout de la liste.': 'This rule is already at the end of the list.',
  'Échec :': 'Failed:',
  'Catalogue illisible :': 'Catalogue unreadable:',
  'Lecture du catalogue…': 'Reading the catalogue…',

  /* ── LE FORMULAIRE D UNE REGLE ──────────────────────────────────────────── */
  'Nouvelle règle': 'New rule',
  '+ Nouvelle règle': '+ New rule',
  'Modifier la règle': 'Edit the rule',
  'Type de règle': 'Rule type',
  'Nom interne *': 'Internal name *',
  'Titre affiché *': 'Displayed title *',
  'Sous-titre (optionnel)': 'Subtitle (optional)',
  'Description courte': 'Short description',
  'Articles max (1 à 16)': 'Max items (1 to 16)',
  'Afficher sur': 'Show on',
  'Fiche produit': 'Product page',
  'Créer la règle': 'Create the rule',
  'Règle «': 'Rule «',
  '» créée.': '» created.',
  'Règle mise à jour.': 'Rule updated.',
  'Panier': 'Basket',
  'Accueil': 'Home',

  /* ── L ORDRE, QUI EST LE SENS MEME DES REGLES ───────────────────────────── */
  /* ⚠⚠ SANS CETTE PHRASE, ON DEPLACE DES LIGNES SANS SAVOIR CE QU ON CHANGE. */
  'Ordre d’affichage': 'Display order',
  'Une règle plus haute passe avant :': 'A rule higher up comes first:',
  'c’est elle que le client voit en premier sur une fiche.':
    'it is the one the customer sees first on a product page.',
  'Ordre modifié — «': 'Order changed — «',
  '» a changé de place.': '» has moved.',

  /* ── LA LISTE DES REGLES ────────────────────────────────────────────────── */
  'Aucune règle pour l’instant': 'No rule yet',
  '— utilisez « + Nouvelle règle » ci-dessus pour en créer une.':
    '— use « + New rule » above to create one.',
  'Règle Type Affichée sur': 'Rule Type Shown on',
  'Max État': 'Max Status',
  'Règle': 'Rule',
  'Type': 'Type',
  'Affichée sur': 'Shown on',
  'État': 'Status',
  'par défaut': 'default',
  'activée.': 'enabled.',
  'désactivée.': 'disabled.',
  /* ⚠ UNE SUPPRESSION QUI SE RATTRAPE LE DIT — sinon on n ose plus rien retirer. */
  'Règles par défaut retirées': 'Default rules removed',
  'Elles ne sont pas détruites :': 'They are not destroyed:',
  'vous pouvez les remettre en service.': 'you can put them back into service.',
  'Cliquez « Confirmer ? » — cette règle par défaut sera retirée, mais vous pourrez la restaurer.':
    'Click « Confirm? » — this default rule will be removed, but you will be able to restore it.',
  'Cliquez « Confirmer ? » pour supprimer cette règle.':
    'Click « Confirm? » to delete this rule.',
  '» supprimée': '» deleted',
  '— restaurable plus bas.': '— restorable below.',
  '» remise en service.': '» put back into service.',

  /* ── LES LIAISONS MANUELLES ─────────────────────────────────────────────── */
  /* ⚠⚠ CELLE-LA EST DEFINITIVE, et la phrase le dit sans detour. */
  'Liaisons manuelles': 'Manual links',
  'Associer des produits': 'Link products together',
  'Produit source': 'Source product',
  '— Choisir le produit source —': '— Choose the source product —',
  'Choisissez d’abord le produit source.': 'Choose the source product first.',
  'Aucun produit ne correspond.': 'No product matches.',
  'Articles liés à «': 'Items linked to «',
  'Aucune liaison manuelle.': 'No manual link.',
  'Les recommandations automatiques s’appliquent seules.':
    'The automatic recommendations apply on their own.',
  'Tout effacer': 'Clear all',
  /* ⚠⚠ LES DEUX MOITIES D UN COMPTE SE TRADUISENT ENSEMBLE, JAMAIS SEULES.
     La source ecrit `n + ' produit' + (n > 1 ? 's liés' : ' lié')` : si l on ne
     traduit que la seconde moitie, l anglais rend « 3 produit linked ». Chaque
     paire est donc posee ici en entier, et la marque du pluriel reste DU COTE
     de la variante longue — c est la seule facon d obtenir « 3 products linked »
     et « 1 product linked » avec le meme code. */
  ' produit': ' product',
  ' lié': ' linked',
  's liés': 's linked',
  ' article': ' item',
  ' lié.': ' linked.',
  's liés.': 's linked.',
  ' choisi': ' selected',
  's choisis': 's selected',
  ' liaison': ' link',
  'Liaisons de «': 'Links from «',
  '» retirées.': '» removed.',
  'Cliquez « Confirmer ? » — tous les rapprochements faits à la main seront perdus,':
    'Click « Confirm? » — every link made by hand will be lost,',
  'les recommandations automatiques reprennent seules.':
    'the automatic recommendations take over on their own.',
  ' effacée': ' cleared',
  's effacées': 's cleared',
  'Chercher un nom ou un SKU': 'Search a name or SKU',
  'Chercher un nom ou un SKU…': 'Search a name or SKU…',

  /* ── LES ONGLETS ────────────────────────────────────────────────────────── */
  'Règles': 'Rules',
  'Statistiques': 'Statistics',

  /* ── LES STATISTIQUES ───────────────────────────────────────────────────── */
  'Chargement des statistiques…': 'Loading the statistics…',
  'Couverture des règles': 'Rule coverage',
  'Aucune règle.': 'No rule.',
  'Règle État Articles couverts': 'Rule Status Items covered',
  'Articles couverts': 'Items covered',
  'Articles les plus demandés': 'Most requested items',
  "Historique de commandes insuffisant.": "Not enough order history.",
  'Article Score': 'Item Score',
  'Article': 'Item',
  'Score': 'Score',

  /* ── LE GENERATEUR D AGENCEMENT ─────────────────────────────────────────── */
  'Générateur d’agencement': 'Outfit builder',
  '1 · Style': '1 · Style',
  '2 · Articles': '2 · Items',
  '3 · Publier': '3 · Publish',
  '✕ Réinitialiser': '✕ Reset',
  'Recette :': 'Recipe:',
  '· Catégories :': '· Categories:',
  'Choisissez un style pour filtrer le catalogue.': 'Choose a style to filter the catalogue.',
  'Sans style, tous les articles actifs sont proposés.':
    'With no style, every active item is offered.',
  'Aucun article actif dans cette catégorie.': 'No active item in this category.',
  'Toutes': 'All',
  'au total': 'total',
  'Nom de la suggestion': 'Name of the suggestion',
  'Sur les fiches produit': 'On product pages',
  'Dans le panier': 'In the basket',
  /* ⚠ « CHAQUE PIECE SERA LIEE A TOUTES LES AUTRES » : c est ce qui distingue un
     agencement d une simple liste — et ce qui explique le minimum de deux. */
  'Deux articles au minimum — chaque pièce du look sera':
    'Two items minimum — each piece of the outfit will be',
  'liée à toutes les autres.': 'linked to all the others.',
  'Publier la suggestion': 'Publish the suggestion',
  '» publiée —': '» published —',
  'pièces, visible sur': 'pieces, visible on',
  'Une règle de recommandation': 'A recommendation rule',

  /* ══ CE QUI NE SE TRADUIT PAS, ET POURQUOI C EST ECRIT ICI ══════════════════
   * ⚠⚠⚠ « Vous aimerez aussi » est l EXEMPLE du TITRE AFFICHE — celui que la
   * CLIENTE lit sur la fiche produit, dans une boutique FRANCOPHONE. Proposer
   * « You may also like » ferait taper de l anglais dans le texte que voient les
   * clientes. L exemple du NOM INTERNE, lui, ne sort jamais de l administration :
   * il se traduit.
   * ⚠ La difference ne se decide pas ecran par ecran, mais CHAMP par CHAMP :
   * la question est toujours « qui LIT ce que l on tape ici ? ».
   * ══════════════════════════════════════════════════════════════════════════ */
  'Ex : Accessoires tendance': 'E.g. Trending accessories',
  'Ex : Vous aimerez aussi': 'Ex : Vous aimerez aussi',
  /* ⚠⚠ TROISIEME CHAMP, MEME QUESTION — et celui-la, le code du site tranche
     sans ambiguite. `_agencementPublierCoeur` ecrit `name: nom, title: nom` :
     le nom tape ici DEVIENT le titre affiche sur la fiche produit. Un exemple
     anglais ferait donc apparaitre de l anglais dans une boutique francophone,
     exactement comme « Vous aimerez aussi ». Il reste en francais. */
  'Look d’automne': 'Look d’automne',

  /* ── LES FRAGMENTS EN MINUSCULES (2026-09-13) ───────────────────────────── */
  '$ au total': '$ in total',
  // La refonte (2026-09-25).
  'Active': 'Active',
  'Inactive': 'Inactive',
  'consultation seulement': 'view only',
  'Règle Affichée sur': 'Rule Shown on',
  // 2026-10-15 : la liste des regles refaite (lot E).
  'articles au plus': 'items at most',
  // 2026-10-15 : confirmations en boîte à part.
  'Effacer toutes les liaisons': 'Clear all links',
  'Toutes les associations de produits faites manuellement seront supprimées définitivement. Les recommandations automatiques continueront de s’appliquer. Cette action est irréversible.': 'All manually created product associations will be permanently deleted. Automatic recommendations will continue to apply. This action cannot be undone.',
  'Produits liés': 'Linked products',
  'Effacer les liaisons': 'Clear links',
  'Supprimer la règle': 'Delete rule',
  'La règle par défaut': 'The default rule',
  'sera retirée des recommandations. Vous pourrez la restaurer ultérieurement.': 'will be removed from recommendations. You can restore it later.',
  'La règle': 'The rule',
  'sera supprimée définitivement. Cette action est irréversible.': 'will be permanently deleted. This action cannot be undone.',
  'Produit source : chercher un nom ou un SKU…': 'Source product: search a name or SKU…',
  'Tapez quelques lettres du nom ou du SKU.': 'Type a few letters of the name or SKU.',
  // Gestes groupés (2026-10-29)
  "{0} règle sélectionnée": "{0} rule selected",
  "{0} règles sélectionnées": "{0} rules selected",
  "{0} autre règle sélectionnée ne s’y prête pas : elle ne change pas.": "{0} other selected rule does not qualify: it stays unchanged.",
  "{0} autres règles sélectionnées ne s’y prêtent pas : elles ne changent pas.": "{0} other selected rules do not qualify: they stay unchanged.",
  "Activation des règles": "Enabling rules",
  "Désactivation des règles": "Disabling rules",
  "{0} règle activée.": "{0} rule enabled.",
  "{0} règles activées.": "{0} rules enabled.",
  "{0} règle désactivée.": "{0} rule disabled.",
  "{0} règles désactivées.": "{0} rules disabled.",
  "Activer les règles": "Enable the rules",
  "Désactiver les règles": "Disable the rules",
  "{0} règle sera activée : ses recommandations paraîtront sur la boutique.": "{0} rule will be enabled: its recommendations will appear in the store.",
  "{0} règles seront activées : leurs recommandations paraîtront sur la boutique.": "{0} rules will be enabled: their recommendations will appear in the store.",
  "{0} règle sera désactivée : ses recommandations ne paraîtront plus sur la boutique, jusqu’à ce qu’elle soit réactivée.": "{0} rule will be disabled: its recommendations will no longer appear in the store until it is enabled again.",
  "{0} règles seront désactivées : leurs recommandations ne paraîtront plus sur la boutique, jusqu’à ce qu’elles soient réactivées.": "{0} rules will be disabled: their recommendations will no longer appear in the store until they are enabled again.",
  "Activer {0} règle": "Enable {0} rule",
  "Activer {0} règles": "Enable {0} rules",
  "Désactiver {0} règle": "Disable {0} rule",
  "Désactiver {0} règles": "Disable {0} rules",
  "Restauration des règles": "Restoring rules",
  "{0} règle remise en service.": "{0} rule back in service.",
  "{0} règles remises en service.": "{0} rules back in service.",
  "Restaurer les règles par défaut": "Restore the default rules",
  "{0} règle par défaut sera remise en service.": "{0} default rule will be put back in service.",
  "{0} règles par défaut seront remises en service.": "{0} default rules will be put back in service.",
  "Restaurer {0} règle": "Restore {0} rule",
  "Restaurer {0} règles": "Restore {0} rules",
  "{0} règle sera supprimée définitivement. Cette action est irréversible.": "{0} rule will be permanently deleted. This action cannot be undone.",
  "{0} règles seront supprimées définitivement. Cette action est irréversible.": "{0} rules will be permanently deleted. This action cannot be undone.",
  "{0} règle par défaut sera retirée des recommandations ; vous pourrez la restaurer ultérieurement.": "{0} default rule will be removed from recommendations; you can restore it later.",
  "{0} règles par défaut seront retirées des recommandations ; vous pourrez les restaurer ultérieurement.": "{0} default rules will be removed from recommendations; you can restore them later.",
  "Suppression des règles": "Deleting rules",
  "{0} règle supprimée.": "{0} rule deleted.",
  "{0} règles supprimées.": "{0} rules deleted.",
  "Supprimer les règles": "Delete the rules",
  "Supprimer {0} règle": "Delete {0} rule",
  "Supprimer {0} règles": "Delete {0} rules",
  "Détaillé": "Detailed",
  "Compact": "Compact",
  "articles liés": "linked items",
  "article lié": "linked item",
  "Affichage": "Display",
  "La première règle est prioritaire :": "The first rule takes priority:",
  "recommandation principale de la fiche.": "main recommendation on the record.",
};
