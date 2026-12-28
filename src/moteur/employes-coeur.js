'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/employes.js) depuis staff.js, employes.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Toast, window, fetch, navigator, Date, Math, Intl, console } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const rh                   = (action, params) => call('rh', Object.assign({}, params || {}, { action: String(action || '') }));
const empHorairePublier    = (semaine, staffIds, republication) => call('emp_horaire_publier', { semaine: String(semaine || ''), staffIds: Array.isArray(staffIds) ? staffIds : [], republication: !!republication });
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
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, empHorairePublier, staffUpsert, rh });
})();
const DB = env.db;
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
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
return { ROLES, can, getCurrentStaff, getStaffUsers };
})();
const Employes = (() => {
const L = { fiches: 'emp_fiches', horaires: 'emp_horaires', pointages: 'emp_pointages' };
const LS = { fiches: 'elg_emp_fiches', horaires: 'elg_emp_horaires', pointages: 'elg_emp_pointages' };
const REGLAGES_DEFAUT = { periodeJours: 14, debutRef: '2026-01-04', seuilHS: 40, tauxHS: 1.5,
    vacancesMode: 'accumule', salaireMin: 0, pauseAuto: true, pauseApresH: 5, pauseMin: 30, paques: 'vendredi', retardMin: 10,
    modeles: [{ id: 'm1', nom: 'Ouverture', debut: '09:00', fin: '17:00' }, { id: 'm2', nom: 'Fermeture', debut: '12:00', fin: '20:00' }] };
const MOTIFS = ['vacances', 'maladie', 'sans_solde', 'autre'];
const _gere = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('staff:edit');
const _moi = () => { try { return (typeof Staff !== 'undefined' && Staff.getCurrentStaff) ? Staff.getCurrentStaff() : null; } catch (e) { return null; } };
const _nomMoi = () => { const m = _moi() || {}; return ((m.firstName || '') + ' ' + (m.lastName || '')).trim() || m.email || ''; };
const _pad = (n) => (n < 10 ? '0' : '') + n;
const _iso = (d) => d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate());
const _jour = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const _plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const _plusIso = (s, n) => { const d = _jour(s); return d ? _iso(_plus(d, n)) : ''; };
const _r2 = (x) => Math.round((Number(x) || 0) * 100) / 100;
const _id = (p) => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const _arr = (k) => { try { const v = JSON.parse(localStorage.getItem(LS[k]) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const _local = (k, arr) => {
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS[k], arr); else localStorage.setItem(LS[k], JSON.stringify(arr)); }
    catch (e) { try { localStorage.setItem(LS[k], JSON.stringify(arr)); } catch (e2) {} }
  };
const _pousser = async (k, e) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return true;
    try { return !!(await TursoDB.configListUpsert(L[k], e)); } catch (x) { return false; }
  };
const _retirer = async (k, id) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListRemove) return true;
    try { return !!(await TursoDB.configListRemove(L[k], id)); } catch (x) { return false; }
  };
const _poser = async (k, e) => {
    const l = _arr(k); const i = l.findIndex((x) => x && x.id === e.id);
    const avant = i >= 0 ? l[i] : null;
    if (i >= 0) l[i] = e; else l.push(e);
    _local(k, l);
    if (await _pousser(k, e)) return true;
    // Refus du nuage : on remet l'état d'avant, pour que l'écran ne mente pas.
    const l2 = _arr(k); const j = l2.findIndex((x) => x && x.id === e.id);
    if (avant) { if (j >= 0) l2[j] = avant; } else if (j >= 0) l2.splice(j, 1);
    _local(k, l2);
    return false;
  };
const _oter = async (k, id) => {
    const l = _arr(k); const i = l.findIndex((x) => x && x.id === id);
    if (i < 0) return true;
    const avant = l[i]; l.splice(i, 1); _local(k, l);
    if (await _retirer(k, id)) return true;
    const l2 = _arr(k); l2.push(avant); _local(k, l2);
    return false;
  };
const _refus = () => ({ ok: false, motif: 'nuage', detail: (typeof TursoDB !== 'undefined' && TursoDB.lastListError) ? TursoDB.lastListError() : '' });
const reglages = () => {
    const v = (_arr('fiches').find((f) => f && f.id === '_reglages') || {}).valeur || {};
    const R = Object.assign({}, REGLAGES_DEFAUT, v);
    if (!Array.isArray(R.modeles)) R.modeles = REGLAGES_DEFAUT.modeles.slice();
    return R;
  };
const _tousComptes = () => {
    let l = [];
    try { l = (typeof Staff !== 'undefined' && Staff.getStaffUsers) ? Staff.getStaffUsers() : []; } catch (e) { l = []; }
    return l.filter((s) => s && s.id).map((s) => ({ id: s.id, nom: ((s.firstName || '') + ' ' + (s.lastName || '')).trim() || s.username || s.email || s.id,
      role: (typeof Staff !== 'undefined' && Staff.ROLES && Staff.ROLES[s.role] && Staff.ROLES[s.role].label) || s.role || '', actif: s.active !== false }));
  };
const _fiche = (id) => _arr('fiches').find((f) => f && f.id === id) || null;
const estEmploye = (id) => { const f = _fiche(String(id || '')); return !!f && (!('employe' in f) || f.employe === true); };
const _personnel = () => _tousComptes().filter((s) => estEmploye(s.id));
const _quarts = () => _arr('horaires').filter((h) => h && !h.type);
const _demandes = () => _arr('horaires').filter((h) => h && h.type === 'demande');
const _conges = () => _arr('horaires').filter((h) => h && h.type === 'conge');
const _hist = (f) => {
    const h = (f && Array.isArray(f.tauxHist) && f.tauxHist.length) ? f.tauxHist.slice()
      : [{ taux: Number((f && f.taux) || 0), des: '2000-01-01' }];
    return h.filter((x) => x && _jour(x.des)).sort((a, b) => String(a.des).localeCompare(String(b.des)));
  };
const tauxAu = (f, dateIso) => {
    let t = 0; _hist(f).forEach((x) => { if (x.des <= dateIso) t = Number(x.taux || 0); });
    if (!t && _hist(f).length) t = Number(_hist(f)[0].taux || 0);
    return t;
  };
const _ans = (f, dateIso) => {
    const e = _jour(f && f.embauche), d = _jour(dateIso);
    if (!e || !d) return 0;
    let n = d.getFullYear() - e.getFullYear();
    if (d.getMonth() < e.getMonth() || (d.getMonth() === e.getMonth() && d.getDate() < e.getDate())) n--;
    return Math.max(0, n);
  };
const _mois = (f, dateIso) => {
    const e = _jour(f && f.embauche), d = _jour(dateIso);
    if (!e || !d) return 999;
    return (d.getFullYear() - e.getFullYear()) * 12 + d.getMonth() - e.getMonth() - (d.getDate() < e.getDate() ? 1 : 0);
  };
const vacancesPalier = (R, ans) => { let j = 0; ((R && R.vacPaliers) || []).forEach((p) => { if (ans >= Number(p.ans)) j = Math.max(j, Number(p.jours) || 0); }); return j; };
const AV_TYPES = ['assurance', 'reer', 'allocation', 'autre'];
const avantagesDe = (f, R, gains) => {
    const cat = ((R && R.avantages) || []);
    const siens = (f && Array.isArray(f.avantages)) ? f.avantages : [];
    return cat.filter((a) => siens.indexOf(a.id) >= 0).map((a) => {
      const m = (x) => a.calcul === 'pct' ? _r2((Number(gains) || 0) * (Number(x) || 0) / 100) : _r2(x);
      return { id: a.id, nom: a.nom, type: a.type, calcul: a.calcul, employeur: m(a.employeur), employe: m(a.employe),
        tauxEmployeur: Number(a.employeur) || 0, tauxEmploye: Number(a.employe) || 0, imposableFed: !!a.imposableFed, imposableQc: !!a.imposableQc };
    });
  };
