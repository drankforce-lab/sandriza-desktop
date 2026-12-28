'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/configuration.js) depuis tax.js, conformite.js, payments.js, admin.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout, FileReader, _applyThemes, ImageTools, document, location } = env;
const _lsSetOrig = env.turso._lsSetOrig;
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
const bt                   = (action, params) => call('bt', Object.assign({}, params || {}, { action: String(action || '') }));
let _carriersFullLoaded = false;
let _carriersAttempted  = false;
const carriersFullLoaded = () => _carriersFullLoaded;
const carriersFetchFull  = (token) => call('carriers_fetch_full', token ? { session: token } : {});
const carriersForceReload = async (token) => {
    const json = await carriersFetchFull(token); // lève sur !res.ok (voir call)
    const carriers = (json && json.carriers && typeof json.carriers === 'object') ? json.carriers : {};
    _lsSetOrig('elg_carriers_cfg', JSON.stringify(carriers)); // _lsSetOrig → pas de re-push
    _carriersFullLoaded = true; // fetch réussi → état autoritatif détenu → sauvegarde sûre
    _carriersAttempted  = true;
    return carriers;
  };
let _productsAttempted = false;
const gaSave = (cfg) => call('ga_save', { cfg });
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
const _SERVER_OWNED = [
    'giftcards', 'promos', 'coupons', 'expenses', 'acct_contacts', 'ecritures', 'budgets',
    'vehicules', 'deplacements', 'veh_changements', 'rappels', 'objectifs', 'emp_fiches', 'emp_horaires', 'emp_pointages', 'relances', 'fermetures', 'atelier_modeles', 'fibres_analyses', 'fibres_impressions', 'encan_seances', 'import_fiches',
    'warehouses', 'pickups', 'stock_notifs', 'stock_transferts', 'bons_commande', 'lieux',
    /* ⚠ ÉCRITES PAR `js-error.php`, JAMAIS par le navigateur. Les pousser en
       bloc depuis un cache effacerait le journal des erreurs des autres postes
       — et ce cache est vide chez tout le monde, la clé étant privée. */
    'js_errors', 'js_err_rl',
    'rec_rules', 'rec_manual', 'rec_deleted',
    'tax_rules',
    'promo_designs', 'promo_formats', 'promo_print_log', 'logo_library', 'print_log',
    'contact_submissions', 'support_tickets', 'return_reqs', 'return_reqs_archive',
    'nl_subs', 'nl_enroll', 'nl_logs', 'chat_sessions', 'chat_ratings',
    'survey_responses', 'survey_invites', 'audit_logs', 'privacy_incidents',
    // Photothèque : le serveur fusionne entrée par entrée (config_list_upsert).
    'photo_lib',
    // Annuaire des fournisseurs de dépenses : même mécanisme, même raison.
    'expense_vendors',
  ];
const _PUSH_EXCLUDE = new Set(['carriers_cfg', 'ga_cfg', 'nl_cfg', 'nl_camps', 'nl_enroll', ..._PRIVATE_KEYS, ..._SERVER_OWNED]);
const pushAll = async () => {
    const entries = [];
    let held = 0;
    Object.entries(_CFG_MAP).forEach(([tk, lsk]) => {
      if (_PUSH_EXCLUDE.has(tk)) { if (localStorage.getItem(lsk) != null) held++; return; }
      const val = localStorage.getItem(lsk);
      if (val != null) entries.push({ key: tk, value: val });
    });
    if (entries.length) await call('push_all', { entries });
    return { pushed: entries.length, held };
  };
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
const setConfig = (key, value) => _reliableCall('set_config', { key, value }, 'configuration : ' + key);
const reliableConfigSave = async (tursoKey, value) => {
    const s = (typeof value === 'string') ? value : JSON.stringify(value);
    try { await setConfig(tursoKey, s); return true; }
    catch { return false; }
  };
const gcValidate = (code) => call('gc_validate', { code });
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
const cfgVersion = async (key, lsKey, value) => {
    let prev = null; try { prev = JSON.parse(localStorage.getItem(lsKey) || 'null'); } catch (e) { prev = null; }
    const r = await marketing('cfg_cas', { key, prev, value });
    if (r.ok) { try { _lsSetOrig(lsKey, typeof value === 'string' ? value : JSON.stringify(value)); } catch (e) {} return { ok: true }; }
    if (r.status === 409 && r.error === 'config_stale') {
      try { if (r.actuel !== undefined) _lsSetOrig(lsKey, JSON.stringify(r.actuel)); } catch (e) {}
      return { stale: true, actuel: r.actuel };
    }
    return { ok: false, error: r.error };
  };
const configCas = async (key, prev, value) => {
    try { await call('config_cas', { key, prev, value }); return { ok: true }; }
    catch (e) {
      const d = (e && e.data) || {};
      if (d.error === 'config_stale') return { stale: true, current: d.current, by: d.by || '', at: d.at || '' };
      return { ok: false, error: (e && e.message) || 'échec' };
    }
  };
const vipCodes       = (mode) => call('vip_codes', { mode: mode === 'envoyer' ? 'envoyer' : 'etat' });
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
const _notifyLocked = (table, e) => {
    let who = '';
    try { who = (JSON.parse(String(e.detail || '{}')).staffName) || ''; } catch {}
    const quoi = { orders: 'Cette commande', refunds: 'Ce remboursement', users: 'Cette fiche client',
                   products: 'Ce produit', invoices: 'Cette facture', store_credits: 'Ce crédit' }[table] || 'Cet enregistrement';
    try {
      Toast.show('🔒 ' + quoi + ' est pris par un collègue — votre modification n\'a PAS été appliquée. '
        + 'Réessayez dans un moment.', 'warning', 11000);
    } catch {}
  };
const upsert = (table, id, obj, billet, extra) =>
    _reliableCall('upsert', Object.assign({ table, id, data: JSON.stringify(obj) },
      billet ? { emailBillet: billet } : {}, extra || {}), 'table ' + table)
      .then(r => { _seenAdd(table, id); return r; })
      .catch(e => { if (isLockedError(e)) _notifyLocked(table, e); throw e; });
const test = async () => {
    console.log('[Turso] Test de connexion (via proxy)...');
    try {
      const json = await call('test');
      console.log('[Turso] Réponse complète :', JSON.stringify(json, null, 2));
      console.log('[Turso] ✅ Connexion OK');
      return json;
    } catch (e) {
      console.error('[Turso] ❌ Erreur réseau :', e.message, e);
      return null;
    }
  };
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, bt, configEntree, carriersForceReload, carriersFullLoaded, cfgVersion, syncPrivateList, upsert, _CFG_MAP, vipCodes, reliableConfigSave, gaSave, configCas, test, pushAll, fetchAll, gcValidate, upsertPatch, signalerEchec });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const set    = (k, v) => localStorage.setItem(k, JSON.stringify(v));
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
const saveProducts   = p  => set(keys.products, p);
const updateProduct = (id, data) => {
    /* La PREMIÈRE mise en vente se date (2026-10-07) : un produit créé hors vente puis activé
       commence son accès anticipé au jour de son activation, pas de sa création. */
    /* ⚠ (2026-10-26, sa Chemise Walla : « retirée de la vente, puis remise : on me dit qu elle est en vente, mais
       elle ne paraît pas ») UNE REMISE EN VENTE N EST PAS UN LANCEMENT. Un produit d avant l accès anticipé
       (2026-10-07) n a pas de misEnVenteLe : le remettre en vente le datait d AUJOURD HUI, et l accès anticipé de
       48 h le cachait aux visiteurs pendant que tous les écrans du personnel le disaient « en vente ». Désormais :
       ① un produit RETIRÉ garde sa date de mise en vente (misEnVenteLe ← createdAt s il n en a pas) ;
       ② un produit créé avant le 2026-10-07 n est jamais redaté. Seul un produit créé hors vente, puis activé
       pour la première fois, commence son accès anticipé à son activation. */
    try {
      const _av = getProducts().find((x) => x.id === id);
      if (_av && data && data.active === false && _av.active !== false && !_av.misEnVenteLe && _av.createdAt) data = { ...data, misEnVenteLe: _av.createdAt };
      if (_av && data && data.active === true && !_av.active && !_av.misEnVenteLe && !(String(_av.createdAt || '') < '2026-10-07')) data = { ...data, misEnVenteLe: new Date().toISOString() };
    } catch (e) {}
    const prods = getProducts(); const i = prods.findIndex(p => p.id === id);
    if (i < 0) return null;
    if (data.active === true && prods[i].active === false) data = { ...data, badgeResetAt: new Date().toISOString() };
    prods[i] = { ...prods[i], ...data }; saveProducts(prods);
    /* ⚠ (2026-10-15, audit des entrées) SEULS LES CHAMPS TOUCHÉS partent (upsertPatch) : on renvoyait la
       ligne ENTIÈRE de la copie du poste — un SKU renuméroté, une vente finale cochée ou un prix de marge
       remettaient le STOCK et le prix de cette copie, effaçant une vente ou un réassort faits ailleurs
       entre-temps. La ligne entière ne part plus que pour un produit jamais poussé (absent du nuage). */
    const _ligne = prods[i];
    TursoDB.upsertPatch('products', id, data, null).then((r) => {
      if (r && r.absent) return TursoDB.upsert('products', id, _ligne);
      if (r && !r.ok && !r.conflit) { TursoDB.signalerEchec('produit ' + (_ligne.name || id), r.erreur); throw new Error(r.erreur || 'échec'); }
    }).catch(_logEchec('upsert products'));
    return prods[i];
  };
const getCollections    = () => { try { return JSON.parse(localStorage.getItem('elg_collections')) || []; } catch { return []; } };
const _staffSessionActive = () => {
    try { return !!(typeof Staff !== 'undefined' && Staff.getSession && Staff.getSession()); } catch { return false; }
  };
const _PAYS_BRUT = 'AF:Afghanistan|ZA:Afrique du Sud|AL:Albanie|DZ:Algérie|DE:Allemagne|AD:Andorre|AO:Angola|AG:Antigua-et-Barbuda|SA:Arabie saoudite|AR:Argentine|AM:Arménie|AU:Australie|AT:Autriche|AZ:Azerbaïdjan|BS:Bahamas|BH:Bahreïn|BD:Bangladesh|BB:Barbade|BE:Belgique|BZ:Belize|BJ:Bénin|BM:Bermudes|BT:Bhoutan|BY:Biélorussie|BO:Bolivie|BA:Bosnie-Herzégovine|BW:Botswana|BR:Brésil|BN:Brunei|BG:Bulgarie|BF:Burkina Faso|BI:Burundi|KH:Cambodge|CM:Cameroun|CA:Canada|CV:Cap-Vert|CL:Chili|CN:Chine|CY:Chypre|CO:Colombie|KM:Comores|CG:Congo|CD:Congo (RDC)|KR:Corée du Sud|CR:Costa Rica|CI:Côte d’Ivoire|HR:Croatie|CU:Cuba|DK:Danemark|DJ:Djibouti|DM:Dominique|EG:Égypte|AE:Émirats arabes unis|EC:Équateur|ER:Érythrée|ES:Espagne|EE:Estonie|SZ:Eswatini|US:États-Unis|ET:Éthiopie|FJ:Fidji|FI:Finlande|FR:France|GA:Gabon|GM:Gambie|GE:Géorgie|GH:Ghana|GI:Gibraltar|GR:Grèce|GD:Grenade|GL:Groenland|GP:Guadeloupe|GT:Guatemala|GN:Guinée|GQ:Guinée équatoriale|GW:Guinée-Bissau|GY:Guyana|GF:Guyane française|HT:Haïti|HN:Honduras|HK:Hong Kong|HU:Hongrie|IN:Inde|ID:Indonésie|IQ:Irak|IR:Iran|IE:Irlande|IS:Islande|IL:Israël|IT:Italie|JM:Jamaïque|JP:Japon|JO:Jordanie|KZ:Kazakhstan|KE:Kenya|KG:Kirghizistan|KI:Kiribati|KW:Koweït|LA:Laos|LS:Lesotho|LV:Lettonie|LB:Liban|LR:Liberia|LY:Libye|LI:Liechtenstein|LT:Lituanie|LU:Luxembourg|MK:Macédoine du Nord|MG:Madagascar|MY:Malaisie|MW:Malawi|MV:Maldives|ML:Mali|MT:Malte|MA:Maroc|MQ:Martinique|MU:Maurice|MR:Mauritanie|MX:Mexique|MD:Moldavie|MC:Monaco|MN:Mongolie|ME:Monténégro|MZ:Mozambique|MM:Myanmar|NA:Namibie|NP:Népal|NI:Nicaragua|NE:Niger|NG:Nigeria|NO:Norvège|NC:Nouvelle-Calédonie|NZ:Nouvelle-Zélande|OM:Oman|UG:Ouganda|UZ:Ouzbékistan|PK:Pakistan|PA:Panama|PG:Papouasie-Nouvelle-Guinée|PY:Paraguay|NL:Pays-Bas|PE:Pérou|PH:Philippines|PL:Pologne|PF:Polynésie française|PR:Porto Rico|PT:Portugal|QA:Qatar|DO:République dominicaine|RE:La Réunion|RO:Roumanie|GB:Royaume-Uni|RU:Russie|RW:Rwanda|LC:Sainte-Lucie|SM:Saint-Marin|VC:Saint-Vincent-et-les-Grenadines|SV:Salvador|WS:Samoa|ST:Sao Tomé-et-Principe|SN:Sénégal|RS:Serbie|SC:Seychelles|SL:Sierra Leone|SG:Singapour|SK:Slovaquie|SI:Slovénie|SO:Somalie|SD:Soudan|LK:Sri Lanka|CH:Suisse|SR:Suriname|SE:Suède|SY:Syrie|TW:Taïwan|TZ:Tanzanie|TD:Tchad|CZ:Tchéquie|TH:Thaïlande|TL:Timor oriental|TG:Togo|TO:Tonga|TT:Trinité-et-Tobago|TN:Tunisie|TM:Turkménistan|TR:Turquie|UA:Ukraine|UY:Uruguay|VU:Vanuatu|VE:Venezuela|VN:Viêt Nam|YE:Yémen|ZM:Zambie|ZW:Zimbabwe';
const COUNTRIES = _PAYS_BRUT.split('|').map((s) => {
    const i = s.indexOf(':');
    return { code: s.slice(0, i), nom: s.slice(i + 1) };
  }).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
const US_STATES = { AL:'Alabama', AK:'Alaska', AZ:'Arizona', AR:'Arkansas', CA:'Californie',
    CO:'Colorado', CT:'Connecticut', DE:'Delaware', FL:'Floride', GA:'Géorgie', HI:'Hawaï',
    ID:'Idaho', IL:'Illinois', IN:'Indiana', IA:'Iowa', KS:'Kansas', KY:'Kentucky', LA:'Louisiane',
    ME:'Maine', MD:'Maryland', MA:'Massachusetts', MI:'Michigan', MN:'Minnesota', MS:'Mississippi',
    MO:'Missouri', MT:'Montana', NE:'Nebraska', NV:'Nevada', NH:'New Hampshire', NJ:'New Jersey',
    NM:'Nouveau-Mexique', NY:'New York', NC:'Caroline du Nord', ND:'Dakota du Nord', OH:'Ohio',
    OK:'Oklahoma', OR:'Oregon', PA:'Pennsylvanie', RI:'Rhode Island', SC:'Caroline du Sud',
    SD:'Dakota du Sud', TN:'Tennessee', TX:'Texas', UT:'Utah', VT:'Vermont', VA:'Virginie',
    WA:'Washington', WV:'Virginie-Occidentale', WI:'Wisconsin', WY:'Wyoming', DC:'District de Columbia' };
const usStateName = (code) => US_STATES[String(code || '').toUpperCase()] || String(code || '');
const getIntlShip = () => {
    let o = null;
    try { o = JSON.parse(localStorage.getItem('elg_intl_ship') || 'null'); } catch { o = null; }
    return { exclus: (o && Array.isArray(o.exclus)) ? o.exclus.map((c) => String(c).toUpperCase()) : [] };
  };
const saveIntlExclusions = async (liste) => {
    const c = { exclus: Array.from(new Set((liste || []).map((x) => String(x).toUpperCase()))).sort() };
    const s = JSON.stringify(c);
    try { localStorage.setItem('elg_intl_ship', s); } catch (e) {}
    try { await TursoDB.setConfig('intl_ship', s); return { ok: true }; }
    catch (e) { return { ok: false, error: String((e && e.message) || e) }; }
  };
const _SHIP_DEFAULTS = { freeThreshold: 100, freeThresholdIntl: 150, shippingCost: 14.99, international: false, priorityCost: 0 };
const getShippingConfig = () => {
    try {
      const raw = localStorage.getItem('elg_shipping_cfg');
      const c = raw ? { ..._SHIP_DEFAULTS, ...JSON.parse(raw) } : { ..._SHIP_DEFAULTS };
      delete c.canadaGratuit;
      return c;
    } catch { return { ..._SHIP_DEFAULTS }; }
  };
const getCarriersConfig = () => { try { const r = localStorage.getItem('elg_carriers_cfg'); return r ? JSON.parse(r) : {}; } catch { return {}; } };
const _mergeCarrierSecrets = (formCfg, serverCfg) => {
    const out = { ...(serverCfg || {}) };
    Object.keys(formCfg || {}).forEach((carrier) => {
      const f = formCfg[carrier] || {};
      const s = (serverCfg && serverCfg[carrier]) || {};
      const merged = { ...s };
      Object.keys(f).forEach((k) => {
        const v = f[k];
        if (typeof v === 'string' && v.trim() === '' && s[k] !== undefined && s[k] !== '') {
          merged[k] = s[k]; // champ vide + secret serveur existant → conserver
        } else {
          merged[k] = v;    // valeur saisie / booléen / nombre → le formulaire fait foi
        }
      });
      out[carrier] = merged;
    });
    return out;
  };
const saveCarriersConfig = async (cfg) => {
    const _full = () => (typeof TursoDB !== 'undefined' && TursoDB.carriersFullLoaded && TursoDB.carriersFullLoaded());
    // Cas dégradé : config complète pas encore chargée → on réessaie maintenant.
    if (!_full() && typeof TursoDB !== 'undefined' && TursoDB.carriersForceReload) {
      try {
        const serverCfg = await TursoDB.carriersForceReload();
        cfg = _mergeCarrierSecrets(cfg, serverCfg); // préserve les secrets non touchés
      } catch (e) {
        // Rechargement impossible (ex. 'unauthorized' : session personnel expirée
        // ou évincée). Sauvegarde locale seulement + VRAI motif (pas « rechargez »).
        _lsSetOrig('elg_carriers_cfg', JSON.stringify(cfg));
        if (typeof Toast !== 'undefined') {
          const why = (e && e.message === 'unauthorized')
            ? 'session personnel invalide ou expirée — déconnectez-vous puis reconnectez-vous au panneau personnel'
            : ('détail : ' + ((e && e.message) || 'inconnu'));
          Toast.show('⚠ Identifiants transporteurs gardés localement seulement (' + why + ').', 'error', 11000);
        }
        return { ok: false, reason: (e && e.message) || 'reload_failed' };
      }
    }
    _lsSetOrig('elg_carriers_cfg', JSON.stringify(cfg)); // _lsSetOrig : on gère le push nous-mêmes
    if (_full()) {
      try {
        await TursoDB.setConfig('carriers_cfg', JSON.stringify(cfg)); // _reliableCall alerte déjà en cas d'échec
        return { ok: true };
      } catch (e) {
        return { ok: false, reason: (e && e.message) || 'push_failed' };
      }
    }
    // Garde-fou (ne devrait plus arriver après le force reload ci-dessus).
    if (typeof Toast !== 'undefined') {
      Toast.show('⚠ Identifiants transporteurs non rechargés — gardés localement. Rechargez la page et réessayez.', 'error', 11000);
    }
    return { ok: false, reason: 'not_full' };
  };
const getGaConfig = () => { try { const r = localStorage.getItem('elg_ga_cfg'); return r ? JSON.parse(r) : {}; } catch { return {}; } };
const saveGaConfig = (cfg) => {
    const prev = getGaConfig();
    const cache = { ...cfg };
    cache.hasServiceAccount = !!cfg.serviceAccountJson || !!prev.hasServiceAccount;
    delete cache.serviceAccountJson;
    _lsSetOrig('elg_ga_cfg', JSON.stringify(cache));
    return TursoDB.gaSave(cfg);
  };
const saveShippingConfig = (cfg) => {
    // Fusion avec l'existant : un écrivain qui ne connaît pas un champ (ex. le seuil international) ne l'efface pas.
    const merged = { ..._SHIP_DEFAULTS, ...getShippingConfig(), ...cfg };
    delete merged.canadaGratuit;   // ne jamais le réécrire, même s'il arrive dans `cfg`
    /* (2026-10-25, audit F1) UNE seule poussée (le `setItem` la refaisait en double) et son VERDICT rendu :
       true quand le serveur a pris les frais, false sinon — la copie d'avant revient alors au miroir. */
    const _avant = (() => { try { return localStorage.getItem('elg_shipping_cfg'); } catch (e) { return null; } })();
    TursoDB.setLocalOnly('elg_shipping_cfg', JSON.stringify(merged));
    return TursoDB.setConfig('ship_cfg', JSON.stringify(merged)).then(() => true, (e) => {
      _logEchec('setConfig ship_cfg')(e);
      try { if (_avant === null) localStorage.removeItem('elg_shipping_cfg'); else TursoDB.setLocalOnly('elg_shipping_cfg', _avant); } catch (x) {}
      return false;
    });
  };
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
const VIP_DEFAUT = {
    actif: false,
    titre: 'Soyez la première',
    titreEN: 'Be the first',
    texte: 'Inscrivez-vous à notre liste VIP pour apprendre avant tout le monde la date de notre ouverture. Le jour venu, vous recevrez par courriel un code unique de 15 % sur votre première commande.',
    texteEN: 'Join our VIP list to be the first to know when we open. On opening day, you will receive a unique code by email for 15% off your first order.',
    rabaisPct: 15,
    validiteJours: 30,
  };
const getVipCfg = () => {
    let c = {};
    try { c = JSON.parse(localStorage.getItem('elg_vip_cfg') || '{}') || {}; } catch { c = {}; }
    const r = Object.assign({}, VIP_DEFAUT, (c && typeof c === 'object') ? c : {});
    r.actif = r.actif === true;
    r.rabaisPct = Math.min(90, Math.max(1, parseInt(r.rabaisPct, 10) || VIP_DEFAUT.rabaisPct));
    r.validiteJours = Math.min(365, Math.max(1, parseInt(r.validiteJours, 10) || VIP_DEFAUT.validiteJours));
    return r;
  };
const _NAV_DEFAULTS = () => [
    { id: 'vetements', label: 'Vêtements', labelEN: 'Clothing', href: '#shop', fixed: true, visible: true, mega: true, cabineAjoutee: true, styleAjoute: true, children: [],
      columns: [
        { title: 'Robes', titleEN: 'Dresses', href: '#shop?cat=robes', items: [
          { label: 'Toutes les robes',   labelEN: 'All Dresses',        href: '#shop?cat=robes' },
          { label: 'Nouvelles robes',    labelEN: 'New Dresses',        href: '#shop?cat=robes&tag=Nouveau' },
        ]},
        { title: 'Hauts', titleEN: 'Tops', href: '#shop?cat=hauts', items: [
          { label: 'Hauts & Blouses',    labelEN: 'Tops & Blouses',     href: '#shop?cat=hauts' },
          { label: 'Manteaux & Vestes',  labelEN: 'Coats & Jackets',    href: '#shop?cat=manteaux' },
        ]},
        { title: 'Bas', titleEN: 'Bottoms', href: '#shop?cat=pantalons', items: [
          { label: 'Pantalons & Jeans',  labelEN: 'Pants & Jeans',      href: '#shop?cat=pantalons' },
          { label: 'Jupes',              labelEN: 'Skirts',              href: '#shop?cat=jupes' },
        ]},
        { title: 'En vedette', titleEN: 'Featured', href: '#shop?tag=Nouveau', items: [
          { label: 'Nouveautés',           labelEN: 'New In',      href: '#shop?tag=Nouveau' },
          { label: 'Soldes / Liquidation', labelEN: 'Sale / Clearance',  href: '#shop?sale=1' },
          { label: 'Ventes finales',       labelEN: 'Final Sales',       href: '#shop?finalSale=1' },
          { label: 'Tous les vêtements',   labelEN: 'All Clothing',      href: '#shop' },
          { label: 'Cabine d’essayage',    labelEN: 'Fitting room',      href: '#cabine' },
          { label: 'Trouver mon style',    labelEN: 'Find my style',     href: '#style' },
        ]},
      ]
    },
    { id: 'nouveautes',  label: 'Nouveautés',  labelEN: 'New In',  href: '#shop?tag=Nouveau',       fixed: true, visible: true, children: [] },
    { id: 'soldes',      label: 'Soldes',       labelEN: 'Sale',          href: '#shop?sale=1',            fixed: true, visible: true, children: [] },
    { id: 'accessoires', label: 'Accessoires',  labelEN: 'Accessories',   href: '#shop?cat=accessoires',   fixed: true, visible: true, children: [] },
  ];
