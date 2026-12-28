'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/effets.js) depuis imagetools.js, newsletter.js, vehicules.js, tax.js, promo.js, payments.js, grandlivre.js, expenses.js, compta.js, cart.js, photos.js, billing.js, currency.js, loyalty.js, social.js, importfournisseur.js, pont.js, analytics.js, admin.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout, document } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const { _compressForUpload } = env.tursoNatif;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const _SEEN_KEYS = { orders: 'elg_orders_seen', users: 'elg_users_seen' };
const _seenGet = (table) => {
    try { return new Set(JSON.parse(localStorage.getItem(_SEEN_KEYS[table]) || '[]')); }
    catch { return new Set(); }
  };
const _seenSet = (table, ids) => {
    try { localStorage.setItem(_SEEN_KEYS[table], JSON.stringify([...new Set(ids)])); } catch {}
  };
const _seenAdd = (table, id) => {
    if (!_SEEN_KEYS[table]) return;
    const s = _seenGet(table);
    if (!s.has(id)) { s.add(id); _seenSet(table, [...s]); }
  };
const upsertPatch = (table, id, champs, attendu, extra) => {
    const p = _upsertPatch0(table, id, champs, attendu, extra);
    // Au journal des verdicts (voir _reliableCall) : « absente » n'est pas un échec — l'écriture complète
    // qui suit y entre à son tour.
    _jvNoter(p.then((r) => !!(r && (r.ok || r.absent || r.conflit)), () => false)); // un conflit n'est pas un refus : chaque appelant le traite et le dit
    return p;
  };
const _upsertPatch0 = async (table, id, champs, attendu, extra) => {
    try {
      await call('upsert', Object.assign({}, extra || {}, { table, id, data: JSON.stringify(champs), patch: true, expect: attendu || null }));
      return { ok: true };
    } catch (e) {
      const corps = (e && e.data) || {};
      if (e && e.status === 409 && corps.error === 'conflict') {
        return { conflit: true, actuel: corps.current || {}, champs: corps.fields || [] };
      }
      // La ligne n'existe pas encore au nuage (produit tout juste créé, jamais
      // poussé) : l'appelant retombe sur l'écriture complète habituelle.
      if (e && e.status === 404) return { absent: true };
      // Le NIP des photos : le motif ET ce qu'il en reste (essais, minutes) — l'écran le dit et redemande.
      if (corps.error && /^photos_nip_/.test(corps.error)) return { ok: false, erreur: corps.error, nip: corps };
      return { ok: false, erreur: (e && e.message) || String(e) };
    }
  };
let _carriersFullLoaded = false;
let _productsAttempted = false;
let _productsFullLoaded = false;
const productsEnsureFull = async (token) => {
    if (_productsAttempted) return;
    try {
      const json = await call('products_fetch_full', token ? { session: token } : {});
      const list = Array.isArray(json && json.products) ? json.products : null;
      if (list) {
        _productsFullLoaded = true;
        // Fusion sur l'id : on n'ajoute que les champs privés à la copie locale
        // (le reste du cache peut être plus frais qu'un aller-retour réseau).
        const priv = ['acquisitionCost', 'belowCostReason', 'warehouseLocations'];
        const byId = {};
        list.forEach(p => { if (p && p.id) byId[p.id] = p; });
        let local = [];
        try { local = JSON.parse(localStorage.getItem('elg_products') || '[]') || []; } catch {}
        if (Array.isArray(local) && local.length) {
          local.forEach(p => { const f = byId[p && p.id]; if (f) priv.forEach(k => { if (k in f) p[k] = f[k]; }); });
          _lsSetOrig('elg_products', JSON.stringify(local));   // pas de re-push
        } else {
          _lsSetOrig('elg_products', JSON.stringify(list));
        }
      }
    } catch (e) { try { console.error('[Products] rechargement complet échoué :', e.message); } catch {} }
    _productsAttempted = true;
  };
let _privAttempted = false;
let _privLoaded    = false;
const privateConfigEnsure = async (token) => {
    if (_privAttempted) return;
    try {
      const json = await call('admin_private_config', token ? { session: token } : {});
      const cfg = (json && json.config && typeof json.config === 'object') ? json.config : {};
      // Ce qui n'était QUE local (écritures manuelles, budget — jamais poussés avant le 2026-10-11).
      const _lu = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
      const _ecrAvant = _lu('elg_ecritures', []), _budAvant = _lu('elg_budgets', {});
      /* ⚠ CE QUE LE RÔLE NE PERMET PAS DE VOIR (2026-10-11, phase C) : le serveur ne l'envoie plus — et la
         copie qu'un ancien chargement aurait laissée sur ce poste (NAS, dépenses, conciliations) s'efface. */
      (Array.isArray(json && json.retenues) ? json.retenues : []).forEach(k => {
        try { localStorage.removeItem(_CFG_MAP[k] || (k.indexOf('bank_rec_') === 0 ? ('elg_bankrec_' + k.slice(9)) : ('elg_' + k))); } catch (e) {}
      });
      Object.keys(cfg).forEach(k => {
        // Nom local : celui de _CFG_MAP quand la clé y figure (c'est la source de
        // vérité — ex. adm_ui_theme → elg_admin_ui_theme, groq_key →
        // elg_gemini_key, deux noms qu'un simple préfixage raterait) ;
        // bank_rec_{année} → elg_bankrec_{année} ; sinon elg_<clé>.
        const lsKey = _CFG_MAP[k]
          || (k.indexOf('bank_rec_') === 0 ? ('elg_bankrec_' + k.slice(9)) : ('elg_' + k));
        _lsSetOrig(lsKey, cfg[k]); // _lsSetOrig → pas de re-push vers Turso
      });
      /* MIGRATION UNIQUE (2026-10-11) : les écritures et le budget saisis sur CE poste avant que le serveur
         les garde montent maintenant — une à une, chacune validée par le serveur. Ce qu'il refuse (droit,
         déséquilibre) reste local et se dit dans la console. */
      try {
        const retenues = Array.isArray(json && json.retenues) ? json.retenues : [];
        if (retenues.indexOf('ecritures') < 0 && Array.isArray(_ecrAvant) && _ecrAvant.length) {
          let srv = []; try { srv = JSON.parse(cfg.ecritures || '[]') || []; } catch (e) {}
          const ids = new Set((Array.isArray(srv) ? srv : []).map(x => x && x.id));
          const manquantes = _ecrAvant.filter(x => x && x.id && !ids.has(x.id));
          for (const x of manquantes) {
            const ok = await configListUpsert('ecritures', x);
            if (!ok) console.warn('[Écritures] restée locale (' + x.id + ') : ' + _lastListError);
          }
          if (manquantes.length) _lsSetOrig('elg_ecritures', JSON.stringify((Array.isArray(srv) ? srv : []).concat(manquantes)));
        }
        if (retenues.indexOf('budgets') < 0 && !('budgets' in cfg) && _budAvant && typeof _budAvant === 'object' && Object.keys(_budAvant).length) {
          TursoDB.setConfig('budgets', JSON.stringify(_budAvant)).catch(e => console.warn('[Budget] resté local : ' + ((e && e.message) || e)));
        }
      } catch (e) {}
      _privLoaded = true;   // le cache détient l'état autoritatif → poussées en bloc sûres
      // (2026-10-21) quelques identifiants de produit réservés au serveur, pour la première création de la séance
      setTimeout(() => { try { if (typeof DB !== 'undefined' && DB.reserverIdsProduits) DB.reserverIdsProduits(); } catch (e) {} }, 0);
      // Jetons des tâches planifiées (écran Automatisations) : EN MÉMOIRE seulement,
      // jamais dans le stockage local ni dans un fichier servi (2026-10-05).
      try { const cj = await call('cron_jetons', token ? { session: token } : {}); if (cj && cj.jetons) window._elgCronJetons = cj.jetons; } catch (e) {}
    } catch (e) { try { console.error('[PrivateConfig] chargement échoué :', e.message); } catch {} }
    _privAttempted = true;
  };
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
const _PRIVATE_KEYS = [
    'staff_users', 'groq_key', 'sq_token', 'fal_key', 'hf_key', 'photoroom_key', 'photoroom_sandbox_key',
    'fb_token', 'ig_token', 'pin_token', 'fb_page_id', 'ig_user_id', 'pin_board_id',
    'fb_enabled', 'ig_enabled', 'pin_enabled', 'x_token', 'x_enabled', 'price_check',
    'nl_subs', 'nl_enroll', 'nl_logs', 'nl_chains', 'social_patterns', 'social_queue',
    'contact_submissions', 'support_tickets', 'return_reqs', 'return_reqs_archive',
    'chat_sessions', 'chat_ratings', 'survey_invites', 'survey_responses', 'survey_notify_email',
    'voicemails', 'sms_log', 'phone_queue', 'phone_ok', 'sms_consent_log', 'sms_optout', 'sms_optin_rl',
    'biz_sin_bn', 'audit_logs', 'privacy_incidents', 'expenses', 'acct_contacts', 'sq_hidden_pmts', 'sq_hidden_rfnds', 'ecritures', 'budgets',
    'vehicules', 'deplacements', 'veh_changements', 'rappels', 'objectifs', 'emp_fiches', 'emp_horaires', 'emp_pointages', 'relances', 'relance_reglages', 'relance_auto_jour', 'fermetures', 'tresorerie_reglages', 'atelier_modeles', 'fibres_analyses', 'fibres_impressions', 'encan_seances', 'import_fiches',
    'notify_email', 'stats_notify_email', 'taxreview_notify_email', 'phone_cfg',
    'pw_policy', 'inactivity_cfg', 'geo_restrict_cfg', 'blacklist',
    'warehouses', 'admin_magic_required', 'dash_tiles_cfg', 'prodtable_cols', 'stock_transferts', 'bons_commande', 'lieux',
    // Journal des erreurs JS des clientes : piles d'appels et hachés d'IP.
    'js_errors', 'js_err_rl',
    'orderstable_cols', 'pf_win_pos', 'pf_show_preview', 'pf_draft', 'inv_simple_view',
    'adm_ui_theme', 'adm_theme', 'logo_admin',
    // Objets promotionnels + logothèque : contenu de marque interne (modèles,
    // formats, journal d'impression, URL R2 des logos). Aucun usage côté
    // boutique, et c'était plusieurs dizaines de Ko envoyés à chaque visiteur.
    'promo_designs', 'promo_formats', 'promo_print_log', 'logo_library',
    // Journal des impressions : qui a imprimé quoi, sur quelle imprimante —
    // exploitation interne, jamais public.
    'print_log',
    /* Studio : portraits des mannequins et RECETTES de mise en scène. Les deux
       sont retirées du `fetch_all` public (PUBLIC_CONFIG_HIDDEN), donc absentes
       du cache d'un poste qui n'a pas fait le rechargement personnel — et une
       poussée en bloc depuis là les effacerait. Les recettes disent en plus
       comment la marque photographie ses vêtements : rien à servir au public.
       ⚠ `studio_modeles` MANQUAIT ICI alors qu'elle était déjà masquée : ce
       n'était sans danger que tant que rien n'écrivait la clé locale par défaut
       — exactement le filet qui a cédé pour `photo_lib`. */
    'studio_modeles', 'studio_recettes',
    // Photothèque : masquée du fetch_all public, donc la boutique n'en détient
    // qu'un cache VIDE. La pousser en bloc depuis là effacerait toute la
    // médiathèque — et personne ne s'en apercevrait avant d'aller la rouvrir.
    'photo_lib',
    // Annuaire des fournisseurs : il dit chez qui l'entreprise achète.
    'expense_vendors',
    // Alertes de réassort : COURRIELS de clients (elles partaient dans la réponse
    // publique). Ramassages : codes de confirmation transporteur. Les deux sont
    // désormais masquées côté serveur — sans cette ligne, l'administration ne les
    // rechargerait plus et les listes paraîtraient VIDES.
    'stock_notifs', 'pickups',
    // Cartes-cadeaux : instruments AU PORTEUR. La liste était servie à CHAQUE
    // visiteur (la caisse validait le code contre sa copie locale) : tous les
    // codes et tous les soldes étaient donc lisibles dans le stockage local de
    // n'importe quel navigateur. La caisse passe par TursoDB.gcValidate ;
    // l'administration recharge la liste par admin_private_config.
    'giftcards',
  ];
const _notifySyncFailure = (label, err) => {
    try { console.error('[Turso] échec de sauvegarde infonuagique —', label, err); } catch {}
    const now = new Date().getTime();
    /* (2026-11-22) La caisse hors ligne a constaté la coupure et garde ses ventes dans sa file : l'alerte dirait
       « vos changements ne sont PAS à l'abri » d'une vente qui l'est. Elle se tait le temps de la coupure. */
    // (relecture du 2026-11-22) SEULEMENT les écritures de la caisse — commandes, factures, numéros : une fiche produit
    // ou une commande modifiée ailleurs pendant la coupure doit toujours dire qu'elle n'a pas été sauvée.
    try { if ((window.__szCaisseHorsLigne || 0) > now && /order|invoice|commande|facture|seq/i.test(String(label || ''))) return; } catch (x) {}
    const _dAv = window.__szAvisPanne || 0; // UN SEUL anti-spam pour toute la page (et tout le moteur : relié à son état)
    if (now >= _dAv && now - _dAv < 15000) return; // une alerte / 15 s max (une heure qui RECULE ne fait pas taire l'alerte)
    window.__szAvisPanne = now;
    // ⚠ CE MESSAGE EST ÉCRIT POUR L'ADMINISTRATION, PAS POUR UNE CLIENTE
    // (2026-08-04). Il est apparu en pleine boutique, sur l'écran de confirmation
    // de commande : « Sauvegarde dans le nuage échouée (table products) —
    // reconnectez-vous ». Une cliente n'a rien à reconnecter et ce vocabulaire lui
    // fait croire que sa commande est perdue alors qu'elle est payée et
    // enregistrée. La politique des bulles est claire : boutique = panier +
    // échecs BLOQUANTS seulement.
    // Un échec qui la concerne vraiment (sa commande) est dit par le FLUX qui l'a
    // provoqué, dans ses mots — voir placeOrder, qui vérifie désormais que la
    // commande a bien atteint la base.
    let _staffIci = false;
    try { _staffIci = !!(typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff()); } catch (x) {}
    if (!_staffIci) return;
    if (typeof Toast !== 'undefined') {
      Toast.show('⚠ Sauvegarde dans le nuage échouée (' + label + ') — vos changements récents ne sont PAS à l\'abri. Vérifiez la connexion ou reconnectez-vous.', 'error', 13000);
    }
  };
const isLockedError = (e) => String((e && e.message) || e).indexOf('record_locked') >= 0;
const isDroitError = (e) => /droit_insuffisant|lecture_seule|forbidden|gc_par_serveur|argent_par_entree/.test(String((e && e.message) || e));
const _notifyDroit = (label) => {
    const now = Date.now(); const _dDr = window.__szAvisDroit || 0; if (now >= _dDr && now - _dDr < 8000) return; window.__szAvisDroit = now;
    try { if (typeof Toast !== 'undefined') Toast.show('⛔ Refusé par le serveur (' + label + ') : votre rôle ne permet pas cette modification. Rien n’a été enregistré.', 'error', 11000); } catch (x) {}
  };
const signalerEchec = (label, motif) => {
    const e = { message: String(motif || '') };
    if (isDroitError(e)) _notifyDroit(label); else if (!isLockedError(e)) _notifySyncFailure(label, e);
  };
  let _jvN = 0; const _jv = [];
  const _jvOuverts = new Set(); let _jvCourant = null;
const _jvNoter = (p) => {
    _jvN++; _jv.push({ n: _jvN, p }); if (_jv.length > 400) _jv.splice(0, 200);
    if (_jvCourant && _jvOuverts.has(_jvCourant)) _jvCourant.ps.push(p);
    else _jvOuverts.forEach((j) => j.ps.push(p));
    return p;
  };
let _lastLockListError = null;
const _lockCall = (op, params, ms) => {
    let to;
    return Promise.race([
      call(op, params),
      new Promise((_, rej) => { to = setTimeout(() => rej(new Error('délai dépassé')), ms || 8000); }),
    ]).finally(() => clearTimeout(to));
  };
let _revCursor = -1;
const _REV_TBL_KEYS = {
    users: 'elg_users', products: 'elg_products', orders: 'elg_orders',
    invoices: 'elg_invoices', refunds: 'elg_refunds', store_credits: 'elg_store_credits',
  };
const _revReadList = (lsKey) => { try { const v = JSON.parse(localStorage.getItem(lsKey)); return Array.isArray(v) ? v : []; } catch { return []; } };
const _revApplyOne = (e, touched) => {
    const lsKey = e.kind === 'tbl' ? _REV_TBL_KEYS[e.name] : _CFG_MAP[e.name];
    if (!lsKey || !e.id) return null;
    // Les TABLES arrivent en CHAÎNE BRUTE (`itemRaw`) : c'est exactement ce qui est
    // stocké, donc la comparaison avec le miroir local est exacte. Un aller-retour
    // par les tableaux de PHP transformait `{}` en `[]` et faisait croire à une
    // modification à chaque sondage (redessin toutes les 3 s).
    if (e.itemRaw !== undefined && e.item === undefined) {
      // On compare AVANT de décoder : deux chaînes identiques ⇒ rien à faire, et on
      // évite même le coût de l'analyse.
      const cur = _revReadList(lsKey).find(x => x && x.id === e.id);
      if (cur !== undefined) { try { if (JSON.stringify(cur) === e.itemRaw) return null; } catch {} }
      try { e.item = JSON.parse(e.itemRaw); } catch { return null; }
    }
    const list = _revReadList(lsKey);
    const i = list.findIndex(x => x && x.id === e.id);
    if (e.op === 'remove') {
      if (i < 0) return null;              // déjà absent : rien à signaler
      list.splice(i, 1);
    } else {
      if (!e.item || typeof e.item !== 'object') return null;
      // ⚠ MES PROPRES ÉCRITURES ME REVIENNENT. Le journal ne distingue pas qui
      // lit : la modification que je viens de faire m'est renvoyée au sondage
      // suivant. Plutôt que de tenir une liste de « ce que j'ai écrit » (fragile,
      // et fausse dès qu'un onglet est dupliqué), on compare : si l'entrée est
      // DÉJÀ identique dans mon miroir, il n'y a rien à appliquer — donc rien à
      // redessiner. C'est aussi ce qui évite qu'un écran clignote à chaque
      // enregistrement de son propre utilisateur.
      if (i >= 0) {
        try { if (JSON.stringify(list[i]) === JSON.stringify(e.item)) return null; } catch {}
        list[i] = e.item;
      } else list.push(e.item);
    }
    setLocalOnly(lsKey, list);
    touched.add(e.name);
    return e.name;
  };
const _revHandle = async (r) => {
    if (!r || typeof r.rev !== 'number') return;
    // Trop de retard : recharger tout est plus rapide et plus sûr que de rejouer
    // des centaines de deltas.
    if (r.reload) {
      try { await fetchAll(); } catch (e) { console.warn('[temps réel] rechargement complet échoué :', e); return; }
      _revCursor = r.rev;
      window.dispatchEvent(new CustomEvent('elg:data-changed', { detail: { reload: true, tables: [], actors: [] } }));
      return;
    }
    const chg = Array.isArray(r.changes) ? r.changes : null;
    _revCursor = r.rev;
    if (!chg || !chg.length) return;
    const touched = new Set();
    const actors  = new Set();
    let applied = 0;
    chg.forEach(e => {
      try { if (_revApplyOne(e, touched)) { applied++; if (e.actor) actors.add(e.actor); } } catch {}
    });
    if (!touched.size) return;
    window.dispatchEvent(new CustomEvent('elg:data-changed', {
      detail: { reload: false, tables: Array.from(touched), actors: Array.from(actors), count: applied },
    }));
  };
const _msgHandle = (r) => {
    const l = (r && Array.isArray(r.msgs)) ? r.msgs.filter(m => m && m.texte) : null;
    if (!l || !l.length) return;
    window.dispatchEvent(new CustomEvent('elg:staff-message', { detail: { messages: l } }));
  };
const lockList = async (scopes) => {
    try {
      // Budget 12 s et non 8 : l'hébergement peut sortir de veille, ou être occupé
      // par une écriture en cours. À 8 s, un sondage sur trois expirait pendant le
      // travail normal et allumait un voyant d'erreur (2026-08-04). 12 s reste bien
      // en dessous du garde-fou anti-chevauchement (20 s) côté interface.
      const r = await _lockCall('lock_list', { scopes: Array.isArray(scopes) ? scopes : [scopes], rev: _revCursor }, 12000);
      _lastLockListError = null;
      // Les changements d'abord : l'interface qui réagit à l'évènement doit voir
      // des miroirs DÉJÀ à jour, sinon elle redessine l'état d'avant.
      try { await _revHandle(r); } catch (e) { console.warn('[temps réel] application des changements :', e); }
      /* ⚠ DANS SON PROPRE `try`, ET APRÈS les changements. Un message qu'on
         n'arrive pas à annoncer ne doit pas emporter la lecture des verrous —
         les cadenas protègent des écritures concurrentes, un mot est un mot. Et
         l'inverse est vrai aussi : c'est pour ça qu'il n'est pas dans le `try`
         du dessus. Le serveur l'a DÉJÀ marqué « remis » ; s'il se perd ici, il
         ne reviendra pas, donc on trace. */
      try { _msgHandle(r); } catch (e) { console.warn('[message] annonce impossible :', e); }
      // ⚠ NE PAS CRIER AU LOUP POUR UNE SITUATION NORMALE (corrigé le 2026-07-29).
      // Un verrou dont la SESSION est terminée est écarté À RAISON — une session
      // finie ne retient rien. Je le comptais comme un défaut de filtrage et
      // j'affichais une alerte inquiétante (« les verrous ne peuvent pas être
      // lus ») alors que tout fonctionnait exactement comme prévu.
      // On n'alerte donc que sur un écart INEXPLIQUÉ : des verrous présents en
      // base que ni la péremption ni une session terminée ne justifient d'écarter.
      const locks = (r && r.locks) || [];
      const raw  = (r && r.raw) || 0;
      const exp  = (r && r.expired) || 0;
      const dead = (r && r.dead) || 0;
      const unexplained = raw - locks.length - exp - dead;
      if (unexplained > 0) {
        _lastLockListError = unexplained + ' verrou(s) écarté(s) sans raison connue (base : ' + raw + ')';
        console.warn('[verrous] ' + _lastLockListError);
      }
      return locks;
    } catch (e) {
      _lastLockListError = (e && e.message) || 'inconnu';
      console.warn('[verrous] lock_list a échoué :', _lastLockListError);
      return [];
    }
  };
const setConfig = (key, value) => _reliableCall('set_config', { key, value }, 'configuration : ' + key);
const gcValidate = (code) => call('gc_validate', { code });
const configListRemove = async (key, id, extra) => {
    try { await _reliableCall('config_list_remove', Object.assign({ key, id }, extra || {}), 'liste : ' + key); _lastListError = ''; _lastListErrorData = null; return true; }
    catch (e) { _lastListError = String((e && e.message) || e || 'inconnu').slice(0, 200); _lastListErrorData = (e && e.data) || null; return false; }
  };
let _lastListError = '', _lastListErrorData = null;
const lastListError = () => _lastListError;
const configListUpsertR = async (key, item, position) => {
    try { const r = await _reliableCall('config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); _lastListError = ''; return r || {}; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return null; }
  };
const configListUpsert = async (key, item, position) => {
    try { await _reliableCall('config_list_upsert', { key, item, position: position || 'append' }, 'liste : ' + key); _lastListError = ''; return true; }
    catch (e) { _lastListError = (refusLisible(e) || String((e && e.message) || e || 'inconnu')).slice(0, 300); return false; }
  };
const marketing = async (action, params) => {
    try { const j = await call('mk', Object.assign({ action }, params || {})); return Object.assign({ ok: true }, j || {}); }
    catch (e) { return Object.assign({}, (e && e.data) || {}, { ok: false, status: (e && e.status) || 0, error: ((e && e.data && e.data.error) || (e && e.message) || 'echec') }); }
  };
const avisStockMaintenant = async (productId) => {
    try { return await call('avis_stock_maintenant', { productId: String(productId || '') }); } catch (e) { return null; }
  };
const desaboUrl = async (email) => {
    try { const r = await call('desabo_url', { email: String(email || '') }); return (r && r.ok && r.url) ? r.url : null; } catch (e) { return null; }
  };
const pointsAttribuer = (orderId) => call('points_attribuer', { orderId });
const syncPrivateList = (lsKey, tursoKey, list, position) => {
    const arr = Array.isArray(list) ? list : [];
    let prev = [];
    try { prev = JSON.parse(localStorage.getItem(lsKey) || '[]') || []; } catch {}
    const prevMap = {};
    (Array.isArray(prev) ? prev : []).forEach(x => { if (x && x.id) prevMap[x.id] = JSON.stringify(x); });
    setLocalOnly(lsKey, arr);
    const ecritures = [];
    const gardes = new Set();
    arr.forEach(x => {
      if (!x || !x.id) return;
      gardes.add(x.id);
      const before = prevMap[x.id];
      if (before === undefined || before !== JSON.stringify(x)) ecritures.push(configListUpsert(tursoKey, x, position));
    });
    Object.keys(prevMap).forEach(id => { if (!gardes.has(id)) ecritures.push(configListRemove(tursoKey, id)); });
    return Promise.all(ecritures).then(rs => rs.every(r => r !== false)).catch(() => false);
  };
const syncAndReconcileList = async (lsKey, tursoKey, idField = 'id') => {
    const _parse = () => { try { return JSON.parse(localStorage.getItem(lsKey)) || []; } catch { return []; } };
    const before = _parse();
    // Les clés PRIVÉES ne reviennent plus par fetch_all (retirées du public) :
    // leur rechargement passe par admin_private_config, qu'on force ici pour que
    // les boutons « resynchroniser » du panneau admin continuent de fonctionner.
    const _isPriv = _PRIVATE_KEYS.indexOf(tursoKey) >= 0;
    try { if (_isPriv) { _privAttempted = false; _privLoaded = false; await privateConfigEnsure(); } else await fetchAll(); } catch {}
    const after = _parse();
    if (!Array.isArray(before) || !Array.isArray(after)) return;
    const seen = new Set(after.map(r => r && r[idField]));
    const missing = before.filter(r => r && r[idField] != null && !seen.has(r[idField]));
    /* ⚠ (2026-10-15, audit des entrées) LE SERVEUR TRANCHE. On réinjectait ici ce que le poste avait et
       que le nuage n'avait plus, puis on REPOUSSAIT la liste entière : une carte-cadeau, une commande ou un
       abonné supprimés ailleurs revenaient d'entre les morts (les commandes, chaque minute — et vers une clé
       de configuration « orders » qui n'est même pas leur table). Ce qui manque au nuage n'existe pas : on
       le dit dans la console, on ne le recrée pas. Une écriture qui échoue se signale là où elle échoue. */
    if (missing.length) console.warn('[sync] ' + tursoKey + ' : ' + missing.length + ' entrée(s) absente(s) du nuage retirée(s) du poste (le serveur tranche).');
  };
const _notifyLocked = (table, e) => {
    let who = '';
    try { who = (JSON.parse(String(e.detail || '{}')).staffName) || ''; } catch {}
    const quoi = { orders: 'Cette commande', refunds: 'Ce remboursement', users: 'Cette fiche client',
                   products: 'Ce produit', invoices: 'Cette facture', store_credits: 'Ce crédit' }[table] || 'Cet enregistrement';
    try {
      Toast.show('🔒 ' + quoi + ' : ouvert par un autre utilisateur. Modification non enregistrée. '
        + 'Réessayez dans un moment.', 'warning', 11000);
    } catch {}
  };
const upsert = (table, id, obj, billet, extra) =>
    _reliableCall('upsert', Object.assign({ table, id, data: JSON.stringify(obj) },
      billet ? { emailBillet: billet } : {}, extra || {}), 'table ' + table)
      .then(r => { _seenAdd(table, id); return r; })
      .catch(e => { if (isLockedError(e)) _notifyLocked(table, e); throw e; });
const courrielBoutique = async (params) => {
    const r = await fetch('/courriel-boutique.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ session: _currentSessionToken() }, params || {})) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || d.ok === false) { const er = new Error(d.error || ('HTTP ' + r.status)); er.status = r.status; throw er; }   // (2026-11-22) le statut voyage
    return d;
  };
const prodIdsReserver = async (n) => {
    try { const r = await call('prod_id_reserver', { n: n || 1 }); return (r && Array.isArray(r.ids)) ? r.ids : []; }
    catch (e) { return []; }
  };
const stockCommit = async (orderId) => {
    try {
      const r = await call('stock_commit', { orderId });
      /* (2026-10-19, audit — lot S1) LES MANQUES SONT DITS À LA CAISSE : variante ou fiche disparue, stock qui
         ne couvrait pas la quantité (le serveur plafonnait à 0 sans rien dire). Au personnel seulement — la
         cliente n'a rien à faire d'un écart d'inventaire. */
      if (r && r.ok && Array.isArray(r.manquants) && r.manquants.length) {
        let staffIci = false;
        try { staffIci = !!(typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff()); } catch (x) {}
        const txt = r.manquants.slice(0, 6).map((m) => (m.nom || m.productId) + ' ' + m.cle + ' : '
          + (m.motif === 'stock_insuffisant' ? 'demandé ' + m.quantite + ', il n’en restait que ' + m.disponible
            : m.motif === 'variante_introuvable' ? 'variante introuvable (rien décompté)' : 'fiche introuvable (rien décompté)')).join(' · ');
        if (staffIci && typeof Toast !== 'undefined') Toast.show('⚠ Stock décompté avec des écarts — ' + txt + '. Vérifiez l’inventaire.', 'warning', 15000);
      }
      return r && r.ok ? r : { ok: false };
    } catch (e) {
      console.error('[échec] stock_commit ' + orderId + ' : ' + ((e && e.message) || e));
      // (2026-11-22, relecture) le statut HTTP voyage avec l'échec : la file de la caisse distingue un refus d'une coupure.
      return { ok: false, erreur: (e && e.message) || String(e), status: (e && e.status) || 0 };
    }
  };
const syncSeq = (seq) => _reliableCall('sync_seq', { seq }, 'séquences');
const uploadObject = async (dataUrl, folder) => {
    dataUrl = await _compressForUpload(dataUrl);
    const m = /^data:([^;]+);base64,(.*)$/.exec(dataUrl || '');
    if (!m) throw new Error('Format de fichier invalide (data URL attendu).');
    const contentType = m[1];
    const ext = (contentType.split('/')[1] || 'bin').replace('jpeg', 'jpg').replace('gltf-binary', 'glb').split('+')[0];
    const res = await fetch('r2-upload.php', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session: _currentSessionToken(), folder: folder || 'divers', ext, contentType, data: m[2] }),
    });
    const j = await res.json().catch(() => null);
    if (!j || !j.ok) throw new Error((j && j.error) || 'Téléversement R2 échoué.');
    return j.url;
  };
const _objCache = new Map();
const fetchObjectDataUrl = async (url) => {
    if (typeof url !== 'string' || !url || url.startsWith('data:')) return url;
    if (_objCache.has(url)) return _objCache.get(url);
    const res = await fetch('r2-upload.php', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session: _currentSessionToken(), action: 'fetch', url }),
    });
    const j = await res.json().catch(() => null);
    if (!j || !j.ok || !j.dataUrl) throw new Error((j && j.error) || 'Relecture R2 échouée.');
    _objCache.set(url, j.dataUrl);
    return j.dataUrl;
  };
const _R2_FOLDER_RE = /\/(receipts|products|logos|docs|backups|returns|divers|accounting|reviews|phototheque|brut3d)\//;
const deleteObject = async (urlOrKey, groupe) => {
    if (typeof urlOrKey !== 'string' || !urlOrKey || !_R2_FOLDER_RE.test(urlOrKey)) return false;
    try {
      const res = await fetch('r2-upload.php', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ session: _currentSessionToken(), action: 'delete', url: urlOrKey },
          groupe ? { groupe: String(groupe).slice(0, 64) } : {})),
      });
      const j = await res.json().catch(() => null);
      return !!(j && j.ok);
    } catch { return false; }
  };
const deleteInlineImages = async (html) => {
    if (typeof html !== 'string' || !html) return;
    const re = /<img\b[^>]*?\bsrc=(["'])(https?:\/\/[^"']+)\1/gi;
    const seen = new Set(); let m;
    while ((m = re.exec(html)) !== null) { const u = m[2]; if (!seen.has(u)) { seen.add(u); deleteObject(u).catch(() => {}); } }
  };
const uploadInlineImages = async (html) => {
    if (typeof html !== 'string' || html.indexOf('data:image') < 0) return html;
    const re = /<img\b[^>]*?\bsrc=(["'])(data:image\/[^"']+)\1/gi;
    const seen = {}; const jobs = []; let m;
    while ((m = re.exec(html)) !== null) { if (!(m[2] in seen)) { seen[m[2]] = null; jobs.push(m[2]); } }
    for (const d of jobs) { try { seen[d] = await uploadObject(d, 'docs'); } catch { seen[d] = null; } }
    return html.replace(re, (full, q, dataUrl) => seen[dataUrl] ? full.replace(dataUrl, seen[dataUrl]) : full);
  };
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, lockList, productsEnsureFull, configListUpsertR, syncPrivateList, courrielBoutique, desaboUrl, avisStockMaintenant, upsert, stockCommit, pointsAttribuer, fetchAll, upsertPatch, signalerEchec, syncSeq, isLockedError, fetchObjectDataUrl, syncAndReconcileList, gcValidate, prodIdsReserver, uploadInlineImages, deleteInlineImages });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const set    = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const getSeq = () => { try { return JSON.parse(localStorage.getItem(keys.seq)) || {}; } catch { return {}; } };
const getUsers    = () => get(keys.users);
const saveUsers   = u  => set(keys.users, u);
const getUserById = (id)    => getUsers().find(u => u.id === id);
const _verdicts = {};
const _ecrireFiche = (table, id, data, ligne, label, defaire, attendu) => {
    let perso = false;
    try { perso = !!(typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff()); } catch (e) {}
    let p;
    if (!perso || !TursoDB.upsertPatch) {
      p = TursoDB.upsert(table, id, ligne).then(() => true).catch((e) => { _logEchec('upsert ' + table)(e); return false; });
    } else {
      p = TursoDB.upsertPatch(table, id, data, attendu || null).then((r) => {
        if (r && r.absent) return TursoDB.upsert(table, id, ligne).then(() => true);
        if (r && r.conflit) {
          // Un collègue a changé la fiche entre-temps : rien n'est écrit, la copie locale est défaite, et on le DIT.
          if (defaire) defaire('conflit');
          try { if (typeof Toast !== 'undefined') Toast.show(label + ' : modifiée par un autre utilisateur (' + (r.champs || []).join(', ') + '). Changement non enregistré.', 'warning', 11000); } catch (x) {}
          return false;
        }
        if (r && !r.ok) {
          const m = String(r.erreur || '');
          if (defaire && /droit_insuffisant|lecture_seule|forbidden|record_locked/.test(m)) defaire(m);
          TursoDB.signalerEchec(label, m);
          return false;
        }
        return !r || r.ok !== false;
      }).catch((e) => { _logEchec('upsert ' + table)(e); return false; });
    }
    _verdicts[table + ':' + id] = p;
    return p;
  };
const updateUser = (id, data) => {
    const users = getUsers(); const i = users.findIndex(u => u.id === id);
    if (i < 0) return null;
    const avant = users[i];
    users[i] = { ...users[i], ...data }; saveUsers(users);
    _ecrireFiche('users', id, data, users[i], 'fiche client', () => {
      const cur = getUsers(); const j = cur.findIndex(u => u.id === id); if (j >= 0) { cur[j] = avant; saveUsers(cur); }
    });
    return users[i];
  };
const _sanitizeStockVal = v => typeof v === 'number' ? v
    : (v && typeof v === 'object') ? (Number(v.qty ?? v.quantity ?? v.value) || 0)
    : (parseInt(v, 10) || 0);
const _sanitizeStock = stock => {
    if (!stock || typeof stock !== 'object') return {};
    const clean = {};
    Object.keys(stock).forEach(k => { clean[k] = _sanitizeStockVal(stock[k]); });
    return clean;
  };
let _prives = [];
const getProducts    = () => {
    const base = get(keys.products);
    const tous = _prives.length ? base.concat(_prives.filter((x) => !base.some((p) => p.id === x.id))) : base;
    return tous.map(p => p.stock ? { ...p, stock: _sanitizeStock(p.stock) } : p);
  };
const getProductById = (id) => getProducts().find(p => p.id === id);
const productRef = (p) => (p && (p.ref || p.id)) || '';
const productRefById = (id) => { const p = getProductById(id); return p ? productRef(p) : String(id || ''); };
const _PROD_RESERVE = 'elg_prod_ids_reserves';
let _prodReserveEnCours = null;
const _prodReserveLire = () => { try { const a = JSON.parse(localStorage.getItem(_PROD_RESERVE) || '[]'); return Array.isArray(a) ? a.filter((x) => /^prod_\d{4,}$/.test(String(x))) : []; } catch (e) { return []; } };
const reserverIdsProduits = () => {
    if (_prodReserveEnCours) return _prodReserveEnCours;
    let perso = false;
    try { perso = !!(typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff()); } catch (e) {}
    if (!perso || typeof TursoDB === 'undefined' || !TursoDB.prodIdsReserver) return Promise.resolve(0);
    const manque = 3 - _prodReserveLire().length;
    if (manque <= 0) return Promise.resolve(0);
    _prodReserveEnCours = TursoDB.prodIdsReserver(manque).then((ids) => {
      const a = _prodReserveLire();
      ids.forEach((x) => { if (/^prod_\d{4,}$/.test(String(x)) && a.indexOf(x) < 0) a.push(String(x)); });
      try { localStorage.setItem(_PROD_RESERVE, JSON.stringify(a)); } catch (e) {}
      return ids.length;
    }).catch(() => 0).finally(() => { _prodReserveEnCours = null; });
    return _prodReserveEnCours;
  };
const getOrders      = () => get(keys.orders);
const saveOrders     = o  => set(keys.orders, o);
const getOrderById   = (id)  => getOrders().find(o => o.id === id);
const _NO_PLANCHER = { ord: 22000, inv: 47000 };
const _NO_PAS_MIN = 7, _NO_PAS_MAX = 43;
const _NO_SERIE_BASE = 2024;
const _noSerie = (year) => String(Math.max(1, year - _NO_SERIE_BASE)).padStart(4, '0');
const _nextPublicNo = (prefixe, year) => {
    const seq = getSeq();
    // Le compteur reste indexé par ANNÉE RÉELLE : chaque exercice repart de son
    // plancher, et la série ci-dessus suffit à les distinguer.
    const cle = `${prefixe}_${year}`;
    const plancher = _NO_PLANCHER[prefixe] || 1000;
    const courant = Math.max(seq[cle] || 0, plancher);
    const pas = _NO_PAS_MIN + Math.floor(Math.random() * (_NO_PAS_MAX - _NO_PAS_MIN + 1));
    const n = courant + pas;
    seq[cle] = n;
    localStorage.setItem(keys.seq, JSON.stringify(seq));
    // ⚠ (2026-10-15) `elg_seq` n'est PAS dans _CFG_MAP : le commentaire « patché → part aussi vers Turso »
    // était faux, ce compteur restait sur le poste. On le pousse (le serveur garde le MAXIMUM) ; et le
    // serveur refuse une commande ou une facture dont le numéro est déjà pris (upsert, « numero_pris »).
    try { TursoDB.syncSeq({ [cle]: n }).catch(_logEchec('syncSeq')); } catch (e) {}
    return { n, texte: String(n).padStart(5, '0') };
  };
const _noComplet = (prefixe, tag, year) => `${tag}-${_noSerie(year)}-${_nextPublicNo(prefixe, year).texte}`;
const reserveOrderNumber = () => {
    const year = new Date().getFullYear();
    return _noComplet('ord', 'C', year);
  };
const reserveInvoiceNumber = () => _noComplet('inv', 'F', new Date().getFullYear());
const updateOrder = (id, data, attendu) => {
    const orders = getOrders(); const i = orders.findIndex(o => o.id === id);
    if (i < 0) return null;
    const before = orders[i];
    /* L'avancement du scan de la préparation (verifScan, 2026-10-19) n'a plus de sens une fois la
       commande partie ou annulée : il s'efface avec ce changement de statut, dans la même écriture. */
    if (data && ['shipped', 'delivered', 'cancelled'].includes(data.status) && before.verifScan) data = { ...data, verifScan: null };
    /* Retour à « Confirmée » (ou « En attente ») depuis la préparation (2026-10-19) : la préparation repart
       du DÉBUT — l'avancement du scan s'efface, l'étiquette et le stock restent. Le serveur fait la même
       chose (turso-proxy, écriture des commandes) ; ceci garde la copie locale juste. */
    if (data && ['pending', 'confirmed'].includes(data.status) && ['preparing', 'verification'].includes(before.status)) {
      let _qui = '';
      try { const _s = Staff.getCurrentStaff && Staff.getCurrentStaff(); _qui = _s ? (_s.username || [_s.firstName, _s.lastName].filter(Boolean).join(' ')) : ''; } catch (e) {}
      data = { ...data, verifScan: null, prepRemise: { par: _qui, au: new Date().toISOString(), de: before.status } };
    }
    orders[i] = { ...orders[i], ...data }; saveOrders(orders);
    const _defaire = () => {
      try {
        const cur = getOrders(); const j = cur.findIndex(o => o.id === id);
        if (j >= 0) { cur[j] = before; saveOrders(cur); }
      } catch (e2) { console.error(e2); }
    };
    /* ⚠ (2026-10-15, audit des entrées) LE PERSONNEL N'ENVOIE QUE LES CHAMPS TOUCHÉS (upsertPatch) : un
       changement de statut renvoyait la commande ENTIÈRE de la copie du poste, et effaçait le numéro de
       suivi, la note ou l'étiquette qu'un collègue venait de poser. La boutique (session client) garde
       l'écriture complète — le serveur réserve l'écriture partielle au personnel. Un refus du serveur
       (droit, verrou) défait la copie locale : l'écran ne montre pas un statut qui n'a pas eu lieu. */
    let _perso = false;
    try { _perso = !!(typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff()); } catch (e) {}
    if (_perso && TursoDB.upsertPatch) {
      _ecrireFiche('orders', id, data, orders[i], 'commande ' + (orders[i].orderNumber || id), (m) => {
        _defaire();
        if (/record_locked/.test(m)) { try { window.dispatchEvent(new CustomEvent('elg:lock-refused', { detail: { table: 'orders', id } })); } catch {} }
      }, attendu);
      return orders[i];
    }
    TursoDB.upsert('orders', id, orders[i]).catch(e => {
      if (!TursoDB.isLockedError(e)) { console.error(e); return; }
      _defaire();
      try { window.dispatchEvent(new CustomEvent('elg:lock-refused', { detail: { table: 'orders', id } })); } catch {}
    });
    return orders[i];
  };
const getInvoices      = () => get(keys.invoices);
const saveInvoices     = i  => set(keys.invoices, i);
const getInvoiceById   = (id)  => getInvoices().find(i => i.id === id);
const getRefunds        = () => { try { return JSON.parse(localStorage.getItem(keys.refunds)) || []; } catch { return []; } };
const getRefundsByOrder = ordId => getRefunds().filter(r => r.orderId === ordId);
const getCarriersConfig = () => { try { const r = localStorage.getItem('elg_carriers_cfg'); return r ? JSON.parse(r) : {}; } catch { return {}; } };
const getReturnPolicyConfig = () => {
    try {
      const r = JSON.parse(localStorage.getItem('elg_return_address')||'{}');
      let windowDays = parseInt(r.windowDays) || 30;
      if (windowDays % 2 !== 0) windowDays += 1; // garde-fou : toujours un nombre pair
      // ajustementSeuil : nombre minimal de retours « taille incorrecte » orientés
      // avant que la fenêtre Produit propose « taille petit / grand » (défaut 3).
      const ajustementSeuil = Math.max(1, Math.min(50, parseInt(r.ajustementSeuil, 10) || 3));
      /* (8.28.0, sa demande du 2026-11-05) LA PRIME SUR LE CRÉDIT BOUTIQUE : un remboursement versé en crédit vaut
         X % de plus. 0 = aucune (le défaut : donner de l'argent reste SA décision). Le SERVEUR la relit lui-même à la
         création du crédit (rb_ecrire, cs_prime_credit) — ce chiffre-ci ne sert qu'à l'AFFICHER. Borné 0 à 50. */
      const bonusCreditPct = Math.max(0, Math.min(50, parseInt(r.bonusCreditPct, 10) || 0));
      return { windowDays, halfDays: windowDays / 2, splitRefundEnabled: r.splitRefundEnabled !== false, ajustementSeuil, bonusCreditPct };
    } catch { return { windowDays: 30, halfDays: 15, splitRefundEnabled: true, ajustementSeuil: 3, bonusCreditPct: 0 }; }
  };
const getReturnPolicyDays = () => getReturnPolicyConfig().windowDays;
const getReturnRefDate = (order) => {
    if (!order) return new Date().toISOString();
    if (order.deliveredAt) return order.deliveredAt;
    const inv = order.invoiceId ? getInvoiceById(order.invoiceId) : null;
    return inv?.issuedAt || order.createdAt;
  };
const getReturnArchive = () => { try { return JSON.parse(localStorage.getItem('elg_return_requests_archive')||'[]'); } catch { return []; } };
let _hotCache = null;
const resetHotCache = () => { _hotCache = null; };
return Object.assign({}, env.db, { resetHotCache, getUserById, getOrderById, getRefundsByOrder, getReturnPolicyDays, getInvoiceById, productRefById, saveOrders, saveInvoices, getInvoices, reserveOrderNumber, reserveInvoiceNumber, updateOrder, getReturnRefDate, getReturnPolicyConfig, getReturnArchive, getCarriersConfig, reserverIdsProduits, updateUser });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const ImageTools = (() => {
const normalizeImage = env.normalizeImage;

return { normalizeImage };
})();
const Newsletter = (() => {
const KEYS = { cfg:'elg_nl_cfg', subs:'elg_nl_subs', camps:'elg_nl_camps', chains:'elg_nl_chains', logs:'elg_nl_logs', enroll:'elg_nl_enroll', segments:'elg_nl_segments' };
const RESEND = '/resend-proxy.php?path=';
const _defBrand = () => localStorage.getItem('elg_brand_name') || 'SANDRIZA';
const _defAddr  = () => { try { return JSON.parse(localStorage.getItem('elg_footer_cfg')||'{}').address || ''; } catch { return ''; } };
const getCfg  = () => { try { return JSON.parse(localStorage.getItem(KEYS.cfg))||{ apiKey:'',fromEmail:'',fromName:_defBrand(),replyTo:'',testMode:false,testEmail:'',testTel:'',companyName:_defBrand(),companyAddress:_defAddr(),fromEmailTransactional:'',fromNameTransactional:'',websiteUrl:'' }; } catch { return {}; } };
const _EMAIL_CTRL_KEY = 'elg_email_controls';
const getEmailControls = () => { try { return JSON.parse(localStorage.getItem(_EMAIL_CTRL_KEY)||'{}'); } catch { return {}; } };
const canSend = category => getEmailControls()[category] !== false;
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
const _biDividerFR = `<div style="border-top:2px solid #e0d8d0;margin:36px 0 24px;padding-top:20px;text-align:center"><p style="font-size:11px;color:#686868;letter-spacing:1.5px;text-transform:uppercase;margin:0">FR &nbsp;<strong>Version française ci-dessous</strong>&nbsp; · &nbsp;French version below</p></div>`;
const bilingualHtmlLang = (fr, en, lang) => lang === 'en' ? en + _biDividerFR + fr : fr + _biDivider + en;
const bilingualSubjectLang = (fr, en, lang) => lang === 'en' ? `${en}  |  ${fr}` : `${fr}  |  ${en}`;
const orderLangCtx = (order) => {
    if (order && order.userId && typeof DB !== 'undefined' && DB.getUserById) {
      const u = DB.getUserById(order.userId);
      return { single: true, lang: (u && u.preferredLang) || 'fr' };
    }
    return { single: false, lang: (order && order.browserLang) || 'fr' };
  };
const custEmailCtx = (email, order) => {
    const u = (typeof DB !== 'undefined' && DB.getUsers && email)
      ? DB.getUsers().find(x => x.email && x.email.toLowerCase() === String(email).toLowerCase())
      : null;
    if (u) return { single: true, lang: u.preferredLang || 'fr' };
    return { single: false, lang: (order && order.browserLang) || 'fr' };
  };
const emailBodyFor    = (fr, en, ctx) => (ctx && ctx.single) ? ((ctx.lang === 'en') ? en : fr) : bilingualHtmlLang(fr, en, (ctx && ctx.lang) || 'fr');
const emailSubjectFor = (fr, en, ctx) => (ctx && ctx.single) ? ((ctx.lang === 'en') ? en : fr) : bilingualSubjectLang(fr, en, (ctx && ctx.lang) || 'fr');
return { _wrap, apiSend, bilingualHtmlLang, bilingualSubjectLang, canSend, custEmailCtx, emailBodyFor, emailSubjectFor, fromTransactionnel, getCfg, orderLangCtx, siteUrl };
})();
const Vehicules = (() => {
const LS_V = 'elg_vehicules';
const LS_D = 'elg_deplacements';
const TYPES = [
    { cle: 'essence',        nom: 'Essence / recharge',              en: 'Fuel / charging' },
    { cle: 'entretien',      nom: 'Entretien (huile, pneus, lavage)', en: 'Maintenance (oil, tires, washing)' },
    { cle: 'reparations',    nom: 'Réparations',                     en: 'Repairs' },
    { cle: 'assurance',      nom: 'Assurance',                       en: 'Insurance' },
    { cle: 'immatriculation',nom: 'Immatriculation et permis',       en: 'Registration and licence' },
    { cle: 'interets',       nom: 'Intérêts sur le prêt auto',       en: 'Car loan interest' },
    { cle: 'location',       nom: 'Location (crédit-bail)',          en: 'Leasing' },
    { cle: 'stationnement',  nom: 'Stationnement (affaires)',        en: 'Parking (business)', entiere: true },
    { cle: 'peage',          nom: 'Péages (affaires)',               en: 'Tolls (business)', entiere: true },
    { cle: 'autre',          nom: 'Autre frais de véhicule',         en: 'Other vehicle expense' },
  ];
const TYPE_MAP = Object.fromEntries(TYPES.map((t) => [t.cle, t]));
const _lire = (k, defaut) => {
    try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? defaut : v; }
    catch (e) { return defaut; }
  };
const _r2 = (n) => Math.round((parseFloat(n) || 0) * 100) / 100;
const _km = (n) => { const v = parseFloat(n); return isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : null; };
const _an = (d) => String(d || '').slice(0, 4);
const _liste = (k) => { const v = _lire(k, []); return Array.isArray(v) ? v : []; };
const getVehicules = () => _liste(LS_V);
const getDeplacements = () => _liste(LS_D);
const getVehicule = (id) => getVehicules().find((v) => v.id === id) || null;
const odometreAnnee = (v, annee) => {
    const A = String(annee);
    const o = (v && v.odometres) || {};
    const lu = (y, champ) => { const x = o[String(y)]; return x ? _km(x[champ]) : null; };
    let debut = lu(A, 'debut'), sd = debut != null ? 'saisi' : '';
    if (debut == null) { const f = lu(+A - 1, 'fin'); if (f != null) { debut = f; sd = 'fin ' + (+A - 1); } }
    if (debut == null && v && _an(v.acquisLe) === A && _km(v.odometreAcquis) != null) { debut = _km(v.odometreAcquis); sd = 'acquisition'; }
    let fin = lu(A, 'fin'), sf = fin != null ? 'saisi' : '';
    if (fin == null) { const d2 = lu(+A + 1, 'debut'); if (d2 != null) { fin = d2; sf = 'début ' + (+A + 1); } }
    if (fin == null && v && _an(v.retireLe) === A && _km(v.odometreRetrait) != null) { fin = _km(v.odometreRetrait); sf = 'retrait'; }
    const manque = [];
    if (debut == null) manque.push('debut');
    if (fin == null) manque.push('fin');
    let km = (debut != null && fin != null) ? Math.round((fin - debut) * 10) / 10 : null;
    if (km != null && km < 0) { manque.push('incoherent'); km = null; }
    const auto = { debut: !!(o[A] && o[A].debutAuto && sd === 'saisi'), fin: !!(o[A] && o[A].finAuto && sf === 'saisi') };
    return { debut, fin, km, source: { debut: auto.debut ? 'auto' : sd, fin: auto.fin ? 'auto' : sf }, auto, manque };
  };
const enService = (v, annee) => {
    const A = String(annee);
    if (v.acquisLe && _an(v.acquisLe) > A) return false;
    if (v.retireLe && _an(v.retireLe) < A) return false;
    return true;
  };
const kmAffaires = (vehiculeId, annee) => getDeplacements()
    .filter((d) => d.vehiculeId === vehiculeId && _an(d.date) === String(annee))
    .reduce((s, d) => s + (_km(d.km) || 0), 0);
const partAffaires = (vehiculeId, annee) => {
    const v = getVehicule(vehiculeId);
    if (!v) return null;
    const o = odometreAnnee(v, annee);
    if (o.km == null || o.km <= 0) return null;
    return Math.min(1, kmAffaires(vehiculeId, annee) / o.km);
  };
const partGlobale = (annee) => {
    let tot = 0, aff = 0;
    getVehicules().filter((v) => enService(v, annee)).forEach((v) => {
      const o = odometreAnnee(v, annee);
      if (o.km != null && o.km > 0) { tot += o.km; aff += kmAffaires(v.id, annee); }
    });
    return tot > 0 ? Math.min(1, aff / tot) : null;
  };
const partDepense = (e) => {
    if (!e || e.category !== 'vehicule') return { facteur: 1, etablie: true, raison: 'hors-vehicule' };
    const t = TYPE_MAP[e.typeVehicule] || null;
    if (t && t.entiere) return { facteur: 1, etablie: true, raison: 'entiere' };
    const annee = _an(e.date);
    if (e.vehiculeId) {
      const p = partAffaires(e.vehiculeId, annee);
      // Tableaux B (intérêts) et C (location) : le plafond d'une voiture de tourisme.
      let plafond = 1;
      const v = getVehicule(e.vehiculeId);
      if (v && (e.typeVehicule === 'interets' || e.typeVehicule === 'location')) {
        const t = tableauxBC(v, annee);
        const x = e.typeVehicule === 'interets' ? t.b : t.c;
        if (x) plafond = x.rapport;
      }
      return p == null ? { facteur: plafond, etablie: false, raison: 'odometre', plafond }
                       : { facteur: p * plafond, etablie: true, raison: 'vehicule', plafond };
    }
    const g = partGlobale(annee);
    return g == null ? { facteur: 1, etablie: false, raison: getVehicules().length ? 'non-rattachee' : 'aucun-registre' }
                     : { facteur: g, etablie: true, raison: 'globale' };
  };
const _jours = (v, an) => {
    const A = String(an);
    const d0 = (v.acquisLe && _an(v.acquisLe) === A) ? v.acquisLe : A + '-01-01';
    const d1 = (v.retireLe && _an(v.retireLe) === A) ? v.retireLe : A + '-12-31';
    if (v.acquisLe && _an(v.acquisLe) > A) return 0;
    if (v.retireLe && _an(v.retireLe) < A) return 0;
    return Math.max(0, Math.round((new Date(d1 + 'T12:00:00') - new Date(d0 + 'T12:00:00')) / 86400000) + 1);
  };
const _toutesDepenses = () => ((typeof Expenses !== 'undefined' && Expenses.getExpenses) ? Expenses.getExpenses() : _lire('elg_expenses', []));
const _depensesDe = (vehiculeId, annee, depenses) => (depenses || _toutesDepenses())
    .filter((e) => e && e.category === 'vehicule' && e.vehiculeId === vehiculeId && _an(e.date) === String(annee));
const tableauxBC = (v, annee, depenses) => {
    const A = parseInt(annee, 10);
    const mes = _depensesDe(v.id, A, depenses);
    const som = (type) => mes.filter((e) => e.typeVehicule === type).reduce((s2, e) => s2 + (parseFloat(e.amount) || 0), 0);
    const tourisme = v.tourisme !== false;
    const jours = _jours(v, A);
    const anRef = parseInt(_an(v.acquisLe || v.miseEnService || ''), 10) || A;
    const out = { tourisme, jours, b: null, c: null };
    const interets = som('interets');
    if (tourisme && interets > 0) {
      const p = plafondMensuel(T_INTERETS, anRef);
      const plafond = Math.round(p.montant * jours / 30 * 100) / 100;
      out.b = { paye: _r2(interets), plafondMensuel: p.montant, aConfirmer: p.aConfirmer, plafond, admis: _r2(Math.min(interets, plafond)) };
      out.b.rapport = interets > 0 ? out.b.admis / interets : 1;
    }
    const loyers = som('location');
    if (tourisme && loyers > 0) {
      const p = plafondMensuel(T_LOCATION, anRef);
      const B = Math.round(p.montant * jours / 30 * 100) / 100;
      const plaf101 = _table(T_101, Math.min(anRef, DERNIERE_ANNEE_SURE));
      const pds = _num(v.prixDetailSuggere);
      const C = pds ? Math.round(loyers * plaf101 / (0.85 * Math.max(pds, plaf101 / 0.85)) * 100) / 100 : null;
      const admis = Math.min(loyers, B, C == null ? Infinity : C);
      out.c = { paye: _r2(loyers), plafondMensuel: p.montant, aConfirmer: p.aConfirmer, plafondB: B, plafondC: C,
        prixDetailSuggere: pds, admis: _r2(admis) };
      out.c.rapport = loyers > 0 ? out.c.admis / loyers : 1;
    }
    return out;
  };
const _table = (t, an) => { const ks = Object.keys(t).map(Number).sort((a, b) => a - b); let v = null; ks.forEach((k) => { if (an >= k) v = t[k]; }); return v; };
const T_101 = { 2001: 30000, 2022: 34000, 2023: 36000, 2024: 37000, 2025: 38000, 2026: 39000 };
const T_54  = { 2019: 55000, 2022: 59000, 2023: 61000 };
const T_INTERETS = { 2001: 300, 2024: 350 };
const T_LOCATION = { 2001: 800, 2022: 900, 2023: 950, 2024: 1050, 2025: 1100 };
const DERNIERE_ANNEE_SURE = 2026;
const PLAFOND_101 = (an) => (an <= DERNIERE_ANNEE_SURE ? _table(T_101, an) : null);
const PLAFOND_54  = (an) => (an < 2019 ? null : an <= DERNIERE_ANNEE_SURE ? _table(T_54, an) : null);
const DERNIER_101 = 39000, DERNIER_54 = 61000;
const plafondMensuel = (table, an) => ({ montant: _table(table, Math.min(an, DERNIERE_ANNEE_SURE)), aConfirmer: an > DERNIERE_ANNEE_SURE });
const TAUX = 0.30;
const _num = (n) => { const v = parseFloat(n); return isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : null; };
const _miseEnService = (v) => _date(v.miseEnService) || _date(v.acquisLe) || '';
const plafondDpa = (v, classe) => {
    const an = parseInt(_an(_miseEnService(v)), 10);
    const saisi = _num(v.plafondDpa);
    if (saisi != null && saisi > 0) return { montant: saisi, source: 'saisi', aConfirmer: false };
    if (!an) return { montant: null, source: '', aConfirmer: true };
    const t = classe === '54' ? PLAFOND_54(an) : PLAFOND_101(an);
    if (t != null) return { montant: t, source: 'table', aConfirmer: false };
    return { montant: classe === '54' ? DERNIER_54 : DERNIER_101, source: 'dernier-connu', aConfirmer: true };
  };
const classeDpa = (v) => {
    if (['10', '10.1', '54'].indexOf(String(v.classeDpa || '')) >= 0) return String(v.classeDpa);
    if (v.zeroEmission) return '54';
    if (v.tourisme !== false) {
      const p = plafondDpa(v, '10.1');
      const prix = _num(v.prixAvantTaxes);
      if (p.montant != null && prix != null && prix > p.montant) return '10.1';
    }
    return '10';
  };
const _facteurPremiereAnnee = (classe, miseEnService) => {
    const an = parseInt(_an(miseEnService), 10);
    if (classe === '54') {
      if (an >= 2019 && an <= 2023) return { taux: 1, regle: 'IIA 100 %' };
      if (an >= 2024 && an <= 2025) return { taux: 0.75, regle: 'IIA 75 %' };
      if (an >= 2026 && an <= 2027) return { taux: 0.55, regle: 'IIA 55 %' };
      return { taux: TAUX * 0.5, regle: 'demi-année' };
    }
    if (miseEnService < '2018-11-21') return { taux: TAUX * 0.5, regle: 'demi-année' };
    if (an <= 2023) return { taux: TAUX * 1.5, regle: 'IIA × 1,5' };
    if (an <= 2027) return { taux: TAUX, regle: 'sans demi-année' };
    return { taux: TAUX * 0.5, regle: 'demi-année' };
  };
const dpaCoeur = (v, jusqua) => {
    if (!v) return { applicable: false, raison: 'introuvable', lignes: [] };
    if (v.modeAcquisition === 'location') return { applicable: false, raison: 'location', lignes: [] };
    const mes = _miseEnService(v);
    const prix = _num(v.prixAvantTaxes);
    if (!mes || prix == null || prix <= 0) return { applicable: false, raison: 'cout-manquant', lignes: [] };
    const classe = classeDpa(v);
    const taxes = _num(v.taxesNonRecuperees) || 0;
    let cout = prix + taxes, plafond = null;
    if (classe === '10.1' || classe === '54') {
      plafond = plafondDpa(v, classe);
      if (plafond.montant != null && prix > plafond.montant) {
        cout = plafond.montant + taxes * (plafond.montant / prix);   // taxes ramenées en proportion
      }
    }
    cout = Math.round(cout * 100) / 100;
    const an0 = parseInt(_an(mes), 10);
    const anFin = Math.min(parseInt(jusqua, 10) || an0, v.retireLe ? parseInt(_an(v.retireLe), 10) : 9999);
    const pv = _num(v.prixDisposition);
    const premiere = _facteurPremiereAnnee(classe, mes);
    const lignes = [];
    let fnacc = 0;
    for (let an = an0; an <= anFin; an++) {
      const debut = fnacc;
      const ajout = an === an0 ? cout : 0;
      const vendu = !!(v.retireLe && parseInt(_an(v.retireLe), 10) === an);
      let dpaMax, regle, recuperation = 0, perteFinale = 0;
      if (vendu && classe !== '10.1') {
        // Catégories 10 / 54 (une par véhicule ici) : pas de DPA l'année de la vente.
        const reste = debut + ajout - Math.min(pv != null ? pv : 0, cout);
        dpaMax = 0; regle = 'vente';
        if (reste < 0) recuperation = Math.round(-reste * 100) / 100;
        else perteFinale = Math.round(reste * 100) / 100;
      } else if (vendu) {
        // 10.1 : la moitié de la DPA normale, s'il était là à la fin de l'année d'avant.
        dpaMax = an === an0 ? 0 : TAUX * debut * 0.5; regle = 'vente 10.1 (½)';
      } else if (an === an0) {
        dpaMax = premiere.taux * ajout; regle = premiere.regle;
      } else {
        dpaMax = TAUX * debut; regle = '30 %';
      }
      dpaMax = Math.round(dpaMax * 100) / 100;
      const voulu = v.dpaDemandee && v.dpaDemandee[String(an)] != null ? _num(v.dpaDemandee[String(an)]) : null;
      const dpa = voulu != null ? Math.min(voulu, dpaMax) : dpaMax;
      const part = partAffaires(v.id, an);
      const facteur = part == null ? 1 : part;
      const fin = vendu ? 0 : Math.round((debut + ajout - dpa) * 100) / 100;
      lignes.push({ annee: an, fnaccDebut: Math.round(debut * 100) / 100, ajout, dpaMax, dpaDemandee: dpa,
        reduite: voulu != null && voulu < dpaMax, regle, part, partEtablie: part != null,
        deductible: Math.round(dpa * facteur * 100) / 100,
        recuperation: Math.round(recuperation * facteur * 100) / 100,
        perteFinale: Math.round(perteFinale * facteur * 100) / 100, fnaccFin: fin, vendu });
      fnacc = fin;
    }
    return { applicable: true, classe, plafond, cout, miseEnService: mes, lignes };
  };
const dpaAnnee = (v, annee) => {
    const d = dpaCoeur(v, annee);
    const l = (d.lignes || []).find((x) => x.annee === parseInt(annee, 10)) || null;
    return { applicable: d.applicable, raison: d.raison || '', classe: d.classe || '', plafond: d.plafond || null,
      cout: d.cout || 0, miseEnService: d.miseEnService || '', ligne: l };
  };
const bilanCoeur = (annee, depenses) => {
    const A = String(annee);
    const dep = (depenses || []).filter((e) => e && e.category === 'vehicule' && _an(e.date) === A);
    const vs = getVehicules().filter((v) => enService(v, A));
    const ligne = (v) => {
      const o = v ? odometreAnnee(v, A) : { km: null, manque: [] };
      const aff = v ? kmAffaires(v.id, A) : 0;
      const mes = dep.filter((e) => (v ? e.vehiculeId === v.id : !e.vehiculeId));
      const parType = {};
      let total = 0, deductible = 0, tps = 0, tvq = 0, tpsAdm = 0, tvqAdm = 0;
      mes.forEach((e) => {
        const p = partDepense(e);
        const m = parseFloat(e.amount) || 0;
        const ty = TYPE_MAP[e.typeVehicule] ? e.typeVehicule : 'autre';
        parType[ty] = _r2((parType[ty] || 0) + m);
        total += m; deductible += m * p.facteur;
        tps += parseFloat(e.tps) || 0; tvq += parseFloat(e.tvq) || 0;
        tpsAdm += (parseFloat(e.tps) || 0) * p.facteur; tvqAdm += (parseFloat(e.tvq) || 0) * p.facteur;
      });
      const part = v ? partAffaires(v.id, A) : partGlobale(A);
      const manque = [];
      if (v) {
        o.manque.forEach((m) => manque.push(m === 'incoherent' ? 'odometre-incoherent' : 'odometre-' + m));
        if (o.km != null && aff > o.km) manque.push('km-affaires-depassent');
        if (!aff && mes.length) manque.push('aucun-deplacement');
      } else if (mes.length) manque.push('depenses-non-rattachees');
      const dpa = v ? dpaAnnee(v, A) : null;
      const tbc = v ? tableauxBC(v, A, depenses) : null;
      if (tbc && tbc.c && tbc.c.prixDetailSuggere == null) manque.push('location-pds');
      if (v && dpa && !dpa.applicable && dpa.raison === 'cout-manquant' && v.modeAcquisition !== 'location') manque.push('dpa-cout');
      if (dpa && dpa.plafond && dpa.plafond.aConfirmer) manque.push('dpa-plafond');
      return {
        tableaux: tbc,
        dpa: dpa ? { applicable: dpa.applicable, raison: dpa.raison, classe: dpa.classe, cout: dpa.cout,
          plafond: dpa.plafond, miseEnService: dpa.miseEnService,
          ligne: dpa.ligne } : null,
        id: v ? v.id : '', nom: v ? (v.nom || '') : '', kmTotal: o.km, kmAffaires: Math.round(aff * 10) / 10,
        kmPersonnels: o.km != null ? Math.max(0, Math.round((o.km - aff) * 10) / 10) : null,
        part, odometre: v ? { debut: o.debut, fin: o.fin, source: o.source } : null,
        depenses: { n: mes.length, total: _r2(total), parType },
        deductible: _r2(deductible), tps: _r2(tps), tvq: _r2(tvq), tpsAdmissible: _r2(tpsAdm), tvqAdmissible: _r2(tvqAdm),
        manque,
      };
    };
    const lignes = vs.map(ligne);
    if (dep.some((e) => !e.vehiculeId || !getVehicule(e.vehiculeId))) lignes.push(ligne(null));
    const som = (k) => _r2(lignes.reduce((s, l) => s + (l[k] || 0), 0));
    const somD = (k) => _r2(lignes.reduce((s, l) => s + (l.depenses[k] || 0), 0));
    const kmTot = lignes.reduce((s, l) => s + (l.kmTotal || 0), 0);
    const kmAff = lignes.reduce((s, l) => s + (l.kmAffaires || 0), 0);
    return {
      ok: true, annee: +A, vehicules: lignes,
      total: { kmTotal: Math.round(kmTot * 10) / 10, kmAffaires: Math.round(kmAff * 10) / 10,
        part: partGlobale(A), depenses: somD('total'), deductible: som('deductible'),
        tpsAdmissible: som('tpsAdmissible'), tvqAdmissible: som('tvqAdmissible'),
        nDeplacements: getDeplacements().filter((d) => _an(d.date) === A).length,
        // DPA (T2125 ligne 9936), récupération (un revenu) et perte finale (une déduction).
        dpaDeductible: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.deductible : 0), 0)),
        recuperation: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.recuperation : 0), 0)),
        perteFinale: _r2(lignes.reduce((s, l) => s + ((l.dpa && l.dpa.ligne) ? l.dpa.ligne.perteFinale : 0), 0)) },
      complet: lignes.every((l) => !l.manque.length),
    };
  };
const _date = (d) => { const x = String(d || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(new Date(x + 'T12:00:00')) ? x : ''; };
return { bilanCoeur, dpaCoeur, partDepense };
})();
const Tax = (() => {
const DEFAULT_RULES = {
    canada: {
      QC: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }, { code: 'QST', name: 'TVQ', rate: 0.09975, remitTo: 'RQ' }],
      ON: [{ code: 'HST', name: 'TVH', rate: 0.13,    remitTo: 'CRA' }],
      BC: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }, { code: 'PST', name: 'PST', rate: 0.07,    remitTo: 'BC' }],
      AB: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }],
      MB: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }, { code: 'PST', name: 'RST', rate: 0.07,    remitTo: 'MB' }],
      SK: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }, { code: 'PST', name: 'PST', rate: 0.06,    remitTo: 'SK' }],
      NS: [{ code: 'HST', name: 'TVH', rate: 0.14,    remitTo: 'CRA' }],
      NB: [{ code: 'HST', name: 'TVH', rate: 0.15,    remitTo: 'CRA' }],
      NL: [{ code: 'HST', name: 'TVH', rate: 0.15,    remitTo: 'CRA' }],
      PE: [{ code: 'HST', name: 'TVH', rate: 0.15,    remitTo: 'CRA' }],
      NT: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }],
      NU: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }],
      YT: [{ code: 'GST', name: 'TPS', rate: 0.05,    remitTo: 'CRA' }],
    },
    lastReviewed: '2026-07-14',
    updatedBy: '',
  };
const _clone = (o) => JSON.parse(JSON.stringify(o));
const _round = (n) => parseFloat((Math.round(((parseFloat(n) || 0) + Number.EPSILON) * 100) / 100).toFixed(2));
const getRules = () => {
    let cfg = null;
    try { const r = localStorage.getItem('elg_tax_rules'); if (r) cfg = JSON.parse(r); } catch {}
    if (!cfg || typeof cfg !== 'object' || !cfg.canada) return _clone(DEFAULT_RULES);
    const merged = _clone(DEFAULT_RULES);
    merged.canada = { ...merged.canada, ...(cfg.canada || {}) };
    // ⚠ Une ancienne table « international » (taux étrangers saisis à la main)
    // n'est plus reprise : on ne perçoit rien hors du Canada (2026-10-02).
    if (cfg.lastReviewed) merged.lastReviewed = cfg.lastReviewed;
    if (cfg.updatedBy != null) merged.updatedBy = cfg.updatedBy;
    return merged;
  };
const linesForOrder = (order) => {
    if (order && Array.isArray(order.taxLines) && order.taxLines.length) return order.taxLines;
    const lines = [];
    if (order && (order.tps || 0) > 0) lines.push({ code: 'GST', name: 'TPS', rate: 0.05, remitTo: 'CRA', amount: _round(order.tps) });
    if (order && (order.tvq || 0) > 0) lines.push({ code: 'QST', name: 'TVQ', rate: 0.09975, remitTo: 'RQ', amount: _round(order.tvq) });
    return lines;
  };
const _bucket = (oOrR, codes) => _round(linesForOrder(oOrR).filter(l => codes.indexOf(l.code) !== -1).reduce((s, l) => s + (l.amount || 0), 0));
const gstHst = (o) => _bucket(o, ['GST', 'HST']);
const qst    = (o) => _bucket(o, ['QST']);
return { getRules, gstHst, linesForOrder, qst };
})();
const Promo = (() => {
const KEYS = { promos:'elg_promos', coupons:'elg_coupons', giftcards:'elg_giftcards' };
const _listLocal = (key, v) => {
    const s = JSON.stringify(v);
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(key, s);
      else localStorage.setItem(key, s);
    } catch { try { localStorage.setItem(key, s); } catch {} }
  };
const _putList = (lsKey, cfgKey, v, changed) => {
    _listLocal(lsKey, v);
    if (changed && typeof TursoDB !== 'undefined' && TursoDB.configListUpsert) {
      return TursoDB.configListUpsert(cfgKey, changed);
    }
    // (2026-10-15) Plus de repli EN BLOC : le serveur le refuse (argent_par_entree) — il remettait tous
    // les compteurs d'usage de cette copie. Un appelant qui ne précise pas l'entrée n'écrit rien, et le dit.
    console.error('[' + cfgKey + '] écriture refusée : l\'entrée modifiée n\'a pas été précisée (aucune écriture en bloc).');
    return Promise.resolve(false);
  };
const getCoupons  = () => { try { return JSON.parse(localStorage.getItem(KEYS.coupons))||[]; } catch { return []; } };
const putCoupons  = (v, changed) => _putList(KEYS.coupons, 'coupons', v, changed);
return { getCoupons, putCoupons };
})();
const Payments = (() => {
const _cacheKey        = yr => `elg_sq_pmts_${yr}`;
const _getHidden        = () => { try { return new Set(JSON.parse(localStorage.getItem('elg_sq_hidden_pmts')  || '[]')); } catch { return new Set(); } };
const _getCached = yr => {
    try {
      const raw = localStorage.getItem(_cacheKey(yr));
      const lu = raw ? JSON.parse(raw) : (_memCache[_cacheKey(yr)] || null);
      if (!lu) return null;
      const { data, ts } = lu;
      if (Date.now() - ts > 3_600_000) return null;
      const hidden = _getHidden();
      return hidden.size ? data.filter(p => !hidden.has(p.id)) : data;
    } catch { return null; }
  };
const _memCache = {};
const _fee = p =>
    (p.processing_fee || []).reduce((s, f) => s + Math.abs(f.amount_money?.amount || 0), 0);
const getSquareSummary = yr => {
    const cached = _getCached(yr);
    if (!cached?.length) return null;
    const gross = cached.reduce((s,p) => s + (p.total_money?.amount||0), 0) / 100;
    const fees  = cached.reduce((s,p) => s + _fee(p), 0) / 100;
    return { gross, fees, net: gross - fees, count: cached.length };
  };
return { getSquareSummary };
})();
const GrandLivre = (() => {
const _taxeNonRecup = (e) => {
    try { const c = (typeof Expenses !== 'undefined' && Expenses.CAT_MAP) ? Expenses.CAT_MAP[e.category] : null; return !!(c && c.taxes === false); }
    catch (x) { return false; }
  };
const LS_ECRITURES = 'elg_ecritures';
const _n   = (v) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
const _r2  = (v) => Math.round((_n(v) + Number.EPSILON) * 100) / 100;
const _an  = (iso) => String(iso || '').slice(0, 4);
const _jour = (iso) => String(iso || '').slice(0, 10);
const COMPTES_FIXES = [
    // ── ACTIF ──────────────────────────────────────────────────────────────
    { code: '1000', nom: 'Encaisse',                          type: 'actif',   sens: 'debit' },
    { code: '1200', nom: 'Stock de marchandises',             type: 'actif',   sens: 'debit' },
    { code: '1300', nom: 'TPS et TVQ à recevoir (CTI/RTI)',   type: 'actif',   sens: 'debit' },
    // ── PASSIF ─────────────────────────────────────────────────────────────
    { code: '2300', nom: 'TPS à remettre',                    type: 'passif',  sens: 'credit' },
    { code: '2310', nom: 'TVQ à remettre',                    type: 'passif',  sens: 'credit' },
    // ── CAPITAUX PROPRES ───────────────────────────────────────────────────
    /* ⚠ APPORTS ET RETRAITS SONT DEUX COMPTES, PAS UN SEUL SOLDE. Une
       entreprise individuelle n'a pas de salaire : le propriétaire RETIRE. Les
       confondre en un « capital » net empêche de répondre à la seule question
       qu'on pose à ce compte — « combien ai-je sorti de la boutique cette
       année ? » — qui est aussi celle du comptable. */
    { code: '3000', nom: 'Capital du propriétaire',           type: 'capitaux', sens: 'credit' },
    { code: '3100', nom: 'Apports du propriétaire',           type: 'capitaux', sens: 'credit' },
    { code: '3200', nom: 'Retraits du propriétaire',          type: 'capitaux', sens: 'debit'  },
    // ── PRODUITS ───────────────────────────────────────────────────────────
    { code: '4000', nom: 'Ventes de marchandises',            type: 'produit', sens: 'credit' },
    /* ⚠ RABAIS ET RETOURS SONT DES CONTRE-PRODUITS, PAS DES CHARGES. Ils
       DIMINUENT le chiffre d'affaires ; les poser en charges gonflerait à la
       fois le revenu et les dépenses du même montant. Le résultat serait juste,
       et les deux chiffres qu'il regarde tous les jours seraient faux. */
    { code: '4010', nom: 'Rabais accordés',                   type: 'produit', sens: 'debit'  },
    { code: '4020', nom: 'Retours et remboursements',         type: 'produit', sens: 'debit'  },
    { code: '4100', nom: 'Revenus de livraison',              type: 'produit', sens: 'credit' },
    // ── CHARGES qui ne viennent pas des dépenses saisies ───────────────────
    { code: '5000', nom: 'Coût des marchandises vendues',     type: 'charge',  sens: 'debit'  },
    { code: '5900', nom: 'Frais d’encaissement',              type: 'charge',  sens: 'debit'  },
  ];
const plan = () => {
    const out = COMPTES_FIXES.map(c => ({ ...c }));
    const cats = (typeof Expenses !== 'undefined' && Expenses.CATS) ? Expenses.CATS : [];
    cats.forEach(c => {
      if (c.key === 'stock') return;         // voir la note du plan : il va au 1200
      out.push({ code: 'CH-' + c.key, nom: c.label, type: 'charge', sens: 'debit', ligne: c.line });
    });
    return out;
  };
const _index = (p) => Object.fromEntries((p || plan()).map(c => [c.code, c]));
const compteDeCategorie = (cat) => (cat === 'stock') ? '1200' : ('CH-' + (cat || 'autre'));
const ecriture = (date, libelle, lignes, source, ref) => {
    const L = (lignes || [])
      .map(l => ({ compte: l.compte, debit: _r2(l.debit), credit: _r2(l.credit),
                   note: l.note || '' }))
      .filter(l => l.compte && (l.debit !== 0 || l.credit !== 0));
    const totalD = _r2(L.reduce((s, l) => s + l.debit, 0));
    const totalC = _r2(L.reduce((s, l) => s + l.credit, 0));
    if (!L.length) return null;
    if (totalD !== totalC) return { desequilibree: true, date, libelle, lignes: L, totalD, totalC, source, ref };
    return { date, libelle, lignes: L, total: totalD, source, ref };
  };
const ecrituresDeriveesCoeur = (donnees) => {
    const d = donnees || {};
    const couts = d.coutParProduit || {};
    const ecritures = [];
    const refus = [];
    let unitesSansCout = 0;
    const sansCoutNoms = new Set();
    const ecartsTotal = [];

    /* ⚠ LE FILTRE DES VENTES EST CELUI DE `Compta`, DEMANDÉ À `Compta`. Une
       commande annulée n'est pas une vente — et si un jour cette règle change,
       elle doit changer à UN endroit. Sans `Compta`, on se rabat sur la même
       condition écrite ici, et on le dit dans les avertissements : mieux vaut
       un livre qui prévient qu'un livre qui se tait. */
    const _estVente = (typeof Compta !== 'undefined' && Compta.estVente)
      ? Compta.estVente : (o => !!o && o.status !== 'cancelled');
    const _rabaisDe = (typeof Compta !== 'undefined' && Compta.rabaisDe)
      ? Compta.rabaisDe : (o => _n(o && o.discount));

    const commandes = (d.commandes || []).filter(Boolean).filter(_estVente);
    const rembours  = (d.remboursements || []).filter(Boolean);
    const depenses  = (d.depenses || []).filter(Boolean);

    const _pousser = (e) => {
      if (!e) return;
      if (e.desequilibree) { refus.push(e); return; }
      ecritures.push(e);
    };

    /* ── 1. LES VENTES ────────────────────────────────────────────────────
       ⚠⚠ L'ENCAISSE EST CALCULÉE, PAS LUE — ET C'EST VOLONTAIRE.
       On aurait pu débiter l'encaisse de `o.total`, le montant réellement
       facturé. Mais `total` est arrondi séparément par la caisse : sur
       certaines commandes il diffère d'un ou deux cents de la somme de ses
       propres composantes, et une écriture bâtie dessus serait déséquilibrée.
       Un livre qui refuse une commande sur un cent d'arrondi est inutilisable ;
       un livre qui accepte un déséquilibre est faux.
       ➡ On équilibre PAR CONSTRUCTION, et on relève l'écart avec le total
         enregistré dans `ecartsTotal` — l'écran peut le montrer, mais aucune
         balance n'en dépend. */
    commandes.forEach(o => {
      const marchandise = _n(o.subtotal);
      const rabais      = _rabaisDe(o);
      const livraison   = _n(o.shippingCost);
      const tps         = _n(o.tps);
      const tvq         = _n(o.tvq);
      const encaisse    = _r2(marchandise - rabais + livraison + tps + tvq);
      const numero      = o.orderNumber || o.id || '?';

      _pousser(ecriture(_jour(o.createdAt), 'Vente ' + numero, [
        { compte: '1000', debit: encaisse,    credit: 0 },
        { compte: '4000', debit: 0,           credit: marchandise },
        { compte: '4010', debit: rabais,      credit: 0 },
        { compte: '4100', debit: 0,           credit: livraison },
        { compte: '2300', debit: 0,           credit: tps },
        { compte: '2310', debit: 0,           credit: tvq },
      ], 'vente', o.id));

      const tEnr = _n(o.total);
      if (tEnr !== 0 && _r2(tEnr) !== encaisse) {
        ecartsTotal.push({ type: 'commande', ref: numero,
          enregistre: _r2(tEnr), recompose: encaisse, ecart: _r2(tEnr - encaisse) });
      }

      /* ── LE COÛT DE CE QUI VIENT DE SORTIR DE LA TABLETTE ───────────────
         ⚠ SEULEMENT LES UNITÉS DONT LE COÛT EST CONNU. Un produit sans
         `acquisitionCost` n'a pas un coût de zéro : il a un coût INCONNU. Le
         traiter comme zéro sortirait de la marchandise du stock pour rien et
         gonflerait la marge en silence — c'est la même règle que la phase 1, et
         c'est elle qui fait dire au livre « incomplet » plutôt qu'un beau
         chiffre faux. */
      let cout = 0;
      (o.items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) {
          unitesSansCout += q; sansCoutNoms.add(String(it.name || it.productId || '?')); return;
        }
        cout += q * _n(c);
      });
      if (_r2(cout) !== 0) {
        _pousser(ecriture(_jour(o.createdAt), 'Coût des marchandises — ' + numero, [
          { compte: '5000', debit: _r2(cout), credit: 0 },
          { compte: '1200', debit: 0,         credit: _r2(cout) },
        ], 'cmv', o.id));
      }
    });

    /* ── 2. LES REMBOURSEMENTS ────────────────────────────────────────────
       L'inverse exact d'une vente, et il faut le voir comme ça : la marchandise
       revient au stock, la taxe retourne au fisc, l'encaisse sort.
       ⚠ LE RETOUR N'EST PAS UN RABAIS. Deux comptes distincts (4020 et 4010) :
       un rabais est une décision commerciale au moment de la vente, un retour
       est une vente qui n'a pas tenu. Les mêler empêcherait de répondre à « est-
       ce que je remise trop, ou est-ce que mes articles reviennent ? » */
    rembours.forEach(r => {
      const marchandise = _n(r.subtotal);
      const livraison   = _n(r.shippingRefund);
      const tps         = _n(r.tps);
      const tvq         = _n(r.tvq);
      const sortie      = _r2(marchandise + livraison + tps + tvq);
      const numero      = r.orderNumber || r.id || '?';

      _pousser(ecriture(_jour(r.createdAt), 'Remboursement ' + numero, [
        { compte: '4020', debit: marchandise, credit: 0 },
        { compte: '4100', debit: livraison,   credit: 0 },
        { compte: '2300', debit: tps,         credit: 0 },
        { compte: '2310', debit: tvq,         credit: 0 },
        { compte: '1000', debit: 0,           credit: sortie },
      ], 'remboursement', r.id));

      let cout = 0;
      (r.items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        cout += q * _n(c);
      });
      if (_r2(cout) !== 0) {
        _pousser(ecriture(_jour(r.createdAt), 'Retour au stock — ' + numero, [
          { compte: '1200', debit: _r2(cout), credit: 0 },
          { compte: '5000', debit: 0,         credit: _r2(cout) },
        ], 'cmv-retour', r.id));
      }
    });

    /* ── 3. LES DÉPENSES ──────────────────────────────────────────────────
       ⚠ LA TAXE PAYÉE N'EST PAS UNE CHARGE : c'est une créance sur le fisc
       (CTI/RTI), donc un ACTIF. La passer en charge gonflerait les dépenses de
       près de 15 % et ferait payer deux fois une taxe qu'on récupère. */
    /* ⚠⚠ 1300 = CE QUI SERA RÉCLAMÉ, PAS CE QUI A ÉTÉ PAYÉ (2026-10-11, phase C). Le livre posait en créance
       TOUTE la TPS/TVQ d'une dépense ; les remises trimestrielles (lignes 106/206) n'en réclament que la part
       ADMISSIBLE (repas 50 %, part d'affaires du véhicule, usage mixte — Expenses.tpsAdmissible). L'écart
       restait au bilan comme une créance que personne ne toucherait jamais. La part non admissible fait
       désormais partie du COÛT de la dépense ; 1300 retombe au cent sur les CTI/RTI déclarés. */
    const _admis = (e, tps, tvq) => {
      try {
        if (typeof Expenses !== 'undefined' && Expenses.tpsAdmissible && Expenses.tvqAdmissible) return _r2(Expenses.tpsAdmissible(e) + Expenses.tvqAdmissible(e));
      } catch (x) {}
      return _taxeNonRecup(e) ? 0 : _r2(tps + tvq);
    };
    depenses.forEach(e => {
      const tps = _n(e.tps), tvq = _n(e.tvq);
      const recup = Math.min(_admis(e, tps, tvq), _r2(tps + tvq));
      const montant = _r2(_n(e.amount) + _r2(tps + tvq) - recup);
      const sortie = _r2(_n(e.amount) + tps + tvq);
      const compte = compteDeCategorie(e.category);
      const quoi = (e.category === 'stock') ? 'Achat de marchandise' : 'Dépense';
      _pousser(ecriture(_jour(e.date), quoi + ' — ' + (e.supplier || e.description || e.category || '?'), [
        { compte,  debit: montant,        credit: 0 },
        { compte: '1300', debit: recup, credit: 0 },
        { compte: '1000', debit: 0,       credit: sortie },
      ], 'depense', e.id));
    });

    /* ── 4. LES FRAIS D'ENCAISSEMENT ──────────────────────────────────────
       ⚠⚠ UNE SEULE ÉCRITURE, AU 31 DÉCEMBRE, ET IL FAUT LE DIRE À L'ÉCRAN.
       Le résumé de l'encaisseur est ANNUEL (`Payments.getSquareSummary`) : on
       n'a pas la date de chaque frais. Les étaler sur douze mois serait
       inventer une répartition ; les dater du 31 décembre est faux d'une date
       et vrai d'un montant, ce qui est le moindre mal — à condition de ne pas
       le cacher. `avertissements` le porte.
       ⚠ ET SI L'ANNÉE N'A RIEN RAPATRIÉ (`fraisConnus` faux), ON N'ÉCRIT RIEN :
       zéro frais et « on ne sait pas » ne sont pas la même chose, et poser zéro
       rendrait le résultat meilleur qu'il n'est. */
    const frais = _n(d.fraisPaiement);
    if (d.fraisConnus && _r2(frais) !== 0) {
      _pousser(ecriture(String(d.annee || '') + '-12-31', 'Frais d’encaissement de l’exercice', [
        { compte: '5900', debit: _r2(frais), credit: 0 },
        { compte: '1000', debit: 0,          credit: _r2(frais) },
      ], 'frais', 'frais-' + (d.annee || '')));
    }

    return {
      ecritures, refus,
      unitesSansCout,
      produitsSansCout: [...sansCoutNoms].sort(),
      ecartsTotal,
      fraisConnus: !!d.fraisConnus,
    };
  };
const _toutesManuelles = () => {
    try { const a = JSON.parse(localStorage.getItem(LS_ECRITURES) || '[]'); return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  };
const manuellesDeLAnnee = (annee) => _toutesManuelles()
    .filter(e => e && _an(e.date) === String(annee))
    .map(e => ecriture(_jour(e.date), e.libelle, e.lignes, 'manuelle', e.id))
    .filter(Boolean);
const grandLivreCoeur = (ecritures, comptes) => {
    const p = comptes || plan();
    const idx = _index(p);
    const par = {};
    p.forEach(c => { par[c.code] = { compte: c, mouvements: [], debit: 0, credit: 0 }; });
    (ecritures || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        const b = par[l.compte];
        /* ⚠⚠ UNE LIGNE SUR UN COMPTE ABSENT DU PLAN NE SE JETTE PAS EN SILENCE.
           Elle le faisait — « compte inconnu : ignoré » — et le banc l'a
           attrapé en provoquant une panne : en détournant les achats de
           marchandise vers un compte de charge qui n'existe pas, la ligne
           disparaissait, les charges ne montaient pas, et le rapprochement
           restait VERT sur un livre amputé. Une écriture partiellement avalée
           est pire qu'une écriture refusée : elle déséquilibre le livre sans
           que rien ne le dise.
           ➡ On les compte (voir `lignesHorsPlan`), et `livreCoeur` le signale. */
        if (!b) return;
        b.mouvements.push({ date: e.date, libelle: e.libelle, debit: l.debit, credit: l.credit, source: e.source });
        b.debit  += l.debit;
        b.credit += l.credit;
      });
    });
    /* ⚠⚠ LE SOLDE SE LIT DANS LE SENS DE LA CATÉGORIE, PAS DANS CELUI DU COMPTE
       — ET C'EST LE BANC QUI M'A REPRIS.
       Premier jet : `solde = (sens === 'credit') ? crédit − débit : débit − crédit`,
       c'est-à-dire « le sens naturel de CE compte ». Ça se lit bien pour un
       compte ordinaire, et c'est FAUX pour un contre-compte. « Rabais
       accordés » est un compte de PRODUIT dont le sens naturel est le DÉBIT :
       il rendait +20 là où il doit rendre −20, et le revenu du livre montait à
       485 $ au lieu de 245 $. Le résultat NET, lui, restait juste — le rabais
       se compensant ailleurs — donc rien n'aurait crié.
       ➡ Le même piège pour « Retraits du propriétaire » : un compte de capitaux
         au sens débit, qui aurait AUGMENTÉ les capitaux propres à chaque retrait.
       ⚠ On somme donc par CATÉGORIE : actif et charge se lisent au débit, tout
       le reste au crédit. `sens` reste dans le plan comme le sens ATTENDU d'un
       compte — une aide à la saisie, plus jamais une règle de calcul.
       ⚠ Et c'est exactement pourquoi l'acte ④ du banc compare les PRODUITS et
       pas seulement le résultat net : une faute qui se compense ne se voit que
       si on regarde les deux chiffres qu'on lit tous les jours. */
    const signe = (type) => (type === 'actif' || type === 'charge') ? 1 : -1;
    return Object.values(par).map(b => ({
      code: b.compte.code, nom: b.compte.nom, type: b.compte.type,
      ligne: b.compte.ligne || null,
      sensAttendu: b.compte.sens,
      debit: _r2(b.debit), credit: _r2(b.credit),
      solde: _r2(signe(b.compte.type) * (b.debit - b.credit)),
      mouvements: b.mouvements.sort((x, y) => String(x.date).localeCompare(String(y.date))),
    }));
  };
const lignesHorsPlan = (ecritures, comptes) => {
    const idx = _index(comptes || plan());
    const out = [];
    (ecritures || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        if (!idx[l.compte]) out.push({ date: e.date, libelle: e.libelle, compte: l.compte,
                                       debit: l.debit, credit: l.credit, source: e.source });
      });
    });
    return out;
  };
const balanceCoeur = (livre) => {
    const lignes = (livre || []).filter(c => c.debit !== 0 || c.credit !== 0)
      .map(c => ({ code: c.code, nom: c.nom, type: c.type, debit: c.debit, credit: c.credit, solde: c.solde }));
    const totalDebit  = _r2(lignes.reduce((s, c) => s + c.debit, 0));
    const totalCredit = _r2(lignes.reduce((s, c) => s + c.credit, 0));
    return { lignes, totalDebit, totalCredit, ecart: _r2(totalDebit - totalCredit),
             equilibree: totalDebit === totalCredit };
  };
const resultatDuLivre = (livre) => {
    const somme = (t) => _r2((livre || []).filter(c => c.type === t)
      .reduce((s, c) => s + c.solde, 0));
    const produits = somme('produit');
    const charges  = somme('charge');
    return { produits, charges, resultatNet: _r2(produits - charges) };
  };
const bilanCoeur = (livre) => {
    const par = (t) => (livre || []).filter(c => c.type === t && c.solde !== 0)
      .map(c => ({ code: c.code, nom: c.nom, solde: c.solde }));
    const somme = (a) => _r2(a.reduce((s, c) => s + c.solde, 0));
    const actif    = par('actif');
    const passif   = par('passif');
    const capitaux = par('capitaux');
    const r = resultatDuLivre(livre);
    const totalActif    = somme(actif);
    const totalPassif   = somme(passif);
    const totalCapitaux = _r2(somme(capitaux) + r.resultatNet);
    const ecart = _r2(totalActif - (totalPassif + totalCapitaux));
    /* ⚠ LES DEUX SIGNES QUE LES SOLDES D'OUVERTURE MANQUENT — mesurés, pas
       supposés. Une encaisse négative n'existe pas dans une boutique qui paie
       ses fournisseurs : elle dit qu'on a compté les sorties sans jamais compter
       ce qu'il y avait au départ. Et aucun mouvement au capital dit que
       l'écriture d'ouverture n'a jamais été passée. */
    const encaisse = (livre || []).find(c => c.code === '1000');
    const capital  = (livre || []).find(c => c.code === '3000');
    return {
      actif, passif, capitaux,
      resultatExercice: r.resultatNet,
      totalActif, totalPassif, totalCapitaux,
      ecart, equilibre: ecart === 0,
      sansOuverture: !capital || (capital.debit === 0 && capital.credit === 0),
      encaisseNegative: !!encaisse && encaisse.solde < 0,
      encaisse: encaisse ? encaisse.solde : 0,
    };
  };
const rapprochement = (livre, resultatCompta, ecrituresManuelles) => {
    const duLivre = resultatDuLivre(livre);
    /* L'effet des écritures manuelles sur le RÉSULTAT (pas sur le bilan) : un
       amortissement ou une paie changent le résultat du livre sans que `Compta`
       en sache rien. On l'isole pour comparer ce qui est comparable. */
    const idx = _index();
    let effetManuel = 0;
    (ecrituresManuelles || []).forEach(e => {
      (e.lignes || []).forEach(l => {
        const c = idx[l.compte]; if (!c) return;
        if (c.type === 'produit') effetManuel += _r2(l.credit - l.debit);
        if (c.type === 'charge')  effetManuel -= _r2(l.debit - l.credit);
      });
    });
    effetManuel = _r2(effetManuel);
    const attendu = resultatCompta === null || resultatCompta === undefined
      ? null : _r2(_n(resultatCompta) + effetManuel);
    const ecart = attendu === null ? null : _r2(duLivre.resultatNet - attendu);
    return {
      resultatDuLivre: duLivre.resultatNet,
      resultatDeCompta: resultatCompta === null || resultatCompta === undefined ? null : _r2(resultatCompta),
      effetManuel, attendu, ecart,
      concorde: ecart === 0,
    };
  };
const IGRF_NOMS = {
    '1001': ['Encaisse', 'Cash'],
    '1066': ['Taxes à recevoir (CTI/RTI)', 'Taxes receivable'],
    '1121': ['Stock de marchandises destinées à la revente', 'Inventory of goods for sale'],
    '2599': ['Total de l’actif', 'Total assets'],
    '2680': ['Taxes à payer (TPS/TVQ)', 'Taxes payable'],
    '3499': ['Total du passif', 'Total liabilities'],
    '3551': ['Capital du propriétaire — début', 'General partners\' capital beginning balance'],
    '3552': ['Bénéfice net (perte) du propriétaire', 'General partners\' net income (loss)'],
    '3553': ['Retraits du propriétaire', 'General partners\' drawings'],
    '3554': ['Apports du propriétaire', 'General partners\' contributions during the fiscal period'],
    '3560': ['Capital du propriétaire — fin', 'General partners\' capital ending balance'],
    '3575': ['Total du capital', 'Total partners\' capital'],
    '3585': ['Total du passif et du capital', 'Total liabilities and partners\' capital'],
    '8000': ['Ventes nettes de biens et de services', 'Trade sales of goods and services'],
    '8089': ['Total des ventes de biens et de services', 'Total sales of goods and services'],
    '8299': ['Total des revenus', 'Total revenue'],
    '8518': ['Coût des ventes', 'Cost of sales'],
    '8519': ['Bénéfice brut (perte brute)', 'Gross profit/loss'],
    '8521': ['Publicité', 'Advertising'],
    '8523': ['Repas et frais de représentation', 'Meals and entertainment'],
    '8590': ['Créances irrécouvrables', 'Bad debt expense'],
    '8690': ['Assurances', 'Insurance'],
    '8710': ['Intérêts et frais bancaires', 'Interest and bank charges'],
    '8715': ['Frais bancaires (frais d’encaissement)', 'Bank charges'],
    '8760': ['Taxes d’affaires, permis et cotisations', 'Business taxes, licences and memberships'],
    '8810': ['Frais de bureau', 'Office expenses'],
    '8811': ['Papeterie et fournitures', 'Office stationery and supplies'],
    '8860': ['Honoraires professionnels', 'Professional fees'],
    '8871': ['Frais de gestion et d’administration', 'Management and administration fees'],
    '8910': ['Loyer', 'Rental'],
    '8960': ['Réparations et entretien', 'Repairs and maintenance'],
    '9060': ['Salaires et traitements', 'Salaries and wages'],
    '9200': ['Frais de déplacement', 'Travel expenses'],
    '9220': ['Services publics', 'Utilities'],
    '9270': ['Autres charges', 'Other expenses'],
    '9275': ['Livraison, transport et messagerie', 'Delivery, shipping and postage'],
    '9281': ['Frais de véhicule', 'Vehicle expenses'],
    '9367': ['Total des charges d’exploitation', 'Total operating expenses'],
    '9368': ['Total des dépenses', 'Total expenses'],
    '9999': ['Bénéfice net (perte nette) après impôts', 'Net income/loss after taxes and extraordinary items'],
  };
const IGRF_FIXES = {
    '1000': '1001', '1200': '1121', '1300': '1066',
    '2300': '2680', '2310': '2680',
    '3000': '3551', '3100': '3554', '3200': '3553',
    '4000': '8000', '4010': '8000', '4020': '8000', '4100': '8000',
    '5000': '8518', '5900': '8715',
  };
const IGRF_CATEGORIES = {
    pub: '8521', repas: '8523', creances: '8590', assurance: '8690', interets: '8710',
    permis: '8760', bureau: '8810', emballage: '8811', honoraires: '8860', gestion: '8871',
    loyer: '8910', entretien: '8960', salaires: '9060', deplacement: '9200', telecom: '9220',
    livraison: '9275', vehicule: '9281', web: '9270', autre: '9270',
  };
const IGRF_A_RECLASSER = { domicile: 'Bureau à domicile : ligne fiscale 9945 (T2125/TP-80), sans code IGRF — rangé en 9270, à reclasser par le comptable.' };
const codeIgrf = (compte) => {
    if (!compte) return null;
    if (IGRF_FIXES[compte.code]) return IGRF_FIXES[compte.code];
    if (compte.type === 'charge' && String(compte.code).indexOf('CH-') === 0) {
      return IGRF_CATEGORIES[compte.code.slice(3)] || '9270';
    }
    return null;
  };
const igrfCoeur = (livre) => {
    const par = {};          // code -> { montant, comptes: [] }
    const aReclasser = [];
    const nonClasses = [];
    (livre || []).forEach(c => {
      if (c.debit === 0 && c.credit === 0) return;
      const code = codeIgrf(c);
      if (!code) { nonClasses.push({ code: c.code, nom: c.nom, solde: c.solde }); return; }
      if (c.type === 'charge' && String(c.code).indexOf('CH-') === 0) {
        const cle = c.code.slice(3);
        if (IGRF_A_RECLASSER[cle]) aReclasser.push({ compte: c.code, nom: c.nom, igrf: code, montant: c.solde, motif: IGRF_A_RECLASSER[cle] });
        else if (!IGRF_CATEGORIES[cle]) aReclasser.push({ compte: c.code, nom: c.nom, igrf: code, montant: c.solde,
          motif: 'Catégorie sans code IGRF connu — rangée en 9270, à confirmer.' });
      }
      const b = par[code] || (par[code] = { montant: 0, comptes: [] });
      /* Le solde du livre est DÉJÀ dans le sens de sa catégorie (actif et charge
         au débit, le reste au crédit) : un retrait sort négatif, un rabais aussi.
         On additionne donc tel quel. */
      b.montant = _r2(b.montant + c.solde);
      b.comptes.push(c.code + ' ' + c.nom);
    });
    const m = (code) => par[code] ? par[code].montant : 0;

    const res = resultatDuLivre(livre);
    const v8000 = m('8000');
    const v8518 = m('8518');
    const chargesExpl = Object.keys(par).filter(k => +k >= 8520 && +k <= 9366).sort();
    const v9367 = _r2(chargesExpl.reduce((s, k) => s + m(k), 0));
    const v9368 = _r2(v8518 + v9367);
    const v9999 = _r2(v8000 - v9368);

    const v2599 = _r2(m('1001') + m('1066') + m('1121'));
    const v3499 = _r2(m('2680'));
    const v3560 = _r2(m('3551') + v9999 + m('3553') + m('3554'));

    const L = (code, montant, total) => ({ code, nom: IGRF_NOMS[code][0], nomEn: IGRF_NOMS[code][1],
      montant: _r2(montant), total: !!total, comptes: par[code] ? par[code].comptes : [] });
    const garder = (code) => par[code] && par[code].montant !== 0;
    const bilan = []
      .concat(['1001', '1066', '1121'].filter(garder).map(k => L(k, m(k))))
      .concat([L('2599', v2599, true)])
      .concat(garder('2680') ? [L('2680', m('2680'))] : [])
      .concat([L('3499', v3499, true)])
      .concat(['3551'].filter(garder).map(k => L(k, m(k))))
      .concat([L('3552', v9999)])
      .concat(['3553', '3554'].filter(garder).map(k => L(k, m(k))))
      .concat([L('3560', v3560, true), L('3575', v3560, true), L('3585', _r2(v3499 + v3560), true)]);
    const resultats = []
      .concat([L('8000', v8000), L('8089', v8000, true), L('8299', v8000, true)])
      .concat([L('8518', v8518), L('8519', _r2(v8000 - v8518), true)])
      .concat(chargesExpl.filter(garder).map(k => L(k, m(k))))
      .concat([L('9367', v9367, true), L('9368', v9368, true), L('9999', v9999, true)]);

    /* ⚠ LES DEUX INVARIANTS. Le premier relie l'IGRF au livre (même résultat
       par deux additions différentes) ; le second est l'équation du bilan sous
       ses codes. Un compte oublié par la table ferait mentir l'un des deux. */
    const controles = {
      resultat: { igrf: v9999, livre: res.resultatNet, concorde: v9999 === res.resultatNet },
      bilan: { actif: v2599, passifEtCapital: _r2(v3499 + v3560), concorde: v2599 === _r2(v3499 + v3560) },
    };
    return { bilan, resultats, controles, aReclasser, nonClasses,
             ok: controles.resultat.concorde && controles.bilan.concorde && !nonClasses.length };
  };
const _q = (v) => '"' + String(v == null ? '' : v).split('"').join('""') + '"';
const igrfCsv = (igrf, annee) => {
    const t = [['Section', 'Code IGRF / GIFI code', 'Libellé', 'Description', 'Montant / Amount', 'Comptes du livre / Ledger accounts']];
    (igrf.bilan || []).forEach(l => t.push(['Bilan / Balance sheet', l.code, l.nom, l.nomEn, l.montant.toFixed(2), l.comptes.join(' | ')]));
    (igrf.resultats || []).forEach(l => t.push(['Résultats / Income statement', l.code, l.nom, l.nomEn, l.montant.toFixed(2), l.comptes.join(' | ')]));
    return '﻿' + t.map(r => r.map(_q).join(',')).join('\r\n') + '\r\n';
  };
const igrfImport = (igrf) => (igrf.bilan || []).concat(igrf.resultats || [])
    .map(l => l.code + ',' + l.montant.toFixed(2)).join('\r\n') + '\r\n';
const _assiette = (annee) => {
    const an = String(annee);
    const commandes = (typeof DB !== 'undefined' && DB.getOrders)
      ? DB.getOrders().filter(o => _an(o.createdAt) === an) : [];
    const remboursements = (typeof DB !== 'undefined' && DB.getRefunds)
      ? DB.getRefunds().filter(r => _an(r.createdAt) === an) : [];
    const depenses = (typeof Expenses !== 'undefined' && Expenses.getExpensesByYear)
      ? Expenses.getExpensesByYear(an) : [];
    const coutParProduit = {};
    if (typeof DB !== 'undefined' && DB.getProducts) {
      DB.getProducts().forEach(p => {
        const c = parseFloat(p.acquisitionCost);
        if (isFinite(c) && c > 0) coutParProduit[p.id] = c;
      });
    }
    const sq = (typeof Payments !== 'undefined' && Payments.getSquareSummary)
      ? Payments.getSquareSummary(+annee) : null;
    return { annee: +annee, commandes, remboursements, depenses, coutParProduit,
             fraisPaiement: sq ? sq.fees : 0, fraisConnus: !!sq };
  };
const livreCoeur = (demande) => {
    const q = demande || {};
    const annee = (() => {
      const a = parseInt(q.annee, 10);
      return (a >= 2000 && a <= 2100) ? a : new Date().getFullYear();
    })();

    const assiette = _assiette(annee);
    const derive   = ecrituresDeriveesCoeur(assiette);
    const manuelles = manuellesDeLAnnee(annee);
    const ecritures = derive.ecritures.concat(manuelles)
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));

    const comptes = plan();
    const livre   = grandLivreCoeur(ecritures, comptes);
    const horsPlan = lignesHorsPlan(ecritures, comptes);
    const balance = balanceCoeur(livre);
    const bilan   = bilanCoeur(livre);

    /* ⚠ LE RÉSULTAT DE `Compta` EST DEMANDÉ À `Compta`, PAS REFAIT. S'il manque,
       on rend le livre quand même et on dit que le rapprochement n'a pas pu se
       faire — un livre sans son contrôle vaut mieux qu'un écran vide, à
       condition de ne pas faire passer l'un pour l'autre. */
    const resCompta = (typeof Compta !== 'undefined' && Compta.resultatCoeur)
      ? Compta.resultatCoeur(assiette).resultatNet : null;
    const rappro = rapprochement(livre, resCompta, manuelles);

    const avertissements = [];
    if (!balance.equilibree) avertissements.push({ code: 'balance-desequilibree', ecart: balance.ecart });
    if (horsPlan.length) avertissements.push({ code: 'lignes-hors-plan', nombre: horsPlan.length, exemples: horsPlan.slice(0, 5) });
    if (derive.refus.length)  avertissements.push({ code: 'ecritures-refusees', nombre: derive.refus.length });
    if (derive.unitesSansCout > 0) avertissements.push({ code: 'cout-inconnu',
      nombre: derive.unitesSansCout, produits: derive.produitsSansCout.slice(0, 8) });
    if (!derive.fraisConnus) avertissements.push({ code: 'frais-inconnus', annee });
    else if (derive.ecritures.some(e => e.source === 'frais')) avertissements.push({ code: 'frais-au-31-decembre', annee });
    if (derive.ecartsTotal.length) avertissements.push({ code: 'ecarts-de-total', nombre: derive.ecartsTotal.length,
      exemples: derive.ecartsTotal.slice(0, 5) });
    /* ⚠ L'ÉCART DU BILAN EST UN INVARIANT, PAS UNE NOUVELLE. S'il n'est pas nul,
       une écriture bancale a franchi la fabrique : c'est grave, et ça se dit
       autrement qu'un manque de soldes d'ouverture. */
    if (!bilan.equilibre) avertissements.push({ code: 'bilan-desequilibre', ecart: bilan.ecart });
    if (bilan.sansOuverture) avertissements.push({ code: 'sans-solde-ouverture',
      encaisse: bilan.encaisse, encaisseNegative: bilan.encaisseNegative });
    if (resCompta === null) avertissements.push({ code: 'rapprochement-impossible' });
    else if (!rappro.concorde) avertissements.push({ code: 'rapprochement-diverge', ecart: rappro.ecart });

    return {
      ok: true,
      annee,
      comptes,
      journal: ecritures,
      nbDerivees: derive.ecritures.length,
      nbManuelles: manuelles.length,
      livre, balance, bilan, horsPlan,
      resultat: resultatDuLivre(livre),
      rapprochement: rappro,
      ecartsTotal: derive.ecartsTotal,
      refus: derive.refus,
      avertissements,
      /* L'IGRF voyage avec le livre : la fenêtre n'a qu'à l'afficher et à
         écrire les deux fichiers que le site a déjà composés. */
      igrf: (() => { const g = igrfCoeur(livre);
        return Object.assign(g, { csv: igrfCsv(g, annee), importTxt: igrfImport(g),
          nomCsv: 'igrf-' + annee + '.csv', nomImport: 'igrf-' + annee + '-import.txt' }); })(),
      /* ⚠ LA BASE DE RECONNAISSANCE VOYAGE AVEC LES CHIFFRES, elle n'est pas
         écrite en dur dans la fenêtre : ainsi elle ne peut pas être oubliée à
         l'écran, et le jour où elle change, l'écran change avec elle. */
      base: 'exercice-date-de-commande-et-de-depense',
    };
  };
return { livreCoeur };
})();
const Expenses = (() => {
const LS = 'elg_expenses';
const CATS = [
    { key:'pub',        label:'Publicité',                         line:'8521', labelEn:'Advertising' },
    { key:'repas',      label:'Repas et représentation (50 %)',    line:'8523', labelEn:'Meals and entertainment (50%)', part: 0.5 },
    { key:'creances',   label:'Créances irrécouvrables',           line:'8590', labelEn:'Bad debts', taxes: false },
    { key:'assurance',  label:'Assurances',                        line:'8690', labelEn:'Insurance', taxes: false },
    { key:'interets',   label:'Intérêts et frais bancaires',       line:'8710', labelEn:'Interest and bank charges', taxes: false },
    { key:'permis',     label:'Taxes d\'affaires, permis et cotisations', line:'8760', labelEn:'Business taxes, licences and memberships' },
    { key:'bureau',     label:'Frais de bureau (petits articles)', line:'8810', labelEn:'Office expenses' },
    { key:'honoraires', label:'Honoraires professionnels',         line:'8860', labelEn:'Professional fees' },
    { key:'gestion',    label:'Frais de gestion et administration',line:'8871', labelEn:'Management and administration fees' },
    { key:'loyer',      label:'Loyer',                             line:'8910', labelEn:'Rent' },
    { key:'entretien',  label:'Entretien et réparations',          line:'8960', labelEn:'Maintenance and repairs' },
    { key:'salaires',   label:'Salaires et avantages',             line:'9060', labelEn:'Salaries and benefits', taxes: false },
    { key:'deplacement',label:'Frais de déplacement (hébergement, transport)', line:'9200', labelEn:'Travel expenses (lodging, transport)' },
    { key:'telecom',    label:'Télécom, électricité (services)',   line:'9220', labelEn:'Telephone and utilities' },
    { key:'livraison',  label:'Livraison, transport, messagerie',  line:'9275', labelEn:'Delivery, freight and courier' },
    { key:'vehicule',   label:'Frais de véhicule à moteur',        line:'9281', labelEn:'Motor vehicle expenses' },
    { key:'emballage',  label:'Emballage et fournitures d\'expédition', line:'8811', labelEn:'Packaging and shipping supplies' },
    { key:'web',        label:'Site web, logiciels (SaaS)',        line:'9270', labelEn:'Website and software (SaaS)' },
    { key:'stock',      label:'Achats de marchandise (stock)',     line:'8320', labelEn:'Merchandise purchases (inventory)' },
    { key:'domicile',   label:'Bureau à domicile (part d\'affaires)', line:'9945', labelEn:'Business-use-of-home (business share)' },
    { key:'autre',      label:'Autres dépenses',                   line:'9270', labelEn:'Other expenses' },
  ];
const CAT_MAP = Object.fromEntries(CATS.map(c => [c.key, c]));
const _get = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch { return []; } };
const getExpenses       = () => _get();
const getExpensesByYear = (y) => _get().filter(e => String(e.date || '').slice(0, 4) === String(y));
const _partSaisie = (e) => {
    const v = parseFloat(e && e.partAffaires);
    return (isFinite(v) && v >= 0 && v < 100) ? v / 100 : 1;
  };
const partDeductible = (e) => {
    if (!e) return 1;
    if (e.category !== 'vehicule') return _partCategorie(e) * _partSaisie(e);
    return _partCategorie(e);
  };
const _partCategorie = (e) => {
    const c = CAT_MAP[e.category];
    if (c && typeof c.part === 'number') return c.part;
    if (e.category === 'vehicule' && typeof Vehicules !== 'undefined' && Vehicules.partDepense) {
      try { return Vehicules.partDepense(e).facteur; } catch (x) { return 1; }
    }
    return 1;
  };
const montantDeductible = (e) => (parseFloat(e && e.amount) || 0) * partDeductible(e);
const taxesRecuperables = (e) => !(e && CAT_MAP[e.category] && CAT_MAP[e.category].taxes === false);
const tpsAdmissible = (e) => taxesRecuperables(e) ? (parseFloat(e && e.tps) || 0) * partDeductible(e) : 0;
const tvqAdmissible = (e) => taxesRecuperables(e) ? (parseFloat(e && e.tvq) || 0) * partDeductible(e) : 0;
const totalTps = (y) => getExpensesByYear(y).reduce((s, e) => s + tpsAdmissible(e), 0);
const totalTvq = (y) => getExpensesByYear(y).reduce((s, e) => s + tvqAdmissible(e), 0);
const _duTrim = (y, q) => getExpensesByYear(y).filter((e) => {
    const m = parseInt(String(e.date || '').slice(5, 7), 10) - 1;
    return m >= q * 3 && m < q * 3 + 3;
  });
const totalTpsTrim = (y, q) => _duTrim(y, q).reduce((s, e) => s + tpsAdmissible(e), 0);
const totalTvqTrim = (y, q) => _duTrim(y, q).reduce((s, e) => s + tvqAdmissible(e), 0);
const sumByTaxLine = (y) => {
    const out = {};
    getExpensesByYear(y).forEach(e => {
      const line = (CAT_MAP[e.category] || {}).line || '9270';
      out[line] = (out[line] || 0) + montantDeductible(e);
    });
    return out;
  };
return { CATS, getExpenses, sumByTaxLine, totalTps, totalTpsTrim, totalTvq, totalTvqTrim, CAT_MAP, tpsAdmissible, tvqAdmissible, getExpensesByYear };
})();
const Compta = (() => {
const _taxeNonRecup = (e) => {
    try { const c = (typeof Expenses !== 'undefined' && Expenses.CAT_MAP) ? Expenses.CAT_MAP[e.category] : null; return !!(c && c.taxes === false); }
    catch (x) { return false; }
  };
const rabaisDe = (o) => {
    if (!o) return 0;
    const d = parseFloat(o.discount);
    if (isFinite(d) && d !== 0) return d;
    /* ⚠ LE REPLI SERT AUX VIEILLES COMMANDES, PAS AUX NEUVES. Une commande
       d'avant le champ `discount` peut ne porter que le détail. On ne
       l'additionne QUE dans ce cas — jamais en même temps que `discount`, ce
       qui reproduirait exactement le défaut qu'on vient de corriger. */
    return (parseFloat(o.couponDiscount) || 0) + (parseFloat(o.autoDiscount) || 0);
  };
const venteNetteDe = (o) => (parseFloat(o && o.subtotal) || 0) - rabaisDe(o);
const _n    = (v) => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
const _r2   = (v) => Math.round((_n(v) + Number.EPSILON) * 100) / 100;
const _an   = (iso) => String(iso || '').slice(0, 4);
const _mois = (iso) => { const m = parseInt(String(iso || '').slice(5, 7), 10); return (m >= 1 && m <= 12) ? m : 0; };
const _z12  = () => [0,0,0,0,0,0,0,0,0,0,0,0];
const estVente = (o) => !!o && o.status !== 'cancelled';
const resultatCoeur = (donnees) => {
    const d = donnees || {};
    /* ⚠ ON JETTE LES ENTRÉES VIDES AVANT DE COMPTER, et ce n'est pas de la
       prudence décorative : le banc a fait tomber tout le rapport avec UN seul
       `null` dans la liste des remboursements. Une exception ici ne vide pas la
       ligne fautive — elle vide l'écran entier, et l'utilisateur voit « Erreur
       inattendue » là où il attendait ses chiffres de l'année. Une donnée sale
       doit coûter sa propre ligne, jamais le rapport. */
    const commandes = (d.commandes || []).filter(estVente);
    const rembours  = (d.remboursements || []).filter(Boolean);
    const depenses  = (d.depenses || []).filter(Boolean);
    const couts     = d.coutParProduit || {};

    // ── 1. REVENUS ─────────────────────────────────────────────────────────
    let ventesBrutes = 0, rabais = 0, livraison = 0;
    commandes.forEach(o => {
      ventesBrutes += _n(o.subtotal);
      rabais       += rabaisDe(o);
      livraison    += _n(o.shippingCost);
    });

    /* ⚠⚠ LES RETOURS SE DÉDUISENT DU REVENU, ET C'EST NEUF. Le T2125 et le
       TP-80 actuels ne les soustraient NULLE PART : ils lisent les commandes et
       ignorent la table des remboursements. Une année avec beaucoup de retours
       y apparaît donc plus rentable qu'elle ne l'a été — et c'est le genre
       d'erreur qui se paie à la vérification, pas à la lecture.
       ⚠ On prend `subtotal` (marchandise, hors taxes) et `shippingRefund`
       séparément : les taxes remboursées ne sont pas une charge, elles
       retournent au fisc et se règlent dans la remise TPS/TVQ. */
    let retoursMarchandise = 0, retoursLivraison = 0;
    rembours.forEach(r => {
      retoursMarchandise += _n(r.subtotal);
      retoursLivraison   += _n(r.shippingRefund);
    });

    const ventesNettes = ventesBrutes - rabais - retoursMarchandise;
    const revenuTotal  = ventesNettes + livraison - retoursLivraison;

    // ── 2. COÛT DES MARCHANDISES VENDUES ───────────────────────────────────
    /* ⚠⚠ CALCULÉ SUR LES UNITÉS RÉELLEMENT VENDUES, PAS PAR L'INVENTAIRE. La
       méthode fiscale (stock d'ouverture + achats − stock de clôture) suppose
       un inventaire compté à deux dates ; le T2125 actuel laisse d'ailleurs la
       ligne 8519 en blanc, « À calculer ». Ici on multiplie chaque article
       vendu par son coût d'acquisition : c'est la seule méthode qui donne une
       MARGE PAR MOIS, et la marge par mois est ce qu'il a demandé.

       ⚠ ET ON COMPTE CE QU'ON NE SAIT PAS. Un produit sans `acquisitionCost`
       n'a pas un coût de zéro : il a un coût INCONNU, et le traiter comme zéro
       gonfle la marge en silence. On recense donc les unités sans coût pour que
       l'écran puisse dire « marge incomplète : 14 unités sans coût connu »
       plutôt que d'afficher un beau chiffre faux. */
    let coutMarchandises = 0, unitesVendues = 0, unitesSansCout = 0;
    const sansCoutNoms = new Set();
    const _passerItems = (items, signe) => {
      (items || []).forEach(it => {
        const q = _n(it.quantity) || 0;
        const c = couts[it.productId];
        unitesVendues += signe * q;
        if (c === undefined || c === null || !isFinite(parseFloat(c))) {
          if (signe > 0) { unitesSansCout += q; sansCoutNoms.add(String(it.name || it.productId || '?')); }
          return;
        }
        coutMarchandises += signe * q * _n(c);
      });
    };
    commandes.forEach(o => _passerItems(o.items, +1));
    /* ⚠ LA MARCHANDISE RENDUE RETIRE SON COÛT. Sans ça, une commande retournée
       laisserait son coût dans les charges alors que l'article est revenu sur
       la tablette : la marge de l'année baisserait pour une vente qui n'a pas
       eu lieu. */
    rembours.forEach(r => _passerItems(r.items, -1));

    // ── 3. CHARGES ─────────────────────────────────────────────────────────
    /* ⚠⚠ « ACHATS DE MARCHANDISE » EST ÉCARTÉ DES CHARGES, ET C'EST VOULU.
       La catégorie `stock` des Dépenses sert à remplir la ligne 8320 du T2125,
       qui fait partie du COÛT DES MARCHANDISES, pas des dépenses d'exploitation.
       Comme le coût des marchandises est déjà calculé ci-dessus par les unités
       vendues, additionner les deux compterait la même marchandise deux fois —
       une fois à l'achat, une fois à la vente. Elle est donc sortie des charges
       et rendue À PART (`achatsMarchandise`), pour que l'écran puisse la
       montrer sans la faire entrer dans le résultat. */
    const CAT_STOCK = 'stock';
    const parCategorie = {};
    const depensesMois = _z12();
    let depensesExploitation = 0, achatsMarchandise = 0, tpsPayee = 0, tvqPayee = 0;
    /* ⚠ MÊME RÈGLE QUE LE GRAND LIVRE (2026-10-11, phase C) : seule la part ADMISSIBLE de la taxe se récupère
       (Expenses.tpsAdmissible / tvqAdmissible : repas 50 %, part d'affaires, usage mixte, catégorie sans taxe
       récupérable) ; le reste fait partie du coût. Sans cela, le résultat et le grand livre divergeraient. */
    const _adm = (e) => {
      try {
        if (typeof Expenses !== 'undefined' && Expenses.tpsAdmissible && Expenses.tvqAdmissible) {
          return [Math.min(_n(e.tps), _n(Expenses.tpsAdmissible(e))), Math.min(_n(e.tvq), _n(Expenses.tvqAdmissible(e)))];
        }
      } catch (x) {}
      return _taxeNonRecup(e) ? [0, 0] : [_n(e.tps), _n(e.tvq)];
    };
    depenses.forEach(e => {
      const m = _mois(e.date);
      const [aTps, aTvq] = _adm(e);
      const montant = _n(e.amount) + (_n(e.tps) - aTps) + (_n(e.tvq) - aTvq);
      tpsPayee += aTps; tvqPayee += aTvq;
      if (e.category === CAT_STOCK) { achatsMarchandise += montant; return; }
      depensesExploitation += montant;
      parCategorie[e.category || 'autre'] = (parCategorie[e.category || 'autre'] || 0) + montant;
      if (m) depensesMois[m - 1] += montant;
    });

    const fraisPaiement = _n(d.fraisPaiement);
    const chargesTotal  = depensesExploitation + fraisPaiement;

    // ── 4. RÉSULTAT ────────────────────────────────────────────────────────
    const margeBrute  = revenuTotal - coutMarchandises;
    const resultatNet = margeBrute - chargesTotal;

    // ── 5. LA RÉPARTITION PAR MOIS ─────────────────────────────────────────
    /* Douze cases, toujours douze, même sur une année vide : un tableau qui
       change de longueur selon les données oblige chaque lecteur à se défendre,
       et un seul oubli dessine un graphique décalé d'un mois. */
    const revenuMois = _z12(), coutMois = _z12(), venteMois = _z12();
    const nbMois = _z12();
    commandes.forEach(o => {
      const m = _mois(o.createdAt); if (!m) return;
      venteMois[m - 1]  += venteNetteDe(o);
      revenuMois[m - 1] += venteNetteDe(o) + _n(o.shippingCost);
      nbMois[m - 1]     += 1;
      (o.items || []).forEach(it => {
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        coutMois[m - 1] += (_n(it.quantity) || 0) * _n(c);
      });
    });
    rembours.forEach(r => {
      const m = _mois(r.createdAt); if (!m) return;
      venteMois[m - 1]  -= _n(r.subtotal);
      revenuMois[m - 1] -= _n(r.subtotal) + _n(r.shippingRefund);
      (r.items || []).forEach(it => {
        const c = couts[it.productId];
        if (c === undefined || c === null || !isFinite(parseFloat(c))) return;
        coutMois[m - 1] -= (_n(it.quantity) || 0) * _n(c);
      });
    });

    const mois = [];
    for (let i = 0; i < 12; i++) {
      mois.push({
        mois: i + 1,
        commandes: nbMois[i],
        ventesNettes: _r2(venteMois[i]),
        revenu: _r2(revenuMois[i]),
        coutMarchandises: _r2(coutMois[i]),
        margeBrute: _r2(revenuMois[i] - coutMois[i]),
        depenses: _r2(depensesMois[i]),
        resultat: _r2(revenuMois[i] - coutMois[i] - depensesMois[i]),
      });
    }

    return {
      annee: d.annee || null,
      nbCommandes: commandes.length,
      nbRemboursements: rembours.length,
      // Revenus
      ventesBrutes: _r2(ventesBrutes),
      rabais: _r2(rabais),
      retoursMarchandise: _r2(retoursMarchandise),
      ventesNettes: _r2(ventesNettes),
      livraison: _r2(livraison),
      retoursLivraison: _r2(retoursLivraison),
      revenuTotal: _r2(revenuTotal),
      // Coût des marchandises
      coutMarchandises: _r2(coutMarchandises),
      unitesVendues,
      unitesSansCout,
      produitsSansCout: [...sansCoutNoms].sort(),
      coutComplet: unitesSansCout === 0,
      margeBrute: _r2(margeBrute),
      margePct: revenuTotal > 0 ? _r2((margeBrute / revenuTotal) * 100) : null,
      // Charges
      depensesParCategorie: parCategorie,
      depensesExploitation: _r2(depensesExploitation),
      achatsMarchandise: _r2(achatsMarchandise),
      fraisPaiement: _r2(fraisPaiement),
      chargesTotal: _r2(chargesTotal),
      // Résultat
      resultatNet: _r2(resultatNet),
      // Taxes payées sur les achats (crédits) — pour la remise, pas pour le résultat
      tpsPayee: _r2(tpsPayee),
      tvqPayee: _r2(tvqPayee),
      mois,
    };
  };
const _coutParProduit = () => {
    const out = {};
    if (typeof DB === 'undefined' || !DB.getProducts) return out;
    DB.getProducts().forEach(p => {
      const c = parseFloat(p.acquisitionCost);
      if (isFinite(c) && c > 0) out[p.id] = c;
    });
    return out;
  };
const _assiette = (annee) => {
    const an = String(annee);
    const commandes = (typeof DB !== 'undefined' && DB.getOrders)
      ? DB.getOrders().filter(o => _an(o.createdAt) === an) : [];
    const remboursements = (typeof DB !== 'undefined' && DB.getRefunds)
      ? DB.getRefunds().filter(r => _an(r.createdAt) === an) : [];
    const depenses = (typeof Expenses !== 'undefined' && Expenses.getExpensesByYear)
      ? Expenses.getExpensesByYear(an) : [];
    /* ⚠ LES FRAIS D'ENCAISSEMENT VIENNENT D'UN CACHE, ET PEUVENT MANQUER.
       `getSquareSummary` rend `null` quand rien n'a été rapatrié pour l'année :
       ce n'est PAS zéro frais, c'est « on ne sait pas ». On le dit au lieu de
       poser 0, sinon le résultat net paraît meilleur qu'il n'est. */
    const sq = (typeof Payments !== 'undefined' && Payments.getSquareSummary)
      ? Payments.getSquareSummary(+annee) : null;
    return {
      annee: +annee, commandes, remboursements, depenses,
      coutParProduit: _coutParProduit(),
      fraisPaiement: sq ? sq.fees : 0,
      fraisConnus: !!sq,
    };
  };
const resultat = (annee) => {
    const a = _assiette(annee);
    const r = resultatCoeur(a);
    r.fraisConnus = a.fraisConnus;
    return r;
  };
return { rabaisDe, venteNetteDe, estVente, resultatCoeur };
})();
const Cart = (() => {
const NOTIFS_KEY = 'elg_stock_notifs';
const getStockNotifs = () => { try { return JSON.parse(localStorage.getItem(NOTIFS_KEY)) || []; } catch { return []; } };
const saveStockNotifs = ns => localStorage.setItem(NOTIFS_KEY, JSON.stringify(ns));
const markNotifsNotified = ids => {
    const ns = getStockNotifs().map(n => ids.includes(n.id) ? { ...n, notified: true } : n);
    if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(NOTIFS_KEY, ns);
    else saveStockNotifs(ns);
    if (typeof TursoDB !== 'undefined' && TursoDB.configListUpsert) {
      ns.filter(n => ids.includes(n.id)).forEach(n => TursoDB.configListUpsert('stock_notifs', n));
    }
  };
return { markNotifsNotified };
})();
const Photos = (() => {
let _items = [];
let _seq = 0, _usbBound = false, _q = '', _sort = 'recent';
const _CLE_LOCALE = 'elg_photo_lib';
let _charge = false;
const _ecrireLocal = () => { try { localStorage.setItem(_CLE_LOCALE, JSON.stringify(_items)); } catch (e) {} };
const _cabImg = (x) => { const v = (x && (x.humain || x.fantome || x.result || x.transparent || x.src)) || ''; return /^https:\/\//.test(v) ? String(v) : ''; };
const _cabVu = new Map();
const _cabFiliation = (avant, apres) => {
    if (!avant || !apres || avant === apres) return Promise.resolve(null);
    try {
      return fetch('tnb-proxy.php?action=cabineFiliation', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cabineFiliation', parent: avant, image: apres }) }).then((r) => r.json()).catch(() => null);
    } catch (e) { return Promise.resolve(null); }
  };
const _persister = async (it) => {
    _ecrireLocal();
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return false;
    /* (2026-10-19, audit — lot S1) LE CODE PH- EST ATTRIBUÉ PAR LE SERVEUR pour une photo neuve dont le code est
       déjà porté (deux postes qui importent en même temps) : on reprend celui qu'il rend. */
    let ok;
    if (TursoDB.configListUpsertR) {
      const rep = await TursoDB.configListUpsertR('photo_lib', it);
      ok = !!rep;
      if (rep && rep.code && rep.code !== it.code) {
        it.code = rep.code;
        const n = parseInt(String(rep.code).replace(/[^0-9]/g, ''), 10);
        if (n > _seq) _seq = n;
        _ecrireLocal();
        try { if (_onPhotos()) _renderTable(); } catch (e) {}
      }
    } else ok = await TursoDB.configListUpsert('photo_lib', it);
    // la filiation pour la cabine : l'image courante a changé depuis la dernière fois qu'on l'a rangée
    if (ok && it && it.id) {
      const apres = _cabImg(it), avant = _cabVu.get(it.id);
      if (apres) { _cabVu.set(it.id, apres); if (avant && avant !== apres) await _cabFiliation(avant, apres); }
    }
    // ⚠ UN ÉCHEC D'ÉCRITURE SE DIT. Laisser croire qu'une photo est rangée alors
    // qu'elle ne survivra pas au rechargement est le pire des silences.
    if (!ok && typeof Toast !== 'undefined') {
      Toast.show('⚠ ' + (it.code || 'Photo') + ' : enregistrement dans le nuage échoué.', 'error', 7000);
    }
    return ok;
  };
const _CHECKER = 'background:conic-gradient(#e2e2e2 25%,#fff 0 50%,#e2e2e2 0 75%,#fff 0) 0 0/14px 14px';
const _can  = (p) => (typeof Staff === 'undefined' || !Staff.can) ? true : Staff.can(p);
const _find = (id) => _items.find((it) => it.id === id);
const _onPhotos = () => !!document.getElementById('ph-root');
const _esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const _pad = (n) => ('000000' + n).slice(-6);
const _bytes = (dataUrl) => { const m = /;base64,(.*)$/.exec(dataUrl || ''); if (!m) return 0; const b = m[1]; return Math.floor(b.length * 3 / 4) - (b.slice(-2) === '==' ? 2 : b.slice(-1) === '=' ? 1 : 0); };
const _fmtSize = (n) => !n ? '—' : (n < 1024 ? n + ' o' : n < 1048576 ? (n / 1024).toFixed(1) + ' Ko' : (n / 1048576).toFixed(2) + ' Mo');
const _empreinte = async (donnee) => {
    try {
      if (!donnee) return '';
      let octets;
      if (typeof donnee === 'string') {
        const i = donnee.indexOf(',');
        const b64 = (i >= 0) ? donnee.slice(i + 1) : donnee;
        const bin = atob(b64);
        octets = new Uint8Array(bin.length);
        for (let k = 0; k < bin.length; k++) octets[k] = bin.charCodeAt(k);
      } else {
        octets = new Uint8Array(donnee);
      }
      const h = await crypto.subtle.digest('SHA-256', octets);
      return Array.from(new Uint8Array(h)).map((x) => x.toString(16).padStart(2, '0')).join('');
    } catch (e) { return ''; }
  };
const _dejaLa = (emp) => (emp ? (_items.find((x) => x.empreinte === emp) || null) : null);
let _LOT_COURANT = null;
const _addImage = async (name, dataUrl, octetsOrigine, empreinte, lot) => {
    _seq++;
    // (2026-12-07) un lot DONNÉ par l'appelant (l'import fournisseur) passe avant le lot ouvert par la fenêtre
    const L = (lot && lot.id) ? lot : _LOT_COURANT;
    const poids = _bytes(dataUrl);
    const it = {
      id: 'ph_' + Date.now().toString(36) + '_' + _seq,
      code: 'PH-' + _pad(_seq), name: name || 'photo',
      src: dataUrl, transparent: null, result: null, bgKey: '',
      status: 'à ranger…', linkedId: null, linkedName: '', linkedSku: '',
      sizeBytes: poids,
      // Le poids d'ORIGINE sert à montrer le gain (« 6,2 Mo → 88 Ko »). Sans lui,
      // la compression est invisible, donc invérifiable — et une réduction qu'on
      // ne peut pas vérifier n'est qu'une affirmation.
      sizeSrc: (octetsOrigine > 0 ? octetsOrigine : poids),
      // L'empreinte du fichier d'ORIGINE : c'est elle qui reconnaît un doublon.
      empreinte: empreinte || '',
      // Le lot par lequel cette photo est entrée — ce qui permet de la défaire.
      lotId: L ? L.id : '',
      lotNom: L ? L.nom : '',
      lotSource: L ? L.source : '',
      lotTs: L ? (L.ts || Date.now()) : Date.now(),
      ts: Date.now(),
    };
    _items.push(it);
    _charge = true;
    _renderTable();
    await _monter(it, 'src');
    it.status = 'importée';
    await _persister(it);
    _renderTable();
    return it;
  };
const _monter = async (it, champ) => {
    const v = it[champ];
    if (!v || String(v).indexOf('data:') !== 0) return true;   // déjà une adresse
    if (typeof TursoDB === 'undefined' || !TursoDB.uploadObjectIfDataUrl) return false;
    try {
      it[champ] = await TursoDB.uploadObjectIfDataUrl(v, 'phototheque');
      return true;
    } catch (e) {
      // On garde la donnée en mémoire : la photo reste utilisable dans la séance,
      // et l'on DIT que le rangement a échoué au lieu de perdre l'image.
      it.status = 'non rangée';
      if (typeof Toast !== 'undefined') Toast.show('Dépôt de ' + it.code + ' impossible : ' + (e.message || e), 'error', 7000);
      return false;
    }
  };
const _estAdresse = (v) => /^https?:\/\//i.test(String(v || ''));
const _linkCell = (it) => it.linkedId
    ? '<span style="display:inline-block;font-size:0.72rem;background:#dcfce7;color:#166534;border:1px solid #86efac;border-radius:999px;padding:0.1rem 0.5rem">' + _esc(it.linkedName) + (it.linkedSku ? ' · ' + _esc(it.linkedSku) : '') + '</span>'
    : '<span style="color:var(--c-text-muted);font-size:0.78rem">—</span>';
const _poidsCell = (it) => {
    const av = it.sizeSrc || 0, ap = it.sizeBytes || 0;
    if (!av || !ap || ap >= av * 0.95) return _fmtSize(ap);
    const pct = Math.round((1 - ap / av) * 100);
    return '<span title="Avant compression : ' + _fmtSize(av) + '">' + _fmtSize(ap)
      + ' <span style="font-size:0.68rem;color:var(--c-success-text,#157839);font-weight:700">−' + pct + '%</span></span>';
  };
const _row = (it) => {
    const thumb = it.result || it.transparent || it.src;
    const done = !!it.transparent;
    return '<tr>'
      + '<td style="width:58px"><div style="' + _CHECKER + ';width:46px;height:46px;border-radius:6px;overflow:hidden;display:flex;align-items:center;justify-content:center;cursor:pointer" onclick="Photos.openItem(\'' + it.id + '\')"><img src="' + thumb + '" style="max-width:100%;max-height:100%;object-fit:contain"></div></td>'
      + '<td><code style="font-size:0.8rem">' + it.code + '</code></td>'
      + '<td style="max-width:220px"><div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + _esc(it.name) + '">' + _esc(it.name) + '</div></td>'
      + '<td>' + _linkCell(it) + '</td>'
      + '<td style="white-space:nowrap">' + _poidsCell(it) + '</td>'
      + '<td><span style="font-size:0.78rem;color:var(--c-text-muted)">' + _esc(it.status) + '</span></td>'
      + '<td style="text-align:right;white-space:nowrap">'
      + (done ? '<button class="btn btn-ghost btn-sm" onclick="Photos.attachTo(\'' + it.id + '\')">Attacher</button>' : '<button class="btn btn-primary btn-sm" onclick="Photos.isolate(\'' + it.id + '\')">Isoler</button>')
      + '<button class="btn btn-ghost btn-sm" onclick="Photos.openItem(\'' + it.id + '\')">Ouvrir</button>'
      + '<button class="btn btn-ghost btn-sm" style="color:var(--c-error-text)" onclick="Photos.remove(\'' + it.id + '\')">✕</button>'
      + '</td></tr>';
  };
const _filtered = (q, sort) => {
    const qq = (q === undefined) ? _q : String(q || '').trim().toLowerCase();
    const ss = (sort === undefined) ? _sort : String(sort || 'recent');
    let arr = _items.slice();
    if (qq) arr = arr.filter((it) => (it.code + ' ' + it.name + ' ' + (it.linkedName || '') + ' ' + (it.linkedSku || '') + ' ' + it.status).toLowerCase().indexOf(qq) >= 0);
    if (ss === 'code') arr.sort((a, b) => a.code.localeCompare(b.code));
    else if (ss === 'name') arr.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    else if (ss === 'linked') arr.sort((a, b) => (b.linkedId ? 1 : 0) - (a.linkedId ? 1 : 0));
    else if (ss === 'size') arr.sort((a, b) => (b.sizeBytes || 0) - (a.sizeBytes || 0));
    else arr.reverse();
    return arr;
  };
const _tableHtml = () => {
    const arr = _filtered();
    // ⚠ TROIS ÉTATS, PAS DEUX. « Pas encore chargé » n'est pas « vide » : la
    // synchronisation peut n'avoir pas encore répondu au premier affichage, et
    // annoncer « Aucune photo » à ce moment-là ferait croire que la médiathèque a
    // été perdue — sur des photos qu'on vient justement de rendre persistantes,
    // c'est le message le plus inquiétant possible.
    if (!arr.length) {
      const vide = !_items.length;
      const msg = !_charge
        ? 'Lecture de la photothèque…'
        : (vide ? 'Aucune photo. Importez-en ci-dessus.' : 'Aucune photo ne correspond.');
      return '<div style="text-align:center;color:var(--c-text-muted);padding:2.5rem 1rem;font-size:0.9rem">' + msg + '</div>';
    }
    return '<div class="table-wrap"><table class="admin-table" style="width:100%"><thead><tr>'
      + '<th>Aperçu</th><th>Code</th><th>Nom du fichier</th><th>Article lié</th><th>Poids R2</th><th>Statut</th><th style="text-align:right">Actions</th>'
      + '</tr></thead><tbody>' + arr.map(_row).join('') + '</tbody></table></div>';
  };
const _renderTable = () => { const host = document.getElementById('ph-table'); if (host) host.innerHTML = _tableHtml(); };
const lieesAuProduit = (p) => {
    if (!p) return [];
    const urls = new Set();
    if (p.image) urls.add(p.image);
    Object.values(p.additionalImages || {}).forEach((v) => { if (v) urls.add(v); });
    Object.values(p.colorVariants || {}).forEach((sl) => {
      if (sl && typeof sl === 'object') Object.values(sl).forEach((v) => { if (v) urls.add(v); });
    });
    return _items.filter((x) => x.linkedId === p.id
        || urls.has(x.src) || urls.has(x.transparent) || urls.has(x.result))
      .map((x) => ({ id: x.id, code: x.code, nom: x.name || x.code }));
  };
const _effacerObjets = (it, id) => {
    if (it && typeof TursoDB !== 'undefined' && TursoDB.deleteObject) {
      ['src', 'transparent', 'result', 'fantome', 'humain', 'video', 'modele3d'].map((c) => it[c]).concat(it.vues360 || []).forEach((v) => {
        if (v && /^https?:\/\//i.test(String(v))) {
          TursoDB.deleteObject(v, id).catch(() => {});
        }
      });
    }
  };
const retirer = async (id, confirmeAttachee, extra) => {
    const it = _find(id);
    let ok = true;
    if (typeof TursoDB !== 'undefined' && TursoDB.configListRemove) {
      const x = Object.assign({}, confirmeAttachee ? { confirmeAttachee: true } : {});
      if (extra && extra.photosNip) x.photosNip = String(extra.photosNip);
      if (extra && extra.remplacePar) x.remplacePar = String(extra.remplacePar);
      ok = await TursoDB.configListRemove('photo_lib', id, Object.keys(x).length ? x : null);
    }
    if (!ok) return false;
    _effacerObjets(it, id);

    const i = _items.findIndex((x) => x.id === id);
    if (i >= 0) _items.splice(i, 1);
    _ecrireLocal();
    _renderTable();
    return true;
  };
const liste = () => _items.map((x) => ({
    id: x.id,
    code: x.code,
    nom: x.name || x.code,
    src: x.transparent || x.result || x.src,
    rattacheA: x.linkedName || '',
    codeProduit: x.linkedSku || '',
    poids: x.sizeBytes || 0,
  }));
let _idxFiches = null;
const _indexFiches = () => {
    if (_idxFiches && Date.now() - _idxFiches.t < 1500) return _idxFiches;
    const parId = new Map(), parUrl = new Map();
    const prods = (typeof DB !== 'undefined' && DB.getProducts) ? (DB.getProducts() || []) : [];
    prods.forEach((p) => {
      if (!p || !p.id) return;
      parId.set(String(p.id), p);
      const cite = (u) => { if (_estAdresse(u)) { if (!parUrl.has(u)) parUrl.set(u, []); parUrl.get(u).push(p); } };
      cite(p.image); cite(p.photoDos);
      Object.values(p.additionalImages || {}).forEach(cite);
      Object.values(p.colorVariants || {}).forEach((sl) => { if (sl && typeof sl === 'object') Object.values(sl).forEach(cite); });
      (Array.isArray(p.vue360) ? p.vue360 : []).forEach(cite);
    });
    _idxFiches = { t: Date.now(), parId, parUrl };
    return _idxFiches;
  };
const _urlsDe = (it) => ['src', 'transparent', 'result', 'fantome', 'humain', 'produitUrl'].map((c) => it && it[c])
    .concat((it && it.vues360) || []).filter(_estAdresse);
const _fichesDe = (it) => {
    if (!it) return [];
    const ix = _indexFiches(), vus = new Map();
    [].concat(it.fiches || [], it.linkedId ? [it.linkedId] : []).forEach((id) => { const p = ix.parId.get(String(id)); if (p) vus.set(p.id, p); });
    _urlsDe(it).forEach((u) => (ix.parUrl.get(u) || []).forEach((p) => vus.set(p.id, p)));
    return Array.from(vus.values()).map((p) => ({ id: p.id, nom: p.name || p.id, sku: p.sku || '' }));
  };
const _lier = (it, p, url) => {
    if (!it || !p) return false;
    const f = (it.fiches || []).map(String);
    if (f.indexOf(String(p.id)) >= 0 && it.linkedId) return false;
    if (f.indexOf(String(p.id)) < 0) f.push(String(p.id));
    it.fiches = f;
    if (!it.linkedId) { it.linkedId = p.id; it.linkedName = p.name || p.id; it.linkedSku = p.sku || ''; }
    if (url && !it.produitUrl) { it.produitUrl = url; it.produitRev = it.rev || 0; it.produitLe = Date.now(); }
    it.status = 'liée';
    _idxFiches = null;
    return true;
  };
const _attacherOriginesCoeur = async (produitId, origines) => {
    const p = (typeof DB !== 'undefined' && DB.getProductById) ? DB.getProductById(String(produitId || '')) : null;
    if (!p) return { ok: false, motif: 'produit_introuvable' };
    let n = 0;
    for (const o of (origines || [])) {
      const ph = String((o && o.ph) || '');
      const it = _items.find((x) => _urlsDe(x).indexOf(ph) >= 0);
      if (it && _lier(it, p, o.url)) { await _persister(it); n++; }
    }
    if (n) _renderTable();
    return { ok: true, attachees: n };
  };
const _photoLigne = (x) => {
    /* ⚠⚠ LE PLUS RÉCENT D'ABORD. `result || transparent || src` affichait la
       détourée sur une photo dont on venait de retirer le mannequin : le
       traitement annonçait « réussi », l'image ne bougeait pas, et le mannequin
       restait à l'écran. Les deux derniers champs ne sont plus alimentés, mais
       les photos traitées avant ce jour les portent encore. */
    const img = x.humain || x.fantome || x.result || x.transparent || x.src || '';
    const adresse = /^https?:\/\//i.test(String(img));
    const _fiches = _fichesDe(x), _f0 = _fiches[0] || null;
    return {
      id: x.id, code: x.code, nom: x.name || x.code,
      apercu: adresse ? img : '',
      enAttente: !adresse,
      isole: !!x.transparent,
      fond: x.bgKey || '',
      // ⚠ « attachée » = une fiche l'UTILISE (lien posé ou adresse citée) — voir _fichesDe.
      lieId: (_f0 && _f0.id) || null,
      lieNom: (_f0 && _f0.nom) || '',
      lieSku: (_f0 && _f0.sku) || '',
      fiches: _fiches.map((f) => f.nom),
      genre: x.genre || '',
      // l'ÉTIQUETTE du Studio (2026-10-19) : la fiche à laquelle la photo est destinée, et son rôle (devant, dos, autre)
      prevuPour: x.produitPrevuNom || '', prevuId: x.produitPrevu || '', role: x.role || '',
      poids: x.sizeBytes || 0,
      poidsSrc: x.sizeSrc || 0,
      statut: x.status || '',
      lotId: x.lotId || '',
      lotNom: x.lotNom || '',
      faits: (x.faits || []).slice(),
      /* Le retour en arrière (lot 3e). ⚠ On rend le NOM du traitement qu'on
         défera, pas un simple booléen : « ↩ Annuler » tout seul ne dit pas ce
         qu'on s'apprête à défaire, et sur une photo passée par trois gestes
         c'est précisément la question qu'on se pose avant de cliquer. */
      annulable: !!(x.precedent && x.precedent.etat),
      annulableQuoi: (x.precedent && x.precedent.quoi) || '',
      annulableLe: (x.precedent && x.precedent.ts) || 0,
      // Vrai quand le précédent vient d'un retour : le bouton dit « Rétablir ».
      annulableRetabli: !!(x.precedent && x.precedent.retabli),
      /* Le lien vers la fiche produit (lot 3f). `produitEnRetard` est vrai quand
         la photo a été retraitée APRÈS avoir été poussée : c'est exactement le
         cas où la boutique montre encore l'image d'avant. */
      produitPoussee: !!x.produitUrl,
      produitLe: x.produitLe || 0,
      /* ⚠ ON COMPARE DES RÉVISIONS, PAS DES HEURES : deux `Date.now()` pris dans
         la même milliseconde sont égaux, et la fiche paraîtrait à jour alors
         qu'elle est périmée (pris en défaut par le banc). */
      produitEnRetard: !!(x.linkedId && (x.rev || 0) !== (x.produitRev || 0)),
    };
  };
const _photoImporterCoeur = async (nom, image, octetsOrigine, lot) => {
    if (!_can('photos:edit')) return { ok: false, motif: 'droit' };
    const brut = String(image || '');
    if (brut.indexOf('data:image/') !== 0) return { ok: false, motif: 'image_absente' };

    /* ⚠⚠ LES ÉTAPES SONT RENDUES, AVEC LEURS CHIFFRES (demande du 2026-08-09 :
       « je veux voir chacune des étapes »). Un import qui répond seulement
       « importée » demande de croire sur parole qu'il a compressé et déposé.
       On dit donc ce qui a été fait, combien de temps, et surtout COMBIEN :
       « 6,2 Mo → 88 Ko » se vérifie ; « compression réussie » ne se vérifie pas.
       ⚠ Une compression qui échoue n'est pas une erreur — on garde l'original et
       on l'ÉCRIT, plutôt que de laisser croire à un gain qui n'a pas eu lieu. */
    const etapes = [];
    const t0 = Date.now();

    let img = brut;
    const avant = _bytes(brut);
    if (typeof ImageTools !== 'undefined' && ImageTools.normalizeImage) {
      try {
        img = await ImageTools.normalizeImage(brut);
        etapes.push({ nom: 'compression', ok: true, avant, apres: _bytes(img),
                      ms: Date.now() - t0 });
      } catch (e) {
        img = brut;
        etapes.push({ nom: 'compression', ok: false, avant, apres: avant,
                      ms: Date.now() - t0, detail: 'image gardée telle quelle' });
      }
    } else {
      etapes.push({ nom: 'compression', ok: false, avant, apres: avant, ms: 0,
                    detail: 'outil de compression absent' });
    }
    /* ⚠ LE DOUBLON SE RECONNAIT AU CONTENU, ET IL SE VOIT AVANT LE TRAVAIL :
       compresser puis televerser une photo qu'on va jeter coute le temps et la
       bande passante de tout le monde. On rend le CODE de celle qui existe
       deja — sans lui, << deja presente >> n'aide personne a la retrouver. */
    const emp = await _empreinte(brut);
    const vieille = _dejaLa(emp);
    if (vieille) {
      return { ok: true, doublon: true, code: vieille.code, nom: vieille.name,
               photo: _photoLigne(vieille) };
    }
    let it = null;
    try { it = await _addImage(nom || 'photo', img, octetsOrigine > 0 ? octetsOrigine : _bytes(brut), emp, lot); }
    catch (e) { return { ok: false, motif: 'import', detail: String((e && e.message) || e) }; }
    if (!it) return { ok: false, motif: 'echec' };
    // « rangée » = l'image a bien atteint le stockage. Le dire permet à la
    // fenêtre de nuancer : importée n'est pas déposée.
    const rangee = String(it.src || '').indexOf('data:') !== 0;
    etapes.push({ nom: 'dépôt', ok: rangee, ms: Date.now() - t0,
                  detail: rangee ? '' : 'gardée en mémoire, le nuage n’a pas répondu' });
    return { ok: true, photo: _photoLigne(it), rangee, code: it.code, etapes };
  };
const _photoLierCoeur = async (id, produitId, produitUrl) => {
    if (!_can('photos:edit')) return { ok: false, motif: 'droit' };
    const it = _find(String(id || ''));
    if (!it) return { ok: false, motif: 'introuvable' };
    const p = (typeof DB !== 'undefined' && DB.getProductById) ? DB.getProductById(String(produitId || '')) : null;
    if (!p) return { ok: false, motif: 'produit_introuvable' };
    const u = String(produitUrl || '');
    if (!/^https?:\/\//.test(u)) return { ok: false, motif: 'adresse' };
    it.linkedId = p.id; it.linkedName = p.name || p.id; it.linkedSku = p.sku || ''; it.status = 'liée'; _idxFiches = null; // (2026-12-01, constat) l'index des fiches (1,5 s) date d'AVANT ce lien : la photo paraissait libre
    it.produitUrl = u; it.produitRev = it.rev || 0; it.produitLe = Date.now();
    const ok = await _persister(it);
    try { _renderTable(); } catch (e) {}
    return ok ? { ok: true, code: it.code } : { ok: false, motif: 'nuage' };
  };
const _retirerApresProduitCoeur = async (id) => {
    const it = _find(id);
    if (!it || _fichesDe(it).length) return false;
    return retirer(id, true);
  };
const _photoGrosPlanRangerCoeur = async (d) => {
    const x = d || {};
    if (!/^data:image\//.test(String(x.image || ''))) return { ok: false, motif: 'image_absente' };
    try {
      const it = await _addImage('Gros plan fibre — ' + String(x.produitNom || 'nouveau produit'), String(x.image));
      it.genre = 'grosplan'; it.produitPrevu = String(x.produit || '');
      await _persister(it);
      return { ok: true, id: it.id, code: it.code, url: /^https?:/.test(String(it.src)) ? it.src : '' };
    } catch (e) { return { ok: false, motif: 'depot', detail: String((e && e.message) || e) }; }
  };
return { _attacherOriginesCoeur, _photoGrosPlanRangerCoeur, _photoImporterCoeur, _photoLierCoeur, _retirerApresProduitCoeur, lieesAuProduit, liste };
})();
const Billing = (() => {
const _loc = lang => (lang ? (lang === 'en' ? 'en-CA' : 'fr-CA')
                             : ((typeof Lang !== 'undefined' && Lang.isEN()) ? 'en-CA' : 'fr-CA'));
const fmtDate = (d, lang) => { if (!d) return '—'; return new Date(d).toLocaleDateString(_loc(lang), { year:'numeric', month:'long', day:'numeric' }); };
const _getBrandInfo = () => {
    let fc = {}; try { fc = JSON.parse(localStorage.getItem('elg_footer_cfg')||'{}'); } catch {}
    return {
      name:    localStorage.getItem('elg_brand_name')      || 'SANDRIZA',
      logo:    (_isEN() ? (localStorage.getItem('elg_logo_transparent_en') || localStorage.getItem('elg_logo_store_en')) : null) || localStorage.getItem('elg_logo_transparent') || localStorage.getItem('elg_logo_store') || '',
      address: fc.address || '1020, rue Bouvier, bureau 400, Québec (Québec) G2K 0K9, Canada',
      email:   fc.email   || '',
      tps:     fc.tps     || '',
      tvq:     fc.tvq     || '',
    };
  };
const _isEN = () => typeof Lang !== 'undefined' && Lang.isEN();
const _langueDestinataire = (userId) => {
    const moi = (typeof Auth !== 'undefined' && Auth.getCurrentUser) ? Auth.getCurrentUser() : null;
    if (moi && userId && moi.id === userId) return _isEN() ? 'en' : 'fr';
    const u = userId ? DB.getUserById(userId) : null;
    return (u && u.preferredLang === 'en') ? 'en' : 'fr';
  };
const _langueFacture = (inv) => _langueDestinataire(inv && inv.userId);
const ventilerMontants = (doc, cmd) => {
    const r2 = (n) => Math.round((+n || 0) * 100) / 100;
    const c = cmd || {};
    const pos = !!doc.posSale;
    const sous = r2(doc.subtotal);
    const taxes = (typeof Tax !== 'undefined' && Tax.linesForOrder) ? (Tax.linesForOrder(doc) || []) : [];
    const taxSum = r2(taxes.reduce((s, l) => s + (+l.amount || 0), 0));
    const prio = (doc.priorityShipping && +doc.priorityCost > 0) ? r2(doc.priorityCost) : 0;
    const livBrut = r2(doc.shippingCost);
    const livBase = r2(Math.max(0, livBrut - prio));
    const gc = r2(doc.gcDeducted || c.gcDeducted);
    const gcCode = doc.gcCode || c.gcCode || '';
    const credit = r2(doc.creditDeducted || c.creditDeducted);
    const pts = r2(c.pointsDeduits || doc.pointsValeurDemandee || c.pointsValeurDemandee);
    const ptsN = +(c.pointsUtilises || doc.pointsDemandes || c.pointsDemandes || 0);
    const ded = r2(gc + credit + pts);
    const ttc = pos ? r2(doc.total) : r2((+doc.total || 0) + ded);
    const paye = pos ? r2(Math.max(0, ttc - ded)) : r2(doc.total);
    const auto = r2(doc.autoDiscount);
    let coupon = r2(doc.couponDiscount);
    let livOfferteParCode = false;
    if (!pos && doc.couponCode) {
      // La livraison réellement taxée = ce qui reste du total une fois les articles nets et les taxes retirés.
      const disc = r2(doc.discount);
      const livTaxee = r2(ttc - taxSum - (sous - disc));
      const absorbe = (livTaxee >= -0.005 && livTaxee <= livBrut + 0.005) ? r2(Math.max(0, livBrut - livTaxee)) : 0;
      coupon = r2(Math.max(0, disc - auto) + absorbe);
      // Un code « livraison gratuite » : rien sur les articles, et une livraison à zéro.
      livOfferteParCode = coupon < 0.005 && +doc.couponDiscount > 0 && livBase < 0.005;
    }
    const autoLignes = (doc.autoDiscountBreakdown && doc.autoDiscountBreakdown.length)
      ? doc.autoDiscountBreakdown.map((d) => ({ label: d.label, amount: r2(d.amount) }))
      : (auto > 0 ? [{ label: null, amount: auto }] : []);
    return { pos, sous, autoLignes, auto, coupon, couponCode: doc.couponCode || '', livOfferteParCode, livBrut, livBase, prio,
      taxes, taxSum, ttc, gc, gcCode, credit, pts, ptsN, ded, paye };
  };
const _invoiceCourriel = (inv) => {
    const en = _langueFacture(inv) === 'en';
    const L = (fr, an) => (en ? an : fr);
    const e = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    // « 166,60 $ » en français, « $166.60 » en anglais — jamais « 166.60 $ ».
    const m = (n) => { const v = parseFloat(n || 0);
      const t = v.toLocaleString(en ? 'en-CA' : 'fr-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      return en ? '$' + t : t + ' $'; };
    const pct = (n) => (+n).toLocaleString(en ? 'en-CA' : 'fr-CA') + ' %';
    const b = _getBrandInfo();
    const isOverdue = inv.status === 'unpaid' && new Date(inv.dueDate) < new Date();
    const st = isOverdue ? 'overdue' : inv.status;
    const etat = st === 'paid' ? [L('PAYÉE', 'PAID'), '#157839', '#e7f5ec']
      : st === 'overdue' ? [L('EN RETARD', 'OVERDUE'), '#a12a2a', '#fbeaea']
      : st === 'cancelled' ? [L('ANNULÉE', 'CANCELLED'), '#555555', '#eeeeee']
      : [L('EN ATTENTE DE PAIEMENT', 'AWAITING PAYMENT'), '#8a5a00', '#fdf3e1'];
    const F = 'font-family:Arial,Helvetica,sans-serif;';
    const gris = 'color:#6b6b6b;font-size:13px;line-height:1.6;';
    const adr = (a) => a ? [a.street, [a.city, a.province, a.postalCode].filter(Boolean).join(' '), a.country]
      .filter((x) => x && String(x).trim()).map(e).join('<br>') : '';

    // ── En-tête du document : numéro et dates à gauche, statut à droite ──
    const dates = '<div style="' + gris + '">'
      + (inv.orderNumber ? L('Commande', 'Order') + ' ' + e(inv.orderNumber) + '<br>' : '')
      + L('Émise le', 'Issued') + ' ' + e(fmtDate(inv.issuedAt, en ? 'en' : 'fr'))
      + (inv.paidAt ? '<br>' + L('Payée le', 'Paid on') + ' ' + e(fmtDate(inv.paidAt, en ? 'en' : 'fr'))
        // Une échéance sur une facture déjà payée ne dit rien : seulement si elle reste due.
        : (st === 'unpaid' || st === 'overdue') ? '<br>' + L('Échéance', 'Due') + ' ' + e(fmtDate(inv.dueDate, en ? 'en' : 'fr')) : '')
      + '</div>';
    const tete = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr>'
      + '<td style="' + F + 'vertical-align:top"><div style="font-size:18px;font-weight:700;color:#111;letter-spacing:.02em">' + e(inv.invoiceNumber) + '</div>' + dates + '</td>'
      + '<td style="' + F + 'vertical-align:top;text-align:right"><span style="display:inline-block;padding:5px 12px;border-radius:99px;font-size:11px;font-weight:700;letter-spacing:.08em;color:' + etat[1] + ';background:' + etat[2] + '">' + etat[0] + '</span></td>'
      + '</tr></table>';

    // ── Client. « Livré à » seulement s'il y a VRAIMENT une adresse : une vente
    // au comptoir n'en a pas, et « QC, Canada » seul n'apprend rien. ──
    const fa = adr(inv.customerAddress);
    const la = inv.posSale ? '' : adr(inv.shippingAddress || inv.customerAddress);
    const bloc = (titre, corps) => '<td style="' + F + 'vertical-align:top;padding:0 12px 0 0">'
      + '<div style="font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#7d694e;margin-bottom:4px">' + titre + '</div>'
      + '<div style="font-size:14px;line-height:1.6;color:#222">' + corps + '</div></td>';
    const client = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:20px"><tr>'
      + bloc(L('Facturé à', 'Billed to'), '<strong>' + e(inv.customerName) + '</strong>'
        + (inv.customerCompany ? '<br>' + e(inv.customerCompany) : '')
        + (inv.customerEmail ? '<br><span style="color:#6b6b6b">' + e(inv.customerEmail) + '</span>' : '')
        + (inv.customerAddress && inv.customerAddress.street ? '<br>' + fa : ''))
      + (la && (inv.shippingAddress || inv.customerAddress || {}).street ? bloc(L('Livré à', 'Shipped to'), '<strong>' + e(inv.customerName) + '</strong><br>' + la) : '')
      + '</tr></table>';

    // ── Articles : une ligne par article, la variante dessous, le total à droite ──
    const lignes = (inv.items || []).map((it) => {
      const q = +it.quantity || 0;
      const tot = it.subtotal || (it.price * q);
      const variante = [it.size, it.color].filter(Boolean).map(e).join(' · ')
        + ((Array.isArray(it.ensemble) && it.ensemble.length >= 2) ? ' · ' + L('Ensemble', 'Set') + ' : ' + it.ensemble.map((x) => e((x && x.nom) || '')).join(' + ') : '');   // (2026-12-08)
      /* Le PRIX MODIFIÉ à la caisse (2026-10-14) se montre comme un rabais : le prix d'origine barré. Ni le
         motif ni qui l'a autorisé — c'est une note interne, elle vit au registre des rabais. */
      const rab = it.discountPct > 0
        ? '<div style="font-size:12px;color:#157839;margin-top:3px">' + L('Rabais', 'Discount') + ' ' + pct(it.discountPct)
          + ' <span style="color:#6b6b6b;text-decoration:line-through">' + m((+it.originalPrice || 0) * q) + '</span></div>'
        : (it.prixForce && it.originalPrice != null
          ? '<div style="font-size:12px;color:#157839;margin-top:3px">' + L('Prix modifié', 'Price adjusted')
            + ' <span style="color:#6b6b6b;text-decoration:line-through">' + m((+it.originalPrice || 0) * q) + '</span></div>' : '');
      return '<tr>'
        + '<td style="' + F + 'padding:12px 0;border-bottom:1px solid #eee6d8;vertical-align:top">'
        + '<div style="font-size:14px;font-weight:600;color:#111">' + e(it.name) + '</div>'
        + (variante ? '<div style="font-size:12px;color:#6b6b6b;margin-top:2px">' + variante + '</div>' : '') + rab + '</td>'
        + '<td style="' + F + 'padding:12px 8px;border-bottom:1px solid #eee6d8;vertical-align:top;text-align:center;font-size:14px;color:#444;white-space:nowrap">' + q + '&nbsp;×&nbsp;' + m(it.price) + '</td>'
        + '<td style="' + F + 'padding:12px 0;border-bottom:1px solid #eee6d8;vertical-align:top;text-align:right;font-size:14px;font-weight:700;color:#111;white-space:nowrap">' + m(tot) + '</td>'
        + '</tr>';
    }).join('');
    const articles = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:22px">'
      + '<tr><th align="left" style="' + F + 'font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#7d694e;padding-bottom:6px;border-bottom:2px solid #e6dcc9">' + L('Article', 'Item') + '</th>'
      + '<th style="' + F + 'font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#7d694e;padding-bottom:6px;border-bottom:2px solid #e6dcc9">' + L('Qté × prix', 'Qty × price') + '</th>'
      + '<th align="right" style="' + F + 'font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#7d694e;padding-bottom:6px;border-bottom:2px solid #e6dcc9">Total</th></tr>'
      + lignes + '</table>';

    // ── Totaux ──
    const r = (lib, val, style) => '<tr><td style="' + F + 'padding:4px 0;font-size:14px;color:#444;' + (style || '') + '">' + lib + '</td>'
      + '<td style="' + F + 'padding:4px 0;font-size:14px;text-align:right;white-space:nowrap;color:#222;' + (style || '') + '">' + val + '</td></tr>';
    const vert = 'color:#157839;';
    /* (2026-10-25, audit G8-G9) La MÊME ventilation que l'écran (ventilerMontants) : le courriel retirait une
       seconde fois la carte-cadeau d'un total qui en était déjà net (« Payé par carte 40 $ » pour 70 $ débités),
       et déduisait la livraison d'un code « livraison gratuite » qu'il n'avait jamais ajoutée. */
    const _cmd = inv.orderId && DB.getOrderById ? (DB.getOrderById(inv.orderId) || {}) : {};
    const V = ventilerMontants(inv, _cmd);
    let tt = r(L('Sous-total', 'Subtotal'), m(V.sous));
    V.autoLignes.forEach((d) => { tt += r(d.label != null ? e(d.label) : L('Offre spéciale', 'Special offer'), '−' + m(d.amount), vert); });
    if (inv.posSale && inv.discount > 0 && !(inv.autoDiscount > 0) && !(inv.couponDiscount > 0)) {
      tt += r(L('Rabais', 'Discount') + ((inv.posDiscount && inv.posDiscount.type === 'pct') ? ' (' + pct(inv.posDiscount.valeur) + ')' : ''), '−' + m(inv.discount), vert);
    }
    // Le code promo, et son POURCENTAGE quand c'en est un (sa demande du 2026-10-06 : que le client
    // voie chaque rabais, pourcentage, code de carte-cadeau ou promo, et les points utilisés).
    const _cpn = (inv.couponCode && typeof Promo !== 'undefined' && Promo.getCoupons)
      ? (Promo.getCoupons() || []).find((c) => String(c.code || '').toUpperCase() === String(inv.couponCode).toUpperCase()) : null;
    const _cpnPct = _cpn && (_cpn.type === 'percent' || _cpn.type === 'percentage') && +_cpn.value > 0 ? ' · ' + pct(_cpn.value) : '';
    if (V.coupon > 0) tt += r(L('Code promo', 'Promo code') + (V.couponCode ? ' ' + e(V.couponCode) : '') + _cpnPct, '−' + m(V.coupon), vert);
    if (V.livBrut > 0 || V.livOfferteParCode) {
      tt += r(L('Livraison', 'Shipping'), V.livBase === 0 ? L('Gratuite', 'Free') + (V.livOfferteParCode && V.couponCode ? ' (' + L('code ', 'code ') + e(V.couponCode) + ')' : '') : m(V.livBase), V.livBase === 0 ? vert : '');
      if (V.prio > 0) tt += r(L('Traitement prioritaire', 'Priority processing'), m(V.prio));
    }
    V.taxes.forEach((tl) => {
      tt += r(e(en ? tl.code : tl.name) + ' (' + (+(tl.rate * 100).toFixed(4)).toLocaleString(en ? 'en-CA' : 'fr-CA') + ' %)', m(tl.amount));
    });
    tt += '<tr><td style="' + F + 'padding:12px 0 0;border-top:2px solid #c49a6c;font-size:15px;font-weight:700;letter-spacing:.08em;color:#111">TOTAL</td>'
      + '<td style="' + F + 'padding:12px 0 0;border-top:2px solid #c49a6c;font-size:22px;font-weight:700;text-align:right;white-space:nowrap;color:#111">' + m(V.ttc) + '</td></tr>';
    // Une carte-cadeau se montre MASQUÉE (ses 4 derniers caractères) : le code entier est un moyen de paiement.
    const _masque = (c) => { const t = String(c || ''); return t.length > 4 ? '•••• ' + e(t.slice(-4)) : e(t); };
    if (V.ded > 0) {
      tt += '<tr><td colspan="2" style="' + F + 'padding:14px 0 4px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#7d694e">' + L('Réglé par', 'Paid with') + '</td></tr>';
      if (V.gc > 0) tt += r(L('Carte-cadeau', 'Gift card') + (V.gcCode ? ' ' + _masque(V.gcCode) : ''), '−' + m(V.gc), vert);
      if (V.credit > 0) tt += r(L('Crédit boutique', 'Store credit'), '−' + m(V.credit), vert);
      if (V.pts > 0) tt += r(L('Points de fidélité', 'Loyalty points') + (V.ptsN > 0 ? ' (' + V.ptsN.toLocaleString(en ? 'en-CA' : 'fr-CA') + ' pts)' : ''), '−' + m(V.pts), vert);
      tt += r('<strong>' + L('Montant payé', 'Amount paid') + '</strong>', '<strong>' + m(V.paye) + '</strong>');
    }
    const refunds = inv.orderId ? DB.getRefundsByOrder(inv.orderId) : [];
    if (refunds.length) {
      const rt = refunds.reduce((s, x) => s + x.total, 0);
      refunds.forEach((x) => { tt += r(e(x.refundNumber) + ' · ' + L('remboursement', 'refund'), '−' + m(x.retainFees && x.sqFee > 0 ? (x.netTotal || x.total) : x.total), 'color:#92400e;'); });
      tt += r('<strong>' + L('Net après remboursement', 'Net after refund') + '</strong>', '<strong>' + m(Math.max(0, inv.total - rt)) + '</strong>');
    }
    const totaux = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:14px">'
      + '<tr><td width="40%"></td><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">' + tt + '</table></td></tr></table>';

    // ── Pied : l'entreprise (TPS/TVQ obligatoires sur une facture) et la politique de retour ──
    const pied = '<div style="margin-top:26px;padding-top:14px;border-top:1px solid #eee6d8;' + F + 'font-size:12px;line-height:1.6;color:#6b6b6b">'
      + '<strong style="color:#555">' + e(b.name) + '</strong> · ' + e(b.address)
      + (b.tps ? '<br>TPS : ' + e(b.tps) : '') + (b.tvq ? (b.tps ? ' · ' : '<br>') + 'TVQ : ' + e(b.tvq) : '')
      + (b.email ? '<br>' + e(b.email) : '')
      + '<br><br>' + L('Retours acceptés dans les ', 'Returns accepted within ') + DB.getReturnPolicyDays()
      + L(' jours suivant la réception, articles neufs, non lavés, avec leurs étiquettes.', ' days of receipt; items must be new, unwashed, with original tags.')
      + '</div>';

    return '<div style="' + F + 'background:#ffffff;border:1px solid #e6dcc9;border-radius:10px;padding:24px">'
      + tete + client + articles + totaux + pied + '</div>';
  };
const emailInvoice = async (invId, adresse) => {
    // ⚠ `_e` N'EXISTE PAS DANS CE MODULE — il vit dans admin.js. L'y appeler
    // lèverait une erreur au moment de l'envoi, donc précisément quand la cliente
    // attend sa facture. Échappement local, une ligne.
    const _esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const inv = DB.getInvoiceById(invId);
    if (!inv) throw new Error('facture introuvable');
    const to = String(adresse || inv.customerEmail || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) throw new Error('aucune adresse courriel valide');
    if (typeof Newsletter === 'undefined' || !Newsletter.apiSend) throw new Error('module d’envoi absent');

    const cfg   = Newsletter.getCfg ? Newsletter.getCfg() : {};
    const fromE = cfg.fromEmailTransactional || cfg.fromEmail;
    const fromN = cfg.fromNameTransactional  || cfg.fromName || (localStorage.getItem('elg_brand_name') || 'SANDRIZA');
    if (!fromE) throw new Error('expéditeur non configuré');

    // Le gabarit COURRIEL (tableaux, styles en ligne) — voir _invoiceCourriel :
    // celui de l'écran perd toute sa mise en page dans une messagerie.
    const doc = _invoiceCourriel(inv);
    const manuelle = inv.posSale
      ? '<p style="color:#6b5b45;font-size:13px;line-height:1.6;margin:0 0 16px">Vente effectuée en boutique.</p>' : '';
    /* (2026-11-26, revue des courriels) La charte : surtitre bordeaux, titre bleu nuit, une phrase qui remercie. */
    const bodyFR = '<p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335">Facture</p>'
      + '<h2 style="font-family:Georgia,serif;font-size:24px;color:#1C2541;margin:0 0 12px">Votre facture ' + _esc(inv.invoiceNumber) + '</h2>'
      + '<p style="color:#4A4F5C;font-size:15px;line-height:1.7;margin:0 0 16px">Merci de votre confiance. Voici votre facture : gardez-la précieusement, elle vous servira pour un échange ou un retour.</p>'
      + manuelle;
    const bodyEN = '<p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335">Invoice</p>'
      + '<h2 style="font-family:Georgia,serif;font-size:24px;color:#1C2541;margin:0 0 12px">Your invoice ' + _esc(inv.invoiceNumber) + '</h2>'
      + '<p style="color:#4A4F5C;font-size:15px;line-height:1.7;margin:0 0 16px">Thank you for your trust. Here is your invoice: keep it safe, you will need it for an exchange or a return.</p>'
      + (inv.posSale ? '<p style="color:#6b5b45;font-size:13px;line-height:1.6;margin:0 0 16px">Purchase made in store.</p>' : '');
    /* (2026-11-26, revue des courriels) La facture n'est collée QU'UNE FOIS, après les deux mots d'introduction :
       elle était insérée dans la partie française ET dans l'anglaise — deux fois le même document. */
    const body = (Newsletter.bilingualHtmlLang ? Newsletter.bilingualHtmlLang(bodyFR, bodyEN, inv.preferredLang || 'fr') : bodyFR)
      + '<div style="margin-top:24px">' + doc + '</div>';
    const html = Newsletter._wrap ? Newsletter._wrap(body, null, 'invoice') : body;
    const subj = Newsletter.bilingualSubjectLang
      ? Newsletter.bilingualSubjectLang('Votre facture ' + inv.invoiceNumber, 'Your invoice ' + inv.invoiceNumber, inv.preferredLang || 'fr')
      : 'Votre facture ' + inv.invoiceNumber;

    await Newsletter.apiSend(to, subj, html, fromN + ' <' + fromE + '>');
    // Trace : qui a reçu quelle facture, et quand. Sans elle, on ne peut pas
    // répondre à « je n'ai jamais reçu ma facture ».
    try {
      if (typeof Staff !== 'undefined' && Staff.addLog) {
        Staff.addLog('action', 'Facture ' + inv.invoiceNumber + ' envoyée par courriel à ' + to + '.', { section: 'billing' });
      }
    } catch (e) {}
    return true;
  };
return { emailInvoice };
})();
const Currency = (() => {
const RATE_KEY    = 'elg_currency_rate';
const TTL         = 3600000;
let _rate         = null;
let _stale        = false;
const getRate = () => {
    if (_rate) return _rate;
    try {
      const c = JSON.parse(localStorage.getItem(RATE_KEY) || '{}');
      if (c.rate && c.rate > 0) {
        _rate = parseFloat(c.rate);
        _stale = (Date.now() - (c.ts || 0)) >= TTL;
        return _rate;
      }
    } catch {}
    return null;
  };
return { getRate };
})();
const Loyalty = (() => {
const KEYS = { surveys:'elg_surveys', responses:'elg_survey_responses', invites:'elg_survey_invites' };
let _seq = parseInt(localStorage.getItem('elg_loy_seq')||'0');
const nid = (pre) => { _seq++; localStorage.setItem('elg_loy_seq',String(_seq)); return `${pre}_${String(_seq).padStart(4,'0')}_${Math.random().toString(36).slice(2, 8)}`; };
const getSurveys   = () => { try { return JSON.parse(localStorage.getItem(KEYS.surveys))||[];   } catch { return []; } };
const getInvites   = () => { try { return JSON.parse(localStorage.getItem(KEYS.invites))||[];   } catch { return []; } };
const putInvites   = v => TursoDB.syncPrivateList(KEYS.invites,   'survey_invites',   v);
const nowISO = () => new Date().toISOString();
const _e = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const onOrderEvent = (orderId, event) => {
    const matching = getSurveys().filter(s => s.active && s.trigger === event);
    if (!matching.length) return;
    const order = DB.getOrders().find(o => o.id === orderId);
    if (!order) return;
    const user = order.userId ? DB.getUsers().find(u => u.id === order.userId) : null;
    const email = user?.email || order.shipping?.email || '';
    // Adresse de la BOUTIQUE : l'invitation part souvent de l'administration (2026-10-06).
    const base = (typeof Newsletter !== 'undefined' && Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/');
    const invites = getInvites();
    let created = 0;
    const toSend = [];
    matching.forEach(survey => {
      const existing = invites.find(i => i.surveyId === survey.id && i.orderId === orderId);
      if (existing) {
        // Une invitation existe déjà. On ne la renvoie QUE si le courriel n'a jamais été
        // réellement expédié (invitation créée avant que l'envoi soit branché, ou échec
        // précédent — voir emailSentAt marqué dans _sendSurveyEmail). Sinon : aucun doublon.
        if (!existing.emailSentAt) {
          if (email && !existing.email) existing.email = email;
          toSend.push({ survey, inv: existing });
        }
        return;
      }
      const link = `${base}#survey&sid=${survey.id}&oid=${orderId}&uid=${encodeURIComponent(order.userId||'')}`;
      const inv = { id:nid('inv'), surveyId:survey.id, orderId, userId:order.userId||null, email, link, trigger:event, status:'pending', sentAt:nowISO(), emailSentAt:null, respondedAt:null };
      invites.push(inv);
      toSend.push({ survey, inv });
      created++;
    });
    if (toSend.length) {
      putInvites(invites);
      if (typeof Toast !== 'undefined') {
        if (created) Toast.show(`${created} invitation${created>1?'s':''} sondage créée${created>1?'s':''} pour ${email||'le client'}.`, 'success', 4000);
        else Toast.show(`Invitation${toSend.length>1?'s':''} sondage renvoyée${toSend.length>1?'s':''} à ${email||'le client'}.`, 'success', 4000);
      }
      // La création de l'invitation ci-dessus n'envoyait jamais de courriel — le client ne
      // recevait donc jamais le lien du sondage. C'est cet appel qui l'envoie réellement.
      toSend.forEach(({ survey, inv }) => _sendSurveyEmail(order, survey, inv));
    }
  };
const _sendSurveyEmail = async (order, survey, inv) => {
    if (!inv.email) return;
    /* ⚠ HORS PERSONNEL, RÉDIGÉE PAR LE SERVEUR (2026-10-05, courriel-boutique.php) :
       la commande récente est la preuve, le destinataire est son courriel. Le chemin
       ci-dessous (composé ici, relayé avec la session) ne sert plus qu'au personnel —
       invitation « livrée », renvoi manuel. */
    const _personnel = typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff();
    if (!_personnel) {
      try {
        await TursoDB.courrielBoutique({ type: 'sondage', orderId: order.id, surveyId: survey.id });
        const list = getInvites(); const it = list.find(i => i.id === inv.id);
        if (it) { it.emailSentAt = nowISO(); putInvites(list); }
      } catch (e) { console.warn('Survey email failed:', e); }
      return;
    }
    const nlCfg = (typeof Newsletter !== 'undefined' && Newsletter.getCfg) ? Newsletter.getCfg() : {};
    if (!nlCfg.apiKey) return;
    if (typeof Newsletter !== 'undefined' && Newsletter.canSend && !Newsletter.canSend('survey')) return;
    try {
      const _fromEmail = nlCfg.fromEmailTransactional || nlCfg.fromEmail;
      const _fromName  = nlCfg.fromNameTransactional  || nlCfg.fromName || (localStorage.getItem('elg_brand_name')||'SANDRIZA');
      const from = `${_fromName} <${_fromEmail}>`;
      const lang = (order.userId ? DB.getUsers().find(u=>u.id===order.userId)?.preferredLang : null) || 'fr';
      // Intro personnalisée = utilisée telle quelle (l'admin gère sa propre salutation) ;
      // sinon on préfixe la salutation « Bonjour, » au texte par défaut. Évite le doublon
      // « Bonjour, Bonjour ! » quand l'intro personnalisée commence déjà par une salutation.
      const introFR = survey.emailIntro ? survey.emailIntro : `Bonjour, nous aimerions connaître votre expérience concernant votre commande <strong>${order.orderNumber}</strong>.`;
      // Rangée d'étoiles cliquables DANS le courriel — chaque étoile mène à la page de sondage
      // avec la note pré-sélectionnée (&rating=N). Le client note en un clic, puis confirme et
      // ajoute un commentaire (optionnel) à l'étape suivante. Aucun enregistrement sur simple
      // ouverture : la note n'est validée qu'après le clic de confirmation (les clients courriel
      // pré-chargent parfois les liens — un enregistrement sur GET créerait de fausses notes).
      // Effet « remplissage » au survol, là où le client courriel supporte le CSS :hover
      // (Apple Mail, iOS Mail, etc.). Par défaut toutes les étoiles sont dorées — rendu fiable
      // partout, y compris Gmail/Outlook qui ignorent le <style> ; au survol de l'étoile N, les
      // suivantes (N+1..5) passent en gris → effet « rempli jusqu'à N ». Chaque étoile reste un
      // lien &rating=N. (Aucune animation JS n'est possible dans un courriel.)
      // IMPORTANT : toute la taille/couleur/alignement des étoiles est EN LIGNE (inline), car
      // Gmail supprime les blocs <style>. Le <style> ne sert QU'À l'effet de survol facultatif
      // (là où il est supporté : Apple Mail, etc.) — jamais à la taille, sinon Gmail affiche des
      // étoiles minuscules.
      const _starCss = `<style>.sr-star{transition:color .12s ease}.sr-star:hover~.sr-star{color:#dcdcdc !important}</style>`;
      const _starStyle = 'color:#C49A6C;font-size:44px;line-height:1;text-decoration:none;display:inline-block;padding:0 6px';
      const _stars = (l) => {
        const links = [1,2,3,4,5].map(n => `<a class="sr-star" href="${inv.link}&lang=${l}&rating=${n}" style="${_starStyle}">★</a>`).join('');
        return `${_starCss}
      <p style="font-size:13px;color:#666;margin:0 0 12px;text-align:center">${l==='en'?'Click a star to rate your experience (1–5)':'Cliquez sur une étoile pour noter votre expérience (1 à 5)'}</p>
      <div style="text-align:center;margin:0 0 12px">${links}</div>
      <p style="font-size:12px;color:#686868;text-align:center;margin:0 0 22px">${l==='en'?'You can add a comment on the next step.':'Vous pourrez ajouter un commentaire à l\'étape suivante.'}</p>`;
      };
      /* (2026-11-26, revue des courriels) LE MÊME corps que le serveur (lib-courriel.php, sz_sondage_corps) : surtitre,
         titre, intro, les cinq étoiles, un vrai bouton. Les trois copies avaient divergé. */
      const _e = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const _corps = (en) => {
        const lien = inv.link + '&lang=' + (en ? 'en' : 'fr');
        const etoiles = [1,2,3,4,5].map(n => `<a class="sr-star" href="${_e(lien + '&rating=' + n)}" style="${_starStyle}">&#9733;</a>`).join('');
        const intro = en ? 'One click on a star is enough. If you wish, a word afterwards: we read everything.'
          : ((survey && survey.emailIntro) ? survey.emailIntro : 'Un clic sur une étoile suffit. Si vous le souhaitez, un mot ensuite : nous lisons tout.');
        return _starCss
          + `<p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335;text-align:center">${en ? 'Two minutes, no more' : 'Deux minutes, pas plus'}</p>`
          + `<h2 style="font-family:Georgia,serif;font-size:24px;color:#1C2541;margin:0 0 10px;text-align:center">${en ? 'How was your order ' + _e(order.orderNumber) + '?' : 'Comment s’est passée votre commande ' + _e(order.orderNumber) + '&nbsp;?'}</h2>`
          + `<p style="color:#4A4F5C;font-size:15px;line-height:1.7;margin:0 0 20px;text-align:center">${intro}</p>`
          + `<div style="text-align:center;margin:0 0 8px">${etoiles}</div>`
          + `<p style="font-size:12px;color:#6B7080;text-align:center;margin:0 0 22px">${en ? '1 = disappointing · 5 = perfect' : '1 = décevant · 5 = parfait'}</p>`
          + `<p style="text-align:center;margin:0 0 6px"><a href="${_e(lien)}" style="display:inline-block;background:#1C2541;color:#ffffff;text-decoration:none;padding:13px 32px;border-radius:999px;font-size:14px;font-weight:600">${en ? 'Answer the survey' : 'Répondre au sondage'}</a></p>`;
      };
      const frBody = _corps(false);
      const enBody = _corps(true);
      const biBody = (typeof Newsletter !== 'undefined' && Newsletter.bilingualHtmlLang) ? Newsletter.bilingualHtmlLang(frBody, enBody, lang) : frBody;
      // (2026-11-26) Le lien de désinscription signé par le serveur, en petit dans le pied (sa règle, la LCAP).
      const _desabo = (typeof TursoDB !== 'undefined' && TursoDB.desaboUrl) ? await TursoDB.desaboUrl(inv.email) : null;
      const html = (typeof Newsletter !== 'undefined' && Newsletter._wrap) ? Newsletter._wrap(biBody, null, 'survey', _desabo ? { desabo: _desabo } : undefined) : biBody;
      const subject = (typeof Newsletter !== 'undefined' && Newsletter.bilingualSubjectLang)
        ? Newsletter.bilingualSubjectLang('Deux minutes pour nous dire comment ça s’est passé ?', 'Two minutes to tell us how it went?', lang)
        : 'Deux minutes pour nous dire comment ça s’est passé ?';
      await Newsletter.apiSend(inv.email, subject, html, from);
      // Marque l'invitation comme réellement expédiée (apiSend lève une exception en cas
      // d'échec) pour empêcher tout renvoi en double au prochain déclenchement (onOrderEvent).
      const list = getInvites(); const it = list.find(i => i.id === inv.id);
      if (it) { it.emailSentAt = nowISO(); putInvites(list); }
    } catch(e) { console.warn('Survey email failed:', e); }
  };
return { onOrderEvent };
})();
const Social = (() => {
const PATTERNS_KEY = 'elg_social_patterns';
const QUEUE_KEY    = 'elg_social_queue';
const DEFAULT_PATTERNS = [
    {
      id: 'dp-new-product', name: 'Nouveau produit', trigger: 'new_product', enabled: false,
      networks: ['facebook','instagram'],
      template: '✨ Nouveau chez {{boutique.name}} !\n\n👗 {{product.name}}\n💰 {{product.price}}\n\nDécouvrez notre nouvelle arrivée en boutique 🛍️\n\n{{hashtags}}',
      hashtags: ['mode','élégance','nouveauté','fashion','boutique'],
      includeImage: true,
    },
    {
      id: 'dp-new-collection', name: 'Nouvelle collection', trigger: 'new_collection', enabled: false,
      networks: ['facebook','instagram','pinterest'],
      template: '🎉 Nouvelle collection disponible chez {{boutique.name}} !\n\n📦 {{collection.name}}\n\nDécouvrez tous les articles de cette collection sur notre boutique en ligne 👉 {{boutique.url}}\n\n{{hashtags}}',
      hashtags: ['nouvelle collection','mode','élégance','fashion','style'],
      includeImage: true,
    },
    {
      id: 'dp-new-promo', name: 'Promotion', trigger: 'new_promo', enabled: false,
      networks: ['facebook','instagram'],
      template: '🏷️ PROMOTION EXCLUSIVE !\n\n{{promo.discount}} de réduction avec le code : {{promo.code}}\n\nProfitez-en vite sur {{boutique.url}} 🛍️\n\n{{hashtags}}',
      hashtags: ['promo','soldes','réduction','mode','offre'],
      includeImage: false,
    },
  ];
const getPatterns  = () => { try { return JSON.parse(localStorage.getItem(PATTERNS_KEY)) || []; } catch { return []; } };
const getQueue     = () => { try { return JSON.parse(localStorage.getItem(QUEUE_KEY))    || []; } catch { return []; } };
const saveQueue    = (q) => localStorage.setItem(QUEUE_KEY, JSON.stringify(q));
const _getCfg = (key) => localStorage.getItem(key) || '';
const _netEnabled  = (net) => _getCfg(`elg_${net}_enabled`) === '1';
const _allPatterns = () => {
    const stored = getPatterns();
    return DEFAULT_PATTERNS.map(def => {
      const found = stored.find(p => p.id === def.id);
      return found ? { ...def, ...found, enabled: !!(found.enabled && found.choixAuto) } : { ...def };
    }).concat(stored.filter(p => !DEFAULT_PATTERNS.find(d => d.id === p.id)));
  };
const resolveTemplate = (tpl, ctx) => {
    const tags = ctx.hashtags || [];
    const vars = {
      '{{product.name}}':     ctx.product?.name || '',
      '{{product.price}}':    ctx.product ? `${(ctx.product.salePrice||ctx.product.price||0).toFixed(2)} $` : '',
      '{{product.category}}': ctx.product?.category || '',
      '{{collection.name}}':  ctx.collection?.name || '',
      '{{promo.code}}':       ctx.promo?.code || '',
      '{{promo.discount}}':   ctx.promo?.discount ? `${ctx.promo.discount}%` : ctx.promo?.value ? `${ctx.promo.value}$` : '',
      '{{boutique.name}}':    localStorage.getItem('elg_brand_name') || 'SANDRIZA',
      '{{boutique.url}}':     (typeof window !== 'undefined' ? window.location.origin : '') || 'https://boutique-elegance.com',
      '{{hashtags}}':         tags.map(h => h.startsWith('#') ? h : `#${h}`).join(' '),
    };
    return Object.entries(vars).reduce((s,[k,v]) => s.replaceAll(k, v), tpl);
  };
const triggerPattern = (triggerType, ctx) => {
    const patterns = _allPatterns().filter(p => p.enabled && p.trigger === triggerType);
    if (!patterns.length) return;
    const queue = getQueue();
    patterns.forEach(pat => {
      const content = resolveTemplate(pat.template, { ...ctx, hashtags: pat.hashtags || [] });
      queue.push({
        id:          'sq-' + Date.now().toString(36) + Math.random().toString(36).slice(2,5),
        patternId:   pat.id, patternName: pat.name,
        networks:    (pat.networks||[]).filter(_netEnabled),
        content,
        imageUrl:    pat.includeImage ? (ctx.imageUrl || null) : null,
        status:      'pending',
        scheduledAt: null, publishedAt: null,
        error:       null,
        createdAt:   new Date().toISOString(),
      });
    });
    saveQueue(queue);
    const n = patterns.length;
    if (typeof Toast !== 'undefined')
      Toast.show(`📱 ${n} publication${n>1?'s':''} ajoutée${n>1?'s':''} à la file d'attente sociale.`, 'info', 5000);
  };
return { triggerPattern };
})();
const ImportFournisseur = (() => {
const LS = 'elg_import_fiches';
const CFG_CLE = 'import_fiches';
const MAX_FICHES = 500;
const _txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, n);
const _url = (v) => { const s = String(v || '').trim(); return /^https?:\/\/[^\s"'<>]+$/i.test(s) && s.length <= 1000 ? s : ''; };
const variantesDe = (f) => {
    const V = (Array.isArray(f && f.variantes) ? f.variantes : []).filter((v) => v && v.id);
    if (V.length) return V;
    const tl = ((f && f.tailles) || []).length ? f.tailles : [''], cl = ((f && f.couleurs) || []).length ? f.couleurs : [''];
    const o = [];
    tl.forEach((t) => cl.forEach((c) => { if (o.length < 120) o.push({ id: 'c' + o.length, taille: t, couleur: c, tailleF: '', couleurF: '', prix: (f && f.prixFournisseur != null) ? f.prixFournisseur : null, dispo: true }); }));
    return o;
  };
const MES_ACC = {
    collier: ['longueur', 'rallonge', 'pendentif', 'pendentifL'], bracelet: ['longueur', 'rallonge', 'largeur'],
    boucles: ['hauteur', 'largeur'], bague: ['diametre', 'largeur'], sac: ['largeur', 'hauteur', 'profondeur', 'anse'],
    ceinture: ['longueur', 'largeur'], chapeau: ['tour', 'bord'], foulard: ['longueur', 'largeur'],
    // (2026-12-07, n° 58) + montre, lunettes, broche, cheveux, gants ; « accessoire » pour tout le reste
    montre: ['boitier', 'longueur', 'largeur'], lunettes: ['verre', 'pont', 'branche'], broche: ['hauteur', 'largeur'],
    cheveux: ['longueur', 'largeur'], gants: ['tour', 'longueur'], accessoire: ['longueur', 'largeur', 'hauteur'],
  };
const _lire = () => {
    try { const v = JSON.parse(localStorage.getItem(LS) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  };
const _ecrireLocal = (arr) => { try { localStorage.setItem(LS, JSON.stringify(arr)); } catch (e) {} };
const _nuage = async (e) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return true;
    try { return !!(await TursoDB.configListUpsert(CFG_CLE, e)); } catch (x) { return false; }
  };
const getFiche = (id) => _lire().find((x) => x && x.id === String(id || '')) || null;
const STATUTS = ['a_verifier', 'plusieurs', 'introuvable', 'erreur', 'creee'];
const _nouvelId = () => 'imp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const borner = (e) => {
    const x = (e && typeof e === 'object') ? e : {};
    const f = (x.fiche && typeof x.fiche === 'object') ? x.fiche : null;
    /* (2026-12-07) l'association « couleur du fournisseur → la nôtre » ('' = non gardée) et la photo choisie pour une couleur
       du fournisseur (une de ses photos). Les clés sont les couleurs du fournisseur ; les valeurs, des noms courts. */
    const _objTxt = (o, max, val) => { const r = {}; if (o && typeof o === 'object') Object.keys(o).slice(0, max).forEach((k) => { const kk = _txt(k, 40); if (kk) { const v = val(o[k]); if (v != null) r[kk] = v; } }); return r; };
    const couleursAssoc = _objTxt(x.couleursAssoc, 40, (v) => _txt(v, 40));
    const photoCouleur = _objTxt(x.photoCouleur, 40, (v) => _url(v) || null);
    const images = f ? (Array.isArray(f.images) ? f.images : []).map(_url).filter(Boolean).slice(0, 12) : [];
    const photos = f ? (Array.isArray(f.photos) ? f.photos : []).map(_url).filter((u) => u && images.indexOf(u) >= 0).slice(0, 6) : [];   // 1 principale + 5, la règle de la boutique
    const nb = (v, max) => (Number(v) > 0 && Number(v) <= max) ? Math.round(Number(v) * 100) / 100 : null;
    return {
      id: /^imp_[a-z0-9]{4,24}$/.test(String(x.id || '')) ? String(x.id) : _nouvelId(),
      fournisseurId: _txt(x.fournisseurId, 60),
      fournisseurNom: _txt(x.fournisseurNom, 80),
      recherche: _txt(x.recherche, 120),
      categorie: _txt(x.categorie, 40),
      enLigne: !!x.enLigne,
      // (2026-12-03, sa demande) en PRÉCOMMANDE : le produit créé accepte les précommandes, « livraison en 2 à 3 semaines ».
      precommande: !!x.precommande,
      // (2026-12-03, la page « Vérifier et créer ») l'emplacement d'entrepôt où ranger le stock créé
      emplacement: _txt(x.emplacement, 60),
      // (2026-12-03) les tailles et couleurs de la fiche retirées avant la création
      sansTailles: (Array.isArray(x.sansTailles) ? x.sansTailles : []).map((t) => _txt(t, 40)).filter((t) => t && f && (f.tailles || []).indexOf(t) >= 0).slice(0, 40),
      sansCouleurs: (Array.isArray(x.sansCouleurs) ? x.sansCouleurs : []).map((t) => _txt(t, 40)).filter((t) => t && f && ((f.couleurs || []).indexOf(t) >= 0 || Object.values(couleursAssoc).indexOf(t) >= 0)).slice(0, 40),
      couleursAssoc, photoCouleur,
      statut: STATUTS.indexOf(x.statut) >= 0 ? x.statut : 'a_verifier',
      motif: _txt(x.motif, 120),
      candidats: (Array.isArray(x.candidats) ? x.candidats : []).slice(0, 6).map((c) => ({
        url: _url(c && c.url), titre: _txt(c && c.titre, 160), image: _url(c && c.image),
        prix: nb(c && c.prix, 100000), score: Math.max(0, Math.min(1, Number(c && c.score) || 0)),
      })).filter((c) => c.url),
      choisi: _url(x.choisi),
      fiche: f ? {
        url: _url(f.url), plateforme: _txt(f.plateforme, 20), nom: _txt(f.nom, 160), description: _txt(f.description, 4000),
        marque: _txt(f.marque, 60), ref: _txt(f.ref, 60), prixFournisseur: nb(f.prixFournisseur, 100000), devise: _txt(f.devise, 3),
        cout: nb(f.cout, 100000), prix: nb(f.prix, 100000),
        tailles: (Array.isArray(f.tailles) ? f.tailles : []).map((s) => _txt(s, 40)).filter(Boolean).slice(0, 40),
        taillesInconnues: (Array.isArray(f.taillesInconnues) ? f.taillesInconnues : []).map((s) => _txt(s, 40)).filter(Boolean).slice(0, 20),
        couleurs: (Array.isArray(f.couleurs) ? f.couleurs : []).map((s) => _txt(s, 40)).filter(Boolean).slice(0, 40),
        couleursInconnues: (Array.isArray(f.couleursInconnues) ? f.couleursInconnues : []).map((s) => _txt(s, 40)).filter(Boolean).slice(0, 20),
        composition: _txt(f.composition, 200), compositionSure: !!f.compositionSure, anglais: !!f.anglais,
        taux: (Number(f.taux) > 0 && Number(f.taux) < 1000) ? Number(f.taux) : null, tauxDate: _txt(f.tauxDate, 10),
        paliers: (Array.isArray(f.paliers) ? f.paliers : []).slice(0, 8).map((p) => ({
          min: Math.max(1, Math.min(100000, parseInt(p && p.min, 10) || 1)), max: (parseInt(p && p.max, 10) > 0) ? Math.min(100000, parseInt(p.max, 10)) : null,
          prix: nb(p && p.prix, 100000), cout: nb(p && p.cout, 100000), economie: Math.max(0, Math.min(100, Number(p && p.economie) || 0)),
        })).filter((p) => p.prix),
        qteMin: Math.max(1, Math.min(100000, parseInt(f.qteMin, 10) || 1)),
        alerte: (f.alerte && nb(f.alerte.prix, 100000)) ? { min: Math.max(1, parseInt(f.alerte.min, 10) || 1), prix: nb(f.alerte.prix, 100000),
          cout: nb(f.alerte.cout, 100000), economie: Math.max(0, Math.min(100, Number(f.alerte.economie) || 0)) } : null,
        langue: ['zh', 'ja', 'ko', 'en', 'fr', ''].indexOf(f.langue) >= 0 ? f.langue : '',
        traduit: _txt(f.traduit, 2),
        nomOriginal: _txt(f.nomOriginal, 300), descriptionOriginal: _txt(f.descriptionOriginal, 4000),
        images, photos,
        variantes: (Array.isArray(f.variantes) ? f.variantes : []).slice(0, 120).map((v) => ({
          id: _txt(v && v.id, 60), taille: _txt(v && v.taille, 40), couleur: _txt(v && v.couleur, 40), tailleF: _txt(v && v.tailleF, 40), couleurF: _txt(v && v.couleurF, 40),
          prix: nb(v && v.prix, 100000), dispo: !(v && v.dispo === false) })).filter((v) => v.id),
        idProduit: _txt(f.idProduit, 40), prixAvant: nb(f.prixAvant, 100000),
        // (2026-12-03) le poids d'une pièce (grammes ; estimé ou lu), le classement choisi, la rédaction faite
        poidsG: nb(f.poidsG, 100000), poidsSource: ['fournisseur', 'description', 'estime', 'saisi', ''].indexOf(f.poidsSource) >= 0 ? f.poidsSource : '',
        mesures: (f.mesures && MES_ACC[f.mesures.type]) ? { type: f.mesures.type, v: (() => { const o = {}, v = f.mesures.v || {};
          MES_ACC[f.mesures.type].forEach((k) => { const n = parseFloat(v[k]); if (n > 0 && n <= 300) o[k] = Math.round(n * 10) / 10; }); return o; })() } : null,
        style: _txt(f.style, 60), guide: _txt(f.guide, 60), etiquette: _txt(f.etiquette, 60), redigee: !!f.redigee, entretien: _txt(f.entretien, 600),
        photosCouleur: (() => { const o = {}, src = (f.photosCouleur && typeof f.photosCouleur === 'object') ? f.photosCouleur : {};
          Object.keys(src).slice(0, 30).forEach((k) => { const u = _url(src[k]); if (_txt(k, 40) && u) o[_txt(k, 40)] = u; }); return o; })(),
        photosCouleurF: (() => { const o = {}, src = (f.photosCouleurF && typeof f.photosCouleurF === 'object') ? f.photosCouleurF : {};
          Object.keys(src).slice(0, 40).forEach((k) => { const u = _url(src[k]); if (_txt(k, 40) && u) o[_txt(k, 40)] = u; }); return o; })(),
      } : null,
      // (2026-12-03) les quantités à commander chez le fournisseur, par variante : { <id>: qte }
      commande: (() => {
        const o = {}, ids = new Set(variantesDe(f || {}).map((v) => String(v && v.id)));
        const c = (x.commande && typeof x.commande === 'object') ? x.commande : {};
        Object.keys(c).slice(0, 120).forEach((k) => { const q = parseInt(c[k], 10); if (ids.has(k) && q > 0) o[k] = Math.min(9999, q); });
        return o;
      })(),
      produitId: _txt(x.produitId, 60),
      produitNom: _txt(x.produitNom, 160),
      photosCopiees: Math.max(0, Math.min(60, parseInt(x.photosCopiees, 10) || 0)),   // (2026-12-07) photos de couleur comprises
      cree: _txt(x.cree, 30) || new Date().toISOString(),
      creeLe: _txt(x.creeLe, 30),
      par: _txt(x.par, 80),
      maj: new Date().toISOString(),
    };
  };
const ecrireCoeur = async (entree) => {
    const e = borner(entree);
    const arr = _lire();
    const i = arr.findIndex((x) => x && x.id === e.id);
    if (i < 0 && arr.length >= MAX_FICHES) return { ok: false, motif: 'liste_pleine' };
    const avant = i >= 0 ? arr[i] : null;
    if (avant) { e.cree = avant.cree || e.cree; if (!e.par) e.par = avant.par || ''; }
    if (i >= 0) arr[i] = e; else arr.unshift(e);
    _ecrireLocal(arr);
    const ok = await _nuage(e);
    if (!ok) {
      // ⚠ UN ÉCHEC D'ÉCRITURE SE DIT, et la copie locale revient à ce que le nuage tient.
      const a2 = _lire(); const j = a2.findIndex((x) => x && x.id === e.id);
      if (j >= 0) { if (avant) a2[j] = avant; else a2.splice(j, 1); _ecrireLocal(a2); }
      return { ok: false, motif: 'nuage' };
    }
    return { ok: true, fiche: e };
  };
return { getFiche, ecrireCoeur };
})();
const PontInterne = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const _importFinaliser = async (importId, pid, avant, avantCouleurs) => {
    const e = ImportFournisseur.getFiche(importId);
    if (!e) return { ok: false, motif: 'introuvable' };
    let p = null; try { p = DB.getProductById(String(pid)); } catch (x) { p = null; }
    if (!p) return { ok: false, motif: 'produit_introuvable' };
    const ai = p.additionalImages;
    const apres = [p.image].concat(Array.isArray(ai) ? ai : (ai && typeof ai === 'object') ? Object.values(ai) : []);
    let copiees = 0, voulues = 0;
    const peut = _droit('photos') && (await _photosPret()) && !!Photos._photoImporterCoeur && !!Photos._photoLierCoeur;
    /* (2026-12-07, sa demande : « Photothèque avec une mention Importer fournisseur, interne pour nous ») les photos d'un
       produit importé entrent dans la photothèque sous UN LOT « Import fournisseur » (nom : le produit et le fournisseur) :
       la mention se lit dans l'historique des lots et le filtre par lot, sans rien montrer à la clientèle. */
    const lot = { id: 'lot_imp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      nom: [p.name || 'produit', e.fournisseurNom || ''].filter(Boolean).join(' — ').slice(0, 120), source: 'Import fournisseur', ts: Date.now() };
    const copier = async (src, dst, nom) => {
      src = String(src || ''); dst = String(dst || '');
      if (src.indexOf('data:image/') !== 0 || !/^https?:\/\//.test(dst)) return;
      voulues++;
      if (!peut) return;
      try {
        const r = await Photos._photoImporterCoeur(nom, src, 0, lot);
        const ph = r && r.ok && r.photo;
        if (ph && ph.id) { const l = await Photos._photoLierCoeur(ph.id, p.id, dst); if (l && l.ok) copiees++; }
      } catch (x) {}
    };
    for (let i = 0; i < avant.length; i++) await copier(avant[i], apres[i], (p.name || 'produit') + (i ? ' — ' + (i + 1) : ''));
    // (2026-12-07) la photo de chaque couleur aussi (Photo par couleur de la fiche)
    const cv = (p.colorVariants && typeof p.colorVariants === 'object') ? p.colorVariants : {};
    for (const k of Object.keys((avantCouleurs && typeof avantCouleurs === 'object') ? avantCouleurs : {})) {
      await copier(avantCouleurs[k], cv[k] && cv[k].main, (p.name || 'produit') + ' — ' + k);
    }
    const n = Object.assign({}, e, { statut: 'creee', produitId: String(p.id), produitNom: String(p.name || ''), photosCopiees: copiees, creeLe: new Date().toISOString() });
    await ImportFournisseur.ecrireCoeur(n);
    return { ok: true, photosCopiees: copiees, photosVoulues: voulues, sansDroitPhotos: !peut };
  };
const _photosPret = async () => {
    if (typeof Photos !== 'undefined' && Photos.liste) return true;
    if (typeof Admin !== 'undefined' && Admin._modRecuperer) {
      try { await Admin._modRecuperer('photos.js'); } catch (e) {}
    }
    return (typeof Photos !== 'undefined' && !!Photos.liste);
  };
return { _importFinaliser };
})();
const Analytics = (() => {
const _segmentCoeur = ({ orderCount, totalSpent, daysSince }) =>
    !orderCount                                  ? 'prospect'
      : (daysSince != null && daysSince > 90)    ? 'inactif'
      : (totalSpent >= 500 || orderCount >= 5)   ? 'vip'
      : orderCount >= 2                          ? 'regulier'
      : 'nouveau';
const _segmentCustomers = () => {
    const users = DB.getUsers().filter(u => u.role === 'customer' && !u.deleted);
    const orders = DB.getOrders().filter(o => o.status !== 'cancelled');
    const nowMs = Date.now();
    // (2026-10-19, lot M) Les commandes INDEXÉES par client en UNE passe — avant, chaque client reparcourait
    // toutes les commandes (clients × commandes), ce qui figeait la page sur une grosse boutique.
    const parClient = new Map();
    orders.forEach(o => { const l = parClient.get(o.userId); if (l) l.push(o); else parClient.set(o.userId, [o]); });
    return users.map(u => {
      const uOrders = (parClient.get(u.id) || []).slice().sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
      const lastO = uOrders[0] ? new Date(uOrders[0].createdAt) : null;
      const daysSince = lastO ? Math.floor((nowMs - lastO) / 86400000) : null;
      const isPromo = uOrders.some(o => o.autoDiscount > 0 || !!o.couponCode);
      const totalSpent = parseFloat(uOrders.reduce((s,o) => s + (o.total||0), 0).toFixed(2));
      const orderCount = uOrders.length;
      const segment = _segmentCoeur({ orderCount, totalSpent, daysSince });
      return { ...u, orderCount, totalSpent, lastO, daysSince, isPromo, segment };
    });
  };
const _analyticsSegExportCoeur = (seg) => {
    const customers = _segmentCustomers();
    const f = seg || 'all';
    const filtered = f === 'all' ? customers : f === 'promo' ? customers.filter(c => c.isPromo) : customers.filter(c => c.segment === f);
    const rows = [['Prénom', 'Nom', 'Courriel', 'Segment', 'Commandes', 'Dépense totale', 'Dernière commande', 'Acheteur promo'],
      ...filtered.map(c => [c.firstName || '', c.lastName || '', c.email || '', c.segment, c.orderCount, c.totalSpent.toFixed(2), c.lastO ? new Date(c.lastO).toLocaleDateString('fr-CA') : '', c.isPromo ? 'Oui' : 'Non'])];
    const csv = rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    a.download = 'segment-' + f + '-' + new Date().toLocaleDateString('fr-CA').replace(/\//g, '-') + '.csv';
    a.click();
    return { ok: true, n: filtered.length };
  };
return { _analyticsSegExportCoeur };
})();
const Admin = (() => {
const _modRecuperer = env._modRecuperer;
const renderSection = env.renderSection;
const fmt = n => `${parseFloat(n||0).toFixed(2)} $`;
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
let currentSection = null;
const _validStockValues = (p) => {
    const stock = p.stock || {};
    const valid = new Set();
    (p.sizes || []).forEach(s => (p.colors || []).forEach(c => valid.add(`${s}-${c}`)));
    if (!valid.size) return Object.values(stock); // ancien produit sans variantes → tel quel
    return Object.keys(stock).filter(k => valid.has(k)).map(k => stock[k]);
  };
const _stockTotal = (p) => _validStockValues(p).reduce((s, v) => s + (v || 0), 0);
const _logPrint = (o) => {
    try { if (typeof PrintAgent !== 'undefined' && PrintAgent.logPrint) PrintAgent.logPrint(o); } catch (e) {}
  };
const _sendBackInStockEmails = async (pendingNotifs, productId, opts) => {
    const nlCfg = Newsletter?.getCfg?.() || {};
    const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    // Adresse de la BOUTIQUE, pas celle de l'administration qui envoie (2026-10-06).
    const productBase = (typeof Newsletter !== 'undefined' && Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/');
    const _bisFromEmail = nlCfg.fromEmailTransactional || nlCfg.fromEmail;
    const _bisFromName  = nlCfg.fromNameTransactional  || nlCfg.fromName || brand;
    const _bisFrom = _bisFromEmail ? `${_bisFromName} <${_bisFromEmail}>` : null;
    const _bisWebUrl = nlCfg.websiteUrl || productBase;

    if (!nlCfg.apiKey || !nlCfg.fromEmail) {
      // Resend non configuré — modal de fallback manuel
      const emails = [...new Set(pendingNotifs.map(n => n.email))];
      openModal(`
        <div class="modal-header"><h3>🔔 Alertes de retour en inventaire</h3><button class="modal-close" onclick="closeModal()">✕</button></div>
        <div class="modal-body">
          <p style="margin-bottom:1rem">${pendingNotifs.length} client${pendingNotifs.length>1?'s':''} attend${pendingNotifs.length>1?'ent':''} ce produit :</p>
          <ul style="font-size:0.875rem;margin-bottom:1rem;line-height:2">
            ${/* (2026-10-25, audit F1) productName arrive ANONYMEMENT (stock_notif_add) : tout passe par _e(). */
              pendingNotifs.map(n=>`<li><strong>${_e(n.productName)}</strong> — ${_e(n.size)} / ${_e(n.color)} → <span style="color:var(--c-accent-text)">${_e(n.email)}</span></li>`).join('')}
          </ul>
          <p style="font-size:0.8rem;color:var(--c-text-muted)">Configurez la clé Resend dans <strong>Configuration → Newsletter</strong> pour l'envoi automatique.</p>
          <textarea class="form-control" rows="2" readonly style="font-size:0.8rem;margin-top:0.5rem">${_e(emails.join(', '))}</textarea>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" onclick="Cart.markNotifsNotified?.([${pendingNotifs.map(n=>`'${_e(String(n.id||'').replace(/[^A-Za-z0-9_-]/g,''))}'`).join(',')}]);closeModal();Toast.show('Marqué comme notifié.','success')">Marquer comme notifié</button>
          <button class="btn btn-primary" onclick="closeModal()">Fermer</button>
        </div>`);
      return { sent: 0, failed: 0, manuel: true };
    }
    /* (2026-11-26, 9.2.45 — SA RÈGLE : tout avis à une cliente porte un lien de désinscription, selon la loi.) Le lien
       est SIGNÉ par le serveur : l'envoi part donc de LUI (op avis_stock_maintenant, lib-avis-clientes.php), pas du
       poste — qui n'aurait pu mettre qu'un courriel sans lien. S'il ne répond pas, rien ne part d'ici : le réveil du
       serveur reprend ces demandes dans l'heure. */
    {
      let rs = null;
      try { rs = (typeof TursoDB !== 'undefined' && TursoDB.avisStockMaintenant) ? await TursoDB.avisStockMaintenant(productId) : null; } catch (e) { rs = null; }
      if (rs && rs.ok) {
        const envoyes = +rs.envoyes || 0;
        if (envoyes) Cart.markNotifsNotified?.(pendingNotifs.map((n) => n.id));
        Toast.show(envoyes ? `Inventaire mis à jour · ${envoyes} avis de retour en inventaire envoyé${envoyes > 1 ? 's' : ''}` : 'Inventaire mis à jour', 'success');
      } else {
        Toast.show('Inventaire mis à jour · les avis de retour en inventaire partiront au prochain passage du serveur (dans l’heure)', 'info');
      }
      if (opts && opts.stay) return { sent: (rs && rs.ok && +rs.envoyes) || 0, failed: 0 };
      closeModal();
      Admin.renderSection(currentSection === 'inventory' ? 'inventory' : 'products');
      return { sent: (rs && rs.ok && +rs.envoyes) || 0, failed: 0 };
    }

    // Resend configuré — envoi automatique
    let sent = 0, failed = 0;
    const notifiedIds = [];
    for (const notif of pendingNotifs) {
      const productUrl = `${productBase}#product?id=${encodeURIComponent(DB.productRefById(productId))}`;
      const _stockProd = DB.getProductById(productId);
      const _stockNameEN = (_stockProd?.nameEN) || notif.productName;
      const _custLang = DB.getUsers().find(u=>u.email===notif.email)?.preferredLang || 'fr';
      /* Refait le 2026-10-06 (sa demande : « plus d'accent sur les photos que sur le texte —
         une image est plus vendeuse », boutons à la charte) : la PHOTO en grand d'abord, le
         nom et la variante dessous, le prix, un bouton bleu nuit. */
      const _x = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      const _img = String((_stockProd && _stockProd.image) || '').replace(/^http:/, 'https:');
      const _prix = _stockProd ? (+(_stockProd.salePrice || 0) > 0 && +_stockProd.salePrice < +_stockProd.price ? _stockProd.salePrice : _stockProd.price) : null;
      const _prixTxt = (en) => _prix ? (en ? '$' + (+_prix).toFixed(2) : (+_prix).toFixed(2).replace('.', ',') + ' $') : '';
      const _photo = (nom) => /^https:\/\//.test(_img) ? `<a href="${_x(productUrl)}" style="text-decoration:none"><img src="${_x(_img)}" width="520" alt="${_x(nom)}" style="display:block;width:100%;max-width:520px;height:auto;border-radius:10px;border:0;margin:0 auto 18px"></a>` : '';
      const _btnS = 'display:inline-block;background:#1C2541;color:#ffffff;padding:14px 34px;border-radius:999px;text-decoration:none;font-weight:600;font-size:15px';
      const _bloc = (en) => {
        const nom = en ? _stockNameEN : notif.productName;
        return `<p style="margin:0 0 4px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335;text-align:center">${en ? 'Back in stock' : 'De retour en inventaire'}</p>`
          + `<h2 style="font-family:Georgia,serif;font-size:24px;color:#1C2541;margin:0 0 16px;text-align:center">${en ? 'It is back — and it will not last' : 'Elle est de retour — et ne restera pas longtemps'}</h2>`
          + _photo(nom)
          + `<p style="margin:0;text-align:center;font-family:Georgia,serif;font-size:19px;color:#1C2541">${_x(nom)}</p>`
          + `<p style="margin:4px 0 0;text-align:center;font-size:13px;color:#6B7080">${en ? 'Size' : 'Taille'} ${_x(notif.size)} · ${en ? 'Colour' : 'Couleur'} ${_x(notif.color)}${_prixTxt(en) ? ' · <strong style="color:#9B2335">' + _prixTxt(en) + '</strong>' : ''}</p>`
          + `<p style="margin:20px 0 8px;text-align:center"><a href="${_x(productUrl)}" style="${_btnS}">${en ? 'Shop it now' : 'Je la veux'}</a></p>`
          + `<p style="margin:0;text-align:center;font-size:12px;color:#6B7080">${en ? 'Limited quantities · first come, first served. You asked us to let you know.' : 'Quantités limitées · premier arrivé, premier servi. Vous nous aviez demandé de vous prévenir.'}</p>`;
      };
      const _frBody = _bloc(false), _enBody = _bloc(true);
      const _biBody = Newsletter.bilingualHtmlLang ? Newsletter.bilingualHtmlLang(_frBody, _enBody, _custLang) : _frBody;
      const html = Newsletter._wrap ? Newsletter._wrap(_biBody, null, 'back_in_stock') : `<!DOCTYPE html><html><body style="font-family:sans-serif;padding:20px">${_biBody}</body></html>`;
      try {
        const _stockSubj = (typeof Newsletter !== 'undefined' && Newsletter.bilingualSubjectLang)
          ? Newsletter.bilingualSubjectLang(`${notif.productName} est de retour en inventaire`, `${_stockNameEN} is back in stock`, _custLang)
          : `${notif.productName} est de retour en inventaire`;
        await Newsletter.apiSend(notif.email, _stockSubj, html, _bisFrom||undefined);
        notifiedIds.push(notif.id);
        sent++;
      } catch(e) {
        console.warn('[StockNotif] Échec envoi à', notif.email, e.message);
        failed++;
      }
    }
    if (notifiedIds.length) Cart.markNotifsNotified?.(notifiedIds);
    const msg = failed > 0
      ? `Inventaire mis à jour · ${sent} courriel${sent>1?'s':''} envoyé${sent>1?'s':''}, ${failed} échec${failed>1?'s':''}`
      : `Inventaire mis à jour · ${sent} courriel${sent>1?'s':''} de retour en inventaire envoyé${sent>1?'s':''}`;
    Toast.show(msg, sent > 0 ? 'success' : 'error');
    if (opts && opts.stay) return { sent, failed };
    closeModal();
    Admin.renderSection(currentSection === 'inventory' ? 'inventory' : 'products');
    return { sent, failed };
  };
const _POS_FILE = 'elg_caisse_file';
const _posFileLire = () => { try { const a = JSON.parse(localStorage.getItem(_POS_FILE) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const _posFileEcrire = (a) => { try { localStorage.setItem(_POS_FILE, JSON.stringify(a)); } catch (e) {} };
const _posTaire = (ms) => { try { window.__szCaisseHorsLigne = Date.now() + (ms || 20000); } catch (e) {} };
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
const _posErrReseau = (e) => { const s = e && e.status; return !s || s >= 500 || s === 408 || s === 429; };
const _posPousser = async (v, table) => {
    const estCmd = table === 'orders', id = estCmd ? v.commandeId : v.factureId;
    for (let essai = 0; ; essai++) {
      let loc = estCmd ? DB.getOrderById(id) : DB.getInvoiceById(id);
      if (!loc) {
        loc = estCmd ? v.commande : v.facture;
        try {
          if (estCmd) DB.saveOrders(DB.getOrders().filter((o) => o.id !== id).concat([loc]));
          else DB.saveInvoices(DB.getInvoices().filter((x) => x.id !== id).concat([loc]));
        } catch (e) {}
      }
      try {
        await TursoDB.upsert(table, id, loc);
        if (estCmd) v.commande = loc; else v.facture = loc;
        return;
      } catch (e) {
        if (essai < 3 && String((e && e.message) || '') === 'numero_pris') {
          const champ = estCmd ? 'orderNumber' : 'invoiceNumber';
          const avant = loc[champ], neuf = estCmd ? DB.reserveOrderNumber() : DB.reserveInvoiceNumber();
          const maj = Object.assign({}, loc, { [champ]: neuf });
          if (estCmd) {
            DB.saveOrders(DB.getOrders().map((o) => o.id === id ? maj : o)); v.commande = maj; v.numero = neuf;
            // La facture porte le numéro de SA commande : elle suit.
            if (DB.getInvoiceById(v.factureId)) DB.saveInvoices(DB.getInvoices().map((x) => x.id === v.factureId ? Object.assign({}, x, { orderNumber: neuf }) : x));
            if (v.facture) v.facture = Object.assign({}, v.facture, { orderNumber: neuf });
          } else { DB.saveInvoices(DB.getInvoices().map((x) => x.id === id ? maj : x)); v.facture = maj; }
          (v.renum = v.renum || []).push({ de: avant, a: neuf });
          try { Staff.addLog('action', 'Vente hors ligne : le numéro ' + avant + ' avait été pris pendant la coupure — devient ' + neuf + '.', { section: 'orders' }); } catch (x) {}
          continue;
        }
        throw e;
      }
    }
  };
let _posFileEnCours = null, _posFileMinut = null;
const _posFileMaj = (cid, fn) => { const a = _posFileLire(); const v = a.find((x) => x.commandeId === cid); if (!v) return null; fn(v); _posFileEcrire(a); return v; };
const _posFileRetirer = (cid) => { _posFileEcrire(_posFileLire().filter((x) => x.commandeId !== cid)); };
const _posBorne = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('délai'), { status: 0 })), ms || 25000))]);
const _posFileEnvoyer = () => {
    if (_posFileEnCours) return _posFileEnCours;
    _posFileEnCours = (async () => {
      const ids = _posFileLire().filter((v) => !v.refus && !v.envoyeeLe).map((v) => v.commandeId);
      if (!ids.length) { const a0 = _posFileLire(); return { ok: true, envoyees: 0, reste: a0.length, refusees: a0.filter((v) => v.refus).length }; }
      // Sans session du personnel (déconnecté, session échue), rien ne part : la file attend la reconnexion.
      let _perso = false;
      try { _perso = !!(typeof Staff !== 'undefined' && Staff.getCurrentStaff && Staff.getCurrentStaff()); } catch (e) {}
      if (!_perso) { const a0 = _posFileLire(); return { ok: false, motif: 'session', envoyees: 0, reste: a0.length, refusees: a0.filter((v) => v.refus).length }; }
      if (!(await _posSonde())) { _posTaire(40000); const a0 = _posFileLire(); return { ok: false, motif: 'hors_ligne', envoyees: 0, reste: a0.length, refusees: a0.filter((v) => v.refus).length }; }
      let envoyees = 0, coupe = false;
      for (const cid of ids) {
        if (coupe) break;
        const v = _posFileLire().find((x) => x.commandeId === cid);
        if (!v || v.refus || v.envoyeeLe) continue;
        v.fait = v.fait || {};
        const noter = () => _posFileMaj(cid, (x) => { x.fait = v.fait; x.commande = v.commande; x.facture = v.facture; x.numero = v.numero; if (v.renum) x.renum = v.renum; if (v.avisCourriel) x.avisCourriel = v.avisCourriel; });
        try {
          if (!v.fait.commande) { await _posBorne(_posPousser(v, 'orders')); v.fait.commande = true; noter(); }
          if (!v.fait.facture) { await _posBorne(_posPousser(v, 'invoices')); v.fait.facture = true; noter(); }
          if (!v.fait.stock) {
            const r = await _posBorne(TursoDB.stockCommit(v.commandeId));
            if (!(r && r.ok)) throw Object.assign(new Error((r && r.erreur) || 'stock non décompté'), { status: (r && r.status) || 0 });
            v.fait.stock = true; noter();
          }
          if (!v.fait.points) {
            if (v.cliId && TursoDB.pointsAttribuer) {
              try { await _posBorne(TursoDB.pointsAttribuer(v.commandeId)); }
              catch (e) { if (_posErrReseau(e) || (e && e.status === 401)) throw e; }   // un vrai refus (programme éteint…) : on passe
            }
            v.fait.points = true; noter();
          }
          if (v.courriel && !v.fait.courriel) {
            // Un courriel REFUSÉ n'arrête pas la file : il se renvoie depuis Facturation, et le journal le dit.
            try { await _posBorne(TursoDB.courrielBoutique({ type: 'commande', orderId: v.commandeId })); }
            catch (e) { if (_posErrReseau(e) || (e && e.status === 401)) throw e; v.avisCourriel = String((e && e.message) || e); }
            v.fait.courriel = true; noter();
          }
          _posFileRetirer(cid); envoyees++;
          try {
            Staff.addLog('action', 'Vente hors ligne ' + (v.numero || v.commandeId) + ' (' + fmt(v.total) + ', ' + (v.moyen || '') + ') envoyée au nuage'
              + ' — saisie le ' + String(v.creeLe || '').slice(0, 16).replace('T', ' ') + (v.par ? ' par ' + v.par : '')
              + (v.avisCourriel ? ' ; facture NON envoyée par courriel (' + v.avisCourriel + ')' : '') + '.', { section: 'orders' });
          } catch (x) {}
        } catch (e) {
          const err = String((e && e.message) || e).slice(0, 200), net = _posErrReseau(e);
          let refus = '';
          if (net) { coupe = true; _posTaire(40000); }
          // Session échue (401) : pas un refus de la VENTE — la file s'arrête et reprendra à la reconnexion.
          else if (e && e.status === 401) { coupe = true; }
          else {
            // ⚠ UN REFUS N'EST PAS RÉESSAYÉ EN BOUCLE : la vente reste dans la file, marquée, pour qu'une personne
            // tranche (« Réessayer les refusées » dans la caisse la relance).
            refus = (TursoDB.refusLisible && TursoDB.refusLisible(e)) || err;
            try { Staff.addLog('action', 'Vente hors ligne ' + (v.numero || v.commandeId) + ' REFUSÉE par le serveur : ' + refus, { section: 'orders' }); } catch (x) {}
          }
          _posFileMaj(cid, (x) => { x.fait = v.fait; x.commande = v.commande; x.facture = v.facture; x.numero = v.numero; x.essais = (x.essais || 0) + 1; x.erreur = err; x.essaiLe = new Date().toISOString(); if (refus) x.refus = refus; });
        }
      }
      if (envoyees) { try { if (TursoDB.fetchAll) await TursoDB.fetchAll(); } catch (e) {} }
      const reste = _posFileLire();
      if (!reste.some((v) => !v.refus)) _posFileDesarmer();
      return { ok: !coupe, envoyees, reste: reste.length, refusees: reste.filter((v) => v.refus).length };
    })().finally(() => { _posFileEnCours = null; });
    return _posFileEnCours;
  };
function _posFileDesarmer() { if (_posFileMinut) { clearInterval(_posFileMinut); _posFileMinut = null; } }
const checkCustomerInactivity = async () => {
    const cfg = (() => { try { return { staffEnabled:true, staffDays:180, custEnabled:true, custDays:730, ...JSON.parse(localStorage.getItem('elg_inactivity_cfg')||'{}') }; } catch { return { staffEnabled:true, staffDays:180, custEnabled:true, custDays:730 }; } })();
    if (!cfg.custEnabled) return;
    const now    = Date.now();
    const warnMs = (cfg.custDays - 30) * 86400000;
    const deactMs = cfg.custDays * 86400000;
    /* (2026-10-25, audit F1) TROIS DÉFAUTS DE L'AVIS D'INACTIVITÉ.
       · `reactToken` n'était jamais effacé à la connexion : une cliente avertie qui revenait n'était plus
         jamais avertie, et au cycle suivant son compte se désactivait SANS courriel. Un jeton posé AVANT la
         dernière connexion est périmé : il est ignoré (et effacé).
       · Sans Resend, `_send` avalait l'échec, et le jeton et le coupon étaient posés quand même — puis le
         compte se désactivait 30 jours plus tard sans que personne ait été prévenu. Le jeton ne se pose
         qu'après un envoi RÉUSSI ; un coupon créé pour un envoi raté est désactivé.
       · Les comptes supprimés (`deleted`) étaient visés aussi.
       On ne désactive plus qu'un compte réellement AVERTI il y a 30 jours ou plus. */
    const users  = DB.getUsers().filter(u => u.active && !u.deleted && u.role !== 'admin');
    const brand  = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    const _send  = async (to, subject, html) => {
      try {
        if (!to || typeof Newsletter === 'undefined' || !Newsletter.apiSend) return false;
        let wrapped = html;
        // (2026-11-26) Le lien de désinscription signé par le serveur, en petit dans le pied (sa règle, la LCAP).
        const _desabo = (typeof TursoDB !== 'undefined' && TursoDB.desaboUrl) ? await TursoDB.desaboUrl(to) : null;
        if (Newsletter._wrap) wrapped = Newsletter._wrap(html, null, 'cust_inactivity', _desabo ? { desabo: _desabo } : undefined);
        await Newsletter.apiSend(to, subject, wrapped, (Newsletter.fromTransactionnel ? Newsletter.fromTransactionnel() : undefined));
        return true;
      } catch { return false; }
    };
    // Sans configuration d'envoi, personne ne peut être averti : on ne pose rien et on ne désactive personne.
    let _nlCfg = {};
    try { _nlCfg = (typeof Newsletter !== 'undefined' && Newsletter.getCfg) ? (Newsletter.getCfg() || {}) : {}; } catch (e) { _nlCfg = {}; }
    const _envoiPossible = !!(_nlCfg.apiKey && _nlCfg.fromEmail);
    for (const u of users) {
      const lastAct = u.lastLogin ? new Date(u.lastLogin).getTime() : new Date(u.createdAt || 0).getTime();
      const elapsed = now - lastAct;
      const sentAt = u.reactTokenSent ? new Date(u.reactTokenSent).getTime() : 0;
      // Un avertissement envoyé AVANT la dernière connexion ne compte plus : la cliente est revenue.
      const _perime = !!u.reactToken && u.lastLogin && sentAt > 0 && new Date(u.lastLogin).getTime() > sentAt;
      if (_perime) DB.updateUser(u.id, { reactToken: null, reactTokenSent: null });
      const _averti = !!u.reactToken && !_perime;
      if (elapsed >= deactMs && _averti) {
        if ((now - sentAt) < 30 * 86400000) continue;
        DB.updateUser(u.id, { active: false, deactivatedReason: 'inactivity', deactivatedAt: new Date().toISOString(), reactToken: null, reactTokenSent: null });
      } else if (elapsed >= warnMs && !_averti && _envoiPossible) {
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        const token = Array.from({length:40}, () => chars[Math.floor(Math.random()*chars.length)]).join('');
        let _cpnCree = null;
        /* ══ « ON VOUS A GARDÉ QUELQUE CHOSE » (refait le 2026-10-06, sa demande : un rabais de
           10 % et un élément accrocheur pour faire revenir le client) ══════════════════════
           • Un code PERSONNEL de 10 %, valable 30 jours, une utilisation (même forme que le
             cadeau d'anniversaire : forUserId, loyaltyGenerated).
           • L'accroche : les TROIS dernières nouveautés, en photo — ce qui a changé depuis sa
             dernière visite.
           • Plus de lien « Réactiver » : il menait à une page qui vérifiait le jeton dans la
             liste LOCALE (vide chez le client) et ne fonctionnait pas. Se CONNECTER suffit :
             la connexion remet le compteur d'inactivité à zéro (`lastLogin`, serveur). */
        const _en = u.preferredLang === 'en';
        const _base = (typeof Newsletter !== 'undefined' && Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/');
        const _x = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        let _code = '';
        try {
          if (typeof Promo !== 'undefined' && Promo.getCoupons && Promo.putCoupons) {
            const _abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
            _code = 'RETOUR-' + Array.from({ length: 6 }, () => _abc[Math.floor(Math.random() * _abc.length)]).join('');
            const _fin = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
            const _cpn = { id: 'c_retour_' + Math.random().toString(36).slice(2, 10), code: _code,
              name: 'Bon retour — ' + (u.firstName || u.email), type: 'percent', value: 10, minOrder: 0, maxUses: 1, usedCount: 0, usedBy: [],
              notCumulable: true, active: true, perCustomer: false, startDate: new Date().toISOString().slice(0, 10), endDate: _fin,
              createdAt: new Date().toISOString(), loyaltyGenerated: true, forUserId: u.id, retourInactivite: true };
            const _liste = Promo.getCoupons(); _liste.push(_cpn);
            if (await Promo.putCoupons(_liste, _cpn)) _cpnCree = _cpn; else _code = '';
          }
        } catch (e) { _code = ''; }
        const _nouv = (DB.getProducts ? DB.getProducts() : []).filter((p) => p && p.active !== false && /^https:\/\//.test(String(p.image || '')))
          .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 3);
        const _vitrine = _nouv.length ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;border-spacing:6px 0;margin:0 -6px 20px"><tr>'
          + _nouv.map((p) => { const nom = _en ? (p.nameEN || p.name) : p.name; const l = _base + '#product?id=' + encodeURIComponent(p.ref || p.id);
              return '<td width="33%" style="vertical-align:top;text-align:center"><a href="' + _x(l) + '" style="text-decoration:none"><img src="' + _x(p.image) + '" width="170" alt="' + _x(nom) + '" style="display:block;width:100%;max-width:170px;height:auto;border-radius:8px;border:0;margin:0 auto">'
                + '<div style="font-size:13px;color:#1C2541;margin-top:6px">' + _x(nom) + '</div></a></td>'; }).join('') + '</tr></table>' : '';
        const _btn = 'display:inline-block;background:#1C2541;color:#ffffff;padding:13px 28px;border-radius:999px;text-decoration:none;font-weight:600';
        const _codeBox = _code ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 20px"><tr><td align="center" style="background:#F6F1EA;border:2px dashed #1C2541;border-radius:10px;padding:16px">'
          + '<div style="font-family:Georgia,serif;font-size:30px;font-weight:700;color:#9B2335">10 %</div>'
          + '<div style="font-family:Consolas,monospace;font-size:20px;letter-spacing:3px;font-weight:700;color:#1C2541;margin-top:4px">' + _x(_code) + '</div>'
          + '<div style="font-size:12px;color:#6B7080;margin-top:6px">' + (_en ? 'Valid 30 days, once.' : 'Valable 30 jours, une fois.') + '</div></td></tr></table>' : '';
        const bodyHtml = _en
          ? '<p style="margin:0 0 4px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335">We miss you</p>'
            + '<h2 style="font-family:Georgia,serif;font-size:24px;color:#1C2541;margin:0 0 12px">' + _x(u.firstName || '') + (u.firstName ? ', ' : '') + 'a lot has changed since your last visit</h2>'
            + '<p style="color:#33384A;line-height:1.7;margin:0 0 18px">To welcome you back, here is <strong>10% off</strong> your next order.</p>'
            + _codeBox + _vitrine
            + '<p style="margin:0 0 14px"><a href="' + _x(_base) + '#shop" style="' + _btn + '">See the new arrivals</a></p>'
            + '<p style="font-size:12px;color:#6B7080;line-height:1.6;margin:0">Your account has been inactive for ' + (cfg.custDays - 30) + ' days and will be deactivated in 30 days. <a href="' + _x(_base) + '#login" style="color:#9B2335;font-weight:600">Signing in</a> is enough to keep it.</p>'
          : '<p style="margin:0 0 4px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335">Vous nous manquez</p>'
            + '<h2 style="font-family:Georgia,serif;font-size:24px;color:#1C2541;margin:0 0 12px">' + _x(u.firstName || '') + (u.firstName ? ', b' : 'B') + 'ien des choses ont changé depuis votre dernière visite</h2>'
            + '<p style="color:#33384A;line-height:1.7;margin:0 0 18px">Pour vous accueillir à nouveau, voici <strong>10 % de rabais</strong> sur votre prochaine commande.</p>'
            + _codeBox + _vitrine
            + '<p style="margin:0 0 14px"><a href="' + _x(_base) + '#shop" style="' + _btn + '">Voir les nouveautés</a></p>'
            + '<p style="font-size:12px;color:#6B7080;line-height:1.6;margin:0">Votre compte est inactif depuis ' + (cfg.custDays - 30) + ' jours et sera désactivé dans 30 jours. <a href="' + _x(_base) + '#login" style="color:#9B2335;font-weight:600">Vous connecter</a> suffit pour le garder.</p>';
        const _parti = await _send(u.email, (_en ? 'A gift to welcome you back — ' : 'Un cadeau pour votre retour — ') + brand, bodyHtml);
        if (_parti) {
          DB.updateUser(u.id, { reactToken: token, reactTokenSent: new Date().toISOString() });
        } else if (_cpnCree && typeof Promo !== 'undefined') {
          // Courriel non parti : le code n'a été vu par personne — il est désactivé, l'avertissement se refera.
          try { const _off = { ..._cpnCree, active: false }; await Promo.putCoupons(Promo.getCoupons().map((c) => c.id === _off.id ? _off : c), _off); } catch (e) {}
        }
      }
    }
  };
const CARRIERS = {
    'postes-canada': { name: 'Postes Canada', logo: '📮', prefix: 'PC',  trackUrl: 'https://www.canadapost-postescanada.ca/track-reperage/fr#/details/', trackingApi: 'canadapost' },
    'purolator':     { name: 'Purolator',     logo: '🟡', prefix: 'PUR', trackUrl: 'https://www.purolator.com/fr/shipping/tracker?pin=',                 trackingApi: 'purolator'  },
    'intelcom':      { name: 'Intelcom',      logo: '🟣', prefix: 'INT', trackUrl: 'https://intelcom.ca/fr/suivre-un-colis/?tracking-id=',              trackingApi: 'intelcom'   },
    'canpar':        { name: 'Canpar',         logo: '🟠', prefix: 'CAN', trackUrl: 'https://www.canpar.com/en/tracking.html?trackingNumber=',             trackingApi: 'canpar'     },
    'fedex':         { name: 'FedEx',          logo: '🟣', prefix: 'FDX', trackUrl: 'https://www.fedex.com/fedextrack/?trknbr=',                           trackingApi: 'fedex'      },
    'ups':           { name: 'UPS',            logo: '🟤', prefix: 'UPS', trackUrl: 'https://www.ups.com/track?loc=fr&tracknum=',                          trackingApi: 'ups'        },
  };
const _sendShippingEmail = async (orderId, force = false, essaiA = '') => {
    const o = DB.getOrderById(orderId);
    if (!o) return;
    // Anti-doublon : jamais plus d'un courriel « expédiée » par commande (même après
    // un changement de statut aller-retour). Le renvoi manuel explicite passe force=true.
    if (!force && !essaiA && o.shippingEmailSent) { console.info('[email] expédition déjà envoyée — ignoré'); return; }
    const email = essaiA || o.shipping?.email;
    if (!email) return;
    const nlCfg = (typeof Newsletter !== 'undefined' && Newsletter.getCfg) ? Newsletter.getCfg() : {};
    if (!nlCfg.apiKey) return;
    if (typeof Newsletter !== 'undefined' && !Newsletter.canSend('shipping')) return;
    const _fromEmail = nlCfg.fromEmailTransactional || nlCfg.fromEmail;
    const _fromName  = nlCfg.fromNameTransactional  || nlCfg.fromName || (localStorage.getItem('elg_brand_name')||'SANDRIZA');
    const from = `${_fromName} <${_fromEmail}>`;
    const carrier = CARRIERS[o.carrier||'postes-canada'];
    const trackUrl = o.trackingNumber && carrier?.trackUrl ? `${carrier.trackUrl}${o.trackingNumber}` : null;
    /* (2026-11-26, revue des courriels) RÉÉCRIT selon la charte : la PHOTO de chaque pièce, un surtitre, un titre
       « en route », le suivi dans un encadré sobre avec UN bouton bleu nuit, l'adresse, une ligne d'aperçu. Plus
       d'émoji, plus des anciennes couleurs (#1a1a2e / #d4b896), noms échappés. */
    const _x = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const _shipItem = (it, useEN) => {
      const q = it.quantity || it.qty || 1;
      const p = DB.getProductById(it.productId) || {};
      const img = String(it.image || p.image || '').replace(/^http:/, 'https:');
      const nom = (useEN && (it.nameEN || p.nameEN)) || it.name || p.name || '';
      const det = [it.size, it.color].filter(Boolean).join(' · ') + (q > 1 ? ' · ' + (useEN ? 'Qty ' : 'Qté ') + q : '');
      return '<tr><td width="76" style="padding:10px 14px 10px 0;vertical-align:top">'
        + (/^https:\/\//.test(img) ? '<img src="' + _x(img) + '" width="64" alt="" style="display:block;width:64px;height:auto;border-radius:8px;border:0">' : '')
        + '</td><td style="padding:10px 0;vertical-align:top;font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#33384A"><strong style="color:#1C2541">' + _x(nom) + '</strong>'
        + (det ? '<div style="font-size:12px;color:#6B7080;margin-top:3px">' + _x(det) + '</div>' : '') + '</td></tr>';
    };
    const _arts = (useEN) => (o.items || []).map((it) => _shipItem(it, useEN)).join('');
    const _lctx = (typeof Newsletter!=='undefined' && Newsletter.orderLangCtx) ? Newsletter.orderLangCtx(o) : { single:false, lang:o.browserLang||'fr' };
    const _btnS = 'display:inline-block;background:#1C2541;color:#ffffff;padding:13px 32px;border-radius:999px;text-decoration:none;font-weight:600;font-size:14px';
    // ⚠ SANS NUMÉRO DE SUIVI (expédier sans numéro est un choix assumé : main propre, transporteur local), on ne montre
    // pas un encadré vide : on dit simplement que le colis est parti, et comment nous joindre.
    const _suivi = (useEN) => o.trackingNumber
      ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;border-collapse:separate"><tr>'
        + '<td style="background-color:#F8F6F3;border-radius:12px;padding:18px 20px;text-align:center;font-family:Arial,Helvetica,sans-serif">'
        + '<div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#6B7080">' + (useEN ? 'Tracking number' : 'Numéro de suivi') + (carrier?.name ? ' · ' + _x(carrier.name) : '') + '</div>'
        + '<div style="font-size:20px;font-weight:700;color:#1C2541;letter-spacing:1px;margin:6px 0 0;font-family:Consolas,Menlo,monospace">' + _x(o.trackingNumber) + '</div>'
        + (trackUrl ? '<div style="margin-top:16px"><a href="' + _x(trackUrl) + '" style="' + _btnS + '">' + (useEN ? 'Track my parcel' : 'Suivre mon colis') + '</a></div>' : '')
        + '</td></tr></table>'
      : '<p style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#4A4F5C;line-height:1.7;margin:0 0 22px;text-align:center">'
        + (useEN ? 'This shipment has no tracking number. Write to us at any time and we will tell you where it is.'
                 : 'Cet envoi n’a pas de numéro de suivi. Écrivez-nous à tout moment : nous vous dirons où il en est.') + '</p>';
    const _adr = _x(((o.shipping?.firstName || '') + ' ' + (o.shipping?.lastName || '')).trim()) + '<br>' + _x(o.shipping?.address?.street || '') + '<br>'
      + _x(((o.shipping?.address?.city || '') + ' ' + (o.shipping?.address?.province || '') + ' ' + (o.shipping?.address?.postalCode || '')).trim());
    const _contact = (Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/') + '#contact';
    const _corps = (useEN) => '<p style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335;margin:0 0 6px">'
        + (useEN ? 'Shipped · Order ' : 'Expédiée · Commande ') + _x(o.orderNumber) + '</p>'
      + '<h2 style="font-family:Georgia,\'Times New Roman\',serif;font-size:24px;color:#1C2541;margin:0 0 10px;font-weight:600">' + (useEN ? 'Your order is on its way' : 'Votre commande est en route') + '</h2>'
      + '<p style="font-family:Arial,Helvetica,sans-serif;color:#4A4F5C;font-size:15px;line-height:1.7;margin:0 0 22px">'
        + (o.shipping?.firstName ? (useEN ? 'Hello ' : 'Bonjour ') + '<strong>' + _x(o.shipping.firstName) + '</strong>, ' : '')
        + (useEN ? 'your pieces have left our hands, carefully wrapped. Here is how to follow them.' : 'vos pièces ont quitté nos mains, soigneusement emballées. Voici comment les suivre.') + '</p>'
      + _suivi(useEN)
      + (_arts(useEN) ? '<div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#6B7080;margin:0 0 4px">' + (useEN ? 'In this parcel' : 'Dans ce colis') + '</div>'
        + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;border-top:1px solid #EFE8DD;border-bottom:1px solid #EFE8DD;margin:0 0 22px">' + _arts(useEN) + '</table>' : '')
      + '<div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#6B7080;margin:0 0 6px">' + (useEN ? 'Shipping to' : 'Livraison à') + '</div>'
      + '<p style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#555555;margin:0 0 22px;line-height:1.7">' + _adr + '</p>'
      + '<p style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#6B7080;line-height:1.7;margin:0">'
        + (useEN ? 'A question about your delivery? ' : 'Une question sur votre livraison ? ')
        + '<a href="' + _x(_contact) + '" style="color:#1C2541;font-weight:600;text-decoration:underline">' + (useEN ? 'Write to us' : 'Écrivez-nous') + '</a>.</p>';
    const _frShipBody = _corps(false), _enShipBody = _corps(true);
    const _biBody = (typeof Newsletter !== 'undefined' && Newsletter.emailBodyFor) ? Newsletter.emailBodyFor(_frShipBody, _enShipBody, _lctx) : _frShipBody;
    const _enL = (_lctx && _lctx.lang === 'en');
    const _apercu = o.trackingNumber
      ? (_enL ? 'Tracking ' + o.trackingNumber + (carrier?.name ? ' with ' + carrier.name : '') + ': follow your parcel to your door.' : 'Suivi ' + o.trackingNumber + (carrier?.name ? ' chez ' + carrier.name : '') + ' : suivez votre colis jusqu’à votre porte.')
      : (_enL ? 'Your parcel has left: here is what is inside.' : 'Votre colis est parti : voici ce qu’il contient.');
    const html = (typeof Newsletter !== 'undefined' && Newsletter._wrap) ? Newsletter._wrap(_biBody, null, 'shipping', { apercu: _apercu, lang: _lctx.lang }) : _biBody;
    try {
      const _shipSubject = (typeof Newsletter !== 'undefined' && Newsletter.emailSubjectFor)
        ? Newsletter.emailSubjectFor(`Votre commande ${o.orderNumber} est en route`, `Your order ${o.orderNumber} is on its way`, _lctx)
        : `Votre commande ${o.orderNumber} est en route`;
      await Newsletter.apiSend(email, (essaiA ? '[Exemple] ' : '') + _shipSubject, html, from);
      if (essaiA) return true;
      DB.updateOrder(orderId, { shippingEmailSent: true });
    } catch(e) { console.warn('Shipping email failed:', e); }
  };
let _impotYear = new Date().getFullYear();
const _impotOrders = () =>
    DB.getOrders().filter(o => new Date(o.createdAt).getFullYear() === _impotYear && o.status !== 'cancelled');
const _PRINT_CSS = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; color: #111; background: #fff; line-height: 1.45; padding: 6mm 0; }
    @page { margin: 14mm 12mm; size: letter portrait; }
    .page { max-width: 185mm; margin: 0 auto; }
    .doc-header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3pt solid #111; padding-bottom: 4.5mm; margin-bottom: 5mm; gap: 5mm; }
    .biz-name { font-size: 18pt; font-weight: 900; letter-spacing: -0.03em; line-height: 1; }
    .biz-meta { font-size: 8.5pt; color: #555; margin-top: 2mm; line-height: 1.65; }
    .doc-ids { text-align: right; font-size: 8.5pt; color: #555; line-height: 1.75; }
    .doc-ids strong { font-family: 'Courier New', monospace; color: #111; }
    .doc-title-block { text-align: center; margin-bottom: 5mm; }
    .doc-agency { font-size: 7.5pt; color: #888; text-transform: uppercase; letter-spacing: 0.08em; }
    .doc-title { font-size: 15pt; font-weight: 900; margin: 1mm 0; line-height: 1.2; }
    .doc-period { font-size: 9pt; color: #555; }
    .info-box { border: 1pt solid #bbb; background: #f7f7f7; padding: 2.5mm 3.5mm; margin-bottom: 4.5mm; display: grid; grid-template-columns: 1fr 1fr; gap: 1.5mm 8mm; }
    .info-row { display: flex; align-items: baseline; gap: 2mm; font-size: 8.5pt; }
    .info-lbl { color: #666; min-width: 36mm; flex-shrink: 0; }
    .info-val { font-weight: 700; font-family: 'Courier New', Courier, monospace; }
    .sh { background: #111; color: #fff; padding: 2mm 4mm; font-size: 9pt; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; margin-top: 5mm; }
    .sh-sub { font-size: 7.5pt; color: #777; padding: 1.5mm 4mm; background: #f0f0f0; border: 1pt solid #d0d0d0; border-top: none; }
    .dr { display: flex; align-items: baseline; padding: 1.4mm 4mm; border-bottom: 0.5pt solid #e5e5e5; font-size: 9.5pt; }
    .dr:last-child { border-bottom: none; }
    .dr.sub { background: #f4f4f4; font-weight: 700; border-top: 1pt solid #bbb; border-bottom: 1pt solid #bbb; }
    .dr.remit { background: #111; color: #fff; font-weight: 700; font-size: 11pt; padding: 2.5mm 4mm; margin-top: 2mm; }
    .dr.muted { color: #aaa; font-style: italic; }
    .dr.warn { background: #fff9e6; }
    .ln { font-family: 'Courier New', Courier, monospace; font-size: 8pt; color: #999; min-width: 14mm; flex-shrink: 0; font-weight: 700; }
    .dl { flex: 1; padding-right: 2mm; }
    .dn { font-size: 7.5pt; color: #888; display: block; margin-top: 0.3mm; }
    .da { font-family: 'Courier New', Courier, monospace; font-weight: 700; min-width: 28mm; text-align: right; font-size: 10pt; }
    .da.blank { color: #ccc; font-weight: 400; border-bottom: 1pt solid #ddd; display: inline-block; min-width: 28mm; text-align: right; }
    .cols2 { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin-top: 5mm; }
    .attest { border: 1.5pt solid #555; padding: 4mm; margin-top: 8mm; }
    .attest-title { font-weight: 700; font-size: 9.5pt; margin-bottom: 2mm; }
    .attest-text { font-size: 8.5pt; color: #444; margin-bottom: 5mm; line-height: 1.55; }
    .sig-grid { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 6mm; }
    .sig-lbl { font-size: 7.5pt; color: #777; }
    .sig-line { border-bottom: 1pt solid #333; height: 9mm; margin-top: 1mm; }
    .doc-footer { margin-top: 8mm; padding-top: 3mm; border-top: 1pt solid #ccc; font-size: 7.5pt; color: #999; line-height: 1.5; }
    .gen-tag { text-align: right; font-size: 6.5pt; color: #ccc; margin-top: 1.5mm; }
    .alert { background: #fff8e1; border: 1pt solid #f0ad00; padding: 2.5mm 4mm; margin: 3mm 0; font-size: 8.5pt; }
    .note { background: #e8f4fd; border: 1pt solid #90caf9; padding: 2.5mm 4mm; margin: 3mm 0; font-size: 8.5pt; color: #1565c0; }
    table.ledger { width: 100%; border-collapse: collapse; font-size: 8.5pt; }
    table.ledger thead tr { background: #111; color: #fff; }
    table.ledger th, table.ledger td { padding: 1.4mm 2.5mm; }
    table.ledger th { font-weight: 700; }
    table.ledger td.n { font-family: 'Courier New', monospace; text-align: right; }
    table.ledger tr.foot { background: #111; color: #fff; font-weight: 700; font-size: 9.5pt; }
    table.ledger tr.cat { background: #eee; font-weight: 700; font-size: 8pt; text-transform: uppercase; letter-spacing: 0.03em; }
    table.ledger tr.catfoot { background: #ddd; font-weight: 700; }
    @media print { body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } .no-print { display: none !important; } }
  `;
const _getBizProfile = () => {
    const g = k => localStorage.getItem(`elg_biz_${k}`) || '';
    return { name: g('name'), neq: g('neq'), tpsNo: g('tps_no'), tvqNo: g('tvq_no'), caNo: g('ca_no'),
             address: g('address'), city: g('city'), postal: g('postal'),
             type: g('type') || 'autonome', sinBn: g('sin_bn'), phone: g('phone'), email: g('email') };
  };
const _printDoc = (type, quarterOrOpts) => {
    // Support both _printDoc('tps-trim', 2) and _printDoc('t2125', {preview:true})
    let quarter = 0, preview = false;
    if (typeof quarterOrOpts === 'number') { quarter = quarterOrOpts; }
    else if (quarterOrOpts && typeof quarterOrOpts === 'object') {
      quarter = quarterOrOpts.quarter ?? 0;
      preview = quarterOrOpts.preview === true;
    }

    const biz  = _getBizProfile();
    const orders = _impotOrders();
    const sq   = (typeof Payments !== 'undefined') ? Payments.getSquareSummary(_impotYear) : null;
    const fmtP = n => new Intl.NumberFormat('fr-CA',{minimumFractionDigits:2,maximumFractionDigits:2}).format(parseFloat(n)||0) + ' $';
    // Dépenses saisies (section Dépenses) regroupées par ligne fiscale, pour remplir T2125/TP-80.
    const expByLine = (typeof Expenses !== 'undefined') ? Expenses.sumByTaxLine(_impotYear) : {};
    const expLineLabel = {};
    if (typeof Expenses !== 'undefined') Expenses.CATS.forEach(c => { if (!expLineLabel[c.line]) expLineLabel[c.line] = c.label; });
    /* D'où vient le montant d'une ligne (2026-10-02) : la part d'affaires du
       registre des déplacements (9281) et les 50 % des repas (8523) se DISENT sur
       le formulaire — un montant réduit sans explication se lirait comme une erreur. */
    const _dnLigne = (l, base) => {
      if (l === '8523') return base + ' · comptés à 50 % (règle fiscale des repas et frais de représentation)';
      if (l === '9281' && typeof Vehicules !== 'undefined' && typeof Expenses !== 'undefined') {
        const b = Vehicules.bilanCoeur(_impotYear, Expenses.getExpenses());
        const pc = (x) => (Math.round(x * 1000) / 10).toLocaleString('fr-CA') + ' %';
        if (!b.vehicules.length) return base + ' · ⚠ aucun véhicule au registre : dépenses comptées en entier';
        return base + ' · part d’affaires du registre des déplacements, intérêts et location d’une voiture de tourisme plafonnés (tableaux B et C)'
          + (b.total.part != null ? ' : ' + pc(b.total.part) + ' (' + b.total.kmAffaires.toLocaleString('fr-CA') + ' km d’affaires sur ' + b.total.kmTotal.toLocaleString('fr-CA') + ' km)' : '')
          + (b.complet ? '' : ' · ⚠ registre incomplet — voir Véhicules et déplacements');
      }
      return base;
    };
    /* La DPA des véhicules (2026-10-02) : ligne 9936 (DPA), perte finale (une
       dépense, ligne 9270) et récupération (un revenu, ligne 8230). Calculée par
       le registre (Vehicules.dpaCoeur), part d'affaires appliquée. */
    const _vehFisc = (() => {
      try {
        if (typeof Vehicules === 'undefined' || typeof Expenses === 'undefined') return { dpa: 0, perte: 0, recup: 0, aConfirmer: false };
        const b = Vehicules.bilanCoeur(_impotYear, Expenses.getExpenses());
        return { dpa: b.total.dpaDeductible || 0, perte: b.total.perteFinale || 0, recup: b.total.recuperation || 0,
          aConfirmer: b.vehicules.some(l => l.manque.indexOf('dpa-plafond') >= 0 || l.manque.indexOf('dpa-cout') >= 0) };
      } catch (e) { return { dpa: 0, perte: 0, recup: 0, aConfirmer: false }; }
    })();
    const _vehDep = _vehFisc.dpa + _vehFisc.perte;
    const _vehLignes = (ref) => (_vehFisc.dpa ? `<div class="dr"><span class="ln">${ref ? 'réf. 9936' : '9936'}</span><div class="dl">Déduction pour amortissement (DPA) — véhicules<span class="dn">Registre des déplacements · catégories 10 / 10.1 / 54, part d’affaires appliquée${_vehFisc.aConfirmer ? ' · ⚠ coût ou plafond à confirmer (Véhicules et déplacements)' : ''}</span></div><span class="da">${fmtP(_vehFisc.dpa)}</span></div>` : '')
      + (_vehFisc.perte ? `<div class="dr"><span class="ln">${ref ? 'réf. 9270' : '9270'}</span><div class="dl">Perte finale — véhicule vendu<span class="dn">FNACC restante après la vente · à valider avec votre comptable</span></div><span class="da">${fmtP(_vehFisc.perte)}</span></div>` : '')
      + (_vehFisc.recup ? `<div class="dr warn"><span class="ln">${ref ? 'réf. 8230' : '8230'}</span><div class="dl">Récupération de DPA — véhicule vendu (un REVENU)<span class="dn">Prix de vente au-delà de la FNACC · ajoutée au revenu net ci-dessous</span></div><span class="da">${fmtP(_vehFisc.recup)}</span></div>` : '');
    const expPurchases = expByLine['8320'] || 0;                        // → Partie 3D (achats, ligne 8320)
    /* (2026-10-25, audit F1) LES REMBOURSEMENTS DE L'EXERCICE : le récapitulatif TPS/TVQ, le T2125 et le TP-80-V
       ne lisaient que les commandes — plus de taxes et de revenus que la fenêtre native (`_impotDonnees`) et que
       les remises trimestrielles. Même règle qu'elles : sous-total et taxes des remboursements déduits, au mois
       du remboursement. */
    const _rembAn = _impotRemb(_impotYear);
    const _rSub = _rembAn.reduce((n, r) => n + (r.subtotal || 0), 0);
    /* (2026-10-25, audit F1) L'INVENTAIRE EST CELUI DU JOUR. Le système ne garde pas d'instantané au 31 décembre :
       imprimé en octobre 2026 pour l'exercice 2025, le « bilan au 31 décembre 2025 » montrait le stock d'octobre
       2026 — et le T2125 de 2025 le reprenait. On titre donc à la date réelle et on le DIT, sauf le 31 décembre
       même de l'exercice. */
    const _auj = new Date();
    const _invAuFin = _auj.getFullYear() === _impotYear && _auj.getMonth() === 11 && _auj.getDate() === 31;
    const _invDateLib = _invAuFin ? `31 décembre ${_impotYear}` : _auj.toLocaleDateString('fr-CA', { day: 'numeric', month: 'long', year: 'numeric' });
    const _invAvert = _invAuFin ? '' : `⚠ Stock du ${_invDateLib}, PAS un inventaire au 31 décembre ${_impotYear} : pour l’exercice ${_impotYear}, inscrivez la valeur de votre compte d’inventaire fait au 31 décembre.`;
    /* ⚠ 9945 (bureau à domicile) N'EST PAS une dépense de la partie 4 : elle se
       déduit APRÈS le revenu net et ne peut ni créer ni augmenter une perte
       (ARC T4002 ; même règle au TP-80). Révision des catégories, 2026-10-02. */
    const expP4Lines   = Object.keys(expByLine).filter(l => l !== '8320' && l !== '9945').sort();  // → Partie 4 (dépenses)
    const expDomicile  = expByLine['9945'] || 0;
    const expP4Sum     = expP4Lines.reduce((s, l) => s + expByLine[l], 0);
    const genDate = new Date().toLocaleDateString('fr-CA',{year:'numeric',month:'long',day:'numeric'});
    const qMonths  = [[0,1,2],[3,4,5],[6,7,8],[9,10,11]];
    const qShort   = ['Janvier–Mars','Avril–Juin','Juillet–Septembre','Octobre–Décembre'];
    const qPer     = [
      `1<sup>er</sup> janvier au 31 mars ${_impotYear}`,
      `1<sup>er</sup> avril au 30 juin ${_impotYear}`,
      `1<sup>er</sup> juillet au 30 septembre ${_impotYear}`,
      `1<sup>er</sup> octobre au 31 décembre ${_impotYear}`,
    ];
    const qDue = [`15 avril ${_impotYear}`,`15 juillet ${_impotYear}`,`15 octobre ${_impotYear}`,`15 janvier ${_impotYear+1}`];

    const header = `
      <div class="doc-header">
        <div>
          <div class="biz-name">${biz.name||'Mon Entreprise'}</div>
          ${(biz.address||biz.city) ? `<div class="biz-meta">${[biz.address,(biz.city?biz.city+' '+biz.postal:'').trim()].filter(Boolean).join('<br>')}${biz.phone?'<br>Tél. : '+biz.phone:''}${biz.email?'<br>'+biz.email:''}</div>` : ''}
        </div>
        <div class="doc-ids">
          ${biz.neq  ? `NEQ : <strong>${biz.neq}</strong><br>`:''}
          ${biz.sinBn? `NE (ARC) : <strong>${biz.sinBn}</strong><br>`:''}
          ${biz.tpsNo? `TPS# : <strong>${biz.tpsNo}</strong><br>`:''}
          ${biz.tvqNo? `TVQ# : <strong>${biz.tvqNo}</strong>`:''}
        </div>
      </div>`;

    const wrap = (title, body) => {
      const previewToolbar = preview ? `
<div class="preview-toolbar" style="position:fixed;top:0;left:0;right:0;z-index:9999;background:#1a1a2e;color:#fff;display:flex;align-items:center;gap:1rem;padding:0.75rem 1.5rem;box-shadow:0 2px 8px rgba(0,0,0,0.4);font-family:sans-serif;font-size:0.9rem">
  <span style="flex:1;font-weight:600">📄 Aperçu — ${title}</span>
  <button onclick="window.print()" style="background:#c9a96e;color:#1a1a2e;border:none;padding:0.5rem 1.2rem;border-radius:6px;cursor:pointer;font-weight:600;font-size:0.9rem">🖨 Imprimer</button>
  <button onclick="window.close()" style="background:rgba(255,255,255,0.15);color:#fff;border:none;padding:0.5rem 1rem;border-radius:6px;cursor:pointer;font-size:0.9rem">✕ Fermer</button>
</div>
<div style="height:56px"></div>` : '';
      const autoprint = preview ? '' : `<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),700));<\/script>`;
      const printHideToolbar = preview ? `<style>@media print{.preview-toolbar,.preview-toolbar+div{display:none!important}}</style>` : '';
      return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><title>${title}</title>
<style>${_PRINT_CSS}</style>${printHideToolbar}</head>
<body>${previewToolbar}<div class="page">
${body}
<div class="doc-footer">
  <strong>AVERTISSEMENT :</strong> Document généré à partir des données de vente ${localStorage.getItem('elg_brand_name')||'SANDRIZA'} à titre informatif. Les montants présentés doivent être validés par un comptable agréé (CPA). Pour vos déclarations officielles, utilisez les formulaires de l'ARC (canada.ca) et de Revenu Québec (revenuquebec.ca). Les lignes en blanc doivent être complétées avec vos pièces justificatives originales.
  <div class="gen-tag">Généré le ${genDate} · Exercice fiscal ${_impotYear} · ${localStorage.getItem('elg_brand_name')||'SANDRIZA'} Administration</div>
</div>
</div>${autoprint}
</body></html>`;
    };

    const attest = `
      <div class="attest">
        <div class="attest-title">Attestation</div>
        <div class="attest-text">Je certifie que les renseignements fournis dans ce document sont exacts et complets, et reflètent fidèlement les données comptables de mon entreprise pour la période indiquée.</div>
        <div class="sig-grid">
          <div><div class="sig-lbl">Signature du déclarant</div><div class="sig-line"></div><div class="sig-lbl" style="margin-top:0.5mm">${biz.name||''}</div></div>
          <div><div class="sig-lbl">Titre / Qualité</div><div class="sig-line"></div></div>
          <div><div class="sig-lbl">Date de signature</div><div class="sig-line"></div></div>
        </div>
      </div>`;

    let html = '';

    if (type === 'tps-trim') {
      const qi = quarter || 0;
      const { qo, qr, net, tps, tvq, cti, rti, tpsNette, tvqNette, totalNet } = _remiseTrimCalcul(_impotYear, qi);
      html = wrap(`TPS/TVQ — T${qi+1} ${_impotYear} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Agence du revenu du Canada · Revenu Québec</div>
          <div class="doc-title">Remise TPS/TVQ — T${qi+1} — ${qShort[qi]}</div>
          <div class="doc-period">Période : ${qPer[qi]} &nbsp;·&nbsp; Échéance : <strong>${qDue[qi]}</strong></div>
        </div>
        <div class="info-box">
          <div class="info-row"><span class="info-lbl">Formulaires :</span><span class="info-val">GST34 (ARC) · FPZ-500-V (Revenu Qc)</span></div>
          <div class="info-row"><span class="info-lbl">Fréquence de remise :</span><span class="info-val">Trimestrielle</span></div>
          <div class="info-row"><span class="info-lbl">Commandes traitées :</span><span class="info-val">${qo.length} commande(s)${qr.length ? ` · ${qr.length} remboursement(s) déduit(s)` : ''}</span></div>
          <div class="info-row"><span class="info-lbl">Exercice fiscal :</span><span class="info-val">1er janv. au 31 déc. ${_impotYear}</span></div>
        </div>
        <div class="sh">Section A — Taxe sur les produits et services (TPS) · GST34</div>
        <div class="sh-sub">Agence du revenu du Canada (ARC) · Taux TPS : 5 %</div>
        <div class="dr"><span class="ln">Lg 101</span><div class="dl">Total des ventes et autres revenus taxables (hors taxes)<span class="dn">Ventes nettes après remises, coupons et remboursements</span></div><span class="da">${fmtP(net)}</span></div>
        <div class="dr"><span class="ln">Lg 103</span><div class="dl">TPS / TVH perçue<span class="dn">5 % × ventes nettes taxables</span></div><span class="da">${fmtP(tps)}</span></div>
        <div class="dr"><span class="ln">Lg 106</span><div class="dl">Crédits de taxe sur les intrants (CTI)<span class="dn">TPS payée sur les dépenses du trimestre (section Dépenses)</span></div><span class="da">${fmtP(cti)}</span></div>
        <div class="dr sub"><span class="ln">Lg 109</span><div class="dl">TAXE NETTE (Lg 103 − Lg 106)</div><span class="da">${fmtP(tpsNette)}</span></div>
        <div class="sh" style="margin-top:5mm">Section B — Taxe de vente du Québec (TVQ) · FPZ-500-V</div>
        <div class="sh-sub">Revenu Québec · Taux TVQ : 9,975 %</div>
        <div class="dr"><span class="ln">Lg 201</span><div class="dl">Total des ventes et autres revenus taxables (hors taxes)<span class="dn">Même base que la ligne 101 TPS</span></div><span class="da">${fmtP(net)}</span></div>
        <div class="dr"><span class="ln">Lg 203</span><div class="dl">TVQ perçue<span class="dn">9,975 % × ventes nettes taxables</span></div><span class="da">${fmtP(tvq)}</span></div>
        <div class="dr"><span class="ln">Lg 206</span><div class="dl">Remboursements de la taxe sur les intrants (RTI)<span class="dn">TVQ payée sur les dépenses du trimestre (section Dépenses)</span></div><span class="da">${fmtP(rti)}</span></div>
        <div class="dr sub"><span class="ln">Lg 209</span><div class="dl">TAXE NETTE (Lg 203 − Lg 206)</div><span class="da">${fmtP(tvqNette)}</span></div>
        <div class="dr remit" style="margin-top:5mm"><span class="ln" style="color:#fff">TOTAL</span><div class="dl">${totalNet < 0 ? 'REMBOURSEMENT À RECEVOIR (TPS nette + TVQ nette)' : 'MONTANT TOTAL DU PAIEMENT (TPS nette + TVQ nette)'}</div><span class="da" style="font-size:12pt">${fmtP(totalNet)}</span></div>
        <div class="note" style="margin-top:3mm">📌 Les lignes 106 (CTI) et 206 (RTI) reprennent la TPS et la TVQ inscrites sur les dépenses du trimestre. Une dépense sans ses taxes saisies n'y figure pas : vérifiez la section Dépenses avant de soumettre le formulaire officiel.</div>
        ${attest}`);
    }

    else if (type === 'tps-annuel') {
      const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];
      const mon = MONTHS.map((m,i) => {
        const mo = orders.filter(o=>new Date(o.createdAt).getMonth()===i);
        const mr = _rembAn.filter(r=>new Date(r.createdAt).getMonth()===i);
        return {m, n:mo.length, nr:mr.length,
          net:mo.reduce((s,o)=>s+Compta.venteNetteDe(o),0) - mr.reduce((s,r)=>s+(r.subtotal||0),0),
          tps:mo.reduce((s,o)=>s+Tax.gstHst(o),0) - mr.reduce((s,r)=>s+Tax.gstHst(r),0),
          tvq:mo.reduce((s,o)=>s+Tax.qst(o),0) - mr.reduce((s,r)=>s+Tax.qst(r),0)};
      });
      const qt = qMonths.map((months,qi)=>{
        const qm=mon.filter((_,i)=>months.includes(i));
        return {qi,n:qm.reduce((s,m)=>s+m.n,0),net:qm.reduce((s,m)=>s+m.net,0),tps:qm.reduce((s,m)=>s+m.tps,0),tvq:qm.reduce((s,m)=>s+m.tvq,0)};
      });
      const totNet=mon.reduce((s,m)=>s+m.net,0), totTps=mon.reduce((s,m)=>s+m.tps,0), totTvq=mon.reduce((s,m)=>s+m.tvq,0);
      const ths = (t) => `style="padding:2mm 2.5mm;text-align:${t||'left'};font-weight:700"`;
      const tds = (t,c) => `style="padding:1.4mm 2.5mm;text-align:${t||'left'}${c?';color:'+c:''};font-family:'Courier New'"`;
      html = wrap(`Récapitulatif TPS/TVQ — ${_impotYear} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Agence du revenu du Canada · Revenu Québec</div>
          <div class="doc-title">Récapitulatif annuel TPS/TVQ — ${_impotYear}</div>
          <div class="doc-period">Exercice : 1<sup>er</sup> janvier au 31 décembre ${_impotYear} · ${orders.length} commande(s)${_rembAn.length ? ` · ${_rembAn.length} remboursement(s) déduit(s)` : ''}</div>
        </div>
        <div class="sh">Résumé trimestriel</div>
        <table class="ledger">
          <thead><tr><th>Trimestre</th><th>Période</th><th ${ths('right')}>Ventes nettes</th><th ${ths('right')}>TPS (5 %)</th><th ${ths('right')}>TVQ (9,975 %)</th><th ${ths('right')}>Total taxes</th></tr></thead>
          <tbody>
            ${qt.map(q=>`<tr><td style="padding:1.4mm 2.5mm;font-weight:700">T${q.qi+1}</td><td style="padding:1.4mm 2.5mm;font-size:8.5pt">${qShort[q.qi]}</td><td ${tds('right')}>${fmtP(q.net)}</td><td ${tds('right')}>${fmtP(q.tps)}</td><td ${tds('right')}>${fmtP(q.tvq)}</td><td ${tds('right')} style="font-weight:700;padding:1.4mm 2.5mm;font-family:'Courier New'">${fmtP(q.tps+q.tvq)}</td></tr>`).join('')}
            <tr class="foot"><td colspan="2" style="padding:2mm 2.5mm">Total ${_impotYear}</td><td class="n">${fmtP(totNet)}</td><td class="n">${fmtP(totTps)}</td><td class="n">${fmtP(totTvq)}</td><td class="n">${fmtP(totTps+totTvq)}</td></tr>
          </tbody>
        </table>
        <div class="sh" style="margin-top:5mm">Détail mensuel</div>
        <table class="ledger">
          <thead><tr><th>#</th><th>Mois</th><th ${ths('right')}>Ventes nettes</th><th ${ths('right')}>TPS</th><th ${ths('right')}>TVQ</th><th ${ths('right')}>Total taxes</th><th ${ths('center')}>Cmdtes</th></tr></thead>
          <tbody>
            ${mon.map((m,i)=>`<tr style="${i%2===0?'':'background:#f8f8f8'}${m.n===0?';color:#ccc':''}"><td style="padding:1.4mm 2.5mm;font-family:'Courier New';font-size:8pt">${('0'+(i+1)).slice(-2)}</td><td style="padding:1.4mm 2.5mm">${m.m}</td><td class="n">${(m.n||m.nr)?fmtP(m.net):'—'}</td><td class="n">${(m.n||m.nr)?fmtP(m.tps):'—'}</td><td class="n">${(m.n||m.nr)?fmtP(m.tvq):'—'}</td><td class="n" style="font-weight:${(m.n||m.nr)?700:400}">${(m.n||m.nr)?fmtP(m.tps+m.tvq):'—'}</td><td style="text-align:center;padding:1.4mm 2.5mm">${m.n||'—'}</td></tr>`).join('')}
            <tr class="foot"><td colspan="2" style="padding:2mm 2.5mm">Total ${orders.length} commandes</td><td class="n">${fmtP(totNet)}</td><td class="n">${fmtP(totTps)}</td><td class="n">${fmtP(totTvq)}</td><td class="n">${fmtP(totTps+totTvq)}</td><td></td></tr>
          </tbody>
        </table>
        ${attest}`);
    }

    else if (type === 't2125') {
      const gross = orders.reduce((s,o)=>s+(o.subtotal||0),0);
      const disc  = orders.reduce((s,o)=>s+Compta.rabaisDe(o),0);
      const ship  = orders.reduce((s,o)=>s+(o.shippingCost||0),0);
      const total = gross - disc - _rSub + ship;
      const sqF   = sq ? sq.fees : 0;
      const invV  = DB.getProducts().reduce((s,p)=>s+_stockTotal(p)*(p.price||0),0);
      html = wrap(`T2125 — ${_impotYear} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Gouvernement du Canada · Agence du revenu du Canada (ARC)</div>
          <div class="doc-title">T2125 — État des résultats des activités d'une entreprise</div>
          <div class="doc-period">Exercice : 1<sup>er</sup> janvier au 31 décembre ${_impotYear}</div>
        </div>
        <div class="info-box">
          <div class="info-row"><span class="info-lbl">Nom de l'entreprise :</span><span class="info-val">${biz.name||'—'}</span></div>
          <div class="info-row"><span class="info-lbl">Numéro d'entreprise (NE) :</span><span class="info-val">${biz.sinBn||'Non inscrit'}</span></div>
          <div class="info-row"><span class="info-lbl">Code SCIAN principal :</span><span class="info-val">454110 — Commerce de détail en ligne</span></div>
          <div class="info-row"><span class="info-lbl">Province d'exploitation :</span><span class="info-val">Québec (QC)</span></div>
        </div>
        ${/* (2026-10-25, audit F1) NUMÉROS DU FORMULAIRE T2125 (version 2025, vérifiés sur t2125-25e.pdf) : 8290 est
             « provisions déduites l'an dernier », pas les rabais ni l'expédition ; 8450 « autres coûts », pas l'inventaire
             de clôture (8500) ; 8519 le bénéfice brut, pas le coût des marchandises vendues (8518). */ ''}
        <div class="sh">Partie 3C — Revenus d'entreprise (lignes 8000–8299)</div>
        <div class="dr"><span class="ln">—</span><div class="dl">Ventes brutes de marchandises<span class="dn">Total brut des commandes avant remises</span></div><span class="da">${fmtP(gross)}</span></div>
        <div class="dr muted"><span class="ln">—</span><div class="dl">Moins : rabais accordés<span class="dn">Coupons de réduction et remises appliquées</span></div><span class="da">(${fmtP(disc)})</span></div>
        <div class="dr muted"><span class="ln">—</span><div class="dl">Moins : retours et remboursements<span class="dn">${_rembAn.length} remboursement(s) de l’exercice · sous-total hors taxes</span></div><span class="da">(${fmtP(_rSub)})</span></div>
        <div class="dr"><span class="ln">—</span><div class="dl">Frais d'expédition facturés aux clients</div><span class="da">${fmtP(ship)}</span></div>
        <div class="dr"><span class="ln">8000</span><div class="dl">Ventes brutes rajustées<span class="dn">Ventes − rabais − retours + expédition facturée</span></div><span class="da">${fmtP(total)}</span></div>
        <div class="dr sub"><span class="ln">8299</span><div class="dl">REVENU BRUT D'ENTREPRISE${_vehFisc.recup ? ' (8000 + autres revenus 8230)' : ''}</div><span class="da">${fmtP(total + _vehFisc.recup)}</span></div>
        <div class="sh" style="margin-top:5mm">Partie 3D — Coût des marchandises vendues et bénéfice brut (lignes 8300–8519)</div>
        <div class="sh-sub">Nécessite votre comptabilité d'inventaire — à compléter avec vos factures fournisseurs</div>
        <div class="dr muted"><span class="ln">8300</span><div class="dl">Inventaire d'ouverture au 1<sup>er</sup> janvier ${_impotYear}<span class="dn">Valeur de l'inventaire au début de l'exercice</span></div><span class="da blank">____________</span></div>
        <div class="dr ${expPurchases>0?'':'muted'}"><span class="ln">8320</span><div class="dl">Achats de marchandises destinées à la revente<span class="dn">${expPurchases>0?'Depuis la section Dépenses (catégorie « Achats de marchandise »)':'Total de vos factures fournisseurs pour '+_impotYear}</span></div><span class="da ${expPurchases>0?'':'blank'}">${expPurchases>0?fmtP(expPurchases):'____________'}</span></div>
        <div class="dr warn"><span class="ln">8500</span><div class="dl">Moins : inventaire de clôture au 31 déc. ${_impotYear} (au coût)*<span class="dn">*Valeur en système au prix de vente, stock du ${_invDateLib} = ${fmtP(invV)} — convertir au coût d'achat${_invAvert ? ' · ' + _invAvert : ''}</span></div><span class="da">(${fmtP(invV)})*</span></div>
        <div class="dr sub"><span class="ln">8518</span><div class="dl">COÛT DES MARCHANDISES VENDUES (8300 + 8320 − 8500)</div><span class="da blank">À calculer</span></div>
        <div class="dr sub"><span class="ln">8519</span><div class="dl">BÉNÉFICE BRUT (8299 − 8518)</div><span class="da blank">À calculer</span></div>
        <div class="sh" style="margin-top:5mm">Partie 4 — Dépenses d'entreprise déductibles</div>
        <div class="sh-sub">Remplies automatiquement depuis la section Dépenses · conservez toutes vos pièces justificatives</div>
        <div class="dr"><span class="ln">8710</span><div class="dl">Frais de traitement de paiement — Square<span class="dn">Frais réels déduits par Square sur vos transactions ${_impotYear}</span></div><span class="da">${sqF>0?fmtP(sqF):'—'}</span></div>
        ${expP4Lines.length ? expP4Lines.map(l => `<div class="dr"><span class="ln">${l}</span><div class="dl">${expLineLabel[l]||'Dépense d\'entreprise'}<span class="dn">${_dnLigne(l, 'Total des dépenses saisies · ligne ' + l)}</span></div><span class="da">${fmtP(expByLine[l])}</span></div>`).join('')
          : `<div class="dr muted"><span class="ln">—</span><div class="dl">Aucune dépense saisie<span class="dn">Ajoutez vos dépenses dans la section Dépenses pour les voir ici</span></div><span class="da blank">____________</span></div>`}
        ${_vehLignes(false)}
        <div class="dr sub"><span class="ln">—</span><div class="dl">TOTAL DES DÉPENSES (Partie 4)</div><span class="da">${fmtP(sqF + expP4Sum + _vehDep)}</span></div>
        ${expDomicile ? `<div class="dr"><span class="ln">9945</span><div class="dl">Frais de bureau à domicile (part d’affaires)<span class="dn">Déduits après les autres dépenses · ne peuvent ni créer ni augmenter une perte — l’excédent se reporte à l’an prochain</span></div><span class="da">${fmtP(Math.min(expDomicile, Math.max(0, total + _vehFisc.recup - (sqF + expP4Sum + _vehDep))))}</span></div>` : ''}
        <div class="dr remit" style="margin-top:5mm"><span class="ln" style="color:#fff">9946</span><div class="dl">REVENU NET (avant coût des marchandises 8518)<span class="dn" style="color:#686868">8299 − Total dépenses${expDomicile ? ' − 9945' : ''} · soustrayez ensuite le coût des marchandises (8518) — À reporter sur T1 ligne 13500</span></div><span class="da" style="font-size:11pt">${fmtP((() => { const avant = total + _vehFisc.recup - (sqF + expP4Sum + _vehDep); return avant - Math.min(expDomicile, Math.max(0, avant)); })())}</span></div>
        <div class="note" style="margin-top:3mm">📌 Dépenses saisies : ${fmtP(expP4Sum)} + frais Square ${sqF>0?fmtP(sqF):'0,00 $'}. CTI admissibles (TPS) : ${fmtP(typeof Expenses!=='undefined'?Expenses.totalTps(_impotYear):0)} · RTI admissibles (TVQ) : ${fmtP(typeof Expenses!=='undefined'?Expenses.totalTvq(_impotYear):0)}. ⚠ Ne ressaisissez pas les frais Square comme dépense (déjà en 8710). Inventaire de clôture système : ${fmtP(invV)} (prix de détail, stock du ${_invDateLib} — ajustez au coût).</div>
        ${attest}`);
    }

    else if (type === 'tp80') {
      const gross = orders.reduce((s,o)=>s+(o.subtotal||0),0);
      const disc  = orders.reduce((s,o)=>s+Compta.rabaisDe(o),0);
      const ship  = orders.reduce((s,o)=>s+(o.shippingCost||0),0);
      const total = gross - disc - _rSub + ship;
      const sqF   = sq ? sq.fees : 0;
      const invV  = DB.getProducts().reduce((s,p)=>s+_stockTotal(p)*(p.price||0),0);
      html = wrap(`TP-80-V — ${_impotYear} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Gouvernement du Québec · Revenu Québec</div>
          <div class="doc-title">TP-80-V — Revenus et dépenses d'une entreprise ou d'une profession</div>
          <div class="doc-period">Exercice : 1<sup>er</sup> janvier au 31 décembre ${_impotYear}</div>
        </div>
        <div class="info-box">
          <div class="info-row"><span class="info-lbl">Nom de l'entreprise :</span><span class="info-val">${biz.name||'—'}</span></div>
          <div class="info-row"><span class="info-lbl">NEQ :</span><span class="info-val">${biz.neq||'Non inscrit'}</span></div>
          <div class="info-row"><span class="info-lbl">Code d'activité :</span><span class="info-val">454110 — Boutique en ligne</span></div>
          <div class="info-row"><span class="info-lbl">Province :</span><span class="info-val">Québec</span></div>
        </div>
        <div class="sh">Section 1 — Revenus d'entreprise</div>
        <div class="dr"><span class="ln">L. 1a</span><div class="dl">Ventes brutes de marchandises<span class="dn">Avant remises et retours</span></div><span class="da">${fmtP(gross)}</span></div>
        <div class="dr muted"><span class="ln">L. 1b</span><div class="dl">Moins : remises, retours et rabais<span class="dn">Coupons et promotions (${fmtP(disc)}) · remboursements de l’exercice (${fmtP(_rSub)})</span></div><span class="da">(${fmtP(disc + _rSub)})</span></div>
        <div class="dr"><span class="ln">L. 1c</span><div class="dl">Revenus de livraison facturés aux clients</div><span class="da">${fmtP(ship)}</span></div>
        <div class="dr sub"><span class="ln">L. 2</span><div class="dl">TOTAL DES REVENUS BRUTS D'ENTREPRISE</div><span class="da">${fmtP(total)}</span></div>
        <div class="sh" style="margin-top:5mm">Section 2 — Coût des marchandises vendues</div>
        <div class="dr muted"><span class="ln">L. 8a</span><div class="dl">Inventaire au début de l'exercice (1<sup>er</sup> janv. ${_impotYear})</div><span class="da blank">____________</span></div>
        <div class="dr ${expPurchases>0?'':'muted'}"><span class="ln">L. 8b</span><div class="dl">Achats de marchandises destinées à la revente${expPurchases>0?'<span class="dn">Depuis la section Dépenses</span>':''}</div><span class="da ${expPurchases>0?'':'blank'}">${expPurchases>0?fmtP(expPurchases):'____________'}</span></div>
        <div class="dr warn"><span class="ln">L. 8c</span><div class="dl">Moins : inventaire à la fin de l'exercice (31 déc. ${_impotYear})*<span class="dn">*Valeur système au prix de vente, stock du ${_invDateLib} : ${fmtP(invV)} — à convertir au coût d'acquisition${_invAvert ? ' · ' + _invAvert : ''}</span></div><span class="da">(${fmtP(invV)})*</span></div>
        <div class="dr sub"><span class="ln">L. 8</span><div class="dl">COÛT DES MARCHANDISES VENDUES (8a + 8b − 8c)</div><span class="da blank">À calculer</span></div>
        <div class="sh" style="margin-top:5mm">Section 3 — Dépenses d'entreprise déductibles</div>
        <div class="sh-sub">Remplies automatiquement depuis la section Dépenses (référence de ligne fédérale T2125 indiquée)</div>
        <div class="dr"><span class="ln">8710</span><div class="dl">Frais de traitement de paiement — Square<span class="dn">Frais réels déduits par Square sur vos transactions ${_impotYear}</span></div><span class="da">${sqF>0?fmtP(sqF):'—'}</span></div>
        ${expP4Lines.length ? expP4Lines.map(l => `<div class="dr"><span class="ln">${l}</span><div class="dl">${expLineLabel[l]||'Dépense d\'entreprise'}<span class="dn">${_dnLigne(l, 'Total des dépenses saisies · réf. T2125 ligne ' + l)}</span></div><span class="da">${fmtP(expByLine[l])}</span></div>`).join('')
          : `<div class="dr muted"><span class="ln">—</span><div class="dl">Aucune dépense saisie<span class="dn">Ajoutez vos dépenses dans la section Dépenses</span></div><span class="da blank">____________</span></div>`}
        ${_vehLignes(true)}
        <div class="dr sub"><span class="ln">L. 99</span><div class="dl">TOTAL DES DÉPENSES D'ENTREPRISE</div><span class="da">${fmtP(sqF + expP4Sum + _vehDep)}</span></div>
        ${expDomicile ? `<div class="dr"><span class="ln">réf. 9945</span><div class="dl">Frais de bureau à domicile (part d’affaires)<span class="dn">Déduits après les autres dépenses · ne peuvent ni créer ni augmenter une perte</span></div><span class="da">${fmtP(Math.min(expDomicile, Math.max(0, total + _vehFisc.recup - (sqF + expP4Sum + _vehDep))))}</span></div>` : ''}
        <div class="dr remit" style="margin-top:5mm"><span class="ln" style="color:#fff">L. 100</span><div class="dl">REVENU NET (avant coût des marchandises L.8)<span class="dn" style="color:#686868">L.2${_vehFisc.recup ? ' + récupération de DPA' : ''} − Total dépenses${expDomicile ? ' − bureau à domicile' : ''} · soustrayez ensuite le coût des marchandises — À reporter sur TP-1 ligne 164</span></div><span class="da" style="font-size:11pt">${fmtP((() => { const avant = total + _vehFisc.recup - (sqF + expP4Sum + _vehDep); return avant - Math.min(expDomicile, Math.max(0, avant)); })())}</span></div>
        <div class="note" style="margin-top:3mm">📌 Dépenses saisies : ${fmtP(expP4Sum)} + frais Square ${sqF>0?fmtP(sqF):'0,00 $'}. CTI admissibles (TPS) : ${fmtP(typeof Expenses!=='undefined'?Expenses.totalTps(_impotYear):0)} · RTI admissibles (TVQ) : ${fmtP(typeof Expenses!=='undefined'?Expenses.totalTvq(_impotYear):0)}. Pour l'inventaire de clôture (L. 8c), utilisez le coût d'achat, non le prix de détail.</div>
        ${attest}`);
    }

    else if (type === 'grand-livre') {
      const MOIS = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc'];
      const sorted = [...orders].sort((a,b)=>new Date(a.createdAt)-new Date(b.createdAt));
      const tNet=sorted.reduce((s,o)=>s+Compta.venteNetteDe(o),0);
      const tTps=sorted.reduce((s,o)=>s+Tax.gstHst(o),0), tTvq=sorted.reduce((s,o)=>s+Tax.qst(o),0);
      const tBrut=sorted.reduce((s,o)=>s+(o.total||0),0), tRem=sorted.reduce((s,o)=>s+Compta.rabaisDe(o),0);
      const STATUS_FR={pending:'En attente',confirmed:'Confirmée',preparing:'En préparation',shipped:'En livraison',delivered:'Livrée',cancelled:'Annulée'};
      html = wrap(`Grand livre — ${_impotYear} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Registre comptable · Usage interne et vérification ARC / Revenu Québec</div>
          <div class="doc-title">Grand Livre des Ventes — ${_impotYear}</div>
          <div class="doc-period">${sorted.length} transaction(s) · Exercice fiscal complet · 1<sup>er</sup> janv. au 31 déc. ${_impotYear}</div>
        </div>
        <div class="info-box">
          <div class="info-row"><span class="info-lbl">Numéro TPS :</span><span class="info-val">${biz.tpsNo||'—'}</span></div>
          <div class="info-row"><span class="info-lbl">Numéro TVQ :</span><span class="info-val">${biz.tvqNo||'—'}</span></div>
          <div class="info-row"><span class="info-lbl">NEQ :</span><span class="info-val">${biz.neq||'—'}</span></div>
          <div class="info-row"><span class="info-lbl">Nb de transactions :</span><span class="info-val">${sorted.length}</span></div>
        </div>
        <table class="ledger">
          <thead><tr><th>Date</th><th>Commande</th><th style="text-align:right">Sous-total</th><th style="text-align:right">Remise</th><th style="text-align:right">Net taxable</th><th style="text-align:right">TPS</th><th style="text-align:right">TVQ</th><th style="text-align:right">Total</th><th>Statut</th></tr></thead>
          <tbody>
            ${sorted.map((o,i)=>{
              const rem=Compta.rabaisDe(o), net=(o.subtotal||0)-rem;
              const d=new Date(o.createdAt);
              return `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}">
                <td style="padding:1.2mm 2.5mm;white-space:nowrap;font-size:8.5pt">${('0'+d.getDate()).slice(-2)} ${MOIS[d.getMonth()]}</td>
                <td style="padding:1.2mm 2.5mm;font-family:'Courier New';font-size:7.5pt">${o.orderNumber||o.id?.slice(-8)||'—'}</td>
                <td class="n">${fmtP(o.subtotal)}</td>
                <td class="n" style="color:${rem>0?'#c00':'#ccc'}">${rem>0?'('+fmtP(rem)+')':'—'}</td>
                <td class="n">${fmtP(net)}</td>
                <td class="n">${fmtP(Tax.gstHst(o))}</td>
                <td class="n">${fmtP(Tax.qst(o))}</td>
                <td class="n" style="font-weight:700">${fmtP(o.total)}</td>
                <td style="padding:1.2mm 2.5mm;font-size:7pt;color:#666">${STATUS_FR[o.status]||o.status}</td>
              </tr>`;
            }).join('')}
            <tr class="foot">
              <td colspan="2" style="padding:2mm 2.5mm">TOTAL — ${sorted.length} commandes</td>
              <td class="n">${fmtP(orders.reduce((s,o)=>s+(o.subtotal||0),0))}</td>
              <td class="n">(${fmtP(tRem)})</td>
              <td class="n">${fmtP(tNet)}</td>
              <td class="n">${fmtP(tTps)}</td>
              <td class="n">${fmtP(tTvq)}</td>
              <td class="n">${fmtP(tBrut)}</td>
              <td></td>
            </tr>
          </tbody>
        </table>
        ${attest}`);
    }

    else if (type === 'inventaire') {
      const prods = DB.getProducts().sort((a,b)=>(a.sku||'').localeCompare(b.sku||''));
      const byCat = {};
      prods.forEach(p=>{ const c=p.category||'autre'; (byCat[c]=byCat[c]||[]).push(p); });
      let gTot=0, gUnits=0;
      const noACost = prods.filter(p=>!(p.acquisitionCost>0));
      const catRows = Object.entries(byCat).map(([cat,ps])=>{
        const cUnits=ps.reduce((s,p)=>s+_stockTotal(p),0);
        const cVal=ps.reduce((s,p)=>s+_stockTotal(p)*(p.acquisitionCost||0),0);
        gTot+=cVal; gUnits+=cUnits;
        const lbl=CAT_LABELS[cat]||cat;
        return `<tr class="cat"><td colspan="8" style="padding:1.5mm 2.5mm">${lbl} (${ps.length} produit(s))</td></tr>
          ${ps.map((p,i)=>{
            const units=_stockTotal(p);
            const cost=p.acquisitionCost||0;
            const price=p.price||0;
            const margin=(cost>0&&price>0)?Math.round((price-cost)/price*100):null;
            const noC=!(p.acquisitionCost>0);
            return `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}">
              <td style="padding:1.2mm 2.5mm;font-family:'Courier New';font-size:7.5pt">${p.sku||'—'}</td>
              <td style="padding:1.2mm 2.5mm">${p.name}${noC?' <span style="color:#b45309;font-size:7pt">⚠</span>':''}</td>
              <td style="padding:1.2mm 2.5mm;font-size:7.5pt;color:#686868">${lbl}</td>
              <td class="n" style="font-weight:${units===0?400:700};color:${units===0?'#ccc':'inherit'}">${units}</td>
              <td class="n">${noC?'<span style="color:#b45309;font-size:7.5pt">N/D</span>':fmtP(cost)}</td>
              <td class="n" style="font-weight:700">${noC?'<span style="color:#b45309">—</span>':fmtP(units*cost)}</td>
              <td class="n" style="font-size:7.5pt;color:#555">${margin!==null?margin+'%':'—'}</td>
              <td style="padding:1.2mm 2.5mm;font-size:7pt;text-align:right;color:${p.active?'#166534':'#999'}">${p.active?'En vente':'Inactif'}</td>
            </tr>`;
          }).join('')}
          <tr class="catfoot"><td colspan="3" style="padding:1.5mm 2.5mm">Sous-total ${lbl}</td><td class="n">${cUnits}</td><td></td><td class="n">${fmtP(cVal)}</td><td></td><td></td></tr>`;
      }).join('');
      const warnBanner = noACost.length > 0 ? `<div class="alert" style="background:#fef9c3;border-color:#fde68a;color:#92400e;margin-top:3mm">⚠ <strong>${noACost.length} produit(s) sans prix d'acquisition :</strong> ${noACost.slice(0,5).map(p=>p.name||p.sku||'?').join(', ')}${noACost.length>5?' …':''}. Ces produits sont exclus du total coût. Ajoutez un prix coûtant dans leur fiche produit.</div>` : '';
      html = wrap(`Inventaire — ${_invDateLib} — ${biz.name||'Entreprise'}`, `
        ${header}
        <div class="doc-title-block">
          <div class="doc-agency">Registre comptable · Ligne 8500 T2125 (ARC) · Section 4 TP-80-V (Revenu Québec)</div>
          <div class="doc-title">Bilan d'inventaire au ${_invDateLib}</div>
          <div class="doc-period">${prods.length} produit(s) · ${gUnits} unité(s) en inventaire · Méthode CVNR</div>
        </div>
        ${_invAvert ? `<div class="alert" style="background:#fef9c3;border-color:#fde68a;color:#92400e;margin-top:3mm">${_invAvert}</div>` : ''}
        ${warnBanner}
        <table class="ledger" style="margin-top:4mm">
          <thead><tr><th>SKU</th><th>Produit</th><th>Catégorie</th><th style="text-align:right">Unités</th><th style="text-align:right">Coût / unité ★</th><th style="text-align:right">Valeur au coût ★</th><th style="text-align:right">Marge brute</th><th style="text-align:right">Statut</th></tr></thead>
          <tbody>${catRows}
            <tr class="foot"><td colspan="3" style="padding:2.5mm 2.5mm">TOTAL INVENTAIRE AU COÛT — Lg 8500 T2125 · Section 4 TP-80-V</td><td class="n">${gUnits}</td><td></td><td class="n">${fmtP(gTot)}</td><td></td><td></td></tr>
          </tbody>
        </table>
        <div class="note" style="margin-top:4mm">★ <strong>Valeur totale de l'inventaire au coût d'acquisition :</strong> <strong>${fmtP(gTot)}</strong> · Méthode CVNR (Coût ou Valeur Nette de Réalisation) selon les PCGR canadiens · Ligne 8500 T2125 (ARC) · Section 4 TP-80-V (Revenu Québec)</div>
        ${attest}`);
    }


    /* ══ LES QUATRE IMPRIMÉS DU LIVRE EN PARTIE DOUBLE (#128, phase 2) ══════
       ⚠⚠ ILS SONT ICI, DANS LA FABRIQUE EXISTANTE, ET PAS DANS UNE SECONDE.
       Le patron du dépôt est « fenêtre pilote » : le SITE compose l'imprimé, la
       fenêtre native commande. Écrire une seconde fabrique dans la fenêtre
       aurait donné deux en-têtes, deux attestations et deux mises en page — et
       le jour où l'une change, c'est l'autre qu'on remet au comptable.
       ⚠ Ils réutilisent `wrap`, `header`, `attest` et `fmtP` tels quels : c'est
       tout l'intérêt d'être ici.

       ⚠⚠ ATTENTION AU NOM. Le type `grand-livre` existe DÉJÀ plus haut, et ce
       n'est PAS la même chose : c'est le JOURNAL DES VENTES de l'écran Impôt,
       une ligne par commande. Celui-ci est le vrai grand livre — un solde par
       COMPTE. Deux choses sous un même mot, c'est exactement ce qui fait
       imprimer le mauvais document à quelqu'un qui demande « le grand livre ».
       D'où le préfixe `livre-` sur les quatre, sans toucher à l'ancien. */
    else if (type.indexOf('livre-') === 0) {
      if (typeof GrandLivre === 'undefined' || !GrandLivre.livreCoeur) {
        Toast.show('Le livre de comptes n\u2019est pas charg\u00e9.', 'error'); return 'livre_absent';
      }
      const L = GrandLivre.livreCoeur({ annee: _impotYear });
      const per = `1<sup>er</sup> janvier au 31 d\u00e9cembre ${_impotYear}`;
      /* ⚠ LE RAPPROCHEMENT VOYAGE SUR L'IMPRIMÉ, PAS SEULEMENT À L'ÉCRAN. Un
         document qu'on remet à un comptable doit porter son propre contrôle :
         sans lui, rien ne distingue une page juste d'une page fausse une fois
         qu'elle est sortie de l'application. */
      const rap = L.rapprochement || {};
      const controle = rap.resultatDeCompta === null || rap.resultatDeCompta === undefined
        ? `<div class="note" style="border-left:3px solid #b45309">\u26a0 Le r\u00e9sultat n\u2019a pu \u00eatre compar\u00e9 \u00e0 aucun autre calcul.</div>`
        : (rap.concorde
          ? `<div class="note">\u2713 <strong>Contr\u00f4le de coh\u00e9rence :</strong> le r\u00e9sultat obtenu par le livre (${fmtP(rap.resultatDuLivre)}) \u00e9gale celui calcul\u00e9 par un tout autre chemin (${fmtP(rap.resultatDeCompta)}${rap.effetManuel ? ' + ' + fmtP(rap.effetManuel) + ' d\u2019\u00e9critures manuelles' : ''}).</div>`
          : `<div class="note" style="border-left:3px solid #c00"><strong>\u26a0 LES DEUX CALCULS DIVERGENT de ${fmtP(rap.ecart)}.</strong> L\u2019un des deux est faux : ne pas remettre ce document tant que l\u2019\u00e9cart n\u2019est pas expliqu\u00e9.</div>`);
      const trous = (L.avertissements || []).length
        ? `<div class="note" style="border-left:3px solid #b45309;margin-top:2mm"><strong>Ce que ce document ne dit pas :</strong> ${(L.avertissements || []).map((a) => a.code).join(' \u00b7 ')}. Le d\u00e9tail est \u00e0 l\u2019\u00e9cran, onglet correspondant.</div>`
        : '';
      const ids = `
        <div class="info-box">
          <div class="info-row"><span class="info-lbl">NEQ :</span><span class="info-val">${biz.neq||'\u2014'}</span></div>
          <div class="info-row"><span class="info-lbl">Num\u00e9ro TPS :</span><span class="info-val">${biz.tpsNo||'\u2014'}</span></div>
          <div class="info-row"><span class="info-lbl">Num\u00e9ro TVQ :</span><span class="info-val">${biz.tvqNo||'\u2014'}</span></div>
          <div class="info-row"><span class="info-lbl">\u00c9critures :</span><span class="info-val">${L.nbDerivees} d\u00e9riv\u00e9e(s) \u00b7 ${L.nbManuelles} manuelle(s)</span></div>
        </div>`;
      const nomCompte = (code) => { const c = (L.comptes||[]).find((x) => x.code === code); return c ? c.nom : code; };

      if (type === 'livre-journal') {
        html = wrap(`Journal g\u00e9n\u00e9ral \u2014 ${_impotYear} \u2014 ${biz.name||'Entreprise'}`, `
          ${header}
          <div class="doc-title-block">
            <div class="doc-agency">Livre comptable en partie double \u00b7 Usage interne et v\u00e9rification</div>
            <div class="doc-title">Journal g\u00e9n\u00e9ral \u2014 ${_impotYear}</div>
            <div class="doc-period">${(L.journal||[]).length} \u00e9criture(s) \u00b7 ${per}</div>
          </div>
          ${ids}${controle}${trous}
          <table class="ledger" style="margin-top:4mm">
            <thead><tr><th>Date</th><th>Libell\u00e9 / compte</th><th style="text-align:right">D\u00e9bit</th><th style="text-align:right">Cr\u00e9dit</th></tr></thead>
            <tbody>${(L.journal||[]).map((e, i) => `
              <tr style="background:${i%2===0?'#fff':'#f8f8f8'}"><td style="padding:1.2mm 2.5mm;white-space:nowrap;font-size:8.5pt">${e.date}</td>
                <td style="padding:1.2mm 2.5mm;font-weight:700">${e.libelle}</td>
                <td class="n" style="font-weight:700">${fmtP(e.total)}</td><td class="n" style="font-weight:700">${fmtP(e.total)}</td></tr>
              ${(e.lignes||[]).map((l) => `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}"><td></td>
                <td style="padding:0.8mm 2.5mm 0.8mm 8mm;color:#444;font-size:8pt">${l.compte} \u2014 ${nomCompte(l.compte)}</td>
                <td class="n" style="color:#444">${l.debit?fmtP(l.debit):''}</td><td class="n" style="color:#444">${l.credit?fmtP(l.credit):''}</td></tr>`).join('')}
            `).join('')}</tbody>
          </table>
          ${attest}`);
      }

      else if (type === 'livre-grand') {
        const TY = { actif:'ACTIF', passif:'PASSIF', capitaux:'CAPITAUX PROPRES', produit:'PRODUITS', charge:'CHARGES' };
        const mouv = (L.livre||[]).filter((c) => c.debit !== 0 || c.credit !== 0);
        html = wrap(`Grand livre g\u00e9n\u00e9ral \u2014 ${_impotYear} \u2014 ${biz.name||'Entreprise'}`, `
          ${header}
          <div class="doc-title-block">
            <div class="doc-agency">Livre comptable en partie double \u00b7 Usage interne et v\u00e9rification</div>
            <div class="doc-title">Grand livre g\u00e9n\u00e9ral \u2014 ${_impotYear}</div>
            <div class="doc-period">${mouv.length} compte(s) mouvement\u00e9(s) \u00b7 ${per}</div>
          </div>
          ${ids}${controle}${trous}
          <table class="ledger" style="margin-top:4mm">
            <thead><tr><th>Compte</th><th>Ligne fiscale</th><th style="text-align:right">D\u00e9bit</th><th style="text-align:right">Cr\u00e9dit</th><th style="text-align:right">Solde</th></tr></thead>
            <tbody>${['actif','passif','capitaux','produit','charge'].map((t) => {
              const g = mouv.filter((c) => c.type === t);
              if (!g.length) return '';
              return `<tr class="cat"><td colspan="5" style="padding:1.5mm 2.5mm">${TY[t]}</td></tr>`
                + g.map((c, i) => `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}">
                    <td style="padding:1.2mm 2.5mm">${c.code} \u2014 ${c.nom}</td>
                    <td style="padding:1.2mm 2.5mm;font-size:7.5pt;color:#686868">${c.ligne||'\u2014'}</td>
                    <td class="n">${fmtP(c.debit)}</td><td class="n">${fmtP(c.credit)}</td>
                    <td class="n" style="font-weight:700">${fmtP(c.solde)}</td></tr>`).join('');
            }).join('')}</tbody>
          </table>
          ${attest}`);
      }

      else if (type === 'livre-balance') {
        const b = L.balance || {};
        html = wrap(`Balance de v\u00e9rification \u2014 ${_impotYear} \u2014 ${biz.name||'Entreprise'}`, `
          ${header}
          <div class="doc-title-block">
            <div class="doc-agency">Livre comptable en partie double \u00b7 Usage interne et v\u00e9rification</div>
            <div class="doc-title">Balance de v\u00e9rification \u2014 ${_impotYear}</div>
            <div class="doc-period">${per}</div>
          </div>
          ${ids}${controle}${trous}
          <table class="ledger" style="margin-top:4mm">
            <thead><tr><th>Compte</th><th style="text-align:right">D\u00e9bit</th><th style="text-align:right">Cr\u00e9dit</th></tr></thead>
            <tbody>${(b.lignes||[]).map((c, i) => `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}">
                <td style="padding:1.2mm 2.5mm">${c.code} \u2014 ${c.nom}</td>
                <td class="n">${fmtP(c.debit)}</td><td class="n">${fmtP(c.credit)}</td></tr>`).join('')}
              <tr class="foot"><td style="padding:2.5mm">TOTAUX</td><td class="n">${fmtP(b.totalDebit)}</td><td class="n">${fmtP(b.totalCredit)}</td></tr>
            </tbody>
          </table>
          <div class="note" style="margin-top:3mm${b.equilibree?'':';border-left:3px solid #c00'}">${b.equilibree
            ? '\u2713 <strong>Balance \u00e9quilibr\u00e9e :</strong> les d\u00e9bits \u00e9galent les cr\u00e9dits au cent.'
            : '<strong>\u26a0 BALANCE D\u00c9S\u00c9QUILIBR\u00c9E</strong> \u2014 \u00e9cart de ' + fmtP(b.ecart) + '. Une \u00e9criture bancale a franchi le contr\u00f4le : ce document ne doit pas \u00eatre remis.'}</div>
          ${attest}`);
      }

      else if (type === 'livre-bilan') {
        const bi = L.bilan || {};
        const bloc = (titre, liste, total) => `
          <tr class="cat"><td colspan="2" style="padding:1.5mm 2.5mm">${titre}</td></tr>
          ${(liste||[]).map((c, i) => `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}">
            <td style="padding:1.2mm 2.5mm">${c.code} \u2014 ${c.nom}</td><td class="n">${fmtP(c.solde)}</td></tr>`).join('')}
          <tr class="sub"><td style="padding:1.5mm 2.5mm">Total</td><td class="n">${fmtP(total)}</td></tr>`;
        html = wrap(`Bilan \u2014 ${_impotYear} \u2014 ${biz.name||'Entreprise'}`, `
          ${header}
          <div class="doc-title-block">
            <div class="doc-agency">Livre comptable en partie double \u00b7 Usage interne et v\u00e9rification</div>
            <div class="doc-title">Bilan au 31 d\u00e9cembre ${_impotYear}</div>
            <div class="doc-period">${per}</div>
          </div>
          ${ids}${controle}${trous}
          <table class="ledger" style="margin-top:4mm">
            <tbody>
              ${bloc('ACTIF', bi.actif, bi.totalActif)}
              ${bloc('PASSIF', bi.passif, bi.totalPassif)}
              <tr class="cat"><td colspan="2" style="padding:1.5mm 2.5mm">CAPITAUX PROPRES</td></tr>
              ${(bi.capitaux||[]).map((c, i) => `<tr style="background:${i%2===0?'#fff':'#f8f8f8'}"><td style="padding:1.2mm 2.5mm">${c.code} \u2014 ${c.nom}</td><td class="n">${fmtP(c.solde)}</td></tr>`).join('')}
              <tr><td style="padding:1.2mm 2.5mm">R\u00e9sultat de l\u2019exercice</td><td class="n">${fmtP(bi.resultatExercice)}</td></tr>
              <tr class="sub"><td style="padding:1.5mm 2.5mm">Total</td><td class="n">${fmtP(bi.totalCapitaux)}</td></tr>
            </tbody>
          </table>
          <div class="note" style="margin-top:3mm"><strong>\u00c9quation :</strong> actif ${fmtP(bi.totalActif)} = passif ${fmtP(bi.totalPassif)} + capitaux propres ${fmtP(bi.totalCapitaux)}. Elle est vraie d\u00e8s que chaque \u00e9criture s\u2019\u00e9quilibre : elle ne prouve donc pas que les chiffres sont justes, seulement que le journal est sain.</div>
          ${(bi.sansOuverture ? `<div class="note" style="border-left:3px solid #b45309;margin-top:2mm"><strong>\u26a0 Aucun solde d\u2019ouverture n\u2019a \u00e9t\u00e9 pos\u00e9.</strong> L\u2019encaisse et le stock partent de z\u00e9ro : l\u2019encaisse affiche ${fmtP(bi.encaisse)}. Une seule \u00e9criture manuelle d\u2019ouverture corrige tout le reste.</div>` : '')}
          ${attest}`);
      }
    }

    /* (2026-10-25, audit F1) `_printDoc` REND SON VERDICT : true, ou un motif (« livre_absent », « vide »,
       « fenetre_bloquee »). Les cœurs de la fenêtre native répondaient « ok » même quand rien ne s'ouvrait —
       le seul Toast s'affichait dans la fenêtre principale, invisible depuis la fenêtre native. */
    if (!html) return 'vide';
    const win = window.open('', '_blank', 'width=900,height=700,scrollbars=yes');
    if (!win) { Toast.show('Autorisez les pop-ups pour ce site pour ouvrir les documents.', 'error'); return 'fenetre_bloquee'; }
    win.document.write(html);
    win.document.close();
    win.focus();
    // Un aperçu n'imprime pas tout de suite (l'usager clique dans la fenêtre) 
    // sans « preview », l'impression se déclenche d'elle-même au chargement.
    if (!preview) {
      _logPrint({ kind: 'report', via: 'navigateur', label: 'Document fiscal — ' + type + ' · exercice ' + _impotYear,
        printer: 'Imprimante par défaut du système' });
    }
    return true;
  };
const _impotAnnee = (a) => {
    const n = parseInt(a, 10);
    return (n >= 2000 && n <= 2200) ? n : new Date().getFullYear();
  };
const _remiseTrimCalcul = (an, qi) => {
    const mois = [[0,1,2],[3,4,5],[6,7,8],[9,10,11]][qi] || [0,1,2];
    const dans = (iso) => { const d = new Date(iso); return d.getFullYear() === an && mois.includes(d.getMonth()); };
    const qo = DB.getOrders().filter(o => o.status !== 'cancelled' && dans(o.createdAt));
    const qr = DB.getRefunds().filter(r => dans(r.createdAt));
    const r2 = (n) => Math.round((n || 0) * 100) / 100;
    const net = r2(qo.reduce((s,o)=>s+Compta.venteNetteDe(o),0) - qr.reduce((s,r)=>s+(r.subtotal||0),0));
    const tps = r2(qo.reduce((s,o)=>s+Tax.gstHst(o),0) - qr.reduce((s,r)=>s+Tax.gstHst(r),0));
    const tvq = r2(qo.reduce((s,o)=>s+Tax.qst(o),0) - qr.reduce((s,r)=>s+Tax.qst(r),0));
    const cti = r2((typeof Expenses !== 'undefined' && Expenses.totalTpsTrim) ? Expenses.totalTpsTrim(an, qi) : 0);
    const rti = r2((typeof Expenses !== 'undefined' && Expenses.totalTvqTrim) ? Expenses.totalTvqTrim(an, qi) : 0);
    const tpsNette = r2(tps - cti), tvqNette = r2(tvq - rti);
    return { qo, qr, net, tps, tvq, cti, rti, tpsNette, tvqNette, totalNet: r2(tpsNette + tvqNette) };
  };
const _impotRemb = (an) => DB.getRefunds()
    .filter((r) => new Date(r.createdAt).getFullYear() === an);
const _livreDocumentCoeur = (type, annee) => {
    const DOCS = ['livre-journal', 'livre-grand', 'livre-balance', 'livre-bilan'];
    if (DOCS.indexOf(String(type || '')) < 0) return { ok: false, motif: 'document_inconnu' };
    const an = _impotAnnee(annee);
    const avant = _impotYear;
    _impotYear = an;
    try {
      const v = _printDoc(String(type), { preview: true });
      return v === true ? { ok: true, annee: an } : { ok: false, motif: v || 'echec' };
    }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
    finally { _impotYear = avant; }
  };
const _e = s => String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const _getReturnRequests = () => { try { return JSON.parse(localStorage.getItem('elg_return_requests')||'[]'); } catch { return []; } };
const _getReturnAddress = () => {
    const r = (() => { try { return JSON.parse(localStorage.getItem('elg_return_address')||'{}'); } catch { return {}; } })();
    const b = k => localStorage.getItem(`elg_biz_${k}`)||'';
    let windowDays = parseInt(r.windowDays)||30;
    if (windowDays % 2 !== 0) windowDays += 1;
    return { name:r.name||b('name')||'SANDRIZA', street:r.street||b('address'), city:r.city||b('city'), province:r.province||b('province')||'QC', postal:r.postal||b('postal'), country:r.country||'Canada', windowDays, halfDays: windowDays/2, splitRefundEnabled: r.splitRefundEnabled !== false };
  };
const _storeCreditEmailBlock = (credit, en) => {
    if (!credit) return '';
    const money = `${parseFloat(credit.remaining ?? credit.amount ?? 0).toFixed(2)} $`;
    const acctUrl = (typeof Newsletter !== 'undefined' && Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/') + '#account?tab=credits'; // la boutique, pas l'administration
    if (en) return `<div style="background:#F6F1EA;border-left:3px solid #1C2541;padding:1.1rem 1.3rem;border-radius:4px;margin:1.25rem 0">
      <h3 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 0.5rem;font-size:1rem">💳 A store credit has been issued</h3>
      <p style="color:#33384A;line-height:1.8;margin:0 0 0.4rem">Your refund was issued as store credit:</p>
      <p style="margin:0 0 0.4rem;font-size:1.05rem"><strong style="font-family:monospace;letter-spacing:1px">${_e(credit.creditNumber)}</strong> — <strong style="color:#15803d">${money}</strong></p>
      <p style="color:#33384A;line-height:1.8;margin:0.4rem 0 0">This credit <strong>never expires</strong> and can be used over several orders until the balance runs out. Find it any time in your account under <a href="${acctUrl}" style="color:#9B2335;font-weight:600">"Store credit"</a>, or enter the code at checkout.</p>
    </div>`;
    return `<div style="background:#F6F1EA;border-left:3px solid #1C2541;padding:1.1rem 1.3rem;border-radius:4px;margin:1.25rem 0">
      <h3 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 0.5rem;font-size:1rem">💳 Un crédit boutique vous a été émis</h3>
      <p style="color:#33384A;line-height:1.8;margin:0 0 0.4rem">Votre remboursement a été émis sous forme de crédit boutique :</p>
      <p style="margin:0 0 0.4rem;font-size:1.05rem"><strong style="font-family:monospace;letter-spacing:1px">${_e(credit.creditNumber)}</strong> — <strong style="color:#15803d">${money}</strong></p>
      <p style="color:#33384A;line-height:1.8;margin:0.4rem 0 0">Ce crédit <strong>n'expire jamais</strong> et peut être utilisé sur plusieurs commandes jusqu'à épuisement du solde. Retrouvez-le en tout temps dans votre compte, section <a href="${acctUrl}" style="color:#9B2335;font-weight:600">« Crédit boutique »</a>, ou saisissez le code au moment du paiement.</p>
    </div>`;
  };
const _sendReturnEmail = async (r, newStatus, opts={}) => {
    try {
      if (typeof Newsletter === 'undefined') return;
      const cfg = Newsletter.getCfg(); if (!cfg || !cfg.apiKey) return;
      const to = r.customerEmail; if (!to) return;
      const name = r.customerName||'', orderRef = r.orderNum||r.orderId;
      // Client enregistré → unilingue (sa langue) ; invité → bilingue (langue navigateur de la commande).
      const _lctx = (typeof Newsletter!=='undefined' && Newsletter.custEmailCtx) ? Newsletter.custEmailCtx(to, (DB.getOrderById && r.orderId) ? DB.getOrderById(r.orderId) : null) : {single:false,lang:'fr'};
      const custLang = _lctx.lang;
      // Les courriels de retour incluent toujours les deux langues (voir bilingualHtmlLang
      // ci-dessous) — un texte libre saisi par l'admin (note, motif de refus) doit donc être
      // traduit pour la version anglaise, sinon le client anglophone reçoit du français.
      const _trToEN = async (txt) => {
        if (!txt) return '';
        if (typeof Lang === 'undefined' || typeof Lang.autoTranslate !== 'function') return txt;
        try { return (await Lang.autoTranslate(txt)) || txt; } catch { return txt; }
      };
      let subjectFR='', subjectEN='', frBody='', enBody='';
      if (newStatus==='approved') {
        const ra = _getReturnAddress();
        const order = DB.getOrders().find(o=>o.id===r.orderId);
        const carrierName = CARRIERS[r.returnCarrier]?.name || r.returnCarrier || '';
        const refDate = DB.getReturnRefDate(order);
        const deadline = new Date(new Date(refDate).getTime() + DB.getReturnPolicyConfig().windowDays*86400000);
        const deadlineFR = deadline.toLocaleDateString('fr-CA', {year:'numeric',month:'long',day:'numeric'});
        const deadlineEN = deadline.toLocaleDateString('en-CA', {year:'numeric',month:'long',day:'numeric'});
        const warnFR = `<div style="background:#fff5f5;border-left:3px solid #dc2626;padding:0.9rem 1.1rem;border-radius:4px;font-size:0.87rem;line-height:1.7;color:#7f1d1d;margin-top:1.1rem">⚠️ Tout retour non reçu avant le <strong>${deadlineFR}</strong> (délai prévu par notre politique de retour) ne sera pas traité et sera rejeté.</div>`;
        const warnEN = `<div style="background:#fff5f5;border-left:3px solid #dc2626;padding:0.9rem 1.1rem;border-radius:4px;font-size:0.87rem;line-height:1.7;color:#7f1d1d;margin-top:1.1rem">⚠️ Any return not received before <strong>${deadlineEN}</strong> (as required by our return policy) will not be processed and will be rejected.</div>`;
        subjectFR = `Votre retour est approuvé : voici comment l’envoyer (${orderRef})`;
        subjectEN = `Your return is approved: here is how to send it (${orderRef})`;
        const trackFR = r.cpLabelPdf && r.trackingNumber ? `<p style="color:#33384A;line-height:1.8">Numéro de suivi : <strong style="font-family:monospace">${_e(r.trackingNumber)}</strong></p>` : '';
        const trackEN = r.cpLabelPdf && r.trackingNumber ? `<p style="color:#33384A;line-height:1.8">Tracking number: <strong style="font-family:monospace">${_e(r.trackingNumber)}</strong></p>` : '';
        const adminNotesEN = await _trToEN(r.adminNotes);
        // (relecture du 2026-11-22) la décision « qui paie » prime : à la charge du client, jamais d'étiquette jointe
        if ((r.cpLabelPdf || r.labelPdfDataUrl) && r.shippingPaidBy !== 'customer') {
          frBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Votre retour est approuvé ✅</h2>
          <p style="color:#33384A;line-height:1.8">Bonjour ${_e(name)},</p>
          <p style="color:#33384A;line-height:1.8">Votre demande de retour concernant la commande <strong>${_e(orderRef)}</strong> a été <strong style="color:#15803d">approuvée</strong>.</p>
          <p style="color:#33384A;line-height:1.8">Motif indiqué : <em>${_e(r.reason||'—')}</em></p>
          <h3 style="font-family:Georgia,serif;color:#1C2541;margin:1.5rem 0 0.6rem;font-size:1rem">📎 Votre étiquette de retour</h3>
          <p style="color:#33384A;line-height:1.8">Vous trouverez en pièce jointe (format PDF) votre étiquette de retour prête à imprimer${carrierName?` (transporteur : <strong>${_e(carrierName)}</strong>)`:''}. Ouvrez la pièce jointe et imprimez-la.</p>
          ${trackFR}
          <h3 style="font-family:Georgia,serif;color:#1C2541;margin:1.5rem 0 0.6rem;font-size:1rem">📦 Marche à suivre</h3>
          <ul style="color:#555;line-height:2;margin:0;padding-left:1.25rem">
            <li>Imprimez l'étiquette PDF jointe à ce courriel (également téléchargeable depuis votre espace client, section « Mes retours »).</li>
            <li>Emballez vos articles soigneusement (emballage d'origine si possible).</li>
            <li>Apposez l'étiquette sur le colis.</li>
            <li>Déposez le colis à un point de dépôt ${_e(carrierName||'du transporteur indiqué')}.</li>
            <li>Conservez votre preuve de dépôt.</li>
          </ul>
          ${warnFR}
          ${r.adminNotes?`<p style="margin-top:1.25rem;color:#33384A;line-height:1.8">Note de notre équipe : <em>${_e(r.adminNotes)}</em></p>`:''}`;
          enBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Your return has been approved ✅</h2>
          <p style="color:#33384A;line-height:1.8">Hello ${_e(name)},</p>
          <p style="color:#33384A;line-height:1.8">Your return request concerning order <strong>${_e(orderRef)}</strong> has been <strong style="color:#15803d">approved</strong>.</p>
          <p style="color:#33384A;line-height:1.8">Reason given: <em>${_e(r.reason||'—')}</em></p>
          <h3 style="font-family:Georgia,serif;color:#1C2541;margin:1.5rem 0 0.6rem;font-size:1rem">📎 Your return label</h3>
          <p style="color:#33384A;line-height:1.8">You'll find your ready-to-print return label attached (PDF format)${carrierName?` (carrier: <strong>${_e(carrierName)}</strong>)`:''}. Open the attachment and print it.</p>
          ${trackEN}
          <h3 style="font-family:Georgia,serif;color:#1C2541;margin:1.5rem 0 0.6rem;font-size:1rem">📦 How to proceed</h3>
          <ul style="color:#555;line-height:2;margin:0;padding-left:1.25rem">
            <li>Print the PDF label attached to this email (also downloadable from your account, "My returns" section).</li>
            <li>Pack your items carefully (original packaging if possible).</li>
            <li>Affix the label to the package.</li>
            <li>Drop the package off at a ${_e(carrierName||'carrier')} location.</li>
            <li>Keep your proof of drop-off.</li>
          </ul>
          ${warnEN}
          ${adminNotesEN?`<p style="margin-top:1.25rem;color:#33384A;line-height:1.8">Note from our team: <em>${_e(adminNotesEN)}</em></p>`:''}`;
        } else {
          const addrBlock = `<div style="background:#F6F1EA;border-left:3px solid #1C2541;padding:1rem 1.25rem;border-radius:4px;font-size:0.9rem;line-height:1.8;color:#333"><strong>${_e(ra.name)}</strong><br>${_e(ra.street)}<br>${_e(ra.city)}, ${_e(ra.province)} ${_e(ra.postal)}<br>${_e(ra.country)}</div>`;
          const feeNoteFR = r.shippingPaidBy==='store' ? '' : `<p style="color:#33384A;line-height:1.8">Les frais d'expédition de retour sont à votre charge pour ce motif, conformément à notre politique de retour.</p>`;
          const feeNoteEN = r.shippingPaidBy==='store' ? '' : `<p style="color:#33384A;line-height:1.8">Return shipping costs are your responsibility for this reason, in accordance with our return policy.</p>`;
          frBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Votre retour est approuvé ✅</h2>
          <p style="color:#33384A;line-height:1.8">Bonjour ${_e(name)},</p>
          <p style="color:#33384A;line-height:1.8">Votre demande de retour pour la commande <strong>${_e(orderRef)}</strong> a été <strong style="color:#15803d">approuvée</strong>.</p>
          <p style="color:#33384A;line-height:1.8">Motif indiqué : <em>${_e(r.reason||'—')}</em></p>
          <h3 style="font-family:Georgia,serif;color:#1C2541;margin:1.5rem 0 0.6rem;font-size:1rem">📍 Adresse de retour</h3>${addrBlock}
          <h3 style="font-family:Georgia,serif;color:#1C2541;margin:1.5rem 0 0.6rem;font-size:1rem">📦 Conseils pour votre envoi</h3>
          <ul style="color:#555;line-height:2;margin:0;padding-left:1.25rem">
            <li>Joignez une note à l'intérieur du colis indiquant votre numéro de commande <strong>${_e(orderRef)}</strong>.</li>
            <li>Emballez vos articles soigneusement, dans leur emballage d'origine si possible, pour éviter tout dommage en transit.</li>
            <li>Expédiez le colis à l'adresse ci-dessus.</li>
            <li>Privilégiez un envoi avec numéro de suivi (et signature à la livraison si possible) — nous ne pouvons être tenus responsables d'un colis perdu ou dont la livraison ne peut être confirmée.</li>
            <li>Conservez votre reçu ou preuve d'expédition jusqu'à la confirmation de réception de votre retour.</li>
            <li>Entrez votre numéro de suivi dans votre espace client pour que nous puissions suivre votre envoi.</li>
          </ul>
          ${feeNoteFR}
          ${warnFR}
          ${r.adminNotes?`<p style="margin-top:1.25rem;color:#33384A;line-height:1.8">Note de notre équipe : <em>${_e(r.adminNotes)}</em></p>`:''}`;
          enBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Your return has been approved ✅</h2>
          <p style="color:#33384A;line-height:1.8">Hello ${_e(name)},</p>
          <p style="color:#33384A;line-height:1.8">Your return request for order <strong>${_e(orderRef)}</strong> has been <strong style="color:#15803d">approved</strong>.</p>
          <p style="color:#33384A;line-height:1.8">Reason given: <em>${_e(r.reason||'—')}</em></p>
          <h3 style="font-family:Georgia,serif;color:#1C2541;margin:1.5rem 0 0.6rem;font-size:1rem">📍 Return Address</h3>${addrBlock}
          <h3 style="font-family:Georgia,serif;color:#1C2541;margin:1.5rem 0 0.6rem;font-size:1rem">📦 Tips for your shipment</h3>
          <ul style="color:#555;line-height:2;margin:0;padding-left:1.25rem">
            <li>Include a note inside the package with your order number <strong>${_e(orderRef)}</strong>.</li>
            <li>Pack your items carefully, in their original packaging if possible, to prevent damage in transit.</li>
            <li>Ship the package to the address above.</li>
            <li>Use a trackable shipping method (with signature on delivery if possible) — we cannot be held responsible for a lost package or one whose delivery cannot be confirmed.</li>
            <li>Keep your receipt or proof of shipment until your return is confirmed as received.</li>
            <li>Enter your tracking number in your client space so we can track your return.</li>
          </ul>
          ${feeNoteEN}
          ${warnEN}
          ${adminNotesEN?`<p style="margin-top:1.25rem;color:#33384A;line-height:1.8">Note from our team: <em>${_e(adminNotesEN)}</em></p>`:''}`;
        }
      } else if (newStatus==='expired_rejected') {
        // Sans jeton de preuve, pas de bouton « Signaler une erreur » (le lien valait « token=undefined ») :
        // on renvoie alors vers la page de contact.
        const _baseR = (typeof Newsletter !== 'undefined' && Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/');
        const proofUrl = r.proofToken ? _baseR + '#return-proof?token=' + encodeURIComponent(r.proofToken) : _baseR + '#contact';
        subjectFR = `Au sujet de votre demande de retour (${orderRef})`;
        subjectEN = `About your return request (${orderRef})`;
        frBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Demande de retour annulée</h2>
        <p style="color:#33384A;line-height:1.8">Bonjour ${_e(name)},</p>
        <p style="color:#33384A;line-height:1.8">Votre colis de retour pour la commande <strong>${_e(orderRef)}</strong> n'est jamais arrivé chez nous avant la date limite prévue par notre politique de retour. Nous avons donc dû annuler votre demande.</p>
        <p style="color:#33384A;line-height:1.8">Si vous croyez qu'il s'agit d'une erreur — par exemple si le colis a été expédié mais est resté en transit, ou livré à une mauvaise adresse — vous pouvez nous en informer en cliquant ci-dessous. Vous pourrez y joindre une preuve d'expédition ou de livraison de la part du transporteur, ou simplement nous laisser un message.</p>
        <p style="margin:1.25rem 0"><a href="${proofUrl}" style="display:inline-block;background:#1C2541;color:#ffffff;padding:12px 26px;border-radius:999px;text-decoration:none;font-weight:600">Signaler une erreur</a></p>
        <p style="color:#33384A;line-height:1.8">Sans nouvelle de votre part, cette demande restera annulée. Pour toute question, <a href="${(typeof Newsletter !== 'undefined' && Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/')}#contact" style="color:#9B2335;font-weight:600">contactez-nous</a>.</p>`;
        enBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Return request cancelled</h2>
        <p style="color:#33384A;line-height:1.8">Hello ${_e(name)},</p>
        <p style="color:#33384A;line-height:1.8">Your return package for order <strong>${_e(orderRef)}</strong> never reached us before the deadline set by our return policy, so we had to cancel your request.</p>
        <p style="color:#33384A;line-height:1.8">If you believe this is a mistake — for example if the package was shipped but is still in transit, or was delivered to the wrong address — you can let us know below. You'll be able to attach proof of shipment or delivery from the carrier, or simply leave us a message.</p>
        <p style="margin:1.25rem 0"><a href="${proofUrl}" style="display:inline-block;background:#1C2541;color:#ffffff;padding:12px 26px;border-radius:999px;text-decoration:none;font-weight:600">Report an issue</a></p>
        <p style="color:#33384A;line-height:1.8">Without a response from you, this request will remain cancelled. For any questions, <a href="${(typeof Newsletter !== 'undefined' && Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/')}#contact" style="color:#9B2335;font-weight:600">contact us</a>.</p>`;
      } else if (newStatus==='rejected') {
        const rejNote = opts.rejectionNote||r.rejectionNote||r.adminNotes||'';
        const rejNoteEN = await _trToEN(rejNote);
        subjectFR = `Notre réponse à votre demande de retour (${orderRef})`;
        subjectEN = `Our answer to your return request (${orderRef})`;
        frBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Mise à jour de votre demande de retour</h2>
        <p style="color:#33384A;line-height:1.8">Bonjour ${_e(name)},</p>
        <p style="color:#33384A;line-height:1.8">Nous avons examiné votre demande de retour pour la commande <strong>${_e(orderRef)}</strong>.</p>
        <p style="color:#33384A;line-height:1.8">Malheureusement, nous ne sommes pas en mesure d'approuver cette demande pour la raison suivante :</p>
        <div style="background:#fff5f5;border-left:3px solid #dc2626;padding:1rem 1.25rem;border-radius:4px;font-size:0.9rem;line-height:1.8;color:#7f1d1d">${_e(rejNote||'Votre demande ne répond pas aux critères de notre politique de retour.')}</div>
        <p style="margin-top:1.25rem;color:#33384A;line-height:1.8">Pour toute question, <a href="${(typeof Newsletter !== 'undefined' && Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/')}#contact" style="color:#9B2335;font-weight:600">contactez-nous</a>.</p>`;
        enBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Update on your return request</h2>
        <p style="color:#33384A;line-height:1.8">Hello ${_e(name)},</p>
        <p style="color:#33384A;line-height:1.8">We reviewed your return request for order <strong>${_e(orderRef)}</strong>.</p>
        <p style="color:#33384A;line-height:1.8">Unfortunately, we are unable to approve this request for the following reason:</p>
        <div style="background:#fff5f5;border-left:3px solid #dc2626;padding:1rem 1.25rem;border-radius:4px;font-size:0.9rem;line-height:1.8;color:#7f1d1d">${_e(rejNoteEN||'Your request does not meet the criteria of our return policy.')}</div>
        <p style="margin-top:1.25rem;color:#33384A;line-height:1.8">For any questions, <a href="${(typeof Newsletter !== 'undefined' && Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/')}#contact" style="color:#9B2335;font-weight:600">contact us</a>.</p>`;
      } else if (newStatus==='in_transit') {
        subjectFR = `Nous suivons votre colis de retour (${orderRef})`;
        subjectEN = `We are tracking your return parcel (${orderRef})`;
        frBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Numéro de suivi enregistré 📦</h2>
        <p style="color:#33384A;line-height:1.8">Bonjour ${_e(name)},</p>
        <p style="color:#33384A;line-height:1.8">Nous avons bien enregistré votre numéro de suivi pour le retour de la commande <strong>${_e(orderRef)}</strong>.</p>
        ${r.trackingCarrier?`<p style="color:#555">Transporteur : <strong>${_e(r.trackingCarrier)}</strong></p>`:''}
        ${r.trackingNumber?`<p style="color:#555">Numéro de suivi : <strong style="font-family:monospace">${_e(r.trackingNumber)}</strong></p>`:''}
        <p style="color:#33384A;line-height:1.8">Nous traiterons votre retour dès réception. Vous recevrez une confirmation à ce moment.</p>`;
        enBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Tracking number registered 📦</h2>
        <p style="color:#33384A;line-height:1.8">Hello ${_e(name)},</p>
        <p style="color:#33384A;line-height:1.8">We have recorded your tracking number for the return of order <strong>${_e(orderRef)}</strong>.</p>
        ${r.trackingCarrier?`<p style="color:#555">Carrier: <strong>${_e(r.trackingCarrier)}</strong></p>`:''}
        ${r.trackingNumber?`<p style="color:#555">Tracking number: <strong style="font-family:monospace">${_e(r.trackingNumber)}</strong></p>`:''}
        <p style="color:#33384A;line-height:1.8">We will process your return upon receipt. You will receive a confirmation at that time.</p>`;
      } else if (newStatus==='received') {
        subjectFR = `Nous avons bien reçu votre colis de retour (${orderRef})`;
        subjectEN = `We have received your return parcel (${orderRef})`;
        frBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Colis reçu ! 📬</h2>
        <p style="color:#33384A;line-height:1.8">Bonjour ${_e(name)},</p>
        <p style="color:#33384A;line-height:1.8">Nous avons bien reçu votre colis pour la commande <strong>${_e(orderRef)}</strong>. Votre dossier est en cours de traitement.</p>
        <p style="color:#33384A;line-height:1.8">Conformément à notre politique de retour, le remboursement est traité dans un délai de <strong>5 à 7 jours ouvrables</strong> au moyen de paiement original (<strong>1 à 2 jours ouvrables</strong> pour un crédit boutique) suivant l'approbation de votre retour.</p>`;
        enBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Package received! 📬</h2>
        <p style="color:#33384A;line-height:1.8">Hello ${_e(name)},</p>
        <p style="color:#33384A;line-height:1.8">We have received your package for order <strong>${_e(orderRef)}</strong>. Your file is being processed.</p>
        <p style="color:#33384A;line-height:1.8">Per our return policy, refunds are processed within <strong>5 to 7 business days</strong> to the original payment method (<strong>1 to 2 business days</strong> for store credit) following approval of your return.</p>`;
      } else if (newStatus==='refunded'||newStatus==='completed') {
        const adminNotesEN = await _trToEN(r.adminNotes);
        subjectFR = `Votre retour est terminé (${orderRef})`;
        subjectEN = `Your return is complete (${orderRef})`;
        frBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Retour traité avec succès ✅</h2>
        <p style="color:#33384A;line-height:1.8">Bonjour ${_e(name)},</p>
        <p style="color:#33384A;line-height:1.8">Votre retour pour la commande <strong>${_e(orderRef)}</strong> a été traité avec succès.</p>
        ${r.adminNotes?`<p style="color:#33384A;line-height:1.8">Note : <em>${_e(r.adminNotes)}</em></p>`:''}
        ${_storeCreditEmailBlock(opts.credit, false)}
        <p style="color:#33384A;line-height:1.8">Merci de votre confiance. Au plaisir de vous revoir !</p>`;
        enBody = `<h2 style="font-family:Georgia,serif;color:#1C2541;margin:0 0 1rem">Return processed successfully ✅</h2>
        <p style="color:#33384A;line-height:1.8">Hello ${_e(name)},</p>
        <p style="color:#33384A;line-height:1.8">Your return for order <strong>${_e(orderRef)}</strong> has been processed successfully.</p>
        ${adminNotesEN?`<p style="color:#33384A;line-height:1.8">Note: <em>${_e(adminNotesEN)}</em></p>`:''}
        ${_storeCreditEmailBlock(opts.credit, true)}
        <p style="color:#33384A;line-height:1.8">Thank you for your trust. We look forward to seeing you again!</p>`;
      } else { return; }
      /* ══ LE CADRE COMMUN DES COURRIELS DE RETOUR (refait le 2026-10-06, sa demande :
         « plus clair, traduit, liens valides ») : en tête, OÙ en est le retour (étapes) et
         QUOI est retourné (articles) ; en pied, « Suivre mon retour » et « Nous joindre ».
         Chaque lien est bâti sur l'adresse de la boutique — jamais une valeur absente. */
      const _baseRet = (typeof Newsletter !== 'undefined' && Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/');
      const _ETAPES = [['requested', 'Demande', 'Request'], ['approved', 'Approuvé', 'Approved'], ['in_transit', 'En route', 'On its way'], ['received', 'Reçu', 'Received'], ['refunded', 'Remboursé', 'Refunded']];
      const _rang = { requested: 0, pending: 0, approved: 1, in_transit: 2, received: 3, refunded: 4, completed: 4 }[newStatus];
      const _etapes = (en) => {
        if (newStatus === 'rejected' || newStatus === 'expired_rejected') {
          return `<p style="margin:0 0 16px"><span style="display:inline-block;background:#FBE9EC;color:#9B2335;border-radius:999px;padding:5px 14px;font-size:12px;font-weight:700;letter-spacing:.5px">${en ? (newStatus === 'rejected' ? 'NOT APPROVED' : 'CANCELLED') : (newStatus === 'rejected' ? 'NON APPROUVÉ' : 'ANNULÉ')}</span></p>`;
        }
        if (_rang == null) return '';
        return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 18px"><tr>'
          + _ETAPES.map((e, i) => {
              const fait = i <= _rang, actuel = i === _rang;
              return `<td align="center" style="padding:0 2px;vertical-align:top;width:20%"><div style="height:6px;border-radius:3px;background:${fait ? '#1C2541' : '#E6DCC9'}"></div>`
                + `<div style="margin-top:6px;font-size:11px;letter-spacing:.3px;color:${actuel ? '#1C2541' : (fait ? '#33384A' : '#6B7080')};font-weight:${actuel ? '700' : '400'}">${en ? e[2] : e[1]}</div></td>`;
            }).join('') + '</tr></table>';
      };
      const _fmt$ = (v) => (Math.round((parseFloat(v) || 0) * 100) / 100).toFixed(2).replace('.', ',') + ' $';
      const _articlesRet = (en) => {
        const it = Array.isArray(r.items) ? r.items : [];
        if (!it.length) return '';
        return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 18px;border:1px solid #EFE8DD">'
          + `<tr style="background:#F6F1EA"><td style="padding:7px 10px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#6B7080">${en ? 'Returned item' : 'Article retourné'}</td><td style="padding:7px 10px;font-size:11px;letter-spacing:1px;text-transform:uppercase;color:#6B7080;text-align:right">${en ? 'Qty' : 'Qté'}</td></tr>`
          + it.map((x) => `<tr><td style="padding:8px 10px;border-top:1px solid #EFE8DD;font-size:14px;color:#1C2541">${_e(x.name || '')}${[x.size, x.color].filter(Boolean).length ? `<div style="font-size:12px;color:#6B7080">${_e([x.size, x.color].filter(Boolean).join(' · '))}${x.price ? ' · ' + _fmt$(x.price) : ''}</div>` : ''}</td><td align="right" style="padding:8px 10px;border-top:1px solid #EFE8DD;text-align:right;font-size:14px;color:#33384A">${parseInt(x.quantity || x.qty || 1, 10)}</td></tr>`).join('')
          + '</table>';
      };
      const _piedRet = (en) => `<p style="margin:22px 0 8px"><a href="${_baseRet}#account?tab=returns" style="display:inline-block;background:#1C2541;color:#ffffff;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:600;font-size:14px">${en ? 'Track my return' : 'Suivre mon retour'}</a></p>`
        + `<p style="margin:0;font-size:13px;color:#6B7080">${en ? 'A question?' : 'Une question ?'} <a href="${_baseRet}#contact" style="color:#9B2335;font-weight:600">${en ? 'Contact us' : 'Écrivez-nous'}</a> · ${en ? 'Order' : 'Commande'} ${_e(orderRef)}</p>`;
      // Le titre de chaque état reste en tête ; le cadre l'entoure.
      const _avecCadre = (corps, en) => {
        const i = corps.indexOf('</h2>');
        const tete = i >= 0 ? corps.slice(0, i + 5) : '';
        const reste = i >= 0 ? corps.slice(i + 5) : corps;
        return tete + _etapes(en) + _articlesRet(en) + reste + _piedRet(en);
      };
      frBody = _avecCadre(frBody, false);
      enBody = _avecCadre(enBody, true);
      const biBody = Newsletter.emailBodyFor ? Newsletter.emailBodyFor(frBody, enBody, _lctx) : frBody;
      const subject = Newsletter.emailSubjectFor ? Newsletter.emailSubjectFor(subjectFR, subjectEN, _lctx) : subjectFR;
      const attachments = (newStatus==='approved' && (r.cpLabelPdf || r.labelPdfDataUrl))
        ? [{ filename: `etiquette-retour-${(r.orderNum||r.orderId)}.pdf`, content: r.cpLabelPdf || r.labelPdfDataUrl.split(',').pop() }]
        : undefined;
      await Newsletter.apiSend(to, subject, Newsletter._wrap(biBody, null, 'return'), (Newsletter.fromTransactionnel ? Newsletter.fromTransactionnel() : undefined), attachments);
      return true;
    } catch(e) { console.warn('[ReturnEmail]',e.message); throw e; }
  };
const _retourCourriel = async (id, statut, noteRefus, credit) => {
    const r = _getReturnRequests().find(x=>x.id===id) || DB.getReturnArchive().find(x=>x.id===id);
    if (!r) return { envoye: false, erreur: 'introuvable' };
    try { return { envoye: await _sendReturnEmail(r, statut, { rejectionNote: noteRefus || '', credit: credit || null }) }; }
    catch (e) { return { envoye: false, erreur: (e && e.message) || 'erreur Resend' }; }
  };
return { _livreDocumentCoeur, _modRecuperer, _posFileEnvoyer, _retourCourriel, _sendBackInStockEmails, _sendShippingEmail, checkCustomerInactivity, renderSection };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;

return {  };
})();
return { ImageTools, Newsletter, Vehicules, Tax, Promo, Payments, GrandLivre, Expenses, Compta, Cart, Photos, Billing, Currency, Loyalty, Social, ImportFournisseur, PontInterne, Analytics, Admin, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["billing","blacklist","expenses","giftcards","inventory","newsletter","orders","photos","photos:edit","products","shipping","staff"] };
};
