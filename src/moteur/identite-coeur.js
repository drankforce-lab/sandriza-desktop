'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/identite.js) depuis  — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const Staff = (() => {
const STAFF_KEY    = 'elg_staff_users';
const SESSION_KEY  = 'elg_staff_session';
const PERMISSION_DEFS = {
    // ── Boutique ─────────────────────────────────────────────
    dashboard:       { label: 'Tableau de bord',           actions: ['view'],
      desc: 'La page d’accueil de l’administration : chiffre du jour, commandes récentes, alertes de stock. Ne donne accès à rien d’autre — c’est le minimum pour que quelqu’un puisse entrer et voir où en est la boutique.' },
    products:        { label: 'Produits en vente',          actions: ['view', 'add', 'edit', 'delete'],
      desc: 'La fiche des articles : nom, prix, description, photos, catégorie. <b>Modifier</b> change le prix affiché au client. <b>Supprimer</b> retire l’article de la boutique.' },
    reviews:         { label: 'Avis produits',              actions: ['view', 'edit', 'delete'],
      desc: 'Les avis laissés par la clientèle. <b>Modifier</b> permet de publier ou de masquer un avis ; <b>Supprimer</b> l’efface définitivement.' },
    inventory:       { label: 'Inventaire',                 actions: ['view', 'add', 'edit', 'delete'],
      desc: 'Les quantités en stock, par taille et par couleur, et les entrepôts. C’est ce qui décide si un article peut être vendu — une quantité fausse fait vendre ce qui n’existe plus.' },
    photos:          { label: 'Photos',                     actions: ['view', 'edit'],
      desc: 'La photothèque et le Studio virtuel. ⚠ Les traitements du Studio (détourage, mannequin) <b>coûtent un crédit par photo</b> : ce droit engage de l’argent.', sensible: true },
    collections:     { label: 'Collections',                actions: ['view', 'add', 'edit', 'delete'],
      desc: 'Les regroupements d’articles mis en avant dans la boutique (nouveautés, saison, thème).' },
    orders:          { label: 'Commandes',                  actions: ['view', 'edit', 'delete'],
      desc: 'Les commandes reçues : contenu, montants, coordonnées du client, changement de statut. <b>Voir</b> donne accès à des renseignements personnels — adresse, téléphone, historique d’achat.' },
    shipping:        { label: 'Expéditions',                 actions: ['view', 'edit'],
      desc: 'La préparation, les étiquettes de transport et les ramassages. ⚠ <b>Acheter une étiquette engage des frais réels</b> chez le transporteur.', sensible: true },
    liquidation:     { label: 'Liquidation / Vente finale', actions: ['view', 'add', 'edit', 'delete'],
      desc: 'Le passage d’articles en vente finale. ⚠ Un article en vente finale <b>n’est plus remboursable</b> : la décision se répercute sur les droits du client.', sensible: true },
    // ── Gestion ──────────────────────────────────────────────
    customers:       { label: 'Clients',                    actions: ['view', 'edit', 'delete'],
      desc: 'Les comptes de la clientèle : coordonnées, adresses, historique. ⚠ <b>Renseignements personnels</b> — la Loi 25 s’applique. <b>Supprimer</b> efface un compte et son histoire.', sensible: true },
    blacklist:       { label: 'Liste noire',                actions: ['view', 'add', 'delete'],
      desc: 'Les adresses bloquées à la commande. Y inscrire quelqu’un l’empêche d’acheter.' },
    suppliers:       { label: 'Fournisseurs',               actions: ['view', 'add', 'edit', 'delete'],
      desc: 'Le carnet des fournisseurs : personne-ressource, courriel, adresse, conditions.' },
    pages:           { label: 'Pages du site',              actions: ['view', 'add', 'edit', 'delete'],
      desc: 'Le contenu public : FAQ, contact, guide des tailles, politiques. ⚠ Les <b>politiques</b> (retours, vie privée) sont des engagements juridiques envers la clientèle.', sensible: true },
    'returns-mgmt':  { label: 'Gestion des retours',        actions: ['view', 'edit', 'delete'],
      desc: 'Les demandes de retour : accepter, refuser, suivre le colis de retour. Ne permet pas de rembourser — c’est le module <b>Remboursements</b> qui sort l’argent.' },
    'support-mgmt':  { label: 'Messagerie clients',         actions: ['view', 'edit', 'delete'],
      desc: 'Les messages reçus par le formulaire de contact et le suivi des demandes.' },
    // ── Marketing ────────────────────────────────────────────
    promotions:      { label: 'Promotions et coupons',       actions: ['view', 'add', 'edit', 'delete'],
      desc: 'Les rabais, codes promo et bannières. ⚠ <b>Un coupon mal réglé coûte une marge sur chaque commande</b>, et il s’applique immédiatement.', sensible: true },
    giftcards:       { label: 'Cartes-cadeaux',             actions: ['view', 'add', 'edit', 'delete'],
      desc: 'L’émission et le suivi des cartes-cadeaux. ⚠ <b>Créer une carte crée de l’argent</b> utilisable dans la boutique.', sensible: true },
    newsletter:      { label: 'Infolettre',                 actions: ['view', 'add', 'edit', 'delete'],
      desc: 'Les abonnés, les campagnes et les chaînes automatisées. ⚠ <b>Un envoi part pour de vrai et ne se rappelle pas</b> — il atteint toute la liste.', sensible: true },
    chat:            { label: 'Chat en ligne',              actions: ['view', 'edit'],
      desc: 'Les conversations en direct avec les visiteurs et le réglage du widget.' },
    recommendations: { label: 'Recommandations',            actions: ['view', 'edit'],
      desc: 'Les suggestions d’articles affichées au client (« vous aimerez aussi »).' },
    sociaux:         { label: 'Réseaux sociaux',            actions: ['view', 'add', 'edit', 'delete'],
      desc: 'Les publications vers les réseaux. ⚠ <b>Une publication est publique dès qu’elle part</b>, au nom de la boutique.', sensible: true },
    analytics:       { label: 'Publicité ciblée et statistiques',        actions: ['view', 'edit'],
      desc: 'Les chiffres de fréquentation et les étiquettes publicitaires. ⚠ Modifier touche au <b>suivi des visiteurs</b> — un domaine encadré par la loi.', sensible: true },
    loyalty:         { label: 'Fidélisation',               actions: ['view', 'edit'],
      desc: 'Le programme de points et les récompenses. ⚠ <b>Les points valent de l’argent</b> à l’encaissement.', sensible: true },
    // ── Comptabilité ─────────────────────────────────────────
    billing:         { label: 'Facturation',                actions: ['view', 'add', 'edit', 'delete'],
      desc: 'Les factures et les états de compte. ⚠ Une facture est une <b>pièce comptable</b> : la modifier après émission se justifie devant un vérificateur.', sensible: true },
    payments:        { label: 'Paiements Square',           actions: ['view', 'edit'],
      desc: 'Les encaissements et le terminal. <b>Voir</b> montre les montants reçus ; <b>Modifier</b> touche au réglage de l’encaissement.', sensible: true },
    refunds:         { label: 'Remboursements',             actions: ['view', 'add'],
      desc: '⚠⚠ <b>Ce droit rend de l’argent à un client, et un remboursement ne s’annule pas d’un clic.</b> <b>Ajouter</b> = émettre un remboursement. À n’accorder qu’à qui a le droit de décider d’un geste commercial.', sensible: true },
    impot:           { label: 'Fiscalité et impôt',          actions: ['view', 'edit'],
      desc: 'Les rapports de taxes (TPS/TVQ), les revenus et les documents fiscaux de fin d’année.', sensible: true },
    compta:          { label: 'Rapports et budget',         actions: ['view', 'edit'],
      desc: 'Les rapports sur une ou plusieurs années (état des résultats, marge, comparaison d’un exercice à l’autre) et la <b>gestion budgétaire</b>. <b>Voir</b> montre le chiffre d’affaires, la marge et le résultat net ; <b>Modifier</b> pose le budget de l’année. ⚠ Ce droit met sous les yeux la santé financière complète de l’entreprise, en un seul écran — c’est plus que ce que montre n’importe quelle autre section prise séparément.', sensible: true },
    expenses:        { label: 'Dépenses',                   actions: ['view', 'add', 'edit', 'delete'],
      desc: 'La saisie des dépenses déductibles et de leurs reçus. Ce qui est inscrit ici se retrouve dans la déclaration.' },
    // ⚠ Réservés au SUPER-ADMIN (exclus du rôle admin plus bas) — actions
    // financières/destructrices sensibles (décision 2026-08-03).
    bankrec:         { label: 'Conciliation bancaire',      actions: ['view', 'edit'],
      desc: '⚠⚠ Le rapprochement des encaissements avec le compte bancaire. <b>Une conciliation verrouillée ne se rouvre jamais.</b> Réservé au super-administrateur.', sensible: true },
    backups:         { label: 'Sauvegardes et lien comptable', actions: ['view', 'edit'],
      desc: '⚠⚠⚠ Les sauvegardes et leur RESTAURATION. <b>Restaurer remplace les données actuelles par celles d’un autre jour</b> — tout ce qui a été fait depuis disparaît. Réservé au super-administrateur.', sensible: true },
    // ── Configuration — DÉCOUPÉE LE 2026-09-13 ────────────────
    'config-appearance': { label: 'Apparence et contenu de la boutique', actions: ['view', 'edit'],
      desc: 'Le thème et les couleurs, la page d’accueil, le logo et la marque, les icônes, le menu de la boutique, le pied de page, les heures d’ouverture, les modèles d’affichage et la logothèque. <b>Tout se voit, rien ne coûte</b> — c’est la partie de la configuration qu’on peut confier sans crainte.' },
    'config-payments':   { label: 'Clés de paiement et taxes', actions: ['view', 'edit'],
      desc: '⚠⚠⚠ <b>Les clés d’interface (Square, Resend…) et les taux de taxe.</b> Changer une clé change <b>où l’argent est encaissé</b> ; changer un taux change ce que le client paie et ce qu’on remet au gouvernement. À réserver à qui répond de l’argent de la boutique.', sensible: true },
    'config-shipping':   { label: 'Livraison, retours et transporteurs', actions: ['view', 'edit'],
      desc: 'Les frais et zones de livraison, les pays desservis, les règles de retour, les comptes de transporteur et les imprimantes d’étiquettes. ⚠ Les frais réglés ici sont <b>facturés au client à chaque commande</b>.', sensible: true },
    'config-comms':      { label: 'Communications et automatisations', actions: ['view', 'edit'],
      desc: 'La téléphonie, les gabarits de courriel, les automatisations et le branchement des statistiques. ⚠ Une automatisation mal réglée <b>envoie toute seule</b>, sans que personne relise.', sensible: true },
    'config-system':     { label: 'Base de données et mode lancement', actions: ['view', 'edit'],
      desc: '⚠⚠⚠ <b>La base de données et l’ouverture de la boutique au public.</b> Restaurer, migrer ou basculer le mode lancement touche <b>toute la boutique d’un coup</b>. Réservé au super-administrateur.', sensible: true },
    // ── Système ──────────────────────────────────────────────
    'security-incidents': { label: 'Incidents de sécurité (Loi 25)', actions: ['view', 'edit', 'delete'],
      desc: 'Le registre des incidents de confidentialité exigé par la Loi 25. ⚠ C’est un <b>registre légal</b> : il se tient, il ne se nettoie pas.', sensible: true },
    staff:           { label: 'Personnel et journaux',       actions: ['view', 'add', 'edit', 'delete'],
      desc: '⚠⚠⚠ <b>Ce droit donne le droit de donner des droits.</b> Qui peut créer un accès peut s’en créer un plus puissant, ou retirer celui des autres. C’est la clé de toutes les autres — à n’accorder qu’à qui dirige.', sensible: true },
  };