const getNavConfig = () => {
    try {
      const r = localStorage.getItem('elg_nav_cfg');
      // ⚠ LES DÉFAUTS RESTENT LOCAUX (2026-07-30). Ils partaient vers Turso dès
      // que le miroir était vide — donc au premier chargement de n'importe quel
      // navigateur, `render()` ayant lieu AVANT `await fetchAll()`. Le menu
      // personnalisé de la boutique était ainsi remplacé par les défauts, par un
      // visiteur de passage. Seul `saveNavConfig` (bouton Enregistrer) écrit.
      const _saveDefaults = () => { const d = _NAV_DEFAULTS(); _lsSetOrig('elg_nav_cfg', JSON.stringify(d)); return d; };
      if (!r) return _saveDefaults();
      const cfg = JSON.parse(r);
      if (!Array.isArray(cfg) || !cfg.length) return _saveDefaults();
      if (cfg.some(it => it.id === 'chaussures')) {
        const migrated = cfg.map(it => it.id === 'chaussures' ? { ...it, id: 'accessoires', label: 'Accessoires', labelEN: 'Accessories', href: '#shop?cat=accessoires' } : it);
        _lsSetOrig('elg_nav_cfg', JSON.stringify(migrated));
        if (_staffSessionActive()) TursoDB.setConfig('nav_cfg', JSON.stringify(migrated)).catch(() => {});
        return migrated;
      }
      if (!cfg.some(it => it.id === 'vetements' && it.mega)) return _saveDefaults();
      // Migration: "Soldes" → "Soldes / Liquidation" + ajout "Ventes finales" dans En vedette
      const needsFinalSaleMigration = cfg.some(it => it.id === 'vetements' && it.mega && (it.columns||[]).some(col =>
        col.title === 'En vedette' && !col.items.some(ci => ci.href === '#shop?finalSale=1')
      ));
      if (needsFinalSaleMigration) {
        const migrated = cfg.map(it => {
          if (it.id !== 'vetements' || !it.mega) return it;
          return { ...it, columns: (it.columns||[]).map(col => {
            if (col.title !== 'En vedette') return col;
            const items = col.items.map(ci =>
              ci.href === '#shop?sale=1' ? { ...ci, label: 'Soldes / Liquidation', labelEN: 'Sale / Clearance' } : ci
            );
            if (!items.some(ci => ci.href === '#shop?finalSale=1')) {
              const saleIdx = items.findIndex(ci => ci.href === '#shop?sale=1');
              items.splice(saleIdx + 1, 0, { label: 'Ventes finales', labelEN: 'Final Sales', href: '#shop?finalSale=1' });
            }
            return { ...col, items };
          })};
        });
        _lsSetOrig('elg_nav_cfg', JSON.stringify(migrated));
        if (_staffSessionActive()) TursoDB.setConfig('nav_cfg', JSON.stringify(migrated)).catch(() => {});
        return migrated;
      }
      /* LIENS AJOUTÉS À LA LECTURE sous Vêtements › En vedette — la CABINE D'ESSAYAGE (2026-10-30) et « TROUVER MON
         STYLE » (2026-11-06), ses demandes. ⚠ AJOUTÉS À LA LECTURE, pas seulement enregistrés : la première version de la
         cabine ne l'écrivait que dans la copie locale, que la navigation du serveur écrasait aussitôt — le lien n'a jamais
         paru (sa remarque, au téléphone). Un poste du personnel enregistre le résultat au serveur, une fois.
         ⚠ LE MARQUEUR (`cabineAjoutee`, `styleAjoute`) est posé AVEC le lien, ou sur un menu qui l'a déjà : une fois au
         serveur, on n'ajoute plus rien. Sans lui, un lien retiré dans la fenêtre Navigation revenait à la lecture suivante
         (le cas de la cabine jusqu'au 2026-11-06). `cabineRetiree` (ancien nom) vaut aussi refus. */
      const vt = cfg.find(it => it.id === 'vetements' && it.mega);
      if (vt) {
        let v = vt, change = false;
        const _lien = (href, marqueur, item) => {
          if (v[marqueur] || (marqueur === 'cabineAjoutee' && v.cabineRetiree)) return;
          const cols = v.columns || [];
          const present = cols.some(col => (col.items || []).some(ci => ci.href === href));
          let k = cols.findIndex(col => col.title === 'En vedette'); if (k < 0) k = cols.length - 1;
          v = Object.assign({}, v, { [marqueur]: true }, present || k < 0 ? {} : { columns: cols.map((col, n) => n !== k ? col
            : Object.assign({}, col, { items: (col.items || []).concat([item]) })) });
          change = true;
        };
        _lien('#cabine', 'cabineAjoutee', { label: 'Cabine d’essayage', labelEN: 'Fitting room', href: '#cabine' });
        _lien('#style', 'styleAjoute', { label: 'Trouver mon style', labelEN: 'Find my style', href: '#style' });
        if (change) {
          const migrated = cfg.map(it => it !== vt ? it : v);
          if (_staffSessionActive()) { _lsSetOrig('elg_nav_cfg', JSON.stringify(migrated)); TursoDB.setConfig('nav_cfg', JSON.stringify(migrated)).catch(() => {}); }
          return migrated;
        }
      }
      return cfg;
    } catch { return _NAV_DEFAULTS(); }
  };
const saveNavConfigV = cfg => TursoDB.cfgVersion('nav_cfg', 'elg_nav_cfg', cfg);
let _hotCache = null;
const resetHotCache = () => { _hotCache = null; };
const getIcons = () => { try { return JSON.parse(localStorage.getItem('elg_custom_icons')) || []; } catch { return []; } };
return Object.assign({}, env.db, { getShippingConfig, saveShippingConfig, getIntlShip, COUNTRIES, US_STATES, usStateName, saveIntlExclusions, getReturnPolicyConfig, getCarriersConfig, saveCarriersConfig, getVipCfg, getIcons, getGaConfig, saveGaConfig, getNavConfig, getCollections, saveNavConfigV, updateProduct, resetHotCache });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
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
const PROV_ORDER = ['QC', 'ON', 'BC', 'AB', 'MB', 'SK', 'NS', 'NB', 'NL', 'PE', 'NT', 'NU', 'YT'];
const PROV_NAMES = {
    QC: 'Québec', ON: 'Ontario', BC: 'Colombie-Britannique', AB: 'Alberta', MB: 'Manitoba',
    SK: 'Saskatchewan', NS: 'Nouvelle-Écosse', NB: 'Nouveau-Brunswick', NL: 'Terre-Neuve-et-Labrador',
    PE: 'Île-du-Prince-Édouard', NT: 'Territoires du Nord-Ouest', NU: 'Nunavut', YT: 'Yukon',
  };
const _clone = (o) => JSON.parse(JSON.stringify(o));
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
const _canon = (v) => Array.isArray(v) ? '[' + v.map(_canon).join(',') + ']'
    : (v && typeof v === 'object') ? '{' + Object.keys(v).sort().map((k) => JSON.stringify(k) + ':' + _canon(v[k])).join(',') + '}'
    : JSON.stringify(v === undefined ? null : v);
const empreinte = (rules) => {
    const t = _canon(rules || null);
    let h = 0x811c9dc5;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  };
const saveRules = async (cfg, empreinteAttendue) => {
    let prev = null;
    try { prev = JSON.parse(localStorage.getItem('elg_tax_rules')); } catch {}
    if (empreinteAttendue && empreinte(prev) !== String(empreinteAttendue)) {
      return { ok: false, stale: true, current: prev, by: (prev && prev.updatedBy) || '', at: (prev && prev.lastReviewed) || '' };
    }
    const T = (typeof TursoDB !== 'undefined') ? TursoDB : null;
    if (!T || !T.configCas) {
      // Repli (aucune couche nuage) : au moins ne pas perdre la saisie locale.
      try { localStorage.setItem('elg_tax_rules', JSON.stringify(cfg)); } catch {}
      return { ok: false, error: 'nuage indisponible' };
    }
    const r = await T.configCas('tax_rules', prev, cfg);
    // On ne met le miroir local à jour QUE si le nuage a accepté : sinon ce poste
    // afficherait des taux qui ne sont pas ceux qui font foi, et calculerait des
    // paniers avec eux.
    if (r.ok) T.setLocalOnly('elg_tax_rules', cfg);
    else if (r.stale && r.current) T.setLocalOnly('elg_tax_rules', r.current);
    return r;
  };
