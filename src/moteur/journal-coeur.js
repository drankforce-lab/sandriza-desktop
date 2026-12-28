'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/journal.js) depuis printagent.js, staff.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Toast, window, fetch, Date, Math, Intl, console } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const isRefusedError = (e) => {
    const m = String((e && e.message) || e);
    // (2026-10-19) le NIP des photos : un refus qui attend une saisie, jamais un aléa à réessayer
    return m.indexOf('last_superadmin') >= 0 || m.indexOf('password_reused') >= 0 || m.indexOf('staff_droit') >= 0
      || m.indexOf('photos_nip_') >= 0
      // (2026-10-19) un numéro ou un identifiant déjà pris : l'appelant RENUMÉROTE (DB._creerEnBase), il ne réessaie pas tel quel
      || m === 'numero_pris' || m === 'id_existe' || m === 'sku_pris'
      // (2026-10-30) la cabine d'essayage n'est pas prête : la préparer, pas réessayer
      || m === 'cabine_requise'
      // (2026-10-21) un modèle de l'Atelier modifié ailleurs, ou absent pour une écriture par morceaux : l'Atelier le dit
      || m === 'modele_modifie' || m === 'modele_absent';
  };
const lockAdmin = (mode, scope, id) => call('lock_admin', { mode, scope, id });
const setConfig = (key, value) => _reliableCall('set_config', { key, value }, 'configuration : ' + key);
const configListRemove = async (key, id, extra) => {
    try { await _reliableCall('config_list_remove', Object.assign({ key, id }, extra || {}), 'liste : ' + key); _lastListError = ''; _lastListErrorData = null; return true; }
    catch (e) { _lastListError = String((e && e.message) || e || 'inconnu').slice(0, 200); _lastListErrorData = (e && e.data) || null; return false; }
  };