const CONFIG_DECOUPE = ['config-appearance', 'config-payments', 'config-shipping',
    'config-comms', 'config-system'];
const PERMISSIONS = {};
  Object.entries(PERMISSION_DEFS).forEach(([mod, def]) => {
    def.actions.forEach(act => { PERMISSIONS[mod + ':' + act] = def.label; });
  });
const _actionsDe = (mod) => (PERMISSION_DEFS[mod] ? PERMISSION_DEFS[mod].actions : []).map(a => mod + ':' + a);
const _tous = (...mods) => mods.flatMap(_actionsDe);
const ROLES = {
    superadmin: { label: 'Super-administrateur', color: '#dc2626', icon: '👑',
      desc: 'Tout, sans exception — y compris les clés de paiement, la base de données, la conciliation bancaire, les sauvegardes et la gestion des accès. <b>Il en faut au moins un actif en tout temps</b> : le serveur refuse la dernière suppression.',
      permissions: Object.keys(PERMISSIONS) },

    admin: { label: 'Administrateur', color: '#7c3aed', icon: '🛡',
      desc: 'Dirige la boutique au quotidien : produits, commandes, clients, marketing, comptabilité courante, apparence du site. <b>Ne touche pas</b> aux accès du personnel, à la conciliation bancaire, aux sauvegardes, aux clés de paiement ni à la base de données.',
      // ⚠ bankrec (conciliation bancaire) et backups (restauration de sauvegarde +
      // portail Lien comptable) = SUPER-ADMIN SEULEMENT (décision 2026-08-03) :
      // actions trop sensibles pour l'administrateur général.
      // ⚠ config-payments et config-system les rejoignent le 2026-09-13, pour la
      // même raison : ils étaient noyés dans `config` et personne ne les voyait.
      permissions: Object.keys(PERMISSIONS).filter(p => !p.startsWith('staff:')
        && !p.startsWith('bankrec:') && !p.startsWith('backups:')
        && !p.startsWith('config-payments:') && !p.startsWith('config-system:')) },

    gerant: { label: 'Gérant de boutique', color: '#4f46e5', icon: '🏬',
      desc: 'Mène les opérations : catalogue, inventaire, commandes, expéditions, clientèle, retours, promotions et apparence du site. <b>Ne voit ni la comptabilité, ni les accès, ni aucun réglage d’argent.</b> Le rôle à donner à qui fait tourner la boutique sans en tenir les comptes.',
      permissions: [
        'dashboard:view',
        ..._tous('products', 'reviews', 'inventory', 'photos', 'collections', 'orders',
          'shipping', 'liquidation', 'customers', 'blacklist', 'suppliers',
          'returns-mgmt', 'support-mgmt', 'promotions', 'giftcards', 'chat',
          'recommendations', 'loyalty', 'config-appearance'),
        'pages:view', 'pages:edit', 'billing:view',
      ] },

    comptable: { label: 'Comptable', color: '#0284c7', icon: '📊',
      desc: 'Tient les livres : facturation, dépenses, taxes et impôt, encaissements, remboursements. <b>Voit les commandes sans pouvoir les modifier</b> ; ne touche ni au catalogue, ni aux clients, ni aux réglages. La conciliation bancaire reste au super-administrateur.',
      permissions: ['dashboard:view', 'billing:view', 'billing:add', 'billing:edit',
        'orders:view', 'refunds:view', 'refunds:add', 'impot:view', 'impot:edit',
        'expenses:view', 'expenses:add', 'expenses:edit', 'expenses:delete',
        'payments:view', 'liquidation:view', 'customers:view',
        // ⚠ Le comptable POSE le budget : c'est son métier, pas une faveur.
        'compta:view', 'compta:edit'] },

    expediteur: { label: 'Commis à la livraison', color: '#059669', icon: '📦',
      desc: 'Expédie ce qui est prêt : étiquettes de transport, ramassages, suivi, retours reçus. <b>Voit les commandes et le stock sans pouvoir changer un prix.</b> ⚠ Acheter une étiquette engage des frais réels chez le transporteur.',
      permissions: ['dashboard:view', 'orders:view', 'orders:edit',
        'shipping:view', 'shipping:edit', 'returns-mgmt:view', 'returns-mgmt:edit',
        'inventory:view', 'products:view', 'config-shipping:view'] },

    preparateur: { label: 'Commis à la préparation de commandes', color: '#0d9488', icon: '🧺',
      desc: 'Prépare et emballe : liste de cueillette, bordereau, passage d’une commande à « prête ». <b>Ne voit ni les montants encaissés, ni les clients hors de la commande en cours</b>, et ne peut rien expédier — c’est le commis à la livraison qui achète l’étiquette.',
      permissions: ['dashboard:view', 'orders:view', 'orders:edit',
        'inventory:view', 'inventory:edit', 'products:view', 'photos:view', 'shipping:view'] },

    magasinier: { label: 'Commis à l’inventaire', color: '#7c2d12', icon: '📥',
      desc: 'Compte, range et réapprovisionne : quantités, entrepôts, transferts, articles endommagés, étiquettes code-barres, carnet des fournisseurs. <b>Ne vend rien et ne voit aucune commande.</b>',
      permissions: ['dashboard:view', ..._tous('inventory'),
        'products:view', 'products:edit', 'suppliers:view', 'suppliers:add', 'suppliers:edit',
        'liquidation:view', 'liquidation:add', 'liquidation:edit', 'photos:view'] },

    service: { label: 'Service à la clientèle', color: '#be185d', icon: '💬',
      desc: 'Répond à la clientèle : messagerie, chat en direct, retours, mise à jour d’une fiche client, suivi d’une commande. <b>Peut accepter un retour mais PAS rembourser</b> — l’argent reste une décision à part.',
      permissions: ['dashboard:view', 'orders:view', 'orders:edit',
        'customers:view', 'customers:edit', ..._tous('returns-mgmt', 'support-mgmt'),
        'chat:view', 'chat:edit', 'giftcards:view', 'products:view',
        'blacklist:view', 'blacklist:add', 'reviews:view', 'reviews:edit'] },

    marketing: { label: 'Marketing', color: '#d97706', icon: '📣',
      desc: 'Fait connaître la boutique : promotions, cartes-cadeaux, infolettre, réseaux sociaux, recommandations, fidélisation, pages du site. ⚠ <b>Un envoi d’infolettre et une publication sociale partent pour de vrai</b> et ne se rappellent pas.',
      permissions: ['dashboard:view', 'products:view', 'collections:view',
        ..._tous('promotions', 'giftcards', 'sociaux', 'pages'),
        'newsletter:view', 'newsletter:add', 'newsletter:edit',
        'chat:view', 'chat:edit', 'recommendations:view', 'recommendations:edit',
        'analytics:view', 'loyalty:view', 'loyalty:edit', 'liquidation:view'] },

    lecture: { label: 'Consultation seulement', color: '#475569', icon: '👁',
      desc: 'Regarde sans rien changer — aucune action d’écriture, nulle part. Le rôle à donner à un comptable externe, à un stagiaire ou le temps d’une formation. <b>Les sections sensibles (accès, clés, sauvegardes, conciliation) restent invisibles</b> même en lecture.',
      /* ⚠ ON N'ACCORDE PAS « VOIR » PARTOUT. Un droit de lecture sur les accès
         du personnel montrerait qui existe et avec quels pouvoirs — une carte
         de la maison qu'on ne donne pas à un visiteur. Même chose pour les clés
         et la base de données : y jeter un oeil, c'est déjà savoir quoi viser. */
      permissions: Object.keys(PERMISSIONS).filter(p => p.endsWith(':view')
        && !p.startsWith('staff:') && !p.startsWith('bankrec:') && !p.startsWith('backups:')
        && !p.startsWith('config-payments:') && !p.startsWith('config-system:')
        && !p.startsWith('security-incidents:')) },
  };
