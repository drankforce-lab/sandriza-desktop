'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/securite.js) depuis newsletter.js, staff.js, employes.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Toast, window, fetch, navigator, Admin, QR, Date, Math, Intl, console } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const staffMfa             = (mode, params) => call('staff_mfa', Object.assign({ mode }, params || {}));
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
const isDroitError = (e) => /droit_insuffisant|lecture_seule|forbidden|gc_par_serveur|argent_par_entree/.test(String((e && e.message) || e));
const lockAdmin = (mode, scope, id) => call('lock_admin', { mode, scope, id });
const presence = (mode, params) => call('presence', Object.assign({ mode }, params || {}));
const gardien = (op, params) => call(op, params || {});
const setConfig = (key, value) => _reliableCall('set_config', { key, value }, 'configuration : ' + key);
const ecrireConfig = async (lsKey, value) => {
    const s = (typeof value === 'string') ? value : JSON.stringify(value);
    const tk = Object.keys(_CFG_MAP).find((k) => _CFG_MAP[k] === lsKey);
    let avant = null;
    try { avant = localStorage.getItem(lsKey); } catch (e) {}
    try { _lsSetOrig(lsKey, s); } catch (e) {}
    if (!tk) return false;
    try { await setConfig(tk, s); return true; }
    catch (e) {
      if (isDroitError(e)) { try { if (avant === null) localStorage.removeItem(lsKey); else _lsSetOrig(lsKey, avant); } catch (x) {} }
      return false;
    }
  };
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
const staffRemove = async (id) => {
    try { await _reliableCall('config_list_remove', { key: 'staff_users', id }, 'comptes du personnel'); return { ok: true }; }
    catch (e) {
      if (String((e && e.message) || e).indexOf('staff_droit') >= 0) return { ok: false, refused: 'droit' };
      if (isRefusedError(e)) return { ok: false, refused: 'last_superadmin' };
      return { ok: false, error: (e && e.message) || 'échec' };
    }
  };
const marketing = async (action, params) => {
    try { const j = await call('mk', Object.assign({ action }, params || {})); return Object.assign({ ok: true }, j || {}); }
    catch (e) { return Object.assign({}, (e && e.data) || {}, { ok: false, status: (e && e.status) || 0, error: ((e && e.data && e.data.error) || (e && e.message) || 'echec') }); }
  };