return { DEFAULT_RULES, PROV_NAMES, PROV_ORDER, empreinte, getRules, saveRules };
})();
const Conformite = (() => {
const FLUX = {
    emballages: { fr: 'Emballages', en: 'Packaging' },
    textiles:   { fr: 'Textiles, linge et chaussures', en: 'Textiles, linen and footwear' },
    deee:       { fr: 'Équipements électriques (DEEE)', en: 'Electrical equipment (WEEE)' },
    piles:      { fr: 'Piles et accumulateurs', en: 'Batteries' },
  };
const PAYS_UE = {
    AT: 'Autriche', BE: 'Belgique', BG: 'Bulgarie', CY: 'Chypre', CZ: 'Tchéquie',
    DE: 'Allemagne', DK: 'Danemark', EE: 'Estonie', ES: 'Espagne', FI: 'Finlande',
    FR: 'France', GR: 'Grèce', HR: 'Croatie', HU: 'Hongrie', IE: 'Irlande',
    IT: 'Italie', LT: 'Lituanie', LU: 'Luxembourg', LV: 'Lettonie', MT: 'Malte',
    NL: 'Pays-Bas', PL: 'Pologne', PT: 'Portugal', RO: 'Roumanie', SE: 'Suède',
    SI: 'Slovénie', SK: 'Slovaquie',
  };
const estUE = (cc) => Object.prototype.hasOwnProperty.call(PAYS_UE, _cc(cc));
const _cc = (c) => (c || '').toString().trim().toUpperCase();
const _txt = (v) => (v === null || v === undefined) ? '' : String(v).trim();
const EXIGENCES_UE = [
    {
      cle: 'gpsr',
      gravite: 'bloquant',
      fr: 'Personne responsable établie dans l\'Union',
      en: 'Responsible person established in the Union',
      base: 'Règlement (UE) 2023/988 sur la sécurité générale des produits, art. 16 — applicable depuis le 13 décembre 2024',
      pourquoi_fr: 'Aucun produit ne peut être offert à un consommateur de l\'Union si aucun opérateur économique établi dans l\'Union n\'en répond. Son nom et son adresse doivent accompagner l\'offre.',
      pourquoi_en: 'No product may be offered to a consumer in the Union unless an economic operator established in the Union is answerable for it. Its name and address must accompany the offer.',
      detenu: (reg) => !!(reg && reg.responsableUE && _txt(reg.responsableUE.nom) && _txt(reg.responsableUE.adresse)),
    },
    {
      cle: 'tva',
      gravite: 'avertir',
      fr: 'TVA à l\'importation : guichet IOSS, ou droits payables à la livraison',
      en: 'Import VAT: IOSS one-stop shop, or duties payable on delivery',
      base: 'Directive 2006/112/CE, art. 369l à 369x (régime d\'importation) — seuil de 150 € de valeur intrinsèque',
      pourquoi_fr: 'Sous 150 €, le guichet IOSS permet de percevoir la TVA à la caisse ; un vendeur établi hors de l\'Union doit alors passer par un intermédiaire établi dans l\'Union. Sans IOSS, la vente reste régulière mais la TVA et les frais de dédouanement sont réclamés au client À LA LIVRAISON — et cela doit lui être dit AVANT qu\'il paie.',
      pourquoi_en: 'Below EUR 150, the IOSS scheme allows VAT to be collected at checkout; a seller established outside the Union must then act through an intermediary established in the Union. Without IOSS the sale remains lawful, but VAT and clearance fees are charged to the customer ON DELIVERY — and they must be told BEFORE they pay.',
      detenu: (reg) => !!(reg && reg.ioss && _txt(reg.ioss.numero) && _txt(reg.ioss.intermediaire)),
    },
  ];
const EXIGENCES_PAYS = {
    DE: [
      {
        cle: 'de-verpackg',
        gravite: 'bloquant',
        flux: 'emballages',
        fr: 'Immatriculation LUCID (registre des emballages) et contrat avec un système dual',
        en: 'LUCID packaging register number and dual-system contract',
        base: 'Verpackungsgesetz (VerpackG), §9 (immatriculation) et §7 (participation à un système dual)',
        pourquoi_fr: 'Quiconque met pour la première fois des marchandises emballées sur le marché allemand doit être inscrit au registre LUCID AVANT la première expédition, et avoir confié ses emballages de vente à un système dual. Tant que ce n\'est pas fait, la distribution est interdite — ce n\'est pas une amende, c\'est une interdiction de vendre.',
        pourquoi_en: 'Anyone first placing packaged goods on the German market must be listed in the LUCID register BEFORE the first shipment and must have licensed its sales packaging with a dual system. Until then, distribution is prohibited — not a fine, a ban on selling.',
        champ: 'lucid',
      },
    ],
    FR: [
      {
        cle: 'fr-uin-emballages',
        gravite: 'bloquant',
        flux: 'emballages',
        fr: 'Identifiant unique (IDU) — filière emballages ménagers',
        en: 'Unique identifier (UIN) — household packaging stream',
        base: 'Code de l\'environnement, art. L541-10-13 — identifiant unique délivré par l\'ADEME, à communiquer au consommateur',
        pourquoi_fr: 'Un vendeur non établi en France doit désigner un mandataire, adhérer à un éco-organisme de la filière et publier l\'identifiant unique reçu. L\'identifiant doit être communiqué au client — il ne suffit pas de le détenir.',
        pourquoi_en: 'A seller not established in France must appoint an authorised representative, join an approved scheme for the stream, and publish the unique identifier it receives. The identifier must be communicated to the customer — holding it is not enough.',
        champ: 'idu',
      },
      {
        cle: 'fr-uin-textiles',
        gravite: 'bloquant',
        flux: 'textiles',
        fr: 'Identifiant unique (IDU) — filière textiles, linge et chaussures',
        en: 'Unique identifier (UIN) — textiles, household linen and footwear stream',
        base: 'Code de l\'environnement, art. L541-10-13 — filière TLC, identifiant distinct de celui des emballages',
        pourquoi_fr: 'La filière du textile est SÉPARÉE de celle de l\'emballage et donne un identifiant distinct. Vendre des vêtements en n\'ayant que l\'identifiant « emballages » laisse la moitié de l\'obligation à découvert — et c\'est la moitié qui porte sur la marchandise elle-même.',
        pourquoi_en: 'The textile stream is SEPARATE from packaging and yields its own identifier. Selling clothing while holding only the packaging identifier leaves half of the obligation uncovered — the half that bears on the goods themselves.',
        champ: 'idu',
      },
    ],
  };
const EXIGENCE_UE_GENERIQUE = {
    cle: 'ue-emballages-generique',
    gravite: 'avertir',
    flux: 'emballages',
    fr: 'Filière emballages du pays — à confirmer',
    en: 'National packaging scheme — to be confirmed',
    base: 'Directive 94/62/CE, art. 7 — chaque État membre organise sa propre filière ; les modalités et l\'organisme diffèrent',
    pourquoi_fr: 'Presque tous les États membres imposent une adhésion à une filière emballages, avec un organisme et un numéro propres. Le registre ne sait pas les nommer pour ce pays : la question doit être posée à un conseiller avant la première expédition régulière.',
    pourquoi_en: 'Almost every member state requires membership of a packaging scheme, with its own body and number. This register cannot name them for this country: ask an adviser before shipping there regularly.',
    champ: 'idu',
  };
const REGISTRE_VIDE = () => ({
    responsableUE: { nom: '', adresse: '', courriel: '', telephone: '' },
    ioss: { numero: '', intermediaire: '', actif: false, tauxEUR: 0.66 },
    pays: {},
  });
const normaliser = (reg) => {
    const r = REGISTRE_VIDE();
    if (!reg || typeof reg !== 'object') return r;
    const rue = reg.responsableUE || {};
    r.responsableUE = { nom: _txt(rue.nom), adresse: _txt(rue.adresse),
                        courriel: _txt(rue.courriel), telephone: _txt(rue.telephone) };
    const io = reg.ioss || {};
    // `actif` + `tauxEUR` (2026-10-07) : la perception de la TVA à la caisse, préparée ÉTEINTE.
    const tx = parseFloat(String(io.tauxEUR == null ? '' : io.tauxEUR).replace(',', '.'));
    r.ioss = { numero: _txt(io.numero), intermediaire: _txt(io.intermediaire),
               actif: !!io.actif, tauxEUR: (tx > 0 && tx < 5) ? tx : 0.66 };
    const src = (reg.pays && typeof reg.pays === 'object') ? reg.pays : {};
    Object.keys(src).forEach((k) => {
      const cc = _cc(k); if (!cc) return;
      const p = src[k] || {};
      const der = p.derogation || {};
      r.pays[cc] = {
        mandataire: _txt(p.mandataire),
        notes: _txt(p.notes),
        verifieLe: _txt(p.verifieLe),
        mandats: (Array.isArray(p.mandats) ? p.mandats : []).map((m) => ({
          flux: _txt(m && m.flux), organisme: _txt(m && m.organisme),
          numero: _txt(m && m.numero), valideJusqu: _txt(m && m.valideJusqu),
        })).filter((m) => m.flux || m.numero),
        derogation: {
          active: !!der.active, motif: _txt(der.motif),
          parQui: _txt(der.parQui), le: _txt(der.le),
        },
      };
    });
    return r;
  };
const _mandatPour = (p, flux) => (p && p.mandats || []).find(
    (m) => m.flux === flux && _txt(m.numero));
const _AUJOURDHUI = () => {
    const d = new Date();
    const p = (n) => (n < 10 ? '0' : '') + n;
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };
const _expire = (iso, aujourdhui) => {
    const s = _txt(iso);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;   // pas de date lisible ⇒ pas d'expiration prouvée
    return s < (aujourdhui || _AUJOURDHUI());
  };
const manquantsPour = (pays, registre, aujourdhui) => {
    const cc = _cc(pays);
    const reg = normaliser(registre);
    const jour = aujourdhui || _AUJOURDHUI();
    if (!cc || !estUE(cc)) return [];        // hors Union : ce registre ne dit rien
    const p = reg.pays[cc] || { mandats: [], derogation: {} };
    const out = [];

    EXIGENCES_UE.forEach((e) => {
      if (e.detenu(reg)) return;
      out.push({ cle: e.cle, gravite: e.gravite, flux: '', fr: e.fr, en: e.en,
                 base: e.base, pourquoi_fr: e.pourquoi_fr, pourquoi_en: e.pourquoi_en,
                 motif: 'absent' });
    });

    const propres = EXIGENCES_PAYS[cc] || [EXIGENCE_UE_GENERIQUE];
    propres.forEach((e) => {
      const m = _mandatPour(p, e.flux);
      if (!m) {
        out.push({ cle: e.cle, gravite: e.gravite, flux: e.flux, fr: e.fr, en: e.en,
                   base: e.base, pourquoi_fr: e.pourquoi_fr, pourquoi_en: e.pourquoi_en,
                   motif: 'absent' });
        return;
      }
      if (_expire(m.valideJusqu, jour)) {
        out.push({ cle: e.cle, gravite: e.gravite, flux: e.flux, fr: e.fr, en: e.en,
                   base: e.base, pourquoi_fr: e.pourquoi_fr, pourquoi_en: e.pourquoi_en,
                   motif: 'expire', valideJusqu: m.valideJusqu });
      }
    });

    return out;
  };
const peutExpedier = (pays, registre, aujourdhui) => {
    const cc = _cc(pays);
    if (!cc || !estUE(cc)) return { ok: true, bloquants: [], derogation: false };
    const reg = normaliser(registre);
    const p = reg.pays[cc];
    const manque = manquantsPour(cc, reg, aujourdhui);
    const bloquants = manque.filter((m) => m.gravite === 'bloquant');
    const der = !!(p && p.derogation && p.derogation.active && _txt(p.derogation.motif));
    return {
      ok: bloquants.length === 0 || der,
      bloquants,
      avertissements: manque.filter((m) => m.gravite === 'avertir'),
      derogation: der,
      derogationMotif: der ? p.derogation.motif : '',
    };
  };
const CLE_PUBLIQUE = 'elg_conformite_publique';
const _lendemain = (aaaammjj) => {
    const d = new Date(aaaammjj + 'T00:00:00Z');
    if (isNaN(d.getTime())) return '';
    d.setUTCDate(d.getUTCDate() + 1);
    return d.toISOString().slice(0, 10);
  };
const _ouvertJusqu = (cc, reg, jour) => {
    const p = reg.pays[_cc(cc)];
    const dates = [];
    ((p && p.mandats) || []).forEach((m) => {
      const s = _txt(m.valideJusqu);
      if (/^\d{4}-\d{2}-\d{2}$/.test(s) && s >= jour && dates.indexOf(s) === -1) dates.push(s);
    });
    dates.sort();
    for (let i = 0; i < dates.length; i++) {
      const dem = _lendemain(dates[i]);
      if (dem && !peutExpedier(cc, reg, dem).ok) return dates[i];
    }
    return '';
  };
const publique = (registre, aujourdhui) => {
    const reg = normaliser(registre);
    const jour = aujourdhui || _AUJOURDHUI();
    const out = { maj: jour, paysOuverts: [], jusqu: {}, affichage: {} };
    /* L'IOSS (2026-10-07) : SEULEMENT l'état et le taux de change — JAMAIS le numéro, qui reste dans
       le registre privé. Allumé seulement s'il y a un numéro ET que la case est cochée. */
    if (reg.ioss.actif && _txt(reg.ioss.numero)) out.ioss = { actif: true, tauxEUR: reg.ioss.tauxEUR, seuilEUR: 150 };
    /* La personne responsable DOIT accompagner l'offre (règlement (UE)
       2023/988, art. 16) : son nom et ses coordonnées sont publics par
       obligation. Le téléphone n'y est PAS : le règlement demande un moyen de
       contact, le courriel en est un, et un numéro de plus est une donnée
       personnelle de plus exposée sans nécessité. */
    if (_txt(reg.responsableUE.nom)) {
      out.responsableUE = { nom: reg.responsableUE.nom,
                            adresse: reg.responsableUE.adresse,
                            courriel: reg.responsableUE.courriel };
    }
    Object.keys(PAYS_UE).forEach((cc) => {
      if (peutExpedier(cc, reg, jour).ok) {
        out.paysOuverts.push(cc);
        const j = _ouvertJusqu(cc, reg, jour);
        if (j) out.jusqu[cc] = j;
      }
      const p = reg.pays[cc];
      if (!p) return;
      /* L'identifiant unique doit être COMMUNIQUÉ au client (art. L541-10-13) :
         le numéro et son organisme sortent. ⚠ NI le mandataire, NI les notes, NI
         la dérogation — rien de tout cela n'a à être public. L'échéance d'un
         mandat ne sort pas non plus ICI : le seul repère de temps qui parte est
         `jusqu`, et seulement pour un pays DÉJÀ ouvert (voir `_ouvertJusqu`). */
      const ids = (p.mandats || [])
        .filter((m) => _txt(m.numero))
        .map((m) => ({ flux: m.flux, organisme: m.organisme, numero: m.numero }));
      if (ids.length) out.affichage[cc] = ids;
    });
    return out;
  };
const getPublique = () => {
    try {
      const r = localStorage.getItem(CLE_PUBLIQUE);
      return r ? JSON.parse(r) : null;
    } catch (e) { return null; }
  };
const resume = (registre, aujourdhui) => {
    const reg = normaliser(registre);
    const jour = aujourdhui || _AUJOURDHUI();
    return Object.keys(PAYS_UE).sort().map((cc) => {
      const v = peutExpedier(cc, reg, jour);
      const p = reg.pays[cc];
      const aDesMandats = !!(p && p.mandats && p.mandats.length);
      return {
        cc, nom: PAYS_UE[cc],
        etat: v.bloquants.length === 0 ? (v.avertissements.length ? 'avertir' : 'pret')
              : (v.derogation ? 'derogation' : 'bloque'),
        bloquants: v.bloquants.length,
        avertissements: v.avertissements.length,
        derogation: v.derogation,
        derogationMotif: v.derogationMotif,
        mandats: aDesMandats ? p.mandats.length : 0,
        verifieLe: (p && p.verifieLe) || '',
      };
    });
  };
const echeances = (registre, dansNJours, aujourdhui) => {
    const reg = normaliser(registre);
    const jour = aujourdhui || _AUJOURDHUI();
    const n = Math.max(0, parseInt(dansNJours, 10) || 0);
    const d = new Date(jour + 'T00:00:00Z');
    if (isNaN(d.getTime())) return [];
    d.setUTCDate(d.getUTCDate() + n);
    const limite = d.toISOString().slice(0, 10);
    const out = [];
    Object.keys(reg.pays).forEach((cc) => {
      (reg.pays[cc].mandats || []).forEach((m) => {
        const s = _txt(m.valideJusqu);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return;
        if (s <= limite) out.push({ cc, nom: PAYS_UE[cc] || cc, flux: m.flux,
                                    organisme: m.organisme, numero: m.numero,
                                    valideJusqu: s, expire: s < jour });
      });
    });
    return out.sort((a, b) => a.valideJusqu < b.valideJusqu ? -1 : a.valideJusqu > b.valideJusqu ? 1 : 0);
  };
const CLE_LOCALE = 'elg_conformite_intl';
const getRegistre = () => {
    try {
      const r = localStorage.getItem(CLE_LOCALE);
      return normaliser(r ? JSON.parse(r) : null);
    } catch (e) { return REGISTRE_VIDE(); }
  };
const saveRegistre = async (reg) => {
    const propre = normaliser(reg);
    let prev = null;
    try { prev = JSON.parse(localStorage.getItem(CLE_LOCALE)); } catch (e) {}
    const T = (typeof TursoDB !== 'undefined') ? TursoDB : null;
    if (!T || !T.configCas) {
      try { localStorage.setItem(CLE_LOCALE, JSON.stringify(propre)); } catch (e) {}
      return { ok: false, error: 'nuage indisponible' };
    }
    const r = await T.configCas('conformite_intl', prev, propre);
    /* ⚠⚠ LA PROJECTION PUBLIQUE SUIT LE REGISTRE, ET SEULEMENT S'IL A ÉTÉ
       ACCEPTÉ. Écrite avant, elle ouvrirait un pays que le nuage vient de
       refuser d'ouvrir ; écrite jamais, la boutique garderait indéfiniment
       l'ancien verdict et laisserait passer un pays qu'on vient de fermer.
       ⚠ Son échec n'annule pas l'enregistrement : le registre fait foi, la
       projection se refait au prochain enregistrement. Mais on le DIT. */
    if (r && r.ok) {
      try {
        const pub = publique(propre);
        const av = JSON.parse(localStorage.getItem(CLE_PUBLIQUE) || 'null');
        const rp = await T.configCas('conformite_publique', av, pub);
        if (rp && rp.ok) T.setLocalOnly(CLE_PUBLIQUE, pub);
        else r.projection = 'non_ecrite';
      } catch (e) { r.projection = 'non_ecrite'; }
    }
    /* ⚠ Le miroir ne bouge QUE sur un accord du nuage. Sinon ce poste
       refuserait — ou laisserait passer — des pays selon un registre que
       personne d'autre ne voit. */
    if (r.ok) T.setLocalOnly(CLE_LOCALE, propre);
    else if (r.stale && r.current) T.setLocalOnly(CLE_LOCALE, r.current);
    return r;
  };
const reconcilierProjection = () => {
    try {
      const T = (typeof TursoDB !== 'undefined') ? TursoDB : null;
      if (!T || !T.configCas) return false;
      const attendu = publique(getRegistre());
      const av = getPublique();
      /* ⚠ ON COMPARE LE FOND, PAS `maj`. Cette date change tous les jours : la
         prendre dans la comparaison ferait réécrire la configuration du nuage à
         chaque ouverture de l'écran, avec son auteur et son horodatage — du
         bruit dans l'histoire des modifications, pour rien. */
      const fond = (p) => p ? JSON.stringify([p.paysOuverts, p.jusqu, p.affichage, p.responsableUE]) : '';
      if (av && fond(av) === fond(attendu)) return false;
      T.configCas('conformite_publique', av, attendu).then((r) => {
        if (r && r.ok) T.setLocalOnly(CLE_PUBLIQUE, attendu);
      }).catch(() => {});
      return true;
    } catch (e) { return false; }
  };
return { FLUX, PAYS_UE, echeances, getRegistre, manquantsPour, reconcilierProjection, resume, saveRegistre };
})();
const Payments = (() => {
const _get = key => localStorage.getItem(key) || '';
const _set = (key, val) => { if (val !== null && val !== undefined) localStorage.setItem(key, val); };
const _cleNette = (v) => String(v || '').replace(/[\s\u00A0\u200B-\u200D\u2060\uFEFF]/g, '').replace(/[\u2018\u2019\u201C\u201D"']/g, '');
const _cfg = () => ({
    token:  _cleNette(_get('elg_sq_token')),
    appId:  _get('elg_sq_app_id'),
    locId:  _get('elg_sq_loc_id'),
    mode:   _get('elg_sq_mode') || 'sandbox',
    get connected() { return !!this.token; },
  });
const _modeVal = (base, mode) => _get(base + '_' + mode) || (((_get('elg_sq_mode') || 'sandbox') === mode) ? _get(base) : '');
const _apiCall = async (endpoint) => {
    const c = _cfg();
    // The Square management REST API does not allow browser CORS.
    // We route through square-proxy.php which runs server-side.
    // On file:// (local dev without Docker) we fall back to direct, which
    // will CORS-fail in most browsers — use Docker locally instead.
    const useProxy = window.location.protocol !== 'file:';
    const url  = useProxy
      ? `/square-proxy.php?p=${encodeURIComponent(endpoint)}`
      : `https://connect.square${c.mode === 'production' ? '' : 'sandbox'}.com${endpoint}`;
    // Apache strips the Authorization header before PHP sees it.
    // When using the proxy, send the token via X-Square-Token instead;
    // the proxy will reconstruct the Authorization header server-side.
    /* ⚠ (2026-11-30) LA TRACE DE LA CLÉ N'EST PAS UNE CLÉ INVALIDE. Depuis le 2026-10-25, le serveur n'envoie au poste
       qu'une TRACE (« ●●●●1234 ») — sauf au rôle qui configure les paiements. Le relais (square-proxy.php) lit la vraie
       clé au serveur et ignore celle du poste : la trace n'a donc pas à voyager, et surtout pas à faire REFUSER le
       chargement (« caractère invalide (« ● ») » pour tout employé qui a les paiements sans leur configuration). */
    const _trace = String(c.token || '').indexOf('●●●●') === 0;
    const _jeton = _trace ? '' : c.token;
    const headers = useProxy
      ? { 'X-Square-Token': _jeton ? `Bearer ${_jeton}` : '', 'X-Elg-Session': (typeof Staff !== 'undefined' && Staff.getSessionToken && Staff.getSessionToken()) || '', 'X-Square-Mode': c.mode, 'Square-Version': '2024-06-04', 'Accept': 'application/json' }
      : { 'Authorization': `Bearer ${_jeton}`, 'Square-Version': '2024-06-04', 'Accept': 'application/json', 'Content-Type': 'application/json' };

    if (/[^ -~]/.test(_jeton || '') || /[^ -~]/.test(String(c.mode || ''))) {
      throw new Error('La clé Square enregistrée contient un caractère invalide (« ' + ((String(c.token).match(/[^ -~]/) || [''])[0]) + ' »). Recollez-la dans Configuration › Paiement.');
    }
    Object.keys(headers).forEach((k) => { headers[k] = String(headers[k]).replace(/[^ -~]/g, ''); });
    let resp;
    try {
      resp = await fetch(url, { headers });
    } catch (netErr) {
      if (!useProxy) throw new Error('CORS — appelez l\'API via Docker (proxy PHP indisponible en mode fichier local).');
      throw new Error(`Erreur réseau : ${netErr.message}`);
    }
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const msg = data.errors?.[0]?.detail || data.errors?.[0]?.code || `Erreur HTTP ${resp.status}`;
      throw new Error(msg);
    }
    return data;
  };
const _sqMasque = (t) => (t ? { defini: true, fin: String(t).slice(-4) } : { defini: false, fin: '' });
const _sqPeut = () => !(typeof Staff !== 'undefined' && !Staff.can('payments:edit'));
const _sqConfigDonnees = () => {
    const env = (m) => ({
      appId: _modeVal('elg_sq_app_id', m),
      locId: _modeVal('elg_sq_loc_id', m),
      jeton: _sqMasque(_modeVal('elg_sq_token', m)),
    });
    return { ok: true,
      mode: _get('elg_sq_mode') || 'sandbox',
      sandbox: env('sandbox'), production: env('production'),
      hebergee: localStorage.getItem('elg_sq_hosted') === '1',
      afterpay: localStorage.getItem('elg_sq_afterpay_enabled') === '1',
      applepay: localStorage.getItem('elg_sq_applepay_enabled') === '1',
      googlepay: localStorage.getItem('elg_sq_googlepay_enabled') === '1',
      express:  localStorage.getItem('elg_sq_express_enabled') === '1',
      peutModifier: _sqPeut() };
  };
const _sqConfigEcrireCoeur = async (saisie) => {
    if (!_sqPeut()) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const mode  = s.mode === 'production' ? 'production' : 'sandbox';
    const appId = String(s.appId || '').trim();
    const locId = String(s.locId || '').trim();
    // Vide = on conserve le jeton déjà enregistré POUR CE MODE (voir l'en-tête).
    const token = String(s.jeton || '').trim() || _modeVal('elg_sq_token', mode);
    const r = await _sqEnregistrer({ mode, appId, locId, token });
    return r.ok ? Object.assign({ ok: true }, _sqConfigDonnees()) : r;
  };
const _sqOptionsCoeur = async (saisie) => {
    if (!_sqPeut()) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const paires = [];
    const bit = (v) => (v ? '1' : '0');
    if ('hebergee' in s) paires.push(['elg_sq_hosted', 'sq_hosted', bit(s.hebergee)]);
    if ('afterpay' in s) paires.push(['elg_sq_afterpay_enabled', 'sq_afterpay', bit(s.afterpay)]);
    if ('applepay' in s) paires.push(['elg_sq_applepay_enabled', 'sq_applepay', bit(s.applepay)]);
    if ('googlepay' in s) paires.push(['elg_sq_googlepay_enabled', 'sq_googlepay', bit(s.googlepay)]);
    if ('express'  in s) paires.push(['elg_sq_express_enabled',  'sq_express',  bit(s.express)]);
    if (!paires.length) return { ok: false, motif: 'rien_a_ecrire' };
    paires.forEach(([ls, , v]) => { try { localStorage.setItem(ls, v); } catch (e) {} });
    if (typeof TursoDB !== 'undefined') {
      try { await Promise.all(paires.map(([, cfg, v]) => TursoDB.setConfig(cfg, v))); }
      catch (e) { _logEchec('setConfig options paiement')(e);
        return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; }
    }
    return Object.assign({ ok: true }, _sqConfigDonnees());
  };
const _sqModeCoeur = (mode) => {
    const m = mode === 'production' ? 'production' : 'sandbox';
    return { ok: true, mode: m, appId: _modeVal('elg_sq_app_id', m),
      locId: _modeVal('elg_sq_loc_id', m), jeton: _sqMasque(_modeVal('elg_sq_token', m)) };
  };
const _sqTesterCoeur = async () => {
    if (!_cfg().token) return { ok: false, motif: 'sans_jeton' };
    try {
      const data = await _apiCall('/v2/locations');
      return { ok: true, emplacements: (data.locations || []).map(l => ({ id: l.id, nom: l.name })) };
    } catch (e) { return { ok: false, motif: 'api', detail: String((e && e.message) || e) }; }
  };
const _sqEnregistrer = async ({ mode, appId, locId, token }) => {

    /* ⚠⚠ ON REFUSE D'ENREGISTRER UN ENVIRONNEMENT INCOMPLET (2026-08-07).
       Signalé par l'utilisateur : « en mode sandbox le location id dans Square
       prend celui de production ». Voici comment c'était possible.
       Les identifiants sont mémorisés PAR ENVIRONNEMENT, mais les clés ACTIVES
       (`sq_token`, `sq_app_id`, `sq_loc_id`) — les seules que lisent le serveur
       et la boutique — n'étaient réécrites QUE SI LE CHAMP ÉTAIT REMPLI. Basculer
       en bac à sable sans avoir d'emplacement de bac à sable enregistrait donc le
       MODE sandbox tout en laissant l'EMPLACEMENT de production : des paiements
       de test partaient vers l'emplacement réel de la boutique.
       Enregistrer une valeur vide serait pire (le module de paiement ne
       s'initialise plus, sans rien dire). On refuse donc, et on nomme ce qui
       manque pour CET environnement — c'est la seule issue qui ne laisse pas un
       état à moitié appliqué. */
    const _nomEnv = (mode === 'production') ? 'production' : 'bac à sable';
    const _manque = [!token && 'le jeton d’accès', !appId && 'l’identifiant d’application',
                     !locId && 'l’identifiant d’emplacement'].filter(Boolean);
    if (_manque.length) {
      return { ok: false, motif: 'incomplet', manque: _manque, environnement: _nomEnv,
        message: 'Rien n’a été enregistré — il manque ' + _manque.join(', ')
          + ' pour l’environnement ' + _nomEnv + '. Saisissez-les : sans eux, le mode changerait '
          + 'sans que les identifiants suivent, et les paiements partiraient vers l’autre environnement.' };
    }

    /* (2026-11-21, sa capture : « La clé Square enregistrée contient un caractère invalide (« ● ») ») Le tableau de
       bord de Square affiche le jeton MASQUÉ (●●●●) tant qu'on n'a pas cliqué « Show » : copié à ce moment-là, c'est le
       masque qui était enregistré, et l'erreur ne paraissait qu'au chargement suivant. On refuse dès l'enregistrement. */
    const _cleSq = _cleNette(token);
    if (/[^ -~]/.test(_cleSq) || /[^ -~]/.test(appId) || /[^ -~]/.test(locId)) {
      const bad = ((_cleSq + appId + locId).match(/[^ -~]/) || [''])[0];
      return { ok: false, motif: 'jeton_masque', caractere: bad,
        message: 'Rien n’a été enregistré — la clé contient « ' + bad + ' », qui n’existe pas dans une clé Square. '
          + 'C’est souvent le masque du tableau de bord Square : cliquez « Show » à côté du jeton, puis copiez-le et recollez-le ici.' };
    }
    token = _cleSq;
    _set('elg_sq_token',  token);
    _set('elg_sq_app_id', appId);
    _set('elg_sq_loc_id', locId);
    _set('elg_sq_mode',   mode);
    // Mémoriser AUSSI par mode → à la prochaine bascule, les champs se préremplissent
    // sans qu'on ait à retaper les clés de l'autre environnement.
    _set('elg_sq_token_'  + mode, token);
    _set('elg_sq_app_id_' + mode, appId);
    _set('elg_sq_loc_id_' + mode, locId);
    if (typeof TursoDB !== 'undefined') {
      // ⚠ PLUS DE GARDE « si non vide » SUR LES CLÉS ACTIVES : c'est elle qui
      // laissait l'emplacement de production en place quand on passait en bac à
      // sable. Les trois valeurs sont désormais garanties non vides par le refus
      // ci-dessus, et les clés actives suivent donc TOUJOURS le mode enregistré.
      // ⚠ ON ATTEND LE VERDICT. C'est la configuration qui encaisse l'argent :
      // un échec avalé laissait le poste afficher des identifiants que la base ne
      // connaît pas, et le serveur continuer avec les anciens.
      try {
        await Promise.all([
          TursoDB.setConfig('sq_token',  token),
          TursoDB.setConfig('sq_app_id', appId),
          TursoDB.setConfig('sq_loc_id', locId),
          TursoDB.setConfig('sq_mode',   mode),
          TursoDB.setConfig('sq_token_'  + mode, token),
          TursoDB.setConfig('sq_app_id_' + mode, appId),
          TursoDB.setConfig('sq_loc_id_' + mode, locId),
        ]);
      } catch (e) {
        _logEchec('setConfig Square')(e);
        return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) };
      }
    }
    return { ok: true };
  };
return { _sqConfigDonnees, _sqConfigEcrireCoeur, _sqOptionsCoeur, _sqModeCoeur, _sqTesterCoeur };
})();
const Admin = (() => {
const _applyThemes = env._applyThemes;
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const IC = {
    // Horloge et alerte : les seules manquantes pour retirer les émojis de couleur
    // des tuiles (« en attente », « en rupture »). Même facture que les autres —
    // trait de 1.75, `currentColor`, donc la couleur suit le texte.
    clock:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,
    alert:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    // ⚠ `trash` MANQUAIT alors que trois boutons l'utilisent déjà (fiche commande,
    // inventaire, emplacements) : ils affichaient littéralement « undefined
    // Supprimer » (signalé le 2026-07-29, régression du commit c3ffa2f).
    trash:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>`,
    star:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    dashboard:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>`,
    products:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7" stroke-width="3"/></svg>`,
    orders:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`,
    customers:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>`,
    billing:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`,
    promotions: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="5" x2="5" y2="19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>`,
    giftcards:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"/></svg>`,
    newsletter: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
    config:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="8" cy="6" r="2.25" fill="currentColor" stroke="none"/><circle cx="16" cy="12" r="2.25" fill="currentColor" stroke="none"/><circle cx="8" cy="18" r="2.25" fill="currentColor" stroke="none"/></svg>`,
    impot:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
    collections:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>`,
    shipping:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13" rx="1"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
    suppliers:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><rect x="9" y="12" width="6" height="9"/><path d="M3 9v11"/><path d="M21 9v11"/></svg>`,
    inventory:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8M10 12h4"/></svg>`,
    payments:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/><line x1="7" y1="15" x2="11" y2="15"/><line x1="15" y1="15" x2="17" y2="15"/></svg>`,
    refunds:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.82"/></svg>`,
    bankrec:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="14" rx="2"/><path d="M3 9h18"/><path d="M7 15h2m4 0h2"/><path d="M8 20l2-3m4 3l-2-3"/></svg>`,
    home:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    logout:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
    chevron:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
    chevron_down: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 9 12 15 6 9"/></svg>`,
    menu:         `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
    homepage:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/></svg>`,
    navmenu:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="16" y2="12"/><polyline points="18 15 21 18 18 21"/></svg>`,
    analytics:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
    loyalty:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`,
    archives:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v9a2 2 0 002 2h12a2 2 0 002-2V9"/><line x1="10" y1="13" x2="14" y2="13"/></svg>`,
    liquidation:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 002.5 2.5z"/></svg>`,
    invmeta:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>`,
    barcode:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="1"/><line x1="7" y1="9" x2="7" y2="15"/><line x1="10" y1="9" x2="10" y2="15"/><line x1="13.5" y1="9" x2="13.5" y2="15"/><line x1="17" y1="9" x2="17" y2="15"/></svg>`,
    // Import / export du catalogue : une feuille de calcul avec deux flèches
    catalogio:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h4"/><polyline points="14 3 14 8 19 8"/><path d="M19 8v3"/><path d="M14 18h7"/><polyline points="18 15 21 18 18 21"/></svg>`,
    blacklist:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>`,
    pages:        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>`,
    returns:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 00-4-4H4"/></svg>`,
    support:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>`,
    promoprint:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4z"/><line x1="14" y1="6" x2="14" y2="18" stroke-dasharray="2 2"/></svg>`,
    chat:         `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>`,
    reco:         `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.9 5.8L20 10.7l-4.9 3.6L17 20l-5-3.6L7 20l1.9-5.7L4 10.7l6.1-1.9z"/></svg>`,
    social:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`,
    mktstats:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 118 2.83"/><path d="M22 12A10 10 0 0012 2v10z"/></svg>`,
    depenses:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12V8H6a2 2 0 010-4h12v4"/><path d="M4 6v12a2 2 0 002 2h14v-4"/><path d="M18 12a2 2 0 000 4h4v-4z"/></svg>`,
    sauvegarde:   `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
    staffaccess:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><circle cx="12" cy="10" r="2.3"/><path d="M8.5 16.2a3.5 3.5 0 017 0"/></svg>`,
    // Lien Comptable : un maillon de chaîne + cadenas (accès externe protégé)
    acctlink:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 13.5a3.5 3.5 0 005 0l2.5-2.5a3.54 3.54 0 00-5-5l-1 1"/><path d="M14.5 10.5a3.5 3.5 0 00-5 0L7 13a3.54 3.54 0 005 5l1-1"/><rect x="15.5" y="15.5" width="7" height="5.5" rx="1.2"/><path d="M17.4 15.5v-1.3a1.6 1.6 0 013.2 0v1.3"/></svg>`,
    journaux:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4H7a2 2 0 00-2 2v13a2 2 0 002 2h10a2 2 0 002-2V6a2 2 0 00-2-2h-2"/><rect x="9" y="2.5" width="6" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>`,
    // Catégorie « Sécurité » : bouclier avec cadenas
    securite:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><rect x="9" y="10.5" width="6" height="4.5" rx="1"/><path d="M10.2 10.5V9.2a1.8 1.8 0 013.6 0v1.3"/></svg>`,
    /* ══ AJOUTS DU 2026-09-08 — le remplacement des émojis de couleur ═════════
       Même facture que tout ce qui précède : 24×24, trait 1.75, bouts et coins
       arrondis, `currentColor`. C'est `currentColor` qui fait tout le travail —
       l'icône prend la couleur du texte, donc elle suit le mode jour et le mode
       nuit sans une règle de plus, ce qu'un émoji de couleur ne fera jamais.
       ⚠ Une entrée ici, JAMAIS une seconde table : c'est la consigne depuis le
       début de ce chantier. */
    // ✅ — la coche seule, dans un cercle : « fait », « accepté », « réussi »
    check:        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/></svg>`,
    // ❌ / ⛔ — le refus : cercle barré
    croix:        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/></svg>`,
    // ⚡ — la priorité, l'urgence : l'éclair
    bolt:         `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4.5 13.5H11l-1 8.5L19 10h-6.5z"/></svg>`,
    // 📬 — ce qui rentre : le bac de réception, flèche vers le bas
    inbox:        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13h4l2 3h6l2-3h4"/><path d="M4.5 13L6.8 5.4A2 2 0 0 1 8.7 4h6.6a2 2 0 0 1 1.9 1.4L19.5 13v5a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2z"/></svg>`,
    // 📋 — la liste, le relevé : la planche à pince
    clipboard:    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3.5h6a1.5 1.5 0 0 1 1.5 1.5v.5h1A2 2 0 0 1 19.5 7.5v12A2 2 0 0 1 17.5 21.5h-11A2 2 0 0 1 4.5 19.5v-12A2 2 0 0 1 6.5 5.5h1V5A1.5 1.5 0 0 1 9 3.5z"/><path d="M8.5 10h7M8.5 14h7M8.5 17.5h4"/></svg>`,
    // 📄 — un document : la feuille au coin replié
    doc:          `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3.5H7A2 2 0 0 0 5 5.5v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5z"/><path d="M14 3.5v5h5"/><path d="M8.5 13h7M8.5 16.5h5"/></svg>`,
    // 🔒 — fermé : le cadenas clos
    lock:         `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>`,
    // 🔓 — ouvert : le même, l'anse relevée d'un côté
    unlock:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 7.6-1.7"/></svg>`,
    // 🔑 — la clé, un secret : anneau et dents
    key:          `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="3.5"/><path d="M10 13L20 3M17 3h3v3"/></svg>`,
    // 🔗 — le lien : deux maillons
    link:         `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>`,
    // 🔍 / 🔎 — chercher : la loupe
    search:       `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>`,
    // ℹ️ / 💡 — une précision, pas un avertissement : le « i » cerclé
    info:         `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.6v.9"/></svg>`,
    // 🔄 — refaire, actualiser : les deux flèches
    refresh:      `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-13.7-4.9L3.5 8.5"/><path d="M3.5 4.5v4h4"/><path d="M4 13a8 8 0 0 0 13.7 4.9l2.8-2.4"/><path d="M20.5 19.5v-4h-4"/></svg>`,
    // 📅 — une date : le calendrier
    calendar:     `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8.5 3.5v4M15.5 3.5v4"/></svg>`,
    // 📍 — un lieu : la punaise de carte
    pin:          `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21.5s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10.5" r="2.5"/></svg>`,
    // Incidents de sécurité : bouclier avec point d'exclamation
    secincident:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><line x1="12" y1="8" x2="12" y2="13"/><circle cx="12" cy="16" r="0.6" fill="currentColor" stroke="none"/></svg>`,
  };
const ic = (nom) => (IC[nom]
    ? '<span class="adm-ic">' + IC[nom].replace('<svg ', '<svg aria-hidden="true" focusable="false" ') + '</span>'
    : '');
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _getModelPhotos = () => { try { return JSON.parse(localStorage.getItem('elg_model_photos') || '[]'); } catch { return []; } };
const _VIEW_META = [
    { key:'devant',   label:'Face'     },
    { key:'derriere', label:'Derrière' },
    { key:'coteG',    label:'Gauche'   },
    { key:'coteD',    label:'Droit'    },
  ];
const _getViewModels = () => { try { return JSON.parse(localStorage.getItem('elg_view_models') || '{}'); } catch { return {}; } };
const _modelesVuesDonnees = () => {
    const vms = _getViewModels();
    return {
      ok: true,
      peutModifier: !!_hp('config-appearance:edit'),
      vues: _VIEW_META.map(({ key, label }) => ({ key, label, src: vms[key] || '' })),
    };
  };
const _modelesVueEcrireCoeur = async (saisie) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const view = String(s.view || '');
    if (!_VIEW_META.some((v) => v.key === view)) return { ok: false, motif: 'vue_inconnue', detail: view };
    const dataUrl = String(s.dataUrl || '');
    if (!/^data:image\//.test(dataUrl)) return { ok: false, motif: 'image_invalide' };
    let url;
    try {
      url = (typeof TursoDB !== 'undefined' && TursoDB.uploadObjectIfDataUrl)
        ? await TursoDB.uploadObjectIfDataUrl(dataUrl, 'divers') : dataUrl;
    } catch (e) { return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; }
    // (2026-10-19, lot S1, point 7) UNE vue part (config_entree, carte), et on attend le verdict.
    /* (2026-10-25, audit F1) Refusé : le miroir revient à l'image d'avant, et l'image qu'on vient de téléverser
       est effacée (elle ne servirait à rien, payée à vie dans divers/). Accepté : l'ANCIENNE image est effacée. */
    const vms = _getViewModels(); const _ancienne = vms[view] || null; vms[view] = url; TursoDB.setLocalOnly('elg_view_models', vms);
    if (!(await TursoDB.configEntree('view_models', view, url))) {
      const v2 = _getViewModels(); v2[view] = _ancienne; TursoDB.setLocalOnly('elg_view_models', v2);
      if (url !== dataUrl) { try { await TursoDB.deleteObject(url); } catch (e) {} }
      return { ok: false, motif: 'serveur', detail: TursoDB.lastListError() };
    }
    if (_ancienne && _ancienne !== url && /^https?:/.test(_ancienne)) { try { await TursoDB.deleteObject(_ancienne); } catch (e) {} }
    return Object.assign({ ok: true }, _modelesVuesDonnees());
  };
const _modelesVueRetirerCoeur = async (view) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const v = String(view || '');
    if (!_VIEW_META.some((m) => m.key === v)) return { ok: false, motif: 'vue_inconnue', detail: v };
    const vms = _getViewModels(); const _ancienne = vms[v] || null; vms[v] = null; TursoDB.setLocalOnly('elg_view_models', vms);
    if (!(await TursoDB.configEntree('view_models', v, null))) {
      const v2 = _getViewModels(); v2[v] = _ancienne; TursoDB.setLocalOnly('elg_view_models', v2);   // (2026-10-25, audit F1)
      return { ok: false, motif: 'serveur', detail: TursoDB.lastListError() };
    }
    // (2026-10-25, audit F1) L'image retirée quitte aussi le stockage (sinon payée à vie dans divers/).
    if (_ancienne && /^https?:/.test(_ancienne)) { try { await TursoDB.deleteObject(_ancienne); } catch (e) {} }
    return Object.assign({ ok: true }, _modelesVuesDonnees());
  };
const _mannequinsDonnees = () => ({
    ok: true,
    peutModifier: !!_hp('config-appearance:edit'),
    cleConfiguree: !!localStorage.getItem('elg_fal_key'),
    mannequins: _getModelPhotos().map((m) => ({ id: m.id, nom: m.name || '', image: m.image || '' })),
  });
const _mannequinAjouterCoeur = async (saisie) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const dataUrl = String(s.dataUrl || '');
    if (!/^data:image\//.test(dataUrl)) return { ok: false, motif: 'image_invalide' };
    let url;
    try {
      url = (typeof TursoDB !== 'undefined' && TursoDB.uploadObjectIfDataUrl)
        ? await TursoDB.uploadObjectIfDataUrl(dataUrl, 'divers') : dataUrl;
    } catch (e) { return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; }
    // Le nom est un repère pour l'œil, pas une clé : deux mannequins peuvent
    // s'appeler pareil sans que rien ne s'emmêle (l'identifiant est à part).
    const nom = String(s.nom || '').trim().slice(0, 40) || 'Mannequin';
    const list = _getModelPhotos();
    const _mq = { id: 'vm_' + Date.now().toString(36), name: nom, image: url };
    list.push(_mq);
    // (2026-10-19, lot S1, point 7) UN mannequin part (config_entree), et on attend le verdict.
    TursoDB.setLocalOnly('elg_model_photos', list);
    if (!(await TursoDB.configEntree('model_photos', _mq.id, _mq))) {
      // (2026-10-25, audit F1) Refusé : le mannequin quitte le miroir, et son image téléversée le stockage.
      TursoDB.setLocalOnly('elg_model_photos', _getModelPhotos().filter((x) => x && x.id !== _mq.id));
      if (url !== dataUrl) { try { await TursoDB.deleteObject(url); } catch (e) {} }
      return { ok: false, motif: 'serveur', detail: TursoDB.lastListError() };
    }
    return Object.assign({ ok: true }, _mannequinsDonnees());
  };
const _mannequinRetirerCoeur = async (id) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const cle = String(id || '');
    const list = _getModelPhotos();
    const m = list.filter((x) => x && x.id === cle)[0];
    if (!m) return { ok: false, motif: 'introuvable' };
    /* ⚠ ON ÉCRIT LA LISTE D'ABORD, ON EFFACE L'OBJET ENSUITE (patron
       `_avisPhotoRetirerCoeur`). L'inverse laisserait, si l'écriture échoue, une
       fiche qui pointe une image détruite. Et il FAUT l'effacer : les deux
       balayeurs d'orphelines du cron ne connaissent que `reviews/` et
       `phototheque/` — un objet abandonné dans `divers/` serait payé à vie, en
       silence. C'est la leçon des seize portraits (3.50.0). */
    // (2026-10-19) Le retrait part SEUL, et l'objet n'est effacé que si le serveur l'a pris.
    TursoDB.setLocalOnly('elg_model_photos', list.filter((x) => x && x.id !== cle));
    if (!(await TursoDB.configEntree('model_photos', cle, null))) {
      TursoDB.setLocalOnly('elg_model_photos', list);   // (2026-10-25, audit F1) refusé : il revient au miroir
      return { ok: false, motif: 'serveur', detail: TursoDB.lastListError() };
    }
    try { if (m.image && TursoDB && TursoDB.deleteObject) await TursoDB.deleteObject(m.image); } catch (e) {}
    return Object.assign({ ok: true }, _mannequinsDonnees());
  };
const _hhmm = () => { const d = new Date(); return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); };
const _ensureCarrierSecrets = async () => {
    if (typeof TursoDB === 'undefined' || !TursoDB.carriersForceReload) return { ok: true };
    try { await TursoDB.carriersForceReload(); return { ok: true }; }
    catch (e) {
      if (TursoDB.carriersFullLoaded && TursoDB.carriersFullLoaded() && (e && e.message) !== 'unauthorized') return { ok: true, local: true };
      const why = ((e && e.message) === 'unauthorized')
        ? 'votre session du personnel a expiré — déconnectez-vous puis reconnectez-vous au panneau, et réessayez'
        : ('rechargement impossible (' + ((e && e.message) || 'motif inconnu') + ')');
      return { ok: false, reason: why };
    }
  };
const _getResendKey = () => { try { return JSON.parse(localStorage.getItem('elg_nl_cfg') || '{}').apiKey || ''; } catch { return ''; } };
const _clesMasque = (v) => (v ? { defini: true, fin: String(v).slice(-4) } : { defini: false, fin: '' });
const _CLES_MAP = {
    fal:              { ls: 'elg_fal_key',               cfg: 'fal_key' },
    photoroom:        { ls: 'elg_photoroom_key',         cfg: 'photoroom_key' },
    photoroomSandbox: { ls: 'elg_photoroom_sandbox_key', cfg: 'photoroom_sandbox_key' },
    groq:             { ls: 'elg_gemini_key',            cfg: 'groq_key' },
    hf:               { ls: 'elg_hf_key',                cfg: 'hf_key' },
    iaTexte:          { ls: '',                          cfg: 'ia_texte_cle' },
    // (2026-10-17) la clé fal.ai de LECTURE DU SOLDE (permission billing:usage:read) — au serveur seulement, comme iaTexte
    falLecture:       { ls: '',                          cfg: 'fal_lecture_cle' },
    // (2026-10-18) la clé The New Black (vêtement sans mannequin) — au serveur seulement (tnb-proxy.php), comme iaTexte
    tnb:              { ls: '',                          cfg: 'tnb_cle' },
  };
const _clesDonnees = () => ({
    ok: true,
    fal:              _clesMasque(localStorage.getItem('elg_fal_key') || ''),
    photoroom:        _clesMasque(localStorage.getItem('elg_photoroom_key') || ''),
    photoroomSandbox: _clesMasque(localStorage.getItem('elg_photoroom_sandbox_key') || ''),
    groq:             _clesMasque(localStorage.getItem('elg_gemini_key') || ''),
    resend:           _clesMasque(_getResendKey()),
    hf:               _clesMasque(localStorage.getItem('elg_hf_key') || ''),
    /* La clé d'écriture IA n'est PAS en cache local (voir l'en-tête de _CLES_MAP) :
       son état se lit sur la trace non secrète de ses quatre derniers caractères.
       On fabrique donc le masque À LA MAIN plutôt que par `_clesMasque`, qui
       prendrait ces quatre caractères pour la clé entière et n'en garderait que
       les quatre derniers — c'est-à-dire les mêmes, par chance, mais pour une
       raison fausse. */
    iaTexte:          (() => { const f = localStorage.getItem('elg_ia_texte_fin') || '';
                               return f ? { defini: true, fin: f } : { defini: false, fin: '' }; })(),
    falLecture:       (() => { const f = localStorage.getItem('elg_fal_lecture_fin') || '';
                               return f ? { defini: true, fin: f } : { defini: false, fin: '' }; })(),
    tnb:              (() => { const f = localStorage.getItem('elg_tnb_fin') || '';
                               return f ? { defini: true, fin: f } : { defini: false, fin: '' }; })(),
    // Le solde fal.ai, en clair : ce n'est pas un secret, et la fenêtre en a besoin.
    falSolde:         localStorage.getItem('elg_fal_solde') || '',
    falSoldeMaj:      localStorage.getItem('elg_fal_solde_maj') || '',
    /* Le plafond mensuel de l'écriture IA, en dollars — un chiffre d'affaires
       interne, pas un secret. Vide = le défaut de la passerelle (25 $). */
    iaBudget:         localStorage.getItem('elg_ia_texte_budget') || '',
    /* ⚠⚠⚠ LES CLÉS DÉCIDENT OÙ L'ARGENT TOMBE. Jusqu'au 2026-09-13 elles
       étaient derrière `config:edit` — le même droit que le choix d'un logo.
       Elles ont maintenant le leur, réservé à l’administrateur général. */
    peutModifier: !!_hp('config-payments:edit'),
  });
const _clesPousser = async (aPousser) => {
    if (!aPousser.length) return { ok: true, rien: true };
    // `ls` vide = clé qui ne descend JAMAIS dans la page : elle ne va qu'au nuage.
    aPousser.forEach(([, ls, v]) => { if (!ls) return; try { _lsSetOrig(ls, v); } catch (e) {} });
    if (typeof TursoDB !== 'undefined') {
      try { await Promise.all(aPousser.map(([cfg, , v]) => TursoDB.setConfig(cfg, v))); }
      catch (e) { _logEchec('setConfig clés')(e);
        return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; }
    }
    return { ok: true };
  };
const _clesEcrireCoeur = async (saisie) => {
    if (!_hp('config-payments:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const aPousser = []; // [ [cfgKey, lsKey, valeur] ]
    // Secrets « simples » : vide = inchangé (voir l'en-tête).
    Object.keys(_CLES_MAP).forEach((champ) => {
      if (!(champ in s)) return;
      const v = String(s[champ] == null ? '' : s[champ]).trim();
      if (!v) return; // vide : on conserve la clé déjà enregistrée
      const d = _CLES_MAP[champ];
      aPousser.push([d.cfg, d.ls, v]);
      /* La clé d'écriture IA laisse derrière elle sa SEULE trace lisible : ses
         quatre derniers caractères. Sans cette ligne, l'écran dirait « aucune clé
         enregistrée » sur une clé qui marche — et elle ne peut pas se réparer en
         recopiant la clé en local : on ne veut justement pas d'elle en local. */
      if (champ === 'iaTexte') aPousser.push(['ia_texte_cle_fin', 'elg_ia_texte_fin', v.slice(-4)]);
      if (champ === 'falLecture') aPousser.push(['fal_lecture_cle_fin', 'elg_fal_lecture_fin', v.slice(-4)]);
      if (champ === 'tnb') aPousser.push(['tnb_cle_fin', 'elg_tnb_fin', v.slice(-4)]);
    });
    /* Le plafond mensuel : PAS un secret, écrit tel quel — vide compris, ce qui
       rend la main au défaut de la passerelle. */
    if ('iaBudget' in s) {
      const b = String(s.iaBudget == null ? '' : s.iaBudget).trim();
      aPousser.push(['ia_texte_budget', 'elg_ia_texte_budget', b]);
    }
    // Resend : même règle, mais la clé vit dans le blob JSON `nl_cfg`.
    if ('resend' in s) {
      const rv = String(s.resend == null ? '' : s.resend).trim();
      if (rv) {
        let nl = {};
        try { nl = JSON.parse(localStorage.getItem('elg_nl_cfg') || '{}') || {}; } catch (e) { nl = {}; }
        nl.apiKey = rv;
        aPousser.push(['nl_cfg', 'elg_nl_cfg', JSON.stringify(nl)]);
      }
    }
    // Solde fal.ai : PAS un secret — écrit tel quel, vide compris. On ne RE-DATE
    // que s'il change (sinon la « consommation depuis » repartirait de zéro).
    if ('falSolde' in s) {
      const solde = String(s.falSolde == null ? '' : s.falSolde).trim();
      const avant = localStorage.getItem('elg_fal_solde') || '';
      aPousser.push(['fal_solde', 'elg_fal_solde', solde]);
      if (solde !== avant) aPousser.push(['fal_solde_maj', 'elg_fal_solde_maj', new Date().toISOString()]);
    }
    if (!aPousser.length) return Object.assign({ ok: true, rien: true }, _clesDonnees());
    const r = await _clesPousser(aPousser);
    if (!r.ok) return r;
    return Object.assign({ ok: true }, _clesDonnees());
  };
const _clesRetirer = async (quoi) => {
    if (!_hp('config-payments:edit')) return { ok: false, motif: 'lecture_seule' };
    const q = String(quoi || '');
    let aPousser;
    if (q === 'resend') {
      let nl = {};
      try { nl = JSON.parse(localStorage.getItem('elg_nl_cfg') || '{}') || {}; } catch (e) { nl = {}; }
      nl.apiKey = '';
      aPousser = [['nl_cfg', 'elg_nl_cfg', JSON.stringify(nl)]];
    } else if (q === 'falLecture') {
      aPousser = [['fal_lecture_cle', '', ''], ['fal_lecture_cle_fin', 'elg_fal_lecture_fin', '']];
    } else if (q === 'tnb') {
      aPousser = [['tnb_cle', '', ''], ['tnb_cle_fin', 'elg_tnb_fin', '']];
    } else if (q === 'iaTexte') {
      // La clé ET sa trace : laisser la trace ferait croire à une clé encore posée.
      aPousser = [['ia_texte_cle', '', ''], ['ia_texte_cle_fin', 'elg_ia_texte_fin', '']];
    } else if (_CLES_MAP[q]) {
      aPousser = [[_CLES_MAP[q].cfg, _CLES_MAP[q].ls, '']];
    } else {
      return { ok: false, motif: 'cle_inconnue', detail: q };
    }
    const r = await _clesPousser(aPousser);
    if (!r.ok) return r;
    return Object.assign({ ok: true }, _clesDonnees());
  };
const _poidsCategoriesDonnees = (cfg) => {
    const t = cfg.poidsCategories || {};
    const prods = DB.getProducts();
    const cles = [];
    /* les categories de l inventaire (le moteur n a pas getInvCats dans sa copie de DB : les sept de base) */
    const inv = (typeof DB.getInvCats === 'function') ? (DB.getInvCats() || []).map(c => c && c.catKey) : Object.keys(CAT_LABELS);
    inv.forEach(k => { if (k && cles.indexOf(k) < 0) cles.push(k); });
    prods.forEach(p => { if (p.category && cles.indexOf(p.category) < 0) cles.push(p.category); });
    return cles.map(k => {
      const v = parseFloat(t[k]);
      return { cle: k, libelle: CAT_LABELS[k] || (k.charAt(0).toUpperCase() + k.slice(1)),
        kg: (isFinite(v) && v > 0) ? v : null,
        produits: prods.filter(p => p.category === k).length,
        sansPoids: prods.filter(p => p.category === k && !(p.weight > 0)).length };
    });
  };
const _livraisonDonnees = () => {
    const cfg = DB.getShippingConfig();
    return { ok: true,
      international: !!cfg.international,
      shippingCost: cfg.shippingCost,
      freeThreshold: cfg.freeThreshold,
      // Le seuil INTERNATIONAL (2026-10-07) : 100 $ au Canada, 150 $ ailleurs.
      freeThresholdIntl: cfg.freeThresholdIntl,
      priorityCost: cfg.priorityCost,
      /* (2026-12-03, F4) le poids de repli de chaque categorie, et combien de produits n ont pas de poids */
      poidsCategories: _poidsCategoriesDonnees(cfg),
      /* ⚠ LES FRAIS RÉGLÉS ICI SONT FACTURÉS À LA CLIENTE à chaque commande —
         c'est de l'argent, pas de la présentation. */
      peutModifier: !!_hp('config-shipping:edit') };
  };
const _livraisonEcrireCoeur = async (saisie) => {
    if (!_hp('config-shipping:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const num = (v, d) => { const f = parseFloat(v); return (isFinite(f) && f >= 0) ? f : d; };
    // (2026-10-25, audit F1) Les frais facturés au client : « ok » seulement sur le verdict du serveur.
    const pris = await DB.saveShippingConfig({
      international: !!s.international,
      shippingCost: num(s.shippingCost, 14.99),
      freeThreshold: num(s.freeThreshold, 0),
      ...(('freeThresholdIntl' in s) ? { freeThresholdIntl: num(s.freeThresholdIntl, 0) } : {}),
      priorityCost: num(s.priorityCost, 0),
      /* (F4) vide = pas de poids pour la categorie (repli 300 g) ; absent = on garde l enregistre */
      ...((s.poidsCategories && typeof s.poidsCategories === 'object') ? { poidsCategories: Object.keys(s.poidsCategories).reduce((o, k) => {
        const f = parseFloat(String(s.poidsCategories[k]).replace(',', '.'));
        if (isFinite(f) && f > 0 && f < 100) o[k] = Math.round(f * 1000) / 1000;
        return o; }, {}) } : {}),
    });
    if (!pris) return { ok: false, motif: 'nuage', detail: 'le serveur n’a pas pris les frais de livraison — rien n’a changé' };
    return Object.assign({ ok: true }, _livraisonDonnees());
  };
const _paysDonnees = () => {
    const cfg = DB.getShippingConfig();
    const s = DB.getIntlShip();
    const exclus = s.exclus || [];
    const pays = DB.COUNTRIES.filter((p) => p.code !== 'CA').map((p) => ({
      code: p.code, nom: p.nom,
      // Les États-Unis se règlent PAR ÉTAT (une ligne par État, son nom complet).
      etats: (p.code === 'US' && DB.US_STATES) ? Object.keys(DB.US_STATES).sort().map((st) => ({
        code: st, name: DB.usStateName ? DB.usStateName(st) : st,
        livre: exclus.indexOf('US-' + st) === -1 })) : [],
      livre: exclus.indexOf(p.code) === -1,
    }));
    return {
      international: !!cfg.international,
      nbLivres: pays.filter((p) => p.livre).length,
      pays,
      peutModifier: !!_hp('config-shipping:edit'),
    };
  };
const _paysRelireCoeur = async () => Object.assign({ ok: true }, _paysDonnees());
const _paysExclureCoeur = async (code, livrer) => {
    if (!_hp('config-shipping:edit')) return { ok: false, motif: 'lecture_seule' };
    const c = String(code || '').toUpperCase();
    if (!c) return { ok: false, motif: 'echec', detail: 'pays attendu' };
    const tiret = c.indexOf('-');
    const base = tiret !== -1 ? c.slice(0, tiret) : c;
    if (!DB.COUNTRIES.some((p) => p.code === base)) return { ok: false, motif: 'echec', detail: base };
    if (tiret !== -1 && !(base === 'US' && DB.US_STATES && DB.US_STATES[c.slice(tiret + 1)])) {
      return { ok: false, motif: 'echec', detail: c };
    }
    const s = DB.getIntlShip();
    const ex = new Set(s.exclus || []);
    if (livrer) ex.delete(c); else ex.add(c);
    const r = await DB.saveIntlExclusions(Array.from(ex));
    if (!r.ok) return { ok: false, motif: 'nuage', detail: r.error || '' };
    return Object.assign({ ok: true }, _paysDonnees());
  };
const _retoursConfigDonnees = () => {
    const ra = _getReturnAddress();
    return { ok: true,
      name: ra.name || '', street: ra.street || '', city: ra.city || '',
      province: ra.province || 'QC', postal: ra.postal || '', country: ra.country || 'Canada',
      windowDays: ra.windowDays, halfDays: ra.halfDays,
      splitRefundEnabled: ra.splitRefundEnabled !== false,
      ajustementSeuil: (DB.getReturnPolicyConfig().ajustementSeuil) || 3,
      bonusCreditPct: DB.getReturnPolicyConfig().bonusCreditPct || 0,   // (8.28.0) la prime sur le crédit boutique
      configuree: !!(ra.street && ra.city),
      peutModifier: !!_hp('config-shipping:edit') };
  };
const _retoursConfigEcrireCoeur = async (saisie) => {
    if (!_hp('config-shipping:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    /* ⚠ BORNES (2026-10-16) : mêmes chiffres que les maxlength de la fenêtre — à changer DES DEUX CÔTÉS. */
    const clean = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
    let windowDays = parseInt(s.windowDays, 10);
    if (!isFinite(windowDays) || windowDays < 2) windowDays = 30;
    if (windowDays > 364) windowDays = 364;
    let ajuste = false;
    if (windowDays % 2 !== 0) { windowDays += 1; ajuste = true; }
    const splitRefundEnabled = s.splitRefundEnabled !== false;
    // Le seuil du conseil de taille (2026-10-07) : absent de l'envoi (coquille
    // plus ancienne) = on GARDE la valeur en place, jamais un retour au défaut.
    const ajustementSeuil = (s.ajustementSeuil != null && s.ajustementSeuil !== '')
      ? Math.max(1, Math.min(50, parseInt(s.ajustementSeuil, 10) || 3))
      : DB.getReturnPolicyConfig().ajustementSeuil;
    // (8.28.0) La prime sur le crédit boutique : même règle — absente de l'envoi, la valeur en place est GARDÉE.
    const bonusCreditPct = (s.bonusCreditPct != null && s.bonusCreditPct !== '')
      ? Math.max(0, Math.min(50, parseInt(s.bonusCreditPct, 10) || 0))
      : DB.getReturnPolicyConfig().bonusCreditPct;
    const pris = await _cfgEcrireAttendu('elg_return_address', JSON.stringify({
      name: clean(s.name, 80), street: clean(s.street, 120), city: clean(s.city, 60),
      province: clean(s.province, 40) || 'QC', postal: clean(s.postal, 12),
      country: clean(s.country, 40) || 'Canada', windowDays, splitRefundEnabled, ajustementSeuil, bonusCreditPct }));
    if (!pris) return { ok: false, motif: 'nuage', detail: 'le serveur n’a pas pris la configuration des retours — rien n’a changé' };
    return Object.assign({ ok: true, ajuste }, _retoursConfigDonnees());
  };
const _carMask = (v) => (v ? { defini: true, fin: String(v).slice(-4) } : { defini: false, fin: '' });
const _carriersEtat = async (tester) => {
    try {
      const ctrl = new AbortController(); const to = setTimeout(() => ctrl.abort(), tester ? 30000 : 8000);
      const r = await fetch('tarifs-livraison.php', { method: 'POST', credentials: 'include', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: tester ? 'tester' : 'etat' }) });
      clearTimeout(to);
      const j = await r.json();
      return (j && j.ok) ? (j.etats || {}) : null;
    } catch (e) { return null; }
  };
const _carriersTester = async () => {
    if (!_hp('config-shipping:edit')) return { ok: false, motif: 'lecture_seule' };
    const e = await _carriersEtat(true);
    return e ? { ok: true, cotation: e } : { ok: false, motif: 'echec' };
  };
const _JEUX_CHAMPS = {
    purolator: [['apiUsername', 'apiUsername'], ['motDePasse', 'apiPassword', 'm'], ['cleApi', 'apiKey', 'm'], ['accountNumber', 'accountNumber'],
                ['testReceiverAccount', 'testReceiverAccount'], ['testFreightAccount', 'testFreightAccount']],
    fedex:     [['clientId', 'clientId'], ['clientSecret', 'clientSecret', 'm'], ['accountNumber', 'accountNumber']],
    intelcom:  [['clientCode', 'clientCode'], ['cleApi', 'apiKey', 'm']],
    eshipper:  [['apiUsername', 'apiUsername'], ['motDePasse', 'apiPassword', 'm'], ['accountNumber', 'accountNumber']],
  };
const _cpCleSaisie = (cleTape, secretTape) => {
    const o = {};
    let c = String(cleTape == null ? '' : cleTape).trim();
    let sct = String(secretTape == null ? '' : secretTape).trim();
    if (c.indexOf('●') === 0) c = '';
    if (sct.indexOf('●') === 0) sct = '';
    const i = c.indexOf(':');
    if (i > -1) {
      const avant = c.slice(0, i).trim(), apres = c.slice(i + 1).trim();
      c = avant;
      if (!sct && apres) sct = apres;
    }
    if (c) o.apiUsername = c;
    if (sct) o.apiPassword = sct;
    return o;
  };
const _jeuxDe = (c) => (c && c.jeux && typeof c.jeux === 'object') ? c.jeux : null;
const _jeuVue = (t, c, j) => {
    const jeux = _jeuxDe(c);
    // Config d'avant les deux jeux (cache local pas encore relu) : le jeu actif = les champs à plat.
    const src = jeux ? (jeux[j] || {}) : ((c.mode || 'sandbox') === j ? c : {});
    const etat = (c.jeuxEtat && c.jeuxEtat[j]) || {};
    if (t === 'postes-canada') {
      /* (2026-10-19, sa demande) DEUX champs, comme le portail de Postes Canada : « Clé d'API »
         (stockée en apiUsername) et « Code API secret » (apiPassword). Chacun rend SA trace — on ne
         recolle jamais la paire dans la page. */
      return { cle: _carMask(src.apiUsername || ''), secret: _carMask(src.apiPassword || ''),
        customerNumber: src.customerNumber || '', contractId: src.contractId || '',
        plateforme: src.api || '', complet: !!etat.complet };
    }
    const v = { complet: !!etat.complet };
    (_JEUX_CHAMPS[t] || []).forEach(([vue, champ, m]) => { v[vue] = m ? _carMask(src[champ] || '') : (src[champ] || ''); });
    return v;
  };
const _carriersDonnees = async () => {
    const ens = await _ensureCarrierSecrets();
    const cotation = await _carriersEtat(false);
    const full = !!(typeof TursoDB !== 'undefined' && TursoDB.carriersFullLoaded && TursoDB.carriersFullLoaded());
    const cfg = DB.getCarriersConfig();
    const c = (k) => cfg[k] || {};
    const pc = c('postes-canada'), pur = c('purolator'), fdx = c('fedex'), ups = c('ups'), can = c('canpar'), ic = c('intelcom'), es = c('eshipper');
    const combo = (pc.apiUsername && pc.apiPassword) ? (pc.apiUsername + ':' + pc.apiPassword)
      : (pc.apiUsername || pc.apiPassword || '');
    const deuxJeux = (t, o) => Object.assign(o, { jeux: { sandbox: _jeuVue(t, c(t), 'sandbox'), production: _jeuVue(t, c(t), 'production') } });
    return {
      ok: true,
      charge: full,                       // false ⇒ la fenêtre avertit et n'écrit pas
      raison: ens.ok ? '' : (ens.reason || ''),
      mapbox: localStorage.getItem('elg_mapbox_token') || '',
      cotation: cotation || {},
      peutModifier: !!_hp('config-shipping:edit'),
      deuxJeux: true,                     // la fenêtre peut dessiner les deux blocs
      carriers: {
        'postes-canada': deuxJeux('postes-canada', { enabled: !!pc.enabled, cle: _carMask(combo),
          customerNumber: pc.customerNumber || '', contractId: pc.contractId || '', mode: pc.mode || 'sandbox',
          originName: pc.originName || (localStorage.getItem('elg_brand_name') || 'SANDRIZA'),
          originPhone: pc.originPhone || '', originAddress: pc.originAddress || '',
          originCity: pc.originCity || 'Montréal', originProvince: pc.originProvince || 'QC',
          originPostal: pc.originPostal || '' }),
        purolator: deuxJeux('purolator', { enabled: !!pur.enabled, apiUsername: pur.apiUsername || '',
          motDePasse: _carMask(pur.apiPassword || ''), cleApi: _carMask(pur.apiKey || ''), accountNumber: pur.accountNumber || '',
          mode: pur.mode || 'sandbox', testReceiverAccount: pur.testReceiverAccount || '', testFreightAccount: pur.testFreightAccount || '' }),
        fedex: deuxJeux('fedex', { enabled: !!fdx.enabled, clientId: fdx.clientId || '',
          clientSecret: _carMask(fdx.clientSecret || ''), accountNumber: fdx.accountNumber || '',
          mode: fdx.mode || 'sandbox' }),
        ups: { enabled: !!ups.enabled, clientId: ups.clientId || '',
          clientSecret: _carMask(ups.clientSecret || ''), accountNumber: ups.accountNumber || '' },
        intelcom: deuxJeux('intelcom', { enabled: !!ic.enabled, clientCode: ic.clientCode || '', cleApi: _carMask(ic.apiKey || ''),
          accountNumber: ic.trackingPrefix || '', mode: ic.mode || 'sandbox' }),
        canpar: { enabled: !!can.enabled, apiUsername: can.apiUsername || '',
          motDePasse: _carMask(can.apiPassword || ''), accountNumber: can.accountNumber || '' },
        eshipper: deuxJeux('eshipper', { enabled: !!es.enabled, apiUsername: es.apiUsername || '', motDePasse: _carMask(es.apiPassword || ''),
          accountNumber: es.accountNumber || '', mode: es.mode || 'sandbox' }),
      },
    };
  };
const _carriersReessayer = async () => {
    if (typeof TursoDB === 'undefined' || !TursoDB.carriersForceReload) return { ok: false, motif: 'indisponible' };
    try { await TursoDB.carriersForceReload(); return Object.assign({ ok: true }, await _carriersDonnees()); }
    catch (e) {
      const un = (e && e.message === 'unauthorized');
      return { ok: false, motif: un ? 'non_charge' : 'echec', detail: (e && e.message) || '' };
    }
  };
const _carriersEcrireCoeur = async (saisie) => {
    if (!_hp('config-shipping:edit')) return { ok: false, motif: 'lecture_seule' };
    // ⚠ On REFUSE d'écrire si la config complète n'est pas chargée : écrire des
    // secrets vides les effacerait. On tente d'abord un rechargement.
    /* ⚠⚠ ON RELIT LE SERVEUR, TOUJOURS, ET SANS REPLI (2026-10-05). Un champ secret laissé
       vide (« inchangé ») reprend la valeur de la copie LOCALE : chargée avant
       qu'une autre fenêtre ou un autre poste enregistre une nouvelle clé, elle
       renvoyait l'ANCIENNE au serveur au premier « Enregistrer » — même pour un
       changement d'adresse ou de FedEx. Cause SOUPÇONNÉE (non prouvée) de la clé
       de production de Postes Canada retrouvée remplacée par celle de test.
       La base fait foi ; la copie locale n'est qu'un cache. */
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.carriersForceReload) await TursoDB.carriersForceReload();
    } catch (e) {
      return { ok: false, motif: 'non_charge', detail: (e && e.message) || 'rechargement impossible' };
    }
    const s = saisie || {};
    const S = (o) => (o && typeof o === 'object') ? o : {};
    const txt = (v) => String(v == null ? '' : v).trim();
    const gard = (nouv, avant) => { const v = txt(nouv); return v ? v : (avant || ''); };
    const cur = DB.getCarriersConfig();
    const av = (k) => cur[k] || {};

    // Postes Canada — clé combinée utilisateur:motdepasse (vide = garder les deux).
    const pcIn = S(s['postes-canada']); const pcAv = av('postes-canada');
    let pcUser = pcAv.apiUsername || '', pcPass = pcAv.apiPassword || '';
    const combo = txt(pcIn.cle);
    if (combo) { const i = combo.indexOf(':'); pcUser = i > -1 ? combo.slice(0, i) : combo; pcPass = i > -1 ? combo.slice(i + 1) : ''; }
    cur['postes-canada'] = {
      enabled: !!pcIn.enabled, apiUsername: pcUser, apiPassword: pcPass,
      customerNumber: txt(pcIn.customerNumber), contractId: txt(pcIn.contractId),
      mode: pcIn.mode === 'production' ? 'production' : 'sandbox',
      originName: txt(pcIn.originName) || (localStorage.getItem('elg_brand_name') || 'SANDRIZA'),
      originPhone: txt(pcIn.originPhone).replace(/\D/g, ''),
      originAddress: txt(pcIn.originAddress),
      originCity: txt(pcIn.originCity) || 'Montréal',
      originProvince: txt(pcIn.originProvince) || 'QC',
      originPostal: txt(pcIn.originPostal).replace(/\s/g, '').toUpperCase(),
    };
    const purIn = S(s.purolator); const purAv = av('purolator');
    cur.purolator = { enabled: !!purIn.enabled, apiUsername: txt(purIn.apiUsername),
      apiPassword: gard(purIn.motDePasse, purAv.apiPassword), accountNumber: txt(purIn.accountNumber),
      // La CLÉ du portail Purolator (en-tête x-api-key), 3ᵉ identifiant à côté de l'ID client et du secret.
      apiKey: gard(purIn.cleApi, purAv.apiKey),
      // L'environnement et les comptes d'essai Purolator (2026-10-11). Une fenêtre plus ancienne qui ne
      // les envoie pas les GARDE.
      mode: ('mode' in purIn) ? (purIn.mode === 'production' ? 'production' : 'sandbox') : (purAv.mode || 'sandbox'),
      testReceiverAccount: ('testReceiverAccount' in purIn) ? txt(purIn.testReceiverAccount) : (purAv.testReceiverAccount || ''),
      testFreightAccount: ('testFreightAccount' in purIn) ? txt(purIn.testFreightAccount) : (purAv.testFreightAccount || '') };
    const fdxIn = S(s.fedex); const fdxAv = av('fedex');
    cur.fedex = { enabled: !!fdxIn.enabled, clientId: txt(fdxIn.clientId),
      clientSecret: gard(fdxIn.clientSecret, fdxAv.clientSecret), accountNumber: txt(fdxIn.accountNumber),
      mode: fdxIn.mode === 'production' ? 'production' : 'sandbox' };
    /* ⚠ LE SECRET COLLE DANS LA MAUVAISE CASE (2026-10-04) : le Client ID avait
       ete colle dans « Client Secret ». FedEx refusait le jeton (401), et la
       caisse ne proposait plus que Postes Canada. On refuse d enregistrer. */
    if (cur.fedex.clientSecret && cur.fedex.clientSecret === cur.fedex.clientId) {
      return { ok: false, motif: 'secret_egal_id',
        detail: 'FedEx : le Client Secret est identique au Client ID. Collez le Client Secret fourni par le portail FedEx (il est différent de l’identifiant).' };
    }
    const upsIn = S(s.ups); const upsAv = av('ups');
    cur.ups = { enabled: !!upsIn.enabled, clientId: txt(upsIn.clientId),
      clientSecret: gard(upsIn.clientSecret, upsAv.clientSecret), accountNumber: txt(upsIn.accountNumber) };
    // INTELCOM (2026-10-11) : code client, clé API (x-api-key, secret), préfixe des numéros de suivi
    // (2 car. min., commence par une lettre, majuscules et chiffres — règle Intelcom), environnement.
    const icIn = S(s.intelcom); const icAv = av('intelcom');
    if ('intelcom' in s) cur.intelcom = { enabled: !!icIn.enabled, clientCode: txt(icIn.clientCode),
      apiKey: gard(icIn.cleApi, icAv.apiKey), trackingPrefix: txt(icIn.accountNumber).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10),
      mode: icIn.mode === 'production' ? 'production' : 'sandbox' };
    // ESHIPPER (2026-10-11) : nom d'utilisateur et mot de passe API (« My Account » d'eShipper),
    // numéro de client facultatif, environnement (test.eshipper.com / web.eshipper.com).
    const esIn = S(s.eshipper); const esAv = av('eshipper');
    if ('eshipper' in s) cur.eshipper = { enabled: !!esIn.enabled, apiUsername: txt(esIn.apiUsername),
      apiPassword: gard(esIn.motDePasse, esAv.apiPassword), accountNumber: txt(esIn.accountNumber),
      mode: esIn.mode === 'production' ? 'production' : 'sandbox' };
    const canIn = S(s.canpar); const canAv = av('canpar');
    cur.canpar = { enabled: !!canIn.enabled, apiUsername: txt(canIn.apiUsername),
      apiPassword: gard(canIn.motDePasse, canAv.apiPassword), accountNumber: txt(canIn.accountNumber) };

    /* ══ LES DEUX JEUX (2026-10-19) : une fenêtre qui envoie `jeux` écrit CHAQUE bloc (bac à sable,
       production) ; un secret laissé vide n'est PAS envoyé — le serveur garde alors celui qui est
       enregistré (lt_fusionner). Le mode choisit seulement le jeu actif. Les champs à plat construits
       plus haut ne servent plus qu'aux pages d'avant : le serveur les recalcule depuis le jeu actif. */
    const _jeuxOk = (o) => o && o.jeux && typeof o.jeux === 'object';
    if (_jeuxOk(pcIn)) {
      const jeux = {};
      ['sandbox', 'production'].forEach((j) => {
        const x = S(pcIn.jeux[j]); const o = { customerNumber: txt(x.customerNumber), contractId: txt(x.contractId) };
        Object.assign(o, _cpCleSaisie(x.cle, x.secret));
        jeux[j] = o;
      });
      cur['postes-canada'].jeux = jeux;
    }
    let _egal = false;
    Object.keys(_JEUX_CHAMPS).forEach((t) => {
      const tin = S(s[t]);
      if (!_jeuxOk(tin) || !cur[t]) return;
      const jeux = {};
      ['sandbox', 'production'].forEach((j) => {
        const x = S(tin.jeux[j]); const o = {};
        _JEUX_CHAMPS[t].forEach(([vue, champ, m]) => {
          if (!(vue in x)) return;
          const v = txt(x[vue]);
          if (m && !v) return;            // secret non retapé : le serveur garde l'enregistré
          o[champ] = v;
        });
        if (t === 'fedex' && o.clientSecret && o.clientSecret === o.clientId) _egal = true;
        jeux[j] = o;
      });
      cur[t].jeux = jeux;
    });
    if (_egal) {
      return { ok: false, motif: 'secret_egal_id',
        detail: 'FedEx : le Client Secret est identique au Client ID. Collez le Client Secret fourni par le portail FedEx (il est différent de l’identifiant).' };
    }

    /* Les transporteurs dont la personne a TAPÉ une clé (secret saisi, ou
       identifiant différent de celui du serveur relu ci-dessus) : le serveur ne
       garde les identifiants enregistrés que pour les AUTRES (turso-proxy.php). */
    const _chg = [];
    if (combo) _chg.push('postes-canada');
    // ⚠ Comparer aux copies prises AVANT le remplacement (purAv…) : `av(t)` lit
    // l'objet déjà remplacé par la saisie et rendrait toujours « égal ».
    [['purolator', 'apiUsername', txt(purIn.motDePasse) || txt(purIn.cleApi), purAv], ['canpar', 'apiUsername', canIn.motDePasse, canAv],
     ['fedex', 'clientId', fdxIn.clientSecret, fdxAv], ['ups', 'clientId', upsIn.clientSecret, upsAv],
     ['intelcom', 'clientCode', icIn.cleApi, icAv], ['eshipper', 'apiUsername', esIn.motDePasse, esAv]].forEach(([t, champId, secretTape, avant]) => {
      if (txt(secretTape) || txt(cur[t] && cur[t][champId]) !== txt((avant || {})[champId])) _chg.push(t);
    });
    cur._identifiantsChanges = _chg;
    const res = await DB.saveCarriersConfig(cur);
    // Jeton Mapbox (public, clé de config à part).
    if ('mapbox' in s) {
      const mb = txt(s.mapbox);
      try { _lsSetOrig('elg_mapbox_token', mb); } catch (e) {}
      try { await TursoDB.setConfig('mapbox_token', mb); } catch (e) {}
    }
    if (!res || !res.ok) {
      return { ok: false, motif: (res && res.reason === 'unauthorized') ? 'non_charge' : 'nuage',
        detail: (res && res.reason) || '' };
    }
    // ⚠ On RELIT aussitôt : la copie locale porte encore les clés qu'on vient de taper ; le serveur
    // rend ses TRACES (et l'état « posée » de chaque jeu). Aucune clé ne reste dans la page.
    try { if (typeof TursoDB !== 'undefined' && TursoDB.carriersForceReload) await TursoDB.carriersForceReload(); } catch (e) {}
    return Object.assign({ ok: true }, await _carriersDonnees());
  };
const _ADM_THEMES = [
    { id: '',          label: 'Défaut',    bg: '#0e1825', accent: '#C49A6C' },
    { id: 'ocean',     label: 'Océan',     bg: '#04334d', accent: '#38BDF8' },
    { id: 'violet',    label: 'Violet',    bg: '#1a1537', accent: '#A78BFA' },
    { id: 'ardoise',   label: 'Ardoise',   bg: '#1a2332', accent: '#7DD3FC' },
    { id: 'graphite',  label: 'Graphite',  bg: '#141414', accent: '#FBBF24' },
    { id: 'emeraude',  label: 'Émeraude', bg: '#0a1f1a', accent: '#34D399' },
  ];
const _STORE_THEMES = [
    { id: '',         label: 'Défaut',   bg: '#FDF8F5', accent: '#C49A6C' },
    { id: 'ocean',    label: 'Océan',    bg: '#E0F2FE', accent: '#0891B2' },
    { id: 'forest',   label: 'Forêt',   bg: '#DCFCE7', accent: '#16A34A' },
    { id: 'moderne',  label: 'Moderne',  bg: '#F5F5F5', accent: '#171717' },
    { id: 'rose',     label: 'Rose',     bg: '#FFE4E6', accent: '#E11D48' },
    { id: 'or',       label: 'Or',       bg: '#FEF3C7', accent: '#B45309' },
  ];
const _getLT = () => { try { return JSON.parse(localStorage.getItem('elg_login_theme'))||{}; } catch { return {}; } };
const _LT_DEFAUTS = () => ({ bgFrom:'#0f172a', bgMid:'#1e1b4b', logoGradFrom:'#4f46e5',
    logoGradTo:'#7c3aed', btnGradFrom:'#4f46e5', btnGradTo:'#6366f1', cardBg:'#1e293b',
    cardBorder:'#334155', titleColor:'#e2e8f0', subtitleColor:'#64748b',
    subtitleText:"Panneau d'administration" });
const _LOGO_CLES = {
    store:          ['elg_logo_store',          'logo_store'],
    store_en:       ['elg_logo_store_en',       'logo_store_en'],
    admin:          ['elg_logo_admin',          'logo_admin'],
    login:          ['elg_logo_login',          'logo_login'],
    transparent:    ['elg_logo_transparent',    'logo_transparent'],
    transparent_en: ['elg_logo_transparent_en', 'logo_transparent_en'],
  };
const _MARQUE_CLES = [
    ['elg_brand_name',      'brand_name'],
    ['elg_brand_sub',       'brand_sub'],
    ['elg_brand_slogan',    'brand_slogan'],
    ['elg_brand_slogan_en', 'brand_slogan_en'],
    ['elg_logo_letter',     'logo_letter'],
    ['elg_brand_gradient',  'brand_gradient'],
  ];
const _MARQUE_JEUX = {
    nouveau: {
      // (2026-10-18, « grossis un peu le logo ») recadrés serrés ; NOUVEAUX NOMS : Cloudflare garde une image un mois
      // sous son nom. La connexion du personnel a le sien (devise plus foncée : elle est posée sur une plaque claire).
      store:          'https://www.sandriza.com/assets/marque/nouveau/logo-boutique-fr.png',
      store_en:       'https://www.sandriza.com/assets/marque/nouveau/logo-boutique-en.png',
      admin:          '',
      login:          'https://www.sandriza.com/assets/marque/nouveau/logo-connexion-v2-fr.png',   // « réduis un peu » (2026-10-18) : nouveau nom, cache
      transparent:    'https://www.sandriza.com/assets/marque/nouveau/logo-boutique-fr.png',
      transparent_en: 'https://www.sandriza.com/assets/marque/nouveau/logo-boutique-en.png',
    },
    ancien: {
      store:          'https://photos.sandriza.com/logos/2026/20260725_144529_37472af026.webp',
      store_en:       'https://photos.sandriza.com/logos/2026/20260725_144530_7b03653674.webp',
      admin:          '',
      login:          'https://photos.sandriza.com/logos/2026/20260725_144533_3b49d703eb.webp',
      transparent:    'https://photos.sandriza.com/logos/2026/20260725_144531_b53030f13b.webp',
      transparent_en: 'https://photos.sandriza.com/logos/2026/20260725_144532_605f54ebe4.webp',
    },
  };
const _marqueJeu = async (jeu) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const j = _MARQUE_JEUX[jeu];
    if (!j) return { ok: false, motif: 'jeu_inconnu', detail: String(jeu) };
    const aPousser = [['elg_marque_jeu', 'marque_jeu', jeu]];
    Object.keys(_LOGO_CLES).forEach(t => aPousser.push([_LOGO_CLES[t][0], _LOGO_CLES[t][1], j[t] || '']));
    aPousser.forEach(([ls, , v]) => { try { _lsSetOrig(ls, v); } catch (e) {} });
    try { if (typeof App !== 'undefined' && App.renderNav) App.renderNav(); } catch (e) {}
    try { await Promise.all(aPousser.map(([, k, v]) => TursoDB.setConfig(k, v))); }
    catch (e) { _logEchec('setConfig marque (jeu de logos)')(e);
      return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; }
    return Object.assign({ ok: true }, _marqueDonnees());
  };
const _MARQUE_FICHIERS = (() => {
    const B = 'assets/marque/nouveau/';
    const f = (chemin, nom, aide, fond) => ({ chemin: B + chemin, nom, aide: aide || '', fond: fond || '#ffffff' });
    return [
      { cle: 'svg', titre: 'Vectoriel (SVG)', aide: 'Agrandissable sans perte : imprimeur, enseigne, broderie, présentation.', fichiers: [
        f('svg/logo-sandriza-fr.svg', 'Logo — FR', 'Fond transparent.', '#f5f2ec'),
        f('svg/logo-sandriza-en.svg', 'Logo — EN', 'Fond transparent.', '#f5f2ec'),
        f('svg/logo-sandriza-fond-blanc-fr.svg', 'Logo sur fond blanc — FR'),
        f('svg/logo-sandriza-fond-blanc-en.svg', 'Logo sur fond blanc — EN'),
        f('svg/logo-sandriza-creme-fr.svg', 'Logo crème — FR', 'Pour fond sombre.', '#1a1a1a'),
        f('svg/logo-sandriza-creme-en.svg', 'Logo crème — EN', 'Pour fond sombre.', '#1a1a1a'),
        f('svg/monogramme-sz.svg', 'Monogramme « Sz »', 'Fond transparent.', '#f5f2ec'),
        f('svg/monogramme-sz-fond-blanc.svg', 'Monogramme sur fond blanc'),
        f('svg/monogramme-sz-creme.svg', 'Monogramme crème', 'Pour fond sombre.', '#1a1a1a'),
      ] },
      { cle: 'presentation', titre: 'Présentation (fond blanc)', aide: 'Images prêtes à projeter ou à glisser dans une diapo.', fichiers: [
        f('presentation/diapo-logo-1920x1080-fr.png', 'Diapo 1920 × 1080 — FR'),
        f('presentation/diapo-logo-1920x1080-en.png', 'Diapo 1920 × 1080 — EN'),
        f('presentation/diapo-logo-4k-3840x2160-fr.png', 'Diapo 4K — FR'),
        f('presentation/diapo-logo-4k-3840x2160-en.png', 'Diapo 4K — EN'),
        f('presentation/diapo-monogramme-4k-3840x2160.png', 'Diapo 4K — monogramme'),
        f('presentation/logo-fond-blanc-haute-resolution-fr.png', 'Logo haute résolution — FR', '4408 × 1856.'),
        f('presentation/logo-fond-blanc-haute-resolution-en.png', 'Logo haute résolution — EN', '4408 × 1856.'),
        f('presentation/monogramme-fond-blanc-2000px.png', 'Monogramme 2000 × 2000'),
      ] },
      { cle: 'png', titre: 'Images (PNG transparent)', aide: 'Les logos tels qu’ils servent sur le site.', fichiers: [
        f('logo-fr.png', 'Logo — FR', '', '#f5f2ec'), f('logo-en.png', 'Logo — EN', '', '#f5f2ec'),
        f('logo-creme-fr.png', 'Logo crème — FR', '', '#1a1a1a'), f('logo-creme-en.png', 'Logo crème — EN', '', '#1a1a1a'),
        f('logo-boutique-fr.png', 'Boutique — FR', '', '#f5f2ec'), f('logo-boutique-en.png', 'Boutique — EN', '', '#f5f2ec'),
        f('logo-boutique-creme-fr.png', 'Boutique crème — FR', '', '#1a1a1a'), f('logo-boutique-creme-en.png', 'Boutique crème — EN', '', '#1a1a1a'),
        f('logo-connexion-v2-fr.png', 'Connexion — FR', '', '#f5f2ec'), f('logo-connexion-v2-en.png', 'Connexion — EN', '', '#f5f2ec'),
        f('logo-carte-fr.png', 'Carte d’affaires — FR', '', '#f5f2ec'),
        f('monogramme-sz.png', 'Monogramme « Sz »', '', '#f5f2ec'),
        f('courriel-entete-fr.png', 'En-tête de courriel — FR'), f('courriel-entete-en.png', 'En-tête de courriel — EN'),
      ] },
      { cle: 'icones', titre: 'Icônes', aide: 'Icônes d’application, pastille de l’administration, image de partage.', fichiers: [
        f('fixes/sandriza-512.png', 'Icône 512 × 512'), f('fixes/sandriza-192.png', 'Icône 192 × 192'),
        f('fixes/boutique-maskable-512.png', 'Icône adaptative 512'), f('fixes/adm-mono.png', 'Pastille de l’administration', '', '#1a2035'),
        f('fixes/og-accueil.png', 'Image de partage (réseaux)'),
      ] },
    ];
  })();
const _marqueFichier = async (chemin) => {
    const c = String(chemin || '');
    let trouve = null;
    _MARQUE_FICHIERS.forEach(g => g.fichiers.forEach(x => { if (x.chemin === c) trouve = x; }));
    if (!trouve) return { ok: false, motif: 'fichier_inconnu', detail: c };
    let rep;
    try { rep = await fetch('/' + c, { cache: 'no-cache' }); }
    catch (e) { return { ok: false, motif: 'reseau', detail: String((e && e.message) || e) }; }
    if (!rep.ok) return { ok: false, motif: 'reseau', detail: 'HTTP ' + rep.status };
    const blob = await rep.blob();
    const dataUrl = await new Promise((res, rej) => {
      const r = new FileReader(); r.onload = () => res(String(r.result || '')); r.onerror = () => rej(r.error); r.readAsDataURL(blob);
    });
    return { ok: true, nom: c.split('/').pop(), dataUrl };
  };
const _marqueDonnees = () => {
    let grad = {}; try { grad = JSON.parse(localStorage.getItem('elg_brand_gradient') || '{}') || {}; } catch (e) {}
    let clt  = {}; try { clt  = JSON.parse(localStorage.getItem('elg_client_login_theme') || '{}') || {}; } catch (e) {}
    const logos = {};
    Object.keys(_LOGO_CLES).forEach(t => { logos[t] = localStorage.getItem(_LOGO_CLES[t][0]) || ''; });
    return { ok: true,
      marque: {
        name:     localStorage.getItem('elg_brand_name')      || 'SANDRIZA',
        sub:      localStorage.getItem('elg_brand_sub')       || 'ÉLÉGANCE · RAFFINEMENT · STYLE',
        slogan:   localStorage.getItem('elg_brand_slogan')    || '',
        sloganEN: localStorage.getItem('elg_brand_slogan_en') || '',
        letter:   localStorage.getItem('elg_logo_letter')     || 'É',
        gradient: { enabled: !!grad.enabled, from: grad.from || '#ec4899',
                    to: grad.to || '#3b82f6', dir: grad.dir || '135deg' },
      },
      logos,
      jeu: localStorage.getItem('elg_marque_jeu') === 'nouveau' ? 'nouveau' : 'ancien',
      // personne n'a encore choisi de jeu : le tableau de bord pose le nouveau d'office (une seule fois)
      jeuPose: !!localStorage.getItem('elg_marque_jeu'),
      jeux: _MARQUE_JEUX,
      // les fichiers du logo à télécharger ; `url` = l'adresse publique, pour la vignette
      telechargements: _MARQUE_FICHIERS.map(g => Object.assign({}, g, { fichiers: g.fichiers.map(x =>
        Object.assign({ url: 'https://www.sandriza.com/' + x.chemin }, x)) })),
      clientLogin: { bgFrom: clt.bgFrom || '#1a1a2e', bgTo: clt.bgTo || '#16213e',
                     textColor: clt.textColor || '#ffffff' },
      loginTheme: Object.assign(_LT_DEFAUTS(), _getLT()),
      peutModifier: !!_hp('config-appearance:edit') };
  };
const _marqueEcrire = async (saisie) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const aPousser = [];
    const poser = (ls, cfg, v) => { try { _lsSetOrig(ls, v); } catch (e) {} aPousser.push([cfg, v]); };

    // 1. Les logos, avant toute écriture (voir l'en-tête).
    const urls = {};
    const nouveaux = s.logosNouveaux || {};
    for (const type of Object.keys(nouveaux)) {
      if (!_LOGO_CLES[type]) return { ok: false, motif: 'logo_inconnu', detail: type };
      const b64 = String(nouveaux[type] || '');
      if (!b64) continue;
      if (!/^data:image\//i.test(b64)) return { ok: false, motif: 'pas_une_image', detail: type };
      try {
        urls[type] = (typeof TursoDB !== 'undefined' && TursoDB.uploadObjectIfDataUrl)
          ? await TursoDB.uploadObjectIfDataUrl(b64, 'logos') : b64;
      } catch (err) { return { ok: false, motif: 'depot', detail: String((err && err.message) || err) }; }
    }
    Object.keys(urls).forEach(t => poser(_LOGO_CLES[t][0], _LOGO_CLES[t][1], urls[t]));
    (s.logosEffaces || []).forEach(t => {
      if (_LOGO_CLES[t]) poser(_LOGO_CLES[t][0], _LOGO_CLES[t][1], '');
    });

    // 2. La marque, le thème client, le thème du personnel — chacun facultatif.
    if (s.marque) {
      const m = s.marque, g = m.gradient || {};
      /* ⚠ BORNES (2026-10-16) : mêmes chiffres que les maxlength de la fenêtre — à changer DES DEUX CÔTÉS. */
      poser('elg_brand_name',      'brand_name',      String(m.name || '').trim().slice(0, 40) || 'SANDRIZA');
      poser('elg_brand_sub',       'brand_sub',       String(m.sub || '').trim().slice(0, 120) || 'ÉLÉGANCE · RAFFINEMENT · STYLE');
      poser('elg_brand_slogan',    'brand_slogan',    String(m.slogan || '').trim().slice(0, 80));
      poser('elg_brand_slogan_en', 'brand_slogan_en', String(m.sloganEN || '').trim().slice(0, 80));
      poser('elg_logo_letter',     'logo_letter',     String(m.letter || '').trim().slice(0, 2) || 'É');
      poser('elg_brand_gradient',  'brand_gradient',  g.enabled ? JSON.stringify({ enabled: true,
        from: g.from || '#ec4899', to: g.to || '#3b82f6', dir: g.dir || '135deg' }) : '');
    }
    if (s.clientLogin) {
      const c = s.clientLogin;
      poser('elg_client_login_theme', 'client_login_theme', JSON.stringify({
        bgFrom: c.bgFrom || '#1a1a2e', bgTo: c.bgTo || '#16213e', textColor: c.textColor || '#ffffff' }));
    }
    if (s.loginTheme) {
      // ⚠ PAS d'`Object.assign` ici : un champ absent arrive à `undefined` et
      // ÉCRASERAIT le défaut au lieu de le laisser passer (une couleur perdue par
      // un identifiant mal orthographié serait invisible jusqu'à l'écran de
      // connexion). On ne retient que les valeurs réellement fournies.
      const t = _LT_DEFAUTS();
      Object.keys(t).forEach(k => {
        const val = s.loginTheme[k];
        if (val !== undefined && val !== null && String(val) !== '') t[k] = String(val);
      });
      poser('elg_login_theme', 'login_theme', JSON.stringify(t));
    }
    if (!aPousser.length) return { ok: false, motif: 'rien_a_ecrire' };
    try { if (typeof App !== 'undefined' && App.renderNav) App.renderNav(); } catch (e) {}
    try { await Promise.all(aPousser.map(([k, v]) => TursoDB.setConfig(k, v))); }
    catch (e) { _logEchec('setConfig marque')(e);
      return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; }
    return Object.assign({ ok: true }, _marqueDonnees());
  };
const _marqueReinit = async (quoi) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const cles = quoi === 'theme' ? [['elg_login_theme', 'login_theme']]
      : quoi === 'logos' ? _MARQUE_CLES.concat(Object.keys(_LOGO_CLES).map(t => _LOGO_CLES[t]))
      : null;
    if (!cles) return { ok: false, motif: 'quoi_inconnu', detail: String(quoi) };
    cles.forEach(([ls]) => { try { _lsSetOrig(ls, ''); } catch (e) {} });
    try { if (typeof App !== 'undefined' && App.renderNav) App.renderNav(); } catch (e) {}
    try { await Promise.all(cles.map(([, cfg]) => TursoDB.setConfig(cfg, ''))); }
    catch (e) { _logEchec('setConfig marque (réinitialisation)')(e);
      return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; }
    return Object.assign({ ok: true }, _marqueDonnees());
  };
const _HOURS_DEFAULTS = () => ({
    enabled: false,
    days: [
      { day:'Lundi',     dayEN:'Monday',    open:'09:00', close:'18:00', closed:false },
      { day:'Mardi',     dayEN:'Tuesday',   open:'09:00', close:'18:00', closed:false },
      { day:'Mercredi',  dayEN:'Wednesday', open:'09:00', close:'18:00', closed:false },
      { day:'Jeudi',     dayEN:'Thursday',  open:'09:00', close:'18:00', closed:false },
      { day:'Vendredi',  dayEN:'Friday',    open:'09:00', close:'17:00', closed:false },
      { day:'Samedi',    dayEN:'Saturday',  open:'10:00', close:'17:00', closed:false },
      { day:'Dimanche',  dayEN:'Sunday',    open:'',      close:'',      closed:true  },
    ]
  });
const _hoursDonnees = () => {
    let cfg; try { cfg = JSON.parse(localStorage.getItem('elg_hours') || 'null'); } catch (e) {}
    if (!cfg || !Array.isArray(cfg.days) || cfg.days.length !== 7) cfg = _HOURS_DEFAULTS();
    return { ok: true, cfg, peutModifier: !!_hp('config-appearance:edit') };
  };
const _hoursEcrire = (saisie) => {
    if (!_hp('config-appearance:edit')) return Promise.resolve({ ok: false, motif: 'lecture_seule' });
    const DAYS_FR = ['Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi','Dimanche'];
    const DAYS_EN = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
    const src = (saisie && Array.isArray(saisie.days)) ? saisie.days : [];
    // ⚠ ON RECONSTRUIT LES 7 JOURS DANS L'ORDRE, jamais la liste reçue telle
    // quelle : une saisie incomplète (fenêtre paginée, forme inattendue)
    // n'efface pas un jour ni n'en réordonne.
    const _hhmm = (v) => (/^\d{2}:\d{2}$/.test(String(v || '')) ? String(v) : '');
    const days = DAYS_FR.map((day, i) => {
      const d = src[i] || {};
      const closed = !!d.closed;
      return { day, dayEN: DAYS_EN[i],
               open: closed ? '' : _hhmm(d.open),
               close: closed ? '' : _hhmm(d.close),
               closed };
    });
    const cfg = { enabled: !!(saisie && saisie.enabled), days };
    /* (2026-10-19, lot M) VERSION OPTIMISTE : écrit seulement si les heures sont encore celles que l'écran
       a chargées ; sinon refus nommé, et la version du serveur remplace la copie locale. */
    return TursoDB.cfgVersion('hours', 'elg_hours', cfg)
      .then((r) => r && r.ok ? ({ ok: true, cfg })
        : (r && r.stale ? { ok: false, motif: 'perime', detail: 'Les heures ont été modifiées ailleurs : la version actuelle est rechargée.' }
          : { ok: false, motif: 'nuage', detail: String((r && r.error) || '') }))
      .catch((e) => ({ ok: false, motif: 'nuage', detail: String((e && e.message) || e) }));
  };
const _footerDonnees = () => {
    let fc = {}; try { fc = JSON.parse(localStorage.getItem('elg_footer_cfg') || '{}'); } catch (e) {}
    if (!fc || typeof fc !== 'object') fc = {};
    return { ok: true,
      cfg: {
        tagline: fc.tagline || '', address: fc.address || '', addressEN: fc.addressEN || '',
        email: fc.email || '', phone: fc.phone || '', tps: fc.tps || '', tvq: fc.tvq || '',
      },
      marque: localStorage.getItem('elg_brand_name') || 'SANDRIZA',
      annee: new Date().getFullYear(),
      peutModifier: !!_hp('config-appearance:edit') };
  };
const _footerEcrire = (saisie) => {
    if (!_hp('config-appearance:edit')) return Promise.resolve({ ok: false, motif: 'lecture_seule' });
    const s = saisie || {};
    /* ⚠ BORNES (2026-10-16) : mêmes chiffres que les maxlength de la fenêtre — à changer DES DEUX CÔTÉS. */
    const cfg = {
      tagline:   String(s.tagline || '').trim().slice(0, 120),
      address:   String(s.address || '').trim().slice(0, 200),
      addressEN: String(s.addressEN || '').trim().slice(0, 200),
      email:     String(s.email || '').trim().slice(0, 120),
      phone:     String(s.phone || '').trim().slice(0, 30),
      tps:       String(s.tps || '').trim().slice(0, 20),
      tvq:       String(s.tvq || '').trim().slice(0, 20),
    };
    const str = JSON.stringify(cfg);
    try { localStorage.setItem('elg_footer_cfg', str); } catch (e) {}
    try { if (typeof App !== 'undefined' && App.renderFooter) App.renderFooter(); } catch (e) {}
    return TursoDB.setConfig('footer_cfg', str)
      .then(() => ({ ok: true, cfg }))
      .catch((e) => { _logEchec('setConfig footer_cfg')(e);
        return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; });
  };
const _EMAIL_FUNCTIONS = [
    {key:'order_confirm',  label:'🛒 Confirmation de commande',         module:'Panier'},
    {key:'shipping',       label:'🚚 Avis d\'expédition',               module:'Expédition'},
    {key:'return',         label:'📦 Retours (toutes étapes)',          module:'Retours'},
    {key:'back_in_stock',  label:'🔔 Retour en inventaire',                  module:'Inventaire'},
    {key:'gift_card',      label:'💳 Carte-cadeau',                     module:'Promotions'},
    {key:'promo_code',     label:'🏷️ Code promotionnel envoyé client',  module:'Promotions'},
    {key:'password_reset', label:'🔑 Réinitialisation mot de passe',    module:'Compte'},
    {key:'newsletter',     label:'📧 Campagnes infolettre',             module:'Newsletter'},
    {key:'chain',          label:'🔗 Chaînes automatisées',             module:'Newsletter'},
    {key:'welcome_offer',  label:'🎁 Code de bienvenue (infolettre)',   module:'Newsletter'},
    {key:'livechat',       label:'💬 Chat hors-ligne / contact',        module:'Chat'},
    {key:'staff_welcome',    label:'📧 Bienvenue / Mot de passe temporaire',  module:'Personnel'},
    {key:'staff_inactivity', label:'⚠ Avertissement inactivité (staff)',      module:'Personnel'},
    {key:'cust_inactivity',  label:'⚠ Avertissement inactivité (clients)',    module:'Clients'},
    {key:'survey',           label:'📋 Sondage / satisfaction',              module:'Fidélisation'},
    {key:'accountant',       label:'📊 Lien comptable (accès comptable)',    module:'Comptabilité'},
    // Automatisations planifiées (cron) — le gabarit choisi s'applique au courriel envoyé
    // par la tâche correspondante (voir Admin → Automatisations et les fichiers cron-*.php).
    {key:'auto_stats',    label:'📊 Résumé quotidien',                    module:'Automatisations'},
    {key:'auto_delivery', label:'📦 Confirmation de livraison',           module:'Automatisations'},
    {key:'auto_coupon',   label:'🎁 Rappel de coupon expirant',           module:'Automatisations'},
    {key:'auto_pwexpiry', label:'🔑 Expiration mot de passe (personnel)', module:'Automatisations'},
  ];
const _getEmailTplStore = () => {
    let cfg = {}; try { cfg = JSON.parse(localStorage.getItem('elg_email_tpl')||'{}'); } catch {}
    if (!cfg.templates || !cfg.templates.length) cfg.templates = [{ id:'default', name:'Défaut', logoSz:true, headerBgFrom:'#1a1a2e', headerBgTo:'#2d1b69', headerSubtitle:'', footerBg:'#1a1a2e', footerTextColor:'#c4a882' }];
    if (!cfg.assignments) cfg.assignments = {};
    /* LE GABARIT « LOGO Sz » (2026-11-24) : toujours offert, comme « Défaut ». Tant qu'il n'est pas dans la config
       enregistrée, il vit ici seulement ; il est ÉCRIT dans le nuage dès qu'on le modifie ou qu'on l'attribue
       (_gabaritsAssignEcrireCoeur), car le serveur (lib-courriel.php) ne lit que la config. */
    if (!cfg.templates.some((t) => t.id === _GAB_LOGO_SZ.id)) cfg.templates.push(Object.assign({}, _GAB_LOGO_SZ));
    return cfg;
  };
const _GAB_LOGO_SZ = { id: 'sz_logo', name: 'Sandriza — Logo Sz', logoSz: true, headerBgFrom: '#111111', headerBgTo: '#111111',
    headerSubtitle: '', footerBg: '#faf6ef', footerTextColor: '#c49a6c' };
const _gabHex = (v, def) => { const s = String(v == null ? '' : v).trim(); return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toLowerCase() : def; };
const _gabaritsDonnees = () => {
    const cfg = _getEmailTplStore();
    const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    let tagline = ''; try { tagline = (JSON.parse(localStorage.getItem('elg_footer_cfg') || '{}') || {}).tagline || ''; } catch (e) {}
    return {
      ok: true,
      peutModifier: !!_hp('config-comms:edit'),
      marque: brand,
      tagline: tagline,
      fonctions: _EMAIL_FUNCTIONS.map((f) => ({ key: f.key, label: f.label, module: f.module })),
      gabarits: (cfg.templates || []).map((t) => ({
        id: t.id, name: t.name || '',
        headerBgFrom: t.headerBgFrom || '#1a1a2e', headerBgTo: t.headerBgTo || '#2d1b69',
        headerSubtitle: t.headerSubtitle || '', footerBg: t.footerBg || '#1a1a2e',
        footerTextColor: t.footerTextColor || '#c4a882', animated: !!t.animated, gifBanner: !!t.gifBanner,
        logoSz: t.id === 'default' || !!t.logoSz,   // « Défaut » = logo Sz, toujours (2026-11-24)
        supprimable: t.id !== 'default' && t.id !== _GAB_LOGO_SZ.id,
      })),
      attributions: Object.assign({}, cfg.assignments || {}),
    };
  };
const _gabaritsPousser = async (cfg, entrees) => {
    try { TursoDB.setLocalOnly('elg_email_tpl', cfg); } catch (e) {}
    for (const [sous, id, v] of entrees) {
      if (!(await TursoDB.configEntree('email_tpl', id, v, sous))) return { ok: false, motif: 'nuage', detail: TursoDB.lastListError() };
    }
    return null;
  };
const _gabaritEcrireCoeur = async (saisie) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    /* ⚠ BORNES (2026-10-16) : mêmes chiffres que les maxlength de la fenêtre — à changer DES DEUX CÔTÉS. */
    const name = String(s.name || '').trim().slice(0, 60);
    if (!name) return { ok: false, motif: 'nom_requis' };
    const tpl = {
      name,
      headerBgFrom: _gabHex(s.headerBgFrom, '#1a1a2e'),
      headerBgTo:   _gabHex(s.headerBgTo, '#2d1b69'),
      headerSubtitle: String(s.headerSubtitle || '').trim().slice(0, 160),
      footerBg:     _gabHex(s.footerBg, '#1a1a2e'),
      footerTextColor: _gabHex(s.footerTextColor, '#c4a882'),
      animated: !!s.animated, gifBanner: !!s.gifBanner,
    };
    // Une coquille d'avant 9.2.18 n'envoie pas logoSz : on garde alors ce que le gabarit portait.
    if (s.logoSz !== undefined) tpl.logoSz = !!s.logoSz;
    if (String(s.id || '') === 'default') tpl.logoSz = true;   // « Défaut » garde le logo Sz (2026-11-24, sa demande)
    const cfg = _getEmailTplStore();
    const id = String(s.id || '');
    let nouvId = id;
    if (!id || id === '__new__') {
      nouvId = 'tpl_' + Date.now().toString(36);
      cfg.templates.push(Object.assign({ id: nouvId }, tpl));
    } else {
      const idx = cfg.templates.findIndex((t) => t.id === id);
      if (idx < 0) return { ok: false, motif: 'introuvable' };
      cfg.templates[idx] = Object.assign({}, cfg.templates[idx], tpl);
    }
    const _gE = await _gabaritsPousser(cfg, [['templates', nouvId, cfg.templates.find((t) => t.id === nouvId)]]);
    if (_gE) return _gE;
    return Object.assign({ ok: true, id: nouvId }, _gabaritsDonnees());
  };
const _gabaritCopierCoeur = async (id) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const cfg = _getEmailTplStore();
    const src = cfg.templates.find((t) => t.id === String(id || ''));
    if (!src) return { ok: false, motif: 'introuvable' };
    const nouvId = 'tpl_' + Date.now().toString(36);
    const _copie = Object.assign({}, src, { id: nouvId, name: (src.name || '') + ' (copie)' });
    cfg.templates.push(_copie);
    const _gE = await _gabaritsPousser(cfg, [['templates', nouvId, _copie]]);
    if (_gE) return _gE;
    return Object.assign({ ok: true, id: nouvId }, _gabaritsDonnees());
  };
const _gabaritSupprimerCoeur = async (id) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const i = String(id || '');
    if (i === 'default') return { ok: false, motif: 'defaut_protege' };
    if (i === _GAB_LOGO_SZ.id) return { ok: false, motif: 'integre_protege' };
    const cfg = _getEmailTplStore();
    if (!cfg.templates.some((t) => t.id === i)) return { ok: false, motif: 'introuvable' };
    cfg.templates = cfg.templates.filter((t) => t.id !== i);
    const _re = [];
    Object.keys(cfg.assignments || {}).forEach((k) => { if (cfg.assignments[k] === i) { cfg.assignments[k] = 'default'; _re.push(['assignments', k, 'default']); } });
    // Les attributions d'abord (elles ne désignent plus le gabarit), puis le gabarit lui-même.
    const _gE = await _gabaritsPousser(cfg, _re.concat([['templates', i, null]]));
    if (_gE) return _gE;
    return Object.assign({ ok: true }, _gabaritsDonnees());
  };
const _gabaritsAssignEcrireCoeur = async (attributions) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const a = (attributions && typeof attributions === 'object') ? attributions : {};
    const cfg = _getEmailTplStore();
    const valides = new Set(cfg.templates.map((t) => t.id));
    const _ch = [];
    _EMAIL_FUNCTIONS.forEach((f) => { const v = String(a[f.key] || ''); if (v && valides.has(v) && cfg.assignments[f.key] !== v) { cfg.assignments[f.key] = v; _ch.push(['assignments', f.key, v]); } });
    /* Le gabarit « Logo Sz » qu'on attribue : on l'écrit D'ABORD dans le nuage (sans quoi le serveur retomberait sur
       « Défaut »). Toujours, et non « s'il manque » : le miroir local le reçoit dès qu'un AUTRE gabarit s'enregistre,
       il ne prouve donc pas qu'il soit dans le nuage. L'écrire deux fois ne coûte rien. */
    if (_ch.some((x) => x[2] === _GAB_LOGO_SZ.id)) _ch.unshift(['templates', _GAB_LOGO_SZ.id, cfg.templates.find((t) => t.id === _GAB_LOGO_SZ.id)]);
    const _gE = await _gabaritsPousser(cfg, _ch);
    if (_gE) return _gE;
    return Object.assign({ ok: true }, _gabaritsDonnees());
  };
const _LOGO_KEY = 'elg_logo_library';
const _logoGetAll = () => { try { const a = JSON.parse(localStorage.getItem(_LOGO_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const _logoSave = (arr) => {
    if (typeof TursoDB !== 'undefined' && TursoDB.syncPrivateList) { try { TursoDB.syncPrivateList(_LOGO_KEY, 'logo_library', arr); return true; } catch (e) {} }
    try { localStorage.setItem(_LOGO_KEY, JSON.stringify(arr)); return true; } catch (e) { return false; }
  };
const _logothequeDonnees = () => ({
    ok: true, peutModifier: !!_hp('config-appearance:edit'),
    logos: _logoGetAll().slice().sort((a, b) => (b.uploadedAt || 0) - (a.uploadedAt || 0)),
  });
const _logothequeAjouterCoeur = async (saisie) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {}, m = s.meta || {};
    const dataUrl = String(s.dataUrl || '');
    if (!/^data:image\//.test(dataUrl)) return { ok: false, motif: 'image_invalide' };
    if (typeof TursoDB === 'undefined' || !TursoDB.uploadObject) return { ok: false, motif: 'nuage', detail: 'stockage indisponible' };
    let url;
    try { url = await TursoDB.uploadObject(dataUrl, 'logos'); }
    catch (e) { return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; }
    const num = (v) => { const n = Number(v); return isFinite(n) ? n : 0; };
    const pw = num(m.printW);
    const it = {
      id: 'lg' + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36),
      name: String(m.name || 'image').slice(0, 60), url,
      w: num(m.w), h: num(m.h), alpha: !!m.alpha,
      printW: pw > 0 ? Math.round(pw * 1000) / 1000 : 0,
      printH: num(m.printH) > 0 ? Math.round(num(m.printH) * 1000) / 1000 : 0,
      dpi: num(m.dpi) > 0 ? Math.round(num(m.dpi)) : 0,
      mode: String(m.mode || 'keep'), srcW: num(m.srcW), srcH: num(m.srcH),
      uploadedAt: Date.now(),
    };
    const arr = _logoGetAll(); arr.unshift(it);
    if (!_logoSave(arr)) return { ok: false, motif: 'nuage', detail: 'écriture locale impossible' };
    return Object.assign({ ok: true, id: it.id }, _logothequeDonnees());
  };
const _logothequeRenommerCoeur = (saisie) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {}, id = String(s.id || ''), name = String(s.name || '').trim();
    if (!name) return { ok: false, motif: 'nom_requis' };
    const arr = _logoGetAll(), x = arr.find((y) => y.id === id);
    if (!x) return { ok: false, motif: 'introuvable' };
    x.name = name.slice(0, 60); _logoSave(arr);
    return Object.assign({ ok: true }, _logothequeDonnees());
  };
const _logothequeRetirerCoeur = (id) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const i = String(id || ''), arr = _logoGetAll();
    if (!arr.some((x) => x.id === i)) return { ok: false, motif: 'introuvable' };
    _logoSave(arr.filter((x) => x.id !== i));
    return Object.assign({ ok: true }, _logothequeDonnees());
  };
const _APPARENCE_CLES = {
    adm:   { ls: 'elg_adm_theme',   cfg: 'adm_theme',   choix: () => _ADM_THEMES },
    store: { ls: 'elg_store_theme', cfg: 'store_theme', choix: () => _STORE_THEMES },
  };
const _apparenceDonnees = () => ({
    ok: true,
    admThemes:   _ADM_THEMES.map(t => ({ id: t.id, label: t.label, bg: t.bg, accent: t.accent })),
    storeThemes: _STORE_THEMES.map(t => ({ id: t.id, label: t.label, bg: t.bg, accent: t.accent })),
    adm:   localStorage.getItem('elg_adm_theme')   || '',
    store: localStorage.getItem('elg_store_theme') || '',
    peutModifier: !!_hp('config-appearance:edit'),
  });
const _apparenceEcrire = (saisie) => {
    if (!_hp('config-appearance:edit')) return Promise.resolve({ ok: false, motif: 'lecture_seule' });
    const s = saisie || {};
    const aEcrire = [];
    for (const champ of Object.keys(_APPARENCE_CLES)) {
      if (!(champ in s)) continue; // on n'écrit que ce qui est proposé
      const d = _APPARENCE_CLES[champ];
      const v = String(s[champ] == null ? '' : s[champ]);
      // Un thème inconnu poserait un `data-...-theme` sans feuille de style :
      // l'écran partirait sur des couleurs par défaut sans qu'on sache pourquoi.
      if (!d.choix().some(t => t.id === v)) return Promise.resolve({ ok: false, motif: 'theme_inconnu', detail: champ + ' = ' + v });
      aEcrire.push([d, v]);
    }
    if (!aEcrire.length) return Promise.resolve({ ok: false, motif: 'rien_a_ecrire' });
    aEcrire.forEach(([d, v]) => { try { _lsSetOrig(d.ls, v); } catch (e) {} });
    try { _applyThemes(); } catch (e) {}
    return Promise.all(aEcrire.map(([d, v]) => TursoDB.setConfig(d.cfg, v)))
      .then(() => Object.assign({ ok: true }, _apparenceDonnees()))
      .catch((e) => { _logEchec('setConfig thème')(e);
        return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; });
  };
const _migrerR2Coeur = async () => {
    if (!_hp('config-system:edit')) return { ok: false, motif: 'lecture_seule' };
    if (typeof TursoDB === 'undefined' || !TursoDB.uploadObjectIfDataUrl) return { ok: false, motif: 'r2_indispo' };
    const btn = document.getElementById('r2-migrate-btn');
    const setBtn = t => { if (btn) btn.textContent = t; };
    let migrated = 0, errors = 0;
    const up = v => TursoDB.uploadObjectIfDataUrl(v, 'products');
    const prods = DB.getProducts();
    for (let i = 0; i < prods.length; i++) {
      const p = prods[i]; setBtn(`⏳ Produits ${i + 1}/${prods.length}…`);
      try {
        const patch = {}; let changed = false;
        if (typeof p.image === 'string' && p.image.startsWith('data:')) { patch.image = await up(p.image); changed = true; }
        if (p.additionalImages && typeof p.additionalImages === 'object') {
          const ai = { ...p.additionalImages }; let c2 = false;
          for (const k of Object.keys(ai)) if (typeof ai[k] === 'string' && ai[k].startsWith('data:')) { ai[k] = await up(ai[k]); c2 = true; }
          if (c2) { patch.additionalImages = ai; changed = true; }
        }
        if (p.colorVariants && typeof p.colorVariants === 'object') {
          const cv = JSON.parse(JSON.stringify(p.colorVariants)); let c3 = false;
          for (const c of Object.keys(cv)) { const slots = cv[c]; if (slots && typeof slots === 'object') for (const s of Object.keys(slots)) if (typeof slots[s] === 'string' && slots[s].startsWith('data:')) { slots[s] = await up(slots[s]); c3 = true; } }
          if (c3) { patch.colorVariants = cv; changed = true; }
        }
        if (changed) { DB.updateProduct(p.id, patch); const fp = DB.getProductById(p.id); if (fp) await TursoDB.upsert('products', p.id, fp).catch(() => {}); migrated++; }
      } catch (e) { errors++; console.warn('[R2 migrate] produit', p.id, e); }
    }
    try {
      const arr = JSON.parse(localStorage.getItem('elg_return_requests') || '[]'); let changedAny = false;
      for (let i = 0; i < arr.length; i++) {
        const r = arr[i]; setBtn(`⏳ Retours ${i + 1}/${arr.length}…`);
        if (typeof r.photo === 'string' && r.photo.startsWith('data:')) {
          try { r.photo = await TursoDB.uploadObjectIfDataUrl(r.photo, 'returns'); changedAny = true; migrated++; }
          catch (e) { errors++; console.warn('[R2 migrate] retour', r.id, e); }
        }
      }
      if (changedAny) TursoDB.syncPrivateList('elg_return_requests', 'return_reqs', arr);
    } catch (e) { console.warn('[R2 migrate] returns', e); }

    // ── Images de CONFIGURATION encore en base64 ───────────────────────────
    // Logos, avatars du clavardage et visuel de l'offre infolettre étaient
    // stockés en base64 dans la config Turso : ~540 Ko renvoyés à CHAQUE
    // visiteur dans le fetch_all, alors qu'ils ne changent presque jamais. Les
    // chemins d'enregistrement téléversent déjà vers R2 — il ne reste qu'à
    // rattraper l'existant. (Les URL R2 s'affichent exactement pareil dans un
    // <img>, aucun changement visible côté boutique.)
    const _isB64 = v => typeof v === 'string' && v.startsWith('data:');
    const _cfgLogoKeys = ['elg_logo_store', 'elg_logo_store_en', 'elg_logo_transparent',
      'elg_logo_transparent_en', 'elg_logo_login', 'elg_logo_admin'];
    for (const k of _cfgLogoKeys) {
      const v = localStorage.getItem(k);
      if (!_isB64(v)) continue;
      setBtn('⏳ Logos…');
      try { localStorage.setItem(k, await TursoDB.uploadObjectIfDataUrl(v, 'logos')); migrated++; }
      catch (e) { errors++; console.warn('[R2 migrate] logo', k, e); }
    }
    try {
      const cc = JSON.parse(localStorage.getItem('elg_chat_cfg') || '{}');
      let ccChanged = false;
      for (const f of ['agentAvatar', 'agentAvatarMale', 'agentAvatarFemale']) {
        if (!_isB64(cc[f])) continue;
        setBtn('⏳ Avatars du clavardage…');
        try { cc[f] = await TursoDB.uploadObjectIfDataUrl(cc[f], 'divers'); ccChanged = true; migrated++; }
        catch (e) { errors++; console.warn('[R2 migrate] avatar', f, e); }
      }
      if (Array.isArray(cc.agents)) {
        for (const a of cc.agents) {
          if (!a || !_isB64(a.photo)) continue;
          setBtn('⏳ Photos des agents…');
          try { a.photo = await TursoDB.uploadObjectIfDataUrl(a.photo, 'divers'); ccChanged = true; migrated++; }
          catch (e) { errors++; console.warn('[R2 migrate] photo agent', e); }
        }
      }
      if (ccChanged) localStorage.setItem('elg_chat_cfg', JSON.stringify(cc));
    } catch (e) { console.warn('[R2 migrate] chat_cfg', e); }
    try {
      const off = JSON.parse(localStorage.getItem('elg_nl_offer') || 'null');
      if (off && _isB64(off.imageUrl)) {
        setBtn('⏳ Offre infolettre…');
        off.imageUrl = await TursoDB.uploadObjectIfDataUrl(off.imageUrl, 'divers');
        localStorage.setItem('elg_nl_offer', JSON.stringify(off));
        migrated++;
      }
    } catch (e) { errors++; console.warn('[R2 migrate] nl_offer', e); }

    return { ok: true, migrated, errors };
  };
const _bdDonnees = () => ({
    ok: true,
    /* ⚠⚠⚠ RESTAURER REMPLACE LES DONNÉES D'AUJOURD'HUI par celles d'un autre
       jour : tout ce qui a été fait depuis disparaît. Ce droit touche TOUTE la
       boutique d'un coup — il a le sien depuis le 2026-09-13, au lieu d'être
       confondu avec le choix d'une police de caractères. */
    peutModifier: !!_hp('config-system:edit'),
    cles: Object.values((typeof TursoDB !== 'undefined' && TursoDB._CFG_MAP) || {}),
  });
const _bdTesterCoeur = async () => {
    if (typeof TursoDB === 'undefined' || !TursoDB.test) return { ok: false, motif: 'indisponible' };
    try { await TursoDB.test(); return { ok: true }; }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _bdPousserCoeur = async () => {
    if (!_hp('config-system:edit')) return { ok: false, motif: 'lecture_seule' };
    try { const r = await TursoDB.pushAll(); return { ok: true, pousse: (r && r.pushed) || 0, retenu: (r && r.held) || 0 }; }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _bdRestaurerCoeur = async () => {
    if (!_hp('config-system:edit')) return { ok: false, motif: 'lecture_seule' };
    try {
      await TursoDB.fetchAll();
      // Recharge la FENÊTRE PRINCIPALE (où tourne ce cœur) pour tout redessiner.
      setTimeout(() => { try { location.reload(); } catch (e) {} }, 900);
      return { ok: true };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _bdMigrerCoeur = async () => _migrerR2Coeur();
const _bdStockageCoeur = async () => {
    try {
      const r = await fetch('storage-stats.php', { credentials: 'include' });
      const d = await r.json().catch(() => null);
      if (!d || !d.ok) return { ok: false, motif: 'echec' };
      return { ok: true, turso: d.turso || null, r2: d.r2 || null };   // r2.dossiers : le détail par dossier (2026-11-24)
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _vipMotif = (e) => {
    const s = (e && e.status) || 0, m = String((e && e.message) || '');
    if (s === 401) return 'session';
    if (s === 403) return m === 'role' ? 'role' : 'droit';
    if (s === 409 && m === 'pas_lance') return 'pas_lance';
    if (s === 503 && m === 'resend_absent') return 'resend';
    if (s === 503 && m === 'essai') return 'essai';
    return 'echec';
  };
const _vipDonnees = async () => {
    const cfg = DB.getVipCfg();
    let compte = null, lance = false, compteMotif = '';
    try {
      const r = await TursoDB.vipCodes('etat');
      if (r && r.ok) {
        lance = !!r.lance;
        compte = { vips: r.vips || 0, envoyes: r.envoyes || 0, aEnvoyer: r.aEnvoyer || 0, retirees: r.retirees || 0 };
      } else compteMotif = 'echec';
    } catch (e) { compteMotif = _vipMotif(e); }
    return { ok: true, peutModifier: !!_hp('config-system:edit'), cfg, compte, compteMotif, lance };
  };
const _vipEcrireCoeur = async (saisie) => {
    if (!_hp('config-system:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = (saisie && typeof saisie === 'object') ? saisie : {};
    const cur = DB.getVipCfg();
    const txt = (v, max, def) => (typeof v === 'string') ? v.trim().slice(0, max) : def;
    const ent = (v, min, max, def) => { const n = parseInt(v, 10); return (isFinite(n) && n >= min && n <= max) ? n : def; };
    const out = {
      actif: (typeof s.actif === 'boolean') ? s.actif : cur.actif,
      titre: txt(s.titre, 120, cur.titre), titreEN: txt(s.titreEN, 120, cur.titreEN),
      texte: txt(s.texte, 1200, cur.texte), texteEN: txt(s.texteEN, 1200, cur.texteEN),
      rabaisPct: ent(s.rabaisPct, 1, 90, cur.rabaisPct),
      validiteJours: ent(s.validiteJours, 1, 365, cur.validiteJours),
    };
    if (!out.titre) return { ok: false, motif: 'echec', detail: 'titre requis' };
    const str = JSON.stringify(out);
    TursoDB.setLocalOnly('elg_vip_cfg', str);
    const nuage = await TursoDB.reliableConfigSave('vip_cfg', str);
    // Le lien « Liste VIP » du pied de page suit l'interrupteur.
    try { if (typeof App !== 'undefined' && App.renderFooter) App.renderFooter(); } catch (e) {}
    return Object.assign(await _vipDonnees(), { ok: true, nuage });
  };
const _vipEnvoyerCoeur = async () => {
    if (!_hp('config-system:edit')) return { ok: false, motif: 'lecture_seule' };
    const t0 = Date.now();
    const tot = { envoyes: 0, echecs: 0, deja: 0, restants: 0 };
    let premier = true;
    for (let i = 0; i < 40; i++) {
      let r;
      try { r = await TursoDB.vipCodes('envoyer'); }
      catch (e) {
        if (premier) return { ok: false, motif: _vipMotif(e), detail: String((e && e.message) || '') };
        break;   // un lot est déjà parti : on rend ce qui est fait
      }
      if (!r || !r.ok) { if (premier) return { ok: false, motif: 'echec' }; break; }
      if (premier) tot.deja = r.deja || 0;
      premier = false;
      tot.envoyes += r.envoyes || 0;
      tot.echecs = r.echecs || 0;   // les échecs du DERNIER lot : ils seront repris
      tot.restants = r.restants || 0;
      if (!tot.restants || !(r.envoyes > 0) || Date.now() - t0 > 7 * 60000) break;
    }
    return Object.assign(await _vipDonnees(), { ok: true, resultat: tot });
  };
const _iconSlugify = (s) => (s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,24) || 'icone';
const _ICONES_LS = 'elg_custom_icons';
const _iconesDonnees = () => ({
    ok: true,
    icones: DB.getIcons().map(i => ({ id: i.id, tag: i.tag, name: i.name, url: i.dataUrl })),
    peutModifier: !!_hp('config-appearance:edit'),
  });
const _iconeAjouterCoeur = async (saisie) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const nom = String(s.nom || '').trim();
    const image = String(s.image || '');
    if (!nom) return { ok: false, motif: 'nom_requis' };
    if (!/^data:image\//i.test(image)) return { ok: false, motif: 'pas_une_image' };
    let src;
    try { src = await ImageTools.processIconData(image); }
    catch (e) { return { ok: false, motif: 'image_illisible', detail: String((e && e.message) || e) }; }
    // Le retrait de fond est un algorithme LOCAL (canevas) : rien à payer, et
    // un échec ne doit pas perdre l'icône — on garde alors l'image telle quelle.
    if (s.retirerFond) { try { src = await ImageTools.removeBg(src); } catch (e) {} }
    try { if (typeof TursoDB !== 'undefined') src = await TursoDB.uploadObjectIfDataUrl(src, 'logos'); }
    catch (e) { return { ok: false, motif: 'depot', detail: String((e && e.message) || e) }; }
    const icons = DB.getIcons();
    const base = _iconSlugify(nom);
    let tag = base, n = 1;
    while (icons.some(i => i.tag === tag)) { tag = `${base}-${++n}`; }
    const _ic = { id: 'ico_' + Date.now(), tag, name: nom, dataUrl: src, createdAt: new Date().toISOString() };
    icons.push(_ic);
    // (2026-10-19, audit — lot S1, point 7) UNE icône part (config_entree) — plus la liste entière de la copie du poste.
    try { _lsSetOrig(_ICONES_LS, JSON.stringify(icons)); } catch (e) {}
    if (!(await TursoDB.configEntree('icons', _ic.id, _ic))) return { ok: false, motif: 'nuage', detail: TursoDB.lastListError() };
    return Object.assign({ ok: true, tag }, _iconesDonnees());
  };
const _iconeSupprimerCoeur = async (id) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const icons = DB.getIcons();
    if (!icons.some(i => i.id === id)) return { ok: false, motif: 'introuvable' };
    try { _lsSetOrig(_ICONES_LS, JSON.stringify(icons.filter(i => i.id !== id))); } catch (e) {}
    if (!(await TursoDB.configEntree('icons', id, null))) return { ok: false, motif: 'nuage', detail: TursoDB.lastListError() };
    return Object.assign({ ok: true }, _iconesDonnees());
  };
const _icoTelecharger = async (dataUrl, nomFichier) => {
    const icoUrl = await ImageTools.pngToIco(dataUrl);
    const a = document.createElement('a');
    a.href = icoUrl; a.download = nomFichier; a.click();
  };
const _iconeIcoCoeur = async (id) => {
    const ic = DB.getIcons().find(i => i.id === id);
    if (!ic) return { ok: false, motif: 'introuvable' };
    try { await _icoTelecharger(ic.dataUrl, `${ic.tag}.ico`); }
    catch (e) { return { ok: false, motif: 'conversion', detail: String((e && e.message) || e) }; }
    return { ok: true, fichier: `${ic.tag}.ico` };
  };
const _icoConvertirCoeur = async (saisie) => {
    const s = saisie || {};
    const image = String(s.image || '');
    if (!/^data:image\//i.test(image)) return { ok: false, motif: 'pas_une_image' };
    // ⚠ PAS de redimensionnement ici : le .ico porte jusqu'à 256 px et chaque
    // taille se ré-échantillonne depuis l'ORIGINAL. Passer par la règle des
    // icônes de texte (96 px) donnerait un .ico flou en grande taille.
    let src = image;
    if (s.retirerFond) { try { src = await ImageTools.removeBg(src); } catch (e) {} }
    const nom = _iconSlugify(String(s.nom || 'icone')) + '.ico';
    try { await _icoTelecharger(src, nom); }
    catch (e) { return { ok: false, motif: 'conversion', detail: String((e && e.message) || e) }; }
    return { ok: true, fichier: nom };
  };
const _taxDiffs = () => {
    const cur = Tax.getRules(), ref = Tax.DEFAULT_RULES;
    const diffs = [];
    (Tax.PROV_ORDER || []).forEach(prov => {
      const cMap = {}; (cur.canada[prov] || []).forEach(x => { cMap[x.code] = x; });
      const rMap = {}; (ref.canada[prov] || []).forEach(x => { rMap[x.code] = x; });
      const codes = Array.from(new Set([...Object.keys(cMap), ...Object.keys(rMap)]));
      codes.forEach(code => {
        const cr = cMap[code] ? cMap[code].rate : null, rr = rMap[code] ? rMap[code].rate : null;
        if (cr !== rr) diffs.push({ prov, code, name: (rMap[code] && rMap[code].name) || (cMap[code] && cMap[code].name) || code, cur: cr, ref: rr });
      });
    });
    return diffs;
  };
const _taxPct = (r) => (r == null ? null : parseFloat((r * 100).toFixed(4)));
const _taxComposantes = (liste) => (liste || []).map(c => ({
    code: c.code || '', name: c.name || '', pct: _taxPct(c.rate), remitTo: c.remitTo || '' }));
const _taxesDonnees = () => {
    const r = Tax.getRules();
    /* ⚠ LE CANADA SEULEMENT (2026-10-02, sa décision) : aucune taxe n'est perçue
       hors du Canada, il n'y a donc plus de table de taux étrangers. */
    let _empr = '';
    try { _empr = Tax.empreinte ? Tax.empreinte(JSON.parse(localStorage.getItem('elg_tax_rules'))) : ''; } catch (e) {}
    return { ok: true, empreinte: _empr,
      provinces: (Tax.PROV_ORDER || []).map(p => ({
        code: p, nom: (Tax.PROV_NAMES || {})[p] || '', composantes: _taxComposantes(r.canada && r.canada[p]) })),
      lastReviewed: r.lastReviewed || '', updatedBy: r.updatedBy || '',
      ecarts: _taxDiffs().map(d => ({ prov: d.prov, code: d.code, nom: d.name,
        actuel: _taxPct(d.cur), reference: _taxPct(d.ref) })),
      /* ⚠⚠ UN TAUX DE TAXE CHANGE CE QUE LA CLIENTE PAIE et ce qu'on remet au
         gouvernement. Même réserve que les clés : ce n'est pas de la mise en page. */
      peutModifier: !!_hp('config-payments:edit') };
  };
const _taxesVerdict = async (rules, empreinte) => {
    const r = await Tax.saveRules(rules, empreinte);
    if (r && r.ok) return Object.assign({ ok: true }, _taxesDonnees());
    // `saveRules` a déjà rapatrié la version courante dans le miroir local :
    // `_taxesDonnees()` rend donc la VRAIE grille, pas celle qu'on croyait avoir.
    if (r && r.stale) return Object.assign({ ok: false, motif: 'concurrence',
      par: r.by || '', le: r.at || '' }, _taxesDonnees());
    return { ok: false, motif: 'nuage', detail: (r && r.error) || '' };
  };
const _taxEstampiller = (rules) => {
    rules.lastReviewed = new Date().toISOString().slice(0, 10);
    const st = (typeof Staff !== 'undefined' && Staff.getCurrentStaff) ? Staff.getCurrentStaff() : null;
    rules.updatedBy = st ? `${st.firstName || ''} ${st.lastName || ''}`.trim() : '';
    return rules;
  };
const _taxesEcrireCoeur = async (saisie) => {
    if (!_hp('config-payments:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const rules = Tax.getRules();
    const poser = (cible, source) => {
      Object.keys(source || {}).forEach(cle => {
        const liste = cible[cle];
        if (!Array.isArray(liste)) return;
        (source[cle] || []).forEach((v, i) => {
          if (!liste[i] || !v) return;
          if (v.name != null && String(v.name).trim()) liste[i].name = String(v.name).trim();
          if (v.pct != null) {
            const pct = parseFloat(v.pct);
            if (!isNaN(pct) && pct >= 0) liste[i].rate = parseFloat((pct / 100).toFixed(6));
          }
        });
      });
    };
    poser(rules.canada || {}, s.canada);
    // (lot S2) l'empreinte de la grille AFFICHÉE : changée entre-temps, refus « concurrence ».
    return _taxesVerdict(_taxEstampiller(rules), s.empreinte || '');
  };
const _taxesReinitCoeur = async () => {
    if (!_hp('config-payments:edit')) return { ok: false, motif: 'lecture_seule' };
    return _taxesVerdict(JSON.parse(JSON.stringify(Tax.DEFAULT_RULES)));
  };
const _taxesReferenceCoeur = async () => {
    if (!_hp('config-payments:edit')) return { ok: false, motif: 'lecture_seule' };
    const rules = Tax.getRules();
    rules.canada = JSON.parse(JSON.stringify(Tax.DEFAULT_RULES.canada));
    return _taxesVerdict(_taxEstampiller(rules));
  };
const _taxesRevisionCoeur = async () => {
    if (!_hp('config-payments:edit')) return { ok: false, motif: 'lecture_seule' };
    return _taxesVerdict(_taxEstampiller(Tax.getRules()));
  };
const _conformiteDonnees = () => {
    if (typeof Conformite === 'undefined') return { ok: false, motif: 'indisponible' };
    const reg = Conformite.getRegistre();
    /* ⚠ #140 — LA PROJECTION PUBLIQUE SE REMET EN PHASE ICI, ET NULLE PART
       AILLEURS. La boutique ne lit plus le registre (il porte le numéro IOSS) :
       elle lit une projection écrite par `saveRegistre`. Si cette écriture a
       manqué, ou si le registre est plus ancien que la projection elle-même, le
       registre dit « ouvert » et la boutique REFUSE la vente — en silence, sans
       que rien ne paraisse sur cet écran. C'est le seul chemin du personnel qui
       lit le registre : c'est donc ici que la remise en phase a sa place. */
    try { if (Conformite.reconcilierProjection) Conformite.reconcilierProjection(); } catch (e) {}
    let intlLivraison = false;
    try { intlLivraison = !!(typeof DB !== 'undefined' && DB.getShippingConfig().international); } catch (e) {}
    /* Les exigences, pays par pays, TELLES QUE LE MOTEUR LES ÉNONCE — on ne
       renvoie pas la liste des règles, on renvoie CE QUI MANQUE. Une fenêtre qui
       recevrait les règles devrait les appliquer elle-même. */
    const detail = {};
    Object.keys(Conformite.PAYS_UE).forEach((cc) => {
      const m = Conformite.manquantsPour(cc, reg);
      if (m.length) detail[cc] = m.map((x) => ({
        cle: x.cle, gravite: x.gravite, flux: x.flux || '', motif: x.motif || 'absent',
        quoi: x.fr, base: x.base, pourquoi: x.pourquoi_fr,
        valideJusqu: x.valideJusqu || '' }));
    });
    return { ok: true,
      registre: reg,
      resume: Conformite.resume(reg),
      echeances: Conformite.echeances(reg, 120),
      detail,
      flux: Conformite.FLUX,
      paysNoms: Conformite.PAYS_UE,
      intlLivraison,
      peutModifier: !!_hp('config-payments:edit') };
  };
const _conformiteEcrireCoeur = async (registre) => {
    if (typeof Conformite === 'undefined') return { ok: false, motif: 'indisponible' };
    if (!_hp('config-payments:edit')) return { ok: false, motif: 'lecture_seule' };
    const r = await Conformite.saveRegistre(registre);
    if (r && r.ok) return Object.assign({ ok: true }, _conformiteDonnees());
    if (r && r.stale) return Object.assign({ ok: false, motif: 'concurrence',
      par: r.by || '', le: r.at || '' }, _conformiteDonnees());
    return { ok: false, motif: 'nuage', detail: (r && r.error) || '' };
  };
const _analyticsDonnees = () => {
    const c = DB.getGaConfig() || {};
    return {
      ok: true,
      peutModifier: !!_hp('config-comms:edit'),
      cfg: {
        enabled: !!c.enabled,
        measurementId: c.measurementId || '',
        propertyId: c.propertyId || '',
        hasServiceAccount: !!c.hasServiceAccount,
      },
    };
  };
const _analyticsEcrireCoeur = async (saisie) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const cfg = {
      enabled: !!s.enabled,
      measurementId: String(s.measurementId || '').trim(),
      propertyId: String(s.propertyId || '').trim(),
    };
    const sa = String(s.serviceAccountJson || '').trim();
    if (sa) {
      let j; try { j = JSON.parse(sa); } catch (e) { return { ok: false, motif: 'json_invalide' }; }
      if (!j.client_email || !j.private_key) return { ok: false, motif: 'json_incomplet' };
      cfg.serviceAccountJson = sa;   // vide → le serveur conserve la clé existante
    }
    try {
      const res = await DB.saveGaConfig(cfg);
      if (res && res.ok === false) return { ok: false, motif: 'nuage', detail: (res && res.error) || '' };
    } catch (e) { return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; }
    return Object.assign({ ok: true }, _analyticsDonnees());
  };
const _cfgEcrireAttendu = async (lsKey, valeur) => {
    let avant = null; try { avant = localStorage.getItem(lsKey); } catch (e) {}
    localStorage.setItem(lsKey, valeur);   // auto-poussé vers Turso (data.js)
    const ok = await TursoDB.verdictConfig(lsKey);
    if (!ok) { try { if (avant === null) localStorage.removeItem(lsKey); else TursoDB.setLocalOnly(lsKey, avant); } catch (e) {} }
    return ok;
  };
const _NAV_CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const _navDonnees = () => ({ ok: true,
    items: DB.getNavConfig(),
    categories: Object.keys(_NAV_CAT_LABELS).map((k) => ({ key: k, label: _NAV_CAT_LABELS[k] })),
    collections: DB.getCollections().filter((c) => c.active).map((c) => ({ id: c.id, name: c.name })),
    peutModifier: !!_hp('config-appearance:edit') });
const _navVerdict = (v) => v && v.ok ? null : (v && v.stale ? { ok:false, motif:'perime', detail:'Modifié ailleurs entre-temps : rien n’a été écrit. La version de l’autre poste est maintenant la référence — enregistrez de nouveau pour la remplacer.' } : { ok:false, motif:'nuage', detail:String((v && v.error) || '') });
const _navEcrireCoeur = async (liste) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    if (!Array.isArray(liste)) return { ok: false, motif: 'echec', detail: 'liste attendue' };
    const actuels = DB.getNavConfig();
    const parId = {}; actuels.forEach((it) => { parId[it.id] = it; });
    /* ⚠ BORNES (2026-10-16) : mêmes chiffres que les maxlength de la fenêtre — à changer DES DEUX CÔTÉS. */
    const enfants = (arr, pid) => (Array.isArray(arr) ? arr : []).map((c, j) => ({
      id: String(c.id || ('ch_' + pid + '_' + j)),
      label: String(c.label == null ? '' : c.label).trim().slice(0, 30),
      href: String(c.href == null ? '' : c.href).trim().slice(0, 300),
      visible: c.visible !== false,
    })).filter((c) => c.label && c.href);
    const clean = liste.map((inc) => {
      const id = String(inc.id || ''); if (!id) return null;
      const cur = parId[id];
      const visible = inc.visible !== false;
      const kids = enfants(inc.children, id);
      if (cur && cur.fixed) return Object.assign({}, cur, { visible, children: kids });
      const base = { id, label: String(inc.label == null ? '' : inc.label).slice(0, 30), href: String(inc.href == null ? '' : inc.href).slice(0, 300), fixed: false, visible, children: kids };
      if (inc.labelEN) base.labelEN = String(inc.labelEN);
      return base;
    }).filter(Boolean);
    // Filet : aucun élément FIXE existant ne doit disparaître.
    actuels.filter((it) => it.fixed).forEach((f) => {
      if (!clean.some((c) => c.id === f.id)) clean.push(Object.assign({}, f));
    });
    const v = await DB.saveNavConfigV(clean);
    const refus = _navVerdict(v); if (refus) return Object.assign(refus, _navDonnees(), { ok: false });
    if (typeof App !== 'undefined' && App.renderNav) App.renderNav();
    return Object.assign({ ok: true }, _navDonnees());
  };
const _navReinitCoeur = async () => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    let avant = null; try { avant = localStorage.getItem('elg_nav_cfg'); } catch (e) {}
    try { localStorage.removeItem('elg_nav_cfg'); } catch (e) {}
    const def = DB.getNavConfig();      // régénère les défauts (écrit en local sans re-push)
    // La version sur laquelle on travaillait reste la référence de la comparaison.
    try { if (avant != null) TursoDB.setLocalOnly('elg_nav_cfg', avant); else localStorage.removeItem('elg_nav_cfg'); } catch (e) {}
    const v = await DB.saveNavConfigV(def);
    const refus = _navVerdict(v); if (refus) return Object.assign(refus, _navDonnees(), { ok: false });
    if (typeof App !== 'undefined' && App.renderNav) App.renderNav();
    return Object.assign({ ok: true }, _navDonnees());
  };
const _getReturnAddress = () => {
    const r = (() => { try { return JSON.parse(localStorage.getItem('elg_return_address')||'{}'); } catch { return {}; } })();
    const b = k => localStorage.getItem(`elg_biz_${k}`)||'';
    let windowDays = parseInt(r.windowDays)||30;
    if (windowDays % 2 !== 0) windowDays += 1;
    return { name:r.name||b('name')||'SANDRIZA', street:r.street||b('address'), city:r.city||b('city'), province:r.province||b('province')||'QC', postal:r.postal||b('postal'), country:r.country||'Canada', windowDays, halfDays: windowDays/2, splitRefundEnabled: r.splitRefundEnabled !== false };
  };
return { _analyticsDonnees, _analyticsEcrireCoeur, _apparenceDonnees, _bdDonnees, _carriersDonnees, _carriersEcrireCoeur, _carriersReessayer, _carriersTester, _clesDonnees, _clesEcrireCoeur, _clesRetirer, _conformiteDonnees, _conformiteEcrireCoeur, _footerDonnees, _footerEcrire, _gabaritCopierCoeur, _gabaritEcrireCoeur, _gabaritSupprimerCoeur, _gabaritsAssignEcrireCoeur, _gabaritsDonnees, _hoursDonnees, _hoursEcrire, _iconeSupprimerCoeur, _iconesDonnees, _livraisonDonnees, _livraisonEcrireCoeur, _logothequeAjouterCoeur, _logothequeDonnees, _logothequeRenommerCoeur, _logothequeRetirerCoeur, _mannequinAjouterCoeur, _mannequinRetirerCoeur, _mannequinsDonnees, _marqueDonnees, _marqueEcrire, _marqueJeu, _marqueReinit, _modelesVueEcrireCoeur, _modelesVueRetirerCoeur, _modelesVuesDonnees, _navDonnees, _navEcrireCoeur, _navReinitCoeur, _paysDonnees, _paysExclureCoeur, _paysRelireCoeur, _retoursConfigDonnees, _retoursConfigEcrireCoeur, _taxesDonnees, _taxesEcrireCoeur, _taxesReferenceCoeur, _taxesReinitCoeur, _taxesRevisionCoeur, _vipDonnees, _vipEcrireCoeur, _vipEnvoyerCoeur, _apparenceEcrire, _applyThemes, _marqueFichier, _iconeAjouterCoeur, _iconeIcoCoeur, _icoConvertirCoeur, _bdTesterCoeur, _bdPousserCoeur, _bdRestaurerCoeur, _bdMigrerCoeur, _bdStockageCoeur };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const _cfgApparence = () => _droit('config-appearance');
const _cfgPaiements = () => _droit('config-payments');
const _cfgLivraison = () => _droit('config-shipping');
const _cfgComms     = () => _droit('config-comms');
const _cfgSysteme   = () => _droit('config-system');
const configHeuresDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._hoursDonnees) return _non('indisponible');
    try { return Admin._hoursDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configHeuresEcrire = async (saisie) => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._hoursEcrire) return _non('indisponible');
    try { return await Admin._hoursEcrire(saisie || {}); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configFooterDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._footerDonnees) return _non('indisponible');
    try { return Admin._footerDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configFooterEcrire = async (saisie) => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._footerEcrire) return _non('indisponible');
    try { return await Admin._footerEcrire(saisie || {}); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configApparenceDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._apparenceDonnees) return _non('indisponible');
    try { return Admin._apparenceDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configApparenceEcrire = async (saisie) => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._apparenceEcrire) return _non('indisponible');
    try { return await Admin._apparenceEcrire(saisie || {}); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configMarqueDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._marqueDonnees) return _non('indisponible');
    try { return Admin._marqueDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configMarqueEcrire = async (saisie) => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._marqueEcrire) return _non('indisponible');
    try { return await Admin._marqueEcrire(saisie || {}); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configMarqueJeu = async (jeu) => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._marqueJeu) return _non('indisponible');
    try { return await Admin._marqueJeu(String(jeu || '')); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configMarqueFichier = async (chemin) => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._marqueFichier) return _non('indisponible');
    try { return await Admin._marqueFichier(String(chemin || '')); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configMarqueReinit = async (quoi) => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._marqueReinit) return _non('indisponible');
    try { return await Admin._marqueReinit(String(quoi || '')); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _sqGarde = (nom) => (typeof Payments === 'undefined' || !Payments[nom]);
const _sqAppel = async (nom, arg) => {
    if (!_session()) return _non('session');
    if (!_droit('payments')) return _non('droit');
    if (_sqGarde(nom)) return _non('indisponible');
    try { return await Payments[nom](arg); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configPaiementsDonnees = () => {
    if (!_session()) return _non('session');
    if (!_droit('payments')) return _non('droit');
    if (_sqGarde('_sqConfigDonnees')) return _non('indisponible');
    try { return Payments._sqConfigDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configPaiementsEcrire  = (saisie) => _sqAppel('_sqConfigEcrireCoeur', saisie || {});
const configPaiementsOptions = (saisie) => _sqAppel('_sqOptionsCoeur', saisie || {});
const configPaiementsMode    = (mode)   => _sqAppel('_sqModeCoeur', String(mode || ''));
const configPaiementsTester  = ()       => _sqAppel('_sqTesterCoeur');
const _btMotif = (e) => { const m = String((e && e.message) || e || ''); return /403|droit|superadmin|super_admin/.test(m) ? 'droit' : (/429|limite/.test(m) ? 'limite' : 'echec'); };
const configBtAcces = async () => {
    if (!_session()) return _non('session');
    if (typeof TursoDB === 'undefined' || !TursoDB.bt) return _non('indisponible');
    try { const r = await TursoDB.bt('acces_lire'); return (r && r.ok) ? r : { ok: false, motif: (r && (r.motif || r.error)) || 'echec' }; }
    catch (e) { return { ok: false, motif: _btMotif(e) }; }
  };
const configBtAccesEcrire = async (acces) => {
    if (!_session()) return _non('session');
    if (typeof TursoDB === 'undefined' || !TursoDB.bt) return _non('indisponible');
    const a = acces && typeof acces === 'object' ? acces : {};
    try {
      const r = await TursoDB.bt('acces_ecrire', { acces: { ips: Array.isArray(a.ips) ? a.ips.map(String).slice(0, 20) : [], pays: Array.isArray(a.pays) ? a.pays.map(String).slice(0, 20) : [], courriel: String(a.courriel || '').trim().slice(0, 200) } });
      return (r && r.ok) ? r : { ok: false, motif: (r && (r.motif || r.error)) || 'echec', valeur: r && r.valeur };
    } catch (e) { return { ok: false, motif: _btMotif(e) }; }
  };
const configBtCopie = async (etape, params) => {
    if (!_session()) return _non('session');
    if (typeof TursoDB === 'undefined' || !TursoDB.bt) return _non('indisponible');
    const p = params && typeof params === 'object' ? params : {};
    try {
      const r = await TursoDB.bt('copie', { etape: String(etape || ''), table: String(p.table || ''), apres: Number(p.apres) || 0, ecraser: p.ecraser === true });
      return r && typeof r === 'object' ? r : _non('echec');
    } catch (e) { return { ok: false, motif: _btMotif(e) }; }
  };
const configBtJournal = async (apres) => {
    if (!_session()) return _non('session');
    if (typeof TursoDB === 'undefined' || !TursoDB.bt) return _non('indisponible');
    try { const r = await TursoDB.bt('journal', { apres: Number(apres) || 0 }); return r && r.ok ? r : _non('echec'); }
    catch (e) { return { ok: false, motif: _btMotif(e) }; }
  };
const configBtSync = async (etape, params) => {
    if (!_session()) return _non('session');
    if (typeof TursoDB === 'undefined' || !TursoDB.bt) return _non('indisponible');
    const p = params && typeof params === 'object' ? params : {};
    try {
      const r = await TursoDB.bt('sync', { etape: String(etape || ''), tbl: String(p.tbl || ''), cle: String(p.cle || ''), choix: String(p.choix || ''),
        jeton: String(p.jeton || ''), id: Number(p.id) || 0, n: Number(p.n) || 0, erreurs: Number(p.erreurs) || 0, lot: String(p.lot || '').slice(0, 40),
        // (2026-11-25) la publication NOMMÉE et PLANIFIÉE : son nom, sa date (secondes), ses éléments { tbl, cle, choix, titre }
        nom: String(p.nom || '').slice(0, 80), quand: Number(p.quand) || 0,
        elements: Array.isArray(p.elements) ? p.elements.slice(0, 400).map((e) => ({ tbl: String((e && e.tbl) || ''), cle: String((e && e.cle) || ''), choix: String((e && e.choix) || 'test'), titre: String((e && e.titre) || '').slice(0, 120) })) : [] });
      /* (2026-11-25) Sa remarque : « j'ai fait la publication et ça reste encore à 1 pendant plusieurs secondes ». Le bouton
         « Publier » de la barre (appbar.js) suit maintenant chaque étape : chaque envoi réussi le décompte tout de suite,
         l'analyse et la fin de la publication le recalent sur le vrai compte. */
      try { window.dispatchEvent(new CustomEvent('sz-publication', { detail: { etape: String(etape || ''), choix: String(p.choix || ''), r: r } })); } catch (e2) {}
      return r && typeof r === 'object' ? r : _non('echec');
    } catch (e) { return { ok: false, motif: _btMotif(e) }; }
  };
const configBtVerrou = async (quoi, params) => {
    if (!_session()) return _non('session');
    if (typeof TursoDB === 'undefined' || !TursoDB.bt) return _non('indisponible');
    const p = params && typeof params === 'object' ? params : {};
    try {
      const r = await TursoDB.bt('verrou', { quoi: String(quoi || 'lire'), motif: String(p.motif || '').slice(0, 200), minutes: Number(p.minutes) || 30 });
      return r && typeof r === 'object' ? r : _non('echec');
    } catch (e) { return { ok: false, motif: _btMotif(e) }; }
  };
const _taxeGarde = (nom) => (typeof Admin === 'undefined' || !Admin[nom]);
const configTaxesDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgPaiements()) return _non('droit');
    if (_taxeGarde('_taxesDonnees')) return _non('indisponible');
    try { return Admin._taxesDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const _cfgAppel = async (garde, nom, ...args) => {
    if (!_session()) return _non('session');
    if (!garde()) return _non('droit');
    if (_taxeGarde(nom)) return _non('indisponible');
    try { return await Admin[nom](...args); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configConformiteDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgPaiements()) return _non('droit');
    if (_taxeGarde('_conformiteDonnees')) return _non('indisponible');
    try { return Admin._conformiteDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configConformiteEcrire = (saisie) => _cfgAppel(_cfgPaiements, '_conformiteEcrireCoeur', saisie || {});
const configTaxesEcrire    = (saisie) => _cfgAppel(_cfgPaiements, '_taxesEcrireCoeur', saisie || {});
const configTaxesReinit    = ()       => _cfgAppel(_cfgPaiements, '_taxesReinitCoeur');
const configTaxesReference = ()       => _cfgAppel(_cfgPaiements, '_taxesReferenceCoeur');
const configTaxesRevision  = ()       => _cfgAppel(_cfgPaiements, '_taxesRevisionCoeur');
const configClesDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgPaiements()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._clesDonnees) return _non('indisponible');
    try { return Admin._clesDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configClesEcrire  = (saisie) => _cfgAppel(_cfgPaiements, '_clesEcrireCoeur', saisie || {});
const configClesRetirer = (quoi)   => _cfgAppel(_cfgPaiements, '_clesRetirer', String(quoi || ''));
const configLivraisonDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgLivraison()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._livraisonDonnees) return _non('indisponible');
    try { return Admin._livraisonDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configLivraisonEcrire = (saisie) => _cfgAppel(_cfgLivraison, '_livraisonEcrireCoeur', saisie || {});
const configPaysDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgLivraison()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._paysDonnees) return _non('indisponible');
    try { return Object.assign({ ok: true }, Admin._paysDonnees()); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configPaysRelire  = () => _cfgAppel(_cfgLivraison, '_paysRelireCoeur');
const configPaysExclure = (code, livrer) => _cfgAppel(_cfgLivraison, '_paysExclureCoeur', code, !!livrer);
const configRetoursDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgLivraison()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._retoursConfigDonnees) return _non('indisponible');
    try { return Admin._retoursConfigDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configRetoursEcrire = (saisie) => _cfgAppel(_cfgLivraison, '_retoursConfigEcrireCoeur', saisie || {});
const configNavDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._navDonnees) return _non('indisponible');
    try { return Admin._navDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configNavEcrire = (liste) => _cfgAppel(_cfgApparence, '_navEcrireCoeur', Array.isArray(liste) ? liste : []);
const configNavReinit = () => _cfgAppel(_cfgApparence, '_navReinitCoeur');
const configTransporteursDonnees = async () => {
    if (!_session()) return _non('session');
    if (!_cfgLivraison()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._carriersDonnees) return _non('indisponible');
    try { return await Admin._carriersDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configTransporteursEcrire = (saisie) => _cfgAppel(_cfgLivraison, '_carriersEcrireCoeur', saisie || {});
const configTransporteursReessayer = () => _cfgAppel(_cfgLivraison, '_carriersReessayer');
const configTransporteursTester = () => _cfgAppel(_cfgLivraison, '_carriersTester');
const configModelesDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._modelesVuesDonnees) return _non('indisponible');
    try { return Admin._modelesVuesDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configModelesEcrire  = (saisie) => _cfgAppel(_cfgApparence, '_modelesVueEcrireCoeur', saisie || {});
const configModelesRetirer = (view)   => _cfgAppel(_cfgApparence, '_modelesVueRetirerCoeur', String(view || ''));
const configMannequinsDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._mannequinsDonnees) return _non('indisponible');
    try { return Admin._mannequinsDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configMannequinAjouter = (saisie) => _cfgAppel(_cfgApparence, '_mannequinAjouterCoeur', saisie || {});
const configMannequinRetirer = (id)     => _cfgAppel(_cfgApparence, '_mannequinRetirerCoeur', String(id || ''));
const configGabaritsDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgComms()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._gabaritsDonnees) return _non('indisponible');
    try { return Admin._gabaritsDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configGabaritEcrire      = (saisie) => _cfgAppel(_cfgComms, '_gabaritEcrireCoeur', saisie || {});
const configGabaritCopier      = (id)     => _cfgAppel(_cfgComms, '_gabaritCopierCoeur', String(id || ''));
const configGabaritSupprimer   = (id)     => _cfgAppel(_cfgComms, '_gabaritSupprimerCoeur', String(id || ''));
const configGabaritsAttributions = (a)    => _cfgAppel(_cfgComms, '_gabaritsAssignEcrireCoeur', a || {});
const configLogothequeDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._logothequeDonnees) return _non('indisponible');
    try { return Admin._logothequeDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configLogothequeAjouter  = (saisie) => _cfgAppel(_cfgApparence, '_logothequeAjouterCoeur', saisie || {});
const configLogothequeRenommer = (saisie) => _cfgAppel(_cfgApparence, '_logothequeRenommerCoeur', saisie || {});
const configLogothequeRetirer  = (id)     => _cfgAppel(_cfgApparence, '_logothequeRetirerCoeur', String(id || ''));
const configAnalyticsDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgComms()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._analyticsDonnees) return _non('indisponible');
    try { return Admin._analyticsDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configAnalyticsEcrire = (saisie) => _cfgAppel(_cfgComms, '_analyticsEcrireCoeur', saisie || {});
const configBdDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgSysteme()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._bdDonnees) return _non('indisponible');
    try { return Admin._bdDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configBdTester    = () => _cfgAppel(_cfgSysteme, '_bdTesterCoeur');
const configBdPousser   = () => _cfgAppel(_cfgSysteme, '_bdPousserCoeur');
const configBdRestaurer = () => _cfgAppel(_cfgSysteme, '_bdRestaurerCoeur');
const configBdMigrer    = () => _cfgAppel(_cfgSysteme, '_bdMigrerCoeur');
const configBdStockage  = () => _cfgAppel(_cfgSysteme, '_bdStockageCoeur');
const configVipDonnees = () => _cfgAppel(_cfgSysteme, '_vipDonnees');
const configVipEcrire  = (saisie) => _cfgAppel(_cfgSysteme, '_vipEcrireCoeur', saisie || {});
const configVipEnvoyer = () => _cfgAppel(_cfgSysteme, '_vipEnvoyerCoeur');
const configGabaritsGifApercu = async (p) => {
    if (!_session()) return _non('session');
    if (!_cfgComms()) return _non('droit');
    const q = p || {};
    const hx = (s) => String(s == null ? '' : s).replace('#', '');
    const qs = 'h1=' + encodeURIComponent(hx(q.h1)) + '&h2=' + encodeURIComponent(hx(q.h2))
      + '&tc=' + encodeURIComponent(hx(q.tc)) + '&brand=' + encodeURIComponent(String(q.brand || ''))
      + '&sub=' + encodeURIComponent(String(q.sub || '')) + '&w=600&h=150&v=3';
    try {
      const r = await fetch('email-gif.php?' + qs, { credentials: 'include' });
      if (!r.ok) return { ok: false, motif: 'echec', detail: 'HTTP ' + r.status };
      const blob = await r.blob();
      const dataUrl = await new Promise((res, rej) => {
        const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(new Error('lecture')); fr.readAsDataURL(blob);
      });
      return { ok: true, dataUrl: String(dataUrl || '') };
    } catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configIconesDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._iconesDonnees) return _non('indisponible');
    try { return Admin._iconesDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configIconeAjouter = async (saisie) => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._iconeAjouterCoeur) return _non('indisponible');
    try { return await Admin._iconeAjouterCoeur(saisie || {}); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configIconeSupprimer = async (id) => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._iconeSupprimerCoeur) return _non('indisponible');
    try { return await Admin._iconeSupprimerCoeur(String(id || '')); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configIconeIco = async (id) => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._iconeIcoCoeur) return _non('indisponible');
    try { return await Admin._iconeIcoCoeur(String(id || '')); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configIcoConvertir = async (saisie) => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._icoConvertirCoeur) return _non('indisponible');
    try { return await Admin._icoConvertirCoeur(saisie || {}); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configSaisonsDeposer = async (dataUrl) => {
    if (!_session()) return _non('session');
    if (!_droit('config-appearance:edit')) return _non('droit');
    const d = String(dataUrl || '');
    const video = /^data:video\/mp4;base64,/.test(d), image = /^data:image\/(webp|jpeg);base64,/.test(d);
    if (!video && !image) return _non('format');
    const octets = Math.floor((d.length - d.indexOf(',') - 1) * 3 / 4);
    if (octets > (video ? 5.5 : 1.5) * 1024 * 1024) return _non('trop_lourd');
    try {
      const u = await TursoDB.uploadObjectIfDataUrl(d, 'divers');
      if (!u || String(u).indexOf('data:') === 0) return _non('stockage');
      return { ok: true, url: String(u) };
    } catch (e) { return { ok: false, motif: 'stockage', detail: String((e && e.message) || e) }; }
  };
return { configBdTester, configBdPousser, configBdRestaurer, configBdMigrer, configBdStockage, configIconeAjouter, configIconeIco, configIcoConvertir, configBtSync, configGabaritsGifApercu, configApparenceEcrire, configMarqueFichier, configAnalyticsDonnees, configAnalyticsEcrire, configApparenceDonnees, configBdDonnees, configBtAcces, configBtAccesEcrire, configBtCopie, configBtJournal, configBtVerrou, configClesDonnees, configClesEcrire, configClesRetirer, configConformiteDonnees, configConformiteEcrire, configFooterDonnees, configFooterEcrire, configGabaritCopier, configGabaritEcrire, configGabaritSupprimer, configGabaritsAttributions, configGabaritsDonnees, configHeuresDonnees, configHeuresEcrire, configIconeSupprimer, configIconesDonnees, configLivraisonDonnees, configLivraisonEcrire, configLogothequeAjouter, configLogothequeDonnees, configLogothequeRenommer, configLogothequeRetirer, configMannequinAjouter, configMannequinRetirer, configMannequinsDonnees, configMarqueDonnees, configMarqueEcrire, configMarqueJeu, configMarqueReinit, configModelesDonnees, configModelesEcrire, configModelesRetirer, configNavDonnees, configNavEcrire, configNavReinit, configPaiementsDonnees, configPaiementsEcrire, configPaiementsMode, configPaiementsOptions, configPaiementsTester, configPaysDonnees, configPaysExclure, configPaysRelire, configRetoursDonnees, configRetoursEcrire, configSaisonsDeposer, configTaxesDonnees, configTaxesEcrire, configTaxesReference, configTaxesReinit, configTaxesRevision, configTransporteursDonnees, configTransporteursEcrire, configTransporteursReessayer, configTransporteursTester, configVipDonnees, configVipEcrire, configVipEnvoyer };
})();
return { Tax, Conformite, Payments, Admin, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["blacklist","config-appearance","config-appearance:edit","config-comms","config-comms:edit","config-payments","config-payments:edit","config-shipping","config-shipping:edit","config-system","config-system:edit","expenses","giftcards","newsletter","orders","payments","payments:edit","products","shipping","staff"] };
};
