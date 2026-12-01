'use strict';
/* GÉNÉRÉ par tools/coeur-generer.js (tools/coeurs/reglages.js) depuis admin.js, pont.js, data.js — NE PAS MODIFIER À LA MAIN. */
module.exports = function creer(env) {
const { localStorage, sessionStorage, Staff, Toast, window, document, location, fetch, FormData, navigator, crypto, Date, Math, Intl, console, setTimeout, Lang } = env;
const _lsSetOrig = env.turso._lsSetOrig;
const TursoDB = (() => {
const { call, _reliableCall, setLocalOnly, refusLisible } = env.turso;
const _currentSessionToken = () => (env.turso.sessionToken && env.turso.sessionToken()) || null;
const phoneSave = (cfg, attendu) => call('phone_save', attendu === undefined ? { cfg } : { cfg, attendu });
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
const marketing = async (action, params) => {
    try { const j = await call('mk', Object.assign({ action }, params || {})); return Object.assign({ ok: true }, j || {}); }
    catch (e) { return Object.assign({}, (e && e.data) || {}, { ok: false, status: (e && e.status) || 0, error: ((e && e.data && e.data.error) || (e && e.message) || 'echec') }); }
  };
const configCas = async (key, prev, value) => {
    try { await call('config_cas', { key, prev, value }); return { ok: true }; }
    catch (e) {
      const d = (e && e.data) || {};
      if (d.error === 'config_stale') return { stale: true, current: d.current, by: d.by || '', at: d.at || '' };
      return { ok: false, error: (e && e.message) || 'échec' };
    }
  };
const phoneBloquer   = (numero, note) => call('phone_bloquer', { numero, note: note || '' });
const phoneDebloquer = (numero) => call('phone_debloquer', { numero });
return Object.assign({}, env.turso, { setLocalOnly, setConfig, configListUpsert, configListRemove, lastListError, marketing, phoneBloquer, phoneDebloquer, phoneSave, configCas });
})();
const DB = (() => {
const getPhoneConfig = () => { try { const r = localStorage.getItem('elg_phone_cfg'); return r ? JSON.parse(r) : {}; } catch { return {}; } };
const savePhoneConfig = (cfg) => {
    // Les secrets (accountSid/authToken) sont envoyés au serveur (op phone_save,
    // qui conserve l'existant si vide) ; le cache local ne garde JAMAIS les secrets,
    // seulement des indicateurs « configuré ».
    const prev = getPhoneConfig();
    const cache = { ...cfg };
    cache.hasAccountSid = !!cfg.accountSid || !!prev.hasAccountSid;
    cache.hasAuthToken  = !!cfg.authToken  || !!prev.hasAuthToken;
    delete cache.accountSid; delete cache.authToken;
    // Les numéros bloqués ne passent pas par phone_save (le serveur les garde) : le cache les garde aussi.
    if (!Array.isArray(cache.bloques) && Array.isArray(prev.bloques)) cache.bloques = prev.bloques;
    /* (2026-10-19, lot M) VERSION OPTIMISTE : `attendu` = le rev chargé. Refus 409 → la copie locale prend la
       version du serveur et l'appelant reçoit { ok:false, stale:true } ; succès → le nouveau rev est gardé.
       La copie locale n'est écrite qu'APRÈS le verdict. */
    const attendu = Number.isFinite(+prev.rev) ? +prev.rev : 0;
    return TursoDB.phoneSave(cfg, attendu).then((r) => {
      cache.rev = (r && r.rev) || attendu + 1;
      _lsSetOrig('elg_phone_cfg', JSON.stringify(cache));
      return r;
    }).catch((e) => {
      if (e && e.status === 409 && e.data && e.data.current) {
        _lsSetOrig('elg_phone_cfg', JSON.stringify(e.data.current));
        return { ok: false, stale: true, error: 'config_stale' };
      }
      throw e;
    });
  };
const setPhoneBloques = (liste) => {
    const c = getPhoneConfig();
    c.bloques = Array.isArray(liste) ? liste : [];
    _lsSetOrig('elg_phone_cfg', JSON.stringify(c));
  };
const _HP_SLIDE_DEFAULTS = () => [
    { id: 's1', image: '',
      gradient: 'radial-gradient(ellipse 75% 65% at 80% 28%, rgba(196,154,108,0.42) 0%, rgba(196,154,108,0) 58%), radial-gradient(ellipse 55% 70% at 5% 85%, rgba(50,70,210,0.22) 0%, transparent 52%), linear-gradient(140deg, #060616 0%, #10104e 42%, #0c1848 100%)',
      overlay: 0.05,
      eyebrow: 'Nouvelle Collection 2024',
      title: "L'Élégance Authentique",
      subtitle: "Des pièces soigneusement sélectionnées pour la femme d'aujourd'hui — style, confort et raffinement réunis.",
      cta1Text: 'Découvrir la collection', cta1Href: '#shop',
      cta2Text: 'Voir les robes',          cta2Href: '#shop?cat=robes' },
    { id: 's2', image: '',
      gradient: 'radial-gradient(ellipse 70% 70% at 22% 48%, rgba(220,70,110,0.35) 0%, transparent 58%), radial-gradient(ellipse 52% 55% at 88% 22%, rgba(160,20,55,0.22) 0%, transparent 48%), linear-gradient(148deg, #13040d 0%, #320c19 42%, #5c1024 100%)',
      overlay: 0.05,
      eyebrow: "Collection Été — L'Art de Séduire",
      title: "La Femme Contemporaine",
      subtitle: "Robes, blouses et ensembles qui célèbrent la féminité avec audace et sophistication.",
      cta1Text: 'Explorer les robes', cta1Href: '#shop?cat=robes',
      cta2Text: 'Voir les hauts',     cta2Href: '#shop?cat=hauts' },
    { id: 's3', image: '',
      gradient: 'radial-gradient(ellipse 65% 60% at 72% 36%, rgba(185,148,60,0.34) 0%, transparent 56%), radial-gradient(ellipse 50% 60% at 8% 72%, rgba(50,120,55,0.2) 0%, transparent 50%), linear-gradient(128deg, #050803 0%, #111a0a 35%, #1c2f12 65%, #243818 100%)',
      overlay: 0.05,
      eyebrow: 'Tendances Automne — Hiver',
      title: "Luxe Intemporel",
      subtitle: "Manteaux luxueux, vestes tailored et accessoires d'exception pour la saison.",
      cta1Text: 'Voir les manteaux',      cta1Href: '#shop?cat=manteaux',
      cta2Text: 'Tous les accessoires',   cta2Href: '#shop?cat=accessoires' },
  ];
const _HP_DEFAULTS = () => [
    { id: 'hero', label: 'Bannière héros', visible: true, order: 0,
      content: { sliderEffect: 'fade', sliderInterval: 6, sliderAutoplay: true, slides: _HP_SLIDE_DEFAULTS() }
    },
    { id: 'categories',  label: 'Grille catégories', visible: true, order: 1, content: { eyebrow: 'Explorer par catégorie', title: 'Nos Collections' } },
    { id: 'featured',    label: 'Coups de cœur',      visible: true, order: 2, content: { eyebrow: 'Sélection de la semaine', title: 'Coups de Coeur' } },
    { id: 'collections', label: 'Collections',        visible: true, order: 3, content: { eyebrow: 'Nos univers', title: 'Collections' } },
    { id: 'banner', label: 'Bannière livraison', visible: false, order: 4,
      content: { eyebrow: 'Livraison offerte', title: 'Commande de {seuil} et plus', subtitle: 'Livraison gratuite partout au Canada. Retour possible sur 30 jours (voir conditions). Paiement sécurisé.', ctaText: 'Magasiner maintenant', ctaHref: '#shop' } },
  ];
const getHomepageBlocks = () => {
    try {
      const r = localStorage.getItem('elg_hp_blocks_v2');
      const blocks = r ? JSON.parse(r) : _HP_DEFAULTS();
      // Migration : bannière déplacée dans le footer — toujours masquée sur la page d'accueil
      let dirty = false;
      blocks.forEach(b => { if (b.id === 'banner' && b.visible) { b.visible = false; dirty = true; } });
      /* (2026-11-02, sa demande) L'ANCIEN TEXTE PAR DÉFAUT de la bannière disait « Retours faciles sous 30 jours » : une
         bannière enregistrée avec CE texte exact (jamais retouché) prend le nouveau, « Retour possible sur 30 jours (voir
         conditions) ». Un texte personnalisé n'est jamais touché. Lecture seulement : rien n'est réécrit. */
      blocks.forEach(b => { if (b && b.id === 'banner' && b.content && b.content.subtitle === 'Livraison gratuite partout au Canada. Retours faciles sous 30 jours. Paiement sécurisé.') b.content.subtitle = 'Livraison gratuite partout au Canada. Retour possible sur 30 jours (voir conditions). Paiement sécurisé.'; });
      if (dirty) localStorage.setItem('elg_hp_blocks_v2', JSON.stringify(blocks));
      return blocks;
    } catch { return _HP_DEFAULTS(); }
  };
const saveHomepageBlocks = (b, prev) => {
    const s = JSON.stringify(b);
    if (prev === undefined) { localStorage.setItem('elg_hp_blocks_v2', s); TursoDB.setConfig('hp_blocks_v2', s).catch(_logEchec('setConfig hp_blocks_v2')); return Promise.resolve({ ok: true }); }
    TursoDB.setLocalOnly('elg_hp_blocks_v2', s);
    return TursoDB.configCas('hp_blocks_v2', prev, b).then((r) => {
      if (r && r.stale && r.current) TursoDB.setLocalOnly('elg_hp_blocks_v2', JSON.stringify(r.current));
      return r || { ok: false };
    });
  };
return Object.assign({}, env.db, { getPhoneConfig, savePhoneConfig, setPhoneBloques, getHomepageBlocks, saveHomepageBlocks });
})();
const _logEchec = (quoi) => (e) => {
  try { console.error('[échec] ' + quoi + ' : ' + ((e && e.message) || e)); } catch (x) {}
};
const Admin = (() => {
const _hp = (perm) => {
    if (typeof Staff === 'undefined') return true;
    const s = Staff.getCurrentStaff();
    return !s || Staff.hasPermission(s, perm);
  };
const _majMetaRobots = (launched) => {
    const garde = document.getElementById('elg-noindex');
    if (launched) { if (garde) garde.remove(); return; }
    if (garde) return;
    const m = document.createElement('meta');
    m.id = 'elg-noindex'; m.name = 'robots'; m.content = 'noindex, nofollow';
    document.head.appendChild(m);
  };
const _lancementDonnees = async () => {
    let d = null;
    try {
      const fd = new FormData(); fd.append('action', 'status');
      const r = await fetch('/launch_toggle.php', { method: 'POST', body: fd });
      d = await r.json().catch(() => null);
    } catch (e) { d = null; }
    if (!d || !d.ok) return { ok: false, motif: 'indisponible' };
    /* ⚠⚠ ALIGNEMENT SUR LA VÉRITÉ DU SERVEUR — repris de `_launchSonde`, l'ancienne
       sonde de l'écran web, retirée le 2026-08-20 avec la passe de code mort.
       C'ÉTAIT LA SEULE ÉCRITURE QUI CORRIGEAIT UN DRAPEAU LOCAL PÉRIMÉ sans qu'on
       touche à rien. `elg_launched` vit PAR NAVIGATEUR, et `index.html` s'en sert
       pour poser `noindex` dès la première ligne : un poste qui avait gardé « en
       ligne » d'un ancien essai ne remettait donc plus jamais sa balise, et la
       fenêtre montrait la vérité du serveur pendant que le poste, lui, mentait.
       C'est exactement la leçon 3.66.0 — l'écran condamné est parfois le SEUL
       ÉCRIVAIN d'un réglage que le pont ne fait que LIRE. Ici il l'était, et cette
       fois le réglage garde la porte du référencement.
       Le serveur fait loi : l'alignement ne fait que SUIVRE ce qu'il dit, il ne
       lève aucune protection de lui-même (même geste que `_lancementBasculerCoeur`).
       ⚠ Et il pose la balise, pas seulement le drapeau : corriger l'un sans l'autre
       laissait la page en cours sans son noindex jusqu'au prochain chargement. */
    try {
      if ((localStorage.getItem('elg_launched') === '1') !== !!d.launched) {
        localStorage.setItem('elg_launched', d.launched ? '1' : '0');
        _majMetaRobots(!!d.launched);
      }
    } catch (e) {}
    return {
      ok: true,
      /* ⚠⚠⚠ BASCULER LE MODE LANCEMENT OUVRE OU FERME LA BOUTIQUE AU PUBLIC.
         Le geste le plus visible de toute l'administration, et il était derrière
         le même droit que le pied de page. */
      peutModifier: !!_hp('config-system:edit'),
      enLigne: !!d.launched,
      envPresente: !!d.env_presente,
      envValeur: (d.env_valeur != null ? String(d.env_valeur) : ''),
      coherent: d.coherent !== false,
    };
  };
const _lancementBasculerCoeur = async (action) => {
    if (!_hp('config-system:edit')) return { ok: false, motif: 'lecture_seule' };
    const a = (action === 'launch' || action === 'prelaunch') ? action : '';
    if (!a) return { ok: false, motif: 'echec', detail: 'action invalide' };
    let d = null;
    try {
      const fd = new FormData(); fd.append('action', a);
      const r = await fetch('/launch_toggle.php', { method: 'POST', body: fd });
      d = await r.json().catch(() => null);
    } catch (e) { return { ok: false, motif: 'reseau', detail: String((e && e.message) || e) }; }
    if (!d || !d.ok) return { ok: false, motif: 'refus', detail: (d && d.msg) || '' };
    try { localStorage.setItem('elg_launched', d.launched ? '1' : '0'); } catch (e) {}
    _majMetaRobots(!!d.launched);
    return Object.assign({ ok: true, msg: d.msg || '' }, await _lancementDonnees());
  };
const _AUTOMATION_JOBS = [
    // ⚡ RÉVEIL — en premier parce que c'est le seul qui sert à la CLIENTE et non à
    // l'administration. Render endort le service faute de visites ; le premier
    // visiteur suivant paie le réveil. L'endroit où ça coûte cher, c'est le RETOUR
    // du paiement hébergé : elle vient de payer, et notre serveur se réveille
    // pendant qu'elle attend sa confirmation.
    { key:'keepalive', icon:'⚡', name:'Réveil de l\'hébergement', file:'cron-keepalive.php', schedule:'Toutes les 10 minutes',
      desc:"Garde le serveur et la connexion à la base éveillés, pour qu'aucun client n'attende un réveil — surtout au retour d'un paiement.",
      recommendation:"Toutes les 10 minutes (Render s'endort après environ 15 minutes sans visite). N'écrit rien, n'envoie aucun courriel : une requête SELECT 1 et c'est tout.",
      recipient:'none' },
    // (2026-10-29, sa demande) la grille de repli des frais de livraison, cotée chaque nuit.
    { key:'tarifsmin', icon:'🚚', name:'Frais de livraison de repli', file:'cron-tarifs-minimums.php', schedule:'Une fois par jour (la nuit)',
      desc:"Cote chaque jour un colis de 1 kg vers chaque province et vers les États-Unis, et garde le prix le plus bas majoré : c'est le frais appliqué (× les kilos entamés) si aucun transporteur ne répond au moment de la commande.",
      recommendation:"Une fois par jour, la nuit. N'envoie aucun courriel et ne facture rien : une cotation ne coûte rien chez aucun transporteur.",
      recipient:'none' },
    { key:'stats', icon:'📊', name:'Statistiques quotidiennes', file:'cron-daily-stats.php', schedule:'Une fois par jour',
      desc:"Commandes d'hier, revenu brut, variantes à réapprovisionner et retours en attente.",
      recommendation:"Une fois par jour, idéalement en soirée pour couvrir toute la journée précédente.",
      recipient:'single', emailKey:'elg_stats_notify_email', fallbackKeys:['elg_notify_email','elg_biz_email'] },
    { key:'pwexpiry', icon:'🔑', name:'Expiration des mots de passe', file:'cron-password-expiry.php', schedule:'Une fois par jour',
      desc:"Avertit chaque membre du personnel quelques jours avant l'expiration de son mot de passe.",
      recommendation:"Une fois par jour.",
      recipient:'perStaff' },
    { key:'coupon', icon:'🎁', name:'Rappel de coupon expirant', file:'cron-customer-reminders.php', schedule:'Une fois par jour',
      desc:'Prévient un client 3 jours avant l\'expiration d\'un coupon de récompense fidélité.',
      recommendation:"Une fois par jour.",
      recipient:'perCustomer' },
    { key:'delivery', icon:'📦', name:'Suivi de livraison automatique', file:'cron-check-deliveries.php', schedule:'Aux 30 minutes',
      desc:"Vérifie le statut auprès du transporteur et confirme la livraison au client dès qu'elle est détectée.",
      recommendation:"Aux 30 minutes, pour détecter rapidement une livraison confirmée par le transporteur.",
      recipient:'perCustomer' },
    { key:'chains', icon:'🔗', name:'Chaînes automatisées infolettre', file:'cron-process-chains.php', schedule:'Aux heures',
      desc:'Traite les étapes dues des séquences infolettre (voir Newsletter → Automatisation).',
      recommendation:"Aux heures (toutes les heures). ⚠️ Si des inscriptions se sont accumulées sans jamais avoir été traitées, le premier passage enverra tout d'un coup — faites un test manuel et vérifiez le résultat avant d'activer l'horaire régulier.",
      recipient:'perCustomer' },
    { key:'campagnes', icon:'📣', name:'Envoi des campagnes infolettre', file:'cron-envoi-campagnes.php', schedule:'Toutes les 5 minutes',
      desc:'Sert la file d’envoi des campagnes lancées (paquets de 100, reprise des seuls destinataires non servis, pause sur limite de Resend). Sans elle, une campagne n’avance que pendant que sa fenêtre est ouverte.',
      recommendation:"Toutes les 5 minutes. Un passage sans campagne lancée ne fait rien.",
      recipient:'perCustomer' },
    { key:'social', icon:'📱', name:'Publication réseaux sociaux', file:'cron-publish-social.php', schedule:'Une fois par jour',
      desc:'Publie automatiquement les entrées en attente de la file des réseaux sociaux.',
      recommendation:"Une fois par jour.",
      recipient:'none' },
    { key:'maintenance', icon:'🧹', name:'Entretien', file:'cron-maintenance.php', schedule:'Une fois par jour',
      desc:'Purge l\'archive des retours et les sessions expirées.',
      recommendation:"Une fois par jour, idéalement la nuit (ex. 3h du matin, faible trafic).",
      recipient:'none' },
    { key:'taxreview', icon:'💰', name:'Vérification des taux de taxe', file:'cron-tax-review.php', schedule:'Une fois par jour',
      desc:'Compare chaque taux enregistré au taux officiel et avertit par courriel dès qu\'un taux diverge, qu\'une province manque ou qu\'une ligne de taxe est en trop. Rappelle aussi de réviser les taux au-delà de 90 jours.',
      recommendation:"Une fois par jour. Rien n'est envoyé quand tout concorde : un courriel signifie qu'un taux mérite un coup d'œil.",
      recipient:'single', emailKey:'elg_taxreview_notify_email', fallbackKeys:['elg_stats_notify_email','elg_notify_email','elg_biz_email'] },
    { key:'sauvnuit', icon:'💾', name:'Sauvegarde de nuit', file:'cron-sauvegarde.php', schedule:'Une fois par nuit',
      desc:"Chiffre toute la base et l'envoie hors du site : dans le second stockage (autre compte Cloudflare) et par courriel à l'adresse SAUV_COURRIEL. Un échec envoie une alerte à l'adresse des avis.",
      recommendation:"Une fois par nuit (ex. 2h). Variables Render requises : SAUV2_R2_ENDPOINT, SAUV2_R2_BUCKET, SAUV2_R2_ACCESS_KEY_ID, SAUV2_R2_SECRET_ACCESS_KEY, SAUV_COURRIEL.",
      recipient:'none' },
    { key:'etiqprix', icon:'🏷️', name:'Prix des étiquettes après coup', file:'cron-surveiller-etiquettes.php', schedule:'Une fois par jour',
      desc:"Relit chez Postes Canada le prix des étiquettes créées ces 30 derniers jours ; un ajustement (re-pesée, correction d'adresse…) crée une alerte au tableau de bord et au journal inviolable. FedEx n'expose pas ses ajustements par API.",
      recommendation:"Une fois par jour.",
      recipient:'none' },
    { key:'anniv', icon:'🎂', name:"Cadeau d'anniversaire", file:'cron-anniversaire.php', schedule:'Une fois par jour',
      desc:"Envoie un code de 10 %, valable 30 jours, aux clients abonnés à l'infolettre le mois de leur anniversaire (une fois par année).",
      recommendation:"Une fois par jour, le matin.",
      recipient:'perCustomer' },
    { key:'boite', icon:'📦', name:'Boîte de style', file:'cron-boite.php', schedule:'Une fois par jour',
      desc:"Avis 7 jours avant chaque prélèvement d'une boîte, avis 30 et 7 jours avant un renouvellement annuel, renouvellement le jour prévu (jamais sans avis livré), carte refusée : nouvel essai aux 3 jours puis pause. Rien n'est prélevé pendant une maintenance de la boutique.",
      recommendation:"Une fois par jour, le matin.",
      recipient:'perCustomer' },
  ];
const _STATS_METRICS = [
    { key:'orders',       label:'Commandes' },
    { key:'revenue',      label:'Revenu brut' },
    { key:'netRevenue',   label:'Ventes nettes (revenu − remboursements)' },
    { key:'avgOrder',     label:'Panier moyen' },
    { key:'itemsSold',    label:'Articles vendus' },
    { key:'taxes',        label:'Taxes perçues' },
    { key:'shipping',     label:'Livraison encaissée' },
    { key:'discounts',    label:'Rabais accordés (coupons)' },
    { key:'refunds',      label:'Remboursements effectués' },
    { key:'credits',      label:'Crédits boutique émis' },
    { key:'toPrepare',    label:'Commandes à préparer (à ce jour)' },
    { key:'newCustomers', label:'Nouveaux clients' },
    { key:'subsNew',      label:'Nouveaux abonnés infolettre' },
    { key:'subsUnsub',    label:'Désabonnements infolettre' },
    { key:'social',       label:'Publications réseaux sociaux' },
    { key:'lowStock',     label:'Variantes à réapprovisionner (sous leur seuil)' },
    { key:'returns',      label:'Retours nécessitant attention' },
  ];
const _getStatsMetricsCfg = () => {
    let cfg = null;
    try { cfg = JSON.parse(localStorage.getItem('elg_stats_metrics') || 'null'); } catch {}
    if (!cfg || typeof cfg !== 'object') { cfg = {}; _STATS_METRICS.forEach(m => cfg[m.key] = true); }
    return cfg;
  };
const _telephonieDonnees = () => {
    const c = DB.getPhoneConfig() || {};
    const org = (location.origin || 'https://www.sandriza.com');
    const forward = c.forward || {};
    const q = c.queue || {};
    const hr = c.hoursRouting || {};
    return {
      ok: true,
      peutModifier: !!_hp('config-comms:edit'),
      webhookVoice: org + '/twilio-voice.php',
      webhookSms:   org + '/twilio-sms.php',
      cfg: {
        enabled: !!c.enabled,
        twilioNumber: c.twilioNumber || '',
        langMode: c.langMode || 'fr',
        voiceFr: c.voiceFr || 'Polly.Gabrielle-Neural',
        voiceEn: c.voiceEn || 'Polly.Joanna-Neural',
        hasAccountSid: !!c.hasAccountSid,
        hasAuthToken:  !!c.hasAuthToken,
        bloques: Array.isArray(c.bloques) ? c.bloques : [],   // numéros bloqués (2026-10-09)
        greeting: { fr: (c.greeting || {}).fr || '', en: (c.greeting || {}).en || '' },
        greetingPause: (c.greetingPause != null ? c.greetingPause : 5),
        menuTimeout:   (c.menuTimeout != null ? c.menuTimeout : 10),
        noInputMessage: { fr: (c.noInputMessage || {}).fr || '', en: (c.noInputMessage || {}).en || '' },
        defaultAction: c.defaultAction || 'menu',
        menu: (Array.isArray(c.menu) ? c.menu : []).map((m) => ({
          digit: m.digit || '', label: m.label || '', labelEN: m.labelEN || '',
          action: m.action || 'forward', number: m.number || '',
          message: { fr: (m.message || {}).fr || '', en: (m.message || {}).en || '' } })),
        forward: {
          numbers: Array.isArray(forward.numbers) ? forward.numbers : [],
          timeout: (forward.timeout != null ? forward.timeout : 20),
          strategy: forward.strategy || 'simul',
          callerIdMode: forward.callerIdMode || 'business',
          noForwardAck: !!forward.noForwardAck },
        hoursRouting: {
          useHours: !!hr.useHours,
          closedMessage: { fr: (hr.closedMessage || {}).fr || '', en: (hr.closedMessage || {}).en || '' } },
        voicemailEmail: c.voicemailEmail || '',
        voicemailPrompt: { fr: (c.voicemailPrompt || {}).fr || '', en: (c.voicemailPrompt || {}).en || '' },
        voicemailPromptClosed: { fr: (c.voicemailPromptClosed || {}).fr || '', en: (c.voicemailPromptClosed || {}).en || '' },
        sms: {
          enabled: !!(c.sms || {}).enabled,
          autoReply: { fr: ((c.sms || {}).autoReply || {}).fr || '', en: ((c.sms || {}).autoReply || {}).en || '' },
          notifyEmail: (c.sms || {}).notifyEmail || '' },
        queue: {
          enabled: !!q.enabled,
          maxWaitSec: (q.maxWaitSec != null ? q.maxWaitSec : 180),
          firstRingDelaySec: (q.firstRingDelaySec != null ? q.firstRingDelaySec : 30),
          dialTimeout: (q.dialTimeout != null ? q.dialTimeout : 15),
          holdMusicUrl: q.holdMusicUrl || '',
          announcePosition: q.announcePosition !== false,
          vmDigit: q.vmDigit || '9',
          waitMessage: { fr: (q.waitMessage || {}).fr || '', en: (q.waitMessage || {}).en || '' } },
      },
    };
  };
const _telephonieEcrireCoeur = async (saisie) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const T = (v) => String(v == null ? '' : v).trim();
    const S = (o) => (o && typeof o === 'object') ? o : {};
    const iDef = (v, def, min) => { const n = parseInt(v, 10); if (!Number.isFinite(n)) return def; return (min != null && n < min) ? min : n; };
    const f = S(s.forward), q = S(s.queue), g = S(s.greeting), ni = S(s.noInputMessage),
          hr = S(s.hoursRouting), cm = S(hr.closedMessage), vp = S(s.voicemailPrompt),
          vpc = S(s.voicemailPromptClosed), sms = S(s.sms), ar = S(sms.autoReply), wm = S(q.waitMessage),
          ia = S(s.assistant);
    const numbers = Array.isArray(f.numbers)
      ? f.numbers.map(T).filter(Boolean)
      : T(f.numbers).split(',').map((x) => x.trim()).filter(Boolean);
    const menu = (Array.isArray(s.menu) ? s.menu : []).map((m) => ({
      digit: T(m.digit), label: T(m.label), labelEN: T(m.labelEN),
      action: T(m.action) || 'forward', number: T(m.number),
      message: { fr: T((m.message || {}).fr), en: T((m.message || {}).en) },
    })).filter((m) => m.digit || m.label);
    const cfg = {
      enabled: !!s.enabled,
      twilioNumber: T(s.twilioNumber),
      langMode: T(s.langMode) || 'fr',
      voiceFr: T(s.voiceFr) || 'Polly.Gabrielle-Neural',
      voiceEn: T(s.voiceEn) || 'Polly.Joanna-Neural',
      greeting: { fr: T(g.fr), en: T(g.en) },
      greetingPause: (T(s.greetingPause) === '' ? 5 : Math.max(0, iDef(s.greetingPause, 0))),
      menuTimeout:   (T(s.menuTimeout) === '' ? 10 : Math.max(3, iDef(s.menuTimeout, 10))),
      noInputMessage: { fr: T(ni.fr), en: T(ni.en) },
      defaultAction: T(s.defaultAction) || 'menu',
      menu: menu,
      forward: { numbers: numbers, timeout: iDef(f.timeout, 20), strategy: T(f.strategy) || 'simul',
        callerIdMode: T(f.callerIdMode) || 'business', noForwardAck: !!f.noForwardAck },
      hoursRouting: { useHours: !!hr.useHours, closedMessage: { fr: T(cm.fr), en: T(cm.en) } },
      voicemailEmail: T(s.voicemailEmail),
      voicemailPrompt: { fr: T(vp.fr), en: T(vp.en) },
      voicemailPromptClosed: { fr: T(vpc.fr), en: T(vpc.en) },
      sms: { enabled: !!sms.enabled, autoReply: { fr: T(ar.fr), en: T(ar.en) }, notifyEmail: T(sms.notifyEmail) },
      // La réceptionniste vocale IA (2026-11-22, twilio-assistante.php) : hors heures, son prénom, ce qu'elle doit savoir.
      assistant: { horsHeures: !!ia.horsHeures, nom: T(ia.nom).slice(0, 30), consignes: T(ia.consignes).slice(0, 2000) },
      queue: {
        enabled: !!q.enabled,
        maxWaitSec: iDef(q.maxWaitMin, 3, 1) * 60,
        firstRingDelaySec: (T(q.firstRingDelaySec) === '' ? 30 : Math.max(0, iDef(q.firstRingDelaySec, 0))),
        dialTimeout: iDef(q.dialTimeout, 15),
        holdMusicUrl: T(q.holdMusicUrl),
        announcePosition: q.announcePosition !== false,
        vmDigit: T(q.vmDigit) || '9',
        waitMessage: { fr: T(wm.fr), en: T(wm.en) },
      },
    };
    // Secrets : seulement s'ils ont été saisis (vide = le serveur conserve l'existant).
    if (T(s.accountSid)) cfg.accountSid = T(s.accountSid);
    if (T(s.authToken))  cfg.authToken  = T(s.authToken);
    try {
      const res = await DB.savePhoneConfig(cfg);
      // (2026-10-19, lot M) Version périmée : refus NOMMÉ, la version du serveur est rechargée.
      if (res && res.stale) return { ok: false, motif: 'perime', detail: 'Les réglages de téléphonie ont été modifiés ailleurs : la version actuelle est rechargée — refaites vos changements.' };
      if (res && res.ok === false) return { ok: false, motif: 'nuage', detail: (res && res.error) || '' };
    } catch (e) { return { ok: false, motif: 'nuage', detail: String((e && e.message) || e) }; }
    return Object.assign({ ok: true }, _telephonieDonnees());
  };
const _telBloquesCoeur = async (op, numero, note) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const n = String(numero || '').trim();
    if (!n) return { ok: false, motif: 'numero_invalide' };
    try {
      const r = op === 'bloquer' ? await TursoDB.phoneBloquer(n, String(note || '').slice(0, 120)) : await TursoDB.phoneDebloquer(n);
      if (!r || r.ok === false) return { ok: false, motif: 'nuage', detail: (r && r.error) || '' };
      DB.setPhoneBloques(r.bloques);
      return Object.assign({ ok: true }, _telephonieDonnees());
    } catch (e) {
      const m = String((e && e.message) || e);
      return { ok: false, motif: /numero_invalide/.test(m) ? 'numero_invalide' : 'nuage', detail: m };
    }
  };
const _telBloquerCoeur   = (numero, note) => _telBloquesCoeur('bloquer', numero, note);
const _telDebloquerCoeur = (numero) => _telBloquesCoeur('debloquer', numero);
const _automationsDonnees = () => {
    const origin = 'https://www.sandriza.com';
    const statsCfg = _getStatsMetricsCfg();
    return { ok: true,
      jobs: _AUTOMATION_JOBS.map((j) => ({
        key: j.key, name: j.name, icon: j.icon, schedule: j.schedule, desc: j.desc,
        recommendation: j.recommendation, recipient: j.recipient,
        // Jeton obtenu du SERVEUR (`cron_jetons`, personnel actif) et gardé en
        // mémoire seulement (data.js) : il n'est plus écrit dans ce fichier public.
        url: (window._elgCronJetons && window._elgCronJetons[j.file])
          ? origin + '/' + j.file + '?token=' + window._elgCronJetons[j.file] : '',
        email: j.recipient === 'single'
          ? (localStorage.getItem(j.emailKey) || j.fallbackKeys.map((k) => localStorage.getItem(k)).find(Boolean) || '')
          : '',
      })),
      statsMetrics: _STATS_METRICS.map((m) => ({ key: m.key, label: m.label, actif: statsCfg[m.key] !== false })),
      /* ⚠ UNE AUTOMATISATION ENVOIE TOUTE SEULE, sans que personne relise. */
      peutModifier: !!_hp('config-comms:edit'),
    };
  };
const _cfgEcrireAttendu = async (lsKey, valeur) => {
    let avant = null; try { avant = localStorage.getItem(lsKey); } catch (e) {}
    localStorage.setItem(lsKey, valeur);   // auto-poussé vers Turso (data.js)
    const ok = await TursoDB.verdictConfig(lsKey);
    if (!ok) { try { if (avant === null) localStorage.removeItem(lsKey); else TursoDB.setLocalOnly(lsKey, avant); } catch (e) {} }
    return ok;
  };
const _automationEmailEcrire = async (saisie) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const s = saisie || {};
    const job = _AUTOMATION_JOBS.find((j) => j.key === String(s.key || ''));
    if (!job || job.recipient !== 'single') return { ok: false, motif: 'introuvable' };
    if (!(await _cfgEcrireAttendu(job.emailKey, String(s.email || '').trim()))) return { ok: false, motif: 'nuage' };
    return Object.assign({ ok: true }, _automationsDonnees());
  };