let _lastListError = '', _lastListErrorData = null;
const lastListError = () => _lastListError;
const configListUpsert = async (key, item, position) => {
    try { await _reliableCall('config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const staffUpsert = async (entry) => {
    try { await _reliableCall('config_list_upsert', { key: 'staff_users', item: entry }, 'comptes du personnel'); return { ok: true }; }
    catch (e) {
      const m = String((e && e.message) || e);
      if (m.indexOf('password_reused') >= 0) return { ok: false, refused: 'password_reused' };
      // (2026-10-15) Le serveur réserve les fiches des autres, et les rôles, à qui gère le personnel.
      if (m.indexOf('staff_droit') >= 0) return { ok: false, refused: 'droit' };
      if (isRefusedError(e)) return { ok: false, refused: 'last_superadmin' };
      return { ok: false, error: (e && e.message) || 'échec' };
    }
  };
const marketing = async (action, params) => {
    try { const j = await call('mk', Object.assign({ action }, params || {})); return Object.assign({ ok: true }, j || {}); }
    catch (e) { return Object.assign({}, (e && e.data) || {}, { ok: false, status: (e && e.status) || 0, error: ((e && e.data && e.data.error) || (e && e.message) || 'echec') }); }
  };
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, staffUpsert, lockAdmin });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const getOrders      = () => get(keys.orders);
const getOrderById   = (id)  => getOrders().find(o => o.id === id);
return Object.assign({}, env.db, { getOrderById });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const PrintAgent = (() => {
const PLOG_KEY  = 'elg_print_log';
const PLOG_DAYS = 30;
const PRINT_KINDS = {
    order:    'Bon de commande',
    slip:     'Bordereau de préparation',
    shipping: 'Étiquette d\'expédition',
    barcode:  'Étiquette code-barres',
    promo:    'Objet promotionnel',
    invoice:  'Facture',
    report:   'Rapport',
    test:     'Test d\'impression',
    autre:    'Autre document',
  };
const _plogSave = (arr) => {
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(PLOG_KEY, JSON.stringify(arr));
      else localStorage.setItem(PLOG_KEY, JSON.stringify(arr));
    } catch (e) {}
  };
const getPrintLog = () => {
    try {
      const raw = localStorage.getItem(PLOG_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return [];
      const cut = Date.now() - PLOG_DAYS * 86400000;
      const keep = arr.filter(e => e && (+e.at || 0) > cut);
      if (keep.length !== arr.length) _plogSave(keep);   // purge automatique 30 j
      return keep;
    } catch (e) { return []; }
  };
const purgePrintLog = () => { const n = getPrintLog().length; return n; };
return { PRINT_KINDS, getPrintLog, purgePrintLog };
})();
const Staff = (() => {
const STAFF_KEY    = 'elg_staff_users';
const SESSION_KEY  = 'elg_staff_session';
const LOGS_KEY     = 'elg_audit_logs';
const LOG_MAX_DAYS = 30;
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
    // ⚠ Réservés à l’ADMINISTRATEUR GÉNÉRAL (exclus du rôle admin plus bas) — actions
    // financières/destructrices sensibles (décision 2026-08-03).
    bankrec:         { label: 'Conciliation bancaire',      actions: ['view', 'edit'],
      desc: '⚠⚠ Le rapprochement des encaissements avec le compte bancaire. <b>Une conciliation verrouillée ne se rouvre jamais.</b> Réservé à l’administrateur général.', sensible: true },
    backups:         { label: 'Sauvegardes et lien comptable', actions: ['view', 'edit'],
      desc: '⚠⚠⚠ Les sauvegardes et leur RESTAURATION. <b>Restaurer remplace les données actuelles par celles d’un autre jour</b> — tout ce qui a été fait depuis disparaît. Réservé à l’administrateur général.', sensible: true },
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
      desc: '⚠⚠⚠ <b>La base de données et l’ouverture de la boutique au public.</b> Restaurer, migrer ou basculer le mode lancement touche <b>toute la boutique d’un coup</b>. Réservé à l’administrateur général.', sensible: true },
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
    superadmin: { label: 'Administrateur général', color: '#dc2626', icon: '👑',
      desc: 'Tout, sans exception — y compris les clés de paiement, la base de données, la conciliation bancaire, les sauvegardes et la gestion des accès. <b>Il en faut au moins un actif en tout temps</b> : le serveur refuse la dernière suppression.',
      permissions: Object.keys(PERMISSIONS) },

    admin: { label: 'Administrateur', color: '#7c3aed', icon: '🛡',
      desc: 'Dirige la boutique au quotidien : produits, commandes, clients, marketing, comptabilité courante, apparence du site. <b>Ne touche pas</b> aux accès du personnel, à la conciliation bancaire, aux sauvegardes, aux clés de paiement ni à la base de données.',
      // ⚠ bankrec (conciliation bancaire) et backups (restauration de sauvegarde +
      // portail Lien comptable) = ADMINISTRATEUR GÉNÉRAL SEULEMENT (décision 2026-08-03) :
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
      desc: 'Tient les livres : facturation, dépenses, taxes et impôt, encaissements, remboursements. <b>Voit les commandes sans pouvoir les modifier</b> ; ne touche ni au catalogue, ni aux clients, ni aux réglages. La conciliation bancaire reste à l’administrateur général.',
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
const _SECRETS_STAFF = ['password', 'passwordHistory', 'securityA1', 'securityA2', 'resetToken', 'resetTokenExpiresAt'];
const _sansSecrets = (x) => {
    if (!x || typeof x !== 'object') return x;
    const c = Object.assign({}, x); _SECRETS_STAFF.forEach((k) => { delete c[k]; }); return c;
  };
const saveStaffUsers = (u, changed) => {
    const before = localStorage.getItem(STAFF_KEY);
    _lsSetOrig(STAFF_KEY, JSON.stringify((u || []).map(_sansSecrets)));
    if (typeof TursoDB === 'undefined') return Promise.resolve({ ok: false, error: 'module absent' });
    // `changed` accepte un compte OU une liste de comptes (migration de noms
    // d'usager, qui en touche plusieurs d'un coup).
    const list = Array.isArray(changed) ? changed.filter(x => x && x.id) : (changed && changed.id ? [changed] : []);
    if (!list.length) {
      // Repli VOLONTAIRE et signalé : ne rien synchroniser serait une perte muette.
      console.warn('[staff_users] écriture en BLOC (compte touché non précisé) — risque d\'effacer un compte créé sur un autre poste');
      return TursoDB.setConfig('staff_users', JSON.stringify(u))
        .then(() => ({ ok: true })).catch(e => { console.error(e); return { ok: false, error: (e && e.message) || 'échec' }; });
    }
    return Promise.all(list.map(c => TursoDB.staffUpsert(c))).then(rs => {
      const r = rs.find(x => !x.ok) || { ok: true };
      if (r.ok) return r;
      // ⚠ ON N'ANNULE QUE SUR UN REFUS DÉLIBÉRÉ.
      // Le serveur a tranché : l'écran ne doit pas continuer d'afficher un
      // changement qui n'a pas eu lieu, on remet donc l'état d'avant.
      // En revanche, sur une PANNE (réseau, session expirée), annuler ferait
      // perdre la saisie de la personne — un changement de mot de passe
      // s'évanouirait sous ses yeux. On garde alors la modification locale ;
      // l'alerte « sauvegarde infonuagique échouée » a déjà été affichée par
      // _reliableCall, et elle dit la vérité : ce n'est pas encore dans le nuage.
      if (!r.refused) return r;
      if (before !== null) _lsSetOrig(STAFF_KEY, before);
      // Le refus de RÉUTILISATION est affiché par l'appelant, à côté du champ
      // concerné : une bulle passagère est le mauvais endroit pour une erreur de
      // formulaire qu'on doit corriger tout de suite.
      if (r.refused === 'last_superadmin') {
        Toast.show('⚠ Refusé : il ne resterait aucun administrateur général actif.', 'error', 9000);
        try { if (typeof Admin !== 'undefined' && Admin.renderSection) Admin.renderSection('staff'); } catch {}
      }
      return r;
    });
  };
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
const getLogs = () => {
    try {
      const raw  = localStorage.getItem(LOGS_KEY);
      const logs = raw ? JSON.parse(raw) : [];
      const cut  = Date.now() - LOG_MAX_DAYS * 86400000;
      const keep = logs.filter(l => new Date(l.ts).getTime() > cut);
      if (keep.length !== logs.length) saveLogs(keep);
      return keep;
    } catch { return []; }
  };
const saveLogs  = (logs) => { TursoDB.setLocalOnly(LOGS_KEY, JSON.stringify(logs)); };
const _nomPropre = (v) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
const nomsDe = (s) => {
    if (!s || typeof s !== 'object') return { prenom: '', nom: '' };
    let p = _nomPropre(s.firstName), n = _nomPropre(s.lastName);
    if (!p && !n) {
      const aff = _nomPropre(s.name || s.nom || '');
      if (aff) { const i = aff.indexOf(' '); p = i < 0 ? aff : aff.slice(0, i); n = i < 0 ? '' : aff.slice(i + 1); }
    }
    return { prenom: p, nom: n };
  };
const nomComplet = (s) => { const x = nomsDe(s); return (x.prenom + ' ' + x.nom).trim() || String((s && s.email) || ''); };
const LOCK_SCOPE_LABEL = {
    orders: 'Commandes', refunds: 'Remboursements', store_credits: 'Crédits magasin',
    users: 'Clients', products: 'Produits', invoices: 'Factures',
    return_reqs: 'Retours', support_tickets: 'Soutien', expenses: 'Dépenses',
    acct_contacts: 'Contacts comptables',
  };
const _lockRecLabel = (scope, id) => {
    try {
      if (scope === 'orders')  return DB.getOrderById(id)?.orderNumber || '';
      if (scope === 'refunds') return (DB.getRefunds?.() || []).find(r => r.id === id)?.refundNumber || '';
      if (scope === 'users') {
        const u = (DB.getUsers?.() || []).find(x => x.id === id);
        return u ? ((u.firstName || '') + ' ' + (u.lastName || '')).trim() || u.email : '';
      }
      if (scope === 'products') return DB.getProductById?.(id)?.name || '';
    } catch (e) {}
    return '';
  };
const _lockAdmWho = (l) => {
    try {
      const s = getStaffById(l.staffId);
      if (s) return nomComplet(s);
    } catch (e) {}
    return l.staffName || l.staffId || '—';
  };
const _lockAdmAge = (iso) => {
    if (!iso) return '—';
    const ms = Date.now() - new Date(iso).getTime();
    if (!isFinite(ms) || ms < 0) return '—';
    const m = Math.floor(ms / 60000);
    if (m < 1) return 'moins d\'une minute';
    if (m < 60) return m + ' min';
    const h = Math.floor(m / 60);
    return h + ' h ' + (m % 60) + ' min';
  };
const _prLog = () => {
    try { return (typeof PrintAgent !== 'undefined' && PrintAgent.getPrintLog) ? PrintAgent.getPrintLog() : []; }
    catch (e) { return []; }
  };
const _jSuper = () => { try { return getSession() && getSession().role === 'superadmin'; } catch (e) { return false; } };
const journauxDonnees = () => {
    if (!can('staff')) return { ok:false, motif:'droit' };
    const all = getLogs();
    const nonAuto = all.filter(l => l.type !== 'automation');
    const acces = nonAuto.slice(0, 300).map(l => {
      const s = l.staffId ? getStaffById(l.staffId) : null;
      return { ts:l.ts, type:l.type, nom: s ? ((s.firstName||'')+' '+(s.lastName||'')).trim() : '', email:l.email||'', ip:l.ip||'', cc:l.cc||'', pays:l.country||'', ville:l.city||'', action:l.action||'' };
    });
    const automations = all.filter(l => l.type === 'automation').slice(0, 300).map(l => ({ ts:l.ts, section:l.section||'', action:l.action||'' }));
    const KINDS = (typeof PrintAgent !== 'undefined' && PrintAgent.PRINT_KINDS) ? PrintAgent.PRINT_KINDS : { autre:'Autre document' };
    const pr = _prLog();
    const prints = pr.slice().sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,500).map(r => ({
      at:r.at, kind:r.kind||'autre', kindLabel:(KINDS[r.kind]||KINDS.autre||'Autre'), label:r.label||'', size:r.size||'', dpi:r.dpi||'',
      qty:r.qty||1, printer:r.printer||'', via:r.via||'agent', who:r.who||'', poste:r.poste||'', ok:r.ok!==false, note:r.note||'' }));
    const today = new Date().toDateString();
    // Recherches sans résultat (#7 Lot 7b) — journal AGRÉGÉ (q, nb de fois, dernière
    // occurrence), lu du cache local `elg_search_misses`. Sa fenêtre d'origine
    // (Marketing → Statistiques) reste, avec un lien de retour vers ici.
    /* ⚠⚠ LE TOTAL SE COMPTE AVANT LE PLAFOND, SINON IL VAUT LE PLAFOND.
       `recherchesTotal` était `recherches.length` — c'est-à-dire la longueur de
       la liste DÉJÀ coupée à 300. Le total annonçait donc « 300 » quel que soit
       le nombre réel, et la seule chose qu'il servait à dire — « il en manque » —
       était précisément celle qu'il ne pouvait plus dire. Un total qui ne peut
       pas contredire la liste ne mesure rien.
       ⚠ Et c'est ce cœur-ci que le commentaire de `loyalty.js` cite comme le bon
       exemple à suivre : une convention se recopie plus vite qu'elle ne se
       vérifie. */
    let recherches = [], recherchesTot = 0;
    try { const sm = JSON.parse(localStorage.getItem('elg_search_misses') || '[]');
      if (Array.isArray(sm)) {
        const tous = sm.filter(x=>x&&x.q);
        recherchesTot = tous.length;
        recherches = tous.sort((a,b)=>(b.count||0)-(a.count||0)).slice(0,300)
          .map(x=>({ q:x.q, fois:Number(x.count)||0, derniere:String(x.lastAt||'').slice(0,10) }));
      } } catch (e) {}
    /* ── ERREURS JAVASCRIPT DES CLIENTES (2026-08-22) ──────────────────────
       Ses mots : « Quand une erreur JavaScript survient chez une cliente,
       personne ne l'apprend — vous le découvrez si elle vous écrit. »
       Écrites par `js-error.php`, jamais par le navigateur : la clé est privée,
       donc elle n'arrive dans ce cache qu'après le rechargement personnel.
       ⚠ ON TRIE PAR DERNIÈRE OCCURRENCE, PAS PAR NOMBRE. Une erreur vue mille
       fois le mois dernier et corrigée depuis passerait devant celle qui est
       apparue ce matin — or c'est celle de ce matin qu'on cherche. Le compteur
       reste affiché : il dit l'ampleur, la date dit l'urgence. */
    /* ⚠ MÊME PIÈGE ICI, ET UN DE PLUS : `jsErreursNeuves` sert de PASTILLE.
       Comptée sur la liste coupée, elle plafonne elle aussi — 400 erreurs jamais
       vues s'annonçaient comme 300, et la pastille cessait de monter au moment
       exact où la situation empirait. Les deux se comptent sur TOUT. */
    let jsErreurs = [], jsErreursTot = 0, jsErreursNeuves = 0;
    try {
      const je = JSON.parse(localStorage.getItem('elg_js_errors') || '[]');
      if (Array.isArray(je)) {
        const tousJe = je.filter(x => x && x.message);
        jsErreursTot = tousJe.length;
        jsErreursNeuves = tousJe.filter(x => !x.vu).length;
        jsErreurs = tousJe
          .sort((a, b) => String(b.dernier || '').localeCompare(String(a.dernier || '')))
          .slice(0, 300)
          .map(x => ({
            id: x.id || '', message: x.message || '', fichier: x.fichier || '',
            ligne: x.ligne || 0, colonne: x.colonne || 0, pile: x.pile || '',
            genre: x.genre || 'erreur', n: Number(x.n) || 1,
            routes: Array.isArray(x.routes) ? x.routes : [],
            agent: x.agent || '', ecran: x.ecran || '',
            premier: x.premier || '', dernier: x.dernier || '', vu: !!x.vu,
          }));
      }
    } catch (e) {}
    return {
      ok:true, isSuper:_jSuper(), peutModifier: can('staff:edit'), statsHidden: getPref('journaux_stats_hidden', false),
      acces, automations, prints, recherches, recherchesTotal: recherchesTot,
      jsErreurs,
      jsErreursTotal: jsErreursTot,
      // ⚠ LE COMPTE DES NON VUES SERT DE PASTILLE. Sans elle, il faut penser à
      // ouvrir l'onglet — et un journal qu'on n'ouvre pas ne prévient personne.
      jsErreursNeuves,
      printKinds: Object.keys(KINDS).map(k=>({ key:k, label:KINDS[k] })),
      stats: {
        loginOk:   nonAuto.filter(l=>l.type==='login_ok'  && new Date(l.ts).toDateString()===today).length,
        loginFail: nonAuto.filter(l=>l.type==='login_fail' && new Date(l.ts).toDateString()===today).length,
        mfaFail:   all.filter(l=>l.type==='mfa_fail').length,
        geoBlocked:all.filter(l=>l.type==='login_blocked_geo').length,
        ips:       new Set(nonAuto.map(l=>l.ip).filter(ip=>ip&&ip!=='—')).size,
      },
      accesTotal: nonAuto.length, autoTotal: all.filter(l=>l.type==='automation').length, printsTotal: pr.length,
    };
  };
const journauxVerrousCoeur = async () => {
    if (!_jSuper()) return { ok:false, motif:'droit' };
    let r; try { r = await TursoDB.lockAdmin('list'); } catch (e) { return { ok:false, motif:'echec', detail:(e&&e.message)||String(e) }; }
    const locks = (r && r.locks) || [];
    // ⚠ `peutModifier` VOYAGE AVEC LA LISTE depuis le 3.39.0 (#35). Les verrous
    // vivaient dans les Journaux, qui lisaient le droit dans `journal:donnees` ;
    // sortis dans leur propre fenêtre, ils n'ont plus cette réponse-là sous la
    // main. Le droit part donc avec la donnée qu'il gouverne. Il vaut `true`
    // dès qu'on arrive ici : `_jSuper()` a déjà filtré, et `journalDeverrouiller*`
    // ne demande rien d'autre.
    // `mine` est relayé tel quel (il vient du serveur) : on ne devine pas ici
    // quelle session tient le verrou.
    return { ok:true, peutModifier:true, locks: locks.map(l => ({
      scope:l.scope, scopeLabel:(LOCK_SCOPE_LABEL[l.scope]||l.scope), id:l.id, label:_lockRecLabel(l.scope, l.id),
      who:_lockAdmWho(l), age:_lockAdmAge(l.since), since:l.since||'', mine:!!l.mine,
      expired:!!l.expired, sessionAlive:l.sessionAlive, expiresIn:(typeof l.expiresIn==='number'?l.expiresIn:0),
    })) };
  };
const journalPurgerAccesCoeur = () => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const n = getLogs().length;  // getLogs applique déjà la rétention à la lecture
    return { ok:true, conserves:n };
  };
