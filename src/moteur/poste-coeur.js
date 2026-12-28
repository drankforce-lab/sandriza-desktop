'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/poste.js) depuis prevision.js, bons-commande.js, promo.js, demarque.js, admin.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const Staff = (() => {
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
return Object.assign({}, env.Staff, { ROLES });
})();
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const maintenanceExclusif  = (mode, saisie) => call('maintenance_exclusif', Object.assign({ mode: mode || 'etat' }, saisie || {}));
const presence = (mode, params) => call('presence', Object.assign({ mode }, params || {}));
const setConfig = (key, value) => _reliableCall('set_config', { key, value }, 'configuration : ' + key);
const configListRemove = async (key, id, extra) => {
    try { await _reliableCall('config_list_remove', Object.assign({ key, id }, extra || {}), 'liste : ' + key); _lastListError = ''; _lastListErrorData = null; return true; }
    catch (e) { _lastListError = String((e && e.message) || e || 'inconnu').slice(0, 200); _lastListErrorData = (e && e.data) || null; return false; }
  };
let _lastListError = '', _lastListErrorData = null;
const lastListError = () => _lastListError;
const configEntree = async (key, id, valeur, sous) => {
    try { await _reliableCall('config_entree', Object.assign({ key, id: String(id), valeur: valeur === undefined ? null : valeur }, sous ? { sous } : {}), 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const configListUpsert = async (key, item, position) => {
    try { await _reliableCall('config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const marketing = async (action, params) => {
    try { const j = await call('mk', Object.assign({ action }, params || {})); return Object.assign({ ok: true }, j || {}); }
    catch (e) { return Object.assign({}, (e && e.data) || {}, { ok: false, status: (e && e.status) || 0, error: ((e && e.data && e.data.error) || (e && e.message) || 'echec') }); }
  };
const fiabilite = async (lancer, n) => {
    try { return await call(lancer ? 'fiabilite_lancer' : 'fiabilite_rapport', n ? { n } : {}); }
    catch (e) { return { ok: false, motif: (e && (e.status === 401 || e.status === 403)) ? 'droit' : 'reseau' }; }
  };
const risque = async (ids) => {
    try { return await call('risque_commandes', { ids: (ids || []).slice(0, 60) }); }
    catch (e) { return { ok: false, motif: (e && (e.status === 401 || e.status === 403)) ? 'droit' : 'reseau' }; }
  };
const syncSeq = (seq) => _reliableCall('sync_seq', { seq }, 'séquences');
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, presence, maintenanceExclusif, fiabilite, risque, syncSeq, configEntree });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const getSeq = () => { try { return JSON.parse(localStorage.getItem(keys.seq)) || {}; } catch { return {}; } };
const _alea = () => {
    try { const b = new Uint8Array(4); crypto.getRandomValues(b); return Array.from(b, (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 6); }
    catch (e) { return Math.random().toString(36).slice(2, 8); }
  };
const nextId = (prefix, existingIds) => {
    const s = getSeq(); let n = (s[prefix] || 0) + 1;
    if (existingIds) { while (existingIds.has(`${prefix}_${String(n).padStart(4,'0')}`)) n++; }
    s[prefix] = n; localStorage.setItem(keys.seq, JSON.stringify(s));
    TursoDB.syncSeq(s).catch(_logEchec('syncSeq'));
    // ⚠ SAUF LES PRODUITS : prod-refs.php reconnaît `\bprod_\d+\b` pour traduire l'identifiant interne en
    // référence publique — avec un suffixe, l'id d'un produit neuf sortirait tel quel en boutique.
    if (prefix === 'prod') return `${prefix}_${String(n).padStart(4,'0')}`;
    return `${prefix}_${String(n).padStart(4,'0')}_${_alea()}`;
  };
const getSuppliers    = () => { try { return JSON.parse(localStorage.getItem('elg_suppliers')) || []; } catch { return []; } };
const saveSuppliers   = s  => TursoDB.setLocalOnly('elg_suppliers', s);
const _entreeSup = (id, v) => TursoDB.configEntree('suppliers', id, v).then((ok) => { if (!ok) _logEchec('suppliers')(TursoDB.lastListError()); return ok; });
const createSupplier = (data) => {
    const sups = getSuppliers();
    const s = { id: nextId('sup', new Set(sups.map(x => x.id))), createdAt: new Date().toISOString(), active: true, ...data };
    sups.push(s); saveSuppliers(sups);
    // (2026-10-25, audit F1) Le verdict, attendable par l'appelant (non énumérable : il ne part nulle part).
    const _v = _entreeSup(s.id, s);
    try { Object.defineProperty(s, 'enBase', { value: _v, enumerable: false }); } catch (e) {}
    return s;
  };
return Object.assign({}, env.db, { getSuppliers, createSupplier, saveSuppliers });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Prevision = (() => {
const JOUR = 86400000, SEM = 7 * JOUR;
const R2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const _l = (f) => { try { const v = f(); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const _cmdOk = (o) => o && o.status !== 'cancelled' && !o.essai && Array.isArray(o.items);
const _quand = (o) => Date.parse(o.createdAt || o.date || '') || 0;
const _pad = (n) => (n < 10 ? '0' : '') + n;
const _iso = (t) => { const d = new Date(t); return d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate()); };
const _droit = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!(Staff.can('inventory') || Staff.can('inventory:edit') || Staff.can('products:edit'));
const donnees = (opts) => {
    const o = opts || {};
    const H = [4, 8, 12, 26].indexOf(Number(o.semaines)) >= 0 ? Number(o.semaines) : 12;
    const delai = Math.max(1, Math.min(120, parseInt(o.delai, 10) || 21));
    const aujD = new Date(); aujD.setHours(0, 0, 0, 0);
    const fin = aujD.getTime();                       // les semaines finissent hier soir
    const PASSE = 66;                                 // semaines d'historique lues : un an + les 12 de comparaison
    const semDe = (t) => Math.floor((fin - 1 - t) / SEM);   // 0 = la dernière semaine complète

    // Ventes par pièce et par semaine, et pour la boutique entière.
    const parProd = {}, total = new Array(PASSE).fill(0);
    let plusVieille = fin;
    _l(() => DB.getOrders()).forEach((c) => {
      if (!_cmdOk(c)) return;
      const t = _quand(c); if (!t || t >= fin) return;
      const s = semDe(t); if (s < 0 || s >= PASSE) return;
      if (t < plusVieille) plusVieille = t;
      c.items.forEach((it) => {
        const q = Math.max(0, parseInt(it.quantity, 10) || 0); if (!q) return;
        const pid = String(it.productId || ''); if (!pid) return;
        (parProd[pid] = parProd[pid] || new Array(PASSE).fill(0))[s] += q;
        total[s] += q;
      });
    });

    // LA SAISON : les H semaines à venir, l'an dernier (semaines 52−H … 51 avant), contre la moyenne de l'an dernier.
    const histoSem = Math.floor((fin - plusVieille) / SEM);
    const avecSaison = histoSem >= 64;
    // L'an dernier, les 12 semaines qui correspondent aux 12 dernières (semaines 52 à 63 avant).
    // ⚠ PONDÉRÉE COMME LE RYTHME (4 semaines à 60 %, 8 à 40 %) : sinon une saison qui commence se compte deux fois.
    const moyT = (a, b) => total.slice(a, b).reduce((x, y) => x + y, 0) / (b - a);
    const ref = 0.6 * moyT(52, 56) + 0.4 * moyT(56, 64);
    const facteur = (k) => (avecSaison && ref > 0) ? Math.max(0.5, Math.min(2.5, (total[51 - k] || 0) / ref)) : 1;
    let saison = 1;
    if (avecSaison && ref > 0) { let s = 0; for (let k = 0; k < H; k++) s += facteur(k); saison = s / H; }

    // Déjà en commande chez un fournisseur (bons ouverts), par produit.
    const enCmd = {};
    try {
      const d = (typeof BonsCommande !== 'undefined' && BonsCommande._bcDonnees) ? BonsCommande._bcDonnees() : null;
      ((d && d.bons) || []).forEach((b) => {
        if (!b || ['brouillon', 'envoye', 'partiel'].indexOf(b.etat) < 0) return;
        (b.lignes || []).forEach((l) => { const p = String(l.productId || ''); enCmd[p] = (enCmd[p] || 0) + Math.max(0, (Number(l.quantite) || 0) - (Number(l.recue) || 0)); });
      });
    } catch (e) {}

    const lignes = [];
    let uPrevues = 0, aCmdU = 0, aCmdCout = 0;
    _l(() => DB.getProducts()).forEach((p) => {
      if (!p || !p.id || p.active === false) return;
      const v = parProd[p.id] || null;
      const stock = (p.stock && typeof p.stock === 'object') ? Object.keys(p.stock).reduce((s, k) => s + Math.max(0, Number(p.stock[k]) || 0), 0) : 0;
      if (!v && !stock) return;
      const ne = Date.parse(p.createdAt || '') || 0;
      const age = ne ? Math.max(2, Math.floor((fin - ne) / SEM)) : 12;
      const w = v || new Array(PASSE).fill(0);
      const s4 = w.slice(0, Math.min(4, age)), s12 = w.slice(0, Math.min(12, age));
      const moy = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
      const r4 = moy(s4), r8 = moy(w.slice(Math.min(4, age), Math.min(12, age)));
      const rythme = (age > 4 && r8 >= 0) ? 0.6 * r4 + 0.4 * (Math.min(12, age) > 4 ? r8 : r4) : r4;   // unités / semaine
      const m12 = moy(s12), ecart = Math.sqrt(moy(s12.map((x) => (x - m12) * (x - m12))));
      const prevu = rythme * saison * H;
      const marge = ecart * saison * Math.sqrt(H);
      const parJour = rythme * saison / 7;
      const jRupt = parJour > 0 ? stock / parJour : null;
      const deja = enCmd[p.id] || 0;
      const aCmd = Math.max(0, Math.ceil(prevu + parJour * delai - stock - deja));
      const rupt = jRupt == null ? null : fin + Math.floor(jRupt) * JOUR;
      const avant = rupt == null ? null : Math.max(fin, rupt - delai * JOUR);
      const urgence = aCmd < 1 ? 'ok' : (stock <= 0 || (avant != null && avant <= fin) ? 'maintenant' : (avant != null && avant - fin <= 14 * JOUR ? 'bientot' : 'plus-tard'));
      const cout = R2(p.acquisitionCost);
      uPrevues += prevu;
      if (aCmd > 0) { aCmdU += aCmd; aCmdCout += aCmd * cout; }
      lignes.push({ productId: p.id, nom: p.name || '', image: (Array.isArray(p.images) && p.images[0]) || p.image || '',
        vendus12: s12.reduce((a, b) => a + b, 0), rythme: Math.round(rythme * 10) / 10,
        prevu: Math.round(prevu), bas: Math.max(0, Math.round(prevu - marge)), haut: Math.round(prevu + marge),
        stock, enCommande: deja, rupture: rupt == null ? '' : _iso(rupt), commanderAvant: avant == null ? '' : _iso(avant),
        aCommander: aCmd, cout, urgence, jeune: age < 12 });
    });
    const rang = { maintenant: 0, bientot: 1, 'plus-tard': 2, ok: 3 };
    lignes.sort((a, b) => rang[a.urgence] - rang[b.urgence] || (a.commanderAvant || '9').localeCompare(b.commanderAvant || '9') || b.prevu - a.prevu);

    // LA COURBE : 16 semaines passées (la plus ancienne d'abord) + l'horizon prévu, boutique entière.
    const passe = total.slice(0, 16).reverse().map((u, i) => ({ debut: _iso(fin - (16 - i) * SEM), unites: u }));
    const rTot = 0.6 * (total.slice(0, 4).reduce((a, b) => a + b, 0) / 4) + 0.4 * (total.slice(4, 12).reduce((a, b) => a + b, 0) / 8);
    const t12 = total.slice(0, 12), mt = t12.reduce((a, b) => a + b, 0) / 12;
    const et = Math.sqrt(t12.reduce((a, x) => a + (x - mt) * (x - mt), 0) / 12);
    const futur = [];
    for (let k = 0; k < H; k++) {
      // Avec un an d'historique, chaque semaine prend la forme de l'an dernier ; sinon, le rythme à plat.
      const u = rTot * facteur(k);
      futur.push({ debut: _iso(fin + k * SEM), unites: Math.round(u * 10) / 10, bas: Math.max(0, Math.round((u - et) * 10) / 10), haut: Math.round((u + et) * 10) / 10 });
    }
    return { ok: true, aujourdhui: _iso(fin), semaines: H, delai, saison: Math.round(saison * 100) / 100, avecSaison,
      histoSemaines: Math.min(histoSem, PASSE), passe, futur, lignes,
      resume: { unitesPrevues: Math.round(uPrevues), aCommander: lignes.filter((l) => l.aCommander > 0).length, unitesACommander: aCmdU,
        coutACommander: R2(aCmdCout), maintenant: lignes.filter((l) => l.urgence === 'maintenant').length },
      peutVoirCout: _droit() };
  };
return { donnees };
})();
const BonsCommande = (() => {
const CLE = 'elg_bons_commande';
const ETATS = {
    brouillon: 'Brouillon',
    envoye:    'Envoyé',
    partiel:   'Reçu en partie',
    recu:      'Reçu',
    annule:    'Annulé',
    clos:      'Clos (reste non livré)',
  };
const _peut = (p) => (typeof Staff === 'undefined') || !Staff.can || Staff.can(p);
const _lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch { return []; } };
const _arrondi = (n) => Math.round((Number(n) || 0) * 100) / 100;
const _fournisseurs = () => {
    let l = [];
    try { l = DB.getSuppliers() || []; } catch { l = []; }
    return l.filter((f) => f && f.active !== false)
      .map((f) => ({ id: f.id, nom: f.name || '', courriel: f.email || '', telephone: f.phone || '', contact: f.contactName || '' }))
      .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  };
const _enrichir = (b) => {
    const lignes = Array.isArray(b.lignes) ? b.lignes : [];
    let unites = 0, recues = 0, total = 0;
    lignes.forEach((l) => {
      unites += Number(l.quantite) || 0;
      recues += Number(l.recue) || 0;
      total += (Number(l.quantite) || 0) * (Number(l.cout) || 0);
    });
    return Object.assign({}, b, {
      etatLbl: ETATS[b.etat] || b.etat || '',
      nbLignes: lignes.length, unites, recues, reste: Math.max(0, unites - recues), total: _arrondi(total),
    });
  };
const _bcDonnees = () => ({
    ok: true,
    peutEcrire: _peut('inventory:edit'),
    etats: Object.keys(ETATS).map((v) => ({ v, l: ETATS[v] })),
    fournisseurs: _fournisseurs(),
    bons: _lire().filter((b) => b && b.id).map(_enrichir),
  });
return { _bcDonnees };
})();
const Promo = (() => {
const KEYS = { promos:'elg_promos', coupons:'elg_coupons', giftcards:'elg_giftcards' };
const getPromos   = () => { try { return JSON.parse(localStorage.getItem(KEYS.promos))||[]; } catch { return []; } };
return { getPromos };
})();
const Demarque = (() => {
const JOUR = 86400000;
const R2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const _l = (f) => { try { const v = f(); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const _t = (s) => Date.parse(s || '') || 0;
const _droit = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!(Staff.can('promotions:edit') || Staff.can('products:edit'));
const _pad = (n) => (n < 10 ? '0' : '') + n;
const _iso = (t) => { const d = new Date(t); return d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate()); };
const _enPromo = () => {
    const ids = {}, cats = {}; let tout = false;
    const auj = _iso(Date.now());
    _l(() => (typeof Promo !== 'undefined' && Promo.getPromos) ? Promo.getPromos() : []).forEach((p) => {
      if (!p || p.active === false || p.type === 'announcement') return;
      if (p.endDate && String(p.endDate) < auj) return;
      if (p.appliesTo === 'all') tout = true;
      else if (p.appliesTo === 'category') (p.categories || []).forEach((c) => { cats[c] = true; });
      else (p.productIds || []).forEach((id) => { ids[String(id)] = true; });
    });
    return (prod) => tout || !!ids[String(prod.id)] || !!cats[prod.category];
  };
const donnees = () => {
    const maintenant = Date.now();
    const derniere = {}, vendu90 = {};
    _l(() => DB.getOrders()).forEach((o) => {
      if (!o || o.status === 'cancelled' || o.essai) return;
      const t = _t(o.createdAt);
      (o.items || []).forEach((it) => {
        const id = String(it.productId || ''); if (!id) return;
        if (!derniere[id] || t > derniere[id]) derniere[id] = t;
        if (t >= maintenant - 90 * JOUR) vendu90[id] = (vendu90[id] || 0) + (parseInt(it.quantity, 10) || 0);
      });
    });
    const estEnPromo = _enPromo();
    const lignes = [], minces = [];
    let immobilise = 0;
    _l(() => DB.getProducts()).forEach((p) => {
      if (!p || !p.id || p.active === false) return;
      const st = (p.stock && typeof p.stock === 'object') ? p.stock : {};
      const cles = Object.keys(st);
      const stock = cles.reduce((s, k) => s + Math.max(0, Number(st[k]) || 0), 0);
      if (!stock) return;
      const ne = _t(p.createdAt), age = ne ? Math.floor((maintenant - ne) / JOUR) : 365;
      if (age < 45) return;
      const dv = derniere[p.id] || 0;
      const sansVente = Math.floor((maintenant - (dv || ne || (maintenant - 365 * JOUR))) / JOUR);
      const v90 = vendu90[p.id] || 0;
      const ecoul = (v90 + stock) ? v90 / (v90 + stock) : 0;
      const tailles = {}; cles.forEach((k) => { const tl = k.split('-')[0]; if (!(tl in tailles)) tailles[tl] = 0; tailles[tl] += Math.max(0, Number(st[k]) || 0); });
      const nbT = Object.keys(tailles).length, restT = Object.keys(tailles).filter((t) => tailles[t] > 0).length;
      let raison = '', pct = 0;
      if (sansVente >= 180) { raison = 'dort-180'; pct = 40; }
      else if (sansVente >= 90) { raison = 'dort-90'; pct = 25; }
      else if (sansVente >= 60) { raison = 'dort-60'; pct = 15; }
      else if (nbT >= 4 && restT <= 2 && stock <= 3) { raison = 'orphelines'; pct = 20; }
      else if (ecoul < 0.15 && stock >= 5 && age >= 90) { raison = 'lent'; pct = 15; }
      if (!raison) return;
      const prix = Number(p.salePrice || p.price) || 0; if (!(prix > 0)) return;
      const cout = Number(p.acquisitionCost) || 0;
      let plafond = 40, sansCout = !(cout > 0);
      if (!sansCout) plafond = Math.floor((1 - cout * 1.1 / prix) * 100 / 5) * 5;
      const propose = Math.min(pct, plafond);
      const base = { productId: p.id, nom: p.name || '', categorie: p.category || '', image: (Array.isArray(p.images) && p.images[0]) || p.image || '',
        raison, stock, sansVente, vendus90: v90, ecoulement: Math.round(ecoul * 100), prix: R2(prix), cout: R2(cout), sansCout, dejaPromo: estEnPromo(p) };
      if (propose < 10) { minces.push(Object.assign(base, { plafond: Math.max(0, plafond) })); return; }
      const nouveau = R2(prix * (1 - propose / 100));
      immobilise += cout * stock;
      lignes.push(Object.assign(base, { rabais: propose, rabaisVoulu: pct, nouveauPrix: nouveau,
        margeAvant: sansCout ? null : R2(prix - cout), margeApres: sansCout ? null : R2(nouveau - cout),
        valeurStock: R2(cout * stock), revenuSiTout: R2(nouveau * stock) }));
    });
    const rang = { 'dort-180': 0, 'dort-90': 1, 'orphelines': 2, 'dort-60': 3, 'lent': 4 };
    lignes.sort((a, b) => (a.dejaPromo - b.dejaPromo) || rang[a.raison] - rang[b.raison] || b.valeurStock - a.valeurStock);
    const proposables = lignes.filter((l) => !l.dejaPromo);
    return { ok: true, lignes, minces, peutAppliquer: _droit(),
      resume: { pieces: proposables.length, unites: proposables.reduce((s, l) => s + l.stock, 0), immobilise: R2(proposables.reduce((s, l) => s + l.valeurStock, 0)),
        revenu: R2(proposables.reduce((s, l) => s + l.revenuSiTout, 0)), dejaPromo: lignes.length - proposables.length, minces: minces.length } };
  };
return { _droit, donnees };
})();
const Admin = (() => {
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _presenceMotif = (e) => {
    const st = e && e.status;
    const dit = String((e && e.data && e.data.error) || '');
    if (st === 403) return dit === 'role_perime' ? 'role_perime' : 'superadmin_required';
    if (st === 401) return 'session_serveur';
    return 'echec';
  };
const _presenceVu = () => {
    const v = { session: false, role: '' };
    try { v.session = !!(TursoDB.sessionToken && TursoDB.sessionToken()); } catch (e) {}
    try { v.role = (window.Staff && Staff.getSession && (Staff.getSession() || {}).role) || '(aucun)'; }
    catch (e) { v.role = '(illisible)'; }
    return v;
  };
const _presenceDonnees = async () => {
    if (typeof TursoDB === 'undefined' || !TursoDB.presence) return { ok: false, motif: 'indisponible' };
    try {
      const r = await TursoDB.presence('list');
      if (!r || !r.ok) return { ok: false, motif: (r && r.motif) || 'echec' };
      /* Le NOM du role, pas son code (« Administrateur général », pas « superadmin ») —
         lu dans la meme table que la fenetre Acces utilisateurs : une seule source. */
      const _R = (typeof Staff !== 'undefined' && Staff.ROLES) || {};
      const sessions = (r.sessions || []).map((x) => Object.assign({}, x,
        { roleLabel: (_R[x.role] && _R[x.role].label) || x.role || '' }));
      return { ok: true, sessions, fraisSec: r.fraisSec || 120 };
    } catch (e) {
      return { ok: false, motif: _presenceMotif(e), detail: String((e && e.message) || e), vu: _presenceVu() };
    }
  };
const _maintExclusifDonnees = async () => {
    if (typeof TursoDB === 'undefined' || !TursoDB.maintenanceExclusif) return { ok: false, motif: 'indisponible' };
    try {
      const r = await TursoDB.maintenanceExclusif('etat');
      if (!r || !r.ok) return { ok: false, motif: (r && r.motif) || 'echec' };
      return { ok: true, actif: !!r.actif, debut: r.debut || '', fin: r.fin || '',
        message: r.message || '', moi: !!r.moi, dureeMaxJ: r.dureeMaxJ || 30,
        nipMin: r.nipMin || 6, nipMax: r.nipMax || 12, phrase: r.phrase || '' };
    } catch (e) {
      return { ok: false, motif: _presenceMotif(e), detail: String((e && e.message) || e), vu: _presenceVu() };
    }
  };
const _maintExclusifEcrire = async (mode, saisie) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.maintenanceExclusif) return { ok: false, motif: 'indisponible' };
    const m = String(mode || '');
    /* ⚠ `prolonger` AJOUTÉ le 2026-09-10, sa décision : le mode se lève tout seul
       à l'heure annoncée, et on ajoute du temps au lieu de le reposer. Reposer
       exigerait un NOUVEAU NIP — celui qu'il a noté ailleurs deviendrait faux —
       et l'exemption changerait de main si quelqu'un d'autre prolongeait. */
    if (m !== 'poser' && m !== 'lever' && m !== 'prolonger') return { ok: false, motif: 'parametre' };
    try {
      const r = await TursoDB.maintenanceExclusif(m, saisie || {});
      /* ⚠⚠ UN REFUS DIT CE QU'IL A REÇU — et son signalement du 2026-09-09 l'a
         prouvé une seconde fois. L'écran affichait « L'opération a échoué. » tout
         court : ni le code, ni le corps, rien. Or la cause était que le serveur
         rendait un HTTP 200 SANS `ok` (voir `mnt_excl_ecrire` : `run()` terminait
         la requête). Ce refus-là ne passe pas par le `catch` — il n'y a pas
         d'exception — donc `detail` restait vide, et le diagnostic a demandé de
         lire quatre fichiers.
         ⚠ On joint donc ce qu'on a VRAIMENT reçu, tronqué. C'est la même règle
         que la ligne de diagnostic de « Personnel connecté » : le libellé est
         pour lui, le détail est pour moi quand il m'envoie une capture. */
      if (!r || !r.ok) {
        return { ok: false, motif: (r && r.motif) || 'echec',
          detail: (r && r.error) ? String(r.error)
            : ('réponse sans « ok » : ' + JSON.stringify(r || null).slice(0, 90)) };
      }
      return { ok: true, actif: !!r.actif, phrase: r.phrase || '', fin: r.fin || '' };
    } catch (e) {
      /* ⚠ LE TEXTE DU REFUS REMONTE TEL QUEL. Le serveur explique POURQUOI il
         refuse (période incomplète, fin avant le début, NIP trop court) ; le
         remplacer par « Erreur inattendue » obligerait à devinner ce qui manque
         dans un formulaire à quatre champs. */
      return { ok: false, motif: _presenceMotif(e), detail: String((e && e.message) || e), vu: _presenceVu() };
    }
  };
const _presenceDeconnecterCoeur = async (staffId) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.presence) return { ok: false, motif: 'indisponible' };
    const id = String(staffId || '').trim();
    if (!id) return { ok: false, motif: 'parametre' };
    try {
      const r = await TursoDB.presence('revoke', { staffId: id });
      if (!r || !r.ok) return { ok: false, motif: (r && r.motif) || 'echec' };
      return { ok: true, nom: r.nom || '' };
    } catch (e) { return { ok: false, motif: _presenceMotif(e), detail: String((e && e.message) || e), vu: _presenceVu() }; }
  };
const _presenceMessageCoeur = async (staffId, texte) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.presence) return { ok: false, motif: 'indisponible' };
    const id = String(staffId || '').trim();
    const t = String(texte == null ? '' : texte).trim();
    if (!id || !t) return { ok: false, motif: 'parametre' };
    if (t.length > 500) return { ok: false, motif: 'trop_long' };
    try {
      const r = await TursoDB.presence('message', { staffId: id, texte: t });
      if (!r || !r.ok) return { ok: false, motif: (r && r.motif) || 'echec' };
      return { ok: true, nom: r.nom || '' };
    } catch (e) { return { ok: false, motif: _presenceMotif(e), detail: String((e && e.message) || e), vu: _presenceVu() }; }
  };
const _POS_FILE = 'elg_caisse_file';
const _posFileLire = () => { try { const a = JSON.parse(localStorage.getItem(_POS_FILE) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const _posSonde = async () => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const ac = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    const minut = setTimeout(() => { try { if (ac) ac.abort(); } catch (e) {} }, 4000);
    try {
      const r = await fetch('/turso-proxy.php', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ op: 'session_validate', session: '' }), cache: 'no-store', signal: ac ? ac.signal : undefined });
      return r.status < 500;
    } catch (e) { return false; }
    finally { clearTimeout(minut); }
  };