const _automationStatsEcrire = async (actifs) => {
    if (!_hp('config-comms:edit')) return { ok: false, motif: 'lecture_seule' };
    const a = (actifs && typeof actifs === 'object') ? actifs : {};
    const cfg = {};
    _STATS_METRICS.forEach((m) => { cfg[m.key] = !!a[m.key]; });
    if (!(await _cfgEcrireAttendu('elg_stats_metrics', JSON.stringify(cfg)))) return { ok: false, motif: 'nuage' };
    return Object.assign({ ok: true }, _automationsDonnees());
  };
const _HP_ICONS = { hero:'🖼️', categories:'🗂️', featured:'⭐', collections:'✨', banner:'📢' };
const _HP_DESC  = { hero:'Diaporama plein écran avec transitions', categories:'Grille des catégories', featured:'Produits mis en avant', collections:'Cartes des collections actives', banner:'Bannière bas de page avec CTA' };
const _hsGrad = [
    { label: 'Nuit bleue',    value: 'linear-gradient(135deg,#1a1a2e 0%,#16213e 40%,#0f3460 100%)' },
    { label: 'Violet royal',  value: 'linear-gradient(135deg,#2d1040 0%,#4a1b66 50%,#7c3aed 100%)' },
    { label: 'Forêt sombre',  value: 'linear-gradient(135deg,#0d2137 0%,#1a3a2a 50%,#2d5a3d 100%)' },
    { label: 'Bordeaux',      value: 'linear-gradient(135deg,#2d0a14 0%,#5a1a26 50%,#8b0000 100%)' },
    { label: 'Charbon doré',  value: 'linear-gradient(135deg,#1c1c1c 0%,#2d2416 50%,#4a3a1c 100%)' },
    { label: 'Encre marine',  value: 'linear-gradient(135deg,#0c1b2e 0%,#1e3a5f 50%,#2463a2 100%)' },
  ];