const journalPurgerAutoCoeur = () => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const n = getLogs().filter(l => l && l.type === 'automation').length;
    return { ok:true, conserves:n };
  };
const journalPurgerPrintsCoeur = () => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const n = _prLog().length;
    try { if (typeof PrintAgent !== 'undefined' && PrintAgent.purgePrintLog) PrintAgent.purgePrintLog(); } catch (e) {}
    return { ok:true, conserves:n };
  };
const jsErreursVuesCoeur = async (ids) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const cibles = Array.isArray(ids) ? ids.filter(Boolean) : null;
    let liste = [];
    try { liste = JSON.parse(localStorage.getItem('elg_js_errors') || '[]'); } catch (e) { liste = []; }
    if (!Array.isArray(liste)) liste = [];
    let n = 0;
    liste.forEach((x) => {
      if (!x || x.vu) return;
      if (cibles && cibles.indexOf(x.id) < 0) return;
      x.vu = true; n++;
    });
    TursoDB.setLocalOnly('elg_js_errors', liste);
    /* (2026-10-19, lot M) PLUS D'ÉCRITURE EN BLOC : le serveur ne pose QUE `vu` (errlog_vu) — une erreur
       arrivée entre la lecture et l'écriture n'est plus effacée. L'ancienne justification suit, pour mémoire.
       ⚠ ÉCRITURE EN BLOC, ET C'EST ASSUMÉ ICI. Ailleurs on écrit entrée par
       entrée pour ne pas écraser le travail d'un collègue — mais cette liste
       n'est écrite QUE par `js-error.php`, jamais par un autre poste
       d'administration. Le seul risque est de perdre une erreur arrivée dans la
       seconde : elle reviendra au prochain plantage, et c'est acceptable. */
    const v = await TursoDB.marketing('errlog_vu', cibles ? { ids: cibles } : { tous: true });
    if (!v.ok) return { ok:false, motif:'echec', detail: String(v.error || 'échec') };
    return { ok:true, n };
  };