const getStaffUsers  = () => { try { return JSON.parse(localStorage.getItem(STAFF_KEY)) || []; } catch { return []; } };
const getStaffById    = (id) => getStaffUsers().find(s => s.id === id) || null;
const getSession   = () => {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY));
      if (!s) return null;
      if (s.expiresAt && Date.now() > s.expiresAt) { localStorage.removeItem(SESSION_KEY); return null; }
      return s;
    } catch { return null; }
  };
const getCurrentStaff = () => {
    const sess = getSession();
    if (!sess) return null;
    const s = getStaffById(sess.id);
    return (s && s.active) ? s : null;
  };
const _configHerite = (p) => {
    const s = String(p || '');
    if (s === 'config') return CONFIG_DECOUPE.flatMap(k => PERMISSION_DEFS[k].actions.map(a => k + ':' + a));
    const m = /^config:([a-z]+)$/.exec(s);
    return m ? CONFIG_DECOUPE.map(k => k + ':' + m[1]) : null;
  };
const getEffectivePermissions = (staff) => {
    const base   = (ROLES[staff.role] || {}).permissions || [];
    const add    = staff.permAdd    || [];
    const remove = staff.permRemove || [];
    const _etendre = (p) => {
      const h = _configHerite(p);
      if (h) return h;
      // Migration rétrocompatible : anciennes clés sans ':' → toutes les sous-actions
      if (!p.includes(':') && PERMISSION_DEFS[p]) return PERMISSION_DEFS[p].actions.map(a => p + ':' + a);
      if (!p.includes(':')) return Object.keys(PERMISSIONS).filter(k => k === p || k.startsWith(p + ':'));
      return [p];
    };
    const expandAdd    = add.flatMap(_etendre);
    const expandRemove = remove.flatMap(_etendre);
    return [...new Set([...base, ...expandAdd])].filter(p => !expandRemove.includes(p));
  };