const coffreDeposer = (secret, email, motif) => call('coffre_deposer', { secret, email, motif: motif || '' });
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, staffUpsert, lockAdmin, ecrireConfig, staffRemove, staffMfa, coffreDeposer, presence, gardien });
})();
const DB = env.db;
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
const Staff = (() => {
const _fetchIP = env._fetchIP;
const STAFF_KEY    = 'elg_staff_users';
const SESSION_KEY  = 'elg_staff_session';
const LOGS_KEY     = 'elg_audit_logs';
const PENDING_TOKEN_KEY       = 'elg_staff_pending_token';
const _getPendingToken   = () => sessionStorage.getItem(PENDING_TOKEN_KEY);
const INACTIVITY_CFG_KEY      = 'elg_inactivity_cfg';
const PW_POLICY_KEY           = 'elg_pw_policy';
const GEO_CFG_KEY             = 'elg_geo_restrict_cfg';
const REACT_TOKEN_LEN         = 40;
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
const _saveInactivityCfg = cfg => TursoDB.ecrireConfig(INACTIVITY_CFG_KEY, JSON.stringify(cfg));
const _getGeoCfg = () => {
    const def = { enabled:false, allowedCountries:['CA'], ipExceptions:[], exemptStaffIds:[] };
    try { return { ...def, ...JSON.parse(localStorage.getItem(GEO_CFG_KEY)||'{}') }; }
    catch { return def; }
  };
const _saveGeoCfg = cfg => TursoDB.ecrireConfig(GEO_CFG_KEY, JSON.stringify(cfg));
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
const _genTempPassword = () => {
    const pol     = _getPwPolicy();
    const upper   = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const lower   = 'abcdefghjkmnpqrstuvwxyz';
    const digits  = '23456789';
    const special = '@#!$';
    const all     = upper + lower + digits + special;
    const pick    = (pool) => pool[Math.floor(Math.random() * pool.length)];
    // Garantir les caractères obligatoires
    const required = [pick(lower)];
    if (pol.requireUpper)   required.push(pick(upper));
    if (pol.requireNumber)  required.push(pick(digits));
    if (pol.requireSpecial) required.push(pick(special));
    // Compléter jusqu'à la longueur minimale (au moins 12)
    const target = Math.max(pol.minLength || 8, 12);
    while (required.length < target) required.push(pick(all));
    // Mélanger (Fisher-Yates)
    for (let i = required.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [required[i], required[j]] = [required[j], required[i]];
    }
    // Formater en segments lisibles de 4 caractères
    const str  = required.join('');
    const segs = [];
    for (let i = 0; i < str.length; i += 4) segs.push(str.slice(i, i + 4));
    return segs.join('-');
  };
const _genToken = () => {
    const c='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    return Array.from({length:REACT_TOKEN_LEN},()=>c[Math.floor(Math.random()*c.length)]).join('');
  };
const _getPwPolicy = () => {
    const def = { expiryEnabled:true, expiryDays:60, historyCount:5, minLength:8, requireUpper:true, requireNumber:true, requireSpecial:true, changeRateEnabled:true, changeRateCount:3, changeRateHours:24, changeLockHours:24, changeLockNotifyEmail:'' };
    try { return { ...def, ...JSON.parse(localStorage.getItem(PW_POLICY_KEY)||'{}') }; } catch { return def; }
  };
const _savePwPolicy = cfg => TursoDB.ecrireConfig(PW_POLICY_KEY, JSON.stringify(cfg));
const LOG_MAX_DAYS = 30;
const ACTION_LABELS = { view: 'Voir', add: 'Ajouter', edit: 'Modifier', delete: 'Supprimer' };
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
const removeStaffUser = (id, listAfter) => {
    const before = localStorage.getItem(STAFF_KEY);
    _lsSetOrig(STAFF_KEY, JSON.stringify(listAfter));
    if (typeof TursoDB === 'undefined') return;
    TursoDB.staffRemove(id).then(r => {
      if (r.ok) return;
      if (before !== null) _lsSetOrig(STAFF_KEY, before);
      Toast.show(r.refused === 'last_superadmin'
        ? '⚠ Refusé : il ne resterait aucun administrateur général actif.'
        : '⚠ Suppression non parvenue au nuage — le compte est toujours là.', 'error', 11000);
      try { if (typeof Admin !== 'undefined' && Admin.renderSection) Admin.renderSection('staff'); } catch {}
    });
  };
const getStaffById    = (id) => getStaffUsers().find(s => s.id === id) || null;
const findByEmail     = (email) => getStaffUsers().find(s => s.email.toLowerCase() === (email||'').trim().toLowerCase()) || null;
const findByUsername  = (u) => getStaffUsers().find(s => (s.username||'').toLowerCase() === (u||'').trim().toLowerCase()) || null;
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
const _cleAppel = async (mode, params) => {
    try { return await TursoDB.staffMfa(mode, params || {}); }
    catch (e) { return { ok: false, motif: (e && e.status === 401) ? 'session' : (e && e.status === 403 ? 'refus' : 'reseau') }; }
  };
const _clesDe = (u) => (u && Array.isArray(u.mfaClesResume)) ? u.mfaClesResume : [];
const NOM_MAX = 60;
const _nomPropre = (v) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim();
const nomsValider = (prenom, nom) => {
    const p = _nomPropre(prenom), n = _nomPropre(nom);
    if (!p) return { ok: false, motif: 'invalide', champ: 'prenom', detail: 'Le prénom est obligatoire.' };
    if (!n) return { ok: false, motif: 'invalide', champ: 'nom', detail: 'Le nom est obligatoire.' };
    if (p.length > NOM_MAX || n.length > NOM_MAX) return { ok: false, motif: 'invalide', champ: p.length > NOM_MAX ? 'prenom' : 'nom', detail: 'Le prénom et le nom ont chacun ' + NOM_MAX + ' caractères au plus.' };
    return { ok: true, prenom: p, nom: n };
  };
const createStaff = (data) => {
    if (findByEmail(data.email)) return { ok: false, error: 'Un compte existe déjà avec ce courriel.' };
    const uname = (data.username || data.email.split('@')[0]).toLowerCase().replace(/[^a-z0-9_-]/g, '_');
    if (findByUsername(uname)) return { ok: false, error: 'Ce nom d\'utilisateur est déjà utilisé.' };
    const s = {
      id: 'staff_' + Date.now(), firstName: data.firstName.trim(), lastName: data.lastName.trim(),
      email: data.email.trim().toLowerCase(), username: uname, password: data.password, role: data.role || 'admin',
      permAdd: data.permAdd || [], permRemove: data.permRemove || [],
      mfaEnabled: false, mfaExempt: !!data.mfaExempt, mfaSecret: null, requireMfaSetup: !!data.requireMfaSetup, mustChangePassword: !!data.mustChangePassword,
      active: true, createdAt: new Date().toISOString(), createdBy: getCurrentStaff()?.id || null,
      lastLogin: null, loginCount: 0,
      passwordChangedAt: new Date().toISOString(), passwordHistory: [], passwordChanges: [], pwLockUntil: null,
      adminFavs: [], adminPrefs: {},   // profil de config par usager (favoris + préférences d'affichage), en Turso
    };
    saveStaffUsers([...getStaffUsers(), s], s);
    addLog('action', 'Création compte : ' + s.email, { section: 'staff' });
    return { ok: true, staff: s };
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
const disableMFA = async (id) => {
    const s = getStaffById(id);
    if (!s) return { ok: false, error: 'Compte introuvable.' };
    let rx;
    try { rx = await TursoDB.staffMfa('desactiver', { staffId: id }); }
    catch (e) {
      if (e && e.status === 403) return { ok: false, error: 'Réservé à l’administrateur général.' };
      return { ok: false, error: 'Le serveur n’a pas pu être joint.' };
    }
    if (!rx || !rx.ok) return { ok: false, error: 'Désactivation refusée.' };
    sessionStorage.removeItem(_MFA_SETUP_SECRET_KEY + id);
    _mfaMiroir(id, { mfaEnabled: false });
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
const _esc = (t) => String(t == null ? '' : t)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
const checkStaffInactivity = async () => {
    const cfg = _getInactivityCfg();
    if (!cfg.staffEnabled) return;
    const now    = Date.now();
    const warnMs = (cfg.staffDays - 14) * 86400000;
    const deactMs = cfg.staffDays * 86400000;
    const users  = getStaffUsers();
    const brand  = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    for (const s of users) {
      if (s.role === 'superadmin' || !s.active) continue;
      const lastAct = s.lastLogin ? new Date(s.lastLogin).getTime() : new Date(s.createdAt || 0).getTime();
      const elapsed = now - lastAct;
      if (elapsed >= deactMs) {
        const sentAt = s.reactTokenSent ? new Date(s.reactTokenSent).getTime() : 0;
        if (s.reactToken && (now - sentAt) < 14 * 86400000) continue;
        updateStaff(s.id, { active: false, deactivatedReason: 'inactivity', deactivatedAt: new Date().toISOString(), reactToken: null, reactTokenSent: null });
        await addLog('action', 'Compte désactivé automatiquement pour inactivité', { staffId: s.id, email: s.email });
      } else if (elapsed >= warnMs && !s.reactToken) {
        const token = _genToken();
        updateStaff(s.id, { reactToken: token, reactTokenSent: new Date().toISOString() });
        /* ⚠ PLUS DE LIEN « RÉACTIVER » (2026-10-06) : il menait à l'administration dans un
           navigateur (refusée, 403) et vérifiait le jeton dans la liste LOCALE — il ne
           fonctionnait nulle part. Une CONNEXION à l'application compte comme activité
           (`lastLogin`) : c'est ce qu'on demande, avec un bouton qui ouvre l'application. */
        const _ouvrir = 'https://www.sandriza.com/#ouvrir?s=';
        const _nomI = _esc(s.firstName || ''), _bI = _esc(brand);
        const bodyHtml = _biP(
          _h2P('Votre accès sera désactivé dans 14 jours') + _pP('Bonjour <strong>' + _nomI + '</strong>,')
            + _pP('Votre accès <strong>' + _bI + '</strong> n’a pas servi depuis ' + (cfg.staffDays - 14) + ' jours. Pour le garder, il suffit de vous connecter à l’application d’ici 14 jours.')
            + _btnP(_ouvrir, 'Ouvrir l’application')
            + '<p style="font-size:13px;color:#5E6478">Sans connexion, l’accès sera désactivé automatiquement ; la personne responsable des accès pourra le rouvrir.</p>',
          _h2P('Your access will be deactivated in 14 days') + _pP('Hello <strong>' + _nomI + '</strong>,')
            + _pP('Your <strong>' + _bI + '</strong> access has not been used for ' + (cfg.staffDays - 14) + ' days. To keep it, simply sign in to the application within 14 days.')
            + _btnP(_ouvrir, 'Open the application')
            + '<p style="font-size:13px;color:#5E6478">Without a sign-in, the access will be deactivated automatically; the person in charge of access can reopen it.</p>');
        await _staffSendEmail(s.email, 'Votre accès sera désactivé — ' + brand + '  |  Your access will be deactivated — ' + brand, bodyHtml, 'staff_inactivity');
      }
    }
  };
const _secBorne = (v, min, max, def) => {
    const n = parseInt(v, 10);
    if (!Number.isFinite(n)) return def;
    return Math.min(max, Math.max(min, n));
  };
const secDonnees = () => {
    if (!can('staff')) return { ok: false, motif: 'droit' };
    const me = getCurrentStaff();
    const users = getStaffUsers();
    const superActifs = users.filter(u => u.role === 'superadmin' && u.active).length;
    return {
      ok: true,
      peutModifier: can('staff:edit'),
      /* ⚠ LA LISTE DES RÔLES VIENT AVEC LA LISTE DES COMPTES (2026-09-13).
         L'écran filtre PAR RÔLE ; la lui faire demander séparément voudrait dire
         un second aller-retour avant de pouvoir dessiner un menu déroulant —
         donc un menu vide pendant une fraction de seconde, et un filtre qui
         paraît cassé au premier coup d'oeil. */
      roles: _secRolesListe(),
      pwPolicy: _getPwPolicy(),
      inactivity: _getInactivityCfg(),
      geo: _getGeoCfg(),
      stats: {
        total: users.length,
        actifs: users.filter(s => s.active).length,
        mfa: users.filter(s => s.mfaEnabled).length,
      },
      comptes: users.map(s => {
        const r = (ROLES[s.role] || { label: s.role, color: '#64748b', icon: '👤' });
        return {
          id: s.id,
          nom: ((s.firstName || '') + ' ' + (s.lastName || '')).trim(),
          username: s.username || '',
          email: s.email || '',
          role: s.role, roleLabel: r.label, roleColor: r.color, roleIcon: r.icon,
          active: !!s.active,
          mfaEnabled: !!s.mfaEnabled,
          requireMfaSetup: !!s.requireMfaSetup,
          mfaExempt: !!s.mfaExempt,
          mfaReinit: !!s.mfaReinit,
          estSuper: s.role === 'superadmin',
          estMoi: !!(me && s.id === me.id),
          derniereConnexion: s.lastLogin || '',
          nbConnexions: s.loginCount || 0,
        };
      }),
    };
  };
const secPwPolicyEcrireCoeur = async (d) => {
    if (!can('staff:edit')) return { ok: false, motif: 'droit' };
    d = d || {};
    const cfg = {
      expiryEnabled: !!d.expiryEnabled,
      expiryDays: _secBorne(d.expiryDays, 7, 365, 60),
      historyCount: _secBorne(d.historyCount, 0, 24, 5),
      minLength: _secBorne(d.minLength, 6, 32, 8),
      requireUpper: !!d.requireUpper,
      requireNumber: !!d.requireNumber,
      requireSpecial: !!d.requireSpecial,
      changeRateEnabled: !!d.changeRateEnabled,
      changeRateCount: _secBorne(d.changeRateCount, 1, 20, 3),
      changeRateHours: _secBorne(d.changeRateHours, 1, 168, 24),
      changeLockHours: _secBorne(d.changeLockHours, 1, 168, 24),
      changeLockNotifyEmail: String(d.changeLockNotifyEmail || '').trim(),
    };
    if (!(await _savePwPolicy(cfg))) return { ok: false, motif: 'echec', detail: 'le serveur n’a pas confirmé' };
    return { ok: true, pwPolicy: cfg };
  };
const secInactiviteEcrireCoeur = async (d) => {
    if (!can('staff:edit')) return { ok: false, motif: 'droit' };
    d = d || {};
    // ⚠ Repli sur la valeur ENREGISTRÉE, jamais sur un défaut : un champ vidé par
    // mégarde ne doit pas ramener 15 min à quelqu'un qui avait choisi 45.
    const c0 = _getInactivityCfg();
    const cfg = {
      staffEnabled: !!d.staffEnabled,
      staffDays: _secBorne(d.staffDays, 30, 730, c0.staffDays || 180),
      custEnabled: !!d.custEnabled,
      custDays: _secBorne(d.custDays, 30, 1460, c0.custDays || 730),
      idleWarnMin: _secBorne(d.idleWarnMin, 1, 240, c0.idleWarnMin || _IDLE_DEFAUT_MIN),
      idleLogoutSec: _secBorne(d.idleLogoutSec, 10, 600, c0.idleLogoutSec || 60),
      idleMaxMin: _secBorne(d.idleMaxMin, 5, 480, c0.idleMaxMin || _IDLE_DEFAUT_MIN),
      idleDeuxHeures: true,
    };
    if (!(await _saveInactivityCfg(cfg))) return { ok: false, motif: 'echec', detail: 'le serveur n’a pas confirmé' };
    return { ok: true, inactivity: cfg };
  };
const secGeoEcrireCoeur = async (d) => {
    if (!can('staff:edit')) return { ok: false, motif: 'droit' };
    d = d || {};
    const pays = (Array.isArray(d.allowedCountries) ? d.allowedCountries : [])
      .map(s => String(s || '').trim().toUpperCase()).filter(Boolean);
    const ipEx = (Array.isArray(d.ipExceptions) ? d.ipExceptions : [])
      .map(s => String(s || '').trim()).filter(Boolean);
    const exempts = (Array.isArray(d.exemptStaffIds) ? d.exemptStaffIds : [])
      .map(s => String(s || '')).filter(Boolean);
    const cfg = {
      enabled: !!d.enabled,
      allowedCountries: pays.length ? pays : ['CA'],
      ipExceptions: ipEx,
      exemptStaffIds: exempts,
    };
    if (!(await _saveGeoCfg(cfg))) return { ok: false, motif: 'echec', detail: 'le serveur n’a pas confirmé' };
    return { ok: true, geo: cfg };
  };
const secVerifInactiviteStaffCoeur = async () => {
    if (!can('staff:edit')) return { ok: false, motif: 'droit' };
    try { await checkStaffInactivity(); return { ok: true }; }
    catch (e) { return { ok: false, motif: 'echec', detail: (e && e.message) || String(e) }; }
  };
const secVerifInactiviteClientCoeur = async () => {
    if (!can('staff:edit')) return { ok: false, motif: 'droit' };
    try {
      if (typeof Admin !== 'undefined' && Admin.checkCustomerInactivity) await Admin.checkCustomerInactivity();
      return { ok: true };
    } catch (e) { return { ok: false, motif: 'echec', detail: (e && e.message) || String(e) }; }
  };
const _SEC_PERM_GROUPS = [
    { label:'🛍 Boutique',     keys:['dashboard','products','reviews','inventory','photos','collections','orders','shipping','liquidation'] },
    { label:'👥 Gestion',      keys:['customers','blacklist','suppliers','pages','returns-mgmt','support-mgmt'] },
    { label:'📣 Marketing',    keys:['promotions','giftcards','newsletter','chat','recommendations','sociaux','analytics','loyalty'] },
    { label:'💰 Comptabilité', keys:['billing','payments','refunds','impot','expenses','compta','bankrec','backups'] },
    /* ⚠ LA CONFIGURATION A SON PROPRE GROUPE depuis le découpage : mêlée au
       « Système », elle donnait cinq lignes noyées entre les incidents et les
       accès, et l'on ne voyait plus que deux d'entre elles ouvrent l'argent. */
    { label:'⚙ Configuration', keys:['config-appearance','config-shipping','config-comms','config-payments','config-system'] },
    { label:'🔐 Système',      keys:['security-incidents','staff'] },
  ];
const _secPermModel = () => _SEC_PERM_GROUPS.map(g => ({
    label: g.label,
    modules: g.keys.map(m => PERMISSION_DEFS[m] ? {
      key: m, label: PERMISSION_DEFS[m].label, actions: PERMISSION_DEFS[m].actions.slice(),
      desc: PERMISSION_DEFS[m].desc || '', sensible: !!PERMISSION_DEFS[m].sensible,
    } : null).filter(Boolean),
  }));
const _secRolesListe = () => Object.keys(ROLES).map(k => ({
    key: k, label: ROLES[k].label, icon: ROLES[k].icon, color: ROLES[k].color || '',
    desc: ROLES[k].desc || '',
    permissions: (ROLES[k].permissions || []).slice(),
  }));
const secFormDonnees = (id) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const base = { roles:_secRolesListe(), permModel:_secPermModel(), actions:['view','add','edit','delete'], actionLabels:ACTION_LABELS, questions:SECURITY_QUESTIONS.slice() };
    if (!id) return Object.assign({ ok:true, mode:'create', compte:{ role:'admin', active:true, effectivePerms:(ROLES['admin'].permissions || []).slice() } }, base);
    const s = getStaffById(id);
    if (!s) return { ok:false, motif:'introuvable' };
    return Object.assign({ ok:true, mode:'edit', compte:{
      id:s.id, firstName:s.firstName||'', lastName:s.lastName||'', username:s.username||'', email:s.email||'',
      role:s.role||'admin', active:s.active!==false, requireMfaSetup:!!s.requireMfaSetup, mfaExempt:!!s.mfaExempt,
      mfaEnabled:!!s.mfaEnabled, estSuper:s.role==='superadmin',
      securityQ1:s.securityQ1||'', securityQ2:s.securityQ2||'', securityAnswersSet:!!s.securityAnswersSet,
      effectivePerms:getEffectivePermissions(s),
    } }, base);
  };
const _secWelcomeHtml = (first, username, coffre, loginUrl, resend) => {
    const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    const x = (t) => _esc(t);
    const btn = 'display:inline-block;background:#1C2541;color:#ffffff;padding:12px 26px;border-radius:999px;text-decoration:none;font-weight:600';
    const btn2 = 'display:inline-block;background:#ffffff;color:#1C2541;border:1px solid #1C2541;padding:11px 24px;border-radius:999px;text-decoration:none;font-weight:600';
    const ligne = (k, v) => '<tr><td style="padding:8px 12px;font-weight:600;color:#33384A;width:45%">' + k + '</td><td style="padding:8px 12px;font-family:Consolas,monospace;color:#1C2541">' + v + '</td></tr>';
    const bloc = (lg) => {
      const fr = lg === 'fr';
      const titre = resend
        ? (fr ? 'Votre nouvel accès, ' : 'Your new access, ') + x(first)
        : (fr ? 'Bienvenue dans l’équipe, ' : 'Welcome to the team, ') + x(first);
      const intro = resend
        ? (fr ? 'Un nouveau mot de passe temporaire a été créé pour votre accès à l’application ' + x(brand) + '.'
              : 'A new temporary password has been created for your access to the ' + x(brand) + ' application.')
        : (fr ? 'Votre accès à l’application de gestion ' + x(brand) + ' est prêt.'
              : 'Your access to the ' + x(brand) + ' management application is ready.');
      const mdp = coffre && coffre.url
        ? '<p style="margin:18px 0 6px"><a href="' + x(coffre.url) + '" style="' + btn + '">' + (fr ? 'Afficher mon mot de passe' : 'Show my password') + '</a></p>'
          + '<p style="margin:0 0 16px;font-size:13px;color:#5E6478;line-height:1.6">' + (fr
              ? 'Pour des raisons de sécurité, le mot de passe n’est jamais écrit dans un courriel. Ce lien est chiffré, valable 24 heures, et ne s’ouvre qu’une seule fois, après confirmation de votre adresse courriel.'
              : 'For security reasons, the password is never written in an email. This link is encrypted, valid for 24 hours, and opens only once, after you confirm your email address.') + '</p>'
        : '<p style="margin:14px 0 16px;font-size:14px;color:#33384A;line-height:1.6">' + (coffre && coffre.temp
              ? (fr ? 'Votre mot de passe temporaire vous est remis par la personne qui a créé votre accès, en personne ou par téléphone.' : 'Your temporary password is given to you by the person who created your access, in person or by phone.')
              : (fr ? 'Utilisez le mot de passe convenu avec la personne qui a créé votre accès.' : 'Use the password agreed with the person who created your access.')) + '</p>';
      return '<h2 style="font-family:Georgia,serif;font-size:22px;color:#1C2541;margin:0 0 10px">' + titre + '</h2>'
        + '<p style="margin:0 0 12px;color:#33384A;line-height:1.7">' + intro + '</p>'
        + '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background:#F6F1EA;border-radius:8px">'
        + ligne(fr ? 'Nom d’utilisateur' : 'Username', x(username)) + '</table>'
        + mdp
        + '<p style="margin:0 0 16px;font-size:13px;color:#33384A;line-height:1.6;background:#FBF3E4;border-left:3px solid #A57A45;padding:10px 12px">' + (fr
            ? 'Vous devrez changer ce mot de passe à la première connexion. Personne chez ' + x(brand) + ' ne vous le demandera par courriel ou par téléphone.'
            : 'You will have to change this password at first sign-in. No one at ' + x(brand) + ' will ever ask you for it by email or phone.') + '</p>'
        + (loginUrl
            ? '<p style="margin:0 0 6px"><a href="' + x(loginUrl + (loginUrl.indexOf('?') >= 0 ? '&' : '?') + 'lang=' + lg) + '" style="' + btn2 + '">' + (fr ? 'Installer l’application' : 'Install the application') + '</a></p>'
              + '<p style="margin:0;font-size:12px;color:#5E6478">' + (fr ? 'Le lien propose la version qui convient à votre appareil (Windows ou macOS). Il est personnel.' : 'The link offers the version that suits your device (Windows or macOS). It is personal.') + '</p>'
            : '<p style="margin:0;font-size:13px;color:#5E6478">' + (fr ? 'Le lien d’installation de l’application vous sera transmis séparément.' : 'The application installation link will be sent to you separately.') + '</p>');
    };
    return (typeof Newsletter !== 'undefined' && Newsletter.bilingualHtml) ? Newsletter.bilingualHtml(bloc('fr'), bloc('en')) : bloc('fr') + bloc('en');
  };
const _coffrePour = async (tempPw, email) => {
    if (!tempPw) return null;
    try {
      const r = (typeof TursoDB !== 'undefined' && TursoDB.coffreDeposer) ? await TursoDB.coffreDeposer(tempPw, email, 'personnel') : null;
      return (r && r.ok && r.url) ? { url: r.url } : { temp: true };
    } catch (e) { return { temp: true }; }
  };
const _sujetAcces = (resend) => {
    const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
    return resend ? 'Votre nouvel accès ' + brand + '  |  Your new ' + brand + ' access'
                  : 'Votre accès ' + brand + '  |  Your ' + brand + ' access';
  };
const secCompteEcrireCoeur = async (id, d) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    d = d || {};
    const first = String(d.firstName||'').trim(), last = String(d.lastName||'').trim();
    const email = String(d.email||'').trim().toLowerCase();
    const username = String(d.username||'').trim().toLowerCase();
    const role = String(d.role||'admin');
    const active = d.active !== false;
    let pw = String(d.password||'');
    const checked = Array.isArray(d.perms) ? d.perms.slice() : [];
    const q1 = String(d.securityQ1||'').trim(), a1 = String(d.securityA1||'').trim();
    const q2 = String(d.securityQ2||'').trim(), a2 = String(d.securityA2||'').trim();

    if (!first || !last || !email) return { ok:false, motif:'invalide', detail:'Prénom, nom et courriel sont requis.' };
    { const nv = nomsValider(first, last); if (!nv.ok) return nv; }   // (2026-11-28) bornés comme au serveur (SZ_STAFF_NOM_MAX)
    if (!/^[a-z0-9_-]{2,30}$/.test(username)) return { ok:false, motif:'invalide', detail:'Nom d’utilisateur invalide (2–30 caractères : minuscules, chiffres, _ ou -).' };
    const existing = findByUsername(username);
    if (existing && existing.id !== id) return { ok:false, motif:'invalide', detail:'Ce nom d’utilisateur est déjà utilisé.' };
    const rp = (ROLES[role]||{}).permissions || [];
    const ansSet = !!(id && getStaffById(id) && getStaffById(id).securityAnswersSet);
    if ((q1 && !a1 && !ansSet) || (!q1 && a1)) return { ok:false, motif:'invalide', detail:'Question 1 : remplissez la question et la réponse.' };
    if ((q2 && !a2 && !ansSet) || (!q2 && a2)) return { ok:false, motif:'invalide', detail:'Question 2 : remplissez la question et la réponse.' };
    if (q1 && q2 && q1 === q2) return { ok:false, motif:'invalide', detail:'Les deux questions doivent être différentes.' };
    if (a1 && a2 && a1.toLowerCase() === a2.toLowerCase()) return { ok:false, motif:'invalide', detail:'Les deux réponses doivent être différentes.' };

    let tempPw = null;
    if (!id && !pw) { tempPw = _genTempPassword(); pw = tempPw; }
    const data = { firstName:first, lastName:last, username, role, active,
      requireMfaSetup:!!d.requireMfaSetup, mfaExempt:!!d.mfaExempt,
      permAdd: checked.filter(p => !rp.includes(p)), permRemove: rp.filter(p => !checked.includes(p)) };
    if (pw) data.password = pw;
    if (!id) data.mustChangePassword = true;
    if (q1) { data.securityQ1 = q1; if (a1) data.securityA1 = a1.toLowerCase(); }
    if (q2) { data.securityQ2 = q2; if (a2) data.securityA2 = a2.toLowerCase(); }

    const res = id ? updateStaff(id, data) : createStaff(Object.assign({}, data, { email, username }));
    if (!res.ok) return { ok:false, motif:'refus', detail:res.error };
    // Changement de mot de passe (édition) : attendre le verdict du serveur (il
    // peut refuser une réutilisation) — sinon on annoncerait un succès faux.
    if (id && pw && res.sync) {
      let sr; try { sr = await res.sync; } catch (e) { sr = { ok:false, error:(e&&e.message)||'échec' }; }
      if (sr && sr.ok === false) return { ok:false, motif:'refus', detail:(sr.refused==='password_reused'?'Mot de passe déjà utilisé — choisissez-en un autre.':(sr.error||'Enregistrement refusé.')) };
    }
    let courrielEnvoye = false;
    if (!id && email) {
      try {
        const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
        const loginUrl = await _dlLink(res.staff && res.staff.id);
        await _staffSendEmail(email, _sujetAcces(false), _secWelcomeHtml(first, username, await _coffrePour(tempPw, email), loginUrl, false), 'staff_welcome');
        courrielEnvoye = true;
      } catch (e) { courrielEnvoye = false; }
    }
    /* (2026-11-28, sa demande) EMPLOYÉ SEULEMENT SUR CHOIX : la case « Donner accès au portail des employés » (décochée
       par défaut) crée sa fiche d'employé. Sans elle, le compte n'est ni à l'horaire, ni à la paie, ni au portail RH. */
    let employe = false, employeEchec = false;
    if (!id && d.employe === true && typeof Employes !== 'undefined' && Employes.employeAjouter) {
      try { const er = await Employes.employeAjouter(res.staff.id, true); employe = !!(er && er.ok); employeEchec = !employe; } catch (e) { employeEchec = true; }
    }
    return { ok:true, id:res.staff.id, mode: id?'edit':'create', tempPassword:tempPw, courriel:email, courrielEnvoye, employe, employeEchec };
  };
const secSupprimerCoeur = (id) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const users = getStaffUsers();
    const s = users.find(u => u.id === id);
    if (!s) return { ok:false, motif:'introuvable' };
    const me = getCurrentStaff();
    if (me && s.id === me.id) return { ok:false, motif:'refus', detail:'Vous ne pouvez pas supprimer votre propre compte.' };
    if (s.role === 'superadmin' && users.filter(u => u.role==='superadmin' && u.active).length <= 1)
      return { ok:false, motif:'refus', detail:'Impossible de supprimer le dernier administrateur général.' };
    addLog('action', 'Suppression compte : ' + s.email, { section:'staff' });
    removeStaffUser(id, users.filter(u => u.id !== id));
    return { ok:true };
  };
const secCompteActifCoeur = (id, actif) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const users = getStaffUsers();
    const s = users.find(u => u.id === id);
    if (!s) return { ok:false, motif:'introuvable' };
    const vise = !!actif;
    // Déjà dans l'état demandé : on ne réécrit rien et on ne journalise rien.
    if (!!s.active === vise) return { ok:true, active: vise };
    if (!vise) {
      const me = getCurrentStaff();
      if (me && s.id === me.id) {
        return { ok:false, motif:'soi', detail:'Vous ne pouvez pas désactiver votre propre compte.' };
      }
      if (s.role === 'superadmin'
        && users.filter(u => u.role === 'superadmin' && u.active).length <= 1) {
        return { ok:false, motif:'dernier_super',
          detail:'Impossible de désactiver le dernier administrateur général.' };
      }
    }
    addLog('action', (vise ? 'Activation' : 'Désactivation') + ' compte : ' + s.email,
      { section:'staff' });
    const r = updateStaff(id, { active: vise });
    if (!r.ok) return { ok:false, motif:'refus', detail:r.error };
    return { ok:true, active: vise };
  };