const _accueilAutoTrad = () => {
    if (typeof Lang === 'undefined' || typeof Lang.autoTranslate !== 'function') return;
    /* ⚠ (2026-10-25, audit F1) LES TRADUCTIONS SE FUSIONNENT DANS LA VERSION RELUE. Les blocs étaient lus AVANT
       les secondes de traduction, puis réécrits en bloc sans `prev` : une modification de l'accueil faite
       pendant ce temps était annulée en silence. Désormais : on traduit d'après une lecture, puis on RELIT,
       on ne pose que les champs `…EN` encore vides dont le texte source n'a pas changé, et l'écriture est
       conditionnelle (configCas, `prev`) — devancée, elle recommence une fois, sinon elle renonce. */
    const _cibles = (blocks) => {
      const l = [];
      blocks.forEach((b) => {
        const c = b.content || {};
        if (b.id === 'hero' && Array.isArray(c.slides)) c.slides.forEach((s, i) => ['eyebrow', 'title', 'subtitle', 'cta1Text', 'cta2Text'].forEach((f) => l.push({ b: b.id, i, f, obj: s })));
        else ['eyebrow', 'title', 'subtitle', 'ctaText'].forEach((f) => l.push({ b: b.id, i: -1, f, obj: c }));
      });
      return l.filter((x) => x.obj && x.obj[x.f] && !x.obj[x.f + 'EN']);
    };
    (async () => {
      const trad = [];
      await Promise.all(_cibles(DB.getHomepageBlocks()).map(async (x) => {
        const v = x.obj[x.f];
        try { const en = await Lang.autoTranslate(v); if (en && en !== v) trad.push({ b: x.b, i: x.i, f: x.f, src: v, en }); } catch (e) {}
      }));
      if (!trad.length) return;
      for (let essai = 0; essai < 2; essai++) {
        const cur = DB.getHomepageBlocks();
        const prev = JSON.parse(JSON.stringify(cur));
        let changed = false;
        trad.forEach((t) => {
          const b = cur.find((x) => x.id === t.b); if (!b) return;
          const obj = t.i >= 0 ? (((b.content || {}).slides || [])[t.i]) : (b.content || null);
          if (!obj || obj[t.f] !== t.src || obj[t.f + 'EN']) return;   // texte changé entre-temps, ou déjà traduit
          obj[t.f + 'EN'] = t.en; changed = true;
        });
        if (!changed) return;
        const r = await DB.saveHomepageBlocks(cur, prev);
        if (!r || !r.stale) return;   // pris, ou refusé : on n'insiste pas (la traduction n'est qu'un confort)
      }
    })();
  };