const _posFileEtat = async (sonder) => {
    const a = _posFileLire();
    const enLigne = sonder ? await _posSonde() : !(typeof navigator !== 'undefined' && navigator.onLine === false);
    return { ok: true, enLigne, attente: a.filter((v) => !v.refus).length, refusees: a.filter((v) => v.refus).length,
      ventes: a.slice(0, 50).map((v) => ({ numero: v.numero || '', total: +v.total || 0, creeLe: v.creeLe || '', client: v.client || '',
        refus: v.refus || '', erreur: v.erreur || '', essais: v.essais || 0, renum: v.renum || [] })) };
  };
const _SUP_DIRECTORY = [
    // ── Canada ──────────────────────────────────────────────────────────────────
    { country:'CA', name:'Frank Lyman Design', cat:'Prêt-à-porter', location:'Montréal, QC', website:'https://franklyman.com', phone:'514-384-3000', email:'wholesale@franklyman.com', desc:'Marque canadienne renommée — robes, tenues habillées et collections femme haut de gamme. Programme revendeur établi.' },
    { country:'CA', name:'Joseph Ribkoff', cat:'Prêt-à-porter', location:'Montréal, QC', website:'https://josephribkoff.com', phone:'514-384-3031', email:'sales@josephribkoff.com', desc:'Mode femme premium canadienne distribuée mondialement. Collections robes, hauts et pantalons coordonnés.' },
    { country:'CA', name:'Arianne — Grossiste Mode', cat:'Prêt-à-porter', location:'Montréal, QC', website:'https://arianne.ca', phone:'514-384-1880', email:'info@arianne.ca', desc:'Vêtements femme confortables et tendance, fabriqués au Canada. Collections saisonnières, livraison rapide.' },
    { country:'CA', name:'Dex New York (Canada)', cat:'Prêt-à-porter', location:'Montréal, QC', website:'https://dexnewyork.com', phone:'514-875-2000', email:'wholesale@dexnewyork.com', desc:'Robes et hauts mode femme, collections renouvellées chaque saison. Présence forte au marché canadien.' },
    { country:'CA', name:'Nic+Zoe Wholesale', cat:'Prêt-à-porter', location:'Toronto, ON', website:'https://nicznzoe.com', phone:'416-366-5000', email:'b2b@nicznzoe.com', desc:'Mode femme contemporaine : tricots, robes et ensembles. Tailles inclusives disponibles, programme boutique.' },
    { country:'CA', name:'Buffalo David Bitton', cat:'Prêt-à-porter', location:'Montréal, QC', website:'https://buffalodavidbitton.com', phone:'514-384-7400', email:'wholesale@buffalodavidbitton.com', desc:'Denim premium et mode décontractée femme. Marque canadienne internationale, programme revendeur.' },
    { country:'CA', name:'Pacific Leather & Co.', cat:'Accessoires', location:'Vancouver, BC', website:'', phone:'604-688-3310', email:'orders@pacificleather.ca', desc:'Maroquinerie premium : sacs, portefeuilles, ceintures en cuir pleine fleur. Commandes minimum flexibles.' },
    { country:'CA', name:'Emballages Préstige', cat:'Emballage', location:'Montréal, QC', website:'', phone:'514-384-5566', email:'ventes@emballages-prestige.ca', desc:'Sacs boutique, boîtes cadeaux, papier de soie, ruban satiné. Personnalisation à votre logo.' },
    { country:'CA', name:'Bijoux Artisans Québec', cat:'Bijoux', location:'Québec, QC', website:'', phone:'418-523-4411', email:'pro@bijouxartisansqc.ca', desc:'Bijoux artisanaux fabriqués au Québec, acier inoxydable et plaqué or. Programme revendeur disponible.' },
    { country:'CA', name:'Les Lingeries du Nord', cat:'Lingerie', location:'Trois-Rivières, QC', website:'', phone:'819-373-5544', email:'pro@lingeriedunord.ca', desc:'Lingerie et sous-vêtements pour femme, marques européennes, conditions revendeur avantageuses.' },
    { country:'CA', name:'LogiMode Express', cat:'Emballage', location:'Boucherville, QC', website:'', phone:'450-641-9955', email:'service@logimodeexpress.ca', desc:'Emballages e-commerce pour boutiques en ligne : enveloppes, boîtes, matériaux de rembourrage.' },
    // ── États-Unis ───────────────────────────────────────────────────────────────
    { country:'US', name:'FashionGo', cat:'Marché B2B', location:'Los Angeles, CA', website:'https://www.fashiongo.net', phone:'213-612-3200', email:'support@fashiongo.net', desc:'La plus grande plateforme B2B de mode en Amérique du Nord. 2 000+ marques, livraison directe, commandes sans minimum sur certains vendeurs.' },
    { country:'US', name:'LAShowroom', cat:'Marché B2B', location:'Los Angeles, CA', website:'https://www.lashowroom.com', phone:'800-527-4967', email:'support@lashowroom.com', desc:'Marché en ligne du Fashion District de Los Angeles. Boutiques et marques américaines, tendances saison.' },
    { country:'US', name:'Faire Wholesale', cat:'Marché B2B', location:'San Francisco, CA', website:'https://www.faire.com', phone:'', email:'support@faire.com', desc:'Plateforme B2B internationale, plus de 100 000 marques indépendantes. Retours gratuits sur premières commandes, net 60 disponible.' },
    { country:'US', name:'Bloom Wholesale', cat:'Prêt-à-porter', location:'Los Angeles, CA', website:'https://www.bloomwholesale.com', phone:'800-784-1610', email:'info@bloomwholesale.com', desc:'Mode femme tendance : robes, hauts, pantalons. Nouvelles arrivées hebdomadaires, livraison rapide vers Canada.' },
    { country:'US', name:'Tasha Apparel', cat:'Prêt-à-porter', location:'Los Angeles, CA', website:'https://www.tashaapparel.com', phone:'888-458-2742', email:'sales@tashaapparel.com', desc:'Grossiste de robes et vêtements femme basé à LA. Plus de 1 000 styles, prix compétitifs, expédition internationale.' },
    { country:'US', name:'CC Wholesale Clothing', cat:'Prêt-à-porter', location:'Los Angeles, CA', website:'https://www.ccwholesaleclothing.com', phone:'213-745-0099', email:'orders@ccwholesaleclothing.com', desc:'Vêtements femme en gros : robes de soirée, tenues décontractées, activewear. Minimum de commande bas.' },
    { country:'US', name:'S&S Activewear', cat:'Activewear', location:'Bolingbrook, IL', website:'https://www.ssactivewear.com', phone:'800-523-2155', email:'orders@ssactivewear.com', desc:'Leader nordaméricain en vêtements de sport et activewear. Plus de 50 000 produits, livraison rapide au Canada.' },
    { country:'US', name:'TSC Apparel', cat:'Prêt-à-porter', location:'Cincinnati, OH', website:'https://www.tscapparel.com', phone:'800-289-5400', email:'sales@tscapparel.com', desc:'Grossiste en vêtements et accessoires depuis 1992. Programme revendeur établi, livraison vers Canada.' },
    { country:'US', name:'Wholesale Fashion Square', cat:'Prêt-à-porter', location:'Los Angeles, CA', website:'https://www.wholesalefashionsquare.com', phone:'213-514-4243', email:'support@wholesalefashionsquare.com', desc:'Mode femme tendance à prix grossiste. Robes, hauts, pantalons, accessoires. Pas de minimum de commande.' },
    { country:'US', name:'RichMart USA Jewelry', cat:'Bijoux', location:'New York, NY', website:'https://www.richmart.com', phone:'212-302-8900', email:'wholesale@richmart.com', desc:'Grossiste en bijoux fantaisie et semi-précieux. Colliers, bracelets, boucles d\'oreilles. Livraison internationale.' },
    { country:'US', name:'Bags in Bulk', cat:'Accessoires', location:'Los Angeles, CA', website:'https://www.bagsinbulk.com', phone:'888-274-7435', email:'sales@bagsinbulk.com', desc:'Sacs à main, sacoches, sacs à dos en gros. Styles tendance, livraison rapide, importation directe.' },
    // ── Chine ────────────────────────────────────────────────────────────────────
    { country:'CN', name:'Alibaba.com', cat:'Marché B2B', location:'Hangzhou, Chine', website:'https://www.alibaba.com', phone:'', email:'alibaba-inc@service.alibaba.com', desc:'La plus grande plateforme B2B mondiale. Fabricants et grossistes directs, devis personnalisés, commandes à partir d\'1 unité sur certains vendeurs.' },
    { country:'CN', name:'DHgate', cat:'Marché B2B', location:'Beijing, Chine', website:'https://www.dhgate.com', phone:'', email:'service@dhgate.com', desc:'Plateforme B2B chinoise avec 30 millions de produits. Mode, bijoux, accessoires. Livraison internationale, protection acheteur.' },
    { country:'CN', name:'Global Sources', cat:'Marché B2B', location:'Hong Kong', website:'https://www.globalsources.com', phone:'+852-2555-5268', email:'info@globalsources.com', desc:'Plateforme B2B de confiance depuis 1971. Fournisseurs vérifiés, salons commerciaux annuels à Hong Kong.' },
    { country:'CN', name:'Made-in-China.com', cat:'Marché B2B', location:'Nanjing, Chine', website:'https://www.made-in-china.com', phone:'+86-25-8688-8888', email:'service@made-in-china.com', desc:'Annuaire de fabricants chinois vérifiés. Mode, textiles, accessoires. Demandes de devis directes aux usines.' },
    { country:'CN', name:'1688.com (Alibaba CN)', cat:'Marché B2B', location:'Hangzhou, Chine', website:'https://www.1688.com', phone:'', email:'', desc:'Marché intérieur chinois d\'Alibaba — prix fabricant ultra-compétitifs. Nécessite un agent ou service intermédiaire pour les commandes internationales.' },
    { country:'CN', name:'CJ Dropshipping', cat:'Dropshipping', location:'Yiwu, Chine', website:'https://cjdropshipping.com', phone:'', email:'support@cjdropshipping.com', desc:'Service de dropshipping et fulfillment depuis la Chine. Intégration boutique en ligne, entrepôts en Amérique du Nord disponibles.' },
    { country:'CN', name:'Yiwu Wholesale Market', cat:'Marché B2B', location:'Yiwu, Chine', website:'https://www.yiwugo.com', phone:'+86-579-8589-6688', email:'service@yiwugo.com', desc:'Le plus grand marché de gros au monde — 75 000+ boutiques. Accessoires, bijoux, vêtements. Agent local recommandé pour acheteurs étrangers.' },
    { country:'CN', name:'Shein B2B / SHEIN Exchange', cat:'Prêt-à-porter', location:'Guangzhou, Chine', website:'https://www.shein.com/wholesale', phone:'', email:'wholesale@shein.com', desc:'Programme grossiste de la plateforme SHEIN. Mode ultra-tendance, renouvelée quotidiennement. Prix très compétitifs, livraison internationale.' },
    { country:'CN', name:'Chinabrands', cat:'Dropshipping', location:'Shenzhen, Chine', website:'https://www.chinabrands.com', phone:'', email:'cs@chinabrands.com', desc:'Grossiste et dropshipping depuis la Chine. 500 000+ produits, intégration multi-canaux, entrepôts internationaux.' },
  ];
