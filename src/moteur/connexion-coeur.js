'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/connexion.js) depuis newsletter.js, data.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout, setInterval, QR, App, document, location } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const Staff = (() => {
const { _loadGatedAdminModules } = env.staffNatif;
const STAFF_KEY    = 'elg_staff_users';
const SESSION_KEY  = 'elg_staff_session';
const LOGS_KEY     = 'elg_audit_logs';
const MFA_PENDING         = 'elg_staff_mfa_pending';
const MFA_SETUP_PENDING   = 'elg_staff_mfa_setup_pending';
const PWCHANGE_PENDING        = 'elg_staff_pwchange_pending';
const SECURITY_SETUP_PENDING  = 'elg_staff_security_setup_pending';
const PENDING_TOKEN_KEY       = 'elg_staff_pending_token';
const _setPendingToken   = (token) => sessionStorage.setItem(PENDING_TOKEN_KEY, token);
const _getPendingToken   = () => sessionStorage.getItem(PENDING_TOKEN_KEY);
const _clearPendingToken = () => sessionStorage.removeItem(PENDING_TOKEN_KEY);
const INACTIVITY_CFG_KEY      = 'elg_inactivity_cfg';
const PW_POLICY_KEY           = 'elg_pw_policy';
const GEO_CFG_KEY             = 'elg_geo_restrict_cfg';
const REACT_TOKEN_LEN         = 40;
const RL_STAFF_NS       = 'staff_login';
const CAPTCHA_THRESHOLD = 2;
const LOCK_MAX          = 5;
const WARN_REMAINING    = 2;
const _rlId               = (id) => (id || '').trim().toLowerCase();
const _staffFailCount     = (id) => RateLimit.getFailureCount(RL_STAFF_NS, _rlId(id));
const _staffLocked        = (id) => RateLimit.checkLock(RL_STAFF_NS, _rlId(id)).locked;
const _captchaRequiredFor = (id) => !_staffLocked(id) && _staffFailCount(id) >= CAPTCHA_THRESHOLD;
const MFA_DEADLINE_MS = 60000;
let _mfaTimeoutTimer = null, _mfaCountdownInterval = null, _mfaTimedOut = false;
let _activeMagicToken = '';
const _IDLE_DEFAUT_MIN = 120;
const _idleMigre = (c) => {
    if (c.idleDeuxHeures === true) return c;
    return { ...c, idleWarnMin: _IDLE_DEFAUT_MIN,
      idleMaxMin: Math.max(parseFloat(c.idleMaxMin) || 0, _IDLE_DEFAUT_MIN) };
  };
const _getInactivityCfg = () => {
    try { return _idleMigre({ staffEnabled:true, staffDays:180, custEnabled:true, custDays:730, ...JSON.parse(localStorage.getItem(INACTIVITY_CFG_KEY)||'{}') }); }
    catch { return _idleMigre({ staffEnabled:true, staffDays:180, custEnabled:true, custDays:730 }); }
  };
const _getGeoCfg = () => {
    const def = { enabled:false, allowedCountries:['CA'], ipExceptions:[], exemptStaffIds:[] };
    try { return { ...def, ...JSON.parse(localStorage.getItem(GEO_CFG_KEY)||'{}') }; }
    catch { return def; }
  };
const _biP = (fr, en) => (typeof Newsletter !== 'undefined' && Newsletter.bilingualHtml) ? Newsletter.bilingualHtml(fr, en) : fr + en;
const _h2P = (t, c) => '<h2 style="font-family:Georgia,serif;font-size:22px;color:' + (c || '#1C2541') + ';margin:0 0 12px">' + t + '</h2>';
const _pP  = (t) => '<p style="margin:0 0 12px;color:#33384A;line-height:1.7">' + t + '</p>';
const _btnP = (href, t) => '<p style="margin:18px 0 8px"><a href="' + href + '" style="display:inline-block;background:#1C2541;color:#ffffff;padding:12px 26px;border-radius:999px;text-decoration:none;font-weight:600">' + t + '</a></p>';
const _staffSendEmail = async (to, subject, bodyHtml, tplKey) => {
    try {
      let html = bodyHtml;
      if (typeof Newsletter !== 'undefined' && Newsletter._wrap) html = Newsletter._wrap(bodyHtml, null, tplKey || 'default');
      if (typeof Newsletter !== 'undefined' && Newsletter.apiSend) return await Newsletter.apiSend(to, subject, html, Newsletter.fromTransactionnel ? Newsletter.fromTransactionnel() : undefined);
      const cfg = (() => { try { return JSON.parse(localStorage.getItem('elg_nl_cfg')||'{}'); } catch { return {}; } })();
      if (!cfg.apiKey || !cfg.fromEmail) return;
      const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
      await fetch('https://api.resend.com/emails', { method:'POST', headers:{ 'Authorization':'Bearer '+cfg.apiKey, 'Content-Type':'application/json' }, body:JSON.stringify({ from:`${cfg.fromName||brand} <${cfg.fromEmail}>`, to:[to], subject, html }) });
    } catch { /* silent */ }
  };
const _genToken = () => {
    const c='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    return Array.from({length:REACT_TOKEN_LEN},()=>c[Math.floor(Math.random()*c.length)]).join('');
  };
const _getPwPolicy = () => {
    const def = { expiryEnabled:true, expiryDays:60, historyCount:5, minLength:8, requireUpper:true, requireNumber:true, requireSpecial:true, changeRateEnabled:true, changeRateCount:3, changeRateHours:24, changeLockHours:24, changeLockNotifyEmail:'' };
    try { return { ...def, ...JSON.parse(localStorage.getItem(PW_POLICY_KEY)||'{}') }; } catch { return def; }
  };
const _validatePassword = (pw, staff) => {
    if (staff?.role === 'superadmin') return { ok: true, errors: [] };
    const p = _getPwPolicy();
    const errs = [];
    if (pw.length < p.minLength) errs.push('Au moins ' + p.minLength + ' caractères.');
    if (p.requireUpper   && !/[A-Z]/.test(pw))        errs.push('Au moins 1 lettre majuscule.');
    if (p.requireNumber  && !/[0-9]/.test(pw))         errs.push('Au moins 1 chiffre.');
    if (p.requireSpecial && !/[^A-Za-z0-9]/.test(pw))  errs.push('Au moins 1 caractère spécial (!@#$%^&*…).');
    // ⚠ LA NON-RÉUTILISATION N'EST PLUS VÉRIFIÉE ICI (2026-07-29).
    // Elle comparait le nouveau mot de passe à `staff.password` et à
    // `staff.passwordHistory` — c'est-à-dire à des mots de passe EN CLAIR présents
    // dans le navigateur. Ils sont maintenant hachés et ne quittent plus le
    // serveur : une comparaison locale ne pourrait plus rien détecter et aurait
    // cessé de fonctionner EN SILENCE, ce qui est pire que pas de règle du tout.
    // C'est le serveur qui tranche (409 password_reused, voir config_list_upsert)
    // et l'appelant qui affiche le refus à côté du champ. NE PAS remettre de
    // comparaison locale ici : elle serait forcément fausse.
    return { ok: errs.length === 0, errors: errs };
  };
const _applyPwChange = (staffId, newPw) => {
    const r = updateStaff(staffId, {
      password: newPw, mustChangePassword: false, passwordChangedAt: new Date().toISOString(),
    });
    return (r && r.sync) ? r.sync : Promise.resolve({ ok: !!(r && r.ok) });
  };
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
const _noteLogin = (staffId, parCle) => {
    const users = getStaffUsers();
    const i = users.findIndex(s => s.id === staffId);
    if (i < 0) return;
    users[i] = { ...users[i], lastLogin: new Date().toISOString(), loginCount: (users[i].loginCount || 0) + 1 };
    saveStaffUsers(users, users[i]);
    /* Le poste retient si ce compte a une clé ICI : l'écran de connexion retirera
       le mot de passe la prochaine fois (voir _clePosteNoter).
       ⚠ (2026-10-19, plusieurs clés) « ICI », pas « quelque part » : avant, une
       connexion par le CODE sur un poste sans clé marquait ce poste dès que le
       compte avait une clé AILLEURS — le mot de passe disparaissait, la cérémonie
       échouait, et la proposition d'ajouter une clé pour ce poste ne venait jamais.
       Marqué : par une clé (parCle) ; effacé : quand le compte n'a plus aucune clé ;
       sinon (connexion par le code), le souvenir du poste ne bouge pas. */
    if (parCle) _clePosteNoter(users[i], true);
    else if (_clesDe(users[i]).length === 0) _clePosteNoter(users[i], false);
    _prenomNoter(users[i]);
  };
const getStaffById    = (id) => getStaffUsers().find(s => s.id === id) || null;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
let _activationRatee = false;
const getSession   = () => {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY));
      if (!s) return null;
      if (s.expiresAt && Date.now() > s.expiresAt) { localStorage.removeItem(SESSION_KEY); return null; }
      return s;
    } catch { return null; }
  };
const setSession   = async (staff) => {
    // Convertit le jeton "pending" (mot de passe déjà vérifié côté serveur,
    // voir login()) en session active — sans ce jeton (ou tant qu'il n'est
    // pas encore "active" côté serveur), aucune opération protégée (upsert
    // produits, config sensible…) n'est acceptée par le proxy. On attend
    // l'activation avant de continuer pour éviter toute course avec l'appel
    // suivant (ex. saveStaffUsers juste après un login réussi).
    // ⚠⚠ CETTE ACTIVATION N'EST PAS UN DÉTAIL : SANS ELLE, LA SESSION MEURT EN
    // 10 MINUTES. Le serveur crée la session du personnel avec `status='pending'`
    // et une durée de vie de **10 minutes** ; seule `session_activate` la passe à
    // « active » pour 12 h (voir turso-proxy.php).
    // Or l'échec était AVALÉ par un `catch {}` vide. Conséquence, si l'appel ratait
    // — réseau qui hoquette, base momentanément indisponible — la personne était
    // connectée en apparence, puis brutalement renvoyée à l'écran de connexion une
    // dizaine de minutes plus tard par le battement de session (45 s), avec le
    // message « expiration, ou connexion de ce compte ailleurs ». Message faux,
    // cause introuvable, et aucun décompte : rien n'expliquait quoi que ce soit.
    // On RÉESSAIE, et si ça échoue quand même on le DIT — une session de 10 minutes
    // annoncée comme une session de 12 h est un piège, pas un inconvénient.
    const token = _getPendingToken();
    if (token) {
      let active = false;
      for (let essai = 0; essai < 3 && !active; essai++) {
        if (essai) await new Promise((r) => setTimeout(r, 400 * essai));
        try { const r = await TursoDB.sessionActivate(token); active = !!(r && r.ok !== false); }
        catch (e) { active = false; }
      }
      if (!active) {
        _activationRatee = true;
        try {
          Toast.show('⚠ Session ouverte en mode PROVISOIRE : le serveur n’a pas confirmé '
            + 'l’activation. Elle expirera dans une dizaine de minutes. Vérifiez la connexion, '
            + 'puis reconnectez-vous pour une session complète.', 'warning', 15000);
        } catch (e) {}
      }
      _clearPendingToken();
    }
    // Une nouvelle session : la raison de la précédente fermeture n'a plus à s'afficher.
    try { localStorage.removeItem('elg_cnx_fermeture'); } catch (e) {}
    localStorage.setItem(SESSION_KEY, JSON.stringify({
      token, id: staff.id, role: staff.role, email: staff.email,
      firstName: staff.firstName, lastName: staff.lastName,
      permissions: getEffectivePermissions(staff),
      expiresAt: Date.now() + SESSION_TTL_MS,
    }));
    // ⚠ CONNEXION FRAÎCHE = ACTIF MAINTENANT (corrigé le 2026-08-03). On réarme
    // l'horloge d'inactivité AVANT de démarrer le moniteur : sinon un horodatage
    // périmé laissé dans le MÊME onglet par une précédente fermeture pour
    // inactivité (`_idleAutoLogout` réécrit ACTIVITY_KEY au lieu de l'effacer)
    // faisait re-déclencher « Session fermée pour inactivité » juste après le MFA,
    // en boucle. Ne concerne QUE le login (setSession), pas le rechargement (init).
    try { sessionStorage.setItem(ACTIVITY_KEY, String(Date.now())); } catch (e) {}
    // Le repère de fermeture part de MAINTENANT : sans cette ligne, une marque
    // laissée par une session précédente ferait expirer la connexion qu'on
    // vient tout juste d'ouvrir.
    _noterVu();
    initIdleMonitor();
    // Connexion réussie (lien magique valide utilisé + mot de passe + MFA) →
    // réinitialise le compteur de demandes de lien et lève tout verrou (cet
    // appareil/IP a prouvé sa légitimité, il ne doit pas rester limité).
    try { localStorage.removeItem('elg_adm_mr_tries'); localStorage.removeItem('elg_adm_mr_lock'); } catch (e) {}
    // Portail admin (adm.*) : poser le cookie de session (exigé par adm-asset.php),
    // puis charger dynamiquement les modules admin (sans recharger la page).
    /* ⚠ LES MODULES ET LES DONNÉES PARTENT ENSEMBLE (2026-09-30) : ils ne
       dépendent pas l'un de l'autre — tous deux n'ont besoin que de la session
       active, posée juste au-dessus. À la file, leurs attentes s'additionnaient. */
    let _ssModules = Promise.resolve();
    try {
      if (/^adm(test)?\./i.test(location.hostname) && token) {
        document.cookie = 'elg_adm=' + token + '; path=/; Secure; SameSite=Lax; Max-Age=43200';
        if (typeof window.Admin === 'undefined') {
          _ssModules = _loadGatedAdminModules().catch(() => {});
        }
      }
    } catch (e) { /* ignore */ }

    // ── RECHARGEMENT DES DONNÉES CLOISONNÉES, MAINTENANT QUE LA SESSION EST ACTIVE
    // ⚠ SANS CECI, LE PANNEAU S'OUVRE SUR « AUCUNE COMMANDE » (2026-07-29).
    // Les tables users / orders / invoices / refunds / store_credits sont
    // CLOISONNÉES côté serveur (champ elg_scope) : un fetch_all fait en portée
    // 'anonymous' — c'est-à-dire celui du chargement de la page de CONNEXION — ne
    // les contient tout simplement pas. Le miroir local restait donc vide, et
    // l'administration affichait 0 commande. Un rafraîchissement manuel « réglait »
    // le problème parce que le fetch_all du démarrage repartait, cette fois avec
    // une session active, donc en portée 'staff'.
    // On recharge donc ICI, une fois la session écrite ET activée (c'est ce qui
    // fait que l'appel porte le bon jeton). Point critique en travail À PLUSIEURS :
    // chacun doit voir, dès l'ouverture, les commandes saisies par les autres.
    // On ATTEND volontairement : l'appelant enchaîne sur le rendu du panneau, et
    // rendre avant l'arrivée des données est précisément le défaut qu'on corrige.
    // ⚠ MAIS BORNÉ DANS LE TEMPS (ajouté le 2026-07-29). `TursoDB.call` utilise
    // fetch SANS abandon : une requête qui ne revient jamais laissait `setSession`
    // en suspens pour toujours — donc la connexion ne se terminait jamais et
    // l'écran restait figé, sans un mot. Attendre, oui ; attendre indéfiniment,
    // non. Au-delà du délai on continue : le panneau s'ouvrira, et le message
    // ci-dessous dira pourquoi certaines listes peuvent paraître vides.
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.fetchAll) {
        await Promise.race([
          TursoDB.fetchAll(),
          new Promise((_, rej) => setTimeout(() => rej(new Error('délai dépassé (25 s)')), 25000)),
        ]);
      }
    } catch (e) {
      // Jamais en silence : sans ces données, l'administration paraîtrait vide et
      // on croirait à une perte. On le dit, et on invite au rechargement.
      console.error('[connexion] rechargement des données', e);
      Toast.show('⚠ Données du nuage non rechargées (' + ((e && e.message) || e) + ') — des listes peuvent '
        + 'paraître vides. Rafraîchissez (Ctrl+F5) avant de travailler.', 'error', 14000);
    }
    // Les modules ont pu finir avant ou après les données : on attend les deux.
    await _ssModules;
  };
const clearSession = () => {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(MFA_PENDING);
    // ⚠ PRÉVENIR L'ADMINISTRATION QU'IL N'Y A PLUS DE SESSION (2026-07-30).
    // Sans ça, `currentSection` gardait la dernière section visitée et le sondage
    // des verrous continuait de partir depuis l'écran de connexion : 401 toutes les
    // 3 s, et la grosse bulle rouge « votre session n'est plus valide » qui revenait
    // en boucle alors qu'on était déjà en train de se reconnecter.
    // `typeof` obligatoire : sur adm.sandriza.com, admin.js n'est pas servi à
    // l'écran de connexion (mur serveur), donc `Admin` y est absent.
    try { if (typeof Admin !== 'undefined' && Admin._onSessionEnded) Admin._onSessionEnded(); } catch (e) {}
    // ── AUCUNE FENÊTRE NE SURVIT À LA SESSION ────────────────────────────────
    // Ce qui restait ouvert montre des données réservées au personnel, et se
    // retrouve posé PAR-DESSUS l'écran de connexion sans aucun moyen de le
    // refermer (signalé le 2026-08-02 : la fiche d'un avis — nom de la cliente,
    // n° de commande, photo — flottait au-dessus du formulaire).
    // APRÈS `_onSessionEnded` : celui-ci remet `currentSection` à null, sans quoi
    // le crochet de `closeModal` redessinerait la section d'administration
    // qu'on vient justement de quitter.
    // Dans staff.js et pas seulement dans admin.js : sur adm.sandriza.com,
    // admin.js n'est pas servi à l'écran de connexion — le ménage doit se faire
    // quand même. Toutes les fins de session passent par ici : inactivité,
    // révocation à distance, session reprise ailleurs, bouton de déconnexion.
    try { if (typeof closeModal === 'function') closeModal(); } catch (e) {}
    // ⚠ ET LES FENÊTRES NATIVES DE L'APPLICATION (2026-09-25) : le ménage
    // ci-dessus ne voyait que les fenêtres WEB. Une « Fiche client » native
    // restait posée par-dessus l'écran de connexion, nom, adresse et téléphone
    // lisibles. La coquille les ferme toutes, vues ancrées comprises, sur ce
    // signal. `typeof` : une coquille plus ancienne n'a pas la méthode.
    try {
      if (window.sandrizaDesktop && typeof window.sandrizaDesktop.sessionFermee === 'function') {
        window.sandrizaDesktop.sessionFermee();
      }
    } catch (e) {}
    // La liste des fichiers téléchargés meurt AVEC la session : elle retient des
    // exports comptables, des listes de clientes et des sauvegardes chiffrées.
    // Posé ici et non dans `logout` : l'expiration pour inactivité et la
    // révocation à distance passent aussi par ce chemin — pas par le bouton.
    try { if (typeof DL !== 'undefined') DL.vider(); } catch (e) {}
    try {
      if (/^adm(test)?\./i.test(location.hostname)) {
        document.cookie = 'elg_adm=; path=/; Max-Age=0';
      }
    } catch (e) { /* ignore */ }
  };