const _accueilDonnees = () => ({
    ok: true,
    peutModifier: !!_hp('config-appearance:edit'),
    gradients: _hsGrad,
    blocs: [...DB.getHomepageBlocks()].sort((a, b) => a.order - b.order).map((b) => ({
      id: b.id, label: b.label, order: b.order, visible: b.visible !== false,
      icon: _HP_ICONS[b.id] || '📄', desc: _HP_DESC[b.id] || '', content: b.content || {},
    })),
    /* (2026-11-27) Les bannières des saisons : les valeurs de DÉPART (index.html, window.__szSaisons) et leurs plans
       sous une seule forme (window.__szPlans), avec l'origine du site pour que la fenêtre les affiche. Les réglages
       modifiés, eux, sont dans le bloc héro (content.saisons) et repartent par config:accueil:ecrire. */
    saisonsDepart: (() => {
      try {
        const D = window.__szSaisons || {}, o = {};
        Object.keys(D).forEach((k) => {
          const s = D[k];
          o[k] = { du: s.du, au: s.au, cote: s.cote, fr: s.fr, en: s.en,
            plans: (typeof window.__szPlans === 'function' ? window.__szPlans(s) : []).map((p) => ({ video: p.src, poster: p.poster, cx: 0.5 })) };
        });
        return o;
      } catch (e) { return {}; }
    })(),
    origine: location.origin,
  });