const vacancesPct = (f, dateIso, R) => Math.max(_ans(f, dateIso) >= 3 ? 6 : 4, _r2(vacancesPalier(R || reglages(), _ans(f, dateIso)) / 5 * 2));
const _paques = (a) => {
    const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = Math.floor(c / 4), f = c % 4, g = Math.floor((c + 8) / 25),
      h = Math.floor((c - g + 1) / 3), i = (19 * b + c - e - h + 15) % 30, k = Math.floor(d / 4), l = d % 4,
      m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((b + 11 * m + 22 * l) / 451), mo = Math.floor((i + m - 7 * n + 114) / 31), j = ((i + m - 7 * n + 114) % 31) + 1;
    return new Date(a, mo - 1, j);
  };
const _nieme = (a, mois, jsem, n) => { let d = new Date(a, mois, 1); while (d.getDay() !== jsem) d = _plus(d, 1); return _plus(d, 7 * (n - 1)); };
const feries = (annee, paques) => {
    const a = Number(annee), P = _paques(a);
    let patriotes = new Date(a, 4, 24); while (patriotes.getDay() !== 1) patriotes = _plus(patriotes, -1);
    const canada = new Date(a, 6, 1); const canadaJ = canada.getDay() === 0 ? new Date(a, 6, 2) : canada;
    const l = [
      { date: _iso(new Date(a, 0, 1)), nom: 'Jour de l’An' },
      paques === 'lundi' ? { date: _iso(_plus(P, 1)), nom: 'Lundi de Pâques' } : { date: _iso(_plus(P, -2)), nom: 'Vendredi saint' },
      { date: _iso(patriotes), nom: 'Journée nationale des patriotes' },
      { date: _iso(new Date(a, 5, 24)), nom: 'Fête nationale du Québec' },
      { date: _iso(canadaJ), nom: 'Fête du Canada' },
      { date: _iso(_nieme(a, 8, 1, 1)), nom: 'Fête du Travail' },
      { date: _iso(_nieme(a, 9, 1, 2)), nom: 'Action de grâce' },
      { date: _iso(new Date(a, 11, 25)), nom: 'Noël' },
    ];
    return l.sort((x, y) => x.date.localeCompare(y.date));
  };
const _feriesEntre = (d0, d1, R) => {
    const out = []; const a0 = Number(String(d0).slice(0, 4)), a1 = Number(String(d1).slice(0, 4));
    for (let a = a0; a <= a1; a++) feries(a, R.paques).forEach((x) => { if (x.date >= d0 && x.date <= d1) out.push(x); });
    return out;
  };
const periode = (dateIso, decalage) => {
    const R = reglages();
    const ref = _jour(R.debutRef) || new Date(2026, 0, 4);
    const d = _jour(dateIso) || new Date();
    const n = Number(R.periodeJours) || 14;
    const k = Math.floor((d - ref) / (n * 86400000)) + (Number(decalage) || 0);
    const debut = _plus(ref, k * n), fin = _plus(debut, n - 1);
    return { debut: _iso(debut), fin: _iso(fin), jours: n };
  };
const _duree = (p) => {
    const a = Date.parse(p && p.entree), b = Date.parse(p && p.sortie);
    if (!(a > 0) || !(b > a)) return 0;
    return _r2((b - a) / 3600000);
  };
const _payees = (p, R) => {
    const h = _duree(p);
    if (!R.pauseAuto || (p && p.sansPause) || h <= Number(R.pauseApresH || 5)) return h;
    return _r2(Math.max(0, h - Number(R.pauseMin || 30) / 60));
  };
const _jourLocal = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : _iso(d); };
const _hmLocal = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : _pad(d.getHours()) + ':' + _pad(d.getMinutes()); };
const _semaine = (iso) => { const d = _jour(iso); if (!d) return ''; return _iso(_plus(d, -d.getDay())); };
const _periodes = () => _arr('fiches').filter((f) => f && /^per_\d{4}-\d{2}-\d{2}$/.test(String(f.id)));
const _approuvee = (dateIso) => _periodes().find((p) => p.statut === 'approuvee' && dateIso >= p.debut && dateIso <= p.fin) || null;
const _verrou = (...dates) => { for (const d of dates) { if (d && _approuvee(d)) return { ok: false, motif: 'periode_approuvee', periode: _approuvee(d).debut }; } return null; };
const _salaireRegulier = (staffId, f, d0, d1, R, pts) => {
    const parSem = {};
    pts.filter((p) => p.staffId === staffId && p.sortie).forEach((p) => {
      const j = _jourLocal(p.entree); if (j < d0 || j > d1) return;
      const w = _semaine(j); (parSem[w] = parSem[w] || []).push({ j, h: _payees(p, R) });
    });
    let s = 0; const seuil = Number(R.seuilHS) || 40;
    Object.keys(parSem).forEach((w) => {
      let reste = seuil;
      parSem[w].sort((a, b) => a.j.localeCompare(b.j)).forEach((x) => { const reg = Math.min(x.h, Math.max(0, reste)); reste -= x.h; s += reg * tauxAu(f, x.j); });
    });
    return _r2(s);
  };
const _indemnite = (staffId, f, dateIso, R, pts) => {
    const dim = _semaine(dateIso);
    return _r2(_salaireRegulier(staffId, f, _plusIso(dim, -28), _plusIso(dim, -1), R, pts) / 20);
  };
