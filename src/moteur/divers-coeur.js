'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/divers.js) depuis newsletter.js, secondevie.js, promo.js, expenses.js, cart.js, assistante.js, admin.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, fetch, navigator, crypto, Date, Math, Intl, console, setTimeout, Lang, Social } = env;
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
const nipEtat     = () => call('nip_etat', {});
const nipEcrire   = (quel, nip) => call('nip_ecrire', { quel: String(quel || ''), nip: String(nip == null ? '' : nip) });
const nipRetirer  = (quel) => call('nip_ecrire', { quel: String(quel || ''), retirer: true });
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
const reveilsExemples = async () => {
    try { return await call('reveils_exemples', {}); } catch (e) { return { ok: false, motif: String((e && e.message) || e) }; }
  };
const avisClientesExemples = async () => {
    try { return await call('avis_auto_exemples', {}); } catch (e) { return { ok: false, motif: String((e && e.message) || e) }; }
  };
const desaboUrl = async (email) => {
    try { const r = await call('desabo_url', { email: String(email || '') }); return (r && r.ok && r.url) ? r.url : null; } catch (e) { return null; }
  };
const repriseTraiter  = (params) => call('reprise_traiter', params);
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
const syncSeq = (seq) => _reliableCall('sync_seq', { seq }, 'séquences');
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, lockList, courrielBoutique, nipEtat, nipEcrire, nipRetirer, avisClientesExemples, reveilsExemples, desaboUrl, upsertPatch, upsert, signalerEchec, isLockedError, syncPrivateList, repriseTraiter, ecrireConfig, syncSeq, configEntree });
})();
const DB = (() => {
const keys = { users:'elg_users', products:'elg_products', orders:'elg_orders', invoices:'elg_invoices', seq:'elg_seq', refunds:'elg_refunds', storeCredits:'elg_store_credits',
    // Corbeille des commandes supprimées (#113) — voir `deleteOrder`.
    ordersCorbeille:'elg_orders_corbeille' };
const get    = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const set    = (k, v) => localStorage.setItem(k, JSON.stringify(v));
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
const getUsers    = () => get(keys.users);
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
const updateProductsLot = async (changes, opts) => {
    const o = opts || {};
    const prods = getProducts();
    const rang = new Map(); prods.forEach((p, i) => rang.set(p.id, i));
    const faits = [];
    (Array.isArray(changes) ? changes : []).forEach((c) => {
      const i = c && rang.get(c.id);
      if (i === undefined || !c.data || typeof c.data !== 'object') return;
      prods[i] = { ...prods[i], ...c.data };
      faits.push({ id: c.id, data: c.data, ligne: prods[i] });
    });
    if (!faits.length) return { ok: true, demandes: 0, confirmes: 0, echecs: [], local: true };
    const local = TursoDB.setLocalOnly('elg_products', prods) !== false;
    let k = 0, confirmes = 0, fini = 0;
    const echecs = [];
    const travailleur = async () => {
      while (k < faits.length) {
        const f = faits[k++];
        try {
          let r = await TursoDB.upsertPatch('products', f.id, f.data, null);
          if (r && r.absent) { await TursoDB.upsert('products', f.id, f.ligne); r = { ok: true }; }
          if (!r || r.ok !== true) throw new Error((r && r.erreur) || (r && r.conflit ? 'conflit' : 'échec'));
          confirmes++;
        } catch (e) { echecs.push(f.id); }
        fini++;
        try { if (o.surProgression) o.surProgression(fini, faits.length); } catch (e) {}
      }
    };
    await Promise.all([0, 1, 2, 3].map(travailleur));
    if (echecs.length) { try { TursoDB.signalerEchec(echecs.length + ' produit(s) d’un lot', 'non confirmés par le serveur'); } catch (e) {} }
    return { ok: echecs.length === 0 && local, demandes: faits.length, confirmes, echecs, local };
  };
const getOrders      = () => get(keys.orders);
const saveOrders     = o  => set(keys.orders, o);
const getOrderById   = (id)  => getOrders().find(o => o.id === id);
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
const updateInvoice = (id, data) => {
    const invs = getInvoices(); const i = invs.findIndex(v => v.id === id);
    if (i < 0) return null;
    const avant = invs[i];
    invs[i] = { ...invs[i], ...data }; saveInvoices(invs);
    _ecrireFiche('invoices', id, data, invs[i], 'facture', () => {
      const cur = getInvoices(); const j = cur.findIndex(v => v.id === id); if (j >= 0) { cur[j] = avant; saveInvoices(cur); }
    });
    return invs[i];
  };
const getCollections    = () => { try { return JSON.parse(localStorage.getItem('elg_collections')) || []; } catch { return []; } };
const saveCollections   = c  => TursoDB.setLocalOnly('elg_collections', c);
const _entreeCol = (id, v) => TursoDB.configEntree('collections', id, v).then((ok) => { if (!ok) _logEchec('collections')(TursoDB.lastListError()); return ok; });
const createCollection = (data) => {
    const cols = getCollections();
    const c = { id: nextId('col', new Set(cols.map(x => x.id))), createdAt: new Date().toISOString(), active: true, productIds: [], ...data };
    cols.push(c); saveCollections(cols); _entreeCol(c.id, c);
    return c;
  };
const updateCollection = (id, data) => {
    const cols = getCollections(); const i = cols.findIndex(c => c.id === id);
    if (i < 0) return null;
    cols[i] = { ...cols[i], ...data }; saveCollections(cols); _entreeCol(id, cols[i]);
    return cols[i];
  };
const getSuppliers    = () => { try { return JSON.parse(localStorage.getItem('elg_suppliers')) || []; } catch { return []; } };
const getSupplierById = (id) => getSuppliers().find(s => s.id === id);
const getRefunds        = () => { try { return JSON.parse(localStorage.getItem(keys.refunds)) || []; } catch { return []; } };
const saveRefunds       = r  => localStorage.setItem(keys.refunds, JSON.stringify(r));
const getRefundsByOrder = ordId => getRefunds().filter(r => r.orderId === ordId);
const updateRefund = (id, data) => {
    const all = getRefunds(); const i = all.findIndex(r => r.id === id);
    if (i < 0) return null;
    all[i] = { ...all[i], ...data }; saveRefunds(all);
    _ecrireFiche('refunds', id, data, all[i], 'remboursement', null);
    return all[i];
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
const getPhoneConfig = () => { try { const r = localStorage.getItem('elg_phone_cfg'); return r ? JSON.parse(r) : {}; } catch { return {}; } };
const getGaConfig = () => { try { const r = localStorage.getItem('elg_ga_cfg'); return r ? JSON.parse(r) : {}; } catch { return {}; } };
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
const SECONDE_VIE_DEFAUT = {
    reprise: { actif: false, pctMax: 15, conditions: 'Vêtement acheté chez Sandriza, propre, sans tache ni accroc, avec toutes ses pièces. Nous l’évaluons à la réception ; le crédit est versé une fois l’article accepté.',
      conditionsEN: 'An item bought from Sandriza, clean, with no stains or tears, and complete. We assess it on arrival; the credit is issued once the item is accepted.' },
    secondeMain: { actif: false, titre: 'Seconde main', titreEN: 'Pre-loved',
      texte: 'Des pièces Sandriza déjà aimées, vérifiées et remises en vente. Chaque article est unique.',
      texteEN: 'Sandriza pieces that have been loved before, checked and back on sale. Each item is one of a kind.' },
  };
const getSecondeVieCfg = () => {
    let c = {};
    try { c = JSON.parse(localStorage.getItem('elg_seconde_vie_cfg') || '{}') || {}; } catch { c = {}; }
    const r = { reprise: Object.assign({}, SECONDE_VIE_DEFAUT.reprise, (c && c.reprise) || {}),
      secondeMain: Object.assign({}, SECONDE_VIE_DEFAUT.secondeMain, (c && c.secondeMain) || {}) };
    r.reprise.actif = r.reprise.actif === true;
    r.reprise.pctMax = Math.min(50, Math.max(1, parseInt(r.reprise.pctMax, 10) || 15));
    r.secondeMain.actif = r.secondeMain.actif === true;
    return r;
  };
const getReturnRefDate = (order) => {
    if (!order) return new Date().toISOString();
    if (order.deliveredAt) return order.deliveredAt;
    const inv = order.invoiceId ? getInvoiceById(order.invoiceId) : null;
    return inv?.issuedAt || order.createdAt;
  };
const RETURN_ARCHIVE_DAYS = 45;
const _RETURN_TERMINAL = ['refunded','completed','rejected'];
const _getReturnRequestsRaw = () => { try { return JSON.parse(localStorage.getItem('elg_return_requests')||'[]'); } catch { return []; } };
const getReturnArchive = () => { try { return JSON.parse(localStorage.getItem('elg_return_requests_archive')||'[]'); } catch { return []; } };
const sweepReturnArchive = () => {
    const active = _getReturnRequestsRaw();
    const cutoff = Date.now() - RETURN_ARCHIVE_DAYS*86400000;
    const toArchive = active.filter(r => (_RETURN_TERMINAL.includes(r.status) || r.autoRejectedExpired) && new Date(r.processedAt||r.updatedAt||r.createdAt).getTime() < cutoff);
    if (!toArchive.length) return;
    const nowIso = new Date().toISOString();
    const stamped = toArchive.map(r => ({ ...r, archivedAt: r.archivedAt || nowIso }));
    const stillActive = active.filter(r => !toArchive.includes(r));
    const archive = getReturnArchive();
    // Listes privées : l'archivage ne s'exécute que dans le panneau admin (donc
    // après le rechargement personnel) ; syncPrivateList pousse alors en bloc,
    // ce qui est nécessaire ici puisqu'on RETIRE des entrées de la liste active.
    TursoDB.syncPrivateList('elg_return_requests', 'return_reqs', stillActive);
    TursoDB.syncPrivateList('elg_return_requests_archive', 'return_reqs_archive', [...archive, ...stamped]);
  };
const ORDER_ARCHIVE_DAYS = 45;
const _DAY_MS = 24 * 60 * 60 * 1000;
const _orderDeliveredMs = (o) => {
    const raw = o.deliveredAt || o.updatedAt || o.createdAt;
    if (!raw) return null;
    const t = new Date(raw.length === 10 ? raw + 'T12:00:00' : raw).getTime();
    return isNaN(t) ? null : t;
  };
const _shouldArchiveOrder = (o, now) => {
    if (o.archived || o.status !== 'delivered') return false;
    // Réactivée récemment (ex. remboursement depuis l'archive) : on respecte le
    // délai de grâce avant de ré-archiver.
    const hold = o.archiveHoldUntil ? new Date(o.archiveHoldUntil).getTime() : null;
    if (hold) return now >= hold;
    const d = _orderDeliveredMs(o);
    return d != null && (now - d) >= ORDER_ARCHIVE_DAYS * _DAY_MS;
  };
const archiveOrder = (id) => {
    const o = getOrderById(id);
    if (!o || o.archived) return;
    const now = new Date().toISOString();
    updateOrder(id, { archived: true, archivedAt: now });
    if (o.invoiceId) { const inv = getInvoiceById(o.invoiceId); if (inv && !inv.archived) updateInvoice(o.invoiceId, { archived: true, archivedAt: now }); }
    getRefundsByOrder(id).forEach(r => { if (!r.archived) updateRefund(r.id, { archived: true, archivedAt: now }); });
  };
const reactivateOrder = (id) => {
    const o = getOrderById(id);
    if (!o) return;
    const holdUntil = new Date(Date.now() + ORDER_ARCHIVE_DAYS * _DAY_MS).toISOString();
    updateOrder(id, { archived: false, archivedAt: null, archiveHoldUntil: holdUntil });
    if (o.invoiceId) { const inv = getInvoiceById(o.invoiceId); if (inv?.archived) updateInvoice(o.invoiceId, { archived: false, archivedAt: null }); }
    getRefundsByOrder(id).forEach(r => { if (r.archived) updateRefund(r.id, { archived: false, archivedAt: null }); });
  };
const sweepOrdersArchive = () => {
    const now = Date.now();
    let count = 0;
    getOrders().forEach(o => { if (_shouldArchiveOrder(o, now)) { archiveOrder(o.id); count++; } });
    return count;
  };
const getArchivedOrders   = () => getOrders().filter(o => o.archived);
const getArchivedInvoices = () => getInvoices().filter(i => i.archived);
const getArchivedRefunds  = () => getRefunds().filter(r => r.archived);
const _INV_META_DEFAULTS = () => ({
    sizes: ['XS','S','M','L','XL','XXL','32','34','36','38','40','42','44','TU'],
    genres: [
      { key: 'femme', label: 'Femme', labelEN: 'Women' },
      { key: 'homme', label: 'Homme', labelEN: 'Men' },
      { key: 'enfants', label: 'Enfants', labelEN: 'Kids' },
      { key: 'unisexe', label: 'Unisexe', labelEN: 'Unisex' }
    ],
    ageGroups: [
      { key: 'adulte', label: 'Adulte', labelEN: 'Adult' },
      { key: 'juniors', label: 'Juniors (13-17)', labelEN: 'Juniors (13-17)' },
      { key: 'enfant', label: 'Enfant (3-12)', labelEN: 'Child (3-12)' },
      { key: 'bebe', label: 'Bébé (0-2)', labelEN: 'Baby (0-2)' }
    ],
    styles: [
      { key: 'casual', label: 'Casual', labelEN: 'Casual' },
      { key: 'elegant', label: 'Élégant', labelEN: 'Elegant' },
      { key: 'business', label: 'Business', labelEN: 'Business' },
      { key: 'soiree', label: 'Soirée', labelEN: 'Evening' },
      { key: 'boheme', label: 'Bohème', labelEN: 'Boho' },
      { key: 'sport', label: 'Sport & Active', labelEN: 'Sport & Active' }
    ],
    customColors: {},
    // Code court par couleur (nom minuscule → code, ex. "rouge" → "R") pour les
    // SKU de variante (voir colorCode/variantSku). Vide par défaut : un code est
    // dérivé automatiquement du nom tant qu'aucun n'est défini dans l'éditeur.
    colorCodes: {},
    // Étiquettes produit personnalisées : { key, label (FR), labelEN (EN), color }
    labels: [],
    // Seuil d'alerte de stock par défaut, en unités PAR VARIANTE. Dernier recours :
    // un produit sans seuil et une variante sans exception retombent ici. C'était
    // un 10 écrit en dur dans huit endroits, le même pour une robe et pour un
    // foulard (voir lowStockThreshold).
    lowStockDefault: 10,
    // ── PLAFOND D'URGENCE EN BOUTIQUE ──────────────────────────────────────
    // Le seuil de RÉACHAT et le message « faites vite » ne poursuivent pas le
    // même but : le premier sert à commander (il peut valoir 12 pour un article
    // acheté par la douzaine), le second à dire à une cliente qu'elle risque de
    // manquer la pièce. « Plus que 12 en stock, faites vite » ne presse personne
    // et abîme la confiance. La boutique n'affiche donc l'urgence qu'à partir de
    // ce nombre — le plus PETIT des deux l'emporte (voir showUrgency).
    lowStockShow: 5,
    // ── LIMITE D'ACHAT PAR COMMANDE ────────────────────────────────────────
    // Nombre maximal d'unités d'une MÊME VARIANTE dans une commande, même si
    // le stock est plus grand. C'était un 10 écrit en dur dans cinq endroits
    // de la boutique (fiche produit + panier) — avec 12 en stock, le client ne
    // pouvait pas en prendre plus de 10 et rien ne l'expliquait (2026-08-08).
    // Volontairement CONSERVÉE (elle évite de révéler le stock exact), mais
    // réglable : Inventaire → Attributs produits → Réachat.
    buyMax: 10,
    // Ventes minimales avant qu'un article puisse porter la flamme « en feu ».
    // Le classement seul ne suffit pas : dans une boutique qui démarre, le
    // premier tiers des articles vendus, c'est parfois un article à une vente.
    hotMinSales: 3,
    // Reprises déjà effectuées, pour qu'elles ne rejouent jamais : { clé: true }.
    // Une reprise qui se rejoue, c'est un renommage silencieux de plus.
    migr: {}
  });
let _imBrut = undefined, _imLu = null;
const _invMetaLue = () => {
    let r = null;
    try { r = localStorage.getItem('elg_inv_meta'); } catch (e) { r = null; }
    if (r === _imBrut && _imLu) return _imLu;
    _imBrut = r; _imLu = _invMetaDecoder(r);
    return _imLu;
  };
const _invMetaDecoder = (r) => {
    try {
      const d = _INV_META_DEFAULTS();
      if (!r) return d;
      const m = JSON.parse(r);
      return {
        sizes: Array.isArray(m.sizes) ? m.sizes : d.sizes, sizeGroups: Array.isArray(m.sizeGroups) ? m.sizeGroups : [],
        genres: Array.isArray(m.genres) ? m.genres : d.genres,
        ageGroups: Array.isArray(m.ageGroups) ? m.ageGroups : d.ageGroups,
        styles: Array.isArray(m.styles) ? m.styles : d.styles,
        customColors: (m.customColors && typeof m.customColors === 'object') ? m.customColors : {},
        colorCodes: (m.colorCodes && typeof m.colorCodes === 'object') ? m.colorCodes : {},
        labels: Array.isArray(m.labels) ? m.labels : (d.labels || []),
        // ⚠ TOUT CHAMP ABSENT DE CETTE LISTE EST PERDU au premier enregistrement :
        // getInvMeta recopie champ par champ, l'écran de réglages réenregistre ce
        // qu'il a lu. Un `lowStockDefault` oublié ici serait revenu à 10 tout seul,
        // sans erreur nulle part.
        lowStockDefault: (Number(m.lowStockDefault) >= 0 ? Number(m.lowStockDefault) : d.lowStockDefault),
        lowStockShow: (Number(m.lowStockShow) >= 0 ? Number(m.lowStockShow) : d.lowStockShow),
        buyMax: (Number(m.buyMax) >= 1 ? Math.floor(Number(m.buyMax)) : d.buyMax),
        hotMinSales: (Number(m.hotMinSales) >= 0 ? Number(m.hotMinSales) : d.hotMinSales),
        migr: (m.migr && typeof m.migr === 'object') ? m.migr : {}
      };
    } catch { return _INV_META_DEFAULTS(); }
  };
const _colorKey = (name) => String(name || '').trim().toLowerCase();
const autoColorCode = (name) => {
    const s = String(name || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toUpperCase().replace(/[^A-Z0-9]/g, '');
    return s.slice(0, 2) || 'X';
  };
const colorCode = (name) => {
    const key = _colorKey(name);
    if (!key) return '';
    const map = _invMetaLue().colorCodes || {};
    const defined = map[key];
    const code = (defined && String(defined).trim()) ? String(defined).trim() : autoColorCode(name);
    return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  };
const variantSku = (product, size, color) => {
    const base = product && product.sku ? String(product.sku).trim() : '';
    if (!base) return null;
    const sz = String(size || '').toUpperCase().replace(/\s+/g, '');
    const cc = colorCode(color);
    return [base, sz, cc].filter(Boolean).join('-');
  };
const _num = (v) => { const n = Number(v); return Number.isFinite(n) ? n : null; };
const lowStockDefault = () => {
    const n = _num(_invMetaLue().lowStockDefault);
    return (n !== null && n >= 0) ? n : 10;
  };
const buyMax = () => {
    const n = _num(_invMetaLue().buyMax);
    return (n !== null && n >= 1) ? Math.floor(n) : 10;
  };
const lowStockThreshold = (product, key) => {
    const p = product || {};
    const perVar = (p.lowStockVar && typeof p.lowStockVar === 'object') ? _num(p.lowStockVar[key]) : null;
    if (perVar !== null && perVar >= 0) return perVar;
    const perProd = _num(p.lowStock);
    if (perProd !== null && perProd >= 0) return perProd;
    return lowStockDefault();
  };
const validStockKeys = (product) => {
    const p = product || {};
    const stock = p.stock || {};
    const valid = [];
    (p.sizes || []).forEach(s => (p.colors || []).forEach(c => valid.push(`${s}-${c}`)));
    if (!valid.length) return Object.keys(stock);   // ancien produit sans variantes
    return valid.filter(k => Object.prototype.hasOwnProperty.call(stock, k));
  };
const lowStockVariants = (product) => {
    const p = product || {};
    const stock = p.stock || {};
    return validStockKeys(p).map(k => {
      const qty = Number(stock[k]) || 0;
      const seuil = lowStockThreshold(p, k);
      const i = String(k).indexOf('-');
      return { key: k, size: i > 0 ? k.slice(0, i) : k, color: i > 0 ? k.slice(i + 1) : '',
               qty, seuil, rupture: qty === 0 };
    // ⚠ STRICTEMENT `<` depuis le 2026-08-03 (demande de l'utilisateur) : ATTEINDRE
    // le seuil n'est PAS « à commander » — on n'alerte qu'EN DESSOUS. Ex. seuil 10,
    // quantité 10 → OK ; quantité 9 → à commander. Bonus : « seuil 0 = ne jamais
    // alerter » devient exact (0 < 0 est faux). Les ruptures (qty 0) restent comptées
    // dès que le seuil est > 0 (0 < seuil). Avant : `<=` (alertait À six).
    }).filter(v => v.qty < v.seuil);
  };
let _hotCache = null;
const resetHotCache = () => { _hotCache = null; };
return Object.assign({}, env.db, { lowStockVariants, getSupplierById, sweepOrdersArchive, sweepReturnArchive, getArchivedOrders, getReturnArchive, getArchivedInvoices, getArchivedRefunds, getOrderById, reactivateOrder, updateOrder, getGaConfig, getPhoneConfig, getReturnRefDate, getReturnPolicyConfig, getInvoices, updateProductsLot, updateProduct, getCollections, variantSku, resetHotCache, getShippingConfig, getSecondeVieCfg, getUserById, createCollection, updateCollection, getCollections });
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
const getChains= ()=>{ try { return JSON.parse(localStorage.getItem(KEYS.chains))||[]; } catch { return []; } };
const _EMAIL_CTRL_KEY = 'elg_email_controls';
const getEmailControls = () => { try { return JSON.parse(localStorage.getItem(_EMAIL_CTRL_KEY)||'{}'); } catch { return {}; } };
const canSend = category => getEmailControls()[category] !== false;
const triggerNewCollection = (colId, colName) => {
    const activeChs = getChains().filter(c=>c.status==='active'&&c.trigger==='new_collection');
    if (!activeChs.length) return;
    // (2026-10-19, lot M) Inscriptions créées AU SERVEUR, sans doublon, sans réécrire la liste du poste.
    if (typeof TursoDB!=='undefined' && TursoDB.marketing) TursoDB.marketing('enroll_collection', { colId, colName }).then((r) => { if (!r.ok) _logEchec('enroll_collection')(r.error); });
  };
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
const bilingualHtml     = (fr, en)       => fr + _biDivider + en;
const bilingualHtmlLang = (fr, en, lang) => lang === 'en' ? en + _biDividerFR + fr : fr + _biDivider + en;
const bilingualSubject     = (fr, en)       => `${fr}  |  ${en}`;
const bilingualSubjectLang = (fr, en, lang) => lang === 'en' ? `${en}  |  ${fr}` : `${fr}  |  ${en}`;
const orderLangCtx = (order) => {
    if (order && order.userId && typeof DB !== 'undefined' && DB.getUserById) {
      const u = DB.getUserById(order.userId);
      return { single: true, lang: (u && u.preferredLang) || 'fr' };
    }
    return { single: false, lang: (order && order.browserLang) || 'fr' };
  };
const emailBodyFor    = (fr, en, ctx) => (ctx && ctx.single) ? ((ctx.lang === 'en') ? en : fr) : bilingualHtmlLang(fr, en, (ctx && ctx.lang) || 'fr');
const emailSubjectFor = (fr, en, ctx) => (ctx && ctx.single) ? ((ctx.lang === 'en') ? en : fr) : bilingualSubjectLang(fr, en, (ctx && ctx.lang) || 'fr');
function _tc(o) {
    return '<p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335;text-align:center">' + o.sur + '</p>'
      + '<h1 style="font-family:Georgia,serif;font-size:28px;line-height:1.25;color:#1C2541;margin:0 0 12px;text-align:center">' + o.titre + '</h1>'
      + '<p style="color:#4A4F5C;line-height:1.75;font-size:15px;margin:0 auto 24px;max-width:520px;text-align:center">' + o.intro + '</p>'
      + (o.milieu || '')
      + '<div style="text-align:center;margin:26px 0 18px"><a href="' + o.lien + '" style="background:' + (o.fond || '#1C2541') + ';color:#ffffff;padding:15px 38px;text-decoration:none;border-radius:999px;font-weight:600;font-size:15px;display:inline-block">' + o.bouton + '</a></div>'
      + (o.note ? '<p style="color:#6B7080;line-height:1.65;font-size:12.5px;margin:0 auto;max-width:520px;text-align:center">' + o.note + '</p>' : '');
  }
function _tcCode(code, sous) {
    return '<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 8px"><tr><td style="background-color:#1C2541;border-radius:12px;padding:16px 34px;font-family:Consolas,Menlo,monospace;font-size:24px;font-weight:700;letter-spacing:4px;color:#D9C7A3;text-align:center">' + code + '</td></tr></table>'
      + (sous ? '<p style="color:#6B7080;font-size:12.5px;margin:0 0 8px;text-align:center">' + sous + '</p>' : '');
  }
const _tcPanier = (total) => '{{panier}}<div style="border-top:1px solid #EFEAE4;padding-top:14px;margin:0 0 4px;text-align:right;font-size:15px;color:#1C2541">' + total + ' <strong>{{panierTotal}}</strong></div>';
const TPL = {
    // Les trois modèles de départ (2026-10-06) — le corps est rendu depuis leurs blocs à l'appel.
    editorial: { name:'Éditorial — photo et produits', subject:'Nos nouveautés sont arrivées', get body() { return _b2h(TPL_BLOCKS.editorial); } },
    lookbook:  { name:'Lookbook — trois tenues', subject:'Trois façons de la porter', get body() { return _b2h(TPL_BLOCKS.lookbook); } },
    eclair:    { name:'Offre éclair — rabais et pièces soldées', subject:'-25 % jusqu’à dimanche', get body() { return _b2h(TPL_BLOCKS.eclair); } },
    welcome: { name:'Bienvenue', subject:bilingualSubject(`Bienvenue chez ${_defBrand()}, {{firstName}}`, `Welcome to ${_defBrand()}, {{firstName}}`),
      body:bilingualHtml(_tc({ sur:'Bienvenue', titre:'Heureux de vous compter parmi nous', intro:`Vous découvrirez nos nouveautés et nos ventes privées en premier, une fois par semaine au plus. Pour commencer, voici ce qui vient d’arriver.`, bouton:'Découvrir les nouveautés', lien:'{{shopUrl}}', note:'Une question sur une taille ou une coupe ? Écrivez-nous : nous répondons personnellement.' }), _tc({ sur:'Welcome', titre:'We are glad to have you with us', intro:`You will discover our new arrivals and private sales first, once a week at most. To begin, here is what just arrived.`, bouton:'Discover the new arrivals', lien:'{{shopUrl}}', note:'A question about a size or a fit? Write to us: we answer personally.' })) },
    promo: { name:'Promotion et soldes', subject:bilingualSubject(`{{discountPercent}} % de rabais : {{promoTitle}}`, `{{discountPercent}}% off: {{promoTitle}}`),
      body:bilingualHtml(_tc({ sur:'Offre de la maison', titre:'{{promoTitle}}', intro:'{{promoDescription}}', milieu:_tcCode('{{promoCode}}', '{{discountPercent}} % de rabais · jusqu’au {{expiryDate}}'), bouton:'Profiter de l’offre', lien:'{{shopUrl}}', fond:'#9B2335', note:'Entrez le code dans le champ « Code promo » au paiement.' }), _tc({ sur:'A house offer', titre:'{{promoTitle}}', intro:'{{promoDescription}}', milieu:_tcCode('{{promoCode}}', '{{discountPercent}}% off · until {{expiryDate}}'), bouton:'Enjoy the offer', lien:'{{shopUrl}}', fond:'#9B2335', note:'Enter the code in the “Promo code” field at checkout.' })) },
    /* (2026-11-26, revue des courriels) Réécrit : plus de prix inventés (« Robes dès 89,99 $ »), plus d'émoji dans le
       sujet (il partait tel quel avec une campagne), la charte (bleu nuit, surtitre bordeaux, un seul bouton). */
    newcollection: { name:'Nouvelle collection', subject:bilingualSubject("{{collectionName}} : la nouvelle collection est arrivée", "{{collectionName}}: the new collection is here"),
      body:bilingualHtml(`<p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335;text-align:center">Nouvelle collection</p>
<h1 style="font-family:Georgia,serif;font-size:30px;line-height:1.2;color:#1C2541;margin:0 0 8px;text-align:center">{{collectionName}}</h1>
<p style="color:#4A4F5C;line-height:1.8;font-size:15px;margin:0 auto 26px;max-width:520px;text-align:center">{{collectionDescription}}</p>
<div style="text-align:center;margin:0 0 22px">
  <a href="{{shopUrl}}" style="background:#1C2541;color:#ffffff;padding:15px 38px;text-decoration:none;border-radius:999px;font-weight:600;font-size:15px;display:inline-block">Découvrir la collection</a>
</div>
<p style="color:#6B7080;line-height:1.7;font-size:12.5px;margin:0;text-align:center">Les premières pièces partent souvent vite : les tailles sont en quantités limitées.</p>`, `<p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#9B2335;text-align:center">New collection</p>
<h1 style="font-family:Georgia,serif;font-size:30px;line-height:1.2;color:#1C2541;margin:0 0 8px;text-align:center">{{collectionName}}</h1>
<p style="color:#4A4F5C;line-height:1.8;font-size:15px;margin:0 auto 26px;max-width:520px;text-align:center">{{collectionDescription}}</p>
<div style="text-align:center;margin:0 0 22px">
  <a href="{{shopUrl}}" style="background:#1C2541;color:#ffffff;padding:15px 38px;text-decoration:none;border-radius:999px;font-weight:600;font-size:15px;display:inline-block">Discover the collection</a>
</div>
<p style="color:#6B7080;line-height:1.7;font-size:12.5px;margin:0;text-align:center">The first pieces often go quickly: sizes are available in limited quantities.</p>`) },
    promoCode: { name:'Code promo personnel', subject:bilingualSubject(`{{firstName}}, {{discountPercent}} % rien que pour vous`, `{{firstName}}, {{discountPercent}}% just for you`),
      body:bilingualHtml(_tc({ sur:'Rien que pour vous', titre:'{{discountPercent}} % sur votre prochaine commande', intro:'Un code à votre nom, pour vous faire plaisir. Il vaut sur toute la boutique, sauf mention contraire sur la fiche.', milieu:_tcCode('{{promoCode}}', 'Jusqu’au {{expiryDate}} · une commande'), bouton:'Utiliser mon code', lien:'{{shopUrl}}', fond:'#9B2335' }), _tc({ sur:'Just for you', titre:'{{discountPercent}}% off your next order', intro:'A code in your name, to treat yourself. It applies across the shop, unless a product page says otherwise.', milieu:_tcCode('{{promoCode}}', 'Until {{expiryDate}} · one order'), bouton:'Use my code', lien:'{{shopUrl}}', fond:'#9B2335' })) },
    cartSeq1: { name:'Panier 1/3 — Votre sélection vous attend (1 h)', subject:bilingualSubject(`{{firstName}}, votre sélection vous attend`, `{{firstName}}, your selection is waiting`),
      body:bilingualHtml(_tc({ sur:'Votre panier', titre:'Vous avez laissé quelque chose de beau', intro:'Votre sélection est là où vous l’avez laissée. Il ne reste qu’à la finaliser.', milieu:_tcPanier('Total :'), bouton:'Retrouver mon panier', lien:'{{lienPanier}}', note:'Une hésitation sur une taille ? Écrivez-nous : nous vous répondons personnellement.' }), _tc({ sur:'Your cart', titre:'You left something beautiful behind', intro:'Your selection is right where you left it. All that is left is to complete it.', milieu:_tcPanier('Total:'), bouton:'Back to my cart', lien:'{{lienPanier}}', note:'Unsure about a size? Write to us: we answer personally.' })) },
    cartSeq2: { name:'Panier 2/3 — Ce qu’on en dit (24 h)', subject:bilingualSubject(`« {{premierProduit}} » vous attend toujours`, `“{{premierProduit}}” is still waiting for you`),
      body:bilingualHtml(_tc({ sur:'Votre sélection', titre:'Ce qu’on en dit', intro:'Pour vous aider à vous décider, voici votre sélection et ce que d’autres en ont pensé.', milieu:'{{panier}}{{avisClients}}', bouton:'Finaliser ma commande', lien:'{{lienPanier}}' }), _tc({ sur:'Your selection', titre:'What others say', intro:'To help you decide, here is your selection and what others thought of it.', milieu:'{{panier}}{{avisClients}}', bouton:'Complete my order', lien:'{{lienPanier}}' })) },
    cartSeq3: { name:'Panier 3/3 — Un coup de pouce, 10 % (72 h)', subject:bilingualSubject(`{{firstName}}, 10 % pour finaliser votre panier`, `{{firstName}}, 10% to complete your cart`),
      body:bilingualHtml(_tc({ sur:'Un coup de pouce', titre:'10 % pour finaliser votre sélection', intro:'Votre sélection vous attend encore. Pour vous décider, voici un code valable sur cette commande.', milieu:'{{panier}}' + _tcCode('{{codeRelance}}', 'À saisir au paiement · une commande'), bouton:'Utiliser mon code', lien:'{{lienPanier}}', fond:'#9B2335' }), _tc({ sur:'A little nudge', titre:'10% to complete your selection', intro:'Your selection is still waiting. To help you decide, here is a code for this order.', milieu:'{{panier}}' + _tcCode('{{codeRelance}}', 'Enter it at checkout · one order'), bouton:'Use my code', lien:'{{lienPanier}}', fond:'#9B2335' })) },
    cartReminder: { name:'Panier — Rappel doux', subject:bilingualSubject(`{{firstName}}, vous avez oublié quelque chose`, `{{firstName}}, you left something behind`),
      body:bilingualHtml(_tc({ sur:'Votre panier', titre:'Votre sélection vous attend', intro:'Vous avez laissé {{panierNb}} pièce(s) dans votre panier. Elles n’attendent que vous.', milieu:_tcPanier('Total :'), bouton:'Reprendre ma commande', lien:'{{lienPanier}}', note:'Retours simples depuis votre compte · Nous répondons à vos questions' }), _tc({ sur:'Your cart', titre:'Your selection is waiting', intro:'You left {{panierNb}} piece(s) in your cart. They are waiting just for you.', milieu:_tcPanier('Total:'), bouton:'Resume my order', lien:'{{lienPanier}}', note:'Easy returns from your account · We answer your questions' })) },
    cartScarcity: { name:'Panier — Pièces en quantités limitées', subject:bilingualSubject(`« {{premierProduit}} » est toujours dans votre panier`, `“{{premierProduit}}” is still in your cart`),
      body:bilingualHtml(_tc({ sur:'Quantités limitées', titre:'Elle est toujours là, pour l’instant', intro:'Nos pièces sont produites en petites séries : une taille peut partir sans prévenir. Votre sélection, elle, vous attend.', milieu:'{{panier}}', bouton:'Finaliser ma commande', lien:'{{lienPanier}}' }), _tc({ sur:'Limited quantities', titre:'Still here, for now', intro:'Our pieces are made in small runs: a size can go without warning. Your selection is still waiting for you.', milieu:'{{panier}}', bouton:'Complete my order', lien:'{{lienPanier}}' })) },
    cartHelp: { name:'Panier — Une hésitation ?', subject:bilingualSubject(`Une hésitation sur la taille, {{firstName}} ?`, `Unsure about the size, {{firstName}}?`),
      body:bilingualHtml(_tc({ sur:'Nous sommes là', titre:'Trouvons la bonne taille ensemble', intro:'Notre guide des tailles donne les mesures de chaque pièce. Et si un doute reste, écrivez-nous : nous vous répondons personnellement.', milieu:'{{panier}}<p style="text-align:center;margin:8px 0 0"><a href="https://www.sandriza.com/#tailles" style="color:#1C2541;font-weight:600;text-decoration:underline">Voir le guide des tailles</a></p>', bouton:'Retrouver mon panier', lien:'{{lienPanier}}', note:'Un retour reste simple depuis votre compte, si la taille ne convient pas.' }), _tc({ sur:'We are here', titre:'Let us find the right size together', intro:'Our size guide gives the measurements of every piece. And if a doubt remains, write to us: we answer personally.', milieu:'{{panier}}<p style="text-align:center;margin:8px 0 0"><a href="https://www.sandriza.com/#tailles" style="color:#1C2541;font-weight:600;text-decoration:underline">See the size guide</a></p>', bouton:'Back to my cart', lien:'{{lienPanier}}', note:'A return stays simple from your account, if the size is not right.' })) },
    cartLast: { name:'Panier — Dernier rappel', subject:bilingualSubject(`Un dernier mot sur votre sélection, {{firstName}}`, `One last word about your selection, {{firstName}}`),
      body:bilingualHtml(_tc({ sur:'Dernier rappel', titre:'Votre sélection vous attend encore', intro:'C’est notre dernier rappel : nous ne vous écrirons plus à propos de ce panier. Vos pièces restent disponibles tant que le stock le permet.', milieu:_tcPanier('Total :'), bouton:'Finaliser ma commande', lien:'{{lienPanier}}' }), _tc({ sur:'Last reminder', titre:'Your selection is still waiting', intro:'This is our last reminder: we will not write to you about this cart again. Your pieces remain available while stock lasts.', milieu:_tcPanier('Total:'), bouton:'Complete my order', lien:'{{lienPanier}}' })) }
  };
const TPL_BLOCKS = {
    /* Les trois modèles de départ choisis le 2026-10-06 (A Éditorial, B Lookbook, C Offre
       éclair). Leurs blocs « produits » partent vides : on y choisit les pièces. */
    editorial:[
      {type:'image', url:'', lien:'{{shopUrl}}', alt:'Nouvelle collection'},
      {type:'heading', text:'L’automne, en douceur', size:'h1', align:'center', color:'#1C2541'},
      {type:'text', content:'Lainages, tons terre et coupes fluides : nos nouveautés sont arrivées.', align:'center'},
      {type:'produits', titre:'', refs:'', colonnes:'2'},
      {type:'button', text:'Découvrir la collection', url:'{{shopUrl}}', bgColor:'#1C2541', textColor:'#ffffff', align:'center'}
    ],
    lookbook:[
      {type:'heading', text:'Trois façons de la porter', size:'h1', align:'center', color:'#1C2541'},
      {type:'text', content:'Au bureau, le week-end, le soir : une pièce, trois tenues.', align:'center'},
      {type:'produits', titre:'', refs:'', colonnes:'3'},
      {type:'button', text:'Voir les looks', url:'{{shopUrl}}', bgColor:'#1C2541', textColor:'#ffffff', align:'center'}
    ],
    eclair:[
      {type:'discountHero', subtitle:'Jusqu’à dimanche', percent:'25', label2:'sur la collection'},
      {type:'codeBox', label:'Votre code', code:'{{promoCode}}', note:'Valable jusqu’au {{expiryDate}}'},
      {type:'produits', titre:'Les pièces en solde', refs:'', colonnes:'3'},
      {type:'button', text:'J’en profite', url:'{{shopUrl}}', bgColor:'#9B2335', textColor:'#ffffff', align:'center'}
    ],
    welcome:[
      {type:'heading', text:'Bienvenue, {{firstName}} !', size:'h1', align:'center', color:'#111111'},
      {type:'text', content:`Nous sommes ravies de vous accueillir dans la communauté ${_defBrand()}. Vous recevrez en avant-première nos nouvelles collections, offres exclusives et conseils style.`, align:'left'},
      /* ⚠ PAS DE PICTOGRAMME PAR DÉFAUT : il partirait EN COULEUR dans le
         courriel, et aucun filtre CSS ne s'y applique (voir la note de la
         3.52.0). Le champ existe encore — qui en veut un le met — mais on ne
         l'impose plus. */
      {type:'highlightBox', icon:'', title:'Votre cadeau de bienvenue', desc:'10% de réduction sur votre première commande', code:'BIENVENUE10'},
      {type:'button', text:'Découvrir la collection →', url:'{{shopUrl}}', bgColor:'#C49A6C', textColor:'#ffffff', align:'center'}
    ],
    promo:[
      {type:'discountHero', subtitle:'Offre limitée', percent:'{{discountPercent}}', label2:'de réduction'},
      {type:'heading', text:'{{promoTitle}}', size:'h2', align:'center', color:'#111111'},
      {type:'text', content:'{{promoDescription}}', align:'center'},
      {type:'codeBox', label:'Code promo :', code:'{{promoCode}}', note:"Valide jusqu'au {{expiryDate}}"},
      {type:'button', text:"Profiter de l'offre →", url:'{{shopUrl}}', bgColor:'#111111', textColor:'#ffffff', align:'center'}
    ],
    newcollection:[
      {type:'heading', text:'Nouvelle collection', size:'h1', align:'center', color:'#111111'},
      {type:'heading', text:'{{collectionName}}', size:'h2', align:'center', color:'#C49A6C'},
      {type:'text', content:'{{collectionDescription}}', align:'center'},
      {type:'button', text:'Voir la collection →', url:'{{shopUrl}}', bgColor:'#C49A6C', textColor:'#ffffff', align:'center'}
    ],
    promoCode:[
      {type:'heading', text:'Bonjour {{firstName}},', size:'h2', align:'left', color:'#111111'},
      {type:'text', content:'En tant que membre privilégiée, nous avons une offre spéciale pour vous :', align:'left'},
      {type:'codeBox', label:'Votre code exclusif', code:'{{promoCode}}', note:'Réduction de {{discountPercent}}% · Valide jusqu\'au {{expiryDate}}'},
      {type:'button', text:'Utiliser mon code →', url:'{{shopUrl}}', bgColor:'#111111', textColor:'#ffffff', align:'center'}
    ]
  };
const _produitsDuBloc = (refs) => {
    const liste = String(refs || '').split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);
    let tous = []; try { tous = (typeof DB !== 'undefined' && DB.getProducts) ? DB.getProducts() : []; } catch (e) { tous = []; }
    return liste.map((r) => tous.find((p) => p && (String(p.ref || '') === r || String(p.id || '') === r))).filter(Boolean);
  };
const _blocProduits = (b) => {
    const prods = _produitsDuBloc(b.refs);
    if (!prods.length) return '';
    const cols = String(b.colonnes) === '3' ? 3 : 2;
    const base = siteUrl();
    const m = (n) => (Math.round((+n || 0) * 100) / 100).toFixed(2).replace('.', ',') + ' $';
    const cellule = (p) => {
      const lien = base + '#product?id=' + encodeURIComponent(p.ref || p.id);
      const img = String(p.image || '').replace(/^http:/i, 'https:');
      const solde = +p.salePrice > 0 && +p.salePrice < +p.price;
      return `<td width="${Math.floor(100 / cols)}%" style="padding:0 6px 14px;vertical-align:top;text-align:center">`
        + (/^https:\/\//.test(img) ? `<a href="${_envE(lien)}" style="text-decoration:none"><img src="${_envE(img)}" width="${cols === 3 ? 170 : 260}" alt="${_envE(p.name)}" style="display:block;width:100%;height:auto;border:0;border-radius:8px"></a>` : '')
        + `<a href="${_envE(lien)}" style="text-decoration:none"><div style="font-family:Georgia,serif;font-size:15px;color:#1C2541;margin-top:8px">${_envE(p.name)}</div></a>`
        + `<div style="font-size:14px;margin-top:2px">${solde ? `<strong style="color:#9B2335">${m(p.salePrice)}</strong> <s style="color:#6B7080">${m(p.price)}</s>` : `<span style="color:#1C2541">${m(p.price)}</span>`}</div></td>`;
    };
    let lignes = '';
    for (let i = 0; i < prods.length; i += cols) {
      const morceau = prods.slice(i, i + cols);
      while (morceau.length < cols) morceau.push(null);
      lignes += '<tr>' + morceau.map((p) => p ? cellule(p) : `<td width="${Math.floor(100 / cols)}%"></td>`).join('') + '</tr>';
    }
    return (b.titre ? `<p style="font-family:Georgia,serif;font-size:18px;color:#1C2541;text-align:center;margin:8px 0 12px">${_envE(b.titre)}</p>` : '')
      + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;margin:0 0 12px">${lignes}</table>`;
  };
const _b2h = blocks => (blocks||[]).map(_b2hOne).join('\n');
const _b2hOne = b => {
    const al = a => `text-align:${a||'left'}`;
    switch(b.type){
      case 'heading':{
        const fs=b.size==='h1'?'28px':'20px', fw=b.size==='h1'?'700':'600';
        return `<${b.size||'h2'} style="font-family:Georgia,'Times New Roman',serif;font-size:${fs};font-weight:${fw};color:${b.color||'#111111'};margin:0 0 16px;${al(b.align)}">${b.text||''}</${b.size||'h2'}>`;
      }
      case 'text': return `<p style="color:#555555;line-height:1.8;font-size:15px;margin:0 0 20px;${al(b.align)}">${(b.content||'').replace(/\n/g,'<br>')}</p>`;
      case 'button': return `<div style="text-align:${b.align||'center'};margin:24px 0"><a href="${b.url||'{{shopUrl}}'}" style="background:${b.bgColor||'#C49A6C'};color:${b.textColor||'#ffffff'};padding:14px 36px;text-decoration:none;border-radius:4px;font-weight:600;font-size:15px;display:inline-block">${b.text||'Cliquer'}</a></div>`;
      case 'divider': return `<hr style="border:none;border-top:1px solid #e5e0d8;margin:1.5rem 0">`;
      case 'image': {
        const u = String(b.url || '').trim();
        if (!/^https:\/\//i.test(u)) return '';
        const img = `<img src="${_envE(u)}" width="520" alt="${_envE(b.alt || '')}" style="display:block;width:100%;max-width:520px;height:auto;border:0;border-radius:8px;margin:0 auto">`;
        return `<div style="margin:0 0 20px">${b.lien ? `<a href="${_envE(b.lien)}" style="text-decoration:none">${img}</a>` : img}</div>`;
      }
      case 'produits': return _blocProduits(b);
      case 'spacer':  return `<div style="height:${b.height||24}px"></div>`;
      case 'codeBox': return `<div style="text-align:center;padding:24px 16px;background:#F8F6F3;border-radius:8px;margin:20px 0">
  <p style="font-size:13px;color:#686868;margin:0 0 12px;text-transform:uppercase;letter-spacing:2px">${b.label||'Code promo'}</p>
  <div style="background:#fff;border:2px dashed #C49A6C;font-size:24px;font-weight:700;letter-spacing:4px;padding:12px 32px;display:inline-block;border-radius:4px;color:#111">${b.code||'{{promoCode}}'}</div>
  ${b.note?`<p style="font-size:12px;color:#686868;margin:8px 0 0">${b.note}</p>`:''}
</div>`;
      case 'discountHero': return `<div style="text-align:center;background-color:#1C2541;background-image:linear-gradient(135deg,#1C2541,#2A365C);padding:32px;border-radius:8px;margin:0 0 24px">
  <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#D9C7A3;background-color:#1C2541;margin-bottom:8px">${b.subtitle||'Offre limitée'}</div>
  <div style="font-family:Georgia,serif;font-size:64px;font-weight:700;color:#D9C7A3;background-color:#1C2541;line-height:1">${b.percent||'{{discountPercent}}'}%</div>
  <div style="font-size:18px;color:#fff;letter-spacing:1px">${b.label2||'de réduction'}</div>
</div>`;
      case 'highlightBox': return `<div style="background:#F8F6F3;border-radius:8px;padding:28px;margin:20px 0;text-align:center">
  ${b.icon ? `<div style="font-size:40px;margin-bottom:12px">${b.icon}</div>` : ''}
  <h2 style="font-family:Georgia,serif;font-size:20px;color:#111;margin:0 0 8px">${b.title||''}</h2>
  <p style="color:#555;font-size:14px;margin:0${b.code?' 0 16px':''}">${b.desc||''}</p>
  ${b.code?`<div style="background:#111;color:#C49A6C;font-size:22px;font-weight:700;letter-spacing:4px;padding:12px 32px;display:inline-block;border-radius:4px">${b.code}</div>`:''}
</div>`;
      case 'rawHtml': return b.content||'';
      default: return '';
    }
  };
return { triggerNewCollection, TPL, _wrap, apiSend, canSend, emailBodyFor, emailSubjectFor, fromTransactionnel, getCfg, orderLangCtx, siteUrl };
})();
const SecondeVie = (() => {
const _peut = (d) => (typeof Staff !== 'undefined' && Staff.can) ? !!Staff.can(d) : false;
const _reprises = () => {
    try { const l = JSON.parse(localStorage.getItem('elg_reprises') || '[]'); return Array.isArray(l) ? l.filter((r) => r && r.id) : []; }
    catch (e) { return []; }
  };
const _local = (l) => { try { TursoDB.setLocalOnly('elg_reprises', JSON.stringify(l)); } catch (e) {} };
const donnees = (filtre) => {
    const f = ['ouvertes', 'demandee', 'acceptee', 'creditee', 'refusee', 'toutes'].indexOf(String(filtre)) >= 0 ? String(filtre) : 'ouvertes';
    const l = _reprises();
    const garde = (r) => f === 'toutes' || (f === 'ouvertes' ? (r.statut === 'demandee' || r.statut === 'acceptee') : r.statut === f);
    let prods = {}; try { (DB.getProducts() || []).forEach((p) => { prods[p.id] = p; }); } catch (e) { prods = {}; }
    const cfg = DB.getSecondeVieCfg();
    return {
      ok: true, filtre: f, cfg,
      enAttente: l.filter((r) => r.statut === 'demandee').length,
      peutTraiter: _peut('returns-mgmt:edit') || _peut('refunds:add'),
      peutRegler: _peut('config-shipping:edit'),
      reprises: l.filter(garde).sort((a, b) => String(b.creeLe || '').localeCompare(String(a.creeLe || ''))).map((r) => ({
        id: r.id, statut: r.statut, client: r.client || '', commande: r.orderNumber || r.orderId || '', nom: r.nom || '',
        taille: r.size || '', couleur: r.color || '', etat: r.etat || '', note: r.note || '',
        base: Number(r.base) || 0, pctMax: Number(r.pctMax) || 0, offreMax: Number(r.offreMax) || 0, offre: r.offre == null ? null : Number(r.offre),
        motif: r.motif || '', creditNumber: r.creditNumber || '', creeLe: r.creeLe || '',
        image: (prods[r.productId] && /^https:\/\//.test(prods[r.productId].image || '')) ? prods[r.productId].image : '',
      })),
    };
  };
const traiter = async (id, action, montant, motif) => {
    if (!(_peut('returns-mgmt:edit') || _peut('refunds:add'))) return { ok: false, motif: 'droit' };
    let r = null;
    try { r = await TursoDB.repriseTraiter({ id: String(id || ''), action: String(action || ''), montant: Number(montant) || 0, motif: String(motif || '').slice(0, 400) }); }
    catch (e) { return { ok: false, motif: String((e && e.message) || 'echec') }; }
    if (!r || !r.ok || !r.reprise) return { ok: false, motif: (r && r.error) || 'echec' };
    _local(_reprises().map((x) => (x.id === r.reprise.id ? Object.assign({}, x, r.reprise) : x)));
    return { ok: true, reprise: r.reprise, avis: r.avis === true };   // (8.30.0) le client a-t-il été avisé par courriel ?
  };
const reglagesEcrire = async (s) => {
    if (!_peut('config-shipping:edit')) return { ok: false, motif: 'lecture_seule' };
    const d = (s && typeof s === 'object') ? s : {};
    const t = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
    const avant = DB.getSecondeVieCfg();
    const rp = d.reprise || {}, sm = d.secondeMain || {};
    const cfg = {
      reprise: { actif: !!rp.actif, pctMax: Math.min(50, Math.max(1, parseInt(rp.pctMax, 10) || avant.reprise.pctMax)),
        conditions: t(rp.conditions, 600) || avant.reprise.conditions, conditionsEN: t(rp.conditionsEN, 600) || avant.reprise.conditionsEN },
      secondeMain: { actif: !!sm.actif, titre: t(sm.titre, 60) || avant.secondeMain.titre, titreEN: t(sm.titreEN, 60) || avant.secondeMain.titreEN,
        texte: t(sm.texte, 600) || avant.secondeMain.texte, texteEN: t(sm.texteEN, 600) || avant.secondeMain.texteEN },
    };
    let pris = false;
    try { pris = await TursoDB.ecrireConfig('elg_seconde_vie_cfg', JSON.stringify(cfg)); } catch (e) { pris = false; }
    if (!pris) return { ok: false, motif: 'nuage' };
    return Object.assign(donnees('ouvertes'), { ok: true });
  };
return { donnees, traiter, reglagesEcrire };
})();
const Promo = (() => {
const KEYS = { promos:'elg_promos', coupons:'elg_coupons', giftcards:'elg_giftcards' };
const getPromos   = () => { try { return JSON.parse(localStorage.getItem(KEYS.promos))||[]; } catch { return []; } };
return { getPromos };
})();
const Expenses = (() => {
const LS = 'elg_expenses';
const _get = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch { return []; } };
const getExpenses       = () => _get();
return { getExpenses };
})();
const Cart = (() => {
const _addrSuggestCoeur = async (q) => {
    q = String(q || '').trim();
    if (q.length < 3) return { ok: true, suggestions: [] };
    let intl = false;
    try { intl = !!DB.getShippingConfig().international; } catch {}
    const out = [];
    try {
      const mbToken = (localStorage.getItem('elg_mapbox_token') || '').trim();
      if (mbToken) {
        const cc = intl ? '' : '&country=ca';
        const mbUrl = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(q)}.json?autocomplete=true&types=address&limit=6&language=fr${cc}&access_token=${encodeURIComponent(mbToken)}`;
        const d = await (await fetch(mbUrl)).json();
        (Array.isArray(d.features) ? d.features : []).forEach(f => {
          const num = f.address || '', road = f.text || '';
          const rue = ((num ? num + ' ' : '') + road) || (f.place_name || '').split(',')[0];
          let ville = '';
          (f.context || []).forEach(c => { if ((c.id || '').indexOf('place') === 0) ville = c.text || ''; });
          out.push({ rue, ville, label: f.place_name || rue });
        });
        if (out.length) return { ok: true, suggestions: out, source: 'mapbox' };
      }
    } catch (e) {}
    try {
      const ccParam = intl ? '' : '&countrycodes=ca';
      const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1${ccParam}&limit=6&q=${encodeURIComponent(q)}`;
      const data = await (await fetch(url, { headers: { 'Accept-Language': 'fr,en' } })).json();
      (data || []).forEach(r => {
        const a = r.address || {};
        const road = a.road || a.pedestrian || a.footway || a.residential || a.quarter || a.street || '';
        const rue = [a.house_number, road].filter(Boolean).join(' ') || String(r.display_name || '').split(',')[0];
        const ville = a.city || a.town || a.village || a.municipality || a.county || '';
        out.push({ rue, ville, label: r.display_name || rue });
      });
    } catch (e) {}
    return { ok: true, suggestions: out, source: 'nominatim' };
  };
return { _addrSuggestCoeur };
})();
const Assistante = (() => {
const JOUR = 86400000;
const R2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const _l = (f) => { try { const v = f(); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
const _t = (s) => Date.parse(s || '') || 0;
const _pad = (n) => (n < 10 ? '0' : '') + n;
const _iso = (t) => { const d = new Date(t); return d.getFullYear() + '-' + _pad(d.getMonth() + 1) + '-' + _pad(d.getDate()); };
const _droit = () => (typeof Staff === 'undefined' || !Staff.can) ? true : !!(Staff.can('dashboard') || Staff.can('orders') || Staff.can('inventory'));
const CIBLES = {
    inventaire: ['Inventaire', 'inventaire'], commandes: ['Commandes', 'commandes'], produits: ['Produits', 'produits'],
    clients: ['Clients', 'clients'], prevision: ['Prévision des ventes', 'prevision'], demarque: ['Démarque intelligente', 'demarque'],
    reappro: ['Réapprovisionnement', 'reappro'], rentabilite: ['Rentabilité par produit', 'rentabilite'], tresorerie: ['Trésorerie', 'tresorerie'],
    relance: ['Relance des clients endormis', 'relance'], objectifs: ['Objectifs et défis', 'objectifs'], retours: ['Retours', 'retours'],
    promotions: ['Offres et annonces', 'promotions'], depenses: ['Dépenses', 'depenses'], tableau: ['Tableau de bord', 'tableau'],
    traitements: ['Traitements d’image', 'fal-suivi'],
  };
const instantane = () => {
    const maintenant = Date.now();
    const d0 = new Date(); d0.setHours(0, 0, 0, 0);
    const debutJour = d0.getTime(), debutMois = new Date(d0.getFullYear(), d0.getMonth(), 1).getTime(), debutAn = new Date(d0.getFullYear(), 0, 1).getTime();
    const cmds = _l(() => DB.getOrders()).filter((o) => o && !o.essai);
    const valides = cmds.filter((o) => o.status !== 'cancelled');
    const periode = (depuis, jusqua) => {
      const l = valides.filter((o) => { const t = _t(o.createdAt); return t >= depuis && t < (jusqua || Infinity); });
      const ca = l.reduce((s, o) => s + (Number(o.total) || 0), 0);
      return { commandes: l.length, ventes: R2(ca), panierMoyen: l.length ? R2(ca / l.length) : 0,
        comptoir: l.filter((o) => o.posSale).length, enLigne: l.filter((o) => !o.posSale).length };
    };
    const ventes = {
      aujourdhui: periode(debutJour), hier: periode(debutJour - JOUR, debutJour), septJours: periode(maintenant - 7 * JOUR),
      trenteJours: periode(maintenant - 30 * JOUR), moisEnCours: periode(debutMois), anneeEnCours: periode(debutAn),
      memeMoisAnDernier: periode(new Date(d0.getFullYear() - 1, d0.getMonth(), 1).getTime(), new Date(d0.getFullYear() - 1, d0.getMonth() + 1, 1).getTime()),
    };
    // Par produit : vendus 30 et 90 jours (et par taille sur 30 jours), dernière vente.
    const v30 = {}, v90 = {}, der = {}, t30 = {}, ca30 = {};
    valides.forEach((o) => {
      const t = _t(o.createdAt);
      (o.items || []).forEach((it) => {
        const id = String(it.productId || ''); if (!id) return;
        const q = parseInt(it.quantity, 10) || 0;
        if (!der[id] || t > der[id]) der[id] = t;
        if (t >= maintenant - 90 * JOUR) v90[id] = (v90[id] || 0) + q;
        if (t >= maintenant - 30 * JOUR) {
          v30[id] = (v30[id] || 0) + q; ca30[id] = (ca30[id] || 0) + q * (Number(it.price) || 0);
          const tl = String(it.size || ''); if (tl) { t30[id] = t30[id] || {}; t30[id][tl] = (t30[id][tl] || 0) + q; }
        }
      });
    });
    const prods = _l(() => DB.getProducts()).filter((p) => p && p.id && p.active !== false);
    const lignes = prods.map((p) => {
      const st = (p.stock && typeof p.stock === 'object') ? p.stock : {};
      const parTaille = {}; Object.keys(st).forEach((k) => { const tl = k.split('-')[0]; parTaille[tl] = (parTaille[tl] || 0) + Math.max(0, Number(st[k]) || 0); });
      const stock = Object.keys(parTaille).reduce((s, k) => s + parTaille[k], 0);
      return { nom: p.name || '', categorie: p.category || '', prix: R2(p.salePrice || p.price), stock,
        stockParTaille: Object.keys(parTaille).map((k) => k + ':' + parTaille[k]).join(' '),
        vendus30j: v30[p.id] || 0, ventes30j: R2(ca30[p.id] || 0), vendus90j: v90[p.id] || 0,
        taillesVendues30j: t30[p.id] ? Object.keys(t30[p.id]).map((k) => k + ':' + t30[p.id][k]).join(' ') : '',
        derniereVente: der[p.id] ? _iso(der[p.id]) : 'jamais' };
    }).sort((a, b) => (b.vendus30j - a.vendus30j) || (b.stock - a.stock)).slice(0, 80);
    const par = (k) => cmds.filter((o) => o.status === k).length;
    let retoursAttente = 0;
    try { retoursAttente = JSON.parse(localStorage.getItem('elg_return_requests') || '[]').filter((r) => r && ['pending', 'approved', 'in_transit', 'received'].indexOf(r.status) >= 0).length; } catch (e) {}
    const users = _l(() => DB.getUsers ? DB.getUsers() : []).filter((u) => u && u.role === 'customer' && !u.deleted);
    const derniereCmd = {}; valides.forEach((o) => { const k = o.userId || ''; const t = _t(o.createdAt); if (k && (!derniereCmd[k] || t > derniereCmd[k])) derniereCmd[k] = t; });
    const clients = { total: users.length, nouveaux30j: users.filter((u) => _t(u.createdAt) >= maintenant - 30 * JOUR).length,
      acheteurs90j: Object.keys(derniereCmd).filter((k) => derniereCmd[k] >= maintenant - 90 * JOUR).length,
      endormis: Object.keys(derniereCmd).filter((k) => derniereCmd[k] < maintenant - 90 * JOUR).length };
    const promos = _l(() => (typeof Promo !== 'undefined' && Promo.getPromos) ? Promo.getPromos() : [])
      .filter((p) => p && p.active !== false && p.type !== 'announcement' && !(p.endDate && p.endDate < _iso(maintenant)))
      .map((p) => ({ nom: p.name || '', rabais: p.discountValue || p.value || '', jusqua: p.endDate || '' })).slice(0, 15);
    return { date: _iso(maintenant), devise: 'CAD', ventes,
      commandesParStatut: { enAttente: par('pending'), confirmees: par('confirmed'), enPreparation: par('preparing'), enVerification: par('verification'), enLivraison: par('shipped'), retoursEnCours: retoursAttente },
      produits: lignes, produitsAuCatalogue: prods.length, clients, promotionsActives: promos };
  };
const GESTES = { fantome: 'Sans mannequin', cabine_essai: 'Cabine d’essayage', apercu3d: 'Aperçu 3D', apercu3d_tnb: 'Aperçu 3D', vue360: 'Vue 360°',
    detourage: 'Détourage', plat: 'Mise à plat', gros_plan: 'Gros plan de la fibre', assistante: 'Demande à ta boutique', 'recherche-photo': 'Recherche par photo', conseillere: 'Conseillère' };
const _journal = async (url, action) => {
    try {
      const f = fetch(url + '?action=' + action, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) })
        .then((r) => r.json());
      const j = await Promise.race([f, new Promise((ok) => setTimeout(() => ok(null), 12000))]);
      return (j && j.ok) ? j : null;
    } catch (e) { return null; }
  };
const services = async () => {
    const [img, tnb, txt] = await Promise.all([_journal('fal-proxy.php', 'journal'), _journal('tnb-proxy.php', 'credits'), _journal('ia-texte-proxy.php', 'journal')]);
    const auj = _iso(Date.now()), hier = _iso(new Date().setHours(12, 0, 0, 0) - JOUR), prix = Number(tnb && tnb.prixCredit) || 0;
    const nomDe = (m) => /^tnb\//.test(m) ? 'The New Black (TNB)' : /photoroom/i.test(m) ? 'Photoroom' : 'fal.ai';
    const evts = [];
    ((img && img.evenements) || []).forEach((e) => { const s = nomDe(String(e.modele || '')); evts.push({ t: _t(e.au), s, g: e.geste, ok: !!e.ok, c: Number(e.cout) || 0, p: e.photoNom || e.photoCode || '' }); });
    ((txt && txt.evenements) || []).forEach((e) => evts.push({ t: _t(e.au), s: 'Claude (textes IA)', g: e.geste, ok: !!e.ok, c: Number(e.cout) || 0, p: '' }));
    evts.sort((a, b) => b.t - a.t);
    const cr = (s, c) => (s === 'The New Black (TNB)' && prix > 0) ? { credits: Math.round(c / prix * 10) / 10 } : {};
    const cumul = {};
    evts.forEach((e) => { const k = _iso(e.t) + '|' + e.s, x = cumul[k] || (cumul[k] = { n: 0, r: 0, c: 0 }); x.n++; if (e.ok) x.r++; x.c += e.c; });
    const jour = (d) => { const o = {}; Object.keys(cumul).filter((k) => k.indexOf(d + '|') === 0).forEach((k) => { const s = k.slice(11), x = cumul[k];
      o[s] = Object.assign({ utilisations: x.n, reussies: x.r, echouees: x.n - x.r }, cr(s, x.c), { coutUSD: Math.round(x.c * 1000) / 1000 }); }); return o; };
    const heure = (t) => { const d = new Date(t); return _pad(d.getHours()) + ':' + _pad(d.getMinutes()); };
    const detail = (d, max) => evts.filter((e) => _iso(e.t) === d).slice(0, max).map((e) => [heure(e.t), e.s, GESTES[e.g] || String(e.g || ''), String(e.p).slice(0, 60),
      e.ok ? 'réussi' : 'échoué (non facturé)', (cr(e.s, e.c).credits != null ? cr(e.s, e.c).credits + ' crédits' : (Math.round(e.c * 1000) / 1000) + ' $ US')].filter(Boolean).join(' · '));
    const jours = Array.from(new Set(Object.keys(cumul).map((k) => k.slice(0, 10)))).sort().reverse().filter((d) => d !== auj && d !== hier).slice(0, 30);
    const parJour = {}; jours.forEach((d) => { parJour[d] = jour(d); });
    // Les journaux rendent leurs dernières lignes seulement : le premier jour couvert peut être incomplet.
    const debut = (l, plein) => (l && l.length >= plein) ? _iso(_t(l[l.length - 1].au)) : '';
    return { note: 'Montants en dollars américains (USD). TNB = The New Black, compté en crédits.',
      soldeTNB: tnb && tnb.credits != null ? { credits: tnb.credits, forfait: (tnb.forfait && tnb.forfait.nom) || '', creditsParMois: (tnb.forfait && tnb.forfait.creditsMois) || 0 } : 'indisponible',
      journalImages: img ? 'lu' : 'indisponible', journalTextes: txt ? 'lu' : 'indisponible',
      imagesCompletesDepuis: debut(img && img.evenements, 500) || 'tout', textesCompletsDepuis: debut(txt && txt.evenements, 300) || 'tout',
      aujourdhui: { date: auj, totaux: jour(auj), detail: detail(auj, 60), lignesEnTout: evts.filter((e) => _iso(e.t) === auj).length },
      hier: { date: hier, totaux: jour(hier), detail: detail(hier, 30), lignesEnTout: evts.filter((e) => _iso(e.t) === hier).length }, joursPrecedents: parJour };
  };
const depenses = () => {
    if (typeof Expenses === 'undefined' || (typeof Staff !== 'undefined' && Staff.can && !Staff.can('expenses'))) return 'non accessibles à ce compte';
    const d = new Date(), depuis = _iso(new Date(d.getFullYear(), d.getMonth() - 11, 1).getTime()), m = {};
    _l(() => Expenses.getExpenses()).filter((e) => e && String(e.date || '') >= depuis).forEach((e) => {
      const k = String(e.date).slice(0, 7), x = m[k] || (m[k] = { totalHorsTaxes: 0, parCategorie: {} }), a = Number(e.amount) || 0, c = String(e.category || 'autre');
      x.totalHorsTaxes = R2(x.totalHorsTaxes + a); x.parCategorie[c] = R2((x.parCategorie[c] || 0) + a); });
    return { note: 'Dollars canadiens, par mois, 12 derniers mois.', parMois: m };
  };
const SYSTEME = [
    'Tu es l’assistante d’exploitation de SANDRIZA, une boutique de vêtements pour femmes au Québec.',
    'Tu réponds en français québécois, au vouvoiement, en 1 à 5 phrases courtes, avec des CHIFFRES précis tirés UNIQUEMENT des données fournies (JSON « donnees »).',
    'Si les données ne permettent pas de répondre, dis-le franchement et dis ce qui manque. N’invente jamais un chiffre, un produit ou une date.',
    'Si la personne demande un historique, une liste ou un détail, donnez d’abord le total, puis une ligne par élément (sauts de ligne, tirets, sans tableau ni gras), 25 lignes au plus ; dites combien il en reste.',
    '« creditsEtCoutsIA » contient les crédits et les coûts des services (TNB = The New Black, fal.ai, Photoroom, Claude) : utilisez les totaux déjà calculés. « indisponible » veut dire que la lecture a échoué, pas zéro ; un jour absent veut dire aucune utilisation, sauf avant la date « completes depuis ».',
    'Les ventes et les dépenses sont en dollars canadiens, au format québécois (1 234,50 $) ; les coûts des services sont en dollars américains ($ US).',
    'Tu ne fais aucune action : tu réponds, et tu peux proposer jusqu’à 2 écrans à ouvrir parmi cette liste de clés : ' + Object.keys(CIBLES).join(', ') + '.',
    'Réponds STRICTEMENT en JSON : {"reponse": "…", "liens": ["cle", …]}.',
  ].join(' ');
const demander = async (question, historique) => {
    if (!_droit()) return { ok: false, motif: 'droit' };
    const q = String(question || '').trim().slice(0, 500);
    if (!q) return { ok: false, motif: 'vide' };
    const h = (Array.isArray(historique) ? historique : []).slice(-3).map((x) => ({ q: String(x.q || '').slice(0, 500), r: String(x.r || '').slice(0, 800) }));
    const consigne = JSON.stringify({ donnees: Object.assign(instantane(), { depenses: depenses(), creditsEtCoutsIA: await services() }), echangesPrecedents: h, question: q });
    let rep;
    try {
      const r = await fetch('ia-texte-proxy.php', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ modele: 'claude-sonnet-5', systeme: SYSTEME, consigne, plafondJetons: 1500, json: true, geste: 'assistante' }) });
      try { rep = await r.json(); } catch (e) { rep = { ok: false, error: 'HTTP ' + r.status }; }
    } catch (e) { return { ok: false, motif: 'injoignable' }; }
    if (!rep || !rep.ok) {
      const m = String((rep && (rep.motif || rep.error)) || '');
      if (/cle_absente|cl[ée].*(absente|manquante)/i.test(m)) return { ok: false, motif: 'cle_absente' };
      if (/budget|plafond/i.test(m)) return { ok: false, motif: 'budget' };
      return { ok: false, motif: 'echec', detail: m.slice(0, 200) };
    }
    const st = rep.structure || (() => { try { return JSON.parse(rep.texte || ''); } catch (e) { return null; } })() || {};
    const texte = String(st.reponse || rep.texte || '').trim();
    if (!texte) return { ok: false, motif: 'echec', detail: 'réponse vide' };
    const liens = (Array.isArray(st.liens) ? st.liens : []).map(String).filter((k) => CIBLES[k]).slice(0, 2)
      .map((k) => ({ cle: k, libelle: CIBLES[k][0] }));
    return { ok: true, reponse: texte.slice(0, 4000), liens, cout: R2(rep.cout || 0) };
  };
return { _droit, demander };
})();
const Admin = (() => {
const _rafraichirSiSection = env._rafraichirSiSection;
const _lockRenewStop = env._lockRenewStop;
const fmt = n => `${parseFloat(n||0).toFixed(2)} $`;
const fmtDate = d => d ? new Date(d).toLocaleDateString('fr-CA') : '—';
const CAT_LABELS = { robes:'Robes', hauts:'Hauts & Blouses', pantalons:'Pantalons & Jeans', jupes:'Jupes', manteaux:'Manteaux & Vestes', chaussures:'Chaussures', accessoires:'Accessoires' };
const ORDER_STATUS = { pending:'En attente', confirmed:'Confirmée', preparing:'En préparation', verification:'Vérification', shipped:'En livraison', delivered:'Livrée', cancelled:'Annulée' };
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _tableauVivant = (periode) => {
    // (2026-11-22, sa demande : « voir l'historique des 90 derniers jours ») '90j' : 90 seaux d'un jour.
    const per = (periode === '7j' || periode === '90j' || periode === 'mois') ? periode : 'jour';
    const nGlisse = per === '90j' ? 90 : 7;
    const now = new Date();
    const debutJour = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
    const toutes = DB.getOrders() || [];
    const valides = toutes.filter((o) => o && o.status !== 'cancelled');
    const quand = (o) => new Date(o.createdAt || 0);
    const vivantes = toutes.filter((o) => o && !o.archived);
    const etapes = {
      confirmer: vivantes.filter((o) => o.status === 'pending').length,
      preparer: vivantes.filter((o) => o.status === 'confirmed').length,
      expedier: vivantes.filter((o) => o.status === 'preparing' || o.status === 'verification').length,
      livraison: vivantes.filter((o) => o.status === 'shipped').length,
    };
    const auj = debutJour(now);
    const duJour = valides.filter((o) => quand(o) >= auj);
    const parcours = {
      recues: duJour.filter((o) => o.status === 'pending' || o.status === 'confirmed').length,
      preparation: duJour.filter((o) => o.status === 'preparing' || o.status === 'verification').length,
      parties: duJour.filter((o) => o.status === 'shipped' || o.status === 'delivered').length,
      total: duJour.length,
    };
    // Délai moyen entre la commande et l'envoi, sur les 30 derniers jours (le comptoir n'expédie pas).
    const il30 = new Date(now.getTime() - 30 * 864e5);
    const exp = valides.filter((o) => !o.posSale && o.shippedAt && new Date(o.shippedAt) >= il30)
      .map((o) => (new Date(o.shippedAt) - quand(o)) / 36e5).filter((h) => h >= 0 && h < 24 * 30);
    const delaiMoyenH = exp.length ? Math.round(exp.reduce((s, h) => s + h, 0) / exp.length * 10) / 10 : null;
    // La courbe : seaux (heures ou jours) de la période et de la période d'avant, sur la même durée écoulée.
    let etiquettes = [], courant = 0, debA, debP, finP, n;
    if (per === 'jour') {
      debA = auj; debP = new Date(auj.getTime() - 864e5); finP = new Date(now.getTime() - 864e5);
      n = 24; for (let h = 0; h < 24; h++) etiquettes.push(h);
      courant = now.getHours();
    } else {
      const glisse = per === '7j' || per === '90j';
      n = glisse ? nGlisse : now.getDate();
      debA = glisse ? new Date(auj.getTime() - (nGlisse - 1) * 864e5) : new Date(now.getFullYear(), now.getMonth(), 1);
      debP = glisse ? new Date(debA.getTime() - nGlisse * 864e5) : new Date(now.getFullYear(), now.getMonth() - 1, 1);
      finP = glisse ? new Date(now.getTime() - nGlisse * 864e5) : new Date(now.getFullYear(), now.getMonth() - 1, Math.min(now.getDate(), 28), now.getHours(), now.getMinutes());
      for (let k = 0; k < n; k++) etiquettes.push(new Date(debA.getTime() + k * 864e5).getDate());
      courant = n - 1;
    }
    // Les seaux d'une liste de dates — la même règle pour les commandes et pour les retours.
    const seaux = (dates) => {
      const a = new Array(n).fill(0), p = new Array(n).fill(0);
      dates.forEach((d) => {
        if (!(d instanceof Date) || isNaN(d)) return;
        if (per === 'jour') { if (d >= debA) a[d.getHours()]++; else if (d >= debP && d < debA) p[d.getHours()]++; return; }
        if (d >= debA) { const k = Math.floor((debutJour(d) - debA) / 864e5); if (k >= 0 && k < n) a[k]++; }
        else if (d >= debP && d < debA) { const k = Math.floor((debutJour(d) - debutJour(debP)) / 864e5); if (k >= 0 && k < n) p[k]++; }
      });
      return { actuel: a, precedent: p };
    };
    const { actuel, precedent } = seaux(valides.map(quand));
    const dansA = valides.filter((o) => quand(o) >= debA);
    const dansP = valides.filter((o) => { const d = quand(o); return d >= debP && d <= finP; });
    const somme = (l) => l.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const ecart = (a, b) => (b > 0 ? Math.round((a - b) / b * 100) : null);
    const ventes = somme(dansA), ventesP = somme(dansP);
    const kpi = { commandes: dansA.length, ventes: Math.round(ventes * 100) / 100,
      panier: dansA.length ? Math.round(ventes / dansA.length * 100) / 100 : 0,
      ecartCommandes: ecart(dansA.length, dansP.length), ecartVentes: ecart(ventes, ventesP),
      ecartPanier: (dansA.length && dansP.length) ? ecart(ventes / dansA.length, ventesP / dansP.length) : null };
    // Le fil : les dernières commandes, avec la photo du premier article (l'ADRESSE, jamais l'image).
    /* ⚠ SANS LES VENTES AU COMPTOIR (2026-10-15, sa demande : « les factures vendues en vente manuelle
       ne devraient pas apparaître ici »). Saisies par le personnel et « livrées » d'office, elles n'ont
       rien à traiter. ET C'EST AUSSI CE FIL QUE LIT L'ANNONCE DU VEILLEUR (`veilleur:annonces`, pont.js) :
       le flux serveur ne comptait déjà pas le comptoir, mais une vraie commande en ligne faisait afficher
       la PREMIÈRE ligne du fil — souvent la vente qu'on venait soi-même d'enregistrer. */
    const fil = toutes.filter((o) => !o.posSale).sort((a, b) => quand(b) - quand(a)).slice(0, 8).map((o) => {
      const its = Array.isArray(o.items) ? o.items : [];
      const it0 = its[0] || {};
      const p0 = it0.productId ? DB.getProductById(it0.productId) : null;
      return { oid: o.id || '', numero: o.orderNumber || '', date: o.createdAt || '',
        client: [o.shipping?.firstName, o.shipping?.lastName].filter(Boolean).join(' ') || (o.shipping?.email || ''),
        total: Number(o.total) || 0, statut: o.status || '', statutLibelle: ORDER_STATUS[o.status] || o.status || '',
        prioritaire: !!o.priorityShipping, comptoir: !!o.posSale,
        article: { nom: (p0 && p0.name) || it0.name || '', qte: Number(it0.quantity) || 1, image: _vignetteUrl(p0) },
        autres: Math.max(0, its.reduce((s, i) => s + (Number(i.quantity) || 0), 0) - (Number(it0.quantity) || 1)) };
    });
    // Le mois en cours : les meilleures ventes (avec photo) et les canaux par statut.
    const debMois = new Date(now.getFullYear(), now.getMonth(), 1);
    const duMois = valides.filter((o) => quand(o) >= debMois);
    const qte = {};
    const vente = {};
    duMois.forEach((o) => (o.items || []).forEach((i) => {
      if (!i || !i.productId) return;
      const q = Number(i.quantity) || 0;
      qte[i.productId] = (qte[i.productId] || 0) + q;
      vente[i.productId] = (vente[i.productId] || 0) + (Number(i.subtotal) || (Number(i.price) || 0) * q);
    }));
    /* LE TOP 100 (2026-10-12, sa demande) : la carte montre le podium (3), un bouton ouvre le classement entier.
       Cent lignes courtes — nom, quantité, ventes, ADRESSE de la photo — pas d'image par le pont. */
    const top = Object.keys(qte).sort((a, b) => qte[b] - qte[a] || (vente[b] || 0) - (vente[a] || 0)).slice(0, 100).map((id) => {
      const p = DB.getProductById(id);
      return { id, nom: (p && p.name) || '', qte: qte[id], ventes: Math.round((vente[id] || 0) * 100) / 100,
        categorie: (p && p.category) || '', image: _vignetteUrl(p) };
    }).filter((x) => x.nom);
    const canal = (o) => (o.posSale ? (o.paymentMethod === 'lien' ? 'telephone' : 'comptoir') : 'enligne');
    const vide = () => ({ pending: 0, confirmed: 0, preparing: 0, shipped: 0, delivered: 0 });
    const parCanal = { enligne: vide(), comptoir: vide(), telephone: vide() };
    toutes.filter((o) => o && quand(o) >= debMois).forEach((o) => {
      const c = parCanal[canal(o)], st = o.status === 'verification' ? 'preparing' : o.status;
      if (c && st in c) c[st]++;
    });
    const NOMS = { enligne: 'Boutique en ligne', comptoir: 'Vente au comptoir', telephone: 'Téléphone' };
    const canaux = Object.keys(parCanal).map((k) => ({ cle: k, nom: NOMS[k], statuts: parCanal[k],
      total: Object.values(parCanal[k]).reduce((s, v) => s + v, 0) })).filter((c) => c.total > 0);
    // L'inventaire et les produits : unités en main, valeur au coût d'achat connu, variantes en stock.
    const actifs = (DB.getProducts() || []).filter((p) => p && p.active);
    let enMain = 0, valeur = 0, sansCout = 0, variantes = 0, enStock = 0, valeurVente = 0;
    actifs.forEach((p) => {
      const st = (p.stock && typeof p.stock === 'object' && !Array.isArray(p.stock)) ? p.stock : {};
      const cout = +p.acquisitionCost || 0;
      /* La valeur AU PRIX DE VENTE (2026-10-14, sa demande : « voir la valeur coûtant et le vendant aussi ») :
         le prix affiché en boutique aujourd'hui — le soldé quand il est plus bas que le régulier, comme
         la fiche de stock. */
      const vente = (+p.salePrice > 0 && +p.salePrice < +p.price) ? +p.salePrice : (+p.price || 0);
      let u = 0;
      Object.keys(st).forEach((k) => { const q = Math.max(0, Number(st[k]) || 0); u += q; variantes++; if (q > 0) enStock++; });
      enMain += u; if (cout > 0) valeur += u * cout; else if (u > 0) sansCout++;
      valeurVente += u * vente;
    });
    const aCommander = actifs.reduce((s, p) => s + DB.lowStockVariants(p).length, 0);
    const ruptures = actifs.reduce((s, p) => s + DB.lowStockVariants(p).filter((v) => v.rupture).length, 0);
    /* LES RETOURS EN DIRECT (2026-10-12, sa demande : « un onglet pour suivre les retours, c'est super important,
       et en direct aussi ») : le parcours (nouveaux → approuvés → en transit → reçus) et les 8 derniers, ceux qui
       attendent un geste d'abord. Les retours terminés (remboursés, complétés, refusés) ne restent que 7 jours. */
    let retours = { comptes: { nouveaux: 0, approuves: 0, transit: 0, recus: 0, analyse: 0, expirent: 0 }, liste: [], courbe: null, kpi: null };
    try {
      const tousR = JSON.parse(localStorage.getItem('elg_return_requests') || '[]').filter((r) => r && !r.archived);
      /* L'ARRIVÉE DES RETOURS (2026-10-13, sa demande : « un suivi pour les retours au même principe ») : les
         demandes de retour par heure (ou par jour), la période contre celle d'avant — archivées comprises, une
         demande reste arrivée ce jour-là. Taux = retours de la période / commandes de la période. */
      const tousRA = JSON.parse(localStorage.getItem('elg_return_requests') || '[]').filter((r) => r && r.createdAt);
      const quandR = (r) => new Date(r.createdAt);
      const valR = (r) => (Array.isArray(r.items) ? r.items : []).reduce((t2, i) => t2 + (Number(i.price) || 0) * (Number(i.qty || i.quantity) || 1), 0);
      const rA = tousRA.filter((r) => quandR(r) >= debA);
      const rP = tousRA.filter((r) => { const d = quandR(r); return d >= debP && d <= finP; });
      const vA = rA.reduce((s, r) => s + valR(r), 0), vP = rP.reduce((s, r) => s + valR(r), 0);
      const tx = (nr, nc) => (nc > 0 ? Math.round(nr / nc * 1000) / 10 : null);
      const txA = tx(rA.length, dansA.length), txP = tx(rP.length, dansP.length);
      const sR = seaux(tousRA.map(quandR));
      retours.courbe = { mode: per === 'jour' ? 'heure' : 'jour', etiquettes, actuel: sR.actuel, precedent: sR.precedent, courant };
      retours.kpi = { retours: rA.length, valeur: Math.round(vA * 100) / 100, taux: txA,
        ecartRetours: ecart(rA.length, rP.length), ecartValeur: ecart(vA, vP),
        ecartTaux: (txA != null && txP) ? Math.round((txA - txP) * 10) / 10 : null };
      const c = retours.comptes;
      tousR.forEach((r) => {
        if (['pending', 'awaiting_photo'].includes(r.status)) c.nouveaux++;
        else if (r.status === 'approved') c.approuves++;
        else if (r.status === 'in_transit') c.transit++;
        else if (r.status === 'received') c.recus++;
        else if (r.status === 'disputed') c.analyse++;
        if (_isReturnExpiringSoon(r)) c.expirent++;
      });
      const FIN = ['refunded', 'completed', 'rejected'];
      const recent = (r) => !FIN.includes(r.status) || (Date.now() - new Date(r.processedAt || r.updatedAt || r.createdAt || 0).getTime()) < 7 * 86400000;
      const rang = (r) => FIN.includes(r.status) ? 1 : 0;
      retours.liste = tousR.filter(recent)
        .sort((a, b) => rang(a) - rang(b) || new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
        .slice(0, 8)
        .map((r) => {
          const its = Array.isArray(r.items) ? r.items : [];
          const nb = its.reduce((t2, i) => t2 + (Number(i.qty || i.quantity) || 1), 0);
          const valeur = its.reduce((t2, i) => t2 + (Number(i.price) || 0) * (Number(i.qty || i.quantity) || 1), 0);
          return Object.assign(_retourLigne(r), { articles: nb, valeur: Math.round(valeur * 100) / 100, maj: r.updatedAt || r.createdAt || '' });
        });
    } catch (e) {}
    return {
      periode: per, etapes, parcours, delaiMoyenH,
      courbe: { mode: per === 'jour' ? 'heure' : 'jour', etiquettes, actuel, precedent, courant },
      kpi, fil, top, canaux, retours,
      inventaire: { enMain, aCommander, ruptures, valeur: Math.round(valeur), sansCout, valeurVente: Math.round(valeurVente) },
      produits: { enVente: actifs.length, variantes, enStock, ruptures, aCommander },
    };
  };
const _verrousCoeur = async (portees) => {
    const demandees = (Array.isArray(portees) ? portees : [])
      .map((s) => String(s || '').trim()).filter(Boolean);
    const out = {};
    demandees.forEach((s) => { out[s] = {}; });
    if (!demandees.length) return { ok: true, portees: out };
    try {
      if (typeof TursoDB === 'undefined' || !TursoDB.lockList) return { ok: true, portees: out };
      const list = await TursoDB.lockList(demandees);
      (list || []).forEach((l) => {
        if (!l || !l.id || !out[l.scope]) return;
        const mine = (l.mine === true) || (l.mine === undefined && l.staffId === _lockMyId());
        out[l.scope][String(l.id)] = { par: _lockWho(l), mine: !!mine, depuis: _lockSince(l) || '' };
      });
    } catch (e) { /* lecture impossible : aucun cadenas, jamais de fausse alerte */ }
    return { ok: true, portees: out };
  };
const _enRupture = (p) => {
    const s = typeof p.stock === 'object' && !Array.isArray(p.stock) ? _stockTotal(p) : (p.stock || 0);
    return s === 0;
  };
const _produitsDonnees = (f) => {
    f = f || {};
    // Quantités dans les paniers actifs par produit
    const cartByProd = {};
    try {
      const cart = JSON.parse(localStorage.getItem('elg_cart') || '[]');
      cart.forEach(item => { cartByProd[item.productId] = (cartByProd[item.productId] || 0) + (item.quantity || 1); });
    } catch {}
    const allActive = DB.getProducts().filter(p => p.active);
    const selCats = Array.isArray(f.cats) ? f.cats : [];
    const tagFilter = f.tag || '';
    const stockFilter = f.stock || '';   // '' | 'low' (à commander) | 'ok' (seuil non atteint)
    const search = f.q || '';
    let prods = [...allActive];
    if ((f.tri || 'recent') === 'cart') {
      prods.sort((a, b) => (cartByProd[b.id]||0) - (cartByProd[a.id]||0) || new Date(b.createdAt)-new Date(a.createdAt));
    } else {
      prods.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }
    let shown = prods;
    if (selCats.length) shown = shown.filter(p => selCats.includes(p.category));
    if (tagFilter === '__final__')  shown = shown.filter(p => p.finalSale && !p.liquidation);
    else if (tagFilter === '__liq__') shown = shown.filter(p => p.liquidation);
    else if (tagFilter) shown = shown.filter(p => p.tag === tagFilter);
    if (stockFilter === 'low') shown = shown.filter(p => DB.lowStockVariants(p).length > 0);
    else if (stockFilter === 'ok') shown = shown.filter(p => DB.lowStockVariants(p).length === 0);
    // 'rupture' : la meme regle que le compte stats.ruptures ci-dessous — la
    // tuile de la fenetre native filtre sur exactement ce qu'elle compte.
    else if (stockFilter === 'rupture') shown = shown.filter(p => _enRupture(p));
    if (search) shown = shown.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));
    const totalItems = shown.length;
    const pageSize = Math.max(1, parseInt(f.taille, 10) || 20);
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(0, parseInt(f.page, 10) || 0), totalPages - 1);
    return {
      allActive, cartByProd, totalItems, totalPages, safePage, pageSize,
      pageItems: shown.slice(safePage * pageSize, safePage * pageSize + pageSize),
      allTags: [...new Set(allActive.filter(p => p.tag).map(p => p.tag))].sort(),
      hasFinal: allActive.some(p => p.finalSale && !p.liquidation),
      hasLiq: allActive.some(p => p.liquidation),
      stats: {
        actifs: allActive.length,
        ruptures: allActive.filter(_enRupture).length,
        // Les tuiles de la fenetre native (2026-09-25) : compte sur la liste
        // ENTIERE, avant filtres — la meme regle que le filtre 'low'.
        aCommander: allActive.filter(p => DB.lowStockVariants(p).length > 0).length,
        venteFinale: allActive.filter(p => p.finalSale).length,
        categories: new Set(allActive.map(p => p.category).filter(Boolean)).size,
      },
    };
  };