const hasPermission = (staff, perm) => {
    if (!staff) return false;
    if (staff.role === 'superadmin') return true;
    const sess = getSession();
    const perms = sess?.id === staff.id ? (sess.permissions || []) : getEffectivePermissions(staff);
    // Rétrocompatibilité : clé sans ':' → vrai si l'une des sous-actions est présente
    if (!perm.includes(':')) return perms.some(p => p === perm || p.startsWith(perm + ':'));
    return perms.includes(perm);
  };
const can = (perm) => { const s = getCurrentStaff(); return !s || hasPermission(s, perm); };
const isSuper = () => { const s = getCurrentStaff(); return !s || s.role === 'superadmin'; };
return Object.assign({}, env.Staff, { getSession, getCurrentStaff, can, isSuper, hasPermission });
})();
const TursoDB = env.turso;
const DB = env.db;
return { TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["analytics:view","billing:add","billing:edit","billing:view","blacklist","blacklist:add","blacklist:view","chat","chat:edit","chat:view","collections","collections:view","compta:edit","compta:view","customers","customers:edit","customers:view","dashboard:view","expenses:add","expenses:delete","expenses:edit","expenses:view","giftcards","giftcards:view","impot:edit","impot:view","inventory","inventory:edit","inventory:view","liquidation","liquidation:add","liquidation:edit","liquidation:view","loyalty","loyalty:edit","loyalty:view","newsletter:add","newsletter:edit","newsletter:view","orders","orders:edit","orders:view","pages","pages:edit","pages:view","payments:view","photos","photos:view","products","products:edit","products:view","promotions","recommendations","recommendations:edit","recommendations:view","refunds:add","refunds:view","reviews","reviews:edit","reviews:view","shipping","shipping:edit","shipping:view","sociaux","suppliers","suppliers:add","suppliers:edit","suppliers:view"] };
};