const _paieCalculee = (d0, d1) => {
    const R = reglages();
    const pers = _personnel();
    const pts = _arr('pointages');
    const cg = _conges();
    let commandes = [];
    try { commandes = (typeof DB !== 'undefined' && DB.getOrders) ? (DB.getOrders() || []) : []; } catch (e) { commandes = []; }
    const fer = _feriesEntre(d0, d1, R);
    const lignes = [];
    pers.forEach((s) => {
      const f = _fiche(s.id) || {};
      if (f.inclus === false) return;
      const siens = pts.filter((p) => p && p.staffId === s.id && p.sortie && (() => { const j = _jourLocal(p.entree); return j >= d0 && j <= d1; })());
      // Régulières et supplémentaires PAR SEMAINE, chaque heure au taux de SON jour.
      const parSem = {};
      siens.forEach((p) => { const j = _jourLocal(p.entree); (parSem[_semaine(j)] = parSem[_semaine(j)] || []).push({ j, h: _payees(p, R) }); });
      let reg = 0, hs = 0, sReg = 0, sHs = 0; const seuil = Number(R.seuilHS) || 40, mult = Number(R.tauxHS) || 1.5;
      Object.keys(parSem).forEach((w) => {
        let reste = seuil;
        parSem[w].sort((a, b) => a.j.localeCompare(b.j)).forEach((x) => {
          const r = Math.min(x.h, Math.max(0, reste)), h = x.h - r; reste -= x.h;
          const t = tauxAu(f, x.j); reg += r; hs += h; sReg += r * t; sHs += h * t * mult;
        });
      });
      reg = _r2(reg); hs = _r2(hs); sReg = _r2(sReg); sHs = _r2(sHs);
      const ventes = commandes.filter((o) => o && o.posSale && (o.posById ? o.posById === s.id : (String(o.posBy || '').trim() && String(o.posBy).trim() === s.nom))
        && ['cancelled', 'refunded'].indexOf(String(o.status || '')) < 0
        && (() => { const j = _jourLocal(o.createdAt); return j >= d0 && j <= d1; })());
      const baseVentes = _r2(ventes.reduce((a, o) => a + Math.max(0, Number(o.subtotal || 0) - Number(o.discount || 0)), 0));
      const pct = Number(f.commission || 0);
      const commissions = _r2(baseVentes * pct / 100);
      // Fériés de la période : l'indemnité 1/20 (zéro pour qui n'a rien gagné dans les 4 semaines d'avant).
      const ferLignes = fer.map((x) => ({ date: x.date, nom: x.nom, montant: _indemnite(s.id, f, x.date, R, pts) })).filter((x) => x.montant > 0);
      const ferie = _r2(ferLignes.reduce((a, x) => a + x.montant, 0));
      // Maladie PAYÉE (marquée au congé, 2 par année au plus — vérifié à l'écriture).
      const malLignes = cg.filter((c) => c.staffId === s.id && c.motif === 'maladie' && c.paye && c.date >= d0 && c.date <= d1)
        .map((c) => ({ date: c.date, montant: _indemnite(s.id, f, c.date, R, pts) }));
      const maladie = _r2(malLignes.reduce((a, x) => a + x.montant, 0));
      const gains = _r2(sReg + sHs + commissions + ferie + maladie);
      const vPct = vacancesPct(f, d1);
      const acquises = _r2(gains * vPct / 100);
      let versees = 0, solde = 0, echues = 0;
      if (R.vacancesMode === 'accumule') {
        solde = _r2(_soldeVacances(s.id, d0) + acquises);
        // Versé avec la paie de la période où COMMENCENT ses vacances.
        const debuteVac = cg.some((c) => c.staffId === s.id && c.motif === 'vacances' && c.date >= d0 && c.date <= d1
          && !cg.some((c2) => c2.staffId === s.id && c2.motif === 'vacances' && c2.date === _plusIso(c.date, -1)));
        if (debuteVac) { versees = solde; solde = 0; }
        else {
          // Non reportable : l'acquis de plus de 12 mois encore dû part avec cette paie.
          const echu = Math.min(solde, _vacEchues(s.id, d0, d1));
          if (echu > 0) { versees = echu; echues = echu; solde = _r2(solde - echu); }
        }
      } else versees = acquises;
      const ouverts = pts.filter((p) => p && p.staffId === s.id && !p.sortie).length;
      const taux = tauxAu(f, d1);
      if (!siens.length && !ventes.length && !taux && !ouverts && !ferie && !maladie && !versees) return;
      lignes.push({ staffId: s.id, nom: s.nom, poste: f.poste || '', taux, pct, heures: reg, heuresSup: hs,
        salaireReg: sReg, salaireSup: sHs, salaire: _r2(sReg + sHs),
        nbVentes: ventes.length, ventes: baseVentes, commissions,
        feries: ferLignes, ferie, maladies: malLignes, maladie,
        vacancesPct: vPct, vacancesAcquises: acquises, vacancesVersees: _r2(versees), vacancesEchues: _r2(echues), vacancesSolde: solde,
        avantages: avantagesDe(f, R, sReg + sHs),
        brut: _r2(gains + (R.vacancesMode === 'accumule' ? versees : acquises)),
        pointages: siens.length, ouverts });
    });
    const tot = lignes.reduce((a, l) => ({ heures: a.heures + l.heures, heuresSup: a.heuresSup + l.heuresSup, commissions: a.commissions + l.commissions,
      ferie: a.ferie + l.ferie, maladie: a.maladie + l.maladie, vacances: a.vacances + l.vacancesVersees, brut: a.brut + l.brut }),
      { heures: 0, heuresSup: 0, commissions: 0, ferie: 0, maladie: 0, vacances: 0, brut: 0 });
    Object.keys(tot).forEach((k) => { tot[k] = _r2(tot[k]); });
    return { debut: d0, fin: d1, lignes, totaux: tot, reglages: R, feries: fer };
  };
const _soldeVacances = (staffId, avant) => {
    let s = 0;
    _periodes().filter((p) => p.statut === 'approuvee' && p.fin < avant && p.vacancesMode === 'accumule').forEach((p) => {
      const l = (p.lignes || []).find((x) => x.staffId === staffId);
      if (l) s += Number(l.vacancesAcquises || 0) - Number(l.vacancesVersees || 0);
    });
    return _r2(s);
  };
const _vacEchues = (staffId, d0, d1) => {
    const limite = _plusIso(d1, -365);
    let acq = 0, ver = 0;
    _periodes().filter((p) => p.statut === 'approuvee' && p.vacancesMode === 'accumule').forEach((p) => {
      const l = (p.lignes || []).find((x) => x.staffId === staffId); if (!l) return;
      if (p.fin <= limite) acq += Number(l.vacancesAcquises || 0);
      if (p.fin < d0) ver += Number(l.vacancesVersees || 0);
    });
    return Math.max(0, _r2(acq - ver));
  };
const paie = (debut, fin) => {
    const d0 = String(debut || ''), d1 = String(fin || '');
    const ap = _periodes().find((p) => p.debut === d0 && p.statut === 'approuvee');
    if (ap) return { debut: d0, fin: ap.fin, lignes: ap.lignes || [], totaux: ap.totaux || {}, reglages: reglages(), feries: ap.feries || [],
      approuvee: { le: ap.le, par: ap.par } };
    return Object.assign(_paieCalculee(d0, d1), { approuvee: null });
  };
const paieCsv = (debut, fin) => {
    const p = paie(debut, fin);
    const n = (x) => String(Number(x || 0).toFixed(2)).replace('.', ',');
    const t = ['Employé;Taux horaire;Heures régulières;Heures supplémentaires;Salaire;Jours fériés;Maladie payée;Ventes au comptoir;Commission %;Commissions;Vacances %;Vacances versées;Brut avant retenues'];
    p.lignes.forEach((l) => t.push([l.nom.replace(/;/g, ','), n(l.taux), n(l.heures), n(l.heuresSup), n(l.salaire), n(l.ferie), n(l.maladie), n(l.ventes), n(l.pct),
      n(l.commissions), n(l.vacancesPct), n(l.vacancesVersees), n(l.brut)].join(';')));
    t.push(['TOTAL', '', n(p.totaux.heures), n(p.totaux.heuresSup), '', n(p.totaux.ferie), n(p.totaux.maladie), '', '', n(p.totaux.commissions), '', n(p.totaux.vacances), n(p.totaux.brut)].join(';'));
    t.push('');
    t.push('Période du ' + p.debut + ' au ' + p.fin + (p.approuvee ? ' — approuvée le ' + String(p.approuvee.le || '').slice(0, 10) + ' par ' + (p.approuvee.par || '') : ' — NON approuvée') + '.');
    t.push('Heures supplémentaires au-delà de ' + p.reglages.seuilHS + ' h par semaine (dimanche à samedi), à ' + Math.round(p.reglages.tauxHS * 100) + ' %. Pause repas de '
      + p.reglages.pauseMin + ' min déduite après ' + p.reglages.pauseApresH + ' h.');
    t.push('Brut AVANT retenues (RRQ, AE, RQAP, impôts) : à saisir dans le logiciel de paie.');
    return '﻿' + t.join('\r\n');
  };