const _accueilEcrireCoeur = async (saisie) => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    const blocs = Array.isArray(saisie) ? saisie : (saisie && saisie.blocs);
    if (!Array.isArray(blocs)) return { ok: false, motif: 'echec', detail: 'blocs attendus' };
    const cur = DB.getHomepageBlocks();
    const _prev = JSON.parse(JSON.stringify(cur));   // (2026-10-19) ce qu'on a LU : l'écriture est conditionnelle
    const byId = {}; cur.forEach((b) => { byId[b.id] = b; });
    blocs.forEach((s) => {
      const b = byId[String(s && s.id || '')]; if (!b) return;
      if (typeof s.order === 'number') b.order = s.order;
      if (typeof s.visible === 'boolean') b.visible = s.visible;
      if (s.content && typeof s.content === 'object') b.content = s.content;
    });
    const _r = await DB.saveHomepageBlocks(cur, _prev);
    if (_r && _r.stale) return { ok: false, motif: 'conflit', detail: 'la page d’accueil vient d’être modifiée ailleurs — rouvrez-la pour repartir de sa version' };
    if (!_r || !_r.ok) return { ok: false, motif: 'serveur', detail: (_r && _r.error) || 'non enregistré' };
    _accueilAutoTrad();
    return Object.assign({ ok: true }, _accueilDonnees());
  };
