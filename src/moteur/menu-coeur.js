'use strict';
/* GÉNÉRÉ par tools/menu-generer.js depuis appbar.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { Staff, localStorage, window, document, Admin, D, location, screen } = env;
let R = { mode: 'haut', taille: 1.15, sombre: false, themeCouleur: 'defaut' };
const S = (label, section, perm, accel) => ({ label, perm, accel, section });
const A = (label, app, accel) => ({ label, app, accel, libre: true });
const SEP = { sep: true };
const _reglagesItems = () => ([
    { label: 'Ancrer en haut', coche: R.mode === 'haut', run: "AppBar.regler('mode','haut')" },
    { label: 'Ancrer à gauche', coche: R.mode === 'gauche', run: "AppBar.regler('mode','gauche')" },
    { label: 'Ancrer à droite', coche: R.mode === 'droite', run: "AppBar.regler('mode','droite')" },
    { label: 'Fenêtre séparée (autre écran)', coche: R.mode === 'fenetre', run: "AppBar.regler('mode','fenetre')", epCache: R.mode !== 'fenetre' },
    SEP,
    { label: 'Agrandir le menu', run: "AppBar.regler('taille'," + (R.taille + 0.1).toFixed(2) + ')', epCache: true },
    { label: 'Réduire le menu', run: "AppBar.regler('taille'," + (R.taille - 0.1).toFixed(2) + ')', epCache: true },
    { label: 'Taille par défaut', run: "AppBar.regler('taille',1.15)", epCache: true },
  ]);
const THEMES_COULEUR = [['epure', 'Épuré'], ['sauge', 'Sauge'], ['lagune', 'Lagune'], ['poudre', 'Rose poudré'],
    ['laiton', 'Ardoise et laiton'], ['abricot', 'Abricot'], ['lavande', 'Lavande'], ['minuit', 'Minuit doré']];
const _teintesItems = () => THEMES_COULEUR.map(([cle, nom]) => ({
    label: nom, coche: (R.teinte || 'epure') === cle, run: "AppBar.regler('teinte','" + cle + "')",
  }));
let _autoLaunch = false;
let _veille = true;
const MODELE = () => [
    /* ⚠ (2026-11-19, sa demande) LE MENU « FICHIER » EST RETIRÉ. Ses entrées vivent maintenant là où on les cherche :
       Nouveau produit / collection / fournisseur → Catalogue (cachées du panneau Épuré : trois boutons sous la recherche
       de la colonne les portent) ; Vente au comptoir et Encan → Boutique ; Rapports d'encan → Configuration › Sécurité,
       à côté des Journaux ; Import / Export → Catalogue ; Dossier des exports et Imprimantes → Configuration ; Mon profil,
       Déconnexion et Quitter → la carte « Mon profil » de la colonne (un clic ouvre ces trois gestes) — gardés dans
       Configuration › Système, cachés du panneau, pour leurs raccourcis et Ctrl K. */
    { label: 'Boutique', emoji: '🛍️', items: [
      { label: 'Vente au comptoir', perm: 'orders:edit', accel: 'Ctrl+Maj+V',
        app: 'caisse', minApp: '1.21.0' },
      /* (2026-11-21, module choisi) Fermeture de caisse : compter le tiroir, l'écart, le rapport Z. */
      { label: 'Fermeture de caisse', perm: 'orders:edit', app: 'fermeture', minApp: '8.63.0', run: "Admin.renderSection('fermeture')" },
      { label: 'Encan en direct (TikTok)', perm: 'orders:edit', app: 'encan', minApp: '7.69.0' },
      /* ⚠ Meme patron que Commandes/Inventaire : la fenetre NATIVE dans
         l application (chantier << plus rien au format web >>, 2026-08-08).
         ⚠ LE `run` RESTE, MEME SI L ECRAN WEB EST PARTI (2026-08-19, retrait du
         web 4/4) : la route dashboard survit et porte l avis << cet ecran vit
         maintenant dans l application >>. La retirer rendrait l entree MUETTE
         sur une coquille anterieure a 1.50.0 et au navigateur, ce qui est pire
         que l ancien comportement. Meme choix que Produits ou Commandes. */
      { label: 'Tableau de bord', perm: 'dashboard', accel: 'Ctrl+1',
        app: 'tableau', minApp: '1.50.0', run: "Admin.renderSection('dashboard')",
        /* (2026-11-20, sa demande : « retire le tableau de bord de boutique ») — caché du panneau Boutique ; il reste
           l'entrée fixe sous la recherche, Ctrl+1 et Ctrl K. */
        epCache: true },
      /* (2026-11-22, grand chantier) L'ASSISTANTE : une question en mots simples, une réponse chiffrée, lecture seule. */
      { label: 'Demande à ta boutique', perm: 'dashboard', accel: 'Ctrl+Maj+K', app: 'assistante', minApp: '8.64.5', run: "Admin.renderSection('assistante')",
        /* (2026-11-22, sa demande) hors du menu : un bouton « Demandes IA » au-dessus des Soldes (raccourcisBloc). */
        epCache: true },
      SEP,
      /* ⚠ LES MEMES NOMS, LES MEMES RACCOURCIS — mais dans l application, ce sont
         les FENETRES natives qui s ouvrent. Pas d entree en double : deux entrees
         du meme nom menant a deux ecrans differents finissent toujours par se
         confondre, on l a paye des heures avec les deux << Imprimantes >>.
         ⚠ `run` reste le REPLI pour une coquille anterieure a 1.24.0, qui ne
         connait pas l action : sans lui, l entree ne ferait RIEN sur un poste pas
         encore mis a jour, ce qui est pire que l ancien comportement. Au
         navigateur, ou il n y a pas de fenetre native du tout, c est le seul
         chemin — et il reste entier. */
      { label: 'Commandes', perm: 'orders', accel: 'Ctrl+2',
        app: 'commandes', minApp: '1.24.0', run: "Admin.renderSection('orders')" },
      /* ⚠⚠ LA CORBEILLE DES COMMANDES N'EST PAS DANS LE MENU, ET C'EST SA
         DEMANDE (2026-09-14) : « met pas un lien dans les menu pour la
         corbeille, juste mettre un petit bouton dans la page des commande
         directement ». Elle a eu une entrée ici pendant une heure.
         ⚠ IL A RAISON, ET LA RAISON EST LA MÊME QUE POUR « Réglages » replié
         dans « Configuration » le matin même : le menu était déjà long, et une
         entrée de plus pour un écran qu'on ouvre trois fois par an s'y perd.
         Surtout, on ne cherche pas la corbeille « quelque part » — on la
         cherche À L'INSTANT où l'on vient de comprendre qu'on a supprimé la
         mauvaise ligne, c'est-à-dire sans quitter des yeux l'écran des
         commandes. Le bouton y est.
         ⚠ ELLE S'OUVRE DONC PAR `szPont.ouvrirModule('corbeille')`, filtré côté
         principal par `_MODULES_OUVRABLES` — une fenêtre ne choisit pas ce
         qu'elle ouvre, elle le nomme. C'est le même chemin que le bouton
         « Verrous » des Journaux.
         ⚠ ET IL N'Y A DONC RIEN À DÉCLARER ICI : pas d'entrée, pas de clé dans
         `APPS_AUTONOMES`. Une clé déclarée que plus aucune entrée ne demande
         fait croire qu'un écran existe au menu. */
      { label: 'Expéditions', perm: 'shipping', accel: 'Ctrl+3',
        app: 'expeditions', minApp: '1.24.0', run: "Admin.renderSection('shipping')" },
      // Ramassages planifiés + rapport transporteurs, en natif (1.57.1) ;
      // en repli web, l'écran Expéditions porte les deux boutons.
      { label: 'Ramassages et rapport', perm: 'shipping', app: 'ramassages',
        minApp: '1.57.1', run: "Admin.renderSection('shipping')" },
      /* Le calendrier (2026-11-18, relooking) : précommandes, ramassages, échéances fiscales et rappels sur un mois. */
      { label: 'Calendrier', perm: 'orders', app: 'calendrier', minApp: '8.38.0', run: "Admin.renderSection('calendrier')",
        /* (2026-11-22, sa demande) hors du menu : la petite icône à côté de « Demandes IA » (raccourcisBloc). */
        epCache: true },
      /* (2026-11-23) La boîte de style : composer la saison, valider, prélever et expédier ; paliers et prix. */
      { label: 'Boîte de style', perm: 'orders', app: 'boite', minApp: '9.2.11', run: "Admin.renderSection('boite')" },
      /* (2026-11-20, module choisi) Objectifs et défis de vente : cibles chiffrées sur une période, progression recalculée des commandes. */
      { label: 'Objectifs et défis', perm: 'dashboard', app: 'objectifs', minApp: '8.61.0', run: "Admin.renderSection('objectifs')" },
      { label: 'Retours', perm: 'returns-mgmt', app: 'retours', minApp: '1.54.0', run: "Admin.renderSection('returns-mgmt')" },
      { label: 'Messagerie clients', perm: 'support-mgmt', app: 'messagerie',
        minApp: '1.59.0', run: "Admin.renderSection('support-mgmt')" },
      { label: 'Avis produits', perm: 'reviews', app: 'avis', minApp: '1.58.0',
        run: "Admin.renderSection('reviews')" },
      // (8.28.0) Les questions posées sur les fiches : répondre, publier, masquer. Née native (même droit que les avis).
      { label: 'Questions sur les produits', perm: 'reviews', app: 'questions', minApp: '8.28.0' },
      // (8.29.0) La seconde vie : les reprises de vêtements et la section seconde main (deux sections activables).
      { label: 'Seconde vie (reprises et seconde main)', perm: 'returns-mgmt', app: 'secondevie', minApp: '8.29.0' },
      SEP,
      { label: 'Clients', perm: 'customers', app: 'clients', minApp: '1.54.0', run: "Admin.renderSection('customers')" },
      // Liste noire : en fenetre native depuis la 3.8.0 (forme explicite).
      { label: 'Liste noire', perm: 'blacklist', app: 'listenoire', minApp: '3.8.0', run: "Admin.renderSection('blacklist')" },
    ] },
    /* (2026-11-22, sa demande : « je n'aime pas Catalogue… regarde pour la diviser ») L'ANCIENNE SECTION « Catalogue »
       (25 entrées) est coupée en trois : Produits / Stock et achats / Photos et création. Les entrées n'ont pas changé. */
    { label: 'Produits', emoji: '🏷️', items: [
      { label: 'Nouveau produit', perm: 'products:add', accel: 'Ctrl+N',
        /* ⚠ PLUS DE `run:` (2026-08-20) : l ecran web de l editeur produit est
           parti. La fenetre `produit` est le SEUL chemin — meme choix que
           << Nouvelle collection >> et << Nouveau fournisseur >>. Le minApp est
           1.8.0 et la coquille est a 3.68 : le repli ne servait plus. */
        app: 'produit-nouveau', minApp: '1.8.0', epCache: true },
      { label: 'Nouvelle collection', perm: 'collections:add',
        app: 'collection-nouvelle', minApp: '1.7.0', epCache: true },
      // La liste NATIVE (1.53.0) : l'entrée navigue vers la section, qui
      // l'ancre — une coquille plus ancienne garde l'écran web (_DOCK_MIN).
      { label: 'Produits en vente', perm: 'products', accel: 'Ctrl+4',
        app: 'produits', minApp: '1.53.0', run: "Admin.renderSection('products')" },
      /* « Images des produits » (4.13.0, déplacement des images collées vers le seau R2) RETIRÉE DU MENU le
         2026-10-14, sa demande (« à retirer, plus utilisé ») : les 13 images du catalogue sont dans le seau
         et un téléversement y va directement. La fenêtre (`images` dans la coquille) et la section restent,
         sans entrée : à remettre ici si une image collée devait revenir. */
      { label: 'Collections', perm: 'collections', app: 'collections', minApp: '1.54.0', run: "Admin.renderSection('collections')" },
      /* (2026-11-22, sa demande) « Attributs produits » a quitté ce menu : Configuration › Produit, un attribut par entrée. */
      /* ⚠ FORME EXPLICITE, PAS LE HELPER `S(...)` : il ne pose ni `app` ni
         `minApp`, donc l'entrée resterait web pour toujours — c'est exactement
         ce qui a laissé cet écran sous coquille web jusqu'en 3.12.0 (#30). */
      { label: 'Liquidation / Vente finale', perm: 'liquidation',
        app: 'liquidation', minApp: '3.12.0', run: "Admin.renderSection('liquidation')" },
      { label: 'Import / Export du catalogue', perm: 'products:edit',
        app: 'catalogio', minApp: '3.13.0', run: "Admin.renderSection('catalog-io')" },
      // Pages du site (2.61.0, #5) : fenêtre native — liste + pied de page, FAQ,
      // Contact, Guide des tailles, En vedette (étape 5a). Nos politiques et le
      // contenu des pages personnalisées (éditeur riche) suivent (5b). Repli web.
      { label: 'Pages du site', perm: 'pages', app: 'pages', minApp: '2.61.0', run: "Admin.renderSection('pages')" },
      { label: 'Archives', perm: 'orders', app: 'archives', minApp: '1.60.0', run: "Admin.renderSection('archives')" },
    ] },
    { label: 'Stock et achats', emoji: '📦', items: [
      /* ⚠ UNE SEULE ENTREE << Inventaire >>, ET C EST LA FENETRE — meme
         precedent que la Vente au comptoir. Il y a eu DEUX entrees le temps que
         la fenetre ne couvre que l ajustement de stock ; depuis la coquille
         1.35.0 elle porte les quatre onglets (Produits, Reappro, Endommages,
         Entrepot), les SKU et la vente finale en lot, l entree distincte
         << Ajustement de stock >> n a donc plus de raison d etre.
         ⚠ minApp 1.35.0, PAS 1.22.0 : une coquille intermediaire ouvrirait
         l ancienne fenetre d ajustement seul sous un libelle qui promet tout
         l inventaire. En dessous de 1.35.0, run ouvre l ecran complet de la
         page — rien ne manque, c est juste du web le temps de se mettre a jour. */
      { label: 'Inventaire', perm: 'inventory', accel: 'Ctrl+5',
        app: 'inventaire', minApp: '1.35.0', run: "Admin.renderSection('inventory')" },
      /* ⚠ AUCUN ECRAN WEB DERRIERE CELUI-CI, et c est voulu : les transferts
         sont nes en natif (4.9.0), la version web est vouee a disparaitre.
         ⚠ MAIS `run` RESTE OBLIGATOIRE. `visible()` ne regarde pas `minApp` :
         l entree s affiche sur toutes les coquilles, et sans repli elle
         tomberait dans `D.menuAction('transferts')` — une action qu une
         coquille d avant 4.9.0 ne connait pas, donc un clic qui ne fait RIEN.
         C est exactement la panne de << Jeu de couleurs >>.
         ⚠ Le repli mene a la SECTION HOTE, qui n existe que pour l ancrage : sur
         une coquille trop ancienne elle affiche `_replNatif`, c est-a-dire quoi
         faire. Sur une coquille a jour, c est elle qui porte la vue ancree. */
      { label: 'Transferts de stock', perm: 'inventory',
        app: 'transferts', minApp: '4.9.0', run: "Admin.renderSection('transferts')" },
      { label: 'Nouveau fournisseur', perm: 'suppliers:add',
        app: 'fournisseur-nouveau', minApp: '1.7.0', epCache: true },
      { label: 'Fournisseurs', perm: 'suppliers', app: 'fournisseurs', minApp: '1.54.0', run: "Admin.renderSection('suppliers')" },
      /* Bons de commande FOURNISSEURS (2026-10-27, refonte de l'administration, point C) : née native. ⚠ Le mot
         « fournisseurs » n'est pas décoratif — « bon de commande » seul est le document de préparation d'une
         commande CLIENT. `run` mène à la section hôte, qui dit quoi faire sur une coquille trop ancienne. */
      { label: 'Bons de commande fournisseurs', perm: 'inventory',
        app: 'bons-commande', minApp: '8.10.0', run: "Admin.renderSection('bons-commande')" },
      /* (8.33.0, sa demande du 2026-11-17) L'IMPORT DE PRODUITS depuis le site d'un fournisseur, né natif : la lecture
         du site ne peut se faire que par la coquille (CORS) — aucune section web. Qui AJOUTE des produits l'emploie. */
      { label: 'Import de produits fournisseurs', perm: 'products:add', app: 'import-fournisseur', minApp: '8.33.0' },
      /* (2026-12-07, sa demande : « un module complet pour l'importation de photos… un game changer ») UNE SÉANCE PHOTO
         ENTIÈRE déposée d'un coup : analysée, regroupée par pièce, confirmée — puis Studio, qualité et fiches (lots suivants).
         Née native : aucune section web. Qui AJOUTE des produits l'emploie. */
      { label: 'Importation de photos', perm: 'products:add', app: 'import-photos', minApp: '9.3.0' },
      /* (8.29.0, sa demande du 2026-11-05) L'ANALYSE DES PRODUITS, née native : une seule fenêtre, deux portes.
         La prévision (droit de l'inventaire) ; la rentabilité montre les coûts d'achat (droit de modifier les produits,
         ou la comptabilité — le pont tranche). */
      { label: 'Prévision de réapprovisionnement', perm: 'inventory', app: 'reappro', minApp: '8.29.0' },
      /* (2026-11-22, module choisi) Prévision des ventes de la saison : combien de chaque pièce, quoi commander et quand. */
      { label: 'Prévision des ventes', perm: 'inventory', app: 'prevision', minApp: '8.64.2', run: "Admin.renderSection('prevision')" },
      /* (2026-11-22, grand chantier) Démarque intelligente : le stock qui dort, un rabais gradué, de vraies promotions. */
      { label: 'Démarque intelligente', perm: 'promotions', app: 'demarque', minApp: '8.64.4', run: "Admin.renderSection('demarque')" },
      { label: 'Rentabilité par produit', perm: 'products:edit', app: 'rentabilite', minApp: '8.29.0' },
    ] },
    { label: 'Photos et création', emoji: '📷', items: [
      // La médiathèque NATIVE (2.3.0) : import par glisser-déposer, clé USB,
      // isolation du vêtement, attache à un article. Repli web en dessous.
      { label: 'Photos', perm: 'photos', app: 'photos', minApp: '2.3.0',
        run: "Admin.renderSection('photos')" },
      // Studio virtuel (2.35.0) : mise en scène Photoroom guidée — mannequin
      // virtuel / fantôme habillé / produit à plat, ambiances de marque, aperçu
      // sandbox gratuit. Application seulement (traitement d'image lourd).
      { label: 'Studio virtuel', perm: 'photos', app: 'studio', minApp: '2.35.0',
        run: "Admin.renderSection('studio')" },
      /* L'ATELIER (2026-10-16, sa demande) : créer un vêtement, enregistrer ses modèles, l'imprimer. Né natif :
         la section hôte ne porte que la zone d'ancrage (`_replNatif` sur une coquille trop ancienne). */
      { label: 'Atelier de création', perm: 'products', app: 'atelier', minApp: '7.40.0',
        run: "Admin.renderSection('atelier')" },
      /* ANALYSES DE FIBRES (2026-10-25, sa demande) : photo au microscope → composition → étiquettes
         thermocollantes bilingues (Cricut ou ciseaux). Née native, comme l'Atelier. */
      { label: 'Analyses de fibres et étiquettes', perm: 'products', app: 'fibres', minApp: '7.73.0',
        run: "Admin.renderSection('fibres')" },
      // (2026-11-22, sa demande) L'impression rejoint « Photos et création ».
      { label: 'Impression codes-barres', perm: 'inventory', app: 'codesbarres',
        minApp: '1.55.0', run: "Admin.renderSection('barcode-print')" },
      // Le PILOTE natif (2.4.0) : modèles, formats, impression par lot. La mise
      // en page d'un modèle et la logothèque restent à l'écran web — la fenêtre
      // le dit et y renvoie.
      { label: 'Centre d’impression', perm: 'promotions', app: 'promo', minApp: '2.4.0',
        run: "Admin.renderSection('promo-print')" },
    ] },
    { label: 'Marketing', emoji: '📣', items: [
      { label: 'Offres et annonces', perm: 'promotions', app: 'promotions', minApp: '1.68.0', run: "Admin.renderSection('promotions')" },
      // Les COUPONS ont leur fenetre depuis 1.64.0 ; l onglet de l ecran
      // Promotions reste, il porte encore les offres et les annonces.
      { label: 'Coupons', perm: 'promotions', app: 'coupons', minApp: '1.64.0',
        run: "Admin.renderSection('coupons')" },
      /* (2026-11-28, son « j'adore, construis ») Les GRANDES OCCASIONS : la page de chaque fête (ses pièces) et ses offres
         toutes prêtes, écrites comme de vraies promotions aux dates de l'occasion ; l'annonce et le bilan. */
      { label: 'Grandes occasions', perm: 'promotions', app: 'grandes-occasions', minApp: '9.2.56', run: "Admin.renderSection('grandes-occasions')" },
      { label: 'Cartes-cadeaux', perm: 'giftcards', app: 'cartescadeaux', minApp: '1.63.0', run: "Admin.renderSection('giftcards')" },
      /* ⚠ FORME EXPLICITE (app + minApp), jamais le helper S(...). Porté en
         3.15.0 : fenêtre `newsletter` (tableau de bord, config, offre — les
         quatre autres onglets ont déjà leur propre entrée ci-dessous). */
      /* (2026-11-22, sa demande : « regroupe sous l'infolettre tous les menus qui y sont reliés, sinon le suivi devient
         difficile ») UN sous-menu « Infolettre » : le tableau de bord et l'offre, les abonnés, les campagnes et chaînes, la
         relance. La fenêtre Infolettre porte les mêmes en onglets. ⚠ `sub:` (pas `items:`). */
      { label: 'Infolettre', sub: [
        { label: 'Tableau de bord et offre de bienvenue', perm: 'newsletter',
          app: 'newsletter', minApp: '3.15.0', run: "Admin.renderSection('newsletter')" },
        // Les ABONNES ont leur fenetre depuis 1.74.0.
        { label: 'Abonnés de l’infolettre', perm: 'newsletter', app: 'abonnes', minApp: '1.74.0',
          run: "Admin.renderSection('abonnes')" },
        // Campagnes et chaines (2.1.0) : les gestes qui ENVOIENT de vrais courriels.
        { label: 'Campagnes et chaînes', perm: 'newsletter', app: 'campagnes', minApp: '2.1.0',
          run: "Admin.renderSection('campagnes')" },
        /* (2026-11-20, module choisi) Relance des clients endormis : trois nouveautés de leur taille, envoyées aux abonnés seulement. */
        { label: 'Relance des clients endormis', perm: 'newsletter', app: 'relance', minApp: '8.62.0', run: "Admin.renderSection('relance')" },
      ] },
      /* ⚠⚠ « JOURNAL D'ENVOI » A QUITTÉ CE MENU LE 2026-09-13, à sa demande :
         « cela devrait aller dans les journaux et avoir sa propre onglet aussi
         et disparaître de marketing ». C'était bien un JOURNAL — qui a reçu
         quoi, quand, et si c'est parti — et le chercher ailleurs que dans les
         journaux était une devinette de plus.
         ➡ Il est maintenant l'onglet « Journal d'envoi » de Sécurité → Journaux,
         et l'ancien nom `journal` y mène encore (un signet ne se casse pas).
         ⚠⚠⚠ ET LE DROIT CHANGE DE MAIN, il faut le dire : ce journal exigeait
         `newsletter` ; la fenêtre des Journaux exige `staff`. Quelqu'un qui ne
         fait QUE du marketing n'y a donc plus accès. C'est la conséquence de
         l'endroit choisi, pas un oubli — le cœur `journal:liste` continue,
         lui, d'exiger `newsletter`, et l'onglet explique son refus. */
      { label: 'Chat en ligne', perm: 'chat', app: 'chat', minApp: '1.69.0', run: "Admin.renderSection('chat')" },
      { label: 'Recommandations', perm: 'recommendations', app: 'recommandations', minApp: '1.72.0', run: "Admin.renderSection('recommendations')" },
      // Ce que les clientes cherchent SANS trouver : chaque ligne est une
      // vente manquee. L ecran existait sans entree de menu propre.
      { label: 'Recherches sans résultat', perm: 'promotions', app: 'recherches', minApp: '1.73.0',
        run: "Admin.renderSection('search-misses')" },
      { label: 'Réseaux sociaux', perm: 'sociaux', app: 'sociaux', minApp: '1.70.0', run: "Admin.renderSection('sociaux')" },
      SEP,
      /* ⚠ FORME EXPLICITE (app + minApp). Porté en 3.16.0 — le DERNIER de #30 :
         fenêtre `publicite` (section `analytics`). ⚠ PAS `analytics` comme clé de
         fenêtre : ce nom est déjà pris par la config GA (`config-analytics`). */
      { label: 'Publicité ciblée et statistiques', perm: 'analytics',
        app: 'publicite', minApp: '3.16.0', run: "Admin.renderSection('analytics')" },
      // Statistiques (2.2.0) : Google Analytics et telephonie en natif. Le
      // repli web est l ecran Marketing -> Statistiques, meme ecran, memes
      // onglets — l onglet << Recherche invalide >> a sa propre fenetre.
      { label: 'Statistiques', perm: 'analytics', app: 'statistiques', minApp: '2.2.0',
        run: "Admin.renderSection('mkt-stats')" },
      { label: 'Fidélisation', perm: 'loyalty', app: 'fidelisation', minApp: '1.71.0', run: "Admin.renderSection('loyalty')" },
      SEP,
      /* ══ ÉDITION PUBLICITAIRE — DANS MARKETING (2026-09-26) ══════════════════
         Sa demande : « retire ce menu et intègre cela dans le menu Marketing ».
         Le menu de premier niveau du 2026-09-14 devient un SOUS-MENU ici : on
         garde la porte « je veux créer une publicité », sans un menu de plus dans
         la barre. ⚠ `sub:` ET NON `items:` — la clé d'un sous-menu (voir « Jeu de
         couleurs ») ; `items:` donnerait une rangée muette. Les trois entrées
         mènent aux mêmes fenêtres, par les mêmes clés qu'avant. */
      /* (2026-11-22, sa demande : « beaucoup de liens différents ramènent au même endroit… à faire du ménage »)
         Le sous-menu « Édition publicitaire » est RETIRÉ : ses deux entrées ouvraient Réseaux sociaux et
         Campagnes et chaînes, déjà présents plus haut. */
    ] },
    { label: 'Comptabilité', emoji: '💰', items: [
      // La LISTE des factures en fenêtre native (1.52.0) ; « Facturation »
      // au-dessous reste l'écran complet (états de compte, réglages).
      /* (2026-11-22, sa demande : « ne garde que Facturation, Factures ramène à la même place ») UNE entrée,
         la fenêtre native des factures ; l'écran web reste le repli d'une coquille trop ancienne. */
      { label: 'Facturation', perm: 'billing', app: 'factures', minApp: '1.52.0',
        run: "Admin.renderSection('billing')" },
      // La consultation NATIVE (2.7.0) : remboursements et crédits boutique.
      // Rembourser reste un geste de la COMMANDE.
      { label: 'Remboursements', perm: 'refunds', app: 'remboursements', minApp: '2.7.0',
        run: "Admin.renderSection('refunds')" },
      /* (2026-11-22, sa demande) « Paiements reçus » : un module pour TOUS les systèmes de paiement (Square pour l'instant). */
      { label: 'Paiements reçus', perm: 'payments', app: 'paiements', minApp: '1.62.0', run: "Admin.renderSection('payments')" },
      /* #118 — née NATIVE, comme la conformité : aucun onglet web ne la porte,
         donc pas de `tab:`, et un `run` qui DIT pourquoi elle ne s'ouvre pas
         sur une coquille trop ancienne plutôt que de ne rien faire. */
      { label: 'Compte de paiement', perm: 'payments', app: 'compte-paiement', minApp: '6.3.0',
        run: "Toast.show(trL('Mettez l’application de bureau à jour pour ouvrir cet écran.'), 'warning', 7000)" },
      // La saisie NATIVE (2.5.0) : liste filtrée, fiche, formulaire et lecture
      // automatique d'une facture par glisser-déposer.
      { label: 'Dépenses', perm: 'expenses', app: 'depenses', minApp: '2.5.0',
        run: "Admin.renderSection('depenses')" },
      /* Le registre des déplacements et des véhicules (2026-10-02) : la part
         d'affaires des dépenses de véhicule, pour la T2125 / TP-80 et les CTI/RTI. */
      { label: 'Véhicules et déplacements', perm: 'expenses', app: 'vehicules', minApp: '6.46.0',
        run: "Admin.renderSection('vehicules')" },
      // Les rappels (2026-10-02) : dépenses à saisir, échéances fiscales, etc.
      { label: 'Rappels', perm: 'expenses', app: 'rappels', minApp: '6.47.0',
        run: "Admin.renderSection('rappels')" },
      /* (2026-11-22, module choisi) Trésorerie des 90 jours : le solde prévu, le creux, les échéances. */
      { label: 'Trésorerie des 90 jours', perm: 'compta', app: 'tresorerie', minApp: '8.64.0', run: "Admin.renderSection('tresorerie')" },
      /* (2026-11-22, module Employés) horaires, pointage à la caisse, commissions, rapport prêt pour la paie. */
      { label: 'Employés et paie', perm: 'staff', app: 'employes', minApp: '9.2.5', run: "Admin.renderSection('employes')" },
      SEP,
      /* ══ RAPPORTS ET BUDGET (#116, phase 1) ═══════════════════════════════
         Sa demande : « des résultats pour les années demandées », « consulter
         les données des années précédentes », « une gestion budgétaire ».
         ⚠ DROIT `compta`, PAS `impot`. On aurait pu réutiliser `impot` : les
         deux lisent les mêmes ventes. Mais cet écran-ci ne montre pas un
         formulaire à remplir, il montre la SANTÉ FINANCIÈRE COMPLÈTE en une
         page — marge, résultat net, comparaison d'un exercice à l'autre. Les
         rendre inséparables aurait obligé à choisir entre « personne ne prépare
         les taxes » et « tout le monde voit le résultat net ». */
      { label: 'Rapports et budget', perm: 'compta', app: 'compta', minApp: '6.1.0',
        run: "Admin.renderSection('compta-rapports')" },
      /* ══ LE LIVRE DE COMPTES (#128, phase 2) ═══════════════════════════
         Meme droit que les rapports, et c est voulu : la question que pose un
         droit est << cette personne a-t-elle affaire a la sante financiere
         complete ? >>, et la reponse est la meme pour les deux ecrans. Deux
         droits pour une meme reponse, ce sont deux endroits a tenir d accord.
         ⚠ minApp 6.2.0 : la fenetre native arrive avec ce palier. Tant qu il n est
         pas livre, l entree retombe sur son << run >> et dit quoi faire.
         ⚠ ET CE COMMENTAIRE A PERDU UN MOT EN CHEMIN : il portait le nom entre
         ACCENTS GRAVES, et le shell l a pris pour une commande a executer. Le
         texte est arrive troue, sans que rien ne leve. Meme famille que
         l accent grave qui referme un gabarit — dans ce depot, on ecrit les
         noms de code NUS ou entre << >>, et on relit ce qu on vient d ecrire. */
      { label: 'Livre de comptes', perm: 'compta', app: 'livre', minApp: '6.2.0',
        run: "Admin.renderSection('compta-livre')" },
      /* ⚠ ENTREE INCHANGEE, ET C EST LE PATRON : c est `_DOCKABLES` d admin.js
         qui decide qu une section s ouvre en fenetre NATIVE ancree. Ajouter ici
         un `app:` aurait fait une seconde entree vers la meme chose. */
      S('Conciliation bancaire', 'bankrec', 'bankrec'),
      // Les CHIFFRES et les DOCUMENTS en natif (2.8.0). Le profil d'entreprise,
      // l'inventaire de fin d'exercice et l'aide-mémoire restent à l'écran.
      { label: 'Fiscalité et impôt', perm: 'impot', app: 'impot', minApp: '2.8.0',
        run: "Admin.renderSection('impot')" },
      // Le carnet des comptables et le lien de l'exercice, en natif (2.25.0).
      // ⚠ Droit administrateur général DANS le cœur (Backups._comptable*) : le menu
      // n'ouvre qu'une fenêtre, il ne décide d'aucun droit.
      { label: 'Lien comptable', perm: 'backups', app: 'comptable', minApp: '2.25.0',
        run: "Admin.renderSection('lien-comptable')" },
    ] },
    { label: 'Configuration', emoji: '⚙️', items: [
      /* ══ LES DROITS DE CE MENU ONT ÉTÉ DÉCOUPÉS LE 2026-09-13 ══════════════
         ⚠⚠⚠ CES VINGT-HUIT ENTRÉES PARTAGEAIENT UN SEUL DROIT, `config`. Qui
         pouvait changer le pied de page pouvait changer les CLÉS DE PAIEMENT,
         les TAUX DE TAXE, la BASE DE DONNÉES et l'OUVERTURE de la boutique au
         public. Le menu le montrait d'ailleurs sans le dire : quatre sous-menus
         côte à côte, tous derrière la même clé.
         ⚠ LE DÉCOUPAGE SUIT LE SOUS-MENU, parce que c'est déjà le regroupement
         que l'oeil fait : apparence / paiement / livraison / communications /
         système. Les gardes du pont (`admin.js`) portent les mêmes cinq noms —
         un masquage qui ne correspondrait pas à la garde montrerait une entrée
         qui refuse à l'ouverture, ce que ce fichier évite partout ailleurs.
         ⚠ `banc-permissions.js` refuse désormais tout `perm:` que le modèle ne
         déclare pas : une permission inconnue est traitée comme ACCORDÉE par
         `permOk()`, donc une faute de frappe ici ouvrirait l'entrée à tous. */
      { label: 'Apparence', perm: 'config-appearance', sub: [
        // Onglets de Configuration en fenêtre native (palier 5) : app pour la
        // coquille à jour, repli sur l'onglet web (tab) ailleurs.
        { label: 'Thème et apparence', perm: 'config-appearance', app: 'config-apparence', minApp: '2.29.0', tab: 'appearance' },
        // (2026-11-22, sa demande : « devrait se retrouver dans les configurations aussi »)
        { label: 'Pages du site', perm: 'pages', app: 'pages', minApp: '2.61.0', run: "Admin.renderSection('pages')" },
        { label: 'Page d’accueil', perm: 'config-appearance', app: 'config-homepage', minApp: '2.58.0', tab: 'homepage' },
        // (2026-11-28) toutes les images de la boutique au même endroit, et (bientôt) la nouvelle collection de chaque année
        { label: 'Images de la boutique', perm: 'config-appearance', app: 'images-boutique', minApp: '9.2.53', run: "Admin.renderSection('images-boutique')" },
        // (2026-11-28) les thèmes d'occasion (Noël, Halloween…) : couper une fête, déplacer ses dates — réglage publiable
        { label: 'Thèmes d’occasion', perm: 'config-appearance', app: 'occasions', minApp: '9.2.55', run: "Admin.renderSection('occasions')" },
        { label: 'Logos et marque', perm: 'config-appearance', app: 'config-marque', minApp: '2.30.0', tab: 'logos' },
        { label: 'Icônes personnalisées', perm: 'config-appearance', app: 'config-icones', minApp: '2.31.0', tab: 'icons' },
        { label: 'Navigation (menu boutique)', perm: 'config-appearance', app: 'config-navigation', minApp: '2.45.0', tab: 'nav-editor' },
        // La CABINE D'ESSAYAGE (2026-10-30, sa demande : « tout doit être modifiable ») — née native, section hôte seule.
        { label: 'Cabine d’essayage', perm: 'config-appearance', app: 'config-cabine', minApp: '8.17.0', run: "Admin.renderSection('cabine-essayage')" },
        { label: 'Pied de page', perm: 'config-appearance', app: 'config-footer', minApp: '2.28.0', tab: 'footer' },
        { label: 'Heures d’ouverture', perm: 'config-appearance', app: 'config-heures', minApp: '2.27.0', tab: 'hours' },
        { label: 'Modèles par vue', perm: 'config-appearance', app: 'config-models', minApp: '2.52.0', tab: 'models' },
        { label: 'Logothèque', perm: 'config-appearance', app: 'config-logotheque', minApp: '2.52.0', tab: 'logos-lib' },
      ] },
      { label: 'Paiement & taxes', perm: 'config-payments', sub: [
        { label: 'Clés API', perm: 'config-payments', app: 'config-cles', minApp: '2.34.0', tab: 'keys' },
        // ⚠ Droit `payments`, pas `config` : ce sont les identifiants qui encaissent
        // l'argent, et c'est le droit que le pont exige. Les afficher sous `config`
        // montrait l'entrée à quelqu'un qui se ferait refuser à l'ouverture.
        { label: 'Configuration des paiements', perm: 'payments', app: 'config-paiements', minApp: '2.33.0', tab: 'paiement' },
        { label: 'Gestion des taxes', perm: 'config-payments', app: 'config-taxes', minApp: '2.32.0', tab: 'taxes' },
        /* (2026-11-18, sa demande) « Mon entreprise » quitte Fiscalité et impôt : identité légale, numéros de taxes, adresse.
           Administrateur général seul (le cœur ET le serveur refusent tout autre rôle). Ancrée (section hôte « entreprise »). */
        { label: 'Mon entreprise', role: 'superadmin', app: 'entreprise', minApp: '8.54.0' },
        /* #117 — née NATIVE : aucun onglet web ne la porte, donc pas de `tab:`.
           ⚠ ET PAS DE REPLI MUET NON PLUS. Sans `run`, une coquille trop
           ancienne tomberait dans `D.menuAction` avec un nom qu'elle ne connaît
           pas : le clic ne ferait RIEN, et une entrée muette est pire que
           l'absence d'entrée. Elle dit donc pourquoi elle ne s'ouvre pas. */
        { label: 'Conformité internationale', perm: 'config-payments', app: 'config-conformite', minApp: '6.3.0',
          run: "Toast.show(trL('Mettez l’application de bureau à jour pour ouvrir cet écran.'), 'warning', 7000)" },
      ] },
      { label: 'Livraison', perm: 'config-shipping', sub: [
        { label: 'Configuration de la livraison', perm: 'config-shipping', app: 'config-livraison', minApp: '2.37.0', tab: 'shipping' },
        { label: 'Configuration des retours', perm: 'config-shipping', app: 'config-retours', minApp: '2.44.0', tab: 'returns-cfg' },
        { label: 'Transporteurs', perm: 'config-shipping', app: 'config-carriers', minApp: '2.39.0', tab: 'carriers' },
        { label: 'Imprimantes', perm: 'config-shipping', accel: 'Ctrl+Alt+P', app: 'imprimantes', minApp: '1.6.0', tab: 'printers' },
      ] },
      { label: 'Communications', perm: 'config-comms', sub: [
        // Configuration des reseaux sociaux : en fenetre native depuis la 3.7.0.
        // Forme EXPLICITE (le helper C ne pose ni app ni minApp).
        { label: 'Réseaux sociaux', perm: 'config-comms', app: 'sociaux-config', minApp: '3.7.0', tab: 'sociaux' },
        /* Configuration du chat en ligne (#31, 3.9.0). Elle n'avait jamais eu
           d'entree a elle : c'etait un ONGLET de l'ecran « Chat en ligne », que
           la fenetre native occupe entierement depuis la 1.69.0 sans porter ses
           reglages. Plus aucun chemin n'y menait.
           ⚠ Droit `chat`, PAS `config` : c'est celui qu'exige le pont. Montrer
           l'entree sous `config` la proposerait a quelqu'un qui se ferait
           refuser a l'ouverture.
           ⚠ Repli `run:` et non `tab:` — ces reglages n'ont jamais ete un
           onglet de l'ecran Configuration. */
        /* ⚠ PLUS DE `run:` (2026-08-19) : l écran web n existe plus. */
        { label: 'Chat en ligne', perm: 'chat', app: 'chat-config', minApp: '3.9.0' },
        /* (2026-11-22, sa demande : « les paramètres de configuration devraient uniquement se retrouver en Configuration ») */
        { label: 'Messagerie clients', perm: 'support-mgmt', app: 'messagerie-config', minApp: '9.1.6' },
        { label: 'Téléphonie', perm: 'config-comms', app: 'config-telephonie', minApp: '2.51.0', tab: 'phone' },
        { label: 'Automatisations', perm: 'config-comms', app: 'config-automations', minApp: '2.40.0', tab: 'automations' },
        { label: 'Gabarits courriel', perm: 'config-comms', app: 'config-gabarits', minApp: '2.52.0', tab: 'email-tpl' },
        { label: 'Statistiques (Google Analytics)', perm: 'config-comms', app: 'config-analytics', minApp: '2.55.0', tab: 'analytics' },
        /* ⚠⚠ « VEILLEUR DE COMMANDES » A QUITTÉ CE MENU LE 2026-09-09, avec son
           écran. Ses mots : « considérant que l'icône et l'application font
           maintenant office de veilleur tout en un tu peut retirer les menu de
           configuration du veilleur dans les configuration aussi ».
           L'écran réglait un SECOND PROCESSUS : le lancer, l'arrêter, le faire
           démarrer avec Windows sous sa propre entrée de registre, dire s'il
           tournait. Ce processus n'existe plus depuis 4.67.0 — la veille vit dans
           l'application et son icône lui appartient. Il ne restait donc qu'un
           écran qui répondait à des questions sans objet.
           ⚠ CE QU'IL PORTAIT ET QUI A DÛ TROUVER UNE AUTRE PORTE : la PAUSE (elle
           est dans le menu de l'icône, où on la cherche) et l'INTERRUPTEUR de la
           veille — « Veille des commandes » dans Affichage, à côté de « Démarrer
           avec Windows ». Il ne pouvait PAS aller dans le menu de l'icône :
           éteindre la veille retire l'icône, donc le menu par lequel on
           l'aurait rallumée. */
      ] },
      /* (2026-11-22, sa décision : « déplacer vraiment ») LES RÉGLAGES DES MODULES : ils ne vivent plus dans leur module.
         Chaque entrée ouvre la fenêtre du module en mode « réglages seuls ». L'encan garde les siens (prix de départ,
         durée…) : ils se changent entre deux articles, en direct, dans la console. */
      /* (2026-11-22, sa demande : « une zone nommée Produit, et chacun dans cette bulle ») Les attributs des produits,
         chacun dans SA fenêtre (sans onglets). Une coquille d'avant 9.1.4 retombe sur l'écran à onglets. */
      { label: 'Produit', perm: 'inventory', sub: [
        { label: 'Tailles', perm: 'inventory', app: 'attr-sizes', minApp: '9.1.4', run: "Admin.renderSection('inv-meta')" },
        { label: 'Genres', perm: 'inventory', app: 'attr-genres', minApp: '9.1.4', run: "Admin.renderSection('inv-meta')" },
        { label: 'Groupes d’âge', perm: 'inventory', app: 'attr-ageGroups', minApp: '9.1.4', run: "Admin.renderSection('inv-meta')" },
        { label: 'Styles', perm: 'inventory', app: 'attr-styles', minApp: '9.1.4', run: "Admin.renderSection('inv-meta')" },
        { label: 'Couleurs', perm: 'inventory', app: 'attr-colors', minApp: '9.1.4', run: "Admin.renderSection('inv-meta')" },
        { label: 'Étiquettes', perm: 'inventory', app: 'attr-labels', minApp: '9.1.4', run: "Admin.renderSection('inv-meta')" },
        { label: 'Catégories', perm: 'inventory', app: 'attr-categories', minApp: '9.1.4', run: "Admin.renderSection('inv-meta')" },
        { label: 'Réachat', perm: 'inventory', app: 'attr-reachat', minApp: '9.1.4', run: "Admin.renderSection('inv-meta')" },
      ] },
      { label: 'Modules', sub: [
        { label: 'Infolettre (Resend et expéditeurs)', perm: 'newsletter', app: 'config-infolettre', minApp: '8.64.2', run: "Admin.renderSection('config-infolettre')" },
        { label: 'Fidélité (points, parrainage, paliers)', perm: 'loyalty', app: 'config-fidelite', minApp: '8.64.2', run: "Admin.renderSection('config-fidelite')" },
        { label: 'Relance des clients endormis', perm: 'newsletter', app: 'config-relance', minApp: '8.64.2', run: "Admin.renderSection('config-relance')" },
        { label: 'Seconde vie', perm: 'returns-mgmt', app: 'config-secondevie', minApp: '8.64.2', run: "Admin.renderSection('config-secondevie')" },
        { label: 'Trésorerie des 90 jours', perm: 'compta', app: 'config-tresorerie', minApp: '8.64.2', run: "Admin.renderSection('config-tresorerie')" },
        // (2026-11-28, sa demande : « le module des boîtes de style pour la configuration devrait se retrouver ici ») ;
        // la composition de la saison reste dans le menu (« Boîte de style »).
        { label: 'Boîte de style', perm: 'orders', app: 'config-boite', minApp: '9.2.51', run: "Admin.renderSection('config-boite')" },
        // (2026-11-22, sa demande : « devrait se retrouver dans les configurations aussi »)
        { label: 'Objectifs et défis', perm: 'dashboard', app: 'objectifs', minApp: '8.61.0', run: "Admin.renderSection('objectifs')" },
      ] },
      SEP,
      { label: 'Sécurité', sub: [
        // « Incidents de sécurité » en fenêtre native (#26, 2.75.0). Forme
        // EXPLICITE (le helper S ne pose ni app ni minApp → toujours web).
        // Repli web = renderSection('security-incidents').
        { label: 'Incidents de sécurité', perm: 'security-incidents', app: 'incidents', minApp: '2.75.0', run: "Admin.renderSection('security-incidents')" },
        // « Accès utilisateurs » en fenêtre native (#6 Lot A, 2.65.0). Forme
        // EXPLICITE (pas le helper S, qui ne pose ni app ni minApp → toujours web).
        // Repli web = renderSection('staff'). Création/édition + MFA au Lot B.
        { label: 'Accès utilisateurs', perm: 'staff', app: 'securite', minApp: '2.70.0', run: "Admin.renderSection('staff')" },
        // Les REGLAGES de securite ont leur propre entree depuis le 2026-08-14 :
        // ils valaient pour toute l'entreprise et se cachaient dans un onglet de
        // la gestion des comptes, qu'il fallait traverser pour les atteindre.
        { label: 'Réglages de sécurité', perm: 'staff', app: 'reglages-securite', minApp: '3.2.0', run: "Admin.renderSection('security-policy')" },
        /* (2026-10-18, sa demande : « ça devrait aller dans Configuration › Sécurité ») — une CLÉ et un plafond de
           DÉPENSE : c'est de la sécurité, pas de l'édition publicitaire. Même fenêtre, même onglet qu'avant. */
        { label: 'Clé et plafond de dépense IA', perm: 'config-payments', app: 'config-cles',
          minApp: '2.34.0', tab: 'keys' },
        /* ⚠ ENTREE DE SECTION, ET NON D APPLICATION AUTONOME (2.10.0) : c est
           ce qui la rend ANCRABLE et detachable comme les autres panneaux. Elle
           passe donc par le meme chemin que Commandes ou Depenses — le site
           navigue vers la section hote, la coquille pose la fenetre par-dessus
           ou la detache, selon l etat garde par personne.
           ⚠ Le repli d une coquille anterieure a 2.10.0 mene a << Acces
           utilisateurs >>, qui porte l autre chemin de distribution (celui qui
           part d un compte) : une entree de menu muette serait pire. */
        S('Liens d’installation', 'liens', 'staff'),
        // « Journaux » en fenêtre native (#7 Lot 7a, 2.68.0). Forme explicite.
        /* ⚠ DEUX JETONS DEPUIS LE 2026-09-14, ET C'EST SA DÉCISION (#106b).
           Le journal d'envoi est devenu un onglet d'ici le 2026-09-13 ; l'entrée
           exigeait `staff`, donc quelqu'un qui ne fait QUE du marketing ne voyait
           plus SON PROPRE journal — il n'existait plus aucun chemin vers lui.
           `newsletter` rouvre la porte de la FENÊTRE, et rien d'autre : chaque
           onglet garde son propre cœur, et `journal:verrous` continue d'exiger l’administrateur général. Ouvrir la fenêtre n'accorde aucun onglet. */
        { label: 'Journaux', perm: ['staff', 'newsletter'], app: 'journaux', minApp: '2.70.0', run: "Admin.renderSection('journaux')" },
        { label: 'Rapports d’encan', perm: 'orders:view', app: 'encan-rapports', minApp: '7.74.0' },
        /* ⚠ ENTRÉE À PART DEPUIS LE 3.39.0, ET C'EST LE FOND DU #35. « Verrous »
           était un onglet des Journaux — un rangement faux : un journal est une
           ARCHIVE (ce qui s'est passé), un verrou est un ÉTAT VIVANT (qui tient
           quelle fiche en ce moment). Rangé parmi les archives, l'écran ne se
           rafraîchissait pas ; il fallait cliquer pour voir la vérité.
           ⚠ Le droit administrateur général est DANS LE CŒUR (`journal:verrous`
           refuse les autres) : `perm: 'staff'` n'ouvre qu'une fenêtre, il ne
           décide d'aucun droit — même patron que « Lien comptable ».
           ⚠ Repli d'une coquille antérieure : les Journaux, qui portaient
           l'onglet jusqu'ici. */
        { label: 'Verrous (fiches en cours)', perm: 'staff', app: 'verrous', minApp: '3.39.0',
          run: "Admin.renderSection('journaux')" },
        /* ⚠ « PERSONNEL CONNECTÉ » (2026-09-09) — la dernière partie de sa demande
           du 2026-09-08 : « voir les connectés · déconnecter à distance · envoyer
           un message, pour l’administrateur général seulement ».
           ⚠ L'ENTRÉE PRINCIPALE EST DANS LE MENU DE L'ICÔNE, c'est de là qu'il
           l'a demandée. Celle-ci existe parce que l'icône peut NE PAS ÊTRE
           POSÉE — la veille est débrayable (« Veille des commandes » dans
           Affichage), et sa pose peut échouer. Sans seconde porte, le seul chemin
           vers cet écran disparaîtrait avec l'icône.
           ⚠ `role:` ET NON `perm:` : il n'existe aucun jeton de permission pour
           ce pouvoir, et l'entrée ne doit pas s'afficher à qui se ferait refuser
           à l'ouverture (sa règle du matin : invisible, pas grisée).
           ⚠ NI `run:` NI `tab:` — aucun jumeau web, et il n'y en aura pas : la
           question posée est « qui travaille en ce moment », pas « qui a
           travaillé ». `minApp` fait donc disparaître l'entrée sur une coquille
           trop ancienne plutôt que de la rendre muette. */
        { label: 'Personnel connecté', role: 'superadmin', app: 'presence', minApp: '4.69.0' },
        /* ⚠ « GARDIEN » (2026-10-08, défense contre un intrus) : comptes verrouillés
           par le gardien, derniers gestes comptés, seuils et destinataires des
           alertes. Même montage que « Personnel connecté » : `role:` (aucun jeton
           de permission ne le donne), ni `run:` ni `tab:` (aucun jumeau web) —
           le serveur refuse tout autre rôle (require_superadmin). */
        { label: 'Gardien', role: 'superadmin', app: 'gardien', minApp: '7.5.0' },   // ancrée dès 7.9.0 (section hôte « gardien »)
        /* « NIP » (2026-10-19, sa demande : « une section dédiée NIP, réservée à l’administrateur général, où je
           configure TOUS mes NIP au même endroit »). Même montage que « Gardien » : `role:` (aucun jeton de
           permission ne le donne — invisible pour les autres), ni `run:` ni `tab:` (aucun jumeau web) ; le serveur
           refuse tout autre rôle (nip_etat / nip_ecrire : require_superadmin). Ancrée (section hôte « nips »). */
        { label: 'NIP', role: 'superadmin', app: 'nips', minApp: '7.62.0' },
        // « Sauvegarde » en fenêtre native (#27, 2.76.0). Forme EXPLICITE (le
        // helper S ne pose ni app ni minApp → resterait web pour toujours).
        { label: 'Sauvegarde', perm: 'backups', app: 'sauvegarde', minApp: '2.76.0', run: "Admin.renderSection('sauvegarde')" },
        /* (2026-11-22, sa demande) LA SANTÉ DES DONNÉES : le contrôle de nuit stock / ventes / pièces comptables. */
        { label: 'Santé des données', perm: 'orders', app: 'fiabilite', minApp: '8.69.0', run: "Admin.renderSection('fiabilite')" },
        { label: 'Dossier des exports', app: 'exports' },
        { label: 'Changer le dossier des exports…', app: 'exports-choisir',
        minApp: '4.24.0' },
        { label: 'Mon profil', app: 'profil', minApp: '3.8.0', epCache: true },
        { label: 'Déconnexion', run: 'Admin._confirmLogout()', epCache: true },
        Object.assign(A('Quitter', 'quit'), { epCache: true }),
        { label: 'Base de données', perm: 'config-system', app: 'config-turso', minApp: '2.56.0', tab: 'turso' },
        /* (2026-10-22, sa demande : « le doublon Mode lancement dans Sécurité ») « Mode lancement » n'est plus ici :
           il vit UNE fois, directement dans Configuration (plus bas). Deux portes du même nom pour la même fenêtre. */
      ] },
      SEP,
      /* Consommation des traitements d'image : un ecran de COUT, donc dans
         Configuration et sous le droit `config` — pas dans Catalogue. Qui
         retouche des photos n a pas a connaitre la depense de l entreprise. */
      /* ⚠ ELLE MASQUAIT SUR `config` JUSQU'AU 2026-09-14, et `config` n'existe
         plus au modèle depuis le découpage (#103) : un jeton inconnu est traité
         comme ACCORDÉ, donc cette entrée paraissait POUR TOUT LE MONDE.
         ⚠⚠ `banc-permissions` ne l'a pas vue parce qu'elle passe son droit en
         TROISIÈME ARGUMENT de `S(...)` — son relevé ne connaît que `perm:`.
         C'est le défaut du 2026-09-13 (le libellé en argument), sur un autre
         champ. → `banc-gardes-pont.js` lit maintenant les deux formes. */
      /* (2026-10-18, sa demande) « Traitements d'image (Fal.ai) » n'est plus une entrée de menu : on l'ouvre en
         cliquant la pastille Fal.ai (ou Photoroom) des soldes, au tableau de bord. */
      /* ⚠⚠ CETTE ENTRÉE ÉTAIT `C('Mode lancement', 'launch')` JUSQU'AU 2026-10-18,
         et elle n'a JAMAIS ouvert la fenêtre native. `C(...)` ne posait que `tab:`
         — ni `app:` ni `minApp:` —, donc le clic prenait le chemin de l'onglet
         web : `renderSection('config')` puis `switchConfigTab('launch')`, qui ne
         dessine plus que l'avis « Cet écran vit maintenant dans l'application…
         votre version est plus ancienne » (capture du 2026-10-18, sur une 7.60.14).
         Un avis qui accuse la version alors que c'est l'ENTRÉE qui était fausse.
         Sa jumelle, dans Configuration › Sécurité, était juste depuis la 2.60.0 :
         on avait deux portes du même nom, une seule menait quelque part.
         (2026-10-22) La jumelle de Sécurité est retirée : celle-ci est la seule.
         ➡ Forme explicite, comme sa jumelle, et le droit du SYSTÈME (ouvrir la
         boutique au public), pas celui de l'apparence que `C` accordait.
         `pas-de-coquille-web.js` refuse désormais toute entrée `tab:` sans `app:`. */
      { label: 'Mode lancement', perm: 'config-system', app: 'config-launch', minApp: '2.60.0', tab: 'launch' },

      /* ══ LES RÉGLAGES DU POSTE, ICI MÊME — SA DEMANDE DU 2026-09-14 ══════════
         « met le menu réglages directement dans les configurations ».
         Ils avaient eu leur propre menu de premier niveau le matin même, pour
         sortir d'« Affichage » qui mélangeait quatre familles. Il a raison de le
         replier : « Configuration » et « Réglages » côte à côte dans la barre,
         ce sont DEUX MOTS POUR LA MÊME CHOSE — et devant deux mots pour la même
         chose, on ouvre les deux avant de trouver.
         ⚠ CE QUI EST GARDÉ DU PREMIER GESTE : « Affichage » ne reprend RIEN. Il
         ne garde que ce qui change la vue de l'instant, et c'était le fond de sa
         demande du matin.
         ⚠ ILS SONT EN BAS, APRÈS UN TRAIT : au-dessus vivent les réglages de la
         BOUTIQUE (taxes, livraison, paiements) ; ici, ceux du POSTE (démarrage,
         veille, thème, langue). Deux choses différentes sous un même toit — le
         trait dit laquelle on quitte. */
      SEP,
      /* ⚠ AUCUNE DE CES ENTRÉES N'EST `libre` (2026-09-09, sa demande : « les
         menu qui ne sont pas accessible sans etre logguer doivent être
         invisible … car on ne sait pas quel droit aura la personne qui se
         connecte »). Celle-ci écrit une entrée de démarrage sur le POSTE ; il
         n'y a aucune raison de l'offrir à qui n'a pas encore prouvé qui il est. */
      { label: 'Démarrer avec Windows', app: 'autolaunch-toggle', coche: _autoLaunch },
      /* ⚠⚠ L'INTERRUPTEUR DE LA VEILLE NE PEUT PAS VIVRE DANS LE MENU DE L'ICÔNE,
         et ce n'est pas un détail de rangement : décocher RETIRE l'icône, donc le
         menu par lequel on viendrait recocher. Un interrupteur qui se coupe
         l'accès à lui-même est un interrupteur à sens unique.
         ⚠ La PAUSE, elle, reste dans le menu de l'icône : mettre en pause garde
         l'icône, donc le chemin du retour. Les deux gestes ne sont pas le même. */
      { label: 'Veille des commandes (icône)', app: 'veille-toggle', minApp: '4.68.0', coche: _veille },
      SEP,
      /* ⚠ LES DEUX ENTRÉES DU CADRE NATIF SONT RETIRÉES (2026-09-25, sa demande,
         capture à l'appui : « supprime cela »). « Cadre de l'administration
         (aperçu) » et « Cadre natif : allumer / éteindre (redémarre) » étaient
         l'essai de portage #90, réservé à l’administrateur général. Les gestes
         `cadre` et `cadre-bascule` restent connus de la coquille — sans entrée,
         ils ne s'atteignent plus ; un poste où le cadre serait resté allumé a
         toujours la sortie de secours du cadre lui-même (`cadre:eteindre`). */
      /* ⚠⚠ LES OUTILS DE DÉVELOPPEMENT NE SONT PLUS `libre` (2026-09-09), et
         c'était la fuite la plus large des quatre. Ouverts depuis l'écran de
         connexion, ils donnent la CONSOLE et le stockage local de la page — donc
         `elg_users`, `elg_orders`, `elg_products`, les miroirs complets des
         clientes, des commandes et du catalogue, lisibles sans session. Le menu
         était la seule porte (la barre de menus de l'application est construite
         par nous : Electron n'y laisse aucun raccourci par défaut, et `F12` n'est
         branché que sur les fenêtres natives, qui n'existent pas hors session).
         Retirer `libre` ferme donc vraiment la porte, ce n'est pas décoratif.
         ⚠ « Réduire » RESTE `libre` : c'est un bouton de fenêtre, il ne montre
         rien et on en a besoin avant de se connecter comme après. */
      { label: 'Outils de développement', app: 'devtools' },
    ] },
    /* ⚠ LE COMPTE DEVIENT UN MENU ORDINAIRE, ET IL EST PLACÉ AU MILIEU.
       C'était une icône « personnage » au bout de la barre, dans le petit groupe
       collé aux boutons de fenêtre — que l'utilisateur a refusé le 2026-08-12.
       En menu nommé, il se lit, il se cherche, et il n'entre en concurrence avec
       rien. Sa place AVANT Affichage est délibérée : le plus loin possible du
       coin haut-droit, qui appartient au système.
       Il porte son EN-TÊTE (nom, rôle, courriel) : `entete` est lu par les deux
       dessinateurs — le panneau de la page et celui de la coquille.
       ⚠ Aucune entrée `libre` : le menu disparaît donc tout seul à l'écran de
       connexion, où il n'aurait rien à montrer. */
    /* ⚠ PAS DE MENU « COMPTE ». Il a existé quelques heures le 2026-08-12 et
       l'utilisateur l'a refusé : « je ne veux pas un menu ». Deux entrées
       derrière un déroulant, c'est deux gestes pour se déconnecter alors que
       c'est le geste qu'on veut trouver SANS chercher. Le compte est désormais
       une ZONE dessinée dans la barre (voir `zoneCompte`) : la personne et ses
       deux commandes, visibles d'un coup d'œil. */
    { label: 'Affichage', emoji: '🖥️', items: [
      /* (2026-11-18, sa demande : « pour Affichage c'est beaucoup trop d'options, réduis ») `epCache` : l'entrée reste
         dans le modèle — raccourcis clavier et Ctrl K l'atteignent toujours — mais le panneau Épuré ne la montre pas. */
      A('Recharger', 'reload'), Object.assign(A('Recharger (vider le cache)', 'reload-hard'), { epCache: true }),
      SEP,
      /* (2026-11-19, sa capture : « quand on choisit plein écran la case ne se coche pas ») L'entrée porte son état. */
      Object.assign(A('Plein écran', 'fullscreen'), { coche: pleinEcranActif() }), Object.assign(A('Zoom avant', 'zoom-in'), { epCache: true }),
      Object.assign(A('Zoom arrière', 'zoom-out'), { epCache: true }), Object.assign(A('Zoom normal', 'zoom-reset'), { epCache: true }),
      SEP,
      /* ⚠ « Réduire » RESTE `libre` : c'est un bouton de fenêtre, il ne montre
         rien et on en a besoin avant de se connecter comme après. */
      Object.assign(A('Réduire', 'minimize'), { epCache: true }),
      /* ══ L'ALLURE DU POSTE REVIENT DANS « AFFICHAGE » (2026-11-18, sa demande : « tout ça devrait être dans
         Affichage et non Configuration ») — elle remplace celle du 2026-09-14 (« Affichage ne reprend rien »).
         Thème sombre, barre d'état, position du menu, jeu de couleurs et densité. Aucune n'est `libre` : elles
         restent invisibles avant la connexion, comme dans Configuration. ══ */
      SEP,
      /* ⚠ LE THÈME N'APPARAÎT QUE CONNECTÉ — c'est une préférence de COMPTE,
         portée par `Admin._toggleUiTheme`, et `Admin` n'existe pas avant la
         connexion : le serveur ne sert les modules d'administration qu'aux
         sessions actives. (Il fut un temps une icône coincée entre la version et
         les boutons de fenêtre — retirée le 2026-08-12 : « ça ne fait pas beau ».) */
      /* (2026-12-07, sa demande : « ajoute mon mode nuit et jour ici ») La case « Thème sombre » devient une section
         « Mode » à deux choix, comme Densité : on voit d'un coup d'œil lequel est actif. Chaque choix ne bascule que
         s'il n'est pas déjà le mode en cours (voir modeJourNuit ; en natif : natif-sombre:jour|nuit, menu-natif.js). */
      { label: 'Mode', sub: [
        { label: 'Jour', coche: !sombreActif(), run: "AppBar.modeJourNuit('jour')" },
        { label: 'Nuit', coche: sombreActif(), run: "AppBar.modeJourNuit('nuit')" },
      ] },
      /* ⚠ LA BARRE D'ÉTAT SE MASQUE, ET ELLE EST RANGÉE ICI (#120) — avec le
         thème et le jeu de couleurs, parce que c'est la même famille : ce qui
         décide de l'allure du poste et se règle une fois.
         ⚠ ELLE MANGE 26 px EN PERMANENCE. Toute chrome qui prend de la hauteur
         sans jamais pouvoir se retirer finit par gêner quelqu'un — la leçon des
         bandeaux de tuiles, réglée le matin même.
         ⚠ `run:` ET NON `app:` : c'est le SITE qui la dessine, il n'y a aucune
         action de coquille derrière. Une entrée `app:` aurait demandé une clé
         que `actionApp` ne connaît pas, et le clic n'aurait RIEN fait. */
      /* ⚠ LA POSITION DU MENU EST UNE SORTIE DE SECOURS. Elle ne vivait que dans
         le panneau de la poignée, en bas du rail — or ce panneau s'ouvre vers le
         bas, donc HORS DE L'ÉCRAN une fois la barre ancrée sur un flanc : on ne
         pouvait plus la remettre en haut, et il fallait aller réécrire le réglage
         à la main (2026-08-09). Un réglage qui décide de sa propre accessibilité
         doit avoir une seconde porte, dans un menu ordinaire qui, lui, s'ouvre
         toujours. C'est aussi pourquoi elle ne doit JAMAIS retourner dans un menu
         qui pourrait devenir inatteignable.
         ⚠⚠ `sub:` ET NON `items:`. Ces deux entrées ont été écrites avec `items`,
         qui est la clé des enfants d'un menu de PREMIER NIVEAU. La clé d'un
         SOUS-menu est `sub` — c'est elle que lisent le panneau de la page
         (`it.sub` dans `panneau`), le panneau flottant de la coquille
         (`menubar.js`) et le menu natif (`versTemplateNatif`). Les trois voyaient
         donc une entrée SANS sous-menu, sans `run`, sans `app` et sans `section` :
         une rangée sans flèche, qui ne faisait RIEN au clic. Signalé le
         2026-08-20, capture à l'appui : « Jeu de couleurs — cela non plus ».
         ⚠ Une faute de ce genre ne lève rien : pas d'exception, pas de trace,
         rien qu'un menu inerte. D'où l'étape ajoutée au vérificateur : une entrée
         de menu sans AUCUN chemin d'action est désormais refusée. */
      { label: 'Position du menu', sub: _reglagesItems(), epCache: true },   // (2026-11-18, « à retirer, ça ne sert plus à rien ») — en Épuré, le menu est à gauche
      /* (2026-11-18, sa demande) « Jeu de couleurs » devient « Thèmes » : le look est toujours Épuré, on en choisit le
         thème (sandriza-desktop/src/teintes.js). Les anciens jeux (Lin, Carbone, Doré…) sont retirés. */
      { label: 'Thèmes', sub: _teintesItems() },
      /* (2026-11-18, relooking) La densité de TOUTES les fenêtres — réglage du poste, comme le jeu de couleurs.
         Libellés écrits en `label:` : banc-menu-langue les relève et exige leur traduction. */
      { label: 'Densité', sub: [
        { label: 'Confortable', coche: (R.densite || 'confortable') !== 'compacte', run: "AppBar.regler('densite','confortable')" },
        { label: 'Compacte', coche: R.densite === 'compacte', run: "AppBar.regler('densite','compacte')" },
      ] },
    ] },

    { label: 'Aide', emoji: '❓', items: [
      /* (2026-12-27, sa demande : « au lieu de cela, mets un petit symbole de vérification dans le bas ») Connecté, c'est le
         symbole ⟳ de la barre d'état (dessinerStatut). L'entrée reste à l'écran de connexion, qui n'a pas cette barre. */
      ...(connecte() ? [] : [A('Vérifier les mises à jour…', 'update-check')]),
      /* (2026-11-25, lot 6 — SA DÉCISION) PLUS DE BASCULE : l'application de production prépare la boutique dans le
         test (turso-proxy.php, bt_prepa_*) et la publie par « Publier en production… » (menu Boutique). Sur admtest.*
         (si quelqu'un y est encore), le retour à la production reste offert. */
      ...(/^admtest\./i.test(location.hostname) ? [SEP, A('Revenir à la production', 'env-prod')] : []),
      SEP,
      // En fenêtre NATIVE depuis 1.59.2 — la boîte du site (SzNotes) reste le
      // repli des coquilles plus anciennes.
      /* ⚠⚠ `libre` RETIRÉ LE 2026-09-11, sur sa demande : « retire les notes de mise
         à jour du menu de la page de connexion, ça ne sert à rien ici ». Il a doublement
         raison, et la seconde raison est la plus sérieuse : `Pont.notesLire` commence par
         `if (!_session()) return _non('session')`. L'entrée n'était donc pas seulement
         inutile à l'écran de connexion — elle ouvrait une fenêtre qui refusait aussitôt.
         ⚠ UNE ENTRÉE QUI MÈNE À UN REFUS EST PIRE QU'UNE ENTRÉE ABSENTE : elle promet
         quelque chose, fait cliquer, puis se dédit. C'est exactement la règle posée le
         2026-09-09 pour les quatre autres entrées qui ont perdu `libre`.
         ⚠ « Vérifier les mises à jour… » RESTE `libre` : elle, elle fonctionne hors
         session, et c'est même là qu'on en a le plus besoin — un poste qui n'arrive pas à
         se connecter peut être un poste en retard de version. Le séparateur au-dessus
         disparaît tout seul : `nettoyer` retire les traits devenus orphelins. */
      { label: 'Notes des mises à jour…', app: 'notes', minApp: '1.59.2', run: 'SzNotes()' },
    ] },
    /* « À propos » a son propre menu, à la DROITE d'Aide (demandé le 2026-08-12).
       C'est la place que lui donnent les applications de bureau depuis toujours :
       un menu qui ne contient que l'identité du logiciel, en bout de barre, là où
       personne ne le cherche par erreur en travaillant.
       ⚠ `libre: true` (par le helper A) : cette entrée ne demande aucune
       permission, elle paraît donc AUSSI à l'écran de connexion — c'était déjà le
       cas quand elle vivait dans Aide, ce n'est pas une exposition nouvelle. */
    { label: '?', emoji: 'ℹ️', items: [
      /* Le numéro de version n'est PLUS ici : il est revenu au coin haut-droit de
         la barre, en gris pâle, à la demande de l'utilisateur (2026-08-14 —
         « discret, au lieu de le mettre dans le menu »). Voir `.sz-ver` et le bout
         de `dessiner()`. Ce menu ne garde que l'identité du logiciel. */
      A('À propos', 'about'),
    ] },
  ];