const secInvitationCoeur = async (id) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const s = getStaffById(id);
    if (!s) return { ok:false, motif:'introuvable' };
    if (s.role === 'superadmin') return { ok:false, motif:'refus', detail:'L’administrateur général ne reçoit pas d’invitation.' };
    const tempPw = _genTempPassword();
    // ⚠ Attendre l'enregistrement AVANT d'envoyer : ne jamais expédier un mot de
    // passe temporaire qui n'a pas atteint la base.
    const rsv = updateStaff(id, { password: tempPw, mustChangePassword: true });
    let rsr; try { rsr = (rsv && rsv.sync) ? await rsv.sync : { ok: !!(rsv && rsv.ok) }; } catch (e) { rsr = { ok:false, error:(e&&e.message)||'échec' }; }
    if (!rsr.ok) return { ok:false, motif:'refus', detail:(rsr.refused==='password_reused'?'Mot de passe déjà utilisé.':(rsr.error||rsr.refused||'Échec — aucun courriel envoyé.')) };
    try {
      const brand = localStorage.getItem('elg_brand_name') || 'SANDRIZA';
      const loginUrl = await _dlLink(id);
      await _staffSendEmail(s.email, _sujetAcces(true), _secWelcomeHtml(s.firstName, s.username, await _coffrePour(tempPw, s.email), loginUrl, true), 'staff_welcome');
      addLog('action', 'Réenvoi invitation : ' + s.email, { section:'staff' });
    } catch (e) { return { ok:false, motif:'echec', detail:'Mot de passe mis à jour, mais l’envoi du courriel a échoué.', tempPassword:tempPw }; }
    // Le mot de passe n'est plus dans le courriel : l'écran qui a demandé le renvoi l'affiche.
    return { ok:true, email:s.email, tempPassword:tempPw };
  };