const jsErreursPurgerCoeur = async () => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    let liste = [];
    try { liste = JSON.parse(localStorage.getItem('elg_js_errors') || '[]'); } catch (e) { liste = []; }
    const n = Array.isArray(liste) ? liste.length : 0;
    TursoDB.setLocalOnly('elg_js_errors', []);
    try { await TursoDB.setConfig('js_errors', '[]'); }
    catch (e) { return { ok:false, motif:'echec', detail: String((e && e.message) || e) }; }
    return { ok:true, efface: n };
  };
const journalDeverrouillerCoeur = async (scope, id) => {
    if (!_jSuper()) return { ok:false, motif:'droit' };
    try { await TursoDB.lockAdmin('release', scope, id); return { ok:true }; }
    catch (e) { return { ok:false, motif:'echec', detail:(e&&e.message)||String(e) }; }
  };
const journalDeverrouillerToutCoeur = async () => {
    if (!_jSuper()) return { ok:false, motif:'droit' };
    try { await TursoDB.lockAdmin('release_all'); return { ok:true }; }
    catch (e) { return { ok:false, motif:'echec', detail:(e&&e.message)||String(e) }; }
  };
const journalStatsToggleCoeur = (hidden) => {
    if (!can('staff')) return { ok:false, motif:'droit' };
    try { setPref('journaux_stats_hidden', !!hidden); } catch (e) {}
    return { ok:true, statsHidden:!!hidden };
  };