const connecte = () => {
    try {
      if (typeof Staff === 'undefined' || typeof Admin === 'undefined') return false;
      return !!(Staff.getSession && Staff.getSession());
    } catch { return false; }
  };
const _roleCourant = () => {
    try { return (Staff.getSession && Staff.getSession() || {}).role || ''; }
    catch { return ''; }
  };
const permOk = (perm) => {
    if (!perm) return true;
    /* ⚠ FORME À PLUSIEURS JETONS — AJOUTÉE LE 2026-09-14 POUR #106.
       `perm: ['staff','newsletter']` veut dire « l'UN OU L'AUTRE suffit ».
       Il fallait la traiter ICI, en premier : plus bas, `String(perm)` aurait
       donné « staff,newsletter », un jeton que le modèle ne déclare pas — donc
       INCONNU, donc ACCORDÉ, donc l'entrée paraissait pour TOUT LE MONDE. La
       règle du jeton inconnu, écrite pour protéger d'un renommage, aurait
       silencieusement ouvert le menu. */
    if (Array.isArray(perm)) return perm.some(permOk);
    try {
      if (typeof Staff === 'undefined') return true;
      const defs = Staff.PERMISSIONS || {};
      // ⚠ Un jeton peut porter une ACTION (`products:add`). `defs` ne liste que
      // les MODULES : on teste donc la partie gauche. Sans ça, `products:add`
      // passerait pour un jeton inconnu — donc autorisé, l'inverse du but.
      if (!defs[String(perm).split(':')[0]]) return true;
      // ⚠ FORME SANS DEUX-POINTS, ET C'EST DÉLIBÉRÉ.
      // `can('produits:view')` exige l'action `view` — or plusieurs modules n'en
      // déclarent pas : quelqu'un ayant `config:edit` se voyait alors refuser
      // l'entrée Configuration. Sans deux-points, `hasPermission` répond vrai
      // dès qu'UNE sous-action du module est accordée, ce qui est exactement la
      // question posée ici : « cette personne a-t-elle affaire à ce module ? »
      return !!(Staff.can && Staff.can(perm));
    } catch { return true; }
  };