const secMfaEtatCoeur = (id) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const s = getStaffById(id); if (!s) return { ok:false, motif:'introuvable' };
    return { ok:true, nom:((s.firstName||'')+' '+(s.lastName||'')).trim(), mfaEnabled:!!s.mfaEnabled, mfaExempt:!!s.mfaExempt,
      mfaReinit:!!s.mfaReinit, soi: !!(getCurrentStaff() && getCurrentStaff().id === s.id),
      cles: _clesDe(s), cleProposee: !!s.mfaCleProposee };
  };
const secMfaClesRetirerCoeur = async (id, cleId) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const s = getStaffById(id); if (!s) return { ok:false, motif:'introuvable' };
    const p = { staffId: id }; if (cleId) p.id = String(cleId);
    const r = await _cleAppel('cle_retirer', p);
    if (!r || !r.ok) return { ok:false, motif: r && r.motif === 'refus' ? 'super' : 'echec',
      detail: r && r.motif === 'inconnue' ? 'Cette clé n’existe plus.' : (r && r.motif === 'concurrence' ? 'Ses clés ont changé au même moment — réessayez.' : 'La clé n’a pas pu être retirée.') };
    _mfaMiroir(id, { mfaClesResume: Array.isArray(r.cles) ? r.cles : [] });
    return { ok:true, nb: r.nb };
  };