const _DIR_COUNTRY_LABELS = { CA:'🇨🇦 Canada', US:'🇺🇸 États-Unis', CN:'🇨🇳 Chine' };
const _DIR_CAT_VERS_CATEGORIE = { 'Prêt-à-porter':'robes', 'Tissus & matières':'',
    'Accessoires':'accessoires', 'Bijoux':'accessoires', 'Chaussures':'chaussures',
    'Lingerie':'', 'Emballage':'' };
const _repertoireDonneesCoeur = (q, cat, pays) => {
    const t = String(q || '').trim().toLowerCase();
    const c = String(cat || '');
    const p = String(pays || '');
    // Ce qui est DÉJÀ dans les fournisseurs : la fenêtre le dit sur la carte,
    // sinon on ajoute deux fois le même grossiste sans s'en apercevoir.
    let deja = [];
    try { deja = (DB.getSuppliers() || []).map((s) => String(s.name || '').toLowerCase()); }
    catch (e) { deja = []; }
    const entrees = _SUP_DIRECTORY.filter((s) =>
      (!t || (s.name + ' ' + s.desc + ' ' + s.location).toLowerCase().indexOf(t) >= 0)
      && (!c || s.cat === c) && (!p || s.country === p)
    ).map((s) => ({
      nom: s.name, cat: s.cat, lieu: s.location, site: s.website || '',
      tel: s.phone || '', courriel: s.email || '', quoi: s.desc || '',
      pays: s.country, paysLibelle: _DIR_COUNTRY_LABELS[s.country] || s.country,
      dejaAjoute: deja.indexOf(String(s.name).toLowerCase()) >= 0,
    }));
    return {
      ok: true, peutAjouter: _hp('suppliers:add') || _hp('suppliers:edit'),
      total: _SUP_DIRECTORY.length, entrees,
      cats: [...new Set(_SUP_DIRECTORY.map((s) => s.cat))].sort(),
      pays: Object.entries(_DIR_COUNTRY_LABELS).map(([cle, nom]) => ({ cle, nom })),
    };
  };