const _anomalies = (d0, d1, auj, pers) => {
    const R = reglages(); const out = []; const nom = (id) => (pers.find((p) => p.id === id) || {}).nom || '';
    const inclus = (id) => { const f = _fiche(id); return !f || f.inclus !== false; };
    const pts = _arr('pointages'), qs = _quarts(), cg = _conges();
    const maintenant = Date.now();
    pts.forEach((p) => {
      if (!p || !inclus(p.staffId)) return;
      const j = _jourLocal(p.entree);
      if (!p.sortie) {
        if (maintenant - Date.parse(p.entree) > 12 * 3600000) out.push({ type: 'sortie', staffId: p.staffId, nom: nom(p.staffId), date: j, pointageId: p.id, entree: _hmLocal(p.entree) });
        return;
      }
      if (j < d0 || j > d1) return;
      if (_duree(p) > 10) out.push({ type: 'long', staffId: p.staffId, nom: nom(p.staffId), date: j, pointageId: p.id, heures: _duree(p) });
      const q = qs.find((x) => x.staffId === p.staffId && x.date === j);
      if (!q) out.push({ type: 'sans_quart', staffId: p.staffId, nom: nom(p.staffId), date: j, pointageId: p.id });
      else {
        const ecart = Math.round((Date.parse(p.entree) - (_jour(j).getTime() + (parseInt(q.debut, 10) * 60 + parseInt(q.debut.slice(3), 10)) * 60000)) / 60000);
        if (ecart > Number(R.retardMin || 10)) out.push({ type: 'retard', staffId: p.staffId, nom: nom(p.staffId), date: j, pointageId: p.id, minutes: ecart, prevu: q.debut, entree: _hmLocal(p.entree) });
      }
    });
    // Un quart passé sans pointage ni congé : une absence à confirmer.
    qs.forEach((q) => {
      if (q.date < d0 || q.date > d1 || q.date >= auj || !inclus(q.staffId)) return;
      if (pts.some((p) => p.staffId === q.staffId && _jourLocal(p.entree) === q.date)) return;
      if (cg.some((c) => c.staffId === q.staffId && c.date === q.date)) return;
      out.push({ type: 'absent', staffId: q.staffId, nom: nom(q.staffId), date: q.date, quartId: q.id, prevu: q.debut + '–' + q.fin });
    });
    const ordre = { sortie: 0, long: 1, absent: 2, retard: 3, sans_quart: 4 };
    return out.sort((a, b) => (ordre[a.type] - ordre[b.type]) || String(b.date).localeCompare(String(a.date)));
  };
const _ouverture = (dateIso) => {
    let cfg = null; try { cfg = JSON.parse(localStorage.getItem('elg_hours') || 'null'); } catch (e) { cfg = null; }
    const d = _jour(dateIso); if (!d || !cfg || !Array.isArray(cfg.days) || cfg.days.length !== 7) return null;
    const x = cfg.days[(d.getDay() + 6) % 7] || {};   // la config commence le LUNDI
    if (x.closed || !/^\d{2}:\d{2}$/.test(String(x.open || '')) || !/^\d{2}:\d{2}$/.test(String(x.close || ''))) return { ferme: true };
    return { ferme: false, debut: x.open, fin: x.close };
  };
const _min = (hm) => parseInt(hm, 10) * 60 + parseInt(String(hm).slice(3), 10);
const _hm = (m) => _pad(Math.floor(m / 60)) + ':' + _pad(m % 60);
const couverture = (dateIso) => {
    const o = _ouverture(dateIso); if (!o) return { connue: false, trous: [] };
    if (o.ferme) return { connue: true, ferme: true, trous: [] };
    const cg = _conges().filter((c) => c.date === dateIso).map((c) => c.staffId);
    const iv = _quarts().filter((q) => q.date === dateIso && cg.indexOf(q.staffId) < 0).map((q) => [_min(q.debut), _min(q.fin)]).sort((a, b) => a[0] - b[0]);
    const trous = []; let cur = _min(o.debut); const fin = _min(o.fin);
    iv.forEach(([a, b]) => { if (a > cur && a - cur >= 30) trous.push({ debut: _hm(cur), fin: _hm(Math.min(a, fin)) }); cur = Math.max(cur, b); });
    if (fin > cur && fin - cur >= 30) trous.push({ debut: _hm(cur), fin: _hm(fin) });
    return { connue: true, ferme: false, debut: o.debut, fin: o.fin, trous: trous.filter((t) => _min(t.fin) > _min(t.debut)) };
  };
const donnees = (semaineIso, periodeIso) => {
    const R = reglages();
    const auj = _iso(new Date());
    const pers0 = _personnel();
    const pts = _arr('pointages');
    const pers = pers0.map((s) => {
      const f = _fiche(s.id) || { id: s.id, taux: 0, commission: 0, inclus: true };
      const an = auj.slice(0, 4);
      return Object.assign(s, { fiche: Object.assign({}, f, { tauxHist: _hist(f) }), taux: tauxAu(f, auj),
        tauxProchain: _hist(f).find((x) => x.des > auj) || null,
        ans: _ans(f, auj), mois: _mois(f, auj) === 999 ? null : _mois(f, auj), vacancesPct: vacancesPct(f, auj),
        dateSixPct: f.embauche ? _plusIso(f.embauche, 0).replace(/^\d{4}/, String(Number(String(f.embauche).slice(0, 4)) + 3)) : '',
        vacancesSolde: R.vacancesMode === 'accumule' ? _soldeVacances(s.id, '9999-12-31') : 0,
        maladiePayees: _conges().filter((c) => c.staffId === s.id && c.motif === 'maladie' && c.paye && c.date.slice(0, 4) === an).length,
        sousMinimum: f.inclus !== false && Number(R.salaireMin) > 0 && tauxAu(f, auj) > 0 && tauxAu(f, auj) < Number(R.salaireMin) });
    });
    const lundi0 = _jour(semaineIso) || new Date();
    const dim = _plus(lundi0, -lundi0.getDay());
    const jours = []; for (let i = 0; i < 7; i++) jours.push(_iso(_plus(dim, i)));
    const per = periode(periodeIso || auj);
    const ptsPer = pts.filter((p) => p && (() => { const j = _jourLocal(p.entree); return (j >= per.debut && j <= per.fin) || !p.sortie; })())
      .sort((a, b) => String(b.entree).localeCompare(String(a.entree)))
      .map((p) => Object.assign({}, p, { jour: _jourLocal(p.entree), heures: _duree(p), payees: _payees(p, R) }));
    const ptsSem = pts.filter((p) => p && jours.indexOf(_jourLocal(p.entree)) >= 0)
      .map((p) => Object.assign({}, p, { jour: _jourLocal(p.entree), de: _hmLocal(p.entree), a: p.sortie ? _hmLocal(p.sortie) : '', heures: _duree(p) }));
    const enPoste = pts.filter((p) => p && !p.sortie).map((p) => ({ staffId: p.staffId, depuis: p.entree, id: p.id }));
    const ap = _approuvee(per.debut);
    const anom = _anomalies(per.debut, per.fin, auj, pers0);
    // Le brut de la période en cours (pour la tuile « Paie en cours »).
    let brut = 0; try { brut = paie(per.debut, per.fin).totaux.brut || 0; } catch (e) { brut = 0; }
    const prochainsFeries = _feriesEntre(auj, _plusIso(auj, 60), R);
    return { ok: true, peutModifier: _gere(), moi: (_moi() || {}).id || '', reglages: R, personnel: pers,
      semaine: jours, horaires: _quarts().filter((h) => jours.indexOf(h.date) >= 0), conges: _conges().filter((c) => jours.indexOf(c.date) >= 0),
      pointagesSemaine: ptsSem, couvertures: jours.reduce((o, j) => { o[j] = couverture(j); return o; }, {}),
      feriesSemaine: _feriesEntre(jours[0], jours[6], R), publication: _publication(jours[0]),
      periode: Object.assign({}, per, { approuvee: ap ? { le: ap.le, par: ap.par } : null }), pointages: ptsPer, enPoste,
      anomalies: anom, brutPeriode: brut, prochainsFeries,
      demandes: _demandes().filter((d) => d.statut === 'attente').sort((a, b) => String(a.debut).localeCompare(String(b.debut)))
        .map((d) => Object.assign({}, d, { nom: (pers0.find((p) => p.id === d.staffId) || {}).nom || '' })),
      // (2026-11-28) Les comptes qui ne sont PAS employés : ce que propose « Ajouter un employé ».
      autresComptes: _gere() ? _tousComptes().filter((s) => !estEmploye(s.id)) : [],
      historique: _periodes().filter((p) => p.statut === 'approuvee').sort((a, b) => String(b.debut).localeCompare(String(a.debut))).slice(0, 26)
        .map((p) => ({ debut: p.debut, fin: p.fin, le: p.le, par: p.par, brut: (p.totaux || {}).brut || 0, personnes: (p.lignes || []).length })),
      aujourdhui: auj };
  };