const secMfaCleReproposerCoeur = async (id) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const s = getStaffById(id); if (!s) return { ok:false, motif:'introuvable' };
    const r = await _cleAppel('cle_reproposer', { staffId: id });
    if (!r || !r.ok) return { ok:false, motif: r && r.motif === 'refus' ? 'super' : 'echec', detail:'La proposition n’a pas pu être réarmée.' };
    _mfaMiroir(id, { mfaCleProposee: false });
    return { ok:true };
  };
const secMfaInitCoeur = async (id) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const s = getStaffById(id); if (!s) return { ok:false, motif:'introuvable' };
    const info = await initMFASetup(id);
    if (!info) return { ok:false, motif:'echec', detail:'Initialisation MFA impossible.' };
    const grouped = (info.secret.match(/.{1,4}/g) || []).join(' ');
    return { ok:true, nom:((s.firstName||'')+' '+(s.lastName||'')).trim(), secret:info.secret, secretGroupe:grouped, qrSvg:info.qrSvg, mfaExempt:!!s.mfaExempt };
  };
const secMfaConfirmCoeur = async (id, token, exempt) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const t = String(token||'').replace(/\s/g, '');
    if (!/^\d{6}$/.test(t)) return { ok:false, motif:'invalide', detail:'Entrez le code à 6 chiffres affiché dans votre application.' };
    let res; try { res = await confirmMFASetup(id, t); }
    catch (e) { return { ok:false, motif:'echec', detail:'Erreur technique : ' + ((e&&e.message)||'WebCrypto/HTTPS requis.') }; }
    if (!res || !res.ok) return { ok:false, motif:'refus', detail:(res&&res.error)||'Code invalide. Réessayez.' };
    updateStaff(id, { mfaExempt: !!exempt });
    return { ok:true };
  };