const _accueilReinitCoeur = async () => {
    if (!_hp('config-appearance:edit')) return { ok: false, motif: 'lecture_seule' };
    let brut = null; try { brut = localStorage.getItem('elg_hp_blocks_v2'); } catch (e) {}
    const prev = JSON.parse(JSON.stringify(DB.getHomepageBlocks()));
    try { localStorage.removeItem('elg_hp_blocks_v2'); } catch (e) {}
    const def = DB.getHomepageBlocks();   // recrée les blocs par défaut
    const r = await DB.saveHomepageBlocks(def, prev);
    if (!r || !r.ok) {
      // Refus ou version devancée : le miroir reprend ce qu'il avait (ou la version du serveur, posée par saveHomepageBlocks).
      if (!(r && r.stale) && brut !== null) { try { TursoDB.setLocalOnly('elg_hp_blocks_v2', brut); } catch (e) {} }
      return r && r.stale
        ? { ok: false, motif: 'conflit', detail: 'la page d’accueil vient d’être modifiée ailleurs — rouvrez-la pour repartir de sa version' }
        : { ok: false, motif: 'serveur', detail: (r && r.error) || 'non enregistré' };
    }
    return Object.assign({ ok: true }, _accueilDonnees());
  };
return { _lancementBasculerCoeur, _lancementDonnees, _telBloquerCoeur, _telDebloquerCoeur, _telephonieDonnees, _telephonieEcrireCoeur, _automationsDonnees, _automationEmailEcrire, _automationStatsEcrire, _accueilDonnees, _accueilEcrireCoeur, _accueilReinitCoeur };
})();
const Pont = (() => {
const _session = env._session;
const _droit = env._droit;
const _non = env._non;
const _ouvrirFenetre = env._ouvrirFenetre;
const _cfgApparence = () => _droit('config-appearance');
const _cfgComms     = () => _droit('config-comms');
const _cfgSysteme   = () => _droit('config-system');
const _taxeGarde = (nom) => (typeof Admin === 'undefined' || !Admin[nom]);
const _cfgAppel = async (garde, nom, ...args) => {
    if (!_session()) return _non('session');
    if (!garde()) return _non('droit');
    if (_taxeGarde(nom)) return _non('indisponible');
    try { return await Admin[nom](...args); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configAutomationsDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgComms()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._automationsDonnees) return _non('indisponible');
    try { return Admin._automationsDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configAutomationsEmail = (saisie) => _cfgAppel(_cfgComms, '_automationEmailEcrire', saisie || {});
const configAutomationsStats = (actifs) => _cfgAppel(_cfgComms, '_automationStatsEcrire', actifs || {});
const configTelephonieDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgComms()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._telephonieDonnees) return _non('indisponible');
    try { return Admin._telephonieDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configTelephonieEcrire = (saisie) => _cfgAppel(_cfgComms, '_telephonieEcrireCoeur', saisie || {});
const configTelephonieBloquer   = (numero, note) => _cfgAppel(_cfgComms, '_telBloquerCoeur', numero, note);
const configTelephonieDebloquer = (numero) => _cfgAppel(_cfgComms, '_telDebloquerCoeur', numero);
const configAccueilDonnees = () => {
    if (!_session()) return _non('session');
    if (!_cfgApparence()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._accueilDonnees) return _non('indisponible');
    try { return Admin._accueilDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configAccueilEcrire = (blocs) => _cfgAppel(_cfgApparence, '_accueilEcrireCoeur', blocs || []);
const configAccueilReinit = () => _cfgAppel(_cfgApparence, '_accueilReinitCoeur');
const configLancementDonnees = async () => {
    if (!_session()) return _non('session');
    if (!_cfgSysteme()) return _non('droit');
    if (typeof Admin === 'undefined' || !Admin._lancementDonnees) return _non('indisponible');
    try { return await Admin._lancementDonnees(); }
    catch (e) { return { ok: false, motif: 'echec', detail: String((e && e.message) || e) }; }
  };
const configLancementBasculer = (action) => _cfgAppel(_cfgSysteme, '_lancementBasculerCoeur', String(action || ''));
return { configTelephonieDonnees, configTelephonieEcrire, configTelephonieBloquer, configTelephonieDebloquer, configLancementDonnees, configLancementBasculer, configAutomationsDonnees, configAutomationsEmail, configAutomationsStats, configAccueilDonnees, configAccueilEcrire, configAccueilReinit };
})();
return { Admin, Pont, TursoDB, DB, Staff: (typeof Staff !== "undefined" ? Staff : env.Staff), __droits: ["collections","config-appearance","config-appearance:edit","config-comms","config-comms:edit","config-system","config-system:edit","orders","refunds","shipping"] };
};