const _date = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) && _jour(s);
const ficheEcrire = async (s) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    const id = String((s && s.id) || '');
    if (!_personnel().some((p) => p.id === id)) return { ok: false, motif: 'introuvable' };
    const avant = _fiche(id) || {};
    const com = _r2(s.commission);
    if (!(com >= 0 && com <= 50)) return { ok: false, motif: 'commission' };
    const inclus = s.inclus !== false;
    let hist = _hist(avant);
    // Le taux saisi sur la fiche : sans date d'effet, il REMPLACE le taux en vigueur aujourd'hui (correction).
    if (s.taux !== undefined && s.taux !== '') {
      const taux = _r2(s.taux);
      if (!(taux >= 0 && taux <= 500)) return { ok: false, motif: 'taux' };
      const R = reglages();
      if (inclus && taux > 0 && Number(R.salaireMin) > 0 && taux < Number(R.salaireMin)) return { ok: false, motif: 'sous_minimum', minimum: R.salaireMin };
      const auj = _iso(new Date());
      const enV = hist.filter((x) => x.des <= auj).pop();
      if (!Array.isArray(avant.tauxHist) || !avant.tauxHist.length) hist = [{ taux, des: _date(s.embauche) ? s.embauche : '2000-01-01' }];
      else if (enV) enV.taux = taux; else hist.unshift({ taux, des: '2000-01-01' });
    }
    const e = { id, taux: tauxAu({ tauxHist: hist }, _iso(new Date())), tauxHist: hist, commission: com, inclus,
      embauche: _date(s.embauche) ? s.embauche : '', poste: String(s.poste || '').slice(0, 60),
      emploi: ['plein', 'partiel'].indexOf(s.emploi) >= 0 ? s.emploi : '', urgence: String(s.urgence || '').slice(0, 120),
      note: String(s.note || '').slice(0, 300), maj: new Date().toISOString(),
      // (2026-11-23, portail RH) Les vacances de la personne : heures par jour, et jours par année (vide = le minimum de la loi selon l'ancienneté).
      heuresJour: (Number(s.heuresJour) > 0 && Number(s.heuresJour) <= 12) ? _r2(s.heuresJour) : 8,
      vacancesJours: (s.vacancesJours === '' || s.vacancesJours == null || isNaN(Number(s.vacancesJours))) ? null : Math.max(0, Math.min(60, Number(s.vacancesJours))) };
    if (e.vacancesJours === null) delete e.vacancesJours;
    // (2026-11-28) La fiche est réécrite entière : son état d'employé (et donc l'accès au portail RH) la suit.
    if ('employe' in avant) e.employe = avant.employe;
    // (2026-11-24, étape 2c) Ses avantages sociaux : des id du catalogue (absent du formulaire = gardés).
    const cat = (reglages().avantages || []).map((a) => a.id);
    e.avantages = Array.isArray(s.avantages) ? s.avantages.map(String).filter((x, i, l) => cat.indexOf(x) >= 0 && l.indexOf(x) === i)
      : (Array.isArray(avant.avantages) ? avant.avantages : []);
    return (await _poser('fiches', e)) ? { ok: true, id } : _refus();
  };
const employeAjouter = async (id, nouveau) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    id = String(id || '');
    if (!id || /^(_|per_|pub_)/.test(id)) return { ok: false, motif: 'introuvable' };
    if (!nouveau && !_tousComptes().some((p) => p.id === id)) return { ok: false, motif: 'introuvable' };
    const e = Object.assign({ id, taux: 0, commission: 0, inclus: true }, _fiche(id) || {}, { employe: true, maj: new Date().toISOString() });
    return (await _poser('fiches', e)) ? { ok: true, id } : _refus();
  };
const employeRetirer = async (id) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    id = String(id || '');
    const f = _fiche(id);
    if (!f || /^(_|per_|pub_)/.test(id)) return { ok: false, motif: 'introuvable' };
    return (await _poser('fiches', Object.assign({}, f, { employe: false, maj: new Date().toISOString() }))) ? { ok: true, id } : _refus();
  };
const tauxEcrire = async (s) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    const id = String((s && s.staffId) || '');
    if (!_personnel().some((p) => p.id === id)) return { ok: false, motif: 'introuvable' };
    const taux = _r2(s.taux); if (!(taux > 0 && taux <= 500)) return { ok: false, motif: 'taux' };
    if (!_date(s.des)) return { ok: false, motif: 'date' };
    const R = reglages();
    if (Number(R.salaireMin) > 0 && taux < Number(R.salaireMin)) return { ok: false, motif: 'sous_minimum', minimum: R.salaireMin };
    const v = _verrou(s.des); if (v) return v;
    const avant = _fiche(id) || { id, commission: 0, inclus: true };
    const hist = _hist(avant).filter((x) => x.des !== s.des); hist.push({ taux, des: s.des });
    hist.sort((a, b) => a.des.localeCompare(b.des));
    const e = Object.assign({}, avant, { id, tauxHist: hist, taux: tauxAu({ tauxHist: hist }, _iso(new Date())), maj: new Date().toISOString() });
    return (await _poser('fiches', e)) ? { ok: true } : _refus();
  };
const reglagesEcrire = async (s) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    const A = reglages();
    const hm = (x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x || ''));
    const mod = Array.isArray(s.modeles) ? s.modeles.filter((m) => m && hm(m.debut) && hm(m.fin) && m.fin > m.debut).slice(0, 12)
      .map((m, i) => ({ id: String(m.id || ('m' + (i + 1))).slice(0, 20), nom: String(m.nom || '').slice(0, 30) || (m.debut + '–' + m.fin), debut: m.debut, fin: m.fin })) : A.modeles;
    const v = { periodeJours: [7, 14].indexOf(Number(s.periodeJours ?? A.periodeJours)) >= 0 ? Number(s.periodeJours ?? A.periodeJours) : 14,
      debutRef: _jour(s.debutRef) ? String(s.debutRef) : A.debutRef,
      seuilHS: Math.min(60, Math.max(30, Number(s.seuilHS ?? A.seuilHS) || 40)), tauxHS: Math.min(3, Math.max(1, Number(s.tauxHS ?? A.tauxHS) || 1.5)),
      vacancesMode: (s.vacancesMode ?? A.vacancesMode) === 'accumule' ? 'accumule' : 'paie',
      salaireMin: Math.min(100, Math.max(0, _r2(s.salaireMin ?? A.salaireMin))),
      pauseAuto: (s.pauseAuto ?? A.pauseAuto) !== false, pauseApresH: Math.min(12, Math.max(3, Number(s.pauseApresH ?? A.pauseApresH) || 5)),
      pauseMin: Math.min(90, Math.max(0, Number(s.pauseMin ?? A.pauseMin) || 0)),
      paques: (s.paques ?? A.paques) === 'lundi' ? 'lundi' : 'vendredi', retardMin: Math.min(120, Math.max(1, Number(s.retardMin ?? A.retardMin) || 10)),
      modeles: mod,
      // Les paliers de vacances : dès N années de service, J jours (10 au plus, un par nombre d'années).
      vacPaliers: (Array.isArray(s.vacPaliers) ? s.vacPaliers : (A.vacPaliers || []))
        .map((p) => ({ ans: Math.round(Number(p && p.ans)), jours: Math.round(Number(p && p.jours) * 2) / 2 }))
        .filter((p) => p.ans >= 0 && p.ans <= 50 && p.jours > 0 && p.jours <= 60)
        .filter((p, i, l) => l.findIndex((q) => q.ans === p.ans) === i).sort((a, b) => a.ans - b.ans).slice(0, 10),
      // Le catalogue des avantages sociaux (20 au plus). Montant par paie (0 à 5 000 $) ou % du salaire (0 à 30).
      avantages: (Array.isArray(s.avantages) ? s.avantages : (A.avantages || [])).slice(0, 20).map((a, i) => {
        const pct = a && a.calcul === 'pct', b = (x) => Math.min(pct ? 30 : 5000, Math.max(0, _r2(x)));
        return { id: String((a && a.id) || ('av' + Date.now().toString(36) + i)).replace(/[^\w-]/g, '').slice(0, 24),
          nom: String((a && a.nom) || '').trim().slice(0, 60), type: AV_TYPES.indexOf(a && a.type) >= 0 ? a.type : 'autre',
          calcul: pct ? 'pct' : 'montant', employeur: b(a && a.employeur), employe: b(a && a.employe),
          imposableFed: !!(a && a.imposableFed), imposableQc: !!(a && a.imposableQc) };
      }).filter((a) => a.nom && a.id) };
    return (await _poser('fiches', { id: '_reglages', valeur: v })) ? { ok: true, reglages: v } : _refus();
  };