const _jMatch = (q, vals) => { for (var i=0;i<vals.length;i++){ if (String(vals[i]==null?'':vals[i]).toLowerCase().indexOf(q) >= 0) return true; } return false; };
const journalRechercheCoeur = (terme) => {
    if (!can('staff')) return { ok:false, motif:'droit' };
    const q = String(terme||'').trim().toLowerCase();
    if (q.length < 2) return { ok:true, q, tropCourt:true, total:0, groupes:[] };
    const KINDS = (typeof PrintAgent !== 'undefined' && PrintAgent.PRINT_KINDS) ? PrintAgent.PRINT_KINDS : {};
    const acces = [], autos = [];
    getLogs().forEach(l => {
      if (l.type === 'automation') {
        if (_jMatch(q, [l.section, l.action, l.ts])) autos.push({ ts:l.ts, section:l.section||'', action:l.action||'' });
        return;
      }
      const s = l.staffId ? getStaffById(l.staffId) : null;
      const nom = s ? ((s.firstName||'')+' '+(s.lastName||'')).trim() : '';
      if (_jMatch(q, [l.type, l.email, l.ip, l.cc, l.country, l.city, l.action, nom, l.ts]))
        acces.push({ ts:l.ts, type:l.type, nom, email:l.email||'', ip:l.ip||'', cc:l.cc||'', pays:l.country||'', ville:l.city||'', action:l.action||'' });
    });
    const prints = [];
    _prLog().forEach(r => {
      if (_jMatch(q, [r.label, r.printer, r.who, r.poste, r.size, r.kind, KINDS[r.kind], r.via, r.note]))
        prints.push({ at:r.at, kind:r.kind||'autre', kindLabel:(KINDS[r.kind]||'Autre'), label:r.label||'', printer:r.printer||'', who:r.who||'', qty:r.qty||1, ok:r.ok!==false });
    });
    const rech = [];
    try { const sm = JSON.parse(localStorage.getItem('elg_search_misses') || '[]');
      if (Array.isArray(sm)) sm.forEach(x => { if (x && x.q && _jMatch(q, [x.q])) rech.push({ q:x.q, fois:Number(x.count)||0, derniere:String(x.lastAt||'').slice(0,10) }); }); } catch (e) {}
    const groupes = [];
    if (acces.length)  groupes.push({ cle:'acces', label:'🔐 Accès', onglet:'acces', entrees:acces.slice(0, 200), total:acces.length });
    if (autos.length)  groupes.push({ cle:'automatisations', label:'🤖 Automatisations', onglet:'automatisations', entrees:autos.slice(0, 200), total:autos.length });
    if (prints.length) groupes.push({ cle:'impressions', label:'🖨 Impressions', onglet:'impressions', entrees:prints.slice(0, 200), total:prints.length });
    if (rech.length)   groupes.push({ cle:'recherches', label:'🔎 Recherches sans résultat', onglet:'recherches', entrees:rech.slice(0, 200), total:rech.length });
    return { ok:true, q, total: acces.length + autos.length + prints.length + rech.length, groupes };
  };