const _repertoireAjouterCoeur = async (nom) => {
    const s = _SUP_DIRECTORY.find((x) => x.name === String(nom || ''));
    if (!s) return { ok: false, motif: 'introuvable' };
    // ⚠ REFUS DU DOUBLON. Ajouter deux fois le même grossiste crée deux fiches
    // qui divergent ensuite (l'une reçoit les commandes, l'autre les notes).
    let deja = null;
    try { deja = (DB.getSuppliers() || []).find((x) => String(x.name || '').toLowerCase() === s.name.toLowerCase()); }
    catch (e) { deja = null; }
    if (deja) return { ok: false, motif: 'deja_present', nom: s.name };
    const cat = _DIR_CAT_VERS_CATEGORIE[s.cat] || '';
    // (2026-10-25, audit F1) Le PAYS du répertoire (FashionGo, Alibaba… n'étaient pas « Canada, ON ») ; la
    // province ne se déduit que pour un grossiste canadien.
    const _canada = s.country === 'CA';
    const f = DB.createSupplier({ name: s.name, contactName: '', email: s.email || '',
      phone: s.phone || '', website: s.website || '', address: '',
      city: s.location.split(',')[0] || '',
      province: _canada ? (s.location.indexOf('QC') >= 0 ? 'QC' : (s.location.indexOf('ON') >= 0 ? 'ON' : '')) : '',
      country: _canada ? 'Canada' : (({ US: 'États-Unis', CN: 'Chine' })[s.country] || s.country || ''),
      categories: cat ? [cat] : [], paymentTerms: '', notes: s.desc || '', active: true });
    // Le verdict du serveur (configEntree) est ATTENDU : refusé, la fiche quitte le miroir et on le dit.
    if (f && f.enBase && !(await f.enBase)) {
      try { DB.saveSuppliers(DB.getSuppliers().filter((x) => x.id !== f.id)); } catch (e) {}
      return { ok: false, motif: 'nuage', detail: TursoDB.lastListError() || 'le serveur n’a pas pris la fiche' };
    }
    return { ok: true, nom: s.name, id: (f && f.id) || '' };
  };