const _hmOk = (x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x || ''));
const horaireEcrire = async (s) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    if (!_personnel().some((p) => p.id === s.staffId)) return { ok: false, motif: 'introuvable' };
    if (!_date(s.date)) return { ok: false, motif: 'date' };
    if (!_hmOk(s.debut) || !_hmOk(s.fin) || s.fin <= s.debut) return { ok: false, motif: 'heures' };
    const avant = s.id ? _quarts().find((h) => h.id === s.id) : null;
    const v = _verrou(s.date, avant && avant.date); if (v) return v;
    if (_conges().some((c) => c.staffId === s.staffId && c.date === s.date)) return { ok: false, motif: 'en_conge' };
    // Deux quarts qui se chevauchent pour la même personne : refusé.
    if (_quarts().some((h) => h.id !== s.id && h.staffId === s.staffId && h.date === s.date && h.debut < s.fin && s.debut < h.fin)) return { ok: false, motif: 'chevauchement' };
    const e = { id: s.id || _id('qt'), staffId: s.staffId, date: s.date, debut: s.debut, fin: s.fin, note: String(s.note || '').slice(0, 120) };
    return (await _poser('horaires', e)) ? { ok: true, id: e.id } : _refus();
  };
const horaireSupprimer = async (id) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    const h = _arr('horaires').find((x) => x && x.id === id);
    if (h) { const v = _verrou(h.date); if (v) return v; }
    return (await _oter('horaires', String(id || ''))) ? { ok: true } : _refus();
  };
const horairesCopier = async (dimancheIso) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    const d = _jour(dimancheIso); if (!d) return { ok: false, motif: 'date' };
    const avant = []; for (let i = -7; i < 0; i++) avant.push(_iso(_plus(d, i)));
    const src = _quarts().filter((h) => avant.indexOf(h.date) >= 0);
    let n = 0;
    for (const h of src) {
      const date = _iso(_plus(_jour(h.date), 7));
      if (_approuvee(date)) continue;
      if (_quarts().some((x) => x.staffId === h.staffId && x.date === date && x.debut < h.fin && h.debut < x.fin)) continue;
      if (_conges().some((c) => c.staffId === h.staffId && c.date === date)) continue;
      if (await _poser('horaires', { id: _id('qt'), staffId: h.staffId, date, debut: h.debut, fin: h.fin, note: h.note || '' })) n++;
    }
    return { ok: true, copies: n };
  };
const congeEcrire = async (s) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    if (!_personnel().some((p) => p.id === s.staffId)) return { ok: false, motif: 'introuvable' };
    if (!_date(s.debut) || !_date(s.fin || s.debut)) return { ok: false, motif: 'date' };
    const fin = s.fin || s.debut;
    if (fin < s.debut || (_jour(fin) - _jour(s.debut)) / 86400000 > 60) return { ok: false, motif: 'duree' };
    if (MOTIFS.indexOf(s.motif) < 0) return { ok: false, motif: 'motif' };
    const jours = []; for (let d = s.debut; d <= fin; d = _plusIso(d, 1)) jours.push(d);
    const v = _verrou(...jours); if (v) return v;
    let paye = false;
    if (s.motif === 'maladie' && s.paye) {
      const f = _fiche(s.staffId) || {};
      if (_mois(f, s.debut) < 3) return { ok: false, motif: 'maladie_service' };
      const an = s.debut.slice(0, 4);
      const deja = _conges().filter((c) => c.staffId === s.staffId && c.motif === 'maladie' && c.paye && c.date.slice(0, 4) === an && jours.indexOf(c.date) < 0).length;
      if (deja + jours.length > 2) return { ok: false, motif: 'maladie_max', deja };
      paye = true;
    }
    for (const j of jours) {
      const exist = _conges().find((c) => c.staffId === s.staffId && c.date === j);
      const e = { id: exist ? exist.id : _id('cg'), staffId: s.staffId, date: j, type: 'conge', motif: s.motif, paye, note: String(s.note || '').slice(0, 120) };
      if (!(await _poser('horaires', e))) return _refus();
      for (const q of _quarts().filter((h) => h.staffId === s.staffId && h.date === j)) await _oter('horaires', q.id);
    }
    return { ok: true, jours: jours.length };
  };
const congeSupprimer = async (id) => horaireSupprimer(id);
const pointageEcrire = async (s) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    if (!_personnel().some((p) => p.id === s.staffId)) return { ok: false, motif: 'introuvable' };
    const a = Date.parse(s.entree), b = s.sortie ? Date.parse(s.sortie) : 0;
    if (!(a > 0)) return { ok: false, motif: 'entree' };
    if (s.sortie && !(b > a)) return { ok: false, motif: 'sortie' };
    if (b && b - a > 16 * 3600000) return { ok: false, motif: 'trop_long' };
    const avant = s.id ? (_arr('pointages').find((p) => p.id === s.id) || null) : null;
    const v = _verrou(_jourLocal(new Date(a).toISOString()), avant && _jourLocal(avant.entree)); if (v) return v;
    const e = { id: s.id || _id('pt'), staffId: s.staffId, entree: new Date(a).toISOString(), sortie: b ? new Date(b).toISOString() : null,
      source: avant ? (avant.source || 'caisse') : 'saisie', note: String(s.note || '').slice(0, 200), sansPause: !!s.sansPause,
      corrigePar: _nomMoi(), corrigeLe: new Date().toISOString() };
    return (await _poser('pointages', e)) ? { ok: true, id: e.id } : _refus();
  };
const pointageSupprimer = async (id) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    const p = _arr('pointages').find((x) => x && x.id === id);
    if (p) { const v = _verrou(_jourLocal(p.entree)); if (v) return v; }
    return (await _oter('pointages', String(id || ''))) ? { ok: true } : _refus();
  };