const visible = (it) => it.sep || it.libre
    || (connecte() && permOk(it.perm) && (!it.role || _roleCourant() === it.role));
const nettoyer = (items) => {
    const gardes = [];
    items.forEach((it) => {
      if (it.sub) { const s = nettoyer(it.sub); if (s.length) gardes.push({ ...it, sub: s }); return; }
      if (visible(it)) gardes.push(it);
    });
    const out = [];
    gardes.forEach((it) => {
      if (it.sep && (!out.length || out[out.length - 1].sep)) return;
      out.push(it);
    });
    while (out.length && out[out.length - 1].sep) out.pop();
    return out;
  };
const modeleFiltre = () => MODELE()
    .map((m) => ({ label: m.label, emoji: m.emoji, entete: m.entete, items: nettoyer(m.items) }))
    .filter((m) => m.items.length);
const _compteDonnees = () => {
    let st = null;
    try { st = (typeof Staff !== 'undefined' && Staff.getCurrentStaff) ? Staff.getCurrentStaff() : null; } catch {}
    if (!st) return null;
    const nom = st.name || st.username || st.email || 'Compte';
    let role = null;
    try { role = (Staff.ROLES || {})[st.role] || null; } catch {}
    return {
      nom,
      role: role ? role.label : '',
      couleur: (role && role.color) || '#C49A6C',
      courriel: (st.email && st.email !== nom) ? st.email : '',
      initiales: String(nom).trim().split(/[\s._-]+/).filter(Boolean)
        .slice(0, 2).map((m) => m[0]).join('').toUpperCase() || '?',
    };
  };