const secMfaExemptCoeur = (id, exempt) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const s = getStaffById(id); if (!s) return { ok:false, motif:'introuvable' };
    updateStaff(id, { mfaExempt: !!exempt });
    return { ok:true, mfaExempt: !!exempt };
  };
const secMfaReinitCoeur = (id, actif) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const s = getStaffById(id); if (!s) return { ok:false, motif:'introuvable' };
    const vise = !!actif;
    if (!!s.mfaReinit === vise) return { ok:true, mfaReinit: vise, exempt: !!s.mfaExempt };
    const r = updateStaff(id, { mfaReinit: vise });
    if (r && r.ok === false) return { ok:false, motif:'refus', detail:r.error };
    addLog('action', (vise ? 'MFA à refaire à la prochaine connexion : ' : 'Réinitialisation MFA annulée : ') + s.email,
      { section:'staff' });
    return { ok:true, mfaReinit: vise, exempt: !!s.mfaExempt };
  };
const secMfaSessionsCoeur = async (id) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const s = getStaffById(id); if (!s) return { ok:false, motif:'introuvable' };
    const me = getCurrentStaff();
    if (me && me.id === s.id) return { ok:false, motif:'soi', detail:'Vos propres sessions se ferment par « Se déconnecter ».' };
    if (typeof TursoDB === 'undefined' || !TursoDB.presence) return { ok:false, motif:'indisponible', detail:'Service de sessions injoignable.' };
    let r;
    try { r = await TursoDB.presence('revoke', { staffId: s.id }); }
    catch (e) {
      if (e && e.status === 403) return { ok:false, motif:'super', detail:'Réservé à l’administrateur général.' };
      if (e && e.status === 401) return { ok:false, motif:'session', detail:'Votre session a expiré — reconnectez-vous.' };
      return { ok:false, motif:'echec', detail:'Les sessions n’ont pas pu être fermées.' };
    }
    if (!r || !r.ok) {
      if (r && r.motif === 'soi_meme') return { ok:false, motif:'soi', detail:'Vos propres sessions se ferment par « Se déconnecter ».' };
      return { ok:false, motif:(r && r.motif) || 'echec', detail:'Les sessions n’ont pas pu être fermées.' };
    }
    addLog('action', 'Sessions fermées (reconnexion + MFA exigée) : ' + s.email, { section:'staff' });
    return { ok:true, nom:((s.firstName||'')+' '+(s.lastName||'')).trim() };
  };
const secMfaDisableCoeur = async (id) => {
    if (!can('staff:edit')) return { ok:false, motif:'droit' };
    const s = getStaffById(id); if (!s) return { ok:false, motif:'introuvable' };
    const r = await disableMFA(id);
    if (!r || !r.ok) return { ok:false, motif:'refus', detail:(r && r.error) || 'Désactivation refusée.' };
    return { ok:true };
  };