const _empreinte = (staffId, jours) => _arr('horaires').filter((h) => h && h.type !== 'demande' && h.staffId === staffId && jours.indexOf(h.date) >= 0)
    .map((h) => [h.date, h.type || 'q', h.debut || '', h.fin || '', h.motif || '', h.note || ''].join('|')).sort().join(';');
const _jours7 = (dim) => { const l = []; for (let i = 0; i < 7; i++) l.push(_plusIso(dim, i)); return l; };
const _publication = (dim) => {
    const p = _fiche('pub_' + dim); const jours = _jours7(dim);
    const avec = _personnel().filter((s) => { const f = _fiche(s.id); return (!f || f.inclus !== false) && s.actif; })
      .filter((s) => _empreinte(s.id, jours) !== '' || (p && p.empreintes && s.id in p.empreintes));
    if (!p) return { publiee: false, aPublier: avec.map((s) => s.id) };
    const changes = avec.filter((s) => (p.empreintes || {})[s.id] !== _empreinte(s.id, jours)).map((s) => s.id);
    return { publiee: true, le: p.le, par: p.par, changes };
  };
const publierHoraire = async (dim, seuls) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    if (!_date(dim) || _jour(dim).getDay() !== 0) return { ok: false, motif: 'date' };
    if (typeof TursoDB === 'undefined' || !TursoDB.empHorairePublier) return { ok: false, motif: 'indisponible' };
    const avant = _fiche('pub_' + dim);
    let r;
    try { r = await TursoDB.empHorairePublier(dim, Array.isArray(seuls) ? seuls : [], !!avant); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    if (!r || !r.ok) return { ok: false, motif: (r && r.motif) || 'echec' };
    const jours = _jours7(dim);
    const emp = Object.assign({}, (avant && avant.empreintes) || {});
    (r.envois || []).forEach((x) => { if (x.ok) emp[x.staffId] = _empreinte(x.staffId, jours); });
    const vieilles = _arr('fiches').filter((f) => f && /^pub_/.test(String(f.id)) && f.id < 'pub_' + _plusIso(dim, -84));
    for (const v of vieilles) await _oter('fiches', v.id);
    await _poser('fiches', { id: 'pub_' + dim, semaine: dim, le: new Date().toISOString(), par: _nomMoi(), empreintes: emp });
    return { ok: true, envois: r.envois || [] };
  };
const demandeEcrire = async (s) => {
    const moi = _moi(); if (!moi) return { ok: false, motif: 'session' };
    if (!_date(s.debut) || !_date(s.fin || s.debut)) return { ok: false, motif: 'date' };
    const fin = s.fin || s.debut;
    if (fin < s.debut || (_jour(fin) - _jour(s.debut)) / 86400000 > 60) return { ok: false, motif: 'duree' };
    if (s.debut < _iso(new Date())) return { ok: false, motif: 'passe' };
    if (MOTIFS.indexOf(s.motif) < 0) return { ok: false, motif: 'motif' };
    const e = { id: _id('dm'), type: 'demande', staffId: moi.id, debut: s.debut, fin, motif: s.motif, note: String(s.note || '').slice(0, 200),
      statut: 'attente', le: new Date().toISOString() };
    return (await _poser('horaires', e)) ? { ok: true, id: e.id } : _refus();
  };
const demandeAnnuler = async (id) => {
    const moi = _moi(); if (!moi) return { ok: false, motif: 'session' };
    const d = _demandes().find((x) => x.id === id);
    if (!d || d.staffId !== moi.id || d.statut !== 'attente') return { ok: false, motif: 'introuvable' };
    return (await _oter('horaires', id)) ? { ok: true } : _refus();
  };
const mesDemandes = () => {
    const moi = _moi(); if (!moi) return { ok: false, motif: 'session' };
    const limite = new Date(Date.now() - 60 * 86400000).toISOString();
    return { ok: true, demandes: _demandes().filter((d) => d.staffId === moi.id && (d.statut === 'attente' || String(d.traiteLe || d.le) >= limite))
      .sort((a, b) => String(b.le).localeCompare(String(a.le))).slice(0, 8) };
  };
const demandeTraiter = async (id, accepter, raison) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    const d = _demandes().find((x) => x.id === id);
    if (!d) return { ok: false, motif: 'introuvable' };
    if (d.statut !== 'attente') return { ok: false, motif: 'deja' };
    if (accepter) {
      const r = await congeEcrire({ staffId: d.staffId, debut: d.debut, fin: d.fin, motif: d.motif, paye: false, note: d.note || 'Demande acceptée' });
      if (!r.ok) return r;
    }
    const e = Object.assign({}, d, { statut: accepter ? 'acceptee' : 'refusee', traitePar: _nomMoi(), traiteLe: new Date().toISOString(),
      raison: accepter ? '' : String(raison || '').slice(0, 200) });
    return (await _poser('horaires', e)) ? { ok: true } : _refus();
  };
const approuver = async (debut) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    const per = periode(debut);
    if (per.debut !== debut) return { ok: false, motif: 'date' };
    if (per.fin >= _iso(new Date())) return { ok: false, motif: 'pas_finie' };
    if (_approuvee(per.debut)) return { ok: false, motif: 'deja' };
    const ouverts = _arr('pointages').some((p) => p && !p.sortie && _jourLocal(p.entree) <= per.fin);
    if (ouverts) return { ok: false, motif: 'pointage_ouvert' };
    const calc = _paieCalculee(per.debut, per.fin);
    const id = 'per_' + per.debut;
    const avant = _fiche(id) || {};
    const e = { id, debut: per.debut, fin: per.fin, statut: 'approuvee', le: new Date().toISOString(), par: _nomMoi(),
      vacancesMode: calc.reglages.vacancesMode, lignes: calc.lignes, totaux: calc.totaux, feries: calc.feries,
      journal: (avant.journal || []).concat([{ le: new Date().toISOString(), par: _nomMoi(), quoi: 'approuvée' }]).slice(-20) };
    return (await _poser('fiches', e)) ? { ok: true } : _refus();
  };
const rouvrir = async (debut, raison) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    const p = _fiche('per_' + String(debut || ''));
    if (!p || p.statut !== 'approuvee') return { ok: false, motif: 'introuvable' };
    const e = Object.assign({}, p, { statut: 'rouverte',
      journal: (p.journal || []).concat([{ le: new Date().toISOString(), par: _nomMoi(), quoi: 'rouverte : ' + String(raison || '').slice(0, 120) }]).slice(-20) });
    return (await _poser('fiches', e)) ? { ok: true } : _refus();
  };
const monEtat = () => {
    const moi = _moi(); if (!moi) return { ok: false, motif: 'session' };
    const ouvert = _arr('pointages').find((p) => p && p.staffId === moi.id && !p.sortie) || null;
    return { ok: true, nom: ((moi.firstName || '') + ' ' + (moi.lastName || '')).trim(), enPoste: !!ouvert, depuis: ouvert ? ouvert.entree : '' };
  };
const pointer = async () => {
    const moi = _moi(); if (!moi) return { ok: false, motif: 'session' };
    const ouvert = _arr('pointages').find((p) => p && p.staffId === moi.id && !p.sortie) || null;
    const now = new Date().toISOString();
    if (ouvert) {
      const e = Object.assign({}, ouvert, { sortie: now });
      // Un oubli de la veille : plus de 16 h ouvert, la sortie n'est PAS posée seule — elle se corrige à la main.
      if (Date.parse(now) - Date.parse(ouvert.entree) > 16 * 3600000) return { ok: false, motif: 'oubli', depuis: ouvert.entree };
      return (await _poser('pointages', e)) ? { ok: true, enPoste: false, heures: _duree(e) } : _refus();
    }
    const e = { id: _id('pt'), staffId: moi.id, entree: now, sortie: null, source: 'caisse', note: '' };
    return (await _poser('pointages', e)) ? { ok: true, enPoste: true, depuis: now } : _refus();
  };