const _compteItems = () => ([
    /* ⚠ PLUS DE `run:` (2026-08-19) : l'écran web n'existe plus. La route
       `my-profile` survit et porte l'avis — c'est elle que le bouton de profil de
       la barre d'administration emprunte. */
    { label: 'Mon profil', app: 'profil', minApp: '3.8.0' },
    SEP,
    { label: 'Déconnexion', run: 'Admin._confirmLogout()' },
  ]);
const pleinEcranActif = () => {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: fullscreen)').matches) return true;
      return Math.abs(window.outerWidth - screen.width) <= 2 && Math.abs(window.outerHeight - screen.height) <= 2;
    } catch (e) { return false; }
  };
const sombreActif = () => {
    const attr = document.documentElement.getAttribute('data-admin-ui') === 'dark';
    if (attr) return true;
    // ⚠⚠ « L'ATTRIBUT ABSENT » NE VEUT PAS DIRE « THÈME CLAIR ». `_applyThemes`
    // (admin.js) POSE l'attribut en sombre et le RETIRE en clair : absent
    // signifie donc soit « clair », soit « pas encore appliqué ». Or à la
    // connexion, la barre se redessine AVANT que `_applyThemes` n'ait tourné —
    // elle sortait donc en CLAIR, puis basculait en sombre une fraction de
    // seconde plus tard. Signalé le 2026-08-09 : « ce changement visuel est
    // dérangeant ».
    // Le remède n'est PAS de retomber sur `R.sombre` (la valeur retenue par la
    // coquille) : elle a déjà FORCÉ le sombre une fois, et la barre restait
    // noire sur un panneau blanc sans moyen d'en sortir. On lit la MÊME SOURCE
    // que `_applyThemes` lui-même — la préférence du poste, synchrone et
    // disponible dès le premier trait. Elle vaut « light » explicitement quand
    // le thème est clair : aucun forçage possible.
    let pref = '';
    try { pref = localStorage.getItem('elg_admin_ui_theme') || ''; } catch (e) { pref = ''; }
    if (pref) return pref === 'dark';
    // Rien de retenu (premier passage sur ce poste) : ce que la coquille sait,
    // pour que la barre ne change pas d'allure une seconde après l'ouverture.
    return !!R.sombre;
  };
const __poserR = (x) => { R = Object.assign({}, R, x || {}); };
return { modeleFiltre, _compteDonnees, _compteItems, _reglagesItems, _roleCourant, connecte, __poserR };
};