const ACTIVITY_KEY   = 'elg_staff_last_activity';
const LAST_SEEN_KEY     = 'elg_staff_last_seen';
const _noterVu = () => {
    try { localStorage.setItem(LAST_SEEN_KEY, String(Date.now())); } catch (e) {}
  };
const _idleCfg = () => {
    try { return _getInactivityCfg() || {}; } catch { return {}; }
  };
const _idleWarnMs = () => {
    const m = parseFloat(_idleCfg().idleWarnMin);
    return (m > 0 ? m : _IDLE_DEFAUT_MIN) * 60 * 1000;
  };
const _idleLogoutMs = () => {
    const s = parseFloat(_idleCfg().idleLogoutSec);
    return (s > 0 ? s : 60) * 1000;
  };
const _idleMaxMs = () => {
    const m = parseFloat(_idleCfg().idleMaxMin);
    return (m > 0 ? m : _IDLE_DEFAUT_MIN) * 60 * 1000;
  };
const _travailEnCours = () => {
    try {
      const ov = document.getElementById('modal-overlay');
      if (ov && !ov.classList.contains('hidden')) return true;
      const a = document.activeElement;
      if (a && (a.tagName === 'TEXTAREA' || a.isContentEditable)) return true;
      // L'éditeur enrichi des pages vit dans une <iframe> : le foyer y est sur le
      // document interne, pas sur un élément de la nôtre.
      if (a && a.tagName === 'IFRAME' && a.classList.contains('tox-edit-area__iframe')) return true;
      // ⚠ `typeof Admin`, jamais `window.Admin` : Admin est un `const` de portée
      // script, donc absent de window (voir reference_module_const_not_on_window),
      // et carrément absent de l'écran de connexion sur adm.sandriza.com.
      if (typeof Admin !== 'undefined' && Admin && typeof Admin._editionEnCours === 'function'
          && Admin._editionEnCours()) return true;
    } catch (e) { /* dans le doute, on ne suspend rien */ }
    return false;
  };
let _idleWarnTimer = null, _idleLogoutTimer = null, _idleCountdownInterval = null;
let _idleModalOpen = false, _idleBound = false;
const _armIdleWarnTimer = () => {
    clearTimeout(_idleWarnTimer);
    const last = parseInt(sessionStorage.getItem(ACTIVITY_KEY), 10) || Date.now();
    _idleWarnTimer = setTimeout(_showIdleWarning, Math.max(_idleWarnMs() - (Date.now() - last), 0));
  };
let _lastActivityWrite = 0;
const _recordActivity = () => {
    if (_idleModalOpen || !getSession()) return;
    const now = Date.now();
    if (now - _lastActivityWrite < 5000) return;
    _lastActivityWrite = now;
    sessionStorage.setItem(ACTIVITY_KEY, String(now));
    /* ⚠ LE MÊME ENTONNOIR POUR LES DEUX HORLOGES, et c'est voulu : toute
       activité passe par ici, y compris celle des FENÊTRES NATIVES (elles
       appellent `Staff.noterActivite` par le pont, faute de quoi leurs clics
       n'atteindraient jamais cette page). Écrire le repère de fermeture
       ailleurs qu'ici, c'est le condamner à rater le travail réel — celui qui
       se fait dans une fiche produit ou à la caisse. */
    _noterVu();
    _armIdleWarnTimer();
  };
const resterConnecte = () => {
    if (!getSession()) return { ok: false, motif: 'session' };
    confirmStillHere();
    return { ok: true };
  };
const fermerMaintenant = () => {
    if (!getSession()) return { ok: false, motif: 'session' };
    /* (2026-12-09) La PROMESSE remonte jusqu'à la coquille (session:fermer, attendue 6 s au plus) : elle ne referme plus
       la session elle-même pendant que l'entrée « Déconnexion » part au journal d'audit (voir logout). */
    return Promise.resolve(logoutNow()).then(() => ({ ok: true }), () => ({ ok: true }));
  };
const noterActivite = () => {
    if (!getSession()) return { ok: false };
    if (_idleModalOpen) { confirmStillHere(); return { ok: true, decompteAnnule: true }; }
    _recordActivity();
    return { ok: true };
  };
const _hideIdleModal = () => {
    clearInterval(_idleCountdownInterval);
    // La fenêtre native du décompte se referme par le MÊME chemin que la boîte :
    // deux fermetures séparées finissent toujours par en oublier une, et il
    // resterait un décompte au-dessus de tout, à zéro, sans rien derrière.
    try {
      const d = (typeof window !== 'undefined') ? window.sandrizaDesktop : null;
      if (d && d.decompte) d.decompte(0);
    } catch (e) {}
    const overlay = document.getElementById('idle-overlay');
    const box     = document.getElementById('idle-box');
    // Le voile d'ancrage se REND seulement si la boîte était réellement
    // ouverte : _hideIdleModal est aussi appelé par les chemins de nettoyage
    // (stopIdleMonitor, déconnexion) quand rien n'est à l'écran.
    if (overlay && !overlay.classList.contains('hidden')) {
      try { if (typeof _dockVoileBoite === 'function') _dockVoileBoite(false); } catch (e) {}
    }
    if (overlay) overlay.classList.add('hidden');
    if (box) box.innerHTML = '';
  };
const _showIdleWarning = () => {
    if (!getSession()) return;
    // On ne coupe pas la parole à quelqu'un qui travaille. Tant qu'une fenêtre
    // ou un éditeur est ouvert, on repasse dans 30 s au lieu d'ouvrir le
    // décompte — jusqu'au plafond, qui lui n'est pas négociable.
    const _dep = parseInt(sessionStorage.getItem(ACTIVITY_KEY), 10) || Date.now();
    if (_travailEnCours() && (Date.now() - _dep) < _idleMaxMs()) {
      clearTimeout(_idleWarnTimer);
      _idleWarnTimer = setTimeout(_showIdleWarning, 30000);
      return;
    }
    _idleModalOpen = true;
    const totalMs = _idleLogoutMs();
    const _totalSec0 = Math.round(totalMs / 1000);

    /* ⚠⚠ UN SEUL DÉCOMPTE, ET C'EST LE NATIF QUAND IL EXISTE.
       Il y en a eu DEUX à l'écran (2026-08-09) : la fenêtre native ET la boîte de
       la fenêtre principale, côte à côte, avec le même chiffre. Deux
       avertissements pour un seul fait, ce n'est pas deux fois plus sûr : c'est
       une interface qui a l'air cassée, et le doute sur lequel des deux compte
       vraiment.
       La fenêtre native gagne parce qu'elle est TOUJOURS AU-DESSUS — c'est
       précisément ce qui manquait à la boîte. La boîte reste le chemin du
       navigateur et des coquilles antérieures à 2.10.0. */
    let _vuNative = false;
    try {
      const d = (typeof window !== 'undefined') ? window.sandrizaDesktop : null;
      if (d && d.decompte) { d.decompte(_totalSec0); _vuNative = true; }
    } catch (e) {}

    // ⚠ ET ON NE TIRE PLUS LA FENÊTRE PRINCIPALE DEVANT quand le décompte est
    // natif : elle n'a rien à montrer, et la ramener volerait le premier plan à
    // la fenêtre où la personne travaille — pour rien.
    if (!_vuNative) {
      try {
        const d2 = (typeof window !== 'undefined') ? window.sandrizaDesktop : null;
        if (d2 && d2.attirerAttention) d2.attirerAttention();
      } catch (e) {}
    }

    const overlay = _vuNative ? null : document.getElementById('idle-overlay');
    const box     = _vuNative ? null : document.getElementById('idle-box');
    const totalSec = Math.round(totalMs / 1000);
    const warnMin = Math.round(_idleWarnMs() / 60000);
    if (overlay && box) {
      // Le compte à rebours vit DANS le titre — « Déconnexion (59) » qui décroît —
      // pour qu'il soit impossible à manquer, et le gros chiffre du corps le
      // répète. Le bouton sûr (rester connecté) est le bouton principal ; la
      // déconnexion immédiate reste disponible et bien visible en thème sombre
      // (voir .btn-logout dans styles.css).
      box.innerHTML = '<div class="modal-header"><h3>Déconnexion (<span id="idle-countdown">' + totalSec + '</span>)</h3></div>'
        + '<div class="modal-body" style="display:flex;align-items:center;gap:1.1rem">'
        + '<div id="idle-ring" style="flex-shrink:0;width:74px;height:74px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.5rem;font-weight:800;color:#fff;background:conic-gradient(#ef4444 100%, rgba(255,255,255,0.10) 0)">'
        + '<span id="idle-countdown-big">' + totalSec + '</span></div>'
        + '<div style="min-width:0">'
        + '<p style="font-size:0.92rem;margin:0 0 0.3rem">Aucune activité depuis <strong>' + warnMin + ' minutes</strong>.</p>'
        + '<p style="font-size:0.85rem;color:var(--c-text-muted);margin:0">Votre session d\'administration se fermera automatiquement à la fin du décompte.</p>'
        + '</div></div>'
        + '<div class="modal-footer">'
        + '<button class="btn btn-logout" onclick="Staff.logoutNow()">Se déconnecter</button>'
        + '<button class="btn btn-primary" onclick="Staff.confirmStillHere()">✓ Rester connecté</button>'
        + '</div>';
      /* ⚠⚠ CETTE BOÎTE N'EST PAS openModal : elle a son propre voile
         (#idle-overlay), donc le voile d'ancrage d'app.js ne se déclenchait
         pas — et l'avertissement paraissait SOUS l'écran natif ancré
         (2026-08-09 : « je ne le voie plus »). On voile les vues ancrées à
         l'ouverture réelle ; _hideIdleModal les dévoile à la fermeture. */
      if (overlay.classList.contains('hidden')) {
        try { if (typeof _dockVoileBoite === 'function') _dockVoileBoite(true); } catch (e) {}
      }
      overlay.classList.remove('hidden');
    }
    /* ⚠⚠ ET SI PERSONNE N'A RIEN PU VOIR, ON NE DÉCONNECTE PAS. C'est le défaut
       de fond : le minuteur de fermeture était armé même quand l'avertissement
       n'avait pas pu s'afficher — la session se fermait alors sans un mot, ce qui
       est exactement ce qu'on nous décrit. Faute d'avoir averti, on repousse et
       l'on réessaie ; une session qui dure une minute de trop est un moindre mal
       qu'un travail perdu sans préavis. */
    if (!_vuNative && !(overlay && box)) {
      _idleModalOpen = false;
      clearTimeout(_idleWarnTimer);
      _idleWarnTimer = setTimeout(_showIdleWarning, 30000);
      return;
    }

    const started = Date.now();
    clearInterval(_idleCountdownInterval);
    _idleCountdownInterval = setInterval(() => {
      const remain = Math.max(totalMs - (Date.now() - started), 0);
      const sec = Math.ceil(remain / 1000);
      const el  = document.getElementById('idle-countdown');
      const big = document.getElementById('idle-countdown-big');
      const ring = document.getElementById('idle-ring');
      if (el)  el.textContent  = sec;
      if (big) big.textContent = sec;
      // Anneau qui se vide : lecture immédiate du temps restant, sans lire un chiffre.
      if (ring) {
        const pct = Math.max(0, Math.min(100, (remain / totalMs) * 100));
        ring.style.background = 'conic-gradient(#ef4444 ' + pct + '%, rgba(255,255,255,0.10) 0)';
      }
      if (remain <= 0) clearInterval(_idleCountdownInterval);
    }, 250);
    clearTimeout(_idleLogoutTimer);
    _idleLogoutTimer = setTimeout(_idleAutoLogout, totalMs);
  };
const logoutNow = () => {
    clearTimeout(_idleWarnTimer); clearTimeout(_idleLogoutTimer); clearInterval(_idleCountdownInterval);
    _idleModalOpen = false;
    _hideIdleModal();
    return logout();
  };
const _idleAutoLogout = async () => {
    clearTimeout(_idleWarnTimer); clearTimeout(_idleLogoutTimer);
    _idleModalOpen = false;
    _hideIdleModal();
    // Fermé TOUT DE SUITE, avant la journalisation : `addLog` part sur le réseau
    // et peut prendre plusieurs secondes. Le décompte est arrivé à zéro, la
    // personne n'est pas là — laisser la fiche ouverte à l'écran pendant ce
    // temps, c'est exactement ce qu'on veut éviter. `clearSession` refermera de
    // toute façon, ceci ne fait que supprimer l'attente.
    try { if (typeof closeModal === 'function') closeModal(); } catch (e) {}
    await addLog('logout', 'Déconnexion automatique — inactivité (aucune réponse au décompte de ' + Math.round(_idleLogoutMs() / 1000) + ' s)');
    if (_dernierEnvoiLog) { try { await Promise.race([_dernierEnvoiLog, new Promise((ok) => setTimeout(ok, 5000))]); } catch (e) {} }
    clearSession();
    window.location.hash = '#secure-login';
    App.render();
    Toast.show('Session administrateur fermée pour inactivité.', 'warning');
  };
const confirmStillHere = () => {
    clearTimeout(_idleLogoutTimer);
    _idleModalOpen = false;
    _hideIdleModal();
    sessionStorage.setItem(ACTIVITY_KEY, String(Date.now()));
    _armIdleWarnTimer();
  };
let _sessionRefreshTimer = null;
const SESSION_REFRESH_MS = 30 * 60 * 1000;
const _refreshServerSession = () => {
    const sess = getSession();
    if (!sess?.token) return;
    TursoDB.sessionActivate(sess.token).catch(() => {});
  };
const initIdleMonitor = () => {
    if (!getSession()) return;
    const last = parseInt(sessionStorage.getItem(ACTIVITY_KEY), 10);
    if (last) {
      if (Date.now() - last >= _idleWarnMs() + _idleLogoutMs()) { _idleAutoLogout(); return; }
    } else {
      sessionStorage.setItem(ACTIVITY_KEY, String(Date.now()));
    }
    if (!_idleBound) {
      document.addEventListener('click', _recordActivity, true);
      // Avec un seuil de 10 minutes (contre 2 h avant), les clics seuls ne
      // suffisent plus : rediger une longue description sans cliquer aurait
      // declenche l'avertissement en pleine saisie. La frappe et la saisie
      // comptent donc aussi (ecriture etranglee a 1 / 5 s dans _recordActivity).
      document.addEventListener('keydown', _recordActivity, true);
      document.addEventListener('input', _recordActivity, true);
      window.addEventListener('hashchange', _recordActivity);
      _idleBound = true;
    }
    if (!_sessionRefreshTimer) _sessionRefreshTimer = setInterval(_refreshServerSession, SESSION_REFRESH_MS);
    _armIdleWarnTimer();
  };
const getCurrentStaff = () => {
    const sess = getSession();
    if (!sess) return null;
    const s = getStaffById(sess.id);
    return (s && s.active) ? s : null;
  };