return { donnees, paie, paieCsv, periode, ficheEcrire, tauxEcrire, reglagesEcrire, employeAjouter, employeRetirer, publierHoraire, demandeEcrire, demandeAnnuler, mesDemandes, demandeTraiter, horaireEcrire, horaireSupprimer, horairesCopier, congeEcrire, congeSupprimer, pointageEcrire, pointageSupprimer, approuver, rouvrir, monEtat, pointer };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _empGarde = (gestion) => {
    if (!_session()) return _non('session');
    if (typeof Employes === 'undefined') return _non('indisponible');
    if (gestion && !_droit('staff:edit')) return _non('droit');
    return null;
  };
const _empAppel = async (fn) => {
    const g = _empGarde(true); if (g) return g;
    let r;
    try { r = await fn(); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    return (r && r.ok) ? r : _non((r && r.motif) || 'echec');
  };
const employesDonnees = (semaine, periode) => { const g = _empGarde(true); if (g) return g; return Employes.donnees(semaine, periode); };
const employesPaie = (debut, fin) => {
    const g = _empGarde(true); if (g) return g;
    return Object.assign({ ok: true }, Employes.paie(debut, fin));
  };
const employesPaieCsv = (debut, fin) => { const g = _empGarde(true); if (g) return g; return { ok: true, csv: Employes.paieCsv(debut, fin) }; };
const employesPeriode = (date, decalage) => { const g = _empGarde(true); if (g) return g; return Object.assign({ ok: true }, Employes.periode(date, decalage)); };
const employesFiche = (s) => _empAppel(() => Employes.ficheEcrire(s || {}));
const employesAjouter = (id) => _empAppel(() => Employes.employeAjouter(id));
const employesRetirer = (id) => _empAppel(() => Employes.employeRetirer(id));
const employesReglages = (s) => _empAppel(() => Employes.reglagesEcrire(s || {}));
const employesQuart = (s) => _empAppel(() => Employes.horaireEcrire(s || {}));
const employesQuartSupprimer = (id) => _empAppel(() => Employes.horaireSupprimer(id));
const employesCopierSemaine = (d) => _empAppel(() => Employes.horairesCopier(d));
const employesPointage = (s) => _empAppel(() => Employes.pointageEcrire(s || {}));
const employesPointageSupprimer = (id) => _empAppel(() => Employes.pointageSupprimer(id));
const employesTaux = (s) => _empAppel(() => Employes.tauxEcrire(s || {}));
const employesConge = (s) => _empAppel(() => Employes.congeEcrire(s || {}));
const employesCongeSupprimer = (id) => _empAppel(() => Employes.congeSupprimer(id));
const employesApprouver = (debut) => _empAppel(() => Employes.approuver(String(debut || '')));
const employesRouvrir = (debut, raison) => _empAppel(() => Employes.rouvrir(String(debut || ''), raison));
const employesPublier = (dim, seuls) => _empAppel(() => Employes.publierHoraire(String(dim || ''), seuls));
const _empSoi = async (fn) => {
    const g = _empGarde(false); if (g) return g;
    let r; try { r = await fn(); } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    return (r && r.ok) ? r : _non((r && r.motif) || 'echec');
  };
const employesDemander = (s) => _empSoi(() => Employes.demandeEcrire(s || {}));
const employesDemandeAnnuler = (id) => _empSoi(() => Employes.demandeAnnuler(String(id || '')));
const employesMesDemandes = () => { const g = _empGarde(false); if (g) return g; return Employes.mesDemandes(); };
const employesDemandeTraiter = (id, accepter, raison) => _empAppel(() => Employes.demandeTraiter(String(id || ''), !!accepter, raison));
const _rhAppel = async (action, params) => {
    const g = _empGarde(true); if (g) return g;
    if (typeof TursoDB === 'undefined' || !TursoDB.rh) return _non('indisponible');
    try { const r = await TursoDB.rh(action, params || {}); return (r && typeof r === 'object') ? r : _non('echec'); }
    catch (e) { return { ok: false, motif: /403|droit/.test(String((e && e.message) || e)) ? 'droit' : 'echec' }; }
  };
const employesPolitiques = () => _rhAppel('pol_liste');
const employesPolitiqueEcrire = (p) => _rhAppel('pol_ecrire', { politique: p || {} });
const employesPolitiqueRetirer = (id) => _rhAppel('pol_retirer', { id: String(id || '') });
const employesDossier = (staffId) => _rhAppel('dossier_lire', { staffId: String(staffId || '') });
const employesDossierEcrire = (staffId, d) => _rhAppel('dossier_ecrire', { staffId: String(staffId || ''), dossier: (d && typeof d === 'object') ? d : {} });
const employesDossierReveler = (staffId, champ, code) => _rhAppel('dossier_reveler', { staffId: String(staffId || ''), champ: champ === 'banque' ? 'banque' : 'nas', code: String(code || '') });
const employesDocs = (staffId) => _rhAppel('doc_liste', { staffId: String(staffId || '') });
const employesDocTeleverser = (o) => _rhAppel('doc_televerser', Object.assign({}, (o && typeof o === 'object') ? o : {}));
const employesDocOuvrir = (id) => _rhAppel('doc_ouvrir', { id: String(id || '') });
const employesDocJournal = (id) => _rhAppel('doc_journal', { id: String(id || '') });
const employesDocRetirer = (id, remettre) => _rhAppel('doc_retirer', { id: String(id || ''), remettre: !!remettre });
const employesFeuillets = (annee) => _rhAppel('feuillets_suivi', { annee: String(annee || '') });
const employesMonEtat = () => { const g = _empGarde(false); if (g) return g; return Employes.monEtat(); };
const employesPointer = async () => {
    const g = _empGarde(false); if (g) return g;
    try { return await Employes.pointer(); } catch (e) { return _non('echec'); }
  };
return { employesDonnees, employesPaie, employesPaieCsv, employesPeriode, employesFiche, employesAjouter, employesRetirer, employesReglages, employesQuart, employesQuartSupprimer, employesCopierSemaine, employesPointage, employesPointageSupprimer, employesTaux, employesConge, employesCongeSupprimer, employesApprouver, employesRouvrir, employesPublier, employesDemander, employesDemandeAnnuler, employesMesDemandes, employesDemandeTraiter, employesPolitiques, employesPolitiqueEcrire, employesPolitiqueRetirer, employesDossier, employesDossierEcrire, employesDossierReveler, employesDocs, employesDocTeleverser, employesDocOuvrir, employesDocJournal, employesDocRetirer, employesFeuillets, employesMonEtat, employesPointer };
})();
return { Staff, Employes, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["analytics:view","billing:add","billing:edit","billing:view","blacklist","blacklist:add","blacklist:view","chat","chat:edit","chat:view","collections","collections:view","compta:edit","compta:view","customers","customers:edit","customers:view","dashboard:view","expenses:add","expenses:delete","expenses:edit","expenses:view","giftcards","giftcards:view","impot:edit","impot:view","inventory","inventory:edit","inventory:view","liquidation","liquidation:add","liquidation:edit","liquidation:view","loyalty","loyalty:edit","loyalty:view","newsletter:add","newsletter:edit","newsletter:view","orders","orders:edit","orders:view","pages","pages:edit","pages:view","payments:view","photos","photos:view","products","products:edit","products:view","promotions","recommendations","recommendations:edit","recommendations:view","refunds:add","refunds:view","reviews","reviews:edit","reviews:view","shipping","shipping:edit","shipping:view","sociaux","staff:edit","suppliers","suppliers:add","suppliers:edit","suppliers:view"] };
};