const _jSuper = () => { try { return getSession() && getSession().role === 'superadmin'; } catch (e) { return false; } };
const _gdQui = (uid) => {
    const s = uid ? getStaffById(uid) : null;
    if (!s) return { nom: '', courriel: '' };
    return { nom: [s.firstName, s.lastName].filter(Boolean).join(' ') || s.name || '', courriel: s.email || '' };
  };
const _gdRendre = (r) => {
    const me = getCurrentStaff();
    const moi = me ? String(me.id) : '';
    const verrous = ((r && r.verrous) || []).map(v => Object.assign({}, v, _gdQui(v.user_id), { moi: String(v.user_id) === moi }));
    const evenements = ((r && r.evenements) || []).map(v => Object.assign({}, v, _gdQui(v.user_id)));
    // Le journal INVIOLABLE (palier 3) : les 100 dernières entrées, que personne ne peut réécrire.
    const journal = ((r && r.journal) || []).map(v => Object.assign({}, v, _gdQui(v.user_id)));
    // La corbeille du SERVEUR (palier 3) : ce qui a été supprimé ces 30 derniers jours.
    const corbeille = ((r && r.corbeille) || []).map(v => Object.assign({}, v, _gdQui(v.user_id)));
    // (lot VOLUME 2) la page de la corbeille et son VRAI total (COUNT au serveur) ; absente d'un vieux serveur.
    return { ok:true, cfg:(r && r.cfg) || null, verrous, evenements, journal, corbeille, corbeilleJours:(r && r.corbeilleJours) || 30,
      corbeillePage:(r && r.corbeillePage) || null };
  };
const _gdAppel = async (op, params) => {
    if (!_jSuper()) return { ok:false, motif:'droit' };
    if (typeof TursoDB === 'undefined' || !TursoDB.gardien) return { ok:false, motif:'indisponible' };
    let r;
    try { r = await TursoDB.gardien(op, params); }
    catch (e) { return { ok:false, motif:(e && e.status === 403) ? 'droit' : 'echec', detail:(e && e.message) || String(e) }; }
    if (!r || !r.ok) return { ok:false, motif:'echec', detail:(r && r.error) || '' };
    return _gdRendre(r);
  };
const gardienEtatCoeur = (f) => _gdAppel('gardien_etat', (f && typeof f === 'object')
    ? { corbPage: parseInt(f.corbPage, 10) || 0, corbParPage: parseInt(f.corbParPage, 10) || 200 } : undefined);
const gardienDeverrouillerCoeur = (uid) => {
    const me = getCurrentStaff();
    if (!uid) return Promise.resolve({ ok:false, motif:'echec' });
    // Son propre compte se déverrouille par le lien de l'alerte (le serveur le refuse aussi).
    if (me && String(me.id) === String(uid)) return Promise.resolve({ ok:false, motif:'soi' });
    return _gdAppel('gardien_deverrouiller', { user_id: String(uid) });
  };
const gardienRestaurerCoeur = (id) => _gdAppel('gardien_restaurer', { id: parseInt(id, 10) || 0 });
const gardienPaniqueCoeur = (confirmation) => _gdAppel('gardien_panique', { confirmation: String(confirmation || '') });
const gardienReglerCoeur = (cfg) => {
    if (!cfg || typeof cfg !== 'object') return Promise.resolve({ ok:false, motif:'echec' });
    return _gdAppel('gardien_regler', { cfg });
  };
const _dlLink = async (staffId) => {
    if (!staffId) return null;
    const s = getStaffById(staffId);
    const q = '?action=creer&g=inscription'
      + '&s=' + encodeURIComponent(staffId)
      + '&u=3'
      + '&d=' + encodeURIComponent(s ? (s.email || '') : '')
      + '&e=' + encodeURIComponent(s ? ('Invitation — ' + [s.firstName, s.lastName].filter(Boolean).join(' ')) : 'Invitation');
    try {
      const r = await fetch('/adm-invite.php' + q, { credentials: 'include', headers: { 'X-Elg-Requete': '1' } });  // anti-CSRF (adm-invite.php)
      if (!r.ok) return null;
      const j = await r.json();
      // ⚠ La langue voyage AVEC le lien : ce courriel-ci est en français, sa
      // page doit s'ouvrir en français. La bascule reste offerte sur place.
      return (j && j.ok && j.url) ? j.url : null; // la langue est ajoutée par le bouton (&lang=fr ou &lang=en, selon la moitié du courriel)
    } catch { return null; }
  };
