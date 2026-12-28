'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/profil.js) depuis staff.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Toast, window, fetch, navigator, Date, Math, Intl, console } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const staffMfa             = (mode, params) => call('staff_mfa', Object.assign({ mode }, params || {}));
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
const staffPwCheck = async (password) => {
    try { const r = await call('staff_pw_check', { password }); return !!(r && r.ok); }
    catch { return false; }
  };
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, staffUpsert, staffPwCheck, staffMfa });
})();
const DB = env.db;
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Staff = (() => {
const _fetchIP = env._fetchIP;
const STAFF_KEY    = 'elg_staff_users';
const SESSION_KEY  = 'elg_staff_session';
const LOGS_KEY     = 'elg_audit_logs';
const PENDING_TOKEN_KEY       = 'elg_staff_pending_token';
const _getPendingToken   = () => sessionStorage.getItem(PENDING_TOKEN_KEY);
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
let _dernierEnvoiLog = null;
const addLog = async (type, action, extra = {}) => {
    const ipInfo = await _fetchIP();
    const sess   = getSession();
    const entry  = {
      id:     'log_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      ts:     new Date().toISOString(),
      type,
      staffId: extra.staffId || sess?.id || null,
      email:   extra.email   || sess?.email || '—',
      ip:      ipInfo.ip,
      country: ipInfo.country,
      cc:      ipInfo.cc,
      city:    ipInfo.city,
      ua:      navigator.userAgent.slice(0, 200),
      action,
      section: extra.section || null,
    };
    // Ajout côté SERVEUR (lecture-fusion-écriture) : le poste qui journalise
    // n'a pas forcément la liste complète en cache — la réenregistrer en bloc
    // effacerait l'historique d'audit des autres postes.
    //
    // ⚠ SAUF AVANT L'AUTHENTIFICATION. Sans session (mot de passe refusé, compte
    // inconnu), le proxy REFUSE cette écriture — et il a raison : autrement,
    // n'importe qui pourrait forger ou noyer des entrées d'audit. Tenter quand
    // même déclenchait l'alarme « Sauvegarde infonuagique échouée (liste :
    // audit_logs) », qui fait craindre une perte de données alors qu'il n'y a
    // rien à perdre (signalé le 2026-07-29 après un simple mot de passe raté).
    // Ces événements sont journalisés par le SERVEUR, avec la vraie adresse IP —
    // voir audit_append_server dans turso-proxy.php. On garde uniquement le
    // miroir local ici, pour l'affichage immédiat.
    if (getSession()?.token || _getPendingToken()) {
      _dernierEnvoiLog = Promise.resolve(TursoDB.configListUpsert('audit_logs', entry, 'prepend')).catch(() => {});
    }
    const logs = getLogs();
    logs.unshift(entry);
    saveLogs(logs.slice(0, 5000));
  };
const cleDisponible = () => {
    try { return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create); } catch (e) { return false; }
  };
const _cleAppel = async (mode, params) => {
    try { return await TursoDB.staffMfa(mode, params || {}); }
    catch (e) { return { ok: false, motif: (e && e.status === 401) ? 'session' : (e && e.status === 403 ? 'refus' : 'reseau') }; }
  };
const _clesDe = (u) => (u && Array.isArray(u.mfaClesResume)) ? u.mfaClesResume : [];
const _coquille = () => { try { return (typeof window !== 'undefined' && window.sandrizaDesktop) || null; } catch (e) { return null; } };
const _CLE_POSTE_IDS = 'elg_staff_cle_poste_ids';
const _clePosteIds = () => { try { const a = JSON.parse(localStorage.getItem(_CLE_POSTE_IDS)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const _cleIci = (u) => {
    if (!u) return false;
    const ids = _clePosteIds();
    if (_clesDe(u).some(c => ids.includes(c.id))) return true;
    const noms = [u.username, u.email].map(x => String(x || '').trim().toLowerCase()).filter(Boolean);
    const conn = _clePosteLire();
    return noms.some(n => conn.includes(n));
  };
const _nomDuPoste = () => {
    try { const D = _coquille(); const h = D && String(D.poste || '').trim(); if (h) return h.slice(0, 60); } catch (e) {}
    return '';
  };
const _CLE_POSTE = 'elg_staff_cle_poste';
const _clePosteLire = () => {
    try { const a = JSON.parse(localStorage.getItem(_CLE_POSTE)); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  };
const _clePosteNoter = (u, avec) => {
    if (!u) return;
    const noms = [u.username, u.email].map(x => String(x || '').trim().toLowerCase()).filter(Boolean);
    let a = _clePosteLire().filter(x => !noms.includes(x));
    if (avec) a = a.concat(noms);
    try { localStorage.setItem(_CLE_POSTE, JSON.stringify(a.slice(-40))); } catch (e) {}
  };
const NOM_MAX = 60;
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
const nomsValider = (prenom, nom) => {
    const p = _nomPropre(prenom), n = _nomPropre(nom);
    if (!p) return { ok: false, motif: 'invalide', champ: 'prenom', detail: 'Le prénom est obligatoire.' };
    if (!n) return { ok: false, motif: 'invalide', champ: 'nom', detail: 'Le nom est obligatoire.' };
    if (p.length > NOM_MAX || n.length > NOM_MAX) return { ok: false, motif: 'invalide', champ: p.length > NOM_MAX ? 'prenom' : 'nom', detail: 'Le prénom et le nom ont chacun ' + NOM_MAX + ' caractères au plus.' };
    return { ok: true, prenom: p, nom: n };
  };
const _PRENOMS = 'elg_staff_prenoms';
const _prenomsLire = () => { try { const o = JSON.parse(localStorage.getItem(_PRENOMS)); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; } catch (e) { return {}; } };
const _prenomNoter = (u) => {
    if (!u) return;
    const p = nomsDe(u).prenom.slice(0, 40);   // le VRAI prénom de la fiche (déduit d'un ancien nom d'affichage s'il manque)
    const noms = [u.username, u.email].map(x => String(x || '').trim().toLowerCase()).filter(Boolean);
    if (!noms.length) return;
    const o = _prenomsLire();
    noms.forEach(n => { delete o[n]; if (p) o[n] = p; });
    const k = Object.keys(o); k.slice(0, Math.max(0, k.length - 40)).forEach(x => delete o[x]);
    try { localStorage.setItem(_PRENOMS, JSON.stringify(o)); } catch (e) {}
  };
const updateStaff = (id, data) => {
    const users = getStaffUsers();
    const idx = users.findIndex(s => s.id === id);
    if (idx < 0) return { ok: false, error: 'Compte introuvable.' };
    if (users[idx].role === 'superadmin' && data.role && data.role !== 'superadmin') {
      if (users.filter(s => s.role === 'superadmin' && s.active).length <= 1)
        return { ok: false, error: 'Impossible de rétrograder le dernier administrateur général.' };
    }
    users[idx] = { ...users[idx], ...data };
    // `sync` : le verdict du nuage. Les appelants qui touchent au MOT DE PASSE
    // doivent l'attendre (le serveur peut refuser une réutilisation) ; les autres
    // peuvent l'ignorer comme avant.
    const sync = saveStaffUsers(users, users[idx]);
    addLog('action', 'Modification compte : ' + users[idx].email, { section: 'staff' });
    return { ok: true, staff: users[idx], sync };
  };
const _mfaMiroir = (id, champs) => {
    const users = getStaffUsers();
    const i = users.findIndex(u => u.id === id);
    if (i < 0) return;
    users[i] = { ...users[i], ...champs };
    _lsSetOrig(STAFF_KEY, JSON.stringify(users));
  };
const SECURITY_QUESTIONS = [
    'Dans quelle ville êtes-vous né(e) ?',
    'Quel est le nom de jeune fille de votre mère ?',
    'Quel était le nom de votre premier animal de compagnie ?',
    'Quel est le prénom de votre meilleur(e) ami(e) d\'enfance ?',
    'Quelle était la marque de votre première voiture ?',
    'Quel est le nom de votre école primaire ?',
    'Quel est le nom de la rue où vous avez grandi ?',
    'Quel est le prénom de votre grand-mère maternelle ?',
    'Dans quelle ville vos parents se sont-ils rencontrés ?',
    'Quel était le surnom que vous aviez enfant ?',
  ];
const _profilDonnees = () => {
    const me = getCurrentStaff();
    if (!me) return { ok: false, motif: 'session' };
    const role = ROLES[me.role] || { label: me.role, icon: '👤' };
    return {
      ok: true,
      nom: nomComplet(me),
      // (2026-11-28) Les deux champs modifiables de Mon profil (déduits d'un ancien nom d'affichage s'ils manquent).
      prenom: nomsDe(me).prenom, nomFamille: nomsDe(me).nom, nomMax: NOM_MAX,
      role: role.label, roleIcone: role.icon,
      identifiant: me.username || '',
      courriel: me.email || '',
      derniereConnexion: me.lastLogin || '',
      questionsPosees: !!(me.securityQ1 && me.securityQ2),
      q1: me.securityQ1 || '', q2: me.securityQ2 || '',
      questions: (typeof SECURITY_QUESTIONS !== 'undefined') ? SECURITY_QUESTIONS.slice() : [],
      /* Ses clés d'identification (2026-10-19) : un RÉSUMÉ (nom, créée le, vue le),
         et laquelle vit sur CE poste. Ajouter n'a de sens qu'avec le second facteur. */
      mfa: !!me.mfaEnabled,
      cles: _clesDe(me).map(c => ({ id: c.id, nom: c.nom || '', creeLe: c.creeLe || null, vuLe: c.vuLe || null,
        ici: _clePosteIds().includes(c.id) })),
      cleIci: _cleIci(me),
      clePossible: cleDisponible(),
      cleNom: _nomDuPoste(),
    };
  };
const _profilCleRetour = (r, me) => {
    if (r && r.ok && Array.isArray(r.cles)) _mfaMiroir(me.id, { mfaClesResume: r.cles });
    if (r && r.ok) return Object.assign({ ok: true }, _profilDonnees());
    const m = r && r.motif;
    return { ok: false, motif: m === 'session' ? 'session' : (m === 'nom' ? 'invalide' : 'refus'),
      detail: m === 'nom' ? 'Donnez un nom à la clé.'
        : m === 'inconnue' ? 'Cette clé n’existe plus — l’écran va se rafraîchir.'
        : m === 'concurrence' ? 'Vos clés ont changé au même moment ailleurs — réessayez.'
        : m === 'sans_mfa' ? 'Activez d’abord la vérification en deux étapes.'
        : (r && r.message) || '' };
  };
const _profilCleRetirerCoeur = async (id) => {
    const me = getCurrentStaff();
    if (!me) return { ok: false, motif: 'session' };
    // UNE clé, nommée : sans identifiant, le serveur les retirerait TOUTES.
    if (!String(id || '')) return { ok: false, motif: 'invalide', detail: 'Aucune clé désignée.' };
    const r = await _cleAppel('cle_retirer', { id: String(id) });
    if (r && r.ok && Array.isArray(r.cles) && r.cles.length === 0) _clePosteNoter(me, false);
    return _profilCleRetour(r, me);
  };
const _profilCleRenommerCoeur = async (id, nom) => {
    const me = getCurrentStaff();
    if (!me) return { ok: false, motif: 'session' };
    const n = String(nom || '').trim();
    if (!n) return { ok: false, motif: 'invalide', detail: 'Donnez un nom à la clé.' };
    return _profilCleRetour(await _cleAppel('cle_renommer', { id: String(id || ''), nom: n.slice(0, 60) }), me);
  };
const _profilNomCoeur = async (prenom, nom) => {
    const me = getCurrentStaff();
    if (!me) return { ok: false, motif: 'session' };
    const v = nomsValider(prenom, nom);
    if (!v.ok) return v;
    const avant = nomsDe(me);
    if (avant.prenom === v.prenom && avant.nom === v.nom) return Object.assign({ ok: true, inchange: true }, _profilDonnees());
    const sv = updateStaff(me.id, { firstName: v.prenom, lastName: v.nom });
    const r = await Promise.resolve((sv && sv.sync) ? sv.sync : { ok: !!(sv && sv.ok) });
    if (!r || r.ok === false) {
      // Refus délibéré : saveStaffUsers a déjà remis la copie locale. Panne : on la remet ici — l'écran ne garde pas un nom non enregistré.
      if (sv && sv.ok && !(r && r.refused)) updateStaff(me.id, { firstName: avant.prenom, lastName: avant.nom });
      return { ok: false, motif: 'refus', detail: (r && r.refused === 'droit') ? 'Ce changement n’est pas permis.' : 'Le serveur a refusé le changement de nom.' };
    }
    _prenomNoter(getCurrentStaff() || Object.assign({}, me, { firstName: v.prenom, lastName: v.nom }));
    // La session locale porte aussi le nom (la pastille du compte, l'identité des fenêtres) : elle suit sans reconnexion.
    try { const ss = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); if (ss && ss.id === me.id) localStorage.setItem(SESSION_KEY, JSON.stringify(Object.assign(ss, { firstName: v.prenom, lastName: v.nom }))); } catch (e) {}
    return Object.assign({ ok: true }, _profilDonnees());
  };
const _profilMotDePasseCoeur = async (actuel, nouveau, confirmation) => {
    const me = getCurrentStaff();
    if (!me) return { ok: false, motif: 'session' };
    const pw = String(nouveau == null ? '' : nouveau);
    if (pw.length < 8) return { ok: false, motif: 'invalide', detail: 'Le nouveau mot de passe doit faire au moins 8 caractères.' };
    if (pw !== String(confirmation == null ? '' : confirmation)) {
      return { ok: false, motif: 'invalide', detail: 'Les deux saisies ne correspondent pas.' };
    }
    const okCur = (typeof TursoDB !== 'undefined' && TursoDB.staffPwCheck)
      ? await TursoDB.staffPwCheck(String(actuel == null ? '' : actuel)) : false;
    if (!okCur) return { ok: false, motif: 'refus', detail: 'Mot de passe actuel incorrect.' };
    const r = updateStaff(me.id, { password: pw });
    const v = (r && r.sync) ? await r.sync : { ok: !!(r && r.ok) };
    if (!v.ok) {
      return { ok: false, motif: 'refus', detail: (v.refused === 'password_reused')
        ? 'Ce mot de passe a déjà été utilisé. Choisissez-en un autre.'
        : 'Le serveur a refusé le changement.' };
    }
    return { ok: true };
  };
const _profilQuestionsCoeur = async (q1, a1, q2, a2) => {
    const me = getCurrentStaff();
    if (!me) return { ok: false, motif: 'session' };
    const Q1 = String(q1 || '').trim(), A1 = String(a1 || '').trim();
    const Q2 = String(q2 || '').trim(), A2 = String(a2 || '').trim();
    if (!Q1 || !A1 || !Q2 || !A2) return { ok: false, motif: 'invalide', detail: 'Les deux questions et leurs réponses sont nécessaires.' };
    if (Q1 === Q2) return { ok: false, motif: 'invalide', detail: 'Les deux questions doivent être différentes.' };
    // Deux fois la même réponse = un seul secret présenté deux fois : la seconde
    // question ne protège alors plus rien. Le serveur refuse aussi.
    if (A1.toLowerCase() === A2.toLowerCase()) return { ok: false, motif: 'invalide', detail: 'Les deux réponses doivent être différentes.' };
    const sv = updateStaff(me.id, { securityQ1: Q1, securityA1: A1.toLowerCase(), securityQ2: Q2, securityA2: A2.toLowerCase() });
    const r = await Promise.resolve((sv && sv.sync) ? sv.sync : { ok: !!(sv && sv.ok) });
    if (!r || r.ok === false) return { ok: false, motif: 'refus', detail: 'Enregistrement refusé — vérifiez que les deux réponses sont différentes.' };
    return Object.assign({ ok: true }, _profilDonnees());
  };
return { _profilDonnees, _profilMotDePasseCoeur, _profilQuestionsCoeur, _profilNomCoeur, _profilCleRetirerCoeur, _profilCleRenommerCoeur };
})();
return { Staff, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["analytics:view","billing:add","billing:edit","billing:view","blacklist","blacklist:add","blacklist:view","chat","chat:edit","chat:view","collections","collections:view","compta:edit","compta:view","customers","customers:edit","customers:view","dashboard:view","expenses:add","expenses:delete","expenses:edit","expenses:view","giftcards","giftcards:view","impot:edit","impot:view","inventory","inventory:edit","inventory:view","liquidation","liquidation:add","liquidation:edit","liquidation:view","loyalty","loyalty:edit","loyalty:view","newsletter:add","newsletter:edit","newsletter:view","orders","orders:edit","orders:view","pages","pages:edit","pages:view","payments:view","photos","photos:view","products","products:edit","products:view","promotions","recommendations","recommendations:edit","recommendations:view","refunds:add","refunds:view","reviews","reviews:edit","reviews:view","shipping","shipping:edit","shipping:view","sociaux","staff","suppliers","suppliers:add","suppliers:edit","suppliers:view"] };
};