const _vignetteUrl = (p) => { const u = String((p && p.image) || ''); return (/^https:\/\//i.test(u) && u.length < 2048) ? u : ''; };
const _produitLigne = (p, cartByProd) => {
    const total = _stockTotal(p);
    const basses = DB.lowStockVariants(p);
    const c = DB.getInvCats().find(x => x.catKey === p.category);
    return {
      id: p.id, nom: p.name || '',
      categorie: c ? (c.name || CAT_LABELS[c.catKey] || c.catKey) : (CAT_LABELS[p.category] || p.category || ''),
      couleurCat: (c && c.color) || '',
      image: _vignetteUrl(p),
      tag: p.tag || '', finalSale: !!p.finalSale, liquidation: !!p.liquidation,
      prix: Number(p.price) || 0, solde: Number(p.salePrice) || 0,
      stockTotal: total, variantesBas: basses.length,
      bassesDetail: basses.map(v => v.key + ' : ' + v.qty + '/' + v.seuil).join(', '),
      panier: (cartByProd && cartByProd[p.id]) || 0,
      cree: p.createdAt || '',
      /* (8.44.0) Le relooking « Épuré » (maquette Produits) : la référence et le FOURNISSEUR (son nom
         seulement). Toujours jamais le coût ni la marge par le pont. */
      ref: String(p.sku || ''),
      fournisseur: (() => { try { const s = p.supplierId ? DB.getSupplierById(p.supplierId) : null; return s ? String(s.name || s.nom || '') : ''; } catch (e) { return ''; } })(),
    };
  };
const _validStockValues = (p) => {
    const stock = p.stock || {};
    const valid = new Set();
    (p.sizes || []).forEach(s => (p.colors || []).forEach(c => valid.add(`${s}-${c}`)));
    if (!valid.size) return Object.values(stock); // ancien produit sans variantes → tel quel
    return Object.keys(stock).filter(k => valid.has(k)).map(k => stock[k]);
  };
const _stockTotal = (p) => _validStockValues(p).reduce((s, v) => s + (v || 0), 0);
const _codesbarresDonnees = (f) => {
    f = f || {};
    const q = (f.q || '').toLowerCase().trim();
    let prods = DB.getProducts();
    if (f.cat) prods = prods.filter(p => p.category === f.cat);
    if (q) prods = prods.filter(p => (p.name || '').toLowerCase().includes(q) || (p.sku || '').toLowerCase().includes(q));
    prods = prods.slice().sort((a, b) => (a.sku || 'zzz').localeCompare(b.sku || 'zzz'));
    const totalItems = prods.length;
    const pageSize = Math.max(1, parseInt(f.taille, 10) || 20);
    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    const safePage = Math.min(Math.max(0, parseInt(f.page, 10) || 0), totalPages - 1);
    return {
      totalItems, totalPages, safePage, pageSize,
      pageItems: prods.slice(safePage * pageSize, safePage * pageSize + pageSize),
    };
  };
const _lockMyId   = () => { try { return Staff.getSession()?.id || ''; } catch { return ''; } };
const _lockWho = (h) => {
    if (!h) return 'un autre utilisateur';
    try {
      const s = Staff.getStaffById && Staff.getStaffById(h.staffId);
      if (s) return ((s.firstName || '') + ' ' + (s.lastName || '')).trim() || s.email || 'un autre utilisateur';
    } catch {}
    return h.staffName || 'un autre utilisateur';
  };
const _lockSince = (h) => {
    if (!h || !h.since) return '';
    const ms = Date.now() - new Date(h.since).getTime();
    if (!isFinite(ms) || ms < 0) return '';
    const min = Math.floor(ms / 60000);
    return min < 1 ? 'à l\'instant' : (min === 1 ? 'depuis 1 min' : 'depuis ' + min + ' min');
  };
const _archivesDonnees = () => {
    DB.sweepOrdersArchive();
    DB.sweepReturnArchive();
    const SLA = { pending: 'En attente', approved: 'Approuvée', rejected: 'Rejetée',
      in_transit: 'En transit', received: 'Reçu', refunded: 'Remboursée',
      completed: 'Complétée', disputed: 'Analyse', awaiting_photo: 'Photo requise' };
    return {
      peutRembourser: _hp('refunds:add'),
      peutReactiver: _hp('orders:edit'),
      commandes: DB.getArchivedOrders()
        .sort((a, b) => new Date(b.archivedAt || b.createdAt) - new Date(a.archivedAt || a.createdAt))
        .map((o) => ({ id: o.id, num: o.orderNumber || '', date: fmtDate(o.createdAt),
          client: (((o.shipping?.firstName || '') + ' ' + (o.shipping?.lastName || '')).trim()),
          courriel: o.shipping?.email || '', total: fmt(o.total),
          statut: ORDER_STATUS[o.status] || o.status || '', rembourse: !!o.fullyRefunded,
          archivee: fmtDate(o.archivedAt) })),
      retours: DB.getReturnArchive()
        .sort((a, b) => new Date(b.archivedAt || b.updatedAt || b.createdAt) - new Date(a.archivedAt || a.updatedAt || a.createdAt))
        .map((r) => ({ id: r.id, num: r.orderNum || r.orderId || '', date: fmtDate(r.createdAt),
          client: r.customerName || '', courriel: r.customerEmail || '',
          statut: SLA[r.status] || r.status || '', motif: r.reason || '',
          archivee: fmtDate(r.archivedAt) })),
      factures: DB.getArchivedInvoices()
        .sort((a, b) => new Date(b.archivedAt || b.issuedAt) - new Date(a.archivedAt || a.issuedAt))
        .map((i) => ({ id: i.id, num: i.invoiceNumber || '', commande: i.orderNumber || '',
          date: fmtDate(i.issuedAt), client: i.customerName || '', courriel: i.customerEmail || '',
          manuel: !!i.posSale, total: fmt(i.total), statut: i.status || '',
          archivee: fmtDate(i.archivedAt) })),
      remboursements: DB.getArchivedRefunds()
        .sort((a, b) => new Date(b.archivedAt || b.createdAt) - new Date(a.archivedAt || a.createdAt))
        .map((r) => ({ id: r.id, num: r.refundNumber || '',
          date: new Date(r.createdAt).toLocaleDateString('fr-CA'),
          commande: r.orderNumber || '', commandeId: r.orderId || '',
          client: r.customerName || '',
          type: r.type === 'credit' ? 'Crédit' : r.type === 'fees_refund' ? 'Frais' : 'Original',
          total: fmt(r.total), archivee: fmtDate(r.archivedAt) })),
    };
  };
const _archiveReactiverCoeur = (id, pourRemboursement) => {
    const o = DB.getOrderById(id);
    if (!o) return { ok: false, motif: 'introuvable' };
    DB.reactivateOrder(id);
    Staff.addLog('action', `Commande ${o.orderNumber} réactivée depuis l'archive${pourRemboursement ? ' pour remboursement' : ''} (nouveau délai de 45 jours)`, { section: 'orders' });
    return { ok: true, num: o.orderNumber || '' };
  };
const _colEcrire = async (id, data) => {
    const d = (data && typeof data === 'object') ? data : {};
    const name = String(d.name || '').trim();
    if (!name) return { ok: false, motif: 'nom_requis' };
    // L'image passe par R2 comme partout : une image en base64 laissée dans la
    // base fait grossir chaque synchronisation sans que personne ne voie pourquoi.
    let coverImage = String(d.coverImage || '');
    if (coverImage && typeof TursoDB !== 'undefined' && TursoDB.uploadObjectIfDataUrl) {
      try { coverImage = await TursoDB.uploadObjectIfDataUrl(coverImage, 'products'); }
      catch (e) { return { ok: false, motif: 'televersement', detail: (e && e.message) || '' }; }
    }
    const fiche = {
      name,
      description: String(d.description || '').trim(),
      season: String(d.season || ''),
      year: parseInt(d.year, 10) || new Date().getFullYear(),
      active: d.active !== false,
      coverImage,
      productIds: Array.isArray(d.productIds) ? d.productIds.map(String) : [],
    };
    /* LE LANCEMENT (8.29.0) : absent de l'envoi (coquille plus ancienne), rien n'est écrit ; null l'efface ; sinon une heure
       valide est exigée (ISO), les textes bornés à 400. Lu par la boutique (Lancement, #lancement?col=…). */
    if ('lancement' in d) {
      const L = d.lancement;
      const t = (L && L.actif) ? Date.parse(String(L.le || '')) : NaN;
      fiche.lancement = (L && L.actif && isFinite(t)) ? { actif: true, le: new Date(t).toISOString(), anticipe: !!L.anticipe,
        texte: String(L.texte || '').trim().slice(0, 400), texteEN: String(L.texteEN || '').trim().slice(0, 400) } : null;
      if (L && L.actif && !isFinite(t)) return { ok: false, motif: 'lancement_date' };
    }
    let col = null;
    try {
      if (id) { DB.updateCollection(String(id), fiche); col = DB.getCollections().find(c => c.id === String(id)) || null; }
      else {
        DB.createCollection(fiche);
        col = (DB.getCollections() || []).slice(-1)[0] || null;
        if (col) {
          try { if (typeof Social !== 'undefined') Social.triggerPattern('new_collection', { collection: col, imageUrl: col.coverImage || '' }); } catch {}
          try { if (typeof Newsletter !== 'undefined' && Newsletter.triggerNewCollection) Newsletter.triggerNewCollection(col.id, col.name); } catch {}
        }
      }
    } catch { return { ok: false, motif: 'echec' }; }
    // Traduction anglaise en arrière-plan — pour les DEUX chemins désormais.
    if (col && typeof Lang !== 'undefined' && typeof Lang.autoTranslate === 'function') {
      (async () => {
        try {
          let changed = false;
          const nameEN = await Lang.autoTranslate(col.name);
          if (nameEN && nameEN !== col.name) { col.nameEN = nameEN; changed = true; }
          if (col.description) {
            const descEN = await Lang.autoTranslate(col.description);
            if (descEN && descEN !== col.description) { col.descriptionEN = descEN; changed = true; }
          }
          if (changed) {
            /* ⚠ ÉCRITURE PARTIELLE (2026-08-21) — même correction que dans
               `shop.js` et `_pfDoSave`. Ceci poussait `TursoDB.upsert` avec LA
               COLLECTION ENTIÈRE relue du cache local, et l'écriture part APRÈS
               l'`await` de traduction : elle pouvait donc reposer une vieille
               version par-dessus ce qu'un collègue venait de changer — nom, image,
               liste de produits. Une traduction s'AJOUTE (donc pas d'`expect`),
               elle ne conteste rien. */
            const tr = {};
            if (col.nameEN) tr.nameEN = col.nameEN;
            if (col.descriptionEN) tr.descriptionEN = col.descriptionEN;
            DB.updateCollection(col.id, tr);
            if (typeof TursoDB !== 'undefined' && TursoDB.upsertPatch) TursoDB.upsertPatch('collections', col.id, tr, null).catch(() => {});
          }
        } catch {}
      })();
    }
    return { ok: true, modifie: !!id, id: col ? col.id : String(id || '') };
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
const _sendDeliveryEmail = async (orderId, essaiA = '') => {
    const o = DB.getOrderById(orderId);
    if (!o || (o.deliveryEmailSent && !essaiA)) return;
    if (!essaiA && !o.shipping?.email) return;
    if (typeof Newsletter !== 'undefined' && Newsletter.canSend && !Newsletter.canSend('delivery')) return;
    if (typeof TursoDB === 'undefined' || !TursoDB.courrielBoutique) return;
    try {
      const r = await TursoDB.courrielBoutique(essaiA ? { type: 'livraison', orderId, essai: true } : { type: 'livraison', orderId });
      if (r && r.skipped) return false;
      if (essaiA) return true;
      DB.updateOrder(orderId, { deliveryEmailSent: true });
      return true;
    } catch (e) { if (essaiA) throw e; console.warn('Delivery email failed:', e); }
  };
const _GA_PLAGES = { '7d': '7 jours', '30d': '30 jours', '90d': '90 jours' };
const _GA_APPAREILS = { desktop: 'Ordinateur', mobile: 'Mobile', tablet: 'Tablette' };
const _GA_PAYS = { 'Canada': 'Canada', 'United States': 'États-Unis', 'France': 'France',
    'United Kingdom': 'Royaume-Uni', '(not set)': 'Inconnu' };
const _GA_TYPES = { new: 'Nouveaux visiteurs', returning: 'Visiteurs connus' };
const _statsNombre = (v) => Number(v || 0);
const _statsPct = (v) => (Number(v || 0) * 100).toFixed(1).replace('.', ',') + ' %';
const _statsDuree = (sec) => {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    // « 2 min 14 s » (2026-09-29) : « 2m14 » n'est ni du français ni une notation.
    return (s >= 60 ? Math.floor(s / 60) + ' min ' : '') + (s % 60) + ' s';
  };
const _statsGaCoeur = async (plage) => {
    if (!_hp('analytics:view') && !_hp('config-comms:edit')) return { ok: false, motif: 'droit' };
    const c = DB.getGaConfig();
    // Ce qui manque se dit AVANT d'appeler Google : un « erreur réseau » sur une
    // configuration absente enverrait chercher une panne qui n'existe pas.
    if (!c.enabled) return { ok: false, motif: 'ga_desactive' };
    if (!c.propertyId) return { ok: false, motif: 'ga_sans_propriete' };
    if (!c.hasServiceAccount) return { ok: false, motif: 'ga_sans_cle' };
    const p = _GA_PLAGES[String(plage || '')] ? String(plage) : '7d';
    let d = null;
    try {
      const resp = await fetch('/ga-proxy.php?action=report&range=' + encodeURIComponent(p),
        { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session: (typeof TursoDB !== 'undefined' && TursoDB.sessionToken) ? TursoDB.sessionToken() : '' }) });
      d = await resp.json().catch(() => null);
      if (!resp.ok || !d || d.error) {
        return { ok: false, motif: 'refus', detail: (d && d.error) || ('HTTP ' + resp.status) };
      }
    } catch (e) { return { ok: false, motif: 'reseau', detail: (e && e.message) || '' }; }
    const t = d.totals || {};
    const eng = d.engagement || null;
    return {
      ok: true,
      plage: p, plageLibelle: _GA_PLAGES[p],
      totaux: { visiteurs: _statsNombre(t.users), sessions: _statsNombre(t.sessions),
        pagesVues: _statsNombre(t.views) },
      engagement: eng ? {
        dureeMoyenne: _statsDuree(eng.avgSessionSec),
        rebond: _statsPct(eng.bounceRate),
        pagesParSession: (Number(eng.viewsPerSession) || 0).toFixed(1).replace('.', ','),
        engagement: _statsPct(eng.engagementRate),
      } : null,
      serie: (Array.isArray(d.series) ? d.series : []).map((s) => ({
        date: s.date || '', vues: _statsNombre(s.views), visiteurs: _statsNombre(s.users) })),
      pages: (d.topPages || []).map((x) => ({
        titre: (x.title && x.title !== '(not set)') ? x.title : (x.path || '/'),
        chemin: x.path || '', vues: _statsNombre(x.views) })),
      pays: (d.countries || []).map((x) => ({
        nom: _GA_PAYS[x.country] || x.country || '—', visiteurs: _statsNombre(x.users) })),
      villes: (d.cities || []).map((x) => ({ nom: x.city || '—', visiteurs: _statsNombre(x.users) })),
      appareils: (d.devices || []).map((x) => ({
        nom: _GA_APPAREILS[x.category] || x.category || '—', visiteurs: _statsNombre(x.users) })),
      sources: (d.sources || []).map((x) => ({ nom: x.source || '—', sessions: _statsNombre(x.sessions) })),
      // « (not set) » n'est ni un nouveau ni un connu : une ligne qui ne veut
      // rien dire vaut moins qu'une ligne de moins.
      nouveauxConnus: (d.newReturning || []).filter((x) => x.type && x.type !== '(not set)')
        .map((x) => ({ nom: _GA_TYPES[x.type] || x.type, visiteurs: _statsNombre(x.users) })),
    };
  };
const _PH_SENS = { 'inbound': 'entrant', 'outbound-dial': 'sortant', 'outbound-api': 'sortant',
    'outbound': 'sortant' };
const _PH_STATUTS = { 'completed': 'terminé', 'no-answer': 'sans réponse', 'busy': 'occupé',
    'failed': 'échec', 'canceled': 'annulé', 'in-progress': 'en cours', 'ringing': 'sonne' };
const _USD_CAD = 1.37;
const _argentCadUs = (usd, dec) => {
    const u = Number(usd || 0), d = (dec == null ? 2 : dec);
    return '≈ ' + (u * _USD_CAD).toFixed(2).replace('.', ',') + ' $ CA ('
      + u.toFixed(d).replace('.', ',') + ' $US)';
  };
const _statsArgentUS = (v) => _argentCadUs(v, 2);
const _statsTelephonieCoeur = async (jours) => {
    if (!_hp('analytics:view') && !_hp('config-comms:edit')) return { ok: false, motif: 'droit' };
    const c = DB.getPhoneConfig();
    if (!c.enabled) return { ok: false, motif: 'tel_desactive' };
    if (!c.hasAccountSid) return { ok: false, motif: 'tel_sans_compte' };
    // Le service borne déjà à 90 jours ; on borne aussi ici pour que la fenêtre
    // et l'écran demandent la même chose.
    let j = parseInt(jours, 10); if (!(j >= 1)) j = 30; if (j > 90) j = 90;
    let d = null;
    try {
      const resp = await fetch('/twilio-api.php?action=callstats&days=' + j,
        { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ session: (typeof TursoDB !== 'undefined' && TursoDB.sessionToken) ? TursoDB.sessionToken() : '' }) });
      d = await resp.json().catch(() => null);
      if (!resp.ok || !d || d.error) {
        return { ok: false, motif: 'refus', detail: (d && d.error) || ('HTTP ' + resp.status) };
      }
    } catch (e) { return { ok: false, motif: 'reseau', detail: (e && e.message) || '' }; }
    const t = d.totals || {};
    const bal = d.balance || null;
    const soldeOk = bal && bal.balance != null && bal.balance !== '';
    return {
      ok: true,
      jours: j,
      totaux: {
        appels: _statsNombre(t.total), entrants: _statsNombre(t.inbound),
        repondus: _statsNombre(t.answered), manques: _statsNombre(t.missed),
        minutes: _statsNombre(t.minutes), dureeMoyenne: _statsDuree(t.avgSec),
        cout: _statsArgentUS(t.cost),
      },
      // Le solde prépayé : quand il tombe à zéro, la ligne cesse de répondre.
      // Absent, on le DIT — un solde vide n'est pas un solde nul.
      solde: soldeOk
        ? (((bal.currency || 'USD') === 'USD')
            ? _argentCadUs(bal.balance, 2)
            : (Number(bal.balance).toFixed(2).replace('.', ',') + ' ' + (bal.currency || '')))
        : '',
      serie: (Array.isArray(d.series) ? d.series : []).map((s) => ({
        date: s.date || '', appels: _statsNombre(s.count) })),
      appels: (Array.isArray(d.calls) ? d.calls : []).map((x) => ({
        de: x.from || '—',
        sens: _PH_SENS[x.direction] || (String(x.direction || '').indexOf('outbound') === 0 ? 'sortant' : (x.direction || '—')),
        statut: _PH_STATUTS[x.status] || x.status || '—',
        duree: _statsNombre(x.duration),
        cout: (x.price != null && x.price !== '') ? _argentCadUs(x.price, 4) : '',
        date: String(x.startTime || '').replace('T', ' ').replace(/\+.*$/, ''),
      })),
    };
  };