return { _maintExclusifDonnees, _maintExclusifEcrire, _posFileEtat, _presenceDeconnecterCoeur, _presenceDonnees, _presenceMessageCoeur, _repertoireAjouterCoeur, _repertoireDonneesCoeur };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const _cfgComms     = () => _droit('config-comms');
const repertoireDonnees = (q, cat, pays) => {
    if (!_session()) return _non('session');
    if (!_droit('suppliers')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._repertoireDonneesCoeur) return _non('indisponible');
    try { return Admin._repertoireDonneesCoeur(q, cat, pays) || _non('echec'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const repertoireAjouter = (nom) => {
    if (!_session()) return _non('session');
    if (!_droit('suppliers:add') && !_droit('suppliers:edit')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._repertoireAjouterCoeur) return _non('indisponible');
    try { return Admin._repertoireAjouterCoeur(String(nom || '')) || _non('echec'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _telRelais = async (url, corps, ecriture) => {
    if (!_session()) return _non('session');
    if (!_cfgComms()) return _non('droit');
    if (ecriture && !_droit('config-comms:edit')) return _non('droit');
    const tok = (typeof TursoDB !== 'undefined' && TursoDB.sessionToken) ? (TursoDB.sessionToken() || '') : '';
    try {
      const r = await fetch(url, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ session: tok }, corps || {})),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.error) return { ok: false, motif: 'refus', detail: (j && j.error) || ('HTTP ' + r.status) };
      return Object.assign({ ok: true }, j);
    } catch (e) { return { ok: false, motif: 'reseau', detail: String((e && e.message) || e) }; }
  };
const maintenanceEtatOp = async () => {
    if (!_session()) return _non('session');
    if (typeof Admin === 'undefined' || !Admin._maintExclusifDonnees) return _non('indisponible');
    try { return await Admin._maintExclusifDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const maintenanceEcrireOp = async (mode, saisie) => {
    if (!_session()) return _non('session');
    if (typeof Admin === 'undefined' || !Admin._maintExclusifEcrire) return _non('indisponible');
    try { return await Admin._maintExclusifEcrire(mode, saisie || {}); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const presenceListe = async () => {
    if (!_session()) return _non('session');
    if (typeof Admin === 'undefined' || !Admin._presenceDonnees) return _non('indisponible');
    try { return await Admin._presenceDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const presenceDeconnecter = async (staffId) => {
    if (!_session()) return _non('session');
    if (typeof Admin === 'undefined' || !Admin._presenceDeconnecterCoeur) return _non('indisponible');
    try { return await Admin._presenceDeconnecterCoeur(staffId); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const presenceMessage = async (staffId, texte) => {
    if (!_session()) return _non('session');
    if (typeof Admin === 'undefined' || !Admin._presenceMessageCoeur) return _non('indisponible');
    try { return await Admin._presenceMessageCoeur(staffId, texte); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const tableauAttention = async () => {
    if (!_session()) return _non('session');
    const pts = [], now = Date.now(), J = 86400000;
    const borne = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms || 5000))]);
    let cmds = [];
    try { cmds = (DB.getOrders() || []).filter((o) => o && !o.archived); } catch (e) {}
    const age = (o) => now - (Date.parse(o.createdAt || '') || now);
    if (_droit('orders')) {
      // Payées, pas encore parties, depuis plus de 2 jours.
      const ret = cmds.filter((o) => ['confirmed', 'preparing', 'verification'].indexOf(o.status) >= 0 && !o.posSale && age(o) > 2 * J);
      if (ret.length) pts.push({ cle: 'retard', n: ret.length, cible: 'orders', ton: 'r', plusVieille: ret.map((o) => o.orderNumber).slice(0, 3) });
      // Paiement toujours en attente après une journée (lien de paiement non réglé, paiement non vérifié).
      const att = cmds.filter((o) => o.status === 'pending' && age(o) > J);
      if (att.length) pts.push({ cle: 'paiement', n: att.length, cible: 'orders', ton: 'a' });
    }
    if (_droit('inventory') || _droit('inventory:edit')) {
      try {
        if (typeof Prevision !== 'undefined' && Prevision.donnees) {
          const pv = Prevision.donnees({});
          const n = pv && pv.ok ? (pv.resume || {}).maintenant || 0 : 0;
          if (n) pts.push({ cle: 'reassort', n, cible: 'bons-commande', ton: 'a' });
        }
      } catch (e) {}
      try {
        if (typeof BonsCommande !== 'undefined' && BonsCommande._bcDonnees) {
          const b = (BonsCommande._bcDonnees().bons || []);
          const br = b.filter((x) => x.etat === 'brouillon').length;
          if (br) pts.push({ cle: 'brouillons', n: br, cible: 'bons-commande', ton: '' });
        }
      } catch (e) {}
    }
    try {
      if (typeof Admin !== 'undefined' && Admin._posFileEtat && _droit('orders:edit')) {
        const f = await borne(Admin._posFileEtat(false), 2000);
        if (f && f.ok && (f.attente || f.refusees)) pts.push({ cle: 'horsligne', n: (f.attente || 0) + (f.refusees || 0), cible: 'pos', ton: f.refusees ? 'r' : 'a' });
      }
    } catch (e) {}
    const lectures = [];
    if ((_droit('orders:edit') || _droit('inventory:edit') || _droit('billing:edit') || _droit('compta:edit')) && typeof TursoDB !== 'undefined' && TursoDB.fiabilite) {
      lectures.push(borne(TursoDB.fiabilite(false, 1), 6000).then((r) => {
        const t = r && r.ok && r.rapports && r.rapports[0] ? (+r.rapports[0].total || 0) : 0;
        if (t) pts.push({ cle: 'donnees', n: t, cible: 'fiabilite', ton: 'r' });
      }).catch(() => {}));
    }
    // (2026-11-22) Les commandes en ligne pas encore parties qui ont un risque ÉLEVÉ et que personne n'a vérifiées.
    if (_droit('orders:edit') && typeof TursoDB !== 'undefined' && TursoDB.risque) {
      const aVoir = cmds.filter((o) => !o.posSale && ['pending', 'confirmed', 'preparing', 'verification'].indexOf(o.status) >= 0 && age(o) < 14 * J).map((o) => o.id).slice(0, 60);
      if (aVoir.length) lectures.push(borne(TursoDB.risque(aVoir), 8000).then((r) => {
        const n = r && r.ok ? Object.values(r.risques || {}).filter((x) => x && x.niveau === 'eleve' && !x.verifie).length : 0;
        if (n) pts.push({ cle: 'risque', n, cible: 'orders', ton: 'r' });
      }).catch(() => {}));
    }
    /* (2026-12-03, piste F3) LA DÉMARQUE : les pièces qui dorment et qu'aucune promotion ne touche encore. Un geste
       qui se remet de semaine en semaine sans que rien ne le rappelle : il paraît ici, avec l'argent immobilisé. */
    try {
      if (typeof Demarque !== 'undefined' && Demarque._droit && Demarque._droit() && Demarque.donnees) {
        const dm = Demarque.donnees();
        const rs = (dm && dm.ok && dm.resume) || {};
        if (rs.pieces) pts.push({ cle: 'demarque', n: rs.pieces, cible: 'demarque', ton: '', montant: rs.immobilise || 0 });
      }
    } catch (e) {}
    if (_cfgComms()) {
      lectures.push(borne(_telRelais('twilio-api.php?action=voicemails'), 5000).then((r) => {
        const n = r && r.ok && Array.isArray(r.voicemails) ? r.voicemails.filter((v) => v && !v.read).length : 0;
        if (n) pts.push({ cle: 'vocaux', n, cible: 'config-telephonie', ton: 'a' });
      }).catch(() => {}));
    }
    await Promise.all(lectures);
    const rang = { r: 0, a: 1, '': 2 };
    pts.sort((x, y) => rang[x.ton] - rang[y.ton]);
    return { ok: true, points: pts };
  };
return { repertoireDonnees, repertoireAjouter, maintenanceEtatOp, maintenanceEcrireOp, presenceListe, presenceDeconnecter, presenceMessage, tableauAttention };
})();
return { Prevision, BonsCommande, Promo, Demarque, Admin, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["analytics:view","billing:add","billing:edit","billing:view","blacklist","blacklist:add","blacklist:view","chat","chat:edit","chat:view","collections","collections:view","compta:edit","compta:view","config-comms","config-comms:edit","customers","customers:edit","customers:view","dashboard:view","expenses:add","expenses:delete","expenses:edit","expenses:view","giftcards","giftcards:view","impot:edit","impot:view","inventory","inventory:edit","inventory:view","liquidation","liquidation:add","liquidation:edit","liquidation:view","loyalty","loyalty:edit","loyalty:view","newsletter:add","newsletter:edit","newsletter:view","orders","orders:edit","orders:view","pages","pages:edit","pages:view","payments:view","photos","photos:view","products","products:edit","products:view","promotions","promotions:edit","recommendations","recommendations:edit","recommendations:view","refunds:add","refunds:view","reviews","reviews:edit","reviews:view","shipping","shipping:edit","shipping:view","sociaux","suppliers","suppliers:add","suppliers:edit","suppliers:view"] };
};