const _mfaAEnroler = (s) => !!s && ((s.requireMfaSetup && !s.mfaEnabled) || (!!s.mfaReinit && !s.mfaExempt));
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
let _ipCache = null;
const _fetchIP = async () => {
    if (_ipCache) return _ipCache;
    const _abort = (ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
    try {
      const r = await fetch('https://ipapi.co/json/', { signal: _abort(3000) });
      const d = await r.json();
      _ipCache = { ip: d.ip||'—', country: d.country_name||'—', cc: d.country_code||'', city: d.city||'—' };
    } catch {
      try {
        const r2 = await fetch('https://api.ipify.org?format=json', { signal: _abort(2000) });
        const d2 = await r2.json();
        _ipCache = { ip: d2.ip||'—', country: '—', cc: '', city: '—' };
      } catch { _ipCache = { ip: 'inconnu', country: '—', cc: '', city: '—' }; }
    }
    return _ipCache;
  };
const _geoRefusTexte = () => (typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN())
    ? 'Access to the administration is restricted from this location.'
    : 'L\'accès au portail d\'administration est restreint depuis cet emplacement.';
const _checkGeoRestriction = async (staff) => {
    const cfg = _getGeoCfg();
    if (!cfg.enabled) return { ok: true };
    if (cfg.exemptStaffIds?.includes(staff.id)) return { ok: true };
    const info = await _fetchIP();
    if (cfg.ipExceptions?.includes(info.ip)) return { ok: true };
    if (!info.cc) return { ok: true };
    const allowed = cfg.allowedCountries?.length ? cfg.allowedCountries : ['CA'];
    return { ok: allowed.includes(info.cc), ip: info.ip, country: info.country, cc: info.cc };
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
const _RL_NS = 'staff_login';
const login = async (identifier, password, magic) => {
    const rlId = (identifier || '').trim().toLowerCase();
    const lock = RateLimit.checkLock(_RL_NS, rlId);
    if (lock.locked) {
      const mins = Math.ceil(lock.secondsLeft / 60);
      return { ok: false, error: `Trop de tentatives échouées. Réessayez dans ${mins} minute${mins>1?'s':''}.` };
    }

    // Le mot de passe est vérifié côté serveur (turso-proxy.php) — jamais
    // comparé dans le navigateur. Un jeton "pending" est émis en cas de
    // succès ; il autorise ensuite la lecture complète du personnel
    // (staff_fetch_full) pour poursuivre les portes suivantes (MFA, etc.).
    let verify;
    try { verify = await TursoDB.staffVerifyPassword(identifier, password, magic); }
    catch (e) {
      /* LE GARDIEN (2026-10-08) : un compte verrouillé après une rafale de suppressions est refusé
         par le serveur (423). Le dire, au lieu de « erreur de connexion » : la personne doit savoir
         que le propriétaire a reçu l'alerte et que le déverrouillage passe par lui. */
      if (e && e.message === 'compte_verrouille_gardien') {
        const en = typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN();
        return { ok: false, error: (en ? 'This account was locked by the security guard after a burst of deletions. The owner has been notified and can unlock it from the alert link.' : 'Ce compte est verrouillé par le gardien de sécurité après une série de suppressions. Le propriétaire a été averti : le déverrouillage se fait par le lien reçu dans l’alerte.') };
      }
      /* Trop d'essais depuis cette adresse IP (compté AU SERVEUR, 2026-10-08) : le motif porte les
         minutes restantes (« trop_essais_connexion:12 »). Dire combien de temps attendre. */
      // Restriction géographique, appliquée AU SERVEUR depuis le 2026-10-08 (« geo_refuse:US »).
      if (e && /^geo_refuse/.test(String(e.message || ''))) return { ok: false, error: _geoRefusTexte() };
      if (e && /^trop_essais_connexion/.test(String(e.message || ''))) {
        const en = typeof Lang !== 'undefined' && Lang.isEN && Lang.isEN();
        const min = Math.max(1, parseInt(String(e.message).split(':')[1], 10) || 15);
        return { ok: false, error: (en ? 'Too many attempts from this connection. Try again in ' + min + ' minute' + (min > 1 ? 's' : '') + ', or reset your password.' : 'Trop d’essais depuis cette connexion. Réessayez dans ' + min + ' minute' + (min > 1 ? 's' : '') + ', ou réinitialisez votre mot de passe.') };
      }
      return { ok: false, error: 'Erreur de connexion au serveur. Réessayez.' };
    }
    // Lien magique requis mais absent/expiré/déjà utilisé (drapeau admin_magic_required
    // côté serveur) — on renvoie un code dédié pour proposer d'en redemander un.
    if (!verify.ok && verify.error === 'magic_required') {
      return { ok: false, magicRequired: true, error: 'Votre lien d\'accès est invalide ou expiré. Demandez-en un nouveau.' };
    }
    if (!verify.ok) { RateLimit.registerFailure(_RL_NS, rlId); await addLog('login_fail', 'Identifiants invalides — ' + identifier, { identifier }); return { ok: false, error: 'Identifiants invalides.' }; }
    RateLimit.clearFailures(_RL_NS, rlId);
    _setPendingToken(verify.token);
    await _fetchFullFromServer(verify.token);
    _staffLoaded = true;

    const staff = getStaffById(verify.staffId);
    if (!staff) { _clearPendingToken(); return { ok: false, error: 'Compte introuvable.' }; }
    if (!staff.active) { _clearPendingToken(); await addLog('login_fail', 'Compte désactivé', { identifier, staffId: staff.id }); return { ok: false, error: 'Ce compte est désactivé.' }; }

    const geo = await _checkGeoRestriction(staff);
    if (!geo.ok) {
      _clearPendingToken();
      await addLog('login_blocked_geo', 'Connexion bloquée — emplacement non autorisé (' + (geo.country || '—') + ')', { identifier, staffId: staff.id });
      return { ok: false, error: 'L\'accès au portail d\'administration est restreint depuis cet emplacement.' };
    }

    if (staff.mustChangePassword) {
      sessionStorage.setItem(PWCHANGE_PENDING, JSON.stringify({ staffId: staff.id, ts: Date.now() }));
      return { ok: true, mustChangePassword: true };
    }

    if (_mfaAEnroler(staff)) {
      sessionStorage.setItem(MFA_SETUP_PENDING, JSON.stringify({ staffId: staff.id, ts: Date.now() }));
      return { ok: true, mfaSetupRequired: true };
    }

    if (staff.mfaEnabled && !staff.mfaExempt) {
      sessionStorage.setItem(MFA_PENDING, JSON.stringify({ staffId: staff.id, ts: Date.now() }));
      return { ok: true, mfaRequired: true };
    }

    // Expiration du mot de passe (sauf superadmin)
    if (staff.role !== 'superadmin') {
      const pol = _getPwPolicy();
      if (pol.expiryEnabled && pol.expiryDays > 0) {
        const changedAt = staff.passwordChangedAt
          ? new Date(staff.passwordChangedAt).getTime()
          : new Date(staff.createdAt || 0).getTime();
        if (Date.now() - changedAt > pol.expiryDays * 86400000) {
          const token = _genToken();
          updateStaff(staff.id, { pwResetToken: token, pwResetTokenSent: new Date().toISOString() });
          const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
          // La BOUTIQUE publique, où la page s'ouvre dans n'importe quel navigateur : adm.sandriza.com
          // refuse les navigateurs (403), et un lien de courriel ne peut pas ouvrir l'application.
          const resetUrl = 'https://www.sandriza.com/#staff-pw-reset?token=' + encodeURIComponent(token);
          const _nomX = _esc(staff.firstName || ''), _bX = _esc(brand);
          const bodyHtml = _biP(
            _h2P('Votre mot de passe a expiré') + _pP('Bonjour <strong>' + _nomX + '</strong>,')
              + _pP('Le mot de passe de votre accès <strong>' + _bX + '</strong> a expiré (renouvellement exigé tous les ' + pol.expiryDays + ' jours).')
              + _btnP(resetUrl, 'Choisir un nouveau mot de passe')
              + '<p style="font-size:13px;color:#5E6478">Lien valable 24 heures, à usage unique. Vous n’avez rien demandé ? Prévenez la personne responsable des accès.</p>',
            _h2P('Your password has expired') + _pP('Hello <strong>' + _nomX + '</strong>,')
              + _pP('The password of your <strong>' + _bX + '</strong> access has expired (renewal required every ' + pol.expiryDays + ' days).')
              + _btnP(resetUrl, 'Choose a new password')
              + '<p style="font-size:13px;color:#5E6478">Link valid for 24 hours, single use. Did not ask for this? Tell the person in charge of access.</p>');
          await _staffSendEmail(staff.email, 'Mot de passe expiré — ' + brand + '  |  Password expired — ' + brand, bodyHtml, 'password_reset');
          return { ok: true, pwExpired: true, email: staff.email };
        }
      }
    }

    await setSession(staff);
    _noteLogin(staff.id);
    // (La connexion réussie est journalisée par le SERVEUR, dans session_activate.)
    return { ok: true, staff };
  };
const verifyMFALogin = async (token) => {
    const pending = (() => { try { return JSON.parse(sessionStorage.getItem(MFA_PENDING)); } catch { return null; } })();
    if (!pending || Date.now() - pending.ts > 5 * 60000) return { ok: false, error: 'Session MFA expirée — reconnectez-vous.' };
    const staff = getStaffById(pending.staffId);
    if (!staff) return { ok: false, error: 'Compte introuvable.' };
    /* ⚠⚠ LE CODE EST VÉRIFIÉ PAR LE SERVEUR DEPUIS LE 2026-09-29. Il l'était ICI,
       avec le secret que `staff_fetch_full` envoyait à chaque poste — donc le
       mot de passe seul ouvrait la session à qui appelait le serveur sans
       passer par cet écran. Le serveur compte aussi les essais (5 par session)
       et refuse de rejouer un code déjà servi. Le journal de l'échec est écrit
       LÀ-BAS : la session n'a pas encore le droit d'écrire grand-chose. */
    let rv;
    try { rv = await TursoDB.staffMfa('verifier', { code: String(token || '') }); }
    catch (e) {
      if (e && e.status === 401) return { ok: false, error: 'Session expirée — reconnectez-vous.' };
      return { ok: false, error: 'La vérification n’a pas pu joindre le serveur. Réessayez.' };
    }
    if (!rv || !rv.ok) {
      if (rv && rv.motif === 'essais') {
        sessionStorage.removeItem(MFA_PENDING); _clearPendingToken();
        return { ok: false, error: 'Trop de codes erronés — reconnectez-vous.' };
      }
      if (rv && rv.motif === 'code') {
        return { ok: false, error: rv.restant === 1 ? 'Code invalide. Dernier essai avant de devoir vous reconnecter.' : 'Code invalide. Réessayez.' };
      }
      return { ok: false, error: 'Le second facteur n’est pas configuré pour ce compte — adressez-vous à l’administrateur.' };
    }
    sessionStorage.removeItem(MFA_PENDING);
    // Le code passé, le serveur rend la liste ENTIÈRE (avant, seulement sa fiche).
    await _fetchFullFromServer();
    await setSession(getStaffById(staff.id) || staff);
    _noteLogin(staff.id);
    // (La connexion réussie est journalisée par le SERVEUR, dans session_activate.)
    return { ok: true, staff };
  };
const _b64uVersOctets = (x) => {
    let t = String(x || '').replace(/-/g, '+').replace(/_/g, '/');
    while (t.length % 4) t += '=';
    const b = atob(t); const u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return u.buffer;
  };
const _octetsVersB64u = (buf) => {
    const u = new Uint8Array(buf); let t = '';
    for (let i = 0; i < u.length; i++) t += String.fromCharCode(u[i]);
    return btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };
const cleDisponible = () => {
    try { return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create); } catch (e) { return false; }
  };
const _cleMotif = (e) => {
    const n = e && e.name;
    if (n === 'NotAllowedError') return 'Opération annulée, ou délai dépassé.';
    if (n === 'InvalidStateError') return 'Cette clé est déjà enregistrée pour ce compte.';
    if (n === 'SecurityError') return 'Ce domaine n’est pas autorisé pour les clés d’identification.';
    if (n === 'NotSupportedError') return 'Aucune méthode compatible sur ce poste.';
    return 'La clé d’identification n’a pas répondu.';
  };
const _cleAppel = async (mode, params) => {
    try { return await TursoDB.staffMfa(mode, params || {}); }
    catch (e) { return { ok: false, motif: (e && e.status === 401) ? 'session' : (e && e.status === 403 ? 'refus' : 'reseau') }; }
  };
const _clesDe = (u) => (u && Array.isArray(u.mfaClesResume)) ? u.mfaClesResume : [];
const _CLE_REFUS = 'elg_staff_cle_refus';
const _CLE_REFUS_JOURS = 30;
let _cleRefusCoquille = null;
const _coquille = () => { try { return (typeof window !== 'undefined' && window.sandrizaDesktop) || null; } catch (e) { return null; } };
const _cleRefusLire = () => {
    let a = {};
    try { const x = JSON.parse(localStorage.getItem(_CLE_REFUS)); if (x && typeof x === 'object') a = x; } catch (e) {}
    return Object.assign({}, _cleRefusCoquille || {}, a);
  };
const _cleRefusEcrire = (t) => {
    // Ménage : seuls les refus encore valides voyagent, vingt au plus.
    const lim = Date.now() - _CLE_REFUS_JOURS * 86400000;
    const o = {};
    Object.keys(t).filter(k => Date.parse(t[k]) > lim).slice(-20).forEach(k => { o[k] = t[k]; });
    _cleRefusCoquille = o;
    try { _lsSetOrig(_CLE_REFUS, JSON.stringify(o)); } catch (e) {}
    try { const D = _coquille(); if (D && D.menuSetReglage) Promise.resolve(D.menuSetReglage('cleRefus', o)).catch(() => {}); } catch (e) {}
  };
const _cleRefusPoste = (id) => {
    const t = _cleRefusLire()[String(id || '')];
    return !!t && Date.parse(t) > Date.now() - _CLE_REFUS_JOURS * 86400000;
  };
const _cleRefusNoter = (id, oui) => {
    const t = _cleRefusLire();
    if (oui) t[String(id)] = new Date().toISOString(); else delete t[String(id)];
    _cleRefusEcrire(t);
  };
const _CLE_POSTE_IDS = 'elg_staff_cle_poste_ids';
const _clePosteIds = () => { try { const a = JSON.parse(localStorage.getItem(_CLE_POSTE_IDS)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const _clePosteIdNoter = (id) => {
    if (!id) return;
    const a = _clePosteIds().filter(x => x !== id).concat([String(id)]);
    try { _lsSetOrig(_CLE_POSTE_IDS, JSON.stringify(a.slice(-40))); } catch (e) {}
  };
const _clesDuPosteDabord = (liste) => {
    const tout = Array.isArray(liste) ? liste : [];
    const ids = _clePosteIds();
    const ici = tout.filter(c => c && ids.includes(String(c.id)));
    return ici.length ? ici : tout;
  };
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
const _cleAProposer = (u) => {
    if (!(u && u.mfaEnabled && !u.mfaExempt && cleDisponible())) return false;
    if (_cleRefusPoste(u.id)) return false;
    if (_clesDe(u).length === 0) return !u.mfaCleProposee;
    return !_cleIci(u);
  };
const _clePropositionInfos = (u) => ({
    proposerCle: _cleAProposer(u),
    cleAutres: _clesDe(u).length,
    cleNom: _nomDuPoste(),
  });
const cleAjouter = async (nom) => {
    if (!cleDisponible()) return { ok: false, motif: 'indisponible', message: 'Ce poste ne propose pas de clé d’identification.' };
    const o = await _cleAppel('cle_creer_options');
    if (!o || !o.ok || !o.publicKey) return { ok: false, motif: (o && o.motif) || 'echec', message: 'Le serveur n’a pas ouvert l’enregistrement.' };
    const pk = o.publicKey;
    pk.challenge = _b64uVersOctets(pk.challenge);
    pk.user = Object.assign({}, pk.user, { id: _b64uVersOctets(pk.user.id) });
    pk.excludeCredentials = (pk.excludeCredentials || []).map(c => Object.assign({}, c, { id: _b64uVersOctets(c.id) }));
    let cr;
    try { cr = await navigator.credentials.create({ publicKey: pk }); }
    catch (e) { return { ok: false, motif: 'annule', message: _cleMotif(e) }; }
    if (!cr || !cr.response) return { ok: false, motif: 'annule', message: 'Aucune clé n’a été créée.' };
    const r = await _cleAppel('cle_enregistrer', {
      nom: String(nom || '').slice(0, 60),
      clientDataJSON: _octetsVersB64u(cr.response.clientDataJSON),
      attestationObject: _octetsVersB64u(cr.response.attestationObject),
      // Où vit la clé : Windows l'utilise pour aller droit au bon endroit (voir webauthn_transports).
      transports: (() => { try { return cr.response.getTransports ? cr.response.getTransports() : []; } catch (e) { return []; } })(),
      attache: cr.authenticatorAttachment || '' });
    if (!r || !r.ok) return { ok: false, motif: (r && r.motif) || 'echec', message: r && r.motif === 'deja'
      ? 'Ce poste a déjà une clé pour votre compte.'
      : (r && r.motif === 'concurrence' ? 'Vos clés ont changé au même moment ailleurs — réessayez.' : 'Le serveur a refusé cette clé.') };
    _clePosteIdNoter(r.id || _octetsVersB64u(cr.rawId));
    await _fetchFullFromServer();
    const moiC = getCurrentStaff();
    if (moiC) {
      if (Array.isArray(r.cles)) _mfaMiroir(moiC.id, { mfaClesResume: r.cles, mfaCleProposee: true });
      _clePosteNoter(getStaffById(moiC.id) || moiC, true);
      _cleRefusNoter(moiC.id, false);
    }
    return { ok: true, nb: r.nb, cles: r.cles || null };
  };
const cleDecliner = async () => {
    const me = getCurrentStaff();
    if (me) _cleRefusNoter(me.id, true);
    return { ok: true };
  };
const verifyMFAParCle = async () => {
    const pending = (() => { try { return JSON.parse(sessionStorage.getItem(MFA_PENDING)); } catch { return null; } })();
    if (!pending || Date.now() - pending.ts > 10 * 60000) return { ok: false, error: 'Session expirée — reconnectez-vous.' };
    const staff = getStaffById(pending.staffId);
    if (!staff) return { ok: false, error: 'Compte introuvable.' };
    const o = await _cleAppel('cle_options');
    if (!o || !o.ok || !o.publicKey) return { ok: false, error: o && o.motif === 'sans_cle' ? 'Aucune clé d’identification pour ce compte — utilisez le code.' : 'Le serveur n’a pas ouvert la vérification.' };
    const pk = o.publicKey;
    pk.challenge = _b64uVersOctets(pk.challenge);
    pk.allowCredentials = _clesDuPosteDabord(pk.allowCredentials).map(c => Object.assign({}, c, { id: _b64uVersOctets(c.id) }));
    let as;
    try { as = await navigator.credentials.get({ publicKey: pk }); }
    catch (e) { return { ok: false, annule: true, error: _cleMotif(e) }; }
    const v = await _cleAppel('cle_verifier', {
      id: _octetsVersB64u(as.rawId),
      clientDataJSON: _octetsVersB64u(as.response.clientDataJSON),
      authenticatorData: _octetsVersB64u(as.response.authenticatorData),
      signature: _octetsVersB64u(as.response.signature),
      attache: as.authenticatorAttachment || '' });
    if (!v || !v.ok) {
      if (v && v.motif === 'essais') { sessionStorage.removeItem(MFA_PENDING); _clearPendingToken(); return { ok: false, error: 'Trop d’essais refusés — reconnectez-vous.' }; }
      return { ok: false, error: 'Cette clé n’a pas été acceptée. Réessayez, ou utilisez le code.' };
    }
    sessionStorage.removeItem(MFA_PENDING);
    await _fetchFullFromServer();
    const u = getStaffById(staff.id) || staff;
    await setSession(u);
    _noteLogin(staff.id, true);
    _clePosteIdNoter(_octetsVersB64u(as.rawId));
    // (La connexion réussie est journalisée par le SERVEUR, dans session_activate.)
    return { ok: true, staff: u };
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
const prenomPoste = (id) => { const t = String(id || '').trim().toLowerCase(); return t ? (_prenomsLire()[t] || '') : ''; };
const clePosteConnue = (id) => {
    const t = String(id || '').trim().toLowerCase();
    return !!t && cleDisponible() && _clePosteLire().includes(t);
  };
const loginParCle = async (identifier) => {
    const id = String(identifier || '').trim();
    if (!id) return { ok: false, error: 'Entrez votre nom d’utilisateur.' };
    if (!cleDisponible()) return { ok: false, annule: true, error: 'Ce poste ne propose pas de clé d’identification.' };
    let o;
    try { o = await TursoDB.staffCleConnexion({ mode: 'options', identifier: id }); }
    catch (e) { return { ok: false, error: (e && e.status === 503 && e.message) || 'Erreur de connexion au serveur. Réessayez.' }; }
    if (!o || !o.ok || !o.publicKey) return { ok: false, error: 'Le serveur n’a pas ouvert la vérification.' };
    const pk = o.publicKey;
    pk.challenge = _b64uVersOctets(pk.challenge);
    pk.allowCredentials = _clesDuPosteDabord(pk.allowCredentials).map(c => Object.assign({}, c, { id: _b64uVersOctets(c.id) }));
    let as;
    try { as = await navigator.credentials.get({ publicKey: pk }); }
    catch (e) { return { ok: false, annule: true, error: _cleMotif(e) }; }
    let v;
    try {
      v = await TursoDB.staffCleConnexion({ mode: 'verifier', identifier: id, billet: o.billet,
        id: _octetsVersB64u(as.rawId),
        clientDataJSON: _octetsVersB64u(as.response.clientDataJSON),
        authenticatorData: _octetsVersB64u(as.response.authenticatorData),
        signature: _octetsVersB64u(as.response.signature),
        attache: as.authenticatorAttachment || '' });
    } catch (e) {
      if (e && /^geo_refuse/.test(String(e.message || ''))) return { ok: false, error: _geoRefusTexte() };
      if (e && e.message === 'compte_verrouille_gardien') return { ok: false, error: 'Ce compte est verrouillé par le gardien de sécurité. Le propriétaire a été averti : le déverrouillage se fait par le lien reçu dans l’alerte.' };
      return { ok: false, error: (e && e.status === 503 && e.message) || 'Erreur de connexion au serveur. Réessayez.' };
    }
    if (!v || !v.ok || !v.token) return { ok: false, error: 'Cette clé n’a pas été acceptée. Entrez votre mot de passe.' };
    RateLimit.clearFailures(_RL_NS, _rlId(id));
    _setPendingToken(v.token);
    await _fetchFullFromServer(v.token);
    _staffLoaded = true;
    const staff = getStaffById(v.staffId);
    if (!staff) { _clearPendingToken(); return { ok: false, error: 'Compte introuvable.' }; }
    if (!staff.active) { _clearPendingToken(); return { ok: false, error: 'Ce compte est désactivé.' }; }
    const geo = await _checkGeoRestriction(staff);
    if (!geo.ok) {
      _clearPendingToken();
      await addLog('login_blocked_geo', 'Connexion bloquée — emplacement non autorisé (' + (geo.country || '—') + ')', { identifier: id, staffId: staff.id });
      return { ok: false, error: 'L’accès au portail d’administration est restreint depuis cet emplacement.' };
    }
    if (staff.mustChangePassword) {
      sessionStorage.setItem(PWCHANGE_PENDING, JSON.stringify({ staffId: staff.id, ts: Date.now() }));
      return { ok: true, mustChangePassword: true };
    }
    await setSession(staff);
    _noteLogin(staff.id, true);
    _clePosteIdNoter(_octetsVersB64u(as.rawId));
    // (La connexion réussie est journalisée par le SERVEUR, dans session_activate.)
    return { ok: true, staff };
  };
const logout = async () => {
    await addLog('logout', 'Déconnexion');
    /* ⚠ (2026-12-09, sa capture en se déconnectant : « Sauvegarde dans le nuage échouée (liste : audit_logs) ») L'entrée
       « Déconnexion » partait SANS être attendue : la session était effacée puis révoquée pendant l'envoi, et le serveur
       refusait l'écriture (HTTP 401, deux fois au journal de connexion). ➡ On attend l'envoi, 5 s au plus, AVANT de
       fermer la session. */
    if (_dernierEnvoiLog) { try { await Promise.race([_dernierEnvoiLog, new Promise((ok) => setTimeout(ok, 5000))]); } catch (e) {} }
    const sess = getSession();
    clearSession();
    if (sess?.token) { try { await TursoDB.sessionRevoke(sess.token); } catch {} }
    window.location.hash = '#secure-login';
    App.render();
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
const _MFA_SETUP_SECRET_KEY = 'elg_mfa_setup_secret_';
const initMFASetup = async (id) => {
    const s = getStaffById(id);
    if (!s) return null;
    let rd;
    try { rd = await TursoDB.staffMfa('enrol_debut', { staffId: id }); }
    catch (e) { return null; }
    if (!rd || !rd.ok || !rd.secret) return null;
    const secret = rd.secret;
    const issuer = (localStorage.getItem('elg_brand_name') || 'SANDRIZA').replace(/\s+/g, '');
    const label  = encodeURIComponent(issuer + ':' + s.email);
    /* ⚠⚠ LE CODE QR SE DESSINE ICI DEPUIS LE 2026-09-11, ET C'ÉTAIT UNE FUITE.
       On construisait `https://api.qrserver.com/...?data=<URI otpauth>` — et cette
       URI CONTIENT LE SECRET TOTP EN CLAIR. À chaque configuration d'un second
       facteur, la clé partait chez un inconnu : dans son journal d'accès, dans ses
       sauvegardes, et dans tout ce qui se trouve entre les deux. Le repli allait
       même en chercher un SECOND (quickchart.io) — deux tiers pour une même clé.
       ⚠ UN SECOND FACTEUR EST CENSÉ PROTÉGER LE COMPTE QUAND LE MOT DE PASSE A
       FUITÉ. Celui dont la clé est communiquée à un tiers déplace la confiance au
       lieu de l'ajouter.
       ⚠ ET ÇA NE MARCHAIT PAS HORS LIGNE : sur un poste de boutique sans réseau à
       cet instant, l'image manquait et personne ne pouvait se doter d'un second
       facteur. Voir `assets/js/qr.js`, éprouvé par `tools/check/banc-qr.js` (la
       matrice y est décodée à l'envers et comparée au texte d'origine).
       ⚠ L'URI N'EST PLUS ENCODÉE POUR UNE ADRESSE : elle part telle quelle dans le
       code QR, comme les applications d'authentification l'attendent. */
    const uri = 'otpauth://totp/' + label + '?secret=' + secret
      + '&issuer=' + encodeURIComponent(issuer) + '&algorithm=SHA1&digits=6&period=30';
    /* ⚠ SI L'ENCODEUR N'EST PAS LÀ (page partielle, module non chargé), on rend une
       chaîne VIDE et l'écran montre la clé à recopier. Aucun repli vers un service
       extérieur : ce serait rouvrir la porte qu'on vient de fermer. */
    let qrSvg = '';
    try { if (typeof QR !== 'undefined' && QR.qrSvg) qrSvg = QR.qrSvg(uri); } catch (e) { qrSvg = ''; }
    return { secret, qrSvg };
  };
const _mfaMiroir = (id, champs) => {
    const users = getStaffUsers();
    const i = users.findIndex(u => u.id === id);
    if (i < 0) return;
    users[i] = { ...users[i], ...champs };
    _lsSetOrig(STAFF_KEY, JSON.stringify(users));
  };
const confirmMFASetup = async (id, token) => {
    const s = getStaffById(id);
    if (!s) return { ok: false, error: 'Compte introuvable.' };
    let rc;
    try { rc = await TursoDB.staffMfa('enrol_confirmer', { staffId: id, code: String(token || '') }); }
    catch (e) {
      if (e && e.status === 403) return { ok: false, error: 'Réservé à l’administrateur général.' };
      return { ok: false, error: 'La liaison n’a pas pu joindre le serveur. Réessayez.' };
    }
    if (!rc || !rc.ok) {
      if (rc && rc.motif === 'non_initialise') return { ok: false, error: 'La liaison a expiré — recommencez.' };
      return { ok: false, error: 'Code invalide. Réessayez.' };
    }
    sessionStorage.removeItem(_MFA_SETUP_SECRET_KEY + id);
    _mfaMiroir(id, { mfaEnabled: true, mfaReinit: false, requireMfaSetup: false });
    return { ok: true };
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
const connexionContexte = () => {
    let t = {};
    try { t = JSON.parse(localStorage.getItem('elg_login_theme')) || {}; } catch (e) {}
    const su = localStorage.getItem('elg_staff_remember_user') || '';
    return {
      ok: true,
      theme: {
        bgFrom:    t.bgFrom        || '#191238',
        bgMid:     t.bgMid         || '#2b2262',
        logoFrom:  t.logoGradFrom  || '#4f46e5',
        logoTo:    t.logoGradTo    || '#7c3aed',
        titre:     t.titleColor    || '#f5e6d0',
        sous:      t.subtitleColor || 'rgba(236,229,217,0.92)',
        sousTexte: t.subtitleText  || 'Panneau d’administration',
        btnFrom:   t.btnGradFrom   || '#1a1207',
        btnTo:     t.btnGradTo     || '#3d2810',
        btnTexte:  t.btnTextColor  || '#f5e6d0',
      },
      marque: {
        nom:    localStorage.getItem('elg_brand_name')  || 'SANDRIZA',
        lettre: localStorage.getItem('elg_logo_letter') || 'É',
        logo:   localStorage.getItem('elg_logo_login')  || localStorage.getItem('elg_logo_admin') || '',
      },
      /* Le nom d'utilisateur mémorisé, et donc AUSSI l'état de la case : la
         cocher sans le champ rempli, ou l'inverse, mentirait sur ce que le poste
         a retenu. */
      prefill:  su,
      souvenir: !!su,
      /* Le seuil du casse-tête dépend du NOM D'UTILISATEUR, pas du poste : la
         fenêtre le redemandera à la frappe (`connexion:captchaRequis`). */
      captchaRequis: su ? _captchaRequiredFor(su) : false,
      verrouille:    su ? _staffLocked(su) : false,
      // Ce poste connaît une clé pour ce nom : l'écran retire le mot de passe.
      cle:           su ? clePosteConnue(su) : false,
      // (2026-11-28) le prénom retenu sur ce poste pour ce nom (jamais demandé au serveur) : « Bon retour, Prénom ».
      prenom:        su ? prenomPoste(su) : '',
      // (2026-10-20) Pourquoi la dernière session de ce poste a été fermée (« autre_poste » + l'heure), si on le sait.
      fermeture: (() => { try { return JSON.parse(localStorage.getItem('elg_cnx_fermeture') || 'null'); } catch (e) { return null; } })(),
    };
  };
const connexionCaptchaRequis = (id) => ({
    ok: true,
    requis: _captchaRequiredFor(String(id || '')),
    verrouille: _staffLocked(String(id || '')),
    cle: clePosteConnue(id),
  });
const connexionEntrer = async (id, pw, souvenir, captchaResolu) => {
    const identifier = String(id || '').trim();
    const motdepasse = String(pw == null ? '' : pw);
    if (!identifier || !motdepasse) {
      return { ok: false, motif: 'vide', message: 'Nom d’utilisateur et mot de passe sont requis.', ton: 'rouge' };
    }
    /* ⚠ LE CASSE-TÊTE EST AUSSI PEU VÉRIFIABLE QU'AVANT, ET IL FAUT LE DIRE.
       Aujourd'hui il tient dans une variable de module de la page
       (`_captchaSolved`) ; là il tient dans la fenêtre. Dans les deux cas, ce
       n'est pas lui qui garde la porte — c'est le verrou de 15 minutes après 5
       échecs, qui vit côté `RateLimit`. Le casse-tête ralentit un bourrage à la
       main ; le déplacer ne retire donc aucune garantie, parce qu'il n'en
       apportait aucune. */
    if (_captchaRequiredFor(identifier) && !captchaResolu) {
      return { ok: false, motif: 'captcha', captchaRequis: true,
        message: 'Veuillez compléter la vérification de sécurité avant de réessayer.', ton: 'rouge' };
    }
    if (souvenir) localStorage.setItem('elg_staff_remember_user', identifier);
    else localStorage.removeItem('elg_staff_remember_user');

    const res = await login(identifier, motdepasse, _activeMagicToken);

    if (!res.ok) {
      const st = RateLimit.getStatus(RL_STAFF_NS, _rlId(identifier));
      if (st.locked) {
        const mins = Math.max(1, Math.ceil(st.secondsLeft / 60));
        return { ok: false, motif: 'verrou', minutes: mins, captchaRequis: false,
          message: 'Compte temporairement verrouillé. Trop de tentatives échouées — réessayez dans '
            + mins + ' minute' + (mins > 1 ? 's' : '') + '.', ton: 'rouge' };
      }
      const restant = Math.max(0, LOCK_MAX - st.count);
      return { ok: false, motif: 'refus', restant: restant,
        captchaRequis: _captchaRequiredFor(identifier),
        message: res.error || 'Identifiants invalides.',
        /* ⚠ LE TON CHANGE AVANT LE VERROU, PAS AU MOMENT DU VERROU : quand il
           reste deux essais, l'orange dit « attention » pendant qu'on peut
           encore agir. Le rouge au cinquième essai n'aurait plus rien à
           prévenir. */
        ton: (restant > 0 && restant <= WARN_REMAINING) ? 'orange' : 'rouge' };
    }

    /* Les portes qui suivent le mot de passe. On les NOMME plutôt que de rendre
       une route : la fenêtre n'a pas à connaître les `#hash` du site. */
    if (res.mustChangePassword) return { ok: true, suite: 'motdepasse' };
    if (res.pwExpired) {
      return { ok: true, suite: 'expire', courriel: res.email || '',
        message: 'Votre mot de passe a expiré. Un courriel de renouvellement a été envoyé à '
          + (res.email || 'votre adresse') + '. Suivez le lien pour en créer un nouveau.' };
    }
    if (res.mfaSetupRequired) return { ok: true, suite: 'mfaConfig' };
    if (res.mfaRequired) {
      const pm = (() => { try { return JSON.parse(sessionStorage.getItem(MFA_PENDING)); } catch { return null; } })();
      const pu = pm && getStaffById(pm.staffId);
      return { ok: true, suite: 'mfa', secondes: Math.round(MFA_DEADLINE_MS / 1000),
        cle: _clesDe(pu).length > 0 && cleDisponible() };
    }
    return { ok: true, suite: 'entre', prenom: nomsDe(res.staff).prenom };
  };
const connexionMfa = async (code) => {
    const t = String(code || '').replace(/\D/g, '');
    if (t.length !== 6) return { ok: false, motif: 'forme', message: 'Entrez le code à 6 chiffres.' };
    let res;
    try { res = await verifyMFALogin(t); }
    catch (e) { return { ok: false, motif: 'panne', message: 'La vérification a échoué. Réessayez.' }; }
    if (!res || !res.ok) return { ok: false, motif: 'refus', message: (res && res.error) || 'Code invalide.' };
    return Object.assign({ ok: true, prenom: nomsDe(res.staff).prenom }, _clePropositionInfos(res.staff));
  };
const connexionCle = async () => {
    let res;
    try { res = await verifyMFAParCle(); }
    catch (e) { return { ok: false, motif: 'panne', message: 'La vérification a échoué. Réessayez.' }; }
    if (!res || !res.ok) return { ok: false, motif: res && res.annule ? 'annule' : 'refus', message: (res && res.error) || 'Clé refusée.' };
    return { ok: true, prenom: nomsDe(res.staff).prenom };
  };
const connexionCleEntrer = async (id, souvenir) => {
    const identifier = String(id || '').trim();
    if (!identifier) return { ok: false, motif: 'cleVide', message: 'Entrez votre nom d’utilisateur.', ton: 'rouge', motDePasse: true };
    if (souvenir) localStorage.setItem('elg_staff_remember_user', identifier);
    else localStorage.removeItem('elg_staff_remember_user');
    let res;
    try { res = await loginParCle(identifier); }
    catch (e) { return { ok: false, motif: 'panne', message: 'La vérification a échoué. Entrez votre mot de passe.', ton: 'rouge', motDePasse: true }; }
    if (!res || !res.ok) {
      /* ⚠ Des motifs PROPRES à la clé : la fenêtre traduit par motif, et
         « refus » y veut dire « nom ou mot de passe incorrect ». */
      return { ok: false, motif: res && res.annule ? 'cleAnnule' : 'cleRefus', motDePasse: true, ton: res && res.annule ? 'sombre' : 'rouge',
        message: res && res.annule
          ? ((res.error ? res.error + ' ' : '') + 'Vous pouvez aussi entrer votre mot de passe.')
          : ((res && res.error) || 'Clé refusée. Entrez votre mot de passe.') };
    }
    if (res.mustChangePassword) return { ok: true, suite: 'motdepasse' };
    return { ok: true, suite: 'entre', prenom: nomsDe(res.staff).prenom };
  };
const connexionCleAjouter = async (nom) => {
    const r = await cleAjouter(nom);
    return r.ok ? { ok: true, nb: r.nb } : { ok: false, motif: r.motif, message: r.message };
  };
const connexionCleDecliner = async () => cleDecliner();
const connexionMfaAbandon = async () => {
    try { _mfaTimedOut = false; await _mfaTimeout(); } catch (e) {}
    return { ok: true };
  };
const connexionOubli = () => ({
    ok: true,
    /* Le courriel de l'entreprise, s'il est connu du poste : « demandez à un
       administrateur » sans dire à qui est un conseil qui ne se suit pas. */
    contact: localStorage.getItem('elg_biz_email') || '',
    marque: localStorage.getItem('elg_brand_name') || 'SANDRIZA',
  });
const connexionNip = async (nip) => {
    const v = String(nip || '').replace(/\D/g, '');
    if (v.length < 4) return { ok: false, motif: 'forme', message: 'Le NIP est trop court.' };
    let r = null;
    try { r = await TursoDB.maintenanceNip(v); }
    catch (e) { return { ok: false, motif: 'panne', message: 'Le serveur n’a pas répondu.' }; }
    if (!r || !r.ok) {
      const reste = (r && typeof r.restant === 'number') ? r.restant : null;
      return { ok: false, motif: (r && r.motif) || 'refus',
        restant: reste,
        message: (r && r.message) || ('NIP refusé.'
          + (reste !== null ? ' Il reste ' + reste + ' tentative' + (reste > 1 ? 's' : '') + '.' : '')) };
    }
    return { ok: true, message: 'Maintenance levée. Vous pouvez vous connecter.' };
  };
const connexionMaintenance = async () => {
    let r = null;
    try { r = await TursoDB.maintenanceEtat(); } catch (e) { return { ok: false, motif: 'panne' }; }
    if (!r || !r.ok) return { ok: false, motif: 'panne' };
    return { ok: true, actif: !!r.actif, phrase: r.phrase || '' };
  };
const connexionEcranWeb = (quoi) => {
    const routes = {
      mfaConfig:  '#staff-mfa-setup',
      motdepasse: '#staff-pw-change',
      mfa:        '#staff-mfa',
      connexion:  '#secure-login',
    };
    const h = routes[String(quoi || '')];
    if (!h) return { ok: false, motif: 'inconnu', message: 'Écran inconnu : ' + quoi };
    window.location.hash = h;
    try { App.render(); } catch (e) {}
    return { ok: true, route: h };
  };
const connexionOuvrir = () => {
    try { App.chargement('Ouverture de votre panneau…'); } catch (e) {}
    window.location.hash = '#admin';
    try { App.render(); } catch (e) {}
    /* ⚠⚠ C'EST LA PAGE QUI FERME LA FENÊTRE DE CONNEXION, PAS ELLE-MÊME. Elle
       serait la seule des 95 fenêtres à s'appuyer sur `window.close()`, et une
       porte qui ne se refermerait pas laisserait derrière le tableau de bord un
       formulaire vivant, une veille de maintenance qui tourne, et la possibilité
       d'ouvrir une seconde session par-dessus la sienne.
       ⚠ ET APRÈS `App.render()`, jamais avant : fermée d'abord, on verrait
       l'écran de connexion web une fraction de seconde avant le panneau —
       exactement le clignotement du #38, mais à l'entrée. */
    try {
      const d = window.sandrizaDesktop;
      if (d && typeof d.fermerConnexion === 'function') d.fermerConnexion();
    } catch (e) {}
    return { ok: true };
  };
const _cnxEnAttente = (cle) => {
    let p = null;
    try { p = JSON.parse(sessionStorage.getItem(cle)); } catch (e) { return null; }
    if (!p || !p.staffId) return null;
    return getStaffById(p.staffId) || null;
  };
const _cnxApres = async (staff) => {
    const u = getStaffById(staff.id) || staff;
    if (!u.securityQ1 || !u.securityQ2 || !u.securityAnswersSet) {
      sessionStorage.setItem(SECURITY_SETUP_PENDING, JSON.stringify({ staffId: u.id }));
      return { ok: true, suite: 'questions', prenom: nomsDe(u).prenom };
    }
    if (_mfaAEnroler(u)) {
      sessionStorage.setItem(MFA_SETUP_PENDING, JSON.stringify({ staffId: u.id, ts: Date.now() }));
      return { ok: true, suite: 'mfaConfig', prenom: nomsDe(u).prenom };
    }
    /* ⚠ LE CODE ÉTAIT SAUTÉ ICI (vu le 2026-09-29) : après un mot de passe imposé
       ou les questions, un compte AVEC second facteur entrait sans le donner.
       Le serveur le demande maintenant — il faut donc le demander aussi. */
    if (u.mfaEnabled && !u.mfaExempt) {
      sessionStorage.setItem(MFA_PENDING, JSON.stringify({ staffId: u.id, ts: Date.now() }));
      return { ok: true, suite: 'mfa', secondes: Math.round(MFA_DEADLINE_MS / 1000) };
    }
    await setSession(u);
    _noteLogin(u.id);
    return { ok: true, suite: 'entre', prenom: nomsDe(u).prenom };
  };
const connexionMfaConfig = async () => {
    const staff = _cnxEnAttente(MFA_SETUP_PENDING);
    if (!staff) return { ok: false, motif: 'expire', message: 'Session expirée — reconnectez-vous.' };
    const info = await initMFASetup(staff.id);
    if (!info) return { ok: false, motif: 'echec', message: 'La configuration n’a pas pu démarrer.' };
    return {
      ok: true,
      prenom: nomsDe(staff).prenom,
      secret: info.secret,
      secretGroupe: (info.secret.match(/.{1,4}/g) || []).join(' '),
      /* ⚠ LE DESSIN VOYAGE, PLUS L ADRESSE. La fenêtre native recevait une URL
         de service tiers contenant le secret ; elle reçoit maintenant le code QR
         déjà dessiné (SVG), qui ne sort de nulle part. */
      qrSvg: info.qrSvg,
    };
  };
const connexionMfaConfigConfirmer = async (code) => {
    const t = String(code || '').replace(/\D/g, '');
    if (t.length !== 6) return { ok: false, motif: 'forme', message: 'Entrez le code à 6 chiffres.' };
    const staff = _cnxEnAttente(MFA_SETUP_PENDING);
    if (!staff) return { ok: false, motif: 'expire', message: 'Session expirée — reconnectez-vous.' };
    let res;
    try { res = await confirmMFASetup(staff.id, t); }
    catch (e) {
      return { ok: false, motif: 'panne',
        message: 'Erreur technique : ' + ((e && e.message) || 'WebCrypto requis (HTTPS).') };
    }
    if (!res || !res.ok) return { ok: false, motif: 'refus', message: (res && res.error) || 'Code invalide.' };
    sessionStorage.removeItem(MFA_SETUP_PENDING);
    // Enrôlé, la session a franchi le second facteur : la liste entière se lit.
    await _fetchFullFromServer();
    const u = getStaffById(staff.id) || staff;
    await setSession(u);
    _noteLogin(staff.id);
    // (La connexion réussie est journalisée par le SERVEUR, dans session_activate.)
    // Enrôlé à l'instant : c'est LE moment de proposer la clé.
    return Object.assign({ ok: true, suite: 'entre', prenom: nomsDe(u).prenom }, _clePropositionInfos(u));
  };
const connexionMdpDonnees = () => {
    const staff = _cnxEnAttente(PWCHANGE_PENDING);
    if (!staff) return { ok: false, motif: 'expire', message: 'Session expirée — reconnectez-vous.' };
    const pol = _getPwPolicy();
    /* Les exigences viennent de la POLITIQUE, pas d'un texte figé : elle est
       configurable, et une liste écrite en dur mentirait dès qu'on la change. */
    const ex = ['Au moins ' + pol.minLength + ' caractères'];
    if (pol.requireUpper)   ex.push('1 majuscule');
    if (pol.requireNumber)  ex.push('1 chiffre');
    if (pol.requireSpecial) ex.push('1 caractère spécial');
    return { ok: true, prenom: nomsDe(staff).prenom, exigences: ex };
  };
const connexionMdpEcrire = async (pw1, pw2) => {
    const a = String(pw1 == null ? '' : pw1);
    const b = String(pw2 == null ? '' : pw2);
    const staff = _cnxEnAttente(PWCHANGE_PENDING);
    if (!staff) return { ok: false, motif: 'expire', message: 'Session expirée — reconnectez-vous.' };
    if (a !== b) return { ok: false, motif: 'discordance', message: 'Les mots de passe ne correspondent pas.' };
    const pv = _validatePassword(a, staff);
    if (!pv.ok) return { ok: false, motif: 'politique', message: pv.errors.join(' · '), details: pv.errors };
    /* ⚠ ON ATTEND LE VERDICT DU SERVEUR. C'est lui qui hache et qui refuse une
       réutilisation. Enchaîner sans attendre annoncerait « mot de passe mis à
       jour » alors qu'il ne l'est pas — et on chercherait longtemps pourquoi
       l'ancien fonctionne encore. */
    const r = await _applyPwChange(staff.id, a);
    if (!r || !r.ok) {
      return { ok: false, motif: (r && r.refused) || 'echec',
        message: (r && r.refused === 'password_reused')
          ? 'Ce mot de passe a déjà été utilisé. Choisissez-en un autre.'
          : 'Le mot de passe n’a pas pu être enregistré ('
            + ((r && (r.error || r.refused)) || 'échec') + '). Réessayez.' };
    }
    sessionStorage.removeItem(PWCHANGE_PENDING);
    try { await addLog('action', 'Mot de passe changé à la 1re connexion', { staffId: staff.id, email: staff.email }); } catch (e) {}
    return await _cnxApres(staff);
  };
const connexionQuestionsDonnees = () => {
    const staff = _cnxEnAttente(SECURITY_SETUP_PENDING);
    if (!staff) return { ok: false, motif: 'expire', message: 'Session expirée — reconnectez-vous.' };
    return { ok: true, prenom: nomsDe(staff).prenom, questions: SECURITY_QUESTIONS.slice() };
  };
const connexionQuestionsEcrire = async (q1, a1r, q2, a2r) => {
    const staff = _cnxEnAttente(SECURITY_SETUP_PENDING);
    if (!staff) return { ok: false, motif: 'expire', message: 'Session expirée — reconnectez-vous.' };
    const Q1 = String(q1 || '').trim(), Q2 = String(q2 || '').trim();
    const A1 = String(a1r || '').trim(), A2 = String(a2r || '').trim();
    if (!Q1) return { ok: false, motif: 'q1', message: 'Veuillez choisir la question 1.' };
    if (!Q2) return { ok: false, motif: 'q2', message: 'Veuillez choisir la question 2.' };
    if (Q1 === Q2) return { ok: false, motif: 'memeq', message: 'Les deux questions doivent être différentes.' };
    if (A1.length < 3) return { ok: false, motif: 'a1', message: 'La réponse 1 doit comporter au moins 3 caractères.' };
    if (A2.length < 3) return { ok: false, motif: 'a2', message: 'La réponse 2 doit comporter au moins 3 caractères.' };
    if (A1.toLowerCase() === A2.toLowerCase()) {
      return { ok: false, motif: 'memea', message: 'Les deux réponses doivent être différentes.' };
    }
    /* ⚠ La réponse ne doit pas contenir le nom, le prénom ni le nom d'usager.
       Le contrôle « ni un fragment du mot de passe » N'EXISTE PLUS et ne doit pas
       revenir : il exigeait le mot de passe en clair, qui n'est nulle part. Le
       laisser aurait comparé les réponses à une chaîne vide en donnant l'illusion
       d'un contrôle. */
    const x1 = A1.toLowerCase(), x2 = A2.toLowerCase();
    const interdits = [staff.firstName, staff.lastName, staff.username]
      .filter(Boolean).map((v) => String(v).toLowerCase());
    for (const b of interdits) {
      if (b.length >= 2 && x1.indexOf(b) >= 0) {
        return { ok: false, motif: 'a1nom', message: 'Réponse 1 : ne peut pas contenir votre nom ou nom d’utilisateur.' };
      }
      if (b.length >= 2 && x2.indexOf(b) >= 0) {
        return { ok: false, motif: 'a2nom', message: 'Réponse 2 : ne peut pas contenir votre nom ou nom d’utilisateur.' };
      }
    }
    updateStaff(staff.id, { securityQ1: Q1, securityA1: x1, securityQ2: Q2, securityA2: x2 });
    sessionStorage.removeItem(SECURITY_SETUP_PENDING);
    try { await addLog('action', 'Questions de sécurité configurées à la 1re connexion', { staffId: staff.id, email: staff.email }); } catch (e) {}
    /* ⚠ ON NE REPASSE PAS PAR `_cnxApres` : il vérifie justement les questions,
       et la lecture qui suit une écriture peut ne pas encore les voir — on
       tournerait en rond sur cet écran. On enchaîne donc directement sur ce qui
       RESTE : les deux facteurs, ou le panneau. */
    const u = getStaffById(staff.id) || staff;
    if (_mfaAEnroler(u)) {
      sessionStorage.setItem(MFA_SETUP_PENDING, JSON.stringify({ staffId: u.id, ts: Date.now() }));
      return { ok: true, suite: 'mfaConfig', prenom: nomsDe(u).prenom };
    }
    /* ⚠ LE CODE ÉTAIT SAUTÉ ICI (vu le 2026-09-29) : après un mot de passe imposé
       ou les questions, un compte AVEC second facteur entrait sans le donner.
       Le serveur le demande maintenant — il faut donc le demander aussi. */
    if (u.mfaEnabled && !u.mfaExempt) {
      sessionStorage.setItem(MFA_PENDING, JSON.stringify({ staffId: u.id, ts: Date.now() }));
      return { ok: true, suite: 'mfa', secondes: Math.round(MFA_DEADLINE_MS / 1000) };
    }
    await setSession(u);
    _noteLogin(u.id);
    return { ok: true, suite: 'entre', prenom: nomsDe(u).prenom };
  };
let _staffLoaded = false;
const _fetchFullFromServer = async (token) => {
    try {
      const json = await TursoDB.staffFetchFull(token);
      if (Array.isArray(json.staff)) { _lsSetOrig('elg_staff_users', JSON.stringify(json.staff)); return true; }
      return false;
    } catch (e) { console.error('[Staff] Échec du chargement du personnel :', e.message); return false; }
  };
const _esc = (t) => String(t == null ? '' : t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const _clearMfaTimers = () => {
    if (_mfaTimeoutTimer)     { clearTimeout(_mfaTimeoutTimer);      _mfaTimeoutTimer = null; }
    if (_mfaCountdownInterval){ clearInterval(_mfaCountdownInterval);_mfaCountdownInterval = null; }
  };
const _mfaTimeout = async () => {
    if (_mfaTimedOut) return;
    _mfaTimedOut = true;
    _clearMfaTimers();
    const pending = (() => { try { return JSON.parse(sessionStorage.getItem(MFA_PENDING)); } catch { return null; } })();
    const tok = _getPendingToken();
    if (tok) { try { await TursoDB.sessionRevoke(tok); } catch {} }
    _clearPendingToken();
    clearSession();                              // retire SESSION_KEY + MFA_PENDING
    sessionStorage.removeItem(MFA_SETUP_PENDING);
    sessionStorage.removeItem(PWCHANGE_PENDING);
    try { await addLog('mfa_timeout', 'Délai MFA dépassé (60 s) — session effacée', pending?.staffId ? { staffId: pending.staffId } : {}); } catch {}
    Toast.show('Délai de vérification dépassé — veuillez vous reconnecter.', 'error');
    window.location.hash = '#secure-login';
    App.render();
  };
return Object.assign({}, env.Staff, { connexionContexte, connexionCaptchaRequis, connexionEntrer, connexionMfa, connexionMfaAbandon, connexionOubli, connexionNip, connexionMaintenance, connexionEcranWeb, connexionOuvrir, connexionMfaConfig, connexionCle, connexionCleEntrer, connexionCleAjouter, connexionCleDecliner, connexionMfaConfigConfirmer, connexionMdpDonnees, connexionMdpEcrire, connexionQuestionsDonnees, connexionQuestionsEcrire, noterActivite, resterConnecte, fermerMaintenant, getSession });
})();
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const _SEEN_KEYS = { orders: 'elg_orders_seen', users: 'elg_users_seen' };
const _seenGet = (table) => {
    try { return new Set(JSON.parse(localStorage.getItem(_SEEN_KEYS[table]) || '[]')); }
    catch { return new Set(); }
  };
const _seenSet = (table, ids) => {
    try { localStorage.setItem(_SEEN_KEYS[table], JSON.stringify([...new Set(ids)])); } catch {}
  };
const staffVerifyPassword  = (identifier, password, magic) => call('staff_verify_password', { identifier, password, magic: magic || '' });
const staffCleConnexion    = (params) => call('staff_cle_connexion', params || {});
const maintenanceEtat      = () => call('maintenance_etat', {});
const maintenanceNip       = (nip) => call('maintenance_nip', { nip: String(nip || '') });
const staffFetchFull       = (token) => call('staff_fetch_full', token ? { session: token } : {});
const staffMfa             = (mode, params) => call('staff_mfa', Object.assign({ mode }, params || {}));
let _carriersFullLoaded = false;
let _productsAttempted = false;
const sessionActivate      = (token) => call('session_activate', { session: token });
const sessionRevoke        = (token) => call('session_revoke', { session: token });
const _LOGO_RENOMMES = {
    logo_store:          { 'https://www.sandriza.com/assets/marque/nouveau/logo-fr.png': 'https://www.sandriza.com/assets/marque/nouveau/logo-boutique-fr.png' },
    logo_store_en:       { 'https://www.sandriza.com/assets/marque/nouveau/logo-en.png': 'https://www.sandriza.com/assets/marque/nouveau/logo-boutique-en.png' },
    logo_login:          { 'https://www.sandriza.com/assets/marque/nouveau/logo-fr.png': 'https://www.sandriza.com/assets/marque/nouveau/logo-connexion-v2-fr.png', 'https://www.sandriza.com/assets/marque/nouveau/logo-connexion-fr.png': 'https://www.sandriza.com/assets/marque/nouveau/logo-connexion-v2-fr.png' },
    logo_transparent:    { 'https://www.sandriza.com/assets/marque/nouveau/logo-fr.png': 'https://www.sandriza.com/assets/marque/nouveau/logo-boutique-fr.png' },
    logo_transparent_en: { 'https://www.sandriza.com/assets/marque/nouveau/logo-en.png': 'https://www.sandriza.com/assets/marque/nouveau/logo-boutique-en.png' },
  };
const _CFG_MAP = {
    // Clés API
    fal_key:'elg_fal_key', groq_key:'elg_gemini_key', hf_key:'elg_hf_key',
    fal_solde:'elg_fal_solde', fal_solde_maj:'elg_fal_solde_maj',
    photoroom_key:'elg_photoroom_key',
    photoroom_sandbox_key:'elg_photoroom_sandbox_key',
    /* ⚠ ÉCRITURE IA — `ia_texte_cle` N'EST PAS ICI, ET C'EST VOULU. La clé
       Anthropic ne descend jamais dans la page : seule `ia-texte-proxy.php` la
       lit, au serveur. Ce qui figure ici, ce sont ses deux compagnons NON
       secrets : les quatre derniers caractères (de quoi dire à l'écran « une clé
       est enregistrée, et c'est celle-là »), et le plafond mensuel en dollars.
       Y ajouter `ia_texte_cle` la remettrait dans `localStorage` à chaque
       chargement — la fuite fal.ai, refaite volontairement. */
    ia_texte_cle_fin:'elg_ia_texte_fin', ia_texte_budget:'elg_ia_texte_budget',
    // la clé de lecture du solde fal.ai : seule sa TRACE (4 caractères) descend, jamais la clé
    fal_lecture_cle_fin:'elg_fal_lecture_fin',
    // la clé The New Black (2026-10-18) : seule sa TRACE (4 caractères) descend, jamais la clé
    tnb_cle_fin:'elg_tnb_fin',
    nl_cfg:'elg_nl_cfg',
    // Portail admin : drapeau « lien magique obligatoire » (adm.sandriza.com)
    admin_magic_required:'elg_admin_magic_required',
    // Square
    sq_token:'elg_sq_token', sq_app_id:'elg_sq_app_id', sq_loc_id:'elg_sq_loc_id',
    /* ⚠⚠ `sq_fee_pin` A QUITTÉ CETTE TABLE LE 2026-09-13. Y figurer, c'était
       MIROITER le code d'exemption des frais dans `localStorage` à chaque
       chargement — donc le donner à la console de n'importe quel navigateur où
       l'administration est ouverte. Le serveur ne range plus qu'une empreinte
       et vérifie lui-même (`feePinEtat` / `feePinSet` / `feePinCheck`).
       ⚠ NE PAS LA REMETTRE : la table est ce qui redescend une clé de config
       vers le poste. Une clé qu'on masque du fetch_all et qu'on laisse ici
       revient par l'autre porte. */
    sq_mode:'elg_sq_mode', sq_afterpay:'elg_sq_afterpay_enabled', sq_applepay:'elg_sq_applepay_enabled', sq_googlepay:'elg_sq_googlepay_enabled',
    sq_express:'elg_sq_express_enabled', sq_hosted:'elg_sq_hosted',
    // Livraison
    ship_cfg:'elg_shipping_cfg', carriers_cfg:'elg_carriers_cfg', default_carrier:'elg_default_carrier',
    /* (2026-10-29) la grille des frais de livraison de repli, écrite chaque jour par cron-tarifs-minimums.php */
    liv_minimums:'elg_liv_minimums',
    // Jeton Mapbox (autocomplétion d'adresse à la caisse — jeton public pk.*, non secret)
    mapbox_token:'elg_mapbox_token',
    pickups:'elg_pickups',
    // Taxes par destination (voir tax.js — Tax.getRules/saveRules)
    tax_rules:'elg_tax_rules',
    /* Conformite de la vente internationale (voir conformite.js — REP, IOSS,
       personne responsable dans l'Union). #117.
       🔴🔴 DEUX CLES, ET LA SEPARATION EST UNE CORRECTION DE SECURITE (#140,
       2026-09-18). `conformite_intl` est le REGISTRE ENTIER : numero IOSS,
       mandataire, coordonnees, notes internes, motifs de derogation. Il est
       MASQUE du fetch_all public et son ecriture exige une session du personnel
       (turso-proxy.php : PUBLIC_CONFIG_HIDDEN + SENSITIVE_CONFIG_KEYS). Il
       figure ici parce que l'ADMINISTRATION le recharge par
       `admin_private_config` — pas parce qu'il descend chez les visiteurs.
       `conformite_publique` est la PROJECTION : la liste des pays ouverts et
       les seuls identifiants que la loi oblige a communiquer. Elle est lisible
       de tous — c'est son objet — mais son ECRITURE est protegee pareil : sans
       ca, un appel anonyme pourrait OUVRIR un pays ferme.
       ⚠ NE PAS FONDRE LES DEUX. La boutique n'a besoin que du verdict ; lui
       donner le motif du verdict, c'est lui donner le numero IOSS. */
    conformite_intl:'elg_conformite_intl',
    conformite_publique:'elg_conformite_publique',
    // Téléphonie Twilio (secrets accountSid/authToken retirés du fetch_all public)
    phone_cfg:'elg_phone_cfg',
    // Google Analytics (clé du compte de service retirée du fetch_all public ;
    // measurementId conservé pour injecter la balise gtag sur la boutique)
    ga_cfg:'elg_ga_cfg',
    // Inventaire & navigation
    inv_cats:'elg_inv_cats', hp_blocks_v2:'elg_hp_blocks_v2', nav_cfg:'elg_nav_cfg',
    prodtable_cols:'elg_prodtable_cols', orderstable_cols:'elg_orderstable_cols', warehouses:'elg_warehouses',
    // Transferts de stock entre entrepôts (voir transferts.js).
    stock_transferts:'elg_stock_transferts',
    // Bons de commande aux fournisseurs (bons-commande.js, 2026-10-27) : écrits par l'opération serveur bon_commande seulement.
    bons_commande:'elg_bons_commande',
    // Les LIEUX (bâtiment + adresse) au-dessus des emplacements.
    lieux:'elg_lieux',
    // Journal des erreurs JS des clientes (écrit par js-error.php, lu ici).
    js_errors:'elg_js_errors',
    inv_simple_view:'elg_inv_simple_view',
    // Éditeur produit : afficher/masquer le panneau « Aperçu live » (masqué par défaut)
    pf_show_preview:'elg_pf_show_preview',
    // Position de la fenêtre détachée de l'assistant, par profil staff : { staffId: {left,top} }
    pf_win_pos:'elg_pf_win_pos',
    // Brouillon d'ajout de produit en cours, par profil staff (TTL 15 min) — retiré du fetch_all public
    pf_draft:'elg_pf_draft',
    // (L'historique des modifications de produit N'EST PLUS une clé de config :
    //  il vit dans la table Turso `product_history`, une ligne par modification,
    //  avec l'échéance d'affichage de 24 h en colonne — voir productHistory*()
    //  plus bas et l'action 'product_history' de turso-proxy.php. L'ancienne clé
    //  `product_history` reste en base comme filet après reprise, mais elle est
    //  volontairement absente d'ici : sans ça, un poste au cache vide la
    //  réécrirait vide et effacerait le filet.)
    // Marque & thèmes
    brand_name:'elg_brand_name', brand_sub:'elg_brand_sub', brand_slogan:'elg_brand_slogan',
    brand_slogan_en:'elg_brand_slogan_en',
    brand_gradient:'elg_brand_gradient', logo_letter:'elg_logo_letter',
    adm_theme:'elg_adm_theme', adm_ui_theme:'elg_admin_ui_theme', store_theme:'elg_store_theme', login_theme:'elg_login_theme',
    client_login_theme:'elg_client_login_theme',
    // Logos (base64)
    logo_store:'elg_logo_store', logo_store_en:'elg_logo_store_en',
    logo_admin:'elg_logo_admin', logo_login:'elg_logo_login',
    logo_transparent:'elg_logo_transparent', logo_transparent_en:'elg_logo_transparent_en',
    // le JEU de logos (2026-10-18) : « nouveau » (monogramme Sz) ou « ancien » — lu par les courriels
    marque_jeu:'elg_marque_jeu',
    // Profil d'entreprise
    biz_name:'elg_biz_name', biz_neq:'elg_biz_neq', biz_tps_no:'elg_biz_tps_no',
    biz_tvq_no:'elg_biz_tvq_no', biz_type:'elg_biz_type', biz_sin_bn:'elg_biz_sin_bn',
    // Numéro CA (Bureau de la concurrence), imprimé sur les étiquettes de composition (2026-10-25).
    biz_ca_no:'elg_biz_ca_no',
    biz_address:'elg_biz_address', biz_city:'elg_biz_city', biz_postal:'elg_biz_postal',
    biz_phone:'elg_biz_phone', biz_email:'elg_biz_email',
    notify_email:'elg_notify_email',
    stats_notify_email:'elg_stats_notify_email',
    taxreview_notify_email:'elg_taxreview_notify_email',
    // Modèles & recommandations
    model_photos:'elg_model_photos', view_models:'elg_view_models',
    rec_rules:'elg_rec_rules', rec_manual:'elg_rec_manual', rec_deleted:'elg_rec_deleted',
    // Chat & widget bienvenue (configs admin critiques — photos, activation, etc.)
    chat_cfg:'elg_chat_cfg',
    nl_offer:'elg_nl_offer',
    images_cfg:'elg_images_cfg',
    occasions_cfg:'elg_occasions_cfg',
    // (2026-11-28) les GRANDES OCCASIONS : pièces de la page de chaque fête et réglage de ses offres (grandes-occasions.js)
    grandes_occasions:'elg_grandes_occasions',
    email_ctrl:'elg_email_controls',
    // Demandes de retour clients
    return_reqs:'elg_return_requests', return_reqs_archive:'elg_return_requests_archive',
    support_tickets:'elg_support_tickets',
    /* Corbeille des commandes supprimées (#113, 2026-09-14) — sa demande :
       « si il y a une commande effacée par erreur on pourra la restaurer ».
       ⚠ ELLE EST SYNCHRONISÉE COMME LE RESTE, et c'est le point : une commande
       supprimée par erreur au comptoir doit pouvoir être remise depuis le
       bureau. Une corbeille qui ne vit que sur le poste qui a supprimé ne sert
       qu'à la personne qui n'a plus besoin d'elle. */
    orders_corbeille:'elg_orders_corbeille',
    // Pied de page
    footer_cfg:'elg_footer_cfg', hours:'elg_hours', dash_tiles_cfg:'elg_dash_tiles_cfg',
    stats_metrics:'elg_stats_metrics',
    // Gabarits courriel
    email_tpl:'elg_email_tpl',
    // Sécurité admin
    inactivity_cfg:'elg_inactivity_cfg', pw_policy:'elg_pw_policy',
    geo_restrict_cfg:'elg_geo_restrict_cfg',
    audit_logs:'elg_audit_logs',
    // Registre des incidents de confidentialite (Loi 25) — prive, personnel seulement
    privacy_incidents:'elg_privacy_incidents',
    // Comptes personnel (staff) — MFA, mots de passe, permissions
    staff_users:'elg_staff_users',
    // Attributs produits (tailles, genres, groupes d'âge, styles, couleurs custom)
    inv_meta:'elg_inv_meta',
    // Promotions, coupons, cartes-cadeaux
    promos:'elg_promos', coupons:'elg_coupons', giftcards:'elg_giftcards', pr_seq:'elg_pr_seq',
    gc_reward_cfg:'elg_gc_reward_cfg', promo_bar_cfg:'elg_promo_bar_cfg',
    // Fournisseurs & collections (catalogue)
    suppliers:'elg_suppliers', collections:'elg_collections',
    // Notifications de réapprovisionnement
    stock_notifs:'elg_stock_notifs',
    // Infolettre
    nl_subs:'elg_nl_subs', nl_camps:'elg_nl_camps', nl_chains:'elg_nl_chains',
    nl_logs:'elg_nl_logs', nl_enroll:'elg_nl_enroll', nl_seq:'elg_nl_seq',
    // Segments d'envoi composés par l'administration (critères, pas d'adresses)
    nl_segments:'elg_nl_segments',
    // Analytique & campagnes publicitaires
    campaigns:'elg_campaigns', camp_seq:'elg_camp_seq',
    // Dépenses d'entreprise (section Dépenses → Impôt / Conciliation)
    expenses:'elg_expenses',
    /* Le BUDGET (2026-10-11, phase C) : il ne quittait jamais le navigateur qui l'avait posé — la clé manquait
       ICI, et cette table est la seule chose qui pousse une clé vers le serveur. Le serveur le valide
       (droit compta:edit, nombres) et le trace. ⚠ Les ÉCRITURES MANUELLES ne sont PAS ici : elles s'écrivent
       une à une (config_list_upsert, grandlivre.js) — une poussée en bloc serait refusée (409). */
    budgets:'elg_budgets',
    // Registre des déplacements et des véhicules (vehicules.js, 2026-10-02) :
    // trois LISTES écrites entrée par entrée, comme les dépenses.
    vehicules:'elg_vehicules', deplacements:'elg_deplacements', veh_changements:'elg_veh_changements',
    // Atelier — modèles de vêtements (atelier.js, 2026-10-16) : une LISTE écrite entrée par entrée.
    atelier_modeles:'elg_atelier_modeles',
    // Analyses de fibres → étiquettes thermocollantes (fibres.js, 2026-10-25) : une LISTE écrite entrée par entrée.
    fibres_analyses:'elg_fibres_analyses',
    import_fiches:'elg_import_fiches',
    // … et l'historique d'impression des étiquettes (une entrée par planche exportée).
    fibres_impressions:'elg_fibres_impressions',
    // Les séances d'encan en direct (une par direct, écrites par la coquille — lot 4, 2026-10-25).
    encan_seances:'elg_encan_seances',
    // Catalogue des marques et modèles (NHTSA vPIC), mis à jour par le bouton de la fenêtre.
    veh_catalogue:'elg_veh_catalogue',
    // Rappels (rappels.js, 2026-10-02) : une LISTE écrite entrée par entrée.
    rappels:'elg_rappels',
    objectifs:'elg_objectifs',
    // Employés (employes.js, 2026-11-22) : trois listes écrites entrée par entrée.
    emp_fiches:'elg_emp_fiches', emp_horaires:'elg_emp_horaires', emp_pointages:'elg_emp_pointages',
    relances:'elg_relances',
    relance_reglages:'elg_relance_reglages',
    // (2026-11-22) la date du dernier passage de la relance AUTOMATIQUE (un seul poste par jour)
    relance_auto_jour:'elg_relance_auto_jour',
    fermetures:'elg_fermetures',
    tresorerie_reglages:'elg_tresorerie_reglages',
    // Objets promotionnels (cartes d'affaires / autocollants) — éditeur PromoPrint
    // promo_designs = modèles ; promo_formats = formats personnalisés ;
    // promo_print_log = journal des impressions par lot (traçabilité).
    promo_designs:'elg_promo_designs', promo_formats:'elg_promo_formats',
    promo_print_log:'elg_promo_print_log',
    // Journal CENTRAL des impressions (tous documents) — Sécurité → Journaux
    print_log:'elg_print_log',
    // Logothèque (Config → Logothèque) — références R2 des logos, réutilisables
    logo_library:'elg_logo_library',
    // Fidélisation & sondages
    surveys:'elg_surveys', survey_responses:'elg_survey_responses',
    survey_invites:'elg_survey_invites', loy_seq:'elg_loy_seq',
    // Réglages du programme de points (2026-10-06) : lus par la caisse, écrits par le personnel.
    loyalty_pts:'elg_loyalty_pts',
    survey_notify_email:'elg_survey_notify_email',
    // Carnet d'adresses comptable (destinataires des liens comptables sécurisés)
    acct_contacts:'elg_acct_contacts',
    // Réseaux sociaux
    social_patterns:'elg_social_patterns', social_queue:'elg_social_queue',
    social_auto_publish:'elg_social_auto_publish',
    // Chat en ligne
    chat_sessions:'elg_chat_sessions', chat_ratings:'elg_chat_ratings',
    // Paiements Square — transactions masquées
    sq_hidden_pmts:'elg_sq_hidden_pmts', sq_hidden_rfnds:'elg_sq_hidden_rfnds',
    // Lancement & pages de contenu statique
    launched:'elg_launched',
    builtin_pages_footer:'elg_builtin_pages_footer',
    page_faq:'elg_page_faq', page_contact:'elg_page_contact',
    // Liste VIP du prélancement (page #vip) : lue par la boutique, écrite par le personnel.
    vip_cfg:'elg_vip_cfg',
    // (8.29.0) La seconde vie : reprise des vêtements et section seconde main — deux interrupteurs, des textes, un %.
    seconde_vie_cfg:'elg_seconde_vie_cfg',
    // Programme Ambassadrices (2026-10-07) : la page #ambassadrices la lit — textes et chiffres
    // seulement. Les ambassadrices et les candidatures restent au serveur (lib-ambassadrices.php).
    ambassadrices_cfg:'elg_ambassadrices_cfg',
    // Parrainage et paliers de fidélité (2026-10-07) : des montants, des seuils et des noms de
    // paliers, lus par la boutique (compte, caisse, politique). Aucune personne dedans — le code
    // de chaque cliente vit sur sa fiche, son palier se calcule au serveur (lib-paliers.php).
    parrainage_cfg:'elg_parrainage_cfg', paliers_cfg:'elg_paliers_cfg',
    page_returns:'elg_page_returns', page_shipping:'elg_page_shipping', page_promocodes:'elg_page_promocodes', page_sizes:'elg_page_sizes', size_guides:'elg_size_guides',
    support_cfg:'elg_support_cfg',
    custom_pages:'elg_custom_pages', return_address:'elg_return_address',
    contact_submissions:'elg_contact_submissions',
    // Icônes personnalisées (BBCode [icon:tag] utilisable dans les zones de texte)
    icons:'elg_custom_icons',
    // Liste noire (courriels / codes postaux bloqués — inscription et commande)
    blacklist:'elg_blacklist',
    // ⚠ AVIS PRODUIT ET RECHERCHES SANS RÉSULTAT — ABSENTS JUSQU'AU 2026-08-01.
    // Le chargement de la config ne recopie en local QUE les clés listées ici :
    // une clé oubliée n'est pas « chargée puis vide », elle n'est JAMAIS lue, en
    // silence. Conséquence vécue : un avis déposé par une cliente n'arrivait
    // jamais sur le poste d'administration — la file de modération restait vide
    // pour tout le monde SAUF le navigateur qui avait écrit l'avis (qui, lui, se
    // l'était ajouté localement). Idem pour les recherches infructueuses, dont la
    // liste ne se remplissait que sur le poste ayant fait la recherche.
    // Toute nouvelle clé de config lue par un écran d'admin doit venir ICI.
    product_reviews:'elg_product_reviews',
    // (8.28.0) Les questions sur les produits : cachées du public, rechargées pour le personnel (modération).
    product_questions:'elg_product_questions',
    // (8.29.0) Les reprises de vêtements : cachées du public, rechargées pour le personnel (fenêtre Seconde vie).
    reprises:'elg_reprises',
    // Photothèque de l'administration (Catalogue → Photos). ⚠ Sans cette ligne,
    // `fetch_all` ne recopierait rien en local et l'écran se rouvrirait VIDE à
    // chaque chargement, alors que la liste est bien en base — exactement le
    // défaut muet qui a frappé `product_reviews` puis `product_sales`.
    photo_lib:'elg_photo_lib',
    /* Pays où l'on refuse de livrer (les EXCLUSIONS seulement : tous les autres
       sont desservis). Lue par la boutique (liste déroulante + page de politique),
       écrite par le personnel seul. */
    intl_ship:'elg_intl_ship',
    // Portraits des mannequins du Studio : { vignettes:{modele:adresseR2}, ref, maj }.
    // ⚠ Sans cette ligne, `fetch_all` ne recopierait rien en local : la liste
    // repartirait vide à chaque chargement et REFABRIQUERAIT les seize portraits,
    // c'est-à-dire l'inverse exact de ce qu'on range dans R2 pour éviter.
    /* ⚠⚠ À RETIRER, MAIS PAS ENCORE. La galerie des portraits de mannequins a été
       supprimée en 3.50.0 (à sa demande) et plus rien ne lit cette clé pour
       l'afficher. Elle doit pourtant RESTER ici tant que le ménage unique
       `_purgerPortraits` (pont.js) n'a pas tourné sur tous ses postes : c'est
       `admin_private_config` qui remplit la clé LOCALE, et c'est cette clé que le
       ménage lit pour savoir quelles images effacer de R2. La retirer trop tôt,
       c'est condamner seize objets à rester payés sans plus aucun moyen de les
       retrouver — personne ne balaie `divers/`. */
    studio_modeles:'elg_studio_modeles',
    /* Les RECETTES du Studio (lot 3d du #29) : [{id,nom,maj,r}] — une mise en
       scène complète mise de côté sous un nom (voie, ambiance, mannequin, pose,
       réglages avancés, filigrane, format de sortie).
       ⚠ Sans cette ligne, `admin_private_config` ne saurait pas sous quel nom
       local recopier la clé : elle repartirait vide à chaque ouverture, et
       enregistrer une recette EFFACERAIT toutes les autres — le cache est ici la
       seule liste que la lecture-modification-écriture connaisse. */
    studio_recettes:'elg_studio_recettes',
    // ⚠ Sans cette ligne, l'annuaire appris serait bien en base et l'écran
    // repartirait de l'annuaire intégré seul — le défaut muet habituel.
    expense_vendors:'elg_expense_vendors',
    search_misses:'elg_search_misses', search_misses_stats:'elg_search_misses_stats',
    // ⚠ MANQUAIT ICI (corrigé le 2026-08-02) — et c'est un défaut MUET, comme
    // `product_reviews` avant lui : `cron-daily-stats.php` écrit fidèlement les
    // ventes par produit dans Turso, mais aucune ligne ne les recopiait en local,
    // donc `elg_product_sales` restait vide sur TOUS les navigateurs.
    // Conséquence : l'étiquette « Populaire » de la barre de recherche
    // (App._buildPopular) ne s'est jamais affichée une seule fois, sans erreur
    // nulle part. C'est aussi la source du badge « 🔥 en feu » sur la fiche.
    // Aucun renseignement personnel : { productId: quantité }, top 100.
    product_sales:'elg_product_sales',
  };
const _enFileCaisse = () => {
    const s = new Set();
    try { (JSON.parse(localStorage.getItem('elg_caisse_file') || '[]') || []).forEach((v) => { if (v && !v.envoyeeLe) { if (v.commandeId) s.add(v.commandeId); if (v.factureId) s.add(v.factureId); } }); } catch (e) {}
    return s;
  };
const fetchAll = async () => {
    const lk     = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq' };
    const tables = ['users', 'products', 'orders', 'invoices'];
    // Les 7 premières requêtes du pipeline sont les CREATE TABLE IF NOT EXISTS
    // (voir turso-proxy.php, case 'fetch_all') — les SELECT commencent à l'index 7.
    const OFF    = 7;
    /* LA DEMANDE ANTICIPÉE (index.html, 2026-10-14) : partie dès le début de la page, au même corps. Reprise
       UNE fois, et seulement si la session n'a pas changé depuis ; un refus ou une panne retombe sur l'appel
       ordinaire — jamais une donnée douteuse. */
    let json = null;
    const pre = window.__szDonnees;
    window.__szDonnees = null;
    if (pre && pre.reponse && (pre.jeton || null) === (_currentSessionToken() || null)) {
      try { const r = await pre.reponse; if (r && r.ok) json = await r.json(); } catch (e) { json = null; }
    }
    if (!json) json = await call('fetch_all');

    // ── PORTÉE de la réponse (voir turso-proxy.php, champ elg_scope) ─────────
    // 'staff' = tout ; 'customer' = seulement ses propres enregistrements ;
    // 'anonymous' = aucun. Les tables users/orders/invoices/refunds/
    // store_credits sont CLOISONNÉES : hors portée 'staff', « absent de la
    // réponse » ne veut PAS dire « supprimé », seulement « pas envoyé ». On ne
    // remplace donc le miroir local par la réponse — ni n'élague les
    // enregistrements locaux — QUE si la portée est 'staff'. Sinon on FUSIONNE.
    // Sans ça, un simple chargement anonyme (page ouverte déconnecté, cache
    // vidé) écrasait le miroir du personnel par une liste vide et le panneau
    // admin paraissait vidé de ses clients (incident du 2026-07-27).
    // Portée inconnue (proxy plus ancien) → on reste sur le comportement PRUDENT.
    const _isStaffScope = json.elg_scope === 'staff';
    /* ⚠ PORTÉE 'customer' : la réponse contient TOUTES les commandes et factures
       DE CE CLIENT. Une des siennes absente de la réponse a donc été DÉTRUITE par
       la boutique — elle ne doit plus paraître dans son historique (sa demande du
       2026-10-04 : « si une commande est détruite elle ne devrait plus apparaître
       dans l'historique des commandes du client »). Avant, le miroir local la
       gardait pour toujours.
       ⚠ UNE HEURE DE GRÂCE : une commande qu'il vient de passer peut ne pas avoir
       encore atteint le nuage — elle reste. Et l'enregistrement d'un AUTRE compte
       (poste partagé) n'est pas jugé ici : la réponse ne parle pas de lui. */
    const _clientId = (() => {
      if (json.elg_scope !== 'customer') return '';
      try { const s0 = JSON.parse(localStorage.getItem('elg_session') || sessionStorage.getItem('elg_session') || 'null'); return (s0 && (s0.id || s0.userId)) || ''; } catch { return ''; }
    })();
    const _GRACE = 2 * 60 * 1000;   // (7.70.14) deux minutes de propagation, pas une heure : le serveur fait foi
    const _detruiteChezLui = (r) => {
      if (!_clientId || !r || r.userId !== _clientId) return false;
      const ts = r.createdAt || r.issuedAt ? new Date(r.createdAt || r.issuedAt).getTime() : NaN;
      return !isNaN(ts) && (Date.now() - ts) > _GRACE;
    };
    // Fusion non destructive d'un miroir de table : la réponse fait foi pour les
    // enregistrements qu'elle contient, et tout enregistrement local qu'elle ne
    // contient pas est CONSERVÉ.
    const _mergeMirror = (lsKey, fromTurso) => {
      let local = [];
      try { local = JSON.parse(localStorage.getItem(lsKey)) || []; } catch {}
      if (!Array.isArray(local) || !local.length) { _lsSetOrig(lsKey, JSON.stringify(fromTurso)); return; }
      const ids = new Set(fromTurso.map(r => r && r.id).filter(Boolean));
      const kept = local.filter(r => r && r.id && !ids.has(r.id) && !_detruiteChezLui(r));
      _lsSetOrig(lsKey, JSON.stringify(fromTurso.concat(kept)));
    };

    tables.forEach((table, i) => {
      const result = json.results[OFF + i]?.response?.result;
      if (!result) return;
      const fromTurso = result.rows
        .map(row => { try { return JSON.parse(row[0]?.value ?? row[0]); } catch { return null; } })
        .filter(Boolean);
      // For users: merge with local data — keep the richer record (prefer local address/card
      // if Turso version is missing it, i.e. the upsert hadn't reached Turso yet)
      if (table === 'users') {
        const localKey = lk[table];
        let local = [];
        try { local = JSON.parse(localStorage.getItem(localKey)) || []; } catch {}
        const localMap = {};
        local.forEach(u => { if (u.id) localMap[u.id] = u; });
        const merged = fromTurso.map(u => {
          const loc = localMap[u.id];
          if (!loc) return u;
          // Prefer whichever has address filled in; if both have it, prefer local (more recent write)
          const hasAddrLocal = !!(loc.address?.street);
          const hasAddrTurso = !!(u.address?.street);
          const base = (hasAddrLocal && !hasAddrTurso) ? { ...u, ...loc } : u;
          // Always preserve savedCard and billingAddress if local has them and Turso doesn't
          if (loc.savedCard && !base.savedCard) base.savedCard = loc.savedCard;
          if (loc.billingAddress?.street && !base.billingAddress?.street) base.billingAddress = loc.billingAddress;
          return base;
        });
        // Add any local users not yet in Turso (very new creations) — mais NE PAS
        // ressusciter un compte déjà vu dans Turso puis supprimé ailleurs.
        fromTurso.forEach(u => { delete localMap[u.id]; });
        // Détection de suppression distante : valable UNIQUEMENT sur une réponse
        // de portée 'staff' (la seule qui contienne TOUS les comptes). Sur une
        // réponse cloisonnée, l'absence ne prouve rien → on garde le local.
        const seenU = _isStaffScope ? _seenGet('users') : new Set();
        Object.values(localMap).forEach(u => { if (!seenU.has(u.id)) merged.push(u); });
        localStorage.setItem(localKey, JSON.stringify(merged));
        // Ne JAMAIS enregistrer une vue cloisonnée comme « vérité du nuage » :
        // ça marquerait tous les comptes non envoyés comme supprimés au prochain
        // chargement, et le miroir du personnel se viderait pour de bon.
        if (_isStaffScope) _seenSet('users', fromTurso.map(u => u.id));
        return;
      }
      // Produits : la réponse publique est DÉPOUILLÉE de ses champs internes
      // (coût d'acquisition, motif de vente à perte, emplacements d'entrepôt —
      // voir strip_product_secrets). Si le personnel les a déjà rechargés
      // (productsEnsureFull), les réinjecter depuis le cache local, sinon chaque
      // re-fetch les ferait « disparaître » du panneau admin. Rien ne peut être
      // perdu pour autant : le serveur les préserve aussi à l'écriture.
      if (table === 'products' && _productsAttempted) {
        const priv = ['acquisitionCost', 'belowCostReason', 'warehouseLocations'];
        let localP = [];
        try { localP = JSON.parse(localStorage.getItem(lk[table])) || []; } catch {}
        const localPMap = {};
        localP.forEach(p => { if (p && p.id) localPMap[p.id] = p; });
        fromTurso.forEach(p => {
          const loc = localPMap[p.id];
          if (!loc) return;
          priv.forEach(k => { if (!(k in p) && (k in loc)) p[k] = loc[k]; });
        });
      }
      // For orders: preserve local-only flags (fullyRefunded) that may not have reached Turso yet
      if (table === 'orders') {
        let localOrders = [];
        try { localOrders = JSON.parse(localStorage.getItem(lk[table])) || []; } catch {}
        const localOrderMap = {};
        localOrders.forEach(o => { if (o.id) localOrderMap[o.id] = o; });
        const mergedOrders = fromTurso.map(o => {
          const loc = localOrderMap[o.id];
          if (!loc) return o;
          if (loc.fullyRefunded && !o.fullyRefunded) return { ...o, fullyRefunded: true };
          return o;
        });
        fromTurso.forEach(o => { delete localOrderMap[o.id]; });
        // Reste = commandes présentes SEULEMENT en cache local. On ne les
        // ré-ajoute que si ce ne sont pas des commandes supprimées ailleurs :
        //   • id déjà vu dans Turso, absent maintenant → supprimé ailleurs → ABANDON ;
        //   • sinon, gardé uniquement si récent (< 7 j) → vraie vente pas encore
        //     synchronisée. Un « fantôme » ancien (jadis ressuscité par l'ancien
        //     bug, ou effacé avant qu'on ait pu le voir dans le nuage) est écarté.
        // Même règle que pour les comptes : l'élagage (déjà-vu + fenêtre de 7 j)
        // n'a de sens que sur une réponse de portée 'staff', seule à contenir
        // TOUTES les commandes. Hors de là on conserve le miroir local tel quel.
        /* ⚠ LE SERVEUR FAIT FOI (7.70.14, sa règle : « il n'est pas supposé y avoir rien de local, tout doit passer par
           le serveur » — une commande détruite restait dans « Dernières commandes » du profil client) : la réponse du
           personnel contient TOUTES les commandes, et une commande naît au serveur avant d'exister ici (_creerEnBase).
           Une commande absente de cette réponse n'existe donc pas : elle n'est plus gardée « 7 jours au cas où ». */
        Object.values(localOrderMap).forEach(o => {
          if (!_isStaffScope) { if (!_detruiteChezLui(o)) mergedOrders.push(o); }
          // (relecture du 2026-11-22) LA FILE DE LA CAISSE HORS LIGNE : une vente pas encore partie n'existe pas au serveur,
          // mais elle n'est pas « détruite » — elle reste ici (corrigeable dans Commandes) jusqu'à son envoi.
          else if (_enFileCaisse().has(o.id)) mergedOrders.push(o);
        });
        localStorage.setItem(lk[table], JSON.stringify(mergedOrders));
        // La vérité courante du nuage devient l'ensemble « déjà-vu » (borne sa
        // taille et enregistre les suppressions distantes détectées ci-dessus).
        if (_isStaffScope) _seenSet('orders', fromTurso.map(o => o.id));
        return;
      }
      // Factures : cloisonnées comme les commandes → fusion hors portée 'staff'.
      // Produits : renvoyés EN ENTIER (seuls des champs internes sont retirés,
      // déjà réinjectés plus haut) → le remplacement est correct.
      if (table === 'invoices' && !_isStaffScope) { _mergeMirror(lk[table], fromTurso); return; }
      if (table === 'invoices' && _enFileCaisse().size) {
        // Les factures des ventes encore dans la file de la caisse restent sur ce poste (voir les commandes, plus haut).
        const ids = new Set(fromTurso.map((x) => x && x.id));
        let loc = []; try { loc = JSON.parse(localStorage.getItem(lk[table]) || '[]'); } catch (e) {}
        loc.forEach((x) => { if (x && _enFileCaisse().has(x.id) && !ids.has(x.id)) fromTurso.push(x); });
      }
      localStorage.setItem(lk[table], JSON.stringify(fromTurso));
    });

    const seqRes = json.results[OFF + tables.length]?.response?.result;
    if (seqRes) {
      const seq = {};
      seqRes.rows.forEach(row => {
        const prefix = row[0]?.value ?? row[0];
        const value  = parseInt(row[1]?.value ?? row[1]) || 0;
        if (prefix) seq[prefix] = value;
      });
      localStorage.setItem(lk.seq, JSON.stringify(seq));
    }

    // Charger toute la config depuis Turso → localStorage (via _lsSetOrig pour éviter re-push)
    const cfgRes = json.results[OFF + tables.length + 1]?.response?.result;
    if (cfgRes) {
      cfgRes.rows.forEach(row => {
        const key = row[0]?.value ?? row[0];
        const val = row[1]?.value ?? row[1];
        const lsKey = _CFG_MAP[key];
        if (!lsKey || !val) return;
        // NE PAS écraser la config transporteurs COMPLÈTE (avec secrets) déjà
        // rechargée pour le personnel par la version DÉPOUILLÉE du fetch_all public :
        // sinon, à chaque re-fetch, les clés API transporteur « disparaissent » du
        // cache, et un enregistrement ultérieur pousserait cette version vide vers
        // Turso → perte réelle des secrets. Le storefront, lui, n'a jamais
        // _carriersFullLoaded=true et reçoit donc bien la version publique (acKey).
        if (key === 'carriers_cfg' && _carriersFullLoaded) return;
        // les PREMIERS fichiers du nouveau logo (2026-10-18, trop de marge) lus sous leurs nouveaux noms — le jeu
        // reposé depuis Logos et marque (ou le tableau de bord) réécrit ensuite la base elle-même
        _lsSetOrig(lsKey, (_LOGO_RENOMMES[key] && _LOGO_RENOMMES[key][val]) || val);
      });
    }

    // Remboursements / crédits boutique — ajoutés en fin de pipeline côté serveur
    // (voir turso-proxy.php, case 'fetch_all', indices 13-16) : index FIXES (15/16),
    // volontairement PAS ajoutés au tableau `tables` ci-dessus ni relatifs à `OFF`,
    // pour ne jamais décaler les index [7]/[12] utilisés là-bas pour retirer les
    // secrets de la réponse publique.
    // Ces deux tables sont cloisonnées elles aussi (données financières) : hors
    // portée 'staff', on FUSIONNE au lieu d'écraser — un chargement anonyme ne
    // doit pas vider le miroir des remboursements et des crédits boutique.
    const refundsRes = json.results[15]?.response?.result;
    if (refundsRes) {
      const fromTurso = refundsRes.rows.map(row => { try { return JSON.parse(row[0]?.value ?? row[0]); } catch { return null; } }).filter(Boolean);
      if (_isStaffScope) localStorage.setItem('elg_refunds', JSON.stringify(fromTurso));
      else _mergeMirror('elg_refunds', fromTurso);
    }
    const creditsRes = json.results[16]?.response?.result;
    if (creditsRes) {
      const fromTurso = creditsRes.rows.map(row => { try { return JSON.parse(row[0]?.value ?? row[0]); } catch { return null; } }).filter(Boolean);
      if (_isStaffScope) localStorage.setItem('elg_store_credits', JSON.stringify(fromTurso));
      else _mergeMirror('elg_store_credits', fromTurso);
    }
    // Le classement « en feu » est mémorisé pour ne pas se recalculer à chaque
    // vignette ; il vient d'être remplacé, on le laisse se refaire.
    try { DB.resetHotCache(); } catch (e) {}
  };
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
let _lastListError = '', _lastListErrorData = null;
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
return Object.assign({}, env.turso, { setLocalOnly, setConfig, staffUpsert, sessionActivate, fetchAll, configListUpsert, staffVerifyPassword, staffMfa, staffCleConnexion, maintenanceNip, maintenanceEtat, staffFetchFull, sessionRevoke });
})();
const DB = (() => {
let _hotCache = null;
const resetHotCache = () => { _hotCache = null; };
return Object.assign({}, env.db, { resetHotCache });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Newsletter = (() => {
const KEYS = { cfg:'elg_nl_cfg', subs:'elg_nl_subs', camps:'elg_nl_camps', chains:'elg_nl_chains', logs:'elg_nl_logs', enroll:'elg_nl_enroll', segments:'elg_nl_segments' };
const RESEND = '/resend-proxy.php?path=';
const _defBrand = () => localStorage.getItem('elg_brand_name') || 'SANDRIZA';
const _defAddr  = () => { try { return JSON.parse(localStorage.getItem('elg_footer_cfg')||'{}').address || ''; } catch { return ''; } };
const getCfg  = () => { try { return JSON.parse(localStorage.getItem(KEYS.cfg))||{ apiKey:'',fromEmail:'',fromName:_defBrand(),replyTo:'',testMode:false,testEmail:'',testTel:'',companyName:_defBrand(),companyAddress:_defAddr(),fromEmailTransactional:'',fromNameTransactional:'',websiteUrl:'' }; } catch { return {}; } };
const _fromStr = () => { const c=getCfg(); return `${c.fromName||_defBrand()} <${c.fromEmail}>`; };
const fromTransactionnel = () => { const c=getCfg(); const e=c.fromEmailTransactional||c.fromEmail; return e ? `${c.fromNameTransactional||c.fromName||_defBrand()} <${e}>` : undefined; };
const _EMO = '[\\u{1F000}-\\u{1FAFF}\\u{2600}-\\u{2604}\\u{2607}-\\u{27BF}\\u{2B00}-\\u{2BFF}\\u{2190}-\\u{21FF}\\u{2300}-\\u{23FF}\\uFE0F\\u200D\\u20E3]';
const sansEmoji = (t) => String(t == null ? '' : t)
    .replace(new RegExp('(>|^)(?:' + _EMO + '|\\s)*' + _EMO + '\\s*', 'gmu'), '$1')
    .replace(new RegExp(_EMO, 'gu'), '')
    .replace(/ {2,}/g, ' ');
const apiSend = async (to, subject, html, fromOverride, attachments) => {
    subject = sansEmoji(subject).trim();
    const c = getCfg();
    if (!c.apiKey) throw new Error('Clé API Resend non configurée.');
    const body = { from: fromOverride || _fromStr(), to:Array.isArray(to)?to:[to], subject, html };
    if (c.replyTo) body.reply_to = c.replyTo;
    if (attachments && attachments.length) body.attachments = attachments;
    const r = await fetch(`${RESEND}/emails`,{ method:'POST', headers:{ 'Authorization':`Bearer ${c.apiKey}`, 'Content-Type':'application/json' }, body:JSON.stringify(body) });
    const d = await r.json();
    if (!r.ok) throw new Error(d.message||d.name||`HTTP ${r.status}`);
    return d;
  };
const siteUrl = () => {
    let w = ''; try { w = String((getCfg() || {}).websiteUrl || '').trim(); } catch (e) {}
    if (/^https:\/\/[^\s]+$/i.test(w)) return w.replace(/[?#].*$/, '').replace(/\/?$/, '/');
    const h = (typeof location !== 'undefined' && location.hostname) || '';
    if (/^https?:$/.test(location.protocol) && h && !/^adm(test)?\./i.test(h)) return location.origin + '/';
    return 'https://www.sandriza.com/';
  };
const _getEmailTplCfg = () => { try { return JSON.parse(localStorage.getItem('elg_email_tpl')||'{}'); } catch { return {}; } };
const _getEmailTemplate = (key) => {
    const cfg = _getEmailTplCfg();
    const id = (cfg.assignments||{})[key] || 'default';
    return ((cfg.templates||[]).find(t=>t.id===id)) || {};
  };
const _ENV_DEF = { headerBgFrom: '#1C2541', headerBgTo: '#2A365C', footerBg: '#1C2541', footerTextColor: '#D9C7A3' };
const _ENV_ANCIEN = { headerBgFrom: '#1a1a2e', headerBgTo: '#2d1b69', footerBg: '#1a1a2e', footerTextColor: '#c4a882' };
const _envCouleurs = (tpl) => {
    const o = {};
    Object.keys(_ENV_DEF).forEach((k) => {
      let v = String((tpl && tpl[k]) || '').trim();
      if (!v || v.toLowerCase() === _ENV_ANCIEN[k] || !/^#[0-9a-f]{3,8}$/i.test(v)) v = _ENV_DEF[k];
      o[k] = v;
    });
    return o;
  };
const _envE = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
const _envApercu = (corps) => {
    const brut = String(corps || '').replace(/<(style|script)[^>]*>[\s\S]*?<\/\1>/gi, ' ').replace(/<(br|\/p|\/h[1-6]|\/div|\/tr|\/li)[^>]*>/gi, ' · ');
    const d = document.createElement('template');
    d.innerHTML = brut;
    const t = (d.content.textContent || '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}️]/gu, '').replace(/\s+/g, ' ').replace(/(\s*·\s*)+/g, ' · ').replace(/^[\s·]+|[\s·]+$/g, '');
    return t.length > 120 ? t.slice(0, 117).trimEnd() + '…' : t;
  };
const _enveloppe = (o) => {
    const marque = o.marque || 'SANDRIZA', tpl = o.tpl || {}, c = _envCouleurs(tpl);
    const hFrom = c.headerBgFrom, hTo = c.headerBgTo, fBg = c.footerBg, fCol = c.footerTextColor;
    const sous = o.sousTitre || '', adr = String(o.adresse || '').trim();
    const site = String(o.site || siteUrl()).replace(/\/?$/, '/');
    const soc = o.societe || marque, lang = o.lang === 'en' ? 'en' : 'fr';
    if (!o.garderEmojis) o = Object.assign({}, o, { corps: sansEmoji(o.corps) });
    const apercu = String(o.apercu || '').trim() || _envApercu(o.corps);
    const gif = tpl.gifBanner === true, anim = tpl.animated === true && !gif;
    const animCss = anim ? '<style>@keyframes elgShine{0%{background-position:0% 50%}50%{background-position:100% 50%}100%{background-position:0% 50%}}'
      + `.elg-hd{background-image:linear-gradient(120deg,${hFrom} 0%,${hTo} 45%,${hFrom} 90%)!important;background-size:220% 220%!important;animation:elgShine 7s ease-in-out infinite}`
      + `.elg-ft{background-image:linear-gradient(120deg,${fBg} 0%,${hTo} 50%,${fBg} 100%)!important;background-size:220% 220%!important;animation:elgShine 12s ease-in-out infinite}`
      + '@media (prefers-reduced-motion:reduce){.elg-hd,.elg-ft{animation:none}}</style>' : '';
    const hx = (x) => String(x).replace('#', '');
    const gifUrl = `https://www.sandriza.com/email-gif.php?h1=${hx(hFrom)}&h2=${hx(hTo)}&tc=${hx(fCol)}&brand=${encodeURIComponent(marque)}&sub=${encodeURIComponent(sous)}&w=600&h=150&v=3`;
    // le JEU de logos (2026-10-18) : le même choix que sz_marque_jeu (lib-courriel.php)
    const jeu = o.jeu ? (o.jeu === 'nouveau' ? 'nouveau' : 'ancien') : (localStorage.getItem('elg_marque_jeu') === 'nouveau' ? 'nouveau' : 'ancien');
    // Le gabarit « Logo Sz » (2026-11-24) : le même que sz_enveloppe (lib-courriel.php) — bandeau noir du logo, filet caramel.
    // « Défaut » (et l'absence de gabarit) porte TOUJOURS le logo Sz (2026-11-24, sa demande) — comme sz_enveloppe.
    const logoSz = tpl.logoSz === true || !tpl.id || tpl.id === 'default';
    const entete = logoSz
      ? `<tr><td bgcolor="#111111" align="center" style="background-color:#111111;padding:0;line-height:0;font-size:0"><a href="${_envE(site)}" target="_blank" style="text-decoration:none"><img src="https://www.sandriza.com/assets/marque/nouveau/courriel-entete-noir-anime-${lang}.gif" width="820" height="205" alt="${_envE(marque)}" style="display:block;width:100%;max-width:820px;height:auto;border:0"></a></td></tr>`
        + '<tr><td bgcolor="#C49A6C" style="background-color:#C49A6C;height:3px;line-height:3px;font-size:0;mso-line-height-rule:exactly">&nbsp;</td></tr>'
      : jeu === 'nouveau'
      // (2026-11-22) Le même en-tête que le serveur (lib-courriel.php) : le logo animé sur l'ivoire.
      ? `<tr><td bgcolor="#FAF6EF" align="center" style="background-color:#FAF6EF;padding:0;line-height:0;font-size:0"><a href="${_envE(site)}" target="_blank" style="text-decoration:none"><img src="https://www.sandriza.com/assets/marque/nouveau/courriel-entete-anime-${lang}.gif" width="820" height="205" alt="${_envE(marque)}" style="display:block;width:100%;max-width:820px;height:auto;border:0"></a></td></tr>`
      : gif
      ? `<tr><td bgcolor="${hFrom}" style="background-color:${hFrom};padding:0;line-height:0;font-size:0"><a href="${_envE(site)}" target="_blank" style="text-decoration:none"><img src="${_envE(gifUrl)}" width="720" height="180" alt="${_envE(marque)}" style="display:block;margin:0 auto;width:100%;max-width:720px;height:auto;border:0"></a></td></tr>`
      : `<tr><td${anim ? ' class="elg-hd"' : ''} bgcolor="${hFrom}" align="center" style="background-color:${hFrom};background-image:linear-gradient(135deg,${hFrom} 0%,${hTo} 100%);padding:32px 40px;text-align:center">`
        + `<a href="${_envE(site)}" target="_blank" style="text-decoration:none;color:#FFFFFF"><span style="font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:700;letter-spacing:6px;color:#FFFFFF">${_envE(marque.toUpperCase())}</span></a>`
        + (sous ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:${fCol};margin-top:6px">${_envE(sous)}</div>` : '')
        + '</td></tr>';
    // Le pied CLAIR (2026-10-06, « trop sombre ») : le même que sz_enveloppe (lib-courriel.php),
    // indépendant de la couleur du gabarit.
    const lienP = 'color:#1C2541;text-decoration:none;font-weight:bold';
    const liens = [`<a href="${_envE(site)}" style="${lienP}">${lang === 'en' ? 'Visit the shop' : 'Visiter la boutique'}</a>`,
      `<a href="${_envE(site + '#account')}" style="${lienP}">${lang === 'en' ? 'My account' : 'Mon compte'}</a>`];
    if (o.prefs) liens.push(`<a href="${_envE(o.prefs)}" style="color:#6B7080;text-decoration:underline">${lang === 'en' ? 'Email preferences' : 'Mes préférences'}</a>`);
    if (o.desabo) liens.push(`<a href="${_envE(o.desabo)}" style="color:#6B7080;text-decoration:underline">${lang === 'en' ? 'Unsubscribe' : 'Se désabonner'}</a>`);
    const piedTete = logoSz
      ? '<img src="https://www.sandriza.com/assets/marque/nouveau/monogramme-sz.png" width="40" height="48" alt="Sz" style="display:block;margin:0 auto 10px;width:40px;height:48px;border:0">'
        + `<div style="font-family:Georgia,'Times New Roman',serif;font-size:14px;letter-spacing:6px;color:#111111;margin:0 0 8px">${_envE(String(marque).toUpperCase())}</div>`
        + '<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 10px"><tr><td width="40" bgcolor="#C49A6C" style="width:40px;height:1px;line-height:1px;font-size:0;background-color:#C49A6C">&nbsp;</td></tr></table>'
      : `<div style="font-family:Georgia,'Times New Roman',serif;font-size:15px;letter-spacing:5px;color:${jeu === 'nouveau' ? '#111111' : '#1C2541'};margin:0 0 6px">${_envE(String(marque).toUpperCase())}</div>`;
    const piedFond = logoSz ? '#FAF6EF' : '#FAF7F2';
    const pied = `<tr><td bgcolor="${piedFond}" align="center" style="background-color:${piedFond};border-top:1px solid #EFE7DA;padding:${logoSz ? '28px' : '26px'} 40px 24px;text-align:center;font-family:Arial,Helvetica,sans-serif">`
      + piedTete
      + (sous ? `<div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#896237;margin:0 0 12px">${_envE(sous)}</div>` : '')
      + `<p style="margin:0 0 14px;font-size:12px;line-height:1.6">${liens.join(' <span style="color:#6B7080">&nbsp;·&nbsp;</span> ')}</p>`
      + (adr ? `<p style="margin:0 0 4px;font-size:11px;line-height:1.5;color:#6B7080">${_envE(adr)}</p>` : '')
      + `<p style="margin:0;font-size:11px;line-height:1.5;color:#6B7080">© ${new Date().getFullYear()} ${_envE(soc)}</p></td></tr>`;
    return `<!DOCTYPE html><html lang="${lang}" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office"><head>`
      + '<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting">'
      + `<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${_envE(marque)}</title>`
      + '<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><![endif]-->'
      + '<style>body{margin:0;padding:0;background:#FDFCFA;-webkit-text-size-adjust:100%}a{color:#8E2C3C}img{border:0;outline:none}table{border-collapse:collapse}'
      + '@media (max-width:840px){.sz-pad{padding:26px 16px 22px!important}}</style>' + animCss + '</head>'
      + '<body style="margin:0;padding:0;background:#FDFCFA">'
      + `<div style="display:none;max-height:0;max-width:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:#FDFCFA;opacity:0">${_envE(apercu)}${'&#847;&zwnj;&nbsp;'.repeat(40)}</div>`
      + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FDFCFA" style="background-color:#FDFCFA"><tr><td align="center" style="padding:24px 10px">'
      + '<!--[if mso]><table role="presentation" width="820" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td><![endif]-->'
      + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FFFFFF" style="max-width:820px;width:100%;background-color:#FFFFFF;border:1px solid #E8E0D4;border-radius:10px;border-collapse:separate;overflow:hidden">'
      + entete
      + `<tr><td class="sz-pad" style="padding:36px 28px 30px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#33384A">${o.corps || ''}</td></tr>`
      + pied
      + '</table>'
      + '<!--[if mso]></td></tr></table><![endif]-->'
      + '</td></tr></table></body></html>';
  };
const _wrap = (bodyHtml, sub, tplKey, opts) => {
    const c = getCfg(); const tpl = _getEmailTemplate(tplKey);
    const fc = (() => { try { return JSON.parse(localStorage.getItem('elg_footer_cfg') || '{}'); } catch { return {}; } })();
    const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    const sous = tpl.headerSubtitle !== undefined ? tpl.headerSubtitle : (fc.tagline || '');
    const o = opts || {};
    return _enveloppe({ corps: bodyHtml, marque: brand, tpl, sousTitre: sous, adresse: fc.address || '', site: siteUrl(),
      societe: c.companyName || brand, lang: o.lang, apercu: o.apercu, prefs: o.prefs,
      garderEmojis: o.garderEmojis || tplKey === 'newsletter',
      desabo: o.desabo || (sub && sub.token ? `${siteUrl()}#unsubscribe?token=${encodeURIComponent(sub.token)}` : null) });
  };
const _biDivider   = `<div style="border-top:2px solid #e0d8d0;margin:36px 0 24px;padding-top:20px;text-align:center"><p style="font-size:11px;color:#686868;letter-spacing:1.5px;text-transform:uppercase;margin:0">EN &nbsp;<strong>English version below</strong>&nbsp; · &nbsp;Version anglaise ci-dessous</p></div>`;
const bilingualHtml     = (fr, en)       => fr + _biDivider + en;
return { _wrap, apiSend, bilingualHtml, fromTransactionnel };
})();
const RateLimit = (() => {
const _key   = ns => `elg_rl_${ns}`;
const _read  = ns => { try { return JSON.parse(localStorage.getItem(_key(ns))) || {}; } catch { return {}; } };
const _write = (ns, data) => { try { localStorage.setItem(_key(ns), JSON.stringify(data)); } catch {} };
const checkLock = (ns, id) => {
    const entry = _read(ns)[id];
    if (entry && entry.lockedUntil && entry.lockedUntil > Date.now()) {
      return { locked: true, secondsLeft: Math.ceil((entry.lockedUntil - Date.now()) / 1000) };
    }
    return { locked: false };
  };
const registerFailure = (ns, id, { maxAttempts = 5, windowMs = 15 * 60000, lockMs = 15 * 60000 } = {}) => {
    const data = _read(ns);
    const now = Date.now();
    const prev = data[id];
    const entry = (prev && now - prev.windowStart < windowMs) ? prev : { count: 0, windowStart: now };
    entry.count++;
    if (entry.count >= maxAttempts) entry.lockedUntil = now + lockMs;
    data[id] = entry;
    _write(ns, data);
    return checkLock(ns, id);
  };
const clearFailures = (ns, id) => {
    const data = _read(ns);
    if (data[id]) { delete data[id]; _write(ns, data); }
  };
const getFailureCount = (ns, id, { windowMs = 15 * 60000 } = {}) => {
    const entry = _read(ns)[id];
    if (!entry) return 0;
    if (entry.lockedUntil && entry.lockedUntil > Date.now()) return entry.count || 0;
    if (Date.now() - (entry.windowStart || 0) < windowMs) return entry.count || 0;
    return 0;
  };
const getStatus = (ns, id, opts = {}) => {
    const lock = checkLock(ns, id);
    return { count: getFailureCount(ns, id, opts), locked: lock.locked, secondsLeft: lock.secondsLeft || 0 };
  };
return { checkLock, clearFailures, getFailureCount, getStatus, registerFailure };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const sessionActivite = () => {
    if (!_session()) return _non('session');
    if (typeof Staff === 'undefined' || !Staff.noterActivite) return _non('indisponible');
    try { return Staff.noterActivite() || { ok: true }; }
    catch (e) { return _non('echec'); }
  };
const sessionRester = () => {
    if (!_session()) return _non('session');
    if (typeof Staff === 'undefined' || !Staff.resterConnecte) return _non('indisponible');
    try { return Staff.resterConnecte() || { ok: true }; }
    catch (e) { return _non('echec'); }
  };
const sessionFermer = () => {
    if (!_session()) return _non('session');
    if (typeof Staff === 'undefined' || !Staff.fermerMaintenant) return _non('indisponible');
    try { return Staff.fermerMaintenant() || { ok: true }; }
    catch (e) { return _non('echec'); }
  };
const connexionContexte = async () => {
    try { return await Staff.connexionContexte(); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionCaptchaRequis = async (id) => {
    try { return await Staff.connexionCaptchaRequis(id); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionEntrer = async (id, pw, souvenir, captcha) => {
    try { return await Staff.connexionEntrer(id, pw, souvenir, captcha); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionMfa = async (code) => {
    try { return await Staff.connexionMfa(code); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionMfaAbandon = async () => {
    try { return await Staff.connexionMfaAbandon(); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionOubli = async () => {
    try { return await Staff.connexionOubli(); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionNip = async (nip) => {
    try { return await Staff.connexionNip(nip); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionMaintenance = async () => {
    try { return await Staff.connexionMaintenance(); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionEcranWeb = async (quoi) => {
    try { return await Staff.connexionEcranWeb(quoi); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionMfaConfig = async () => {
    try { return await Staff.connexionMfaConfig(); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionCle = async () => {
    try { return await Staff.connexionCle(); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionCleEntrer = async (id, souvenir) => {
    try { return await Staff.connexionCleEntrer(id, souvenir); }
    catch (e) { return { ok: false, motif: 'indisponible', motDePasse: true, detail: String((e && e.message) || e) }; }
  };
const connexionCleAjouter = async (nom) => {
    try { return await Staff.connexionCleAjouter(nom); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionCleDecliner = async () => {
    try { return await Staff.connexionCleDecliner(); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionMfaConfigConfirmer = async (code) => {
    try { return await Staff.connexionMfaConfigConfirmer(code); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionMdpDonnees = async () => {
    try { return await Staff.connexionMdpDonnees(); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionMdpEcrire = async (pw1, pw2) => {
    try { return await Staff.connexionMdpEcrire(pw1, pw2); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionQuestionsDonnees = async () => {
    try { return await Staff.connexionQuestionsDonnees(); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionQuestionsEcrire = async (q1, a1, q2, a2) => {
    try { return await Staff.connexionQuestionsEcrire(q1, a1, q2, a2); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
const connexionOuvrir = async () => {
    try { return await Staff.connexionOuvrir(); }
    catch (e) { return { ok: false, motif: 'indisponible', detail: String((e && e.message) || e) }; }
  };
return { connexionContexte, connexionCaptchaRequis, connexionEntrer, connexionMfa, connexionMfaAbandon, connexionOubli, connexionNip, connexionMaintenance, connexionEcranWeb, connexionOuvrir, connexionMfaConfig, connexionCle, connexionCleEntrer, connexionCleAjouter, connexionCleDecliner, connexionMfaConfigConfirmer, connexionMdpDonnees, connexionMdpEcrire, connexionQuestionsDonnees, connexionQuestionsEcrire, sessionActivite, sessionRester, sessionFermer };
})();
return { Newsletter, RateLimit, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["analytics:view","billing:add","billing:edit","billing:view","blacklist","blacklist:add","blacklist:view","chat","chat:edit","chat:view","collections","collections:view","compta:edit","compta:view","customers","customers:edit","customers:view","dashboard:view","expenses:add","expenses:delete","expenses:edit","expenses:view","giftcards","giftcards:view","impot:edit","impot:view","inventory","inventory:edit","inventory:view","liquidation","liquidation:add","liquidation:edit","liquidation:view","loyalty","loyalty:edit","loyalty:view","newsletter","newsletter:add","newsletter:edit","newsletter:view","orders","orders:edit","orders:view","pages","pages:edit","pages:view","payments:view","photos","photos:view","products","products:edit","products:view","promotions","recommendations","recommendations:edit","recommendations:view","refunds:add","refunds:view","reviews","reviews:edit","reviews:view","shipping","shipping:edit","shipping:view","sociaux","staff","suppliers","suppliers:add","suppliers:edit","suppliers:view"] };
};