const getPref = (key, def) => {
    const s = getSession(); if (!s) return def;
    const u = getStaffById(s.id);
    const p = (u && u.adminPrefs) || {};
    return Object.prototype.hasOwnProperty.call(p, key) ? p[key] : def;
  };
const setPref = (key, val) => {
    const s = getSession(); if (!s) return false;
    const users = getStaffUsers();
    const idx = users.findIndex(x => x.id === s.id);
    if (idx < 0) return false;
    const prefs = Object.assign({}, users[idx].adminPrefs || {});
    prefs[key] = val;
    users[idx] = Object.assign({}, users[idx], { adminPrefs: prefs });
    // Seul le compte de la personne connectee est touche : on n'envoie que lui.
    saveStaffUsers(users, users[idx]);
    return true;
  };
return { journauxDonnees, journauxVerrousCoeur, jsErreursVuesCoeur, jsErreursPurgerCoeur, journalPurgerAccesCoeur, journalPurgerPrintsCoeur, journalPurgerAutoCoeur, journalRechercheCoeur, journalStatsToggleCoeur, journalDeverrouillerCoeur, journalDeverrouillerToutCoeur };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _secLire = () => _droit('staff') || _droit('staff:view');
const _secEcr = async (fn) => {
    if (!_session()) return _non('session');
    if (!_droit('staff:edit')) return _non('droit');
    let r; try { r = await fn(); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : Object.assign(_non((r && r.motif) || 'echec'), (r && r.detail) ? { detail: r.detail } : {});
  };
const journauxDonnees = () => {
    if (!_session()) return _non('session');
    if (!_secLire()) return _non('droit');
    let r; try { r = Staff.journauxDonnees(); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : _non((r && r.motif) || 'echec');
  };
const journauxVerrous = async () => {
    if (!_session()) return _non('session');
    if (!_secLire()) return _non('droit');
    let r; try { r = await Staff.journauxVerrousCoeur(); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
const jsErreursVues    = (ids) => _secEcr(() => Staff.jsErreursVuesCoeur(ids));
const jsErreursPurger  = () => _secEcr(() => Staff.jsErreursPurgerCoeur());
const journalPurgerAcces  = () => _secEcr(() => Staff.journalPurgerAccesCoeur());
const journalPurgerPrints = () => _secEcr(() => Staff.journalPurgerPrintsCoeur());
const journalPurgerAuto   = () => _secEcr(() => Staff.journalPurgerAutoCoeur());
const journalRecherche = (terme) => {
    if (!_session()) return _non('session');
    if (!_secLire()) return _non('droit');
    let r; try { r = Staff.journalRechercheCoeur(terme); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : _non((r && r.motif) || 'echec');
  };
const journalSms = async () => {
    if (!_session()) return _non('session');
    if (!_secLire()) return _non('droit');
    const tok = (typeof TursoDB !== 'undefined' && TursoDB.sessionToken) ? (TursoDB.sessionToken() || '') : '';
    try {
      const r = await fetch('twilio-api.php?action=sms', { method:'POST', credentials:'include',
        headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ session: tok }) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.error) { const ko = _non('refus'); ko.detail = (j && j.error) || ('HTTP ' + r.status); return ko; }
      return { ok:true, sms: Array.isArray(j.sms) ? j.sms : [] };
    } catch (e) { const ko = _non('reseau'); ko.detail = (e && e.message) || String(e); return ko; }
  };
const journalAppels = async (jours) => {
    if (!_session()) return _non('session');
    if (!_secLire()) return _non('droit');
    const tok = (typeof TursoDB !== 'undefined' && TursoDB.sessionToken) ? (TursoDB.sessionToken() || '') : '';
    const d = Math.max(1, Math.min(365, parseInt(jours, 10) || 90));
    try {
      const r = await fetch('twilio-api.php?action=calllog&days=' + d, { method:'POST', credentials:'include',
        headers:{ 'Content-Type':'application/json' }, body: JSON.stringify({ session: tok }) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.error) { const ko = _non('refus'); ko.detail = (j && j.error) || ('HTTP ' + r.status); return ko; }
      return { ok:true, jours: j.days || d, appels: Array.isArray(j.calls) ? j.calls : [], tronque: !!j.tronque };
    } catch (e) { const ko = _non('reseau'); ko.detail = (e && e.message) || String(e); return ko; }
  };
const journalStatsToggle  = (hidden) => {
    if (!_session()) return _non('session');
    if (!_secLire()) return _non('droit');
    let r; try { r = Staff.journalStatsToggleCoeur(hidden); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : _non((r && r.motif) || 'echec');
  };
const journalDeverrouiller = async (scope, id) => {
    if (!_session()) return _non('session');
    if (!_droit('staff:edit')) return _non('droit');
    let r; try { r = await Staff.journalDeverrouillerCoeur(scope, id); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
const journalDeverrouillerTout = async () => {
    if (!_session()) return _non('session');
    if (!_droit('staff:edit')) return _non('droit');
    let r; try { r = await Staff.journalDeverrouillerToutCoeur(); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
return { journauxDonnees, journauxVerrous, jsErreursVues, jsErreursPurger, journalPurgerAcces, journalPurgerPrints, journalPurgerAuto, journalStatsToggle, journalDeverrouiller, journalDeverrouillerTout, journalRecherche, journalSms, journalAppels };
})();
return { PrintAgent, Staff, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["analytics:view","billing:add","billing:edit","billing:view","blacklist","blacklist:add","blacklist:view","chat","chat:edit","chat:view","collections","collections:view","compta:edit","compta:view","customers","customers:edit","customers:view","dashboard:view","expenses:add","expenses:delete","expenses:edit","expenses:view","giftcards","giftcards:view","impot:edit","impot:view","inventory","inventory:edit","inventory:view","liquidation","liquidation:add","liquidation:edit","liquidation:view","loyalty","loyalty:edit","loyalty:view","newsletter:add","newsletter:edit","newsletter:view","orders","orders:edit","orders:view","pages","pages:edit","pages:view","payments:view","photos","photos:view","products","products:edit","products:view","promotions","recommendations","recommendations:edit","recommendations:view","refunds","refunds:add","refunds:view","reviews","reviews:edit","reviews:view","shipping","shipping:edit","shipping:view","sociaux","staff","staff:edit","staff:view","suppliers","suppliers:add","suppliers:edit","suppliers:view"] };
};