const _PINC_KEY = 'elg_privacy_incidents';
const _pincGet = () => { try { const a = JSON.parse(localStorage.getItem(_PINC_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
const _pincPurger = (list) => {
    const cutoff = Date.now() - 5 * 365.25 * 24 * 3600 * 1000;
    return list.filter(x => { const t = Date.parse(x.knownAt || x.createdAt || ''); return isNaN(t) || t >= cutoff; });
  };
const SECINC_STEPS = [
    { key: 'ident', label: 'Identification', icon: '🧭', fields: [
      ['ref',          'Référence interne', 'text', { ph: 'Ex. : INC-2026-001 (facultatif)' }],
      ['occurredAt',   'Date ou période de survenance', 'date'],
      ['knownAt',      'Date de prise de connaissance', 'date', { required: true, hint: 'Obligatoire — c’est elle qui fait courir les délais légaux.' }],
      ['detectedBy',   'Découvert par (personne ou système)', 'text'],
      ['incidentType', 'Type d’incident', 'select', { options: [['','—'],['perte','Perte de renseignements'],['vol','Vol'],['acces','Accès non autorisé'],['communication','Communication non autorisée'],['destruction','Destruction / altération'],['malware','Rançongiciel / logiciel malveillant'],['hameconnage','Hameçonnage'],['erreur','Erreur d’envoi / de manipulation'],['autre','Autre']] }],
    ]},
    { key: 'people', label: 'Renseignements & personnes', icon: '👥', fields: [
      ['info',          'Renseignements personnels visés (ou motif si impossible à préciser)', 'textarea'],
      ['dataCategories','Catégories de données touchées (nom, courriel, adresse, paiement, santé…)', 'textarea'],
      ['sensitive',     'Renseignements sensibles en cause ?', 'select', { options: [['','—'],['non','Non'],['oui','Oui']] }],
      ['peopleCount',   'Nombre de personnes concernées (approximation acceptée)', 'text'],
      ['peopleType',    'Personnes concernées (clients, employés, fournisseurs…)', 'text'],
    ]},
    { key: 'circ', label: 'Circonstances', icon: '🔎', fields: [
      ['circumstances',  'Circonstances de l’incident (déroulement)', 'textarea'],
      ['cause',          'Cause probable', 'textarea'],
      ['systemsAffected','Systèmes / supports touchés (base de données, courriel, papier, appareil…)', 'text'],
      ['containedAt',    'Date de confinement / fin de l’incident', 'date'],
    ]},
    { key: 'risk', label: 'Évaluation du risque', icon: '⚖️', fields: [
      ['seriousRisk', 'Risque de préjudice sérieux ?', 'select', { options: [['non','Non'],['oui','Oui'],['evaluation','En cours d’évaluation']] }],
      ['riskReason',  'Motifs de cette conclusion (sensibilité, probabilité d’utilisation malveillante…)', 'textarea'],
      ['harmType',    'Préjudices possibles (fraude, usurpation, humiliation, perte financière…)', 'textarea'],
    ]},
    { key: 'notif', label: 'Mesures & avis', icon: '📣', fields: [
      ['measures',          'Mesures prises pour réduire ou éviter le préjudice', 'textarea'],
      ['caiNotified',       'Avis à la Commission d’accès à l’information (CAI) ?', 'select', { options: [['','—'],['nonrequis','Non requis'],['oui','Oui, transmis'],['prevu','À faire']] }],
      ['caiNotifiedAt',     'Date de l’avis à la CAI', 'date'],
      ['peopleNotified',    'Avis aux personnes concernées ?', 'select', { options: [['','—'],['nonrequis','Non requis'],['oui','Oui, transmis'],['prevu','À faire']] }],
      ['peopleNotifiedAt',  'Date de l’avis aux personnes', 'date'],
      ['notificationMethod','Moyen d’avis utilisé (courriel, lettre, avis public…)', 'text'],
      ['otherNotified',     'Autres organismes avisés (corps policier, institutions…)', 'text'],
    ]},
    { key: 'follow', label: 'Suivi & clôture', icon: '✅', fields: [
      ['status',      'État du dossier', 'select', { options: [['ouvert','Ouvert / en cours'],['surveille','Sous surveillance'],['clos','Clôturé']] }],
      ['responsible', 'Responsable du dossier', 'text'],
      ['preventive',  'Mesures préventives pour éviter la récurrence', 'textarea'],
      ['notes',       'Notes internes', 'textarea'],
    ]},
  ];
const _secIncAllFields = () => SECINC_STEPS.reduce((a, s) => a.concat(s.fields), []);
const _secIncOptLabel = (field, val) => {
    const opt = field[3]; if (!opt || !opt.options) return String(val || '');
    const m = opt.options.find(o => String(o[0]) === String(val || ''));
    return m ? m[1] : String(val || '');
  };
const _secIncTypeLabel = (inc) => {
    const f = SECINC_STEPS[0].fields.find(x => x[0] === 'incidentType');
    const l = f ? _secIncOptLabel(f, inc.incidentType) : '';
    return l || '—';
  };
const _incidentsDonnees = () => {
    const list = _pincGet().slice().sort((a, b) => String(b.knownAt || b.createdAt || '').localeCompare(String(a.knownAt || a.createdAt || '')));
    const etapes = SECINC_STEPS.map(s => ({
      cle: s.key, label: s.label, icone: s.icon,
      champs: s.fields.map(f => {
        const o = f[3] || {};
        return { cle: f[0], label: f[1], type: f[2],
          options: o.options || null, requis: !!o.required,
          indice: o.hint || '', exemple: o.ph || '', defaut: o.default || '' };
      })
    }));
    // Les lignes du tableau sont préparées ICI : les libellés d'option, le type
    // et les pastilles sortent des mêmes fonctions que l'écran web.
    const lignes = list.map(i => ({
      id: i.id, knownAt: i.knownAt || '', occurredAt: i.occurredAt || '',
      ref: i.ref || '', type: _secIncTypeLabel(i),
      peopleCount: i.peopleCount || '', seriousRisk: i.seriousRisk || 'non',
      status: i.status || 'ouvert',
      cai: i.caiNotifiedAt || (i.caiNotified === 'nonrequis' ? 'Non requis' : i.caiNotified === 'prevu' ? 'À faire' : ''),
    }));
    return {
      ok: true,
      peutModifier: _hp('security-incidents:edit'),
      peutSupprimer: _hp('security-incidents:delete'),
      etapes, lignes, incidents: list,
      stats: {
        total: list.length,
        ouverts: list.filter(i => (i.status || 'ouvert') !== 'clos').length,
        serieux: list.filter(i => i.seriousRisk === 'oui').length,
        caiAFaire: list.filter(i => i.caiNotified === 'prevu').length,
      },
    };
  };
const _incidentEcrireCoeur = async (id, d) => {
    const src = d || {};
    const rec = { id: id || ('inc_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)) };
    // ⚠ On ne recopie QUE les champs déclarés : un objet reçu du pont ne doit
    // pas pouvoir semer des clés arbitraires dans le registre.
    _secIncAllFields().forEach(([k]) => { rec[k] = String(src[k] == null ? '' : src[k]).trim(); });
    if (!rec.knownAt) return { ok: false, motif: 'invalide', detail: 'La date de prise de connaissance est obligatoire.' };
    rec.updatedAt = new Date().toISOString();
    const list = _pincGet();
    const i = list.findIndex(x => x.id === rec.id);
    if (id && i < 0) return { ok: false, motif: 'introuvable' };
    const avant = JSON.stringify(list);
    const attendu = i >= 0 ? (src._attendu != null ? String(src._attendu) : String(list[i].updatedAt || '')) : null;
    if (i >= 0) list[i] = { ...list[i], ...rec }; else { rec.createdAt = rec.updatedAt; list.push(rec); }
    const purgee = _pincPurger(list);
    const entree = purgee.find(x => x.id === rec.id) || (i >= 0 ? list[i] : rec);
    try { TursoDB.setLocalOnly(_PINC_KEY, purgee); } catch (e) {}
    const okSrv = await TursoDB.configListUpsert('privacy_incidents', attendu === null ? entree : Object.assign({}, entree, { _attendu: attendu }));
    if (!okSrv) {
      try { TursoDB.setLocalOnly(_PINC_KEY, JSON.parse(avant)); } catch (e) {}
      const m = (TursoDB.lastListError && TursoDB.lastListError()) || '';
      return { ok: false, motif: /incident_modifie/.test(m) ? 'concurrence' : 'nuage', detail: m };
    }
    // Les entrées purgées (rétention) partent ensuite, une par une.
    list.filter(x => !purgee.some(y => y.id === x.id)).forEach(x => { try { TursoDB.configListRemove('privacy_incidents', x.id); } catch (e) {} });
    return { ok: true, mode: i >= 0 ? 'edit' : 'create', id: rec.id, ..._incidentsDonnees() };
  };
const _incidentSupprimerCoeur = async (id) => {
    const list = _pincGet();
    if (!list.some(x => x.id === id)) return { ok: false, motif: 'introuvable' };
    const okSrv = await TursoDB.configListRemove('privacy_incidents', id);
    if (!okSrv) return { ok: false, motif: 'nuage', detail: (TursoDB.lastListError && TursoDB.lastListError()) || '' };
    try { TursoDB.setLocalOnly(_PINC_KEY, _pincGet().filter(x => x.id !== id)); } catch (e) {}
    return { ok: true, ..._incidentsDonnees() };
  };
const _returnDeadline = (r) => {
    const order = DB.getOrders().find(o => o.id === r.orderId);
    const refDate = DB.getReturnRefDate(order);
    return new Date(new Date(refDate).getTime() + DB.getReturnPolicyConfig().windowDays * 86400000);
  };
const _RET_EXPIRING_SOON_DAYS = 3;
const _isReturnExpiringSoon = (r) => {
    if (!['approved','in_transit'].includes(r.status)) return false;
    const daysLeft = (_returnDeadline(r).getTime() - Date.now()) / 86400000;
    return daysLeft >= 0 && daysLeft <= _RET_EXPIRING_SOON_DAYS;
  };
const _RET_LIBELLES = { awaiting_photo: 'Photo requise', pending: 'En attente', approved: 'Approuvée',
    rejected: 'Rejetée', in_transit: 'En transit', received: 'Reçu — en traitement',
    refunded: 'Remboursée', completed: 'Complétée', disputed: 'En attente d’analyse' };
const _retourLigne = (r) => ({
    id: r.id, commande: r.orderNum || r.orderId || '',
    client: r.customerName || 'Client', courriel: r.customerEmail || '',
    motif: r.reason || '', statut: r.status || '',
    statutLibelle: _RET_LIBELLES[r.status] || r.status || '',
    date: r.createdAt || '',
    expireBientot: !!_isReturnExpiringSoon(r),
    expireLe: _isReturnExpiringSoon(r) ? _returnDeadline(r).toLocaleDateString('fr-CA') : '',
    expireAuto: !!r.autoRejectedExpired,
    suivi: r.trackingNumber || '',
    etiquette: r.cpLabelPdf ? 'reelle' : (r.labelPdfDataUrl ? 'generee' : ''),
    fraisBoutique: r.shippingPaidBy === 'store',
  });
return { _colEcrire, CAT_LABELS, _archiveReactiverCoeur, _archivesDonnees, _codesbarresDonnees, _incidentEcrireCoeur, _incidentSupprimerCoeur, _incidentsDonnees, _produitLigne, _produitsDonnees, _sendDeliveryEmail, _sendShippingEmail, _statsGaCoeur, _statsTelephonieCoeur, _tableauVivant, _verrousCoeur, _rafraichirSiSection, _lockRenewStop };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const verrouPrendre = env.verrouPrendre;
const _cfgComms     = () => _droit('config-comms');
const _caisseNipMotif = (e) => {
    const st = e && e.status, m = String((e && e.message) || '');
    if (st === 401) return 'session';
    if (st === 403) return m === 'role_perime' ? 'role_perime' : (m === 'droit_insuffisant' ? 'droit' : 'superadmin_requis');
    return 'reseau';
  };
const _nipQuels = ['caisse', 'photos', 'frais'];
const _nipChef = () => { try { const c = Staff.getCurrentStaff && Staff.getCurrentStaff(); return !!(c && String(c.role || '').toLowerCase() === 'superadmin'); } catch (e) { return false; } };
const _nipLigne = (x) => ({ defini: !!(x && x.defini), pose: String((x && x.pose) || ''), par: String((x && x.par) || ''),
    bloqueMinutes: +(x && x.bloqueMinutes) || 0, min: +(x && x.min) || 4, max: +(x && x.max) || 8 });
const _nipEtatPublic = (r) => ({ ok: true, caisse: _nipLigne(r.caisse), photos: _nipLigne(r.photos), frais: _nipLigne(r.frais),
    atelier: { proteges: +((r.atelier || {}).proteges) || 0, modeles: +((r.atelier || {}).modeles) || 0 },
    urgence: { actif: !!((r.urgence || {}).actif) } });
const nipEtat = async () => {
    if (!_session()) return _non('session');
    if (!_nipChef()) return _non('superadmin_requis');
    if (typeof TursoDB === 'undefined' || !TursoDB.nipEtat) return _non('indisponible');
    try { const r = await TursoDB.nipEtat(); return (r && r.ok === true) ? _nipEtatPublic(r) : _non('echec'); }
    catch (e) { return { ok: false, motif: _caisseNipMotif(e) }; }
  };
const nipEcrire = async (quel, nip) => {
    if (!_session()) return _non('session');
    if (!_nipChef()) return _non('superadmin_requis');
    if (_nipQuels.indexOf(String(quel || '')) < 0) return _non('nip_inconnu');
    if (typeof TursoDB === 'undefined' || !TursoDB.nipEcrire) return _non('indisponible');
    try {
      const r = await TursoDB.nipEcrire(String(quel), String(nip == null ? '' : nip).slice(0, 12));
      if (r && r.ok === true) return _nipEtatPublic(r);
      return { ok: false, motif: (r && r.motif) || 'echec', min: r && r.min, max: r && r.max };
    } catch (e) { return { ok: false, motif: _caisseNipMotif(e) }; }
  };
const nipRetirer = async (quel) => {
    if (!_session()) return _non('session');
    if (!_nipChef()) return _non('superadmin_requis');
    if (_nipQuels.indexOf(String(quel || '')) < 0) return _non('nip_inconnu');
    if (typeof TursoDB === 'undefined' || !TursoDB.nipRetirer) return _non('indisponible');
    try { const r = await TursoDB.nipRetirer(String(quel)); return (r && r.ok === true) ? _nipEtatPublic(r) : _non('echec'); }
    catch (e) { return { ok: false, motif: _caisseNipMotif(e) }; }
  };
const _cmdDroit = () => _droit('orders') || _droit('orders:edit') || _droit('shipping');
const _sansAccent = (x) => String(x == null ? '' : x).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const recherchePartout = (q) => {
    if (!_session()) return _non('session');
    const mots = _sansAccent(q).trim().split(/\s+/).filter(Boolean);
    if (!mots.length || mots.join('').length < 2) return { ok: true, resultats: [] };
    const tient = (...champs) => { const t = _sansAccent(champs.filter(Boolean).join(' ')); return mots.every((m) => t.indexOf(m) >= 0); };
    const R = [], MAX = 5;
    if (_cmdDroit()) {
      let L = []; try { L = DB.getOrders() || []; } catch (e) { L = []; }
      L.filter((o) => { const sh = o.shipping || {}; return tient(o.orderNumber, o.id, sh.firstName, sh.lastName, sh.email, sh.phone, o.trackingNumber, o.encan && o.encan.pseudo); })
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, MAX)
        .forEach((o) => { const sh = o.shipping || {};
          R.push({ sorte: 'commande', id: o.id, titre: o.orderNumber || o.id,
            sous: [((sh.firstName || '') + ' ' + (sh.lastName || '')).trim(), o.createdAt ? String(o.createdAt).slice(0, 10) : ''].filter(Boolean).join(' · '),
            montant: Number(o.total) || 0, statut: o.status || '', ouvrir: 'commandes:ouvrirDetail' }); });
    }
    if (_droit('customers')) {
      let L = []; try { L = DB.getUsers() || []; } catch (e) { L = []; }
      L.filter((u) => tient(u.firstName, u.lastName, u.name, u.email, u.phone)).slice(0, MAX)
        .forEach((u) => R.push({ sorte: 'client', id: u.id, titre: (((u.firstName || '') + ' ' + (u.lastName || '')).trim() || u.name || u.email || u.id),
          sous: [u.email, u.phone].filter(Boolean).join(' · '), ouvrir: 'clients:ouvrir' }));
    }
    if (_droit('products')) {
      let L = []; try { L = DB.getProducts() || []; } catch (e) { L = []; }
      L.filter((p) => tient(p.name, p.sku, p.category, p.brand)).slice(0, MAX)
        .forEach((p) => R.push({ sorte: 'produit', id: p.id, titre: p.name || p.id,
          sous: [p.sku, p.category].filter(Boolean).join(' · '), montant: Number(p.price) || 0,
          image: (Array.isArray(p.images) && /^https:/.test(p.images[0] || '')) ? p.images[0] : '', ouvrir: 'produits:ouvrir' }));
    }
    if (_cmdDroit() || _droit('billing')) {
      let L = []; try { L = DB.getInvoices() || []; } catch (e) { L = []; }
      L.filter((i) => !i.archived && tient(i.invoiceNumber, i.orderNumber, i.customerName, i.customerEmail))
        .sort((a, b) => new Date(b.issuedAt) - new Date(a.issuedAt)).slice(0, MAX)
        .forEach((i) => R.push({ sorte: 'facture', id: i.id, titre: i.invoiceNumber || i.id,
          sous: [i.customerName, i.orderNumber].filter(Boolean).join(' · '), montant: Number(i.total) || 0, statut: i.status || '', ouvrir: 'factures:ouvrir' }));
    }
    /* (2026-11-19, sa demande : « la recherche doit pouvoir chercher partout, même dans les données — ça ne sort pas mes
       dépenses ») Les DÉPENSES : description, fournisseur, notes, montant. Même droit que l'écran des dépenses. */
    if (_droit('expenses') && typeof Expenses !== 'undefined' && Expenses.getExpenses) {
      let L = []; try { L = Expenses.getExpenses() || []; } catch (e) { L = []; }
      L.filter((x) => tient(x.description, x.supplier, x.notes, x.amount, x.date))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))).slice(0, MAX)
        .forEach((x) => R.push({ sorte: 'depense', id: x.id, titre: x.description || x.supplier || x.id,
          sous: [x.supplier, x.date].filter(Boolean).join(' · '), montant: Number(x.amount) || 0, ouvrir: 'depenses:ouvrir' }));
    }
    return { ok: true, resultats: R };
  };
const _lotVerdict = (r) => {
    if (!r) return _non('echec');
    const v = { ok: r.confirmes > 0 || r.demandes === 0, n: r.confirmes, demandes: r.demandes,
      nonConfirmes: (r.echecs || []).length };
    if (!r.local) { v.quota = true; v.motifLocal = 'quota'; }
    if (!v.ok) { v.motif = 'serveur'; v.detail = v.nonConfirmes + ' modification(s) refusée(s) ou injoignable(s) — rien n’a été confirmé par le serveur.'; }
    return v;
  };
const _lot = async (changes) => {
    if (DB.updateProductsLot) return _lotVerdict(await DB.updateProductsLot(changes));
    // Repli (module de données ancien) : l'ancienne boucle, sans garantie.
    changes.forEach((c) => DB.updateProduct(c.id, c.data));
    return { ok: true, n: changes.length, demandes: changes.length, nonConfirmes: 0 };
  };
const _r2p = (x) => Math.round(x * 100) / 100;
const produitsLot = async (ids, quoi) => {
    if (!_session()) return _non('session');
    if (!_droit('products:edit')) return _non('droit');
    const liste = Array.isArray(ids) ? [...new Set(ids.filter(Boolean).map(String))] : [];
    if (!liste.length) return _non('aucun_produit');
    const q = quoi || {}, action = String(q.action || '');
    const par = {};
    (DB.getProducts() || []).forEach((p2) => { par[p2.id] = p2; });
    const vise = liste.filter((id) => par[id]);
    let changes = [];
    if (action === 'categorie') {
      const cle = String(q.valeur || '');
      const connues = new Set((DB.getInvCats() || []).map((c) => c.catKey).filter(Boolean));   // les mêmes clés que la liste de la fenêtre
      if (!cle || (connues.size && !connues.has(cle))) return _non('categorie_inconnue');
      changes = vise.map((id) => ({ id, data: { category: cle } }));
    } else if (action === 'prix') {
      const pct = Number(q.valeur && q.valeur.pct), n99 = !!(q.valeur && q.valeur.arrondi99);
      if (!isFinite(pct) || pct === 0 || pct < -90 || pct > 200) return _non('valeur');
      const k = 1 + pct / 100;
      const arr = (x) => { let v = _r2p(x); if (n99) v = Math.max(0.99, Math.floor(v) + 0.99); return Math.max(0.99, v); };
      changes = vise.map((id) => {
        const p2 = par[id], data = { price: arr((+p2.price || 0) * k) };
        if (p2.salePrice && +p2.salePrice < +p2.price) data.salePrice = Math.min(arr(+p2.salePrice * k), _r2p(data.price - 0.01));
        return { id, data };
      });
    } else if (action === 'solde') {
      const pct = Number(q.valeur);
      if (!isFinite(pct) || pct < 0 || pct > 90) return _non('valeur');
      changes = vise.map((id) => {
        const p2 = par[id];
        return { id, data: { salePrice: pct > 0 ? Math.max(0.99, _r2p((+p2.price || 0) * (1 - pct / 100))) : null } };
      });
    } else return _non('action_inconnue');
    const r = await _lot(changes);
    return Object.assign(r, { action });
  };
const produitsListe = (f) => {
    if (!_session()) return _non('session');
    if (!_droit('products')) return _non('droit');
    let d = null;
    try { d = Admin._produitsDonnees(f || {}); } catch (e) { return _non('echec'); }
    if (!d) return _non('echec');
    const cats = (DB.getInvCats() || []).map((c) => ({
      cle: c.catKey, nom: c.name || (Admin.CAT_LABELS || {})[c.catKey] || c.catKey }));
    return {
      ok: true,
      lignes: d.pageItems.map((p) => Admin._produitLigne(p, d.cartByProd)),
      total: d.totalItems, pages: d.totalPages, page: d.safePage,
      cats, etiquettes: d.allTags, aFinal: d.hasFinal, aLiq: d.hasLiq,
      stats: d.stats,
      // « Vente finale en lot » vit dans cette fenêtre depuis le 2026-10-12 : même droit que stock:venteFinale.
      peutVenteFinale: !!_droit('inventory:edit'),
      // Les gestes groupés catégorie / prix / solde (2026-10-27) : le droit de modifier les produits.
      peutLot: !!_droit('products:edit'),
    };
  };
const produitsOuvrir = (id) => {
    if (!_session()) return _non('session');
    if (!_droit('products')) return _non('droit');
    if (!DB.getProductById(String(id || ''))) return _non('introuvable');
    return _ouvrirFenetre('produit', id);
  };
const produitsNouveau = () => {
    if (!_session()) return _non('session');
    if (!_droit('products:add')) return _non('droit');
    return _ouvrirFenetre('produit', '');
  };
const collectionsListe = () => {
    if (!_session()) return _non('session');
    if (!_droit('collections')) return _non('droit');
    let cols = [];
    try { cols = DB.getCollections() || []; } catch (e) { cols = []; }
    const lignes = cols.slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((c) => ({
        id: c.id, nom: c.name || '',
        saison: [c.season, c.year].filter(Boolean).join(' '),
        articles: (c.productIds || []).length,
        active: !!c.active, description: c.description || '', cree: c.createdAt || '',
      }));
    return { ok: true, lignes };
  };
const collectionsOuvrir = (id) => {
    if (!_session()) return _non('session');
    if (!_droit('collections:edit')) return _non('droit');
    let c = null;
    try { c = (DB.getCollections() || []).find((x) => x.id === String(id || '')) || null; } catch (e) { c = null; }
    if (!c) return _non('introuvable');
    return _ouvrirFenetre('collection', c.id);
  };
const collectionsNouvelle = () => {
    if (!_session()) return _non('session');
    if (!_droit('collections:add')) return _non('droit');
    return _ouvrirFenetre('collection', '');
  };
const codesbarresListe = (f) => {
    if (!_session()) return _non('session');
    if (!_droit('inventory')) return _non('droit');
    let d = null;
    try { d = Admin._codesbarresDonnees(f || {}); } catch (e) { return _non('echec'); }
    if (!d) return _non('echec');
    const cats = (DB.getInvCats() || []).map((c) => ({
      cle: c.catKey, nom: c.name || (Admin.CAT_LABELS || {})[c.catKey] || c.catKey }));
    return {
      ok: true,
      lignes: d.pageItems.map((p) => {
        const L = Admin._produitLigne(p);
        return { id: p.id, sku: p.sku || '', nom: L.nom, categorie: L.categorie, image: L.image || '',
          couleurCat: L.couleurCat || '', stock: L.stockTotal, bas: L.variantesBas > 0 };
      }),
      total: d.totalItems, pages: d.totalPages, page: d.safePage, cats,
    };
  };
const statsGa = async (plage) => {
    if (!_session()) return _non('session');
    if (!_droit('analytics') && !_cfgComms()) return _non('droit');
    let r = null;
    try { r = await Admin._statsGaCoeur(plage); } catch (e) { r = null; }
    /* LA CONVERSION (2026-10-27) : les commandes EN LIGNE (ni comptoir, ni annulées) de la même période, pour la
       rapporter aux sessions de Google Analytics. Seulement pour qui lit les commandes. */
    if (r && r.ok && _cmdDroit()) {
      try {
        const n = { '7d': 7, '30d': 30, '90d': 90 }[String(plage || '7d')] || 7;
        const debut = new Date(); debut.setHours(0, 0, 0, 0); debut.setDate(debut.getDate() - (n - 1));
        r.commandesEnLigne = (DB.getOrders() || []).filter(o => !o.posSale && o.status !== 'cancelled'
          && new Date(o.createdAt) >= debut).length;
      } catch (e) {}
    }
    return r || _non('echec');
  };
const statsTelephonie = async (jours) => {
    if (!_session()) return _non('session');
    if (!_droit('analytics') && !_cfgComms()) return _non('droit');
    let r = null;
    try { r = await Admin._statsTelephonieCoeur(jours); } catch (e) { r = null; }
    return r || _non('echec');
  };
const archivesListe = () => {
    if (!_session()) return _non('session');
    if (!_droit('orders')) return _non('droit');
    let d = null;
    try { d = Admin._archivesDonnees(); } catch (e) { d = null; }
    if (!d) return _non('echec');
    return { ok: true, peutRembourser: d.peutRembourser, peutReactiver: d.peutReactiver,
      commandes: d.commandes, retours: d.retours, factures: d.factures,
      remboursements: d.remboursements };
  };
const archivesReactiver = (id, remboursement) => {
    if (!_session()) return _non('session');
    if (!_droit(remboursement ? 'refunds:add' : 'orders:edit')) return _non('droit');
    let r = null;
    try { r = Admin._archiveReactiverCoeur(String(id || ''), !!remboursement); } catch (e) { r = null; }
    if (!r) return _non('echec');
    if (r.ok && remboursement) _ouvrirFenetre('commande', String(id || ''));
    return r;
  };
const archivesOuvrir = (quoi, id) => {
    if (!_session()) return _non('session');
    if (quoi === 'retour') {
      if (!_droit('returns-mgmt')) return _non('droit');
      return _ouvrirFenetre('retour', String(id || ''));
    }
    if (quoi === 'facture') {
      if (!_cmdDroit() && !_droit('billing')) return _non('droit');
      return _ouvrirFenetre('facture', String(id || ''));
    }
    if (!_droit('orders')) return _non('droit');
    return _ouvrirFenetre('commande', String(id || ''));
  };
const _sv = () => (typeof SecondeVie !== 'undefined') ? SecondeVie : null;
const secondeVieDonnees = (filtre) => {
    if (!_session()) return _non('session');
    if (!_droit('returns-mgmt') && !_droit('config-shipping')) return _non('droit');
    if (!_sv()) return _non('indisponible');
    try { return _sv().donnees(filtre); } catch (e) { return _non('echec'); }
  };
const secondeVieTraiter = async (id, action, montant, motif) => {
    if (!_session()) return _non('session');
    if (!_droit('returns-mgmt:edit') && !_droit('refunds:add')) return _non('droit');
    if (!_sv()) return _non('indisponible');
    try { return await _sv().traiter(id, action, montant, motif); } catch (e) { return _non('echec'); }
  };
const secondeVieRegler = async (saisie) => {
    if (!_session()) return _non('session');
    if (!_droit('config-shipping:edit')) return _non('droit');
    if (!_sv()) return _non('indisponible');
    try { return await _sv().reglagesEcrire(saisie || {}); } catch (e) { return _non('echec'); }
  };
const codesbarresProduit = (pid) => {
    if (!_session()) return _non('session');
    if (!_droit('inventory')) return _non('droit');
    let p = null;
    try { p = DB.getProductById(String(pid || '')) || null; } catch (e) { p = null; }
    if (!p) return _non('introuvable');
    if (!p.sku) return _non('sans_sku');
    const stock = (p.stock && typeof p.stock === 'object' && !Array.isArray(p.stock)) ? p.stock : {};
    const variantes = [];
    (p.sizes || []).forEach((s) => (p.colors || []).forEach((c) => {
      variantes.push({ taille: s, couleur: c, couleurLibelle: c, sku: DB.variantSku(p, s, c),
        stock: parseInt(stock[s + '-' + c], 10) || 0 });
    }));
    return { ok: true, id: p.id, nom: p.name || '', variantes };
  };
const identite = () => {
    const s = _session();
    if (!s) return _non('session');
    return {
      ok: true,
      nom: [s.firstName, s.lastName].filter(Boolean).join(' ') || 'Utilisateur',
      role: s.roleLabel || s.role || '',
    };
  };
const collectionContexte = () => {
    if (!_session()) return _non('session');
    if (!_droit('collections')) return _non('droit');
    let produits = [];
    try {
      produits = (DB.getProducts() || [])
        .filter((p) => p && p.active !== false)
        .map((p) => ({ id: p.id, nom: p.name, categorie: p.category || '' }))
        .sort((a, b) => String(a.nom).localeCompare(String(b.nom), 'fr'));
    } catch { produits = []; }
    const an = new Date().getFullYear();
    return {
      ok: true,
      produits,
      saisons: ['', 'Printemps', 'Été', 'Automne', 'Hiver'],
      annees: [an - 1, an, an + 1, an + 2],
      anneeParDefaut: an,
      peutAjouter: _droit('collections:add'),
      peutModifier: _droit('collections:edit'),
    };
  };
const collectionLire = (id) => {
    if (!_session()) return _non('session');
    if (!_droit('collections')) return _non('droit');
    if (!id) return { ok: true, fiche: null };
    let c = null;
    try { c = (DB.getCollections() || []).find((x) => x && x.id === String(id)) || null; } catch { c = null; }
    if (!c) return _non('introuvable');
    return { ok: true, fiche: c };
  };
const collectionEnregistrer = async (id, saisie) => {
    if (!_session()) return _non('session');
    const modif = !!id;
    if (!_droit(modif ? 'collections:edit' : 'collections:add')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._colEcrire) return _non('indisponible');
    const d = (saisie && typeof saisie === 'object') ? saisie : {};
    if (!String(d.name || '').trim()) return _non('nom_requis');

    if (modif) {
      const v = await verrouPrendre('collections', String(id));
      if (!v.ok) return v;
      if (!v.obtenu) return { ok: false, motif: 'verrou', parQui: v.parQui || '' };
    }

    let r;
    try { r = await Admin._colEcrire(modif ? String(id) : null, d); }
    catch { return _non('echec'); }
    if (!r || !r.ok) return r || _non('echec');
    // Pas de navigation : la fenêtre principale reste où elle était, et ne se
    // rafraîchit que si elle montre déjà les collections (même règle que le
    // produit).
    try { if (Admin._rafraichirSiSection) Admin._rafraichirSiSection(['collections']); } catch {}
    try { if (modif && Admin._lockRenewStop) Admin._lockRenewStop(); } catch {}
    return { ok: true, modifie: modif };
  };
const telIaJournal = async () => {
    if (!_session()) return _non('session');
    if (!_cfgComms()) return _non('droit');
    try {
      const r = await fetch('ia-texte-proxy.php?action=appels', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || !j.ok) return { ok: false, motif: 'refus', detail: (j && j.error) || ('HTTP ' + r.status) };
      return { ok: true, appels: Array.isArray(j.appels) ? j.appels : [], mois: j.mois || { appels: 0, cout: 0 } };
    } catch (e) { return { ok: false, motif: 'reseau', detail: String((e && e.message) || e) }; }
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
const telResume     = ()  => _telRelais('twilio-api.php?action=summary');
const telSmsEnvoyer = (a) => _telRelais('twilio-api.php?action=sms-send', { to: (a && a.to) || '', body: (a && a.body) || '', cle: (a && a.cle) || '' }, true);
const telSmsLu      = (a) => _telRelais('twilio-api.php?action=sms-read',   { id: (a && a.id) || '' }, true);
const telSmsSuppr   = (a) => _telRelais('twilio-api.php?action=sms-delete', { id: (a && a.id) || '' }, true);
const telSmsPage = async (a) => {
    const parPage = Math.max(5, Math.min(100, parseInt(a && a.parPage, 10) || 30));
    const page = Math.max(0, parseInt(a && a.page, 10) || 0);
    const r = await _telRelais('twilio-api.php?action=sms-page&n=' + parPage + '&depuis=' + (page * parPage), {});
    if (!r || !r.ok) return r;
    const total = Math.max(0, parseInt(r.total, 10) || 0);
    return Object.assign(r, { pagine: true, page, parPage, total, pages: Math.max(1, Math.ceil(total / parPage)) });
  };
const telVmLu       = (a) => _telRelais('twilio-api.php?action=vm-read',    { id: (a && a.id) || '' }, true);
const telVmSuppr    = (a) => _telRelais('twilio-api.php?action=vm-delete',  { id: (a && a.id) || '' }, true);
const _asGarde = () => {
    if (!_session()) return _non('session');
    if (typeof Assistante === 'undefined') return _non('indisponible');
    if (!Assistante._droit()) return _non('droit');
    return null;
  };
const assistanteDemander = async (question, historique) => {
    const g = _asGarde(); if (g) return g;
    try { return await Assistante.demander(question, historique); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const CLE_BROUILLONS = 'elg_win_drafts';
const BR_TTL_DEFAUT = 12 * 60;
const BR_TTL_MAX = 24 * 60;
const _brsTout = () => {
    try { return JSON.parse(localStorage.getItem(CLE_BROUILLONS) || '{}') || {}; }
    catch { return {}; }
  };
const _brsEcrire = (tout) => {
    try { localStorage.setItem(CLE_BROUILLONS, JSON.stringify(tout)); return true; }
    catch { return false; }
  };
const CLE_BR_PROFIL = 'elg_win_drafts_profil';
const CLE_BR_JETONS = 'elg_win_drafts_jetons';
const _brsJetons = () => { try { const j = JSON.parse(localStorage.getItem(CLE_BR_JETONS) || '{}'); return (j && typeof j === 'object') ? j : {}; } catch { return {}; } };
const _brsJeton = (profil) => {
    const j = _brsJetons();
    const deja = Object.keys(j).find((k) => j[k] && j[k].p === profil);
    if (deja) return deja;
    let alea = '';
    try { alea = Array.from(crypto.getRandomValues(new Uint8Array(12))).map((b) => b.toString(16).padStart(2, '0')).join(''); }
    catch { alea = Math.random().toString(36).slice(2) + Date.now().toString(36); }
    const neuf = 'brj_' + alea;
    j[neuf] = { p: profil, t: Date.now() };
    const cles = Object.keys(j).sort((a, b) => (j[a].t || 0) - (j[b].t || 0));
    while (cles.length > 200) delete j[cles.shift()];
    try { localStorage.setItem(CLE_BR_JETONS, JSON.stringify(j)); } catch {}
    return neuf;
  };
const _brsProfil = (fourni) => {
    if (fourni) { const e = _brsJetons()[String(fourni)]; if (e && e.p) return String(e.p); }
    const st = _session();
    if (st && st.id) {
      try { localStorage.setItem(CLE_BR_PROFIL, String(st.id)); } catch {}
      return String(st.id);
    }
    try { return String(localStorage.getItem(CLE_BR_PROFIL) || 'default'); }
    catch { return 'default'; }
  };
const _brsCase = (portee, cle) => String(portee || '') + '|' + String(cle || '__new__');
const _brsMenage = (tout, profil) => {
    const p = tout[profil]; if (!p) return false;
    let change = false;
    Object.keys(p).forEach((k) => {
      const d = p[k];
      const ttl = Math.min(BR_TTL_MAX, Math.max(1, (d && d.ttlMin) || BR_TTL_DEFAUT)) * 60000;
      if (!d || !d.ts || (Date.now() - d.ts) > ttl) { delete p[k]; change = true; }
    });
    if (!Object.keys(p).length) { delete tout[profil]; change = true; }
    return change;
  };
const courrielsExemples = async () => {
    const TYPES = [
      ['commande', '', 'Confirmation de commande'], ['commande', 'comptoir', 'Achat au comptoir'], ['bienvenue', '', 'Code de bienvenue'],
      ['carte_cadeau', '', 'Carte-cadeau (reçue et à activer)'], ['carte_activee', '', 'Carte-cadeau activée'], ['sondage', '', 'Sondage'],
      ['retour', '', 'Demande de retour reçue'], ['mot_de_passe', '', 'Mot de passe modifié'],
    ];
    const lignes = [];
    for (const [type, variante, nom] of TYPES) {
      try {
        const r = await TursoDB.courrielBoutique({ type, essai: true, variante });
        lignes.push({ nom, etat: r && r.skipped ? (r.skipped === 'desactive' ? 'désactivé dans les réglages' : 'aucune donnée pour l’exemple') : 'envoyé' });
      } catch (e) { lignes.push({ nom, etat: 'échec : ' + String((e && e.message) || e) }); }
    }
    try {
      const r = TursoDB.avisClientesExemples ? await TursoDB.avisClientesExemples() : null;
      lignes.push({ nom: 'Avis automatiques (recherche arrivée, lancement, retour en stock)', etat: r && r.ok ? (r.envoyes + ' envoyé(s)') : 'échec : ' + ((r && r.motif) || 'inconnu') });
    } catch (e) { lignes.push({ nom: 'Avis automatiques', etat: 'échec : ' + String((e && e.message) || e) }); }
    try {   // (2026-11-26) les réveils du serveur : rappel de code, anniversaire, favori en solde, demande d'avis
      const r = TursoDB.reveilsExemples ? await TursoDB.reveilsExemples() : null;
      if (r && r.ok && Array.isArray(r.lignes)) r.lignes.forEach((l) => lignes.push({ nom: String(l.nom || ''), etat: String(l.etat || '') }));
      else lignes.push({ nom: 'Réveils (code, anniversaire, favori, avis)', etat: 'échec : ' + ((r && (r.motif || r.error)) || 'inconnu') });
    } catch (e) { lignes.push({ nom: 'Réveils (code, anniversaire, favori, avis)', etat: 'échec : ' + String((e && e.message) || e) }); }
    let a = '';
    try { const u = Auth.getCurrentUser && Auth.getCurrentUser(); a = (u && u.email) || ''; } catch (e) { a = ''; }
    /* (2026-11-26, « ajoute les autres courriels au bouton d'exemples ») LES COURRIELS RÉDIGÉS ICI, AU POSTE :
       l'expédition et la livraison (ta dernière commande expédiée, sans la marquer), et les modèles de départ du panier
       oublié et des campagnes, remplis avec un panier d'exemple fait de tes vraies pièces. */
    if (a) {
      const ord = (DB.getOrders ? DB.getOrders() : []).filter((o) => o && !o.posSale && o.shipping && o.shipping.address)
        .sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
      const oExp = ord.find((o) => o.trackingNumber) || ord[0];
      for (const [nom, f] of [['Commande expédiée', '_sendShippingEmail'], ['Commande livrée', '_sendDeliveryEmail']]) {
        if (!oExp || typeof Admin === 'undefined' || !Admin[f]) { lignes.push({ nom, etat: 'aucune donnée pour l’exemple' }); continue; }
        try {
          const r = f === '_sendShippingEmail' ? await Admin[f](oExp.id, true, a) : await Admin[f](oExp.id, a);
          lignes.push({ nom, etat: r ? 'envoyé' : 'non envoyé (désactivé dans les réglages ?)' });
        } catch (e) { lignes.push({ nom, etat: 'échec : ' + String((e && e.message) || e) }); }
      }
      try {
        const site = (Newsletter.siteUrl ? Newsletter.siteUrl() : 'https://www.sandriza.com/').replace(/\/?$/, '/');
        const pieces = (DB.getProducts ? DB.getProducts() : []).filter((p) => p && p.active !== false && /^https:\/\//.test(p.image || '')).slice(0, 2);
        const e = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        const fmt = (n) => (+n || 0).toFixed(2).replace('.', ',') + ' $';
        const panier = '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 22px">' + pieces.map((p) =>
          '<tr><td width="72" style="padding:10px 0;vertical-align:top"><img src="' + e(p.image) + '" width="64" alt="" style="width:64px;height:auto;border-radius:6px;display:block"></td>'
          + '<td style="padding:10px 12px;vertical-align:top"><div style="font-size:15px;color:#111;font-weight:600">' + e(p.name) + '</div><div style="font-size:12px;color:#6b6b6b;margin-top:3px">Taille M</div></td>'
          + '<td align="right" style="padding:10px 0;vertical-align:top;font-size:15px;color:#111">' + fmt(p.salePrice || p.price) + '</td></tr>').join('') + '</table>';
        const vars = { firstName: 'Brigitte', panier, panierNb: String(pieces.length), premierProduit: (pieces[0] && pieces[0].name) || 'Chemise Walla',
          panierTotal: fmt(pieces.reduce((t, p) => t + (+(p.salePrice || p.price) || 0), 0)), lienPanier: site + '#cart', avisClients: '', codeRelance: 'PANIER-EXEMPLE',
          shopUrl: site + '#shop', promoCode: 'EXEMPLE15', discountPercent: '15', expiryDate: '31 décembre', promoTitle: 'Les ventes privées d’hiver',
          promoDescription: 'Une sélection de pièces d’hiver, réservée à nos abonnés pour quelques jours.', collectionName: 'Collection hiver',
          collectionDescription: 'Des lainages doux, des coupes amples et des teintes profondes pour la saison froide.' };
        const av = (t) => Object.entries(vars).reduce((r, [k, v]) => r.split('{{' + k + '}}').join(v), String(t || ''));
        const desabo = (TursoDB.desaboUrl ? await TursoDB.desaboUrl(a) : null) || undefined;
        const T = Newsletter.TPL || {};
        const MODELES = [['cartSeq1', 'Panier oublié 1/3 (1 h)'], ['cartSeq2', 'Panier oublié 2/3 (24 h)'], ['cartSeq3', 'Panier oublié 3/3 (72 h)'],
          ['cartReminder', 'Panier : rappel doux'], ['cartScarcity', 'Panier : quantités limitées'], ['cartHelp', 'Panier : une hésitation ?'], ['cartLast', 'Panier : dernier rappel'],
          ['welcome', 'Chaîne de bienvenue'], ['promoCode', 'Campagne : code promo personnel'], ['promo', 'Campagne : promotion'], ['newcollection', 'Campagne : nouvelle collection']];
        for (const [k, nom] of MODELES) {
          const m = T[k];
          if (!m) { lignes.push({ nom, etat: 'modèle introuvable' }); continue; }
          try {
            const html = Newsletter._wrap(av(m.body), null, 'newsletter', { desabo });
            await Newsletter.apiSend(a, '[Exemple] ' + av(m.subject), html, Newsletter.fromTransactionnel ? Newsletter.fromTransactionnel() : undefined);
            lignes.push({ nom: nom + ' (modèle)', etat: 'envoyé' });
          } catch (er) { lignes.push({ nom: nom + ' (modèle)', etat: 'échec : ' + String((er && er.message) || er) }); }
        }
      } catch (e) { lignes.push({ nom: 'Modèles du panier et des campagnes', etat: 'échec : ' + String((e && e.message) || e) }); }
    }
    return { ok: true, a, lignes };
  };
const brouillonLire = (portee, cle) => {
    if (!_session()) return _non('session');
    if (!portee) return _non('echec');
    const tout = _brsTout();
    const profil = _brsProfil();
    if (_brsMenage(tout, profil)) _brsEcrire(tout);
    const d = (tout[profil] || {})[_brsCase(portee, cle)] || null;
    /* ⚠ LE PROFIL EST RENDU MÊME QUAND IL N'Y A RIEN À REPRENDRE : c'est à
       l'ouverture que la fenêtre doit apprendre son tiroir, pas la première fois
       qu'un brouillon existe. */
    // (2026-10-25, audit) Le JETON du tiroir, pas l'id du profil (voir `_brsJeton`).
    const jeton = _brsJeton(profil);
    if (!d) return { ok: true, brouillon: null, profil: jeton };
    return { ok: true, brouillon: d.v, ts: d.ts, profil: jeton,
      ilYaMin: Math.max(1, Math.round((Date.now() - d.ts) / 60000)) };
  };
const BR_TAILLE_MAX = 1500000;
const brouillonEcrire = (portee, cle, valeurs, ttlMin, profilFourni) => {
    if (!portee || !valeurs || typeof valeurs !== 'object') return _non('echec');
    let poids = 0;
    try { poids = JSON.stringify(valeurs).length; } catch { return _non('echec'); }
    if (poids > BR_TAILLE_MAX) return { ok: false, motif: 'trop_gros', poids };
    const tout = _brsTout();
    const profil = _brsProfil(profilFourni);
    _brsMenage(tout, profil);
    if (!tout[profil]) tout[profil] = {};
    const entree = { ts: Date.now(), v: valeurs };
    if (ttlMin) entree.ttlMin = Math.min(BR_TTL_MAX, Math.max(1, Number(ttlMin) || 0));
    tout[profil][_brsCase(portee, cle)] = entree;
    if (_brsEcrire(tout)) return { ok: true };
    /* ⚠ LE QUOTA EST PLEIN : on sacrifie les brouillons les PLUS ANCIENS de ce
       profil et on réessaie UNE fois. Abandonner tout de suite perdrait la
       saisie en cours au profit d'une saisie abandonnée hier — l'inverse de ce
       qu'on veut. Et l'on ne touche jamais aux autres profils : le travail d'un
       collègue n'est pas une variable d'ajustement. */
    const p = tout[profil];
    const parAge = Object.keys(p).filter((k) => k !== _brsCase(portee, cle))
      .sort((a, b) => (p[a].ts || 0) - (p[b].ts || 0));
    for (let i = 0; i < parAge.length; i++) {
      delete p[parAge[i]];
      if (_brsEcrire(tout)) return { ok: true, sacrifies: i + 1 };
    }
    return _non('quota');
  };
const brouillonJeter = (portee, cle, profilFourni) => {
    const tout = _brsTout();
    const profil = _brsProfil(profilFourni);
    if (!tout[profil]) return { ok: true };
    delete tout[profil][_brsCase(portee, cle)];
    if (!Object.keys(tout[profil]).length) delete tout[profil];
    _brsEcrire(tout);
    return { ok: true };
  };
const veilleurAnnonces = async (n) => {
    if (!_session()) return _non('session');
    if (!_droit('orders')) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._tableauVivant) return _non('indisponible');
    try {
      if (typeof TursoDB !== 'undefined' && TursoDB.syncAndReconcileList) await TursoDB.syncAndReconcileList('elg_orders', 'orders');
    } catch (e) {}
    const k = Math.min(5, Math.max(1, parseInt(n, 10) || 1));
    let v = null;
    try { v = Admin._tableauVivant('jour'); } catch (e) { return _non('echec'); }
    return { ok: true, commandes: ((v && v.fil) || []).slice(0, k) };
  };
const PORTEES_VERROU = ['orders', 'users', 'products', 'collections',
    'suppliers', 'return_reqs', 'expense_vendors'];
const verrousListe = async (portees) => {
    if (!_session()) return _non('session');
    if (typeof Admin === 'undefined' || !Admin._verrousCoeur) return _non('indisponible');
    const demandees = (Array.isArray(portees) ? portees : [portees])
      .map((s) => String(s || '').trim())
      .filter((s) => PORTEES_VERROU.indexOf(s) >= 0);
    if (!demandees.length) return _non('portee_inconnue');
    try { return await Admin._verrousCoeur(demandees); }
    catch (e) { return { ok: true, portees: {} }; }
  };
const adresseSuggerer = async (q) => {
    if (!_session()) return _non('session');
    if (!_droit('blacklist')) return _non('droit');
    if (typeof Cart === 'undefined' || !Cart._addrSuggestCoeur) return _non('indisponible');
    try { const r = await Cart._addrSuggestCoeur(String(q || '')); return (r && r.ok) ? r : _non('echec'); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const uiRepli = (a) => {
    if (!_session()) return _non('session');
    const nom = String((a && a.nom) || '');
    if (!/^[a-z0-9_]{1,40}$/.test(nom)) return { ok: false, motif: 'introuvable', detail: 'nom de panneau invalide' };
    if (typeof Staff === 'undefined' || !Staff.setPref || !Staff.getPref) return _non('indisponible');
    const cle = 'repli_' + nom;
    if (a && Object.prototype.hasOwnProperty.call(a, 'replie')) {
      try { Staff.setPref(cle, !!a.replie); } catch (e) { return _non('echec'); }
    }
    let replie = false;
    try { replie = !!Staff.getPref(cle, false); } catch (e) { replie = false; }
    return { ok: true, replie };
  };
const _incLire = () => _droit('security-incidents') || _droit('security-incidents:view');
const incidentsDonnees = () => {
    if (!_session()) return _non('session');
    if (!_incLire()) return _non('droit');
    let r; try { r = Admin._incidentsDonnees(); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : _non((r && r.motif) || 'echec');
  };
const incidentEcrire = async (id, d) => {
    if (!_session()) return _non('session');
    if (!_droit('security-incidents:edit')) return _non('droit');
    let r; try { r = await Admin._incidentEcrireCoeur(id, d); } catch (e) { return _non('echec'); }
    if (r && r.ok) return r;
    const ko = _non((r && r.motif) || 'echec'); if (r && r.detail) ko.detail = r.detail; return ko;
  };
const incidentSupprimer = async (id) => {
    if (!_session()) return _non('session');
    if (!_droit('security-incidents:delete')) return _non('droit');
    let r; try { r = await Admin._incidentSupprimerCoeur(id); } catch (e) { return _non('echec'); }
    return (r && r.ok) ? r : Object.assign(_non((r && r.motif) || 'echec'), r && r.detail ? { detail: r.detail } : {});
  };
return { identite, collectionEnregistrer, incidentsDonnees, incidentEcrire, incidentSupprimer, collectionContexte, collectionLire, telIaJournal, telResume, telSmsEnvoyer, telSmsLu, telSmsSuppr, telSmsPage, telVmLu, telVmSuppr, assistanteDemander, courrielsExemples, brouillonLire, brouillonEcrire, brouillonJeter, nipEtat, nipEcrire, nipRetirer, produitsListe, produitsOuvrir, produitsNouveau, collectionsListe, collectionsOuvrir, collectionsNouvelle, codesbarresListe, codesbarresProduit, statsGa, statsTelephonie, archivesListe, archivesReactiver, archivesOuvrir, secondeVieDonnees, secondeVieTraiter, secondeVieRegler, recherchePartout, produitsLot, veilleurAnnonces, verrousListe, adresseSuggerer, uiRepli };
})();
return { Newsletter, SecondeVie, Promo, Expenses, Cart, Assistante, Admin, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["analytics","analytics:view","billing","blacklist","collections","collections:add","collections:edit","config-comms","config-comms:edit","config-shipping","config-shipping:edit","customers","dashboard","expenses","inventory","inventory:edit","newsletter","orders","orders:edit","photos","products","products:add","products:edit","promotions","refunds","refunds:add","returns-mgmt","returns-mgmt:edit","security-incidents","security-incidents:delete","security-incidents:edit","security-incidents:view","shipping","suppliers"] };
};