return { secDonnees, secPwPolicyEcrireCoeur, secInactiviteEcrireCoeur, secGeoEcrireCoeur, secVerifInactiviteStaffCoeur, secVerifInactiviteClientCoeur, secFormDonnees, secCompteEcrireCoeur, secSupprimerCoeur, secCompteActifCoeur, secInvitationCoeur, secMfaEtatCoeur, secMfaInitCoeur, secMfaExemptCoeur, secMfaDisableCoeur, secMfaConfirmCoeur, secMfaReinitCoeur, secMfaClesRetirerCoeur, secMfaCleReproposerCoeur, secMfaSessionsCoeur, gardienEtatCoeur, gardienDeverrouillerCoeur, gardienReglerCoeur, gardienPaniqueCoeur, gardienRestaurerCoeur, can, getStaffUsers, ROLES };
})();
const Employes = (() => {
const L = { fiches: 'emp_fiches', horaires: 'emp_horaires', pointages: 'emp_pointages' };
const LS = { fiches: 'elg_emp_fiches', horaires: 'elg_emp_horaires', pointages: 'elg_emp_pointages' };
const _gere = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!Staff.can('staff:edit');
const _arr = (k) => { try { const v = JSON.parse(localStorage.getItem(LS[k]) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const _local = (k, arr) => {
    try { if (typeof TursoDB !== 'undefined' && TursoDB.setLocalOnly) TursoDB.setLocalOnly(LS[k], arr); else localStorage.setItem(LS[k], JSON.stringify(arr)); }
    catch (e) { try { localStorage.setItem(LS[k], JSON.stringify(arr)); } catch (e2) {} }
  };
const _pousser = async (k, e) => {
    if (typeof TursoDB === 'undefined' || !TursoDB.configListUpsert) return true;
    try { return !!(await TursoDB.configListUpsert(L[k], e)); } catch (x) { return false; }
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
const _refus = () => ({ ok: false, motif: 'nuage', detail: (typeof TursoDB !== 'undefined' && TursoDB.lastListError) ? TursoDB.lastListError() : '' });
const _tousComptes = () => {
    let l = [];
    try { l = (typeof Staff !== 'undefined' && Staff.getStaffUsers) ? Staff.getStaffUsers() : []; } catch (e) { l = []; }
    return l.filter((s) => s && s.id).map((s) => ({ id: s.id, nom: ((s.firstName || '') + ' ' + (s.lastName || '')).trim() || s.username || s.email || s.id,
      role: (typeof Staff !== 'undefined' && Staff.ROLES && Staff.ROLES[s.role] && Staff.ROLES[s.role].label) || s.role || '', actif: s.active !== false }));
  };
const _fiche = (id) => _arr('fiches').find((f) => f && f.id === id) || null;
const employeAjouter = async (id, nouveau) => {
    if (!_gere()) return { ok: false, motif: 'droit' };
    id = String(id || '');
    if (!id || /^(_|per_|pub_)/.test(id)) return { ok: false, motif: 'introuvable' };
    if (!nouveau && !_tousComptes().some((p) => p.id === id)) return { ok: false, motif: 'introuvable' };
    const e = Object.assign({ id, taux: 0, commission: 0, inclus: true }, _fiche(id) || {}, { employe: true, maj: new Date().toISOString() });
    return (await _poser('fiches', e)) ? { ok: true, id } : _refus();
  };
return { employeAjouter };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _secLire = () => _droit('staff') || _droit('staff:view');
const securiteDonnees = () => {
    if (!_session()) return _non('session');
    if (!_secLire()) return _non('droit');
    let r; try { r = Staff.secDonnees(); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : _non((r && r.motif) || 'echec');
  };
const _secEcr = async (fn) => {
    if (!_session()) return _non('session');
    if (!_droit('staff:edit')) return _non('droit');
    let r; try { r = await fn(); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : Object.assign(_non((r && r.motif) || 'echec'), (r && r.detail) ? { detail: r.detail } : {});
  };
const securitePwPolicyEcrire   = (d) => _secEcr(() => Staff.secPwPolicyEcrireCoeur(d));
const securiteInactiviteEcrire = (d) => _secEcr(() => Staff.secInactiviteEcrireCoeur(d));
const securiteGeoEcrire        = (d) => _secEcr(() => Staff.secGeoEcrireCoeur(d));
const _secAsync = (droit, fn) => async () => {
    if (!_session()) return _non('session');
    if (!droit()) return _non('droit');
    let r; try { r = await fn(); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
const securiteVerifStaff     = _secAsync(() => _droit('staff:edit'), () => Staff.secVerifInactiviteStaffCoeur());
const securiteVerifClient    = _secAsync(() => _droit('staff:edit'), () => Staff.secVerifInactiviteClientCoeur());
const securiteForm = (id) => {
    if (!_session()) return _non('session');
    if (!_droit('staff:edit')) return _non('droit');
    let r; try { r = Staff.secFormDonnees(id); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : _non((r && r.motif) || 'echec');
  };
const securiteCompteEcrire = async (id, d) => {
    if (!_session()) return _non('session');
    if (!_droit('staff:edit')) return _non('droit');
    let r; try { r = await Staff.secCompteEcrireCoeur(id, d); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
const securiteCompteSupprimer = (id) => _secEcr(() => Staff.secSupprimerCoeur(id));
const securiteCompteActif = (id, actif) => _secEcr(() => Staff.secCompteActifCoeur(id, !!actif));
const securiteMfaEtat    = (id) => _secEcr(() => Staff.secMfaEtatCoeur(id));
const _secEcrAsync = async (fn) => {
    if (!_session()) return _non('session');
    if (!_droit('staff:edit')) return _non('droit');
    let r; try { r = await fn(); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
const securiteMfaInit    = (id) => _secEcrAsync(() => Staff.secMfaInitCoeur(id));
const securiteMfaExempter = (id, exempt) => _secEcr(() => Staff.secMfaExemptCoeur(id, exempt));
const securiteMfaDesactiver = (id) => _secEcrAsync(() => Staff.secMfaDisableCoeur(id));
const securiteMfaConfirmer = async (id, token, exempt) => {
    if (!_session()) return _non('session');
    if (!_droit('staff:edit')) return _non('droit');
    let r; try { r = await Staff.secMfaConfirmCoeur(id, token, exempt); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
const securiteMfaClesRetirer = (id, cleId) => _secEcrAsync(() => Staff.secMfaClesRetirerCoeur(id, cleId ? String(cleId) : ''));
const securiteMfaCleReproposer = (id) => _secEcrAsync(() => Staff.secMfaCleReproposerCoeur(id));
const securiteMfaReinit = (id, actif) => _secEcr(() => Staff.secMfaReinitCoeur(id, !!actif));
const securiteMfaSessions = async (id) => {
    if (!_session()) return _non('session');
    if (!_droit('staff:edit')) return _non('droit');
    let r; try { r = await Staff.secMfaSessionsCoeur(id); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
const _gdPont = async (fn) => {
    if (!_session()) return _non('session');
    let r; try { r = await fn(); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
const gardienEtat = (f) => _gdPont(() => Staff.gardienEtatCoeur(f));
const gardienDeverrouiller = (uid) => _gdPont(() => Staff.gardienDeverrouillerCoeur(uid));
const gardienRegler = (cfg) => _gdPont(() => Staff.gardienReglerCoeur(cfg));
const gardienPanique = (confirmation) => _gdPont(() => Staff.gardienPaniqueCoeur(confirmation));
const gardienRestaurer = (id) => _gdPont(() => Staff.gardienRestaurerCoeur(id));
const securiteCompteInvitation = async (id) => {
    if (!_session()) return _non('session');
    if (!_droit('staff:edit')) return _non('droit');
    let r; try { r = await Staff.secInvitationCoeur(id); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
return { securiteDonnees, securitePwPolicyEcrire, securiteInactiviteEcrire, securiteGeoEcrire, securiteVerifStaff, securiteVerifClient, securiteForm, securiteCompteEcrire, securiteCompteSupprimer, securiteCompteActif, securiteCompteInvitation, securiteMfaEtat, securiteMfaInit, securiteMfaConfirmer, securiteMfaExempter, securiteMfaDesactiver, securiteMfaReinit, securiteMfaClesRetirer, securiteMfaCleReproposer, securiteMfaSessions, gardienEtat, gardienDeverrouiller, gardienRegler, gardienPanique, gardienRestaurer };
})();
return { Newsletter, Staff, Employes, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["analytics","analytics:view","backups","bankrec","billing","billing:add","billing:edit","billing:view","blacklist","blacklist:add","blacklist:view","chat","chat:edit","chat:view","collections","collections:view","compta","compta:edit","compta:view","customers","customers:edit","customers:view","dashboard","dashboard:view","expenses","expenses:add","expenses:delete","expenses:edit","expenses:view","giftcards","giftcards:view","impot","impot:edit","impot:view","inventory","inventory:edit","inventory:view","liquidation","liquidation:add","liquidation:edit","liquidation:view","loyalty","loyalty:edit","loyalty:view","newsletter","newsletter:add","newsletter:edit","newsletter:view","orders","orders:edit","orders:view","pages","pages:edit","pages:view","payments","payments:view","photos","photos:view","products","products:edit","products:view","promotions","recommendations","recommendations:edit","recommendations:view","refunds","refunds:add","refunds:view","reviews","reviews:edit","reviews:view","shipping","shipping:edit","shipping:view","sociaux","staff","staff:edit","staff:view","suppliers","suppliers:add","suppliers:edit","suppliers:view"] };
};
