'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/memoire.js) depuis data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout } = env;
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
let _carriersFullLoaded = false;
let _productsAttempted = false;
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
return Object.assign({}, env.turso, { setLocalOnly, fetchAll });
})();
const DB = (() => {
let _hotCache = null;
const resetHotCache = () => { _hotCache = null; };
return Object.assign({}, env.db, { resetHotCache });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
return { TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["orders","products","staff"] };
};
